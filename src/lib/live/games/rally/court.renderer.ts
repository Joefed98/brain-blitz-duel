/**
 * Rally live's court (signed Dec 2026: docs/design/mockups-dec-2026/live-match, n-r-1 to n-r-9). Practice's own table, camera,
 * ball and paddle (rallyTable.renderer.ts) at Practice's size and place, with the rival's paddle in the far wall's place, a
 * halfway line, each end lit in its player's colour, and nothing written on the floor but a point as it is won. Display only.
 */
import { courtAt } from "@/lib/arcade/rallyCourt";
import { fillShape, halo, inkAt, pixelStage } from "@/lib/arcade/pixelStage.renderer";
import { ball, paddle, rallyTableCam, table, trail, type Paint, type PaddleLook, type View } from "@/lib/arcade/rallyTable.renderer";
import { RALLY_LIVE_FACES, RALLY_LIVE_H, RALLY_LIVE_W } from "./game";
import type { CourtFrame } from "./action";
import { RALLY_LIVE_TUNING } from "./tuning";

type Ctx = CanvasRenderingContext2D;

export const YOU = "#22E4FF";
export const THEM = "#FF8657";
export const GONE = "#66708C";
const YOUR_BALL: Paint = { core: "#FFFFFF", light: "#B8F8FF", ink: "#30D8FF", deep: "#0F5C98" };
const THEIR_BALL: Paint = { core: "#FFFFFF", light: "#FFDCCB", ink: "#FF8657", deep: "#983A14" };
const THEIR_PADDLE: PaddleLook = { hue: "#FF8657", low: "#7A3518", mark: "#E05C24", ph: 14 };
const GONE_PADDLE: PaddleLook = { hue: "#7C86A4", low: "#2A3148", mark: "#55607E", ph: 14 };
const UNLIT = "rgba(3,4,16,0.80)";

const W = 390;
const HALF = RALLY_LIVE_H / 2;
const { paddleW } = RALLY_LIVE_TUNING;
const [NEAR, FAR] = RALLY_LIVE_FACES;
/** The far paddle stands on the far side of its own line. */
const FAR_PADDLE_LIFT = 11;

