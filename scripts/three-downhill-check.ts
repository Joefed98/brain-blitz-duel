/**
 * three-downhill-check (Dec 2026; no browser): Downhill's 3D view (src/lib/three/games/downhill3d.ts) against the rules.
 *
 *  1. Projection: the engine's own projection (projection.ts `project`, what the HUD's words and the beyond-the-world
 *     strip use) lands where three.js puts the same point through the same camera, to 1e-6 of the screen.
 *  2. The bounds rule (CLAUDE.md rule 3) through the chase camera: on 30 Normal deals and 10 deals at each level, with the
 *     camera where play puts it (standing, tucked and in a push's pulse) at many places down each course, on a 375 × 692
 *     and a 390 × 720 world (the 375- and 390-wide phones), every gate side (its two poles and its panel, the sim's solid
 *     span) is drawn within 2 CSS px of its collision bound projected the same way, edge for edge; every gold flag is
 *     drawn with its pickup's glow on the snow as wide as the disc across its centre to 2 px, and nowhere outside its
 *     bound by more than 2 px; Captain Joulz upright
 *     (standing and tucked) is drawn no wider than his disc by more than 2 px, his skis apart. His skis' length and his
 *     lean in a carve reach past his disc: measured and printed, the 2D view's own overhang (no assertion).
 *     The props the meshes use (the .glb's pole, pennant: DOWNHILL_3D_BOUNDS) have exactly the unit bounds of the
 *     fallback shapes measured here.
 *  3. Observe only (rule 1): the oracle's proved runs (3 Normal deals and one at each other level) replay through the
 *     server with the real 3D view drawing states (on a host with no renderer): every state is byte-identical before
 *     and after each draw, and the score, final tick and flag equal replayDownhillRun's.
 *  4. The switch: Downhill has a view in THREE_VIEWS, and three.js is imported by none of the light modules (the layout
 *     and the HUD).
 *  5. downhillRev 3 and 4's camera (the signed drawing, sports direction-fix/downhill, 23 Dec 2026), at every metre of 12
 *     dealt courses a level, in the 2D view and the 3D one (standing, tucked, in a push): the snow line ahead sits in the
 *     top quarter of the world, below the HUD's strip; the skier's boots stand in the lower part, always on screen; the
 *     next 20 to 60 m of snow lie between the two; the tip never turns fast; and its gates keep to the bounds rule.
 *
 *   bun scripts/three-downhill-check.ts
 */
import { readFileSync } from "node:fs";
import { Mesh, PerspectiveCamera, PlaneGeometry, Scene, Vector3, type Object3D } from "three";
import { downhillGameFor, downhillPlan, downhillPlanV3, downhillPlanV4, downhillPoles, DOWNHILL_LEVELS_V3, DOWNHILL_LEVELS_V4, DOWNHILL_REV, DOWNHILL_REV_V3, DOWNHILL_REV_V4, DH_CHECKPOINT_INTERVAL, DH_START_X, DOWNHILL_LEVELS, type DownhillState } from "../src/lib/arcade/downhill";
import { replayDownhillRun } from "../src/lib/duel/downhill";
import { dv3Skyline, dvHill, DV3_CAM, DV3_HORIZON_MAX, DV_FLAT, DV_H, DV_HUD_H, downhillCam, type DvHill } from "../src/lib/arcade/downhillView";
import { project as project2 } from "../src/lib/arcade/chaseCam";
import { DOWNHILL3_DEAL } from "../src/lib/duel/downhillDealV3.server";
import { DOWNHILL4_DEAL } from "../src/lib/duel/downhillDealV4.server";
import { DOWNHILL5_DEAL } from "../src/lib/duel/downhillDealV5.server";
import { DOWNHILL6_DEAL } from "../src/lib/duel/downhillDealV6.server";
import { DOWNHILL_DEALS } from "../src/lib/duel/downhillDeal.server";
import { THREE_VIEWS } from "../src/lib/three/gate";
import { applyToThreeCamera, type ThreeHost } from "../src/lib/three/host";
import { cameraMatrices, project, type CameraMatrices } from "../src/lib/three/projection";
import { DOWNHILL_3D_BOUNDS } from "../src/lib/three/games/downhill3d.data";
import { downhillViewFor } from "../src/lib/three/games/downhill3d";
import { DH3D, dh3dGateSide, dh3dGoldPiece, dh3dP, dh3dPlayPose, dh3dS, dh3dWidths, dh3dX, type Dh3dPiece } from "../src/lib/three/games/downhill3dLayout";
import { MountainWorld } from "../src/lib/three/games/downhillMtnWorld";
import { buildCaptain, buildMountain, poseMix } from "../src/lib/three/games/downhill3dWorld";
import type { Level } from "../src/lib/levels/levels";
import { downhillEncodeAndReplay, downhillOracleRun } from "./downhill-oracle";

