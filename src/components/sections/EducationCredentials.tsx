import { Icon } from "@/components/ui/Icon";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";

type CredentialGroup = {
  title: string;
  items: { main: string; sub: string }[];
};

/** One restrained credential icon per group, in the order the groups are passed. */
const GROUP_ICONS = ["graduation", "license", "experience", "shield"];

const NBSP = "\u00a0";
const SHORT_PART = 16;

/**
 * Detail lines are " · "-separated (institution · place · years). Short parts
 * (a place, a year, a date range) never break inside, a line never starts with
 * "·", and a short final part stays with the part before it rather than
 * dropping onto a line of its own.
 */
function joinDetail(detail: string): string {
  const parts = detail
    .split(" · ")
    .map((part) => (part.length <= SHORT_PART ? part.replaceAll(" ", NBSP) : part));
  return parts.reduce((text, part, index) => {
    const glue = index === parts.length - 1 && part.length <= SHORT_PART ? NBSP : " ";
    return `${text}${NBSP}·${glue}${part}`;
  });
}

/**
 * The About page's credentials section, laid out as connected rows: one row per
 * credential group (education, licensure, practice leadership, advanced
 * training), each with a circular icon on a shared vertical rail, the group
 * title, and its entries. Entries stack under the title on phones, sit in two
 * columns from md, and move beside the title from lg. Rows size to their
 * content; the rail segment between icons is positioned from each row's own
 * padding, so it stays aligned however the text wraps in either locale.
 */
export function EducationCredentials({
  eyebrow,
  heading,
  intro,
  groups,
}: {
  eyebrow: string;
  heading: string;
  intro?: string;
  groups: CredentialGroup[];
}) {
  return (
    <Section tone="subtle" ariaLabelledby="credentials-heading">
      <SectionHeading
        id="credentials-heading"
        // Linked from Services and Auto Accident Care; clear the sticky header.
        titleClassName="scroll-mt-32"
        eyebrow={eyebrow}
        title={heading}
        description={intro}
        wide
      />
      <ul aria-labelledby="credentials-heading" className="mt-10 lg:mt-12">
        {groups.map((group, index) => (
          <li key={group.title} className="group flex gap-4 sm:gap-5">
            {/* Decorative rail. The connector runs from 0.5rem below this
                row's icon to 0.5rem above the next row's icon: its top is this
                row's top padding + icon size + gap, its bottom reaches into the
                next row's top padding (2rem) minus the same gap. */}
            <div aria-hidden="true" className="relative flex-none pt-8 group-first:pt-0">
              <span className="border-brand-100 bg-surface text-brand-600 flex size-10 items-center justify-center rounded-full border shadow-sm lg:size-12">
                <Icon name={GROUP_ICONS[index] ?? "graduation"} />
              </span>
              <span className="bg-brand-200 absolute top-[5rem] -bottom-6 left-1/2 w-px -translate-x-1/2 group-first:top-[3rem] group-last:hidden lg:top-[5.5rem] lg:group-first:top-[3.5rem]" />
            </div>
            <div className="border-line min-w-0 flex-1 border-t py-8 group-first:border-t-0 group-first:pt-0 group-last:pb-0 lg:grid lg:grid-cols-[minmax(0,12rem)_minmax(0,1fr)] lg:gap-x-10 xl:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] xl:gap-x-12">
              <h3 className="text-brand-800 pt-1.5 text-xl lg:pt-2.5">{group.title}</h3>
              <ul className="mt-4 grid gap-x-10 gap-y-5 md:grid-cols-2 lg:mt-0 lg:pt-1">
                {group.items.map((item) => (
                  <li key={item.main} className="min-w-0 md:last:odd:col-span-2">
                    <p className="text-ink font-medium">{item.main}</p>
                    {item.sub ? (
                      <p className="text-muted mt-0.5 text-sm text-pretty">
                        {joinDetail(item.sub)}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
