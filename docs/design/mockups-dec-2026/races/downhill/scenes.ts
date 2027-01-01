/** Downhill's race on its real mountain: the paper players' own runs, the game's own skier, gates, camera and snow. Metres. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as T from "three";
import type { Scene } from "../_rig/mech";
import { clamp, ease, mix } from "../_rig/kit";
import { header, load, type Run, say } from "../_rig/runs";
import { __priv as POSE } from "@/lib/three/games/sportsCaptainPose";
import { __priv as WORLD } from "@/lib/three/games/downhillMtnWorld";
import { SkiCaptain } from "@/lib/three/games/downhillCaptain";
import { mtnHill } from "@/lib/three/games/downhillMtnLayout";
import { dvHill } from "@/lib/arcade/downhillView";
import { Puffs } from "@/lib/three/games/nightKit";
import { loadProps } from "@/lib/three/loader";
import { CAPTAIN_3D_URL } from "@/lib/three/captain3d.data";
import { type Course, type Gate, type S } from "./model";
import cuts from "./cuts.json";

interface Cut { id: string; who: string; seed: number; level?: string; from: number; secs: number; rivals?: boolean; near?: number; low?: boolean }
const D = (window as any).__downhill as { c: Course; L: { gates: Gate[]; lips: { s: number }[] } }, c = D.c, G = D.L.gates, NAMES = ["Ana", "Rui", "Tess", "Ole", "Mika"], KIT = ["#d9413a", "#3aa0d9", "#46b04a", "#e08a2a", "#9a59d0"];
const st0 = (window as any).__mech.state(), hill = mtnHill(dvHill(st0.plan), st0.plan.finish / 20);
let run: Run, cut: Cut, rivals: { run: Run; him: any; name: string }[] = [];
const props = await loadProps(CAPTAIN_3D_URL), pool: any[] = [];
const keep = (o: T.Object3D) => { o.traverse((q) => (q.userData.keep = true)); return o; };
function rival(i: number) {
  if (pool[i]) return pool[i];
  const him: any = new SkiCaptain(props, true); him.traverse((o: any) => { if (!o.isMesh || !/^(cape|collar|capein|gold|bolt)/.test(o.name)) return; const m = o.material.clone(); m.onBeforeCompile = o.material.onBeforeCompile; m.customProgramCacheKey = o.material.customProgramCacheKey; m.color = new T.Color(KIT[i]!).multiplyScalar(o.name === "capein" ? 0.75 : 1); o.material = m; }); return (pool[i] = keep(him));
}
export const ready = async (id: string) => {
  cut = (cuts as Cut[]).find((q) => q.id === id)!; run = await load("downhill", cut.level ?? "normal", cut.who, cut.seed); rivals = [];
  if (cut.rivals) for (const [i, [who, seed]] of ([["good", 1], ["master", 3], ["good", 2], ["beginner", 5], ["good", 4]] as const).entries()) rivals.push({ run: await load("downhill", cut.level ?? "normal", who, seed), him: rival(i), name: NAMES[i]! });
};
const of = (r: Run, t: number): S => r.states[clamp(Math.round((cut.from + t) * 60), 0, r.states.length - 1)];
const at = (t: number) => of(run, t);
/** Fallen: on down the snow from where the pole stopped him, then up again. */
const place = (r: Run, t: number) => { const s = of(r, t); if (s.hold <= 0) return { x: s.x, s: s.s, lift: lift(r, t) }; return { x: s.x, s: s.s, lift: 0 }; };
const lift = (r: Run, t: number) => { const s = of(r, t); if (s.air <= 0) return 0; let a = 0, b = 0; while (a < 90 && of(r, t - a / 60).air > 0) a++; while (b < 90 && of(r, t + b / 60).air > 0) b++; const k = a / (a + b), T0 = (a + b) / 60; return 4 * 1.25 * T0 * T0 * 1.6 * k * (1 - k) + 0.02; };
/** The push, by its age: he reaches, drops his weight on the poles, drives them past his hips, glides. */
function push(r: Run, t: number) {
  const s = of(r, t); let next = 9; for (let i = 1; i <= 22; i++) if (of(r, t + i / 60).push > s.push + 1e-6) { next = i / 60; break; }
  const age = s.t - s.push, plant = next < 0.36 ? ease(0.36 - next, 0, 0.26) : age < 0.1 ? 1 - ease(age, 0, 0.1) : 0, drive = age < 0.62 ? ease(age, 0, 0.17) * (1 - ease(age, 0.3, 0.62)) : 0;
  return { age, plant: s.hold > 0 ? 0 : plant, drive: s.hold > 0 ? 0 : drive };
}
/**
 * The push drawn so that its weight is seen: arms high and wide ahead, both tips bitten into the snow, his chest falling on to them and his knees
 * folding, then his arms flung back past his hips. The tips stay where they bit while he travels past them.
 */