let failures = 0;
const fail = (msg: string) => {
  failures++;
  console.log(`FAIL ${msg}`);
};
const pass = (msg: string) => console.log(`PASS ${msg}`);
/** The world's canvas on the two phones the rule is proved at (the world fitted to the screen's width, 390 × 720). */
const SIZES = [
  { width: 375, height: Math.round((375 * 720) / 390) },
  { width: 390, height: 720 },
] as const;
const TOL = 2;
/** The race's dealt seeds, and its levels as every downhill state carries them. */
const seedsOf = (deal: typeof DOWNHILL5_DEAL) => Object.fromEntries(Object.entries(deal).map(([l, rows]) => [l, rows.map((r) => r[0]!)])) as unknown as Record<Level, number[]>;
const RACE_SEEDS = seedsOf(DOWNHILL5_DEAL), LEVELS_SEEDS = seedsOf(DOWNHILL6_DEAL);
const RACE_LEVELS = Object.fromEntries((Object.keys(RACE_SEEDS) as Level[]).map((l) => [l, downhillGameFor(l, 5).init(RACE_SEEDS[l][0]!).lv])) as unknown as typeof DOWNHILL_LEVELS_V4;
const fakeWorldHost = (scene: Scene) => ({ scene, software: true, renderer: null }) as unknown as ThreeHost;

// ------------------------------------------------------------------------------------------------- 1. projection
{
  const cam = new PerspectiveCamera();
  let worst = 0;
  for (const size of SIZES)
    for (const [x, s, tuck] of [[0, 20, 0], [-4, 120, 1], [5, 300, 0.5]] as const) {
      const c = cameraMatrices(dh3dPlayPose(x, s, 0.1, { tuck, push: 0 }, size.width / size.height), size.width, size.height);
      applyToThreeCamera(cam, c);
      for (let i = 0; i < 40; i++) {
        const p = dh3dP(x - 6 + (i % 8) * 1.7, s + 2 + i * 0.9, (i % 5) * 0.6);
        const a = project(c, p);
        const v = new Vector3(...p).project(cam);
        const bx = ((v.x + 1) / 2) * size.width;
        const by = ((1 - v.y) / 2) * size.height;
        worst = Math.max(worst, Math.abs(a.x - bx), Math.abs(a.y - by));
      }
    }
  if (worst < 1e-6) pass(`projection: the engine's project() matches three.js's camera (worst ${worst.toExponential(1)} px)`);
  else fail(`projection: the engine's project() is ${worst} px from three.js's`);
}

