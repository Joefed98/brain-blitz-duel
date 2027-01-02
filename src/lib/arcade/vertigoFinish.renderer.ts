/**
 * Vertigo's three finishes, on the play screen (the December 2026 looks build; signed final-3). Crossed: the ball comes to
 * rest under the gate, its lamps blaze and their light runs back down the road. Over the edge: the ball drops off the road
 * where it last went over, turning, to a dot in the valley, and only the edge it left stays lit. Out of time: the gate's iron
 * comes down in front of the ball, which strikes it and rolls back into the dark.
 *
 * Observes the ended state only. `p` runs 0 to 1; 1 is the settled last frame, which is all reduced motion shows.
 */
import { vertigoSetback } from "@/lib/roundEnd/setbacks";
import type { FinishLengths, RoundOutcome } from "@/lib/roundEnd/types";

import type { CanvasSize } from "./engine";
import { VG_FALL, VG_GAP, VG_MOVER, VG_TILES, VG_U, type VgState } from "./vertigo";
import { vgGlow } from "./vertigoArt.renderer";
import { VG_BALL, vgBallAt } from "./vertigoBall";
import { gateOf, ISLE_R, lampFace, LAMPS, on, overClear, paintBall, paintCells, paintShadow, paintWorld, sceneOf, see, shape, solid, vignette, type GateAt, type Isle, type Pt, type Scene } from "./vertigoStone.renderer";
import { vgDartAt, vgLaid, vgPieceLayout, vgPt, vgScenePt, vgSeen, vgStateLayout, type VgCamSpec, type VgLayout } from "./vertigoView";

type Ctx = CanvasRenderingContext2D;
export const VERTIGO_FINISH_MS: FinishLengths = { win: 3400, loss: { edge: 3400, clock: 3400 } };
/** Through the gate, or not in time: a race that lost its time to a fall ends at the edge, one that never fell at the iron. */
export function vertigoOutcome(s: Readonly<Pick<VgState, "ended" | "falls">>): RoundOutcome {
  return s.ended === 1 ? { result: "win" } : { result: "loss", cause: vertigoSetback(s) };
}

const TAU = Math.PI * 2;
const sim = (n: number) => n / VG_U;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const part = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: readonly number[], b: readonly number[], t: number) => [lerp(a[0]!, b[0]!, t), lerp(a[1]!, b[1]!, t), lerp(a[2]!, b[2]!, t)] as const;

/** The play camera, carried to the finish's own place over the first moments. */
function camTo(a: VgCamSpec, b: VgCamSpec, t: number): VgCamSpec {
  return { eye: mix3(a.eye, b.eye, t), target: mix3(a.target, b.target, t), up: mix3(a.up, b.up, t), fovY: lerp(a.fovY, b.fovY, t) };
}
/** A wider page keeps the same view across. */
const lens = (fov: number, size: CanvasSize) => {
  const k = size.width / Math.max(1, size.height);
  return k > 0.75 ? (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * (0.75 / k)) * 180) / Math.PI : fov;
};
const spec = (L: VgLayout, eye: readonly [number, number, number], target: readonly [number, number, number], fovY: number): VgCamSpec => ({
  eye: vgScenePt(L, ...eye), target: vgScenePt(L, ...target), up: [0, 1, 0], fovY,
});

/** Light lying on the road between two places, brightest at `peak`. */
function roadLight(v: Scene, L: VgLayout, from: number, to: number, hw: number, a: (s: number) => number, rgb: string): void {
  const n = 48;
  for (let k = n - 1; k >= 0; k--) {
    const s0 = lerp(from, to, k / n);
    const s1 = lerp(from, to, (k + 1) / n);
    const w = clamp(a((s0 + s1) / 2));
    if (w < 0.01) continue;
    v.ctx.fillStyle = `rgba(${rgb},${w.toFixed(3)})`;
    if (shape(v.ctx, [on(v, L, s0, -hw, 0.01), on(v, L, s0, hw, 0.01), on(v, L, s1, hw, 0.01), on(v, L, s1, -hw, 0.01)])) v.ctx.fill();
  }
}

