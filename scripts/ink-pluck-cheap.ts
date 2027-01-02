/**
 * Looks for a way round Rainbow Bridge inkRev 22's drops (tool code): a single firm line, straight or curved, that rolls the coin into a pot
 * meant for a pluck, and a single bridge that answers the last drop's two. Returns the least ink found as a share of the drop's target
 * (Infinity: none). A search by dice, the same every time for a drop.
 */
import { rngStep, rngValue } from "../src/lib/arcade/engine";
import type { InkLevel } from "../src/lib/arcade/inkBridge";
import { INK_PLUCK, pluckAlong, pluckBridge, pluckLandings, pluckLeanRoom, pluckSpoutCoin, pluckSpoutY, pluckThrowWay, pluckWay, U } from "../src/lib/arcade/inkPluck";

export function cheapestRound(d: InkLevel, tries = 1500): { roll: number; one: number } {
  let at = (d.spoutX * 7919 + d.bucketY * 104729 + d.bucketX) | 0;
  const r = () => rngValue((at = rngStep(at))) / 4294967296;
  const dir = Math.sign(d.bucketX - d.spoutX);
  const sy = pluckSpoutY(d);
  const clocks = d.slideAmp || d.blocks.some((b) => b.sway) ? [0, 1, 2, 3].map((k) => Math.round((d.slidePeriod * k) / 4)) : [0];
  let roll = Infinity;
  let one = Infinity;
  for (let i = 0; i < tries; i++) {
    const len = 30 + r() * (Math.min(d.ink!, d.inkPar! * 1.5) - 30);
    const y = sy + 46 + r() ** 1.5 * 380;
    const from = (i % 2 ? 5 + r() * 75 : -8 + r() * 62) * (Math.PI / 180);
    // A straight line, or one that starts steep and levels out (even turns up), so the whole fall goes into the roll.
    const to = i % 2 ? (-30 + r() * 60) * (Math.PI / 180) : from;
    const back = (0.05 + r() * 0.45) * len;
    const raw: number[] = [];
    let x0 = d.spoutX - dir * back * Math.cos(from);
    let y0 = y - back * Math.sin(from);
    for (let k = 0; k <= 12; k++) {
      raw.push(Math.round(x0 * 4) * (U / 4), Math.round(y0 * 4) * (U / 4));
      const a = from + ((to - from) * (k + 0.5)) / 12;
      x0 += (dir * Math.cos(a) * len) / 12;
      y0 += (Math.sin(a) * len) / 12;
    }
    if (raw.some((v, k) => (k % 2 ? v < INK_PLUCK.ceiling * U || v > INK_PLUCK.floor * U : v < 5 * U || v > 385 * U))) continue;
    const br = pluckBridge(raw);
    if (!br) continue;
    const used = br.len / U / d.inkPar!;
    if (used < roll && clocks.some((t) => pluckWay(pluckSpoutCoin(d), d, [br], t, 420).end === "pot")) roll = used;
    if (d.ask !== "two" || used >= one) continue;
    const on = pluckLandings(pluckSpoutCoin(d), d, [br], 0, 0)[0];
    // A coin that clips the line's very tip and hops down it is a trick shot of a few px, not a way round: only a fall straight on counts.
    if (!on || Math.abs(on.x - d.spoutX * U) > U) continue;
    const [lo, hi] = pluckLeanRoom(br, pluckAlong(br, on.x, on.y));
    search: for (let k = 4; k <= 12; k += 2)
      for (const lean of [lo, lo >> 1, 0, hi >> 1, hi])
        if (pluckThrowWay(d, [br], 0, on.x, on.y, Math.round((br.most * k) / 12), lean, 1024, 0, 260).end === "pot") {
          one = used;
          break search;
        }
  }
  return { roll, one };
}
