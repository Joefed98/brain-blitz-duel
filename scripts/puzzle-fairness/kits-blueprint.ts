/**
 * The Blueprint player kit (scripts/puzzle-fairness/kit.ts; Dec 2026, blueprintRev 1): nothing, spam and a simulated
 * player. The player reads the shadows (BASE 7 s), then builds a stack that casts them column by column (0.8 s a cube),
 * the dealt par stack standing in for the one they picture; at the skill's error rate a cube goes on a column that
 * changes no shadow (a spare, costing cubes points) and, from Normal up, a Check goes in before the stack is done (a
 * miss, costing 5). Then Check. Script-only: floats and Math are fine; every answer is graded by gradeAnswer.
 */
import { blueprintMatches, encodeBlueprintLog, type BlueprintEvent, type BlueprintPuzzleData } from "../../src/lib/duel/blueprint";
import { atLevel, thinkMs, type PuzzleKit, type Step } from "./kit";

const BASE = 7;
const CUBE = 0.8;
const CHECK = 0.7;

export const blueprintKit: PuzzleKit = {
  type: "blueprint",
  nothing: () => encodeBlueprintLog([]),
  spam(p, rng, limitMs) {
    const pz = p as BlueprintPuzzleData;
    const cells = pz.n * pz.n;
    // A cube on every column then Check, again and again (Checking after every move).
    const everyCol: BlueprintEvent[] = [];
    let t = 0;
    const step = Math.max(50, Math.floor(limitMs / (cells * pz.hm * 2 + 2)));
    for (let z = 0; z < pz.hm; z++)
      for (let c = 0; c < cells; c++) {
        everyCol.push({ k: "+", c, t: (t += step) });
        everyCol.push({ k: "c", t: (t += step) });
      }
    // Random cubes, a Check at the end.
    const random: BlueprintEvent[] = [];
    t = 0;
    for (let i = 0; i < cells; i++) random.push({ k: "+", c: rng.int(0, cells - 1), t: (t += step) });
    random.push({ k: "c", t: (t += step) });
    return [
      { label: "check-every-cube", answer: encodeBlueprintLog(everyCol) },
      { label: "random-cubes", answer: encodeBlueprintLog(random) },
    ];
  },
  play(p, rng, skill) {
    const pz = p as BlueprintPuzzleData;
    skill = atLevel(skill, p);
    const stack = pz.stack ?? new Array<number>(pz.n * pz.n).fill(0);
    const events: BlueprintEvent[] = [];
    const steps: Step[] = [];
    const heights = new Array<number>(pz.n * pz.n).fill(0);
    let t = thinkMs(rng, BASE, skill);
    if (pz.lamp) events.push({ k: "l", v: rng.int(0, 2) as 0 | 1 | 2, t: (t += thinkMs(rng, 0.6, skill, 0.2)) });
    const order = stack.flatMap((h, c) => Array.from({ length: h }, () => c));
    let early = !pz.live && rng.chance(skill.err * 3);
    for (let i = 0; i < order.length; i++) {
      const c = order[i]!;
      t += thinkMs(rng, CUBE, skill, 0.3);
      heights[c]!++;
      events.push({ k: "+", c, t });
      steps.push({ answer: encodeBlueprintLog(events), atMs: t });
      if (early && i === Math.floor(order.length / 2)) {
        early = false;
        events.push({ k: "c", t: (t += thinkMs(rng, CHECK, skill, 0.2)) });
        steps.push({ answer: encodeBlueprintLog(events), atMs: t });
      }
    }
    if (rng.chance(skill.err * 2)) {
      for (let c = 0; c < heights.length; c++) {
        if (heights[c]! >= pz.hm || (pz.views === 3 && heights[c] === 0)) continue;
        heights[c]!++;
        if (blueprintMatches(heights, pz).every(Boolean)) {
          events.push({ k: "+", c, t: (t += thinkMs(rng, CUBE, skill, 0.3)) });
          break;
        }
        heights[c]!--;
      }
    }
    events.push({ k: "c", t: (t += thinkMs(rng, CHECK, skill, 0.2)) });
    steps.push({ answer: encodeBlueprintLog(events), atMs: t });
    return { steps, timed: true };
  },
};
