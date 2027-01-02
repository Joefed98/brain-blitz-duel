/**
 * three-tilt-check (14 Dec 2026, the 3D engine's pilot; no browser): Tilt's 3D view against the rules it must keep.
 *
 *  1. Projection: project → unproject round-trips exactly (on the plane and at heights) under the lean rig at every
 *     roll, and a top-down pose with no lean draws the ground plane 1:1 like the 2D world.
 *  2. The bounds rule (CLAUDE.md rule 3): for every maze of 30 Normal deals and 10 deals at each level, at the 2D
 *     renderer's zoom shrunk only as far as the angled camera needs (tiltFitZoom), with the disc turned and the board
 *     tipped both ways and level, every piece that collides (walls, shut gates with their keyhole plates, pits, keys,
 *     ice and both marbles) is drawn, once projected through the 20° camera onto a 375- and a 390-px-wide arena,
 *     within 2 px of the sim's collision bound projected the same way (each bound a prism the piece's drawn height
 *     tall; marbles, walls, gates, pits and ice both ways; keys at most 2 px outside). Sizes (Joe, 14 Dec 2026): the
 *     marble, the key and the cup are drawn on screen at least as big as the 2D renderer draws them, wherever on the
 *     disc they stand. The props' sizes come from the .glb's own bounds (TILT_3D_BOUNDS), and the manifest is re-read
 *     from public/3d/tilt/tilt.glb here.
 *  3. Observe only (rule 1): recorded runs (the Normal deal's witnesses and each level's) replay through the server with
 *     the real 3D view drawing every state (on a host with no renderer): the state is byte-identical before and after
 *     every draw, and the score, final tick, checkpoints and flag equal replayTiltRun's.
 *  4. The switch and loading: THREE_ENGINE_GAMES is exactly the games signed for 3D (24 Dec 2026), Tilt, Bomb Defusal, Topsy-Turvy, Pull! and Apex have views, the light modules

/**
 *  4. The switch and loading: THREE_ENGINE_GAMES is exactly the games signed for 3D (24 Dec 2026), Tilt, Bomb Defusal, Topsy-Turvy, Pull! and Puck Rush have views, the light modules

/**
 *  4. The switch and loading: THREE_ENGINE_GAMES is exactly the games signed for 3D (24 Dec 2026), Tilt, Bomb Defusal, Topsy-Turvy, Pull! and Vertigo have views, the light modules

/**
 *  4. The switch and loading: THREE_ENGINE_GAMES is exactly the games signed for 3D (24 Dec 2026), Tilt, Bomb Defusal, Topsy-Turvy, Pull! and Outpost have views, the light modules
 *     (gate, view, projection, rig, layout, the stage hook) never import three.js, three.js is imported only under
 *     src/lib/three/, and the stage asks for Tilt's view only on today's stamp.
 *
 *   bun scripts/three-tilt-check.ts
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { BoxGeometry, Color, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, SphereGeometry } from "three";
import { THREE_ENGINE_GAMES, THREE_URL_FLAG_GAMES } from "../src/config/threeConfig";
import { TILT_CHECKPOINT_INTERVAL, TILT_CHECKPOINT_KEYS, TILT_REV_THREE, TILT_X_H, TILT_X_W, tiltCheckpoint, tiltGameFor, tiltLevelGameV13, type TiltCheckpoint, type TiltLevel, type TiltState } from "../src/lib/arcade/tilt";
import { discRadiusX, tiltFillZoom } from "../src/lib/arcade/tiltArt.renderer";
import { makeArcadeRun } from "../src/lib/duel/arcadeRun";
import { replayTiltRun } from "../src/lib/duel/tilt";
import { THREE_VIEWS, threeUrlFlagAllowed } from "../src/lib/three/gate";
import { cameraMatrices, project, topDownPose, unproject, type CameraMatrices, type Vec3 } from "../src/lib/three/projection";
import { leanRig, rigMemory } from "../src/lib/three/rig";
import { applyToThreeCamera, type ThreeHost } from "../src/lib/three/host";
import type { PropSet } from "../src/lib/three/loader";
import { TILT_3D_BOUNDS, TILT_3D_BYTES } from "../src/lib/three/games/tilt3d.data";
import { KEY_PROP_REACH, TILT3D, pieceToDisc, collidingPieces, cupPiece, keyPieces, marblePiece, mazeOf, wallWidthFor, type Piece } from "../src/lib/three/games/tilt3dLayout";
import { TILT_LEAN_DEG, TILT_TIP_MAX_DEG, boardToScene, tiltFitZoom, tiltPose, tiltViewOn } from "../src/lib/three/games/tilt3d";

let failures = 0;
const fail = (msg: string) => {
  failures++;
  console.log(`FAIL ${msg}`);
};
const pass = (msg: string) => console.log(`PASS ${msg}`);
const W = TILT_X_W;
const H = TILT_X_H;

// ------------------------------------------------------------------------------------------------- 1. projection
/** The engine's lean rig at Tilt's angle, rolled (the projection test covers rolled cameras too). */
const MAX_ROLL = 1.6;
function pose(roll: number) {
  const mem = rigMemory();
  mem.v["roll"] = roll;
  return leanRig(mem, W, H, roll / MAX_ROLL, 0, { leanDeg: TILT_LEAN_DEG, maxRollDeg: MAX_ROLL });
}
{
  let worst = 0;
  for (const roll of [-MAX_ROLL, -0.7, 0, 0.9, MAX_ROLL]) {
    const cam = cameraMatrices(pose(roll), W, H);
    for (let i = 0; i < 400; i++) {
      const h = (i % 5) * 4;
      const p: Vec3 = [((i * 37) % W) + 0.25, h, ((i * 91) % H) + 0.5];
      const s = project(cam, p);
      const q = unproject(cam, s.x, s.y, h);
      if (!q) {
        worst = Infinity;
        continue;
      }
      worst = Math.max(worst, Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]));
    }
  }
  if (worst < 1e-6) pass(`projection: unproject(project(p)) = p on 2,000 points at heights 0–16, a ${TILT_LEAN_DEG}° lean and rolls ±${MAX_ROLL}° (worst ${worst.toExponential(1)} px)`);
  else fail(`projection round trip off by ${worst} px`);
  const flat = cameraMatrices(topDownPose(W, H), W, H);
  let off = 0;
  for (const [x, z] of [[0, 0], [W, H], [123, 456], [W / 2, H / 2]] as const) {
    const s = project(flat, [x, 0, z]);
    off = Math.max(off, Math.abs(s.x - x), Math.abs(s.y - z));
  }
  if (off < 1e-6) pass("projection: a top-down pose with no lean draws the ground plane 1:1 (the 2D world's frame)");
  else fail(`projection: the flat pose is off by ${off} px`);
  // three.js's own camera, given the matrices, projects the same.
  const cam3 = new PerspectiveCamera();
  const cm = cameraMatrices(pose(1.1), W, H);
  applyToThreeCamera(cam3, cm);
  let diff = 0;
  for (const p of [[10, 0, 20], [300, 8, 600], [W / 2, 3, H / 2]] as Vec3[]) {
    const v = cam3 ? new (cam3.position.constructor as never as new (x: number, y: number, z: number) => { project(c: PerspectiveCamera): { x: number; y: number } })(p[0], p[1], p[2]).project(cam3) : null;
    const s = project(cm, p);
    if (!v) continue;
    diff = Math.max(diff, Math.abs(((v.x + 1) / 2) * W - s.x), Math.abs(((1 - v.y) / 2) * H - s.y));
  }
  if (diff < 1e-6) pass("projection: three.js's camera, set from projection.ts, projects every point identically");
  else fail(`projection: three.js's camera differs by ${diff} px`);
}

