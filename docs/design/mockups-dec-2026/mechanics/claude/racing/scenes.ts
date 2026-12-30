/** Apex's three ideas on its own mountain circuit: its car, road and rivals, with the driving set out here. Places are segments round the lap and metres across the road (+ right). */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as T from "three";
import type { Scene, Three } from "../_rig/mech";
import { clamp, ease, keys, lin, mix, rand, type G } from "../_rig/kit";
import { setRacingGhosts, racingSteerThrow } from "../../../../../../src/lib/arcade/racing.renderer";
import { racingTrackOf } from "../../../../../../src/lib/arcade/racing";
import { headingAt, LAT_M, pointAt, racingPath } from "../../../../../../src/lib/three/games/racing3dLayout";
import { CAR6_SCALE, WHEEL6 } from "../../../../../../src/lib/three/games/racing6Layout";
import { Footballer, loadFaces } from "../../../../../../src/lib/three/games/footballers";
import { FREEKICK_3D_URL } from "../../../../../../src/lib/three/games/freekick3d.data";
import { loadProps } from "../../../../../../src/lib/three/loader";
import type { Pose } from "../../../../../../src/lib/three/games/athleteRig";

const SEG = 4096, LAP = 1290, SEED = 1318705115;
const path = racingPath(racingTrackOf({ seed: SEED, rev: 6 } as never));
const P = (n: number, x: number, up = 0) => new T.Vector3(...pointAt(path, n * SEG, x / LAT_M, up));
const H = (n: number) => headingAt(path, n * SEG);

/** A drive: speed (segments a second) by time, run along from a start. */
function drive(from: number, speed: [number, number][], secs: number) {
  const N = 600, at = [from];
  for (let i = 1; i <= N; i++) at.push(at[i - 1]! + (lin(((i - 0.5) / N) * secs, speed) * secs) / N);
  return { n: (t: number) => { const f = clamp(t / secs) * N, i = Math.min(N - 1, Math.floor(f)); return mix(at[i]!, at[i + 1]!, f - i); }, v: (t: number) => lin(t, speed) };
}
interface Car { n(t: number): number; v(t: number): number; x(t: number): number }
interface Stick { steer(t: number): number; pedal(t: number): number; down(t: number): boolean }
const BASE = { x: 195, y: 716 };

const edit = (c: Car, k: Stick, rival: ((t: number) => { n: number; x: number } | null) | null, base = 0) => (s: any, t: number) => {
  s.s = Math.round(c.n(t) * SEG); s.x = Math.round(c.x(t) / LAT_M); s.v = Math.round((c.v(t) * SEG) / 60); s.steer = Math.round(k.steer(t)); s.wheel = s.steer; s.pedal = Math.round(k.pedal(t));
  s.off = 0; s.wall = 0; s.finishTick = 0; s.acted = 1; s.push = 0; s.alt = 0; s.contacts = 0; s.sector = Math.floor(s.s / ((LAP * SEG) / 4)); s.tick = 1200 + Math.round(t * 60) + base;
  const r = rival?.(t); setRacingGhosts(r ? [{ name: "", colour: "#5FC4FF", s: r.n * SEG, x: r.x / LAT_M }] : []);
};
const hooks = (k: Stick, slide?: (t: number) => number): Scene["hooks"] => ({
  "racing.racingGhostsNow": (orig) => orig(),
  "racing6Hud.drawRacing6Hud": (orig, [c, box, s, hud], t) => {
    orig(c, box, k.down(t) ? { ...s } : s, { ...hud, tags: [] });
  },
  "racing.racingStickOrigin": (_o, _a, t) => (k.down(t) ? { x: BASE.x, y: BASE.y - 52 } : null),
  "racing6Layout.car6Attitude": (orig, a, t) => { const o = orig(...a); return slide ? { ...o, slide: slide(t) } : o; },
  "arcadeFx.paint": () => undefined,
});
/** The thumb on the stick, with the way it has just come. */
function thumb(g: G, k: Stick, t: number, back = 0.3) {
  const at = (u: number): [number, number] => [BASE.x + (k.steer(u) / 100) * racingSteerThrow(6), BASE.y - (k.pedal(u) / 100) * 46];
  if (!k.down(t)) return;
  const from: [number, number][] = [];
  for (let u = t - back; u < t; u += back / 6) if (u > 0 && k.down(u)) from.push(at(u));
  const p = at(t), moved = from.length && Math.hypot(p[0] - from[0]![0], p[1] - from[0]![1]) > 9;
  g.thumb(p[0], p[1], { down: true, from: moved ? from : undefined });
}

