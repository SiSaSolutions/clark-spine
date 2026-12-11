# Architecture map

Read when locating code or tracing a dependency. Versions: see `package-lock.json` and `.nvmrc` (package.json holds ranges). No database or authentication system exists.

## Ownership

| Area | Sources | Notes |
| --- | --- | --- |
| Routing / document shell | `src/app/[locale]/`, `src/app/layout.tsx`, `src/app/not-found.tsx`, `src/middleware.ts`, `src/lib/routes.ts` | Root layout passes through; `[locale]/layout.tsx` owns `html`/`body`. Locale checks go through `isLocale`/`toLocale` (`src/i18n/locales.ts`); paths through `localePath`. |
| Localization | `src/i18n/{en,es,dictionaries,locales}.ts`, `scripts/check-translations.ts` | `Dictionary = typeof en`. Spanish must match keys, array lengths, non-empty strings. Interpolation tokens look like `{title}`. |
| Email copy | `src/emails/copy.ts`, `src/emails/` | Separate bilingual source, typed `Record<Locale, …>`; **not** checked by `check:i18n`. |
| UI / design | `src/components/{ui,layout,sections,brand,forms}/`, `src/styles/globals.css` | Tailwind v4 CSS-first tokens. `cn` (`src/lib/utils.ts`) is clsx only — no Tailwind conflict merging. Mobile nav below `xl`. |
| Practice facts / resources | `src/data/{practice,insurance,patient-forms}.ts`, `UNVERIFIED.md` | Resource IDs (`PatientFormId`, `InsuranceEntryId`) join registries to dictionary copy. `available` is per locale. `InsuranceGroup` separates `plans` from `options`. Public forms email ≠ server inquiry recipient (`INQUIRY_OWNER_EMAIL`). |
| Inquiry flow | `src/components/forms/InquiryForm.tsx` → `src/lib/schemas/inquiry.ts` → `src/app/api/inquiry/route.ts` | Route order: content type → 16 KB cap → rate limit → JSON parse → honeypot (`company`) → schema → Turnstile → `sendInquiryEmails`. Error codes localized by `src/lib/inquiry-errors.ts`. |
| Server services | `src/lib/{env,public-env,email,rate-limit,request-ip,turnstile}.ts` | Resend + React Email, Cloudflare Turnstile, Upstash. `src/lib/env.ts` is `server-only`, lazily validated. |
| Security / rendering | `src/middleware.ts`, `src/lib/security/{headers,nonce}.ts`, `next.config.ts`, `src/app/[locale]/layout.tsx` | Middleware builds per-request nonce CSP; the locale layout calls `getNonce()` to force dynamic rendering so Next's scripts get the nonce. `src/components/seo/JsonLd.tsx` escapes `<` and intentionally has no nonce (data block; nonce caused hydration mismatch). |
| SEO / brand | `src/lib/seo/`, `src/components/seo/JsonLd.tsx`, `src/app/{sitemap,robots,manifest}.ts`, `src/lib/{brand,fonts}.ts`, `scripts/generate-brand-assets.mjs` | `indexablePages` in `src/lib/routes.ts` feeds the sitemap. Brand script rewrites committed assets. |
| Tests / visual QA | colocated `*.test.ts(x)`, `vitest.config.ts`, `vitest.setup.ts`, `test/stubs/server-only.ts`, `scripts/visual-qa/` | Vitest + jsdom; `server-only` aliased to a stub. Playwright is used only by the screenshot harness. `scripts/visual-qa.mjs` is a back-compat shim. |

## Environment classification (known gap)

- `isProduction()` (`src/lib/env.ts`) reads `NODE_ENV`. Consumers: `pickRecipient` via `src/lib/email.ts` (non-production redirects mail to `DEV_EMAIL_OVERRIDE` or skips) and the rate-limit dev bypass in `src/app/api/inquiry/route.ts`.
- `src/app/robots.ts` reads `VERCEL_ENV` instead.
- Hosted Vercel previews normally run with `NODE_ENV=production`, so the "preview never emails patients" comment in `src/lib/email.ts` is unproven. `pickRecipient` tests pass a Boolean; nothing tests deployment classification. Treat preview email safety as an open question.

## Documentation discrepancies (do not trust blindly)

- `README.md` says previews are "noindex"; code uses robots `Disallow: /` on non-production `VERCEL_ENV`. Only the thank-you page sets `robots: { index: false }`.
- `SECURITY.md` hardcodes a test count and an audit-time accepted-risk note; re-verify when relevant.
