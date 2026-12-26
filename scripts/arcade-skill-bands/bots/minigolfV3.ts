/**
 * Crazy Golf golfRev 3 (the Crazy Golf overhaul, 15 Nov 2026): a player choosing putt or chip and pulling back.
 *
 * As the golfRev 2 bot (./minigolf.ts) reads a hole: with a line to the cup, the shot that drops (a putt or a chip,
 * scripts/minigolf-oracle.ts holingShotsV3, the sim's own roll standing in for the read of pace, break and the
 * swells); without one, the lay-up (putts and chips) that leaves the ball nearest the cup by walking distance. Players
 * who know the course play the bank witness's first shot from each tee (its route is the par proof), lined up with the
 * sails' repeat. Then the gesture's errors: aim over the pull's length, a relative power error, think time, the odd
 * mis-hit, and the windmill's timing.
 *
 * Human limits (Joe, 15 Nov 2026, for the levels' tuning with the shared tool, scripts/level-tune.ts): at least
 * 0.25 s to react to a ball coming to rest and 0.15 s to move the finger into the pull, on top of the skill level's
 * own reaction and think time. No modelled effect of the aim preview: every level is read through the sim alike, so
 * the levels differ only by what the sim itself changes (par, the stroke limit, the sails, the extra hazards, the
 * slopes and the Speed time).
 *
 * The bot never looks at the score.
 */
import { readFileSync } from "node:fs";
import { MG7_STRIKE_TICKS, MG_AIM, MG_INPUT_CHIP, MINIGOLF_REV_CLUB, MG_LEVELS, MG_POWER_MAX, type MinigolfState } from "../../../src/lib/arcade/minigolf";
import type { SkillLevel } from "../human";
import { driveEvents, type SkillBot } from "../bot";
import { angleTo, dirOf, holingShotsV3, leavesV3, millPeriodOf, type Shot } from "../../minigolf-oracle";

const KNOWS_ROUTE: Record<SkillLevel, number> = { weak: 0, average: 0, good: 0.25, great: 0.6, near: 0.9, elite: 1, perfect: 1 };
const THINK_MS = 1500;
const TEE_MS = 1400;
/** Human limits: 0.25 s to react (ticks) and 0.15 s to move the finger into the pull. */
const REACT_MIN_TICKS = 15;
const MOVE_TICKS = 9;

type Witness = Record<string, { shots: [number, number, number, number, number][]; holed: number }>;
let witness: Witness | null = null;
let witnessV5: Witness | null = null;
let witnessV6: Witness | null = null;
/** The bank's witness routes: golfRev 3's, or golfRev 5's own (its holes carry pads and cuts). */
function witnessOf(rev = 3): Witness {
  if (rev >= 6) {
    witnessV6 ??= JSON.parse(readFileSync(new URL("../../fixtures/minigolf-holes-witness-v6.json", import.meta.url), "utf8")) as Witness;
    return witnessV6;
  }
  if (rev >= 5) {
    witnessV5 ??= JSON.parse(readFileSync(new URL("../../fixtures/minigolf-holes-witness-v5.json", import.meta.url), "utf8")) as Witness;
    return witnessV5;
  }
  witness ??= JSON.parse(readFileSync(new URL("../../fixtures/minigolf-holes-witness.json", import.meta.url), "utf8")) as Witness;
  return witness;
}

export const botV3: SkillBot = ({ game, seed, human }) => {
  const init = game.init(seed) as MinigolfState;
  const level = init.level;
  let readyAt = -1;
  let plannedFor = "";
  let lastHole = -1;
  let shotOnHole = 0;
  let planned: Shot | null = null;

  const firstShot = (s: MinigolfState, at: number): { shot: Shot; at: number } | null => {
    const h = s.course[s.hole]!;
    const id = h.holeId ?? -1;
    const key = `${id}:${level}`;
    const w = witnessOf(s.rev)[key];
    if (!w) return null;
    const [k, a, b, c, wait] = w.shots[0]!;
    const P = millPeriodOf(h);
    // Proved from tick 1: the first shot struck on a tick ≡ 1 + wait (mod the sails' repeat).
    const strike = P ? at + ((((1 + wait - at) % P) + P) % P) : at;
    return { shot: { k, a, b, c }, at: strike };
  };

  const plan = (s: MinigolfState, at: number): { shot: Shot; at: number } => {
    const h = s.course[s.hole]!;
    if (shotOnHole === 0 && human.chance(KNOWS_ROUTE[human.level])) {
      const f = firstShot(s, at);
      if (f) return f;
    }
    const hole = holingShotsV3(h, s.x, s.y, at);
    if (hole[0]) return { shot: hole[0], at };
    const opts = leavesV3(h, s.x, s.y, 5, 40, at);
    const ace = opts.find((l) => l.dist < 0);
    if (ace && human.level === "perfect") return { shot: ace.putt as Shot, at };
    const lay = opts.filter((l) => l.dist >= 0).slice(0, 6);
    if (!lay.length) {
      const { a, b } = dirOf(angleTo(s.x, s.y, h.cup.x, h.cup.y));
      return { shot: { a, b, c: 300 }, at };
    }
    const i = human.pick(lay.map((l) => -l.dist));
    return { shot: lay[Math.max(0, i)]!.putt as Shot, at };
  };

  const execute = (p: Shot): Shot => {
    const pull = Math.max(60, (p.c / MG_POWER_MAX) * 150);
    const angle = Math.atan2(p.b, p.a) + human.aim(1, 1) / pull;
    let c = p.c * human.power();
    if (human.slip(0.5)) c *= human.chance(0.5) ? 0.55 : 1.5;
    return { k: p.k, a: Math.round(Math.cos(angle) * 4000), b: Math.round(Math.sin(angle) * 4000), c: Math.max(1, Math.min(MG_POWER_MAX, Math.round(c))) };
  };

  return driveEvents(
    game as never,
    (s: MinigolfState, t) => {
      if (s.phase !== MG_AIM) return null;
      const key = `${s.hole}:${s.strokes}:${s.x}:${s.y}`;
      if (key !== plannedFor) {
        plannedFor = key;
        if (s.hole !== lastHole) {
          lastHole = s.hole;
          shotOnHole = 0;
        }
        const think = human.thinkTicks(THINK_MS + (shotOnHole === 0 ? TEE_MS : 0));
        readyAt = t + Math.max(REACT_MIN_TICKS, human.reactTicks()) + MOVE_TICKS + think;
        // golfRev 7: the club meets the ball a fixed moment after the stroke is let go, and a player who knows it lets go
        // that much sooner: the shot is planned for the tick of the strike.
        const lead = s.rev >= MINIGOLF_REV_CLUB ? MG7_STRIKE_TICKS : 0;
        const p = plan(s, readyAt + lead);
        planned = p.shot;
        const waits = p.at - (readyAt + lead) + (p.shot.w ?? 0);
        if (waits > 0) readyAt = Math.max(t, readyAt + waits + (human.level === "perfect" ? 0 : human.timingTicks(1.5)));
      }
      if (t < readyAt || !planned) return null;
      const p = human.level === "perfect" ? planned : execute(planned);
      planned = null;
      shotOnHole++;
      return { k: p.k === MG_INPUT_CHIP ? MG_INPUT_CHIP : 1, a: p.a, b: p.b, c: p.c, d: 0 };
    },
    init,
  );
};
