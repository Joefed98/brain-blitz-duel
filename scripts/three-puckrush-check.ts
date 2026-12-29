/**
 * three-puckrush-check (Dec 2026; no browser): Puck Rush's 3D view (src/lib/three/games/puckrush3d.ts) against the
 * rules it must keep.
 *
 *  1. Projection: the camera (puckrushView.ts prCamera) maps a table point to the screen and prTableAt maps it back
 *     exactly, at every field size the stage uses; three.js's camera, set from the same matrices, projects the same.
 *  2. Manifest: PUCKRUSH_3D_BOUNDS matches public/3d/puckrush/puckrush.glb (re-read here), byte count included.
 *  3. The bounds rule (CLAUDE.md rule 3): over the oracle's runs at every level, with the real view placing every piece
 *     (props shaped as the .glb's own bounds), each piece that collides (the puck, the keeper, the pillars, the sliding
 *     bar) is drawn, once projected through the camera onto 375- and 390-px-wide fields, within 2 px of the sim's
 *     collision bound projected the same way (each bound a prism the piece's drawn height tall), both ways. The table's
 *     rails stand on the sim's edges and the goal mouth's gap is the sim's scoring line (prMouth) exactly.
 *  4. Observe only (rule 1): the oracle's runs replay with the real view drawing every third state (on a host with no
 *     renderer): no state changes, and the score, final tick and state equal replayPuckRushRun's.
 *  5. The switch and loading: Puck Rush's view is registered and loaded by a dynamic import, the stage asks for it,
 *     and the light modules (the camera, the 2D renderer, the sim) never import three.js.
 *
 *   bun scripts/three-puckrush-check.ts
 */
import { readFileSync, statSync } from "node:fs";
import { Box3, BoxGeometry, Color, CylinderGeometry, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, Vector3 } from "three";
import {
  PR_BAR_HALF_T, PR_CHECKPOINT_INTERVAL, PR_CHECKPOINT_KEYS, PR_HL, PR_HW, PR_KY, PR_LEVEL_ORDER, PR_LIVE, PR_PILLAR_R, PR_PR, PR_READY, PR_U,
  prBarX, prCheckpoint, prDealOf, prMouth, puckRushGameFor, type PrCheckpoint, type PrLevel, type PrState,
} from "../src/lib/arcade/puckrush";
import { PR_TABLE } from "../src/lib/arcade/puckrush.renderer";
import { prAt, prCamera, prTableAt } from "../src/lib/arcade/puckrushView";
import { makeArcadeRun } from "../src/lib/duel/arcadeRun";
import { replayPuckRushRun } from "../src/lib/duel/puckrush";
import { THREE_VIEWS } from "../src/lib/three/gate";
import { applyToThreeCamera, type ThreeHost } from "../src/lib/three/host";
import type { PropSet } from "../src/lib/three/loader";
import { project, type CameraMatrices, type Vec3 } from "../src/lib/three/projection";
import { PUCKRUSH_3D_BOUNDS, PUCKRUSH_3D_BYTES } from "../src/lib/three/games/puckrush3d.data";
import { puckRushViewOn } from "../src/lib/three/games/puckrush3d";
import { puckRushOracleRun } from "./puckrush-oracle";

let failures = 0;
const fail = (msg: string) => {
  failures++;
  console.log(`FAIL ${msg}`);
};
const pass = (msg: string) => console.log(`PASS ${msg}`);
const tu = (v: number) => v / PR_U;
/** The play field's sizes (CSS px): a 375×667 phone's and a 390×844 phone's, and the world's own. */
const SIZES = [
  { width: 375, height: 560 },
  { width: 390, height: 700 },
  { width: 390, height: 730 },
];

