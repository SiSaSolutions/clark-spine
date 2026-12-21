# Clark Spine and Pain Relief

Bilingual (English / Spanish) production website for Clark Spine and Pain Relief
— a chiropractic and pain-relief practice in Clark, New Jersey. Built with the
Next.js App Router and optimized for deployment on Vercel.

> **Content status:** Some practice facts and claims still require business
> sign-off before launch. See [`UNVERIFIED.md`](./UNVERIFIED.md). Placeholders
> must never ship to production.

## Tech stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, React Server Components) |
| Language | TypeScript (strict) |
| UI | React 19 |
| Styling | Tailwind CSS v4 (CSS-first tokens) |
| Motion | Framer Motion (reduced-motion aware) |
| Icons | lucide-react |
| Contact form validation | Zod (shared client + server schemas) |
| Contact form email | Resend + React Email |
| Bot protection | Cloudflare Turnstile (server-verified) |
| Rate limiting | Upstash Redis (`@upstash/ratelimit`) |
| Scheduling, patient forms, chat | Aloha (ReviewWave) embeds — vendor-hosted, configured in `src/lib/integrations/reviewwave.ts` |
| Tests | Vitest + Testing Library |

Versions are the newest mutually compatible stable set (see `package.json`;
Node from `.nvmrc`). Held back on purpose, re-check when the constraint lifts:

- ESLint 10: `eslint-plugin-react`, `-import`, and `-jsx-a11y` (bundled by
  `eslint-config-next`) declare ESLint ≤ 9; installing 10 fails `npm ls`.
- TypeScript 7: `eslint-config-next` and `typescript-eslint` require
  TypeScript < 6.1.
- `lucide-react` ≥ 0.545 / 1.x: redraws icons the site uses (20 of 57 render
  differently in 1.94.0), which would change the approved iconography.
- `@types/node` > 22: types must not promise APIs newer than the oldest
  supported runtime (`engines`; confirm the Vercel Node version first).
- `jsdom` > 26: from 27 on it reports `display: inline` for spans, and the
  accessible-name library used by Testing Library (`dom-accessibility-api`,
  up to 0.7.1) then drops the space after visually hidden prefixes such as
  "Call: ". Browsers keep it, so tests would stop matching real names.

## Getting started

```bash
nvm use                 # Node version from .nvmrc
npm install
cp .env.example .env.local   # fill in values (see below)
npm run dev                  # http://localhost:3000  →  redirects to /en
```

Local defaults are safe: Contact form emails are written to
`artifacts/email-capture/` (no network), and the Aloha scheduler, patient
forms, and chat are replaced by their phone fallback because they reach the
real practice account. `NODE_ENV` does not change this — a local
`npm run build && npm start` behaves the same. See the environment matrix in
`.env.example`.

The root path `/` redirects to a supported locale (`/en` or `/es`) based on a
stored preference or the `Accept-Language` header.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Run the translation gate, then a production build |
| `npm run build:verify` | Same build into `.next-verify` (leaves a running `next dev` alone) |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint (flat config) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run check:i18n` | Fail if any translation key/array is missing or empty |
| `npm run test` | Vitest unit/integration tests (scrubbed env, network blocked) |
| `npm run test:e2e` | Browser + API test of the Contact flow against `.next-verify` (see Testing) |
| `npm run audit:gate` | Fail on unreviewed high/critical production advisories (expiring allow-list in `scripts/security/`) |
| `npm run format` | Prettier write |
| `npm run format:check` | Prettier check (no writes) |
| `npm run screenshots -- <scope>` | Targeted screenshot update (e.g. `about`, `about,en`, `mobile-menu`) |
| `npm run screenshots:changed` | Derive the screenshot scope from Git-detected changes (`-- --base=<ref>`) |
| `npm run screenshots:all` | Regenerate the full screenshot suite (no directory wipe) |
| `npm run screenshots:reset` | Explicit full reset: wipe the screenshot directory, then full suite |
| `npm run screenshots:dry -- <scope>` | Dry run: report the planned scope without capturing anything |
| `npm run screenshots:clean` | Delete the generated screenshot set only |
| `npm run screenshots:compare -- …` | Pixel-compare a baseline and a candidate server (see "Baseline-vs-candidate parity") |
| `npm run parity -- <build\|serve\|http\|behavior\|perf> …` | Build/serve parity servers and compare HTTP, behavior/a11y, and performance |
| `npm run email:dev` | Preview the Contact form emails (EN/ES samples) at localhost:3030 |
| `npm run email:qa` | Screenshot the emails across client approximations, widths, light/dark → `artifacts/email-qa/` |
| `npm run email:send-test` | Send every email sample to `DEV_EMAIL_OVERRIDE` only, via real Resend (see `docs/email-qa.md`) |

## Project structure

```
src/
  app/
    layout.tsx              # passthrough root (html/body live in [locale])
    [locale]/               # all localized pages (no per-locale duplication)
    not-found.tsx           # global 404 (self-contained html/body)
  components/{ui,layout,sections,brand,forms,integrations}
  i18n/                     # locales, typed dictionaries, build-time gate source
  lib/                      # env, routes/redirects, integrations, security, seo, schemas, utilities
  emails/                   # React Email templates (contact form)
  data/                     # verified practice facts (single source of truth)
  styles/globals.css        # Tailwind v4 tokens + base layer
  proxy.ts                  # locale routing + per-request CSP nonce