// ------------------------------------------------------------------------------------------- 2. manifest and bounds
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
  const path = "public/3d/tilt/tilt.glb";
  const size = statSync(path).size;
  const got = glbBounds(path);
  let worst = 0;
  for (const [name, b] of Object.entries(TILT_3D_BOUNDS)) {
    const g = got[name];
    if (!g) {
      fail(`manifest: ${name} is not in tilt.glb`);
      continue;
    }
    for (let i = 0; i < 3; i++) worst = Math.max(worst, Math.abs(g.min[i]! - b.min[i]!), Math.abs(g.max[i]! - b.max[i]!));
  }
  if (size !== TILT_3D_BYTES) fail(`manifest: tilt.glb is ${size} bytes, the data file says ${TILT_3D_BYTES}`);
  else if (worst > 1e-3) fail(`manifest: the data file's bounds differ from tilt.glb's by ${worst}`);
  else pass(`manifest: TILT_3D_BOUNDS matches public/3d/tilt/tilt.glb (${size} bytes, ${Object.keys(TILT_3D_BOUNDS).length} props)`);
  const key = TILT_3D_BOUNDS["key"]!;
  const corner = Math.max(...[key.min[0]!, key.max[0]!].flatMap((x) => [key.min[2]!, key.max[2]!].map((z) => Math.hypot(x, z))));
  if (corner <= KEY_PROP_REACH + 1e-6) pass(`bounds: the key prop reaches ${corner.toFixed(3)} of its unit, inside KEY_PROP_REACH ${KEY_PROP_REACH.toFixed(3)}`);
  else fail(`bounds: the key prop reaches ${corner}, past KEY_PROP_REACH ${KEY_PROP_REACH}`);
}

