/** Swish's three ideas in its own office. Places are the game's own: across, up the floor, off the floor (its px). */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from "three";
import type { Scene, Three } from "../_rig/mech";
import { clamp, ease, keys, mix, type G } from "../_rig/kit";
import { onScreen } from "../../../../../../src/lib/three/games/swishhall3d";

type V = [number, number, number];
interface Leg { t0: number; t1: number; a: V; b: V; up: number }
interface Throw { ready: number; go: number; legs: Leg[]; rest?: V; in?: number }
const BASE = 1130, HAND: [number, number] = [198, 614], U = 0.46 / 24;
const BOOKS = 0, CRATE = 1, PAD = 2;
const item = (kind: number, x: number, z: number) => ({ kind, x: x * 256, z: z * 256, ang: 0, mv: 0, per: 0, ph: 0 });
/** A thrown thing's arc: straight along the floor, up and over by its own weight. */
const at = (l: Leg, t: number): V => { const k = clamp((t - l.t0) / (l.t1 - l.t0)); return [mix(l.a[0], l.b[0], k), mix(l.a[1], l.b[1], k), mix(l.a[2], l.b[2], k) + 4 * l.up * k * (1 - k)]; };
const place = (w: Throw, t: number): V => { const l = w.legs.find((q) => t < q.t1) ?? w.legs[w.legs.length - 1]!; return at(l, t); };
const set = (bin: [number, number], items: any[], ws: Throw[], more: (s: any, t: number) => void = () => {}) => (s: any, t: number) => {
  const n = Math.max(0, ws.findLastIndex((w) => t >= w.ready)), w = ws[n]!, tk = (q: number) => s.tick + Math.round((q - t) * 60), fly = t >= w.go;
  const setup = { bx: bin[0] * 256, bz: bin[1] * 256, per: 0, ph: 0, items, calls: [] };
  const p = place(w, t), q = place(w, t - 1 / 60), done = w.in !== undefined && t >= w.in, sunk = ws.filter((v) => v.in !== undefined && t >= v.in);
  Object.assign(s, { setups: s.setups.map(() => setup), throwIndex: 3 + n, throws: Array.from({ length: 3 + n + (sunk.length && t >= ws[n]!.in! ? 1 : 0) }, (_, i) => { const v = ws[i - 3], hit = !v || v.in !== undefined ? 1 : 0; return { in: hit, bank: 0, called: hit, call: 1, order: [0], out: hit ? 1 : 2, crack: 0, rim: 0 }; }), ended: 0, call: 0, baskets: 3 + sunk.length, phase: fly ? 1 : 0, phaseTick: tk(w.go), readyTick: tk(w.ready), wobbleTick: sunk.length ? tk(sunk[sunk.length - 1]!.in!) : -1000,
    ball: fly ? { x: p[0] * 256, z: p[1] * 256, h: p[2] * 256, vx: (p[0] - q[0]) * 256, vz: (p[1] - q[1]) * 256, vh: (p[2] - q[2]) * 256, contact: 0, order: [], glass: 0 } : null });
  (s as any).gone = done; more(s, t);
};
const looseOf = (ws: Throw[], t: number) => ws.flatMap((w, i) => (w.rest && t >= (ws[i + 1]?.ready ?? 99) ? [{ at: { x: w.rest[0], z: w.rest[1], h: w.rest[2] }, r: 1, left: i % 3, turn: 0.6 * i }] : []));
const hooks = (ws: Throw[], more: Scene["hooks"] = {}): Scene["hooks"] => ({
  "swishLook.swPapersNow": (orig, a, t) => { const l = orig(...a).filter((p: any) => !(p.turns !== undefined && p.at && a[0].s.gone)); return [...l, ...looseOf(ws, t)]; },
  "swishLook.flightShade": (orig, a) => (a[1].s.gone ? undefined : orig(...a)),
  "swishLook.flightWake": () => undefined,
  "swishLook.swMouthLit": (orig, a, t) => Math.max(orig(...a), ...ws.map((w) => (w.in !== undefined && t > w.in - 0.05 ? 1.3 * Math.exp(-(t - w.in) * 1.6) : 0))),
  ...more,
});
/** The dealt things on the floor, in their order: each one's own group, and what gives inside it. */
const things = (k: Three) => k.find((o) => o.children.length === 1 && o.children[0]!.matrixAutoUpdate === false && o.children[0]!.type === "Group");
const soft = (() => { let m: THREE.DataTexture | null = null; return () => { if (m) return m; const n = 64, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const r = Math.hypot((i % n) - 31.5, Math.floor(i / n) - 31.5) / 31.5; d.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - r) ** 1.4)], i * 4); } m = new THREE.DataTexture(d, n, n); m.magFilter = m.minFilter = THREE.LinearFilter; m.needsUpdate = true; return m; }; })();
function shade(k: Three, x: number, z: number, w: number, d: number, a: number, colour = "#140a10", add = false, h = 0.4) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: soft(), color: colour, transparent: true, opacity: a, depthWrite: false, toneMapped: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, h, -z); m.renderOrder = 2; k.group.add(m); return m;
}
const flick = (g: G, t: number, ws: Throw[], dx: (n: number) => number) => {
  const n = Math.max(0, ws.findLastIndex((w) => t >= w.ready)), w = ws[n]!, a = t - w.go, [x, y] = HAND;
  if (a < -0.28) g.thumb(x, y + 6, { down: false });
  else if (a < 0) { const u = ease(a, -0.16, 0); g.thumb(x + dx(n) * u, y - 92 * u, { down: true, from: u > 0.05 ? [[x, y], [x + dx(n) * u * 0.5, y - 46 * u]] : [] }); }
  else if (a < 0.14) g.thumb(x + dx(n), y - 100, { down: false });
};
/** Puffs of dust where something heavy lands. */
const dust = (g: G, x: number, z: number, h: number, a: number, wide: number) => { if (a <= 0 || a > 0.55) return; for (let i = 0; i < 9; i++) { const s = i / 4 - 1, k = 1 - Math.exp(-a * 7), [px, py, u] = g.at3(x + s * wide * (0.6 + 0.7 * k), h + 3 + 9 * k * (1 - Math.abs(s) * 0.5), -z); g.glow(px, py, u * (7 + 9 * k), "#D9B48A", 0.26 * (1 - a / 0.55)); } };

