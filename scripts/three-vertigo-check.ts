/**
 * three-vertigo-check (Dec 2026; no browser): Vertigo's 3D view (src/lib/three/games/vertigo3d.ts) against the rules
 * it must keep.
 *
 *  1. Projection: three.js's camera, set from the chase camera's matrices (vertigoView.ts vgCamera), projects every
 *     course point exactly where the 2D renderer's vgAt does, at every field size the stage uses and in every camera
 *     (the chase, the win's, the drop camera on a fall).
 *  2. Manifest: VERTIGO_3D_BOUNDS matches public/3d/vertigo/vertigo.glb (re-read here), byte count included.
 *  3. The bounds rule (CLAUDE.md rule 3): over the oracle's runs at every level, with the real view placing every piece
 *     (props shaped as the .glb's own bounds), on 375- and 390-px-wide fields: the Dart's wing tips are drawn within
 *     2 px of the sim's box (its place ± VG_DART_HW across) while it flies, its banked hull included; every gem still
 *     ahead is drawn at the sim's place with its half width the sim's pickup radius (within 2 px); every sliding
 *     platform is drawn across exactly the sim's ±pw round vgMoverX at that tick (within 2 px).
 *  4. Observe only (rule 1): the oracle's runs replay with the real view drawing every third state (on a host with no
 *     renderer): no state changes, and the score, final tick and state equal replayVertigoRun's.
 *  5. The switch and loading: Vertigo's view is registered and loaded by a dynamic import, the stage asks for it, and
 *     the light modules (the layout and camera, the 2D renderer, the sim, the stage, the replay) never import three.js.
 *
 *   bun scripts/three-vertigo-check.ts
 */
import { readFileSync, statSync } from "node:fs";
import { BoxGeometry, Color, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, Vector3 } from "three";
import {
  VG_CHECKPOINT_INTERVAL, VG_CHECKPOINT_KEYS, VG_DART_HW, VG_FALL, VG_GEM_R, VG_LEVEL_ORDER, VG_MOVER, VG_MOVER_PW, VG_RUN, VG_U,
  vertigoGameFor, vgCheckpoint, vgDealOf, vgMoverX, type VgCheckpoint, type VgLevel, type VgState,
} from "../src/lib/arcade/vertigo";
import { VG_HOVER, vgAt, vgCamera, vgDartAt, vgLayout, vgScenePt, vgStateLayout } from "../src/lib/arcade/vertigoView";
import { makeArcadeRun } from "../src/lib/duel/arcadeRun";
import { replayVertigoRun } from "../src/lib/duel/vertigo";
import { THREE_VIEWS } from "../src/lib/three/gate";
import { applyToThreeCamera, type ThreeHost } from "../src/lib/three/host";
import type { PropSet } from "../src/lib/three/loader";
import { project, type CameraMatrices, type Vec3 } from "../src/lib/three/projection";
import { VERTIGO_3D_BOUNDS, VERTIGO_3D_BYTES } from "../src/lib/three/games/vertigo3d.data";
import { VG_DART_SCALE, VG_GEM_SHAPE, vertigoViewOn } from "../src/lib/three/games/vertigo3d";
import { vertigoOracleRun } from "./vertigo-oracle";
import { VERTIGO_V2_DEAL } from "../src/lib/duel/vertigoDealV2.server";
import { WIDE_NO_BOOST, vertigoRaceProof } from "./vertigo-race-deal";

let failures = 0;
const fail = (msg: string) => {
  failures++;
  console.log(`FAIL ${msg}`);
};
const pass = (msg: string) => console.log(`PASS ${msg}`);
const cu = (v: number) => v / VG_U;
/** The play field's sizes (CSS px): a 375×667 phone's and a 390×844 phone's, and the world's own. */
const SIZES = [
  { width: 375, height: 560 },
  { width: 390, height: 700 },
  { width: 390, height: 730 },
];

interface Run { seed: number; level: VgLevel; raw: string; rev?: number }
const RUNS: Run[] = [];
for (const level of VG_LEVEL_ORDER) for (const seed of [1, 2, 77, 123456789]) RUNS.push({ seed, level, raw: vertigoOracleRun(seed, level).raw });
// vertigoRev 2 (the race, 22 Dec 2026): the reference racer by the short roads (narrow and high) and by the wide ones.
for (const level of VG_LEVEL_ORDER) {
  for (const seed of VERTIGO_V2_DEAL[level].slice(0, 2)) RUNS.push({ seed, level, raw: vertigoRaceProof(seed, level).raw, rev: 2 });
  RUNS.push({ seed: VERTIGO_V2_DEAL[level][2]!, level, raw: vertigoRaceProof(VERTIGO_V2_DEAL[level][2]!, level, WIDE_NO_BOOST).raw, rev: 2 });
}

