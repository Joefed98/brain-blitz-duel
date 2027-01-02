/**
 * arcade-standard-check's entry for `goldrush` (Gold Rush, goldrushRev 4, 2 Jan 2027; docs/arcade-standard/goldrush.md
 * "goldrushRev 4"): banked value, a point a point, is the whole 200. goldrushRev 2's entry stays below as `earlier`.
 *
 * Perfect runs are the oracle's logs on dealt seeds at every level through the server replay. goldrushRev 3's own proofs stay in goldrush3-check, goldrushRev 1's
 * (its four parts, 200 on every seed of its deal) stay in goldrush-check.
 */
import { GOLDRUSH2_STD_SPEC, GOLDRUSH4_LEVELS, GOLDRUSH4_STD_SPEC, GOLDRUSH_REV_SIZE, goldrush2GameFor, goldrush2Init, goldrush2StdParts, GR2_BED, GR2_COLS, GR2_EMPTY, GR2_GEM, GR2_RIGHT, GR2_ROCK, GR2_SOIL, gr4Body, GR4_FIND_HALF, GR4_HALF, type Goldrush2State } from "../../src/lib/arcade/goldrush2";
import { objectArt } from "../../src/lib/arcade/goldrushArt.renderer";
import { GOLDRUSH_STD_SPEC, goldrushInit, goldrushStdParts } from "../../src/lib/arcade/goldrush";
import { arcadeStdParts } from "../../src/lib/arcade/standard";
import { GOLDRUSH2_DEALS } from "../../src/lib/duel/goldrushDealV2.server";
import { GOLDRUSH4_DEALS } from "../../src/lib/duel/goldrushDealV4.server";
import { GOLDRUSH4_LEVELS_PLAIN, GOLDRUSH4_NORMAL_PLAIN } from "../../src/lib/levels/goldrushLevels.data";
import { LEVELS } from "../../src/lib/levels/levels";
import { goldrush2OracleRun } from "../goldrush2-oracle";
import type { StdEntry } from "./entry";

