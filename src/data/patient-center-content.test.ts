import { describe, expect, it } from "vitest";

import { archivedInsuranceEntries, insuranceEntries } from "./insurance";
import { practice } from "./practice";
import en from "@/i18n/en";
import es from "@/i18n/es";
import { indexablePages, localePath, primaryNav } from "@/lib/routes";

/**
 * Guards the Patient Center as a visit-preparation hub: Aloha provides all
 * patient forms (no website-hosted documents or document-submission workflow),
 * verified preparation guidance and FAQs are preserved, and the insurance list
 * matches the carriers the practice supplied (retired entries are archived).
 */

describe("Patient Center visit-preparation content", () => {
  it("keeps the preserved preparation and treatment FAQs", () => {
    for (const dict of [en, es]) {
      expect(dict.patientCenter.faq.items).toHaveLength(5);
    }
    const questions = en.patientCenter.faq.items.map((item) => item.question);
    expect(questions).toContain("What should I bring to my first appointment?");
    expect(questions).toContain("Do you accept my insurance?");
    expect(questions).toContain("How long are treatment plans?");
  });

  it("keeps the verified what-to-bring items", () => {
    expect(en.patientCenter.bring.items).toEqual([
      "A valid photo ID",
      "Your insurance card",
      "Any imaging (X-ray, MRI) films or reports related to your condition",
    ]);
    expect(es.patientCenter.bring.items).toHaveLength(3);
  });

  it("drops the retired PDF download and document-submission workflow", () => {
    for (const dict of [en, es]) {
      const text = JSON.stringify(dict).toLowerCase();
      for (const retired of ["pdf", "download", "coming soon", "garabochiro@gmail.com"]) {
        expect(text).not.toContain(retired);
      }
      expect(dict.patientCenter).not.toHaveProperty("resources");
      expect(dict.patientCenter).not.toHaveProperty("submission");
      expect(dict.patientCenter).not.toHaveProperty("workflow");
    }
    expect(practice).not.toHaveProperty("formsEmail");
  });

  it("keeps the fax number as an office contact detail", () => {
    expect(practice.fax.display).toBe("(908) 497-9442");
  });

  it("does not claim specific intake contents or HIPAA compliance", () => {
    for (const dict of [en, es]) {
      const text = JSON.stringify([dict.patientCenter, dict.patientForms]);
      expect(text).not.toMatch(/HIPAA|questionnaire|cuestionario/i);
    }
  });
});

describe("Patient Center actions", () => {
  it("offers scheduling and patient forms as separate localized destinations", () => {
    expect(localePath("en", "schedule")).toBe("/en/schedule");
    expect(localePath("es", "schedule")).toBe("/es/schedule");
    expect(localePath("en", "patientForms")).toBe("/en/patient-forms");
    expect(localePath("es", "patientForms")).toBe("/es/patient-forms");
    for (const dict of [en, es]) {
      expect(dict.patientCenter.actions.schedule.button).not.toBe(
        dict.patientCenter.actions.forms.button,
      );
    }
  });

  it("indexes both new pages and drops the retired inquiry routes", () => {
    expect(indexablePages).toEqual(expect.arrayContaining(["schedule", "patientForms"]));
    expect(indexablePages).not.toContain("inquiry" as never);
  });

  it("explains in Spanish that the vendor widgets display in English", () => {
    expect(en.schedule.languageNote).toBe("");
    expect(en.patientForms.languageNote).toBe("");
    expect(es.schedule.languageNote).toContain("inglés");
    expect(es.patientForms.languageNote).toContain("inglés");
    expect(es.contact.chatNote).toContain("inglés");
  });
});