/** The player's car as it stands, to lean, lift and turn. */
function car(k: Three, c: Car, t: number) {
  const rolls = k.find((o) => o.type === "Group" && o.userData["side"] !== undefined), at = P(c.n(t), c.x(t));
  const roots = [...new Set(rolls.map((r) => r.parent!.parent!.parent!))], root = roots.filter((r) => r.visible).sort((a, b) => a.position.distanceTo(at) - b.position.distanceTo(at))[0]!;
  return { root, rolls: rolls.filter((r) => r.parent!.parent!.parent === root) };
}
/** A strip on the road between two sides, along the road. */
function strip(k: { group: T.Object3D }, n0: number, n1: number, a: (n: number) => number, b: (n: number) => number, up: number, m: T.Material, step = 0.5) {
  const pos: number[] = [], uv: number[] = [], ix: number[] = [], N = Math.max(1, Math.ceil((n1 - n0) / step));
  for (let i = 0; i <= N; i++) {
    const n = mix(n0, n1, i / N), A = P(n, a(n), up), B = P(n, b(n), up);
    pos.push(A.x, A.y, A.z, B.x, B.y, B.z); uv.push(0, n * 0.35, 1, n * 0.35);
    if (i) { const q = i * 2; ix.push(...(a(n) < b(n) ? [q - 2, q - 1, q, q - 1, q + 1, q] : [q - 2, q, q - 1, q - 1, q, q + 1])); }
  }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const nn = g.getAttribute("normal"); for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0);
  const x = new T.Mesh(g, m); x.receiveShadow = true; x.renderOrder = 3; k.group.add(x); return x;
}
const paint = (colour: string, o: Partial<T.MeshStandardMaterialParameters> = {}) => new T.MeshStandardMaterial({ color: colour, roughness: 0.85, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, ...o });
let tar: T.CanvasTexture | null = null;
const tarmac = () => {
  if (tar) return tar;
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!, r = rand(3);
  g.fillStyle = "#6b6f86"; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2600; i++) { const v = 88 + r() * 48; g.fillStyle = `rgba(${v},${v + 3},${v + 22},.55)`; g.fillRect(r() * 128, r() * 128, 1 + r() * 2, 1 + r() * 3); }
  tar = new T.CanvasTexture(c); tar.wrapS = tar.wrapT = T.RepeatWrapping; tar.repeat.set(3, 1); tar.colorSpace = T.SRGBColorSpace; return tar;
};
const RUBBER = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
/** Rubber laid by the rear tyres from one time to another. */
function rubber(k: Three, c: Car, from: number, to: number, a: number, yaw: (t: number) => number = () => 0) {
  if (to <= from) return;
  for (const q of [-1, 1]) {
    const pos: number[] = [], col: number[] = [], ix: number[] = [], N = 60;
    for (let i = 0; i <= N; i++) {
      const u = mix(from, to, i / N), n = c.n(u), h = H(n) + yaw(u), m = P(n, c.x(u), 0.03), f = new T.Vector3(Math.sin(h), 0, -Math.cos(h)), r = new T.Vector3(Math.cos(h), 0, Math.sin(h));
      m.addScaledVector(f, -1.72 * CAR6_SCALE).addScaledVector(r, q * WHEEL6.x * CAR6_SCALE);
      for (const e of [-1, 1]) { pos.push(m.x + r.x * e * 0.17, m.y, m.z + r.z * e * 0.17); col.push(0.02, 0.02, 0.03, a * ease(i / N, 0, 0.25)); }
      if (i) { const j = i * 2; ix.push(j - 2, j - 1, j, j - 1, j + 1, j); }
    }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new T.Float32BufferAttribute(col, 4)); g.setIndex(ix);
    const m = new T.Mesh(g, RUBBER.clone()); m.renderOrder = 4; m.frustumCulled = false; k.group.add(m);
  }
}

