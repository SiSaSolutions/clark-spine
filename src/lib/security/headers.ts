/**
 * Centralized security-header definitions.
 *
 * Split into two concerns:
 *  - `staticSecurityHeaders()` — request-independent headers applied via
 *    `next.config.ts` `headers()`.
 *  - `buildContentSecurityPolicy()` — the per-request CSP built in the proxy (src/proxy.ts)
 *    with a fresh nonce so we never need `unsafe-inline` for scripts.
 *
 * Third-party origins: the Aloha (ReviewWave) scheduler, patient intake, and
 * chat embeds (origins centralized in `@/lib/integrations/reviewwave`),
 * Cloudflare Turnstile on the Contact page form (script + frame), and the
 * Google Maps embed on the Contact page (frame only). Email (Resend) and rate
 * limiting (Upstash) are server-side only, so they are absent from the policy.
 */

import { REVIEWWAVE_CSP } from "../integrations/reviewwave";

const TURNSTILE_ORIGIN = "https://challenges.cloudflare.com";
/** Keyless Google Maps embed iframe on the Contact page. */
const GOOGLE_MAPS_FRAME = "https://www.google.com";

/**
 * Permissions-Policy: deny powerful features the site never uses.
 */
const PERMISSIONS_POLICY = [
  "accelerometer=()",
  "autoplay=()",
  "camera=()",
  "display-capture=()",
  "encrypted-media=()",
  "fullscreen=(self)",
  "geolocation=()",
  "gyroscope=()",
  "magnetometer=()",
  "microphone=()",
  "midi=()",
  "payment=()",
  "picture-in-picture=()",
  "usb=()",
].join(", ");

/**
 * HSTS: enforce HTTPS for two years including subdomains. Deliberately NOT a
 * static header — the proxy sends it only on responses served over HTTPS (see
 * `isHttpsRequest`). Keying it on NODE_ENV is not enough: `npm start` runs a
 * production build over plain http://localhost, and Safari/WebKit applies HSTS
 * to `localhost` and persists it for the full max-age, upgrading every request
 * to https:// and breaking all asset loads until the entry is manually purged.
 */
export const HSTS_VALUE = "max-age=63072000; includeSubDomains; preload";

/**
 * True when the request reached the app over HTTPS. Vercel terminates TLS at
 * the edge and forwards `x-forwarded-proto: https`; the URL protocol covers
 * direct HTTPS. Plain-HTTP local servers (`next dev` / `next start`) are false.
 */
export function isHttpsRequest(url: URL, forwardedProto: string | null): boolean {
  const proto = forwardedProto?.split(",")[0]?.trim().toLowerCase();
  return proto === "https" || url.protocol === "https:";
}

export function staticSecurityHeaders(): { key: string; value: string }[] {
  return [
    { key: "X-Content-Type-Options", value: "nosniff" },
    // Defense-in-depth against clickjacking alongside CSP `frame-ancestors`.
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: PERMISSIONS_POLICY },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    { key: "X-DNS-Prefetch-Control", value: "off" },
  ];
}

/**
 * Build a strict, nonce-based Content-Security-Policy string.
 *
 * @param nonce  Per-request random nonce, also attached to Next.js's inline
 *               bootstrap scripts.
 * @param isDev  In development Next.js needs `unsafe-eval` for React Refresh /
 *               HMR and `ws:` for the dev socket. These relaxations are
 *               DEV-ONLY and never emitted in production.
 * @param isHttps  Whether the request was served over HTTPS. Controls
 *               `upgrade-insecure-requests`, which must never reach a plain-HTTP
 *               origin (Safari would rewrite every asset to https://localhost).
 */
export function buildContentSecurityPolicy(
  nonce: string,
  isDev: boolean,
  isHttps: boolean,
): string {
  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    // Allows nonced scripts to load additional scripts they trust (Next chunks).
    "'strict-dynamic'",
    // CSP Level 2 fallback only: browsers that honor 'strict-dynamic' ignore
    // host sources and trust vendor scripts through the nonce chain instead.
    TURNSTILE_ORIGIN,
    ...REVIEWWAVE_CSP.script,
    ...(isDev ? ["'unsafe-eval'"] : []),
  ];

  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "base-uri": ["'self'"],
    "script-src": scriptSrc,
    // Tailwind/Next inject a small amount of inline style; `unsafe-inline` for
    // styles only (not scripts) is an accepted, low-risk trade-off documented
    // in the README. Style injection cannot execute code.
    "style-src": ["'self'", "'unsafe-inline'", ...REVIEWWAVE_CSP.style],
    "img-src": [
      "'self'",
      "data:",
      "blob:",
      ...REVIEWWAVE_CSP.img,
      ...(isHttps ? [] : REVIEWWAVE_CSP.imgInsecureLocal),
    ],
    "font-src": ["'self'", "data:"],
    "connect-src": [
      "'self'",
      ...REVIEWWAVE_CSP.connect,
      ...(isDev ? ["ws:", "wss:"] : []),
    ],
    "frame-src": [TURNSTILE_ORIGIN, GOOGLE_MAPS_FRAME, ...REVIEWWAVE_CSP.frame],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
    "object-src": ["'none'"],
    "worker-src": ["'self'", "blob:"],
    "manifest-src": ["'self'"],
    // Upgrade http subresources to https only when the page itself was served
    // over HTTPS. On a plain-HTTP server (`next dev` or `next start`) this would
    // rewrite every asset request to https://localhost — which speaks no TLS —
    // breaking styles and scripts entirely (Safari does not exempt localhost).
    ...(isHttps && !isDev ? { "upgrade-insecure-requests": [] } : {}),
  };

  return Object.entries(directives)
    .map(([key, values]) => (values.length ? `${key} ${values.join(" ")}` : key))
    .join("; ");
}
