# Email QA — Contact form emails

How to check the two Contact form emails (visitor confirmation and office
notification) across mail clients, screen sizes, light and dark mode, and both
languages. The templates live in `src/emails/`. The send path and every tool
below use the same renderer, `src/emails/render.tsx`, so what you check is
what gets sent.

## What each email does

| Email | Language | Recipient |
| --- | --- | --- |
| Confirmation | The language of the site the visitor used (`/en` or `/es`), including the footer. Fixed text: it contains no submitted content (no name, no message), because the address is unverified | The visitor |
| Office notification | Always English. A **Language** row and an `[ES]` subject tag mark Spanish submissions | `INQUIRY_OWNER_EMAIL` |

Those recipients apply only to `EMAIL_DELIVERY=live` in real production. Elsewhere both emails go to `DEV_EMAIL_OVERRIDE` (`redirect`), to local files (`capture`, the local default), or nowhere (`off`) — see `src/lib/email.ts` and `.env.example`.

## 1. Design preview (no email sent)

```bash
npm run email:dev        # http://localhost:3030
```

Live preview of every sample in `src/emails/previews/`:

- English and Spanish confirmations
- office notifications from the English and Spanish sites
- long-content variants with long names, a long email address, an unbroken reference number, and a multi-line message

Edits to the templates reload automatically. The preview toolbar switches between desktop and mobile widths. Sample data lives in `src/emails/samples.tsx`.

## 2. Automated screenshot matrix (no email sent)

```bash
npm run email:qa                              # every sample
npm run email:qa -- --only=confirmation-es    # one sample
```

This renders every sample and screenshots it under browser approximations of the main clients. It writes `artifacts/email-qa/index.html`, a contact sheet you can open in a browser, plus the HTML and plain-text version of each email.

| Scenario | Engine | Widths | Approximates |
| --- | --- | --- | --- |
| `apple-light` | WebKit | 320, 375, 768, 1024 | Apple Mail and iOS Mail, light |
| `apple-dark` | WebKit | 375, 1024 | Apple Mail and iOS Mail with dark mode on (the email should stay light) |
| `gmail-light` | Chromium, web fonts blocked | 320, 375, 600, 1024 | Gmail web and apps (fallback fonts) |
| `gmail-app-forced-dark` | Chromium + full color inversion | 375 | Gmail iOS/Android dark mode (the app recolors the email itself) |

The script exits non-zero and lists the problem if any of these happen:

- horizontal overflow at any width
- a broken image
- HTML over ~100 KB (Gmail clips messages larger than about 102 KB)

These are approximations. Always confirm in real inboxes (step 3).

## 3. Real inboxes

```bash
npm run email:send-test                            # all six samples
npm run email:send-test -- --only=owner-from-es    # one sample
```

This sends each sample to `DEV_EMAIL_OVERRIDE` with a `[TEST]` subject prefix. It needs these values in `.env.local`:

- `RESEND_API_KEY`
- `INQUIRY_FROM_EMAIL`
- `DEV_EMAIL_OVERRIDE`

The script never emails the sample addresses and refuses to run with `NODE_ENV=production`. Locally, logos are sent as inline (CID) images. Once `NEXT_PUBLIC_SITE_URL` is a public https origin, they load from `/brand/`.

To test a full end-to-end submission instead, run `npm run dev` and submit the form on `/en/contact` and on `/es/contact`.

### Client matrix

Check each row in light **and** dark mode, unless the row says otherwise.

| Client | How to switch dark mode | What to expect |
| --- | --- | --- |
| Apple Mail (macOS) | System Settings → Appearance | Stays in the light design |
| iOS Mail (iPhone, iPad) | Settings → Display & Brightness | Stays light; buttons and the footer columns stack under 520px |
| Gmail web | Gmail themes don't recolor message bodies | Light design, fallback fonts (Georgia and Helvetica/Arial) |
| Gmail iOS / Android app | Device dark mode | Gmail inverts colors itself. Navy areas turn light, but everything stays readable and the logo sits on a white badge |
| Outlook.com / Outlook web | Settings → General → Appearance | Outlook may darken light areas itself; check that text stays readable |
| Outlook for Mac / iOS / Android | Device or app appearance | Usually stays light; may darken like Outlook.com |
| New Outlook for Windows | Settings → Appearance | Similar to Outlook.com |
| Classic Outlook for Windows (Word engine) | File → Office Account → Office Theme | Fixed 600px width (MSO wrapper); square corners. Outlook may recolor dark mode on its own |
| Yahoo Mail / AOL | — | Light design; check that buttons and links work |

Classic Outlook for Windows can't be reproduced on a Mac. Use a Windows machine, or a rendering service (Litmus, Email on Acid) if one is available.

### Checklist per client

- [ ] Logo is sharp and readable. If the app darkens the email, the logo sits on its white badge.
- [ ] Heading, body text, cards, and emergency notice are readable. No dark text on a dark background.
- [ ] Buttons open the phone dialer or the localized `/schedule` page, and **Reply by email** opens a reply to the visitor.
- [ ] Footer band shows the address, phone, and fax beside the grouped hours (Mon · Wed · Fri with two time ranges, Tue · Thu · Sat by appointment, Sunday closed).
- [ ] Phone, around 375px wide: one column, no sideways scrolling, buttons full width.
- [ ] Spanish confirmation is Spanish everywhere, including the footer and day names.
- [ ] Office notification from the Spanish site has the `[ES]` subject tag and the Language row.
- [ ] Plain-text version is readable (most clients have "Show original" or a plain-text view).

## How the design adapts

- **Inline styles** are the baseline that every client renders. Colors mirror `src/styles/globals.css` in `src/emails/components/theme.ts`.
- **Dark mode:** the design is light-only. `color-scheme: light only` asks Apple Mail, iOS Mail, and Outlook for Mac to keep it light. Apps that darken emails anyway (Gmail apps, Outlook.com, Outlook for Windows) recolor it themselves. The design uses colors that stay readable when inverted, and the logo sits on a white badge.
- **Head styles** (`headStyles` in `theme.ts`) add only the single-column layout under 520px. It lives in its own `<style>` block, because Gmail discards a whole block when it meets a rule it doesn't support.
- **The header logo** is a 3× PNG made by `node scripts/generate-brand-assets.mjs --only=email`, because mail clients don't reliably render SVG or web fonts.
- **Footer** mirrors the site footer (`src/components/layout/Footer.tsx`). Both group the hours with `groupedHours()` from `src/lib/hours.ts`.
- **Fonts:** Lora and Inter load where clients allow web fonts (Apple Mail, iOS Mail). Elsewhere the same system fallbacks as the site apply.
