/**
 * High Rise's finishes (skylineRev 15, the December 2026 looks build; display only), drawn on the play screen from the
 * run's own tower.
 *
 *   win  The last floor lands with a flash, a light runs up the tower window by window, then the crane's lamp, the moon and
 *        the city come up bright with it.
 *   loss The camera stands back until the whole tower is in the picture. On lives, the floor that missed goes down the
 *        tower's side and breaks on the street; on the clock, the crane's lamp goes out over the floor still on its hook.
 *        The city dims; what was built stays lit.
 *
 * It reads the ended state and what play last drew, and writes to neither.
 */
import { actionGlow, actionHash, actionImage, clamp01, mix, ramp } from "./actionArt";
import { actionEndNow, type ActionEnd } from "./actionEnd";
import type { CanvasSize } from "./engine";
import { scoreOutcome, type RoundOutcome } from "@/lib/roundEnd/types";
import {
  drawSkyline15Play, sk15Backdrop, sk15BackOf, sk15Cam, sk15Cone, sk15Dust, sk15Floor, sk15Folded, sk15Hanging, sk15Haze, sk15Jib, sk15Memory, sk15Moon, sk15Next, sk15Sock, sk15Sparks,
  sk15Spreader, sk15Stage, sk15Street, sk15Tower, sk15Trolley, SK15_FLOOR, SK15_SOCK_X, SK15_W, type Sk15Cam, type Sk15Frame,
} from "./skyline15Look.renderer";
import { SKY15, skylineEnded, skylinePlanAt, type SkylineState } from "./skyline";

type Ctx = CanvasRenderingContext2D;
const P = 256;
export const SKYLINE_WIN_MS = 3_800;
export const SKYLINE_LOSS_MS = { clock: 3_200, lives: 3_900 } as const;

/** Joe's rule for a game with no finish line (24 Dec 2026): won at 150 or more, which is 30 floors here. */
export const skylineOutcome = (s: Readonly<SkylineState>): RoundOutcome => scoreOutcome(Math.min(SKY15.floors, s.placed) * SKY15.points, s.missed ? "lives" : "clock");
export const skylineFinishMs = (s: Readonly<SkylineState>): number => {
  const o = skylineOutcome(s);
  return o.result === "win" ? SKYLINE_WIN_MS : SKYLINE_LOSS_MS[o.cause as keyof typeof SKYLINE_LOSS_MS];
};

/** skylineRev 15, whole: play, then the finish from the frame the run ends on. */
export function drawSkyline15(ctx: Ctx, s: SkylineState, size: CanvasSize, saved = false): void {
  if (!skylineEnded(s)) return drawSkyline15Play(ctx, s, size);
  // A saved run can be drawn just once. Hold the last frame without touching the stage's clock.
  if (saved) return drawSkylineFinish(ctx, s, size, { outcome: skylineOutcome(s), p: 1, t: skylineFinishMs(s) / 1000, still: false }, true);
  const end = actionEndNow("skyline", `${s.gusts?.[0] ?? 0}:${s.endedTick ?? s.tick}:${s.placed}`, skylineOutcome(s), skylineFinishMs(s));
  if (end) drawSkylineFinish(ctx, s, size, end);
}

export function drawSkylineFinish(ctx: Ctx, s: SkylineState, size: CanvasSize, end: ActionEnd, saved = false): void {
  const from = saved ? undefined : sk15Memory(ctx);
  const up = from?.up ?? s.placed;
  const t = end.still ? 99 : end.t;
  sk15Stage(ctx, size, (c, f) => {
    if (end.outcome.result === "win") win(c, s, f, up, from?.trolley, from?.sock ?? 0.22, t, ctx);
    else loss(c, s, f, up, from?.sock ?? 0.22, t, end.outcome.cause === "lives", ctx);
  });
}

