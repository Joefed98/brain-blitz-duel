/** Swerve's three ideas on its real screen: the signed renderer draws the sky, ship, rocks, beam and gems; solid.ts adds the stone that has to be bored, slipped through or split. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { __priv as L } from "../../../../../../src/lib/arcade/swerve4Look.renderer";
import { actionImage } from "../../../../../../src/lib/arcade/actionArt";
import type { Scene } from "../_rig/mech";
import { clamp, ease, keys, lin, mix, rand } from "../_rig/kit";
import { BACK, FOCAL, VP, W, half, layer, rock, ship as solidShip, tunnel, type Eye } from "./solid";
import * as T from "three";

type C2 = CanvasRenderingContext2D;
/** A thing in the field: z = world units ahead of the ship (negative is ahead, as in 3D). */
interface Thing { x: number; y: number; z: number; r: number; kind?: number; seed?: number; draw?: (c: C2) => void }
interface Shot {
  x: (t: number) => number; y: (t: number) => number; up?: (t: number) => number; bank?: (t: number) => number; roll?: (t: number) => number;
  thrust?: (t: number) => number; charge?: (t: number) => number; lance?: (t: number) => number | null; lit?: (t: number) => number;
  things: (t: number) => Thing[]; bolts?: (t: number) => { x: number; y: number; z: number }[]; clouds?: (t: number) => { x: number; y: number; z: number; n: number }[];
}
const TICK = 300, S = 0.3, eye: Eye = { x: 0, y: 0, up: 35.65 };
/** The picture's own camera, so that art drawn by hand lands where the game's does. */
export const at = (x: number, y: number, z: number) => { const u = FOCAL / Math.max(2, BACK - z); return { x: W / 2 + (x - eye.x) * u, y: VP - (y - eye.y - eye.up) * u, u }; };
let now: Thing[] = [];
const edit = (o: Shot) => (s: any, t: number) => {
  const z = s.tick * 12;
  Object.assign(s, { x: Math.round(o.x(t) * 256), y: Math.round(o.y(t) * 256), acted: 1, shields: 3, hits: 0, charge: Math.round(o.charge?.(t) ?? 2), ended: 0, extra: [], gone: [], next: 0, lastHit: null, lastSplit: null, lastNear: null, lastBlast: null, lastLock: null, lastLance: null, shards: 44, near: 17, cutPoints: 12 });
  s.setup = { ...s.setup, rocks: [], waves: s.setup.waves.map((w: any) => ({ ...w, storm: 0 })) };
  s.bolts = (o.bolts?.(t) ?? []).map((b) => ({ x: b.x * 256, y: b.y * 256, z: z - b.z / S, z0: z - 900 }));
  s.clouds = (o.clouds?.(t) ?? []).map((b, i) => ({ x: b.x * 256, y: b.y * 256, z: z - b.z / S + i * 0.001, n: b.n }));
  const l = o.lance?.(t);
  if (l !== null && l !== undefined) s.lastLance = { tick: s.tick, x: s.x, y: s.y, z0: z, z1: z - l / S, breaks: 1 };
  eye.x = o.x(t) * 0.86; eye.y = o.y(t) * 0.86; eye.up = o.up?.(t) ?? 35.65;
  now = o.things(t);
};
let hull: T.Group | null = null;
const hooks = (o: Shot): Scene["hooks"] => ({
  "swerve4Look.sv4Point": (_, [, x, y, ahead]) => at(x, y, -ahead * S),
  "swerve4Look.drawContact": () => undefined,
  "swerve4Look.watch": (_, [m], t) => { m.broke = []; m.bank = o.bank?.(t) ?? 0; },
  "swerve4Look.seenRocks": () => now.map((q, i) => ({ x: q.x, y: q.y, ahead: -q.z / S, rock: { id: q.draw ? 1000000 + i : (q.seed ?? i), z: 0, kind: q.kind ?? 0, r: q.draw ? 400 : q.r, x: 0, y: 0, vx: 0, vy: 0, t0: 0, orbit: 0, ph: 0, w: 0, role: 0, wave: 0 } })).sort((a, b) => b.ahead - a.ahead),
  "swerve4Look.sv4Rock": (orig, a) => { const id = a[4].seed / 7; if (id >= 1000000) now[id - 1000000]!.draw!(a[0]); else orig(...a); },
  "swerve4Look.sv4Ship": (orig, [c, x, y, k], t) => {
    const roll = o.roll?.(t) ?? 0, look = { ...k, thrust: o.thrust?.(t) ?? 1.5, ...(o.lit?.(t) ? { lit: { colour: "#5fdcff", a: o.lit(t) } } : {}) };
    if (Math.abs(roll) < 0.02) return orig(c, x, y, look);
    const img = actionImage("swerve/ship0" as any) as HTMLImageElement;
    hull ??= solidShip(img);
    hull.position.set(o.x(t), o.y(t), 0); hull.rotation.set(0, 0, -roll);
    // The flames leave the engines where the roll has put them.
    const f = L.flame(), cos = Math.cos(roll), sin = Math.sin(roll);
    for (const s of [-1, 1]) {
      const px = o.x(t) + s * 2 * cos - 0.75 * sin, py = o.y(t) - s * 2 * sin - 0.75 * cos, p = at(px, py, 4.3), q = at(px, py, 24);
      const len = Math.hypot(q.x - p.x, q.y - p.y) * (look.thrust / 1.5);
      c.save(); c.translate(p.x, p.y); c.rotate(Math.atan2(q.y - p.y, q.x - p.x) - Math.PI / 2); c.globalCompositeOperation = "lighter"; c.drawImage(f, -20, -2, 40, len); c.restore();
    }
    c.drawImage(layer(eye, [hull]), 0, 0, W, 792);
    for (const s of [-1, 1]) { const p = at(o.x(t) + s * 2 * cos - 0.75 * sin, o.y(t) - s * 2 * sin - 0.75 * cos, 4.4); c.save(); c.globalCompositeOperation = "lighter"; const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, 24); g.addColorStop(0, "rgba(190,245,255,.95)"); g.addColorStop(0.35, "rgba(73,220,255,.5)"); g.addColorStop(1, "rgba(73,220,255,0)"); c.fillStyle = g; c.fillRect(p.x - 24, p.y - 24, 48, 48); c.restore(); }
  },
});
const put = (c: C2, o: T.Object3D[]) => c.drawImage(layer(eye, o), 0, 0, W, 792);
const cache = new Map<string, any>();
const once = <V,>(k: string, f: () => V): V => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
/** Stone and crystal thrown from a point, in the field's own depth. */
function thrown(from: { x: number; y: number; z: number }, age: number, n: number, seed: number, o: { size: number; speed: number; ahead: number; ring?: number; gems?: number }): Thing[] {
  if (age < 0) return [];
  const r = rand(seed), out: Thing[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + r() * 0.7, v = o.speed * (0.45 + r() * 0.8), d = (o.ring ?? 0) + (v * (1 - Math.exp(-age * 1.6))) / 1.6, zz = from.z - o.ahead * (0.3 + r()) * age, sz = o.size * (0.6 + r() * 0.9), rot = r() * 6, sp = (r() - 0.5) * 5, gem = r() < (o.gems ?? 0.4), k = i;
    const x = from.x + Math.cos(a) * d, y = from.y + Math.sin(a) * d;
    out.push({ x, y, z: zz, r: sz, draw: (c) => { const p = at(x, y, zz); if (BACK - zz < 12) return; const al = clamp(1.7 - age * 0.9); if (gem) L.sv4Gem(c, k, p.x, p.y, sz * p.u * 0.9, rot + sp * age, al); else L.sv4Frag(c, k, p.x, p.y, sz * p.u * 1.5, rot + sp * age, al); } });
  }
  return out;
}
const burst = (x: number, y: number, z: number, R: number, age: number, dur: number, seed: number, colour = "#38f5df"): Thing[] => (age < 0 || age > dur ? [] : [{ x, y, z, r: R, draw: (c) => { const p = at(x, y, z); L.sv4Burst(c, p.x, p.y, R * p.u, colour, age / dur, seed); } }]);
const button = { x: 340, y: 790 };

