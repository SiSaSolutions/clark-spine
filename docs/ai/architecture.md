# Architecture map

Read when locating code or tracing a dependency. Versions: see `package-lock.json` and `.nvmrc` (package.json holds ranges). No database or authentication system exists.

## Ownership

| Area | Sources | Notes |
| --- | --- | --- |
| Routing / document shell | `src/app/[locale]/`, `src/app/layout.tsx`, `src/app/not-found.tsx`, `src/middleware.ts`, `src/lib/routes.ts` | Root layout passes through; `[locale]/layout.tsx` owns `html`/`body`. Locale checks go through `isLocale`/`toLocale` (`src/i18n/locales.ts`); paths through `localePath`. |
| Localization | `src/i18n/{en,es,dictionaries,locales}.ts`, `scripts/check-translations.ts` | `Dictionary = typeof en`. Spanish must match keys, array lengths, non-empty strings. Interpolation tokens look like `{title}`. |
| Email copy / templates | `src/emails/copy.ts`, `src/emails/` | Separate bilingual source, typed `Record<Locale, …>`; **not** checked by `check:i18n` (`src/emails/emails.test.tsx` renders both locales). `render.tsx` builds subject/HTML/text for the send path and the QA scripts; `components/theme.ts` mirrors `globals.css` and holds dark-mode/responsive head styles; samples in `samples.tsx`, previews in `previews/`. QA: `docs/email-qa.md`. |
| UI / design | `src/components/{ui,layout,sections,brand,forms}/`, `src/styles/globals.css` | Tailwind v4 CSS-first tokens. `cn` (`src/lib/utils.ts`) is clsx only — no Tailwind conflict merging. Mobile nav below `xl`. |
| Practice facts / resources | `src/data/{practice,insurance}.ts`, `UNVERIFIED.md` | `InsuranceEntryId` joins the registry to dictionary copy. `InsuranceGroup` separates `plans` from `options`. Aloha provides all patient forms; the site hosts no documents. |
| Aloha (ReviewWave) embeds | `src/lib/integrations/reviewwave.ts` → `src/components/integrations/{ReviewWaveEmbed,ReviewWaveChat,EmbedPageBody}.tsx`; pages `src/app/[locale]/{schedule,patient-forms}/` | Config holds loader URLs, embed IDs, CSP origins. `ReviewWaveEmbed` appends a fresh nonced `<script data-id>` per mount (vendor renders before it, no iframe), detects readiness (`.rw-embed-wrap form`), falls back to phone on error/timeout, removes its DOM on unmount. The vendor renders an ID only once per document, so links to embed pages use full document navigation (`requiresDocumentNavigation` in `src/lib/routes.ts`, used by `ButtonLink`/`LanguageSelector`) and a same-document remount reloads. Chat loads once from the locale layout, deferred until `REVIEWWAVE_CHAT_DELAY_MS` or the first scroll/pointer/key press; `src/lib/overlay.ts` + `globals.css` hide it under the mobile menu/lightbox. |
| Contact form | `src/components/forms/InquiryForm.tsx` (on `src/app/[locale]/contact/page.tsx`, copy `dict.contactForm`) → `src/lib/schemas/inquiry.ts` → `src/app/api/inquiry/route.ts` | Route order: content type → 16 KB cap → rate limit → JSON parse → honeypot (`company`) → schema → Turnstile → `sendInquiryEmails`. Error codes localized by `src/lib/inquiry-errors.ts`. The page reads the Turnstile site key per request (`contactFormSiteKey()` in `src/lib/turnstile.ts`); without key + secret the form is replaced by a phone fallback, and the route answers 503 `verification_unavailable` when the secret is missing. Success is inline (no thank-you route). Retired `/inquiry` page URLs redirect to `/schedule` via `src/lib/redirects.ts` (`next.config.ts`). |
| Server services | `src/lib/{env,public-env,email,rate-limit,request-ip,turnstile}.ts` | Resend + React Email, Cloudflare Turnstile, Upstash. `src/lib/env.ts` is `server-only`, lazily validated. |
| Security / rendering | `src/middleware.ts`, `src/lib/security/{headers,nonce}.ts`, `next.config.ts`, `src/app/[locale]/layout.tsx` | Middleware builds per-request nonce CSP; the locale layout calls `getNonce()` to force dynamic rendering so Next's scripts get the nonce. `src/components/seo/JsonLd.tsx` escapes `<` and intentionally has no nonce (data block; nonce caused hydration mismatch). |
| SEO / brand | `src/lib/seo/`, `src/components/seo/JsonLd.tsx`, `src/app/{sitemap,robots,manifest}.ts`, `src/lib/{brand,fonts}.ts`, `scripts/generate-brand-assets.mjs` | `indexablePages` in `src/lib/routes.ts` feeds the sitemap. Indexing is host-based (`src/lib/seo/indexing.ts`: `next.config.ts` X-Robots-Tag rule, locale-layout robots meta, `robots.ts`). Brand script rewrites committed assets. |
| Tests / visual QA | colocated `*.test.ts(x)`, `vitest.config.ts`, `vitest.setup.ts`, `test/stubs/server-only.ts`, `scripts/visual-qa/` | Vitest + jsdom; `server-only` aliased to a stub. Playwright is used only by the screenshot harness. `scripts/visual-qa.mjs` is a back-compat shim. |

## Environment classification (known gap)

- `isProduction()` (`src/lib/env.ts`) reads `NODE_ENV`. Consumers: `pickRecipient` via `src/lib/email.ts` (non-production redirects mail to `DEV_EMAIL_OVERRIDE` or skips) and the rate-limit dev bypass in `src/app/api/inquiry/route.ts`.
- Indexing does not use either: it compares the request host with `NEXT_PUBLIC_SITE_URL` (`src/lib/seo/indexing.ts`).
- Hosted Vercel previews normally run with `NODE_ENV=production`, so the "preview never emails patients" comment in `src/lib/email.ts` is unproven. `pickRecipient` tests pass a Boolean; nothing tests deployment classification. Treat preview email safety as an open question.
- Aloha widgets run on every deployment (local, preview, production) with the same embed IDs, so a test booking, intake, or chat message on any environment reaches the real practice account.

## Documentation discrepancies (do not trust blindly)

- `SECURITY.md` hardcodes a test count and an audit-time accepted-risk note; re-verify when relevant.
