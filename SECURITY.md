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
| Secrets | `src/lib/env.ts` is `server-only` and validates config (empty values count as unset); only `NEXT_PUBLIC_`-prefixed values reach the browser. Embed IDs are public identifiers. The Resend client uses a fixed API origin, so an inherited `RESEND_BASE_URL` cannot redirect the key. |
| Deployment identity | `src/lib/deployment.ts` classifies local / CI / preview / production from Vercel metadata plus an explicit `DEPLOYMENT_ENV`, never from `NODE_ENV` or request data. Only real production may send live email or load live Aloha widgets; anything missing or contradictory disables the Contact form (phone fallback). Matrix in `.env.example`. |
| Email delivery | Modes `live` / `redirect` / `capture` / `off` (`src/lib/email.ts`). Non-production can only reach `DEV_EMAIL_OVERRIDE` or local files — never a submitted address, whatever `NODE_ENV` or flags say (tested against the outgoing Resend requests). The visitor confirmation is a fixed template with no submitted content. Each logical submission has a keyed digest; Redis holds only `pending`/`sent` markers under it (120 s / 24 h TTL) and Resend gets per-purpose idempotency keys with deterministic payloads, so double clicks, parallel tabs, and retries after lost responses send once. |
| Patient data | The only first-party form is the general Contact form (`/api/inquiry`), which emails the office and stores nothing; it asks users not to send medical details. Scheduling, intake, and chat input goes to vendor-hosted Aloha (ReviewWave) widgets and is never received, stored, emailed, or logged by the site. No analytics observe form or widget input. Legal/BAA status is unverified (see `UNVERIFIED.md`). |
| Input validation | Shared Zod schema (`src/lib/schemas/inquiry.ts`) on client **and** server. Names reject digits/CR/LF; subject/message are NFC-normalized and stripped of control, zero-width, and bidi-override characters; lengths bounded; Turnstile token ≤ 2048 chars. |
| Injection (email header) | Names/emails reject CR/LF; Resend receives JSON (no raw headers); `reply-to` is the validated visitor email (live) or the controlled inbox (redirect); sender and recipients are server-controlled and re-checked against an allow-list right before the provider call (`src/lib/email-transport.ts`). |
| Browser boundary | `/api/inquiry` requires `Sec-Fetch-Site: same-origin`, or (older browsers) an `Origin` from trusted configuration (never the Host header); requests with neither are rejected (403). Exactly `application/json`. No CORS headers; `OPTIONS` and every non-POST method return 405. This blocks cross-site browser abuse only — scripted clients can send any header, so abuse control rests on rate limits and Turnstile. There is no cookie-based authentication to forge. |
| Bot / automation | Server-side Turnstile verification bound to the configured hostnames and the `contact` action, 5 s timeout, at most one retry with a shared `idempotency_key`; provider outage → 503 (phone fallback), not a captcha error. Cloudflare test keys are accepted on local/CI only. Honeypot field (silent accept, nothing sent). |
| Rate limiting | Upstash Redis sliding windows shared across instances: per client IP (5/10 min, before parsing), per visitor address (3/24 h) and global (40/h) after verification. Identifiers are HMAC digests keyed by `RATE_LIMIT_SALT` (required on hosted deployments). Fails **closed** on missing config, errors, and SDK timeouts (the installed SDK reports a timeout as `success: true, reason: "timeout"`; regression-tested). Bypass only on local/CI with no limiter configured. Client IP comes from Vercel's `x-real-ip`/`x-forwarded-for` only on Vercel; elsewhere those headers are ignored. |
| Request hardening | Body read as a stream with a 16 KB cap on UTF-8 **bytes** (declared or not), stopped as soon as it is crossed, invalid UTF-8 / read errors / stalls rejected; JSON must be an object; every response JSON with `Cache-Control: no-store` and a generic error code; unexpected errors → 500 without details. |
| Logging | No tokens, API keys, addresses, provider payloads, or message bodies are logged (asserted in route tests). Logs carry a random request id or the opaque submission reference; configuration warnings list variable names only. Conditions needing a human use one `[alert] <event>` format (see "Monitoring and automated upkeep"). |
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

Vercel Web Analytics and Speed Insights (`src/components/integrations/VercelInsights.tsx`, rendered on Vercel deployments only) need no new origin: their scripts load from the site's own `/_vercel/...` paths through elements created by trusted code (`'strict-dynamic'`), and their beacons go to the same origin (`connect-src 'self'`). They are cookieless, report the page path only (query strings and fragments stripped, `src/lib/analytics.ts`), and record no custom events — never form or widget input.