/* ================ A: box, box ================ */
const props = await loadProps(FREEKICK_3D_URL), faces = await loadFaces();
const BOX = LAP + 3, LANE = -7.5, STOP = 2.3, GO = 3.45;
const inRun = drive(0, [[0, 42], [0.3, 42], [STOP, 0]], STOP), START = BOX - inRun.n(STOP);
const A: Car = {
  n: (t) => (t < STOP ? START + inRun.n(t) : t < GO ? BOX : BOX + 9.4 * (t - GO) ** 2),
  v: (t) => (t < STOP ? inRun.v(t) : t < GO ? 0 : 18.8 * (t - GO)),
  x(t) { const n = this.n(t) - LAP; return n < 6 ? mix(-0.6, LANE, ease(n, -44, -21)) : mix(LANE, -2.4, ease(n, 9, 26)); },
};
const aStick: Stick = {
  steer: (t) => { const n = A.n(t) - LAP; return -62 * ease(n, -47, -40) * (1 - ease(n, -35, -29)) + 40 * ease(n, -29, -25) * (1 - ease(n, -22, -19)) + 45 * ease(n, 8, 12) * (1 - ease(n, 16, 20)); },
  pedal: (t) => (t < 0.3 ? mix(100, -100, ease(t, 0.12, 0.42)) : t < GO - 0.1 ? -100 : mix(-100, 100, ease(t, GO - 0.1, GO + 0.08))),
  down: () => true,
};
const crew = [0, 1, 2, 3, 4].map((i) => new Footballer(props, faces, i % 4, { shirt: "#16255c", trim: "#e2b04a", shorts: "#16255c", socks: "#16255c", shoe: "#0d1020", glove: "#e2b04a" } as never, true, true));
const helmet = new T.MeshPhysicalMaterial({ color: "#c81a2c", roughness: 0.25, clearcoat: 1 }), visor = new T.MeshPhysicalMaterial({ color: "#0b0e18", roughness: 0.08, metalness: 0.3 });
crew.forEach((f) => { const h = new T.Group(), a = new T.Mesh(new T.SphereGeometry(0.155, 24, 18), helmet), b = new T.Mesh(new T.SphereGeometry(0.158, 24, 12, 0.6, 1.94, 1.15, 0.62), visor); a.scale.set(0.95, 1.08, 1.1); b.scale.copy(a.scale); a.castShadow = true; h.add(a, b); h.name = "hat"; f.g.add(h); f.g.traverse((o) => (o.userData["keep"] = true)); });
/** Down on both knees at a wheel, the gun or the tyre in his hands; `r` how far he leans back from it. */
const kneel = (r: number, b: number): Pose => ({
  pelvis: [0, 0.47, -0.1 - r * 0.12], hips: [0, 14 - r * 10, 0], chest: [0, 30 - r * 24, 0], head: [0, 16 - r * 10, 0],
  footL: [0.19, 0.09, -0.5], footR: [-0.19, 0.09, -0.5], footrotL: [10, 110, 0], footrotR: [-10, 110, 0], kneeL: [0.3, -0.4, 1], kneeR: [-0.3, -0.4, 1],
  handL: [0.2, 0.46 + b * 0.02, 0.5 - r * 0.12], handR: [-0.2, 0.46 - b * 0.02, 0.5 - r * 0.12], elbowL: [1, -0.4, -0.4], elbowR: [-1, -0.4, -0.4],
  palmL: [[-0.2, 0, 1], [-1, 0, -0.1]], palmR: [[0.2, 0, 1], [1, 0, -0.1]],
});
const stand = (w: number): Pose => ({
  pelvis: [0, 0.92, 0], chest: [0, 6, 0], head: [0, 4, 0], footL: [0.17, 0.085, 0.05], footR: [-0.17, 0.085, -0.05], footrotL: [10, 0, 0], footrotR: [-10, 0, 0],
  handL: [0.34, mix(0.95, 1.75, w), mix(0.18, 0.2, w)], handR: [-0.28, 0.98, 0.12], elbowL: [0.7, -0.4, -0.6], elbowR: [-0.7, -0.2, -0.7],
});
const SOFT = "#ff2a44";
/** The two red bands round a soft tyre's shoulders. */
const BAND = new T.MeshStandardMaterial({ color: SOFT, emissive: SOFT, emissiveIntensity: 0.5, roughness: 0.6, side: T.DoubleSide }), HOOP = [-0.13, 0.13].map((e) => new T.CylinderGeometry(0.3635, 0.3635, 0.036, 40, 1, true).rotateZ(Math.PI / 2).translate(e, 0, 0));
function bands(k: Three, wheel: T.Object3D | T.Matrix4) {
  const w = wheel instanceof T.Matrix4 ? wheel : wheel.matrixWorld;
  for (const h of HOOP) { const b = new T.Mesh(h, BAND); b.userData["keep"] = true; b.matrixAutoUpdate = false; b.matrix.copy(w); k.group.add(b); }
}
const h = H(BOX), fw = new T.Vector3(Math.sin(h), 0, -Math.cos(h)), rt = new T.Vector3(Math.cos(h), 0, Math.sin(h)), mid = P(BOX, LANE);
const on = (along: number, across: number, up = 0) => mid.clone().addScaledVector(fw, along).addScaledVector(rt, across).setY(mid.y + up);
const LAMP = { on: { red: new T.MeshBasicMaterial({ color: "#ff2f3f", fog: false, toneMapped: false }), green: new T.MeshBasicMaterial({ color: "#38f08a", fog: false, toneMapped: false }) }, off: new T.MeshBasicMaterial({ color: "#161a2a", fog: false }) };
let yard: { group: T.Group; red: T.Mesh; green: T.Mesh; tone: T.PointLight } | null = null;
/** What never moves: the pit lane, the painted box, the lamp on its arm and the light over it. */
function lane() {
  if (yard) return yard;
  const k = { group: new T.Group() };
  const L = LAP;
  strip(k, L - 40, L + 34, () => -5, (n) => -mix(5.4, 9.62, ease(n, L - 40, L - 26) * (1 - ease(n, L + 16, L + 34))), 0.03, paint("#8a90b4", { map: tarmac(), roughness: 0.94 }));
  const white = paint("#eef1fb", { emissive: "#eef1fb", emissiveIntensity: 0.12 }), gold = paint("#f2b632", { emissive: "#f2b632", emissiveIntensity: 0.35 });
  strip(k, L - 20, L + 12, () => -5.42, () => -5.62, 0.04, white);
  // The box: its two sides, the bar the nose stops at and the marks for the front tyres.
  const f = 2.9, r = 2.75, n0 = BOX - r / 1.852, n1 = BOX + f / 1.852;
  for (const x of [LANE - 1.62, LANE + 1.62]) strip(k, n0, n1, () => x - 0.07, () => x + 0.07, 0.042, gold);
  strip(k, n1 - 0.05, n1 + 0.07, () => LANE - 1.69, () => LANE + 1.69, 0.042, gold);
  for (const s of [-1, 1]) { const w = BOX + (WHEEL6.front * CAR6_SCALE + 0.55) / 1.852; strip(k, w, w + 0.1, () => LANE + s * 0.72, () => LANE + s * 1.5, 0.042, gold); }

  // The box's lamp on its arm over the lane: red while they work, green to go.
  const steel = new T.MeshStandardMaterial({ color: "#262c44", roughness: 0.5, metalness: 0.6 });
  const pole = new T.Mesh(new T.CylinderGeometry(0.06, 0.07, 3.5, 12), steel); pole.position.copy(on(4.4, -2.55, 1.75)); pole.castShadow = true;
  const arm = new T.Mesh(new T.BoxGeometry(2.7, 0.09, 0.09), steel); arm.position.copy(on(4.4, -1.25, 3.42)); arm.rotation.y = -h;
  const head = new T.Mesh(new T.BoxGeometry(0.95, 0.44, 0.16), steel); head.position.copy(on(4.4, 0, 3.24)); head.rotation.y = -h; head.castShadow = true;
  k.group.add(pole, arm, head);
  const lens = [-1, 1].map((s) => { const l = new T.Mesh(new T.CircleGeometry(0.16, 24), LAMP.off); l.position.copy(on(4.3, s * 0.22, 3.24)); l.rotation.y = -h; k.group.add(l); return l; });
  const pool = new T.PointLight("#fff1d6", 34, 13, 1.6); pool.position.copy(on(0.5, -0.4, 4.6)); k.group.add(pool);
  const tone = new T.PointLight("#ff2f3f", 7, 6, 1.6); tone.position.copy(on(3.8, 0, 2.9)); k.group.add(tone);
  k.group.traverse((o) => (o.userData["keep"] = true));
  return (yard = { group: k.group, red: lens[0]!, green: lens[1]!, tone });
}
function pits(k: Three, t: number) {
  const faceTo = (d: T.Vector3) => Math.atan2(d.x, d.z);
  const wheelZ = [WHEEL6.front * CAR6_SCALE, WHEEL6.rear * CAR6_SCALE], off = ease(t, STOP + 0.1, STOP + 0.3), fresh = ease(t, STOP + 0.42, STOP + 0.68), done = ease(t, STOP + 0.72, STOP + 0.92);
  const it = car(k, A, t), jack = 0.09 * ease(t, STOP + 0.02, STOP + 0.14) * (1 - ease(t, STOP + 0.8, STOP + 0.94));
  it.root.position.y += jack; it.root.updateMatrixWorld(true);
  const soft = t > STOP + 0.68, gone = t > STOP + 0.1 && !soft;
  for (const roll of it.rolls) roll.visible = !gone;
  if (soft) for (const roll of it.rolls) bands(k, roll);
  // Each wheel's man: the old tyre comes away past him, the new one goes on.
  const spare = (m: T.Matrix4, red: boolean) => { for (const c of it.rolls[0]!.children as T.Mesh[]) { const q = new T.Mesh(c.geometry, c.material); q.userData["keep"] = true; q.castShadow = true; q.matrixAutoUpdate = false; q.matrix.copy(m); k.group.add(q); } if (red) bands(k, m); };
  let i = 0;
  for (const side of [-1, 1]) for (const z of wheelZ) {
    const hub = side * WHEEL6.x * CAR6_SCALE, r0 = WHEEL6.r * CAR6_SCALE, place = (across: number, along: number, up: number, tip = 0) => new T.Matrix4().compose(on(along, across, up), new T.Quaternion().setFromEuler(new T.Euler(0, -h + (side > 0 ? 0 : Math.PI), tip, "YXZ")), new T.Vector3(CAR6_SCALE, CAR6_SCALE, CAR6_SCALE));
    const rest = side * (side < 0 ? 1.72 : 2.35), back = z - Math.sign(z) * 0.86;
    if (gone && t < STOP + 0.42) spare(place(mix(hub, hub + side * 0.42, off), mix(z, back, ease(off, 0.5, 1)), r0 + jack), false);
    else if (t >= STOP + 0.42 && t < GO + 1.2) spare(place(mix(hub + side * 0.42, rest, fresh), back, r0), false);
    // The new one waits beside him, red-banded, then goes on.
    if (!soft) spare(place(mix(rest, hub, fresh), mix(z + 0.78, z, ease(fresh, 0, 0.7)), r0 + jack * fresh), true);
    const m = crew[i++]!, stepOut = (side < 0 ? 1.0 : 1.12) + 0.16 * done, at = on(z, side * (WHEEL6.x * CAR6_SCALE + stepOut)), d = rt.clone().multiplyScalar(-side);
    const o = m.pose(kneel(done, Math.sin(t * 40 + i) * (t > STOP && t < STOP + 0.8 ? 1 : 0)));
    m.put(at.x, at.y + 0.03, at.z, faceTo(d), 0.92);
    hat(m, o); k.group.add(m.g);
  }
  // The man on the wall side ahead, his arm up when it is clear to go.
  const m = crew[4]!, at = on(5.1, -1.35), o = m.pose(stand(ease(t, GO - 0.16, GO + 0.02) * (1 - ease(t, GO + 0.7, GO + 1))));
  m.put(at.x, at.y + 0.03, at.z, faceTo(fw.clone().multiplyScalar(-1)), 0.96); hat(m, o); k.group.add(m.g);
  const y = lane(), go = t >= GO - 0.12;
  y.red.material = go ? LAMP.off : LAMP.on.red; y.green.material = go ? LAMP.on.green : LAMP.off; y.tone.color.set(go ? "#38f08a" : "#ff2f3f");
  k.group.add(y.group);
}
function hat(m: Footballer, o: any) { const h = m.g.getObjectByName("hat")!, p = o.pos["head"], r = o.G["head"]; const M = new T.Matrix4().set(r[0], r[1], r[2], 0, r[3], r[4], r[5], 0, r[6], r[7], r[8], 0, 0, 0, 0, 1); h.quaternion.setFromRotationMatrix(M); h.position.set(p[0], p[1], p[2]).add(new T.Vector3(0, 0.085, 0.025).applyQuaternion(h.quaternion)); }
/** The tyres' life, in a dial like the speed's, over it. */
function tyreDial(g: G, life: number, soft: boolean, pop: number) {
  const c = g.c, x = 41, y = g.H - 109, r = 24;
  c.save(); c.fillStyle = "rgba(9,14,32,.62)"; c.beginPath(); c.arc(x, y, 28, 0, 7); c.fill();
  c.lineWidth = 4; c.lineCap = "round"; c.strokeStyle = "rgba(238,242,255,.24)"; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
  c.strokeStyle = soft ? "#FF4A5E" : "#C3CDE6"; if (soft) { c.shadowColor = "#FF4A5E"; c.shadowBlur = 7 + 14 * pop; } c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * life); c.stroke(); c.shadowBlur = 0;
  // A tyre seen from its side.
  c.fillStyle = "#10141f"; c.beginPath(); c.arc(x, y, 14.5, 0, 7); c.fill(); c.lineWidth = 2.2; c.strokeStyle = soft ? "#FF4A5E" : "#69738f"; c.beginPath(); c.arc(x, y, 11.6, 0, 7); c.stroke();
  c.fillStyle = "#aeb7cf"; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); c.strokeStyle = "#10141f"; c.lineWidth = 1.6; for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7); c.stroke(); }
  c.restore();
}