export function drawRallyLiveCourt(ctx: Ctx, f: CourtFrame, size: { width: number; height: number }): void {
  const scale = size.width / W;
  const h = size.height / scale;
  const cam = rallyTableCam(RALLY_LIVE_W, RALLY_LIVE_H, h);
  const at = (x: number, y: number) => courtAt(cam, x, y);
  const v: View = { cam, h, foot: at(0, cam.yF).y, at };
  const { point } = f;
  const won = point?.mine === true ? point.k : 0;
  const lost = point?.mine === false ? point.k : 0;
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(f.kick.x, f.kick.y);
  pixelStage(ctx, "rally-live", W, h, 0.3, (pass) => {
    const { c } = pass;
    table(pass, v, []);
    const left = (y: number) => at(8, y).x;
    const right = (y: number) => at(RALLY_LIVE_W - 8, y).x;
    const half = (y0: number, y1: number, ink: string) => fillShape(c, [[left(y0), at(0, y0).y], [right(y0), at(0, y0).y], [right(y1), at(0, y1).y], [left(y1), at(0, y1).y]], ink);
    // The line between the two halves, where a serve starts.
    const mid = at(0, HALF).y;
    c.fillStyle = "rgba(230,236,255,0.9)";
    c.fillRect(left(HALF), mid - 1, right(HALF) - left(HALF), 2);
    c.fillStyle = "rgba(200,210,255,0.16)";
    c.fillRect(left(HALF), mid - 5, right(HALF) - left(HALF), 10);

    // Each end in its player's colour, and the whole of the loser's as a point is won.
    const theirInk = f.away ? GONE : THEM;
    const glow = (y0: number, y1: number, ink: string, alpha: number) => {
      const [a, b] = [at(0, y0).y, at(0, y1).y];
      const g = c.createLinearGradient(0, a, 0, b);
      g.addColorStop(0, inkAt(ink, alpha));
      g.addColorStop(1, inkAt(ink, 0));
      c.save();
      c.beginPath();
      for (const p of [at(8, 52), at(RALLY_LIVE_W - 8, 52), at(RALLY_LIVE_W - 8, 798), at(8, 798)]) c.lineTo(p.x, p.y);
      c.closePath();
      c.clip();
      c.fillStyle = g;
      c.fillRect(0, Math.min(a, b), W, Math.abs(b - a));
      c.restore();
    };
    if (!f.waiting) glow(52, 190, theirInk, 0.3 * (1 - won));
    if (won) glow(52, 380, YOU, 0.62 * won);
    glow(798, 640, YOU, 0.26 * (1 - lost));
    if (lost) glow(798, 420, THEM, 0.58 * lost);
    if (!f.waiting) {
      const wall = at(0, cam.yF).x;
      c.fillStyle = inkAt(theirInk, 0.34);
      c.fillRect(wall + 4, 10, at(RALLY_LIVE_W, cam.yF).x - wall - 8, v.foot - 18);
    }

    const number = (mine: boolean, n: number, alpha: number) => {
      c.save();
      c.translate(W / 2, at(0, mine ? 575 : 228).y);
      c.scale(1, 0.62);
      c.font = `900 ${mine ? 250 : 230}px Archivo`;
      c.fontStretch = "expanded";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = inkAt(mine ? YOU : THEM, alpha);
      c.fillText(String(n), 0, 0);
      c.restore();
    };
    if (f.floor) {
      if (!point?.mine) number(true, f.floor[0], 0.42);
      if (!point || point.mine) number(false, f.floor[1], 0.36);
    }
    if (point) number(point.mine, point.n, 0.98 * point.k);

    const paint = f.leaving ? YOUR_BALL : THEIR_BALL;
    const shown = !f.gone && !f.waiting;
    if (shown && f.path.length > 2) trail(c, v, f.path, paint);
    if (!f.waiting) {
      c.save();
      if (f.away) c.globalAlpha = 0.75;
      if (f.struck[1]) {
        const p = at(f.theirs, FAR);
        halo(c, p.x, p.y, 58, THEM, 0.8 * f.struck[1]);
      }
      paddle(c, v, f.theirs, paddleW, FAR - FAR_PADDLE_LIFT, f.struck[1], 0, f.away ? GONE_PADDLE : THEIR_PADDLE);
      c.restore();
    }
    if (f.struck[0]) {
      const p = at(f.mine, NEAR);
      halo(c, p.x, p.y, 84, YOU, 0.85 * f.struck[0]);
    }
    paddle(c, v, f.mine, paddleW, NEAR, f.struck[0], 0);
    if (shown) {
      ball(c, v, f.x, f.y, paint, 0, 0, false);
      if (f.resting) {
        const p = at(f.x, f.y);
        c.strokeStyle = "#E8F0FF";
        c.lineWidth = 2;
        c.beginPath();
        c.arc(p.x, p.y, 14 + 26 * f.rest, 0, Math.PI * 2);
        c.stroke();
      }
    }
    if (f.waiting) {
      half(52, HALF, UNLIT);
      c.fillStyle = "rgba(3,4,16,0.74)";
      c.fillRect(0, 0, W, v.foot);
    }
  });
  if (point) burst(ctx, at(point.x, point.mine ? 60 : 770), point.mine ? YOU : THEM, point.k, point.open);
  ctx.restore();
}

/** Where the ball went out: light and eighteen rays on the line it crossed. `open` 0 to 1 as they fly out, `k` 1 to 0 as they go. */
function burst(c: Ctx, p: { x: number; y: number }, ink: string, k: number, open: number): void {
  halo(c, p.x, p.y, 150, ink, 0.95 * k);
  c.save();
  c.globalCompositeOperation = "lighter";
  c.globalAlpha = 0.85 * k;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const from = (22 + (i % 3) * 7) * open;
    const to = (62 + ((i * 37) % 5) * 13) * open;
    c.lineWidth = i % 2 ? 2 : 4;
    c.strokeStyle = i % 2 ? "#FFFFFF" : ink;
    c.beginPath();
    c.moveTo(p.x + Math.cos(a) * from, p.y + Math.sin(a) * from * 0.8);
    c.lineTo(p.x + Math.cos(a) * to, p.y + Math.sin(a) * to * 0.8);
    c.stroke();
  }
  c.restore();
}