Unchanged: `frame-ancestors 'none'`, `form-action 'self'`, no production `unsafe-eval`, no script `unsafe-inline`, no wildcards. The success state of the Contact form is inline (no success URL); the retired `/inquiry` page and thank-you URLs redirect to `/schedule`. If the practice enables Aloha CAPTCHA, its loader adds `cdn.jsdelivr.net` (Altcha module) and `captcha.getaloha.com`, which would need a reviewed CSP change; inline scripts in vendor confirmation HTML would be blocked by design.

## Contact form data flow

| Stage | Runs in | Receives | Persists |
| --- | --- | --- | --- |
| Form, client validation, Turnstile widget | Browser | Cloudflare: widget telemetry, IP | Nothing first-party |
| `/api/inquiry` | Vercel Node function | Full submission | Nothing in the app; function logs hold request ids/references and error codes only (Vercel log retention applies) |
| Turnstile siteverify | Server → Cloudflare | Token, secret, client IP (on Vercel) | Cloudflare's retention |
| Rate limits, duplicate markers | Server → Upstash | Keyed digests only | Sliding-window keys (≤ 2 × window), markers 120 s / 24 h |
| Office notification | Server → Resend → office inbox | Name, email, phone, subject, message | Resend's log retention + the office mailbox, indefinitely |
| Visitor confirmation | Server → Resend → visitor address | Address + fixed text | Resend's log retention + the recipient's mailbox |

