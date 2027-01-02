/**
 * Vertigo's sharp corners (vertigoRev 4): a jump, two units to land on, one bend and straight back the other way, with no kerb. For
 * the course builder (scripts/vertigo-roll-deal.ts), which refuses a course where one of them can be made without back spin, and for
 * vertigo-roll-check.
 */
import type { VgLevel } from "../src/lib/arcade/vertigo";
import { VR_BACK, VR_GAP, VR_U, vrInit, vrRoll, type VrRev } from "../src/lib/arcade/vertigoRoll";
import { vrCourse } from "../src/lib/arcade/vertigoRollCourse";

const uu = (v: number) => v / VR_U;
/** Speeds the race brings to them (units a second). */
export const SHARP_SPEEDS = [6, 6.6, 7.2] as const;

/**
 * Every sharp corner of a course (the first `most` of them) at each speed: how many can be made on back spin, and how many on any
 * other move. Hops at every other tick of the run up, a spread of leans, and lines through both bends held as well as the push can.
 */
export function sharpCorners(seed: number, level: VgLevel, most = 99, rev: VrRev = 4): { corners: number; back: number; other: number } {
  const c = vrCourse(seed, level, rev), next = (i: number) => c.pieces[i]!.nx[0]?.to ?? 0, sum = { corners: 0, back: 0, other: 0 };
  let here = 0;
  c.pieces.forEach((p, i) => {
    if (p.kind !== VR_GAP || here >= most) return;
    const land = next(i), first = next(land), second = next(next(first)), end = next(second), b = c.pieces[first]!;
    if (Math.abs(uu(c.pieces[land]!.len) - 2) > 0.02 || b.kerb || !b.k) return;
    let from = c.pieces.findIndex((q) => q.nx.some((n) => n.to === i));
    if (c.pieces[from]!.len < 3 * VR_U) from = c.pieces.findIndex((q) => q.nx.some((n) => n.to === from));
    here++;
    const into = Math.sign(b.k), hw = uu(b.hw);
    const made = (speed: number, spins: readonly number[]) => {
      for (const spin of spins)
        for (let hop = 0; hop < 44; hop += 2)
          for (const lean of [-100, 0, 100])
            for (const when of [0, 10, 20])
              for (const one of [-0.6, 0, 0.6])
                for (const two of [-0.6, 0, 0.6]) {
                  const s = vrInit(seed, level, rev);
                  Object.assign(s, { tick: 100, phase: 1, pi: from, at: Math.max(0, c.pieces[from]!.len - 3 * VR_U), v: Math.round((speed * VR_U) / 60) });
                  let down = false;
                  for (let n = 0; n < 420 && !s.falls; n++) {
                    const air = s.air;
                    if (!down) s.st = n >= when ? lean * into : 0;
                    else {
                      const v = uu(s.v) * 60, line = s.pi === end ? two * hw : (s.pi === second ? two : one) * hw * into;
                      const need = (c.pieces[s.pi]!.k / 65536) * v * v + (line - uu(s.u)) * 40 - uu(s.vu) * 60 * 9;
                      s.st = Math.max(-100, Math.min(100, Math.round((100 * need) / ((9.4 - 0.62 * v) * (s.bite > 0 ? 1.35 : 1)))));
                    }
                    vrRoll(c, s, n === hop ? 1 : 0, n === hop + 10 ? spin : 0);
                    if (air && !s.air) down = true;
                    if (s.pi === end && s.at >= VR_U) return true;
                  }
                }
      return false;
    };
    for (const speed of SHARP_SPEEDS) {
      sum.corners++;
      if (made(speed, [VR_BACK])) sum.back++;
      if (made(speed, [0, 1, 3, 4])) sum.other++;
    }
  });
  return sum;
}