/* A: through the heart. */
const RA = 95, LONG = 1.12, HOLE = 17;
const zA = (t: number) => lin(t, [[0, -345], [0.9, -285], [1.7, -205], [2.3, -112], [3.5, 112], [5, 460]]);
const bore = (t: number) => ease(t, 1.15, 1.5), deep = (t: number) => lin(t, [[1.2, 100], [2.3, 22], [3.0, -104]]), OUT = 3.5;
const A: Shot = {
  x: (t) => keys(t, [[0, -27], [0.95, 0], [3.5, 0], [4.6, 10]]),
  y: (t) => keys(t, [[0, -16], [0.95, 0]]),
  up: (t) => keys(t, [[0, 35.65], [1.5, 30], [2.25, 10], [3.45, 10], [4.5, 33]]),
  bank: (t) => keys(t, [[0, 0.1], [0.35, 0.95], [0.75, 0.5], [1, 0], [3.6, 0], [4.1, 0.5], [4.6, 0]]),
  thrust: (t) => keys(t, [[0, 1.4], [1.8, 1.5], [2.3, 1.9], [3.5, 2.2], [4.2, 2.6]]),
  charge: (t) => lin(t, [[1, 5], [3.05, 0]]),
  lance: (t) => (t > 1 && t < 3.08 ? (t < 1.2 ? zA(t) + 100 : zA(t) + deep(t)) : null),
  lit: (t) => (t > 1 && t < 3.08 ? 0.8 : 0),
  things: (t) => {
    const z = zA(t), big = once("A", () => rock(RA, 3, { detail: 2.4, vein: [0, 0, 1], long: LONG, seg: 60 })), tube = once("Atube", () => tunnel(HOLE, RA * LONG * 1.98, 5));
    const through = t > 3, hole = bore(t) * HOLE * 1.02, out: Thing[] = [];
    if (z < 104 + 60) out.push({ x: 0, y: 0, z: Math.min(-0.5, z), r: RA, draw: (c) => {
      big.mesh.position.set(0, 1.5, z); big.mesh.rotation.set(keys(t, [[0, -0.12], [1.05, 0]]), keys(t, [[0, 0.62], [1.05, 0]]), 0);
      const heat = t > 1.02 ? [{ x: 0, y: 1.5, z: z + 98, r: 7 + 30 * ease(t, 1.02, 1.5) }] : [];
      const parts: T.Object3D[] = [big.set({ fog: 0.3 * ease(-z, 200, 360), vein: t < 1.2 ? 1 : 0.5 * (1 - bore(t)), hot: hole > 1 ? [] : heat, hole: hole > 0.5 ? { r: hole, x: 0, y: 1.5, through, hot: keys(t, [[1.15, 1.2], [2.6, 0.55]]) } : undefined })];
      if (hole > 2) { const k = hole / HOLE, m = tube.set(0, 1.5, z + RA * LONG * 0.9, z + Math.min(94, deep(t)), { melt: through ? Math.max(0.25, 1 - (t - 3) * 2.2) : 1, cap: !through, open: through ? 1 : 0, t }); m[0]!.scale.set(k, k, 1); m[1]!.scale.set(k, k, 1); parts.push(...m); }
      put(c, parts);
    } });
    const small: [number, number, number, number, number][] = [[-70, 46, -150, 14, 2], [84, -40, -120, 17, 0], [-112, -30, -60, 20, 0], [118, 60, -30, 16, 2]];
    if (t < 2.3) for (const [i, q] of small.entries()) out.push({ x: q[0], y: q[1], z: z + 120 + q[2], r: q[3], kind: q[4], seed: 11 + i });
    if (t > OUT - 0.45) {
      const far: [number, number, number, number, number][] = [[-60, 30, -420, 18, 0], [70, 8, -470, 15, 2], [20, 70, -520, 20, 0], [-100, -26, -380, 16, 2], [104, 52, -400, 14, 0], [-20, -40, -560, 18, 0]];
      for (const [i, q] of far.entries()) out.push({ x: q[0], y: q[1], z: q[2] + (t - OUT) * 110, r: q[3], kind: q[4], seed: 40 + i });
    }
    const age = t - (OUT - 0.12), zz = z - 108;
    out.push(...thrown({ x: 0, y: 1.5, z: -18 }, age, 26, 21, { size: 9, speed: 62, ahead: 60, ring: 17, gems: 0.25 }), ...thrown({ x: 0, y: 1.5, z: -30 }, age, 16, 8, { size: 3.6, speed: 34, ahead: 120, ring: 13, gems: 1 }));
    if (age > 0 && age < 0.5) out.push({ x: 0, y: 0, z: -22, r: 20, draw: (c) => { const p = at(0, 1.5, zz > -40 ? -26 : zz); L.sv4Burst(c, p.x, p.y, 95, "#7df3ff", age / 0.5, 5, 40); } });
    return out;
  },
  clouds: (t) => (t > OUT + 0.1 ? [{ x: 4, y: 2, z: -150 + (t - OUT) * 130, n: 6 }, { x: 8, y: 4, z: -250 + (t - OUT) * 130, n: 5 }] : []),
};

