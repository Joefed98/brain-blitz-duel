/**
 * Swerve's two finishes (the December 2026 looks build; display only). Both play on the run's own screen, through its own
 * camera, from where the ship was when the run ended.
 *
 *  - Win (the buzzer with a shield left): the storm's last rocks part, the Lance goes straight up and opens them into teal
 *    pieces, and the ship climbs its own twin wakes into the pale sun in the gap.
 *  - Loss (the last shield): what hit her goes through; fire; she comes apart into the hull and two wings, and the pilot's pod
 *    gets clear, up and out, while the light goes.
 */
import type { RoundOutcome } from "@/lib/roundEnd/types";
import { actionGlow, actionHash as h01, actionImage, actionSprite, clamp01, mix, ramp } from "./actionArt";
import { SV_BIG, SV_BLAST, SV_IRON, type SvState } from "./swerve2";
import { sv4Burst, sv4Eye, sv4Frag, sv4Gem, sv4Stone, sv4Lance, sv4Point, sv4Rock, sv4Ship, sv4SkyOf, SV4_VP_Y, SV4_W, type Sv4Draw, type Sv4Frame, type Sv4Sky } from "./swerve4Look.renderer";

export const SWERVE_WIN_MS = 3600;
export const SWERVE_LOSS_MS = 3400;

/** The outcome as the sim ended (docs/gameplay/games/swerve.md: the buzzer reached with a shield left). */
export const swerveOutcome = (s: Readonly<SvState>): RoundOutcome => (s.ended === 1 ? { result: "win" } : { result: "loss", cause: "shields" });

/** What the field and the sky do while a finish plays. */
export function swerveFinishWorld(s: SvState, win: boolean, p: number, t: number): NonNullable<Sv4Draw["finish"]> {
  const from = sv4SkyOf(s);
  const sky: Sv4Sky = win
    ? { storm: mix(from.storm, 0.55, ramp(0, 0.2, p)), dawn: mix(from.dawn, 1, ramp(0, 0.75, p)), planet: from.planet * (1 - ramp(0, 0.2, p)), grit: from.grit * (1 - ramp(0, 0.3, p)), plum: ramp(0, 0.35, p) }
    : // The blow throws the camera round: the planet comes across to the signed place, top left.
      { ...from, storm: Math.max(from.storm, 0.4 * ramp(0.4, 1, p)), swing: ramp(0.02, 0.42, p) };
  return { fade: win ? 1 - ramp(0.02, 0.2, p) : mix(1, 0.75, ramp(0.3, 1, p)), sky, noShip: true, t, near: win ? 0 : ramp(0, 0.3, p) };
}

/** The storm's last wall: kind, where it stands (frame px), size across, turn, when the Lance opens it (seconds; none: it parts). */
const WALL: readonly { kind: number; x: number; y: number; d: number; rot: number; open?: number; drift: number }[] = [
  { kind: SV_BIG, x: 128, y: 214, d: 40, rot: 1, open: 1.05, drift: -0.3 },
  { kind: SV_IRON, x: 280, y: 210, d: 54, rot: 2.1, drift: 0.9 },
  { kind: SV_BIG, x: 326, y: 268, d: 58, rot: 0.4, open: 1.25, drift: 0.7 },
  { kind: SV_IRON, x: 76, y: 280, d: 74, rot: 0.8, drift: -0.9 },
  { kind: SV_BLAST, x: 258, y: 334, d: 38, rot: 0, drift: 0.8 },
  { kind: SV_BIG, x: 126, y: 356, d: 64, rot: 0.5, open: 0.72, drift: -0.2 },
  { kind: SV_BIG, x: 306, y: 372, d: 74, rot: 3, open: 0.86, drift: 0.3 },
];

