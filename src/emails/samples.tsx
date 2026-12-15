import type { Locale } from "@/i18n/locales";

import { type EmailImageKey, emailImages } from "./assets/images";
import type { EmailImageSources } from "./components/EmailLayout";
import { confirmationLabels, ownerLabels } from "./copy";
import { InquiryConfirmation } from "./InquiryConfirmation";
import { InquiryOwnerNotification } from "./InquiryOwnerNotification";
import { OWNER_LOCALE, type InquiryEmailData } from "./render";

/**
 * Sample submissions for email previews and QA (`npm run email:dev`,
 * `npm run email:qa`, `npm run email:send-test`). Fictional people and
 * example.com / example-*.com addresses only.
 */
export interface EmailSample {
  /** Stable id used in file names. */
  id: string;
  kind: "confirmation" | "owner";
  /** Site language the visitor wrote from. */
  locale: Locale;
  data: InquiryEmailData;
}

const typical: Record<Locale, InquiryEmailData> = {
  en: {
    firstName: "Maria",
    lastName: "Lopez",
    email: "maria.lopez@example.com",
    phone: "9085551234",
    subject: "Auto accident",
    message:
      "Hi, I was in a car accident last week and my neck has been stiff since.\nDo you have availability on Friday?",
  },
  es: {
    firstName: "María",
    lastName: "López",
    email: "maria.lopez@example.com",
    phone: "9085551234",
    subject: "Accidente de auto",
    message:
      "Hola, tuve un accidente de auto la semana pasada y me duele el cuello.\n¿Tienen citas el viernes?",
  },
};

/** Worst case for wrapping: long names, address, unbroken text, many lines. */
const long: InquiryEmailData = {
  firstName: "Maximiliano Alejandro",
  lastName: "Fernández-Villanueva de la Cruz",
  email: "maximiliano.fernandez.villanueva.delacruz@example-company-domain.com",
  phone: "9085551234",
  subject: "Pregunta sobre seguro, horarios y documentos para mi primera cita",
  message: [
    "Buenas tardes. Tengo varias preguntas antes de mi primera visita:",
    "",
    "1. ¿Aceptan Aetna Medicare?",
    "2. ¿Necesito traer mis radiografías y el informe de la resonancia magnética?",
    "3. ¿Puedo ir un sábado?",
    "",
    "Referencia del reclamo: CLAIM-2026-000000000000000000000000000000000000-ABCDEFGHIJ",
    "Muchas gracias por su ayuda.",
  ].join("\n"),
};

export const emailSamples: EmailSample[] = [
  { id: "confirmation-en", kind: "confirmation", locale: "en", data: typical.en },
  { id: "confirmation-es", kind: "confirmation", locale: "es", data: typical.es },
  { id: "owner-from-en", kind: "owner", locale: "en", data: typical.en },
  { id: "owner-from-es", kind: "owner", locale: "es", data: typical.es },
  { id: "confirmation-es-long", kind: "confirmation", locale: "es", data: long },
  { id: "owner-from-es-long", kind: "owner", locale: "es", data: long },
];

/** Images as data URIs — for browser previews only (Gmail blocks data URIs). */
export const previewImages = Object.fromEntries(
  (Object.keys(emailImages) as EmailImageKey[]).map((key) => [
    key,
    `data:image/png;base64,${emailImages[key].base64}`,
  ]),
) as EmailImageSources;

/** Preview element for one sample (used by `src/emails/previews/`). */
export function SampleEmail({ id }: { id: string }) {
  const sample = emailSamples.find((s) => s.id === id);
  if (!sample) throw new Error(`Unknown email sample: ${id}`);
  return sample.kind === "confirmation" ? (
    <InquiryConfirmation
      locale={sample.locale}
      labels={confirmationLabels[sample.locale]}
      data={sample.data}
      images={previewImages}
    />
  ) : (
    <InquiryOwnerNotification
      locale={OWNER_LOCALE}
      submittedLocale={sample.locale}
      labels={ownerLabels[OWNER_LOCALE]}
      data={sample.data}
      requestId="preview-0000"
      images={previewImages}
    />
  );
}
