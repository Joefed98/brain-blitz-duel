/**
 * Vertigo's rolling race drawn (vertigoRev 4, 31 Dec 2026; display only). The signed look's own sky, islands, stone road, gate and
 * steel ball (vertigoStone.renderer.ts), on a course of three heights: raised kerbs, speed strips, the rounded slab that is run
 * along on both faces, and its wall. Where everything stands and where it is seen from is vertigoRollView.ts.
 *
 * Two uses. On its own it is the whole picture (the intro, the reveal, replays, reduced motion, a phone without WebGL). Under the
 * 3D view (three/games/vertigoRoll3d.ts) the solid things are the 3D canvas's and only the marks are drawn here: the line behind
 * the ball, its shade, the light its spin drags round, the sparks, and the ring that runs down after a fall.
 */
import { drawGhostFigure, liveRivalsNow, rivalGhostNow } from "./courseGhosts.renderer";
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";
import { reducedMotion } from "./art.renderer";
import { arcadeFx, type ArcadeFxSpec } from "./arcadeFx.renderer";
import type { CanvasSize } from "./engine";
import { VR_EV, VR_FLARE, VR_GAP, VR_HOLD, VR_ROAD, VR_SLAB, VR_U, vrHalf, type VrState } from "./vertigoRoll";
import { vrBody, vrFrame, vrHead, vrNewView, vrPathOf, vrPt, vrRound, vrShown, vrWallShown, VR_R, VR_ROUND, vrSkin, type V3, type VrFrame, type VrPath, type VrRace, type VrView } from "./vertigoRollView";
import { vgGlow, vgGround } from "./vertigoArt.renderer";
import { drawVertigoFinish } from "./vertigoFinish.renderer";
import {
  fogged, gateOf, type Isle, ISLE_R, ground, islesOf, overClear, paintBack, paintBall, paintDeck, paintGate, paintIsle, paintMound, paintPiers, paintWorld, sceneOf, see, shape, solidElsewhere, vignette, type GateAt, type Pt, type Scene,
} from "./vertigoStone.renderer";
import { vgHeading, vgPt } from "./vertigoView";
import type { VgPiece } from "./vertigo";

type Ctx = CanvasRenderingContext2D;
const uu = (n: number) => n / VR_U;
const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** The raised kerb: its height and how thick it stands outside the road (its inner face is where the ball is stopped). */
export const VR_KERB = { h: 0.26, w: 0.2 } as const;
/** The wall across a slab: its height, how thick, and half the width of its door (the ball's own room and no more). */
export const VR_WALL = { h: 1.72, deep: 0.3, door: 0.58, lintel: 1.3 } as const;
/** What a spin drags round the ball: forward gold, back ice, side green. */
export const VR_SPIN = ["", "255,176,46", "159,239,255", "201,255,138", "201,255,138"] as const;

/** The face of a kerb at a place: how far out its inner face stands and how high it is there. */
export function vrKerbAt(i: number, f: VrFrame["w"], at: number): { in: number; h: number } | null {
  const p = f.c.pieces[i]!;
  if (!p.kerb || p.kind !== VR_ROAD) return null;
  const hw = uu(vrHalf(p, Math.min(p.len, Math.max(0, at * VR_U)))), t = p.flare ? clamp((at * VR_U) / VR_FLARE) : 1;
  return { in: hw + VR_R * (1 - t), h: VR_KERB.h * smooth(0, 1, t) };
}

/* ================================ The world, painted ================================ */

