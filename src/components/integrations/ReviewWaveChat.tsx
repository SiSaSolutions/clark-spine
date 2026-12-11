"use client";

import { useEffect } from "react";

import { REVIEWWAVE_CHAT_ID, REVIEWWAVE_CHAT_SRC } from "@/lib/integrations/reviewwave";

const CHAT_SCRIPT_SELECTOR = `script[src="${REVIEWWAVE_CHAT_SRC}"]`;

/**
 * Loads the Aloha (ReviewWave) web-chat launcher once per document.
 *
 * Rendered from the shared localized layout. The vendor appends a fixed-position
 * launcher to `<body>`; it persists across client-side navigation, so the loader
 * is injected only when no chat script is present yet — re-renders, Strict Mode
 * double effects, and locale switches never add a second launcher. The script
 * carries the per-request CSP nonce. Renders nothing itself.
 */
export function ReviewWaveChat({ nonce }: { nonce: string }) {
  useEffect(() => {
    if (document.querySelector(CHAT_SCRIPT_SELECTOR)) return;
    const script = document.createElement("script");
    script.src = REVIEWWAVE_CHAT_SRC;
    script.type = "text/javascript";
    script.async = true;
    script.setAttribute("data-id", REVIEWWAVE_CHAT_ID);
    if (nonce) script.nonce = nonce;
    document.body.appendChild(script);
    // Intentionally no cleanup: the launcher is document-wide and the vendor
    // offers no teardown API.
  }, [nonce]);

  return null;
}
