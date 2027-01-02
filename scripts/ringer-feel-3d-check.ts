/**
 * ringer-feel-3d-check (30 Dec 2026; no browser): Ringer's moving camera (alleyRollRev 5, ringerFeel.renderer.ts) in 3D, on
 * the very models the app ships. Whole runs at every level: each cup, lane pin and ball on the screen is drawn within 2 px of
 * the sim's own size through the frame the marks and the touches use, at the lane, on the way and at the board, and drawing
 * changes no state. sports-looks-3d-check holds the same for rev 4's still camera, and the models' weight.
 */
import { readFileSync } from "node:fs";
import { BufferAttribute, BufferGeometry, Mesh, MeshPhysicalMaterial, PerspectiveCamera, Scene, Vector3, type Object3D } from "three";

import { applyToThreeCamera, type ThreeHost } from "../src/lib/three/host";
import type { LookParts } from "../src/lib/three/games/lookKit3d";
import type { PropSet } from "../src/lib/three/loader";
import type { CameraMatrices } from "../src/lib/three/projection";

let failed = 0;
const ok = (pass: boolean, text: string) => {
  console.log(`${pass ? "PASS" : "FAIL"} ${text}`);
  if (!pass) failed++;
};
const SCREENS = [{ width: 375, height: 615 }, { width: 390, height: 792 }] as const;
/** And a phone whose home bar covers the scenery's foot (Flightpath, Swish and Ringer run on under it; SceneFoot.tsx). */
const FEET = [...SCREENS.map((s) => ({ ...s, foot: 0 })), { width: 390, height: 779, foot: 34 }] as const;

/** The packed file's models, geometry and material names (its pictures are not needed here). */
function models(path: string): LookParts {
  const buf = readFileSync(path);
  const n = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + n).toString("utf8"));
  const bin = buf.subarray(28 + n);
  const T = { 5120: Int8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array } as const;
  const read = (i: number, w: number) => {
    const a = json.accessors[i];
    const v = json.bufferViews[a.bufferView];
    const A = T[a.componentType as 5120];
    const step = (v.byteStride ?? w * A.BYTES_PER_ELEMENT) / A.BYTES_PER_ELEMENT;
    const raw = new A(bin.buffer.slice(bin.byteOffset + v.byteOffset, bin.byteOffset + v.byteOffset + v.byteLength));
    const max = a.normalized ? { 5120: 127, 5122: 32767, 5123: 65535 }[a.componentType as 5120]! : 1;
    return Array.from({ length: a.count * w }, (_, k) => raw[Math.floor(k / w) * step + (k % w)]! / max);
  };
  const props = new Map() as Map<string, { geometry: BufferGeometry; material: MeshPhysicalMaterial | MeshPhysicalMaterial[] }>;
  for (const node of json.nodes) {
    const pos: number[] = [], nrm: number[] = [], uv: number[] = [], idx: number[] = [];
    const g = new BufferGeometry();
    const mats = json.meshes[node.mesh].primitives.map((p: { attributes: Record<string, number>; indices: number; material: number }, m: number) => {
      const base = pos.length / 3;
      read(p.attributes["POSITION"]!, 3).forEach((v, i) => pos.push(v * node.scale[i % 3] + (node.translation?.[i % 3] ?? 0)));
      nrm.push(...read(p.attributes["NORMAL"]!, 3));
      uv.push(...(p.attributes["TEXCOORD_0"] === undefined ? Array(((pos.length / 3 - base) * 2)).fill(0) : read(p.attributes["TEXCOORD_0"], 2)));
      const ix = read(p.indices, 1);
      g.addGroup(idx.length, ix.length, m);
      idx.push(...ix.map((i) => i + base));
      const mat = new MeshPhysicalMaterial();
      mat.name = json.materials[p.material].name;
      return mat;
    });
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute("normal", new BufferAttribute(new Float32Array(nrm), 3));
    g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(idx);
    if (mats.length === 1) g.clearGroups();
    props.set(node.name, { geometry: g, material: mats.length === 1 ? mats[0] : mats });
  }
  return { props: props as unknown as PropSet, pictures: {} };
}

function blindHost(): ThreeHost {
  const camera = new PerspectiveCamera();
  return { renderer: null, scene: new Scene(), camera, lost: false, software: false, setCamera: (c: CameraMatrices) => applyToThreeCamera(camera, c), render: () => undefined, dispose: () => undefined } as unknown as ThreeHost;
}

/** Every vertex of a thing, in the scene. */
function points(o: Object3D): Vector3[] {
  // from the scene down, as a drawn frame does it
  let top = o;
  while (top.parent) top = top.parent;
  top.updateMatrixWorld(true);
  const out: Vector3[] = [];
  o.traverse((m) => {
    if (!(m instanceof Mesh) || !m.visible) return;
    const p = m.geometry.getAttribute("position");
    const ix = m.geometry.index;
    const used = ix ? new Set(ix.array) : null;
    for (let i = 0; i < p.count; i++) if (!used || used.has(i)) out.push(new Vector3().fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld));
  });
  return out;
}
/** Where a thing's own outline falls on the screen, css px, through the host's camera as the view last set it. */
function outline(host: ThreeHost, size: { width: number; height: number }, o: Object3D): { x0: number; x1: number; y0: number; y1: number } {
  const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  host.camera.updateMatrixWorld(true);
  for (const p of points(o)) {
    p.project(host.camera);
    const [x, y] = [((p.x + 1) / 2) * size.width, ((1 - p.y) / 2) * size.height];
    b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
  }
  return b;
}