function win(ctx: Ctx, s: SkylineState, f: Sk15Frame, up: number, trolley: number | undefined, sock: number, t: number, home: Ctx): void {
  // The camera finishes its climb with the last floor.
  const cam = sk15Cam(f, mix(up, s.placed, ramp(0.2, 0.9, t)));
  const landed = !s.missed && s.placed >= SKY15.floors;
  const FALL = landed ? 0.34 : 0;
  const top = s.blocks[s.placed]!;
  const mid = (top.x + top.w / 2) / P;
  const roof = cam.ground - (s.placed + 1) * SK15_FLOOR;
  const all = ramp(2.0, 2.7, t);
  sk15Backdrop(ctx, f, sk15BackOf(s, cam, s.placed), 0.8 * all, home);
  if (all > 0) pinkNight(ctx, f, mid, roof, all);
  const moon = sk15Moon(sk15BackOf(s, cam, s.placed));
  actionGlow(ctx, moon.x, moon.y, moon.r * 1.4, "#fffaf0", all, 1.5);
  actionGlow(ctx, moon.x, moon.y, moon.r * 3.4, "#b9a8ff", 0.75 * all, 2);
  const hook = landed ? mid : mix(trolley ?? mid, mid, ramp(0, 0.8, t));
  sk15Cone(ctx, hook, cam.jib + 22, cam.roof - cam.jib + 22, 1 + 0.35 * all);
  sk15Street(ctx, f, cam, 0);
  // The light starts at the pavement (or the foot of the picture) and runs up to the roof.
  const lowest = Math.max(0, (cam.ground - f.H) / SK15_FLOOR - 1);
  const run = ramp(FALL + 0.25, FALL + 1.75, t);
  const head = mix(lowest - 2, s.placed + 2.5, run);
  const age = t - FALL;
  const sway = age > 0 && age < 1 ? 1.7 * Math.exp(-5.5 * age) * Math.sin(age * 17) : 0;
  sk15Tower(ctx, s, f, cam, {
    fall: age < 0 ? cam.hang * (1 - (t / FALL) ** 2) : 0,
    sway,
    bright: (i) => (run <= 0 ? 0 : 0.34 * clamp01(head - i) + 0.72 * Math.exp(-(((i - head) / 1.5) ** 2)) * (1 - ramp(0.97, 1, run)) + 0.16 * all),
  });
  sk15Street(ctx, f, cam, 0, true);
  if (run > 0 && run < 1) {
    const y = cam.ground - (head + 0.5) * SK15_FLOOR;
    const b = s.blocks[Math.max(0, Math.min(s.placed, Math.round(head)))]!;
    actionGlow(ctx, (b.x + b.w / 2) / P, y, b.w / P * 0.8, "#ffd98a", 0.55 * Math.sin(Math.PI * clamp01(run)) + 0.12, 2);
  }
  if (landed && age >= 0) {
    const l = top.x / P;
    const r = (top.x + top.w) / P;
    const y = roof + SK15_FLOOR;
    const a = 1 - age / 0.7;
    if (a > 0) {
      actionGlow(ctx, mid, y, 120 + age * 90, "#ffd98a", 0.9 * a, 2);
      actionGlow(ctx, mid, y, 40, "#ffffff", a, 1.5);
    }
    sk15Sparks(ctx, l, y, age, 5, 12, 190);
    sk15Sparks(ctx, r, y, age, 6, 12, 190);
    for (const [d, e] of [[-1, l], [1, r]] as const) sk15Dust(ctx, e + d * (3 + age * 26), y - 2, 20 + age * 40, 0.42 * (1 - age / 0.8), 40 + d);
  }
  if (s.missed) fallenBeside(ctx, s, cam, t);
  // The empty hook goes back up to the jib.
  const lift = ramp(FALL + 0.05, FALL + 1.5, t);
  const bar = Math.min((top.w / P) * 0.62, 110);
  const hang = cam.roof - cam.hang - SK15_FLOOR - 37;
  const y = mix(hang, cam.jib + 62, lift);
  sk15Spreader(ctx, hook, cam.jib, hook, y, bar, 0.02 * Math.sin(t * 5) * (1 - ramp(1, 2.4, t)));
  slings(ctx, hook, y, bar, t);
  if (s.placed < SKY15.floors) sk15Next(ctx, s, cam.jib, 0);
  // Bounce the running window lights back onto the underside of the hook.
  const bounce = Math.sin(Math.PI * run);
  if (bounce > 0.01) {
    actionGlow(ctx, hook, y, 96, "#a5beff", 0.7 * bounce, 2);
    actionGlow(ctx, hook, y, 32, "#d9ecff", 0.8 * bounce, 2);
  }
  sk15Trolley(ctx, hook, cam.jib, 1 + all);
  if (all > 0) {
    actionGlow(ctx, hook, cam.jib + 24, 86, "#c9d4ff", 0.9 * all, 2);
    actionGlow(ctx, hook, cam.jib + 24, 30, "#ffffff", all, 1.5);
  }
  sk15Sock(ctx, SK15_SOCK_X, cam.jib - 8, Math.abs(sock) < 0.3 ? 0.4 : sock, t);
  sk15Jib(ctx, f, cam.jib, s.lives ?? 0);
  if (all > 0) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.5 * all;
    sk15Jib(ctx, f, cam.jib, 0);
    ctx.restore();
  }
  sk15Haze(ctx, f, cam);
}