const game = goldrush2GameFor("normal");
const rec = (s: Goldrush2State) => Object.fromEntries((goldrush2StdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: Goldrush2State) => Object.fromEntries((goldrush2StdParts(s) ?? []).map((p) => [p.key, p.max]));
const final = (over: Partial<Goldrush2State>): Goldrush2State => ({ ...goldrush2Init(3, "normal"), acted: 1, ended: 2, tick: 5400, endTick: 5400, ...over });

/** The entry as it stood on goldrushRev 2 (the surface depot); kept for the rounds stored on it. */
export const earlier: StdEntry = {
  type: "goldrush",
  field: "goldrushRev",
  rev: 2,
  before: 1,
  parts: GOLDRUSH2_STD_SPEC.parts,
  spec: GOLDRUSH2_STD_SPEC,
  liveSpec: true,
  perfect: () =>
    LEVELS.flatMap((level) => GOLDRUSH2_DEALS[level].slice(0, 2).map((seed) => {
      const r = goldrush2OracleRun(seed, level).result;
      return { label: `${level} deal seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    })),
  played: () => [
    { label: "a move, nothing banked", score: game.score(final({})), want: 1 },
    { label: "150 aboard at the buzzer, nothing banked", score: game.score(final({ carried: 20, load: 150 })), want: 1 },
  ],
  idle: () => [{ label: "an untouched run to the buzzer", score: game.score({ ...goldrush2Init(12, "normal"), ended: 2, tick: 5400, endTick: 5400 }) }],
  help: { terms: ["gem", "depot"] },
  core: { fullAt: 200, at: (v) => final({ banked: v, trips: 1 }), parts: goldrush2StdParts },
  older: () => goldrush2StdParts(goldrushInit(3, "normal") as never) === null,
  extra(ok) {
    ok(game.score(final({ banked: 90, load: 60, carried: 9 })) === 90, "goldrush: the load still aboard at the buzzer earns nothing");
    ok(game.score(final({ banked: 230 })) === 200, "goldrush: banked value stops at 200");
    ok(game.score(final({ banked: 40, blasts: 5, crates: 3, tnt: 9, deepest: 30 })) === 40, "goldrush: no points for digging, TNT or depth");
    const old = arcadeStdParts("goldrush", { ...goldrushInit(3, "normal"), acted: 1 });
    ok(JSON.stringify(old) === JSON.stringify(goldrushStdParts({ ...goldrushInit(3, "normal"), acted: 1 })) && old?.length === GOLDRUSH_STD_SPEC.parts.length, "goldrush: a goldrushRev 1 state keeps its own four parts");
  },
};

const deep = goldrush2GameFor("normal", GOLDRUSH_REV_SIZE);
const deepFinal = (over: Partial<Goldrush2State>): Goldrush2State => ({ ...goldrush2Init(3, "normal", GOLDRUSH_REV_SIZE), acted: 1, ended: 2, tick: 5400, endTick: 5400, ...over });

/** goldrushRev 4's size: what is drawn is what touches, and both are the signed picture's. */
function size(ok: (cond: unknown, label: string) => void): void {
  const cellAt = (s: Goldrush2State, x: number, y: number, v: number) => (s.grid[y * GR2_COLS + x] = v);
  /** The digger at rest in a bare mine, facing `face`. */
  const bare = (face: number): Goldrush2State => {
    const s = goldrush2Init(3, "normal", GOLDRUSH_REV_SIZE);
    return { ...s, dirty: 0, grid: s.grid.map((c, i) => (i < GR2_COLS || c === GR2_BED ? c : GR2_SOIL)), at: 40 * GR2_COLS + 6, from: 40 * GR2_COLS + 6, face };
  };
  const step = (s: Goldrush2State) => deep.step(s, null) as Goldrush2State;
  const open = gr4Body(bare(GR2_RIGHT));
  ok(open.back + open.tip === 55 && GR4_HALF === 13, "goldrush: the digger is the signed 55 dots long, drill and all, 26 wide");
  const shut = bare(GR2_RIGHT);
  cellAt(shut, 7, 40, GR2_ROCK);
  const pressed = gr4Body(shut);
  ok(pressed.tip === 11 && pressed.front === 11, "goldrush: against a rock nothing of it stands past the rock's face");
  GR4_FIND_HALF.forEach(([hx, hy], k) => {
    const art = objectArt(GR2_GEM + k, 0, true);
    ok(!art || (Math.abs(art.width - hx * 2) <= 2 && Math.abs(art.height - hy * 2) <= 2), `goldrush: find ${k + 1} is drawn within a dot a side of what touches`);
    const near = bare(GR2_RIGHT);
    cellAt(near, 8, 40, GR2_GEM + k);
    const far = bare(GR2_RIGHT);
    cellAt(far, 10, 40, GR2_GEM + k);
    ok(step(near).grid[40 * GR2_COLS + 8] === GR2_SOIL && step(far).grid[40 * GR2_COLS + 10] === GR2_GEM + k, `goldrush: the drill picks up find ${k + 1} two cells ahead, not four`);
  });
  const under = (x: number): Goldrush2State => {
    const s = bare(GR2_RIGHT);
    for (const q of [7, 8, 9]) for (const y of [39, 40]) cellAt(s, q, y, GR2_EMPTY);
    cellAt(s, x, 39, GR2_ROCK);
    let r: Goldrush2State = { ...s, loose: [{ c: 39 * GR2_COLS + x, st: 2, t: 1 }] };
    r = step(r);
    return r;
  };
  ok(under(7).out > 0 && under(8).out > 0 && under(9).out === 0, "goldrush: a rock landing on the drill destroys the digger; one landing clear of it does not");
}

export const entry: StdEntry = {
  type: "goldrush",
  field: "goldrushRev",
  rev: 4,
  before: 3,
  parts: GOLDRUSH4_STD_SPEC.parts,
  spec: GOLDRUSH4_STD_SPEC,
  liveSpec: true,
  perfect: () =>
    LEVELS.flatMap((level) => GOLDRUSH4_DEALS[level].slice(0, 2).map((seed) => {
      const r = goldrush2OracleRun(seed, level, GOLDRUSH_REV_SIZE).result;
      return { label: `${level} deal seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    })),
  played: () => [
    { label: "a move, nothing banked", score: deep.score(deepFinal({})), want: 1 },
    { label: "150 aboard at the buzzer, nothing banked", score: deep.score(deepFinal({ carried: 8, load: 150 })), want: 1 },
  ],
  idle: () => [{ label: "an untouched run to the buzzer", score: deep.score({ ...goldrush2Init(12, "normal", GOLDRUSH_REV_SIZE), ended: 2, tick: 5400, endTick: 5400 }) }],
  help: { terms: ["gem", "depot"] },
  core: { fullAt: 200, at: (v) => deepFinal({ banked: v, trips: 1 }), parts: goldrush2StdParts },
  older: () => goldrush2StdParts(goldrushInit(3, "normal") as never) === null,
  extra(ok) {
    ok(deep.score(deepFinal({ banked: 90, load: 60, carried: 3 })) === 90, "goldrush: the load still aboard at the buzzer earns nothing (goldrushRev 4)");
    ok(deep.score(deepFinal({ banked: 230 })) === 200, "goldrush: banked value stops at 200 (goldrushRev 4)");
    ok(deep.score(deepFinal({ banked: 40, blasts: 5, crates: 3, tnt: 9, deepest: 78 })) === 40, "goldrush: no points for digging, TNT or depth (goldrushRev 4)");
    ok(JSON.stringify(goldrush2StdParts(final({ banked: 90 }))) === JSON.stringify(arcadeStdParts("goldrush", final({ banked: 90 }))), "goldrush: a goldrushRev 2 state keeps its own part");
    for (const level of LEVELS) ok(JSON.stringify(level === "normal" ? GOLDRUSH4_NORMAL_PLAIN : GOLDRUSH4_LEVELS_PLAIN[level]) === JSON.stringify(GOLDRUSH4_LEVELS[level]), `goldrush: ${level}'s row on the Games page is the sim's (goldrushRev 4)`);
    size(ok);
  },
};
