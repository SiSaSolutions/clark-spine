import { type OpeningHours, type OpeningPeriod, practice } from "@/data/practice";

type Day = OpeningHours["day"];

/** Days that share the same schedule, in week order of their first day. */
export interface HoursGroup {
  days: Day[];
  periods: readonly OpeningPeriod[];
  byAppointment: boolean;
}

/**
 * Collapse the weekly schedule into groups of days with identical hours —
 * e.g. Mon · Wed · Fri / Tue · Thu · Sat / Sunday — so the footer and emails
 * show three rows instead of seven. Shared by the site footer and the email
 * footer so both always group the same way.
 */
export function groupedHours(
  hours: readonly OpeningHours[] = practice.hours,
): HoursGroup[] {
  const groups: HoursGroup[] = [];
  const keyOf = (periods: readonly OpeningPeriod[], byAppointment: boolean) =>
    JSON.stringify([periods.map((p) => [p.opens, p.closes]), byAppointment]);

  for (const h of hours) {
    const byAppointment = Boolean(h.byAppointment);
    const key = keyOf(h.periods, byAppointment);
    const group = groups.find((g) => keyOf(g.periods, g.byAppointment) === key);
    if (group) group.days.push(h.day);
    else groups.push({ days: [h.day], periods: h.periods, byAppointment });
  }
  return groups;
}

/**
 * Labels for a day group: `short` for display ("Mon · Wed · Fri", or the full
 * name for a single day) and `full` for assistive technology
 * ("Monday, Wednesday, Friday").
 */
export function dayGroupLabel(
  days: readonly Day[],
  names: { days: Record<Day, string>; daysShort: Record<Day, string> },
): { short: string; full: string } {
  const full = days.map((d) => names.days[d]).join(", ");
  if (days.length === 1) return { short: full, full };
  return { short: days.map((d) => names.daysShort[d]).join(" · "), full };
}
