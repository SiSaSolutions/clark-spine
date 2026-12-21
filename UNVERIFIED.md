# Unverified content — remaining items before launch

The practice has confirmed its core facts (name, provider, address, phone, fax,
year established, office hours), professional credentials (Palmer College of
Chiropractic · 1988, NJ License #MCO-3710, Trauma Qualified), and insurance /
network participation (Medicare, Horizon BCBS of NJ Tier 1, Hackensack Meridian
Inner Circle). Those are now treated as verified and live in
`src/data/practice.ts` and the locale dictionaries.

The following items remain open:

## 1. Public email address and Contact form recipient

**Public address (Dec 2026):** Dr. Garabo approved `office@clarkspine.com` for
general inquiries (text, Dec 2026). Bill Darron (Darron Networking) set up
Google Workspace on clarkspine.com and confirmed on 2026-12-18 that mail works
for both `office@clarkspine.com` (contact/general inquiries) and
`it@clarkspine.com` (website and service accounts; not published). DNS for
these records lives in Wix until the Cloudflare move; copy the MX, SPF, DKIM,
and Google verification records over at cutover. `practice.email` shows the
office address on the Contact page, in the footer, in the Privacy Policy
contact section, in the email footer, and in the clinic JSON-LD. Before
launch, send one test message to it and confirm the office receives it. The
general Contact form (Contact page) delivers server-side to
`INQUIRY_OWNER_EMAIL`.

**Recipient (Dec 2026):** Dr. Garabo first asked for Contact form messages to
go to `garabochiro@gmail.com`, before the Workspace existed. The Workspace
setup sent to Bill (Dec 15) defines `office@clarkspine.com` as the inbox for
contact-form messages, and Dr. Garabo approved that address for general
inquiries (text, Dec 17). **Confirmed (2026-12-20):** `office@clarkspine.com`
replaces the Gmail address; launch value `INQUIRY_OWNER_EMAIL` =
`office@clarkspine.com`. During testing and confirmation-email design, `INQUIRY_OWNER_EMAIL`
is set to the developer inbox (`admin@sisa.dev`); switch it before launch (see
`docs/release-checklist.md`) and send one test message the office confirms. The
former forms-submission address was removed with the document workflow; it is
not used for Aloha submissions.

## 2. Provider portrait

The About portrait is now the practice-supplied headshot
`public/images/practice/dr-james-garabo.webp` (474×592, exact 4:5). It renders
in a ~320px-wide frame, which is adequate on high-density displays. A larger
original would still be welcome if available for future use.

## 2a. Exterior office photos (Contact page)

The Contact "Practice information" area shows two practice-supplied exterior
photos (`practice-building-sign.jpg`, `practice-front-door.jpg`). Their alt text
references the **"Marcus Plaza" building name / Garabo Chiropractic signage**,
which is visible in the photographs — confirm the plaza name is current before
launch. The earlier directional paragraph ("follow the walkway to the office
entrance") has been removed. The walkway photo (`practice-walkway.jpg`) remains
in the repo but is currently unused. Written publication rights for the
photographs must also be confirmed (see item 4).

## 2b. Interior office photos (About page) — pending

The interior waiting-area and treatment-hallway photos were **not** added: the
only available source files are 360×480px, too low for crisp high-density
rendering. Awaiting higher-resolution originals from the practice; the "Our
Office" About section will be added once they are supplied.

## 3. Final Privacy Policy / legal review

Privacy Policy copy must be reviewed by the practice (and counsel where
appropriate) before launch, especially any HIPAA-adjacent statements. The policy
now describes the Aloha (Review Wave) scheduling, patient form, and chat tools.
Not verified: a business associate agreement or other contractual protections
with the provider, the provider's data retention, and whether chat/scheduling
consent language meets the practice's obligations. The site makes no HIPAA
compliance claim.

The policy also describes the site's cookieless Vercel Web Analytics and Speed
Insights (added Dec 2026, section "Website analytics", EN/ES); include that
wording in the practice's review.

**Release blocker (Dec 2026):** Dr. Garabo replied "Privacy Policy looks good
to me" (text, Dec 17), but the text has changed since (analytics section, and the
Contact section now lists `office@clarkspine.com`), and no effective date is on
record. Send him the final text for approval. Both privacy pages therefore show "Draft pending practice
approval" (EN/ES, `privacy.lastUpdated`) instead of a date. Once the practice
approves the text, replace that status with the approved effective date in
both locales; do not backdate it.

## 4. Rights for future testimonials or photography

Testimonials and star-rating / review structured data remain excluded. Re-adding
any testimonial requires verified wording **and** written publication rights from
each patient. Confirm usage rights for any future photography before publishing.

## 5. "Accepting new patients" availability claim — resolved

The hero eyebrow displays "Accepting new patients · Clark, NJ". Dr. Garabo
confirmed the practice is accepting new patients (Dec 2026). Remove or reword
the eyebrow if that changes.

## 6. Aloha (Review Wave) scheduling, patient forms, and chat

**Decided (Dec 2026):** the practice relies entirely on Aloha for patient forms.
The website no longer hosts or lists downloadable documents, and no additional
PDFs (Personal Injury Questionnaire, Insurance Patient Form, Financial Policy &
HIPAA Notice, or others) are outstanding. The fax number `(908) 497-9442`
remains an office contact detail only.

**Supplied by the practice:** the embed codes for the online scheduler
(`114919a20c8f5a8a84d51be2ddd96a7ea3a98`), the patient intake form
(`1149186218c737f42429eaf7b9c955d9556d0`), and web chat (`4be68c2c76cb8f`,
sent by Aloha support on Dec 14, 2026), configured in
`src/lib/integrations/reviewwave.ts`. Pages: `/schedule`, `/patient-forms`;
chat on every page, loaded after 6 seconds or the visitor's first
scroll/tap/key press.

**Chat ID — pending confirmation:** the practice originally supplied
`4bb48c2176488f`. Both IDs are active, belong to the practice, and publish
identical settings; whether they deliver messages to different inboxes is
unknown. Confirm with Aloha before launch, and send one office-expected test
message after switching.

Observed from the vendor loaders and public embed configuration (Dec 2026),
not confirmed with the provider:

- Scheduler and intake display in **English** (`language` unset / `en_us`). The
  vendor ships Spanish strings, but language is a per-embed provider setting with
  no page-level control. Spanish pages say so and offer the office phone.
- Chat strings are hard-coded **English**; the chat collects name/phone/message
  and the office replies **by text message** (SMS), per the vendor's own copy.
  Aloha support said (Dec 14, 2026) the chat follows the site's language; in
  testing it stayed English on `/es` pages (after the EN/ES toggle and with a
  Spanish browser), and the loader reads no page, URL, or browser language.
- Both chat IDs use `layout_version: 1`: the "Let's Chat?" label has no dismiss
  control (only the opened message panel closes). The vendor's newer layout (v3)
  adds a dismissible greeting, "Replies in a few minutes", and quick questions;
  switching is an Aloha account setting. Aloha has no greeting-delay setting.
- The scheduler configuration's confirmation text reads "Your appointment is
  scheduled…". Site copy does not promise instant confirmation or availability.
- The Aloha scheduler info card lists Mon/Wed/Fri 8:30 AM–1:00 PM and
  3:00–6:00 PM. **Resolved (Dec 2026):** the practice confirmed the 1:00–3:00
  PM lunch closure, and the site now shows the same split hours.
- Widgets rendered on `http://localhost` without domain allow-listing; confirm
  with the provider that the production and preview domains need no setup.
- Aloha CAPTCHA is disabled in the embed configuration; enabling it would need a
  CSP review (see `SECURITY.md`).

Still open: **the practice wants Spanish versions** of the scheduler, patient
forms, and chat (confirmed Dec 2026). A request to Aloha for Spanish embeds
(or a per-embed language setting) is pending; until then the Spanish pages keep
their "this tool is in English" notes and phone fallback; the intake form's specific contents and acknowledgments are the
provider's and the practice's responsibility and are not described on the site.

## 7. About page claims — practice-supplied, pending written sign-off

The About page redesign publishes several claims supplied verbally by the
practice. Confirm each in writing before launch:

- **Ownership and founding.** Dr. Garabo **founded** Garabo Chiropractic Health
  Center, PC / Clark Spine and Pain Relief in 1991 and **owns** it. This drives
  the "Owner and Clinic Director" label under his name, the "founded … in 1991"
  bio paragraph, the "Founder, Owner, and Clinic Director" credential entry, and
  the `founder` link in the About page's Person structured data
  (`providerPersonJsonLd` in `src/lib/seo/structured-data.ts`). If he acquired
  an existing practice rather than starting one, all four must be reworded to
  "has led the practice since 1991" and the `founder` link removed.
- **Academy of Chiropractic trauma team, member since 2018.** Appears in the
  "Advanced clinical training" credential card. The membership year is the only
  unconfirmed part; "Trauma Qualified" itself is already verified (see header).
- **"35+ years" phrasing.** Deliberately static, never computed from the current
  date, so it cannot silently drift and never needs an annual edit. It matches
  the wording already used on the home page hero and stats band.

Content intentionally **removed** from the public page in this redesign:

- The **inactive Pennsylvania (1988) and Massachusetts (1989) licenses** — low
  patient value and visual clutter. Only the active NJ license #MCO-3710 is
  shown. The facts remain accurate, just unpublished.
- The **insurance carrier list**. About now shows a short "Insurance and
  coverage" notice linking to the Patient Center rather than repeating carrier
  names. `src/data/insurance.ts` plus the Patient Center are the single source
  of truth, which also removes the second place Aetna's qualified wording had to
  be maintained (see item 8).
- The **long postgraduate course list** from the legacy
  `clarkspine.com/jamesgarabochiropractor` page was deliberately **not**
  reproduced. It is condensed into six patient-facing "areas of advanced study"
  topics and two summary training entries (see item 9). No individual seminar
  names, dates, or providers are published.

No board certification, specialty certification, or treatment-outcome guarantee
is asserted anywhere on the page or in its structured data.

## 8. Insurance list — practice-supplied (Dec 2026)

The Patient Center plans list now matches the carrier list Dr. Garabo supplied:
**Medicare, UnitedHealthcare, Horizon BC/BS NJ / OMNIA, Hackensack Meridian
(HMH) Inner Circle, Aetna, and Aetna Medicare**. Aetna and Aetna Medicare were
added in Dr. Garabo's second round of feedback (Dec 2026), in answer to which
plans besides Inner Circle are accepted. Still to confirm:

- **UnitedHealthcare** participation terminology (network, plan types).
  Tracked as `verified: false` in `src/data/insurance.ts`.
- **Horizon OMNIA** — that the existing "Tier 1 Provider" note applies to the
  OMNIA plans as listed.
- **Aetna / Aetna Medicare** plan types (commercial network, which Medicare
  Advantage plans). Both are listed by carrier name only and tracked as
  `verified: false` in `src/data/insurance.ts`.

**Archived (removed from the site, kept for restoration):** "Most Major
Insurance Plans", in `archivedInsuranceEntries` in `src/data/insurance.ts` with
its EN/ES names and restore steps. (Aetna was archived earlier and is now
live again.)

## 9. Doctor-supplied content additions (Dec 2026) — pending sign-off

Added from Dr. Garabo's "Website Issues" feedback; confirm wording before launch:

- **Credentials** (About bio; "Advanced clinical training" and "Practice leadership" cards): MRI
  qualified; mini-fellowship in neuroradiology; expert witness and courtroom
  experience. Presented as training and experience, not as a board or
  specialty certification, and not added to the Person structured data.
- **"Hospital Qualified"** — Dr. Garabo confirmed the wording (Dec 2026). It
  now appears in the About bio, the "Advanced clinical training" card (no
  sub-label, since its scope was not described), and the Services credentials
  note. Spanish renders it as "calificación hospitalaria (Hospital
  Qualified)". Not added to the Person structured data.
