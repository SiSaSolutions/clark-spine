import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { LanguageSelector } from "./LanguageSelector";

vi.mock("next/navigation", () => ({ usePathname: () => "/en/services" }));
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

beforeAll(() => {
  // Anchors have real hrefs; block jsdom's unimplemented navigation.
  document.addEventListener("click", (event) => event.preventDefault());
});

describe("LanguageSelector", () => {
  it("links each locale to the current path and remembers the chosen locale", async () => {
    const user = userEvent.setup();
    render(
      <LanguageSelector
        currentLocale="en"
        labels={{ en: "EN", es: "ES" }}
        groupLabel="Language"
        currentLabel="English"
      />,
    );

    const spanish = screen.getByRole("link", { name: "ES" });
    expect(spanish).toHaveAttribute("href", "/es/services");

    await user.click(spanish);
    expect(document.cookie).toContain("NEXT_LOCALE=es");
  });
});
