# Unverified content — remaining items before launch

The practice has confirmed its core facts (name, provider, address, phone, fax,
year established, office hours), professional credentials (Palmer College of
Chiropractic · 1988, NJ License #MCO-3710, Trauma Qualified), and insurance /
network participation (Medicare, Horizon BCBS of NJ Tier 1, Hackensack Meridian
Inner Circle). Those are now treated as verified and live in
`src/data/practice.ts` and the locale dictionaries.

The following items remain open:

## 1. Public inquiry email

No public inbox address is displayed. The inquiry form delivers server-side to
`INQUIRY_OWNER_EMAIL`; `practice.email` stays `null` until the practice supplies
a public-facing address to show in the UI.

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
appropriate) before launch, especially any HIPAA-adjacent statements.

## 4. Rights for future testimonials or photography

Testimonials and star-rating / review structured data remain excluded. Re-adding
any testimonial requires verified wording **and** written publication rights from
each patient. Confirm usage rights for any future photography before publishing.

## 5. "Accepting new patients" availability claim

The hero eyebrow now displays "Accepting new patients · Clark, NJ". Confirm with
the practice that they are actively accepting new patients before launch; remove
or reword the eyebrow if that is not current.

## 6. Patient Center documents and intake URL — pending

The Patient Center (`/en/patient-center`, `/es/patient-center`) preserves the
form list from the original (alpha) Patient Center page: **New Patient Intake
Form, Personal Injury Questionnaire, Insurance Patient Form, Financial Policy &
HIPAA Notice**. All resources currently render as intentional disabled
placeholders. Still pending from the practice:

- Final editable PDF files (English **and** Spanish) for the Personal Injury
  Questionnaire, Insurance Patient Form, and Financial Policy & HIPAA Notice.
  Files go under `public/documents/patient-forms/en/` and `.../es/`; activate
  each one by setting its `source` path and `available` flag in
  `src/data/patient-forms.ts`.
- The URL for the **New Patient Intake Form** (it will be an external online
  form, not a PDF). The practice **no longer uses ChiroTouch** (Dec 2026); its
  portal link was removed and the card is back to an "online form coming soon"
  placeholder. The replacement ("Aloha") is pending — do not invent a URL.
- Confirmation that the preserved alpha form names and descriptions are still
  the names the office uses, and legal review of the Financial Policy & HIPAA
  Notice title/wording once the real document exists.

Treated as user-provided requirements (not invented): preserve the original
Patient Center content; forms-submission email `Garabochiro@gmail.com`
(`practice.formsEmail`); the intake form will be an external link; the other
forms will be bilingual editable PDFs. The fax number used is the verified
`(908) 497-9442` from `src/data/practice.ts`.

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
  topics. No individual seminar names, dates, or providers are published.

No board certification, specialty certification, or treatment-outcome guarantee
is asserted anywhere on the page or in its structured data.

## 8. Insurance list — practice-supplied (Dec 2026)

The Patient Center plans list now matches the carrier list Dr. Garabo supplied:
**Medicare, UnitedHealthcare, Horizon BC/BS NJ / OMNIA, and Hackensack Meridian
(HMH) Inner Circle**. Still to confirm:

- **UnitedHealthcare** participation terminology (network, plan types).
  Tracked as `verified: false` in `src/data/insurance.ts`.
- **Horizon OMNIA** — that the existing "Tier 1 Provider" note applies to the
  OMNIA plans as listed.
- **HMH hospital plans** — the practice's note says to check with Gail which
  Hackensack Meridian hospital plans are accepted. Nothing beyond "Inner
  Circle" is published until then.

**Archived (removed from the site, kept for restoration):** Aetna and "Most
Major Insurance Plans". Both live in `archivedInsuranceEntries` in
`src/data/insurance.ts` with their EN/ES names and restore steps.

## 9. Doctor-supplied content additions (Dec 2026) — pending sign-off

Added from Dr. Garabo's "Website Issues" feedback; confirm wording before launch:

- **Credentials** (About bio; "Advanced clinical training" and "Practice leadership" cards): MRI
  qualified; mini-fellowship in neuroradiology; expert witness and courtroom
  experience. Presented as training and experience, not as a board or
  specialty certification, and not added to the Person structured data.
- **"Hospital"** — the feedback lists "MRI Qualified/Hospital/Mini Fellowship
  in Neuroradiology". The meaning of "Hospital" (privileges? hospital-based
  training?) is unconfirmed, so it is **not** published yet.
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
  `openingHoursSpecification`). Mon/Wed/Fri hours are unchanged.
