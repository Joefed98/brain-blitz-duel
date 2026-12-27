/**
 * Who Blows First's test players (blowfirst-check, the staged demos): they look at one bomb at a time, keep a guess at when
 * it blows in the head and cut at a chosen nerve; two ringed bombs are named by the same guesses. `random` taps any socket
 * about twice a second. `threshold` is the trick Codex found (PR 1015): it never works out an order, only cuts whatever is
 * about to reach its end, and leaves the calls; `guess` does the same and names one of the ringed bombs at random.
 */
import { BLOW_BEATS, BLOW_LEAD_IN_MS, blowAdvance, blowBeatAt, blowLeft, blowLive, blowStart, blowTap, bombGap, type BlowFirstPuzzleData, type BlowTap } from "../src/lib/duel/blowFirst";
import { seededRng } from "../src/lib/duel/seededRng";

export type BlowPlayer = "random" | "nearest" | "beginner" | "good" | "great" | "threshold" | "guess";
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
    if (who === "threshold" || who === "guess") {
      const last = s.sockets.findIndex((q) => blowLive(q, t) && q.jamTill <= t && blowLeft(deal, q) === 1);
      if (last >= 0) tap(last, t);
      else if (who === "guess" && s.call) tap(rng.below(2) ? s.call.first : s.call.other, t);
      t += 230;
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
      // Ringed bombs are looked at first.
      const ringed = s.call ? live.filter((p) => p.i === s.call!.first || p.i === s.call!.other) : [];
      const o = ringed.find((p) => !off.has(p.q.id)) ?? live[look++ % live.length]!;
      // With no plates a bomb has to be seen moving before its end can be worked out.
      if (!off.has(o.q.id) && (deal.plates || o.q.age > 0)) off.set(o.q.id, rng.below(100) < K.slip * (deal.plates ? 1 : 1.6) ? rng.pick([-2, -1, 1, 2]) : 0);
      const first = live.filter((p) => off.has(p.q.id)).map((p) => ({ i: p.i, e: deal.tell && blowLeft(deal, p.q) === 1 ? 1 : blowLeft(deal, p.q) + off.get(p.q.id)! })).sort((a, b) => a.e - b.e)[0];
      const says = (p: (typeof live)[number]) => blowLeft(deal, p.q) + (off.get(p.q.id) ?? 9);
      if (ringed.length === 2 && ringed.every((p) => off.has(p.q.id)) && !(first && first.e <= 1 && !ringed.some((p) => p.i === first.i))) {
        const [a, b] = ringed as [(typeof live)[number], (typeof live)[number]];
        t += K.hand + K.look;
        blowAdvance(deal, s, t);
        if (s.call) tap(says(a) < says(b) || (says(a) === says(b) && rng.below(2)) ? a.i : b.i, t);
        continue;
      }
      if (first && first.e <= K.bold && !ringed.some((p) => p.i === first.i)) {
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