// ------------------------------------------------------------------------------------------------- 1. projection
{
  let worst = 0;
  for (const { width, height } of SIZES) {
    const cam = prCamera(width, height);
    for (let i = 0; i < 400; i++) {
      const tx = -1 + ((i * 37) % 200) / 100;
      const ty = -1.8 + ((i * 91) % 360) / 100;
      const s = prAt(cam, tx, ty);
      const q = prTableAt(cam, s.x, s.y);
      worst = q ? Math.max(worst, Math.hypot(q.tx - tx, q.ty - ty)) : Infinity;
    }
  }
  if (worst < 1e-6) pass(`projection: prTableAt(prAt(p)) = p on 1,200 table points at ${SIZES.map((s) => `${s.width}×${s.height}`).join(", ")} (worst ${worst.toExponential(1)} units)`);
  else fail(`projection: the round trip is off by ${worst} table units`);
  const cam3 = new PerspectiveCamera();
  const cm = prCamera(390, 730);
  applyToThreeCamera(cam3, cm);
  let diff = 0;
  for (const p of [[0, 0, 0], [0.7, 0.05, -1.2], [-0.9, 0, 1.6]] as Vec3[]) {
    const v = new Vector3(p[0], p[1], p[2]).project(cam3);
    const s = project(cm, p);
    diff = Math.max(diff, Math.abs(((v.x + 1) / 2) * 390 - s.x), Math.abs(((1 - v.y) / 2) * 730 - s.y));
  }
  if (diff < 1e-6) pass("projection: three.js's camera, set from prCamera's matrices, projects every point identically");
  else fail(`projection: three.js's camera differs by ${diff} px`);
}

// --------------------------------------------------------------------------------------------------- 2. manifest
function glbBounds(path: string): Record<string, { min: number[]; max: number[] }> {
  const buf = readFileSync(path);
  const jl = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.subarray(20, 20 + jl).toString("utf8")) as {
    nodes: { mesh?: number; scale?: number[]; translation?: number[]; name?: string }[];
    meshes: { name: string; primitives: { attributes: { POSITION: number } }[] }[];
    accessors: { min: number[]; max: number[]; normalized?: boolean; componentType: number }[];
  };
  const out: Record<string, { min: number[]; max: number[] }> = {};
  for (const node of gltf.nodes) {
    if (node.mesh === undefined) continue;
    const mesh = gltf.meshes[node.mesh]!;
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const prim of mesh.primitives) {
      const a = gltf.accessors[prim.attributes.POSITION]!;
      const k = a.normalized && a.componentType === 5122 ? 1 / 32767 : 1;
      for (let i = 0; i < 3; i++) {
        const s = node.scale?.[i] ?? 1, t = node.translation?.[i] ?? 0;
        mn[i] = Math.min(mn[i]!, a.min[i]! * k * s + t);
        mx[i] = Math.max(mx[i]!, a.max[i]! * k * s + t);
      }
    }
    out[node.name ?? mesh.name] = { min: mn, max: mx };
  }
  return out;
}
{
  const path = "public/3d/puckrush/puckrush.glb";
  const size = statSync(path).size;
  const got = glbBounds(path);
  let worst = 0;
  const missing: string[] = [];
  for (const [name, b] of Object.entries(PUCKRUSH_3D_BOUNDS)) {
    const g = got[name];
    if (!g) {
      missing.push(name);
      continue;
    }
    for (let i = 0; i < 3; i++) worst = Math.max(worst, Math.abs(g.min[i]! - b.min[i]!), Math.abs(g.max[i]! - b.max[i]!));
  }
  if (missing.length) fail(`manifest: ${missing.join(", ")} not in puckrush.glb`);
  else if (size !== PUCKRUSH_3D_BYTES) fail(`manifest: puckrush.glb is ${size} bytes, the data file says ${PUCKRUSH_3D_BYTES}`);
  else if (worst > 1e-3) fail(`manifest: the data file's bounds differ from puckrush.glb's by ${worst}`);
  else pass(`manifest: PUCKRUSH_3D_BOUNDS matches public/3d/puckrush/puckrush.glb (${size} bytes, ${Object.keys(PUCKRUSH_3D_BOUNDS).length} props)`);
}

