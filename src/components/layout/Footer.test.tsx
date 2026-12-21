import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import en from "@/i18n/en";
import es from "@/i18n/es";

import { Footer } from "./Footer";

describe("Footer", () => {
  it("shows phone, address, and directions in the contact strip", () => {
    render(<Footer locale="en" dict={en} />);
    expect(screen.getByRole("link", { name: /Call: \(908\) 497-9440/ })).toHaveAttribute(
      "href",
      "tel:+19084979440",
    );
    expect(screen.getByText(/Fax \(908\) 497-9442/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /office@clarkspine\.com/ })).toHaveAttribute(
      "href",
      "mailto:office@clarkspine.com",
    );
    expect(screen.getByText(/118 Westfield Avenue, Suites 3 & 4/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Get directions/ })).toHaveAttribute(
      "target",
      "_blank",
    );
  });

  it("links the main pages, then Patient Forms and Privacy beside the copyright", () => {
    render(<Footer locale="en" dict={en} />);
    const nav = screen.getByRole("navigation", { name: en.footer.quickLinks });
    expect(
      within(nav).getByRole("link", { name: "Schedule Appointment" }),
    ).toHaveAttribute("href", "/en/schedule");
    expect(screen.getByRole("link", { name: "Patient Forms" })).toHaveAttribute(
      "href",
      "/en/patient-forms",
    );
  });

  it("groups the hours with full day names for assistive technology", () => {
    render(<Footer locale="es" dict={es} />);
    expect(screen.getByRole("heading", { name: es.footer.hoursHeading })).toHaveClass(
      "sr-only",
    );
    const terms = screen.getAllByRole("term");
    expect(terms.map((t) => t.textContent)).toEqual([
      "Lun · Mié · VieLunes, Miércoles, Viernes",
      "Mar · Jue · SábMartes, Jueves, Sábado",
      "DomingoDomingo",
    ]);
    const first = terms[0]!;
    expect(within(first).getByText("Lunes, Miércoles, Viernes")).toHaveClass("sr-only");
    expect(within(first).getByText("Lun · Mié · Vie")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(screen.getAllByRole("definition").map((d) => d.textContent)).toEqual([
      "8:30 AM – 1:00 PM, 3:00 PM – 6:00 PM",
      "Solo con cita",
      "Cerrado",
    ]);
  });
});
