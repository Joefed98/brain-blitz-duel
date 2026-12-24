import { NS_INPUT_GO, nsBeat, nsCol, nsHeistPath, nsLevelsFor, nsMode, nsOracleTap, nsRow, nsSeenAt, nightshiftGameFor, SHIFT_REV_HEIST, T_FLOOR, NS_TILES, type NsState } from "../../../src/lib/arcade/nightshift";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import type { Level } from "../../../src/lib/levels/levels";
import { NIGHTSHIFT_V2_DEAL } from "../../../src/lib/duel/nightshiftDealV2.server";
import type { ActionFrameRun } from "./types";

/**
 * `oracle` the proof's run, out of all three floors unseen. `floor<n>` the same until it stands on floor n (0 to 2) and then
 * nothing, so the clock ends it: `floor<n>g` stops half way from that floor's gold to its exit instead. `seen<n>` walks into
 * the light on floor n once and then plays to `floor<n>g`'s stop. `way`: one tap on the gold, the walk left to the game.
 */
export function run(level: string, input: string, seed: number | null): ActionFrameRun {
  const lv = level as Level;
  const s0 = seed ?? NIGHTSHIFT_V2_DEAL[lv][0]!;
  const game = nightshiftGameFor(lv, SHIFT_REV_HEIST);
  const m = /^(oracle|way|floor(\d)(g?)|seen(\d))$/.exec(input);
  if (!m) throw new Error(`nightshift: no input ${input}`);
  const stop = m[2] ?? m[4];
  const gold = m[3] === "g" || m[4] !== undefined;
  const events: ArcadeInputEvent[] = [];
  let s: NsState = game.init(s0);
  let caught = false;
  let plan: number[] = [];
  let planAt = -1;
  let planBeat = 0;
  const go = (tile: number): ArcadeInputEvent => ({ t: s.tick + 1, k: NS_INPUT_GO, a: nsCol(tile), b: nsRow(tile), c: 0, d: 0 });
  while (!s.ended) {
    let e: ArcadeInputEvent | null = null;
    const floor = s.floors[Math.min(s.fi, 2)]!;
    if (input === "way") {
      if (s.tick === 4) e = go(floor.battery);
    } else if (input === "oracle" || s.fi < Number(stop)) e = nsOracleTap(s);
    else if (m[4] !== undefined && !caught) {
      // Straight into the first light there is.
      caught = s.seenHere === 1;
      if (!caught && s.fTick % 24 === 7) {
        for (let t = 0; t < NS_TILES; t++) if (floor.grid[t] === T_FLOOR && nsSeenAt(floor, s.lv, nsBeat(s) + 3, t, nsMode(s))) e = go(t);
      }
    } else if (gold && (s.fTick + 1) % 8 === 0) {
      // The proof again from the beat he is free on, its last steps left out.
      if (planAt !== s.seen * 10 + s.fi && nsBeat(s) >= s.frozenUntil) {
        planAt = s.seen * 10 + s.fi;
        planBeat = nsBeat(s);
        plan = nsHeistPath(floor, nsLevelsFor(SHIFT_REV_HEIST)[lv], { tile: s.pos, beat: planBeat, since: -1 }) ?? [];
        plan = plan.slice(0, Math.max(1, plan.length - 3));
      }
      const tile = plan[(s.fTick + 1) / 8 - 1 - planBeat];
      if (tile !== undefined && tile !== s.target) e = go(tile);
    }
    if (e) events.push(e);
    s = game.step(s, e);
  }
  console.log(`nightshift ${level} ${input}: floor ${s.fi}, gold ${s.battery}, seen ${s.seen}, score ${game.score(s)}, tick ${s.tick}`);
  return { seed: s0, level, events } as ActionFrameRun;
}
