"use client";

import { Phone } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { practice } from "@/data/practice";
import {
  REVIEWWAVE_EMBED_IDS,
  REVIEWWAVE_LOADER_SRC,
  type ReviewWaveWidget,
} from "@/lib/integrations/reviewwave";
import { useHydrated } from "@/lib/use-hydrated";

export interface ReviewWaveEmbedLabels {
  /** Accessible name for the region that holds the widget. */
  region: string;
  loading: string;
  failedTitle: string;
  failedBody: string;
  call: string;
}

/**
 * "idle" = server render / no JavaScript: nothing claims to be loading.
 * "disabled" = live widgets are off for this deployment (non-production
 * default, see src/lib/deployment.ts): the vendor script never loads and the
 * phone fallback is shown instead.
 */
type Status = "idle" | "loading" | "ready" | "failed" | "disabled";

/** How long to wait for the vendor to render before showing the fallback. */
export const EMBED_TIMEOUT_MS = 20_000;

/**
 * Embed IDs the vendor has rendered in this document. The loader initializes
 * an ID only once per page load (its cached config makes later scripts with
 * the same `data-id` a no-op), so a second mount in the same document cannot
 * render. Our own record — never vendor globals — decides when to reload.
 */
const renderedInDocument = new Set<string>();

/** Test-only reset of the module-level record. */
export function resetRenderedEmbedsForTests(): void {
  renderedInDocument.clear();
}

/**
 * Mounts an Aloha (ReviewWave) `reviewwave.js` widget — the online scheduler or
 * the patient intake form — into a dedicated host element.
 *
 * The vendor renders into the host page (no iframe), inserting its markup
 * right before the `<script data-id>` element. Each mount appends a NEW script
 * element (never `next/script`, which dedupes by `src` and would stop a
 * second widget that shares this loader from running) carrying the
 * per-request CSP nonce. Unmount removes the script and everything the vendor
 * rendered into the host.
 *
 * Readiness: the vendor exposes no documented ready event, so the widget is
 * considered rendered once its wrapper contains a form. A script error or a
 * timeout shows a localized fallback with the office telephone.
 */
export function ReviewWaveEmbed({
  widget,
  nonce,
  labels,
  timeoutMs = EMBED_TIMEOUT_MS,
  enabled = true,
}: {
  widget: ReviewWaveWidget;
  nonce: string;
  labels: ReviewWaveEmbedLabels;
  timeoutMs?: number;
  /** False keeps the live vendor widget (real practice account) unloaded. */
  enabled?: boolean;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const embedId = REVIEWWAVE_EMBED_IDS[widget];
  const hydrated = useHydrated();
  // The settled result of a mount, tagged with the inputs it belongs to, so
  // new inputs start over as "loading". Until then the status is derived:
  // "idle" on the server, during hydration, and before a same-document
  // reload; "loading" once the browser mounts the widget.
  const runKey = `${embedId}|${nonce}|${timeoutMs}`;
  const [outcome, setOutcome] = useState<{
    runKey: string;
    status: "ready" | "failed";
  } | null>(null);
  const status: Status = !enabled
    ? "disabled"
    : outcome?.runKey === runKey
      ? outcome.status
      : hydrated && !renderedInDocument.has(embedId)
        ? "loading"
        : "idle";

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !enabled) return;

    // Re-mounted in a document where the vendor already rendered this ID
    // (e.g. browser back/forward through client routing): it cannot render
    // again here, so load the page as a fresh document instead.
    if (renderedInDocument.has(embedId)) {
      window.location.reload();
      return;
    }

    const key = `${embedId}|${nonce}|${timeoutMs}`;
    let settled = false;

    const settle = (next: "ready" | "failed") => {
      if (settled) return;
      settled = true;
      observer.disconnect();
      window.clearTimeout(timer);
      if (next === "ready") renderedInDocument.add(embedId);
      setOutcome({ runKey: key, status: next });
    };

    const isRendered = () => host.querySelector(".rw-embed-wrap form") !== null;

    const observer = new MutationObserver(() => {
      if (isRendered()) settle("ready");
    });
    observer.observe(host, { childList: true, subtree: true });

    const timer = window.setTimeout(() => {
      settle(isRendered() ? "ready" : "failed");
    }, timeoutMs);

    const script = document.createElement("script");
    script.src = REVIEWWAVE_LOADER_SRC;
    script.charset = "utf-8";
    script.async = true;
    script.setAttribute("data-id", embedId);
    if (nonce) script.nonce = nonce;
    script.addEventListener("error", () => settle("failed"));
    host.appendChild(script);

    return () => {
      settled = true;
      observer.disconnect();
      window.clearTimeout(timer);
      host.replaceChildren();
    };
  }, [embedId, nonce, timeoutMs, enabled]);

  return (
    <section aria-label={labels.region} aria-busy={status === "loading"}>
      {status === "loading" ? (
        <p role="status" className="text-ink-soft flex items-center gap-3 py-6">
          <span
            aria-hidden="true"
            className="border-brand-200 border-t-brand-600 inline-block size-5 animate-spin rounded-full border-2 motion-reduce:animate-none"
          />
          {labels.loading}
        </p>
      ) : null}

      {status === "failed" || status === "disabled" ? (
        <div
          role={status === "failed" ? "alert" : "note"}
          className="border-line bg-surface-subtle rounded-lg border p-6"
          data-testid={status === "failed" ? "embed-fallback" : "embed-disabled"}
        >
          <h2 className="text-xl">{labels.failedTitle}</h2>
          <p className="text-ink-soft mt-2">{labels.failedBody}</p>
          <a
            href={practice.phone.href}
            className="text-link hover:text-link-hover mt-4 inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-2 hover:underline"
          >
            <Phone aria-hidden="true" className="size-4" />
            {labels.call} {practice.phone.display}
          </a>
        </div>
      ) : null}

      {/* Vendor-owned subtree: React renders no children here. Space is
          reserved only while loading (so the page does not jump); once the
          widget renders it takes its own height, so a short first step (the
          intake consent screen) leaves no blank gap. */}
      <div
        ref={hostRef}
        data-embed={widget}
        hidden={status === "failed" || status === "disabled"}
        className={status === "ready" ? "min-w-0" : "min-h-[36rem] min-w-0"}
      />
    </section>
  );
}