/* ---- A: knock the room over. The springboard tips onto the bin's lip and is a ramp from then on. ---- */
const FALL = 1.18, SLAM = 1.62, PZ = 214, BINA: [number, number] = [12, 300], PX = -22, TIP = (58 * Math.PI) / 180, TOP = 4.2, LAND = 4.62;
const slope = (u: number): V => [-15, PZ + 3 + u * Math.sin(TIP), 13 + u * Math.cos(TIP)];
const A: Throw[] = [
  { ready: -1, go: 0.42, legs: [{ t0: 0.42, t1: FALL, a: [0, 0, 60], b: [-14, PZ - 10, 90], up: 48 }, { t0: FALL, t1: 1.62, a: [-14, PZ - 10, 90], b: [-62, 214, 7], up: 14 }, { t0: 1.62, t1: 1.95, a: [-62, 214, 7], b: [-74, 224, 6], up: 7 }], rest: [-74, 224, 6] },
  { ready: 2.0, go: 2.34, legs: [{ t0: 2.34, t1: 2.88, a: [0, 0, 60], b: slope(14), up: 34 }, { t0: 2.88, t1: 3.2, a: slope(14), b: slope(84), up: 0 }, { t0: 3.2, t1: 3.46, a: slope(84), b: [9, 305, 34], up: 16 }], in: 3.42 },
  { ready: 3.42, go: 3.6, legs: [{ t0: 3.6, t1: TOP, a: [0, 0, 60], b: [74, 270, 80], up: 44 }, { t0: TOP, t1: 4.55, a: [74, 270, 80], b: [40, 232, 6], up: 16 }, { t0: 4.55, t1: 4.8, a: [40, 232, 6], b: [36, 226, 6], up: 4 }], rest: [36, 226, 6] },
];
const itemsA = [item(PAD, PX, PZ), item(CRATE, 82, 292), item(BOOKS, -84, 300)];

