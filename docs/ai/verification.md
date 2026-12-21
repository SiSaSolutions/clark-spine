# Verification

The single authority for which checks to run. Pick by scope **and** risk; a small diff in a shared file can need broad checks.

## Commands

- `npm run lint` — ESLint over `.`. Appending a file does not narrow it. For one file: `npx eslint "src/app/[locale]/about/page.tsx"` (quote `[locale]`).
- `npm run typecheck` — project `tsc --noEmit`. Never substitute a single-file compile that ignores `tsconfig.json`. On a fresh checkout (no `next-env.d.ts` yet), run `NEXT_DIST_DIR=.next-verify npx next typegen` first, as CI does.
- `npm test` — full Vitest suite. Focused: `npm test -- src/components/integrations/ReviewWaveEmbed.test.tsx`.
- `npm run check:i18n` — dictionary gate (not `src/emails/copy.ts`).
- `npm run email:qa` — email screenshot matrix (clients × widths × light/dark); run after any `src/emails/` change. Real-inbox checks: `docs/email-qa.md`.
- `npm run build` — runs `check:i18n`, `lint`, then `next build` (with its type check; do not disable either). Next.js 16 no longer lints during `next build`, so the script runs lint first. Font downloads may need network. Overwrites `.next`: if a `next dev`/`next start` is running, use `npm run build:verify` (same build into `.next-verify`) instead.
- `npm run audit:gate` — production advisory gate (CI runs it); dependency changes must pass it or add a reviewed, expiring allow-list entry.
- `npm run test:e2e` — after `build:verify`: Contact flow in a real browser against `next start` on 127.0.0.1 with capture-only email, in-server egress guard, stubbed Turnstile/Aloha; both locales. Also checks rendering: content visible with JavaScript disabled, page metadata in `<head>` for Googlebot, and the localized 404 (status, title, phone). Needs `npx playwright install chromium` once.

**Full gate** (defined once here): `npm run lint && npm run typecheck && npm test && npm run build`. Skip a standalone `check:i18n` when this build runs on the same input.

Prettier ignores `*.md`; `format:check` says nothing about Markdown.

## Matrix

| Change class | Required |
| --- | --- |
| Markdown / workflow docs | Paths, links, commands, imports, consistency, diff scope. No app tests, build, or screenshots by default. |
| Copy / localization / resources | `check:i18n`, relevant content/resource tests, `UNVERIFIED.md` status, rendered output in both locales. Add `typecheck` when keys, shapes, or typed consumers change. |
| Local UI / behavior | `lint`, `typecheck`, relevant tests; regression test for real behavior changes; scoped screenshots and interaction checks. |
| Contact form / vendor embeds / security / email / shared contracts | Trace callers and failure paths, mocked vendor tests, full gate once on the finished change, plus `npm run build:verify && npm run test:e2e` (console + `securitypolicyviolation`, blocked-vendor fallbacks, captured email). Never submit to live Aloha. State coverage gaps. |
| Global styles, layout, routing, dependencies, config | Full gate; broad route/visual checks. Global visual impact → `npm run screenshots:all`. |
| Release / deploy prep | Full gate on the final revision, plus visual, accessibility, security, and real-environment checks (README "Browser-dependent audits", device matrix). Unit tests alone are not production readiness. |

## What tests cover

Contact form schema, error mapping, inline success, preserved input, and error states (`InquiryForm`, mocked fetch/Turnstile), deployment classification from env maps (`deployment.test.ts`), Turnstile verification incl. hostname/action binding and retries, rate limiting incl. the installed Upstash SDK's timeout (`rate-limit.sdk.test.ts`), request guard (media type, Fetch Metadata/Origin, byte-bounded streams), outgoing Resend requests per delivery mode, partial/ambiguous outcomes, idempotency (`email.test.ts`), email templates, Aloha embed config, mounting/readiness/failure/cleanup/remount (`ReviewWaveEmbed`, mocked vendor), single chat injection, legacy redirects, security headers/CSP origins, locales, SEO metadata and structured data, Patient Center content and insurance, `MobileNav` (including the overlay marker), `EducationCredentials`, `FaqAccordion`, `PracticeLocationGallery`/lightbox.

Also: the contact route through real modules with only HTTP stubbed — replay, concurrency, provider failure, zero sends on every rejection (`src/app/api/inquiry/route.test.ts`); the browser path in `scripts/e2e/contact-flow.mjs` (plus no-JavaScript visibility, `<head>` metadata, and the 404 page); host-based indexing, robots.txt, and public URL generation.

**Not covered:** real email/Turnstile/Upstash providers and their account settings, Vercel's proxy headers and runtime variables, DNS/deliverability, the live vendor widgets (rendering, language, booking/submission/chat behavior). Mocked tests are not proof of the live integration; see `docs/release-checklist.md`.

## Visual QA (`scripts/visual-qa/`)

- Commands: `npm run screenshots:dry -- about` (plan only), `npm run screenshots -- about` or `-- about,en`, `npm run screenshots -- mobile-menu`, `npm run screenshots:changed`, `npm run screenshots:all`.
- Prefer a targeted scope, or dry-run `--changed` and review its reasons first. `--changed` sees every worktree change, including unrelated user work. `none` and `unknown` classifications are heuristics; follow imports and set scope manually.
- Build once (`npm run build`), then run with `VISUAL_QA_START=1` (starts `next start`; does not build) or an already-running server. Reuse that build for the pass.
- Never run `screenshots:reset` or `screenshots:clean` unless a full wipe is explicitly requested.
- Coverage: viewport captures of eight pages (including `/schedule` and `/patient-forms`) × locales × viewports plus the mobile-menu state, with overflow/image/logo/console/layout assertions, embed-host + phone checks on the embed pages, the Contact form's presence, Patient Center action links, and single chat launcher. Vendor widgets load from the network, so captures depend on it. The incremental suite does no pixel diffing; widget rendering and live fallbacks need direct checks when affected.

## Parity (`scripts/parity/`, `screenshots:compare`)

For changes that must be invisible (dependency/framework upgrades, refactors): build and serve the base commit and the change with `npm run parity -- build|serve`, then run `screenshots:compare` (full-page pixel diff of every page incl. privacy and 404, both locales, 11 viewports, plus menu/FAQ/lightbox/skip-link/validation/Turnstile-unavailable states), `parity -- http`, `parity -- behavior`, and, for runtime changes, `parity -- perf`. Commands and flags: README "Baseline-vs-candidate parity". Rules: run an A/A comparison first after any machine/browser/Node change; each probe's `--plant` control must fail; any difference is investigated and fixed at its source or reported with evidence — never masked, thresholded away, or "fixed" by editing a stored baseline (`artifacts/screenshots/baseline/<commit>/` is write-once).

## Failures

Classify each as environment blocker (browser, network, missing env), pre-existing failure (reproduces on the base revision), or new regression. Report blockers accurately. Never weaken assertions, fake a pass, or rerun an unchanged failing command repeatedly.
