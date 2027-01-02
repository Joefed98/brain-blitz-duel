import { crossGameFor, CROSS_INPUT_MOVE, type CrossState } from "../../../src/lib/arcade/cross";
import { crossTakes, CROSS_KEEP_TICKS, CROSS_REV_KEPT, CROSS_REV_TIMETABLE } from "../../../src/lib/arcade/crossCargo";
import { CROSS_CARGO_TUNING } from "../../../src/lib/arcade/crossCargoTuning";
import { CROSS_TIMETABLE_DEALS } from "../../../src/lib/duel/crossTimetableDeals.server";
import { LEVELS, type Level } from "../../../src/lib/levels/levels";
import { onKept, readWins } from "../../cross19-deal";
import { dealtWith, type Proof } from "../proof";

const wins = readWins();
const WAIT = CROSS_CARGO_TUNING.waitTicks;
const swipe = (t: number, a: number) => ({ t, k: CROSS_INPUT_MOVE, a, b: 0, c: 0, d: 0 });
/** A walker at the start of a wait (after a delivery, or a hit), and the swipes made in it, by how many ticks of it were left. */
function waited(rev: number, level: Level, hit: boolean, swipes: Readonly<Record<number, number>>, until = 1): { s: CrossState; hopped: number; col: number } {
  const game = crossGameFor(rev, level);
  const first = game.init(wins[level][0]!.seed) as CrossState;
  let s: CrossState = { ...first, tick: 600, pauseUntil: 600 + WAIT, crossings: 1, crossStart: hit ? 0 : 600 + WAIT, ...(hit ? { hitTick: 600, lane: 4, cargo: { ...first.cargo!, safe: 4, protectUntil: 600 + WAIT + CROSS_CARGO_TUNING.protectTicks } } : {}) };
  let hopped = 0;
  while (s.tick < 600 + WAIT + until) {
    const a = swipes[600 + WAIT - (s.tick + 1)];
    s = game.step(s, a === undefined ? null : swipe(s.tick + 1, a)) as CrossState;
    if (s.hop && !hopped) hopped = s.tick;
  }
  return { s, hopped, col: s.col };
}

/** crossRev 20: crossRev 19's deal and its winning swipes, with a swipe made as a wait ends kept. */
export const proof: Proof = {
  type: "cross",
  field: "crossRev",
  rev: CROSS_REV_KEPT,
  before: CROSS_REV_TIMETABLE,
  count: (level) => wins[level].length,
  win: (level, n) => ({ puzzle: dealtWith("cross", level, { seed: wins[level][n]!.seed }), raw: onKept(level, wins[level][n]!) }),
  holds: (level, p) => CROSS_TIMETABLE_DEALS[level].includes(p.seed),
  also: (ok) => {
    const opens = 600 + WAIT;
    for (const level of LEVELS)
      for (const hit of [false, true]) {
        const when = `${level}, the wait after a ${hit ? "hit" : "delivery"}`;
        const went = Array.from({ length: WAIT }, (_, i) => waited(CROSS_REV_KEPT, level, hit, { [i]: 0 }).hopped);
        ok(went.every((t, i) => t === (i <= CROSS_KEEP_TICKS ? opens : 0)), `${when}: a swipe in its last ${CROSS_KEEP_TICKS} ticks hops as it ends, an earlier one is lost`);
        ok(Array.from({ length: WAIT }, (_, i) => waited(CROSS_REV_TIMETABLE, level, hit, { [i]: 0 }).hopped).every((t, i) => t === (i ? 0 : opens)), `${when}: crossRev 19 loses every one, as it did`);
        const centre = waited(CROSS_REV_KEPT, level, hit, {}).col;
        const left = waited(CROSS_REV_KEPT, level, hit, { 8: 0, 3: 2 });
        ok(left.hopped === 0 && left.col === centre - 1 && waited(CROSS_REV_KEPT, level, hit, { 8: 2, 3: 0 }).hopped === opens, `${when}: the newest of two counts`);
        const late = waited(CROSS_REV_KEPT, level, hit, { 3: 0, 0: 2 });
        ok(late.hopped === 0 && late.col === centre - 1 && late.s.cargo!.kept === 0, `${when}: one made as it ends counts over a kept one`);
        const drum = waited(CROSS_REV_KEPT, level, hit, Object.fromEntries(Array.from({ length: WAIT - 1 }, (_, i) => [i + 1, 0])));
        const timed = waited(CROSS_REV_KEPT, level, hit, { 0: 0 });
        ok(drum.hopped === timed.hopped && drum.s.hop === timed.s.hop && drum.s.cargo!.protectUntil <= timed.s.cargo!.protectUntil, `${when}: swiping all through it hops no sooner than one swipe as it ends, and no safer`);
        if (hit) ok(Array.from({ length: CROSS_KEEP_TICKS }, (_, i) => waited(CROSS_REV_KEPT, level, true, { [i + 1]: 0 }).s.cargo!.protectUntil - opens).every((n, i) => n === CROSS_CARGO_TUNING.protectTicks - CROSS_KEEP_TICKS - i - 1), `${when}: a kept swipe spends the protection it was early by, and ${CROSS_KEEP_TICKS} ticks more`);
      }
    // The stage asks crossTakes whether to hand a swipe over: exactly the ticks the sim keeps or plays one on.
    const s = { ...(crossGameFor(CROSS_REV_KEPT).init(1) as CrossState), pauseUntil: 100 };
    const old = { ...(crossGameFor(CROSS_REV_TIMETABLE).init(1) as CrossState), pauseUntil: 100 };
    ok(Array.from({ length: 120 }, (_, tick) => crossTakes({ ...s, tick }) === tick + 1 >= 100 - CROSS_KEEP_TICKS && crossTakes({ ...old, tick }) === tick >= 100).every(Boolean), "the stage hands over the swipes the sim keeps, and on crossRev 19 none in a wait");
  },
};
