import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { InquiryForm } from "./InquiryForm";
import en from "@/i18n/en";

const reset = vi.fn();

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
    render(<InquiryForm locale="en" copy={en.contactForm} siteKey="site-key" />);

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
    render(<InquiryForm locale="en" copy={en.contactForm} siteKey="site-key" />);
    const user = await fillValid();
    await user.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        en.contactForm.form.errors.rateLimit.replace("{seconds}", "30"),
      ),
    );
    expect(screen.queryByText(en.contactForm.success.title)).toBeNull();
  });
});