// ------------------------------------------------------------------------------------------------- 2. the bounds rule
type Rect = { x0: number; y0: number; x1: number; y1: number };
const empty = (): Rect => ({ x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });
function grow(r: Rect, p: { x: number; y: number }): void {
  r.x0 = Math.min(r.x0, p.x);
  r.y0 = Math.min(r.y0, p.y);
  r.x1 = Math.max(r.x1, p.x);
  r.y1 = Math.max(r.y1, p.y);
}
/** A collision bound (a prism on the slope, `h` tall) on screen; null when any corner is behind the camera. */
function boundRect(cam: CameraMatrices, b: Dh3dPiece["bound"], hill: DvHill = DV_FLAT): Rect | null {
  const r = empty();
  for (const x of [b.x0, b.x1]) for (const s of [b.s0, b.s1]) for (const h of [0, b.h]) {
    const q = project(cam, dh3dP(x, s, h, hill));
    if (q.depth <= -1 || q.depth >= 1) return null;
    grow(r, q);
  }
  return r;
}
/** Meshes on screen: every vertex of their geometry through its world matrix (the skis left out; see the note). */
function meshRect(cam: CameraMatrices, meshes: readonly Object3D[], skis = false): Rect | null {
  const r = empty();
  const v = new Vector3();
  for (const m of meshes) {
    m.updateWorldMatrix(true, true);
    let behind = false;
    m.traverse((o) => {
      if (!(o instanceof Mesh) || (o.name === "ski" && !skis) || behind) return;
      const pos = o.geometry.attributes["position"]!;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        const q = project(cam, [v.x, v.y, v.z]);
        if (q.depth <= -1 || q.depth >= 1) {
          behind = true;
          return;
        }
        grow(r, q);
      }
    });
    if (behind) return null;
  }
  return r.x0 === Infinity ? null : r;
}
const onScreen = (r: Rect, w: number, h: number) => r.x0 >= 0 && r.y0 >= 0 && r.x1 <= w && r.y1 <= h;
const edgeGap = (a: Rect, b: Rect) => Math.max(Math.abs(a.x0 - b.x0), Math.abs(a.x1 - b.x1), Math.abs(a.y0 - b.y0), Math.abs(a.y1 - b.y1));
const outside = (drawn: Rect, bound: Rect) => Math.max(bound.x0 - drawn.x0, drawn.x1 - bound.x1, bound.y0 - drawn.y0, drawn.y1 - bound.y1, 0);

