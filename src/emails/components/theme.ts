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

/**
 * Dark-mode palette, used only by clients that honor `prefers-color-scheme`
 * (Apple Mail, iOS Mail, Outlook for Mac/iOS/Android, Outlook.com via
 * `[data-ogsc]`, Thunderbird, HEY). Built from the site's navy family so the
 * email still reads as the website at night.
 */
export const dark = {
  page: "#040e1d",
  surface: "#0b2140",
  card: "#0f2c4f",
  cardBorder: "#1d4369",
  line: "#1d4369",
  text: "#e8eef5",
  muted: "#a9b8ca",
  heading: "#ffffff",
  link: "#6bbde0",
  buttonBg: "#6bbde0",
  buttonText: "#071a33",
  warningBg: "#2a1d0b",
  warningBorder: "#6b4a14",
  warningText: "#f6e7d0",
} as const;

/** Shorthand: a class rule list with `!important` on every declaration. */
function rules(map: Record<string, Record<string, string>>, prefix = ""): string {
  return Object.entries(map)
    .map(
      ([selector, decls]) =>
        `${selector
          .split(",")
          .map((s) => `${prefix}${s.trim()}`)
          .join(",")}{${Object.entries(decls)
          .map(([k, v]) => `${k}:${v} !important`)
          .join(";")}}`,
    )
    .join("");
}

const darkRules = {
  ".em-body": { "background-color": dark.page },
  ".em-container": { "background-color": dark.surface, "border-color": dark.line },
  ".em-header": { "background-color": dark.surface, "border-color": dark.line },
  ".em-logo-light": { display: "none" },
  ".em-logo-dark": { display: "block", "max-height": "none", overflow: "visible" },
  ".em-content": { "background-color": dark.surface },
  ".em-text": { color: dark.text },
  ".em-muted": { color: dark.muted },
  ".em-h2": { color: dark.heading },
  ".em-card": { "background-color": dark.card, "border-color": dark.cardBorder },
  ".em-row": { "border-color": dark.cardBorder },
  ".em-link": { color: dark.link },
  ".em-btn-primary": {
    "background-color": dark.buttonBg,
    "border-color": dark.buttonBg,
    color: dark.buttonText,
  },
  ".em-btn-outline": {
    "background-color": "transparent",
    "border-color": dark.buttonBg,
    color: dark.buttonBg,
  },
  ".em-emergency": {
    "background-color": dark.warningBg,
    "border-color": dark.warningBorder,
  },
  ".em-emergency-text": { color: dark.warningText },
};

/**
 * Head styles, split into separate `<style>` blocks on purpose: Gmail drops a
 * whole block when it meets a rule it does not support, so the responsive
 * rules (which Gmail does honor) never share a block with the dark-mode or
 * Outlook.com rules. Inline styles remain the baseline for every client.
 */
export const headStyles = {
  base: `:root{color-scheme:light dark;supported-color-schemes:light dark}`,
  responsive:
    "@media only screen and (max-width:520px){" +
    rules({
      ".em-pad": { "padding-left": "20px", "padding-right": "20px" },
      ".em-h1": { "font-size": "27px", "line-height": "34px" },
      ".em-col": {
        display: "block",
        width: "100%",
        "padding-right": "0",
        "box-sizing": "border-box",
      },
      ".em-btn": {
        display: "block",
        "text-align": "center",
        "margin-bottom": "10px",
      },
      ".em-btn-gap": { display: "none" },
      ".em-detail-label": { display: "block", width: "100%", "padding-bottom": "0" },
      ".em-detail-value": { display: "block", width: "100%", "padding-top": "2px" },
    }) +
    "}",
  dark: "@media (prefers-color-scheme: dark){" + rules(darkRules) + "}",
  outlookDark: rules(darkRules, "[data-ogsc] "),
} as const;
