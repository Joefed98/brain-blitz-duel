/**
 * A batch of samples as the live packet carries it (`tr`, packet.ts): one flat list, the first sample whole and each next one as
 * its change. Every packet carries the last second and a half, so two in a row can be lost and nothing is. Pure.
 */
import type { RivalSample } from "./rules";

export const TRAIL_MS = 1_600;
export const TRAIL_MAX = 17;
const LIMIT = 1 << 24;
const WIDE = 5;

export function packTrail(list: readonly RivalSample[]): number[] {
  const last = list[list.length - 1];
  if (!last) return [];
  const sent = list.filter((s) => s[0] > last[0] - TRAIL_MS).slice(-TRAIL_MAX), out: number[] = [];
  sent.forEach((s, i) => s.forEach((v, k) => out.push(Math.round(v) - (i ? Math.round(sent[i - 1]![k]!) : 0))));
  return out;
}

/** The samples of a received list, or null when it is not one: whole numbers in range, in order, inside the round (`endMs` long). */
export function unpackTrail(raw: unknown, endMs: number): RivalSample[] | null {
  if (!Array.isArray(raw) || !raw.length || raw.length % WIDE || raw.length > TRAIL_MAX * WIDE) return null;
  const out: RivalSample[] = [];
  const at = [0, 0, 0, 0, 0];
  for (let i = 0; i < raw.length; i += WIDE) {
    for (let k = 0; k < WIDE; k++) {
      const v = raw[i + k] as unknown;
      if (typeof v !== "number" || !Number.isInteger(v)) return null;
      at[k]! += v;
      if (Math.abs(at[k]!) > LIMIT) return null;
    }
    if (at[0]! < 0 || at[0]! > endMs || (out.length && at[0]! <= out[out.length - 1]![0])) return null;
    out.push([...at] as unknown as RivalSample);
  }
  return out;
}
