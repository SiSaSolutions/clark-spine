import { describe, expect, it } from "vitest";

import en from "@/i18n/en";
import es from "@/i18n/es";

import { dayGroupLabel, groupedHours } from "./hours";

describe("groupedHours", () => {
  it("groups days that share a schedule, in week order", () => {
    const groups = groupedHours();
    expect(groups.map((g) => g.days)).toEqual([
      ["monday", "wednesday", "friday"],
      ["tuesday", "thursday", "saturday"],
      ["sunday"],
    ]);
    expect(groups[0]?.periods.map((p) => [p.opens, p.closes])).toEqual([
      ["08:30", "13:00"],
      ["15:00", "18:00"],
    ]);
    expect(groups[1]?.byAppointment).toBe(true);
    expect(groups[2]).toMatchObject({ periods: [], byAppointment: false });
  });

  it("keeps days apart when their hours differ", () => {
    const groups = groupedHours([
      { day: "monday", schemaDay: "Monday", periods: [] },
      { day: "tuesday", schemaDay: "Tuesday", periods: [], byAppointment: true },
    ]);
    expect(groups).toHaveLength(2);
  });
});

describe("dayGroupLabel", () => {
  it("abbreviates multi-day groups and keeps full names for assistive tech", () => {
    expect(dayGroupLabel(["monday", "wednesday", "friday"], en.footer)).toEqual({
      short: "Mon · Wed · Fri",
      full: "Monday, Wednesday, Friday",
    });
    expect(dayGroupLabel(["tuesday", "thursday", "saturday"], es.footer).short).toBe(
      "Mar · Jue · Sáb",
    );
  });

  it("uses the full name for a single day", () => {
    expect(dayGroupLabel(["sunday"], es.footer)).toEqual({
      short: "Domingo",
      full: "Domingo",
    });
  });
});
