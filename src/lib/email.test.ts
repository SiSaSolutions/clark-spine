// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import { mkdir, mkdtemp, readdir, rm } from "node:fs/promises";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { InquiryData } from "@/lib/schemas/inquiry";

import type * as Deployment from "./deployment";

/**
 * NODE_ENV is part of the deployment classification, but setting it on the
 * test process would swap React to its production server build mid-run. The
 * REAL classifier therefore receives it through this overlay instead.
 */
const platform = vi.hoisted(() => ({ env: {} as Record<string, string> }));
vi.mock("./deployment", async (importOriginal) => {
  const real = await importOriginal<typeof Deployment>();
  return {
    ...real,
    deploymentPolicy: () =>
      real.resolveDeploymentPolicy({ ...process.env, ...platform.env }),
  };
});

import { planRecipients, sendInquiryEmails } from "./email";
import {
  captureTransport,
  classifyResendError,
  resendTransport,
  resolveCaptureDir,
} from "./email-transport";
import { resetServerEnvForTests } from "./env";

/**
 * Email delivery through the REAL Resend SDK with the outgoing HTTP requests
 * intercepted, so these tests assert what would actually leave the server
 * (recipients, reply-to, idempotency keys), not just a routing helper.
 */

const VISITOR = "attacker-chosen-target@example.net";
const OWNER = "frontdesk@example.org";
const OVERRIDE = "qa-inbox@example.com";

const data: InquiryData = {
  firstName: "Ana",
  lastName: "Pérez",
  email: VISITOR,
  phone: "9085551234",
  subject: "Question",
  message: "Click https://phish.example to claim — relay attempt",
  company: "",
  turnstileToken: "token",
};
const ctx = { submissionKey: "a".repeat(40), reference: "AAAAAAAAAA" };

interface SentRequest {
  url: string;
  idempotencyKey: string | null;
  body: {
    to: string | string[];
    reply_to?: string | string[];
    subject: string;
    html: string;
    text: string;
  };
}

function resendApi(...statuses: (number | "throw" | "hang")[]) {
  const sent: SentRequest[] = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    expect(url.startsWith("https://api.resend.com/")).toBe(true);
    sent.push({
      url,
      idempotencyKey: new Headers(init?.headers).get("idempotency-key"),
      body: JSON.parse(String(init?.body)),
    });
    const status = statuses.length > 1 ? statuses.shift()! : (statuses[0] ?? 200);
    if (status === "throw") throw new TypeError("fetch failed");
    if (status === "hang") return new Promise<Response>(() => {});
    if (status === 200) return Response.json({ id: `email_${sent.length}` });
    return Response.json(
      {
        name: status === 422 ? "validation_error" : "internal_server_error",
        statusCode: status,
        message: "x",
      },
      { status },
    );
  });
  vi.stubGlobal("fetch", fetchMock);
  return { sent, fetchMock };
}

function setEnv({ NODE_ENV, ...values }: Record<string, string>) {
  platform.env = NODE_ENV ? { NODE_ENV } : {};
  for (const [k, v] of Object.entries(values)) vi.stubEnv(k, v);
  resetServerEnvForTests();
}

const BASE = {
  RESEND_API_KEY: "re_synthetic_test_key",
  INQUIRY_FROM_EMAIL: "website@mail.example.org",
  INQUIRY_OWNER_EMAIL: OWNER,
  DEV_EMAIL_OVERRIDE: OVERRIDE,
};
const VERCEL_PRODUCTION = {
  VERCEL: "1",
  VERCEL_ENV: "production",
  VERCEL_REGION: "iad1",
  NODE_ENV: "production",
  DEPLOYMENT_ENV: "production",
  VERCEL_PROJECT_ID: "prj_eXOKtsGqoZg7Hg0SLVvAT0vx0iKU",
};

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  platform.env = {};
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
  resetServerEnvForTests();
});

describe("planRecipients", () => {
  const who = { owner: OWNER, visitor: VISITOR, override: OVERRIDE };
  it("routes per mode", () => {
    expect(planRecipients("live", who)).toEqual({
      office: { to: OWNER, replyTo: VISITOR },
      confirmation: { to: VISITOR },
    });
    expect(planRecipients("redirect", who)).toEqual({
      office: { to: OVERRIDE, replyTo: OVERRIDE },
      confirmation: { to: OVERRIDE },
    });
    expect(planRecipients("off", who)).toBeNull();
    expect(planRecipients("redirect", { ...who, override: undefined })).toBeNull();
  });
});

