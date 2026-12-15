import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { contactReadiness } from "@/lib/contact-config";
import type { DeploymentPolicy } from "@/lib/deployment";
import { sendInquiryEmails } from "@/lib/email";
import { isRateLimitConfigured } from "@/lib/env";
import { alert } from "@/lib/ops-alert";
import { digestSecret, keyedDigest } from "@/lib/keyed-digest";
import { checkRateLimit, type LimitScope } from "@/lib/rate-limit";
import {
  checkBrowserBoundary,
  isJsonMediaType,
  readBoundedText,
} from "@/lib/request-guard";
import { clientIdentifier, trustedClientIp } from "@/lib/request-ip";
import { type InquiryData, inquirySchema } from "@/lib/schemas/inquiry";
import { submissionStore } from "@/lib/submission-store";
import { verifyTurnstile } from "@/lib/turnstile";
import { isLocale, type Locale, toLocale } from "@/i18n/locales";

export const runtime = "nodejs";
// Never cache this endpoint.
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16 * 1024; // 16 KB (UTF-8 bytes) is ample for this form.

/**
 * POST /api/inquiry — the Contact form endpoint. Control order (cheapest and
 * most general first; nothing reaches a paid provider until all pass):
 *
 *  1. media type (exactly application/json)       → 415
 *  2. browser boundary (Fetch Metadata / Origin)   → 403
 *  3. deployment readiness (contact-config.ts)     → 503 unavailable
 *  4. bounded UTF-8 body read (16 KB of bytes)     → 413 / 400
 *  5. per-IP rate limit                            → 429 / 503
 *  6. JSON object parse                            → 400
 *  7. honeypot                                     → 200, silently dropped
 *  8. shared schema                                → 422 field codes
 *  9. Turnstile (hostname + action bound)          → 400 captcha / 503
 * 10. duplicate check (opaque digest)              → 200 already sent / 409
 * 11. per-recipient + global limits                → 429 / 503
 * 12. email delivery (idempotent per purpose)      → 200 / 502
 *
 * Every response is JSON with Cache-Control: no-store and a generic error
 * code; provider details and submitted data never appear in responses or logs.
 */

const NO_STORE = { "Cache-Control": "no-store" } as const;

function json(
  status: number,
  payload: Record<string, unknown>,
  headers: Record<string, string> = {},
): NextResponse {
  return NextResponse.json(payload, { status, headers: { ...NO_STORE, ...headers } });
}

let bypassWarned = false;

/** Shared handling of a rate-limit outcome. Null = continue. */
async function enforceLimit(
  scope: LimitScope,
  identifier: string,
  policy: DeploymentPolicy,
  requestId: string,
): Promise<NextResponse | null> {
  const outcome = await checkRateLimit(scope, identifier);
  if (outcome.status === "allowed") return null;
  if (outcome.status === "limited") {
    if (scope === "global") alert("global_limit_reached", `(request ${requestId})`);
    return json(
      429,
      { ok: false, error: "rate_limited", retryAfter: outcome.retryAfterSeconds },
      { "Retry-After": String(outcome.retryAfterSeconds) },
    );
  }
  // Unavailable. The only bypass: local/CI with no limiter configured at all
  // (never on an outage or timeout, never on a hosted deployment).
  if ((policy.tier === "local" || policy.tier === "ci") && !isRateLimitConfigured()) {
    if (!bypassWarned) {
      bypassWarned = true;
      console.warn("[inquiry] rate limiter not configured; local/CI bypass active");
    }
    return null;
  }
  alert("rate_limiter_unavailable", `(${scope}, request ${requestId})`);
  return json(503, { ok: false, error: "unavailable" });
}

/** Opaque identity of a logical submission: same content → same key. */
function submissionDigest(secret: string, data: InquiryData, locale: Locale): string {
  return keyedDigest(
    secret,
    "submission",
    JSON.stringify([
      locale,
      data.firstName,
      data.lastName,
      data.email.toLowerCase(),
      data.phone,
      data.subject,
      data.message,
    ]),
  );
}