/** The city takes the tower's light: the signed pink behind the roof, magenta down the towers either side. */
function pinkNight(ctx: Ctx, f: Sk15Frame, x: number, roof: number, a: number): void {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const g = ctx.createLinearGradient(0, roof - 150, 0, f.H);
  g.addColorStop(0, "rgba(120,36,92,0)");
  g.addColorStop(0.4, `rgba(120,36,84,${0.5 * a})`);
  g.addColorStop(1, `rgba(96,30,78,${0.34 * a})`);
  ctx.fillStyle = g;
  ctx.fillRect(f.left, roof - 150, f.W, f.H - roof + 150);
  ctx.restore();
  actionGlow(ctx, x, roof - 6, 180, "#f08ac8", 0.4 * a, 1.5);
  actionGlow(ctx, x, roof + 6, 96, "#ffc4e4", 0.22 * a, 1.5);
}

function slings(ctx: Ctx, x: number, y: number, bar: number, t: number, tilt = 0): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.strokeStyle = "rgba(222,218,240,.8)";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (const d of [-1, 1]) {
    ctx.moveTo(d * (bar / 2 - 2), 2);
    ctx.lineTo(d * (bar / 2 + 3 + Math.sin(t * 5 + d) * 2), 17);
  }
  ctx.stroke();
  ctx.restore();
}

/** Lives spent past the winning height: the last floor's fall beside the tower, out of the picture. */
function fallenBeside(ctx: Ctx, s: SkylineState, cam: Sk15Cam, t: number): void {
  if (t > 1.6 || s.lostX === undefined) return;
  const w = s.lostW! / P;
  const on = s.blocks[s.placed]!;
  const dir = s.lostX + s.lostW! / 2 > on.x + on.w / 2 ? 1 : -1;
  ctx.save();
  ctx.translate(s.lostX / P + w / 2 + dir * t * 50, cam.roof - cam.hang - SK15_FLOOR / 2 + 700 * t * t);
  ctx.rotate(dir * t * 1.6);
  sk15Floor(ctx, s.placed + 1, -w / 2, -SK15_FLOOR / 2, w, clamp01(1 - t * 2));
  sk15Folded(ctx, skylinePlanAt(s, s.placed), -w / 2, -SK15_FLOOR / 2, w);
  ctx.restore();
}

/** The camera that has the whole tower and the street in it. */
function farCam(f: Sk15Frame, placed: number): Sk15Cam {
  const tall = (placed + 1) * SK15_FLOOR;
  const z = Math.min(0.74, (f.H - 59 - 104) / tall);
  const ground = f.H - 59;
  const roof = ground - tall * z;
  return { z, ground, roof, jib: Math.max(19, roof - 110 * z), hang: 60, eye: Math.max(roof - 40, 160), back: 1 };
}