export function paintVertigoWin(ctx: Ctx, s: VgState, size: CanvasSize, p: number): void {
  const L = vgLaid(s);
  const g = sim(L.course.gate);
  const roll = 1 - (1 - part(p, 0, 0.36)) ** 2;
  const at = Math.max(g, vgDartAt(s).s) + 0.8 * roll;
  const u = lerp(sim(s.u), 0, ease(roll));
  // Drawn larger than it plays by the time it stands there, as the picture has it.
  const big = lerp(1, 1.32, ease(roll));
  // A squarer stage takes a longer lens, so the ball and the arch keep their size.
  const square = part(size.width / size.height, 0.51, 0.61);
  const v = sceneOf(ctx, s, size, camTo(vgSeen(L, s, size.width / size.height), spec(L, [g - 4.3, 0, 1.08], [g + 2.1, 0, 1.16 + 0.44 * square], lens(73 - 9 * square, size)), ease(part(p, 0, 0.3))));
  const blaze = ease(part(p, 0.3, 0.52));
  const cast = overClear() > 1;
  v.at = g;
  v.lamps = lerp(0.6, cast ? 1.62 : 1.9, blaze);
  if (!v.still) v.rush = 0.62 * part(p, 0, 0.12);
  paintWorld(v, gateOf(v), g - 8, g + 40);
  const hw = sim(L.course.pieces[L.course.pieces.length - 1]!.hw);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  // The light's front runs from the ball down the road to the player, and lies in a pool at the foot.
  const near = g - 3.75;
  const front = lerp(at, g - 4.6, part(p, 0.3, 0.68));
  roadLight(v, L, near, at + 1.2, hw * 0.92, (q) => (q > front ? 0.05 * ease(part(p, 0.3, 0.4)) : 0) + 0.5 * Math.exp(-(((q - front) / 0.55) ** 2)) * (1 - part(p, 0.66, 0.8)), cast ? "255,222,120" : "255,166,62");
  const pool = ease(part(p, 0.38, 0.52));
  const deep = lerp(210, 104, ease(part(p, 0.56, 0.8))) * (1 - 0.6 * square);
  for (const x of [0.1, 0.5, 0.9]) {
    vgGlow(ctx, "255,208,92", v.W * x, v.H + 4, v.W * 0.5, 0.9 * pool, deep);
    vgGlow(ctx, "255,230,136", v.W * x, v.H + 2, v.W * 0.4, 0.9 * pool, deep * 0.72);
    vgGlow(ctx, "255,250,206", v.W * x, v.H + 2, v.W * 0.26, 0.5 * pool, deep * 0.4);
  }
  // Two soft bands of its own light behind it, and two fine gold lines from its sides out to the player.
  for (const e of [-1, 1])
    for (const [x, w, a, rgb] of [[0.2, 0.095, 0.09, "255,204,92"], [0.2, 0.075, 0.09, "255,208,98"], [0.2, 0.055, 0.1, "255,212,106"], [0.2, 0.035, 0.1, "255,218,116"], [0.45, 0.036, 0.12, "255,190,60"], [0.45, 0.013, 0.85, "255,206,92"]] as const) {
      const low = Math.max(front, near);
      ctx.fillStyle = `rgba(${rgb},${a * part(p, 0.32, 0.42)})`;
      if (shape(ctx, [on(v, L, low, e * x - w, 0.015), on(v, L, low, e * x + w, 0.015), on(v, L, at - 0.1, e * x + w, 0.015), on(v, L, at - 0.1, e * x - w, 0.015)])) ctx.fill();
    }
  // Shafts from the lamps, falling in behind the ball. Over the 3D picture they cover rather than add, so they are the colour they should end.
  const more = overClear() * blaze;
  const [tone, tone2, tone3] = cast ? ["158,206,226", "206,220,204", "244,228,164"] : ["130,196,225", "170,190,170", "220,180,100"];
  const foot = on(v, L, at, u, 0.1);
  if (foot && blaze > 0)
    for (const l of LAMPS) {
      const q = on(v, L, g - lampFace(), l.u, l.y);
      if (!q || l.y < 3.05) continue;
      const end = foot.y - (0.34 * v.f) / foot.d;
      const x = foot.x + (q.x - foot.x) * 0.13;
      const beam = ctx.createLinearGradient(q.x, q.y, x, end);
      beam.addColorStop(0, "rgba(120,190,225,0)");
      beam.addColorStop(0.16, `rgba(${tone},${0.09 * more})`);
      beam.addColorStop(0.55, `rgba(${tone2},${0.09 * more})`);
      beam.addColorStop(0.82, `rgba(${tone3},${0.08 * more})`);
      beam.addColorStop(1, `rgba(${tone3},0)`);
      ctx.fillStyle = beam;
      // Soft sides: the same shaft laid twice, the second time finer.
      for (const k of [1.15, 0.85]) {
        const thin = (0.1 * k * v.f) / q.d;
        const wide = thin * 1.25;
        if (shape(ctx, [{ x: q.x - thin, y: q.y, d: 1 }, { x: q.x + thin, y: q.y, d: 1 }, { x: x + wide, y: end, d: 1 }, { x: x - wide, y: end, d: 1 }])) ctx.fill();
      }
    }
  if (foot && !cast) vgGlow(ctx, "255,214,110", foot.x, foot.y, (1.5 * v.f) / foot.d, 0.42 * blaze, (0.5 * v.f) / foot.d);
  if (foot && cast) {
    // The gold it stands in, and its light on the stones towards the player.
    vgGlow(ctx, "255,218,96", foot.x, foot.y - (0.2 * v.f) / foot.d, (1.25 * v.f) / foot.d, 0.8 * blaze, (0.95 * v.f) / foot.d);
    vgGlow(ctx, "255,240,130", foot.x, foot.y + (0.42 * v.f) / foot.d, (0.62 * v.f) / foot.d, 0.6 * blaze, (0.36 * v.f) / foot.d);
    // It stands in its own shade.
    ctx.globalCompositeOperation = "source-over";
    const low = on(v, L, at, u, 0.01);
    if (low) for (const k of [1, 0.72]) vgGlow(ctx, "26,20,10", low.x, low.y + (0.05 * v.f) / low.d, (0.86 * k * v.f) / low.d, 0.95 * roll, (0.3 * k * v.f) / low.d);
  }
  ctx.restore();
  // Its last turns: it slows with the roll and stops with its band level.
  const turn = (at - g) / VG_BALL.r + lerp(-4.2, 0, roll);
  const pose = vgBallAt(L, at, u, 0, turn, -0.2 * ease(part(p, 0.2, 0.36)), big);
  paintShadow(v, L, pose, at, u, hw, 0);
  paintBall(v, pose, 0.3 * blaze);
  const c = see(v, pose.centre);
  if (c && blaze > 0) {
    // The glint on its brow.
    const r = (VG_BALL.r * big * v.f) / c.d;
    const x = c.x - r * 0.42;
    const y = c.y - r * 0.55;
    ctx.fillStyle = `rgba(255,252,232,${0.95 * part(p, 0.42, 0.56)})`;
    for (const [a, b] of [[0.62, 0.035], [0.035, 0.42]] as const) {
      ctx.beginPath();
      ctx.moveTo(x - r * a, y);
      ctx.quadraticCurveTo(x, y, x, y - r * b);
      ctx.quadraticCurveTo(x, y, x + r * a, y);
      ctx.quadraticCurveTo(x, y, x, y + r * b);
      ctx.quadraticCurveTo(x, y, x - r * a, y);
      ctx.fill();
    }
  }
  vignette(v, 0.24 * (1 - blaze));
}