async function handle(request: NextRequest, requestId: string): Promise<NextResponse> {
  // 1. Media type.
  if (!isJsonMediaType(request.headers.get("content-type"))) {
    return json(415, { ok: false, error: "unsupported_media_type" });
  }

  // 3 (policy first, needed by 2). Deployment readiness.
  const readiness = contactReadiness();
  const { policy } = readiness;

  // 2. Browser boundary.
  if (checkBrowserBoundary(request.headers, policy) !== "allowed") {
    return json(403, { ok: false, error: "forbidden" });
  }

  if (!readiness.available) {
    return json(503, { ok: false, error: "unavailable" });
  }
  const secret = digestSecret(policy);
  if (!secret) return json(503, { ok: false, error: "unavailable" });

  // 4. Bounded body read.
  const body = await readBoundedText(request, MAX_BODY_BYTES);
  if (!body.ok) {
    return body.reason === "too_large"
      ? json(413, { ok: false, error: "payload_too_large" })
      : json(400, { ok: false, error: "invalid_request" });
  }

  // 5. Per-IP rate limit (before parsing, so junk counts too).
  const ip = trustedClientIp(request.headers, policy);
  const ipLimited = await enforceLimit(
    "ip",
    clientIdentifier(ip, secret),
    policy,
    requestId,
  );
  if (ipLimited) return ipLimited;

  // 6. Parse JSON (a plain object only).
  let payload: unknown;
  try {
    payload = JSON.parse(body.text);
  } catch {
    return json(400, { ok: false, error: "invalid_request" });
  }
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return json(400, { ok: false, error: "invalid_request" });
  }
  const record = payload as Record<string, unknown>;

  // 7. Honeypot — silently accept, send nothing.
  if (typeof record.company === "string" && record.company.trim() !== "") {
    return json(200, { ok: true });
  }

  // 8. Shared schema.
  const parsed = inquirySchema.safeParse(record);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (typeof field === "string" && !fieldErrors[field]) {
        fieldErrors[field] = issue.message;
      }
    }
    return json(422, { ok: false, error: "validation", fieldErrors });
  }
  const data = parsed.data;

  // 9. Turnstile.
  const turnstile = await verifyTurnstile(data.turnstileToken, { policy, remoteIp: ip });
  if (turnstile.status !== "verified") {
    console.error(
      `[inquiry] turnstile ${turnstile.status} (request ${requestId}):`,
      turnstile.codes.join(","),
    );
    if (turnstile.status === "unavailable") {
      alert(
        "verification_unavailable",
        `(request ${requestId}) ${turnstile.codes.join(",")}`,
      );
      return json(503, { ok: false, error: "verification_unavailable" });
    }
    return json(400, { ok: false, error: "captcha" });
  }

  const localeParam = request.nextUrl.searchParams.get("locale");
  const locale = isLocale(localeParam) ? localeParam : toLocale(undefined);

  // 10. Duplicate check — before the recipient/global limits so a retry of an
  //     already-delivered submission does not spend the visitor's allowance.
  const store = submissionStore(policy);
  if (!store) return json(503, { ok: false, error: "unavailable" });
  const submissionKey = submissionDigest(secret, data, locale);
  const claim = await store.claim(submissionKey);
  if (claim === "sent") return json(200, { ok: true });
  if (claim === "pending") return json(409, { ok: false, error: "in_progress" });
  if (claim === "unavailable") return json(503, { ok: false, error: "unavailable" });

  // 11. Per-recipient and global limits (only verified submissions count).
  const recipientId = keyedDigest(
    secret,
    "rate-limit:recipient",
    data.email.toLowerCase(),
  );
  const limited =
    (await enforceLimit("recipient", recipientId, policy, requestId)) ??
    (await enforceLimit("global", "all", policy, requestId));
  if (limited) {
    await store.release(submissionKey);
    return limited;
  }

  // 12. Deliver.
  const reference = submissionKey.slice(0, 10).toUpperCase();
  const result = await sendInquiryEmails(data, locale, { submissionKey, reference });
  if (result.status === "sent") {
    await store.markSent(submissionKey);
    return json(200, { ok: true });
  }
  await store.release(submissionKey);
  return json(502, { ok: false, error: "send_failed" });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = randomUUID();
  try {
    return await handle(request, requestId);
  } catch {
    console.error(`[inquiry] unexpected error (request ${requestId})`);
    return json(500, { ok: false, error: "server_error" });
  }
}

/** Every other method: 405, no CORS headers, no-store. */
function methodNotAllowed(): NextResponse {
  return json(405, { ok: false, error: "method_not_allowed" }, { Allow: "POST" });
}

export const GET = methodNotAllowed;
export const HEAD = methodNotAllowed;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
export const OPTIONS = methodNotAllowed;
