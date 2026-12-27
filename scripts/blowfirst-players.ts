/**
 * Who Blows First's test players (blowfirst-check, the staged demos): they look at one bomb at a time, keep a guess at when
 * it blows in the head and cut at a chosen nerve. `random` taps any socket about twice a second.
 */
import { BLOW_BEATS, BLOW_LEAD_IN_MS, blowAdvance, blowBeatAt, blowLeft, blowLive, blowStart, blowTap, type BlowFirstPuzzleData, type BlowTap } from "../src/lib/duel/blowFirst";
import { bombGap } from "../src/lib/duel/blowFirst.server";
import { seededRng } from "../src/lib/duel/seededRng";

export type BlowPlayer = "random" | "nearest" | "beginner" | "good" | "great";
/** look: ms to read one bomb; hand: ms to tap; bold: cuts at this many beats left; slip: misreadings in a hundred. */
const SKILL = {
  beginner: { look: 600, hand: 560, bold: 3, slip: 22 },
  good: { look: 260, hand: 380, bold: 2, slip: 5 },
  great: { look: 70, hand: 230, bold: 1, slip: 1 },
} as const;

export function blowPlayer(deal: BlowFirstPuzzleData, who: BlowPlayer, seed: number): BlowTap[] {
  const rng = seededRng(seed * 7919 + who.length);
  const s = blowStart(deal);
  const taps: BlowTap[] = [];
  const tap = (socket: number, t: number) => {
    taps.push({ socket, t });
    blowTap(deal, s, socket, t);
  };
  const off = new Map<number, number>();
  let look = 0;
  for (let t = BLOW_LEAD_IN_MS + 300; t < blowBeatAt(BLOW_BEATS) && !s.over; ) {
    blowAdvance(deal, s, t);
    if (who === "random") {
      tap(rng.below(deal.live), t);
      t += rng.int(300, 700);
      continue;
    }
    const live = s.sockets.map((q, i) => ({ q, i })).filter((o) => blowLive(o.q, t) && o.q.jamTill <= t);
    if (who === "nearest") {
      // Ignores the rates: taps the number nearest its end once a beat.
      const o = live.sort((a, b) => bombGap(deal.bombs[a.q.id]!, a.q.age) - bombGap(deal.bombs[b.q.id]!, b.q.age))[0];
      if (o && bombGap(deal.bombs[o.q.id]!, o.q.age) <= 12) tap(o.i, t);
      t += 700;
      continue;
    }
    const K = SKILL[who];
    if (live.length) {
      const o = live[look++ % live.length]!;
      // With no plates a bomb has to be seen moving before its end can be worked out.
      if (!off.has(o.q.id) && (deal.plates || o.q.age > 0)) off.set(o.q.id, rng.below(100) < K.slip * (deal.plates ? 1 : 1.6) ? rng.pick([-2, -1, 1, 2]) : 0);
      const first = live.filter((p) => off.has(p.q.id)).map((p) => ({ i: p.i, e: deal.tell && blowLeft(deal, p.q) === 1 ? 1 : blowLeft(deal, p.q) + off.get(p.q.id)! })).sort((a, b) => a.e - b.e)[0];
      if (first && first.e <= K.bold) {
        t += K.hand;
        blowAdvance(deal, s, t);
        tap(first.i, t);
        continue;
      }
    }
    t += Math.round(K.look * (0.7 + rng.next() * 0.6));
  }
  return taps;
}
