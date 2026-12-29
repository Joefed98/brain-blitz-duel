import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { SR, swingRaceCount, SWING_REV_HERO, swingRaceGames, swingRaceInit, swingRaceStep, type SwingRaceLevel, type SwingRaceState } from "../../../src/lib/arcade/swingRace";
import { SWING_V22_DEAL } from "../../../src/lib/duel/swingDealV22.server";
import { release, swingRacePlan } from "../../swing-race-oracle";
import type { ActionFrameRun } from "./types";

/**
 * `oracle` the proof's run over the line. `stop<n>` the same as far as n per cent of the course, then nothing: he hangs on
 * until the clock. `late<n>`: he waits on his first platform so that the clock runs out as he reaches n per cent;
 * `fell<n>` the same a little sooner, and there he lets go with nothing to catch and falls in the river.
 */
export function run(level: string, input: string, seed: number | null): ActionFrameRun {
  const lv = level as SwingRaceLevel;
  const s0 = seed ?? SWING_V22_DEAL[lv][0]!;
  const m = /^(oracle|stop(\d+)|late(\d+)|fell(\d+))$/.exec(input);
  if (!m) throw new Error(`swing: no input ${input}`);
  const init = swingRaceInit(s0, lv, SWING_REV_HERO);
  const oracle = swingRacePlan(init);
  const share = (s: SwingRaceState) => swingRaceCount(s).permille / 10;
  const play = (list: readonly ArcadeInputEvent[], until?: number) => {
    const events: ArcadeInputEvent[] = [];
    let s = init;
    for (let i = 0; !s.ended && s.tick < SR.runTicks + 200; ) {
      const e = list[i]?.t === s.tick + 1 ? list[i++]! : null;
      if (until !== undefined && share(s) >= until && s.rope >= 0) i = list.length;
      const used = until !== undefined && share(s) >= until && s.rope >= 0 ? null : e;
      if (used) events.push(used);
      s = swingRaceStep(s, used);
    }
    return { s, events };
  };
  const late = Number(m[3] ?? m[4] ?? 0);
  let made: ReturnType<typeof play> = { s: init, events: [] };
  if (late) {
    const good = () => made.s.race.finishTick === null && (made.s.restarts ?? 0) === (m[4] ? 1 : 0);
    let to = late;
    do {
      // When the oracle's run reaches that share, less how long he waits first.
      let s = init;
      for (let i = 0; share(s) < to; ) s = swingRaceStep(s, oracle.events[i]?.t === s.tick + 1 ? oracle.events[i++]! : null);
      let wait = m[4] ? SR.runTicks - s.tick - 170 : SR.runTicks - oracle.finish! + 70;
      for (let n = 0; n < 5; n++, wait += m[4] ? 35 : 25) {
        let from = init;
        while (from.tick < wait) from = swingRaceStep(from, null);
        const plan = swingRacePlan(from).events;
        made = play(plan, m[4] ? to : undefined);
        if (m[4]) {
          const drop = made.events[made.events.length - 1]!;
          made = play([...made.events, release(drop.t + 6)]);
        }
        if (good()) break;
      }
      to -= 4;
    } while (!good() && to > 60);
  } else made = play(oracle.events, m[2] === undefined ? undefined : Number(m[2]));
  const s = made.s;
  console.log(`swing ${level} ${input}: ${share(s)} %, restarts ${s.restarts ?? 0}, score ${swingRaceGames[lv].score(s)}, tick ${s.tick}, ended ${s.ended}`);
  return { seed: s0, level, events: made.events };
}