/* ================ B: trail the brake ================ */
const bRun = drive(787, [[0, 40], [0.45, 40], [1.15, 24], [1.9, 17.5], [2.5, 18.5], [3.1, 25], [4.4, 40]], 4.4);
const B: Car = { ...bRun, x: (t) => { const n = bRun.n(t); return n < 834 ? mix(-3.3, 3.5, ease(n, 811, 834)) : mix(3.5, -2.8, ease(n, 836, 866)); } };
const bStick: Stick = {
  steer: (t) => keys(t, [[0.95, 0], [1.35, 62], [1.8, 100], [2.45, 88], [3, 34], [3.4, 0]]),
  pedal: (t) => keys(t, [[0.3, 100], [0.5, -100], [0.98, -100], [1.35, -72], [1.8, -34], [2.2, 0], [2.6, 60], [3, 100]]),
  down: () => true,
};
/** How far the nose is ahead of the road. */
const bYaw = (t: number) => 0.4 * ease(t, 1.05, 1.75) * (1 - ease(t, 2.2, 2.95));
const bRival = (t: number) => { const r = drive(797, [[0, 38], [0.2, 36], [0.95, 17], [2.3, 15.5], [3, 18], [4.4, 28]], 4.4), n = r.n(t); return { n, x: n < 832 ? mix(-2.9, -0.6, ease(n, 815, 832)) : mix(-0.6, -3.1, ease(n, 834, 850)) }; };

