/**
 * Top Bins freekickRev 11's drawn shot (sports feel, 30 Dec 2026; display only), over both views: the ball's own way as the
 * sim would fly it, running at its real pace, and the sight where it will cross. White is good, gold a top corner, red
 * will not score. Before the first line a hand shows how (no words are written on the pitch).
 */
import { reducedMotion } from "./art.renderer";
import { FK8_BALL_R, FK8_FLIGHT, FK8_OUT_GOAL, FK8_OUT_MISTIMED, FK8_OUT_SAVED, FK8_OUT_WALL, FK8_OUT_WIDE, FK8_SETTLE, fk8Hoop, fk8KickOf, fk8StrikePoint, type Fk8State } from "./freekickV8";
import { fk10Trace } from "./freekickV10.pose";
import { fk8BallPx, fk8Px, fk8PxPerMetre } from "./freekickV8.view";
import { fk11Aim, fk11Open, fk11Preview, fk11Tip, fk11Zoom, type Fk11Preview } from "./freekickV11.view";
import type { CameraMatrices } from "@/lib/three/projection";

const INK = "rgba(4,10,24,0.72)";
const TONE = { "-1": "#FF5A4F", 0: "#FF5A4F", 1: "#FFFFFF", 2: "#FFD34A" } as const; // design-lint-ignore: game art (the drawn shot)
type Tone = keyof typeof TONE;

function way(ctx: CanvasRenderingContext2D, cam: CameraMatrices, p: Fk11Preview, tick: number, alpha: number): void {
  const n = p.pts.length;
  const at = p.pts.map((q) => ({ ...fk8Px(cam, q.x, q.y, q.z), m: fk8PxPerMetre(cam, q.x, q.y, q.z) }));
  const wide = (i: number) => Math.max(3, Math.min(10, 0.075 * at[i]!.m));
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // Its shadow along the grass, so its height can be read.
  ctx.globalAlpha = 0.3 * alpha;
  ctx.strokeStyle = "#03130B"; // design-lint-ignore: game art (the shot's shadow)
  for (let i = 1; i < n; i++) {
    const a = fk8Px(cam, p.pts[i - 1]!.x, 5, p.pts[i - 1]!.z);
    const b = fk8Px(cam, p.pts[i]!.x, 5, p.pts[i]!.z);
    ctx.lineWidth = wide(i) * 0.9;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  const pass = (ink: boolean) => {
    for (let i = 1; i < n; i++) {
      const a = at[i - 1]!;
      const b = at[i]!;
      // Bright beads run down it at the ball's own speed: a hard shot visibly races.
      const bead = (((i - tick) % 9) + 9) % 9 < 4;
      ctx.strokeStyle = ink ? INK : TONE[String(p.end) as unknown as Tone];
      ctx.globalAlpha = alpha * (ink ? 1 : bead ? 1 : 0.42);
      ctx.lineWidth = wide(i) + (ink ? 3 : 0);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  };
  pass(true);
  pass(false);
  ctx.globalAlpha = 1;
  ctx.lineCap = "butt";
}

/** The sight: a ring with four ticks out of it and the pace round it; a cross where the wall stops the ball. */
function sight(ctx: CanvasRenderingContext2D, cam: CameraMatrices, p: Fk11Preview, alpha: number): void {
  const end = p.pts[p.pts.length - 1]!;
  const c = fk8Px(cam, end.x, Math.max(end.y, FK8_BALL_R), end.z);
  const colour = TONE[String(p.end) as unknown as Tone];
  ctx.globalAlpha = alpha;
  ctx.lineCap = "round";
  const twice = (draw: () => void, w: number) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = w + 3.5;
    draw();
    ctx.strokeStyle = colour;
    ctx.lineWidth = w;
    draw();
  };
  if (p.end < 0) {
    twice(() => {
      ctx.beginPath();
      for (const s of [-1, 1]) {
        ctx.moveTo(c.x - 11, c.y - 11 * s);
        ctx.lineTo(c.x + 11, c.y + 11 * s);
      }
      ctx.stroke();
    }, 5);
  } else {
    const r = 13;
    if (p.end > 0) {
      ctx.fillStyle = colour;
      ctx.globalAlpha = alpha * 0.28;
      ctx.beginPath();
      ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = alpha;
    }
    twice(() => {
      ctx.beginPath();
      ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
      for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        ctx.moveTo(c.x + x * (r - 5), c.y + y * (r - 5));
        ctx.lineTo(c.x + x * (r + 5), c.y + y * (r + 5));
      }
      ctx.stroke();
    }, 2.6);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 2.4, 0, Math.PI * 2);
    ctx.fill();
    // The pace, round it from the foot.
    const from = Math.PI * 0.75;
    const span = Math.PI * 1.5;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r + 11, from, from + span);
    ctx.stroke();
    ctx.strokeStyle = "#5CD6FF"; // design-lint-ignore: game art (the shot's pace)
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r + 11, from, from + span * Math.max(0.04, p.pace));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.lineCap = "butt";
}

