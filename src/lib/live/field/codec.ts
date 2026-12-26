/**
 * A live match's input log: how many inputs a seat may make, and the one reading of them that the host, the record and the
 * main app's replay share (audit finding 6). The arcade engine's own log stops at 6,000, which a long match passes; its
 * text form is kept, so the first live records (record.ts) still read with the engine's reader.
 */
import { encodeInputEvents, type ArcadeInputEvent, type InputRange } from "@/lib/arcade/engine";

/** The most inputs a seat's log may hold: one a tick for two minutes, several times what a turn-taking match can use. */
export const LIVE_LOG_MAX = 7_200;

/** The most one seat may log in a match this long. The host refuses the next one before it is simulated. */
export const liveLogCap = (runTicks: number): number => Math.min(runTicks, LIVE_LOG_MAX);

/** The most characters a seat's log can take: every number at its widest. */
export function liveLogChars(runTicks: number, ranges: readonly InputRange[]): number {
  const wide = ([low, high]: readonly [number, number]): number => Math.max(String(low).length, String(high).length);
  const event = Math.max(...ranges.map((r) => String(r.k).length + wide(r.a) + wide(r.b) + wide(r.c) + wide(r.d))) + String(runTicks).length + 6;
  return liveLogCap(runTicks) * event;
}

export const encodeLiveLog = encodeInputEvents;

/** Never throws. One past the cap is kept, so that a longer log is refused and not quietly cut. */
export function decodeLiveLog(raw: string, runTicks: number): ArcadeInputEvent[] {
  if (!raw) return [];
  return raw
    .split(",", liveLogCap(runTicks) + 1)
    .map((part) => part.split(":").map((v) => Number.parseInt(v, 10)))
    .filter((v) => v.length === 6 && v.every(Number.isInteger))
    .map(([t, k, a, b, c, d]) => ({ t: t!, k: k!, a: a!, b: b!, c: c!, d: d! }));
}

/** Whether a log is one the host could have written: in order, one a tick, in range and inside the cap. Null when it is. */
export function liveLogFault(log: readonly ArcadeInputEvent[], runTicks: number, ranges: readonly InputRange[]): string | null {
  if (log.length > liveLogCap(runTicks)) return "more inputs than a match can take";
  let last = 0;
  for (const e of log) {
    const range = ranges.find((r) => r.k === e.k);
    const fits = (v: number, [low, high]: readonly [number, number]): boolean => v >= low && v <= high;
    if (e.t < last || e.t < 1 || e.t > runTicks || !range || !fits(e.a, range.a) || !fits(e.b, range.b) || !fits(e.c, range.c) || !fits(e.d, range.d)) return "input log repaired";
    if (e.t === last) return "two inputs on one tick";
    last = e.t;
  }
  return null;
}
