import { readFileSync } from "node:fs";
import { MG7_STRIKE_TICKS, MG_AIM, MG_INPUT_CHIP, MG_POWER_MAX, type MinigolfState } from "../../../src/lib/arcade/minigolf";
import { driveEvents } from "../../arcade-skill-bands/bot";
import { angleTo, dirOf, holingShotsV3, leavesV3, millPeriodOf, type Shot } from "../../minigolf-oracle";
import { gameOf, play } from "../bands";
import { personFor, type Player } from "../lib";

type Witness = Record<string, { shots: [number, number, number, number, number][] }>;
let witness: Witness | null = null;
/** How often they know the way off the tee. */
const KNOWS = { beginner: 0, good: 0.25, master: 1 } as const;
const reads = new Map<string, Shot[]>();

/**
 * Crazy Golf: the player of bots/minigolfV3.ts with a coarser look over the lay-ups (every 12 degrees, a seventh of full
 * power), so twenty deals a level can be played; the ways a hole is read are kept between runs.
 */
export const player: Player = (p, strength) => {
  const game = gameOf(p);
  const human = personFor("minigolf", p.seed, strength);
  witness ??= JSON.parse(readFileSync(new URL("../../fixtures/minigolf-holes-witness-v6.json", import.meta.url), "utf8")) as Witness;
  let planned: Shot | null = null;
  let readyAt = -1, key = "", hole = -1, shotOnHole = 0;
  const { events } = driveEvents<MinigolfState>(
    game,
    (s, t) => {
      if (s.phase !== MG_AIM) return null;
      const now = `${s.hole}:${s.strokes}:${s.x}:${s.y}`;
      const h = s.course[s.hole]!;
      if (now !== key) {
        key = now;
        if (s.hole !== hole) [hole, shotOnHole] = [s.hole, 0];
        readyAt = t + human.reactTicks() + 9 + human.thinkTicks(1500 + (shotOnHole === 0 ? 1400 : 0));
        const at = readyAt + MG7_STRIKE_TICKS;
        const period = millPeriodOf(h);
        planned = null;
        if (shotOnHole === 0 && human.chance(KNOWS[strength])) {
          const w = witness![`${h.holeId ?? -1}:${s.level}`];
          if (w) {
            const [k, a, b, c, wait] = w.shots[0]!;
            planned = { k, a, b, c };
            if (period) readyAt = Math.max(t, readyAt + ((((1 + wait - at) % period) + period) % period) + human.timingTicks(1.5));
          }
        }
        if (!planned) {
          const id = `${h.holeId}:${s.level}:${s.x}:${s.y}:${period ? at % period : 0}`;
          let options = reads.get(id);
          if (!options) {
            const holing = holingShotsV3(h, s.x, s.y, at, { max: 1 } as never);
            const lays = holing[0] ? [] : leavesV3(h, s.x, s.y, 12, 150, at);
            options = holing[0] ? [holing[0]] : lays.slice(0, 6).map((l) => l.putt as Shot);
            if (reads.size < 4000) reads.set(id, options);
          }
          planned = options.length ? options[Math.max(0, human.pick(options.map((_, i) => -i)))]! : { ...dirOf(angleTo(s.x, s.y, h.cup.x, h.cup.y)), c: 300 };
          if (planned.w) readyAt += planned.w;
        }
      }
      if (t < readyAt || !planned) return null;
      const shot = planned;
      planned = null;
      shotOnHole++;
      const pull = Math.max(60, (shot.c / MG_POWER_MAX) * 150);
      const angle = Math.atan2(shot.b, shot.a) + human.aim() / pull;
      const c = shot.c * human.power() * (human.slip(0.5) ? (human.chance(0.5) ? 0.55 : 1.5) : 1);
      return { k: shot.k === MG_INPUT_CHIP ? MG_INPUT_CHIP : 1, a: Math.round(Math.cos(angle) * 4000), b: Math.round(Math.sin(angle) * 4000), c: Math.max(1, Math.min(MG_POWER_MAX, Math.round(c))), d: 0 };
    },
    game.init(p.seed),
  );
  return play(p, { events });
};
