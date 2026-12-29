/**
 * Roofbound's player on flipRev 16 (the cave of forty gates). They read the gates ahead and plan with flip-cave-oracle.ts
 * from where they really are, aiming each crossing at the middle of the ticks that work. They miss as people do: a press
 * lands early or late (a gate's depth is a harder read than a beat: DEPTH_READ times the level's timing spread), a lapse makes
 * it later still, a slip goes to the wrong face, and a weaker player goes for fewer of the gold landings. On flipRev 17 a
 * player who takes a pair's first gold goes for its second, and reads the course afresh at every landing (it may have turned).
 */
import { CV, type CaveState } from "../../../src/lib/arcade/flipCave";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { caveInput, caveNext, cavePlan } from "../../flip-cave-oracle";
import type { SkillBot } from "../bot";
import type { SkillLevel } from "../human";

const DEPTH_READ = 2;
const GOLD_TRY: Record<SkillLevel, number> = { weak: 0.2, average: 0.45, good: 0.7, great: 0.9, near: 1, elite: 1, perfect: 1 };

export const flipCaveBot = ({ game, seed, human }: Parameters<SkillBot>[0], goldTry = GOLD_TRY[human.level]): ReturnType<SkillBot> => {
  let s = game.init(seed) as CaveState;
  const tries = s.cave.gates.map((g) => !!g.gold && human.chance(goldTry));
  const pairs = !!s.cave.pairs;
  if (pairs) s.cave.gates.forEach((g, i) => g.turned && (tries[i] = tries[i - 1]!));
  let from = -1;
  const look = () => cavePlan(s.cave, (i) => (pairs && i === s.cursor && s.cave.gold === 1) || (i > from && (!pairs || i >= s.cursor) && tries[i]!));
  let plan = look();
  const events: ArcadeInputEvent[] = [];
  let press: { t: number; to: number } | null = null;
  let decided = false;
  while (!s.ended) {
    if (s.flipT === 0 && !decided) {
      decided = true;
      if (pairs) plan = look();
      if (!plan.can(s.tick, s.side, s.cave.crumb) && tries[s.cursor] && s.cursor > from) {
        // The gold landing is out of reach from here: let it go and look again.
        from = s.cursor;
        plan = look();
      }
      const next = plan.can(s.tick, s.side, s.cave.crumb) ? caveNext(plan.course, plan, s.tick, s.side, s.cave.crumb) : null;
      press = null;
      if (next) {
        const to = human.chance(human.p.mistake / 2) ? (s.side + human.int(1, 3)) % 4 : next.to;
        const late = human.chance(human.p.lapse) ? human.int(6, 18) : 0;
        press = { t: Math.max(s.tick + 1, next.t + human.timingTicks(DEPTH_READ) + late), to };
      }
    }
    let e: ArcadeInputEvent | null = null;
    if (press && s.tick + 1 >= press.t) {
      e = { t: s.tick + 1, k: 0, a: caveInput(s.side, press.to), b: 0, c: 0, d: 0 };
      events.push(e);
      press = null;
    }
    const was = s;
    s = game.step(s, e) as CaveState;
    if ((s.saves ?? 0) > (was.saves ?? 0)) {
      press = null;
      decided = false;
      from = Math.max(from, was.cursor);
      plan = look();
    } else if (s.flipT === 0 && was.flipT > 0) decided = false;
    // Nothing planned (out of reach): look again once the gate has gone by.
    else if (!press && s.flipT === 0 && s.cursor > was.cursor) decided = false;
    if (s.tick >= CV.runTicks) break;
  }
  return { events };
};