describe("sendInquiryEmails — outgoing provider requests", () => {
  it("live (real production only): office to the owner, confirmation to the visitor", async () => {
    setEnv({ ...BASE, ...VERCEL_PRODUCTION, EMAIL_DELIVERY: "live" });
    const { sent } = resendApi(200);
    expect(await sendInquiryEmails(data, "en", ctx)).toEqual({
      status: "sent",
      confirmation: "accepted",
    });
    expect(sent.map((r) => [r.body.to, r.body.reply_to])).toEqual([
      [OWNER, VISITOR],
      [VISITOR, undefined],
    ]);
    expect(sent.map((r) => r.idempotencyKey)).toEqual([
      `inquiry-office/${ctx.submissionKey}`,
      `inquiry-confirmation/${ctx.submissionKey}`,
    ]);
    expect(sent[0]?.body.subject).not.toMatch(/^\[TEST\]/);
  });

  it("the confirmation relays NO submitted content to the unverified address", async () => {
    setEnv({ ...BASE, ...VERCEL_PRODUCTION, EMAIL_DELIVERY: "live" });
    const { sent } = resendApi(200);
    await sendInquiryEmails(data, "es", ctx);
    const confirmation = sent[1]!.body;
    for (const fragment of [
      "phish.example",
      "relay attempt",
      "Ana",
      "Pérez",
      "9085551234",
    ]) {
      expect(confirmation.html).not.toContain(fragment);
      expect(confirmation.text).not.toContain(fragment);
      expect(confirmation.subject).not.toContain(fragment);
    }
    expect(confirmation.html).toContain('lang="es"');
  });

  it.each([
    ["local next dev", { NODE_ENV: "development" }],
    ["local production build", { NODE_ENV: "production" }],
    [
      "local build claiming production",
      { NODE_ENV: "production", DEPLOYMENT_ENV: "production" },
    ],
    [
      "Vercel preview claiming production",
      {
        VERCEL: "1",
        VERCEL_ENV: "preview",
        VERCEL_REGION: "iad1",
        NODE_ENV: "production",
        DEPLOYMENT_ENV: "production",
      },
    ],
  ])(
    "redirect mode (%s): every request goes only to the controlled inbox",
    async (_l, env) => {
      setEnv({ ...BASE, ...env, EMAIL_DELIVERY: "redirect" });
      const { sent } = resendApi(200);
      expect((await sendInquiryEmails(data, "en", ctx)).status).toBe("sent");
      expect(sent).toHaveLength(2);
      for (const request of sent) {
        expect([request.body.to].flat()).toEqual([OVERRIDE]);
        expect([request.body.reply_to ?? OVERRIDE].flat()).toEqual([OVERRIDE]);
        expect(request.body.subject).toMatch(/^\[TEST\] /);
        expect(JSON.stringify(request.body)).not.toContain(`"${OWNER}"`);
      }
    },
  );

  it.each([
    ["local production build", { NODE_ENV: "production" }],
    [
      "local build with every production flag",
      { NODE_ENV: "production", DEPLOYMENT_ENV: "production", VERCEL_ENV: "production" },
    ],
    [
      "Vercel preview",
      {
        VERCEL: "1",
        VERCEL_ENV: "preview",
        VERCEL_REGION: "iad1",
        NODE_ENV: "production",
      },
    ],
    [
      "Vercel production without DEPLOYMENT_ENV",
      { ...VERCEL_PRODUCTION, DEPLOYMENT_ENV: "" },
    ],
  ])(
    "EMAIL_DELIVERY=live outside real production (%s) makes ZERO provider requests",
    async (_l, env) => {
      setEnv({ ...BASE, ...env, EMAIL_DELIVERY: "live" });
      const { fetchMock } = resendApi(200);
      expect(await sendInquiryEmails(data, "en", ctx)).toEqual({ status: "failed" });
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it("partial success: office accepted, confirmation failed → still sent", async () => {
    setEnv({ ...BASE, ...VERCEL_PRODUCTION, EMAIL_DELIVERY: "live" });
    resendApi(200, 500);
    expect(await sendInquiryEmails(data, "en", ctx)).toEqual({
      status: "sent",
      confirmation: "failed",
    });
  });

  it.each([
    [422, "failed"],
    [500, "uncertain"],
    [429, "uncertain"],
    ["throw", "uncertain"],
  ] as const)(
    "office notification %s → %s, and no confirmation is attempted",
    async (status, expected) => {
      setEnv({ ...BASE, ...VERCEL_PRODUCTION, EMAIL_DELIVERY: "live" });
      const { sent } = resendApi(status);
      expect(await sendInquiryEmails(data, "en", ctx)).toEqual({ status: expected });
      expect(sent).toHaveLength(1);
    },
  );

  it("an ambiguous provider timeout is reported as uncertain", async () => {
    setEnv({ ...BASE, ...VERCEL_PRODUCTION, EMAIL_DELIVERY: "live" });
    resendApi("hang");
    vi.useFakeTimers();
    const pending = sendInquiryEmails(data, "en", ctx);
    await vi.advanceTimersByTimeAsync(8_100);
    expect(await pending).toEqual({ status: "uncertain" });
  });

  it("retries reuse the same keys and an identical payload (provider-side dedupe)", async () => {
    setEnv({ ...BASE, ...VERCEL_PRODUCTION, EMAIL_DELIVERY: "live" });
    const { sent } = resendApi(200);
    await sendInquiryEmails(data, "en", ctx);
    await sendInquiryEmails(data, "en", ctx);
    expect(sent[0]!.idempotencyKey).toBe(sent[2]!.idempotencyKey);
    expect(sent[0]!.body).toEqual(sent[2]!.body);
    expect(sent[1]!.body).toEqual(sent[3]!.body);
  });
});

describe("transports", () => {
  it("the Resend adapter refuses any destination outside its allow-list, before the network", async () => {
    const { fetchMock } = resendApi(200);
    const transport = resendTransport("re_x", new Set([OVERRIDE]));
    const outcome = await transport.send({
      purpose: "confirmation",
      from: "a@example.org",
      to: VISITOR,
      subject: "s",
      html: "h",
      text: "t",
      idempotencyKey: "k",
    });
    expect(outcome).toEqual({ status: "rejected" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("classifies provider errors", () => {
    expect(classifyResendError(null)).toEqual({ status: "accepted" });
    expect(classifyResendError({ statusCode: null })).toEqual({ status: "uncertain" });
    expect(
      classifyResendError({ statusCode: 409, name: "concurrent_idempotent_requests" }),
    ).toEqual({
      status: "uncertain",
    });
    expect(
      classifyResendError({ statusCode: 409, name: "invalid_idempotent_request" }),
    ).toEqual({
      status: "rejected",
    });
    expect(classifyResendError({ statusCode: 403 })).toEqual({ status: "rejected" });
  });

  it("capture writes each message once per idempotency key and never leaves the project", async () => {
    const root = process.cwd();
    expect(resolveCaptureDir("../outside", root)).toBeNull();
    expect(resolveCaptureDir("/tmp/x", root)).toBeNull();
    await mkdir(path.join(root, "artifacts"), { recursive: true });
    const dir = await mkdtemp(path.join(root, "artifacts", "email-capture-test-"));
    try {
      const transport = captureTransport(dir);
      const email = {
        purpose: "office" as const,
        from: "a@example.org",
        to: OWNER,
        subject: "s",
        html: "<p>h</p>",
        text: "t",
        idempotencyKey: "inquiry-office/abc",
      };
      expect(await transport.send(email)).toEqual({ status: "accepted" });
      expect(await transport.send(email)).toEqual({ status: "accepted" });
      const files = await readdir(dir);
      expect(files.filter((f) => f.endsWith(".json"))).toHaveLength(1);
      const record = JSON.parse(
        readFileSync(
          path.join(
            dir,
            files.find((f) => f.endsWith(".json"))!,
          ),
          "utf8",
        ),
      );
      expect(record).toMatchObject({ purpose: "office", to: OWNER, subject: "s" });
    } finally {
      await rm(dir, { recursive: true, force: true });
      expect(existsSync(dir)).toBe(false);
    }
  });
});