type Box = { left: number; top: number; right: number; bottom: number };
function boxOf(cam: CameraMatrices, pts: Vec3[], rot: number, zoom: number, css: number, tip = 0): Box {
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const p of pts) {
    const s = project(cam, boardToScene(p, rot, zoom, tip));
    left = Math.min(left, s.x * css);
    right = Math.max(right, s.x * css);
    top = Math.min(top, s.y * css);
    bottom = Math.max(bottom, s.y * css);
  }
  return { left, top, right, bottom };
}
/** The prop's bound box corners for a piece, in the disc's frame. */
function drawnCorners(p: Piece): Vec3[] {
  const b = TILT_3D_BOUNDS[p.prop === "gate" ? "wall" : p.prop]!;
  const out: Vec3[] = [];
  // A key is drawn with its dark edge round it (TILT3D.keyOutline times its size): the edge is part of the drawn key.
  const k = p.prop === "key" ? TILT3D.keyOutline : ([1, 1, 1] as const);
  for (const x of [b.min[0]!, b.max[0]!]) for (const y of [b.min[1]!, b.max[1]!]) for (const z of [b.min[2]!, b.max[2]!]) out.push(pieceToDisc(p, [x * k[0], y * k[1], z * k[2]]));
  if (p.plate) {
    // A gate's keyhole plate: a disc of radius `plate` in the bar's own plane, centred on its middle at its top.
    const horizontal = p.scale[0] > p.scale[2];
    const r = p.plate, w = Math.min(p.scale[0], p.scale[2]) / 2;
    for (const a of [-r, r]) for (const y of [TILT3D.gateH - r, TILT3D.gateH + r]) for (const b of [-w, w]) {
      out.push(horizontal ? [p.at[0] + a, y, p.at[2] + b] : [p.at[0] + b, y, p.at[2] + a]);
    }
  }
  return out;
}
function collisionCorners(p: Piece, drawn: Vec3[]): Vec3[] {
  const [x0, z0, x1, z1] = p.bound!;
  const ys = drawn.map((q) => q[1]);
  const y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (p.prop === "marble") {
    // A ball of the sim's radius: its box (the drawn sphere's own box is the same) at its height.
    return [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z) => [x, y, z] as Vec3)));
  }
  return [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z) => [x, y, z] as Vec3)));
}