/** Dark over everything but a pool of light round a place on screen. */
function nightfall(v: Scene, c: Pt, r: number, dark: number, pool: number): void {
  const { ctx, W, H } = v;
  if (dark <= 0) return;
  const g = ctx.createRadialGradient(c.x, c.y, r * 0.35, c.x, c.y, r * 2.1);
  g.addColorStop(0, `rgba(4,9,20,${dark * (1 - pool)})`);
  g.addColorStop(0.45, `rgba(4,9,20,${dark * (1 - pool * 0.62)})`);
  g.addColorStop(1, `rgba(4,9,20,${dark})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

export function paintVertigoShut(ctx: Ctx, s: VgState, size: CanvasSize, p: number): void {
  const main = vgLaid(s);
  if (p > 0 && p < 1 && s.s >= main.course.gate * 0.9) p -= 0.09 * Math.sin(Math.PI * p);
  const c = main.course;
  const d = vgDartAt(s);
  // On the road it had reached; in the air, on the road it was going to.
  let i = s.pi;
  while (i < c.pieces.length - 1 && (c.pieces[i]!.kind === VG_GAP || c.pieces[i]!.kind === VG_MOVER)) i = c.pieces[i]!.nx?.[0] ?? i + 1;
  const q = c.pieces[i]!;
  const L = i === s.pi ? vgStateLayout(main, s) : vgPieceLayout(main, i);
  const from = i === s.pi ? d.s : sim(q.s1) + 0.5;
  const mid = i === s.pi ? sim(q.cx ?? 0) : 0;
  const hw = sim(q.hw);
  const u0 = i === s.pi ? d.u : 0;
  const iron = Math.min(from + 1.9, sim(c.gate));
  const strike = iron - VG_BALL.r - 0.06;
  const go = part(p, 0, 0.3);
  const back = 1 - (1 - part(p, 0.3, 0.86)) ** 2.4;
  const at = p < 0.3 ? lerp(from, strike, go) : lerp(strike, from - 0.95, back);
  const u = lerp(u0, mid, ease(go)) - 0.16 * Math.sin(back * Math.PI);
  const cam = spec(L, [from - 3.5, mid * 0.6, 1.3], [from + 4, mid * 0.6, 1.25], lens(70, size));
  const v = sceneOf(ctx, s, size, camTo(vgSeen(main, s, size.width / size.height), cam, ease(part(p, 0, 0.2))));
  v.at = from;
  v.lamps = lerp(0.3, 0, part(p, 0.4, 0.6));
  const fallen = part(p, 0.03, 0.29);
  const gate: GateAt = { L, s: iron, lift: 7 * (1 - ease(part(p, 0, 0.1))), grille: 1.35 * (1 - fallen ** 2.2) };
  paintWorld(v, gate, from - 5, from + 50);
  const dark = ease(part(p, 0.4, 0.66)) * 0.9;
  const place = on(v, L, at, u, 0.1);
  if (place) nightfall(v, place, (1.2 * v.f) / place.d, dark, 0.84);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  if (place && dark > 0) vgGlow(ctx, "255,178,80", place.x, place.y, (1.9 * v.f) / place.d, 0.5 * dark, (0.75 * v.f) / place.d);
  if (place && dark > 0) vgGlow(ctx, "255,226,110", place.x + (0.15 * v.f) / place.d, place.y + (0.1 * v.f) / place.d, (1.7 * v.f) / place.d, 0.55 * dark, (0.8 * v.f) / place.d);
  const hit = on(v, L, iron - 0.1, u, 0.22);
  const flash = p < 0.3 ? 0 : 1 - part(p, 0.3, 0.46);
  if (hit && flash > 0) {
    vgGlow(ctx, "255,190,110", hit.x, hit.y, (1.1 * v.f) / hit.d, 0.8 * flash);
    vgGlow(ctx, "255,248,220", hit.x, hit.y, (0.4 * v.f) / hit.d, flash);
    const t = part(p, 0.3, 0.5);
    for (let k = 0; k < 34; k++) {
      const h = Math.imul(k * 97 + 13, 2654435761) >>> 0;
      const a = ((h & 1023) / 1023) * TAU;
      const far = (0.35 + ((h >>> 10) & 255) / 170) * (1 - (1 - t) ** 2.2);
      const x = hit.x + (Math.cos(a) * far * v.f) / hit.d;
      const y = hit.y + ((Math.sin(a) * far * 0.8 + t * t * 0.9) * v.f) / hit.d;
      const len = (0.12 * (1 - t) * v.f) / hit.d;
      ctx.strokeStyle = `rgba(255,${k % 3 ? 238 : 150},${k % 3 ? 190 : 80},${1 - t})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * len, y + (Math.sin(a) * 0.8 + t) * len);
      ctx.stroke();
    }
  }
  ctx.restore();
  const dust = part(p, 0.29, 0.36) * (1 - part(p, 0.4, 0.62));
  for (let k = 0; dust > 0 && k < 9; k++) {
    const w = on(v, L, iron - 0.12, mid + (k - 4) * hw * 0.24, 0.05 + part(p, 0.29, 0.6) * 0.18);
    if (w) vgGlow(ctx, "226,214,190", w.x, w.y, (0.42 * v.f) / w.d, 0.45 * dust, (0.26 * v.f) / w.d);
  }
  const pose = vgBallAt(L, at, u, 0, (at - from) / VG_BALL.r, 0.12 * Math.sin(back * Math.PI));
  paintShadow(v, L, pose, at, u, hw, mid);
  paintBall(v, pose, 0);
  vignette(v);
}