/* B: knife edge. */
const RB = 64;
const slits = [{ x: 0, at: 1.85, gap: 3.5 }, { x: 34, at: 3.75, gap: 3.4 }];
const zB = (t: number, k: number) => (t - slits[k]!.at) * 165;
const B: Shot = {
  x: (t) => keys(t, [[0, -20], [0.85, 0], [2.3, 0], [3.0, 34]]),
  y: (t) => keys(t, [[0, -10], [0.9, 0], [2.4, 0], [3.0, 3]]),
  roll: (t) => keys(t, [[0.75, 0], [1.2, 1.5708], [2.12, 1.5708], [2.42, 0], [2.95, 0], [3.35, 1.5708], [4.05, 1.5708], [4.4, 3.1416 * 2]]),
  bank: (t) => keys(t, [[0, 0.6], [0.3, 0.9], [0.7, 0], [2.3, 0], [2.55, 0.95], [2.9, 0]]),
  up: (t) => keys(t, [[0, 35.65], [1.3, 22], [2.2, 22], [2.6, 33], [3, 33], [3.4, 22], [4.4, 30]]),
  thrust: (t) => keys(t, [[0, 1.4], [1.7, 1.6], [2.1, 2.2], [2.8, 1.5], [4, 2.4]]),
  charge: (t) => (t < 1.8 ? 2 : t < 1.95 ? 3 : t < 3.7 ? 4 : 5),
  things: (t) => {
    const out: Thing[] = [];
    slits.forEach((q, k) => {
      const z = zB(t, k);
      if (z < -470 || z > 120) return;
      for (const s of [-1, 1]) out.push({ x: q.x + s * (RB + q.gap), y: 0, z: z + s * 0.2, r: RB, draw: (c) => { const m = once(`B${k}${s}`, () => rock(RB, 12 + k * 5 + s, { iron: true, detail: 2.2, seg: 50 })); m.mesh.position.set(q.x + s * (RB + q.gap), 1, z); m.mesh.rotation.set(0.4 * s, k + s * 0.8 + t * 0.05 * s, 0.7 * k); put(c, [m.set({ fog: 0.5 * ease(-z, 170, 420), tint: 1 })]); } });
      // The charge jumps off both faces to the hull between them.
      if (Math.abs(z) < 24) out.push({ x: q.x, y: 0, z: -0.05, r: 1, draw: (c) => { c.save(); c.globalCompositeOperation = "lighter"; c.lineJoin = "round"; const a = 1 - Math.abs(z) / 24, n = Math.floor(t * 20); for (const s of [-1, 1]) for (const [i, h] of [-6.5, 1, 7].entries()) { const p = at(q.x + s * (q.gap + (RB - Math.sqrt(RB * RB - h * h)) + 0.3), h, 0), e = at(B.x(t) + s * 1.1, h * 0.72, 0); L.arc(c, p.x, p.y, e.x, e.y, n * 13 + i * 31 + s, 1.1, 7, a); L.actionGlow?.(c, p.x, p.y, 20, "#6fe9ff", 0.7 * a, 2); } c.restore(); } });
    });
    const mid = -150 + (t - 2.35) * 165;
    if (t > 1.2 && t < 2.93) out.push({ x: 34, y: 3, z: mid, r: 17, kind: 0, seed: 77 });
    out.push(...burst(34, 3, mid, 24, t - 2.93, 0.35, 7), ...thrown({ x: 34, y: 3, z: mid }, t - 2.93, 9, 31, { size: 7, speed: 48, ahead: -120, gems: 0.5 }));
    const far: [number, number, number, number, number][] = [[-70, 60, -520, 16, 0], [92, -44, -560, 18, 2], [40, 90, -620, 15, 0], [-40, -20, -640, 17, 0], [70, 40, -760, 18, 0], [10, 0, -820, 16, 2]];
    for (const [i, q] of far.entries()) { const z = q[2] + t * 130; if (z < 40) out.push({ x: q[0], y: q[1], z, r: q[3], kind: q[4], seed: 90 + i }); }
    return out;
  },
  bolts: (t) => [0.05, 0.3, 0.55, 2.45, 2.68].map((k) => ({ k, z: -(t - k) * 520 - 14 })).filter((b) => t > b.k && b.z > (b.k < 1 ? -300 : -150 + (t - 2.35) * 165)).map((b) => ({ x: B.x(b.k), y: B.y(b.k), z: b.z })),
  clouds: (t) => (t > 3 ? [0, 1, 2].map((i) => ({ x: 34, y: 3, z: -120 - i * 60 + (t - 3.6) * 165, n: 4 })).filter((q) => q.z < 6) : []),
};