describe("insurance providers", () => {
  it("lists exactly the practice's carriers, in order, then the coverage options", () => {
    expect(insuranceEntries.map((entry) => entry.id)).toEqual([
      "medicare",
      "unitedhealthcare",
      "horizon-bcbs-nj",
      "hackensack-meridian",
      "aetna",
      "aetna-medicare",
      "personal-injury",
      "uninsured",
      "payment-plans",
    ]);
    const enNames = en.patientCenter.insurance.providers.map((p) => p.name);
    expect(enNames.slice(0, 6)).toEqual([
      "Medicare",
      "UnitedHealthcare",
      "Horizon BC/BS NJ / OMNIA",
      "Hackensack Meridian",
      "Aetna",
      "Aetna Medicare",
    ]);

    const esNames = es.patientCenter.insurance.providers.map((p) => p.name);
    expect(esNames).toContain("Lesiones Personales");
    expect(esNames).toContain("Planes de Pago");
  });

  it("keeps retired carriers archived and off every page", () => {
    const archivedIds = archivedInsuranceEntries.map((entry) => entry.id);
    expect(archivedIds).toEqual(["major-plans"]);
    const liveIds: string[] = insuranceEntries.map((entry) => entry.id);
    for (const id of archivedIds) expect(liveIds).not.toContain(id);
    for (const dict of [en, es]) {
      const text = JSON.stringify(dict);
      expect(text).not.toContain("Most Major Insurance Plans");
    }
  });

  it("separates insurance plans/networks from additional coverage & payment options", () => {
    const groupOf = (id: string) =>
      insuranceEntries.find((entry) => entry.id === id)?.group;
    // Non-insurance categories must not sit in the insurance-plans group.
    expect(groupOf("personal-injury")).toBe("options");
    expect(groupOf("uninsured")).toBe("options");
    expect(groupOf("payment-plans")).toBe("options");
    // Named insurers/networks belong to the plans group.
    for (const id of [
      "medicare",
      "unitedhealthcare",
      "horizon-bcbs-nj",
      "hackensack-meridian",
      "aetna",
      "aetna-medicare",
    ]) {
      expect(groupOf(id)).toBe("plans");
    }
  });

  it("pairs the dictionary provider lists with the centralized registry", () => {
    const registryIds = insuranceEntries.map((entry) => entry.id);
    expect(en.patientCenter.insurance.providers.map((p) => p.id)).toEqual(registryIds);
    expect(es.patientCenter.insurance.providers.map((p) => p.id)).toEqual(registryIds);
  });

  it("keeps carrier names off the About page so the registry stays the only source", () => {
    // The About page used to repeat the carrier list as a hand-maintained
    // credential group, which meant carrier wording had to be kept in sync in
    // two places. It now links to the Patient Center instead.
    const carriers = ["Medicare", "UnitedHealthcare", "Horizon", "Hackensack", "Aetna"];
    for (const dict of [en, es]) {
      const aboutText = JSON.stringify(dict.about);
      for (const carrier of carriers) {
        expect(aboutText).not.toContain(carrier);
      }
      expect(dict.about.insurance.linkLabel.length).toBeGreaterThan(0);
    }
  });
});

describe("patient center routing", () => {
  it("exposes localized routes", () => {
    expect(localePath("en", "patientCenter")).toBe("/en/patient-center");
    expect(localePath("es", "patientCenter")).toBe("/es/patient-center");
  });

  it("appears in the primary navigation between Auto Accidents and Contact", () => {
    const index = primaryNav.indexOf("patientCenter");
    expect(index).toBeGreaterThan(primaryNav.indexOf("autoAccidents"));
    expect(index).toBeLessThan(primaryNav.indexOf("contact"));
  });

  it("is indexed in the sitemap", () => {
    expect(indexablePages).toContain("patientCenter");
  });

  it("has localized navigation labels", () => {
    expect(en.nav.patientCenter).toBe("Patient Center");
    expect(es.nav.patientCenter).toBe("Centro del Paciente");
  });
});

describe("office hours", () => {
  it("marks Tuesday, Thursday, and Saturday as by appointment only, with no set times", () => {
    const byAppointment = practice.hours.filter(
      (h) => "byAppointment" in h && h.byAppointment,
    );
    expect(byAppointment.map((h) => h.day)).toEqual(["tuesday", "thursday", "saturday"]);
    for (const h of byAppointment) {
      expect(h.periods).toEqual([]);
    }
  });

  it("closes Monday, Wednesday, and Friday for lunch from 1:00 to 3:00 PM", () => {
    const open = practice.hours.filter((h) => h.periods.length > 0);
    expect(open.map((h) => [h.day, h.periods.map((p) => [p.opens, p.closes])])).toEqual(
      ["monday", "wednesday", "friday"].map((day) => [
        day,
        [
          ["08:30", "13:00"],
          ["15:00", "18:00"],
        ],
      ]),
    );
  });

  it("leaves Sunday closed", () => {
    const sunday = practice.hours.find((h) => h.day === "sunday");
    expect(sunday?.periods).toEqual([]);
    expect(sunday && "byAppointment" in sunday).toBe(false);
  });
});
