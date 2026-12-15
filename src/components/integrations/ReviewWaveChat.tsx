"use client";

import { useEffect } from "react";

import {
  REVIEWWAVE_CHAT_DELAY_MS,
  REVIEWWAVE_CHAT_EARLY_LOAD_EVENTS,
  REVIEWWAVE_CHAT_ID,
  REVIEWWAVE_CHAT_SRC,
} from "@/lib/integrations/reviewwave";

const CHAT_SCRIPT_SELECTOR = `script[src="${REVIEWWAVE_CHAT_SRC}"]`;

/**
 * Loads the Aloha (ReviewWave) web-chat launcher once per document, deferred.
 *
 * Rendered from the shared localized layout. The loader is injected after
 * `REVIEWWAVE_CHAT_DELAY_MS`, or on the visitor's first scroll, pointer press,
 * or key press — whichever comes first. The vendor appends a fixed-position
 * launcher to `<body>`; it persists across client-side navigation, so the loader
 * is injected only when no chat script is present yet (checked when the load
 * fires) — re-renders, Strict Mode double effects, and locale switches never add
 * a second launcher. Unmounting before the load cancels it. The script carries
 * the per-request CSP nonce. Renders nothing itself.
 */
export function ReviewWaveChat({ nonce }: { nonce: string }) {
  useEffect(() => {
    if (document.querySelector(CHAT_SCRIPT_SELECTOR)) return;

    const cancel = () => {
      window.clearTimeout(timer);
      for (const type of REVIEWWAVE_CHAT_EARLY_LOAD_EVENTS) {
        window.removeEventListener(type, load, { capture: true });
      }
    };

    function load() {
      cancel();
      if (document.querySelector(CHAT_SCRIPT_SELECTOR)) return;
      const script = document.createElement("script");
      script.src = REVIEWWAVE_CHAT_SRC;
      script.type = "text/javascript";
      script.async = true;
      script.setAttribute("data-id", REVIEWWAVE_CHAT_ID);
      if (nonce) script.nonce = nonce;
      document.body.appendChild(script);
      // Intentionally no teardown once loaded: the launcher is document-wide
      // and the vendor offers no teardown API.
    }

    const timer = window.setTimeout(load, REVIEWWAVE_CHAT_DELAY_MS);
    // Capture phase so scrolls inside any element also count.
    for (const type of REVIEWWAVE_CHAT_EARLY_LOAD_EVENTS) {
      window.addEventListener(type, load, { capture: true, passive: true });
    }

    return cancel;
  }, [nonce]);

  return null;
}