const swing = (() => {
  const pt = (x: number, y: number, z: number) => [x, -z, y], m = (v: any) => [-v[0], v[1], v[2]], Q = (POSE.LEFT as any), SOLE = Q.ankle[0][1] < 0.2 ? Math.min(Q.ankle[0][1], Q.ankle[1][1]) : 0.08; void pt;
  const plan = (o: any) => POSE.ski({ pelvis: o.pelvis, hips: [0, o.hips, 0], chest: [0, o.chest, 0], head: [0, o.head, 0], ankle: [[0.15, SOLE, 0], [-0.15, SOLE, 0]], boot: [[0, 0, 0], [0, 0, 0]], poles: [[o.hand, o.tip, o.f], [m(o.hand), m(o.tip), m(o.f)]], knee: [[0.1, 0, 1], [-0.1, 0, 1]], elbow: [o.elbow, m(o.elbow)], cape: o.cape } as any);
  const hang = (POSE as any).PLANT?.cape ?? Q.cape;
  const C = (pts: number[][], a: number, b: number) => ({ ...hang, pts: pts.map((v) => [v[0], -v[2]!, v[1]]), across: [1, 0, 0] }) as any; void C;
  const reach = plan({ pelvis: [0, 0.95, 0.03], hips: 8, chest: 14, head: 0, hand: [0.36, 1.56, 0.6], tip: [0.44, 0.34, 0.86], f: [-0.3, 0, 1], elbow: [0.7, -0.2, -0.4], cape: hang });
  const bite = plan({ pelvis: [0, 0.9, 0.0], hips: 20, chest: 30, head: 2, hand: [0.36, 1.36, 0.6], tip: [0.44, 0.0, 0.66], f: [-0.3, 0, 1], elbow: [0.8, 0.1, -0.4], cape: hang });
  const press = plan({ pelvis: [0, 0.7, -0.2], hips: 44, chest: 72, head: 14, hand: [0.36, 0.72, 0.16], tip: [0.44, 0.0, 0.1], f: [-0.2, -0.4, 0.8], elbow: [0.8, 0.6, -0.4], cape: hang });
  const flung = plan({ pelvis: [0, 0.76, -0.12], hips: 46, chest: 74, head: 16, hand: [0.4, 0.92, -0.62], tip: [0.52, 0.5, -1.62], f: [-0.2, -0.6, 0.4], elbow: [0.6, 0.6, -0.4], cape: hang });
  return (r: Run, t: number, rest: any) => {
    const s = of(r, t), p = push(r, t); if (s.hold > 0) return { q: rest, down: 0 }; let next = 9; for (let i = 1; i <= 24; i++) if (of(r, t + i / 60).push > s.push + 1e-6) { next = i / 60; break; }
    const a = p.age, gapAt = a + next, short = clamp(gapAt / 0.6, 0, 1), k: [number, any][] = []; let q = rest, down = 0;
    if (a < 0.75 && s.push > -1) { const T = 0.13 * short + 0.03, U = 0.29 * short + 0.05; k.push([0, bite], [T, press], [U, flung]); q = a < T ? POSE.mixSki(bite, press, ease(a, 0, T)) : a < U ? POSE.mixSki(press, flung, ease(a, T, U)) : POSE.mixSki(flung, rest, ease(a, U + 0.04, 0.62)); if (short < 0.75) q = POSE.mixSki(rest, q, 0.45 + 0.4 * short);
      down = ease(a, 0, T) * (1 - ease(a, U, 0.55)) * (0.4 + 0.6 * short); if (a < U) { const b = of(r, t - a), z = 0.66 - (s.s - b.s); q = { ...q, tip: q.tip.map((v: any) => [v[0], 0.0, Math.max(-1.35, z)]) as any }; } }
    if (next < 0.3) { const w = ease(0.3 - next, 0, 0.19); q = POSE.mixSki(q, next < 0.09 ? POSE.mixSki(reach, bite, ease(0.09 - next, 0, 0.09)) : reach, short < 0.75 ? w * 0.45 : w); }
    return { q, down };
  };
})();
/** Between pushes he stands square to the hill: the small steering of a push does not throw him on to his edges. */
const square = (r: Run, t: number) => { const s = of(r, t); return s.v < 10.5 && s.hold <= 0 ? 1 - ease(s.t - s.push, 0.75, 1.15) : 0; };
let tk = 0, tkAt = -9;
const near = (r: Run, t: number) => { const s = of(r, t); let k = 0, side = 0; for (const g of G) { const d = s.s - g.s; if (d < -5 || d > 3) continue; const o = s.x - g.x; if (Math.abs(o) > g.hw - 0.95 && Math.abs(o) < g.hw + 0.05) { k = Math.exp(-(((d + 0.3) / 2.6) ** 2)); side = Math.sign(o); } } return { k, side }; };
const L = POSE.LEFT, arm = { ...L, chest: [-22, 40, 24], poles: [[[0.62, 1.02, 0.62], [0.98, 1.18, -0.42], [-0.5, 0.6, 0.6]], L.poles[1]], elbow: [[0.9, 0.2, 0.1], L.elbow[1]] }, BLOCK = POSE.ski(arm), BLOCKR = POSE.ski(POSE.mirror(arm));
const gateGroups = (find: any): any[] => find((o: any) => o.isGroup && o.children.length === 15 && o.children[14].geometry?.type === "PlaneGeometry");
const FLAT = 1.3;
/** How far over a gate's pole is: down ahead of his fist, up again with a shiver. */
function over(g: Gate, t: number) { let i = 0; const s = at(t); if (s.s < g.s - 1 || s.s > g.s + 45) return { a: 0, side: 1, since: 9 }; while (i < 200 && at(t - i / 60).s > g.s) i++; const q = at(t - i / 60), o = q.x - g.x, side = Math.sign(o), hit = Math.abs(o) > g.hw - 0.72 && Math.abs(o) < g.hw + 0.02; if (!hit) return { a: 0, side, since: 9 }; const since = i / 60; if (s.s <= g.s + 2.6) return { a: Math.min(FLAT, Math.atan(Math.max(0, s.s + 0.62 - g.s) / 1.02) * 1.15), side, since }; const e = Math.max(0, since - 0.16); return { a: FLAT * Math.exp(-4.2 * e) * Math.cos(e * 13), side, since }; }
class Cloud { private p = new Float32Array(400 * 3); readonly o: any; readonly px = () => 800; constructor() { this.o = null; void this.p; } }
void Cloud; void Puffs; void WORLD;
const flakeTex = (() => { const q = document.createElement("canvas"); q.width = q.height = 64; const g = q.getContext("2d")!, f = g.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, "rgba(255,255,255,1)"); f.addColorStop(0.5, "rgba(250,252,255,.6)"); f.addColorStop(1, "rgba(240,246,255,0)"); g.fillStyle = f; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(q); })();
function puff(k: any, x: number, y: number, s: number, size: number, a: number) { const m = new T.Sprite(new T.SpriteMaterial({ map: flakeTex, transparent: true, opacity: a, depthWrite: false })); m.position.set(x, y, -s); m.scale.set(size, size, 1); k.group.add(m); }
/** A track pressed into the snow: a groove when carved, a wide scrape when skidded. */
function track(k: any, t: number) {
  const pos: number[] = [], col: number[] = [], ix: number[] = []; let n = 0;
  for (let i = 0; i < 150; i += 2) { const q = at(t - i / 60); if (t - i / 60 < -cut.from || q.hold > 0 || q.air > 0) { n = 0; continue; } const w = q.skid > 0 ? 0.62 : 0.1, dark = q.skid > 0 ? 0.3 : 0.75, f = (1 - i / 150) * dark, h = hill.y(q.s) + 0.035;
    for (const e of [-1, 1]) for (const b of [-1, 1]) { pos.push(q.x + e * (q.skid > 0 ? 0.3 : 0.2) + b * w * 0.5, h, -q.s + 0.5); col.push(0.2, 0.33, 0.62, f); }
    if (n) for (const j of [0, 2]) { const o = pos.length / 3 - 4 + j; ix.push(o, o + 1, o - 4, o + 1, o - 3, o - 4); } n++; }
  if (!ix.length) return; const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new T.Float32BufferAttribute(col, 4)); g.setIndex(ix); const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = 1; k.group.add(m);
}
/** The island of spruces that parts the chute from the way round. */
let wood: T.Object3D | null = null;
function trees() { if (wood) return wood; const g = new T.Group(), p = c.parts[3]!, geo = [2, 7, 12].map((q) => WORLD.spruce(q, 7, 10)), mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: T.DoubleSide, envMapIntensity: 0.6 }); for (let i = 0; i < 30; i++) { const s = p.s0 + 14 + (i / 30) * (p.s1 - p.s0 - 40), x = 2.2 + Math.sin(i * 5.1) * 1.3 + (i % 3) * 0.9, h = 3.4 + (i % 5) * 0.7, m = new T.Mesh(geo[i % 3]!, mat); m.position.set(x, hill.y(s) - 0.2, -s); m.scale.setScalar(h); m.rotation.y = i * 2.1; m.castShadow = true; g.add(m); } return (wood = keep(g)); }
const dark = (g: any) => { if (g.userData.dark) return; g.userData.dark = true; g.traverse((o: any) => { if (o.name === "pole") { o.material = o.material.clone(); o.material.color.set("#2a3140"); } }); for (const o of g.poles) { o.shaft.scale.x = o.shaft.scale.z = 2.1; o.basket.scale.setScalar(1.7); } };
const crash = (t: number) => { let i = 0; while (i < 100 && at(t - i / 60).hold > 0) i++; return i / 60; };

