/**
 * Rainbow Bridge inkRev 22: what the play screen says (display only, read from the run's state and never written to it).
 * The name of each drop, and after a miss why it missed, in one short line.
 */
import type { InkLevel } from "./inkBridge";
import { PULL_ONE, pluckPotX, pluckSpoutY, U, type InkPluckState, type PluckBridge } from "./inkPluck";

export const PLUCK_ASK: Readonly<Record<string, { name: string; tip: string }>> = {
  ramp: { name: "A plain ramp", tip: "Draw a slope under the spout" },
  gap: { name: "Across the gap", tip: "Pull down as it falls, let go as it lands" },
  above: { name: "A pot above you", tip: "Only a throw gets up there" },
  moving: { name: "A pot that moves", tip: "Aim for where it will be" },
  bird: { name: "A bird in the way", tip: "Throw it over, or round it" },
  two: { name: "Two bridges, one drop", tip: "Roll off the first, pluck the second" },
};

export interface PluckWhy {
  head: string;
  say: string;
  /** Where to mark it, px: a cross there, or the gap from the pot's edge to the coin, or how far under the rim it stopped. */
  at: { x: number; y: number };
  kind: "cross" | "gap" | "low";
  /** The pot's middle as the coin passed its rim. */
  pot: number;
  /** Ticks after the landing the bridge was let go (minus: before), where there was a pluck. */
  off: number | null;
}

const secs = (ticks: number): string => (Math.abs(ticks) / 60).toFixed(2).replace(/0$/, "");
const far = (px: number): string => (px < 16 ? "Just" : px < 60 ? "A little" : "Well");

/** Why the last drop missed; `bridges` are the ones it ran on. */
export function pluckWhy(missed: NonNullable<InkPluckState["missed"]>, lvl: InkLevel, bridges: readonly PluckBridge[]): PluckWhy {
  const { trail, tick, made, how } = missed;
  const n = trail.length / 2;
  const last = { x: trail[2 * n - 2] ?? lvl.spoutX, y: trail[2 * n - 1] ?? pluckSpoutY(lvl) };
  const p = made[made.length - 1] ?? null;
  const flew = !!p && p.share >= 62;
  const from = p ? { x: p.x / U, y: p.y / U } : last;
  const off = p ? p.off : null;
  // Its last flight: since it was thrown, or since it last landed. Where that came down past the rim, and where the pot was then.
  const since = Math.max(1, n - 1 - (tick - (flew ? p!.tick : missed.landAt)));
  let cross: number | null = null, pot = pluckPotX(lvl, tick) / U, top = last.y;
  for (let i = since; i < n; i++) top = Math.min(top, trail[2 * i + 1]!);
  for (let i = n - 1; i > since && cross === null; i--) {
    const y = trail[2 * i + 1]!, was = trail[2 * i - 1]!;
    if (was < lvl.bucketY && y >= lvl.bucketY) {
      cross = trail[2 * i]!;
      pot = pluckPotX(lvl, tick - (n - 1 - i)) / U;
    }
  }
  const end = cross ?? last.x;
  const out = (head: string, say: string, at: { x: number; y: number }, kind: PluckWhy["kind"] = "cross"): PluckWhy => ({ head, say, at, kind, pot, off });
  if (!missed.lands) return out("Nothing to land on", "Draw a bridge under the spout.", { x: last.x, y: Math.min(last.y, 660) });
  if (how === "bird") return out("Hit the bird", flew ? "Throw it over the bird, or round it." : "Take the coin round, or throw it over.", last);
  if (p && !flew) return out("Let go too early", `${secs(p.off)} s before it landed. The bridge had gone still.`, from);
  if (p && p.share < 1000) return out(p.off < 0 ? "Let go too early" : "Let go too late", `${secs(p.off)} s ${p.off < 0 ? "before" : "after"} it landed: ${Math.round((p.share * 100) / 1024)}% of your pull reached it.`, from);
  if (p) {
    const most = bridges[p.i]?.most ?? PULL_ONE, full = p.pull >= most - 8;
    if (top > lvl.bucketY - 2) return out("Not high enough", full ? "That was all this bridge had. Draw it longer." : "Good timing. Pull further.", { x: last.x, y: top }, "low");
    const short = (end - pot) * (Math.sign(pot - from.x) || 1) < 0, gap = far(Math.abs(end - pot) - lvl.potW! / 2);
    return out(`${gap} ${short ? "short" : "too far"}`, short ? (full ? "That was all this bridge had. Draw it longer." : "Good timing. Pull further.") : "Good timing. Pull less.", { x: end, y: lvl.bucketY }, "gap");
  }
  if (how === "rest") return out("The coin stopped", "A firm, flat bridge holds the coin. Slope it, or pluck it.", last);
  if (lvl.ask === "two" && bridges.length < 2) return out("One won’t reach", "Roll off the first on to a second, and pluck that.", last);
  if (cross === null) return out("It needs a pluck", "A rolling coin can’t climb to this pot. Pull the bridge and throw it.", last);
  const short = (end - pot) * (Math.sign(pot - lvl.spoutX) || 1) < 0;
  return out(`${far(Math.abs(end - pot) - lvl.potW! / 2)} ${short ? "short" : "too far"}`, short ? "Reach further, or pluck it." : "Slope it less.", { x: end, y: lvl.bucketY }, "gap");
}
