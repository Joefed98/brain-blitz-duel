/**
 * Telling the main app a match is over, from the live server's side (docs/live/audit-fixes-dec26.md, finding 3): one bounded,
 * signed call at a time, again and again until there is a signed receipt for this very match (receipt.ts). Until then the
 * match is kept, however long that takes. No Cloudflare code, so the checks run it.
 */
import type { LiveReceiptState } from "./receipt";
import { readReceipt } from "./receipt";
import { LIVE_SIGNATURE_HEADER, signBody } from "./sign";

/** How long the main app has to answer: it replays the whole match first. */
export const TELL_MS = 15_000;
/** The first wait after a call that failed; each one after it is twice as long, to an hour. */
const AGAIN_MS = 30_000;
const AGAIN_MOST_MS = 60 * 60_000;
/** A match the app has taken is kept this long, for a phone that comes back late. Tickets expire sooner. */
export const KEEP_MS = 60 * 60_000;
/** Not taken after this long: said loudly in the log, every time. */
const LATE_MS = 10 * 60_000;

/** A finished match's errand, as stored. */
export interface Errand {
  /** When the match ended, and the next time anything is due. */
  since: number;
  next: number;
  tries: number;
  /** What the app said of it; until then it is never erased. */
  told: LiveReceiptState | null;
}

export const newErrand = (now: number): Errand => ({ since: now, next: now, tries: 0, told: null });

/** Whether the app's own address for these calls is set: no match is begun without one. */
export function settleUrl(base: string | undefined, path?: string): URL | null {
  try {
    const url = new URL(path ?? base ?? "", base);
    return url.protocol === "https:" || url.hostname === "127.0.0.1" || url.hostname === "localhost" ? url : null;
  } catch {
    return null;
  }
}

/** One call. Never throws. */
export async function tellApp(errand: Errand, { url, secret, match, record, body, now, call = fetch }: { url: URL | null; secret: string; match: string; record: string | null; body: string; now: () => number; call?: (url: URL, init: RequestInit) => Promise<Response> }): Promise<Errand> {
  let status = "no address";
  let told: LiveReceiptState | null = null;
  if (url)
    try {
      const response = await call(url, { method: "POST", headers: { "content-type": "application/json", [LIVE_SIGNATURE_HEADER]: await signBody(body, secret) }, body, signal: AbortSignal.timeout(TELL_MS) });
      status = String(response.status);
      told = await readReceipt(response, secret, match, record);
    } catch (error) {
      status = error instanceof Error ? error.name : "failed";
    }
  const at = now();
  const tries = errand.tries + 1;
  if (told) return { ...errand, tries, told, next: at + KEEP_MS };
  // A 200 without a receipt is an app being replaced, or something in between: it is given a little longer.
  const wait = Math.min(AGAIN_MOST_MS, AGAIN_MS * 2 ** Math.min(tries - (status === "200" ? 0 : 1), 10));
  (at - errand.since > LATE_MS ? console.error : console.warn)(`[live] ${at - errand.since > LATE_MS ? "NOT TAKEN YET: " : ""}the main app has not taken a match`, { match, status, tries, minutes: Math.round((at - errand.since) / 60_000) });
  return { ...errand, tries, next: at + wait };
}
