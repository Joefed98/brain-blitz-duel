/** Vertigo's race on its real screen: the paper players' own runs on their own course, laid by the game's own road builder under its own light. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as T from "three";
import type { Scene } from "../_rig/mech";
import { clamp, ease, mix } from "../_rig/kit";
import { VG_LEVELS } from "@/lib/arcade/vertigo";
import { vgHeading, vgLayout, vgScenePt, type VgLayout } from "@/lib/arcade/vertigoView";
import { __priv as V3 } from "@/lib/three/games/vertigoStone3d";
import { header, load, type Run, say } from "../_rig/runs";
import { BALL, type Course, course, EDGE, PLAYERS, ring, type S, STEER, type Track, track, under } from "./model";
import cuts from "./cuts.json";

interface Cut { id: string; level?: "normal" | "expert"; who: string; seed: number; from: number; secs: number; roads?: number }
const U = 1024, R = BALL, v3 = (a: readonly number[]) => new T.Vector3(a[0], a[1], a[2]);
let run: Run, c: Course, tr: Track, L: VgLayout, alts: { L: VgLayout; tr: Track; part: number }[] = [], cut: Cut, spins: T.Quaternion[] = [];

function lay(t: Track): VgLayout {
  let s = 0;
  const list = [...t.pieces.map((p) => ({ ...p })), { len: 14, k: 0, hw: 2.1, down: 0, kind: "road", kerb: false, part: 9 } as any];
  const pieces = list.map((p, i) => { const q = { kind: i === 0 ? 0 : i === list.length - 1 ? 6 : p.kind === "gap" ? 4 : 1, s1: Math.round(s * U), s2: Math.round((s + p.len) * U), hw: Math.round((p.kind === "round" ? p.hw + EDGE : p.hw) * U), turn: (p.k * 1000) / 140, drift: 0, strip: 0, rows: [], safe: [], rowLen: 0, swing: 0, phase: 0, ...(i < list.length - 1 ? { nx: [i + 1] } : {}), mine: p, wrap: p.kind === "round" }; s += p.len; return q; });
  const out = vgLayout({ level: "normal", rules: VG_LEVELS.normal, pieces, gems: [], s0: 2 * U, gate: pieces.at(-1)!.s1 + 614, plain: 2400, rev: 2, routes: [], proof: [], par: 2000, draws: 1 } as any) as any;
  // The course's own climbs and drops.
  const E = out.E as Float64Array; let e = 0, j = 0;
  const ds = 0.05, from = out.s0 as number; let end = list[0]!.len;
  for (let i = 0; i < E.length; i++) { const at = from + i * ds; while (j < list.length - 1 && at > end) end += list[++j]!.len; E[i] = e; if (at > 0) e -= list[j]!.down * ds; }
  for (let n = 0; n < 6; n++) for (let i = 8; i < E.length - 8; i++) E[i] = (E[i - 4]! + E[i]! * 2 + E[i + 4]!) / 4; // no hard crease in the road
  return out;
}
export const ready = async (id: string) => {
  cut = (cuts as Cut[]).find((q) => q.id === id)!; run = await load("vertigo", cut.level ?? "normal", cut.who, cut.seed); c = course(run.level);
  const take = (((run as any).take ?? PLAYERS[cut.who]?.take) as number[]); tr = track(c, take); L = lay(tr); spins = []; alts = [];
  if (cut.roads !== undefined) c.parts[cut.roads]!.ways.forEach((_, i) => { if (i === take[cut.roads!]) return; const t = take.slice(); t[cut.roads!] = i; const q = track(c, t); /* set apart where the roads part, so that all of them are seen */ { const off = i === 0 ? 0 : i === 1 ? 0.1 : -0.1, mine = q.pieces.filter((x) => x.part === cut.roads); mine.slice(0, 2).forEach((x, n) => { const j = q.pieces.indexOf(x); q.pieces[j] = { ...x, k: x.k + (n ? -off : off) }; }); } alts.push({ L: lay(q), tr: q, part: cut.roads! }); });
};
const idx = (t: number) => clamp(Math.round((cut.from + t) * 60), 0, run.states.length - 1);
const at = (t: number): S => run.states[idx(t)];
const act = (t: number) => run.acts[Math.max(0, idx(t) - 1)] ?? 2;

