import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EducationCredentials } from "./EducationCredentials";
import en from "@/i18n/en";
import es from "@/i18n/es";

const props = {
  eyebrow: "Credentials & training",
  heading: "Education & licensure",
  intro: "An introductory sentence about credentials.",
  groups: [
    {
      title: "Education",
      items: [
        {
          main: "Doctor of Chiropractic",
          sub: "Palmer College of Chiropractic · Davenport, IA · 1988",
        },
      ],
    },
    {
      title: "Licensure",
      items: [
        { main: "New Jersey License #MCO-3710", sub: "Active" },
        { main: "Licensed and practicing since 1989", sub: "" },
      ],
    },
    {
      title: "Practice leadership",
      items: [
        {
          main: "Founder, Owner, and Clinic Director",
          sub: "Clark Spine and Pain Relief · Clark, NJ · 1991 – Present",
        },
      ],
    },
    {
      title: "Advanced clinical training",
      items: [{ main: "Trauma qualified", sub: "Care for collision and injury cases" }],
    },
  ],
};

function groupRows() {
  const groupList = screen.getByRole("list", { name: props.heading });
  return within(groupList)
    .getAllByRole("listitem")
    .filter((item) => item.parentElement === groupList);
}

describe("EducationCredentials", () => {
  it("renders the eyebrow, heading, and intro", () => {
    render(<EducationCredentials {...props} />);
    expect(
      screen.getByRole("heading", { level: 2, name: props.heading }),
    ).toBeInTheDocument();
    expect(screen.getByText(props.eyebrow)).toBeInTheDocument();
    expect(screen.getByText(props.intro)).toBeInTheDocument();
  });

  it("labels the section with the heading and keeps the deep-link anchor", () => {
    render(<EducationCredentials {...props} />);
    expect(screen.getByRole("region", { name: props.heading })).toBeInTheDocument();
    // Services and Auto Accident Care link to #credentials-heading.
    expect(screen.getByRole("heading", { level: 2 })).toHaveAttribute(
      "id",
      "credentials-heading",
    );
  });

  it("renders one row per group, in order, each with a level-3 heading", () => {
    render(<EducationCredentials {...props} />);
    const rows = groupRows();
    expect(rows).toHaveLength(props.groups.length);
    rows.forEach((row, index) => {
      expect(
        within(row).getByRole("heading", { level: 3, name: props.groups[index]!.title }),
      ).toBeInTheDocument();
    });
  });

  it("lists every entry of a group in its own nested list, omitting empty details", () => {
    render(<EducationCredentials {...props} />);
    const rows = groupRows();
    rows.forEach((row, index) => {
      const group = props.groups[index]!;
      const entries = within(row).getAllByRole("listitem");
      expect(entries).toHaveLength(group.items.length);
      group.items.forEach((item, itemIndex) => {
        const entry = entries[itemIndex]!;
        expect(within(entry).getByText(item.main)).toBeInTheDocument();
        // Main line plus a detail line only when there is a detail.
        expect(entry.querySelectorAll("p")).toHaveLength(item.sub ? 2 : 1);
        if (item.sub) expect(within(entry).getByText(item.sub)).toBeInTheDocument();
      });
    });
  });

  it("wraps detail lines only between long parts, never before a separator", () => {
    render(<EducationCredentials {...props} />);
    const detail = screen.getByText(/^Clark Spine and Pain Relief/);
    // Separator sticks to the part before it; the short place and the date
    // range that ends the line stay together, so "– Present" cannot orphan.
    expect(detail.textContent).toBe(
      "Clark Spine and Pain Relief\u00a0· Clark,\u00a0NJ\u00a0·\u00a01991\u00a0–\u00a0Present",
    );
  });

  it("hides the decorative icon rail from assistive technology", () => {
    render(<EducationCredentials {...props} />);
    for (const row of groupRows()) {
      const rail = row.firstElementChild;
      expect(rail).toHaveAttribute("aria-hidden", "true");
      expect(rail?.textContent).toBe("");
    }
  });

  it("keeps every entry in normal page flow, not a scroll strip", () => {
    render(<EducationCredentials {...props} />);
    const groupList = screen.getByRole("list", { name: props.heading });
    // jsdom computes no layout, so class strings are the only thing a unit
    // test can hold here; the real guard is the visual-QA
    // scrollWidth <= innerWidth assertion at 320px.
    for (const list of [groupList, ...within(groupList).getAllByRole("list")]) {
      expect(list).not.toHaveAttribute("tabindex");
      expect(list.className).not.toMatch(
        /overflow-x|snap-|scroll-p|-mx-|line-clamp|truncate/,
      );
    }
  });
});

describe("About credentials dictionary content", () => {
  for (const [locale, dict] of [
    ["en", en],
    ["es", es],
  ] as const) {
    const { credentials, focus } = dict.about;
    const groups = [
      credentials.education,
      credentials.licensure,
      credentials.leadership,
      credentials.training,
    ];

    it(`${locale}: has 14 entries split 2 / 2 / 3 / 7 across four groups`, () => {
      expect(groups.map((group) => group.items.length)).toEqual([2, 2, 3, 7]);
    });

    it(`${locale}: presents the CV additions as coursework, not certification`, () => {
      const training = JSON.stringify(credentials.training.items);
      expect(training).toMatch(/reconstru/i);
      expect(training).toContain("AMA Guides to the Evaluation of Permanent Impairment");
      expect(training).not.toMatch(/certif/i);
    });

    it(`${locale}: keeps six areas of advanced study`, () => {
      expect(focus.items).toHaveLength(6);
    });
  }
});
