import type { Locale } from "@/i18n/locales";

import type { ConfirmationProps } from "./InquiryConfirmation";
import type { OwnerNotificationProps } from "./InquiryOwnerNotification";

/**
 * Localized copy for transactional emails, kept separate from the site
 * dictionaries so templates stay self-contained and testable. Not checked by
 * `check:i18n`; `src/emails/emails.test.tsx` checks both locales render.
 */

type OwnerLabels = OwnerNotificationProps["labels"];
type ConfirmationLabels = ConfirmationProps["labels"];

/** Footer and shell copy shared by every email. */
export const layoutLabels: Record<
  Locale,
  {
    tagline: string;
    contactHeading: string;
    hoursHeading: string;
    phone: string;
    fax: string;
    directions: string;
    website: string;
    schedule: string;
  }
> = {
  en: {
    tagline: "Chiropractic care in Clark, New Jersey, since 1991.",
    contactHeading: "Contact",
    hoursHeading: "Office hours",
    phone: "Phone",
    fax: "Fax",
    directions: "Get directions",
    website: "Visit our website",
    schedule: "Schedule online",
  },
  es: {
    tagline: "Atención quiropráctica en Clark, Nueva Jersey, desde 1991.",
    contactHeading: "Contacto",
    hoursHeading: "Horario de oficina",
    phone: "Teléfono",
    fax: "Fax",
    directions: "Cómo llegar",
    website: "Visite nuestro sitio web",
    schedule: "Programar en línea",
  },
};

export const ownerLabels: Record<Locale, OwnerLabels> = {
  en: {
    preview: "New message from the website contact form",
    eyebrow: "Website message",
    heading: "New website message",
    headingFrom: "New message from {name}",
    intro: "A new message was submitted through the contact form on the website.",
    details: "Contact details",
    name: "Name",
    email: "Email",
    phone: "Phone",
    subject: "Subject",
    language: "Language",
    languageNames: { en: "English", es: "Spanish (sent from the Spanish site)" },
    message: "Message",
    replyCta: "Reply by email",
    callCta: "Call {phone}",
    replySubject: "Re: your message to Clark Spine and Pain Relief",
    requestId: "Reference",
    notProvided: "Not provided",
  },
  es: {
    preview: "Nuevo mensaje desde el formulario de contacto del sitio web",
    eyebrow: "Mensaje del sitio web",
    heading: "Nuevo mensaje del sitio web",
    headingFrom: "Nuevo mensaje de {name}",
    intro: "Se envió un nuevo mensaje mediante el formulario de contacto del sitio web.",
    details: "Datos de contacto",
    name: "Nombre",
    email: "Correo",
    phone: "Teléfono",
    subject: "Asunto",
    language: "Idioma",
    languageNames: { en: "Inglés", es: "Español (enviado desde el sitio en español)" },
    message: "Mensaje",
    replyCta: "Responder por correo",
    callCta: "Llamar al {phone}",
    replySubject: "Re: su mensaje a Clark Spine and Pain Relief",
    requestId: "Referencia",
    notProvided: "No proporcionado",
  },
};

export const confirmationLabels: Record<Locale, ConfirmationLabels> = {
  en: {
    preview: "We received your message — Clark Spine and Pain Relief",
    eyebrow: "Message received",
    heading: "We received your message",
    greeting: "Hello",
    body1:
      "Thank you for contacting Clark Spine and Pain Relief. This email confirms we received your message; our team will be in touch to follow up.",
    body2:
      "This message is a confirmation only and does not establish a doctor–patient relationship.",
    yourMessage: "Your message",
    soonerHeading: "Need to reach us sooner?",
    soonerBody:
      "Call the office during business hours, or schedule an appointment online.",
    callCta: "Call {phone}",
    scheduleCta: "Schedule online",
    signoff: "Warm regards,",
    practiceName: "Clark Spine and Pain Relief",
    emergencyNote:
      "If you are experiencing a medical emergency, call 911 or go to the nearest emergency room. Do not use email to report an emergency.",
  },
  es: {
    preview: "Recibimos su mensaje — Clark Spine and Pain Relief",
    eyebrow: "Mensaje recibido",
    heading: "Recibimos su mensaje",
    greeting: "Hola",
    body1:
      "Gracias por comunicarse con Clark Spine and Pain Relief. Este correo confirma que recibimos su mensaje; nuestro equipo se comunicará con usted para dar seguimiento.",
    body2:
      "Este mensaje es solo una confirmación y no establece una relación médico–paciente.",
    yourMessage: "Su mensaje",
    soonerHeading: "¿Necesita comunicarse antes?",
    soonerBody: "Llame a la oficina en horario de atención o programe una cita en línea.",
    callCta: "Llamar al {phone}",
    scheduleCta: "Programar en línea",
    signoff: "Cordialmente,",
    practiceName: "Clark Spine and Pain Relief",
    emergencyNote:
      "Si tiene una emergencia médica, llame al 911 o acuda a la sala de emergencias más cercana. No use el correo para reportar una emergencia.",
  },
};

/** Replace `{token}` placeholders (same convention as the site dictionaries). */
export function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}
