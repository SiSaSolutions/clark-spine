import { render } from "@react-email/render";
import { describe, expect, it } from "vitest";

import { practice } from "@/data/practice";
import type { Locale } from "@/i18n/locales";

import { InquiryConfirmation } from "./InquiryConfirmation";
import { InquiryOwnerNotification } from "./InquiryOwnerNotification";
import { confirmationLabels, layoutLabels, ownerLabels } from "./copy";

const data = {
  firstName: "Ana",
  lastName: "Pérez",
  email: "ana@example.com",
  phone: "9085551234",
  subject: "",
  message: "Line one\n<script>alert(1)</script>",
};

const confirmation = (locale: Locale) =>
  render(
    <InquiryConfirmation
      locale={locale}
      labels={confirmationLabels[locale]}
      data={data}
      logoSrc="cid:clark-spine-logo"
    />,
  );

const owner = (submittedLocale: Locale) =>
  render(
    <InquiryOwnerNotification
      locale="en"
      submittedLocale={submittedLocale}
      labels={ownerLabels.en}
      data={data}
      requestId="req-123"
      logoSrc="cid:clark-spine-logo"
    />,
  );

describe("inquiry confirmation email", () => {
  it.each(["en", "es"] as const)("renders fully in %s", async (locale) => {
    const html = await confirmation(locale);
    expect(html).toContain(`lang="${locale}"`);
    expect(html).toContain(confirmationLabels[locale].heading);
    expect(html).toContain(confirmationLabels[locale].emergencyNote);
    expect(html).toContain(layoutLabels[locale].hoursHeading);
    expect(html).toContain(`/${locale}/schedule`);
  });

  it("uses Spanish copy throughout the Spanish email, including the footer", async () => {
    const html = await confirmation("es");
    expect(html).toContain("Recibimos su mensaje");
    expect(html).toContain("Lunes");
    expect(html).toContain("Solo con cita");
    expect(html).not.toContain("We received your message");
    expect(html).not.toContain("Office hours");
  });

  it("shows the office's split hours from the practice data", async () => {
    const html = await confirmation("en");
    expect(html).toContain("8:30 AM – 1:00 PM");
    expect(html).toContain("3:00 PM – 6:00 PM");
  });

  it("escapes the visitor's message", async () => {
    const html = await confirmation("en");
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("shows the header logo from the given source", async () => {
    expect(await confirmation("en")).toContain('src="cid:clark-spine-logo"');
  });
});

describe("inquiry owner notification email", () => {
  it("states the visitor's language so staff can reply in kind", async () => {
    expect(await owner("es")).toContain(ownerLabels.en.languageNames.es);
    expect(await owner("en")).toContain(ownerLabels.en.languageNames.en);
  });

  it("links reply and call actions to the validated contact details", async () => {
    const html = await owner("en");
    expect(html).toContain('href="mailto:ana@example.com?subject=');
    expect(html).toContain('href="tel:+19085551234"');
    expect(html).toContain("(908) 555-1234");
    expect(html).toContain(ownerLabels.en.notProvided);
    expect(html).toContain("req-123");
  });

  it("escapes the visitor's message", async () => {
    const html = await owner("en");
    expect(html).not.toContain("<script>alert(1)</script>");
  });

  it("keeps the practice phone in the footer", async () => {
    expect(await owner("en")).toContain(practice.phone.display);
  });
});