"Success" shown to the visitor means Resend **accepted** the office notification (or the local sink captured it). It is not proof of inbox delivery; Resend delivery events/logs are the only evidence of that. An ambiguous provider outcome (timeout, network error, 5xx, 429) is reported as a failure with the office phone; a retry is safe because it reuses the same idempotency key (within Resend's 24 h window). Failures by dependency: Turnstile down → 503 + phone fallback; Upstash down/slow → 503; Resend rejects → 502, nothing sent; Resend ambiguous → 502, possibly sent, retry deduplicated; confirmation fails after the office notification → success (office has the message).

## Third-party script trust (residual)

Aloha's loaders run in the parent document with full DOM access (no iframe); the chat loads on every page in production. A compromised or malicious vendor script could read anything on the page, including what a visitor types into the first-party Contact form. CSP (nonce + `strict-dynamic`) controls which scripts start; it does not sandbox a trusted script. The vendor offers no iframe/isolation option today (Dec 2026); revisit if one appears. Outside production the widgets are not loaded at all (`ALOHA_WIDGETS`). Cloudflare Turnstile runs in a cross-origin iframe plus a loader script on the Contact page only.

## Residual risks

- Distributed abuse: per-IP and per-address limits do not stop many IPs × many addresses; the global ceiling bounds volume and cost, at the price of the form being unavailable (phone fallback) to legitimate visitors while it is exhausted. Visitors behind one shared IP (office NAT, carrier NAT) share the per-IP allowance.
- A confirmation still goes to an address the submitter merely typed (unverified). It contains no submitted content and is capped per address, but its existence can annoy the address owner.
- Turnstile token redemption is not atomic across simultaneous requests; duplicate suppression comes from the Redis marker and provider idempotency instead.
- Visitors can still type medical details into the message; the form warns against it but cannot prevent it. That content reaches Resend and the office inbox. The site makes no HIPAA claim.
- Deployment identity trusts the operator's environment variables. Live sending also requires `VERCEL_PROJECT_ID` to equal the practice project (`PRODUCTION_VERCEL_PROJECT_ID` in `src/lib/deployment.ts`), so forks, copied Vercel projects, and pulled env files do not send; someone who deliberately fakes every one of those variables on another machine still can — an operator action, not a request-controlled one.
- Visitor confirmation (kept by decision, 2026-12-15) and chat on `/contact` (kept by decision, 2026-12-15): the confirmation helps visitors notice a mistyped address; the chat is a text-message widget whose conversations live in SMS, and Aloha code already runs on the more sensitive scheduling/intake pages, so removing it from `/contact` alone would add little. Revisit if the practice prefers the stricter options.

## Monitoring and automated upkeep

| What | Where | Effect |
| --- | --- | --- |
| `[alert] <event>` log lines (throttled to one per event per minute per instance) | `src/lib/ops-alert.ts`; alert rule in Vercel (release checklist) | Form disabled, limiter unavailable, global limit reached, verification unavailable, office/confirmation email failures |
| Daily read-only production check | `.github/workflows/production-health.yml` → `scripts/ops/health-check.mjs` | Opens/updates one issue when the form falls back, headers/CSP/nonce regress, or the API's method handling changes |
| Weekly scheduled CI | `.github/workflows/ci.yml` | Full gate, browser test, advisory gate on `main` without a push |
| Advisory gate with expiring exceptions | `npm run audit:gate`, `scripts/security/audit-allowlist.json` | Blocks unreviewed high/critical production advisories; every exception expires within 180 days |
| Package signatures/attestations | `npm audit signatures` in CI | Fails on tampered registry packages |
| Dependabot version updates (7-day cooldown) and security updates | `.github/dependabot.yml`, repository settings | Fresh releases wait a week; security fixes are not delayed |
| Secret scanning + push protection, CodeQL default setup | Repository settings (enabled 2026-12-15) | Leaked credentials blocked on push; static analysis on PRs/main |
| Branch protection on `main` | Repository settings (enabled 2026-12-15) | `verify` and `advisories` must pass; no force pushes or deletion (admins can bypass in an emergency) |
| Rotation reminder | `.github/workflows/secret-rotation-reminder.yml` | Checklist issue every Jan 1 and Jul 1 |

## Dependency and advisory review

- CI (`.github/workflows/ci.yml`, read-only token, no secrets) runs `npm run audit:gate`: any high/critical production advisory fails unless `scripts/security/audit-allowlist.json` has a reviewed entry with a reason and an expiry ≤ 180 days ahead. Expired entries fail too, so accepted risks return for review automatically. CI also prints the full report and verifies package signatures.
- To accept an advisory: assess reachability, add an entry (id, package, reason, reviewed, expires), and summarize it below. Never `npm audit fix --force`.
- Accepted: none. The allow-list (`scripts/security/audit-allowlist.json`) is empty and `npm audit` reports no advisories (re-checked 2026-12-21 at `next@16.5.3`).
- Resolved 2026-12-21 (Next.js 16 migration): `next` 15.5.31 → 16.5.3, which bundles `postcss@8.5.23` and clears the build-time `postcss`/`source-map-js` advisories accepted on 2026-12-15 (GHSA-qx2v-qp2m-jg93, GHSA-6g55-p6wh-862q, GHSA-fxqj-rqcc-2cmp, GHSA-r28c-9q8g-f849, GHSA-68fv-2mgg-jv7q); their allow-list entries were removed. No GitHub advisory affects 16.5.x (the latest 16.x ranges end at 16.4.4).
- Resolved 2026-12-15 (dependency refresh): `next` → 15.5.31; dev tooling `vitest` 3 → 5 (with `vite` 8 and `@vitejs/plugin-react` 6), `react-email` 4 → 6 with `@react-email/ui` replacing `@react-email/preview-server` (and its bundled `next@15.5.2`), clearing the dev-only vitest/tinypool, preview-server, `glob`, and `minimatch` advisories; semver-compatible runtime updates (`react` 19.3, `resend`, `@upstash/*`). `npm audit` now reports only the accepted `next`/`postcss` entry above.
- Resolved 2026-12-15: `next` 15.5.20 → 15.5.29 (critical/high advisories incl. Image Optimizer RCE and cache poisoning), `zod` → 4.6.7, `sharp` → 0.35.6, `playwright` → 1.66.0, plus semver-compatible transitive fixes.

## Secrets and rotation

No secret values are tracked in Git (history checked 2026-12-15: only `.env.example` placeholders). Real values live in `.env.local` (git-ignored) and Vercel. Rotate `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`, `UPSTASH_REDIS_REST_TOKEN`, and `RATE_LIMIT_SALT` if a developer machine or Vercel account is compromised or a value is pasted anywhere public; rotating `RATE_LIMIT_SALT` only resets rate-limit windows and duplicate markers. A scheduled workflow opens a rotation checklist issue every January and July.

## Verification performed in this environment

Re-run the commands for current results; counts in earlier revisions of this
file are not current proof.

- Full gate plus `npm run test:e2e` (local production build, both locales):
  real form → route → services → captured email, CSP/nonce freshness, no CSP
  violations or console errors, blocked-Turnstile and stubbed-Aloha fallbacks,
  API boundary responses, and zero server egress besides locally answered
  siteverify calls.
- Not provable locally: Vercel proxy/IP headers, production `VERCEL_REGION`
  presence, Turnstile/Resend/Upstash account settings, DNS (SPF/DKIM/DMARC),
  inbox deliverability. See `docs/release-checklist.md`.
- Browser checks of the Aloha integration (Dec 2026, before this change): CSP
  violation and console monitoring on every page in both locales,
  blocked-vendor and no-JavaScript fallbacks.

## Requires a browser/real-device environment (pre-deploy)

- Automated accessibility audit (axe), Lighthouse (mobile + desktop),
  screen-reader passes, and real-device responsive testing. See README for the
  exact commands and viewport matrix.