/* C: split shot. */
const RC = 27, SPLIT = 1.75;
const zC = (t: number) => lin(t, [[0, -290], [1.75, -140], [2.6, -92], [3.4, 40], [4.2, 170]]);
const shots = [{ fire: 0.42, y: -15 }, { fire: 0.86, y: 0 }, { fire: 1.32, y: 15 }];
const hitAt = (k: number) => shots[k]!.fire + 0.3;
const BESIDE = [{ x: -51, y: 3, r: 14, kind: 0, seed: 0 }, { x: 52, y: -4, r: 15, kind: 0, seed: 1 }];
const away = (t: number) => { const a = Math.max(0, t - SPLIT); return 1.2 + a * 20 + a * a * 62; };
const CRASH = [2.02, 2.02];
const C: Shot = {
  x: () => 0,
  y: (t) => keys(t, [[0, -20], [0.42, -15], [0.86, 0], [1.32, 15], [1.9, 14], [2.8, 0]]),
  up: (t) => keys(t, [[0, 35.65], [4.2, 34]]),
  thrust: (t) => keys(t, [[0, 1.4], [2.2, 1.4], [2.8, 2.2]]),
  charge: (t) => (t < 2.9 ? 3 : 4),
  things: (t) => {
    const z = zC(t), out: Thing[] = [];
    if (z < 50) for (const s of [-1, 1] as const) {
      const open = Math.max(0, t - SPLIT), x = t < SPLIT ? 0 : s * away(t);
      out.push({ x, y: 0, z: z + s * 0.1, r: RC, draw: (c) => {
        const h = once(`C${s}`, () => half(RC, 7, s, 2.1)); h.group.position.set(x, 0, z); h.group.rotation.set(0, s * Math.min(1.15, open * 2.6) + 0, s * -open * 0.9); 
        const n = shots.filter((_, k) => t >= hitAt(k)).length;
        put(c, [h.set({ seam: 0.75 + 0.12 * n, fog: 0.25 * ease(-z, 180, 300), glow: 1 + Math.max(0, 1 - open * 2), hot: shots.flatMap((q, k) => (t >= hitAt(k) ? [{ x, y: q.y * 0.98, z: z + Math.sqrt(RC * RC - q.y * q.y) * 0.97, r: 3.6 * (1 + Math.max(0, 1 - (t - hitAt(k)) * 4)) }] : [])).filter(() => open < 0.05) })]);
      } });
    }
    BESIDE.forEach((q, i) => { const w = CRASH[i]!, zz = z - 2; if (t < w && z < 50) out.push({ ...q, z: zz }); out.push(...burst(q.x, q.y, zz, q.r * 1.35, t - w, 0.36, i + 3), ...thrown({ x: q.x, y: q.y, z: zz }, t - w, 10, 50 + i, { size: 8, speed: 46, ahead: 6, gems: 0.45 })); });
    shots.forEach((q, k) => out.push(...burst(0, q.y, z + 27, 7, t - hitAt(k), 0.24, k, "#ffc261")));
    out.push(...burst(0, 0, z + 20, 34, t - SPLIT, 0.4, 9), ...thrown({ x: 0, y: 0, z: z + 4 }, t - SPLIT, 14, 70, { size: 4, speed: 20, ahead: 4, gems: 1 }));
    const far: [number, number, number, number, number][] = [[-36, 64, -470, 17, 0], [60, 50, -430, 15, 2], [-90, -36, -500, 16, 2], [30, -50, -540, 18, 0], [0, 20, -640, 17, 0], [96, 0, -600, 16, 0]];
    for (const [i, q] of far.entries()) out.push({ x: q[0], y: q[1], z: q[2] + t * 80, r: q[3], kind: q[4], seed: 120 + i });
    return out;
  },
  bolts: (t) => shots.filter((q, k) => t > q.fire && t < hitAt(k)).map((q) => ({ x: 0, y: q.y, z: mix(-14, zC(t) + 24, (t - q.fire) / 0.3) })),
  clouds: (t) => (t > 2.2 ? [-14, 0, 14].map((x, i) => ({ x, y: 2, z: zC(t) - 2 - i * 8, n: 5 })).filter((q) => q.z < 4) : []),
};