function quad(v: Scene, pts: readonly V3[], col: string): Pt[] | null {
  const q = pts.map((p) => see(v, p));
  if (q.some((z) => !z)) return null;
  const d = (q[0]!.d + q[2]!.d) / 2;
  v.ctx.fillStyle = fogged(col, d);
  if (!shape(v.ctx, q)) return null;
  v.ctx.fill();
  return q as Pt[];
}
/** Places along a stretch, close together near the eye. */
function marks(v: Scene, w: VrFrame["w"], i: number, a: number, b: number, fine: number): number[] {
  const out = [a];
  for (let s = a; s < b - 1e-6 && out.length < 90; ) {
    const p = vrPt(w, i, s, 0), d = Math.hypot(p[0] - v.eye[0], p[1] - v.eye[1], p[2] - v.eye[2]);
    s = Math.min(b, s + clamp(d * fine, 0.22, 2.4));
    out.push(s);
  }
  return out;
}
function paintKerbs(v: Scene, w: VrFrame["w"], i: number, a: number, b: number): void {
  const c = marks(v, w, i, a, b, v.dpr > 1.4 ? 0.1 : 0.12), mid = vrPt(w, i, (a + b) / 2, 0), h = vrHead(w, i, (a + b) / 2);
  const cap = (s: number, e: number) => {
    const q = vrKerbAt(i, w, s)!, before = s < 0.01 ? w.back[i]! : i, on = s < 0.01 ? w.c.pieces[before]?.kerb : w.c.pieces[i]!.nx.some((n) => w.c.pieces[n.to]!.kerb);
    if (on || q.h < 0.02) return;
    quad(v, [vrPt(w, i, s, e * q.in, 0), vrPt(w, i, s, e * (q.in + VR_KERB.w), -0.3), vrPt(w, i, s, e * (q.in + VR_KERB.w), q.h), vrPt(w, i, s, e * q.in, q.h)], "#C2AE8B");
  };
  const L = w.laid[i]!.len;
  // The far side first.
  const near = (v.eye[0] - mid[0]) * Math.cos(h) - (v.eye[1] - mid[1]) * Math.sin(h) > 0 ? 1 : -1;
  for (const e of [-near, near]) {
    if (b > L - 0.01) cap(L, e);
    const at = (s: number, q: { in: number; h: number }, out: number, y: number) => vrPt(w, i, s, e * (q.in + out), y * q.h);
    const places = c.map((s) => {
      const q = vrKerbAt(i, w, s)!, o = at(s, q, VR_KERB.w, 1), th = vrHead(w, i, s);
      return { s, q, side: ((v.eye[0] - o[0]) * Math.cos(th) - (v.eye[1] - o[1]) * Math.sin(th)) * e, d: Math.hypot(v.eye[0] - o[0], v.eye[1] - o[1], v.eye[2] - o[2]) };
    });
    // Which of its faces is turned to the eye: the one the ball meets, the outer one, or its top alone.
    const turned = (k: number) => (places[k]!.side < -VR_KERB.w ? 1 : places[k]!.side > 0 ? 2 : 0);
    const low = (k: number) => places[k]!.q.h < 0.02 && places[k + 1]!.q.h < 0.02;
    for (let k = c.length - 2; k >= 0; k--) {
      if (low(k)) continue;
      // From the far end in. Off from the eye, a run that shares its face and its haze is one shape a side.
      let j = k;
      const { d } = places[k]!, face = turned(k), band = Math.floor(d / 7);
      if (d > 7) while (j > 0 && !low(j - 1) && turned(j - 1) === face && places[j - 1]!.d > 7 && Math.floor(places[j - 1]!.d / 7) === band) j--;
      const run = places.slice(j, k + 2);
      const band4 = (x0: number, y0: number, x1: number, y1: number, col: string) => quad(v, [...run.map((p) => at(p.s, p.q, x0, y0)), ...run.map((p) => at(p.s, p.q, x1, y1)).reverse()], col);
      if (face === 1) band4(0, 0, 0, 1, e < 0 ? "#8D7C63" : "#BBA683");
      if (face === 2) band4(VR_KERB.w, -1.15, VR_KERB.w, 1, "#7C6C55");
      band4(0, 1, VR_KERB.w, 1, j < k ? "#D0BF9F" : (k + Math.floor(places[k]!.s)) & 1 ? "#D6C6A6" : "#CBB996");
      // Its bronze rail, on the edge the ball meets.
      if (face === 1 && d < 30) band4(0, 0.72, 0, 1, "#B87A42");
      k = j;
    }
    if (a < 0.01) cap(0, e);
  }
}
function paintStripOn(v: Scene, w: VrFrame["w"], i: number): void {
  const p = w.c.pieces[i]!, t = p.strip;
  if (!t) return;
  // One on the underside is seen from below only.
  const under = vrPt(w, i, uu(t.a), 0, -VR_ROUND);
  if (t.under && v.eye[2] > under[2]) return;
  const [a, b, lo, hi] = [uu(t.a), uu(t.b), uu(t.lo), uu(t.hi)], y = t.under ? -2 * VR_ROUND - 0.006 : 0.007, c = marks(v, w, i, a, b, 0.06);
  const at = (s: number, u: number) => vrPt(w, i, s, u, y);
  const along = (x: number, z: number, col: string) => {
    // In one shape where all of it is seen; else what of it is.
    if (c.length > 2 && quad(v, [...c.map((s) => at(s, x)), ...c.map((s) => at(s, z)).reverse()], col)) return;
    for (let k = c.length - 2; k >= 0; k--) quad(v, [at(c[k]!, x), at(c[k + 1]!, x), at(c[k + 1]!, z), at(c[k]!, z)], col);
  };
  along(lo, hi, "#FFA91A");
  const mid = (lo + hi) / 2, r = (hi - lo) * 0.36;
  for (let s = b - 0.4; s > a; s -= 0.42) {
    const m = see(v, at(s, mid));
    if (!m || m.d > 24) continue;
    v.ctx.fillStyle = "#FFF1BE";
    if (shape(v.ctx, [[-r, 0], [0, 0.2], [r, 0], [r, 0.12], [0, 0.32], [-r, 0.12]].map(([u, d]) => see(v, vrPt(w, i, s + d!, mid + u!, y + (t.under ? -0.004 : 0.004)))))) v.ctx.fill();
  }
  for (const e of [lo, hi]) along(e - 0.02, e + 0.02, "#8A5A2C");
}
/** The rounded slab, faces turned to the eye only, the far ones first. */
function paintSlab(v: Scene, w: VrFrame["w"], i: number, a: number, b: number): void {
  const p = w.c.pieces[i]!, hw = uu(p.hw), c = marks(v, w, i, a, b, 0.09), pave = vgGround("paving"), rim = Math.PI * VR_ROUND;
  // Round from the middle of the top: top right, the right edge in six, the underside, the left edge in six, top left.
  const cut = [-hw, hw, ...[1, 2, 3, 4, 5, 6].map((k) => hw + (rim * k) / 6), 3 * hw + rim, ...[1, 2, 3, 4, 5, 6].map((k) => 3 * hw + rim + (rim * k) / 6)];
  for (let k = c.length - 2; k >= 0; k--) {
    const s0 = c[k]!, s1 = c[k + 1]!, faces: { d: number; q: V3[]; tone: number; flat: boolean; u: number; wide: number }[] = [];
    for (let j = 0; j < cut.length - 1; j++) {
      const x = vrRound(cut[j]!, hw), y = vrRound(cut[j + 1]!, hw), m = vrRound((cut[j]! + cut[j + 1]!) / 2, hw);
      const g = vrSkin(w, i, (s0 + s1) / 2, (cut[j]! + cut[j + 1]!) / 2);
      if ((v.eye[0] - g.p[0]) * g.n[0] + (v.eye[1] - g.p[1]) * g.n[1] + (v.eye[2] - g.p[2]) * g.n[2] <= 0) continue;
      faces.push({ d: Math.hypot(v.eye[0] - g.p[0], v.eye[1] - g.p[1], v.eye[2] - g.p[2]), q: [vrPt(w, i, s0, x.u, x.y), vrPt(w, i, s0, y.u, y.y), vrPt(w, i, s1, x.u, x.y), vrPt(w, i, s1, y.u, y.y)], tone: m.ny, flat: Math.abs(m.ny) === 1, u: cut[j]!, wide: cut[j + 1]! - cut[j]! });
    }
    faces.sort((x, y) => y.d - x.d);
    for (const f of faces) {
      const z = f.q.map((q) => see(v, q));
      if (z.some((q) => !q)) continue;
      const t = 0.62 + 0.38 * smooth(-0.6, 0.9, f.tone), col = `#${[185, 172, 113].map((x) => Math.round(x * t).toString(16).padStart(2, "0")).join("")}`;
      if (!v.lean && f.flat && f.d < 20 && pave) {
        // Laid left to right as the eye has it, so the picture is never turned inside out.
        const [n0, n1, f0, f1] = f.tone > 0 ? [z[0]!, z[1]!, z[2]!, z[3]!] : [z[1]!, z[0]!, z[3]!, z[2]!];
        ground(v, [n0, n1, f0, f1], pave, col, 1 - f.wide / 2, s0, f.wide, s1 - s0);
        if (f.tone > 0) continue;
        v.ctx.fillStyle = "rgba(24,28,40,0.3)";
        if (shape(v.ctx, [z[0]!, z[1]!, z[3]!, z[2]!])) v.ctx.fill();
        continue;
      }
      v.ctx.fillStyle = fogged(col, f.d);
      if (shape(v.ctx, [z[0]!, z[1]!, z[3]!, z[2]!])) v.ctx.fill();
    }
  }
  // Its ends.
  for (const s of [b, a]) {
    const h = vrHead(w, i, s), m = vrPt(w, i, s, 0, -VR_ROUND), e = s === a ? -1 : 1;
    if (((v.eye[0] - m[0]) * Math.sin(h) + (v.eye[1] - m[1]) * Math.cos(h)) * e <= 0) continue;
    const rimAt = Array.from({ length: 33 }, (_, k) => { const g = vrRound((k / 32) * (4 * hw + 2 * rim), hw); return vrPt(w, i, s, g.u, g.y); });
    quad(v, rimAt, "#8F8069");
  }
}
/** The blocks of a wall with a door: spans across and heights, for both the paints. */
export function vrWallBlocks(hw: number, door: number): [number, number, number, number][] {
  const out = hw + VR_ROUND, all: [number, number, number, number][] = [[-out, door - VR_WALL.door, -0.04, VR_WALL.lintel], [door + VR_WALL.door, out, -0.04, VR_WALL.lintel], [-out, out, VR_WALL.lintel, VR_WALL.h]];
  return all.filter((q) => q[1] - q[0] > 0.05);
}
function paintWallOn(v: Scene, w: VrFrame["w"], i: number, at: number, door: number): void {
  const hw = uu(w.c.pieces[i]!.hw), D = VR_WALL.deep / 2;
  for (const [l, r, y0, y1] of vrWallBlocks(hw, door).sort((a, b) => Number(v.eye[2] > 0) * (a[2] - b[2]))) {
    const at3 = (s: number, u: number, y: number) => vrPt(w, i, at + s, u, y);
    const faces: [V3[], string][] = [
      [[at3(-D, l, y0), at3(D, l, y0), at3(D, l, y1), at3(-D, l, y1)], "#8D7C63"], [[at3(-D, r, y0), at3(D, r, y0), at3(D, r, y1), at3(-D, r, y1)], "#A8957A"],
      [[at3(-D, l, y1), at3(-D, r, y1), at3(D, r, y1), at3(D, l, y1)], "#6E8F45"], [[at3(-D, l, y0), at3(-D, r, y0), at3(D, r, y0), at3(D, l, y0)], "#5E5248"],
      [[at3(D, l, y0), at3(D, r, y0), at3(D, r, y1), at3(D, l, y1)], "#BBA683"], [[at3(-D, l, y0), at3(-D, r, y0), at3(-D, r, y1), at3(-D, l, y1)], "#BBA683"],
    ];
    const far = (q: V3[]) => Math.hypot((q[0]![0] + q[2]![0]) / 2 - v.eye[0], (q[0]![1] + q[2]![1]) / 2 - v.eye[1], (q[0]![2] + q[2]![2]) / 2 - v.eye[2]);
    for (const [q, col] of faces.sort((a, b) => far(b[0]) - far(a[0]))) quad(v, q, col);
    // Its courses of stone.
    v.ctx.strokeStyle = "rgba(60,48,36,0.45)";
    v.ctx.lineWidth = 1;
    v.ctx.beginPath();
    for (let y = y0 + 0.26; y < y1 - 0.05; y += 0.26) { const a = see(v, at3(-D, l, y)), b = see(v, at3(-D, r, y)); if (a && b) { v.ctx.moveTo(a.x, a.y); v.ctx.lineTo(b.x, b.y); } }
    v.ctx.stroke();
  }
}

