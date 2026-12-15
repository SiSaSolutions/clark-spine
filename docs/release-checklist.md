# Release checklist — site audit fixes (Dec 2026)

Short, task-specific checklist for releasing `fix/site-audit-seo`. Variable
names and behavior are documented in `.env.example`; open content sign-offs
live in `UNVERIFIED.md`.

## Before any production release

- [ ] Vercel runtime env (Production) has `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and
      `TURNSTILE_SECRET_KEY` from the same Turnstile widget. The site key is
      read per request (no longer baked in at build time), but Vercel applies
      env changes only to new deployments, so redeploy after setting them. A
      missing value shows the call-the-office fallback, not a broken form.
- [ ] Turnstile widget hostname list includes every host that serves
      `/en/contact` and `/es/contact` that should accept messages.
- [ ] Email (`RESEND_API_KEY`, `INQUIRY_FROM_EMAIL`, `INQUIRY_OWNER_EMAIL`)
      and rate limiting (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`)
      set; send one real test message and confirm office receipt. During
      testing `INQUIRY_OWNER_EMAIL` points at the developer inbox
      (`admin@sisa.dev`); switch it to the practice's address
      (`garabochiro@gmail.com`, `UNVERIFIED.md` §1) and redeploy before launch.
- [ ] Practice approves the Privacy Policy wording and effective date
      (`UNVERIFIED.md` §3) — release blocker.
- [ ] Clinician signs off concussion and treatment-length wording
      (`UNVERIFIED.md` §10).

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
