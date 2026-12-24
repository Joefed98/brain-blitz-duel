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
import { VG_FALL, VG_GAP, VG_MOVER, VG_TILES, VG_U, vgDealOf, type VgState } from "./vertigo";
import { vgGlow } from "./vertigoArt.renderer";
import { VG_BALL, vgBallAt } from "./vertigoBall";
import { gateOf, lampFace, LAMPS, on, overClear, paintBall, paintCells, paintShadow, paintWorld, sceneOf, see, shape, vignette, type GateAt, type Pt, type Scene } from "./vertigoStone.renderer";
import { vgCamSpec, vgDartAt, vgLayout, vgPieceLayout, vgScenePt, vgStateLayout, type VgCamSpec, type VgLayout } from "./vertigoView";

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
  const n = 22;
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
  const L = vgLayout(vgDealOf(s));
  const g = sim(L.course.gate);
  const roll = 1 - (1 - part(p, 0, 0.36)) ** 2;
  const at = Math.max(g, vgDartAt(s).s) + 0.3 * roll;
  const u = lerp(sim(s.u), 0, ease(roll));
  const v = sceneOf(ctx, s, size, camTo(vgCamSpec(L, s, size.width / size.height), spec(L, [g - 3.9, 0, 1.08], [g + 2.1, 0, 1.44], lens(73, size)), ease(part(p, 0, 0.3))));
  const blaze = ease(part(p, 0.3, 0.52));
  v.at = g;
  v.lamps = lerp(0.6, 1.9, blaze);
  paintWorld(v, gateOf(v), g - 8, g + 40);
  const hw = sim(L.course.pieces[L.course.pieces.length - 1]!.hw);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  // The light's front runs from the ball down the road to the player.
  const front = lerp(at, g - 4.6, part(p, 0.3, 0.68));
  roadLight(v, L, g - 3.4, at + 1.2, hw * 0.92, (q) => (q > front ? 0.11 * ease(part(p, 0.3, 0.4)) : 0) + 0.5 * Math.exp(-(((q - front) / 0.55) ** 2)) * (1 - part(p, 0.66, 0.8)), overClear() > 1 ? "255,222,120" : "255,166,62");
  for (const e of [-1, 1])
    for (const [w, a] of [[0.03, 0.22], [0.009, 0.8]] as const) {
      const near = Math.max(front, g - 3.4);
      ctx.fillStyle = `rgba(255,176,60,${a * part(p, 0.32, 0.42)})`;
      const x = e * 0.46;
      if (shape(ctx, [on(v, L, near, x - w, 0.015), on(v, L, near, x + w, 0.015), on(v, L, at - 0.1, x + w, 0.015), on(v, L, at - 0.1, x - w, 0.015)])) ctx.fill();
    }
  // Shafts from the lamps to the ball. Over the 3D picture they cover rather than add, so they are the colour they should end.
  const more = overClear() * blaze;
  const [tone, tone2, tone3] = overClear() > 1 ? ["226,240,224", "250,244,204", "255,232,160"] : ["130,196,225", "170,190,170", "220,180,100"];
  const foot = on(v, L, at, u, 0.1);
  if (foot && blaze > 0)
    for (const [i, l] of LAMPS.entries()) {
      const q = on(v, L, g - lampFace(), l.u, l.y);
      if (!q || l.y < 3.05) continue;
      const wide = (0.5 * v.f) / foot.d;
      const x = foot.x + (i - (LAMPS.length - 1) / 2) * wide * 0.1;
      const beam = ctx.createLinearGradient(q.x, q.y, x, foot.y);
      beam.addColorStop(0, "rgba(120,190,225,0)");
      beam.addColorStop(0.12, `rgba(${tone},${0.13 * more})`);
      beam.addColorStop(0.45, `rgba(${tone2},${0.07 * more})`);
      beam.addColorStop(0.85, `rgba(${tone3},${0.06 * more})`);
      beam.addColorStop(1, "rgba(220,170,90,0)");
      ctx.fillStyle = beam;
      const thin = (0.16 * v.f) / q.d;
      if (shape(ctx, [{ x: q.x - thin, y: q.y, d: 1 }, { x: q.x + thin, y: q.y, d: 1 }, { x: x + wide * 0.3, y: foot.y, d: 1 }, { x: x - wide * 0.3, y: foot.y, d: 1 }])) ctx.fill();
    }
  if (foot) vgGlow(ctx, "255,214,110", foot.x, foot.y, (1.5 * v.f) / foot.d, 0.42 * blaze, (0.5 * v.f) / foot.d);
  if (foot && overClear() > 1) {
    // The gold it stands in, all round it, and its light on the stones towards the player.
    vgGlow(ctx, "255,226,90", foot.x, foot.y - (0.1 * v.f) / foot.d, (1.5 * v.f) / foot.d, blaze, (1.25 * v.f) / foot.d);
    vgGlow(ctx, "255,240,130", foot.x, foot.y + (0.1 * v.f) / foot.d, (0.75 * v.f) / foot.d, blaze, (0.6 * v.f) / foot.d);
    // It stands in its own shade.
    ctx.globalCompositeOperation = "source-over";
    const low = on(v, L, at, u, 0.01);
    if (low) vgGlow(ctx, "40,30,10", low.x, low.y, (0.52 * v.f) / low.d, 0.95 * blaze, (0.2 * v.f) / low.d);
  }
  ctx.restore();
  // Its last turns: it slows with the roll and stops with its band level.
  const turn = (at - g) / VG_BALL.r + lerp(-4.2, 0, roll);
  const pose = vgBallAt(L, at, u, 0, turn, 0.22 * ease(part(p, 0.2, 0.36)));
  paintShadow(v, L, pose, at, u, hw, 0);
  paintBall(v, pose, 0.3 * blaze);
  const c = see(v, pose.centre);
  if (c && blaze > 0) {
    // The glint on its brow.
    const r = (VG_BALL.r * v.f) / c.d;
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
  vignette(v);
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
  const main = vgLayout(vgDealOf(s));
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
  const v = sceneOf(ctx, s, size, camTo(vgCamSpec(main, s, size.width / size.height), cam, ease(part(p, 0, 0.2))));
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
function overAt(s: VgState): { i: number; at: number; side: number; L: VgLayout } {
  const L = vgLayout(vgDealOf(s));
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

export function paintVertigoEdge(ctx: Ctx, s: VgState, size: CanvasSize, p: number): void {
  const main = vgLayout(vgDealOf(s));
  const { i, at, side, L } = overAt(s);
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
  v.at = lip;
  v.lamps = 0;
  // At a fork, only the road it was on: the other would stand between the eye and the fall.
  if (tiles) v.gone = lip;
  // Nor a wider stretch just before it: the eye stands over that one (a gap's own road is the one it rolled off).
  const from = tiles ? sim(q.s1) : lip - 4;
  paintWorld(v, gateOf(v), from, lip + 30, (z) => (!z.route || z.route === q.route) && !(gap && z === q) && !(z !== prev && (tiles || z.hw > (prev ?? q).hw * 1.1) && z.s2 <= q.s1));
  const night = ease(part(p, 0.5, 0.86)) * 0.64;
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
  if (end.result === "win") paintVertigoWin(ctx, s, size, p);
  else if (end.cause === "edge") paintVertigoEdge(ctx, s, size, p);
  else paintVertigoShut(ctx, s, size, p);
  paintCells({ ctx, W: size.width, s } as Scene, 1 - 0.6 * part(p, 0.4, 0.7));
}
