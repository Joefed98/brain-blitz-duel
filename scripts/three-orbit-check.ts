/**
 * three-orbit-check (the Action redesign build, 18 Dec 2026; no browser): Orbit's 3D chase view (orbitRev 19) against
 * the rules it must keep.
 *
 *  1. Projection: the chase camera (orbit3dLayout.ts) round-trips project → unproject on the course's plane at every
 *     heading, and frames as the signed mockup (gallery #712, round 3): the focus on the screen's centre line at 62 % of
 *     the height, the held planet and the rocket in orbit both on screen above the fuel meter, at 375×667 and 390×844.
 *  2. The bounds rule (CLAUDE.md rule 3): for every course of every level's ladder bank, as orbitRev 19 starts it, every
 *     planet (a figure-eight's two lobes) and the sun is a sphere centred on its sim body in the plane with the body's
 *     collision radius, so its section by the plane is exactly the collision circle; the drawn scene's meshes, moons,
 *     rocks, stardust and black holes stand on their sim bodies with their sim radii (within 2 px); the rocket's model
 *     lies inside its 10 px hit sphere (within 2 px) at every heading.
 *  3. Observe only (rule 1): each level's bank witnesses play on the orbitRev 19 puzzle with the real 3D view drawing
 *     every third state (on a host with no renderer): no state changes, and every final score equals the server's grade.
 *  4. Loading: the view is a dynamic import from gate.ts, its layout module never imports three.js, and the stage asks
 *     for it only on orbitRev 19.
 *
 *   bun scripts/three-orbit-check.ts
 */
import { readFileSync } from "node:fs";
import { PerspectiveCamera, Scene, InstancedMesh, Matrix4, Vector3, Mesh, type Object3D } from "three";
import { FP, ORBIT_EIGHT, ORBIT_INPUT_TAP, ORBIT_REV_CHASE, ORBIT_REV_RACE, ORBIT_REV_CRAFT, ORBIT_REV_PACED, ORBIT_TOTAL, orbitLobes } from "../src/lib/arcade/orbit";
import { orbitRev3Game, orbitStartForPuzzle, ORBIT_DUST_R, ORBIT_HOLE_R, ORBIT_MOON_R, type OrbitRev3State } from "../src/lib/arcade/orbitRev3";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { ORBIT_LADDER_BANKS } from "../src/lib/duel/orbitRev3Course.server";
import type { PuzzleData } from "../src/lib/duel/types";
import type { Level } from "../src/lib/levels/levels";
import { applyToThreeCamera, type ThreeHost } from "../src/lib/three/host";
import { project, unproject } from "../src/lib/three/projection";
import { rigMemory } from "../src/lib/three/rig";
import { orbitViewOn } from "../src/lib/three/games/orbit3d";
import { orbit3dCamera, orbit3dFocus, orbit3dPlanetBodies, orbit3dRocketPoints, orbit3dRocketToScene, orbit3dWant, ORBIT3D_FOCUS_DOWN, ORBIT3D_ROCKET_R } from "../src/lib/three/games/orbit3dLayout";
import { orbit3dFuelBox } from "../src/lib/arcade/orbit3dHud.renderer";
import { setDealPin } from "../src/lib/duel/dealEra";
import { ORBIT_RACE_BANK } from "../src/lib/duel/orbitRaceBank.server";
import { dealAt } from "./level-tune";
import { orbitRacePuzzle, orbitRaceWitness } from "./orbit-race-deal";
import { encodeEvents, type OrbitEv } from "./orbit-lost-legacy-record";

let failed = 0;
function ok(cond: boolean, msg: string): void {
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
  if (!cond) failed++;
}
const LEVELS: Level[] = ["normal", "easy", "hard", "expert"];
const SIZES: [number, number][] = [[375, 667], [390, 844]];
/** The arena's height under the round's header on each phone (the stage's box: the world fills to the controls). */
const ARENA = (h: number) => h - 117;

