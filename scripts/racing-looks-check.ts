/**
 * racing-looks-check (looks build, 24 Dec 2026; no browser): Apex's signed look on racingRev 6
 * (src/lib/three/games/racing6Layout.ts, racing6View.ts; src/lib/arcade/racing6End.ts) against the rules it must keep.
 *
 *  1. The bounds rule (CLAUDE.md rule 3), on the oracle's runs over all three circuits: through the signed camera the car's
 *     drawn edges sit within 2 px of the sim's own collision edges at 375x615 and 390x792, however it is turned.
 *  2. The signed camera: the horizon lies in the top quarter of the play area on the level.
 *  3. Observe only (rule 1): every pose and end reading leaves the state byte-identical.
 *     The flat view's picture of the car keeps the same edges, whichever of its five turns is drawn.
 *  4. The end: crossing the line is the win; out of time is the clock, or overtaken once the car has left the road (the shared
 *     racingSetback); an older deal has no such end; the finish lengths are 2.5 to 4 seconds; the car never rolls backwards in a finish and stands still at the end of a loss.
 *
 *   bun scripts/racing-looks-check.ts
 */
import { RACING_CAR_HALF, RACING_CIRCUITS, RACING_LAP, racingCircuitOf, racingGameFor, racingIsOver, racingLevelOf, racingStdParts, racingTrackOf, type RacingState } from "../src/lib/arcade/racing";
import { flat6Camera, flat6Car } from "../src/lib/arcade/racing6Flat.renderer";
import { racingOutcome } from "../src/lib/arcade/racing6End";
import { RACING_DEAL_V4 } from "../src/lib/duel/racingDealV4.server";
import { ROUND_END_FINISH_MAX_MS, ROUND_END_FINISH_MIN_MS } from "../src/lib/roundEnd/timing";
import { finishLength } from "../src/lib/roundEnd/types";
import { project } from "../src/lib/three/projection";
import { headingAt, LAT_M, pointAt, racingCamera, racingPath } from "../src/lib/three/games/racing3dLayout";
import { CAR6_FOOTPRINT, CAR6_SCALE, CAR6_STEER_MAX, car6Attitude, car6Fit, chase6Pose, end6Pose, frontTyres6, RACING6_OVER_M } from "../src/lib/three/games/racing6Layout";
import { S_M } from "../src/lib/three/games/racing3dLayout";
import { racingBoxLine, racingRoundEnd } from "../src/puzzles/racingBox";
import { figuresStored, type StoredRun } from "../src/lib/roundEnd/storedRun";
import { stdLines, stdSum } from "../src/lib/arcade/arcadeStandard";
import { dealAt } from "./level-tune";
import { racingV6Drive } from "./racing-oracle";
import type { RacingPuzzleData } from "../src/lib/duel/types";

let failures = 0;
const ok = (good: boolean, msg: string) => {
  if (!good) failures++;
  console.log(`${good ? "PASS" : "FAIL"} ${msg}`);
};
const SIZES = [[375, 615], [390, 792]] as const;
const lv = racingLevelOf((dealAt("racing", "normal", 0) as RacingPuzzleData).racingLevel), g = racingGameFor(6, lv);
let states = 0, moved = 0, worst = 0, where = "", flatWorst = 0, flatWhere = "", last: RacingState | null = null;
const ends: RacingState[] = [];
for (let c0 = 0; c0 < RACING_CIRCUITS.length; c0++) {
  const c = c0;
  const seed = RACING_DEAL_V4.find((s) => racingCircuitOf(s) === c)!, lane = c % 2 === 0;
  const log = new Map(racingV6Drive(seed, { lane, pushFrom: 1240 }, lv).events.map((e) => [e.t, e]));
  let s = g.init(seed) as RacingState;
  const path = racingPath(racingTrackOf(s));
  while (!racingIsOver(s)) {
    s = g.step(s, log.get(s.tick + 1) ?? null) as RacingState;
    if (s.tick % 6) continue;
    states++;
    const before = JSON.stringify(s), yaw = car6Attitude(s).yaw, steer = (s.wheel / 100) * CAR6_STEER_MAX, fit = car6Fit(yaw, steer), x = s.x + fit.shift / LAT_M, h = headingAt(path, s.s), mid = pointAt(path, s.s, x);
    racingOutcome(s);
    end6Pose(s, true, 1);
    if (JSON.stringify(s) !== before) moved++;
    // The outline's furthest reach across the road, each side, against the sim's edges at the same depth.
    const cy = Math.cos(yaw), sy = Math.sin(yaw), out = [...CAR6_FOOTPRINT, ...frontTyres6(steer)].map(([px, pz]) => [px * cy * fit.k + pz * sy * CAR6_SCALE, pz * cy * CAR6_SCALE - px * sy * fit.k] as const);
    for (const [w, tall] of SIZES) {
      const cam = racingCamera(chase6Pose(path, s.s, s.x, w, tall, {}), w, tall);
      for (const side of [-1, 1] as const) {
        const p = out.reduce((a, b) => (b[0] * side > a[0] * side ? b : a)), at = (l: number) => project(cam, [mid[0] + Math.cos(h) * l + Math.sin(h) * p[1], mid[1], mid[2] + Math.sin(h) * l - Math.cos(h) * p[1]]);
        const drawn = at(p[0]), sim = at((s.x + side * RACING_CAR_HALF - x) * LAT_M), d = Math.abs(drawn.x - sim.x);
        if (d > worst) (worst = d), (where = `${RACING_CIRCUITS[c]!.name} tick ${s.tick} at ${w}x${tall}`);
      }
    }
    // The flat view: the car's picture, laid at its place through that view's camera.
    for (const [w, tall] of SIZES) {
      const cam = flat6Camera(s, w, tall, false, true), c = flat6Car(s, cam);
      for (const side of [-1, 1] as const) {
        const e = c.edge(side), sim = project(cam, [mid[0] + Math.cos(h) * (s.x + side * RACING_CAR_HALF - x) * LAT_M - Math.sin(h) * e.back, mid[1], mid[2] + Math.sin(h) * (s.x + side * RACING_CAR_HALF - x) * LAT_M + Math.cos(h) * e.back]), d = Math.abs(e.x - sim.x);
        if (d > flatWorst) (flatWorst = d), (flatWhere = `${RACING_CIRCUITS[c0]!.name} tick ${s.tick} at ${w}x${tall}`);
      }
    }
  }
  ends.push((last = s));
}
ok(states > 1200 && worst <= 2, `the car's drawn edges: ${states} states, at most ${worst.toFixed(2)} px off the sim's (${where})`);
ok(flatWorst <= 2, `the flat view's picture of the car: at most ${flatWorst.toFixed(2)} px off the sim's edges (${flatWhere})`);
ok(moved === 0, `observe only: ${states} states byte-identical after every pose and end reading`);
for (const [w, tall] of SIZES) {
  const path = racingPath(racingTrackOf(last!)), pose = chase6Pose(path, RACING_LAP * 0.5, 0, w, tall), cam = racingCamera(pose, w, tall);
  const f = [pose.target[0] - pose.eye[0], 0, pose.target[2] - pose.eye[2]], L = Math.hypot(f[0]!, f[2]!), far = project(cam, [pose.eye[0] + (f[0]! / L) * 1500, pose.eye[1], pose.eye[2] + (f[2]! / L) * 1500]);
  ok(far.y > 0 && far.y <= tall * 0.27, `the horizon at ${w}x${tall}: ${((far.y / tall) * 100).toFixed(1)}% down the play area`);
}

