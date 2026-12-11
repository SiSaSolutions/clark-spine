# Security overview

This document summarizes the security posture of the Clark Spine and Pain
Relief website and the controls implemented against the OWASP Top 10.

## Controls

| Area | Control |
| --- | --- |
| Transport | HSTS (2 years, `includeSubDomains`, `preload`). HTTPS enforced by Vercel. |
| Content-Security-Policy | Per-request **nonce-based** CSP with `strict-dynamic`. No `unsafe-eval`/`unsafe-inline` for scripts (dev adds `unsafe-eval` only, for React Refresh). Built in `src/middleware.ts`. |
| Clickjacking | CSP `frame-ancestors 'none'` + `X-Frame-Options: DENY`. |
| MIME sniffing | `X-Content-Type-Options: nosniff`. |
| Referrer / features | `Referrer-Policy: strict-origin-when-cross-origin`; restrictive `Permissions-Policy`; `Cross-Origin-Opener-Policy: same-origin`. |
| Secrets | `src/lib/env.ts` is `server-only` and validates config; only `NEXT_PUBLIC_`-prefixed values reach the browser. Embed IDs are public identifiers. |
| Patient data | The only first-party form is the general Contact form (`/api/inquiry`), which emails the office and stores nothing; it asks users not to send medical details. Scheduling, intake, and chat input goes to vendor-hosted Aloha (ReviewWave) widgets and is never received, stored, emailed, or logged by the site. No analytics observe form or widget input. Legal/BAA status is unverified (see `UNVERIFIED.md`). |
| Input validation | Shared Zod schema (`src/lib/schemas/inquiry.ts`) on client **and** server. Names reject digits/CR/LF; message length bounded. |
| Injection (email header) | Names/emails reject CR/LF; `reply-to` uses the validated sender email; recipients are server-controlled. |
| CSRF | State-changing endpoint is a same-origin `fetch` POST requiring a JSON content type and a valid single-use Turnstile token; no cookie-based auth to forge. |
| Bot / automation | Server-side Cloudflare Turnstile verification + honeypot field. |
| Rate limiting | Upstash Redis sliding window (serverless-safe). Fails **closed** in production/preview; a documented bypass applies only in local development when unconfigured. |
| Request hardening | POST-only, `application/json` required, 16 KB body cap, safe JSON parsing, `Cache-Control: no-store`. |
| Logging | No tokens, API keys, provider payloads, or message bodies are logged. Errors carry a correlation id; user-facing errors are generic. |
| Third-party script trust | Vendor loaders (`src/lib/integrations/reviewwave.ts`) are injected by first-party code carrying the per-request nonce; their dependent scripts are trusted via `strict-dynamic`. The vendor renders into the host page (no iframe) and has full DOM access there — an accepted supply-chain trust in the provider. Scripts are not proxied or rewritten. |
| XSS | React auto-escaping; no `dangerouslySetInnerHTML` except escaped JSON-LD. No user HTML is rendered by first-party code. |
| Open redirect | Locale routing only ever redirects to an allow-listed locale segment; retired `/inquiry` paths redirect (308) to the fixed localized `/schedule` path. |
| Indexing | Only the host of `NEXT_PUBLIC_SITE_URL` is indexable; all other hosts get `X-Robots-Tag: noindex` + robots `noindex` meta (`src/lib/seo/indexing.ts`). robots.txt stays crawlable so the directive can be read. Public URLs never come from the Host header. |

### Third-party CSP origins (Aloha rows derived from the vendor loaders and observed parent-page requests)

| Directive | Added origin | Why |
| --- | --- | --- |
| `script-src` | `https://challenges.cloudflare.com` | CSP Level 2 fallback for the Turnstile script on the Contact form. |
| `frame-src` | `https://challenges.cloudflare.com` | Turnstile challenge frame. |
| `script-src` | `https://cdn.reviewwave.com`, `https://rw-embed-data.s3.amazonaws.com`, `https://rw-forms.s3.amazonaws.com` | CSP Level 2 fallback only (ignored under `strict-dynamic`): loaders + signature pad, per-embed config script, e-signature terms script. |
| `style-src` | `https://cdn.reviewwave.com` | `reviewwave.css`, `chat_embed.css`. |
| `img-src` | `https://cdn.reviewwave.com` (+ `http://cdn.reviewwave.com` on plain-HTTP servers only) | Vendor logo/avatar/provider images; the chat hard-codes one `http://` image that `upgrade-insecure-requests` upgrades over HTTPS. |
| `connect-src` | `https://app.reviewwave.com` | Scheduler availability/booking, form definitions/submissions, chat messages (from loader code; not exercised in testing because it requires entering data). |
| `frame-src` | `https://cdn.reviewwave.com` | Vendor privacy-policy frame (observed). `https://www.google.com` remains for the Contact map. |

Unchanged: `frame-ancestors 'none'`, `form-action 'self'`, no production `unsafe-eval`, no script `unsafe-inline`, no wildcards. The success state of the Contact form is inline (no success URL); the retired `/inquiry` page and thank-you URLs redirect to `/schedule`. If the practice enables Aloha CAPTCHA, its loader adds `cdn.jsdelivr.net` (Altcha module) and `captcha.getaloha.com`, which would need a reviewed CSP change; inline scripts in vendor confirmation HTML would be blocked by design.

## Accepted residual risk

- **`postcss` moderate advisory (GHSA-qx2v-qp2m-jg93)** — present transitively via
  Next.js's **build-time** bundled copy (`next/node_modules/postcss`). It is not
  reachable at runtime and requires stringifying attacker-controlled CSS, which
  this application never does. `npm audit fix --force` would downgrade Next.js to
  v9 (unacceptable). Re-evaluate when Next.js bumps its bundled PostCSS.

## Verification performed in this environment

- Re-run `npm run lint && npm run typecheck && npm test && npm run build` for
  current results; counts in earlier revisions of this file are not current proof.
- Browser checks of the Aloha integration (Dec 2026): CSP violation and console
  monitoring on every page in both locales, blocked-vendor and no-JavaScript
  fallbacks, legacy redirect status codes. Contact form API after moving the
  form to `/contact`: 405 (GET), 415 (non-JSON), 413 (oversized), `no-store`;
  without Upstash configured the production build fails closed (429) before the
  400/422/honeypot stages, which are covered by unit tests only.

## Requires a browser/real-device environment (pre-deploy)

- Automated accessibility audit (axe), Lighthouse (mobile + desktop),
  screen-reader passes, and real-device responsive testing. See README for the
  exact commands and viewport matrix.