- **CV-sourced training entries and study descriptions (Dec 2026).** Two
  entries added to the About "Advanced clinical training" row, both taken from
  the "SELECTED POST GRADUATE EDUCATION" list on the legacy
  `clarkspine.com/jamesgarabochiropractor` page:
  - "Training in accident reconstruction" — the four "Accident
    Reconstruction: …" courses (2018) and "Crash Dynamics and Its
    Relationship to Causality" (2016), Academy of Chiropractic Post-Doctoral
    Division.
  - "Training in impairment evaluation" — "Impairment Rating" (2018), which
    covers the AMA Guides to the Evaluation of Permanent Impairment, 6th ed.

  Both are worded as postgraduate coursework: not a certification (the CV uses
  no certification wording), not a specialty, and not an offered service — the
  site does not advertise impairment ratings or accident reconstruction. Not
  added to the Person structured data. The "Spine imaging and MRI", "Spinal
  biomechanics", and "Trauma and collision injuries" study descriptions were
  also expanded from the same list (MRI of degenerative disease with
  overlapping trauma; ligament/disc injury and segmental instability; crash
  dynamics). They make no claim about establishing injury causation or timing.
  Pending Dr. Garabo's confirmation of the wording.
- **New conditions** (Services and Auto Accident Care): orthopedic injuries
  (knees, shoulders, arms, hands, feet), concussion (mTBI/TBI), and anxiety.
  Anxiety is deliberately worded as a symptom taken into account with referral
  when appropriate — the site never claims chiropractic treats anxiety.
