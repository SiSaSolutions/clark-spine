import { act, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ReviewWaveEmbed, resetRenderedEmbedsForTests } from "./ReviewWaveEmbed";
import {
  REVIEWWAVE_EMBED_IDS,
  REVIEWWAVE_LOADER_SRC,
} from "@/lib/integrations/reviewwave";

const labels = {
  region: "Online appointment scheduler",
  loading: "Loading…",
  failedTitle: "Could not load",
  failedBody: "Call us.",
  call: "Call",
};

const loaderScripts = () =>
  Array.from(document.querySelectorAll<HTMLScriptElement>("script")).filter(
    (s) => s.src === REVIEWWAVE_LOADER_SRC,
  );

/**
 * Mimics the vendor loader: inserts its wrapper (with a form) immediately
 * before the `<script data-id>` element, as reviewwave.js does.
 */
function vendorRenders(script: HTMLScriptElement) {
  const wrap = document.createElement("div");
  wrap.className = "rw-embed-wrap";
  wrap.dataset.id = "generated";
  wrap.appendChild(document.createElement("form"));
  script.parentNode?.insertBefore(wrap, script);
}

const reload = vi.fn();

beforeEach(() => {
  resetRenderedEmbedsForTests();
  reload.mockReset();
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { ...window.location, reload },
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("ReviewWaveEmbed", () => {
  it("appends a fresh loader script with the embed ID and the CSP nonce", () => {
    render(<ReviewWaveEmbed widget="scheduler" nonce="abc123" labels={labels} />);
    const [script] = loaderScripts();
    expect(loaderScripts()).toHaveLength(1);
    expect(script?.getAttribute("data-id")).toBe(REVIEWWAVE_EMBED_IDS.scheduler);
    expect(script?.nonce).toBe("abc123");
    expect(script?.charset).toBe("utf-8");
    // Inside the dedicated host, so the vendor inserts its markup there.
    expect(script?.parentElement?.getAttribute("data-embed")).toBe("scheduler");
    expect(screen.getByRole("status")).toHaveTextContent("Loading…");
  });

  it("server-renders without a loading claim or the vendor script", () => {
    const html = renderToString(
      <ReviewWaveEmbed widget="scheduler" nonce="n0nce" labels={labels} />,
    );
    expect(html).toContain('aria-busy="false"');
    expect(html).not.toContain(labels.loading);
    expect(html).not.toContain("<script");
  });

  it("clears the loading state once the vendor renders a form", async () => {
    render(<ReviewWaveEmbed widget="scheduler" nonce="n" labels={labels} />);
    await act(async () => vendorRenders(loaderScripts()[0]!));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("reserves space only while loading, then lets the widget size itself", async () => {
    render(<ReviewWaveEmbed widget="intake" nonce="n" labels={labels} />);
    const host = document.querySelector("[data-embed]")!;
    expect(host).toHaveClass("min-h-[36rem]");
    await act(async () => vendorRenders(loaderScripts()[0]!));
    expect(host).not.toHaveClass("min-h-[36rem]");
  });

  it("shows the telephone fallback when the loader fails to download", async () => {
    render(<ReviewWaveEmbed widget="intake" nonce="n" labels={labels} />);
    await act(async () => {
      loaderScripts()[0]!.dispatchEvent(new Event("error"));
    });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Could not load");
    expect(alert.querySelector('a[href^="tel:"]')).not.toBeNull();
  });

  it("treats a loader that never renders as failed after the timeout", () => {
    vi.useFakeTimers();
    render(
      <ReviewWaveEmbed widget="scheduler" nonce="n" labels={labels} timeoutMs={1000} />,
    );
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("removes the script and the vendor markup on unmount", async () => {
    const { unmount } = render(
      <ReviewWaveEmbed widget="scheduler" nonce="n" labels={labels} />,
    );
    await act(async () => vendorRenders(loaderScripts()[0]!));
    unmount();
    expect(loaderScripts()).toHaveLength(0);
    expect(document.querySelector(".rw-embed-wrap")).toBeNull();
  });

  it("mounts the second widget sharing the same loader (no src dedupe)", async () => {
    const first = render(
      <ReviewWaveEmbed widget="scheduler" nonce="n" labels={labels} />,
    );
    await act(async () => vendorRenders(loaderScripts()[0]!));
    first.unmount();

    render(<ReviewWaveEmbed widget="intake" nonce="n" labels={labels} />);
    const scripts = loaderScripts();
    expect(scripts).toHaveLength(1);
    expect(scripts[0]?.getAttribute("data-id")).toBe(REVIEWWAVE_EMBED_IDS.intake);
    expect(reload).not.toHaveBeenCalled();
  });

  it("reloads the document when a widget already rendered here is re-mounted", async () => {
    const first = render(
      <ReviewWaveEmbed widget="scheduler" nonce="n" labels={labels} />,
    );
    await act(async () => vendorRenders(loaderScripts()[0]!));
    first.unmount();

    render(<ReviewWaveEmbed widget="scheduler" nonce="n" labels={labels} />);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(loaderScripts()).toHaveLength(0);
  });

  it("does not duplicate or reload under Strict Mode double effects", () => {
    render(
      <StrictMode>
        <ReviewWaveEmbed widget="scheduler" nonce="n" labels={labels} />
      </StrictMode>,
    );
    expect(loaderScripts()).toHaveLength(1);
    expect(reload).not.toHaveBeenCalled();
  });
});

describe("ReviewWaveEmbed — disabled (non-production default)", () => {
  it("never loads the vendor script and shows the phone alternative", () => {
    render(
      <ReviewWaveEmbed widget="intake" nonce="abc123" labels={labels} enabled={false} />,
    );
    expect(document.querySelector('script[src*="reviewwave"]')).toBeNull();
    const note = screen.getByTestId("embed-disabled");
    expect(note).toHaveAttribute("role", "note");
    expect(note.querySelector('a[href^="tel:"]')).not.toBeNull();
    expect(document.querySelector('[data-embed="intake"]')).toHaveAttribute("hidden");
  });
});
