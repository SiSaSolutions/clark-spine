# Release checklist

Variable names and behavior are documented in
`.env.example`; security controls and residual risks in `SECURITY.md`; open
content sign-offs in `UNVERIFIED.md`.

## Before any production release

Account and DNS settings below cannot be verified from the repository; mark
each one with who checked it and when. Variable meanings: `.env.example`.

### Vercel

- [ ] Production scope: `DEPLOYMENT_ENV=production`, `EMAIL_DELIVERY=live`.
      Neither is set in the Preview or Development scopes.
- [ ] Preview scope: `EMAIL_DELIVERY=redirect` + `DEV_EMAIL_OVERRIDE` (one
      controlled inbox), or leave `EMAIL_DELIVERY` unset (form shows the phone
      fallback). `DEV_EMAIL_OVERRIDE` is not needed in Production.
- [ ] Separate values per scope: Upstash database, `RATE_LIMIT_SALT`
      (`openssl rand -hex 32`), Turnstile widget/keys, Resend API key.
- [ ] Secrets are "Sensitive" environment variables; no `NEXT_PUBLIC_` name
      holds a secret.
- [ ] Deployment Protection (Vercel Authentication) on previews.
- [ ] Account: MFA for every member, least-privilege roles, Git integration
      limited to this repository.
- [ ] After deploying, run GitHub → Actions → "Production health" → Run
      workflow (it also runs daily). It must pass; in particular the Contact
      form must not be the phone fallback. If it is, the function log has one
      `[alert] contact_form_disabled … check configuration:` line listing
      variable names. (Production classification relies on Vercel's runtime
      `VERCEL_REGION` and `VERCEL_PROJECT_ID` =
      `prj_eXOKtsGqoZg7Hg0SLVvAT0vx0iKU`, pinned in `src/lib/deployment.ts`;
      this check confirms both.)
- [ ] Log alert: a Vercel log alert (or log drain filter) on messages
      containing `[alert]` that notifies the developer. One rule covers every
      event in `src/lib/ops-alert.ts` (form disabled, limiter unavailable,
      global limit reached, verification unavailable, office/confirmation
      email failures). Availability depends on the Vercel plan — record what
      was configured.
- [ ] Vercel Firewall: a rate-limit rule on path `/api/inquiry` (e.g. 10
      requests per 60 s per IP, action Deny) so floods are dropped before the
      function runs; keep Bot Protection's managed ruleset on. Do not challenge
      `/api/inquiry` (a JSON request cannot solve a challenge). Availability
      depends on the plan.
- [ ] GitHub repository variable `PRODUCTION_URL` set to the canonical origin
      after the domain cutover (default `https://clark-spine.vercel.app`).
- [ ] Rollback: Vercel "Instant Rollback" to the previous deployment; to stop
      all sending immediately set `EMAIL_DELIVERY=off` in Production and
      redeploy (the form switches to the phone fallback).

### Cloudflare Turnstile

- [ ] Production widget with real keys; hostnames = every host serving
      `/en/contact` and `/es/contact` (the `*.vercel.app` production host and,
      after cutover, the custom domain). `TURNSTILE_ALLOWED_HOSTNAMES` matches
      that list (or the defaults in `.env.example` are correct).
- [ ] A separate non-production widget for previews (never Cloudflare's test
      keys on a hosted deployment — they are rejected there by design).

### Upstash Redis

- [ ] One database per environment (production isolated); REST token scoped to
      that database; region near the Vercel functions.
- [ ] Usage/quota alerts enabled. Note: Upstash outages or quota exhaustion
      make the form unavailable (fail closed, phone fallback).

### Resend and DNS

- [ ] Sending domain verified in Resend (SPF and DKIM records it lists); a
      DMARC record (`p=none` with reporting first, then tighten). Add only the
      records Resend lists for the sending (sub)domain — do NOT change the
      practice's existing MX records or office mail setup.
- [ ] `RESEND_API_KEY` is a "Sending access" key restricted to that domain.
- [ ] `INQUIRY_FROM_EMAIL` on the verified domain; `INQUIRY_OWNER_EMAIL` is
      the practice's address (`UNVERIFIED.md` §1 — currently the developer
      inbox during testing).
- [ ] Resend plan quotas/rate limits and log retention reviewed; bounce and
      complaint monitoring (dashboard or webhook to the office) agreed.

### Content and legal

- [ ] Practice approves the Privacy Policy wording and effective date
      (`UNVERIFIED.md` §3) — release blocker.
- [ ] Clinician signs off concussion and treatment-length wording
      (`UNVERIFIED.md` §10).

### Final smoke test (separate, explicit authorization required)

Only with addresses the tester controls and synthetic content (no medical
details). Do not book, submit intake, or chat on Aloha.

1. On a preview with `EMAIL_DELIVERY=redirect`: submit once in English and
   once in Spanish. Expected: inline success; two `[TEST]` messages per
   submission in the `DEV_EMAIL_OVERRIDE` inbox; nothing anywhere else.
   Submit the identical message again: success, no new email.
2. In production (after the settings above): submit once with the visitor
   address set to a tester-controlled inbox. Expected: the office inbox
   receives the notification (reply-to = tester); the tester receives the
   fixed-text confirmation. Check Resend's log shows both as delivered
   (acceptance ≠ delivery) and SPF/DKIM/DMARC pass in the message headers.
3. Confirm the office actually saw the message (the only proof of inbox
   placement) and record date/tester here.
4. If anything is wrong: set `EMAIL_DELIVERY=off` (or Instant Rollback), then
   investigate with the request reference from the office email.

## Domain cutover to clarkspine.com (not yet — old site still live)

1. Choose apex (`clarkspine.com`) or `www.clarkspine.com` as canonical.
2. Add the domain in Vercel; redirect the non-canonical variant to it.
3. Set `NEXT_PUBLIC_SITE_URL` to the chosen origin (no trailing slash).
4. Add the domain to the Turnstile widget's hostnames.
5. Rebuild and redeploy (`NEXT_PUBLIC_SITE_URL` is read at build time).
6. Verify: canonical host has no `X-Robots-Tag` and no robots meta;
   `clark-spine.vercel.app` still returns `X-Robots-Tag: noindex`;
   robots.txt lists the sitemap only on the canonical host; canonical,
   hreflang, sitemap, Open Graph, and JSON-LD URLs use the new origin.
7. Map old clarkspine.com URLs only once real old→new pairs are confirmed
   (`src/lib/redirects.ts`); never redirect everything to the homepage.
8. Submit the sitemap in Google Search Console.