/**
 * The islands beside and below the course: the same for everyone (drawing only), clear of every one of its roads from above, so
 * none stands between the eye and a road, and low enough beside them that the way ahead is seen over them. Some carry the shared
 * road on piers; none stands under a slab, which is run along underneath.
 */
const lands = new WeakMap<VrFrame["w"], Isle[]>();
export function rollIsles(w: VrFrame["w"], P: VrPath): Isle[] {
  let out = lands.get(w);
  if (!out) {
    out = [];
    const road: { x: number; y: number; z: number; hw: number }[] = [], c = w.c;
    c.pieces.forEach((p, i) => { for (let s = 0; s < w.laid[i]!.len; s += 0.9) { const q = vrPt(w, i, s, 0); road.push({ x: q[0], y: q[1], z: q[2], hw: uu(vrHalf(p, s * VR_U)) + 0.4 }); } });
    let seed = 23 + (c.pieces.length % 7);
    const r = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const end = P.L.course.gate / 1024, g = vgPt(P.L, end, 0), th = vgHeading(P.L, end), most = Math.round(end * 0.42);
    // The road's places in squares, so that a phone finds the near ones at once.
    const cells = new Map<string, typeof road>(), of = (x: number, y: number) => `${Math.floor(x / 6)},${Math.floor(y / 6)}`;
    for (const q of road) { const k = of(q.x, q.y), l = cells.get(k); if (l) l.push(q); else cells.set(k, [q]); }
    const clear = (x: number, y: number, R: number, z: number) => {
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const q of cells.get(of(x + a * 6, y + b * 6)) ?? []) { const d = Math.hypot(q.x - x, q.y - y); if (d < R + q.hw + 0.7 || (d < 11 && z > q.z + 1.6)) return false; }
      return true;
    };
    for (let t = 0; t < 1600 && out.length < most; t++) {
      const j = road[Math.floor(r() * road.length)]!, a = r() * TAU, d = 4.5 + r() * 15, i = Math.floor(r() * 4), k = (0.5 + r() * 0.7) * (d > 11 ? 1.4 : 1), R = ISLE_R[i]! * k * 1.22;
      const x = j.x + Math.cos(a) * d, y = j.y + Math.sin(a) * d, z = j.z - 0.6 - r() * 6.5 + (d > 11 ? r() * 4 : 0), flip = r() < 0.5;
      if (!clear(x, y, R, z) || out.some((o) => Math.hypot(o.w[0] - x, o.w[1] - y) < R + 3.4)) continue;
      const on = (x - g[0]) * Math.sin(th) + (y - g[1]) * Math.cos(th), across = Math.abs((x - g[0]) * Math.cos(th) - (y - g[1]) * Math.sin(th));
      if (on > -9 && across < R + 5 + Math.max(0, on) * 0.14) continue;
      out.push({ w: [x, y, z], i, k, R, flip });
    }
    for (let s = 8; s < end - 10; s += 12 + r() * 6) {
      let m = 0;
      while (m < P.list.length - 1 && s >= P.from[m + 1]!) m++;
      const p = c.pieces[P.list[m]!]!, q = vgPt(P.L, s, 0), i = Math.floor(r() * 2);
      if (p.kind !== VR_ROAD || p.way || s - P.from[m]! < 1.6 || P.from[m]! + w.laid[P.list[m]!]!.len - s < 1.6) continue;
      out.push({ w: [q[0], q[1], q[2] - 8 - r() * 2], i, k: 0.8, R: ISLE_R[i]! * 0.8, flip: r() < 0.5, pier: s });
    }
    lands.set(w, out);
  }
  P.L.isles = out;
  return out;
}

