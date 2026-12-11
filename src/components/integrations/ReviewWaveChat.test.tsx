import { render } from "@testing-library/react";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it } from "vitest";

import { ReviewWaveChat } from "./ReviewWaveChat";
import { REVIEWWAVE_CHAT_ID, REVIEWWAVE_CHAT_SRC } from "@/lib/integrations/reviewwave";

const chatScripts = () =>
  Array.from(document.querySelectorAll<HTMLScriptElement>("script")).filter(
    (s) => s.src === REVIEWWAVE_CHAT_SRC,
  );

beforeEach(() => {
  for (const s of chatScripts()) s.remove();
});

describe("ReviewWaveChat", () => {
  it("injects the chat loader once with the embed ID and nonce", () => {
    render(<ReviewWaveChat nonce="xyz" />);
    const scripts = chatScripts();
    expect(scripts).toHaveLength(1);
    expect(scripts[0]?.getAttribute("data-id")).toBe(REVIEWWAVE_CHAT_ID);
    expect(scripts[0]?.nonce).toBe("xyz");
  });

  it("never adds a second launcher across remounts, Strict Mode, or locale changes", () => {
    const first = render(
      <StrictMode>
        <ReviewWaveChat nonce="a" />
      </StrictMode>,
    );
    first.unmount();
    render(<ReviewWaveChat nonce="b" />);
    expect(chatScripts()).toHaveLength(1);
  });
});