/* ================ C: take the kerb ================ */
const cRun = drive(236, [[0, 21], [2.05, 21], [2.35, 17], [3.2, 9.5], [4.4, 11]], 4.4);
const K1 = 256, K2 = 277;
const cT = (n: number) => { let a = 0, b = 4.4; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (cRun.n(m) < n) a = m; else b = m; } return a; };
const T1 = cT(K1), T2 = cT(K2);
const C: Car = { ...cRun, x: (t) => { const n = cRun.n(t); return n < K1 ? mix(2.6, -4.3, ease(n, 239, K1 - 1)) : n < K2 ? mix(-4.3, 5.15, ease(n, K1 + 3, K2)) : mix(5.15, -6.6, ease(n, K2 + 0.4, K2 + 17)); } };
const cStick: Stick = {
  steer: (t) => keys(t, [[0.1, 0], [0.4, -70], [T1 - 0.05, -40], [T1 + 0.25, 70], [T2 - 0.2, 100], [T2, 95], [T2 + 0.3, -90], [T2 + 0.9, 60], [4, 20]]),
  pedal: (t) => (t < T2 ? 70 : keys(t, [[T2, 70], [T2 + 0.3, -60], [3.6, -20], [4.1, 60]])),
  down: () => true,
};
/** The raised yellow kerb behind the painted one: a row of low humps, lit and casting. */
function sausage(k: Three, from: number, to: number, side: number) {
  const m = new T.MeshStandardMaterial({ color: "#f0b42a", roughness: 0.62 }), at: T.Matrix4[] = [], n = Math.round((to - from) / 0.62);
  for (let i = 0; i <= n; i++) { const q = mix(from, to, i / n), p = P(q, side * 5.68, 0.02); at.push(new T.Matrix4().compose(p, new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -H(q)), new T.Vector3(1, 1, 1))); }
  const g = new T.CapsuleGeometry(0.15, 0.62, 6, 14).rotateX(Math.PI / 2).scale(1.15, 0.8, 1), x = new T.InstancedMesh(g, m, at.length); at.forEach((a, i) => x.setMatrixAt(i, a)); x.castShadow = x.receiveShadow = true; x.frustumCulled = false; k.group.add(x);
}
/** He keeps to the road: caught at the first kerb, and past again when the second throws you. */
const cR = drive(245, [[0, 12], [1.9, 12], [2.1, 32], [2.8, 30], [4.4, 22]], 4.4), cRival = (t: number) => { const n = cR.n(t); return { n, x: n < 262 ? mix(2.7, 0.9, ease(n, 246, 256)) : mix(0.9, 2.2, ease(n, 262, 276)) }; };
const cShake = (t: number, at: number, w: number) => clamp(1 - Math.abs(t - at) / w);
/** Two wheels up: how far the car rolls (+ its left side up) and rises. */
const cLean = (t: number) => ({ roll: 0.085 * ease(t, T1 - 0.22, T1 - 0.05) * (1 - ease(t, T1 + 0.12, T1 + 0.3)) - keys(t, [[T2 - 0.12, 0], [T2 + 0.06, 0.2], [T2 + 0.3, 0.26], [T2 + 0.55, 0], [T2 + 0.68, -0.05], [T2 + 0.85, 0]]), up: 0.1 * cShake(t, T1 + 0.02, 0.22) + keys(t, [[T2 - 0.12, 0], [T2 + 0.06, 0.16], [T2 + 0.28, 0.5], [T2 + 0.55, 0], [T2 + 0.66, 0.06], [T2 + 0.78, 0]]), yaw: keys(t, [[T2, 0], [T2 + 0.35, -0.42], [T2 + 0.8, -0.5], [T2 + 1.5, -0.08], [4.4, 0]]) });
const wheelAt = (g: G, c: Car, t: number, side: number, along: number): [number, number, number] => { const n = c.n(t), h = H(n), p = P(n, c.x(t), 0.12), f = [Math.sin(h), -Math.cos(h)], q = side * (WHEEL6.x + 0.1) * CAR6_SCALE; return g.at3(p.x + f[0]! * along - f[1]! * q, p.y, p.z + f[1]! * along + f[0]! * q); };

