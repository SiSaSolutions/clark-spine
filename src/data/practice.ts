/**
 * Single source of truth for the practice's factual, locale-neutral data.
 *
 * Every value here is subject to business verification (see UNVERIFIED.md).
 * Contact details, hours, and geo are consumed by the footer, contact page,
 * and LocalBusiness structured data so there is exactly one place to update.
 */

/** One continuous block of open time within a day. */
export interface OpeningPeriod {
  /** 24h "HH:MM". */
  opens: string;
  closes: string;
  /** Human-readable range shown in the UI. */
  display: string;
}

export interface OpeningHours {
  /** Day index, 0 = Monday … 6 = Sunday (matches dictionary `footer.days`). */
  day: "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";
  /** Schema.org day name for structured data. */
  schemaDay:
    "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday" | "Sunday";
  /**
   * Set open periods in display order; several when the office closes midday
   * (e.g. a lunch break). Empty when the day has no set hours.
   */
  periods: readonly OpeningPeriod[];
  /**
   * True on days the office has no set hours but sees patients by appointment
   * only. Such days carry no periods, so they are omitted from structured data.
   */
  byAppointment?: boolean;
}

export const practice = {
  name: "Clark Spine and Pain Relief",
  legalName: "Garabo Chiropractic Health Center, PC",
  providerName: "Dr. James Garabo, DC",

  phone: {
    display: "(908) 497-9440",
    href: "tel:+19084979440",
    e164: "+19084979440",
  },
  fax: {
    display: "(908) 497-9442",
  },
  /**
   * Public email is not yet supplied by the practice; no email is shown in the
   * UI until a public address is confirmed (see UNVERIFIED.md).
   */
  email: null as string | null,

  address: {
    line1: "118 Westfield Avenue",
    line2: "Suites 3 & 4",
    city: "Clark",
    region: "NJ",
    regionName: "New Jersey",
    postalCode: "07066",
    country: "US",
  },

  /**
   * Google Maps directions link — searches by business name + full address (no
   * fabricated coords) so it resolves to the same place as the embedded map.
   */
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Garabo+Chiropractic+Health+Center+118+Westfield+Avenue+Clark+NJ+07066",

  /**
   * Keyless Google Maps embed for an `<iframe>` (no API key / paid JS SDK).
   * Queries the business name + address and requests a close zoom (`z`) so the
   * map centers on Marcus Plaza rather than a broad view of Clark;
   * `output=embed` renders the interactive map.
   */
  mapsEmbedUrl:
    "https://www.google.com/maps?q=Garabo%20Chiropractic%20Health%20Center%2C%20118%20Westfield%20Avenue%2C%20Clark%2C%20NJ%2007066&z=17&output=embed",

  establishedYear: 1991,

  /**
   * Mon/Wed/Fri close for lunch 1:00–3:00 PM (confirmed by Dr. Garabo, Dec
   * 2026; matches the Aloha scheduler).
   */
  hours: [
    {
      day: "monday",
      schemaDay: "Monday",
      periods: [
        { opens: "08:30", closes: "13:00", display: "8:30 AM – 1:00 PM" },
        { opens: "15:00", closes: "18:00", display: "3:00 PM – 6:00 PM" },
      ],
    },
    { day: "tuesday", schemaDay: "Tuesday", periods: [], byAppointment: true },
    {
      day: "wednesday",
      schemaDay: "Wednesday",
      periods: [
        { opens: "08:30", closes: "13:00", display: "8:30 AM – 1:00 PM" },
        { opens: "15:00", closes: "18:00", display: "3:00 PM – 6:00 PM" },
      ],
    },
    { day: "thursday", schemaDay: "Thursday", periods: [], byAppointment: true },
    {
      day: "friday",
      schemaDay: "Friday",
      periods: [
        { opens: "08:30", closes: "13:00", display: "8:30 AM – 1:00 PM" },
        { opens: "15:00", closes: "18:00", display: "3:00 PM – 6:00 PM" },
      ],
    },
    { day: "saturday", schemaDay: "Saturday", periods: [], byAppointment: true },
    { day: "sunday", schemaDay: "Sunday", periods: [] },
  ] satisfies OpeningHours[],
} as const;

export function formattedAddress(): string {
  const a = practice.address;
  return `${a.line1}, ${a.line2}, ${a.city}, ${a.region} ${a.postalCode}`;
}
