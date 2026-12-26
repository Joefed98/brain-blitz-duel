/**
 * Apex's finishes in the flat view (racingRev 6; looks build, December 2026; display only): the same two endings the 3D
 * view plays (racing6View.ts), on the same clock, over the race's own camera. The car rolls on over the line in a band of
 * gold light with sparks at its rear wheels; or it brakes to a stop as the world dims and its tail light glows.
 */
import { racingEnd } from "./racing6End";
import { racingIsOver, type RacingState } from "./racing";
import { racingFxStill } from "./racingFx.renderer";
import { racingSetback } from "@/lib/roundEnd/setbacks";
import { end6Pose, RACING6_FINISH_MS } from "@/lib/three/games/racing6Layout";

type Ctx = CanvasRenderingContext2D;
const smooth = (a: number, b: number, v: number): number => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export interface Finish2d {
  win: boolean;
  /** Seconds into the finish. */
  t: number;
  /** The race as the finish draws it: the car rolled on (a copy, never the sim's own state). */
  state: RacingState;
  shade: number;
  /** Which signed finish it is. */
  how: "win" | "clock" | "overtaken";
}
const began = new WeakMap<object, { tick: number; at: number }>();

/** Where the finish is, or null while the race runs. The shared sequence's clock when it has one, else since the last tick. */
export function racing6Finish(ctx: object, state: RacingState, nowMs: number): Finish2d | null {
  if (!racingIsOver(state)) return null;
  const end = racingEnd(nowMs), win = state.finishTick > 0, how = win ? "win" : (end?.cause ?? racingSetback(state)), ms = RACING6_FINISH_MS[how];
  let was = began.get(ctx);
  if (!was || was.tick !== state.tick) began.set(ctx, (was = { tick: state.tick, at: nowMs }));
  const t = (end ? end.p * ms : racingFxStill() ? ms : Math.min(ms, nowMs - was.at)) / 1000, e = end6Pose(state, win, t);
  return { win, how, t, state: { ...state, s: Math.round(e.s), v: Math.round(state.v * (state.v > 0 ? Math.min(1, e.speed / Math.max(0.01, end6Pose(state, win, 0).speed)) : 0)), steer: 0, wheel: 0, pedal: win ? 0 : -100, push: 0 }, shade: win ? 0 : 0.5 * smooth(0.35, 1.7, t) };
}

const f = (i: number, k: number) => {
  const v = Math.sin((i + 1) * k) * 43758.5453;
  return v - Math.floor(v);
};
/** The light over the road and the sparks; or the glowing tail light under the shade. World units. */
export function drawRacing6Finish(ctx: Ctx, fin: Finish2d, w: number, h: number, horizon: number, carY: number, carW: number, cx = w / 2): void {
  const { t } = fin;
  ctx.save();
  if (fin.win) {
    const k = smooth(0, 0.18, t) * (1 - smooth(0.9, 2.6, t));
    if (k > 0.004) {
      ctx.globalCompositeOperation = "lighter";
      // A wide low band of light along the trees, with a row of lamps in it.
      ctx.save();
      ctx.translate(cx, horizon);
      ctx.scale(1, 0.24);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.8);
      g.addColorStop(0, `rgba(255,244,196,${(0.9 * k).toFixed(3)})`); // design-lint-ignore: game art (the line's flash)
      g.addColorStop(0.35, `rgba(255,222,140,${(0.42 * k).toFixed(3)})`); // design-lint-ignore: game art (the line's flash)
      g.addColorStop(1, "rgba(255,190,80,0)"); // design-lint-ignore: game art (the line's flash)
      ctx.fillStyle = g;
      ctx.fillRect(-w, -w, w * 2, w * 2);
      ctx.restore();
      ctx.fillStyle = `rgba(255,248,220,${(0.8 * k).toFixed(3)})`; // design-lint-ignore: game art (the line's lamps)
      for (let i = 0; i < 18; i++) {
        ctx.beginPath();
        ctx.arc(cx + ((i + 0.5) / 18 - 0.5) * w * 1.15, horizon - 4 + 3 * Math.sin(i * 2.4), 1.5 + f(i, 4.7), 0, 6.3);
        ctx.fill();
      }
      for (const [a, b, c] of [[0.5, -0.36, 0.17], [1.1, -0.04, 0.2], [-0.4, -0.5, 0.12]] as const) {
        const L = ctx.createLinearGradient(0, horizon, 0, h * 0.72);
        L.addColorStop(0, `rgba(255,220,130,${(0.26 * k).toFixed(3)})`); // design-lint-ignore: game art (the line's lights)
        L.addColorStop(1, "rgba(255,200,90,0)"); // design-lint-ignore: game art (the line's lights)
        ctx.fillStyle = L;
        ctx.beginPath();
        ctx.moveTo(cx + a * w * 0.3, horizon * 0.5);
        ctx.lineTo(cx + b * w - c * w, h);
        ctx.lineTo(cx + b * w + c * w, h);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    for (let i = 0; i < 44; i++) {
      const u = (t - f(i, 3.3) * 0.55) / (0.35 + f(i, 5.7) * 0.45);
      if (u <= 0 || u >= 1) continue;
      const side = i & 1 ? 1 : -1, vx = side * (18 + f(i, 9.3) * 60), vy = -(30 + f(i, 2.3) * 56);
      const at = (q: number) => [cx + side * carW * 0.4 + vx * q, carY - 5 + vy * q + 92 * q * q] as const;
      const [x0, y0] = at(Math.max(0, u - 0.1)), [x1, y1] = at(u);
      ctx.strokeStyle = `rgba(255,214,130,${(1 - u).toFixed(3)})`; // design-lint-ignore: game art (sparks)
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
  } else {
    const k = smooth(0.1, 0.9, t);
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(cx, carY - carW * 0.12, 0, cx, carY - carW * 0.12, carW * 0.5);
    g.addColorStop(0, `rgba(255,70,50,${(0.85 * k).toFixed(3)})`); // design-lint-ignore: game art (tail light)
    g.addColorStop(0.3, `rgba(220,30,20,${(0.35 * k).toFixed(3)})`); // design-lint-ignore: game art (tail light)
    g.addColorStop(1, "rgba(200,20,10,0)"); // design-lint-ignore: game art (tail light)
    ctx.fillStyle = g;
    ctx.fillRect(cx - carW, carY - carW, carW * 2, carW * 2);
  }
  ctx.restore();
}
