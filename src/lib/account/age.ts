/**
 * Age rules (10 Nov 2026, accounts), shared by the phone and the server; the server decides. The full date of birth
 * is stored on the profile (never for a player who is refused, who gets no account) and the age is worked out when needed,
 * on the UK calendar day, so it rises on the birthday itself (a 29 February birthday counts from 1 March in other years).
 *
 * The beta is for 18 and over (Joe, 27 Dec 2026): one rule for the terms, the first game, links and new accounts. Accounts
 * made at 13 to 17 before that day are left as they are, under the under-18 rules below, until Joe decides about them.
 */

/** From this age anyone may play the beta and make an account; under it no account is created and no date is stored. */
export const MIN_PLAY_AGE = 18;
/** Under this age a refusal is counted as `under_thirteen_refused`; it was the account age until 27 Dec 2026. */
const CHILD_AGE = 13;
/** From this age the under-18 rules (chat with strangers, purchases) no longer apply. */
export const ADULT_AGE = 18;

/** Today's date in the UK, as YYYY-MM-DD. */
export function ukToday(nowMs: number): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(nowMs));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** A date of birth as YYYY-MM-DD when it is a real calendar date from 1900 up to today (UK), else null. */
export function parseDateOfBirth(raw: unknown, nowMs: number): string | null {
  if (typeof raw !== "string") return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  const iso = `${m[1]}-${m[2]}-${m[3]}`;
  if (y < 1900 || iso > ukToday(nowMs)) return null;
  return iso;
}

/** Whole years from a date of birth to a UK day (both YYYY-MM-DD). */
export function ageOn(dateOfBirth: string, todayIso: string): number {
  const years = Number(todayIso.slice(0, 4)) - Number(dateOfBirth.slice(0, 4));
  return todayIso.slice(5) >= dateOfBirth.slice(5) ? years : years - 1;
}

export type AgeBand = "under13" | "teen" | "adult";

/** Under 13, 13–17 (the under-18 rules, for accounts made before the beta was 18 and over) or 18 and over. */
export function ageBand(dateOfBirth: string, nowMs: number): AgeBand {
  const age = ageOn(dateOfBirth, ukToday(nowMs));
  if (age < CHILD_AGE) return "under13";
  return age < ADULT_AGE ? "teen" : "adult";
}

/** True while the player is under 18; false from their 18th birthday on. */
export function isUnder18(dateOfBirth: string, nowMs: number): boolean {
  return ageOn(dateOfBirth, ukToday(nowMs)) < ADULT_AGE;
}

/** Old enough for the beta: 18 and over. */
export function oldEnough(dateOfBirth: string, nowMs: number): boolean {
  return ageOn(dateOfBirth, ukToday(nowMs)) >= MIN_PLAY_AGE;
}

/** The one refusal the server and every screen give (kindly; nothing was stored). */
export const UNDER_AGE_MESSAGE = "You need to be 18 or over to play the Joulz beta.";