/** The world from the far end in. The roads the ball did not take fade out of its way (vrShown). */
export function paintRollWorld(v: Scene, gate: GateAt, from: number, to: number, shown?: (p: VgPiece) => boolean): void {
  if (v.low === v.H) paintBack(v);
  const f = (v.s as VrRace).frame!, w = f.w, c = w.c, over = v.s.ended !== 0, ctx = v.ctx;
  const ahead = (p: V3) => (p[0] - v.eye[0]) * v.fwd[0] + (p[1] - v.eye[1]) * v.fwd[1] + (p[2] - v.eye[2]) * v.fwd[2];
  // The strip under the stage shows the ground by the ball and no more: nothing further off is laid in it.
  const foot = v.low !== v.H;
  const items: { d: number; draw: () => void }[] = [], alphas = c.pieces.map((_, i) => (over ? (f.path.spot[i]! >= 0 ? 1 : 0) : vrShown(c, f.s, i)));
  c.pieces.forEach((p, i) => {
    const a = alphas[i]!;
    if (p.kind === VR_GAP || a < 0.02) return;
    const P = f.path.spot[i]! >= 0 ? f.path : vrPathOf(w, i), k = P.spot[i]!, s0 = P.from[k]!, len = w.laid[i]!.len, L = P.L;
    const near = f.path.spot[i]! >= 0 ? clamp(from - s0, 0, len) : 0, far = f.path.spot[i]! >= 0 ? clamp(to - s0, 0, len) : len;
    if (far - near < 0.02) return;
    const m = ahead(vrPt(w, i, (near + far) / 2, 0)), ends = [ahead(vrPt(w, i, near, 0)), ahead(vrPt(w, i, far, 0))];
    if (Math.max(...ends, m) < -0.5 || Math.min(...ends) > (foot ? 8 : 62)) return;
    const N = (k + 1 < P.as.length ? P.as[k + 1]! : L.course.pieces.length - 1) - P.as[k]!;
    if (shown && !shown(L.course.pieces[P.as[k]!]!)) return;
    items.push({ d: m, draw: () => {
      ctx.save();
      ctx.globalAlpha = a;
      if (p.kind === VR_SLAB) {
        const walls = (p.walls ?? []).map((q) => ({ at: uu(q.at), door: uu(q.door) })).sort((x, y) => y.at - x.at), below = v.eye[2] < vrPt(w, i, near, 0)[2] - VR_ROUND;
        const stands = () => { for (const q of walls) { ctx.globalAlpha = a * (over ? 1 : vrWallShown(f.sp, s0 + q.at, f.under)); paintWallOn(v, w, i, q.at, q.door); } ctx.globalAlpha = a; };
        if (below) stands();
        paintSlab(v, w, i, near, far);
        paintStripOn(v, w, i);
        if (!below) stands();
      } else {
        const on: Scene = { ...v, L };
        if (p.kerb) on.raised = s0 + (p.flare ? uu(VR_FLARE) * 0.5 : 0);
        for (let j = N - 1; j >= 0; j--) {
          const g = L.course.pieces[P.as[k]! + j]!, x = Math.max(g.s1 / 1024, s0 + near), y = Math.min(g.s2 / 1024, s0 + far);
          if (y - x > 0.01) paintDeck(on, P.as[k]! + j, x, y);
        }
        paintStripOn(v, w, i);
        if (p.kerb) paintKerbs(v, w, i, near, far);
      }
      ctx.restore();
    } });
  });
  const last = v.L.course.pieces.length - 1, end = v.L.course.pieces[last]!;
  if (end.s1 / 1024 < to) items.push({ d: ahead(vgPt(v.L, end.s1 / 1024 + 5, 0)), draw: () => paintDeck(v, last, end.s1 / 1024, end.s2 / 1024) });
  if (!v.lean) for (const q of islesOf(v.L)) {
    const d = ahead([q.w[0], q.w[1], q.w[2]]);
    if (d < -q.R || d > (v.lean ? 46 : 95)) continue;
    const under = q.w[2] < v.eye[2] - 6;
    if (foot) { const z = see(v, [q.w[0], q.w[1], q.w[2] - q.R * 2.4]); if (z && z.y < v.H) continue; }
    items.push({ d: d + (under ? 14 : 0), draw: () => { paintIsle(v, q); if (q.pier !== undefined && under) paintPiers(v, q); } });
  }
  for (const [s, R, lift, seed] of [[1.2, 3.9, -0.42, 3], [end.s1 / 1024 + 6.5, 7, -0.62, 9]] as const) {
    if (s - R > to || s + R < from - 4) continue;
    items.push({ d: ahead(vgPt(v.L, s, 0)) + R + 2, draw: () => paintMound(v, s, 0, R, lift, seed, true) });
  }
  items.push({ d: ahead(vgPt(gate.L, gate.s, 0)) - 0.4, draw: () => paintGate(v, gate) });
  items.sort((a, b) => b.d - a.d);
  for (const it of items) it.draw();
}