const edit = (st: any, t: number) => {
  const q = at(t), p = place(run, t), sp = q.hold > 0 ? 0.1 : Math.max(0.6, q.v);
  Object.assign(st, { tick: 400 + Math.round(t * 60), px: Math.round((p.x * 20 + 195) * 256), py: Math.round(p.s * 20 * 256), vx: Math.sin(q.th) * sp * (5120 / 60), vy: Math.cos(q.th) * sp * (5120 / 60), lean: Math.round(64 * clamp(q.edge * 1.15, -1, 1) * (1 - 0.94 * square(run, t))), tuck: q.tuck && q.hold <= 0 ? 1 : 0, flat: 0, beat: 0, ended: 0, pops: [], missed: 0, poles: 0, pmask: 0, pmaskHi: 0 });
  st.next = st.passed = G.filter((g) => g.s < p.s).length; st.gmask = 0;
  header(q.clock, q.s / c.len); say({ v: Math.round(q.v * 3.6), base: 0, hold: q.hold, hit: q.t - q.hit, kind: q.what, clock: q.clock });
};
const heads = new Map<object, number>();
export default (cuts as Cut[]).map((q): Scene => ({
  id: q.id, secs: q.secs, stills: [], settle: 14, tick: () => 400, edit,
  hooks: {
    "downhillMtnLayout.mtnFill": (orig, [pose, a, b], t) => {
      const o = orig(pose, a, b), s = at(t), p = push(run, t), k = cut.near ?? (1 - ease(s.v, 7, 13)) * 0.42, e = o.eye, me = [s.x, hill.y(s.s) + 1, -s.s];
      // Out of the hut and after a fall the camera stands nearer; every drive of the poles nudges it.
      const eye = e.map((v: number, i: number) => mix(v, me[i]!, k)), jolt = s.t - s.hit < 0.3 && s.what === 3 ? Math.sin((s.t - s.hit) * 60) * 0.12 * (1 - (s.t - s.hit) / 0.3) : 0;
      if (cut.low) eye[1]! -= 1.1; eye[1]! -= 0.16 * p.drive;
      const turn = cut.near === 0.5 ? 0.72 * (1 - ease(s.v, 6.2, 10.5)) : 0, tx = me[0]! , tz = me[2]!; if (turn) { const dx = eye[0]! - tx, dz = eye[2]! - tz, cs = Math.cos(-turn), sn = Math.sin(-turn); eye[0] = tx + dx * cs - dz * sn; eye[2] = tz + dx * sn + dz * cs; } eye[0]! += jolt;
      return { ...o, eye, target: o.target.map((v: number, i: number) => mix(v, turn ? mix([s.x, hill.y(s.s + 7) + 0.4, -(s.s + 7)][i]!, [s.x, me[1]! + 0.35, me[2]! - 0.35][i]!, turn / 0.72) : [s.x, hill.y(s.s + 7) + 0.4, -(s.s + 7)][i]!, turn ? mix(k, 1, turn / 0.72) : k)) };
    },
    "downhillCaptain.skierPose": (orig, [p], t) => {
      const mine = tk === 0 && heads.get(p) === undefined; void mine; void tkAt;
      const r = p.who ?? run, s = of(r, t), g = near(r, t), u = p.who ? p : { ...p, ...push(r, t), tuck: s.hold > 0 ? 0 : s.air > 0 && !s.low ? 0 : p.tuck };
      let q = orig({ ...u, ...(p.who ? {} : { plant: 0, drive: 0 }) }); if (s.v < 13) q = swing(r, t, q).q;
      if (g.k > 0.3 && s.hold <= 0) q = POSE.mixSki(q, g.side < 0 ? BLOCK : BLOCKR, ease(g.k, 0.35, 0.95));
      return q;
    },
  },
  three(k, t) {
    const s = at(t), him: any = k.find((o: any) => o instanceof SkiCaptain && !pool.includes(o))[0], p = push(run, t);
    if (him) {
      him.position.y += lift(run, t);
      // Dark poles, thicker than today's: white ones cannot be seen against snow, and the push is all in the poles.
      dark(him);
      if (s.skid > 0) him.rotation.y -= clamp(s.edge * 3, -1, 1) * 0.62 * Math.sin(Math.PI * clamp(1 - s.skid / 0.42, 0.1, 0.9)); // the skis swing across the way he is going
      if (s.hold > 0) { const a = crash(t), all = a + s.hold, up = ease(a, all - 0.34, all - 0.02), d = Math.min(1, a / 0.28), slide = 2.6 * (1 - Math.exp(-3.2 * a)); him.rotation.set(-1.35 * d * (1 - up), him.rotation.y + s.side * 1.5 * d * (1 - up), s.side * 0.7 * d * (1 - up), "YXZ"); him.position.y += 0.22 * Math.sin(Math.PI * Math.min(1, a / 0.3)) + 0.1 * d * (1 - up); void slide; }
    }
    k.group.add(trees()); track(k, t); if (s.s > 1050 || true) for (const o of k.find((o: any) => o.isMesh && o.renderOrder === 0 && o.geometry?.isInstancedBufferGeometry)) if (s.s < c.len - 30) o.visible = false;
    for (const r of rivals) { const q = of(r.run, t), g = r.him; if (Math.abs(q.s - s.s) > 70) continue; dark(g); const h = q.th, f = Math.atan(hill.slope(q.s)), w = push(r.run, t); g.pose({ lean: clamp(q.edge * 1.15, -1, 1) * (1 - 0.94 * square(r.run, t)), tuck: q.tuck && q.hold <= 0 ? 1 : 0, plant: w.plant, drive: w.drive, rest: 0, who: r.run } as any, q.t, Math.min(1, q.v / 32), f * (Math.cos(h) - 0.6)); g.rotation.set(-f * 0.6 - (q.hold > 0 ? 1.2 : 0), -h, 0, "YXZ"); const n = pool.indexOf(g), lane = [-2.6, 2.6, -1.3, 1.3, 3.9][n]!, wide = 1 - ease(q.s, 30, 110), close = 1.5 * Math.exp(-(((q.s - s.s) / 2.2) ** 2)) * Math.exp(-(((q.x - s.x) / 1.4) ** 2)); g.position.set(q.x + lane * wide + Math.sign(lane) * close * (1 - wide), hill.y(q.s) + lift(r.run, t), -q.s); k.group.add(g); }
    // Poles pushed flat, whole gate side by side, up again behind him.
    const groups = gateGroups(k.find);
    G.forEach((g, i) => { const m0 = groups[i]; if (!m0) return; const o = over(g, t), y = hill.y(g.s); if (Math.abs(o.a) < 0.003 && !m0.userData.bent) return; m0.userData.bent = Math.abs(o.a) >= 0.003; const from = o.side < 0 ? 0 : 7, d = new T.Vector3(o.side * 0.78 * Math.sin(o.a), Math.cos(o.a) - 0.62 * Math.sin(o.a) * hill.slope(g.s), -0.62 * Math.sin(o.a)), dir = d.clone().normalize();
      for (const m of m0.children.slice(from, from + 7)) { const w = (m.userData.at ??= [m.position.x, m.position.y - y]), a = new T.Vector3(w[0], y + 0.03, -g.s).addScaledVector(d, w[1]); if (m.isSprite || m.geometry.type === "SphereGeometry") { m.position.copy(a); continue; } if (m.geometry.type === "PlaneGeometry") { m.matrixAutoUpdate = false; m.matrix.makeBasis(new T.Vector3(1, 0, 0), d, new T.Vector3(1, 0, 0).cross(dir)).setPosition(a); m.matrixWorldNeedsUpdate = true; continue; } m.position.copy(a); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir); }
      if (o.since < 0.7) for (let j = 0; j < 14; j++) { const r = (j * 0.618) % 1, w = (j * 0.377) % 1, a = o.since / 0.7; puff(k, g.x + o.side * (g.hw + r * 0.9) + (w - 0.5) * a * 2, y + 0.2 + a * (1.5 * w + 0.4) - a * a, g.s + 0.4 + r + a * 1.6, 0.25 + a * 0.9, 0.75 * (1 - a)); } });
    // Snow: a wall off a skid, two bursts where the poles bite, a cloud where he lands or falls.
    for (let i = 0; i < 26; i++) { const q = at(t - i * 0.022); if (q.skid <= 0 || q.hold > 0) continue; const a = (i * 0.022) / 0.57, e = Math.sign(q.edge) || 1; for (const j of [0, 1, 2]) { const r = ((i * 7 + j * 13) * 0.618) % 1; puff(k, q.x - e * (0.5 + a * (1.6 + 2.2 * r)), hill.y(q.s) + 0.15 + a * (1.7 + r) - 1.7 * a * a, q.s + 0.4 + a * 1.2, 0.35 + a * 1.2, 0.8 * (1 - a)); } }
    if (p.age < 0.5 && s.hold <= 0 && s.push > -1) { const b = at(t - p.age), a = p.age / 0.5; for (const e of [-1, 1]) for (let j = 0; j < 7; j++) { const r = (j * 0.618) % 1; puff(k, b.x + e * (0.44 + a * 0.5 * r), hill.y(b.s) + 0.06 + a * (0.75 * r + 0.15) - 0.6 * a * a, b.s + 0.66 - a * (0.5 + r), 0.14 + a * 0.42, 0.95 * (1 - a)); } }
    const age = s.t - s.hit; if ((s.what === 8 && age < 0.6) || (s.what === 3 && age < 0.9)) { const a = age / (s.what === 3 ? 0.9 : 0.6), b = at(t - age), big = s.what === 3 ? 1.9 : 1; for (let j = 0; j < 22; j++) { const g = j * 2.4, r = 0.4 + ((j * 0.618) % 1); puff(k, b.x + Math.cos(g) * a * r * 1.9 * big, hill.y(b.s) + 0.1 + a * r * big - a * a * 0.9, b.s + Math.sin(g) * a * r * 1.2 * big + 0.4, (0.3 + a * 1.1) * big, 0.85 * (1 - a)); } }
  },
  art(g, t) {
    const s = at(t), p = push(run, t), x = 195 + 112 * clamp(s.edge, -1, 1);
    // One thumb: a quick swipe down and lift is a push, a drag down held is a tuck, sideways leans.
    if (s.hold > 0) g.thumb(195, 742, { down: false });
    else if (p.plant > 0.02 || p.age < 0.3) { const k = p.age < 0.3 ? 1 : 0, y = k ? 690 + 96 * ease(p.age, 0, 0.13) : 690; g.thumb(195, y, { down: k === 1 && p.age < 0.16, from: k ? [[195, 690], [195, mix(690, y, 0.5)]] : undefined }); }
    else g.thumb(x, s.tuck ? 796 : 730, { down: Math.abs(s.edge) > 0.03 || !!s.tuck, from: s.tuck && s.t - s.tuckAt < 0.25 ? [[x, 730]] : undefined });
    // The split at the end of each part, against the other five.
    const i = c.parts.findIndex((q) => s.s >= q.s1 && s.s < q.s1 + 42); if (cut.rivals && i >= 0) { const mine = run.splits[i] ?? 0, all = rivals.map((r) => r.run.splits[i] ?? 999), pos = 1 + all.filter((v) => v < mine).length, best = Math.min(...all), d = mine - best; g.c.save(); g.c.fillStyle = "rgba(9,22,48,.82)"; g.c.beginPath(); g.c.roundRect(95, 74, 200, 58, 12); g.c.fill(); g.c.restore(); g.text(`${mine.toFixed(1)}`, 150, 103, { size: 26 }); g.text(`${d >= 0 ? "+" : "−"}${Math.abs(d).toFixed(1)}`, 222, 92, { size: 16, colour: d <= 0 ? "#7CF29A" : "#FFB0A0" }); g.text(`${pos} of 6`, 222, 114, { size: 14, colour: "#D8E6FF" }); }
  },
}));
