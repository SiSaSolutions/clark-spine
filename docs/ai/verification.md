# Verification

The single authority for which checks to run. Pick by scope **and** risk; a small diff in a shared file can need broad checks.

## Commands

- `npm run lint` — ESLint over `.`. Appending a file does not narrow it. For one file: `npx eslint "src/app/[locale]/about/page.tsx"` (quote `[locale]`).
- `npm run typecheck` — project `tsc --noEmit`. Never substitute a single-file compile that ignores `tsconfig.json`.
- `npm test` — full Vitest suite. Focused: `npm test -- src/components/integrations/ReviewWaveEmbed.test.tsx`.
- `npm run check:i18n` — dictionary gate (not `src/emails/copy.ts`).
- `npm run email:qa` — email screenshot matrix (clients × widths × light/dark); run after any `src/emails/` change. Real-inbox checks: `docs/email-qa.md`.
- `npm run build` — runs `check:i18n`, then `next build` (with its lint/type checks; do not disable them). Font downloads may need network.

**Full gate** (defined once here): `npm run lint && npm run typecheck && npm test && npm run build`. Skip a standalone `check:i18n` when this build runs on the same input.

Prettier ignores `*.md`; `format:check` says nothing about Markdown.

## Matrix

| Change class | Required |
| --- | --- |
| Markdown / workflow docs | Paths, links, commands, imports, consistency, diff scope. No app tests, build, or screenshots by default. |
| Copy / localization / resources | `check:i18n`, relevant content/resource tests, `UNVERIFIED.md` status, rendered output in both locales. Add `typecheck` when keys, shapes, or typed consumers change. |
| Local UI / behavior | `lint`, `typecheck`, relevant tests; regression test for real behavior changes; scoped screenshots and interaction checks. |
| Contact form / vendor embeds / security / email / shared contracts | Trace callers and failure paths, mocked vendor tests, full gate once on the finished change, plus a live browser pass (console + `securitypolicyviolation`, blocked-vendor fallback) without submitting anything. State coverage gaps. |
| Global styles, layout, routing, dependencies, config | Full gate; broad route/visual checks. Global visual impact → `npm run screenshots:all`. |
| Release / deploy prep | Full gate on the final revision, plus visual, accessibility, security, and real-environment checks (README "Browser-dependent audits", device matrix). Unit tests alone are not production readiness. |

## What tests cover

Contact form schema, error mapping, inline success and rate-limit UI (`InquiryForm`, mocked fetch/Turnstile), Turnstile verification, rate limiting, `pickRecipient` (with a supplied Boolean), email helpers, Aloha embed config, mounting/readiness/failure/cleanup/remount (`ReviewWaveEmbed`, mocked vendor), single chat injection, legacy redirects, security headers/CSP origins, locales, SEO metadata and structured data, Patient Center content and insurance, `MobileNav` (including the overlay marker), `EducationCredentials`, `FaqAccordion`, `PracticeLocationGallery`/lightbox.

Also: the contact route handler with mocked siteverify/email (`src/app/api/inquiry/route.test.ts`), host-based indexing, robots.txt, and public URL generation.

**Not covered:** real email/Turnstile/Upstash providers, the live vendor widgets (rendering, language, booking/submission/chat behavior), email-safety environment classification (`NODE_ENV`). These need a real browser; mocked tests are not proof of the live integration.

## Visual QA (`scripts/visual-qa/`)

- Commands: `npm run screenshots:dry -- about` (plan only), `npm run screenshots -- about` or `-- about,en`, `npm run screenshots -- mobile-menu`, `npm run screenshots:changed`, `npm run screenshots:all`.
- Prefer a targeted scope, or dry-run `--changed` and review its reasons first. `--changed` sees every worktree change, including unrelated user work. `none` and `unknown` classifications are heuristics; follow imports and set scope manually.
- Build once (`npm run build`), then run with `VISUAL_QA_START=1` (starts `next start`; does not build) or an already-running server. Reuse that build for the pass.
- Never run `screenshots:reset` or `screenshots:clean` unless a full wipe is explicitly requested.
- Coverage: viewport captures of eight pages (including `/schedule` and `/patient-forms`) × locales × viewports plus the mobile-menu state, with overflow/image/logo/console/layout assertions, embed-host + phone checks on the embed pages, the Contact form's presence, Patient Center action links, and single chat launcher. Vendor widgets load from the network, so captures depend on it. No pixel diffing. Privacy, not-found, below-the-fold content, FAQ, gallery, widget rendering, and fallbacks need direct checks when affected.

## Failures

Classify each as environment blocker (browser, network, missing env), pre-existing failure (reproduces on the base revision), or new regression. Report blockers accurately. Never weaken assertions, fake a pass, or rerun an unchanged failing command repeatedly.
