/** Crowns: the time is the board's own reading load (crowns to place, and how many "what if" squares the repo's person-like solver needs). */
import { decodeQueens, encodeQueens } from "../../../src/lib/duel/queens";
import { queensSolveLikeAPerson } from "../../../src/lib/duel/queens.server";
import { puzzleTimeLimitMs } from "../../../src/lib/duel/registry";
import type { Step } from "../../puzzle-fairness/kit";
import { sendSteps } from "../kit-players";
import type { Players, Who } from "../lib";
const draft = (p: any, cells: readonly number[]) => { const s = decodeQueens("", p.size); for (const c of cells) s[c] = 1; return encodeQueens(s); };
const think = (crown: number, whatIf: number, slip: number): Who => (p, rng) => {
  const sol = rng.shuffle([...(p.solution as number[])]), load = queensSolveLikeAPerson(p.size, p.perLine ?? 1, p.regions).eliminations;
  const wide = p.size / 7, steps: Step[] = [], down: number[] = [];
  let t = 2500 * wide;
  const ifs = Array.from({ length: load }, () => rng.int(0, sol.length - 1));
  sol.forEach((c, i) => {
    t += crown * wide * (0.6 + 0.8 * rng.next()) + ifs.filter((k) => k === i).length * whatIf * (0.6 + 0.8 * rng.next());
    if (rng.next() < slip) { const bad = (c + 1) % (p.size * p.size); steps.push({ atMs: t, answer: draft(p, [...down, bad]) } as Step); t += crown * 1.5; }
    down.push(c); steps.push({ atMs: t, answer: draft(p, down) } as Step);
  });
  return sendSteps(p, steps);
};
/** A crown in each region in turn, on any square no crown so far rules out. */
const greedy: Who = (p, rng) => {
  const n = p.size, k = p.perLine ?? 1, down: number[] = [], steps: Step[] = []; let t = 0;
  for (let tries = 0; t < puzzleTimeLimitMs(p) && tries < 400; tries++) {
    const open = Array.from({ length: n * n }, (_, c) => c).filter((c) => !down.includes(c) && down.every((d) => Math.max(Math.abs(Math.floor(d / n) - Math.floor(c / n)), Math.abs((d % n) - (c % n))) > 1)
      && down.filter((d) => Math.floor(d / n) === Math.floor(c / n)).length < k && down.filter((d) => d % n === c % n).length < k && down.filter((d) => p.regions[d] === p.regions[c]).length < k);
    t += 700;
    if (open.length) down.push(open[rng.int(0, open.length - 1)]!); else down.splice(0, Math.ceil(down.length / 2));
    steps.push({ atMs: t, answer: draft(p, down) } as Step);
  }
  return sendSteps(p, steps);
};
export default {
  beginner: think(9000, 14000, 0.25), good: think(4200, 7000, 0.08), master: think(2000, 3200, 0.01),
  rules: { "any square no crown rules out, back up when stuck": greedy },
  about: "A reading model: a crown takes 9 s, 4.2 s or 2 s on a 7 by 7 board (more on a wider one), each \"what if\" the repo's person-like solver needs takes 14, 7 or 3.2 s, with 25, 8 or 1 slips in 100. The times are my estimate, not measured people.",
} satisfies Players;
