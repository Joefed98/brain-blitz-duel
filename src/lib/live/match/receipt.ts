/**
 * What the main app answers when it is told a live match is over (docs/live/audit-fixes-dec26.md, finding 3), signed as the
 * call was (sign.ts): which match it is about, the sum of the very record it was sent, and what became of it. Any other
 * answer, a 200 among them, is no receipt, and the live server keeps the match and calls again.
 */
import { bodySigned, LIVE_SIGNATURE_HEADER, signBody } from "./sign";

/** `stored`: the round's result. `void`: decided, with no result. `held`: kept to be looked at, and not the round's result. */
export type LiveReceiptState = "stored" | "void" | "held";
export interface LiveReceipt {
  state: LiveReceiptState;
  /** `<room>:<game>:<round>`. */
  match: string;
  sum: string;
}

export async function recordSum(record: string | null): Promise<string> {
  if (record === null) return "";
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(record)));
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** The main app's answer with its receipt. */
export async function receiptResponse(answer: object, receipt: LiveReceipt, secret: string): Promise<Response> {
  const body = JSON.stringify({ ...answer, receipt });
  return new Response(body, { status: 200, headers: { "content-type": "application/json", "cache-control": "no-store", [LIVE_SIGNATURE_HEADER]: await signBody(body, secret) } });
}

/** The receipt in an answer, if it is a good one for this match and record. Never throws. */
export async function readReceipt(response: Response, secret: string, match: string, record: string | null): Promise<LiveReceiptState | null> {
  try {
    const raw = await response.text();
    if (!response.ok || !(await bodySigned(raw, response.headers.get(LIVE_SIGNATURE_HEADER) ?? "", secret))) return null;
    const { receipt: r } = JSON.parse(raw) as { receipt?: Partial<LiveReceipt> };
    const good = r?.match === match && r.sum === (await recordSum(record)) && (r.state === "stored" || r.state === "void" || r.state === "held");
    return good ? r.state! : null;
  } catch {
    return null;
  }
}