{
  // The props' unit bounds are the fallback shapes' (a unit cylinder standing on y = 0; the pennant 1 long, 0.613 deep).
  const near = (a: readonly number[], b: readonly number[]) => a.every((v, i) => Math.abs(v - b[i]!) < 2e-3);
  const pole = DOWNHILL_3D_BOUNDS["pole"]!;
  const pen = DOWNHILL_3D_BOUNDS["pennant"]!;
  if (near(pole.min, [-1, 0, -1]) && near(pole.max, [1, 1, 1]) && near(pen.min.slice(0, 2), [0, -0.613]) && near(pen.max.slice(0, 2), [1, 0]))
    pass("props: the .glb's pole and pennant have the unit bounds the meshes are scaled from");
  else fail(`props: the .glb's bounds moved (pole ${JSON.stringify(pole)}, pennant ${JSON.stringify(pen)})`);

  const deals: [Level, number][] = [
    ...DOWNHILL_DEALS.normal.slice(0, 30).map((s) => ["normal", s] as [Level, number]),
    ...(["easy", "hard", "expert"] as const).flatMap((l) => DOWNHILL_DEALS[l].slice(0, 10).map((s) => [l, s] as [Level, number])),
  ];
  const eases = [
    { tuck: 0, push: 0 },
    { tuck: 1, push: 0 },
    { tuck: 0, push: 1 },
  ];
  let gateN = 0;
  let goldN = 0;
  let gateWorst = 0;
  let goldWide = 0;
  let goldOut = 0;
  const bad: string[] = [];
  for (const [level, seed] of deals) {
    const plan = downhillPlan(seed, level);
    const lv = DOWNHILL_LEVELS[level];
    const scene = new Scene();
    const world = buildMountain(scene, { gates: plan.gates, gold: plan.gold, finish: plan.finish, lv }, null);
    scene.updateMatrixWorld(true);
    for (let gi = 0; gi < plan.gates.length; gi += 2) {
      const g = plan.gates[gi]!;
      for (const back of [7, 15]) for (const ease of eases) for (const size of SIZES) {
        const x = dh3dX(g.x) + (gi % 4 === 0 ? -1.5 : 1.5);
        const s = dh3dS(g.y) - back;
        const cam = cameraMatrices(dh3dPlayPose(x, s, 0.15 * (gi % 3 - 1), ease, size.width / size.height), size.width, size.height);
        // Every gate and flag the camera sees whole, 2 to 45 m ahead.
        plan.gates.forEach((gate, j) => {
          const gs = dh3dS(gate.y);
          if (gs - s < 2 || gs - s > 45) return;
          const [pl, pr] = downhillPoles(lv, gate);
          const mesh = world.gates[j]!;
          // solids: [left inner, left outer, left panel, right inner, right outer, right panel].
          for (const [k, inner, out] of [[0, pl / 256, -1], [3, pr / 256, 1]] as const) {
            const b = boundRect(cam, dh3dGateSide(inner, out, gate.y).bound);
            const d = meshRect(cam, mesh.solids.slice(k, k + 3));
            if (!b || !d || !onScreen(b, size.width, size.height)) continue;
            gateN++;
            const gap = edgeGap(d, b);
            gateWorst = Math.max(gateWorst, gap);
            if (gap > TOL && bad.length < 8) bad.push(`${level} seed ${seed}: gate ${j + 1} ${out < 0 ? "left" : "right"} side drawn ${gap.toFixed(2)} px from its bound at ${size.width} px`);
          }
        });
        plan.gold.forEach((f, j) => {
          const fs = dh3dS(f.y);
          if (fs - s < 2 || fs - s > 45) return;
          const bound = dh3dGoldPiece(f.x, f.y).bound;
          const b = boundRect(cam, bound);
          // The pickup is drawn as the glow on the snow (solids[2]): across the disc's centre, at the snow, it is the disc's
          // width; the flag's pole and pennant stand inside the bound.
          const mid = boundRect(cam, { ...bound, s0: fs, s1: fs, h: 0 });
          const d = meshRect(cam, world.golds[j]!.solids);
          // The glow's chord across its centre (its plane's local x axis through its middle), as drawn.
          const glowMesh = world.golds[j]!.solids[2]!;
          glowMesh.updateWorldMatrix(true, false);
          const glow = empty();
          const half = (glowMesh.geometry as PlaneGeometry).parameters.width / 2;
          for (const lx of [-half, half]) {
            const w = new Vector3(lx, 0, 0).applyMatrix4(glowMesh.matrixWorld);
            grow(glow, project(cam, [w.x, w.y, w.z]));
          }
          if (!b || !mid || !d || !onScreen(b, size.width, size.height)) return;
          goldN++;
          const wide = Math.max(Math.abs(glow.x0 - mid.x0), Math.abs(glow.x1 - mid.x1));
          const out = outside(d, b);
          goldWide = Math.max(goldWide, wide);
          goldOut = Math.max(goldOut, out);
          if ((wide > TOL || out > TOL) && bad.length < 8) bad.push(`${level} seed ${seed}: gold flag ${j + 1} drawn ${wide.toFixed(2)} px off its width, ${out.toFixed(2)} px outside at ${size.width} px [${["x0", "x1", "y0", "y1"].map((k, i) => (i % 2 ? (d as never)[k] - (b as never)[k] : (b as never)[k] - (d as never)[k]).toFixed(1)).join(" ")}]`);
        });
      }
    }
  }
  if (gateN > 1000 && gateWorst <= TOL) pass(`bounds: ${gateN} gate sides through the chase camera at 375 and 390 px, each within ${gateWorst.toFixed(2)} px of its bound (allowed ${TOL})`);
  else fail(`bounds: gate sides (${gateN} measured), worst ${gateWorst.toFixed(2)} px: ${bad.join("; ")}`);
  if (goldN > 300 && goldWide <= TOL && goldOut <= TOL) pass(`bounds: ${goldN} gold flags: the glow on the snow as wide as the pickup to ${goldWide.toFixed(2)} px and at most ${goldOut.toFixed(2)} px outside it (allowed ${TOL})`);
  else fail(`bounds: gold flags (${goldN} measured), width off ${goldWide.toFixed(2)} px, outside ${goldOut.toFixed(2)} px: ${bad.join("; ")}`);

  // Captain Joulz: upright (standing and tucked), his body against his disc; his skis and a carve's lean measured.
  const cap = buildCaptain(null);
  const capScene = new Scene();
  capScene.add(cap);
  let bodyOut = 0;
  let skiOut = 0;
  let leanOut = 0;
  for (const size of SIZES)
    for (const tuck of [0, 1]) for (const lean of [0, 1]) {
      const sAt = 100;
      cap.pose(poseMix({ stand: 1 - tuck, tuck }), { lean, speed: 0.6, t: 0 });
      cap.rotation.set(0, 0, 0);
      cap.rotation.order = "YXZ";
      cap.position.set(...dh3dP(0, sAt, 0));
      capScene.updateMatrixWorld(true);
      const cam = cameraMatrices(dh3dPlayPose(0, sAt, 0, { tuck, push: 0 }, size.width / size.height), size.width, size.height);
      const b = boundRect(cam, { x0: -DH3D.skierR, x1: DH3D.skierR, s0: sAt - DH3D.skierR, s1: sAt + DH3D.skierR, h: 1.9 })!;
      const body = meshRect(cam, cap.parts.filter((m) => m.name !== "ski"))!;
      const all = meshRect(cam, cap.parts, true)!;
      const wide = Math.max(b.x0 - body.x0, body.x1 - b.x1, 0);
      if (lean === 0) bodyOut = Math.max(bodyOut, wide);
      else leanOut = Math.max(leanOut, wide);
      skiOut = Math.max(skiOut, outside(all, b));
    }
  if (bodyOut <= TOL) pass(`bounds: Captain Joulz upright (standing, tucked) is drawn within ${bodyOut.toFixed(2)} px of his disc's width (allowed ${TOL})`);
  else fail(`bounds: Captain Joulz upright is drawn ${bodyOut.toFixed(2)} px wider than his disc`);
  console.log(`  note: in a full carve his lean reaches ${leanOut.toFixed(1)} px past his disc's width, and his skis ${skiOut.toFixed(1)} px past the disc's outline (the skis' 1.75 m length; the 2D view leans and draws skis too)`);
}

