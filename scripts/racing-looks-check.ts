/**
 * racing-looks-check (looks build, 24 Dec 2026; no browser): Apex's signed look on racingRev 6
 * (src/lib/three/games/racing6Layout.ts, racing6View.ts; src/lib/arcade/racing6End.ts) against the rules it must keep.
 *
 *  1. The bounds rule (CLAUDE.md rule 3), on the oracle's runs over all three circuits: through the signed camera the car's
 *     drawn edges sit within 2 px of the sim's own collision edges at 375x615 and 390x792, however it is turned.
 *  2. The signed camera: the horizon lies in the top quarter of the play area on the level.
 *  3. Observe only (rule 1): every pose and end reading leaves the state byte-identical.
 *  4. The end: crossing the line is the win; out of time is the clock, or overtaken when another car was ahead; the finish
 *     lengths are 2.5 to 4 seconds; the car never rolls backwards in a finish and stands still at the end of a loss.
 *
 *   bun scripts/racing-looks-check.ts
 */
import { RACING_CAR_HALF, RACING_CIRCUITS, RACING_LAP, racingCircuitOf, racingGameFor, racingIsOver, racingLevelOf, racingTrackOf, type RacingState } from "../src/lib/arcade/racing";
import { setRacingGhosts } from "../src/lib/arcade/racing.renderer";
import { racingOutcome } from "../src/lib/arcade/racing6End";
import { RACING_DEAL_V4 } from "../src/lib/duel/racingDealV4.server";
import { ROUND_END_FINISH_MAX_MS, ROUND_END_FINISH_MIN_MS } from "../src/lib/roundEnd/timing";
import { finishLength } from "../src/lib/roundEnd/types";
import { project } from "../src/lib/three/projection";
import { headingAt, LAT_M, pointAt, racingCamera, racingPath } from "../src/lib/three/games/racing3dLayout";
import { CAR6_FOOTPRINT, CAR6_SCALE, CAR6_STEER_MAX, car6Attitude, car6Fit, chase6Pose, end6Pose, frontTyres6 } from "../src/lib/three/games/racing6Layout";
import { racingRoundEnd } from "../src/puzzles/racingBox";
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
let states = 0, moved = 0, worst = 0, where = "", last: RacingState | null = null;
const ends: RacingState[] = [];
for (let c = 0; c < RACING_CIRCUITS.length; c++) {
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
  }
  ends.push((last = s));
}
ok(states > 1200 && worst <= 2, `the car's drawn edges: ${states} states, at most ${worst.toFixed(2)} px off the sim's (${where})`);
ok(moved === 0, `observe only: ${states} states byte-identical after every pose and end reading`);
for (const [w, tall] of SIZES) {
  const path = racingPath(racingTrackOf(last!)), pose = chase6Pose(path, RACING_LAP * 0.5, 0, w, tall), cam = racingCamera(pose, w, tall);
  const f = [pose.target[0] - pose.eye[0], 0, pose.target[2] - pose.eye[2]], L = Math.hypot(f[0]!, f[2]!), far = project(cam, [pose.eye[0] + (f[0]! / L) * 1500, pose.eye[1], pose.eye[2] + (f[2]! / L) * 1500]);
  ok(far.y > 0 && far.y <= tall * 0.27, `the horizon at ${w}x${tall}: ${((far.y / tall) * 100).toFixed(1)}% down the play area`);
}

ok(ends.every((s) => s.finishTick > 0 && racingOutcome(s).result === "win"), "crossing the line is the win on every circuit");
const short = { ...last!, finishTick: 0, s: Math.floor(last!.s / 2) } as RacingState;
const cause = () => {
  const o = racingOutcome(short);
  return o.result === "loss" ? o.cause : "win";
};
setRacingGhosts(null);
ok(cause() === "clock", `out of time alone reads as ${cause()}`);
setRacingGhosts([{ name: "A", colour: "white", s: short.s - 5000, x: 0 }]);
ok(cause() === "clock", `out of time with a car behind reads as ${cause()}`);
setRacingGhosts([{ name: "A", colour: "white", s: short.s + 5000, x: 0 }]);
ok(cause() === "overtaken", `out of time with a car ahead reads as ${cause()}`);
setRacingGhosts(null);
const ms = [{ result: "win" } as const, ...["clock", "overtaken"].map((k) => ({ result: "loss", cause: k }) as const)].map((o) => finishLength(racingRoundEnd.finishMs, o));
ok(ms.every((x) => x >= ROUND_END_FINISH_MIN_MS && x <= ROUND_END_FINISH_MAX_MS), `finish lengths ${ms.join(", ")} ms`);
let forward = true;
for (const win of [true, false]) for (let t = 0, was = short.s; t < 3.4; t += 0.05) {
  const e = end6Pose(short, win, t);
  if (e.s < was - 1) forward = false;
  was = e.s;
}
ok(forward && end6Pose(short, false, 3).speed === 0, "the finishes only roll forward, and a loss ends at a stand");
console.log(failures ? `racing-looks-check: FAIL (${failures})` : "racing-looks-check: all PASS");
process.exit(failures ? 1 : 0);
