import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { InquiryForm } from "./InquiryForm";
import en from "@/i18n/en";
import es from "@/i18n/es";

const reset = vi.fn();
const PHONE = { display: "(908) 497-9440", href: "tel:+19084979440" };

beforeEach(() => {
  reset.mockReset();
  // Turnstile stub: renders immediately and issues a token.
  window.turnstile = {
    render: (_el: HTMLElement, opts: { callback: (token: string) => void }) => {
      opts.callback("test-token");
      return "widget-1";
    },
    reset,
  } as unknown as typeof window.turnstile;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function fillValid() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/First name/), "Ana");
  await user.type(screen.getByLabelText(/Last name/), "Lopez");
  await user.type(screen.getByLabelText(/Email address/), "ana@example.com");
  await user.type(screen.getByLabelText(/Phone number/), "9085551234");
  await user.type(
    screen.getByLabelText(/^Message/),
    "I have a question about insurance.",
  );
  return user;
}

describe("InquiryForm (Contact page)", () => {
  it("posts to the protected route and confirms inline without navigating", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    render(
      <InquiryForm locale="en" copy={en.contactForm} siteKey="site-key" phone={PHONE} />,
    );

    const user = await fillValid();
    await user.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(en.contactForm.success.title),
    );
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/inquiry?locale=en");
    const body = JSON.parse((init as RequestInit).body as string);
    expect(body).toMatchObject({ turnstileToken: "test-token", company: "" });

    // Form hidden and cleared; single-use Turnstile token reset.
    expect(screen.queryByRole("button", { name: "Send message" })).toBeNull();
    expect(reset).toHaveBeenCalled();

    await user.click(
      screen.getByRole("button", { name: en.contactForm.success.sendAnother }),
    );
    expect(screen.getByLabelText(/First name/)).toHaveValue("");
  });

  it("shows the localized rate-limit message and keeps the form", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "rate_limited", retryAfter: 30 }), {
          status: 429,
        }),
      ),
    );
    render(
      <InquiryForm locale="en" copy={en.contactForm} siteKey="site-key" phone={PHONE} />,
    );
    const user = await fillValid();
    await user.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        en.contactForm.form.errors.rateLimit.replace("{seconds}", "30"),
      ),
    );
    expect(screen.queryByText(en.contactForm.success.title)).toBeNull();
  });

  it("replaces the form with a localized phone fallback when verification is not configured", () => {
    render(<InquiryForm locale="es" copy={es.contactForm} siteKey="" phone={PHONE} />);

    expect(
      screen.getByRole("heading", { name: es.contactForm.form.unavailableTitle }),
    ).toBeInTheDocument();
    const call = screen.getByRole("link", { name: PHONE.display });
    expect(call).toHaveAttribute("href", PHONE.href);
    // No form that could never submit, and no verification bypass.
    expect(screen.queryByRole("button", { name: es.contactForm.form.submit })).toBeNull();
    expect(screen.queryByLabelText(/Nombre/)).toBeNull();
  });

  it("offers the phone fallback when the widget fails, without posting", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    window.turnstile = {
      render: (_el: HTMLElement, opts: { "error-callback": () => void }) => {
        opts["error-callback"]();
        return "widget-1";
      },
      reset,
    } as unknown as typeof window.turnstile;
    render(
      <InquiryForm locale="en" copy={en.contactForm} siteKey="site-key" phone={PHONE} />,
    );

    const user = await fillValid();
    await user.click(screen.getByRole("button", { name: "Send message" }));

    const fallback =
      en.contactForm.form.errors.verificationUnavailable.split("{phone}")[0]!;
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(fallback));
    expect(screen.getAllByRole("link", { name: PHONE.display }).length).toBeGreaterThan(
      0,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("asks to retry verification when the server rejects an invalid or expired token", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ ok: false, error: "captcha" }), { status: 400 }),
        ),
    );
    render(
      <InquiryForm locale="en" copy={en.contactForm} siteKey="site-key" phone={PHONE} />,
    );
    const user = await fillValid();
    await user.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        en.contactForm.form.errors.captcha,
      ),
    );
    // Single-use token discarded so a fresh challenge is required.
    expect(reset).toHaveBeenCalled();
    expect(screen.queryByText(en.contactForm.success.title)).toBeNull();
  });

  it("shows the phone fallback when the server cannot verify (not configured)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ ok: false, error: "verification_unavailable" }), {
          status: 503,
        }),
      ),
    );
    render(
      <InquiryForm locale="en" copy={en.contactForm} siteKey="site-key" phone={PHONE} />,
    );
    const user = await fillValid();
    await user.click(screen.getByRole("button", { name: "Send message" }));

    const fallback =
      en.contactForm.form.errors.verificationUnavailable.split("{phone}")[0]!;
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(fallback));
  });
});