// ---------------------------------------------------------------------------------------- fake host and props
/** Each prop exactly its .glb bounds (the measure the bounds rule is checked on): the round ones (all but the bar) an
 *  upright 96-sided cylinder, so a puck's spin about its own axis keeps its footprint as the real prop does. */
function fakeProps(): { props: PropSet; names: Map<unknown, string> } {
  const names = new Map<unknown, string>();
  const props: PropSet = new Map();
  for (const [name, b] of Object.entries(PUCKRUSH_3D_BOUNDS)) {
    const h = b.max[1]! - b.min[1]!;
    const geo = name === "bar" ? new BoxGeometry(b.max[0]! - b.min[0]!, h, b.max[2]! - b.min[2]!) : new CylinderGeometry(b.max[0]!, b.max[0]!, h, 96);
    geo.translate((b.max[0]! + b.min[0]!) / 2, (b.max[1]! + b.min[1]!) / 2, (b.max[2]! + b.min[2]!) / 2);
    const mat = new MeshStandardMaterial({ color: new Color("#888888") });
    mat.name = name;
    names.set(geo, name);
    props.set(name, { geometry: geo, material: mat } as never);
  }
  return { props, names };
}
function fakeHost(): ThreeHost & { software?: boolean } {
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
  } as never;
}

interface Run { seed: number; level: PrLevel; rev: number; raw: string }
const RUNS: Run[] = [];
for (const level of PR_LEVEL_ORDER) for (const seed of [1, 2, 77, 123456789, 4242]) RUNS.push({ seed, level, rev: 1, raw: puckRushOracleRun(seed, level).raw });
// puckRev 2 (22 Dec 2026): each serve carries its own obstacles.
for (const level of PR_LEVEL_ORDER) for (const seed of [1, 4242]) RUNS.push({ seed, level, rev: 2, raw: puckRushOracleRun(seed, level, 2).raw });

type Box = { left: number; top: number; right: number; bottom: number };
function screenBox(cam: CameraMatrices, min: number[], max: number[]): Box {
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const x of [min[0]!, max[0]!]) for (const y of [min[1]!, max[1]!]) for (const z of [min[2]!, max[2]!]) {
    const s = project(cam, [x, y, z]);
    left = Math.min(left, s.x);
    right = Math.max(right, s.x);
    top = Math.min(top, s.y);
    bottom = Math.max(bottom, s.y);
  }
  return { left, top, right, bottom };
}