function drawWin(ctx: CanvasRenderingContext2D, s: SvState, frame: Sv4Frame, t: number): void {
  const vp = { x: SV4_W / 2, y: SV4_VP_Y };
  const start = sv4Point(sv4Eye(s), s.x / 256, s.y / 256, 0);
  const come = ramp(0, 0.3, t);
  const beam = ramp(0.55, 0.68, t) * (1 - ramp(1.55, 1.95, t));
  // The wall comes on, slow and heavy, and slides past on either side.
  const slide = t * 62 + t * t * 9;
  const rock = (r: (typeof WALL)[number], i: number) => {
    const grow = (0.55 + 0.45 * come) * (1 + t * 0.12);
    const x = vp.x + (r.x - vp.x) * (0.6 + 0.4 * come) + r.drift * t * 34;
    const y = vp.y + (r.y - vp.y) * (0.6 + 0.4 * come) + slide * (0.55 + r.d / 110);
    if (r.open !== undefined && t >= r.open) {
      const dt = t - r.open;
      sv4Burst(ctx, x, y, r.d * 0.62, "#38f5df", clamp01(dt / 0.42), i * 9 + 2, 26);
      // Cubes of its own stone, their veins alight, that hang in the air she leaves; a chip or two of crystal goes out quicker.
      const bx = vp.x + (r.x - vp.x) + r.drift * r.open * 34;
      const by = vp.y + (r.y - vp.y) + (r.open * 62 + r.open * r.open * 9) * (0.55 + r.d / 110);
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2 + h01(i * 11 + k, 3);
        const d = r.d * (0.3 + (1 - Math.exp(-dt * 2.1)) * (1.3 + h01(i * 11 + k, 4) * 2.2));
        const size = r.d * (0.34 + h01(i * 11 + k, 5) * 0.24);
        const fx = bx + Math.cos(a) * d;
        const fy = by + Math.sin(a) * d * 1.25 + dt * 16;
        if (k === 6) sv4Gem(ctx, i + k, fx, fy, size, a + dt * 1.6, clamp01(1.6 - dt));
        else sv4Stone(ctx, i * 5 + k, fx, fy, size, a + dt * (k % 2 ? 0.5 : -0.6));
      }
      return;
    }
    const near = Math.abs(x - vp.x) < 170 ? beam : 0;
    sv4Rock(ctx, x, y, (r.d / 2) * grow, { kind: r.kind, seed: i, rot: r.rot + t * 0.12 * (i % 2 ? 1 : -1), fog: 0.05, alpha: come, k: frame.k, ragged: true, light: near ? { x: vp.x, y, colour: "#7df3ff", a: 0.7 * near } : { x: vp.x, y: vp.y, colour: "#ffe2a0", a: 0.55 } });
  };
  WALL.forEach(rock);
  // Two iron shoulders of the storm go by, close.
  for (const [x, d, side, seed] of [[30, 210, -1, 0], [368, 222, 1, 1]] as const)
    sv4Rock(ctx, x + side * t * 26, 474 + t * 92 + t * t * 14 - (1 - come) * 120, (d / 2) * (0.6 + 0.4 * come), { kind: SV_IRON, seed, rot: seed + 0.4 + t * 0.06, alpha: come, k: frame.k, ragged: true, light: { x: vp.x, y: vp.y, colour: "#ffe2a0", a: 0.45 } });
  // She steadies on the line, fires, then goes.
  const go = ramp(1.75, 3.3, t);
  const x = mix(mix(start.x, 202, ramp(0, 0.5, t)), vp.x + 1, go);
  const y = mix(mix(start.y, 580, ramp(0, 0.5, t)), SV4_VP_Y + 24, go);
  const scale = mix(1, 0.83, go);
  // Her wakes run down out of the frame, parting a little, as straight as the beam was.
  const foot = frame.top + frame.H + 20;
  ctx.save();
  const long = ramp(0, 0.6, t);
  for (const side of [-1, 1]) {
    const x0 = x + side * 19 * scale;
    const y0 = y + 22 * scale;
    const y1 = mix(y0 + 150, foot, long);
    const x1 = x0 + side * (4 + (y1 - y0) * 0.02);
    // The signed wakes: cream inside pale teal glass, laid on, not added.
    for (const [w, c, a] of [[27, "86,158,176", 0.5], [17, "128,216,236", 0.62], [8.6, "255,247,226", 1]] as const) {
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, `rgba(${c},${a})`);
      g.addColorStop(0.7, `rgba(${c},${a * mix(0.25, 0.8, long)})`);
      g.addColorStop(1, `rgba(${c},${a * mix(0, 0.55, long)})`);
      ctx.strokeStyle = g;
      ctx.lineWidth = w * scale;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
  }
  ctx.restore();
  if (beam > 0.01) {
    const len = ramp(0.55, 0.85, t);
    sv4Lance(ctx, x, y - 42, x + 2, mix(y - 60, frame.top - 30, len), 6.8, 5.2, beam, t * 30);
    actionGlow(ctx, x, y - 44, 60, "#7df3ff", beam, 2);
    actionGlow(ctx, x, 380, 150, "#36d8ff", 0.45 * beam, 2);
  }
  // The sun takes the Lance's last light, then hers.
  if (t > 1.2) {
    const flash = clamp01((t - 1.2) / 0.7);
    sv4Burst(ctx, vp.x, vp.y, 86, "#8fe9ff", flash, 5, 34);
    actionGlow(ctx, vp.x, 366, 132, "#6ffaff", beam * (1 - flash), 2);
  }
  actionGlow(ctx, vp.x, vp.y, 190, "#ffd9a0", 0.35 * ramp(2, 3.2, t), 2);
  sv4Ship(ctx, x, y, { bank: (1 - ramp(0, 0.45, t)) * Math.sign(202 - start.x) * 0.4, scale, thrust: 1.2 + 0.9 * ramp(1.6, 2, t), lit: { colour: "#ffe0a0", a: 0.35 + 0.4 * go } });
}