/** Before anyone has drawn: a fingertip leaves the ball and draws a shot, again and again. */
function showHow(ctx: CanvasRenderingContext2D, cam: CameraMatrices, s: Fk8State): void {
  const k = fk8KickOf(s);
  const h = fk8Hoop(k, k.bx > 0 ? -1 : 1);
  const p = fk11Preview(s, { a: Math.round(h.x / 10), b: Math.round(h.y / 10), c: 0, d: 700 });
  const still = reducedMotion();
  const u = still ? 1 : Math.min(1, ((s.tick - s.phaseTick) % 130) / 70);
  const fade = still ? 0.75 : Math.min(1, (130 - ((s.tick - s.phaseTick) % 130)) / 24) * 0.8;
  const cut = { ...p, end: 1, pts: p.pts.slice(0, Math.max(2, Math.ceil(p.pts.length * u))) };
  way(ctx, cam, cut, 0, fade * 0.8);
  const ball = fk8BallPx(s);
  const end = fk8Px(cam, h.x, h.y, 0);
  const tip = fk11Tip(ball, { x: ball.x + (end.x - ball.x) * u, y: ball.y + (end.y - ball.y) * u });
  ctx.globalAlpha = fade;
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.strokeStyle = "#FFFFFF"; // design-lint-ignore: game art (the showing hand)
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(tip.x, tip.y, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** The hand's layer, over either view. */
export function drawFk11Aim(ctx: CanvasRenderingContext2D, cam: CameraMatrices, s: Fk8State): void {
  if (s.cue) {
    // Drawn: it holds while he runs up.
    const p = fk11Preview(s, s.cue);
    way(ctx, cam, p, s.tick, 0.85);
    return sight(ctx, cam, p, 1);
  }
  if (s.phase === FK8_FLIGHT) return;
  if (!fk11Open(s)) return;
  const ball = fk8BallPx(s);
  if (fk11Aim.line) {
    const p = fk11Preview(s, fk11Aim.line);
    way(ctx, cam, p, s.tick, 1);
    if (p.end === 2) {
      // The corner it is going into lights up.
      const h = fk8Hoop(fk8KickOf(s), p.cx >= 0 ? 1 : -1);
      const c = fk8Px(cam, h.x, h.y, 0);
      ctx.fillStyle = "rgba(255,205,70,0.34)";
      ctx.beginPath();
      ctx.arc(c.x, c.y, (h.r / 1000) * fk8PxPerMetre(cam, h.x, h.y, 0), 0, Math.PI * 2);
      ctx.fill();
    }
    sight(ctx, cam, p, 1);
  } else if (!fk11Aim.drawn && !fk11Aim.down && s.k === 0 && s.mode === 0 && s.tick - s.phaseTick > 20) showHow(ctx, cam, s);
  // The ball asks to be touched: a ring round it, breathing until the finger is on it.
  const r = ball.r + 7 + (fk11Aim.down || reducedMotion() ? 0 : 2.5 * Math.sin(s.tick / 9));
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = fk11Aim.down ? "#FFD34A" : "rgba(255,255,255,0.92)"; // design-lint-ignore: game art (the ball's ring)
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

/* ------------------------------------------------------------------ the strike and what it hits */

const TURF = ["#2C8A46", "#1C6A34", "#54B368", "#3B2A1C"]; // design-lint-ignore: game art (turf off the boot)
/** Fixed scatter, the same every time (nothing random). */
const spread = (i: number, n: number): number => (((i * 73 + n * 131) % 97) / 97) * 2 - 1;

/**
 * Over either view, from the sim's own flight and moved with the camera's push: turf off the boot, a streak behind the ball
 * by its pace, and a burst where it meets the net, the frame, the gloves or the wall.
 */
export function drawFk11Hits(ctx: CanvasRenderingContext2D, cam: CameraMatrices, s: Fk8State): void {
  const f = s.fly;
  if (!f || (s.phase !== FK8_FLIGHT && s.phase !== FK8_SETTLE)) return;
  const calm = reducedMotion();
  const z = calm ? null : fk11Zoom(s);
  const put = (x: number, y: number, d: number) => {
    const p = fk8Px(cam, x, y, d);
    return z ? { x: (p.x - z.x) * z.k + z.x + z.dx, y: (p.y - z.y) * z.k + z.y + z.dy } : p;
  };
  const scale = (x: number, y: number, d: number) => fk8PxPerMetre(cam, x, y, d) * (z?.k ?? 1);
  const from = fk8StrikePoint(s);
  const t = s.tick - s.kickTick;
  ctx.save();
  ctx.lineCap = "round";
  if (t < 26 && !calm) {
    const c = put(from.x, 60, from.z);
    const m = scale(from.x, 60, from.z);
    const u = t / 26;
    for (let i = 0; i < 16; i++) {
      const x = c.x + spread(i, 1) * m * 0.62 * Math.sqrt(u) * 1.2;
      const y = c.y - (0.5 + 0.32 * spread(i, 2)) * m * 2.3 * u + m * 2.4 * u * u;
      ctx.globalAlpha = 1 - u * u;
      ctx.fillStyle = TURF[i % TURF.length]!;
      ctx.beginPath();
      ctx.ellipse(x, y, m * (0.02 + 0.014 * ((i % 3) + 1)), m * 0.018, i, 0, Math.PI * 2);
      ctx.fill();
    }
    if (t < 7) {
      // The boot on the ball.
      ctx.globalAlpha = 0.85 * (1 - t / 7);
      ctx.strokeStyle = "#FFFFFF"; // design-lint-ignore: game art (the strike)
      ctx.lineWidth = 3.5 * (1 - t / 7) + 1;
      ctx.beginPath();
      ctx.arc(c.x, c.y, m * (0.16 + 0.07 * t), Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
    }
  }
  if (!f.out && f.t > 1 && s.strike) {
    // The streak: longer and brighter the harder it was hit.
    const pace = clamp01((s.strike.pace - 300) / 190);
    const way = fk10Trace(s);
    const n = Math.min(way.length - 1, 5 + Math.round(9 * pace));
    ctx.strokeStyle = pace > 0.7 ? "#FFE9A8" : "#FFFFFF"; // design-lint-ignore: game art (the ball's streak)
    for (let i = 0; i < n; i++) {
      const a = way[way.length - 1 - i]!;
      const b = way[way.length - 2 - i]!;
      const p = put(a.x, a.y, a.z);
      const q = put(b.x, b.y, b.z);
      ctx.globalAlpha = (0.3 + 0.5 * pace) * (1 - i / n);
      ctx.lineWidth = Math.max(1.5, 0.17 * scale(a.x, a.y, a.z) * (1 - i / n));
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
    }
  }
  const since = f.outT ? f.t - f.outT : -1;
  if (since >= 0 && since < 22 && f.out !== FK8_OUT_MISTIMED && (f.out !== FK8_OUT_WIDE || f.frame)) {
    const goal = f.out === FK8_OUT_GOAL;
    const depth = f.out === FK8_OUT_WALL ? f.z / 256 : 0;
    const c = put(f.cx, Math.max(f.cy, FK8_BALL_R), depth);
    const m = scale(f.cx, f.cy, depth);
    const top = goal && ((s.flags[Math.min(s.k, 9)] ?? 0) & 1) === 1;
    const u = since / 22;
    const big = f.frame ? 1.25 : goal ? 1.1 : 0.85;
    const col = top ? "#FFD34A" : f.out === FK8_OUT_SAVED ? "#8FE3FF" : "#FFFFFF"; // design-lint-ignore: game art (the hit)
    ctx.globalAlpha = 0.6 * (1 - u) ** 2;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(c.x, c.y, m * big * 0.42 * (1 - 0.5 * u), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.globalAlpha = (1 - u) ** 1.5;
    ctx.lineWidth = 1 + 5 * (1 - u);
    ctx.beginPath();
    ctx.arc(c.x, c.y, m * big * (0.2 + 0.85 * Math.sqrt(u)), 0, Math.PI * 2);
    ctx.stroke();
    if (!calm) for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + spread(i, 3) * 0.2;
      const r = m * big * (0.3 + (0.9 + 0.35 * spread(i, 4)) * Math.sqrt(u));
      ctx.lineWidth = 2.6 * (1 - u) + 0.6;
      ctx.beginPath();
      ctx.moveTo(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r);
      ctx.lineTo(c.x + Math.cos(a) * r * 1.22, c.y + Math.sin(a) * r * 1.22);
      ctx.stroke();
    }
  }
  ctx.restore();
}
const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