function loss(ctx: Ctx, s: SkylineState, f: Sk15Frame, up: number, sock: number, t: number, lives: boolean, home: Ctx): void {
  const near = sk15Cam(f, up);
  const far = farCam(f, s.placed);
  // The signed strip opens on the whole tower: the camera is back before the floor is a storey down.
  const q = ramp(0, 0.42, t);
  const z = Math.exp(mix(0, Math.log(far.z), q));
  const top = mix(near.roof, far.roof, q);
  const cam: Sk15Cam = {
    z,
    roof: top,
    ground: top + (s.placed + 1) * SK15_FLOOR * z - (near.ground - (up + 1) * SK15_FLOOR - near.roof) * (1 - q),
    jib: mix(near.jib, far.jib, q),
    hang: mix(near.hang, far.hang, q),
    eye: mix(near.eye, far.eye, q),
    back: q,
  };
  const at = (x: number) => SK15_W / 2 + (x - SK15_W / 2) * cam.z;
  sk15Backdrop(ctx, f, sk15BackOf(s, cam, s.placed), 0, home);
  const mast = actionImage("skyline/mast");
  if (q > 0) {
    // The crane's mast stands behind the street, right of the tower.
    const mx = at(435);
    const w = 32 * cam.z;
    const step = 104.3 * cam.z;
    ctx.save();
    ctx.globalAlpha = ramp(0, 0.4, q);
    if (mast) for (let y = cam.jib; y < cam.ground - 40 * cam.z; y += step) ctx.drawImage(mast, mx - w / 2, y, w, step + 0.4);
    else {
      ctx.fillStyle = "#c98612";
      ctx.fillRect(mx - w / 2, cam.jib, w, cam.ground - cam.jib);
    }
    ctx.fillStyle = "#e79a1c";
    ctx.fillRect(mx - 14 * cam.z, cam.jib + 4 * cam.z, 28 * cam.z, 34 * cam.z);
    ctx.fillStyle = "#35406a";
    ctx.fillRect(mx - 10 * cam.z, cam.jib + 12 * cam.z, 14 * cam.z, 12 * cam.z);
    ctx.restore();
  }
  sk15Street(ctx, f, cam, ramp(0.05, 0.6, q));
  // The crane, at the camera's own size about the jib's middle.
  const x = s.x / P;
  const w = s.w / P;
  const out = lives ? ramp(0.45, 1.1, t) : ramp(0.25, 0.75, t);
  const flick = !lives && t < 0.75 ? (Math.sin(t * 60) > -0.2 ? 1 : 0.25) : 1;
  const light = (1 - out) * flick;
  const gone = (s.lostX ?? s.x) / P + (s.lostW ?? s.w) / P / 2;
  const tx = lives ? gone : x + w / 2;
  ctx.save();
  ctx.translate(SK15_W / 2, cam.jib);
  ctx.scale(cam.z, cam.z);
  ctx.translate(-SK15_W / 2, -cam.jib);
  sk15Cone(ctx, tx, cam.jib + 22, (cam.roof - cam.jib) / cam.z + 22, light);
  const wide: Sk15Frame = { ...f, left: SK15_W / 2 - f.W / cam.z / 2 - 2, W: f.W / cam.z + 4 };
  if (lives) {
    const swing = 0.3 * Math.exp(-t * 0.5) * Math.cos(t * 4.4);
    const hookY = cam.jib + mix(near.roof - near.hang - 73 - near.jib, 118, q);
    const bar = Math.min((s.lostW ?? s.w) / P * 0.62, 110);
    sk15Spreader(ctx, tx, cam.jib, tx + swing * 34, hookY, bar, -0.24 + swing * 0.5);
    slings(ctx, tx + swing * 34, hookY, bar, t, -0.24 + swing * 0.5);
  } else {
    const foot = cam.jib + mix(near.roof - near.hang - near.jib, 98, q);
    sk15Hanging(ctx, s, s.placed + 1, skylinePlanAt(s, s.placed), x, w, foot, tx, cam.jib, cam.jib - 100, mix(1, 0.35, out));
  }
  sk15Trolley(ctx, tx, cam.jib, light);
  sk15Sock(ctx, SK15_SOCK_X, cam.jib - 8, sock, t);
  sk15Jib(ctx, wide, cam.jib, lives && t < 0.5 ? ([1, 0.2, 0.9, 0.1, 0.6, 0][Math.floor(t * 12)] ?? 0) : (s.lives ?? 0));
  if (q < 1) {
    ctx.globalAlpha = 1 - q;
    sk15Next(ctx, s, cam.jib, 0);
  }
  ctx.restore();
  // The city goes dark behind it; the tower keeps its light.
  const dim = ramp(lives ? 1.6 : 0.6, lives ? 2.9 : 1.9, t);
  if (dim > 0) {
    ctx.fillStyle = `rgba(12,6,20,${0.72 * dim})`;
    ctx.fillRect(f.left, 0, f.W, f.H);
    const base = s.blocks[Math.floor(s.placed / 2)]!;
    const cx = at((base.x + base.w / 2) / P);
    const r = (base.w / P) * cam.z * 0.5 + 62;
    for (let y = cam.roof + 20; y < cam.ground; y += r * 0.6) actionGlow(ctx, cx, y, r, "#6a49c8", 0.34 * dim, 2);
  }
  sk15Tower(ctx, s, f, cam, { bright: () => 0.12 * dim });
  sk15Street(ctx, f, cam, ramp(0.05, 0.6, q), true);
  if (dim > 0) {
    // The street in front is part of the dark city too.
    ctx.fillStyle = `rgba(12,6,20,${0.5 * dim})`;
    ctx.fillRect(f.left, cam.ground, f.W, f.H - cam.ground);
  }
  if (lives && s.lostX !== undefined) falling(ctx, s, cam, near, t, at);
  sk15Haze(ctx, f, cam);
}