// ------------------------------------------------------------------------------------------- 3. the bounds rule
{
  const worst: Record<string, number> = {};
  const outside: string[] = [];
  let pieces = 0, frames = 0;
  for (const run of RUNS) {
    const game = puckRushGameFor(run.level, run.rev);
    const r = makeArcadeRun<PrState, PrCheckpoint>({ tag: "puckrush", game, checkpoint: prCheckpoint, keys: PR_CHECKPOINT_KEYS, interval: PR_CHECKPOINT_INTERVAL });
    const states: PrState[] = [];
    r.replay(run.seed, run.raw, (s) => {
      if (s.tick % 7 === 0) states.push(JSON.parse(JSON.stringify(s)) as PrState);
    });
    const { props, names } = fakeProps();
    const host = fakeHost();
    const view = puckRushViewOn(host as never, props, states[0]!);
    const deal = prDealOf(states[0]!);
    const rules = deal.rules;
    // The table: the rails stand on the sim's edges and the far rail's gap is the scoring line.
    // (The sim's half-length is 1.8 table units rounded to its 1/16384 grid: 0.00001 apart.)
    if (Math.abs(PR_TABLE.hw - tu(PR_HW)) > 1e-4 || Math.abs(PR_TABLE.hl - tu(PR_HL)) > 1e-4) outside.push(`table: PR_TABLE ${PR_TABLE.hw}×${PR_TABLE.hl} is not the sim's ${tu(PR_HW)}×${tu(PR_HL)}`);
    const far: Box3[] = [];
    host.scene.updateMatrixWorld(true);
    host.scene.traverse((o) => {
      if (!(o instanceof Mesh) || names.has(o.geometry)) return;
      const b = new Box3().setFromObject(o);
      // (Geometry is float32: a few 1e-9 units off. Box3 is precise for the pieces below, so a spun puck is measured by its vertices.)
      if (Math.abs(b.max.z + PR_TABLE.hl) < 1e-6 && b.min.y >= -1e-6 && Math.abs(b.max.y - PR_TABLE.railH) < 1e-6) far.push(b);
    });
    const gap = far.length === 2 ? Math.min(...far.map((b) => (b.min.x > 0 ? b.min.x : -b.max.x))) : NaN;
    if (!(Math.abs(gap - tu(prMouth(rules))) < 1e-6)) outside.push(`goal (${run.level}): the far rail's gap is ±${gap}, the scoring line ±${tu(prMouth(rules))}`);
    for (const s of states) {
      view.draw(s, SIZES[2]!, 1, 0);
      host.scene.updateMatrixWorld(true);
      const barT = s.phase === PR_LIVE || s.phase === PR_READY ? s.tick - s.readyTick : 0;
      const measured: { name: string; drawn: Box3 }[] = [];
      host.scene.traverse((o) => {
        if (!(o instanceof Mesh) || !o.visible) return;
        const name = names.get(o.geometry);
        if (name === "puck" || name === "keeper" || name === "pillar" || name === "bar") measured.push({ name, drawn: new Box3().setFromObject(o, true) });
      });
      const deal = prDealOf(s);
      const rules = deal.rules;
      const kinds = (n: string) => measured.filter((m) => m.name === n).length;
      if ((kinds("pillar") !== rules.pillars.length || kinds("bar") !== (rules.bar ? 1 : 0)) && outside.length < 8) outside.push(`obstacles on seed ${run.seed} (${run.level}, puckRev ${run.rev}) at tick ${s.tick}: ${kinds("pillar")} pillars and ${kinds("bar")} bars drawn`);
      let pillar = 0;
      for (const { name, drawn } of measured) {
        let cx: number, cz: number, hx: number, hz: number;
        if (name === "puck") [cx, cz, hx, hz] = [tu(s.x), -tu(s.y), tu(PR_PR), tu(PR_PR)];
        else if (name === "keeper") [cx, cz, hx, hz] = [tu(s.kx), -tu(PR_KY), tu(rules.keeperR), tu(rules.keeperR)];
        else if (name === "bar") [cx, cz, hx, hz] = [tu(prBarX(deal, barT)), -tu(rules.bar!.y), tu(rules.bar!.half), tu(PR_BAR_HALF_T)];
        else {
          const p = rules.pillars[pillar++]!;
          [cx, cz, hx, hz] = [tu(p[0]), -tu(p[1]), tu(PR_PILLAR_R), tu(PR_PILLAR_R)];
        }
        const cmin = [cx - hx, drawn.min.y, cz - hz], cmax = [cx + hx, drawn.max.y, cz + hz];
        for (const size of SIZES.slice(0, 2)) {
          frames++;
          pieces++;
          const cam = prCamera(size.width, size.height);
          const a = screenBox(cam, drawn.min.toArray(), drawn.max.toArray());
          const b = screenBox(cam, cmin, cmax);
          const d = Math.max(Math.abs(a.left - b.left), Math.abs(a.right - b.right), Math.abs(a.top - b.top), Math.abs(a.bottom - b.bottom));
          worst[name] = Math.max(worst[name] ?? 0, d);
          if (d > 2 && outside.length < 8) outside.push(`${name} on seed ${run.seed} (${run.level}) at tick ${s.tick}, ${size.width} px: ${d.toFixed(2)} px`);
        }
      }
    }
    view.dispose();
  }
  const line = Object.entries(worst).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(", ");
  if (outside.length) for (const o of outside) fail(`bounds: ${o}`);
  else pass(`bounds: ${pieces.toLocaleString("en-GB")} pieces over ${RUNS.length} oracle runs at every level, on 375- and 390-px fields, drawn within 2 px of their collision bounds both ways (worst px: ${line}); the rails stand on the sim's edges and the goal's gap is its scoring line`);
}