function deals(): { seed: number; raw: string; level: TiltLevel | null }[] {
  const normal = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/tilt-deal-v13-witness.json.gz")).toString()) as { witnesses: { seed: number; raw: string }[] };
  const levels = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/tilt-level-deal-v13-witness.json.gz")).toString()) as Record<TiltLevel, { seed: number; raw: string }[]>;
  const out: { seed: number; raw: string; level: TiltLevel | null }[] = normal.witnesses.slice(0, 30).map((w) => ({ ...w, level: null }));
  for (const lv of ["easy", "hard", "expert"] as TiltLevel[]) out.push(...levels[lv].slice(0, 10).map((w) => ({ ...w, level: lv })));
  return out;
}
const DEALS = deals();
const gameOf = (level: TiltLevel | null) => (level ? tiltLevelGameV13(level) : tiltGameFor(TILT_REV_THREE));
const CAM = cameraMatrices(tiltPose(), W, H);
const LEANS = [TILT_LEAN_DEG];

{
  let pieces = 0, frames = 0;
  const worst: Record<string, number> = {};
  const outside: string[] = [];
  for (const lean of LEANS) for (const css of [375 / W, 390 / W]) {
    const LCAM = cameraMatrices(tiltPose(lean), W, H);
    for (const d of DEALS) {
      const game = gameOf(d.level);
      const start = game.init(d.seed);
      const mazes = start.list.length;
      for (let level = 0; level < mazes; level++) {
        const m = start.list[level]!;
        const zoom = tiltFitZoom(discRadiusX(m, true), lean);
        const ww = wallWidthFor(zoom);
        if (zoom > tiltFillZoom(discRadiusX(m, true)) + 1e-9) outside.push(`maze zoom above the 2D fill zoom`);
        // A state on this maze: its own marbles where the maze starts them, then moved about the maze's cells.
        const at: TiltState = { ...start, level, keysGot: 0 };
        for (const rotK of [0, 1, 2, 3, 5]) {
          const rot = (rotK / 6) * Math.PI * 2 + 0.17;
          for (const tipDeg of [-TILT_TIP_MAX_DEG, 0, TILT_TIP_MAX_DEG]) {
            const tip = (tipDeg * Math.PI) / 180;
            const cam = LCAM;
            frames++;
            for (const p of collidingPieces(at, rot, ww, lean)) {
              pieces++;
              const drawn = drawnCorners(p);
              const a = boxOf(cam, drawn, rot, zoom, css, tip);
              const b = boxOf(cam, collisionCorners(p, drawn), rot, zoom, css, tip);
              const out = Math.max(a.right - b.right, b.left - a.left, a.bottom - b.bottom, b.top - a.top);
              // Short: the drawn footprint (its lowest corners) must cover the collision footprint at that height, so a
              // wall or gate reaches the whole edge it stands on (a gate's plate on top is narrower by design).
              const low = Math.min(...drawn.map((q) => q[1]));
              const fa = boxOf(cam, drawn.filter((q) => q[1] <= low + 1e-9), rot, zoom, css, tip);
              const fb = boxOf(cam, collisionCorners(p, drawn).filter((q) => q[1] <= low + 1e-9), rot, zoom, css, tip);
              const short = Math.max(fb.right - fa.right, fa.left - fb.left, fb.bottom - fa.bottom, fa.top - fb.top);
              const d2 = p.prop === "key" ? out : Math.max(out, short);
              worst[p.prop] = Math.max(worst[p.prop] ?? -Infinity, d2);
              if (d2 > 2 && outside.length < 8) outside.push(`${p.prop} on seed ${d.seed}${d.level ? ` (${d.level})` : ""} maze ${level + 1} at ${lean}°: ${d2.toFixed(2)} px`);
            }
          }
        }
      }
    }
  }
  const line = Object.entries(worst).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(", ");
  if (outside.length) for (const o of outside) fail(`bounds: ${o}`);
  else pass(`bounds: ${pieces.toLocaleString("en-GB")} pieces in ${frames.toLocaleString("en-GB")} views (${DEALS.length} deals, every maze, 5 turns × 3 tips of ±${TILT_TIP_MAX_DEG}°, cameras leaned ${LEANS.join("°, ")}° (default ${TILT_LEAN_DEG}°), 375 and 390 px) drawn within 2 px of their collision bounds (worst CSS px: ${line})`);
}