/** The floor that missed: off the hook, down the side, onto the street, where it stays. */
function falling(ctx: Ctx, s: SkylineState, cam: Sk15Cam, near: Sk15Cam, t: number, at: (x: number) => number): void {
  const w = s.lostW! / P;
  const on = s.blocks[s.placed]!;
  const dir = s.lostX! + s.lostW! / 2 > on.x + on.w / 2 ? 1 : -1;
  const edge = (dir > 0 ? on.x + on.w : on.x) / P;
  const tall = (s.placed + 1) * SK15_FLOOR;
  // Heights over the pavement, in the tower's own px.
  const start = tall + cam.hang + SK15_FLOOR / 2;
  const TIP = 0.42;
  // It hangs a moment, slips, and is most of two seconds on the way down.
  const WAIT = 0.3;
  const rest = 26;
  const T = Math.max(1.1, Math.min(2.15, Math.sqrt((2 * start) / 560)));
  const k = clamp01((t - WAIT) / T);
  const down = t - WAIT - T;
  let h = mix(start, rest, k * k);
  // It clears the lower, wider floors and the shop fronts, and comes to rest beside the tower.
  let foot = edge;
  for (const b of s.blocks) foot = dir > 0 ? Math.max(foot, (b.x + b.w) / P) : Math.min(foot, b.x / P);
  const from = s.lostX! / P + w / 2;
  const lies = dir > 0 ? Math.max(from, foot + w * 0.5 + 34) : Math.min(from, foot - w * 0.5 - 34);
  const x = mix(from, lies, ramp(0.1, 0.8, k)) + dir * Math.sin(k * Math.PI) * 16;
  const end = 5.75 * dir;
  let rot = dir * 0.36 * ramp(WAIT - 0.1, WAIT + TIP, t) + (end - dir * 0.36) * Math.pow(clamp01((k - 0.2) / 0.8), 1.25);
  if (down > 0) {
    const hop = Math.max(0, Math.sin(clamp01(down / 0.32) * Math.PI)) * 16;
    h += hop;
    rot = end + dir * 0.05 * Math.sin(clamp01(down / 0.32) * Math.PI);
  }
  const px = at(x);
  const py = cam.ground - h * cam.z + 12 * cam.z * k;
  const hit = cam.ground - 2 + 12 * cam.z;
  const seed = s.placed * 3 + 11;
  if (down > 0) for (let i = 0; i < 3; i++) sk15Dust(ctx, px + (i - 1) * 44 * cam.z, hit - 14 - down * 12 * (1 + i * 0.4), (84 + down * 44) * cam.z + 14, 0.5 * ramp(0, 0.25, down) * (1 - 0.45 * ramp(0.5, 2, down)), seed + i, "#b48d86");
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(cam.z, cam.z);
  ctx.rotate(rot);
  sk15Floor(ctx, s.placed + 1, -w / 2, -SK15_FLOOR / 2, w, down > 0 ? 0.3 * (1 - ramp(0, 0.8, down)) + 0.12 : mix(1, 0.75, k));
  sk15Folded(ctx, skylinePlanAt(s, s.placed), -w / 2, -SK15_FLOOR / 2, w);
  ctx.restore();
  // Where it clips the roof's edge on its way past, if it is near enough to.
  const gap = Math.abs((dir > 0 ? s.lostX! / P : s.lostX! / P + w) - edge);
  const clip = Math.sqrt((cam.hang - 10) / (start - rest)) * T + WAIT;
  // Too far out to touch it, the burst is where the slings let go.
  const from0 = gap < 34 ? clip : WAIT;
  if (t > from0) {
    const a = t - from0;
    const bx = gap < 34 ? at(edge) + dir * 6 : px;
    const by = gap < 34 ? cam.roof + 4 : cam.ground - start * cam.z;
    actionGlow(ctx, bx, by, 96, "#ff9a78", 0.95 * (1 - a / 0.55), 2);
    actionGlow(ctx, bx, by, 30, "#fff1d8", 0.9 * (1 - a / 0.25), 2);
    sk15Sparks(ctx, bx, by, a, seed, 30, 250, "#fff0d0", 0.2);
    sk15Sparks(ctx, bx, by, a * 0.8, seed + 5, 12, 170, "#ff9a4a", 0.1);
  }
  if (down > 0) {
    actionGlow(ctx, px, hit, 90 * cam.z + 64, "#ffb27a", 0.95 * (1 - down / 0.7), 2);
    actionGlow(ctx, px, hit, 46, "#fff1d8", 0.9 * (1 - down / 0.3), 2);
    sk15Sparks(ctx, px, hit, down, seed + 1, 32, 320, "#ffe2b0", 0.75);
    sk15Sparks(ctx, px, hit, down * 0.8, seed + 2, 14, 220, "#ff9a4a", 0.6);
    sk15Dust(ctx, px + dir * 12, hit - 10, (60 + down * 30) * cam.z + 12, 0.42 * ramp(0, 0.2, down) * (1 - 0.4 * ramp(0.6, 2, down)), seed + 9, "#c9a59a");
    // Bits of it on the road.
    for (let i = 0; i < 5; i++) {
      const v = 70 + actionHash(seed, i) * 90;
      const q = Math.min(down, 0.45);
      const bx = px + (actionHash(seed, i + 9) - 0.5) * 2 * v * q * cam.z;
      const by = hit - Math.max(0, v * 1.6 * q - 420 * q * q) * cam.z;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(actionHash(seed, i + 20) * 3 + q * 5);
      ctx.fillStyle = i % 2 ? "#a9afc9" : "#d9641c";
      ctx.fillRect(-4 * cam.z, -1.6 * cam.z, 8 * cam.z, 3.2 * cam.z);
      ctx.restore();
    }
  }
}