function statesOf(run: Run, every: number): VgState[] {
  const game = vertigoGameFor(run.level, run.rev);
  const r = makeArcadeRun<VgState, VgCheckpoint>({ tag: "vertigo", game, checkpoint: vgCheckpoint, keys: VG_CHECKPOINT_KEYS, interval: VG_CHECKPOINT_INTERVAL });
  const out: VgState[] = [];
  r.replay(run.seed, run.raw, (s) => {
    if (s.tick % every === 0) out.push(JSON.parse(JSON.stringify(s)) as VgState);
  });
  return out;
}

// ------------------------------------------------------------------------------------------------- 1. projection
{
  let diff = 0;
  let n = 0;
  const cam3 = new PerspectiveCamera();
  // A run that goes over the edge (the drop camera) and the oracle's (the chase and the win's).
  const fallRun = (() => {
    const g = vertigoGameFor("normal");
    let s = g.init(5);
    const out: VgState[] = [];
    while (!g.isOver(s)) {
      s = g.step(s, s.tick === 60 ? { t: 61, k: 1, a: 4096, b: 0, c: 0 } : null);
      out.push(s);
    }
    return out;
  })();
  const states = [...statesOf(RUNS[1]!, 1).filter((s) => s.tick % 50 === 0 || s.ended === 1), ...fallRun.filter((s) => s.phase === VG_FALL)];
  const sawFall = states.some((s) => s.phase === VG_FALL);
  const sawWin = states.some((s) => s.ended === 1);
  for (const s of states) {
    const L = vgLayout(vgDealOf(s));
    for (const { width, height } of SIZES) {
      const cm = vgCamera(L, s, width, height);
      applyToThreeCamera(cam3, cm);
      const d = vgDartAt(s);
      for (const [ds, u, h] of [[0.5, 0.3, 0], [3, -0.6, 0.2], [10, 0.9, 0], [1, 0, 0.5]] as const) {
        const p = vgScenePt(L, d.s + ds, u, h);
        const v = new Vector3(...p).project(cam3);
        const q = vgAt(cm, L, d.s + ds, u, h);
        if (v.z > 1 || v.z < -1) continue;
        n++;
        diff = Math.max(diff, Math.abs(((v.x + 1) / 2) * width - q.x), Math.abs(((1 - v.y) / 2) * height - q.y));
      }
    }
  }
  if (diff < 1e-6 && n > 100 && sawFall && sawWin) pass(`projection: three.js's camera, set from vgCamera's matrices, projects ${n} course points exactly where the 2D renderer does, in the chase, win and drop cameras (worst ${diff.toExponential(1)} px)`);
  else fail(`projection: three.js's camera differs from vgAt by ${diff} px (${n} points; fall ${sawFall}, win ${sawWin})`);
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
  const path = "public/3d/vertigo/vertigo.glb";
  const size = statSync(path).size;
  const got = glbBounds(path);
  let worst = 0;
  const missing: string[] = [];
  for (const [name, b] of Object.entries(VERTIGO_3D_BOUNDS)) {
    const g = got[name];
    if (!g) {
      missing.push(name);
      continue;
    }
    for (let i = 0; i < 3; i++) worst = Math.max(worst, Math.abs(g.min[i]! - b.min[i]!), Math.abs(g.max[i]! - b.max[i]!));
  }
  if (missing.length) fail(`manifest: ${missing.join(", ")} not in vertigo.glb`);
  else if (size !== VERTIGO_3D_BYTES) fail(`manifest: vertigo.glb is ${size} bytes, the data file says ${VERTIGO_3D_BYTES}`);
  else if (worst > 1e-3) fail(`manifest: the data file's bounds differ from vertigo.glb's by ${worst}`);
  else pass(`manifest: VERTIGO_3D_BOUNDS matches public/3d/vertigo/vertigo.glb (${size} bytes, ${Object.keys(VERTIGO_3D_BOUNDS).length} props)`);
  const dart = VERTIGO_3D_BOUNDS["dart"]!;
  const gem = VERTIGO_3D_BOUNDS["gem"]!;
  const span = dart.max[0]! * VG_DART_SCALE;
  if (Math.abs(dart.max[0]! + dart.min[0]!) < 1e-6 && Math.abs(span - cu(VG_DART_HW)) < 1e-6 && Math.abs(gem.max[0]! * VG_GEM_SHAPE.across - cu(VG_GEM_R)) < 1e-6)
    pass(`manifest: the Dart's model, as the view scales it, spans exactly the sim's ±${cu(VG_DART_HW)} across, and a gem's ±${cu(VG_GEM_R)}`);
  else fail(`manifest: the Dart's drawn half span is ${span} (sim ${cu(VG_DART_HW)}), a gem's ${gem.max[0]! * VG_GEM_SHAPE.across} (sim ${cu(VG_GEM_R)})`);
}

