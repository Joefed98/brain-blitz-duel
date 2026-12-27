/**
 * The beta terms (/terms, 22 Oct 2026): shown once on this device before its first room, daily, challenge or
 * practice game (practice since 27 Dec 2026), with I AGREE; the first-time welcome and a challenge link carry them as one
 * line beside the button that plays. The agreement is kept on the device (the date it was given, and which
 * terms) and recorded once with the beta events (terms_events, recordTermsAgreedFn), fire-and-forget.
 *
 * The terms say 18 and over. A phone whose date of birth the server has just refused (account/ageGate.ts) has not agreed,
 * whatever it tapped before, until that refusal runs out or an account is signed in on it.
 *
 * Storage as the first-time intro (onboarding.ts): localStorage, then sessionStorage, then memory, so
 * blocked storage asks at most once a session and never stops anyone playing.
 */
import { ageRefusalActive } from "@/lib/account/ageGate";
import { checkOverride } from "@/lib/checkOverride";

export const TERMS_KEY = "duelz-terms:v1";
/** Raise when the terms change in a way players must agree to again. */
export const TERMS_VERSION = 1;

export interface TermsAgreement {
  version: number;
  /** When I AGREE was tapped (ISO). */
  agreedAt: string;
}

let memory: TermsAgreement | null = null;

function parse(raw: string | null): TermsAgreement | null {
  try {
    const value = JSON.parse(raw ?? "null") as TermsAgreement | null;
    return value && value.version === TERMS_VERSION && typeof value.agreedAt === "string"
      ? value
      : null;
  } catch {
    return null;
  }
}

function read(storage: () => Storage): TermsAgreement | null {
  try {
    return parse(storage().getItem(TERMS_KEY));
  } catch {
    return null;
  }
}

/** This device's agreement to the current terms, or null. */
export function termsAgreement(): TermsAgreement | null {
  if (typeof window === "undefined") return null;
  return memory ?? read(() => window.localStorage) ?? read(() => window.sessionStorage);
}

/** This phone was refused as under 18 and nobody is signed in on it (the account card's key, accountApi.ts, read by name). */
export function ageRefused(): boolean {
  if (typeof window === "undefined" || !ageRefusalActive()) return false;
  try {
    return !window.localStorage.getItem("duelz-account:v1");
  } catch {
    return true;
  }
}

/** This device may start a game: it has agreed to the current terms, and wasn't refused for its age. */
export function termsAgreed(): boolean {
  return termsAgreement() !== null && !ageRefused();
}

/**
 * Practice asks too. Never under automation (navigator.webdriver, the browser checks that open a game directly) unless a
 * check's page sets `window.__DUELZ_PRACTICE_TERMS__ = true`.
 */
export function practiceTermsDue(): boolean {
  if (typeof window === "undefined" || termsAgreed()) return false;
  return navigator.webdriver !== true || checkOverride("__DUELZ_PRACTICE_TERMS__") === true;
}

/** I AGREE: kept on the device and recorded once with the beta events. */
export function agreeToTerms(
  record: (agreement: TermsAgreement) => void = sendTermsAgreed,
  now: Date = new Date(),
): TermsAgreement {
  const agreement: TermsAgreement = { version: TERMS_VERSION, agreedAt: now.toISOString() };
  memory = agreement;
  if (typeof window !== "undefined") {
    const text = JSON.stringify(agreement);
    const write = (storage: () => Storage) => {
      try {
        storage().setItem(TERMS_KEY, text);
        return storage().getItem(TERMS_KEY) === text;
      } catch {
        return false;
      }
    };
    if (!write(() => window.localStorage)) write(() => window.sessionStorage);
  }
  record(agreement);
  return agreement;
}

/** Sends the agreement to the beta events; never throws, never waits. */
export function sendTermsAgreed(agreement: TermsAgreement): void {
  void (async () => {
    try {
      const { ensureSession } = await import("@/lib/duel/session");
      await ensureSession();
      const { recordTermsAgreedFn } = await import("@/lib/beta/terms.functions");
      await recordTermsAgreedFn({ data: agreement });
    } catch {
      /* beta counts never get in the way */
    }
  })();
}

/** Test hook: forget the in-memory copy. */
export function resetTermsMemory(): void {
  memory = null;
}
