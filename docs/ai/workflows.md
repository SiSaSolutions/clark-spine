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
4. Patient forms: Aloha provides all patient forms through the intake embed on `/patient-forms` (practice decision, Dec 2026). Do not add website-hosted PDFs, form registries, other Aloha IDs, or hosted URLs unless the practice supplies them. Describe the intake only as verified in the live provider flow. Do not add upload, storage, or HIPAA-compliance claims.

## Contact form, security, and email

1. Trace the full chain (Contact page form → schema → `/api/inquiry` → services → email) and every failure path before editing.
2. Preserve: shared Zod validation on server, 16 KB cap, JSON content type, honeypot silent-accept, fail-closed rate limit with dev-only bypass, server Turnstile, generic error codes, `Cache-Control: no-store`, server-controlled recipients, logs without tokens/payloads/message bodies, inline success (no success URL).
3. Email safety depends on real environment classification. Read the known gap in [architecture.md](architecture.md#environment-classification-known-gap) before claiming preview safety. Mock providers in tests; never send test mail to real patients.
4. Never import `src/lib/env.ts` from client code; public values belong in `src/lib/public-env.ts` only if truly public.

## Vendor integrations and security

1. Aloha embed IDs, loader URLs, and CSP origins live only in `src/lib/integrations/reviewwave.ts`. Read the vendor notes there and in [architecture.md](architecture.md) before changing mounting, navigation, or cleanup.
2. Never use `next/script` for `reviewwave.js` (it dedupes by `src`). Keep full document navigation into embed pages; a client-routed remount of an already-rendered ID cannot render.
3. Do not read or mirror widget input, put it in URLs/storage, add analytics on it, or rewrite vendor DOM beyond the documented launcher hide (`src/lib/overlay.ts`). Never book, submit intake, or send chat messages while testing — every environment uses the live practice account.
4. CSP: keep the per-request script nonce, `strict-dynamic`, and dynamic rendering. Add origins only from observed parent-page requests, per directive, as precise origins; never wildcards or script `unsafe-*`. Keep JSON-LD escaping and its no-nonce rationale. Update `SECURITY.md`'s CSP table with the reason.
5. A new first-party endpoint needs a security assessment and the Contact form's controls (see above and `AGENTS.md`).

## SEO, routing, and brand

1. Route changes: update `PageKey`/`localePath`/`indexablePages` in `src/lib/routes.ts`, nav, sitemap, and per-page metadata together.
2. Keep canonical, hreflang, and `x-default` consistent via `src/lib/seo/metadata.ts`; indexing stays canonical-host-only (`src/lib/seo/indexing.ts`); never derive public URLs from the Host header.
3. Structured data (`src/lib/seo/structured-data.ts`) uses verified `src/data/` facts only; no ratings or reviews.
4. Run `npm run brand:assets` only for an explicit brand-asset task; it rewrites committed files.

## Investigation, refactoring, dependencies

1. Bugs: reproduce or identify the concrete mechanism and the input/state boundary before editing. Add a regression test that asserts behavior, not class names or internals.
2. Refactors: keep public contracts and server/client boundaries; check all consumers with `rg -n`.
3. Dependencies: only when the task requires it. Check current primary advisories at that time; treat `SECURITY.md` accepted-risk notes as dated. Never `npm audit fix --force`. Lockfile changes take the full gate.