// ---------------------------------------------------------------------------------------- fake host and props
function fakeProps(): { props: PropSet; names: Map<unknown, string> } {
  const names = new Map<unknown, string>();
  const props: PropSet = new Map();
  for (const [name, b] of Object.entries(VERTIGO_3D_BOUNDS)) {
    const geo = new BoxGeometry(b.max[0]! - b.min[0]!, b.max[1]! - b.min[1]!, b.max[2]! - b.min[2]!);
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
const px = (cam: CameraMatrices, a: Vec3, b: Vec3): number => {
  const p = project(cam, a);
  const q = project(cam, b);
  return Math.hypot(p.x - q.x, p.y - q.y);
};

// ------------------------------------------------------------------------------------------- 3. the bounds rule
{
  const worst = { dart: 0, gem: 0, platform: 0 };
  const counts = { dart: 0, gem: 0, platform: 0 };
  const outside: string[] = [];
  for (const run of RUNS) {
    const states = statesOf(run, 5);
    const { props, names } = fakeProps();
    const host = fakeHost();
    const view = vertigoViewOn(host as never, props, states[0]!);
    const deal = vgDealOf(states[0]!);
    const L = vgLayout(deal);
    const pw = cu(Math.floor((deal.rules.hw * VG_MOVER_PW) / 100));
    let dartMesh: Mesh | null = null;
    const gemMeshes: Mesh[] = [];
    host.scene.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const n = names.get(o.geometry);
      if (n === "dart") dartMesh = o;
      if (n === "gem") gemMeshes.push(o);
    });
    // The platforms: the view's meshes built across ±pw (each carries its two lit edges), matched to their pieces below.
    const movers = deal.pieces.filter((p) => p.kind === VG_MOVER);
    const platforms: Mesh[] = [];
    host.scene.traverse((o) => {
      if (o instanceof Mesh && o.parent === host.scene && o.children.length === 2) platforms.push(o);
    });
    for (const s of states) {
      view.draw(s, SIZES[2]!, 1, 0);
      host.scene.updateMatrixWorld(true);
      for (const size of SIZES.slice(0, 2)) {
        const cam = vgCamera(L, s, size.width, size.height);
        const d = vgDartAt(s);
        // The Dart's wing tips (its model's ±x at the hull's back edge) against the sim's box, while it flies.
        if (s.phase === VG_RUN && !s.ended && dartMesh) {
          const m = (dartMesh as Mesh).matrixWorld;
          const b = VERTIGO_3D_BOUNDS["dart"]!;
          const LS = vgStateLayout(L, s);
          const c0 = vgScenePt(LS, d.s, d.u, d.lift);
          const c1 = vgScenePt(LS, d.s, d.u + 1, d.lift);
          const across = new Vector3(c1[0] - c0[0], c1[1] - c0[1], c1[2] - c0[2]).normalize();
          const centre = new Vector3(0, 0, 0).applyMatrix4(m);
          for (const sd of [-1, 1]) {
            // The tip (the model's ±x at the wing's back edge: Blender (±0.21, −0.15, 0) is (±0.21, 0, 0.15) here), its
            // offset across the course from the Dart's centre, against the sim's box edge.
            const tip = new Vector3(sd * b.max[0]!, 0, 0.15).applyMatrix4(m).sub(centre).dot(across);
            // Measured at the tip's own distance along the course (behind the centre, so nearer the camera).
            const back = 0.15 * VG_DART_SCALE;
            const got = vgScenePt(LS, d.s - back, d.u + tip, d.lift);
            const want = vgScenePt(LS, d.s - back, d.u + sd * cu(VG_DART_HW), d.lift);
            const dd = px(cam, got, want);
            counts.dart++;
            worst.dart = Math.max(worst.dart, dd);
            if (dd > 2 && outside.length < 8) outside.push(`the Dart's ${sd < 0 ? "left" : "right"} tip on seed ${run.seed} (${run.level}) at tick ${s.tick}, ${size.width} px: ${dd.toFixed(2)} px off the sim's box`);
          }
        }
        // Each gem still ahead: its place and its half width.
        gemMeshes.forEach((g, i) => {
          if (!g.visible) return;
          const gem = deal.gems[i]!;
          if (cu(gem.s) < d.s + 1 || cu(gem.s) > d.s + 25) return;
          const LG = vgStateLayout(L, gem);
          const at = vgScenePt(LG, cu(gem.s), cu(gem.u), VG_HOVER + cu(gem.h));
          const dp = px(cam, [g.position.x, g.position.y, g.position.z], at);
          const hw = new Vector3(VERTIGO_3D_BOUNDS["gem"]!.max[0]!, 0, 0).multiply(g.scale).x;
          const edge = vgScenePt(LG, cu(gem.s), cu(gem.u) + hw, VG_HOVER + cu(gem.h));
          const simEdge = vgScenePt(LG, cu(gem.s), cu(gem.u) + cu(VG_GEM_R), VG_HOVER + cu(gem.h));
          const dw = px(cam, edge, simEdge);
          counts.gem++;
          worst.gem = Math.max(worst.gem, dp, dw);
          if ((dp > 2 || dw > 2) && outside.length < 8) outside.push(`gem ${i} on seed ${run.seed} (${run.level}) at tick ${s.tick}: ${dp.toFixed(2)} px off its place, ${dw.toFixed(2)} px off its width`);
        });
        // The platforms: drawn ±pw round the sim's centre at this tick.
        for (const p of movers) {
          const mid = cu(p.s1 + p.s2) / 2;
          if (mid < d.s + 0.5 || mid > d.s + 20) continue;
          const m = cu(vgMoverX(p, s.tick));
          // The platform: the mesh with its two lit edges as children, built nearest this piece's middle.
          const ref0 = vgScenePt(L, mid, 0, -0.14);
          let mesh: Mesh | null = null;
          let best = Infinity;
          for (const o of platforms) {
            o.geometry.computeBoundingBox();
            const c = o.geometry.boundingBox!.getCenter(new Vector3());
            const dist = Math.hypot(c.x - ref0[0], c.y - ref0[1], c.z - ref0[2]);
            if (dist < best) {
              best = dist;
              mesh = o;
            }
          }
          if (best > 0.3) mesh = null;
          if (!mesh) {
            outside.push(`no platform mesh found for the mover at ${mid.toFixed(1)} on seed ${run.seed} (${run.level})`);
            continue;
          }
          const geo = (mesh as Mesh).geometry.getAttribute("position");
          const ref = vgScenePt(L, mid, 0, -0.04);
          const ax = vgScenePt(L, mid, 1, -0.04);
          const across = new Vector3(ax[0] - ref[0], ax[1] - ref[1], ax[2] - ref[2]);
          let lo = Infinity, hi = -Infinity;
          const w = new Vector3();
          for (let k = 0; k < geo.count; k++) {
            w.set(geo.getX(k), geo.getY(k), geo.getZ(k)).applyMatrix4((mesh as Mesh).matrixWorld);
            const a = (w.x - ref[0]) * across.x + (w.y - ref[1]) * across.y + (w.z - ref[2]) * across.z;
            lo = Math.min(lo, a);
            hi = Math.max(hi, a);
          }
          const dl = px(cam, vgScenePt(L, mid, lo, -0.04), vgScenePt(L, mid, m - pw, -0.04));
          const dh = px(cam, vgScenePt(L, mid, hi, -0.04), vgScenePt(L, mid, m + pw, -0.04));
          counts.platform++;
          worst.platform = Math.max(worst.platform, dl, dh);
          if ((dl > 2 || dh > 2) && outside.length < 8) outside.push(`platform at ${mid.toFixed(1)} on seed ${run.seed} (${run.level}) at tick ${s.tick}: ${dl.toFixed(2)} / ${dh.toFixed(2)} px off ±pw round ${m.toFixed(3)}`);
        }
      }
    }
    view.dispose();
  }
  if (outside.length) for (const o of outside) fail(`bounds: ${o}`);
  else if (!counts.dart || !counts.gem || !counts.platform) fail(`bounds: nothing measured (${JSON.stringify(counts)})`);
  else
    pass(
      `bounds: over ${RUNS.length} oracle runs at every level on 375- and 390-px fields, the Dart's tips (${counts.dart.toLocaleString("en-GB")}), the gems ahead (${counts.gem.toLocaleString("en-GB")}) and the sliding platforms (${counts.platform.toLocaleString("en-GB")}) are drawn within 2 px of the sim's bounds (worst px: Dart ${worst.dart.toFixed(2)}, gem ${worst.gem.toFixed(2)}, platform ${worst.platform.toFixed(2)})`,
    );
}