export default [
  {
    id: "a", secs: 5, stills: [0.2, 1.1, 1.75, 2.35, 3.08, 3.68], settle: 3, tick: (t) => TICK + t * 60, edit: edit(A), hooks: hooks(A),
    art(g, t) {
      const x = 104 + (A.x(t) + 27) * 2.4, y = 716 - (A.y(t) + 16) * 2.4;
      g.thumb(x, y, { from: t < 1 && t > 0.1 ? Array.from({ length: 6 }, (_, i) => { const u = Math.max(0, t - 0.4 * (1 - i / 6)); return [104 + (A.x(u) + 27) * 2.4, 716 - (A.y(u) + 16) * 2.4] as [number, number]; }) : [] });
      g.thumb(button.x, button.y, { down: t > 1 && t < 3.08, r: 17 });
    },
  },
  {
    id: "b", secs: 4.8, stills: [0.35, 1.0, 1.55, 1.88, 2.7, 3.72], settle: 3, tick: (t) => TICK + t * 60, edit: edit(B), hooks: hooks(B),
    art(g, t) {
      const at = (u: number): [number, number] => [92 + (B.x(u) + 20) * 1.5, 716 - (B.y(u) + 10) * 1.5], moving = (t > 0.05 && t < 0.95) || (t > 2.35 && t < 3.1);
      g.thumb(...at(t), { from: moving ? Array.from({ length: 6 }, (_, i) => at(Math.max(0, t - 0.35 * (1 - i / 6)))) : [] });
      g.thumb(250, 700, { down: (t > 0.75 && t < 2.12) || (t > 2.95 && t < 4.05) });
    },
  },
  {
    id: "c", secs: 4.2, stills: [0.3, 0.74, 1.64, 1.93, 2.16, 3.0], settle: 3, tick: (t) => TICK + t * 60, edit: edit(C), hooks: hooks(C),
    art(g, t) {
      const at = (u: number): [number, number] => [84, 778 - (C.y(u) + 20) * 2.4];
      g.thumb(...at(t), { from: t > 0.2 && t < 1.7 ? Array.from({ length: 8 }, (_, i) => at(Math.max(0, t - 0.6 * (1 - i / 8)))) : [] });
    },
  },
] satisfies Scene[];