/** The rounded slab's outline, by the way round it from the middle of its top. */
function round(q: number, hw: number) {
  const all = 4 * hw + 2 * Math.PI * EDGE; let k = ((q % all) + all) % all;
  if (k <= hw) return { u: k, y: 0, nu: 0, ny: 1 }; k -= hw;
  if (k <= Math.PI * EDGE) { const a = k / EDGE; return { u: hw + EDGE * Math.sin(a), y: -EDGE + EDGE * Math.cos(a), nu: Math.sin(a), ny: Math.cos(a) }; } k -= Math.PI * EDGE;
  if (k <= 2 * hw) return { u: hw - k, y: -2 * EDGE, nu: 0, ny: -1 }; k -= 2 * hw;
  if (k <= Math.PI * EDGE) { const a = Math.PI + k / EDGE; return { u: -hw + EDGE * Math.sin(a), y: -EDGE + EDGE * Math.cos(a), nu: Math.sin(a), ny: Math.cos(a) }; } k -= Math.PI * EDGE;
  return { u: -hw + k, y: 0, nu: 0, ny: 1 };
}
function bodyOf(s: S): { p: T.Vector3; n: T.Vector3 } {
  const p = tr.pieces[s.i]!, h = vgHeading(L, s.s);
  if (p.kind === "round") { const a = round(s.u, p.hw), n = new T.Vector3(a.nu * Math.cos(h), a.ny, a.nu * Math.sin(h)); return { p: v3(vgScenePt(L, s.s, a.u + a.nu * R, a.y + a.ny * R)), n }; }
  // Over a gap the sim's height is measured from the lip it left.
  const o = p.kind === "gap" ? p.down * (s.s - (tr.ends[s.i]! - p.len)) : 0;
  return { p: v3(vgScenePt(L, s.s, s.u, R + s.h + o)), n: new T.Vector3(0, 1, 0) };
}
/** Fallen: on out over the edge and down, then set back on the road. */
function body(t: number) {
  const s = at(t); if (s.hold <= 0) return bodyOf(s);
  let i = idx(t); const now = i; while (i > 0 && run.states[i]!.hold > 0) i--;
  const a = bodyOf(run.states[Math.max(0, i - 3)]!), b = bodyOf(run.states[i]!), v = b.p.clone().sub(a.p).multiplyScalar(20), q = (now - i) / 60;
  if (s.hold < 0.16) { const m = bodyOf({ ...s, u: 0, h: 0 }); m.p.y += s.hold * 4; return m; }
  if (s.what === 7) return { p: b.p.clone().addScaledVector(v, -0.05 * ease(q, 0, 0.2)), n: b.n };
  return { p: b.p.clone().addScaledVector(v, q * 0.75).addScaledVector(b.n, 0).setY(b.p.y + v.y * q * 0.3 - 7 * q * q), n: b.n };
}
/** What the camera follows: it stays for a third of a second where a ball went over, so that the drop is seen, then swings to where it is set back. */
function seen(t: number) { const s = at(t); if (s.hold <= 0) return s; let i = idx(t); const now = i; while (i > 0 && run.states[i]!.hold > 0) i--; return now - i < 20 ? run.states[i]! : s; }
/** Where the camera stands: over and behind, its place and its heading smoothed, looking into a bend before the ball gets there. */
function camera(t: number) {
  const eye = new T.Vector3(), look = new T.Vector3(), up = new T.Vector3(); let n = 0;
  for (let i = -10; i <= 10; i++) {
    const s = seen(t + i * 0.03), p = tr.pieces[s.i]!, w = 1, still = s.hold > 0, b = still ? bodyOf({ ...s, u: 0, h: 0 }) : bodyOf({ ...s, h: s.h * 0.35 });
    const h0 = vgHeading(L, s.s), h1 = vgHeading(L, Math.min(L.course.pieces.at(-1)!.s2 / U, s.s + 2.6)), a = 0.62 * h0 + 0.38 * h1, far = 0.35 * h0 + 0.65 * vgHeading(L, s.s + 3.4);
    const mid = v3(vgScenePt(L, s.s, 0, 0)), hold = p.kind === "round" ? 0.8 : 0.72, foot = mid.lerp(b.p.clone().addScaledVector(b.n, -R), hold);
    eye.add(foot.clone().add(new T.Vector3(-Math.sin(a) * 3.35, 0, Math.cos(a) * 3.35)).addScaledVector(b.n, 2.15));
    look.add(foot.clone().add(new T.Vector3(Math.sin(far) * 4.4, 0, -Math.cos(far) * 4.4)).addScaledVector(b.n, -0.35));
    // The slope ahead, so that a climb or a drop is seen before it is reached.
    look.y += (vgScenePt(L, s.s + 4.4, 0, 0)[1] - vgScenePt(L, s.s, 0, 0)[1]) * 0.8; eye.y -= (vgScenePt(L, s.s, 0, 0)[1] - vgScenePt(L, Math.max(0, s.s - 3.3), 0, 0)[1]) * 0.8;
    up.add(b.n); n += w;
  }
  if (up.lengthSq() < 0.5) up.set(1, 0, 0);
  return { eye: eye.divideScalar(n), at: look.divideScalar(n), up: up.normalize(), fov: 62 + 7 * ease(at(t).v, 5, 8.5) };
}
function spun(t: number) {
  const i0 = Math.round(cut.from * 60), i = idx(t);
  if (!spins.length) spins = [new T.Quaternion().setFromEuler(new T.Euler(0.4, 0.15, 0))];
  while (spins.length <= i - i0) {
    const k = i0 + spins.length - 1, a = run.states[k]!, b = run.states[k + 1] ?? a, A = bodyOf(a), B = bodyOf(b), d = B.p.clone().sub(A.p); if (d.length() > 0.5) d.set(0, 0, 0);
    let w = A.n.clone().cross(d).multiplyScalar(60 / R); const h = vgHeading(L, a.s), right = new T.Vector3(Math.cos(h), 0, Math.sin(h));
    if (a.air && a.spin) w = a.spin === 1 ? right.multiplyScalar(-34) : a.spin === 2 ? right.multiplyScalar(30) : new T.Vector3(0, a.spin === 3 ? 34 : -34, 0);
    else if (a.hook > 0) w.add(new T.Vector3(0, a.side < 0 ? 20 : -20, 0));
    const an = w.length() / 60; spins.push(an < 1e-6 ? spins.at(-1)!.clone() : new T.Quaternion().setFromAxisAngle(w.normalize(), an).multiply(spins.at(-1)!));
  }
  return spins[Math.max(0, i - i0)]!;
}
const pics = new Map<string, T.Texture>();
function soft(rgb: string) { let m = pics.get(rgb); if (!m) { const q = document.createElement("canvas"); q.width = q.height = 64; const g = q.getContext("2d")!, f = g.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, `rgba(${rgb},1)`); f.addColorStop(0.45, `rgba(${rgb},.72)`); f.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = f; g.fillRect(0, 0, 64, 64); m = new T.CanvasTexture(q); m.colorSpace = T.SRGBColorSpace; pics.set(rgb, m); } return m; }
function disc(p: T.Vector3, n: T.Vector3, r: number, rgb: string, a: number) { const m = new T.Mesh(new T.PlaneGeometry(2 * r, 2 * r), new T.MeshBasicMaterial({ map: soft(rgb), transparent: true, opacity: a, depthWrite: false, toneMapped: false, fog: false, side: T.DoubleSide })); m.position.copy(p); m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n); return m; }
function ribbon(k: any, pts: T.Vector3[], side: (i: number) => T.Vector3, wide: number, colour: string, a: number) {
  const pos: number[] = [], tint: number[] = [], ix: number[] = [], col = new T.Color(colour), n = pts.length - 1; if (n < 1) return;
  pts.forEach((p, i) => { const f = i / n, w = side(i).clone().normalize().multiplyScalar(wide * (0.25 + 0.75 * f)), v = a * f * f; for (const e of [-1, 0, 1]) (pos.push(p.x + w.x * e, p.y + w.y * e, p.z + w.z * e), tint.push(...(e ? [0, 0, 0] : [col.r * v, col.g * v, col.b * v]))); if (i) for (const j of [0, 1]) { const q = i * 3 + j; ix.push(q - 3, q - 2, q + 1, q - 3, q + 1, q); } });
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new T.Float32BufferAttribute(tint, 3)); g.setIndex(ix);
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, blending: T.AdditiveBlending, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, fog: false })); m.frustumCulled = false; k.group.add(m);
}
/** Light dragged round the ball about the axis it spins on. */
function whirl(k: any, p: T.Vector3, axis: T.Vector3, a: number, colour: string, turn: number) {
  const e = axis.clone().normalize(), up = Math.abs(e.y) > 0.8 ? new T.Vector3(0, 0, 1) : new T.Vector3(0, 1, 0), x = up.cross(e).normalize(), y = e.clone().cross(x);
  for (const [z, off, long] of [[-0.86, 0.4, 3.6], [-0.6, 2.2, 4], [-0.28, 4.4, 4.2], [0.05, 1.2, 4], [0.36, 3.1, 4.4], [0.66, 5.2, 4], [0.88, 0.9, 3.6]] as const) { const r = R * 1.05 * Math.sqrt(1 - z * z), N = 30; ribbon(k, Array.from({ length: N + 1 }, (_, i) => { const q = turn + off - long * (1 - i / N); return p.clone().addScaledVector(e, z * R * 1.05).addScaledVector(x, Math.cos(q) * r).addScaledVector(y, Math.sin(q) * r); }), () => e, 0.017, colour, a); }
}
/** What the game's builder does not lay: standing kerbs with their bronze rail, speed strips, the rounded slab and its wall. */
function extras(out: any, M: VgLayout, t: Track) {
  let a = 0;
  for (const p of t.pieces) {
    const b = a + p.len;
    if (p.kerb && p.kind === "road") for (const e of [-1, 1]) {
      const hw = p.hw - 0.02, long = 1 - e * p.k * hw, n = Math.max(1, Math.round(p.len * long));
      for (let i = 0; i < n; i++) { const s = mix(a, b, (i + 0.5) / n); out.kerbs.push(V3.pose(vgScenePt(M, s, e * hw, 0.08), vgHeading(M, s), 1.35, 1.75, (p.len * long) / n / 2)); }
      V3.bar(out.bronze, M, a, b, e * (hw - 0.1) - 0.02, e * (hw - 0.1) + 0.02, 0.1, 0.2);
    }
    const S0 = p.strip; if (S0 && p.kind === "road") { V3.ribbon(out.amber, M, a + 0.3, b - 0.3, () => [[S0[0], 0.008], [S0[1], 0.008]], { uv: (u: number, s: number) => [(u - S0[0]) / (S0[1] - S0[0]), s / 1.6] }); for (const e of S0) V3.bar(out.bronze, M, a + 0.3, b - 0.3, e - 0.018, e + 0.018, 0, 0.028); }
    if (p.kind === "round") {
      const n = Math.round(p.len * 3), m = 48, all = 4 * p.hw + 2 * Math.PI * EDGE; let last: number[] = [];
      for (let i = 0; i <= n; i++) { const s = mix(a, b, i / n), row: number[] = []; for (let j = 0; j <= m; j++) { const q = (j / m) * all, g = round(q, p.hw); row.push(out.pave.point(vgScenePt(M, s, g.u, g.y), q / 2 + 0.36, s / 4)); } if (i) for (let j = 0; j < m; j++) out.pave.ix.push(last[j]!, last[j + 1]!, row[j + 1]!, last[j]!, row[j + 1]!, row[j]!); last = row; }
      if (p.under) { const g = p.under; V3.ribbon(out.amber, M, a + g[0], a + g[1], () => [[0.3, -2 * EDGE - 0.012], [-0.3, -2 * EDGE - 0.012]], { uv: (u: number, s: number) => [(u + 0.3) / 0.6, s / 1.6] }); for (const e of [-0.3, 0.3]) V3.bar(out.bronze, M, a + g[0], a + g[1], e - 0.018, e + 0.018, -2 * EDGE - 0.035, -2 * EDGE - 0.005); }
      if (p.wall) {
        const w = a + p.wall.at, th = vgHeading(M, w) + Math.PI / 2, d0 = p.wall.door - 0.38, d1 = p.wall.door + 0.38, x0 = -p.hw - EDGE, x1 = p.hw + EDGE;
        for (const [l, r] of [[x0, d0], [d1, x1]] as const) if (r - l > 0.12) for (let j = 0; j < 6; j++) for (const d of [-0.16, 0.16]) out.kerbs.push(V3.pose(vgScenePt(M, w + d * (1 - j * 0.06), (l + r) / 2, 0.13 + j * 0.255), th + (j % 2 ? Math.PI : 0), 2.3, 1.24, (r - l) / 2 - j * 0.004));
        for (const d of [-0.16, 0.16]) out.kerbs.push(V3.pose(vgScenePt(M, w + d * 0.7, 0, 1.66), th, 2.3, 1.24, x1));
        for (let i = 0; i < 22; i++) out.tufts.push(V3.pose(vgScenePt(M, w + Math.sin(i * 7.1) * 0.2, x0 + (i / 22) * (x1 - x0), 1.78), i * 2.3, 0.2 + 0.1 * Math.sin(i * 3)));
      }
      for (let i = 0; i < p.len / 0.64; i++) for (const e of [-1, 1]) if ((i * 13 + (e > 0 ? 5 : 0)) % 4) out.tufts.push(V3.pose(vgScenePt(M, a + 0.4 + i * 0.64, e * (p.hw + 0.12), -0.03), i * 2.3 + e, 0.13));
    }
    a = b;
  }
}
const flip = (v: T.Vector3): [number, number, number] => [v.x, -v.z, v.y];
const hooks: Scene["hooks"] = {
  "vertigoStone.sceneOf": (orig, [ctx, s, size], t) => { const q = camera(t), v = orig(ctx, s, size, { eye: q.eye.toArray(), target: q.at.toArray(), up: q.up.toArray(), fovY: q.fov }); v.L = L; v.at = at(t).s; v.rush = 0.45 * ease(at(t).v, 5, 9); return v; },
  "vertigoStone.paintBall": (orig, [v, pose, lit, dark], t) => { const q = spun(t), ax = (x: number, y: number, z: number) => flip(new T.Vector3(x, y, z).applyQuaternion(q)); orig(v, { ...pose, centre: flip(body(t).p), axle: ax(1, 0, 0), ahead: ax(0, 0, -1), up: ax(0, 1, 0), squash: 1, size: 1 }, lit, dark); },
  "vertigoStone.paintShadow": () => undefined, "vertigoStone.paintBoost": () => undefined,
  "vertigoStone3d.layRoad": (orig, [M, keep]) => {
    const mine = (p: any) => !p.wrap && (!keep || keep(p)), out = orig(M, M === L ? mine : keep);
    if (M !== L) return out;
    out.kerbs = out.kerbs.filter((m: T.Matrix4) => { const q = new T.Vector3().setFromMatrixPosition(m); void q; return true; });
    extras(out, L, tr);
    for (const o of alts) {
      const first = o.tr.partEnd[o.part - 1] ?? 0, last = o.tr.partEnd[o.part]!, only = o.L.course.pieces.filter((p: any) => p.s1 / U >= first - 0.01 && p.s2 / U <= last + 0.01), more = orig(o.L, (p: any) => only.includes(p) && !p.wrap);
      extras(more, o.L, { ...o.tr, pieces: o.tr.pieces.map((p, i) => ({ ...p, ...(only.includes(o.L.course.pieces[i]!) ? {} : { kerb: false, strip: undefined, kind: "gap" as const }) })) });
      for (const k of Object.keys(out)) { if (Array.isArray(out[k])) { out[k].push(...more[k]); continue; } const base = out[k].at.length / 3; for (const f of Object.keys(out[k])) if (Array.isArray(out[k][f])) for (const v of more[k][f]) out[k][f].push(f === "ix" ? v + base : v); }
    }
    return out;
  },
};
const edit = (s: any, t: number) => {
  const q = at(t), k = q.s * U; let pi = L.course.pieces.findIndex((p) => k < p.s2); if (pi < 0) pi = L.course.pieces.length - 1;
  Object.assign(s, { tick: 400 + Math.round(t * 60), phase: 1, s: Math.round(k), u: 0, tu: 0, h: 0, air: 0, pi, route: 0, boost: 0, cells: 0, sp: -1, prog: 0, gi: 0, gemTick: -999, cellTick: -999, boosts: 0, gems: 0, hops: 0, paid: 0, best: Math.round(Math.max(k, 0)) + 30 * U, ended: 0, falls: 0 });
  header(q.t, q.s / tr.len); say({ v: Math.round(q.v * 10) / 10, base: c.base, hold: q.hold, hit: q.t - q.hit, kind: q.what });
};
export default (cuts as Cut[]).map((q): Scene => ({
  id: q.id, secs: q.secs, stills: [], settle: 6, tick: () => 400, edit, hooks,
  three(k, t) {
    const b = body(t), s = at(t), p = tr.pieces[s.i]!, n = b.n;
    if (s.hold <= 0 && p.kind !== "gap") k.group.add(disc(b.p.clone().addScaledVector(n, -(s.air ? Math.max(0, s.h) : 0) - R + 0.022), n, 0.36 * (1 + Math.max(0, s.h) * 0.5), "10,14,20", 0.62 * clamp(1 - Math.max(0, s.h) / 1.3)));
    // The line it has rolled.
    const pts: T.Vector3[] = [], ns: T.Vector3[] = []; for (let i = 26; i >= 0; i--) { const q2 = at(t - i * 0.02), pc = tr.pieces[q2.i]!; if (q2.hold > 0 || q2.air || pc.kind === "gap" || t - i * 0.02 < -cut.from) { pts.length = ns.length = 0; continue; } const w = bodyOf(q2); pts.push(w.p.clone().addScaledVector(w.n, -R + 0.02)); ns.push(w.n); }
    if (pts.length > 3 && s.hold <= 0) ribbon(k, pts, (i) => { const d = pts[Math.min(pts.length - 1, i + 1)]!.clone().sub(pts[Math.max(0, i - 1)]!); return d.lengthSq() < 1e-9 ? new T.Vector3(1, 0, 0) : d.cross(ns[i]!); }, 0.1, "#FFB84A", 0.2 + 0.5 * ease(s.v, 4.5, 8));
    if (s.air && s.spin) { const h = vgHeading(L, s.s), right = new T.Vector3(Math.cos(h), 0, Math.sin(h)); whirl(k, b.p, s.spin > 2 ? new T.Vector3(0, s.spin === 3 ? 1 : -1, 0) : right.multiplyScalar(s.spin === 1 ? -1 : 1), 1, s.spin === 1 ? "#FFB02E" : s.spin === 2 ? "#9FEFFF" : "#C9FF8A", s.t * 28); }
    if (s.hook > 0) whirl(k, b.p, new T.Vector3(0, -s.side, 0), s.hook, "#C9FF8A", s.t * 28);
    const age = s.t - s.hit; if (age < 0.35 && s.what === 1) { const l = new T.PointLight("#ffb84a", 9 * (1 - age / 0.35), 4, 1.4); l.position.copy(b.p); k.group.add(l); }
    if (p.kind === "round") { const l = new T.DirectionalLight("#bcd8ea", 1.5); l.position.set(0.5, -3, 1.2); k.group.add(l); }
  },
  art(g, t) {
    const s = at(t), a = act(t), age = s.t - s.hit;
    if (age >= 0 && age < 0.7 && s.hold <= 0 && [1, 2, 3, 5].includes(s.what)) {
      const h = at(t - age), b = bodyOf(h), p = tr.pieces[h.i]!, e = Math.sign(h.u), q = s.what === 5 ? b.p.clone().setY(b.p.y - R) : v3(vgScenePt(L, h.s, e * (p.hw - 0.05), 0.15)), z = g.at3(q.x, q.y, q.z), col = s.what === 1 ? "#FFC95A" : s.what === 3 ? "#FF6A4A" : "#D8F4FF";
      if (z[2] > 0 && z[2] < 900) { if (s.what !== 2) g.glow(z[0], z[1], 60, col, 0.9 * clamp(1 - age / 0.3)); g.sparks(z[0], z[1], age, col, s.what === 1 ? 26 : 14, s.what === 3 ? 260 : 190, h.i + 3); }
    }
    // Thumb one drags to steer, and swipes for spin once the ball is up; thumb two taps to hop.
    let back = 0; while (back < 40 && !at(t - back / 60).air) back++; const hop = at(t).air && at(t).vh > 2.6 && at(t).hops > at(t - 0.2).hops;
    const up = s.air && s.spin; let k = 0; if (up) { while (k < 60 && at(t - k / 60).spin === s.spin && at(t - k / 60).air) k++; }
    if (s.hold > 0) g.thumb(118, 742, { down: false });
    else if (up) { const w = ease(k, 0, 9), d = s.spin === 1 ? [0, -1] : s.spin === 2 ? [0, 1] : s.spin === 3 ? [-1, 0] : [1, 0]; g.thumb(118 + d[0]! * 70 * w, 730 + d[1]! * 62 * w, { down: k < 14, from: [[118, 730]] }); }
    else g.thumb(118 + s.steer * 62, 742, { down: !s.air });
    g.thumb(326, 742, { down: hop }); void a; void STEER; void ring; void under;
  },
}));