// The sizes rule (Joe, 14 Dec 2026): the marble, the key and the cup at least as big on screen as the 2D renderer draws
// them (the 2D world scale is its fill zoom), wherever on the disc they stand and however the disc turns and tips.
{
  const FPX = 256;
  let checked = 0;
  const least: Record<string, number> = { marble: Infinity, key: Infinity, cup: Infinity };
  const short: string[] = [];
  for (const lean of LEANS) for (const css of [375 / W, 390 / W]) {
    const CAM = cameraMatrices(tiltPose(lean), W, H);
    const width = (a: Vec3, b: Vec3) => Math.abs(project(CAM, b).x - project(CAM, a).x);
    for (const d of DEALS.slice(0, 12).concat(DEALS.slice(30))) {
      const start = gameOf(d.level).init(d.seed);
      for (let level = 0; level < start.list.length; level++) {
        const m = start.list[level]!;
        const R = discRadiusX(m, true);
        const z3 = tiltFitZoom(R, lean), z2 = tiltFillZoom(R);
        const cs = m.cs / FPX;
        const at: TiltState = { ...start, level, keysGot: 0 };
        for (const rotK of [0, 2, 4]) {
          const rot = (rotK / 6) * Math.PI * 2 + 0.17;
          for (const tipDeg of [-TILT_TIP_MAX_DEG, TILT_TIP_MAX_DEG]) {
            const tip = (tipDeg * Math.PI) / 180;
            const ratio = (name: string, drawn: number, twoD: number) => {
              checked++;
              const k = drawn / twoD;
              least[name] = Math.min(least[name]!, k);
              if (k < 1 - 1e-9 && short.length < 6) short.push(`${name} on seed ${d.seed} maze ${level + 1} at ${lean}°: ${(drawn * css).toFixed(2)} px vs 2D ${(twoD * css).toFixed(2)}`);
            };
            // Marbles: every cell centre (and the corners of the maze), its drawn radius across the screen.
            for (let c = 0; c < m.n * m.n; c += 3) {
              const x = ((c % m.n) + 0.5) * m.cs, y = (Math.trunc(c / m.n) + 0.5) * m.cs;
              const p = marblePiece(m, x, y, "blue");
              const centre = boardToScene(p.at, rot, z3, tip);
              const g = p.scale[0] * z3;
              ratio("marble", width([centre[0] - g, centre[1], centre[2]], [centre[0] + g, centre[1], centre[2]]), 2 * (m.br / FPX) * z2);
            }
            // Keys: the shank's length on screen (tilt.py's key: x −0.99 … 0.84) against the 2D key's 1.66 × size.
            for (const p of keyPieces(m, at, rot, lean)) {
              const along = (u: number): Vec3 => pieceToDisc(p, [u, 0, 0]);
              const a = project(CAM, boardToScene(along(-0.99), rot, z3, tip)), b = project(CAM, boardToScene(along(0.84), rot, z3, tip));
              ratio("key", Math.hypot(b.x - a.x, b.y - a.y), 1.66 * 0.54 * cs * z2);
            }
            // Cups: the brass lip's width across the screen against the 2D cup's outer ring (r + 2.5).
            const cups = [cupPiece(m, m.exit, m.exitDir, "blue")];
            if ((m.exit2 ?? -1) >= 0) cups.push(cupPiece(m, m.exit2!, m.exitDir2!, "amber"));
            for (const p of cups) {
              const centre = boardToScene(p.at, rot, z3, tip);
              const g = p.scale[0] * z3;
              ratio("cup", width([centre[0] - g, centre[1], centre[2]], [centre[0] + g, centre[1], centre[2]]), (2 * p.scale[0] * z2) / TILT3D.cupGrow);
            }
          }
        }
      }
    }
  }
  const line = Object.entries(least).map(([k, v]) => `${k} ×${v.toFixed(3)}`).join(", ");
  if (short.length) for (const o of short) fail(`sizes: ${o}`);
  else pass(`sizes: ${checked.toLocaleString("en-GB")} marbles, keys and cups drawn at least the 2D renderer's size on screen at cameras leaned ${LEANS.join("°, ")}°, every turn and tip of ±${TILT_TIP_MAX_DEG}° (smallest drawn ÷ 2D: ${line})`);
}