/* ================================ The marks over it ================================ */

/** The line it has rolled, brighter the faster it goes. */
function paintTrail(v: Scene, m: VrView, s: VrState): void {
  const t = m.trail;
  if (t.length < 4) return;
  const { ctx } = v, n = t.length - 1, gain = s.ev === VR_EV.shot || s.ev === VR_EV.run ? clamp(1 - (s.tick - s.evT) / 40) : 0;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 1; i <= n; i++) {
    const a = t[i - 1]!, b = t[i]!, f = i / n, d: V3 = [b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]];
    if (Math.hypot(...d) < 1e-5) continue;
    const side = unit(cross(d, b.n)), wide = 0.1 * (0.25 + 0.75 * f), k = (0.2 + 0.5 * smooth(4.5, 8, b.v) + 0.3 * gain) * f * f * (overClear() > 1 ? 1.6 : 0.75);
    for (const [w, x] of [[1, 0.35], [0.6, 0.5], [0.28, 0.6]] as const) {
      const q = [add(a.p, side, -wide * w), add(a.p, side, wide * w), add(b.p, side, wide * w), add(b.p, side, -wide * w)].map((p) => see(v, p));
      ctx.fillStyle = `rgba(255,${s.bite > 0 ? 226 : 184},${s.bite > 0 ? 200 : 74},${(k * x).toFixed(3)})`;
      if (shape(ctx, q)) ctx.fill();
    }
  }
  ctx.restore();
}
/** The two ways along the surface at the ball: on, and across to the right as the camera has it. */
function plane(f: VrFrame): { on: V3; right: V3 } {
  const h = vrHead(f.w, f.s.pi, uu(f.s.at)), on: V3 = [Math.sin(h), Math.cos(h), 0];
  return { on, right: cross(on, f.body.n) };
}
function ring(v: Scene, c: V3, on: V3, right: V3, r: number, n = 26, to = 1): (Pt | null)[] {
  return Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * TAU * to; return see(v, add(add(c, on, r * Math.cos(a)), right, r * Math.sin(a))); });
}
/** Its shade where it touches: it stays on the road under a hop, so that the landing is seen before it comes. */
function paintShade(v: Scene, f: VrFrame): void {
  const { foot, high, n } = f.body;
  if (!foot || high > 3) return;
  const { on, right } = plane(f), k = clamp(high / 1.4), c = add(foot, n, 0.012);
  for (const [r, a] of [[1.25, 0.12], [1, 0.16], [0.8, 0.2], [0.55, 0.26]] as const) {
    v.ctx.fillStyle = `rgba(12,16,22,${(a * (1 - 0.45 * k) * f.body.a).toFixed(3)})`;
    if (shape(v.ctx, ring(v, c, on, right, VR_R * r * (1 + 0.35 * k)))) v.ctx.fill();
  }
}
/** Set down after a fall: a ring of light round it runs down until it rolls again. */
function paintHold(v: Scene, f: VrFrame): void {
  const s = f.s, all = VR_HOLD[Math.min(VR_HOLD.length - 1, Math.max(0, s.falls - 1))]!, t = s.tick - s.evT;
  if (s.phase !== 2 || t < all * 0.58) return;
  const g = vrSkin(f.w, s.pi, uu(s.at), 0, 0.014), h = vrHead(f.w, s.pi, uu(s.at)), on: V3 = [Math.sin(h), Math.cos(h), 0], right: V3 = [Math.cos(h), -Math.sin(h), 0], left = clamp(s.hold / (all * 0.42));
  v.ctx.save();
  v.ctx.lineCap = "round";
  for (const [w, col] of [[0.09, "rgba(255,190,70,0.4)"], [0.035, "#FFE7A6"]] as const) {
    const q = ring(v, g.p, on, right, 0.46, 40, left), m = q[0];
    if (!m) break;
    v.ctx.strokeStyle = col;
    v.ctx.lineWidth = Math.max(1, (w * v.f) / m.d);
    v.ctx.beginPath();
    for (const p of q) if (p) v.ctx.lineTo(p.x, p.y);
    v.ctx.stroke();
  }
  v.ctx.restore();
}
/** Light dragged round the ball about the axis it spins on: only what is on the near side of it shows. */
function paintWhirl(v: Scene, f: VrFrame, axis: V3, k: number, rgb: string, turn: number): void {
  const { ctx } = v, c = f.body.p, e = unit(axis), x = unit(cross(Math.abs(e[2]) > 0.8 ? [0, 1, 0] : [0, 0, 1], e)), y = cross(e, x), R = VR_R * 1.06, to = unit([v.eye[0] - c[0], v.eye[1] - c[1], v.eye[2] - c[2]]);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  for (const [z, off, long] of [[-0.86, 0.4, 3.6], [-0.6, 2.2, 4], [-0.28, 4.4, 4.2], [0.05, 1.2, 4], [0.36, 3.1, 4.4], [0.66, 5.2, 4], [0.88, 0.9, 3.6]] as const) {
    const r = R * Math.sqrt(1 - z * z), N = 22;
    let last: Pt | null = null;
    for (let i = 0; i <= N; i++) {
      const q = turn + off - long * (1 - i / N), n = add(add([e[0] * z * R, e[1] * z * R, e[2] * z * R], x, Math.cos(q) * r), y, Math.sin(q) * r);
      const p = n[0] * to[0] + n[1] * to[1] + n[2] * to[2] > 0.02 ? see(v, add(c, n)) : null;
      if (p && last) {
        const t = i / N;
        ctx.strokeStyle = `rgba(${rgb},${(k * t * t * Math.min(1, 0.8 * overClear())).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.8, (0.036 * (0.3 + 0.7 * t) * v.f) / p.d);
        ctx.beginPath();
        ctx.moveTo(last.x, last.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
      last = p;
    }
  }
  const m = see(v, c);
  if (m) vgGlow(ctx, rgb, m.x, m.y, (0.62 * v.f) / m.d, 0.3 * k);
  ctx.restore();
}
const scatter = (i: number, seed: number) => { let h = Math.imul(i + 1, 374761393) ^ Math.imul(seed + 1, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 2246822519); return (h ^ (h >>> 13)) >>> 0; };
/** Thrown from where something was struck: each spark once, falling away. */
function sparks(v: Scene, p: V3, n: V3, back: V3, age: number, rgb: string, many: number, fast: number, seed: number): void {
  const { ctx } = v, t = age / 60, life = 0.55;
  if (t > life) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  const side = cross(back, n);
  for (let i = 0; i < many; i++) {
    const h = scatter(i, seed), a = ((h & 255) / 255 - 0.5) * 2, b = ((h >>> 8) & 255) / 255, d = ((h >>> 16) & 255) / 255, go = fast * (0.35 + 0.65 * d);
    const at = (q: number) => add(add(add(p, back, go * q * (0.3 + 0.5 * b)), side, go * q * a * 0.6), n, go * q * (0.25 + 0.55 * b) - 4.2 * q * q);
    const x = see(v, at(t)), y = see(v, at(Math.max(0, t - 0.045)));
    if (!x || !y) continue;
    ctx.strokeStyle = `rgba(${rgb},${((1 - t / life) * 0.95).toFixed(3)})`;
    ctx.lineWidth = Math.max(0.9, (0.022 * v.f) / x.d);
    ctx.beginPath();
    ctx.moveTo(y.x, y.y);
    ctx.lineTo(x.x, x.y);
    ctx.stroke();
  }
  ctx.restore();
}
/** What the last thing that happened throws off the ball. */
function paintHit(v: Scene, f: VrFrame): void {
  const s = f.s, age = s.tick - s.evT, E = VR_EV;
  if (age < 0 || age > 42 || s.phase !== 1) return;
  const { on } = plane(f), n = f.body.n, back: V3 = [-on[0], -on[1], -on[2]];
  if (s.ev === E.shot || s.ev === E.rub || s.ev === E.square) {
    // On the kerb it met, still beside it.
    const w = f.w, p = w.c.pieces[s.pi]!;
    if (p.kind !== VR_ROAD) return;
    const e = s.vu > 0 ? -1 : 1, q = Math.max(0, uu(s.at) - (uu(s.v) * age) * 0.9), hit = vrPt(w, s.pi, q, e * uu(vrHalf(p, Math.min(p.len, q * VR_U))), 0.16), z = see(v, hit), shot = s.ev === E.shot, k = shot ? 0.6 + 0.4 * clamp((uu(s.evN) * 60) / 1.1) : 0.5;
    const rgb = shot ? "255,201,90" : s.ev === E.square ? "255,106,74" : "255,226,190";
    if (z && s.ev !== E.rub) { v.ctx.save(); v.ctx.globalCompositeOperation = "lighter"; vgGlow(v.ctx, rgb, z.x, z.y, (0.95 * k * v.f) / z.d, k * clamp(1 - age / 18)); vgGlow(v.ctx, "255,248,226", z.x, z.y, (0.34 * v.f) / z.d, k * clamp(1 - age / 9)); v.ctx.restore(); }
    sparks(v, hit, n, back, age, rgb, shot ? 26 : s.ev === E.square ? 18 : 5, shot ? 5 : 4, s.evT);
  } else if (f.body.foot && (s.ev === E.land || s.ev === E.back || s.ev === E.hook || s.ev === E.run)) {
    const hard = clamp(0.35 + (uu(s.evN) * 60) / 7), rgb = s.ev === E.back ? VR_SPIN[2] : s.ev === E.hook ? VR_SPIN[3] : s.ev === E.run ? VR_SPIN[1] : "240,230,206", { on: o, right } = plane(f);
    // A ring runs out over the road from where it came down.
    const at = add(add(f.body.foot, on, -uu(s.v) * age), n, 0.02), r = 0.25 + 0.75 * (1 - (1 - clamp(age / 20)) ** 2) * hard, q = ring(v, at, o, right, r);
    if (s.pi >= 0 && age < 20 && q.every(Boolean) && f.w.c.pieces[s.pi]!.kind === VR_ROAD) {
      v.ctx.save();
      v.ctx.globalCompositeOperation = "lighter";
      v.ctx.strokeStyle = `rgba(${rgb},${(0.6 * (1 - age / 20)).toFixed(3)})`;
      v.ctx.lineWidth = Math.max(1, (0.05 * v.f) / q[0]!.d);
      if (shape(v.ctx, q)) v.ctx.stroke();
      v.ctx.restore();
    }
    sparks(v, at, n, back, age, rgb, s.ev === E.land ? 8 : 20, s.ev === E.back ? 5.5 : 4, s.evT);
  }
}

/** Where the ball was last seen on the picture (the shared layer's 390 × 730). */
let seen = { x: 195, y: 450 };
/** The shared layer: a fall's puff and the run's end. The race's own sparks and light are drawn above, on the thing that happened. */
export const VERTIGO_ROLL_FX: ArcadeFxSpec<VrState> = {
  game: "vertigo", world: "realworld", width: 390, height: 730, fit: "stretch", shake: false,
  events: [{ kind: "final", count: (s) => (s.ended === 1 ? 1 : 0), label: () => null }],
  misses: [{ count: (s) => s.falls, at: () => seen }],
};

/** One picture of the race. `view`: the drawing's own memory (none: one is kept for the canvas). */
const views = new WeakMap<Ctx, VrView>();
export function drawVertigoRoll(ctx: Ctx, s: VrState, size: CanvasSize, view: VrView | null): void {
  let m = view ?? views.get(ctx);
  if (!m) views.set(ctx, (m = vrNewView()));
  const still = reducedMotion(), f = vrFrame(s, m, size.width / Math.max(1, size.height), still);
  f.race.world = paintRollWorld as never;
  rollIsles(f.w, f.path);
  const end = roundEndNow("vertigo");
  if (end && s.ended) {
    drawVertigoFinish(ctx, f.race, size, end.outcome, end.still || end.phase !== "finish" ? 1 : roundEndProgress(end, performance.now()));
    return;
  }
  arcadeFx(ctx, VERTIGO_ROLL_FX, s, () => paintRace(ctx, s, size, m!, f, still), size);
}
/** The opponent in a ranked race: the same ball where they are, washed in their colour. The 3D view draws its own. */
const ghostTurn = { at: null as V3 | null, axle: [1, 0, 0] as V3, ahead: [0, 1, 0] as V3, up: [0, 0, 1] as V3 };
function paintGhost(v: Scene, f: VrFrame): void {
  const g = overClear() > 1 ? null : rivalGhostNow();
  if (!g) return;
  const at: V3 = [g.gx / 256, g.gy / 256, (g.gz ?? 0) / 256], mid = see(v, at), side = see(v, [at[0], at[1], at[2] + VR_R]), q = ghostTurn;
  if (!mid || !side) return;
  const by: V3 = q.at ? [at[0] - q.at[0], at[1] - q.at[1], 0] : [0, 0, 0], far = Math.hypot(by[0], by[1]);
  if (far > 1e-4 && far < 2) {
    // It rolls by the ground it covers: about the level line across its way.
    const a = far / VR_R, x = -by[1] / far, y = by[0] / far, c = Math.cos(a), n = Math.sin(a);
    const turn = (p: V3): V3 => { const d = (p[0] * x + p[1] * y) * (1 - c); return [p[0] * c + y * p[2] * n + x * d, p[1] * c - x * p[2] * n + y * d, p[2] * c + (x * p[1] - y * p[0]) * n]; };
    q.axle = turn(q.axle); q.ahead = turn(q.ahead); q.up = turn(q.up);
  }
  q.at = at;
  const r = Math.hypot(side.x - mid.x, side.y - mid.y) * 1.15, me = f.body.p, clear = (Math.hypot(at[0] - me[0], at[1] - me[1], at[2] - me[2]) - 0.2) / 0.5;
  drawGhostFigure(v.ctx, { ...g, clear }, { x: mid.x - r, y: mid.y - r, w: 2 * r, h: 2 * r }, (ctx) => paintBall({ ...v, ctx }, { ...f.pose, centre: at, axle: q.axle, ahead: q.ahead, up: q.up, squash: 1, lean: 0 }, 0));
}
function paintRace(ctx: Ctx, s: VrState, size: CanvasSize, m: VrView, f: VrFrame, still: boolean): void {
  const v = sceneOf(ctx, f.race, size, f.cam);
  v.at = f.sp;
  if (!still && s.phase === 1) v.rush = 0.45 * smooth(5, 9, uu(s.v) * 60);
  paintWorld(v, gateOf(v), f.sp - 7, f.sp + 62);
  if (!v.lean) paintTrail(v, m, s);
  paintHold(v, f);
  if (s.phase === 1 || s.phase === 0) paintShade(v, f);
  const gain = s.phase === 1 && (s.ev === VR_EV.shot || s.ev === VR_EV.run || s.ev === VR_EV.strip) ? clamp(1 - (s.tick - s.evT) / 26) : 0;
  // In the 3D scene they stand in it, names and all (three/games/rivals3d.ts).
  for (const g of solidElsewhere() ? [] : liveRivalsNow<VrState>()) {
    const b = vrBody(f.w, g.run), p = see(v, b.p);
    if (!p || p.d <= 2.5 || p.d >= 90) continue;
    const r = (VR_R * v.f) / p.d, pose = { ...f.pose, centre: b.p, squash: 1, lean: 0, height: b.high };
    drawGhostFigure(ctx, g, { x: p.x - r, y: p.y - r, w: r * 2, h: r * 2 }, (c) => paintBall({ ...v, ctx: c }, pose, 0));
  }
  if (!s.ended) paintGhost(v, f);
  ctx.save();
  ctx.globalAlpha = f.body.a;
  paintBall(v, f.pose, 0.75 * gain);
  ctx.restore();
  if (!still && s.phase === 1) {
    const { right } = plane(f), turn = s.tick * 0.47;
    if (s.air && s.spin) paintWhirl(v, f, s.spin > 2 ? (s.spin === 3 ? f.body.n : add([0, 0, 0], f.body.n, -1)) : s.spin === 1 ? add([0, 0, 0], right, -1) : right, 1, VR_SPIN[s.spin]!, turn);
    else if (s.hook > 0) paintWhirl(v, f, add([0, 0, 0], f.body.n, -s.side), s.hook / 48, VR_SPIN[3], turn);
    else if (s.bite > 40) paintWhirl(v, f, right, (s.bite - 40) / 56, VR_SPIN[2], turn);
    paintHit(v, f);
  }
  if (v.dpr > 1.4 || overClear() > 1) vignette(v);
  const at = see(v, f.body.p);
  if (at) seen = { x: clamp((at.x / v.W) * 390, 20, 370), y: clamp((at.y / v.H) * 730, 40, 690) };
}
