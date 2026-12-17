"use client";

import { Building2, DoorOpen, Maximize2, type LucideIcon } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

import { ImageLightbox, type LightboxLabels } from "@/components/sections/ImageLightbox";
import buildingSign from "../../../public/images/practice/practice-building-sign.jpg";
import frontDoor from "../../../public/images/practice/practice-front-door.jpg";

// Portrait 3:4 sources shown contain in a ~half-card panel; roughly full-width
// on a stacked phone, ~half elsewhere.
const PANEL_SIZES = "(max-width: 1024px) 50vw, 280px";

export interface PracticeLocationGalleryProps {
  buildingAlt: string;
  doorAlt: string;
  /**
   * Visually hidden action announced before each panel's visible caption
   * (e.g. "Open photo"), so the button's name starts with the action and
   * still contains its visible text (WCAG 2.5.3 Label in Name).
   */
  openPhotoLabel: string;
  /** Visible caption beneath each photo panel (e.g. "Marcus Plaza"). */
  buildingLabel: string;
  doorLabel: string;
  /** Short muted supporting line beneath each caption. */
  buildingHint: string;
  doorHint: string;
  lightboxLabels: LightboxLabels;
  /** Captions shown beneath the full-size image inside the lightbox. */
  buildingCaption?: string;
  doorCaption?: string;
}

/**
 * Unified "Finding Our Office" location guide inside the Contact page's
 * Practice-information card. One shared, softly shadowed container split into
 * two equal panels (Marcus Plaza | Office entrance) by a divider that flips to
 * horizontal when the panels stack. Each panel is a real button opening the
 * accessible fullscreen viewer (ImageLightbox); images show in full
 * (object-contain, no crop). All user-facing and accessible text is passed in
 * from the server page so this stays bilingual.
 */
export function PracticeLocationGallery({
  buildingAlt,
  doorAlt,
  openPhotoLabel,
  buildingLabel,
  doorLabel,
  buildingHint,
  doorHint,
  lightboxLabels,
  buildingCaption,
  doorCaption,
}: PracticeLocationGalleryProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  // Order matters: building = 0, door = 1 (matches the lightbox navigation).
  const photos = [
    { src: buildingSign, alt: buildingAlt, caption: buildingCaption ?? buildingAlt },
    { src: frontDoor, alt: doorAlt, caption: doorCaption ?? doorAlt },
  ];

  const panels: {
    src: typeof buildingSign;
    caption: string;
    hint: string;
    CaptionIcon: LucideIcon;
  }[] = [
    {
      src: buildingSign,
      caption: buildingLabel,
      hint: buildingHint,
      CaptionIcon: Building2,
    },
    {
      src: frontDoor,
      caption: doorLabel,
      hint: doorHint,
      CaptionIcon: DoorOpen,
    },
  ];

  return (
    <>
      <div className="border-line bg-surface-subtle shadow-card divide-line grid grid-cols-2 divide-x overflow-hidden rounded-lg border">
        {panels.map((panel, index) => {
          const { CaptionIcon } = panel;
          return (
            <button
              key={panel.caption}
              type="button"
              onClick={() => setOpenIndex(index)}
              className="group focus-visible:outline-brand-600 hover:bg-brand-50 relative flex w-full cursor-pointer flex-col text-left transition-colors focus-visible:outline-3 focus-visible:-outline-offset-2"
            >
              {/* The tile matches the photos' 3:4 portrait ratio, so each photo
                  fills it completely — whole photo, no crop, no empty backing.
                  Always two across, so the pair stays compact on phones. */}
              <span className="block aspect-[3/4] w-full overflow-hidden">
                <Image
                  src={panel.src}
                  alt=""
                  width={panel.src.width}
                  height={panel.src.height}
                  sizes={PANEL_SIZES}
                  placeholder="blur"
                  className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.02]"
                />
              </span>

              {/* Decorative expand affordance — the visually hidden action text
                  below names the button, so this is aria-hidden. */}
              <span className="bg-surface/80 ring-line text-brand-600 absolute top-2 right-2 rounded-md p-1 opacity-0 shadow-sm ring-1 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                <Maximize2 aria-hidden="true" className="size-4" />
              </span>

              <span className="border-line bg-surface-sunken flex w-full flex-1 items-start gap-2 border-t px-3 py-2.5 sm:px-4">
                <CaptionIcon
                  aria-hidden="true"
                  className="text-brand-600 mt-0.5 size-4 shrink-0"
                />
                <span className="min-w-0">
                  <span className="sr-only">{openPhotoLabel}: </span>
                  <span className="text-ink block text-sm font-medium">
                    {panel.caption}
                  </span>
                  <span className="text-muted block text-xs">{panel.hint}</span>
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <ImageLightbox
        photos={photos}
        index={openIndex}
        onIndexChange={setOpenIndex}
        onClose={() => setOpenIndex(null)}
        labels={lightboxLabels}
      />
    </>
  );
}