const A = await import("../src/lib/arcade/alleyroll");
const W = await import("../src/lib/arcade/ringer3");
const L = await import("../src/lib/arcade/ringerLook.renderer");
const { r3Live } = await import("../src/lib/arcade/ringer3.renderer");
const { ringer3OracleEvents } = await import("./ringer3-oracle");
const { ringHallOn } = await import("../src/lib/three/games/ringhall3d");
const F = await import("../src/lib/arcade/ringerFeel.renderer");
type S = import("../src/lib/arcade/ringer3").Ar3State;
const parts = models("public/3d/alleyroll/ringhall.glb");
const R = A.AR_BALL_R / 132;
let off = 0, seen = 0, drawn = 0, near = 0, same = true;
const judge = (...pairs: [number, number][]) => { for (const [a, b] of pairs) off = Math.max(off, Math.abs(a - b)); seen++; };
for (const [k, level] of (["easy", "normal", "hard", "expert"] as const).entries()) {
  const seed = 7 + k;
  const G = W.ringer3Game(level, W.ALLEYROLL_REV_FEEL);
  const at = new Map((ringer3OracleEvents(seed, level, W.ALLEYROLL_REV_FEEL) ?? []).map((e) => [e.t, e]));
  let s = G.init(seed) as S;
  const host = blindHost();
  const view = ringHallOn(host, parts, s) as unknown as { draw(s: unknown, size: object, ratio: number): void; cups: { gold: Object3D; plain: Object3D }[]; balls: Object3D[]; pin: Object3D };
  while (!G.isOver(s)) {
    s = G.step(s, at.get(s.tick + 1) ?? null) as S;
    const before = JSON.stringify(s);
    const size = FEET[Math.floor(s.tick / 23) % 3]!;
    if (r3Live.view) r3Live.view.foot = size.foot;
    view.draw(s, size, 1);
    drawn++;
    if (JSON.stringify(s) !== before) same = false;
    if (s.tick % 23 || G.isOver(s)) continue;
    const now = L.rlFacts(s, r3Live.view!, false);
    const f = F.rl5Frame(s, size, true, now);
    if (F.rl5Follow(s, now).k > 0.9) near++;
    W.ar3Cups(s.r3, s.tick).forEach((q, i) => {
      const c = view.cups[i]!;
      const r = s.r3.catchR + A.AR_BALL_R;
      const ring = Array.from({ length: 48 }, (_, n) => L.rlAt(f, L.rlBoard(q.x / 256 + r * Math.cos((n * Math.PI) / 24), q.y / 256 + r * Math.sin((n * Math.PI) / 24), W.AR3_RING_H)));
      const b = outline(host, size, c.gold.visible ? c.gold : c.plain);
      judge([b.x0, Math.min(...ring.map((p) => p.x))], [b.x1, Math.max(...ring.map((p) => p.x))], [b.y0, Math.min(...ring.map((p) => p.y))]);
    });
    if (s.r3.pinX !== null) {
      const b = outline(host, size, view.pin.children[1]!); // [its shade, its post, its cap]; the camera at the board leaves the lane below the screen
      if (b.y0 < size.height) judge([b.x0, L.rlAt(f, L.rlLane(s.r3.pinX - W.AR3_PIN_R, W.AR3_PIN_Y)).x], [b.x1, L.rlAt(f, L.rlLane(s.r3.pinX + W.AR3_PIN_R, W.AR3_PIN_Y)).x]);
    }
    if (s.phase === A.AR_ROLL || s.phase === A.AR_WAIT) {
      const [x, y] = s.phase === A.AR_WAIT ? [0, 0] : [s.x / 256, s.y / 256];
      const ball = view.balls.find((o) => o.visible)!;
      const b = outline(host, size, ball);
      const c = L.rlBall(f, x, y);
      const r = L.rlPx(f, L.rlLane(x, y, R), R);
      if (s.phase === A.AR_ROLL) judge([b.x0, c.x - r], [b.x1, c.x + r], [b.y0, c.y - r]);
      else judge([b.x1 - b.x0, 2 * r]);
    }
  }
}
ok(off <= 2 && near >= 10, `Ringer 3D bounds: ${seen.toLocaleString("en-GB")} cups, pins and balls within ${off.toFixed(2)} px of the sim's, ${near} times with the camera at the board`);
ok(same, `Ringer 3D observe: ${drawn.toLocaleString("en-GB")} states of 4 runs drawn, none changed`);

console.log(failed ? `FAIL ringer-feel-3d-check: ${failed} failed` : "PASS ringer-feel-3d-check");
process.exit(failed ? 1 : 0);