// ----------------------------------------------------------------------------------------------- 4. observe only
{
  let draws = 0;
  const bad: string[] = [];
  for (const run of RUNS) {
    const game = puckRushGameFor(run.level, run.rev);
    const r = makeArcadeRun<PrState, PrCheckpoint>({ tag: "puckrush", game, checkpoint: prCheckpoint, keys: PR_CHECKPOINT_KEYS, interval: PR_CHECKPOINT_INTERVAL });
    const { props } = fakeProps();
    let view: ReturnType<typeof puckRushViewOn> | null = null;
    let n = 0;
    const observed = r.replay(run.seed, run.raw, (state) => {
      if (n++ % 3 !== 0) return;
      const before = JSON.stringify(state);
      view ??= puckRushViewOn(fakeHost() as never, props, state);
      view.draw(state, { width: 390, height: 730 }, 2, n * 16);
      draws++;
      if (JSON.stringify(state) !== before && bad.length < 5) bad.push(`seed ${run.seed} (${run.level}): the view changed the state at tick ${state.tick}`);
    });
    (view as ReturnType<typeof puckRushViewOn> | null)?.dispose();
    const server = replayPuckRushRun(run.seed, run.raw, run.rev, run.level === "normal" ? undefined : run.level);
    const same = observed.score === server.score && observed.state.tick === server.state.tick && JSON.stringify(observed.state) === JSON.stringify(server.state) && server.score === 200;
    if (!same && bad.length < 5) bad.push(`seed ${run.seed} (${run.level}): ${observed.score} at tick ${observed.state.tick} with the view, ${server.score} at tick ${server.state.tick} on the server`);
  }
  if (bad.length) for (const b of bad) fail(`observe only: ${b}`);
  else pass(`observe only: ${RUNS.length} oracle runs (7 a level, two of them puckRev 2) replay with the 3D view drawing ${draws.toLocaleString("en-GB")} states: no state changed, and every score (200), final tick and state equals replayPuckRushRun's`);
}

// --------------------------------------------------------------------------------------- 5. the switch and loading
{
  if ("puckrush" in THREE_VIEWS) pass("switch: Puck Rush has a registered 3D view (shown only where a device turns 3D on)");
  else fail("switch: no 3D view registered for puckrush");
  const gate = readFileSync("src/lib/three/gate.ts", "utf8");
  if (/import\("@\/lib\/three\/games\/puckrush3d"\)/.test(gate)) pass("loading: Puck Rush's view (with three.js) is a dynamic import from gate.ts");
  else fail("loading: gate.ts does not load Puck Rush's view with a dynamic import");
  const light = ["src/lib/arcade/puckrush.ts", "src/lib/arcade/puckrushView.ts", "src/lib/arcade/puckrush.renderer.ts", "src/puzzles/puckrush.tsx", "src/lib/duel/puckrush.ts"];
  const heavy = light.filter((f) => /from\s+["']three(\/[^"']*)?["']|games\/puckrush3d["']/.test(readFileSync(f, "utf8")));
  if (heavy.length) fail(`loading: ${heavy.join(", ")} import three.js or the 3D view`);
  else pass(`loading: the sim, camera, 2D renderer, stage and replay (${light.length} modules) never import three.js or the 3D view`);
  const stage = readFileSync("src/puzzles/puckrush.tsx", "utf8");
  if (/view3d="puckrush"/.test(stage)) pass("switch: the Puck Rush stage asks for its 3D view (the per-game switch decides)");
  else fail("switch: the Puck Rush stage does not ask for its 3D view");
}

console.log(failures ? `\nthree-puckrush-check: ${failures} FAIL` : "\nthree-puckrush-check: all PASS");
process.exit(failures ? 1 : 0);
