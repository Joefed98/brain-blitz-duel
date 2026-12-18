/**
 * The beta values (src/config/betaConfig.ts) as the app reads them. A check or a screenshot can stand
 * in its own values through window.__DUELZ_BETA_CONFIG__ (as publicSchedule.ts's
 * __DUELZ_PUBLIC_GAMES__); the app never sets it.
 *
 * SENTRY_DSN may also come from the build (L2, Dec 2026): with betaConfig's value empty, `VITE_SENTRY_DSN` in the
 * build's environment switches crash reporting on for the phone and the server alike, so Joe can turn it on by adding
 * one line to his deploy's environment instead of a commit (a Sentry DSN is a public client key, not a secret).
 */
import * as config from "@/config/betaConfig";
import { checkOverride } from "@/lib/checkOverride";

export type BetaKey = "SENTRY_DSN" | "TALLY_URL" | "CONTACT_EMAIL" | "DISCORD_URL";

export function betaValue(key: BetaKey): string {
  const override = checkOverride<Partial<Record<BetaKey, unknown>>>("__DUELZ_BETA_CONFIG__");
  const value = override?.[key];
  if (typeof value === "string") return value.trim();
  const configured = config[key].trim();
  if (configured || key !== "SENTRY_DSN") return configured;
  return buildDsn();
}

/** The build's VITE_SENTRY_DSN (Vite inlines it at build time; "" when unset or outside a Vite build). */
function buildDsn(): string {
  try {
    // Written out in full so Vite replaces it at build time.
    const value: unknown = import.meta.env["VITE_SENTRY_DSN"];
    return typeof value === "string" ? value.trim() : "";
  } catch {
    return "";
  }
}
