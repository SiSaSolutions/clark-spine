# Task workflows

Read only the section for the current task. Checks come from [verification.md](verification.md); locations from [architecture.md](architecture.md).

## UI and content

1. Find the page in `src/app/[locale]/<page>/page.tsx` and its sections; reuse `src/components/ui/` primitives and semantic tokens from `src/styles/globals.css`.
2. Copy lives in dictionaries, not JSX. Edit the affected namespace in both `src/i18n/en.ts` and `src/i18n/es.ts`.
3. Keep one `h1`, heading order, landmarks, visible focus, keyboard operation, focus restore and scroll locking for overlays (`MobileNav`, `ImageLightbox`), and reduced-motion handling (`AnimateIn`, Framer Motion).
4. Allow for longer Spanish strings: wrapping at mobile widths, the `xl` nav breakpoint, and content below the first viewport.
5. Server Components by default; add `"use client"` only to the interactive leaf.

## Localization and practice resources

1. Read only the affected dictionary namespaces. Keep keys, array order/length, `{token}` interpolation, locale-safe links (`localePath`), and localized `aria-*`/alt text in sync.
2. Email copy is separate: update `src/emails/copy.ts` for both locales; `check:i18n` does not cover it.
3. Facts (hours, credentials, insurance, claims, privacy wording) need their `UNVERIFIED.md` status. Never invent them. Keep insurance `plans` distinct from payment/coverage `options`.
4. Patient forms: a pending resource stays non-interactive (`available: false`). To activate a real PDF or URL: confirm the practice supplied it per locale, add the file/URL, flip only that locale's flag in `src/data/patient-forms.ts`, update localized copy and `UNVERIFIED.md` item 6, and update `src/data/patient-center-content.test.ts` / `PatientForms.test.tsx` expectations if behavior changes.
5. Patients return documents via download or their own email app. Do not add upload, storage, or HIPAA-compliance claims.

## Inquiry, security, and email

1. Trace the full chain (form → schema → route → services → email) and every failure path before editing.
2. Preserve: shared Zod validation on server, 16 KB cap, JSON content type, honeypot silent-accept, fail-closed rate limit with dev-only bypass, server Turnstile, generic error codes, `Cache-Control: no-store`, server-controlled recipients, logs without tokens/payloads/message bodies.
3. Email safety depends on real environment classification. Read the known gap in [architecture.md](architecture.md#environment-classification-known-gap) before claiming preview safety; prove it with deployment-aware evidence. Mock providers in tests; never send test mail to real patients.
4. CSP: keep the per-request script nonce and dynamic rendering; no blanket `script-src` relaxation or static caching without a security assessment. Keep JSON-LD escaping and its no-nonce rationale.
5. Never import `src/lib/env.ts` from client code; public values belong in `src/lib/public-env.ts` only if truly public.

## SEO, routing, and brand

1. Route changes: update `PageKey`/`localePath`/`indexablePages` in `src/lib/routes.ts`, nav, sitemap, and per-page metadata together.
2. Keep canonical, hreflang, and `x-default` consistent via `src/lib/seo/metadata.ts`; robots stays production-only.
3. Structured data (`src/lib/seo/structured-data.ts`) uses verified `src/data/` facts only; no ratings or reviews.
4. Run `npm run brand:assets` only for an explicit brand-asset task; it rewrites committed files.

## Investigation, refactoring, dependencies

1. Bugs: reproduce or identify the concrete mechanism and the input/state boundary before editing. Add a regression test that asserts behavior, not class names or internals.
2. Refactors: keep public contracts and server/client boundaries; check all consumers with `rg -n`.
3. Dependencies: only when the task requires it. Check current primary advisories at that time; treat `SECURITY.md` accepted-risk notes as dated. Never `npm audit fix --force`. Lockfile changes take the full gate.