scripts/check-translations.ts   # build-time translation gate
scripts/visual-qa/              # incremental screenshot harness
  scenarios.mjs                 #   scenario registry (routes × locales × viewports × states)
  dependency-map.mjs            #   source-to-screenshot dependency rules
  select.mjs                    #   filters, Git change detection, i18n key-diff
  fs-safety.mjs                 #   path guards + safe per-file replacement
  capture.mjs                   #   Playwright capture + layout assertions
  cli.mjs                       #   command-line entry point
  compare.mjs, image-diff.mjs   #   baseline-vs-candidate pixel comparison
scripts/parity/                 # baseline-vs-candidate HTTP, behavior, perf probes
scripts/screenshots-clean.mjs   # full wipe (reset mode only)
```

## Visual QA screenshots

The screenshot harness is **incremental**: a run regenerates only the
screenshots affected by the current change and leaves everything else in
`artifacts/screenshots/current/` (git-ignored) untouched. The directory holds
exactly one current file per scenario. Filenames are deterministic —
`<route>-<locale>-<deviceClass>-<width>x<height>.png` (e.g.
`home-en-desktop-1512x982.png`) or `<state>-<locale>-<width>x<height>.png` for
interaction states (e.g. `mobile-menu-en-390x844.png`) — with no timestamps or
run ids. Every scenario is defined once in
`scripts/visual-qa/scenarios.mjs`.

Typical usage:

```bash
npm run screenshots -- about              # one page, both locales, all viewports
npm run screenshots -- about,en           # one page, one locale
npm run screenshots -- --page=home --viewport=mobile
npm run screenshots -- mobile-menu        # menu open-state scenarios
npm run screenshots -- shared-header      # everything the header touches
npm run screenshots:changed               # scope from uncommitted changes
npm run screenshots:changed -- --base=origin/main
npm run screenshots:dry -- about          # preview the scope, capture nothing
npm run screenshots:all                   # explicit full suite
npm run screenshots:reset                 # explicit wipe + full rebuild
```

`screenshots:changed` matches changed files against the dependency rules in
`scripts/visual-qa/dependency-map.mjs`. Page-specific files select one page;
shared components (header, footer, mobile nav, interior hero) expand to the
pages they render on; global files (tokens, global CSS, root layouts, the
screenshot tooling itself) escalate to the full suite. Locale dictionary edits
are key-diffed per namespace, so an About-only translation change regenerates
only the About screenshots in that locale. Files whose impact cannot be
determined are reported — never silently converted into a full rebuild. Note
the detection sees file paths, not rendered pixels; when in doubt, state the
scope explicitly.

Each capture writes to a temporary file and atomically replaces its target
only on success, so a failed capture never destroys the previous valid
screenshot. Failure diagnostics land in `artifacts/screenshots/failures/`. A
normal run never deletes the screenshot directory — only
`npm run screenshots:reset` does.

The run also asserts: no horizontal overflow, no broken images, header logo
present, mobile menu present below `xl`, page starts at scroll position 0, and —
on desktop/laptop viewports — the full home hero including the credential strip
fits within the initial viewport without scrolling.

The harness expects a production server (`npm run build && npm run start`), or
set `VISUAL_QA_START=1` to have it spawn one (use `VISUAL_QA_PORT` if 3000 is
taken).

### Baseline-vs-candidate parity (upgrades and refactors)

For changes that must not alter anything a visitor sees, compare a build of
the change (candidate) with a build of the base commit (baseline), both served
locally with the same controlled environment (`scripts/parity/env.mjs`:
capture-only email, stubbed Aloha and Turnstile, in-server egress guard):

```bash
git worktree add --detach ../clark-spine-baseline <base-commit>   # once; npm ci there
npm run parity -- build ../clark-spine-baseline     # each side → .next-parity
npm run parity -- build .
npm run parity -- serve ../clark-spine-baseline 3201   # keep running
npm run parity -- serve . 3202                         # keep running
B=http://127.0.0.1:3201 C=http://127.0.0.1:3202
npm run screenshots:compare -- --baseline-url=$B --candidate-url=$C --label=my-change
npm run parity -- http     --baseline-url=$B --candidate-url=$C --label=my-change
npm run parity -- behavior --baseline-url=$B --candidate-url=$C --label=my-change
npm run parity -- perf     --baseline-url=$B --candidate-url=$C --label=my-change
```

- `screenshots:compare` captures every page (plus privacy and the 404) in both
  locales at all 11 viewports as full-page screenshots, plus interactive
  states (mobile menu, FAQ open, lightbox open, skip-link focus, contact
  validation errors, Turnstile unavailable), and diffs them pixel by pixel.
  Any differing pixel fails; nothing is masked. Report:
  `artifacts/screenshots/compare/<label>/index.html`. `--store-baseline=<commit>`
  also stores the baseline captures write-once in
  `artifacts/screenshots/baseline/<commit>/`.
- `http` compares status codes, headers, head metadata, JSON-LD, redirects,
  robots/sitemap/manifest, image optimizer responses, API boundary answers,
  and CSP nonce discipline. `behavior` compares ARIA snapshots, Tab order, axe
  violations, keyboard flows, journeys, scroll behavior, no-JavaScript
  visibility, and motion traces. `perf` runs an interleaved lab comparison
  (mobile throttled and desktop); pass `--noise=<A/A perf.json>` to flag
  regressions beyond run-to-run noise.
- `npm run parity -- emails --baseline-dir=… --candidate-dir=… --label=…`
  compares the emails two `test:e2e` runs captured (`artifacts/e2e/email-capture`):
  byte-identical HTML and text apart from the run token, submission
  reference, and timestamps.
- Each command accepts `--plant`, which seeds one known difference on the
  candidate side; a run with it must fail. Exit codes: 0 equal, 1 different,
  2 inconclusive. Run a baseline-vs-baseline (A/A) comparison first when the
  machine, browser, or Node version changes.

## Internationalization

- Locales are defined once in `src/i18n/locales.ts`; every locale check funnels
  through `isLocale` so an unsupported/user-controlled value can never build a
  redirect target or index a dictionary (open-redirect safe).
- `src/i18n/en.ts` is the canonical shape (`Dictionary = typeof en`); other
  locales must satisfy that type **and** pass `npm run check:i18n`, which fails
  the build on any missing key, extra key, array-length mismatch, or empty string.
- Adding content: edit **both** `en.ts` and `es.ts` together, then rebuild.

## Security

- **Environment isolation** — `src/lib/env.ts` (`server-only`) validates and
  gates the contact form's secrets; only `NEXT_PUBLIC_`-prefixed values
  (`src/lib/public-env.ts`) reach the browser. Deployment identity and email
  permission come from `src/lib/deployment.ts`, never `NODE_ENV`. The Aloha embed IDs are
  browser-facing identifiers kept in `src/lib/integrations/reviewwave.ts`.
- **Security headers** — static headers (HSTS, `X-Content-Type-Options`,
  `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP) in
  `next.config.ts`; the strict **Content-Security-Policy** is built per request
  in `src/proxy.ts`.