// ---------------------------------------------------------------------------------------------- 3. observe only
function fakeProps(): PropSet {
  const mat = () => new MeshStandardMaterial({ color: new Color("#888888") });
  const box = new BoxGeometry(1, 1, 1);
  return new Map([
    ["disc", { geometry: new BoxGeometry(2, 0.06, 2), material: mat() }],
    ["ring", { geometry: new BoxGeometry(2, 0.04, 2), material: mat() }],
    ["wall", { geometry: box, material: [mat(), mat()] }],
    ["ice", { geometry: box, material: [mat(), mat()] }],
    ["pit", { geometry: box, material: [mat(), mat()] }],
    ["marble", { geometry: new SphereGeometry(1), material: mat() }],
    ["cup", { geometry: new SphereGeometry(1), material: [mat(), mat()] }],
    ["key", { geometry: box, material: mat() }],
  ]);
}
function fakeHost(): ThreeHost {
  const scene = new Scene();
  const camera = new PerspectiveCamera();
  let renders = 0;
  return {
    renderer: null as never,
    scene,
    camera,
    lost: false,
    setCamera: (c) => applyToThreeCamera(camera, c),
    render: () => {
      renders++;
    },
    dispose: () => undefined,
    get renders() {
      return renders;
    },
  } as ThreeHost;
}
{
  let runs = 0, draws = 0, ticks = 0;
  const bad: string[] = [];
  for (const d of DEALS) {
    const game = gameOf(d.level);
    const run = makeArcadeRun<TiltState, TiltCheckpoint>({ tag: "tilt", game, checkpoint: tiltCheckpoint, keys: TILT_CHECKPOINT_KEYS, interval: TILT_CHECKPOINT_INTERVAL });
    const view = tiltViewOn(fakeHost(), fakeProps());
    let now = 0;
    const observed = run.replay(d.seed, d.raw, (state) => {
      ticks++;
      if (ticks % 3 !== 0) return;
      const before = JSON.stringify(state);
      now += 50;
      view.draw(state, { width: 390, height: 727 }, 2, now);
      draws++;
      if (JSON.stringify(state) !== before && bad.length < 5) bad.push(`seed ${d.seed}: the view changed the state at tick ${state.tick}`);
    });
    view.dispose();
    const server = replayTiltRun(d.seed, d.raw, TILT_REV_THREE, d.level ?? undefined);
    runs++;
    const same =
      observed.score === server.score &&
      observed.state.tick === server.state.tick &&
      !!observed.flagged === !!server.flagged &&
      JSON.stringify(observed.state) === JSON.stringify(server.state);
    if (!same && bad.length < 5) bad.push(`seed ${d.seed}${d.level ? ` (${d.level})` : ""}: ${observed.score} at tick ${observed.state.tick} with the view, ${server.score} at tick ${server.state.tick} on the server`);
  }
  if (bad.length) for (const b of bad) fail(`observe only: ${b}`);
  else pass(`observe only: ${runs} recorded runs (30 Normal, 10 each Easy, Hard, Expert) replay with the 3D view drawing ${draws.toLocaleString("en-GB")} states: no state changed, and every score, final tick, state and flag equals replayTiltRun's`);
}

