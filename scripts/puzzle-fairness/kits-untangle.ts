/**
 * The Untangle player kit (scripts/puzzle-fairness/kit.ts; Dec 2026, untangleRev 1): nothing, spam and a simulated
 * player. The player reads the tangle (BASE 6 s), then drags the beads home one at a time (1.8 s a drag), the dealt par
 * drags standing in for the ones they find; at the skill's error rate a drag first goes somewhere that helps less (a
 * wasted move, costing moves points), and now and then that drag is taken back with Undo (free). Script-only: floats
 * and Math are fine; every answer is graded by gradeAnswer.
 */
import { UNTANGLE_EDGE, UNTANGLE_U, encodeUntangleLog, replayUntangle, untangleDropProblem, type UntangleEvent, type UntanglePuzzleData } from "../../src/lib/duel/untangle";
import { atLevel, thinkMs, type PuzzleKit, type Rng, type Step } from "./kit";

const BASE = 6;
const DRAG = 1.8;
const UNDO = 0.6;

const spot = (rng: Rng): [number, number] => [rng.int(UNTANGLE_EDGE, UNTANGLE_U - UNTANGLE_EDGE), rng.int(UNTANGLE_EDGE, UNTANGLE_U - UNTANGLE_EDGE)];

export const untangleKit: PuzzleKit = {
  type: "untangle",
  nothing: () => encodeUntangleLog([]),
  spam(p, rng, limitMs) {
    const pz = p as UntanglePuzzleData;
    // Every bead dragged to a random spot, again and again.
    const random: UntangleEvent[] = [];
    let t = 0;
    const step = Math.max(50, Math.floor(limitMs / 200));
    for (let i = 0; i < 150; i++) {
      const [x, y] = spot(rng);
      random.push({ k: "m", d: rng.int(0, pz.n - 1), x, y, t: (t += step) });
    }
    // The beads spread round a circle in index order (a known trick that often helps on small boards).
    const circle: UntangleEvent[] = [];
    t = 0;
    for (let k = 0; k < pz.n; k++) {
      const a = (2 * Math.PI * k) / pz.n;
      circle.push({ k: "m", d: k, x: Math.round(500 + 400 * Math.cos(a)), y: Math.round(500 + 400 * Math.sin(a)), t: (t += step) });
    }
    return [
      { label: "random-drags", answer: encodeUntangleLog(random) },
      { label: "circle", answer: encodeUntangleLog(circle) },
    ];
  },
  play(p, rng, skill) {
    const pz = p as UntanglePuzzleData;
    skill = atLevel(skill, p);
    const events: UntangleEvent[] = [];
    const steps: Step[] = [];
    const home = pz.home ?? pz.dots;
    const order = pz.order ?? [];
    let t = thinkMs(rng, BASE, skill);
    for (const k of order) {
      if (rng.chance(skill.err * 2)) {
        // A wasted drag somewhere the rules allow.
        const dots = replayUntangle(pz, events).dots;
        for (let tries = 0; tries < 20; tries++) {
          const [x, y] = spot(rng);
          if (untangleDropProblem(pz, dots, k, x, y)) continue;
          if (replayUntangle(pz, [...events, { k: "m", d: k, x, y, t }]).finished) continue;
          events.push({ k: "m", d: k, x, y, t: (t += thinkMs(rng, DRAG, skill, 0.3)) });
          steps.push({ answer: encodeUntangleLog(events), atMs: t });
          if (rng.chance(0.5)) {
            events.push({ k: "u", t: (t += thinkMs(rng, UNDO, skill, 0.2)) });
            steps.push({ answer: encodeUntangleLog(events), atMs: t });
          }
          break;
        }
      }
      events.push({ k: "m", d: k, x: home[k]![0]!, y: home[k]![1]!, t: (t += thinkMs(rng, DRAG, skill, 0.3)) });
      steps.push({ answer: encodeUntangleLog(events), atMs: t });
    }
    return { steps, timed: true };
  },
};