describe("InquiryForm — recoverable failures and submission states", () => {
  function respond(status: number, body: Record<string, unknown>) {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(body), { status }));
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  it("binds the Turnstile widget to the contact action", () => {
    const renderSpy = vi.fn(() => "widget-1");
    window.turnstile = { render: renderSpy, reset } as unknown as typeof window.turnstile;
    render(
      <InquiryForm locale="en" copy={en.contactForm} siteKey="site-key" phone={PHONE} />,
    );
    expect(renderSpy).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      expect.objectContaining({ action: "contact", sitekey: "site-key" }),
    );
  });

  it("keeps everything the visitor typed after a delivery failure", async () => {
    respond(502, { ok: false, error: "send_failed" });
    render(
      <InquiryForm locale="en" copy={en.contactForm} siteKey="site-key" phone={PHONE} />,
    );
    const user = await fillValid();
    await user.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        en.contactForm.form.errors.server,
      ),
    );
    await waitFor(() => expect(screen.getByRole("alert")).toHaveFocus());
    expect(screen.getByLabelText(/First name/)).toHaveValue("Ana");
    expect(screen.getByLabelText(/^Message/)).toHaveValue(
      "I have a question about insurance.",
    );
    expect(screen.queryByText(en.contactForm.success.title)).toBeNull();
  });

  it("offers the phone when the service is unavailable", async () => {
    respond(503, { ok: false, error: "unavailable" });
    render(
      <InquiryForm locale="es" copy={es.contactForm} siteKey="site-key" phone={PHONE} />,
    );
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/Nombre/), "Ana");
    await user.type(screen.getByLabelText(/Apellido/), "Lopez");
    await user.type(screen.getByLabelText(/Correo/), "ana@example.com");
    await user.type(screen.getByLabelText(/teléfono/i), "9085551234");
    await user.type(
      screen.getByLabelText(/^Mensaje/),
      "Tengo una pregunta sobre el seguro.",
    );
    await user.click(screen.getByRole("button", { name: es.contactForm.form.submit }));
    const alert = await screen.findByRole("alert");
    await waitFor(() =>
      expect(alert).toHaveTextContent(
        es.contactForm.form.errors.unavailable.split("{phone}")[0]!,
      ),
    );
    expect(alert.querySelector(`a[href="${PHONE.href}"]`)).not.toBeNull();
    expect(screen.getByLabelText(/^Mensaje/)).toHaveValue(
      "Tengo una pregunta sobre el seguro.",
    );
  });

  it("explains a duplicate that is still in progress", async () => {
    respond(409, { ok: false, error: "in_progress" });
    render(
      <InquiryForm locale="en" copy={en.contactForm} siteKey="site-key" phone={PHONE} />,
    );
    const user = await fillValid();
    await user.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        en.contactForm.form.errors.inProgress,
      ),
    );
  });

  it("sends one request for a double click", async () => {
    let resolve!: (r: Response) => void;
    const fetchMock = vi.fn(() => new Promise<Response>((r) => (resolve = r)));
    vi.stubGlobal("fetch", fetchMock);
    render(
      <InquiryForm locale="en" copy={en.contactForm} siteKey="site-key" phone={PHONE} />,
    );
    const user = await fillValid();
    const button = screen.getByRole("button", { name: "Send message" });
    await user.dblClick(button);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    resolve(new Response("{}", { status: 200 }));
    await screen.findByText(en.contactForm.success.title);
  });

  it("confirms in Spanish with wording that does not promise delivery", async () => {
    respond(200, { ok: true });
    render(
      <InquiryForm locale="es" copy={es.contactForm} siteKey="site-key" phone={PHONE} />,
    );
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/Nombre/), "Ana");
    await user.type(screen.getByLabelText(/Apellido/), "Lopez");
    await user.type(screen.getByLabelText(/Correo/), "ana@example.com");
    await user.type(screen.getByLabelText(/teléfono/i), "9085551234");
    await user.type(
      screen.getByLabelText(/^Mensaje/),
      "Tengo una pregunta sobre el seguro.",
    );
    await user.click(screen.getByRole("button", { name: es.contactForm.form.submit }));
    const status = await screen.findByRole("status");
    expect(status).toHaveTextContent(es.contactForm.success.title);
    await waitFor(() => expect(status).toHaveFocus());
    expect(es.contactForm.success.body).not.toMatch(/en breve|on its way/i);
  });
});

