/** Hover's race on its real screen: the paper players' own runs, drawn with the game's own saucer, bricks, sky and strip. World px. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { __priv } from "@/lib/arcade/hoverRace.renderer";
import * as Glow from "@/lib/arcade/retroGlow.renderer";
import type { Scene } from "../_rig/mech";
import { clamp, type G } from "../_rig/kit";
import { header, load, type Run, say } from "../_rig/runs";
import { type Course, course, HIGH, R, type S } from "./model";

interface Cut { id: string; level?: "normal" | "expert"; who: string; seed: number; from: number; secs: number; ghost?: string }
import cuts from "./cuts.json";
const H: any = new Proxy({}, { get: (_, k: string) => (__priv as any)[k] ?? (Glow as any)[k] });
let run: Run, c: Course, cut: Cut, view = { k: 0.8, x: 80, top: 0, w: 390, h: 700 };
const SHIP = 84, HEAD = 48;
export const ready = async (id: string) => { cut = (cuts as Cut[]).find((q) => q.id === id)!; run = await load("hover", cut.level ?? "normal", cut.who, cut.seed); c = course(run.level); };
const at = (t: number): S => run.states[clamp(Math.round((cut.from + t) * 60), 0, run.states.length - 1)];
const act = (t: number) => run.acts[clamp(Math.round((cut.from + t) * 60) - 1, 0, run.acts.length - 1)] ?? 0;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function paint(ctx: CanvasRenderingContext2D, size: any, t: number) {
  const W = size.width, Hh = size.height + (size.foot ?? 0), s = at(t), k = (Hh - 26) / HIGH, x0 = s.x - SHIP / k, right = x0 + W / k, now = s.t;
  view = { k, x: SHIP, top: 22, w: W, h: Hh };
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, Hh); ctx.clip();
  H.space(ctx, W, Hh, s.x, 1);
  ctx.save(); ctx.translate(-x0 * k, 22); ctx.scale(k, k);
  for (const q of c.solids) {
    if (q.x > right + 90 || q.x + q.w < x0 - 90) continue;
    // A long floor is drawn as far as the screen sees, so that its sheet stays small; its joints stay where they are.
    const a = Math.max(q.x, Math.floor((x0 - 200) / 80) * 80 - (400 - (q.x % 80)) % 80), b = Math.min(q.x + q.w, a + 960), w = q.w > 960 ? b - a : q.w, x = q.w > 960 ? a : q.x, cx = x + w / 2, half = w / 2;
    const touched = now - s.hit < 0.5 && s.x > q.x - 20 && now - s.hit >= 0 ? 1 : 0, lit = q.lit;
    if (lit === "tb") { H.wall(ctx, "brick", cx, half, q.y, q.y + q.h / 2, 1, q.col, 0); H.wall(ctx, "brick", cx, half, q.y + q.h, q.y + q.h / 2, -1, q.col, 0); }
    else if (lit === "b") H.wall(ctx, "brick", cx, half, q.y + q.h, q.y, -1, q.col, 0);
    else H.wall(ctx, "brick", cx, half, q.y, q.y + q.h, 1, q.col, 0);
    void touched;
  }
  if (c.len < right + 30) H.chequers(ctx, c.len, 2, HIGH - 2);
  // The way it has come: one thin light, brighter the faster it goes.
  ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
  for (let i = 1; i < 40; i++) { const p = at(t - i * 0.022), q = at(t - (i - 1) * 0.022); if (p.hold > 0 || Math.abs(p.y - q.y) > 40) continue; ctx.strokeStyle = `rgba(255,134,218,${(0.5 * (1 - i / 40)) * clamp(0.25 + p.gain / 60)})`; ctx.lineWidth = 5 * (1 - i / 40) + 1; ctx.beginPath(); ctx.moveTo(p.x - 6, p.y); ctx.lineTo(q.x - 6, q.y); ctx.stroke(); }
  ctx.globalCompositeOperation = "source-over";
  const e = act(t), a = wrap(s.a), down = s.hold > 0;
  if (!down && s.gain > 14) H.afterburn(ctx, s.x - 8, s.y, 20 + 0.8 * s.gain);
  if (down) {
    const p = clamp((now - s.hit) / 0.5);
    H.glow(ctx, s.x, s.y, 80, "#FF2E4E", 0.7 * (1 - p));
    for (const [dx, dy, r, w, q] of [[-9, -16, 9, 0.9, 1], [-18, -34, 13, 0.5, 2], [-24, -56, 16, 0, 3]]) H.puff(ctx, s.x + dx!, s.y + dy! * (0.5 + p), r! * (0.6 + 0.6 * p), 0.75, w, q);
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a); H.saucer(ctx, { x: 0, y: 0, dead: true, beam: 0, z: 1.15 }); ctx.restore();
    H.crackle(ctx, s.x - 14, s.y - 8, s.x + 12, s.y - 1, 5 + ((now * 15) | 0), "#8FE8FF", 1.2, 1);
    if (p < 1) for (const [q, d, z] of [[1.95, 60, 7], [2.5, 50, 6], [1.35, 56, 6], [0.6, 44, 6], [3.6, 50, 6], [4.4, 40, 5]]) H.spark(ctx, s.x + Math.cos(q!) * d! * p, s.y + Math.sin(q!) * d! * p, z! * (1 - p), "#FFD84A", 1 - p);
  } else {
    const blink = s.safe > 0 && Math.floor(now * 12) % 2; ctx.save(); if (blink) ctx.globalAlpha = 0.5;
    ctx.translate(s.x, s.y); ctx.rotate(a);
    // One flame under each side: which engine is on is seen on the ship itself.
    H.saucer(ctx, { x: 0, y: 0, tilt: 0, up: 0, beam: e === 3 ? 1 : 0.12, z: 1.15 });
    for (const [bit, dx] of [[1, -8], [2, 8]] as const) if (e & bit && e !== 3) { ctx.globalCompositeOperation = "lighter"; for (let j = 0; j < 8; j++) { const u = j / 8, m = 3.2 * (1 - u) + 1; ctx.fillStyle = `rgba(255,${Math.round(230 - 120 * u)},${Math.round(190 + 30 * u)},${0.9 * (1 - u)})`; ctx.fillRect(dx - m, 9 + j * 3, m * 2, 3.1); } ctx.globalCompositeOperation = "source-over"; H.glow(ctx, dx, 16, 22, "#FF86DA", 0.7); }
    ctx.restore();
  }
  // A skim: rings that open flat along the surface; a scrape: smoke and red.
  const age = now - s.hit;
  if (age >= 0 && age < 0.55 && s.hitKind && s.hitKind !== 2) {
    const h = at(t - age), big = s.hitKind === 4 ? 1.9 : 1, col = s.hitKind === 3 ? "#FF5A4A" : s.hitKind === 4 ? "#FFD84A" : "#8FE8FF", side = h.vy > 0 ? -1 : 1, y = h.y - side * R;
    ctx.globalCompositeOperation = "lighter";
    for (const d of [0, 0.08, 0.16]) { const q = age - d; if (q < 0) continue; ctx.beginPath(); ctx.ellipse(h.x, y, (16 + q * 260) * big, (4 + q * 34) * big, 0, 0, 7); ctx.globalAlpha = Math.max(0, 0.95 - q * 1.8); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    H.glow(ctx, h.x, y, 70 * big, col, 0.8 * (1 - age / 0.55));
    for (let i = 0; i < 10 * big; i++) { const an = Math.PI + (i / (10 * big)) * 1.2 * (side > 0 ? -1 : 1) * -1, v = 60 + ((i * 37) % 70); H.spark(ctx, h.x + Math.cos(an) * v * age * 2.2, y + side * -1 * Math.abs(Math.sin(an)) * v * age * 1.6, 4 * (1 - age / 0.55), col, 1 - age / 0.55); }
    if (s.hitKind === 3) for (const q of [1, 2, 3]) H.puff(ctx, h.x + q * 14 - age * 20, y - q * 4, 7 + q * 2, 0.6 * (1 - age / 0.55), 0.3, q);
  }
  ctx.restore();
  H.strip(ctx, W, clamp(s.x / c.len), 1);
  ctx.restore();
}
const thumbs = (g: G, t: number) => { const e = act(t), s = at(t); if (s.hold > 0) { g.thumb(66, 772, { down: false }); g.thumb(324, 772, { down: false }); return; } g.thumb(66, 772, { down: !!(e & 1) }); g.thumb(324, 772, { down: !!(e & 2) }); };

export default (cuts as Cut[]).map((q): Scene => ({
  id: q.id, secs: q.secs, stills: [], tick: () => 400, settle: 0,
  edit: (_, t) => { const s = at(t); header(s.t, s.x / c.len); say({ v: Math.round(s.vx), base: c.base, hold: s.hold, hit: s.t - s.hit, kind: s.hitKind, px: view.x / 390, py: (HEAD + view.top + s.y * view.k) / 844 }); },
  hooks: { "hoverRace.drawHoverRace": (_o, [ctx, , size], t) => paint(ctx, size, t) },
  art: thumbs,
})); void view;
