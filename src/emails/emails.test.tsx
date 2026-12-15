import { describe, expect, it } from "vitest";

import { practice } from "@/data/practice";
import type { Locale } from "@/i18n/locales";

import { confirmationLabels, layoutLabels, ownerLabels } from "./copy";
import {
  emailLogoSources,
  isPublicOrigin,
  renderConfirmationEmail,
  renderOwnerEmail,
  withOutlookWidth,
} from "./render";

const data = {
  firstName: "Ana",
  lastName: "Pérez",
  email: "ana@example.com",
  phone: "9085551234",
  subject: "",
  message: "Line one\n<script>alert(1)</script>",
};

const LOCAL = "http://localhost:3000";
const PUBLIC = "https://clark-spine.vercel.app";

const confirmation = (locale: Locale, origin = LOCAL) =>
  renderConfirmationEmail({ data, locale, origin });

const owner = (submittedLocale: Locale, origin = LOCAL) =>
  renderOwnerEmail({ data, submittedLocale, requestId: "req-123", origin });

describe("inquiry confirmation email", () => {
  it.each(["en", "es"] as const)("renders fully in %s", async (locale) => {
    const { html, subject, text } = await confirmation(locale);
    expect(html).toContain(`lang="${locale}"`);
    expect(html).toContain(confirmationLabels[locale].heading);
    expect(html).toContain(confirmationLabels[locale].emergencyNote);
    expect(html).toContain(layoutLabels[locale].hoursHeading);
    expect(html).toContain(`/${locale}/schedule`);
    expect(subject).toContain(confirmationLabels[locale].heading);
    expect(text).toContain(confirmationLabels[locale].emergencyNote);
  });

  it("uses Spanish copy throughout the Spanish email, including the footer", async () => {
    const { html, text } = await confirmation("es");
    expect(html).toContain("Recibimos su mensaje");
    expect(html).toContain("Lunes");
    expect(html).toContain("Solo con cita");
    expect(html).not.toContain("We received your message");
    expect(html).not.toContain("Office hours");
    expect(text).toContain("Teléfono:");
  });

  it("shows the office's split hours from the practice data", async () => {
    const { html } = await confirmation("en");
    expect(html).toContain("8:30 AM – 1:00 PM");
    expect(html).toContain("3:00 PM – 6:00 PM");
  });

  it("escapes the visitor's message", async () => {
    const { html } = await confirmation("en");
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;");
  });
});

describe("inquiry owner notification email", () => {
  it("is in English and states the visitor's language", async () => {
    const es = await owner("es");
    expect(es.html).toContain('lang="en"');
    expect(es.html).toContain(ownerLabels.en.languageNames.es);
    expect(es.text).toContain(ownerLabels.en.languageNames.es);
    expect(es.subject).toBe("[ES] New website message: Ana Pérez");
    expect((await owner("en")).subject).toBe("New website message: Ana Pérez");
  });

  it("links reply and call actions to the validated contact details", async () => {
    const { html } = await owner("en");
    expect(html).toContain('href="mailto:ana@example.com?subject=');
    expect(html).toContain('href="tel:+19085551234"');
    expect(html).toContain("(908) 555-1234");
    expect(html).toContain(ownerLabels.en.notProvided);
    expect(html).toContain("req-123");
  });

  it("escapes the visitor's message and keeps the practice phone in the footer", async () => {
    const { html } = await owner("en");
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain(practice.phone.display);
  });
});

describe("cross-client support", () => {
  it("declares light and dark support and ships a dark palette", async () => {
    const { html } = await confirmation("en");
    expect(html).toContain('name="color-scheme" content="light dark"');
    expect(html).toContain("@media (prefers-color-scheme: dark)");
    expect(html).toContain("[data-ogsc] .em-text");
  });

  it("keeps responsive and dark-mode rules in separate style blocks (Gmail)", async () => {
    const { html } = await confirmation("en");
    const blocks = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(
      (m) => m[1] ?? "",
    );
    const responsive = blocks.find((b) => b.includes("max-width:520px"));
    expect(responsive).toBeDefined();
    expect(responsive).not.toContain("prefers-color-scheme");
    expect(responsive).not.toContain("data-ogsc");
  });

  it("hides the dark logo by default, including in Outlook for Windows", async () => {
    const { html } = await confirmation("en");
    expect(html).toMatch(/class="em-logo-dark"[^>]*display:none/);
    expect(html).toMatch(/class="em-logo-dark"[^>]*mso-hide:all/);
  });

  it("fixes the width for Outlook for Windows", async () => {
    const { html } = await owner("en");
    expect(html).toMatch(/<body[^>]*><!--\[if mso\]><table[^>]*width="600"/);
    expect(html).toContain("<!--[if mso]></td></tr></table><![endif]--></body>");
    expect(withOutlookWidth("<p>no body</p>")).toBe("<p>no body</p>");
  });
});

describe("email logo sources", () => {
  it("treats only https, non-local origins as public", () => {
    expect(isPublicOrigin(PUBLIC)).toBe(true);
    expect(isPublicOrigin("http://example.com")).toBe(false);
    expect(isPublicOrigin("https://localhost:3000")).toBe(false);
    expect(isPublicOrigin("https://127.0.0.1")).toBe(false);
  });

  it("uses the hosted PNGs on a public origin", async () => {
    const { logo, attachments } = emailLogoSources(PUBLIC);
    expect(logo.light).toBe(`${PUBLIC}/brand/clark-spine-email-logo.png`);
    expect(logo.dark).toBe(`${PUBLIC}/brand/clark-spine-email-logo-dark.png`);
    expect(attachments).toBeUndefined();
    expect((await confirmation("en", PUBLIC)).html).toContain(logo.light);
  });

  it("attaches both logos inline when the origin is not public", async () => {
    const { logo, attachments } = emailLogoSources(LOCAL);
    expect(logo).toEqual({
      light: "cid:clark-spine-logo-light",
      dark: "cid:clark-spine-logo-dark",
    });
    expect(attachments?.map((a) => a.contentId)).toEqual([
      "clark-spine-logo-light",
      "clark-spine-logo-dark",
    ]);
    for (const a of attachments ?? []) {
      expect(a.content.subarray(1, 4).toString()).toBe("PNG");
    }
    const rendered = await confirmation("en");
    expect(rendered.html).toContain('src="cid:clark-spine-logo-light"');
    expect(rendered.attachments).toHaveLength(2);
  });
});
