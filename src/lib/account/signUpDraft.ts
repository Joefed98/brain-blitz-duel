/**
 * Where the sign-up was (journeys fixes, Dec 2026, B12). The steps lived in component state only, so a reload on the
 * code step sent the player back to the start and forgot the email already sent. The flow keeps its place here, in this
 * tab's own session storage (gone when the tab closes, never in local storage), and picks it up again on a reload:
 * the step, the steps behind it, the email, the name, the colour and the birthday typed so far. It is cleared the
 * moment the account is made, the flow is left, or an age refusal is made, and is never used after 30 minutes.
 */
export const SIGN_UP_DRAFT_KEY = "duelz-signup-draft:v1";
export const SIGN_UP_DRAFT_MAX_AGE_MS = 30 * 60_000;

/** The steps a reload may come back to: the ones that are a place in the middle of signing up or in. */
export const RESTORABLE_STEPS = ["email", "noplayer", "warn", "inbox", "username", "birthday"] as const;
export type RestorableStep = (typeof RESTORABLE_STEPS)[number];

export interface SignUpDraft {
  step: RestorableStep;
  history: string[];
  mode: "sign-up" | "sign-in";
  email: string;
  username: string;
  colour: number;
  dob: { d: string; m: string; y: string };
  at: number;
}

function store(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

const isStep = (value: unknown): value is RestorableStep => (RESTORABLE_STEPS as readonly string[]).includes(value as string);
const text = (value: unknown, max: number): string => (typeof value === "string" ? value.slice(0, max) : "");

/** The saved place, or null when there is none, it is old, or it is not one this build understands. */
export function readSignUpDraft(now: number = Date.now()): SignUpDraft | null {
  try {
    const raw = store()?.getItem(SIGN_UP_DRAFT_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<SignUpDraft> | null;
    if (!v || !isStep(v.step) || typeof v.at !== "number" || now - v.at > SIGN_UP_DRAFT_MAX_AGE_MS || v.at > now + 60_000) return null;
    const dob = (v.dob ?? {}) as Partial<SignUpDraft["dob"]>;
    return {
      step: v.step,
      history: Array.isArray(v.history) ? v.history.filter((s): s is string => typeof s === "string").slice(0, 8) : [],
      mode: v.mode === "sign-in" ? "sign-in" : "sign-up",
      email: text(v.email, 254),
      username: text(v.username, 40),
      colour: typeof v.colour === "number" && Number.isInteger(v.colour) && v.colour >= 0 && v.colour < 64 ? v.colour : 0,
      dob: { d: text(dob.d, 2), m: text(dob.m, 2), y: text(dob.y, 4) },
      at: v.at,
    };
  } catch {
    return null;
  }
}

/** Keeps the place (a step that is not restorable clears it instead). */
export function writeSignUpDraft(draft: Omit<SignUpDraft, "at" | "step"> & { step: string }, now: number = Date.now()): void {
  try {
    if (!isStep(draft.step)) return clearSignUpDraft();
    store()?.setItem(SIGN_UP_DRAFT_KEY, JSON.stringify({ ...draft, at: now }));
  } catch {
    // Blocked or full storage: the flow simply forgets on a reload, as it did.
  }
}

export function clearSignUpDraft(): void {
  try {
    store()?.removeItem(SIGN_UP_DRAFT_KEY);
  } catch {
    // Nothing to do.
  }
}