/** Where the last fall went over: its place, side and piece (the sim keeps the place and the side; a fall on a route is shown on its short one). */
function overAt(s: VgState, L: VgLayout): { i: number; at: number; side: number; L: VgLayout } {
  const c = L.course;
  const falling = s.phase === VG_FALL;
  let i = s.pi;
  if (!falling) {
    const here = c.pieces.flatMap((q, k) => (q.s1 <= s.fs && s.fs < q.s2 ? [k] : []));
    const short = here.find((k) => c.routes?.[(c.pieces[k]!.route ?? 0) - 1]?.kind !== "wide");
    i = short ?? here[0] ?? s.pi;
  }
  return { i, at: sim(s.fs), side: s.fallSide, L: vgPieceLayout(L, i) };
}

/** The island under it, as the picture has it: whole in the picture, below its middle and as wide as it, on the road's side. It carries the road where it can. */
function landUnder(v: Scene, L: VgLayout, lip: number, road: number): Isle {
  const k = 0.62;
  const deep = (ISLE_R[0] * k * 1.1 * v.f) / (v.W * 0.48);
  const [x, y] = [((0.5 + 0.06 * road) * v.W - v.W / 2) / v.f, (v.H / 2 - 0.67 * v.H) / v.f];
  const w = [0, 1, 2].map((q) => v.eye[q]! + deep * (v.fwd[q]! + v.right[q]! * x + v.up[q]! * y)) as unknown as Isle["w"];
  // The place on the road most nearly above it.
  let [pier, best] = [null as number | null, ISLE_R[0] * k * 0.62];
  for (let s = lip + 0.8; s < lip + 9; s += 0.2) {
    if (!L.course.pieces.some((z) => sim(z.s1) + 0.4 < s && s < sim(z.s2) - 0.4 && solid(z) && !z.route)) continue;
    const q = vgPt(L, s, 0);
    const far = Math.hypot(q[0] - w[0], q[1] - w[1]);
    if (far < best) [pier, best] = [s, far];
  }
  return { w, i: 0, k, R: 7.3, flip: false, pier };
}
export function paintVertigoEdge(ctx: Ctx, s: VgState, size: CanvasSize, p: number): void {
  const main = vgLaid(s);
  if (p > 0 && p < 1 && s.s >= main.course.gate * 0.9) p -= 0.09 * Math.sin(Math.PI * p);
  const { i, at, side, L } = overAt(s, main);
  const c = main.course;
  const q = c.pieces[i]!;
  // Off a side: the kerb it rolled over. Into a gap: the open end of the road, from beside it. Through a tile: the tiles
  // still standing ahead of the hole.
  const open = side === 0;
  const tiles = open && q.kind === VG_TILES && q.rowLen > 0;
  const gap = open && !tiles;
  const look = side || 1;
  const hw = sim(q.hw);
  const prev = gap ? c.pieces.find((z) => z.nx?.includes(i)) : undefined;
  const wide = gap ? sim(prev?.hw ?? q.hw) : hw;
  const lip = gap ? (q.kind === VG_GAP || q.kind === VG_MOVER ? sim(q.s1) : at) : tiles ? sim(q.s1 + (Math.floor((s.fs - q.s1) / q.rowLen) + 1) * q.rowLen) : at;
  // At a fork the road before the gap has its own middle: the way it left by is beside it.
  const M = prev ? vgPieceLayout(main, c.pieces.indexOf(prev)) : L;
  const mid = sim(prev?.cx ?? 0);
  const [a0, a1, b0] = [vgScenePt(M, lip, 0), vgScenePt(M, lip, 1), vgScenePt(L, lip, 0)];
  const left = prev ? (b0[0] - a0[0]) * (a1[0] - a0[0]) + (b0[2] - a0[2]) * (a1[2] - a0[2]) : 0;
  const edge = open ? 0 : side * hw;
  const eye: readonly [readonly [number, number, number], readonly [number, number, number]] = gap
    ? [[lip + 0.35, mid + wide + 1.25, 1.7], [lip + 0.12, left + 0.1, -1.75]]
    : tiles ? [[lip - 2.6, 0.5, 1.75], [lip + 0.2, 0.2, -2.1]]
    : [[lip - 2.1, edge + look * 0.75, 1.75], [lip + 0.75, edge + look * 0.5, -2.1]];
  const v = sceneOf(ctx, s, size, { ...spec(M, eye[0], eye[1], lens(64, size)), up: [look * 0.12, 1, 0] });
  // Keep the ball and the kerb at full detail. Use the existing light scenery
  // on a slow canvas as soon as the camera switches to the drop.
  if (v.lite && "laid" in s) v.lean = true;
  v.at = lip;
  v.lamps = 0;
  const [inner, outer] = [on(v, L, lip, edge - look), on(v, L, lip, edge)];
  if (overClear() > 1) v.land = landUnder(v, main, lip, open || !inner || !outer ? 0 : Math.sign(inner.x - outer.x));
  // At a fork, only the road it was on: the other would stand between the eye and the fall.
  if (tiles) v.gone = lip;
  // Nor a wider stretch just before it: the eye stands over that one (a gap's own road is the one it rolled off).
  const from = tiles ? sim(q.s1) : lip - 4;
  paintWorld(v, gateOf(v), from, lip + 30, (z) => (!z.route || z.route === q.route) && !(gap && z === q) && !(z !== prev && (tiles || z.hw > (prev ?? q).hw * 1.1) && z.s2 <= q.s1));
  v.dropView = true;
  v.holdFoot = p >= 0.9;
  const night = ease(part(p, 0.34, 0.74)) * 0.68;
  const glow = ease(part(p, 0.12, 0.34));
  const reach = open ? Math.min(wide, hw + 0.3) : 0;
  const [w0, w1] = [Math.max(mid - wide, left - reach), Math.min(mid + wide, left + reach)];
  const mark = open ? on(v, M, lip, left, 0.05) : on(v, L, lip + 0.35, edge, 0.05);
  if (mark) nightfall(v, mark, (0.85 * v.f) / mark.d, night, 0.96);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  // The stretch of edge it went over, lit: brightest where it left, gone a little way along.
  const back = tiles ? 1 : -1;
  // The light keeps to the road that is drawn.
  const start = Math.max(lip - 4, sim(q.s1) + 0.02);
  const lit = (wide: number, k: number) => {
    for (const run of [0.3, 0.55, 0.8, 1]) {
      ctx.fillStyle = `rgba(255,190,72,${(k / 4) * glow})`;
      const z = open
        ? [[back * wide, w0], [back * wide, w1], [0, w1], [0, w0]].map(([d, u]) => on(v, M, lip + d!, left + (u! - left) * run, 0.02))
        : [on(v, L, Math.max(start, lip + 0.3 - run), edge, 0.075), on(v, L, lip + 0.3 + run, edge, 0.075), on(v, L, lip + 0.3 + run, edge - side * wide, 0.075), on(v, L, Math.max(start, lip + 0.3 - run), edge - side * wide, 0.075)];
      if (shape(ctx, z)) ctx.fill();
    }
  };
  lit(0.1, 0.75);
  lit(0.3, 0.2);
  if (mark) vgGlow(ctx, "255,176,70", mark.x, mark.y, (1.25 * v.f) / mark.d, 0.4 * glow, (0.9 * v.f) / mark.d);
  ctx.restore();
  // The ball: over the edge, then down and away.
  const t = part(p, 0, 0.88) * 3;
  const down = Math.max(0, t - 0.28);
  const h = -(0.9 * down ** 2 + 0.62 * down ** 4);
  const out = edge + (open ? 0 : side * (0.1 + 0.62 * Math.min(1.4, t)));
  const on_ = gap ? lip + 0.1 + 0.42 * Math.min(1.4, t) : tiles ? lip - 0.62 + 0.1 * Math.min(1.4, t) : lip + 0.3 * Math.min(1.4, t);
  if (p < 0.9) {
    const pose = vgBallAt(L, on_, out, h, t * 2.6, look * t * 0.9);
    ctx.globalAlpha = 1 - part(p, 0.82, 0.9);
    paintBall(v, pose, 0, 0);
    ctx.globalAlpha = 1;
  }
  // From the play to the place it fell: a blink, unless it was falling there as the clock ran out.
  const blink = s.phase === VG_FALL ? 0 : 1 - part(p, 0, 0.07);
  if (blink > 0) {
    ctx.fillStyle = `rgba(4,9,20,${blink})`;
    ctx.fillRect(0, 0, size.width, size.height);
  }
  vignette(v);
}

/** The finish at `p`; the boost cells keep their place over it. */
export function drawVertigoFinish(ctx: Ctx, s: VgState, size: CanvasSize, end: RoundOutcome, p: number): void {
  if (end.result === "win" && p > 0 && p < 1) p += 0.055 * Math.sin(Math.PI * p);
  if (end.result === "win") paintVertigoWin(ctx, s, size, p);
  else if (end.cause === "edge") paintVertigoEdge(ctx, s, size, p);
  else paintVertigoShut(ctx, s, size, p);
  // The rolling race (vertigoRev 4) brings its own road, and has no boost to count.
  if (!("laid" in s)) paintCells({ ctx, W: size.width, s } as Scene, 1 - 0.6 * part(p, 0.4, 0.7));
}