/* ---- B: make it a plane. ---- */
const FOLD = 0.35, GO = 1.2, IN = 3.55, BINB: [number, number] = [-16, 304];
const WAY = new THREE.CatmullRomCurve3([[0, 0, 62], [12, 70, 118], [46, 140, 138], [74, 200, 116], [72, 246, 82], [46, 278, 70], [14, 292, 66], [-8, 300, 62], [-16, 304, 34]].map(([x, z, h]) => new THREE.Vector3(x!, h!, -z!)), false, "centripetal");
const along = (t: number) => { const k = clamp((t - GO) / (IN - GO)); return clamp(k < 0.9 ? k * 1.03 : mix(0.927, 1, (k - 0.9) / 0.1)); };
const B: Throw[] = [{ ready: -1, go: 9, legs: [{ t0: 9, t1: 10, a: [0, 0, 60], b: [0, 1, 60], up: 0 }] }];
const itemsB = [item(CRATE, 24, 222), item(BOOKS, -92, 262)];
/** The paper plane, nose along +x, 40 long: a dart folded out of the game's own paper, each fold catching the lamps its own way. */
function plane(open: number, bend: number) {
  const pos: number[] = [];
  for (const s of [-1, 1]) {
    const a = open * (1 + bend * s * 0.2), w = (k: number, x = -19, lift = 0): V => [x, Math.sin(a) * 15 * k + lift, Math.cos(a) * 15 * s * k + 0.5 * s * (1 - k)], nose: V = [21, 0, 0.1 * s];
    for (const f of [[nose, w(0), w(0.46, -19, 0.9)], [nose, w(0.46, -19, 0.9), w(1)], [nose, w(0), [-15, -8.5, 0] as V]]) for (const p of f) pos.push(...p);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); mesh.renderOrder = 6; return mesh;
}
/** Lights its folds once it is where it flies: warm from the lamps above, cool from the window behind. */
function lit(m: THREE.Mesh, eye: THREE.Vector3) {
  m.updateMatrixWorld(); const P = m.geometry.getAttribute("position"), C = m.geometry.getAttribute("color"), v = [0, 1, 2].map(() => new THREE.Vector3()), L = new THREE.Vector3(-0.5, 0.8, 0.45).normalize(), hi = new THREE.Color("#fff4ea"), lo = new THREE.Color("#8d7f95"), c = new THREE.Color();
  for (let i = 0; i < P.count; i += 3) {
    v.forEach((q, j) => q.fromBufferAttribute(P as THREE.BufferAttribute, i + j).applyMatrix4(m.matrixWorld)); const n = v[1]!.clone().sub(v[0]!).cross(v[2]!.clone().sub(v[0]!)).normalize(); if (n.dot(eye.clone().sub(v[0]!)) < 0) n.negate();
    c.copy(lo).lerp(hi, clamp(0.52 + 0.55 * n.dot(L)) ** 1.1); for (let j = 0; j < 3; j++) C.setXYZ(i + j, c.r * (j ? 0.95 : 1), c.g * (j ? 0.95 : 1), c.b * (j ? 0.95 : 1));
  }
}
const byName = (k: Three, n: string) => k.find((o) => o.name === n)[0] as THREE.Mesh | undefined;
/** The low table the bin sits under: the stools' own wood and steel. */
function table(k: Three, x: number, z: number, w: number, d: number, h: number) {
  const src = byName(k, "books"), st = byName(k, "stool"), wood = new THREE.MeshPhysicalMaterial({ color: "#a05f2c", roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.4 }), steel = new THREE.MeshPhysicalMaterial({ color: "#e8ecf4", roughness: 0.16, metalness: 1 }); void src;
  const sm = st && ((Array.isArray(st.material) ? st.material[0] : st.material) as THREE.MeshPhysicalMaterial); if (sm) { wood.color.copy(sm.color); wood.map = sm.map; wood.roughness = sm.roughness; }
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, p: V) => { const q = new THREE.Mesh(geo, m); q.position.set(...p); q.renderOrder = 4; k.group.add(q); return q; };
  add(new THREE.BoxGeometry(w, 5, d), wood, [x, h + 2.5, -z]); add(new THREE.BoxGeometry(w - 10, 8, d - 8), wood, [x, h - 4, -z]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { add(new THREE.CylinderGeometry(1.7, 1.3, h, 14), steel, [x + sx * (w / 2 - 6), h / 2, -z - sz * (d / 2 - 6)]); shade(k, x + sx * (w / 2 - 6), z + sz * (d / 2 - 6), 16, 9, 0.6); }
  shade(k, x, z, w * 1.15, d * 1.5, 0.5);
}

