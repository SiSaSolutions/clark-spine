/**
 * Centralized insurance / coverage registry — the single source of truth for
 * which plans and coverage categories the practice works with, in display
 * order.
 *
 * Localized display names and participation notes live in the locale
 * dictionaries (`patientCenter.insurance.providers`), paired by `id`. The
 * plans group follows the carrier list Dr. Garabo supplied (Dec 2026):
 * Medicare, UnitedHealthcare, Horizon BCBS / OMNIA, HMH Inner Circle, and
 * (added in his second round of feedback) Aetna and Aetna Medicare.
 * Entries the practice no longer lists are kept in `archivedInsuranceEntries`
 * below so they can be restored without rewriting their copy.
 *
 * `group` separates accepted insurance plans/networks from the practice's other
 * coverage and payment options (personal injury, uninsured/underinsured
 * assistance, payment plans) so the UI can present each set under its own
 * clearly labeled heading — a payment or case category is never shown as an
 * insurance provider. `icon` is a locale-neutral key resolved by
 * `@/components/ui/Icon`.
 */

export type InsuranceEntryId =
  | "medicare"
  | "horizon-bcbs-nj"
  | "hackensack-meridian"
  | "aetna"
  | "aetna-medicare"
  | "unitedhealthcare"
  | "uninsured"
  | "personal-injury"
  | "payment-plans";

/** "plans" = accepted insurance plans/networks; "options" = other coverage & payment options. */
export type InsuranceGroup = "plans" | "options";

export interface InsuranceEntry {
  id: InsuranceEntryId;
  group: InsuranceGroup;
  /** Decorative icon key resolved by `@/components/ui/Icon`. */
  icon: string;
  /**
   * Verification status: true when confirmed by the practice (see
   * UNVERIFIED.md). Entries supplied by Dr. Garabo but not yet confirmed at the
   * plan level (network tier, plan types) stay false.
   */
  verified: boolean;
}

/**
 * Display order per group — insurance plans/networks first (Medicare leads),
 * then the practice's additional coverage and payment options. The i18n
 * `providers` arrays and the content test mirror this id order.
 */
export const insuranceEntries: InsuranceEntry[] = [
  { id: "medicare", group: "plans", icon: "hospital", verified: true },
  { id: "unitedhealthcare", group: "plans", icon: "shield", verified: false },
  { id: "horizon-bcbs-nj", group: "plans", icon: "health", verified: true },
  { id: "hackensack-meridian", group: "plans", icon: "network", verified: true },
  { id: "aetna", group: "plans", icon: "shield", verified: false },
  { id: "aetna-medicare", group: "plans", icon: "hospital", verified: false },
  { id: "personal-injury", group: "options", icon: "scale", verified: true },
  { id: "uninsured", group: "options", icon: "support", verified: true },
  { id: "payment-plans", group: "options", icon: "wallet", verified: true },
];

/**
 * Plans the practice no longer lists (removed at Dr. Garabo's request, Dec
 * 2026; Aetna was later restored as a live entry). Not rendered anywhere — kept so an entry can be restored by moving it
 * back into `insuranceEntries`, re-adding its id to `InsuranceEntryId`, and
 * re-adding its `providers` row (names below) to both locale dictionaries.
 */
export const archivedInsuranceEntries = [
  {
    id: "major-plans",
    group: "plans",
    icon: "license",
    names: { en: "Most Major Insurance Plans", es: "La Mayoría de los Seguros" },
    note: "Replaced by the explicit carrier list.",
  },
] as const;
