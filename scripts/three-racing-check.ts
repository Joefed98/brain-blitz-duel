/**
 * three-racing-check (the Sports redesign, Dec 2026; no browser): Apex's 3D view and its steering schemes against the
 * rules they must keep. Display and input mapping only: no racingRev stamp.
 *
 *  1. The circuit: the 3D road is the sim's own track. Every ribbon vertex the view builds (the road, the kerb band and
 *     the tyre wall's face) lies at exactly the sim's lateral lane (road / kerb / wall, each level's own) from the
 *     centre line integrated from the sim's curvature, on every circuit at every level, over both laps.
 *  2. The bounds rule (CLAUDE.md rule 3): through the chase camera on a 375×615 and a 390×792 play area (the fill under
 *     the header at 375×667 and 390×844), at positions along both laps on every circuit and level with the car on the
 *     centre line and at both kerbs and both walls, (a) the road's edges, the kerbs' outer edges and the walls' faces are
 *     drawn within 2 px of the sim's lanes projected the same way, and (b) the car's drawn outline (its footprint, at
 *     every drawn yaw up to CAR_YAW_MAX and the wheels turned up to WHEEL_STEER_MAX) reaches exactly the sim's collision
 *     half-width each side: its widest points project within 2 px of the collision edge's.
 *  3. Observe only (rule 1): recorded runs (the oracle driver on every circuit at every level, and a slow driver whose
 *     run times out) replay through the server with the real 3D view drawing (a host with no renderer) every third
 *     state and then four seconds of its finish: the state is byte-identical before and after every draw, and the
 *     score, final tick, checkpoints, flag and state equal replayRacingRun's.
 *  4. The steering schemes (racingSteer.ts): tilt (every lean from −180° to 180°, braking or not) and the two-thumb zones
 *     (every hold of up to three fingers over 375- and 390-px boxes, off-screen and non-finite x included) send only the
 *     stick's own event (RACING_INPUT_STICK, steps of 5), every one inside RACING_INPUT_RANGES (checkInputEvents
 *     repairs nothing); a log built from them replays on the server exactly as the sim ran it.
 *  5. The switch and loading: THREE_ENGINE_GAMES stays empty; Apex's view is a dynamic import in gate.ts; the layout,
 *     the HUD painter, the schemes and the stage never import three.js; the stage asks for the view only on racingRev 5
 *     and the view supports only racingRev 5; the faint racing line is on Easy only.
 *
 *   bun scripts/three-racing-check.ts
 */