type Deal = { level: Level; seed: number; puzzle: PuzzleData; taps: number[] };
const DEALS: Deal[] = [];
setDealPin("orbitPreRace", true);
for (const l of LEVELS) {
  const dealt = dealAt("orbit", l, 0) as unknown as Record<string, unknown>;
  for (const e of ORBIT_LADDER_BANKS[l]) {
    DEALS.push({ level: l, seed: e.seed, taps: e.taps, puzzle: { ...dealt, seed: e.seed, planets: e.planets, holes: e.holes, extras: e.extras } as unknown as PuzzleData });
  }
}
setDealPin("orbitPreRace", false);
// orbitRev 20 (the race to the sun, 22 Dec 2026): dealt courses with their planned runs.
for (const l of LEVELS)
  ORBIT_RACE_BANK[l].slice(0, 4).forEach((row, n) => DEALS.push({ level: l, seed: n + 1, taps: orbitRaceWitness()[l][n]!, puzzle: orbitRacePuzzle(row, l, n + 1) as PuzzleData }));
const startOf = (d: Deal): OrbitRev3State => orbitStartForPuzzle(d.puzzle)!(d.seed) as OrbitRev3State;

/* 1. Projection and framing. */
{
  let worst = 0;
  for (const [W, H0] of SIZES) {
    const H = ARENA(H0);
    for (let yaw = -1.2; yaw <= 1.2; yaw += 0.2) {
      const cam = orbit3dCamera({ x: 500, y: -2000, yaw }, W, H);
      for (const [x, y] of [[480, -2100], [560, -1900], [300, -2600], [700, -2300]]) {
        const s = project(cam, [x!, 0, y!]);
        if (!s) continue;
        const back = unproject(cam, s.x, s.y, 0);
        if (back) worst = Math.max(worst, Math.hypot(back[0] - x!, back[2] - y!));
      }
    }
  }
  ok(worst < 1e-6, `1a: project → unproject round-trips on the plane at every heading (worst ${worst.toExponential(1)} px)`);
  const bad: string[] = [];
  for (const [W, H0] of SIZES) {
    const H = ARENA(H0);
    const fuel = orbit3dFuelBox(W, H);
    for (const d of DEALS) {
      const s = startOf(d);
      const cam = orbit3dCamera(orbit3dFocus(rigMemory(), orbit3dWant(s), 0), W, H);
      const here = s.planets[s.cur]!;
      const lead = project(cam, [here.x / FP, 0, here.y / FP]);
      const rocket = project(cam, [s.x / FP, 0, s.y / FP]);
      if (!lead || !rocket) { bad.push(`${d.level} ${d.seed}: behind the camera`); continue; }
      const onScreen = (p: { x: number; y: number }) => p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= fuel.y;
      if (!onScreen(lead) || !onScreen(rocket)) bad.push(`${W}×${H0} ${d.level} ${d.seed}: planet (${lead.x.toFixed(0)}, ${lead.y.toFixed(0)}) rocket (${rocket.x.toFixed(0)}, ${rocket.y.toFixed(0)})`);
    }
  }
  ok(bad.length === 0, `1b: at the start of every bank course, the held planet and the rocket are on screen above the fuel meter at 375×667 and 390×844${bad.length ? `: ${bad.slice(0, 4).join("; ")}` : ""}`);
  // The chase camera's projection (round 2's O2.camera formula; Changed with Joe's approval, 19 Dec 2026: the review's
  // closer, steeper camera, pinned here: pitch 0.72, 160 back, 180 high, the lead point 20 ahead, world px): a point at
  // (lx, ly ahead of the lead point, height z) lands at X = W/2 + F·lx/depth, Y = H0 − F·sy/depth with
  // H0 = ORBIT3D_FOCUS_DOWN·H, F = 1.1 W, depth = (ly + back)·cos p − (z − high)·sin p, sy = (ly + back)·sin p + (z − high)·cos p.
  const W = 390, H = ARENA(844), F = 1.1 * W, H0 = ORBIT3D_FOCUS_DOWN * H, P = 0.72, U = 1;
  const cam = orbit3dCamera({ x: 0, y: 0, yaw: 0 }, W, H);
  let worstPx = 0;
  for (const [lx, ly] of [[0, 0], [0, 30], [40, 120], [-60, 300], [25, -20]]) {
    const dyc = ly! + 160, dz = -180;
    const depth = dyc * Math.cos(P) - dz * Math.sin(P), sy = dyc * Math.sin(P) + dz * Math.cos(P);
    const want = { x: W / 2 + (F * lx!) / depth, y: H0 - (F * sy) / depth };
    // +ly is ahead, the sim's −y; +lx is right, the sim's +x. The lead point is 20 ahead of the focus.
    const got = project(cam, [lx! * U, 0, -(20 + ly!) * U])!;
    worstPx = Math.max(worstPx, Math.hypot(got.x - want.x, got.y - want.y));
  }
  ok(worstPx < 0.5, `1c: the chase camera draws the plane where the review's camera (pitch 0.72, 160 back, 180 high) does (worst ${worstPx.toFixed(3)} px at 390×844)`);
}