// ------------------------------------------------------------------------------------------------- 3. observe only
{
  const fakeHost = (): ThreeHost => {
    const scene = new Scene();
    const camera = new PerspectiveCamera();
    return {
      renderer: null as never,
      scene,
      camera,
      lost: false,
      software: true,
      setCamera: (c) => applyToThreeCamera(camera, c),
      render: () => undefined,
      dispose: () => undefined,
    };
  };
  const runs: [Level, number][] = [
    ...DOWNHILL_DEALS.normal.slice(0, 3).map((s) => ["normal", s] as [Level, number]),
    ...(["easy", "hard", "expert"] as const).map((l) => [l, DOWNHILL_DEALS[l][0]!] as [Level, number]),
  ];
  const bad: string[] = [];
  let draws = 0;
  for (const [level, seed] of runs) {
    const { events } = downhillOracleRun(seed, level);
    const { raw } = downhillEncodeAndReplay(seed, events, level);
    const game = downhillGameFor(level);
    const at = new Map(events.map((e) => [e.t, e]));
    let s: DownhillState = game.init(seed);
    const view = downhillViewFor(fakeHost(), null, s);
    let now = 0;
    while (!game.isOver(s)) {
      s = game.step(s, at.get(s.tick + 1) ?? null);
      if (s.tick % 3 !== 0 && !game.isOver(s)) continue;
      const before = JSON.stringify(s);
      now += 50;
      view.draw(s, SIZES[s.tick % 2]!, 1, now);
      draws++;
      if (JSON.stringify(s) !== before && bad.length < 5) bad.push(`${level} seed ${seed}: the view changed the state at tick ${s.tick}`);
    }
    for (let i = 0; i < 40; i++) {
      now += 100;
      view.draw(s, SIZES[1], 1, now);
    }
    view.dispose();
    const server = replayDownhillRun(seed, raw, level);
    if (server.score !== game.score(s) || server.state.tick !== s.tick || server.flagged) bad.push(`${level} seed ${seed}: server ${server.score} at ${server.state.tick}${server.flagged ? " flagged" : ""}, live ${game.score(s)} at ${s.tick}`);
    void DH_CHECKPOINT_INTERVAL;
  }
  if (bad.length === 0) pass(`observe only: ${runs.length} proved runs drawn ${draws} times by the 3D view (and its finishes); no state changed, the server's score and tick equal the live run's`);
  else fail(`observe only: ${bad.join("; ")}`);
}