ok(ends.every((s) => s.finishTick > 0 && racingOutcome(s)?.result === "win"), "crossing the line is the win on every circuit");
const short = { ...last!, finishTick: 0, contacts: 0, s: Math.floor(last!.s / 2) } as RacingState;
const cause = (s: RacingState) => {
  const o = racingOutcome(s);
  return o?.result === "loss" ? o.cause : (o?.result ?? "none");
};
ok(cause(short) === "clock", `out of time on a clean run reads as ${cause(short)}`);
ok(cause({ ...short, contacts: 1 }) === "overtaken", `out of time after leaving the road reads as ${cause({ ...short, contacts: 1 })}`);
ok(cause({ ...short, rev: 5 }) === "none" && cause({ ...ends[0]!, rev: 5 }) === "none", "a deal older than racingRev 6 keeps its own end");
const ms = [{ result: "win" } as const, ...["clock", "overtaken"].map((k) => ({ result: "loss", cause: k }) as const)].map((o) => finishLength(racingRoundEnd.finishMs, o));
ok(ms.every((x) => x >= ROUND_END_FINISH_MIN_MS && x <= ROUND_END_FINISH_MAX_MS), `finish lengths ${ms.join(", ")} ms`);
let forward = true;
for (const win of [true, false]) for (let t = 0, was = short.s; t < 3.4; t += 0.05) {
  const e = end6Pose(short, win, t);
  if (e.s < was - 1) forward = false;
  was = e.s;
}
ok(forward && end6Pose(short, false, 3).speed === 0, "the finishes only roll forward, and a loss ends at a stand");
const over = end6Pose(short, true, 3.4), before = end6Pose(short, true, 3.3);
ok(Math.abs((over.s - short.s) * S_M - RACING6_OVER_M) < 0.05 && (over.s - before.s) * S_M < 0.01, `a win draws to a hold ${((over.s - short.s) * S_M).toFixed(1)} m over the line`);
/** A box line as the stored result would show it: its own words, every figure in them stored. */
const said = (line: string | null, run: StoredRun): string => (line && figuresStored(line, run) ? line : `not shown (${line})`);
const lineOf = (s: RacingState): string => {
  const parts = racingStdParts(s)!, run = { puzzle: {}, score: 1, msRemaining: 0, extra: { reveal: { lines: stdLines(parts, stdSum(parts)) } }, parts: [], line: parts[0]!.detail } as unknown as StoredRun;
  return said(racingBoxLine(run), run);
};
ok(ends.every((s) => /^Both laps · \d+\.\d s$/.test(lineOf(s))), `the win's line from the stored result: ${lineOf(ends[0]!)}`);
ok(lineOf(short) === "Time ran out on lap two" && lineOf({ ...short, s: Math.floor(short.s / 2) }) === "Time ran out on lap one", "the losses' line names the lap the clock ran out on");
console.log(failures ? `racing-looks-check: FAIL (${failures})` : "racing-looks-check: all PASS");
process.exit(failures ? 1 : 0);