// ----------------------------------------------------------------------------------------------- 4. observe only
{
  let draws = 0;
  const bad: string[] = [];
  for (const run of RUNS) {
    const game = vertigoGameFor(run.level, run.rev);
    const r = makeArcadeRun<VgState, VgCheckpoint>({ tag: "vertigo", game, checkpoint: vgCheckpoint, keys: VG_CHECKPOINT_KEYS, interval: VG_CHECKPOINT_INTERVAL });
    const { props } = fakeProps();
    let view: ReturnType<typeof vertigoViewOn> | null = null;
    let n = 0;
    const observed = r.replay(run.seed, run.raw, (state) => {
      if (n++ % 3 !== 0) return;
      const before = JSON.stringify(state);
      view ??= vertigoViewOn(fakeHost() as never, props, state);
      view.draw(state, { width: 390, height: 730 }, 2, n * 16);
      draws++;
      if (JSON.stringify(state) !== before && bad.length < 5) bad.push(`seed ${run.seed} (${run.level}): the view changed the state at tick ${state.tick}`);
    });
    (view as ReturnType<typeof vertigoViewOn> | null)?.dispose();
    const server = replayVertigoRun(run.seed, run.raw, run.rev ?? 1, run.level === "normal" ? undefined : run.level);
    const same = observed.score === server.score && observed.state.tick === server.state.tick && JSON.stringify(observed.state) === JSON.stringify(server.state) && (run.rev === 2 && server.score < 200 ? server.finished : server.score === 200);
    if (!same && bad.length < 5) bad.push(`seed ${run.seed} (${run.level}): ${observed.score} at tick ${observed.state.tick} with the view, ${server.score} at tick ${server.state.tick} on the server`);
  }
  if (bad.length) for (const b of bad) fail(`observe only: ${b}`);
  else pass(`observe only: ${RUNS.length} oracle runs (4 a level) replay with the 3D view drawing ${draws.toLocaleString("en-GB")} states: no state changed, and every score (200), final tick and state equals replayVertigoRun's`);
}

