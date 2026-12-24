import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { MODE_CLING, NINJA_INPUT_TAP, NINJA_RUN_TICKS } from "../../../src/lib/arcade/ricochetNinja";
import { MOON_REV_HERO, moonRaceGames, moonRaceInit, moonRaceMetres, moonRaceShare, moonRaceStep, type MoonRaceLevel, type MoonRaceState } from "../../../src/lib/arcade/moonRace";
import { MOON_V10_DEAL } from "../../../src/lib/duel/moonDealV10.server";
import { moonRacePlan } from "../../moon-race-oracle";
import type { ActionFrameRun } from "./types";

/**
 * `oracle` the proof's run to the summit. `stop<n>` the same as far as n per cent of the tower, then nothing but a hold on
 * the wall, so the clock ends it. `late<n>` and `struck<n>`: he sets off so late that time runs out soon after n per cent:
 * `late` never hit, `struck` leaping there without looking until a blade has him.
 */
export function run(level: string, input: string, seed: number | null): ActionFrameRun {
  const lv = level as MoonRaceLevel;
  const s0 = seed ?? MOON_V10_DEAL[lv][0]!;
  const m = /^(oracle|stop|late|struck)(\d*)$/.exec(input);
  if (!m) throw new Error(`ricochet: no input ${input}`);
  const plan = moonRacePlan(s0, lv, 40, 12, MOON_REV_HERO);
  const share = Number(m[2] || 1000) / 100;
  const say = (r: Played) => console.log(`ricochet ${level} ${input}: ${moonRaceMetres(r.s)} m, now at ${Math.round(up(r.s) * 100)} %, hits ${r.s.hits}, score ${moonRaceGames[lv].score(r.s)}, tick ${r.s.tick}, ended ${r.s.ended}`);
  let best: Played | null = null;
  if (m[1] === "late" || m[1] === "struck") {
    for (let spare = 15; spare < 420 && !(best && up(best.s) >= share - 0.01); spare += 60) {
      const events = moonRacePlan(s0, lv, 40, NINJA_RUN_TICKS - plan.finish! - spare, MOON_REV_HERO).events;
      const r = play(lv, s0, events, share, m[1] === "struck");
      if (r.s.ended !== 2 && r.s.hits > 0 === (m[1] === "struck") && (!best || up(r.s) > up(best.s))) best = r;
    }
    if (!best) throw new Error(`ricochet: no ${input} on this tower`);
  } else best = play(lv, s0, plan.events, share, false);
  say(best);
  return { seed: s0, level, events: best.events };
}

interface Played {
  s: MoonRaceState;
  events: ArcadeInputEvent[];
}
/** How far up the tower he is now. */
const up = (s: MoonRaceState) => moonRaceShare({ best: s.y, lvl: s.lvl }, 1e6) / 1e6;
/** The plan as far as `share` of the tower; from there a hold on the wall, or (`blind`) leaps till something hits him. */
function play(lv: MoonRaceLevel, seed: number, plan: ArcadeInputEvent[], share: number, blind: boolean): Played {
  const events: ArcadeInputEvent[] = [];
  let s = moonRaceInit(seed, lv, MOON_REV_HERO);
  let i = 0;
  let off = false;
  let down = false;
  while (!s.ended && s.tick < NINJA_RUN_TICKS + 5) {
    let e: ArcadeInputEvent | null = null;
    const t = s.tick + 1;
    if (!off && up(s) >= share && s.mode === MODE_CLING && !down) off = true;
    if (!off) {
      e = plan[i]?.t === t ? plan[i++]! : null;
      if (e) down = e.b === 1;
    } else if (blind && s.hits === 0 && s.tick % 26 < 2) e = { t, k: NINJA_INPUT_TAP, a: 0, b: s.tick % 26 ? -1 : 1, c: 0, d: 0 };
    if (e) events.push(e);
    s = moonRaceStep(s, e);
  }
  return { s, events };
}
