/**
 * Aloha (ReviewWave) embed configuration — the single source for the vendor
 * loader URLs, the practice's embed IDs, and the origins the Content Security
 * Policy must allow for them.
 *
 * These values are browser-facing embed identifiers supplied by the practice,
 * not secrets. They are deliberately NOT `NEXT_PUBLIC_` environment variables:
 * they are fixed per practice and reviewed with the CSP that allows them.
 *
 * Vendor behavior (inspected from the loaders; see UNVERIFIED.md):
 *  - `reviewwave.js` renders the scheduler and the intake form directly into
 *    the host page (no iframe), inserting its markup immediately before the
 *    `<script data-id>` element that loaded it. It exposes no documented
 *    init/destroy/locale API, so each mount appends a fresh script element and
 *    each unmount removes it together with the rendered markup.
 *  - `chat_embed.js` appends a fixed-position launcher to `<body>`.
 */

export const REVIEWWAVE_LOADER_SRC = "https://cdn.reviewwave.com/js/reviewwave.js";
export const REVIEWWAVE_CHAT_SRC = "https://cdn.reviewwave.com/js/chat_embed.js";

/** Embedded widgets rendered by `reviewwave.js`. */
export type ReviewWaveWidget = "scheduler" | "intake";

export const REVIEWWAVE_EMBED_IDS: Readonly<Record<ReviewWaveWidget, string>> =
  Object.freeze({
    scheduler: "114919a20c8f5a8a84d51be2ddd96a7ea3a98",
    intake: "1149186218c737f42429eaf7b9c955d9556d0",
  });

export const REVIEWWAVE_CHAT_ID = "4be68c2c76cb8f";

/**
 * The chat loader is deferred so the launcher does not appear the moment a
 * page opens: it loads after this delay, or on the visitor's first scroll,
 * pointer press, or key press — whichever comes first. Aloha offers no setting
 * to delay its greeting (Dec 2026), so the whole launcher is deferred here.
 */
export const REVIEWWAVE_CHAT_DELAY_MS = 6000;
export const REVIEWWAVE_CHAT_EARLY_LOAD_EVENTS = [
  "scroll",
  "pointerdown",
  "keydown",
] as const;

/**
 * Origins the parent page contacts for the embeds, by CSP directive. Each is a
 * precise origin observed in the vendor loaders and the embed configuration:
 *  - cdn.reviewwave.com — loader scripts, widget stylesheets, signature pad,
 *    vendor logo images, and the vendor privacy-policy frame.
 *  - rw-embed-data.s3.amazonaws.com — per-embed configuration script.
 *  - rw-forms.s3.amazonaws.com — e-signature terms script used by the intake.
 *  - app.reviewwave.com — XHR endpoints for availability, form definitions,
 *    submissions, and chat messages.
 *
 * Scripts are trusted through the nonce + 'strict-dynamic' (the hosts in
 * `script` are the CSP Level 2 fallback only).
 */
export const REVIEWWAVE_CSP = Object.freeze({
  script: [
    "https://cdn.reviewwave.com",
    "https://rw-embed-data.s3.amazonaws.com",
    "https://rw-forms.s3.amazonaws.com",
  ],
  style: ["https://cdn.reviewwave.com"],
  connect: ["https://app.reviewwave.com"],
  img: ["https://cdn.reviewwave.com"],
  /**
   * The chat loader hard-codes one `http://cdn.reviewwave.com/…` image. Over
   * HTTPS, `upgrade-insecure-requests` upgrades it to the https origin above;
   * on a plain-HTTP server (`next dev`/`next start`) there is no upgrade, so
   * this exact origin is allowed for images on such servers only.
   */
  imgInsecureLocal: ["http://cdn.reviewwave.com"],
  frame: ["https://cdn.reviewwave.com"],
} as const);