- **CSP** — nonce-based with `strict-dynamic`; **no** `unsafe-inline` or
  `unsafe-eval` for scripts (dev adds `unsafe-eval` for React Refresh only).
  Browser-facing third parties are the Aloha (ReviewWave) embeds, Cloudflare
  Turnstile (Contact form), and the Google Maps frame; their exact origins are listed in `SECURITY.md`. Because nonce-based
  CSP requires per-request rendering, localized pages render dynamically; serve
  them behind Vercel's CDN. `style-src` permits `unsafe-inline` (styles cannot
  execute code) — the single documented relaxation.

## Deployment (Vercel)

1. Import the repository into Vercel.
2. Set variables per environment scope as listed in `.env.example` and
   [`docs/release-checklist.md`](docs/release-checklist.md). In short:
   Production gets `DEPLOYMENT_ENV=production` and `EMAIL_DELIVERY=live`;
   Preview gets `EMAIL_DELIVERY=redirect` with `DEV_EMAIL_OVERRIDE` (or
   nothing, which shows the phone fallback). Every hosted scope needs real
   Turnstile keys, its own Upstash database, and its own `RATE_LIMIT_SALT`.
   Missing or contradictory settings never send mail; they replace the form
   with the call-the-office fallback and log the variable names.
3. Indexing is host-based: only requests whose host equals the host of
   `NEXT_PUBLIC_SITE_URL` are indexable; every other host (`*.vercel.app`
   aliases, previews, localhost) gets `X-Robots-Tag: noindex` and a robots
   `noindex` meta tag. Leave `NEXT_PUBLIC_SITE_URL` unset until the domain
   cutover (whole site noindex; the build warns).