import { readFileSync } from "node:fs";
import { createCanvas } from "@napi-rs/canvas";
import { THREE_ENGINE_GAMES } from "../src/config/threeConfig";
import {
  RACING_CAR_HALF,
  RACING_CHECKPOINT_INTERVAL,
  RACING_CHECKPOINT_KEYS,
  RACING_INPUT_RANGES,
  RACING_INPUT_STICK,
  RACING_LAP_SEGS,
  RACING_LAPS,
  RACING_REV_5,
  RACING_SEG,
  racingCheckpoint,
  racingGameFor,
  racingTrackOf,
  type RacingCheckpoint,
  type RacingLevelSettings,
  type RacingState,
} from "../src/lib/arcade/racing";
import { checkInputEvents, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { tiltPayload, thumbsPayload } from "../src/lib/arcade/racingSteer";
import { makeArcadeRun } from "../src/lib/duel/arcadeRun";
import { replayRacingRun } from "../src/lib/duel/racing";
import { RACING_DEAL_V5_EASY } from "../src/lib/duel/racingDealV5Easy.server";
import { gameLevelSettings } from "../src/lib/levels/gameLevels";
import { THREE_VIEWS } from "../src/lib/three/gate";
import { project, type CameraMatrices, type Vec3 } from "../src/lib/three/projection";
import {
  CAR_FOOTPRINT,
  CAR_HALF_M,
  CAR_YAW_MAX,
  CHUNK,
  HIDE_GAP_NODES,
  HIDE_NEAR_M,
  LAT_M,
  NODES_BEFORE,
  NODE_LAST,
  OUTFIELD_M,
  SEG_M,
  WHEEL_STEER_MAX,
  carFit,
  chasePose,
  frontTyreCorners,
  headingAt,
  outfieldReach,
  pointAt,
  racingCamera,
  racingLanes,
  racingChunksShown,
  racingPath,
  ribbon,
  wallRibbon,
} from "../src/lib/three/games/racing3dLayout";
import { racingDrive, ORACLE_TUNING } from "./racing-oracle";
import { racingSubmission } from "./racing-deal";

let failures = 0;
const fail = (msg: string) => {
  failures++;
  console.log(`FAIL ${msg}`);
};
const pass = (msg: string) => console.log(`PASS ${msg}`);

type LevelName = "easy" | "normal" | "hard" | "expert";
const LEVELS: LevelName[] = ["easy", "normal", "hard", "expert"];
const lvOf = (level: LevelName) => (level === "normal" ? null : gameLevelSettings<RacingLevelSettings>("racing", level));
// One seed of each circuit (racingCircuitOf = seed mod 3) from the dealt list.
const SEEDS: number[] = [];
for (const seed of RACING_DEAL_V5_EASY) if (SEEDS.length < 3 && !SEEDS.some((s) => s % 3 === seed % 3)) SEEDS.push(seed);
const stateOf = (seed: number, level: LevelName) => racingGameFor(RACING_REV_5, lvOf(level)).init(seed);

// ------------------------------------------------------------------------------------------------- 1. the circuit
{
  let worst = 0;
  let verts = 0;
  for (const seed of SEEDS)
    for (const level of LEVELS) {
      const st = stateOf(seed, level);
      const path = racingPath(racingTrackOf(st));
      const lanes = racingLanes(st.lv);
      for (let i0 = 0; i0 < RACING_LAP_SEGS * RACING_LAPS; i0 += 48) {
        const i1 = i0 + 48;
        const checks: [ReturnType<typeof ribbon>, (i: number) => number, (i: number) => number][] = [
          [ribbon(path, i0, i1, () => lanes.road, () => -lanes.road, 0, 1), () => lanes.road, () => -lanes.road],
          [ribbon(path, i0, i1, () => lanes.road, () => lanes.kerb, 0, 1), () => lanes.road, () => lanes.kerb],
          [ribbon(path, i0, i1, () => -lanes.road, () => -lanes.kerb, 0, 1), () => -lanes.road, () => -lanes.kerb],
        ];
        for (const [r, a, b] of checks)
          for (let i = i0; i <= i1; i++) {
            const k = (i - i0) * 2;
            for (const [j, lat] of [[k, a(i)], [k + 1, b(i)]] as const) {
              const want = pointAt(path, i * RACING_SEG, lat);
              const got = [r.pos[j * 3]! + r.origin[0], r.pos[j * 3 + 1]! + r.origin[1], r.pos[j * 3 + 2]! + r.origin[2]];
              worst = Math.max(worst, Math.hypot(got[0]! - want[0], got[2]! - want[2]));
              verts++;
            }
          }
        // The wall's face (its first two rows of vertices: the foot and the top of the face, at the lane).
        for (const side of [1, -1] as const) {
          const w = wallRibbon(path, i0, i1, side, lanes.wall);
          for (let i = i0; i <= i1; i++) {
            const want = pointAt(path, i * RACING_SEG, side * lanes.wall);
            let best = Infinity;
            for (let j = 0; j < w.pos.length / 3; j++)
              best = Math.min(best, Math.hypot(w.pos[j * 3]! + w.origin[0] - want[0], w.pos[j * 3 + 2]! + w.origin[2] - want[2]));
            worst = Math.max(worst, best);
            verts++;
          }
        }
      }
    }
  if (worst < 1e-3) pass(`circuit: ${verts.toLocaleString("en-GB")} road, kerb and wall vertices on ${SEEDS.length} circuits × ${LEVELS.length} levels × ${RACING_LAPS} laps lie on the sim's lanes (worst ${(worst * 1000).toFixed(3)} mm)`);
  else fail(`circuit: a ribbon vertex is ${(worst * 1000).toFixed(1)} mm off the sim's lane`);
}

// ------------------------------------------------------------------------------------------------- 1b. the ground
// The grass beyond the walls is drawn at its own road's height, so it must never lie over another part of the circuit
// (a hairpin's inside, lap 2 passing lap 1) or fold back over its own road: it would hide that road and the car on it.
// Every outfield edge vertex is checked against every centre-line node by brute force (not the view's grid).
{
  let edges = 0;
  let quads = 0;
  let worstClear = Infinity;
  let folds = 0;
  let full = 0;
  let none = 0;
  const bad: string[] = [];
  for (const seed of SEEDS)
    for (const level of LEVELS) {
      const st = stateOf(seed, level);
      const path = racingPath(racingTrackOf(st));
      const lanes = racingLanes(st.lv);
      const wallBack = lanes.wall + 0.45 / LAT_M;
      const wallM = lanes.wall * LAT_M;
      const n = path.px.length;
      for (const side of [1, -1] as const) {
        let prevA: number[] | null = null;
        let prevB: number[] | null = null;
        for (let i = -NODES_BEFORE; i <= NODE_LAST; i++) {
          const r = outfieldReach(path, i, side, wallBack);
          if (r * LAT_M >= OUTFIELD_M - 1e-9) full++;
          const A = pointAt(path, i * RACING_SEG, side * wallBack);
          const B = pointAt(path, i * RACING_SEG, side * r);
          // No ground at all here (another part of the circuit runs within reach of this wall): nothing drawn to check.
          if (r <= wallBack) {
            none++;
            prevA = A;
            prevB = B;
            continue;
          }
          let clear = Infinity;
          for (let k = 0; k < n; k++) {
            const j = k - NODES_BEFORE;
            if (Math.abs(j - i) <= 6) continue;
            const d = Math.hypot(path.px[k]! - B[0], path.pz[k]! - B[2]);
            if (d < clear) clear = d;
          }
          worstClear = Math.min(worstClear, clear - wallM);
          if (clear < wallM && bad.length < 5) bad.push(`seed ${seed} ${level} node ${i} side ${side}: the ground's edge is ${clear.toFixed(1)} m from another part's centre (its wall is ${wallM.toFixed(1)} m out)`);
          edges++;
          // The quad from the last node: both triangles wound the same way as the road's own quad on this side.
          if (prevA && prevB) {
            const area = (p: number[], q: number[], t: number[]) => (q[0]! - p[0]!) * (t[2]! - p[2]!) - (q[2]! - p[2]!) * (t[0]! - p[0]!);
            const road = area(pointAt(path, (i - 1) * RACING_SEG, 0), pointAt(path, i * RACING_SEG, 0), prevA);
            const t1 = area(prevA, A, prevB);
            const t2 = area(prevB, A, B);
            if ((t1 !== 0 && Math.sign(t1) !== Math.sign(road)) || (t2 !== 0 && Math.sign(t2) !== Math.sign(road))) {
              folds++;
              if (bad.length < 5) bad.push(`seed ${seed} ${level} node ${i} side ${side}: the ground's quad folds over`);
            }
            quads++;
          }
          prevA = A;
          prevB = B;
        }
      }
    }
  if (bad.length) for (const b of bad) fail(`ground: ${b}`);
  else
    pass(
      `ground: ${edges.toLocaleString("en-GB")} outfield edges (${SEEDS.length} circuits × ${LEVELS.length} levels, both sides, ${Math.round((full / edges) * 100)} % reaching the full ${OUTFIELD_M} m; ${none.toLocaleString("en-GB")} more drawn without ground, another road being that close) stay outside every other part of the circuit's walls (closest ${worstClear.toFixed(1)} m beyond one), and none of ${quads.toLocaleString("en-GB")} quads folds over its road`,
    );
  void folds;
}

// ------------------------------------------------------------------------------------------------- 1c. crossings
// The circuit laid out flat from the sim's curvature crosses itself (a loop's exit over the start straight, lap 2 over
// lap 1). Near the car only its own stretch of road is drawn: another part's walls across the road, or its road over
// the car, would show something there that does not collide.
{
  let positions = 0;
  let hiddenAt = 0;
  let crossings = 0;
  const bad: string[] = [];
  for (const seed of SEEDS) {
    const st = stateOf(seed, "normal");
    const path = racingPath(racingTrackOf(st));
    const wallM = racingLanes(st.lv).wall * LAT_M;
    for (let node = 0; node < RACING_LAP_SEGS * RACING_LAPS; node++) {
      const s = node * RACING_SEG;
      const car = pointAt(path, s, 0);
      const { want, hidden } = racingChunksShown(path, s);
      if (hidden.length) hiddenAt++;
      let crossed = false;
      for (const c of want) {
        const drawn = !hidden.includes(c);
        for (let i = Math.max(-NODES_BEFORE, c * CHUNK); i <= Math.min(NODE_LAST, (c + 1) * CHUNK); i++) {
          if (Math.abs(i - node) <= HIDE_GAP_NODES + CHUNK) continue;
          const k = i + NODES_BEFORE;
          const d = Math.hypot(path.px[k]! - car[0], path.pz[k]! - car[2]);
          if (d < 2 * wallM) crossed = true;
          if (drawn && d < HIDE_NEAR_M && bad.length < 5) bad.push(`seed ${seed} car at segment ${node}: segment ${i} (another part) is drawn ${d.toFixed(1)} m from the car`);
        }
      }
      if (crossed) crossings++;
      positions++;
    }
  }
  if (bad.length) for (const b of bad) fail(`crossings: ${b}`);
  else
    pass(
      `crossings: at all ${positions.toLocaleString("en-GB")} car positions (${SEEDS.length} circuits, both laps) no other part of the circuit is drawn within ${HIDE_NEAR_M} m of the car (another part's road ran within its walls at ${crossings.toLocaleString("en-GB")} of them; parts were hidden at ${hiddenAt.toLocaleString("en-GB")})`,
    );
}

// ------------------------------------------------------------------------------------------------- 2. the bounds rule
{
  const sizes = [[375, 615], [390, 792]] as const;
  let worstLane = 0;
  let worstCar = 0;
  let worstFit = 0;
  let samples = 0;
  // The fit itself: at every drawn yaw the outline (the footprint, the front tyres turned either way) spans exactly ±CAR_HALF_M.
  for (let k = -20; k <= 20; k++) {
    const yaw = (k / 20) * CAR_YAW_MAX;
    const f = carFit(yaw);
    let r = -Infinity;
    let l = -Infinity;
    for (const steer of [-WHEEL_STEER_MAX, 0, WHEEL_STEER_MAX])
      for (const [x, z] of [...CAR_FOOTPRINT, ...frontTyreCorners(steer)]) {
        const lat = f.k * x * Math.cos(yaw) + z * Math.sin(yaw) + f.shift;
        r = Math.max(r, lat);
        l = Math.max(l, -lat);
      }
    worstFit = Math.max(worstFit, r - CAR_HALF_M, l - CAR_HALF_M);
    // Exactly at the edge with the wheels straight (the fit reaches it; turned wheels stay inside).
    if (Math.abs(Math.max(r, l) - CAR_HALF_M) > 1e-3 && r <= CAR_HALF_M) worstFit = Math.max(worstFit, CAR_HALF_M - Math.max(r, l));
  }
  for (const seed of SEEDS)
    for (const level of LEVELS) {
      const st = stateOf(seed, level);
      const path = racingPath(racingTrackOf(st));
      const lanes = racingLanes(st.lv);
      for (let n = 0; n < 60; n++) {
        const s = Math.floor(((n + 0.5) / 60) * RACING_LAP_SEGS * RACING_LAPS) * RACING_SEG + 1234;
        for (const x of [0, lanes.kerb - RACING_CAR_HALF, -(lanes.kerb - RACING_CAR_HALF), lanes.wall - RACING_CAR_HALF, -(lanes.wall - RACING_CAR_HALF)]) {
          for (const [w, h] of sizes) {
            const cam: CameraMatrices = racingCamera(chasePose(path, s, x, w, h), w, h);
            const on = (p: Vec3) => {
              const q = project(cam, p);
              return q.depth > -1 && q.depth < 1 && q.x > -w && q.x < 2 * w && q.y > 0 && q.y < h ? q : null;
            };
            // (a) the lanes 6 to 40 m ahead: the ribbons' vertices are the sim's lanes (part 1), so their projected
            // place is the lane's; measured here through the camera on the drawn mesh's vertex positions.
            for (const ahead of [6, 12, 20, 40]) {
              const sa = s + Math.round(ahead / SEG_M) * RACING_SEG;
              for (const lat of [lanes.road, -lanes.road, lanes.kerb, -lanes.kerb, lanes.wall, -lanes.wall]) {
                const i = Math.round(sa / RACING_SEG);
                const r = ribbon(path, i, i + 1, () => lat, () => 0, 0, 1);
                const drawn = on([r.pos[0]! + r.origin[0], r.pos[1]! + r.origin[1], r.pos[2]! + r.origin[2]]);
                const sim = on(pointAt(path, i * RACING_SEG, lat));
                if (drawn && sim) worstLane = Math.max(worstLane, Math.hypot(drawn.x - sim.x, drawn.y - sim.y));
              }
            }
            // (b) the car at its widest drawn yaw: its outline's widest points against the collision edge.
            for (const yaw of [-CAR_YAW_MAX, 0, CAR_YAW_MAX]) {
              const f = carFit(yaw);
              const h0 = headingAt(path, s);
              for (const side of [1, -1]) {
                let best: [number, number] | null = null;
                for (const steer of [-WHEEL_STEER_MAX, 0, WHEEL_STEER_MAX])
                  for (const [px, pz] of [...CAR_FOOTPRINT, ...frontTyreCorners(steer)]) {
                    const lat = f.k * px * Math.cos(yaw) + pz * Math.sin(yaw) + f.shift;
                    const along = -f.k * px * Math.sin(yaw) + pz * Math.cos(yaw);
                    if (!best || side * lat > side * best[0]) best = [lat, along];
                  }
                const [lat, along] = best!;
                const sAt = s + (along / SEG_M) * RACING_SEG;
                const drawn = on(pointAt(path, sAt, x + lat / LAT_M));
                const edge = on(pointAt(path, sAt, x + side * RACING_CAR_HALF));
                void h0;
                if (drawn && edge) worstCar = Math.max(worstCar, Math.hypot(drawn.x - edge.x, drawn.y - edge.y));
              }
            }
            samples++;
          }
        }
      }
    }
  if (worstFit <= 1e-3) pass(`bounds: the car's drawn outline spans exactly the sim's ±${CAR_HALF_M} m at every yaw up to ${CAR_YAW_MAX} rad (front wheels turned up to ${WHEEL_STEER_MAX} rad stay inside; worst ${(worstFit * 1000).toFixed(2)} mm)`);
  else fail(`bounds: the car's drawn outline is ${(worstFit * 1000).toFixed(1)} mm off its collision width`);
  if (worstLane <= 2) pass(`bounds: road edges, kerbs and walls within 2 px of the sim's lanes through the chase camera at 375×615 and 390×792 (${samples.toLocaleString("en-GB")} camera poses, worst ${worstLane.toFixed(3)} px)`);
  else fail(`bounds: a lane is drawn ${worstLane.toFixed(2)} px from the sim's`);
  if (worstCar <= 2) pass(`bounds: the car's widest drawn points within 2 px of its collision edges on every pose (worst ${worstCar.toFixed(3)} px)`);
  else fail(`bounds: the car is drawn ${worstCar.toFixed(2)} px from its collision edge`);
}

// ------------------------------------------------------------------------------------------------- 3. observe only
// A minimal document for the view's canvas textures (napi canvas) and its texture loader (an image that never loads).
(globalThis as unknown as { document: unknown }).document = {
  createElement: (tag: string) => (tag === "canvas" ? createCanvas(4, 4) : { style: {} }),
  createElementNS: () => ({ style: {}, addEventListener() {}, removeEventListener() {}, set src(_: string) {} }),
};
const { racingViewOn, racing3dSupports } = await import("../src/lib/three/games/racing3d");
const { PerspectiveCamera, Scene } = await import("three");
const { applyToThreeCamera } = await import("../src/lib/three/host");
type Host = Parameters<typeof racingViewOn>[0];
function fakeHost(): Host {
  const scene = new Scene();
  const camera = new PerspectiveCamera();
  return {
    renderer: null as never,
    scene,
    camera,
    lost: false,
    software: false,
    setCamera: (c: CameraMatrices) => applyToThreeCamera(camera, c),
    render: () => undefined,
    dispose: () => undefined,
  } as Host;
}
{
  let runs = 0;
  let draws = 0;
  let finished = 0;
  let timedOut = 0;
  const bad: string[] = [];
  const easyLine: Record<string, boolean> = {};
  for (const level of LEVELS)
    for (const seed of SEEDS)
      for (const driver of ["oracle", "slow"] as const) {
        if (driver === "slow" && seed !== SEEDS[0]) continue;
        const lv = lvOf(level);
        const tune = driver === "oracle" ? ORACLE_TUNING : { ...ORACLE_TUNING, share: 0.5, brakeShare: 0.5 };
        const events = racingDrive(seed, tune, 1, RACING_REV_5, lv).events;
        const raw = racingSubmission(seed, events, RACING_REV_5, lv);
        const run = makeArcadeRun<RacingState, RacingCheckpoint>({ tag: "racing", game: racingGameFor(RACING_REV_5, lv), checkpoint: racingCheckpoint, keys: RACING_CHECKPOINT_KEYS, interval: RACING_CHECKPOINT_INTERVAL, emptyIsZero: true });
        let view: ReturnType<typeof racingViewOn> | null = null;
        let now = 0;
        let ticks = 0;
        let last: RacingState | null = null;
        const observed = run.replay(seed, raw, (state) => {
          if (!view) {
            view = racingViewOn(fakeHost(), null, state);
            easyLine[level] = (view as unknown as { opts: { easy: boolean } }).opts.easy;
          }
          last = state;
          if (++ticks % 3 !== 0) return;
          const before = JSON.stringify(state);
          now += 50;
          view.draw(state, { width: 390, height: 727 }, 2, now);
          draws++;
          if (JSON.stringify(state) !== before && bad.length < 5) bad.push(`seed ${seed} ${level}: the view changed the state at tick ${state.tick}`);
        });
        // The finish plays after the end: four seconds of frames on the ended state.
        if (view && last) {
          const end: RacingState = last;
          const before = JSON.stringify(end);
          for (let t = 0; t < 4000; t += 100) {
            (view as ReturnType<typeof racingViewOn>).draw(end, { width: 390, height: 727 }, 2, now + t);
            draws++;
          }
          if (JSON.stringify(end) !== before && bad.length < 5) bad.push(`seed ${seed} ${level}: the finish changed the ended state`);
          (view as ReturnType<typeof racingViewOn>).dispose();
        }
        const server = replayRacingRun(seed, raw, RACING_REV_5, lv ?? undefined);
        runs++;
        if (server.finished) finished++;
        else timedOut++;
        const same =
          observed.score === server.score &&
          observed.state.tick === server.state.tick &&
          !!observed.flagged === !!server.flagged &&
          JSON.stringify(observed.checkpoints) === JSON.stringify(server.checkpoints) &&
          JSON.stringify(observed.state) === JSON.stringify(server.state);
        if (!same && bad.length < 5) bad.push(`seed ${seed} ${level} ${driver}: ${observed.score} at tick ${observed.state.tick} with the view, ${server.score} at tick ${server.state.tick} on the server`);
      }
  if (bad.length) for (const b of bad) fail(`observe only: ${b}`);
  else pass(`observe only: ${runs} recorded runs (${finished} finished, ${timedOut} timed out; every circuit at every level) replay with the 3D view drawing ${draws.toLocaleString("en-GB")} frames (the race and 4 s of each finish): no state changed, and every score, final tick, checkpoint, flag and state equals replayRacingRun's`);
  if (timedOut > 0 && finished > 0) pass("observe only: both finishes were drawn (a chequered flag and a time-out)");
  else fail(`observe only: the runs did not cover both finishes (${finished} finished, ${timedOut} timed out)`);
  if (easyLine["easy"] === true && LEVELS.filter((l) => l !== "easy").every((l) => easyLine[l] === false)) pass("racing line: drawn on Easy only (never Normal, Hard or Expert)");
  else fail(`racing line: shown on ${JSON.stringify(easyLine)}`);
}

// ------------------------------------------------------------------------------------------------- 4. the steering schemes
{
  const payloads: { a: number; b: number; c: number; k: number }[] = [];
  for (let g = -180; g <= 180; g += 0.25) for (const braking of [false, true]) payloads.push(tiltPayload(g, braking));
  for (const g of [NaN, Infinity, -Infinity]) payloads.push(tiltPayload(g, false));
  const xs = (w: number) => [-50, -1, 0, 1, w * 0.1, w * 0.25, w / 2 - 1, w / 2, w / 2 + 1, w * 0.75, w * 0.9, w - 1, w, w + 40, NaN];
  for (const w of [375, 390, 0]) {
    const pts = xs(w || 390);
    payloads.push(thumbsPayload([], w));
    for (const a of pts) {
      payloads.push(thumbsPayload([a], w));
      for (const b of pts) {
        payloads.push(thumbsPayload([a, b], w));
        for (const c of [pts[3]!, pts[10]!]) payloads.push(thumbsPayload([a, b, c], w));
      }
    }
  }
  const events: ArcadeInputEvent[] = payloads.map((p, i) => ({ t: i + 1, k: p.k, a: p.a, b: p.b, c: p.c, d: 0 }) as ArcadeInputEvent);
  const kinds = new Set(payloads.map((p) => p.k));
  const steps = payloads.every((p) => p.a % 5 === 0 && p.b % 5 === 0 && p.c === 0 && Number.isInteger(p.a) && Number.isInteger(p.b));
  let repaired = 0;
  for (let i = 0; i < events.length; i += 1000) {
    const chunk = events.slice(i, i + 1000).map((e, j) => ({ ...e, t: j + 1 }));
    const res = checkInputEvents(chunk, 5730, RACING_INPUT_RANGES);
    if (!res.ok) repaired++;
  }
  if (kinds.size === 1 && kinds.has(RACING_INPUT_STICK) && steps && repaired === 0)
    pass(`schemes: ${payloads.length.toLocaleString("en-GB")} tilt and two-thumb payloads are all the stick's event (k ${RACING_INPUT_STICK}, steps of 5) inside RACING_INPUT_RANGES (checkInputEvents repairs none)`);
  else fail(`schemes: kinds ${[...kinds].join(",")}, steps ${steps}, ${repaired} chunks repaired`);
  // A log the schemes would record (a lean that sweeps, brakes held now and then, then the two-thumb zones), one event a
  // tick where the payload changes, as the stage records it: the server's replay equals the sim stepping that log.
  const seed = SEEDS[0]!;
  const game = racingGameFor(RACING_REV_5, null);
  let st = game.init(seed);
  const log: ArcadeInputEvent[] = [];
  let lastKey = "";
  while (!game.isOver(st) && st.tick < game.runTicks) {
    const t = st.tick + 1;
    const p = t < 3000 ? tiltPayload(Math.sin(t / 90) * 40, t % 400 > 360) : thumbsPayload(t % 300 < 100 ? [40] : t % 300 < 200 ? [350] : t % 300 < 230 ? [40, 350] : [], 390);
    const key = `${p.a},${p.b}`;
    let ev: ArcadeInputEvent | null = null;
    if (key !== lastKey) {
      ev = { t, k: p.k, a: p.a, b: p.b, c: 0, d: 0 } as ArcadeInputEvent;
      log.push(ev);
      lastKey = key;
    }
    st = game.step(st, ev);
  }
  const server = replayRacingRun(seed, racingSubmission(seed, log, RACING_REV_5, null), RACING_REV_5);
  if (!server.flagged && JSON.stringify(server.state) === JSON.stringify(st)) pass(`schemes: a ${log.length}-event tilt and two-thumb log replays on the server exactly as the sim ran it (score ${server.score}, tick ${server.state.tick})`);
  else fail(`schemes: the scheme log replays differently (server tick ${server.state.tick}, flagged ${!!server.flagged})`);
}

// ------------------------------------------------------------------------------------------------- 5. the switch and loading
{
  if (THREE_ENGINE_GAMES.length === 0) pass("switch: THREE_ENGINE_GAMES is empty (Apex draws in 2D unless a device turns its 3D on)");
  else fail(`switch: THREE_ENGINE_GAMES is ${JSON.stringify(THREE_ENGINE_GAMES)}`);
  if ("racing" in THREE_VIEWS && /racing: \(\) => import\("@\/lib\/three\/games\/racing3d"\)/.test(readFileSync("src/lib/three/gate.ts", "utf8"))) pass("loading: Apex's view (with three.js) is a dynamic import from gate.ts");
  else fail("loading: gate.ts does not load Apex's view with a dynamic import");
  const light = ["src/lib/three/games/racing3dLayout.ts", "src/lib/arcade/racing3dHud.renderer.ts", "src/lib/arcade/racingSteer.ts", "src/puzzles/racingSteerLayer.tsx", "src/puzzles/racing.tsx", "src/components/puzzles/ArcadeCanvasStage.tsx", "src/components/duel/GameMenu.tsx"];
  const heavy = light.filter((f) => /from\s+["']three(\/[^"']*)?["']/.test(readFileSync(f, "utf8")) || /import\(["']three/.test(readFileSync(f, "utf8")));
  if (heavy.length) fail(`loading: ${heavy.join(", ")} import three.js`);
  else pass(`loading: the light modules (${light.length}) never import three.js`);
  const stage = readFileSync("src/puzzles/racing.tsx", "utf8");
  if (/view3d=\{data\?\.racingRev === RACING_REV_5 \? "racing" : undefined\}/.test(stage)) pass("switch: the Apex stage asks for its 3D view on today's stamp (racingRev 5) only");
  else fail("switch: the Apex stage's view3d is not gated on racingRev 5");
  const revs = [1, 2, 3, 4, 5, 6].filter((rev) => racing3dSupports({ rev }));
  if (revs.join() === "5") pass("switch: the view supports racingRev 5 only");
  else fail(`switch: the view supports racingRev ${revs.join(", ")}`);
}

console.log(failures ? `\nthree-racing-check: ${failures} FAIL` : "\nthree-racing-check: all PASS");
process.exit(failures ? 1 : 0);