/* 2. Bounds. */
{
  const bad: string[] = [];
  let bodies = 0;
  for (const d of DEALS) {
    const s = startOf(d);
    s.planets.forEach((p, i) => {
      const sim = i !== ORBIT_TOTAL && p.kind === ORBIT_EIGHT ? [-1, 1].map((k) => ({ x: (p.x + k * orbitLobes(p)) / FP, y: p.y / FP, r: (p.r * 0.8) / FP })) : [{ x: p.x / FP, y: p.y / FP, r: p.r / FP }];
      const drawn = orbit3dPlanetBodies(p);
      bodies += drawn.length;
      if (drawn.length !== sim.length || drawn.some((b, k) => Math.hypot(b.x - sim[k]!.x, b.y - sim[k]!.y) > 1e-9 || Math.abs(b.r - sim[k]!.r) > 1e-9)) bad.push(`${d.level} ${d.seed} planet ${i}`);
    });
  }
  ok(bad.length === 0, `2a: every planet, lobe and sun of every bank course (${bodies.toLocaleString("en-GB")} bodies) is a sphere on its sim centre with its collision radius: its section by the plane is the collision circle${bad.length ? `: ${bad.slice(0, 4).join("; ")}` : ""}`);
  let worst = 0;
  for (let a = 0; a < 360; a += 15) {
    const hx = Math.cos((a * Math.PI) / 180), hy = Math.sin((a * Math.PI) / 180);
    for (const p of orbit3dRocketPoints()) {
      const w = orbit3dRocketToScene(p, 0, 0, hx, hy);
      worst = Math.max(worst, Math.hypot(w[0], w[1], w[2]));
    }
  }
  ok(worst <= ORBIT3D_ROCKET_R + 2, `2b: the rocket's model lies inside its ${ORBIT3D_ROCKET_R} px hit sphere at every heading (furthest point ${worst.toFixed(2)} px; 2 px allowed)`);
}