4. `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is read on the server per request; Vercel
   applies env changes only to new deployments, so redeploy after changes.
5. Build command `npm run build` / output handled by Vercel's Next.js preset.

Environment variables are documented inline in `.env.example`.

## Accessibility, SEO, performance

Targets: WCAG 2.2 AA, complete technical SEO (localized canonical/hreflang,
sitemap, robots, MedicalClinic structured data from verified data only), and
strong mobile Core Web Vitals.

- **SEO**: `src/app/sitemap.ts`, `src/app/robots.ts` + `src/lib/seo/indexing.ts` (canonical-host-only indexing),
  `src/lib/seo/metadata.ts` (canonical + hreflang + `x-default` + OG), and
  `src/lib/seo/structured-data.ts` (MedicalClinic + Person + BreadcrumbList JSON-LD, no
  fabricated ratings). Validate the structured data with Google's Rich
  Results Test before launch.
- **Accessibility**: semantic landmarks, one `<h1>` per page, skip link, visible
  focus, labelled fields with `aria-invalid`/`aria-describedby`, a focus-trapped
  mobile menu, and full reduced-motion support.
- **Security**: see [`SECURITY.md`](./SECURITY.md).

## Testing & validation

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

### A. Isolated local / CI testing (default — no real providers)

```bash
npm test                                  # unit + route integration tests
npm run build:verify && npm run test:e2e  # real build, browser + API, EN + ES
```

- `npm test` removes inherited provider/identity variables and replaces
  `fetch` with a guard; any request a test did not stub fails that test. Route
  and email tests run the real route, policy, Turnstile, and Resend SDK code
  with only the HTTP layer stubbed, and assert the outgoing requests.
- `npm run test:e2e` starts `next start` from `.next-verify` on
  `127.0.0.1:3107` (`E2E_PORT` to change) with an explicit safe environment
  (shell and `.env.local` values cannot override it): capture-only email, a
  synthetic Turnstile secret answered by an in-process egress guard
  (`scripts/e2e/egress-guard.mjs`), stubbed Aloha. It submits the real form
  in English and Spanish and checks the captured office and confirmation
  emails, duplicate suppression, CSP/nonce freshness, console/CSP errors,
  fallbacks, API boundary responses, and that the server sent no other
  outbound request. Results and captures go to `artifacts/e2e/` (git-ignored;
  the script replaces only that directory on each run).
- Playwright needs its browser once: `npx playwright install chromium`.
- Under `npm run dev`, captured emails land in `artifacts/email-capture/`
  (git-ignored; delete the folder to clear it).

### B. Explicit provider integration testing (opt-in)

Use dedicated non-production resources and synthetic data only.

- **Email**: in `.env.local` set `EMAIL_DELIVERY=redirect`,
  `DEV_EMAIL_OVERRIDE=<your test inbox>`, a Resend key for a test domain, and
  `INQUIRY_FROM_EMAIL`. Every message — office and confirmation — goes only to
  that inbox, whatever address is typed into the form. `npm run
  email:send-test` sends the template samples the same way.
- **Turnstile widget**: Cloudflare's test keys (in `.env.example`) render the
  real widget locally; the always-pass secret returns hostname `example.com`
  and no action, which is accepted on local/CI only. Use
  `2x00000000000000000000AB` / `2x0000000000000000000000000000000AA` (always
  fail) or secret `3x0000000000000000000000000000000AA` (already spent) for
  the failure paths. Hostname/action enforcement is covered by unit tests and,
  on a preview, by a dedicated non-production widget with real keys.
- **Upstash**: point `UPSTASH_REDIS_REST_*` at a separate test database.
- **Aloha**: no vendor sandbox is known, so the widgets stay stubbed.
  `ALOHA_WIDGETS=live` renders them for visual checks only — never book,
  submit intake, or send chat messages (they reach the live practice). Visual
  QA of the widgets therefore needs `ALOHA_WIDGETS=live` on the server it
  captures.

Automated tests cover locale/translation integrity, routing and redirects, SEO
helpers, security headers, the contact form and its security controls, and the
Aloha embed mounting/fallback behavior. They do not prove the live provider
integrations, Vercel's proxy headers, DNS, or deliverability.

### Responsive / device matrix (manual, pre-deploy)

Verify every page, the Contact form, the scheduler, the patient forms page, and the chat launcher (it appears after 6 seconds or on the first scroll, tap, or key press) at: **320, 360, 375, 390, 414** (mobile),
**768, 820, 1024** (tablet), **1280, 1440**, and a large desktop width — in
portrait and landscape, at 200% zoom and with increased browser text size, in
current Chrome/Chromium, Safari/WebKit, and Firefox, plus a physical iPhone,
Android phone, and iPad where available.

### Browser-dependent audits (run before deploy)

These require a browser and cannot run in a headless CI shell:

- Lighthouse (mobile **and** desktop, throttled) for Core Web Vitals.
- axe / Lighthouse accessibility audit + a screen-reader pass on the Contact form and the scheduling and patient-forms pages.
- Google Rich Results Test for structured data.

Record exact devices, browsers, and results in the launch checklist.
