import "server-only";

/**
 * Deployment identity and delivery permissions — the single policy that
 * decides where this deployment may send email and whether live vendor
 * widgets load.
 *
 * Framework optimization mode (`NODE_ENV`) is NOT deployment identity: `next
 * build` / `next start` always run with NODE_ENV=production, locally and on
 * every Vercel preview. Identity comes from trusted platform metadata plus an
 * explicit server-only declaration, and every missing, unknown, or
 * contradictory value resolves to the safe (non-production) answer.
 *
 * Inputs are server environment variables only. Request data (Host header,
 * body, query string, cookies) never reaches this module.
 *
 * Precedence:
 *  1. Vercel metadata (`VERCEL=1`, `VERCEL_ENV`) — set by the platform.
 *  2. `DEPLOYMENT_ENV` — explicit declaration; it can only ever narrow
 *     permissions. "production" counts only when Vercel reports production at
 *     runtime (VERCEL_ENV=production, VERCEL_REGION set, NODE_ENV=production)
 *     for THIS Vercel project (VERCEL_PROJECT_ID = PRODUCTION_VERCEL_PROJECT_ID),
 *     so a fork, a copied project, or a copied environment never sends live.
 *  3. Otherwise: "ci" when `CI` is set, else "local".
 */

export type DeploymentTier = "production" | "preview" | "local" | "ci";

/**
 * - live:     office notification to INQUIRY_OWNER_EMAIL, confirmation to the
 *             visitor. Real production only.
 * - redirect: every message (both purposes) to DEV_EMAIL_OVERRIDE only.
 * - capture:  rendered messages written to a local directory; no network.
 *             Never on a hosted platform.
 * - off:      nothing is sent; the Contact form shows its phone fallback.
 */
export type EmailDelivery = "live" | "redirect" | "capture" | "off";

export interface DeploymentPolicy {
  tier: DeploymentTier;
  onVercel: boolean;
  email: EmailDelivery;
  /** Load the live Aloha (ReviewWave) scheduler, intake, and chat. */
  alohaWidgets: boolean;
  /**
   * Configuration problems, as variable NAMES only (never values). Any entry
   * disables the Contact form (phone fallback) — contradictory configuration
   * must not guess.
   */
  issues: string[];
}

type Env = Readonly<Record<string, string | undefined>>;

/**
 * The practice site's Vercel project (a public identifier, not a secret).
 * Moving the site to another Vercel project requires changing this constant.
 */
export const PRODUCTION_VERCEL_PROJECT_ID = "prj_eXOKtsGqoZg7Hg0SLVvAT0vx0iKU";

const DECLARED = ["production", "preview", "local", "ci"] as const;
const EMAIL_MODES = ["live", "redirect", "capture", "off"] as const;
const ALOHA_MODES = ["live", "stub"] as const;

/** Deliberately simple: one @, no whitespace/control/angle/comma characters. */
const SIMPLE_ADDRESS =
  /^[^\s@<>,;"\\\u0000-\u001f\u007f]+@[^\s@<>,;"\\\u0000-\u001f\u007f]+\.[a-z0-9-]{2,}$/i;

export function isPlainAddress(value: string | undefined): value is string {
  return typeof value === "string" && value.length <= 254 && SIMPLE_ADDRESS.test(value);
}

function oneOf<T extends string>(
  value: string | undefined,
  allowed: readonly T[],
): T | null {
  return (allowed as readonly string[]).includes(value ?? "") ? (value as T) : null;
}

function truthy(value: string | undefined): boolean {
  return Boolean(value) && value !== "0" && value?.toLowerCase() !== "false";
}

export function resolveDeploymentPolicy(env: Env = process.env): DeploymentPolicy {
  const issues: string[] = [];
  const onVercel = env.VERCEL === "1";

  const rawDeclared = env.DEPLOYMENT_ENV?.trim() || undefined;
  const declared = rawDeclared ? oneOf(rawDeclared, DECLARED) : null;
  if (rawDeclared && !declared) issues.push("DEPLOYMENT_ENV");

  let tier: DeploymentTier;
  if (onVercel) {
    const platformEnv = env.VERCEL_ENV;
    if (platformEnv === "production") {
      const runtimeConfirmed =
        env.NODE_ENV === "production" && Boolean(env.VERCEL_REGION?.trim());
      const expectedProject = env.VERCEL_PROJECT_ID === PRODUCTION_VERCEL_PROJECT_ID;
      if (declared === "production" && runtimeConfirmed && expectedProject) {
        tier = "production";
      } else {
        // Production platform without an explicit, confirmed declaration for
        // this project: treat as restricted (non-production), disable the form.
        tier = "preview";
        issues.push(
          declared !== "production"
            ? "DEPLOYMENT_ENV"
            : !runtimeConfirmed
              ? "VERCEL_REGION"
              : "VERCEL_PROJECT_ID",
        );
      }
    } else if (platformEnv === "preview") {
      tier = "preview";
      if (declared === "production") issues.push("DEPLOYMENT_ENV");
    } else if (platformEnv === "development") {
      tier = "local";
      if (declared === "production" || declared === "preview")
        issues.push("DEPLOYMENT_ENV");
    } else {
      tier = "preview";
      issues.push("VERCEL_ENV");
    }
  } else {
    // A hosted identity cannot be claimed without platform metadata (e.g. a
    // local `next start` with DEPLOYMENT_ENV=production): flag and stay local.
    if (declared === "production" || declared === "preview")
      issues.push("DEPLOYMENT_ENV");
    tier = declared === "ci" || truthy(env.CI) ? "ci" : "local";
  }

  const email = resolveEmailDelivery(env, tier, onVercel, issues);

  const rawAloha = env.ALOHA_WIDGETS?.trim() || undefined;
  const aloha = rawAloha ? oneOf(rawAloha, ALOHA_MODES) : null;
  // Live widgets reach the real practice account; only production loads them
  // by default. An explicit "live" elsewhere is a deliberate render-only QA
  // choice (never submit). Unknown values fall back to the stub.
  const alohaWidgets = aloha ? aloha === "live" : tier === "production";

  return { tier, onVercel, email, alohaWidgets, issues };
}

function resolveEmailDelivery(
  env: Env,
  tier: DeploymentTier,
  onVercel: boolean,
  issues: string[],
): EmailDelivery {
  const raw = env.EMAIL_DELIVERY?.trim() || undefined;
  if (!raw) {
    // Local/CI default to the no-network capture sink; hosted deployments
    // must opt in explicitly.
    return tier === "local" || tier === "ci" ? (onVercel ? "off" : "capture") : "off";
  }
  const mode = oneOf(raw, EMAIL_MODES);
  if (!mode) {
    issues.push("EMAIL_DELIVERY");
    return "off";
  }
  if (mode === "live" && tier !== "production") {
    issues.push("EMAIL_DELIVERY");
    return "off";
  }
  if (mode === "redirect" && !isPlainAddress(env.DEV_EMAIL_OVERRIDE)) {
    issues.push("DEV_EMAIL_OVERRIDE");
    return "off";
  }
  if (mode === "capture" && (onVercel || tier === "production" || tier === "preview")) {
    issues.push("EMAIL_DELIVERY");
    return "off";
  }
  return mode;
}

export function deploymentPolicy(): DeploymentPolicy {
  return resolveDeploymentPolicy(process.env);
}