/* 3. Observe only, and 2c on the drawn scene. */
function fakeHost(): ThreeHost {
  const scene = new Scene();
  const camera = new PerspectiveCamera();
  return { renderer: null as never, scene, camera, lost: false, software: false, setCamera: (c: Parameters<typeof applyToThreeCamera>[1]) => applyToThreeCamera(camera, c), render: () => undefined, dispose: () => undefined } as unknown as ThreeHost;
}
function sceneBounds(scene: Object3D, s: OrbitRev3State): string[] {
  const bad: string[] = [];
  const m = new Matrix4();
  const v = new Vector3();
  const sc = new Vector3();
  const near = (x: number, y: number, r: number, list: { x: number; y: number; r: number }[], tol: number) => list.some((b) => Math.hypot(b.x - x, b.y - y) + r <= b.r + tol);
  scene.traverse((o) => {
    if (!(o instanceof InstancedMesh)) return;
    const named = o.userData["bound"] as string | undefined;
    if (!named) return;
    const list =
      named === "moon" ? (s.moons ?? []).map((q) => ({ x: q.x / FP, y: q.y / FP, r: ORBIT_MOON_R / FP }))
      : named === "rock" ? (s.fields ?? []).flatMap((f) => f.rocks.map((q) => ({ x: q.x / FP, y: q.y / FP, r: q.r / FP })))
      : named === "dust" ? (s.dust ?? []).map((q) => ({ x: q.x / FP, y: q.y / FP, r: ORBIT_DUST_R / FP }))
      : [];
    for (let k = 0; k < o.count; k++) {
      o.getMatrixAt(k, m);
      v.setFromMatrixPosition(m);
      sc.setFromMatrixScale(m);
      if (Math.abs(v.y) > 1e-6 || !near(v.x, v.z, sc.x, list, named === "dust" ? 0.01 : 2)) bad.push(`${named} ${k} at (${v.x.toFixed(1)}, ${v.z.toFixed(1)}) r ${sc.x.toFixed(2)}`);
    }
  });
  (s.holes ?? []).forEach((h, i) => {
    let found = false;
    scene.traverse((o) => {
      if (o instanceof Mesh && o.userData["hole"] === i) {
        o.getWorldPosition(v);
        const r = (o.geometry as unknown as { parameters: { radius: number } }).parameters.radius;
        found = Math.hypot(v.x - h.x / FP, v.z - h.y / FP) < 1e-6 && Math.abs(r - ORBIT_HOLE_R / FP) <= 2;
      }
    });
    if (!found) bad.push(`hole ${i}`);
  });
  return bad;
}
{
  let runs = 0, draws = 0;
  const bad: string[] = [];
  const boundsBad: string[] = [];
  for (const d of DEALS) {
    const game = { ...orbitRev3Game, init: orbitStartForPuzzle(d.puzzle)! };
    let state = game.init(d.seed) as OrbitRev3State;
    const view = orbitViewOn(fakeHost() as never, state);
    const taps = new Set(d.taps);
    let now = 0;
    while (!game.isOver(state) && state.tick < game.runTicks) {
      const t = state.tick + 1;
      state = game.step(state, taps.has(t) ? { t, k: ORBIT_INPUT_TAP, a: 0, b: 0, c: 0, d: 0 } : null) as OrbitRev3State;
      if (state.tick % 3 !== 0) continue;
      const before = JSON.stringify(state);
      now += 50;
      view.draw(state, { width: 390, height: ARENA(844) }, 2, now);
      draws++;
      if (JSON.stringify(state) !== before && bad.length < 5) bad.push(`${d.level} ${d.seed}: the view changed the state at tick ${state.tick}`);
      if (state.tick % 120 === 0 && boundsBad.length < 5) boundsBad.push(...sceneBounds((view as unknown as { host: ThreeHost }).host.scene, state).map((b) => `${d.level} ${d.seed} t${state.tick}: ${b}`));
    }
    view.dispose();
    const events: OrbitEv[] = d.taps.map((t) => ({ t, k: ORBIT_INPUT_TAP, a: 0, b: 0, c: 0, d: 0 }));
    const g = gradeAnswer(d.puzzle, encodeEvents(d.puzzle, events).raw, 0);
    runs++;
    if (g.score !== game.score(state) && bad.length < 5) bad.push(`${d.level} ${d.seed}: ${game.score(state)} with the view, ${g.score} on the server`);
  }
  ok(boundsBad.length === 0, `2c: in the drawn scenes (every 120th tick of every run), every moon, field rock and stardust speck stands inside its sim body (moons and rocks within 2 px), every black hole is a disc of its radius on its sim point${boundsBad.length ? `: ${boundsBad.slice(0, 4).join("; ")}` : ""}`);
  ok(bad.length === 0 && runs === DEALS.length, `3: ${runs} bank witnesses (every course at every level) play orbitRev 19 with the 3D view drawing ${draws.toLocaleString("en-GB")} states: no state changed, and every score equals the server's grade${bad.length ? `: ${bad.join("; ")}` : ""}`);
}

/* 4. Loading. */
{
  const gate = readFileSync("src/lib/three/gate.ts", "utf8");
  ok(/orbit: \(\) => import\("@\/lib\/three\/games\/orbit3d"\)/.test(gate), "4a: Orbit's view (with three.js) is a dynamic import from gate.ts");
  ok(!/from\s+["']three(\/[^"']*)?["']/.test(readFileSync("src/lib/three/games/orbit3dLayout.ts", "utf8")) && !/from\s+["']three(\/[^"']*)?["']/.test(readFileSync("src/lib/arcade/orbit3dHud.renderer.ts", "utf8")), "4b: orbit3dLayout.ts and the HUD never import three.js");
  ok(/view3d=\{data\?\.orbitRev === ORBIT_REV_CHASE \|\| race \? "orbit" : undefined\}/.test(readFileSync("src/puzzles/orbit.tsx", "utf8")) && ORBIT_REV_CHASE === 19 && ORBIT_REV_RACE === 20 && ORBIT_REV_CRAFT === 21 && ORBIT_REV_PACED === 22, "4c: the stage asks for Orbit's view only on orbitRev 19, 20, 21 and 22");
}

console.log(failed ? `FAIL three-orbit-check: ${failed} failed` : "PASS three-orbit-check");
process.exit(failed ? 1 : 0);
