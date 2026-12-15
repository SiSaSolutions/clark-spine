/**
 * Email design tokens — a static mirror of the site's `@theme` tokens in
 * `src/styles/globals.css`. Email clients ignore external CSS and custom
 * properties, so values are repeated here as plain hex and inlined.
 * Keep in sync with globals.css when the palette changes.
 */
export const color = {
  brand50: "#eef7fc",
  brand100: "#d6ecf7",
  brand200: "#b0d9ee",
  brand500: "#1a7abf",
  brand900: "#0a2342",
  ink: "#16202e",
  inkSoft: "#3a4757",
  muted: "#5a6a7e",
  line: "#e2e7ee",
  surface: "#ffffff",
  surfaceSubtle: "#f5f8fb",
  surfaceDark: "#071a33",
  primary: "#0a2342",
  link: "#146199",
  accentOnDark: "#6bbde0",
  textOnDarkMuted: "#d6ecf7",
  warning: "#a15c07",
  // warning/5 and warning/30 from the site's EmergencyNotice, flattened on white.
  warningBg: "#fbf8f3",
  warningBorder: "#e3cdb5",
} as const;

/**
 * Same families as the site (Inter body, Lora headings). Clients that load web
 * fonts (Apple Mail, iOS) use them; others (Gmail, Outlook) fall back to the
 * same system stacks the site lists.
 */
export const font = {
  sans: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  serif: "Lora, Georgia, 'Times New Roman', serif",
} as const;

export const googleFontsHref =
  "https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Lora:wght@600;700&display=swap";

/** Shared text styles. */
export const text = {
  p: {
    color: color.ink,
    fontFamily: font.sans,
    fontSize: "16px",
    lineHeight: "26px",
    margin: "0 0 16px",
  },
  eyebrow: {
    fontFamily: font.sans,
    fontSize: "13px",
    fontWeight: 600,
    letterSpacing: "0.14em",
    lineHeight: "18px",
    margin: "0",
    textTransform: "uppercase" as const,
  },
  cardLabel: {
    color: color.muted,
    fontFamily: font.sans,
    fontSize: "12px",
    fontWeight: 600,
    letterSpacing: "0.1em",
    lineHeight: "16px",
    margin: "0 0 8px",
    textTransform: "uppercase" as const,
  },
  small: {
    color: color.muted,
    fontFamily: font.sans,
    fontSize: "13px",
    lineHeight: "20px",
    margin: "0",
  },
} as const;

/** Card matching the site's bordered `rounded-lg` surfaces. */
export const card = {
  backgroundColor: color.brand50,
  border: `1px solid ${color.brand100}`,
  borderRadius: "10px",
  padding: "20px",
  margin: "0 0 24px",
} as const;

/** Buttons matching `ButtonLink` (primary navy / outline), `rounded-md`. */
export const button = {
  primary: {
    backgroundColor: color.primary,
    border: `1px solid ${color.primary}`,
    borderRadius: "10px",
    color: "#ffffff",
    display: "inline-block",
    fontFamily: font.sans,
    fontSize: "15px",
    fontWeight: 600,
    lineHeight: "20px",
    // Bottom margin keeps a gap when the two buttons stack on narrow screens.
    margin: "0 0 10px",
    padding: "12px 20px",
    textDecoration: "none",
  },
  outline: {
    backgroundColor: "#ffffff",
    border: `1px solid ${color.primary}`,
    borderRadius: "10px",
    color: color.primary,
    display: "inline-block",
    fontFamily: font.sans,
    fontSize: "15px",
    fontWeight: 600,
    lineHeight: "20px",
    // Bottom margin keeps a gap when the two buttons stack on narrow screens.
    margin: "0 0 10px",
    padding: "12px 20px",
    textDecoration: "none",
  },
} as const;
