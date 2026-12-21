import { describe, expect, it } from "vitest";

import { practice } from "@/data/practice";
import type { Locale } from "@/i18n/locales";

import { confirmationLabels, layoutLabels, ownerLabels } from "./copy";
import {
  emailImageSources,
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
  renderConfirmationEmail({ locale, origin });

const owner = (submittedLocale: Locale, origin = LOCAL) =>
  renderOwnerEmail({ data, submittedLocale, requestId: "req-123", origin });

describe("inquiry confirmation email", () => {
  it.each(["en", "es"] as const)("renders fully in %s", async (locale) => {
    const { html, subject, text } = await confirmation(locale);
    expect(html).toContain(`lang="${locale}"`);
    expect(html).toContain(confirmationLabels[locale].heading);
    expect(html).toContain(confirmationLabels[locale].emergencyNote);
    expect(html).toContain(layoutLabels[locale].website);
    expect(html).toContain(`/${locale}/schedule`);
    expect(subject).toContain(confirmationLabels[locale].heading);
    expect(text).toContain(confirmationLabels[locale].emergencyNote);
  });

  it("uses Spanish copy throughout the Spanish email, including the footer", async () => {
    const { html, text } = await confirmation("es");
    expect(html).toContain("Recibimos su mensaje");
    expect(html).toContain("Lun · Mié · Vie");
    expect(html).toContain("Solo con cita");
    expect(html).not.toContain("We received your message");
    expect(html).not.toContain("Office Hours");
    expect(text).toContain("Teléfono:");
  });

  it("shows the office's split hours from the practice data", async () => {
    const { html } = await confirmation("en");
    expect(html).toContain("8:30 AM – 1:00 PM");
    expect(html).toContain("3:00 PM – 6:00 PM");
  });

  it("contains no submitted content (the recipient address is unverified)", async () => {
    for (const locale of ["en", "es"] as const) {
      const { html, text, subject } = await confirmation(locale);
      for (const value of [data.firstName, data.lastName, data.message, "Line one"]) {
        expect(html).not.toContain(value);
        expect(text).not.toContain(value);
        expect(subject).not.toContain(value);
      }
    }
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
  it("stays light in dark mode instead of shipping a dark theme", async () => {
    const { html } = await confirmation("en");
    expect(html).toContain('name="color-scheme" content="light only"');
    expect(html).not.toContain("prefers-color-scheme");
    expect(html).not.toContain("data-ogsc");
  });

  it("keeps the responsive rules in their own style block (Gmail)", async () => {
    const { html } = await confirmation("en");
    const blocks = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(
      (m) => m[1] ?? "",
    );
    const responsive = blocks.find((b) => b.includes("max-width:520px"));
    expect(responsive).toBeDefined();
    expect(blocks.filter((b) => b.includes("max-width:520px"))).toHaveLength(1);
  });

  it("fixes the width for Outlook for Windows", async () => {
    const { html } = await owner("en");
    expect(html).toMatch(/<body[^>]*><!--\[if mso\]><table[^>]*width="600"/);
    expect(html).toContain("<!--[if mso]></td></tr></table><![endif]--></body>");
    expect(withOutlookWidth("<p>no body</p>")).toBe("<p>no body</p>");
  });
});

describe("email footer", () => {
  it("groups the hours like the site footer", async () => {
    const en = (await confirmation("en")).html;
    expect(en).toContain("Mon · Wed · Fri");
    expect(en).toContain("Tue · Thu · Sat");
    expect(en).toContain("Sunday");
    const es = (await confirmation("es")).html;
    expect(es).toContain("Lun · Mié · Vie");
    expect(es).toContain("Mar · Jue · Sáb");
    expect(es).toContain("Domingo");
  });

  it("shows the address, phone, fax, and footer links", async () => {
    // React separates adjacent text nodes with <!-- --> markers.
    const html = (await confirmation("es")).html.replaceAll("<!-- -->", "");
    expect(html).toContain("118 Westfield Avenue, Suites 3 &amp; 4");
    expect(html).toContain('href="tel:+19084979440"');
    expect(html).toContain("Fax (908) 497-9442");
    expect(html).toContain('href="mailto:office@clarkspine.com"');
    expect(html).toContain("Cómo llegar");
    expect(html).toContain("/es/schedule");
  });
});

describe("email image sources", () => {
  it("treats only https, non-local origins as public", () => {
    expect(isPublicOrigin(PUBLIC)).toBe(true);
    expect(isPublicOrigin("http://example.com")).toBe(false);
    expect(isPublicOrigin("https://localhost:3000")).toBe(false);
    expect(isPublicOrigin("https://127.0.0.1")).toBe(false);
  });

  it("uses the hosted PNGs on a public origin", async () => {
    const { images, attachments } = emailImageSources(PUBLIC);
    expect(images.logo).toBe(`${PUBLIC}/brand/clark-spine-email-logo.png`);
    expect(attachments).toBeUndefined();
    expect((await confirmation("en", PUBLIC)).html).toContain(images.logo);
  });

  it("attaches the logo inline when the origin is not public", async () => {
    const { images, attachments } = emailImageSources(LOCAL);
    expect(images.logo).toBe("cid:clark-spine-logo");
    expect(attachments?.map((a) => a.contentId)).toEqual(["clark-spine-logo"]);
    for (const a of attachments ?? []) {
      expect(a.content.subarray(1, 4).toString()).toBe("PNG");
    }
    expect((await confirmation("en")).attachments).toHaveLength(1);
  });
});
