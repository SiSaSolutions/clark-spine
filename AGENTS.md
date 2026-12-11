# Clark Spine — agent instructions

Bilingual (English/Spanish) medical-practice website: Next.js App Router, React, strict TypeScript, Tailwind CSS v4, Zod; npm with committed lockfile. This file is the always-loaded core. Read reference docs only when their condition applies.

## Task router

| Task | Read | Verify with |
| --- | --- | --- |
| Find where something lives | [architecture](docs/ai/architecture.md) | — |
| Page copy, components, styling | [workflows § UI/content](docs/ai/workflows.md#ui-and-content) | [verification](docs/ai/verification.md) matrix |
| Translations, practice facts, insurance, patient forms | [workflows § localization](docs/ai/workflows.md#localization-and-practice-resources) | same |
| Inquiry form/API, env, email, rate limit, Turnstile, CSP/headers | [workflows § inquiry/security](docs/ai/workflows.md#inquiry-security-and-email) | same |
| Routing, metadata, sitemap/robots, JSON-LD, brand assets | [workflows § SEO/routing](docs/ai/workflows.md#seo-routing-and-brand) | same |
| Bug, refactor, dependency/config | [workflows § investigation](docs/ai/workflows.md#investigation-refactoring-dependencies) | same |
| Long task, compaction, handoff, resume | [session-handoff](docs/ai/session-handoff.md) | — |

Subject sources (read the relevant section, do not duplicate): `README.md` (setup, scripts, visual QA), `SECURITY.md` (controls, accepted risk), `UNVERIFIED.md` (fact/asset sign-off status).

## Invariants

- English and Spanish change together; `src/i18n/en.ts` defines the shape.
- Never invent practice facts, credentials, insurance participation, medical claims, outcomes, testimonials, ratings, PDFs, or intake URLs. Code does not verify a claim; `UNVERIFIED.md` status does.
- The site does not collect or store patient documents or medical data. Do not add that, or call the site HIPAA compliant, without separate authorization and evidence.
- Secrets stay server-only (`src/lib/env.ts`); never move them to `NEXT_PUBLIC_` config or remove `server-only`.
- Never weaken inquiry controls (validation, size cap, honeypot, rate limit, Turnstile, generic errors, no-store) or the per-request CSP nonce to make something pass.
- Preserve semantic HTML, keyboard/focus behavior, reduced motion, contrast, and responsive wrapping in both locales.
- Git worktree content you did not create is user-owned. Never reset, clean, stash, overwrite, or stage unrelated changes. Commit/push/deploy only when asked.

## Working loop

1. **Scope** — state the requested result and acceptance criteria; check `git status`; classify scope and risk; pick the router row. Small tasks need no formal plan.
2. **Locate** — use the architecture map; list paths first (`rg --files` or the agent's file search), then scoped content search (`rg -n`) and bounded excerpts of target files, direct consumers, and tests. Widen only when evidence requires it.
3. **Change** — smallest coherent change using existing patterns, primitives, and types. Default to Server Components; keep client code local. No unrelated cleanup, new dependencies, or speculative infrastructure.
4. **Verify** — apply the [verification matrix](docs/ai/verification.md) to the affected behavior, including real consumers and rendered output. Review the final diff.
5. **Report** — outcome, checks run with results, remaining blockers or unverified items. Stop when criteria and checks are met.

## Efficiency

- Batch independent reads/searches; keep dependent steps sequential. Bound output; show failure excerpts, not full passing logs or large diffs.
- Reuse evidence and check results within a task until relevant source, dependencies, env, or worktree change. An earlier session's pass is not current proof.
- Single agent by default; delegate only when authorized and clearly cheaper overall.
- No full-repo rescans, full-file rereads, per-edit builds, or repeated passing checks without new evidence.
- Proceed on authorized reversible work; ask only when blocked on correctness or authorization.