/** What the field has left at the left of the loss (frame px): eight pieces of teal stone in their own blue haze. */
const DEBRIS = [[45, 365, 26], [84, 353, 25], [57, 396, 24], [93, 380, 20], [102, 426, 21], [127, 405, 17], [111, 444, 20], [142, 431, 13]] as const;
function drawDebris(ctx: CanvasRenderingContext2D, t: number): void {
  const a = ramp(0, 0.45, t);
  actionGlow(ctx, 76, 373 + t * 2, 78, "#2b7dff", 0.75 * a, 1.5);
  actionGlow(ctx, 121, 428 + t * 2, 56, "#2b7dff", 0.7 * a, 1.5);
  DEBRIS.forEach(([x, y, s], i) => sv4Frag(ctx, i, x - t * (1 + (i % 3)), y + t * 2, s * 1.2, i * 1.3 + t * (i % 2 ? 0.25 : -0.2), a));
}

function drawLoss(ctx: CanvasRenderingContext2D, s: SvState, frame: Sv4Frame, t: number): void {
  const eye = sv4Eye(s);
  const ship = sv4Point(eye, s.x / 256, s.y / 256, 0);
  const hit = s.lastHit;
  const h = hit ? sv4Point(eye, hit.x / 256, hit.y / 256, 0) : { x: ship.x + 120, y: ship.y - 40, u: ship.u };
  const side = h.x >= ship.x ? 1 : -1;
  // The light goes out of the sky behind the wreck, most at its foot.
  const night = ramp(0.35, 2, t);
  if (night > 0) {
    const sky = ctx.createLinearGradient(0, frame.top, 0, frame.top + frame.H);
    for (const [at, a] of [[0, 0.4], [0.35, 0.54], [0.62, 0.66], [1, 0.62]] as const) sky.addColorStop(at, `rgba(12,4,24,${(a * night).toFixed(3)})`);
    ctx.fillStyle = sky;
    ctx.fillRect(0, frame.top, frame.W, frame.H);
  }
  drawDebris(ctx, t);
  // The pieces settle where the signed picture has them, wherever she was hit.
  const foot = frame.top + frame.H;
  const C = { x: mix(ship.x, h.x, 0.32), y: mix(ship.y, h.y, 0.32) };
  // What hit her goes on through and past.
  const r = hit ? hit.r * h.u : 60;
  const iron = !hit || s.setup.rocks.some((q) => q.kind === SV_IRON && q.r === hit.r && Math.abs(q.z - hit.z) < 24);
  // Carry the actual impact rock past the wreck and out below its own side.
  const near = 1 - Math.exp(-t * 2.4);
  const rx = mix(h.x, side > 0 ? frame.W - 78 : 78, near) + side * 55 * ramp(1, 2.5, t);
  const ry = mix(h.y, foot - 240, near) + 360 * ramp(0.75, 2.55, t);
  sv4Rock(ctx, rx, ry, mix(r, 70, near), { kind: iron ? SV_IRON : SV_BIG, seed: 1, rot: 2.4 + t * 0.7 * side, k: frame.k, ragged: true, light: { x: C.x, y: C.y, colour: "#ffb36b", a: 0.95 * (1 - ramp(0.5, 1.6, t)) } });
  const fire = actionImage("swerve/fire0");
  const smoke = actionImage("swerve/burn0");
  const boom = ramp(0.06, 0.3, t);
  const smokeA = boom * (1 - ramp(1.2, 3.1, t));
  if (smoke) for (const [dx, dy, w, rot, a] of [[-68, -56, 190, 0.5, 0.75], [78, -44, 180, 2.2, 0.7], [6, 70, 200, 3.6, 0.7]] as const) actionSprite(ctx, smoke, C.x + dx * (0.5 + t * 0.4), C.y + dy * (0.5 + t * 0.35), w * (0.6 + t * 0.35), rot + t * 0.2, a * smokeA);
  actionGlow(ctx, C.x, C.y, 280, "#ff6a22", 0.85 * boom * (1 - ramp(1.1, 2.4, t)), 2);
  // She comes apart: the hull turns over slowly, a wing off each side. Every piece keeps the size it had on the ship and
  // stays near where she was hit (30 Dec 2026; they were drawn up to twice the size, at the screen's corners).
  const out = 1 - Math.exp(-Math.max(0, t - 0.16) * 1.7);
  const piece = (name: "swerve/wing-l" | "swerve/wing-r", x0: number, y0: number, x1: number, y1: number, w: number, r0: number, r1: number) => {
    const img = actionImage(name);
    if (!img) return;
    const x = mix(x0, x1, out);
    const y = mix(y0, y1, out) + ramp(1, 3.4, t) * 10;
    actionSprite(ctx, img, x, y, w, mix(r0, r1, out) + t * 0.05, 1);
    actionGlow(ctx, x + w * 0.16, y - w * 0.1, 30, "#ff9a3c", 0.9 * (1 - ramp(1.4, 2.8, t)), 2);
  };
  if (t < 0.18) sv4Ship(ctx, ship.x - side * t * 40, ship.y + t * 26, { bank: -side * clamp01(t * 6), thrust: 1 - t * 4, lit: { colour: "#ffb060", a: 0.9 } });
  else {
    piece("swerve/wing-l", ship.x - 56, ship.y, Math.max(46, ship.x - 118), Math.min(foot - 70, ship.y + 70), 80, 0.1, -1.45);
    piece("swerve/wing-r", ship.x + 56, ship.y, Math.min(frame.W - 46, ship.x + 118), Math.min(foot - 70, ship.y + 64), 80, -0.1, 0.3);
  }
  if (fire) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    actionSprite(ctx, fire, C.x, C.y, mix(60, 390, Math.sqrt(boom)) * (1 + t * 0.15), 0.4, boom > 0 ? 1 - ramp(0.45, 1.15, t) : 0);
    actionSprite(ctx, fire, C.x + 4, C.y - 4, mix(30, 260, Math.sqrt(boom)), 2.3 + t, boom > 0 ? 0.8 * (1 - ramp(0.35, 0.8, t)) : 0);
    ctx.restore();
  }
  // The hull is thrown clear nose up, then turns over and settles between the wings.
  const core = actionImage("swerve/core");
  if (core && t >= 0.18) {
    const up = 1 - Math.exp(-(t - 0.18) * 6);
    const down = ramp(0.75, 2.7, t);
    const x = mix(mix(ship.x, mix(ship.x, 200, 0.4), up), ship.x, down);
    const y = mix(mix(ship.y, Math.max(frame.top + 250, ship.y - 150), up), Math.min(foot - 110, ship.y + 20), down) + ramp(2.4, 3.4, t) * 5;
    actionSprite(ctx, core, x, y, 76, mix(-0.55 + 0.45 * up, 0.93, down));
    actionGlow(ctx, x, y + 40 * (1 - down), 34, "#ff9a3c", 0.7 * (1 - ramp(1.2, 2.6, t)), 2);
  }
  sv4Burst(ctx, C.x, C.y, 86, "#ffb45a", clamp01((t - 0.05) / 0.75), 17, t > 0.05 ? 44 : 0);
  // The pilot's pod gets clear.
  const pt = ramp(0.35, 2.5, t);
  if (t > 0.3) {
    const from = { x: ship.x, y: ship.y - 20 };
    const to = { x: 184, y: frame.top + frame.H * 0.33 };
    const bend = { x: mix(ship.x, 184, 0.4) - 60, y: mix(ship.y, to.y, 0.55) };
    const path = (q: number) => ({ x: mix(mix(from.x, bend.x, q), mix(bend.x, to.x, q), q), y: mix(mix(from.y, bend.y, q), mix(bend.y, to.y, q), q) });
    const e = path(pt);
    const tail = Math.max(0, pt - 0.32);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    const wake = 1 - 0.55 * ramp(2.3, 3.2, t);
    for (const [w, c, a] of [[16, "31,125,255", 0.35], [7, "77,230,255", 0.6], [2.4, "255,255,255", 0.95]] as const)
      for (let i = 0; i < 16; i++) {
        const a0 = path(mix(tail, pt, i / 16));
        const a1 = path(mix(tail, pt, (i + 1.1) / 16));
        ctx.strokeStyle = `rgba(${c},${a * wake * Math.pow((i + 1) / 16, 1.5)})`;
        ctx.lineWidth = w * (0.3 + (0.7 * i) / 16);
        ctx.beginPath();
        ctx.moveTo(a0.x, a0.y);
        ctx.lineTo(a1.x, a1.y);
        ctx.stroke();
      }
    ctx.restore();
    const b = path(Math.max(0, pt - 0.02));
    const turn = pt > 0.02 && pt < 0.995 ? Math.atan2(e.x - b.x, b.y - e.y) : Math.atan2(to.x - bend.x, bend.y - to.y);
    actionGlow(ctx, e.x, e.y + 8, 40, "#59e9ff", 0.9 * wake, 2);
    const pod = actionImage("swerve/pod");
    if (pod) actionSprite(ctx, pod, e.x, e.y, 32, turn - 0.5);
  }
  // Sparks thrown wide.
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  const sp = clamp01((t - 0.1) / 1.2);
  if (sp > 0 && sp < 1)
    for (let i = 0; i < 40; i++) {
      const a = h01(i, 61) * Math.PI * 2;
      const d = 40 + Math.sqrt(sp) * (90 + h01(i, 62) * 210);
      const l = 8 + h01(i, 63) * 16;
      ctx.strokeStyle = i % 3 ? `rgba(255,246,230,${(1 - sp) * 0.9})` : `rgba(255,154,60,${1 - sp})`;
      ctx.lineWidth = 1 + h01(i, 64) * 1.4;
      ctx.beginPath();
      ctx.moveTo(C.x + Math.cos(a) * d, C.y + Math.sin(a) * d);
      ctx.lineTo(C.x + Math.cos(a) * (d + l), C.y + Math.sin(a) * (d + l));
      ctx.stroke();
    }
  ctx.restore();
}

/** The finish over the field `drawSwerve4World` drew (the same frame and camera). `t` seconds in. */
export function drawSwerveFinish(ctx: CanvasRenderingContext2D, s: SvState, frame: Sv4Frame, win: boolean, t: number): void {
  ctx.save();
  ctx.scale(frame.k, frame.k);
  ctx.translate(0, -frame.top);
  if (win) drawWin(ctx, s, frame, t);
  else drawLoss(ctx, s, frame, t);
  ctx.restore();
}