/* ---- C: set the lamp swinging. ---- */
const HIT = 1.05, PER = 1.8, LZ = 206, CORD = 218, PIV = 336, BAT = HIT + PER * 1.5, BINC: [number, number] = [-34, 278];
const swing = (t: number) => (t < HIT ? 0 : 0.36 * Math.exp(-(t - HIT) * 0.05) * Math.sin(((t - HIT) * 2 * Math.PI) / PER));
const lampAt = (t: number, down = CORD): V => { const a = swing(t); return [Math.sin(a) * down - 6, LZ, PIV - Math.cos(a) * down]; };
const BALLB = lampAt(BAT);
const C: Throw[] = [
  { ready: -1, go: 0.34, legs: [{ t0: 0.34, t1: HIT, a: [0, 0, 60], b: [-22, LZ - 8, 110], up: 40 }, { t0: HIT, t1: 1.6, a: [-22, LZ - 8, 110], b: [-62, 214, 6], up: 6 }, { t0: 1.6, t1: 1.85, a: [-62, 214, 6], b: [-72, 220, 6], up: 6 }], rest: [-72, 220, 6] },
  { ready: 1.55, go: 1.84, legs: [{ t0: 1.84, t1: 2.92, a: [0, 0, 60], b: [-34, 278, 40], up: 74 }], in: 2.9 },
  { ready: 2.92, go: 3.04, legs: [{ t0: 3.04, t1: BAT, a: [0, 0, 60], b: [BALLB[0] - 21, LZ - 6, BALLB[2] - 6], up: 38 }, { t0: BAT, t1: BAT + 0.42, a: [BALLB[0] - 21, LZ - 6, BALLB[2] - 6], b: [-35, 277, 38], up: 16 }], in: BAT + 0.4 },
];
const itemsC = [item(BOOKS, 72, 290), item(CRATE, -98, 330)];
function lamp(k: Three, t: number) {
  const g = new THREE.Group(), a = swing(t); g.position.set(-6, PIV, -LZ); g.rotation.z = a;
  const glint = t > HIT ? Math.exp(-(t - HIT) * 9) : 0, copper = new THREE.MeshPhysicalMaterial({ color: "#d9651c", roughness: 0.3, metalness: 0.35, clearcoat: 0.8, side: THREE.DoubleSide, emissive: "#ff7a22", emissiveIntensity: 0.22 + 0.4 * glint }), dark = new THREE.MeshPhysicalMaterial({ color: "#2a1712", roughness: 0.6 }), brass = new THREE.MeshPhysicalMaterial({ color: "#d8a55a", roughness: 0.25, metalness: 1 });
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, y: number, order = 4) => { const q = new THREE.Mesh(geo, m); q.position.y = y; q.renderOrder = order; g.add(q); return q; };
  add(new THREE.CylinderGeometry(0.8, 0.8, CORD - 16, 8), dark, -(CORD - 16) / 2); add(new THREE.CylinderGeometry(3, 4, 7, 20), brass, -(CORD - 15));
  add(new THREE.LatheGeometry([[4, 12], [9, 10.5], [15, 6], [19.5, -1], [21.5, -9], [21.9, -9], [20.4, -0.6], [15.6, 6.8], [9.2, 11.5], [4, 13]].map(([x, y]) => new THREE.Vector2(x!, y!)), 48), copper, -CORD);
  add(new THREE.SphereGeometry(6.6, 24, 16), new THREE.MeshBasicMaterial({ color: "#ffe9bd", toneMapped: false }), -CORD - 5);
  const s = (size: number, o: number) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color: "#ffa752", transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); q.position.y = -CORD - 6; q.scale.set(size, size, 1); q.renderOrder = 20; g.add(q); }; s(80, 0.5); s(190, 0.22);
  k.group.add(g);
  // Its pool of light runs over the floor under it.
  const p = lampAt(t), reach = p[0] + Math.tan(a) * 100; shade(k, reach, LZ + 26, 190, 120, 0.42, "#ff9a3c", true, 0.6);
  const l = new THREE.PointLight("#ffb066", 1.5, 260, 0); l.position.set(p[0], p[2] - 14, -LZ); k.group.add(l);
}