// --------------------------------------------------------------------------------------- 5. the switch and loading
{
  if ("vertigo" in THREE_VIEWS) pass("switch: Vertigo has a registered 3D view (shown only where a device turns 3D on)");
  else fail("switch: no 3D view registered for vertigo");
  const gate = readFileSync("src/lib/three/gate.ts", "utf8");
  if (/import\("@\/lib\/three\/games\/vertigo3d"\)/.test(gate)) pass("loading: Vertigo's view (with three.js) is a dynamic import from gate.ts");
  else fail("loading: gate.ts does not load Vertigo's view with a dynamic import");
  const light = ["src/lib/arcade/vertigo.ts", "src/lib/arcade/vertigoView.ts", "src/lib/arcade/vertigo.renderer.ts", "src/lib/arcade/vertigoScene.renderer.ts", "src/puzzles/vertigo.tsx", "src/lib/duel/vertigo.ts"];
  const heavy = light.filter((f) => /from\s+["']three(\/[^"']*)?["']|games\/vertigo3d["']/.test(readFileSync(f, "utf8")));
  if (heavy.length) fail(`loading: ${heavy.join(", ")} import three.js or the 3D view`);
  else pass(`loading: the sim, layout and camera, 2D renderer, scene, stage and replay (${light.length} modules) never import three.js or the 3D view`);
  const stage = readFileSync("src/puzzles/vertigo.tsx", "utf8");
  if (/view3d="vertigo"/.test(stage)) pass("switch: the Vertigo stage asks for its 3D view (the per-game switch decides)");
  else fail("switch: the Vertigo stage does not ask for its 3D view");
}

console.log(failures ? `\nthree-vertigo-check: ${failures} FAIL` : "\nthree-vertigo-check: all PASS");
process.exit(failures ? 1 : 0);
