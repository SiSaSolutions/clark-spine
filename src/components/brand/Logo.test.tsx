import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Logo } from "./Logo";

describe("Logo", () => {
  it("has an accessible name that contains its visible wordmark (WCAG 2.5.3)", () => {
    render(<Logo locale="en" label="Home" />);
    const link = screen.getByRole("link", { name: "Clark Spine and Pain Relief — Home" });
    const visible = (link.textContent ?? "").replace(/\s+/g, " ").trim().toLowerCase();
    expect(visible).toBe("clark spine and pain relief");
    expect(link.getAttribute("aria-label")?.replace(/\s+/g, " ").toLowerCase()).toContain(
      visible,
    );
    expect(link).toHaveAttribute("href", "/en");
  });
});
