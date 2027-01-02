import { NS_BEAT, nsCol, nsInit, nsRow, nsStep, type NsState } from "../../../src/lib/arcade/nightshift";
import type { Level } from "../../../src/lib/levels/levels";
import { saltSeed, seededRng } from "../../../src/lib/duel/seededRng";
import { plan } from "../../nightshift-bots";
import { go } from "../../nightshift-lib";
import { play, stampOf } from "../bands";
import type { Player, Strength } from "../lib";

/**
 * Night Shift's players with a person's hands (2 Jan 2027). The bands tool's own (scripts/nightshift-bots.ts) tap a tile on every beat,
 * seven and a half times a second, each to the tick. These plan the same way, from where they will be when the finger lands; tap the
 * furthest tile of the plan the game walks to by that very way, or themselves to wait; and are held to a gap between taps.
 */
interface Hands {
  /** Beats they read the lights ahead. */
  look: number;
  /** Ticks from deciding to the tap, the most it misses its moment by, and the least between two taps. */
  lag: number;
  off: number;
  gap: number;
  /** How often they go straight for it without looking. */
  stray: number;
}
const HANDS: Record<Strength, Hands> = {
  beginner: { look: 5, lag: 20, off: 6, gap: 45, stray: 0.12 },
  good: { look: 12, lag: 14, off: 3, gap: 26, stray: 0.03 },
  master: { look: 32, lag: 10, off: 1, gap: 16, stray: 0.004 },
};

/** The state some ticks on with nothing tapped, or with this tapped first. */
function on(s: NsState, ticks: number, tile = -1): NsState {
  for (let k = 0; k < ticks && !s.ended; k++) s = nsStep(s, k === 0 && tile >= 0 ? go(s.tick + 1, nsCol(tile), nsRow(tile)) : null);
  return s;
}

/** The one tap that follows a plan (a tile to step on each beat) the longest. */
function tapFor(from: NsState, way: readonly number[]): number {
  let first = NS_BEAT - (from.fTick % NS_BEAT);
  const places: number[] = [];
  let s = from;
  for (const tile of way) {
    s = on(s, first, tile);
    first = NS_BEAT;
    if (s.ended || s.fi !== from.fi) break;
    places.push(s.pos);
  }
  let best = way[0] ?? from.pos;
  let most = -1;
  for (const tile of new Set([...way].reverse())) {
    let t = on(from, NS_BEAT - (from.fTick % NS_BEAT), tile);
    let n = 0;
    while (n < places.length && t.fi === from.fi && t.pos === places[n]) {
      n++;
      t = on(t, NS_BEAT);
    }
    if (n === places.length && t.fi !== from.fi) n++;
    if (n > most) {
      most = n;
      best = tile;
    }
  }
  return best;
}

/** The taps of a player of a strength on a deal. */
export function nightTaps(seed: number, strength: Strength, level: Level, rev: number) {
  const hands = HANDS[strength];
  const rng = seededRng(saltSeed(seed, `night-${strength}`));
  const events: ReturnType<typeof go>[] = [];
  let s = nsInit(seed, level, rev);
  let tap: { t: number; tile: number } | null = null;
  let think = 2 * hands.lag;
  while (!s.ended) {
    if (!tap && s.tick >= think) {
      const from = on(s, hands.lag);
      if (!from.ended) {
        const floor = from.floors[from.fi]!;
        const tile = rng.next() < hands.stray ? (from.battery ? floor.exit : floor.battery) : tapFor(from, plan(from, hands.look));
        if (tile !== from.target) tap = { t: s.tick + 1 + Math.max(1, hands.lag + rng.below(2 * hands.off + 1) - hands.off), tile };
      }
      think = s.tick + NS_BEAT;
    }
    let ev: ReturnType<typeof go> | null = null;
    if (tap && s.tick + 1 >= tap.t) {
      ev = go(s.tick + 1, nsCol(tap.tile), nsRow(tap.tile));
      events.push(ev);
      think = s.tick + Math.max(1, hands.gap - hands.lag);
      tap = null;
    }
    s = nsStep(s, ev);
  }
  return events;
}

export const player: Player = (p, strength, level) => play(p, { events: nightTaps(p.seed, strength, level, stampOf(p)!) });