// ------------------------------------------------------------------------------------------------- 4. the switch
{
  if ("downhill" in THREE_VIEWS) pass("switch: Downhill has a 3D view in THREE_VIEWS");
  else fail("switch: Downhill has no 3D view in THREE_VIEWS");
  const light = ["src/lib/three/games/downhill3dLayout.ts", "src/lib/arcade/downhillHud.renderer.ts", "src/lib/arcade/downhill.renderer.ts", "src/puzzles/downhillRunPicture.tsx", "src/puzzles/downhill.tsx"];
  const heavy = light.filter((f) => /from "three"|import\("three"\)/.test(readFileSync(f, "utf8")));
  if (heavy.length === 0) pass("switch: the layout, the HUD, the 2D renderer and the stage never import three.js");
  else fail(`switch: three.js imported by ${heavy.join(", ")}`);
}

// ------------------------------------------------------------------------------------------------- 5. downhillRev 3 to 6's camera
for (const { rev, deal, plan: planOf, levels, metres } of [
  { rev: DOWNHILL_REV_V3, deal: DOWNHILL3_DEAL, plan: downhillPlanV3, levels: DOWNHILL_LEVELS_V3, metres: 1700 },
  { rev: DOWNHILL_REV_V4, deal: DOWNHILL4_DEAL, plan: downhillPlanV4, levels: DOWNHILL_LEVELS_V4, metres: 1050 },
  // The race (31 Dec 2026): its own camera, over the plain slope its gates stand on (its small rolls lie on top).
  { rev: 5, deal: RACE_SEEDS, plan: (seed: number, level: Level) => downhillGameFor(level, 5).init(seed).plan, levels: RACE_LEVELS, metres: 1250 },
  // The same race on levels that really differ (2 Jan 2027): longer mountains.
  { rev: 6, deal: LEVELS_SEEDS, plan: (seed: number, level: Level) => downhillGameFor(level, 6).init(seed).plan, levels: RACE_LEVELS, metres: 1400 },
]) {
  const LEVELS = ["easy", "normal", "hard", "expert"] as const;
  const W = 390;
  const deg = 180 / Math.PI;
  // The 3D poses are measured on the 390 × 720 world, so both views are in the same world px.
  const views = [
    ["2D", null],
    ["3D standing", { tuck: 0, push: 0 }],
    ["3D tucked", { tuck: 1, push: 0 }],
    ["3D push", { tuck: 0, push: 1 }],
  ] as const;
  for (const [name, ease] of views) {
    let line = [Infinity, -Infinity];
    let boots = [Infinity, -Infinity];
    let between = true;
    let turn = 0;
    let measured = 0;
    for (const level of LEVELS) for (const seed of deal[level].slice(0, 12)) {
      const hill = dvHill(planOf(seed, level));
      let tip: number | null = null;
      for (let z = 0; z <= metres; z++) {
        let row: (d: number) => number;
        let eye: number;
        let back: number;
        let now: number;
        if (ease) {
          const pose = dh3dPlayPose(0, z, 0, ease, W / DV_H, hill);
          const cam = cameraMatrices(pose, W, DV_H);
          eye = pose.eye[1];
          back = pose.eye[2] + z;
          now = Math.atan2(pose.eye[1] - pose.target[1], pose.eye[2] - pose.target[2]) * deg;
          row = (d) => project(cam, dh3dP(0, z + d, 0, hill)).y;
        } else {
          const cam = downhillCam(DH_START_X * 256, z * 20 * 256, 0, 0, 1, hill, rev >= 5);
          eye = cam.pos.y;
          back = DV3_CAM.back;
          now = Math.asin(-cam.f.y) * deg;
          row = (d) => project2(cam, { x: 0, y: hill.y(z + d), z: z + d })?.y ?? NaN;
        }
        // The snow line: where the snow ahead stands highest to the eye.
        let d = 20;
        const rise = dv3Skyline(z, back, eye, hill);
        while (d < DV3_CAM.far && (hill.y(z + d) - eye) / (d + back) < rise - 1e-9) d += 5;
        const top = row(d);
        const feet = row(0);
        line = [Math.min(line[0]!, top), Math.max(line[1]!, top)];
        boots = [Math.min(boots[0]!, feet), Math.max(boots[1]!, feet)];
        for (const ahead of [20, 35, 60]) if (!(row(ahead) >= top - 0.01 && row(ahead) < feet)) between = false;
        if (tip !== null) turn = Math.max(turn, Math.abs(now - tip));
        tip = now;
        measured++;
      }
    }
    const say = `${name}: snow line ${line.map((v) => v!.toFixed(0)).join(" to ")} px, boots ${boots.map((v) => v!.toFixed(0)).join(" to ")} px of ${DV_H}, tip turning at most ${turn.toFixed(2)}° a metre (${measured} places)`;
    if (line[0]! >= DV_HUD_H && line[1]! <= DV3_HORIZON_MAX && boots[0]! >= DV_H * 0.55 && boots[1]! <= DV_H * 0.85 && between && turn <= 0.4) pass(`rev ${rev} camera, ${say}`);
    else fail(`rev ${rev} camera, ${say}${between ? "" : "; the next 60 m of snow are not between them"}`);
  }

  let n = 0;
  let worst = 0;
  for (const level of LEVELS) {
    const plan = planOf(deal[level][0]!, level);
    const lv = levels[level];
    const hill = dvHill(plan);
    const scene = new Scene();
    // The race is only ever drawn as the signed mountain.
    const world = rev >= 5 ? new MountainWorld(fakeWorldHost(scene), { gates: plan.gates, finish: plan.finish, lv }, hill, dh3dWidths(rev)) : buildMountain(scene, { gates: plan.gates, gold: plan.gold, finish: plan.finish, lv, hill, rev }, null);
    scene.updateMatrixWorld(true);
    for (let gi = 0; gi < plan.gates.length; gi += 2) for (const back of [7, 20]) for (const ease of [{ tuck: 0, push: 0 }, { tuck: 1, push: 0 }]) for (const size of SIZES) {
      const s = dh3dS(plan.gates[gi]!.y) - back;
      const cam = cameraMatrices(dh3dPlayPose(dh3dX(plan.gates[gi]!.x) + 1.5, s, 0.1, ease, size.width / size.height, hill), size.width, size.height);
      plan.gates.forEach((gate, j) => {
        const gs = dh3dS(gate.y);
        if (gs - s < 2 || gs - s > 45) return;
        const [pl, pr] = downhillPoles(lv, gate);
        for (const [k, inner, out] of [[0, pl / 256, -1], [3, pr / 256, 1]] as const) {
          const b = boundRect(cam, dh3dGateSide(inner, out, gate.y).bound, hill);
          const d = meshRect(cam, world.gates[j]!.solids.slice(k, k + 3));
          if (!b || !d || !onScreen(b, size.width, size.height)) continue;
          n++;
          worst = Math.max(worst, edgeGap(d, b));
        }
      });
    }
  }
  if (n > 200 && worst <= TOL) pass(`rev ${rev} bounds: ${n} gate sides through its camera, each within ${worst.toFixed(2)} px of its bound (allowed ${TOL})`);
  else fail(`rev ${rev} bounds: ${n} gate sides measured, worst ${worst.toFixed(2)} px (allowed ${TOL})`);
}

if (failures) {
  console.log(`FAIL three-downhill-check: ${failures} failed`);
  process.exit(1);
}
console.log("PASS three-downhill-check");