- **Foot Levelers custom orthotics** (Services → Treatments).
- **Specialist and MRI referrals** (Services callout, Auto Accident process
  step, home auto-accident callout). The feedback says "our doctors"; copy
  says "we" because the practice has one provider.
- **Office hours**: Tuesday, Thursday, and Saturday are shown as "By
  appointment only" (no set times, so they are omitted from the LocalBusiness
  `openingHoursSpecification`). Mon/Wed/Fri are 8:30 AM–1:00 PM and
  3:00–6:00 PM (lunch closure confirmed Dec 2026), published as two
  opening-hours entries per day.

## 10. Audit content changes (Dec 2026) — pending clinician sign-off

- **Concussion** (Services, Auto Accident Care): reworded per Dr. Garabo's
  feedback (Dec 2026): a concussion can be a TBI or an mTBI; the practice
  evaluates head and neck injuries and refers to the appropriate specialist
  when necessary. No further clinical detail (he does not treat TBI with
  bleeding and asked not to describe it on the site). Confirm the final
  English/Spanish wording with him.
- **Treatment length FAQ** (Patient Center): "Most patients see significant
  improvement within a few weeks" had no supporting evidence on record and was
  replaced with neutral wording (duration and progress depend on the condition
  and individual response). Restore an outcome statement only with approved
  evidence.
- **Auto Accident first-visit section** reuses existing Patient Center
  guidance (what to bring, online forms, personal-injury coverage) and asks
  patients to call to confirm case-specific needs. Not published because not
  supplied: PIP participation, required claim documents, deadlines, or any
  attorney/insurer procedures. Staff could confirm: which accident documents
  (claim number, adjuster/attorney contact, police report) to bring; whether
  the office bills auto insurers directly.

## 11. New treatments (Dec 2026) — pending wording sign-off

Added to Services → "Treatments & therapies" at Dr. Garabo's request:
therapeutic ultrasound, electrical muscle stimulation ("muscle stim"), and
therapeutic exercise / rehab programs. The names came from the practice; the
one-paragraph descriptions (EN/ES) were written for the site and describe the
modality only, with no outcome claims. Confirm the descriptions, and that each
is offered as described (for example, that exercise programs include home
programs).