// --------------------------------------------------------------------------------------- 4. the switch and loading
{
  // "swerverace" since 31 Dec 2026: Joe asked for Swerve as a real 3D race (swerveRev 6); the older Swerve's own view ("swerve") stays off the list.
  const SIGNED_3D = ["tilt", "minigolf", "pool", "downhill", "freekick", "racing", "slipstream", "curling", "homerun", "bastion", "orbit", "vertigo", "flip", "bullseye", "bintoss", "alleyroll", "puckrush", "swerverace", "allrounder"];
  if (JSON.stringify(THREE_ENGINE_GAMES) === JSON.stringify(SIGNED_3D)) pass(`switch: THREE_ENGINE_GAMES is the games signed for 3D (Joe, 24 Dec 2026), no more and no fewer: ${SIGNED_3D.join(", ")}`);
  else fail(`switch: THREE_ENGINE_GAMES is ${JSON.stringify(THREE_ENGINE_GAMES)}, not ${JSON.stringify(SIGNED_3D)}`);
  // The phone-test URL flag (?3d=tilt): a development build honours it, a production build only for listed games.
  if (THREE_URL_FLAG_GAMES.length === 0 && !threeUrlFlagAllowed("tilt", false) && threeUrlFlagAllowed("tilt", true))
    pass("switch: the ?3d= URL flag is honoured in development builds only (THREE_URL_FLAG_GAMES is empty, so production ignores it)");
  else fail(`switch: the URL flag's production list is ${JSON.stringify(THREE_URL_FLAG_GAMES)} (must be empty), or its rule changed`);
  const views = Object.keys(THREE_VIEWS);
  // New-games batch (19 Dec 2026; pre-approved: follows from adding games): the registered views of every game that brought one, in gate.ts order.
  if (views.join(" ") === "tilt bomb gravity clayshoot downhill slipstream racing rally beat freekick homerun puckrush vertigo orbit flip bastion alleyroll bintoss bullseye swerve swerverace curling minigolf pool divide outpost allrounder") pass("switch: twenty-seven registered views, in order");
  else fail(`switch: 3D views for ${views.join(", ")}`);
  const light = ["src/lib/three/gate.ts", "src/lib/three/view.ts", "src/lib/three/projection.ts", "src/lib/three/rig.ts", "src/lib/three/games/tilt3dLayout.ts", "src/components/puzzles/useArenaThreeView.ts", "src/components/puzzles/ArcadeCanvasStage.tsx", "src/components/duel/RoundIntro.tsx"];
  const heavy = light.filter((f) => /from\s+["']three(\/[^"']*)?["']/.test(readFileSync(f, "utf8")));
  if (heavy.length) fail(`loading: ${heavy.join(", ")} import three.js`);
  else pass(`loading: the light modules (${light.length}) never import three.js`);
  const gate = readFileSync("src/lib/three/gate.ts", "utf8");
  if (/import\("@\/lib\/three\/games\/tilt3d"\)/.test(gate)) pass("loading: Tilt's view (with three.js) is a dynamic import from gate.ts");
  else fail("loading: gate.ts does not load Tilt's view with a dynamic import");
  const importers: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(ts|tsx)$/.test(name) && /from\s+["']three(\/[^"']*)?["']/.test(readFileSync(p, "utf8")) && !p.startsWith("src/lib/three/")) importers.push(p);
    }
  };
  walk("src");
  if (importers.length) fail(`loading: three.js imported outside src/lib/three/: ${importers.join(", ")}`);
  else pass("loading: three.js is imported only under src/lib/three/");
  const stage = readFileSync("src/puzzles/tilt.tsx", "utf8");
  // Changed 22 Dec 2026 (routine consequence of tiltRev 15): tiltRev 15 is drawn in 3D too.
  // Changed with Joe's approval, 19 Dec 2026 (the Strategy redesign build: tiltRev 14's leaned table is drawn in 3D too).
  if (/view3d=\{data\?\.tiltRev === TILT_REV_THREE \|\| lean \? "tilt" : undefined\}/.test(stage) && /const lean = data\?\.tiltRev === TILT_REV_LEAN \|\| data\?\.tiltRev === TILT_REV_PLATES \|\| data\?\.tiltRev === TILT_REV_TIMED;/.test(stage)) pass("switch: the Tilt stage asks for its 3D view on tiltRev 13, 14, 15 and 16 only");
  else fail("switch: the Tilt stage's view3d is not gated on tiltRev 13, 14, 15 and 16");
}

console.log(failures ? `\nthree-tilt-check: ${failures} FAIL` : "\nthree-tilt-check: all PASS");
process.exit(failures ? 1 : 0);