const base = { settle: 45, tick: (t: number) => BASE + Math.round(t * 60) };
export default [
  {
    ...base, id: "a", secs: 5, stills: [0.36, 1.22, 1.66, 3.02, 3.39, 4.98], edit: set(BINA, itemsA, A), hooks: hooks(A),
    three(k, t) {
      const [pad, crate] = things(k); if (!pad || !crate) return;
      const f = t < FALL ? 0 : t < SLAM ? TIP * clamp((t - FALL) / (SLAM - FALL)) ** 1.9 : TIP - 0.09 * Math.abs(Math.sin((t - SLAM) * 15)) * Math.exp(-(t - SLAM) * 9);
      pad.rotation.x = -f; pad.position.y += 3.6 * U * Math.min(1, f * 2); if (f > 0.02) shade(k, PX, PZ + 42 * Math.sin(f), 66, 30 + 100 * Math.sin(f), 0.55 * Math.sin(f));
      // The top box: knocked off the front of the stack, and it stays where it lands.
      const top = crate.children[0]!.children[0]!.children[1]!; const u = clamp((t - TOP) / (LAND - TOP)), home = (top.userData.home ??= top.position.clone()) as THREE.Vector3;
      const H = 65 * U, a = u * (Math.PI / 2), q = new THREE.Matrix4().makeTranslation(-14 * U * u, mix(65, 17, u * u) * U + 5 * U * Math.sin(u * Math.PI), 40 * U * u).multiply(new THREE.Matrix4().makeRotationX(a)).multiply(new THREE.Matrix4().makeTranslation(0, -H, 0));
      top.position.copy(home).applyMatrix4(q); top.quaternion.setFromRotationMatrix(q); if (u > 0.3) shade(k, 68, 254, 74, 48, 0.6 * u);
      const rock = t > SLAM ? 0.07 * Math.sin((t - SLAM) * 24) * Math.exp(-(t - SLAM) * 6) : 0, bin = byName(k, "bin")?.parent; if (bin) bin.rotation.x = -rock;
    },
    art(g, t) { flick(g, t, A, (n) => [-6, -2, 24][n]!); dust(g, PX, 278, 44, t - SLAM, 26); dust(g, 68, 240, 2, t - LAND, 24); const a = t - FALL; if (a > 0 && a < 0.3) { const [x, y] = g.at3(-14, 90, -(PZ - 6)); g.sparks(x, y, a, "#FFF1D6", 12, 130, 3); } },
  },
  {
    ...base, id: "b", secs: 4.4, stills: [0.3, 1.0, 1.95, 2.5, 3.1, 3.85], edit: set(BINB, itemsB, B, (s, t) => { if (t >= IN) { s.wobbleTick = s.tick - Math.round((t - IN) * 60); s.throws.push({ ...s.throws[0] }); } if (t >= GO) { s.throwIndex = 4; s.phase = 1; s.phaseTick = s.tick; } s.readyTick = -999; }),
    hooks: hooks(B, { "swishLook.swPapersNow": (orig, a, t) => { const l = orig(...a); if (t > 0.56 && t < GO) l.pop(); return l; }, "swishLook.handShade": (orig, a, t) => (t > FOLD ? undefined : orig(...a)), "swishLook.swMouthLit": (orig, a, t) => orig(...a) + (t > IN - 0.1 ? 1.2 * Math.exp(-Math.max(0, t - IN)) : 0) }),
    three(k, t) {
      table(k, 0, 308, 176, 74, 92); if (t <= 0.48) return;
      const eye = k.camera.getWorldPosition(new THREE.Vector3()), open = keys(t, [[0.48, 1.25], [0.6, 0.85], [0.95, 0.2], [GO, 0.16]]);
      if (t < GO) {
        const size = { width: k.canvas.clientWidth, height: (window as any).__floor ?? k.canvas.clientHeight }, pop = ease(t, FOLD, 0.95), y = 392 / 1 + 180, { at: p, scale } = onScreen(size, { x: size.width / 2 + 3, y: y - 40 * ease(t, GO - 0.16, GO) }, 27, 45);
        const g = plane(open, 0); g.position.copy(p); g.scale.setScalar((scale * 6 * mix(0.8, 1.9, pop)) / 21); g.rotation.set(0, Math.PI / 2 - 0.5 * (1 - pop), 0); g.rotateZ(0.42); k.group.add(g); lit(g, eye); return;
      }
      const u = along(t), p = WAY.getPoint(u), d = WAY.getTangent(u), d2 = WAY.getTangent(Math.min(1, u + 0.05)), turn = Math.atan2(d.x, -d.z) - Math.atan2(d2.x, -d2.z), roll = clamp(turn * 3.2 + 0.7 * ease(t, 2.7, 3) * (1 - ease(t, IN - 0.22, IN)), -1.05, 1.05), x = d.clone().normalize(), up = new THREE.Vector3(0, 1, 0), z = new THREE.Vector3().crossVectors(x, up).normalize(), y = new THREE.Vector3().crossVectors(z, x);
      const g = plane(0.2, roll * 0.4), into = ease(t, IN - 0.22, IN); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); g.rotateX(-roll); g.position.copy(p); g.scale.setScalar(mix(0.6, 1.3, ease(t, GO, GO + 0.3)) * (1 - 0.15 * into)); k.group.add(g); lit(g, eye);
      if (t < IN - 0.3) shade(k, p.x + 5, -p.z, 44, 20, 0.4);
    },
    art(g, t) {
      const [x, y] = HAND;
      if (t < GO - 0.17 && t < 0.62) g.thumb(x, y + 8 + 38 * ease(t, 0.36, 0.58), { down: true }); else if (t < GO - 0.17) g.thumb(x, y + 46, { down: true });
      else if (t < GO + 0.5) { const u = ease(t, GO - 0.17, GO + 0.4), P = (v: number): [number, number] => [x + 105 * Math.sin(v * 2.1), y + 46 - 200 * v]; g.thumb(...P(u), { down: t < GO + 0.45, from: [P(0), P(u * 0.33), P(u * 0.66)] }); }
      if (t > GO + 0.1 && t < 2.3) { const pts: any[] = []; for (let i = 0; i <= 10; i++) { const q = WAY.getPoint(along(Math.max(GO + 0.05, t - 0.13 - i * 0.03))); const [a, b] = g.at3(q.x, q.y, q.z); pts.push([a, b]); } g.trail(pts.reverse(), "#FFF3E4", 4); }
    },
  },
  {
    ...base, id: "c", secs: 4.8, stills: [0.28, 1.08, 1.52, 2.6, 3.72, 4.06], edit: set(BINC, itemsC, C), hooks: hooks(C),
    three(k, t) { lamp(k, t); },
    art(g, t) { flick(g, t, C, (n) => [-8, -16, 16][n]!); for (const [w, p] of [[HIT, [-20, LZ - 4, 108]], [BAT, [BALLB[0] - 18, LZ, BALLB[2]]]] as [number, V][]) { const a = t - w; if (a > 0 && a < 0.3) { const [x, y] = g.at3(p[0], p[2], -p[1]); g.sparks(x, y, a, "#FFE2A6", 14, 150, 3.5); } } },
  },
] satisfies Scene[];
