/**
 * Roofbound's two finishes, on the play screen (the December 2026 looks build; docs/design/signed-dec-2026/flip/finish).
 * Won: the light at the end of the cave bursts open on the day outside, and he runs for it. Lost: he goes into one last bed of
 * spikes, is thrown, and gets up spent as the stone comes down over the way out and the cave goes dark.
 *
 * Observes the ended state only. `p` runs 0 to 1; 1 is the settled last frame, which is all reduced motion shows.
 */
import { type FinishLengths, type RoundOutcome, scoreOutcome, WIN_SCORE } from "@/lib/roundEnd/types";

import {
  BARE, casting, caveCourseShown, caveEye, caveMoment, embers, FAR, HALF, paintCave, paintFoot, paintHim, paintTrail, see, sparks, standAt, steadyEye, turned, turnTo, UNIT, type CaveEye, type Course,
} from "./flipCave.renderer";
import { caveScore, type CaveState } from "./flipCave";
import { cvGlow, cvImage, type CvPose } from "./flipCaveArt.renderer";

type Ctx = CanvasRenderingContext2D;
export const FLIP_FINISH_MS: FinishLengths = { win: 3400, loss: 3400 };
/** A run with no finish line: it is won on its score (docs/build-dec-2026). */
export const FLIP_WIN = WIN_SCORE;
export const flipOutcome = (s: Readonly<CaveState>): RoundOutcome => scoreOutcome(caveScore(s as CaveState), "clock");

const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const part = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** The cave's mouth on screen, `d` off: its left, its top and its size. */
function mouthAt(v: CaveEye, d: number): { x: number; y: number; w: number } {
  const one = v.f / d;
  return { x: v.cx - (HALF + v.ex) * one, y: v.cy - (HALF - v.ey) * one, w: 2 * HALF * one };
}
function picture(v: CaveEye, name: "day" | "door", d: number, drop = 0): void {
  const m = mouthAt(v, d);
  const img = cvImage(name);
  const { ctx } = v;
  if (drop) {
    // Coming down: only what is under the arch shows.
    if (img) ctx.drawImage(img, 0, img.height * drop, img.width, img.height * (1 - drop), m.x, m.y, m.w, m.w * (1 - drop));
    return;
  }
  if (img) ctx.drawImage(img, m.x, m.y, m.w, m.w);
  else {
    ctx.fillStyle = name === "day" ? "#BFDDF2" : "#7A5145";
    ctx.fillRect(m.x, m.y, m.w, m.w);
  }
}
/** The mouth's own stone, on the 2D canvas: dark posts and a lintel with its corners cut (the 3D view has them as a model). */
function posts(ctx: Ctx, m: { x: number; y: number; w: number }): void {
  const at = (x: number, y: number) => [m.x + m.w * x, m.y + m.w * y] as const;
  const way = [[0.022, 1], [0.03, 0.8], [0.02, 0.6], [0.028, 0.36], [0.022, 0.13], [0.135, 0.025], [0.36, 0.03], [0.62, 0.022], [0.865, 0.025], [0.978, 0.13], [0.97, 0.4], [0.98, 0.66], [0.972, 0.85], [0.978, 1]] as const;
  ctx.fillStyle = "#2A1813";
  ctx.beginPath();
  for (const [x, y] of [[-0.03, 1], [-0.03, -0.03], [1.03, -0.03], [1.03, 1]] as const) ctx.lineTo(...at(x, y));
  for (const [x, y] of [...way].reverse()) ctx.lineTo(...at(x, y));
  ctx.fill();
  ctx.strokeStyle = "rgba(196,140,104,0.7)";
  ctx.lineWidth = Math.max(0.8, m.w * 0.006);
  ctx.beginPath();
  for (const [x, y] of way) ctx.lineTo(...at(x, y));
  ctx.stroke();
}
/** Back to the floor from whichever face the run left him on, over the first moments. */
function down(s: CaveState, t: number): { roll: number; me: ReturnType<typeof standAt>; flying: boolean } {
  const { me, roll } = caveMoment(s);
  // flipRev 18: the picture never turned, so only he comes down.
  if (s.cave.steady) {
    const w = s.flipT ? s.cave.target : s.side;
    const by = turnTo(w, 0);
    return { roll: 0, me: by ? standAt(w, by, t) : standAt(0, 0, 0), flying: by !== 0 && t > 0 && t < 1 };
  }
  const from = Math.round(s.flipT ? s.cave.target : me.q);
  const turn = turnTo(((from % 4) + 4) % 4, 0);
  if (!turn) return { roll: lerp(roll - Math.round(roll), 0, ease(t)), me: standAt(0, 0, 0), flying: false };
  return { roll: (((from % 4) + 4) % 4) + turn * ease(clamp(t * 1.04 - 0.04)), me: standAt(((from % 4) + 4) % 4, turn, t), flying: t > 0 && t < 1 };
}
/** Shafts of day over the roof: where each leaves the mouth, how wide, how strong. */
const RAYS = [[-0.8, 0.07, 0.5], [-0.62, 0.04, 0.8], [-0.42, 0.09, 0.7], [-0.2, 0.035, 1], [-0.05, 0.08, 0.9], [0.13, 0.03, 0.8], [0.3, 0.075, 0.8], [0.52, 0.04, 0.7], [0.74, 0.08, 0.5]] as const;
const run = (ticks: number) => `RUN${Math.floor(ticks / 3) % 8}` as CvPose;