export default [
  {
    id: "a", secs: 5.2, stills: [0.55, 1.45, 2.38, 2.62, 3.72, 5], settle: 14, tick: (t) => 1200 + t * 60,
    edit: edit(A, aStick, (t) => ({ n: BOX + 2 + 22 * (t - 3.75), x: 1.1 })), hooks: hooks(aStick, (t) => (t > GO && t < GO + 0.9 ? 0.55 : 0)),
    three(k, t) { pits(k, t); rubber(k, A, 1.5, Math.min(t, STOP), 0.55); if (t > GO) rubber(k, A, GO, Math.min(t, GO + 0.8), 0.8); },
    art(g, t) {
      thumb(g, aStick, t);
      const soft = t > STOP + 0.68;
      tyreDial(g, soft ? 1 - 0.05 * ease(t, GO, 5.2) : 0.16, soft, soft ? clamp(1 - (t - STOP - 0.68) / 0.5) : 0);
      // The wheel guns' sparks.
      for (const [d, s] of [[0.08, 1], [0.6, 2]] as const) { const age = t - STOP - d; if (age > 0 && age < 0.3) for (const [side, z] of [[-1, WHEEL6.rear], [1, WHEEL6.rear]] as const) { const p = wheelAt(g, A, STOP, side, z * CAR6_SCALE); g.sparks(p[0], p[1] - 16, age, "#FFD08A", 9, 110, s + side); } }
    },
  },
  {
    id: "b", secs: 4.4, stills: [0.3, 0.85, 1.4, 1.9, 2.4, 3.5], settle: 14, tick: (t) => 1200 + t * 60,
    edit: edit(B, bStick, bRival), hooks: hooks(bStick, (t) => 0.5 * ease(t, 1.1, 1.5) * (1 - ease(t, 2, 2.5))),
    three(k, t) { const { root } = car(k, B, t); root.rotation.y -= bYaw(t); root.updateMatrixWorld(true); rubber(k, B, 0.5, Math.min(t, 2.5), 0.6, bYaw); },
    art(g, t) {
      const hot = clamp(-bStick.pedal(t) / 100) * ease(t, 0.45, 0.9);
      // The front discs, glowing as long as the brake is on.
      if (hot > 0.02) for (const s of [-1, 1]) { const n = B.n(t), h = H(n) + bYaw(t), p = P(n, B.x(t), 0.36), a = WHEEL6.front * CAR6_SCALE, q = s * 0.62 * CAR6_SCALE, v = g.at3(p.x + Math.sin(h) * a + Math.cos(h) * q, p.y, p.z - Math.cos(h) * a + Math.sin(h) * q); g.glow(v[0], v[1], v[2] * 0.42, "#FF7A2A", 0.75 * hot); }
      thumb(g, bStick, t, 0.7);
    },
  },
  {
    id: "c", secs: 4.4, stills: [0.35, T1 + 0.01, T1 + 0.42, T2 + 0.03, T2 + 0.26, T2 + 1.6], settle: 14, tick: (t) => 1200 + t * 60,
    edit(s, t) { edit(C, cStick, cRival)(s, t); s.off = t > T2 + 0.62 ? 1 : 0; }, hooks: hooks(cStick, (t) => (t > T2 + 0.55 && t < T2 + 1.3 ? 0.5 : 0)),
    three(k, t) {
      sausage(k, K1 - 5, K1 + 5, -1); sausage(k, K2 - 5, K2 + 5, 1);
      const { root } = car(k, C, t), l = cLean(t), w = 1.21;
      root.rotation.y -= l.yaw; root.rotation.z = l.roll; root.position.y += l.up + Math.abs(Math.sin(l.roll)) * w * 0.5;
      root.updateMatrixWorld(true);
    },
    art(g, t) {
      for (const [at, side, n] of [[T1 - 0.02, -1, 14], [T2 + 0.02, 1, 34], [T2 + 0.56, -1, 22]] as const) { const age = t - at; if (age > 0 && age < 0.55) { const p = wheelAt(g, C, at + age * 0.7, side, WHEEL6.rear * CAR6_SCALE); g.sparks(p[0], p[1], age, "#FFC36A", n, 190, n); if (age < 0.16) g.glow(p[0], p[1], 40, "#FFB04A", 0.55 * (1 - age / 0.16)); } }
      thumb(g, cStick, t);
    },
  },
] satisfies Scene[];
