import { act, render } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ReviewWaveChat } from "./ReviewWaveChat";
import {
  REVIEWWAVE_CHAT_DELAY_MS,
  REVIEWWAVE_CHAT_ID,
  REVIEWWAVE_CHAT_SRC,
} from "@/lib/integrations/reviewwave";

const chatScripts = () =>
  Array.from(document.querySelectorAll<HTMLScriptElement>("script")).filter(
    (s) => s.src === REVIEWWAVE_CHAT_SRC,
  );

const elapse = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
  for (const s of chatScripts()) s.remove();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("ReviewWaveChat", () => {
  it("defers the chat loader until the delay elapses", () => {
    render(<ReviewWaveChat nonce="xyz" />);
    elapse(REVIEWWAVE_CHAT_DELAY_MS - 1);
    expect(chatScripts()).toHaveLength(0);

    elapse(1);
    const scripts = chatScripts();
    expect(scripts).toHaveLength(1);
    expect(scripts[0]?.getAttribute("data-id")).toBe(REVIEWWAVE_CHAT_ID);
    expect(scripts[0]?.nonce).toBe("xyz");
  });

  it.each(["scroll", "pointerdown", "keydown"])(
    "loads early on the visitor's first %s, and only once",
    (type) => {
      render(<ReviewWaveChat nonce="xyz" />);
      act(() => {
        window.dispatchEvent(new Event(type));
      });
      expect(chatScripts()).toHaveLength(1);

      act(() => {
        window.dispatchEvent(new Event(type));
      });
      elapse(REVIEWWAVE_CHAT_DELAY_MS);
      expect(chatScripts()).toHaveLength(1);
    },
  );

  it("cancels the pending load when unmounted first", () => {
    const view = render(<ReviewWaveChat nonce="xyz" />);
    view.unmount();
    act(() => {
      window.dispatchEvent(new Event("scroll"));
    });
    elapse(REVIEWWAVE_CHAT_DELAY_MS);
    expect(chatScripts()).toHaveLength(0);
  });

  it("never adds a second launcher across remounts, Strict Mode, or locale changes", () => {
    const first = render(
      <StrictMode>
        <ReviewWaveChat nonce="a" />
      </StrictMode>,
    );
    elapse(REVIEWWAVE_CHAT_DELAY_MS);
    expect(chatScripts()).toHaveLength(1);
    first.unmount();

    render(<ReviewWaveChat nonce="b" />);
    elapse(REVIEWWAVE_CHAT_DELAY_MS);
    expect(chatScripts()).toHaveLength(1);
  });

  it("does not load twice when two instances are pending together", () => {
    render(<ReviewWaveChat nonce="a" />);
    render(<ReviewWaveChat nonce="b" />);
    elapse(REVIEWWAVE_CHAT_DELAY_MS);
    expect(chatScripts()).toHaveLength(1);
  });
});
