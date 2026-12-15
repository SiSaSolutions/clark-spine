import { Languages, Phone } from "lucide-react";

import { ReviewWaveEmbed } from "@/components/integrations/ReviewWaveEmbed";
import type { ReviewWaveEmbedLabels } from "@/components/integrations/ReviewWaveEmbed";
import { EmergencyNotice } from "@/components/ui/EmergencyNotice";
import { Section } from "@/components/ui/Section";
import { practice } from "@/data/practice";
import type { ReviewWaveWidget } from "@/lib/integrations/reviewwave";

/**
 * Server-rendered frame around one Aloha (ReviewWave) widget: optional
 * emergency and language notices, an always-visible telephone alternative, a
 * no-JavaScript fallback, and the isolated client embed. Shared by the
 * scheduling and patient-forms pages.
 */
export function EmbedPageBody({
  widget,
  nonce,
  copy,
  callLabel,
  emergencyNotice,
  enabled = true,
}: {
  widget: ReviewWaveWidget;
  /** Load the live vendor widget (see `deploymentPolicy().alohaWidgets`). */
  enabled?: boolean;
  nonce: string;
  copy: {
    languageNote: string;
    phoneHeading: string;
    phoneBody: string;
    noscript: string;
    embed: ReviewWaveEmbedLabels;
  };
  callLabel: string;
  emergencyNotice?: string;
}) {
  return (
    <Section>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="border-line bg-surface-subtle flex flex-col gap-4 rounded-lg border p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-lg">{copy.phoneHeading}</h2>
            <p className="text-ink-soft mt-1 text-sm">{copy.phoneBody}</p>
          </div>
          <a
            href={practice.phone.href}
            className="text-link hover:text-link-hover inline-flex min-h-11 shrink-0 items-center gap-2 font-semibold underline-offset-2 hover:underline"
          >
            <Phone aria-hidden="true" className="size-4" />
            <span className="sr-only">{callLabel}: </span>
            {practice.phone.display}
          </a>
        </div>

        {copy.languageNote ? (
          <div
            role="note"
            className="border-line bg-surface flex items-start gap-3 rounded-md border p-4"
          >
            <Languages
              aria-hidden="true"
              className="text-brand-600 mt-0.5 size-5 shrink-0"
            />
            <p className="text-ink text-sm">{copy.languageNote}</p>
          </div>
        ) : null}

        {emergencyNotice ? <EmergencyNotice message={emergencyNotice} /> : null}

        <noscript>
          <p className="border-line bg-surface-subtle rounded-md border p-4">
            {copy.noscript}{" "}
            <a href={practice.phone.href} className="text-link font-semibold underline">
              {practice.phone.display}
            </a>
          </p>
        </noscript>

        <ReviewWaveEmbed
          widget={widget}
          nonce={nonce}
          labels={copy.embed}
          enabled={enabled}
        />
      </div>
    </Section>
  );
}