describe("InquiryForm — phone and name input", () => {
  function renderForm() {
    render(
      <InquiryForm locale="en" copy={en.contactForm} siteKey="site-key" phone={PHONE} />,
    );
    return screen.getByLabelText(/Phone number/) as HTMLInputElement;
  }

  it("keeps the whole number when a formatted number is pasted", async () => {
    const user = userEvent.setup();
    const phone = renderForm();
    await user.click(phone);
    await user.paste("(908) 555-0100");
    expect(phone.value).toBe("9085550100");
  });

  it("drops a typed US country code instead of the last digit", async () => {
    const user = userEvent.setup();
    const phone = renderForm();
    await user.type(phone, "+1 908 555 0100");
    expect(phone.value).toBe("9085550100");
  });

  it("does not submit a wrong number when a country code is followed by too few digits", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    const phone = renderForm();
    await user.type(screen.getByLabelText(/First name/), "Ana");
    await user.type(screen.getByLabelText(/Last name/), "Lopez");
    await user.type(screen.getByLabelText(/Email address/), "ana@example.com");
    await user.type(phone, "+1 908 555 010");
    await user.type(
      screen.getByLabelText(/^Message/),
      "I have a question about insurance.",
    );
    await user.click(screen.getByRole("button", { name: /Send message/ }));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(phone).toHaveAttribute("aria-invalid", "true");
    expect(
      await screen.findByText(en.contactForm.form.errors.phoneLength),
    ).toBeInTheDocument();
  });

  it("says a missing name is required", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const user = userEvent.setup();
    renderForm();
    await user.click(screen.getByRole("button", { name: /Send message/ }));
    const firstName = screen.getByLabelText(/First name/);
    expect(firstName).toHaveAttribute("aria-invalid", "true");
    const describedBy = firstName.getAttribute("aria-describedby") ?? "";
    const messages = describedBy
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent ?? "");
    expect(messages).toContain(en.contactForm.form.errors.required);
  });

  it("accepts a name typed with a typographic apostrophe", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderForm();
    await user.type(screen.getByLabelText(/First name/), "Ana");
    await user.type(screen.getByLabelText(/Last name/), "O\u2019Brien");
    await user.type(screen.getByLabelText(/Email address/), "ana@example.com");
    await user.type(screen.getByLabelText(/Phone number/), "9085551234");
    await user.type(
      screen.getByLabelText(/^Message/),
      "I have a question about insurance.",
    );
    await user.click(screen.getByRole("button", { name: /Send message/ }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
  });
});