/** Light over the floor by the mouth, from `d` back toward him. */
function daylight(v: CaveEye, d: number, a: number): void {
  if (a <= 0) return;
  const { ctx } = v;
  const far = mouthAt(v, d);
  const foot = far.y + far.w;
  const near = v.H * 1.02;
  const g = ctx.createLinearGradient(0, foot, 0, near);
  g.addColorStop(0, `rgba(255,240,206,${0.62 * a})`);
  g.addColorStop(0.35, `rgba(255,214,160,${0.26 * a})`);
  g.addColorStop(1, "rgba(255,190,120,0)");
  const wide = ((near - v.cy) / (HALF + v.over)) * HALF;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(far.x, foot);
  ctx.lineTo(far.x + far.w, foot);
  ctx.lineTo(v.cx + wide, near);
  ctx.lineTo(v.cx - wide, near);
  ctx.fill();
}

/** The light he leaves, swung in off the wall he came from: one soft band from the picture's side to a round end behind his boots. */
function swoosh(v: CaveEye, me: ReturnType<typeof standAt>, glow: number, come: number): void {
  if (glow <= 0 || come <= 0) return;
  const { ctx, W } = v;
  const d = Math.max(1, v.back - 1.05);
  const one = v.f / d;
  const a = see(v, me.x + 0.18, me.y + 0.05, d);
  const [bx, by] = [Math.max(W, v.cx * 2) + 0.8 * one, a.y - 0.95 * one];
  const at = (t: number) => {
    const [k, q] = [1 - t, a.x + (bx - a.x) * 0.42];
    return [k * k * bx + 2 * k * t * q + t * t * a.x, k * k * by + 2 * k * t * (a.y - 0.26 * one) + t * t * a.y] as const;
  };
  ctx.save();
  ctx.lineCap = ctx.lineJoin = "round";
  for (const [wide, rgb, k] of [[1.15, "10,96,255", 0.07], [0.98, "12,110,255", 0.09], [0.82, "14,124,255", 0.13], [0.66, "14,140,255", 0.26], [0.5, "18,164,255", 0.5], [0.34, "58,204,255", 0.62], [0.17, "164,238,255", 0.6]] as const) {
    ctx.strokeStyle = `rgba(${rgb},${k * glow})`;
    ctx.lineWidth = wide * one;
    ctx.beginPath();
    for (let i = 0; i <= 18; i++) {
      const [x, y] = at((i / 18) * come);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export function paintFlipWin(ctx: Ctx, s: CaveState, W: number, H: number, p: number): void {
  // He runs on into the light, easing as the picture settles.
  const T = 204;
  const t = p < 0.7 ? p : 0.7 + (1 - (1 - part(p, 0.7, 1)) ** 2) * 0.15;
  const ticks = T * t;
  const { roll, me, flying } = down(s, part(p, 0.02, 0.16));
  const v = caveEye(ctx, W, H, s.tick + ticks, roll);
  if (s.cave.steady) steadyEye(v, me, 1 - ease(part(p, 0.02, 0.16)));
  const end = v.back + 9.4;
  const mouth = end + (T * (0.85 - t)) * UNIT;
  const burst = ease(part(p, 0.1, 0.34)) * (1 - ease(part(p, 0.4, 0.68)));
  const open = ease(part(p, 0.36, 0.66));
  const lit = ease(part(p, 0.12, 0.5));
  v.far = Math.min(FAR, mouth);
  // The last gate: its roof hangs over the mouth, its walls stand back beside him, and the floor is open.
  // Each bed ends short enough of the mouth to leave its stone frame in sight, so it is placed by how far off it looks.
  const till = (k: number) => Math.round(v.now + (mouth * k - v.back) / UNIT);
  const [over, beside] = [till(0.68), till(0.57)];
  const shown = caveCourseShown(s);
  const course: Course = {
    ...BARE,
    haz: [...shown.haz.filter((h) => h.b < s.tick + 2), { w: 2, a: over - 18, b: over, k: 0 }, { w: 1, a: beside - 20, b: beside, k: 0 }, { w: 3, a: beside - 20, b: beside, k: 0 }],
  };
  ctx.save();
  const light = (o: CaveEye) => {
    const { ctx } = o;
    const one = o.f / o.far;
    const on3d = casting();
    // In 3D the day, its light on the floor and the gold along it are the scene's own.
    if (on3d) on3d.mouth = { d: mouth, day: { white: 1 - open * 0.86, floor: lit * (0.42 + 0.9 * burst), edge: part(p, 0.14, 0.3) } };
    else if (mouth <= FAR) {
      picture(o, "day", mouth);
      const m = mouthAt(o, mouth);
      ctx.fillStyle = `rgba(255,252,240,${1 - open * 0.86})`;
      ctx.fillRect(m.x, m.y, m.w, m.w);
      posts(ctx, m);
    }
    ctx.globalCompositeOperation = "lighter";
    if (!on3d) daylight(o, Math.min(mouth, FAR), lit * (0.75 + 0.6 * burst));
    // Shafts over the roof, out of the mouth.
    const m = mouthAt(o, o.far);
    for (const [a, w, k] of RAYS) {
      const x = m.x + m.w * (0.5 + a * 0.6);
      const g = ctx.createLinearGradient(0, m.y, 0, 0);
      g.addColorStop(0, `rgba(255,228,170,${(0.07 + 0.16 * burst) * k * lit})`);
      g.addColorStop(1, "rgba(255,214,150,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      for (const soft of [1, 0.62, 0.3]) {
        const top = W * w * soft;
        ctx.moveTo(x - top * 0.22, m.y);
        ctx.lineTo(x + top * 0.22, m.y);
        ctx.lineTo(x + a * W * 1.1 + top, 0);
        ctx.lineTo(x + a * W * 1.1 - top, 0);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
      }
    }
    ctx.globalCompositeOperation = "source-over";
    // Gold along the floor's edges, from his heels to the day.
    const glow = on3d ? 0 : part(p, 0.14, 0.3);
    if (glow > 0) {
      const foot = m.y + m.w;
      const near = o.H * 1.02;
      const wide = ((near - o.cy) / (HALF + o.over)) * (HALF - 0.12);
      for (const [wd, a] of [[7, 0.16], [1.8, 0.95]] as const) {
        ctx.strokeStyle = `rgba(255,214,70,${a * glow})`;
        ctx.lineWidth = wd;
        ctx.beginPath();
        ctx.moveTo(o.cx - (HALF - 0.12) * one, foot);
        ctx.lineTo(o.cx - wide, near);
        ctx.moveTo(o.cx + (HALF - 0.12) * one, foot);
        ctx.lineTo(o.cx + wide, near);
        ctx.stroke();
      }
    }
  };
  turned(v, (o) => paintCave(o, course, mouth > FAR ? 1 : 0, () => light(o)));
  if (burst > 0 || lit > 0) {
    const c = see(v, 0, 0, v.far);
    const one = v.f / v.far;
    ctx.globalCompositeOperation = "lighter";
    cvGlow(ctx, "255,236,190", c.x, c.y + 0.4 * one, (5 + 6 * burst) * one, 0.12 * lit + 0.62 * burst);
    cvGlow(ctx, "255,255,246", c.x, c.y + 0.4 * one, (3.4 + 2.8 * burst) * one, 1.15 * burst);
    ctx.globalCompositeOperation = "source-over";
    if (casting()) {
      // Over the 3D picture light covers instead of adding, so the opening itself is filled, softer at its rim.
      const m = mouthAt(v, v.far);
      // The whole cave turns gold in it, most round the opening.
      const c = see(v, 0, 0, v.far);
      const wash = ctx.createRadialGradient(c.x, c.y, m.w * 0.4, c.x, c.y, H * 0.72);
      wash.addColorStop(0, `rgba(255,226,150,${0.52 * burst + 0.05 * lit})`);
      wash.addColorStop(0.45, `rgba(255,196,112,${0.3 * burst + 0.04 * lit})`);
      wash.addColorStop(1, `rgba(236,160,92,${0.13 * burst})`);
      ctx.fillStyle = wash;
      ctx.fillRect(-W, -H, W * 3, H * 3);
      for (let k = 14; k >= 0; k--) {
        const out = (k / 14) ** 1.5 * 0.3;
        ctx.fillStyle = `rgba(255,253,236,${(k ? 0.04 + 0.26 * (1 - k / 14) ** 1.6 : 0.8) * burst})`;
        ctx.beginPath();
        ctx.roundRect(m.x - m.w * out, m.y - m.w * out, m.w * (1 + 2 * out), m.w * (1 + 2 * out), m.w * out);
        ctx.fill();
      }
    }
  }
  embers(v, me, p >= 1, 3);
  // One leap into the light as it bursts, and down again on the last of the stone.
  const leap = part(p, 0.18, 0.46);
  const up = 1.05 * 4 * leap * (1 - leap);
  paintHim(v, { ...me, y: me.y + up, air: Math.max(me.air, up > 0.05 ? 0.6 : 0) }, p >= 0.86 || (up > 0.05 && !flying) ? "KEY" : flying ? "TUCK" : run(s.tick + ticks));
  const [dim, come] = [lerp(1, 0.92, part(p, 0.45, 0.7)), ease(part(p, 0.13, 0.24))];
  swoosh(v, me, dim, come);
  ctx.restore();
  paintFoot(v, (low) => {
    turned(low, (o) => paintCave(o, BARE, 0));
    swoosh(low, me, dim, come);
  }, false);
}

export function paintFlipLoss(ctx: Ctx, s: CaveState, W: number, H: number, p: number): void {
  const HIT = 0.24;
  const BED = 30;
  const { roll, me } = down(s, part(p, 0.02, 0.13));
  // He runs into it, is thrown back and slides to a stop short of the bed.
  const ran = 46 * Math.min(1, part(p, 0, HIT));
  const flung = part(p, HIT, 0.52);
  const back = 12 * (1 - (1 - flung) ** 2);
  const v = caveEye(ctx, W, H, s.tick + ran - back, roll);
  if (s.cave.steady) steadyEye(v, me, 1 - ease(part(p, 0.02, 0.13)));
  const at = s.tick + 46 - 1;
  const shown = caveCourseShown(s);
  // Past the bed that caught him, the run's last lava, then the way out.
  const course: Course = { ...BARE, haz: [...shown.haz.filter((h) => h.b < s.tick + 2), ...[0, 1, 2, 3].map((w) => ({ w, a: at, b: at + BED, k: 0 })), { w: 0, a: at + 64, b: at + 100, k: 1 }] };
  const mouth = v.back + (at + 114 - v.now) * UNIT;
  const shut = part(p, 0.34, 0.52);
  const dark = ease(part(p, 0.42, 0.8));
  v.far = mouth;
  ctx.save();
  turned(v, (o) =>
    paintCave(o, course, 0, () => {
      const on3d = casting();
      if (on3d) {
        on3d.mouth = { d: mouth, door: { shut, dark } };
        on3d.night = dark;
        return;
      }
      const at = mouthAt(o, mouth);
      const pale = o.ctx.createRadialGradient(at.x + at.w / 2, at.y + at.w / 2, 0, at.x + at.w / 2, at.y + at.w / 2, at.w * 0.72);
      pale.addColorStop(0, "#C4DBF6");
      pale.addColorStop(0.5, "#A3C2EA");
      pale.addColorStop(1, "#4F6FA6");
      o.ctx.fillStyle = pale;
      o.ctx.fillRect(at.x, at.y, at.w, at.w);
      if (shut > 0) picture(o, "door", mouth, 1 - shut ** 2);
      if (dark > 0) {
        o.ctx.fillStyle = `rgba(10,5,8,${0.66 * dark})`;
        o.ctx.fillRect(at.x, at.y, at.w, at.w);
      }
    }),
  );
  const m = mouthAt(v, mouth);
  embers(v, me, p >= 1);
  // Where the stone lands: dust.
  const dust = part(p, 0.5, 0.56) * (1 - part(p, 0.62, 0.9));
  for (let i = 0; dust > 0 && i < 9; i++) cvGlow(ctx, "150,116,92", m.x + (m.w * (i + 0.5)) / 9, m.y + m.w, m.w * 0.16, 0.4 * dust, m.w * 0.08);
  const one = v.f / v.back;
  const foot = see(v, me.x, me.y, v.back);
  // The dark closes in on him; the pool he stands in stays warm.
  const night = (a: number) => {
    if (a <= 0) return;
    const g = ctx.createRadialGradient(foot.x, foot.y - 0.7 * one, 0.6 * one, foot.x, foot.y - 0.7 * one, 4.8 * one);
    g.addColorStop(0, `rgba(8,4,8,${a * 0.1})`);
    g.addColorStop(0.3, `rgba(8,4,8,${a * 0.34})`);
    g.addColorStop(1, `rgba(8,4,8,${a})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  };
  night(0.8 * dark);
  if (dark > 0) {
    ctx.globalCompositeOperation = "lighter";
    cvGlow(ctx, "255,122,44", foot.x, foot.y, 2.6 * one, 0.22 * dark, 0.9 * one);
    ctx.globalCompositeOperation = "source-over";
  }
  const up = flung > 0 && flung < 1 ? 1.15 * 4 * flung * (1 - flung) : 0;
  const pose: CvPose = p < HIT ? run(s.tick + ran) : flung < 0.82 ? "TUMBLE" : p < 0.66 ? "LANDED" : "SPENT";
  const thrown = { ...me, y: me.y + up, air: up > 0.05 ? 1 : 0 };
  paintHim(v, thrown, pose, pose === "TUMBLE" ? -TAU * ease(flung / 0.82) : 0);
  const hit = part(p, HIT, HIT + 0.2);
  if (p > HIT && hit < 1) sparks(v, foot.x, foot.y - 0.9 * one, hit, one * 1.15, [0, -0.6]);
  const seen = Array.from({ length: 60 }, () => me);
  paintTrail(v, seen, 0.6 - 0.25 * part(p, HIT, HIT + 0.06));
  ctx.restore();
  paintFoot(v, (low) => {
    turned(low, (o) => paintCave(o, BARE, 0));
    if (dark > 0) {
      low.ctx.fillStyle = `rgba(8,4,8,${0.6 * dark})`;
      low.ctx.fillRect(0, H, W, low.box[3] - H);
    }
  }, false);
}

/** The finish at `p`. */
export function drawFlipFinish(ctx: Ctx, s: CaveState, W: number, H: number, end: RoundOutcome, p: number): void {
  if (end.result === "win") paintFlipWin(ctx, s, W, H, p);
  else paintFlipLoss(ctx, s, W, H, p);
}
