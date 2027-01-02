import { slowPaint } from "./slowFrames";
/**
 * Top Bins freekickRev 10's flat view (looks build, December 2026; display only): the signed night stadium for a phone
 * without the 3D view, and for reduced motion. The people, the ball and the stand are pictures of the 3D view's own
 * (public/3d/freekick/flat.webp, scripts/shots/flat-cuts/freekick.ts), put where the sim has them through the same camera.
 *
 * Bounds rule: a wall man's picture is 1.85 m from sole to crown at his depth, lifted by the sim's own jump; the keeper's
 * picture is turned and sized so his middle and his gloves lie on the sim's (fk10KeeperJoints); the ball is the sim's
 * radius at its depth. The pitch, the goal and the stand are painted once a kick and kept.
 */
import { FK8_AIM, FK8_BALL_R, FK8_GOAL_H, FK8_GOAL_HALF_W, FK8_KICKS, FK8_OUT_GOAL, FK8_OUT_SAVED, FK8_OUT_WALL, FK8_OVER, FK8_SETTLE, FK8_SETUP, fk8Hoop, fk8KickOf, fk8StrikePoint, type Fk8State } from "./freekickV8";
import { FK8_W, fk8Camera, fk8Px, fk8PxPerMetre, fk8RingShare, fk8View } from "./freekickV8.view";
import { FK10_HERO_SIZE, fk10HeroAt, fk10KeeperJoints, fk10Trace } from "./freekickV10.pose";
import { FK10_KEEPER_Z } from "./freekickV10";
import { fk10BallPlace, type Fk8End } from "./freekickV8.end";
import { FREEKICK_FLAT as CUT, FREEKICK_FLAT_URL, FREEKICK_KEEPER_AT } from "./freekickFlat.data";
import { drawCut, flatSheet, type FlatCut } from "./flatSheet";
import type { CameraMatrices } from "@/lib/three/projection";
import type { Fk8Pose } from "./freekickV8.renderer";

export interface Flat10 {
  pose: Fk8Pose;
  men: { x: number; z: number }[];
  end: Fk8End | null;
  nowMs: number;
  /** The kick lamps' row down from the top. */
  lampY: number;
  /** Ground shapes, the wind's pennants and the lamps, as the code-drawn view has them. */
  ground: (ctx: CanvasRenderingContext2D, x0: number, z0: number, x1: number, z1: number, fill: string) => void;
  line: (ctx: CanvasRenderingContext2D, pts: [number, number][], width: number) => void;
  pennants: () => void;
  lamps: (dim: number) => void;
}

const ease = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const rnd = (seed: number) => () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) >>> 8) / 0xffffff;
const flatImage = (): HTMLCanvasElement | null => flatSheet(FREEKICK_FLAT_URL);
/** Asks for the pictures ahead of the first kick. */
export const loadFreekickFlat = (): void => void flatImage();

/* ------------------------------------------------------------------ the scene, painted once a kick */

const STAND_Z = -4000;
let grain: HTMLCanvasElement | null = null;
/** Mown grass close to: soft streaks, light and dark, that tile. */
function grainOf(): HTMLCanvasElement {
  if (grain) return grain;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!, r = rnd(7);
  for (let i = 0; i < 2600; i++) {
    // Soft clumps, wider than they are deep.
    const w = 3 + r() * 13, x = r() * 256, y = r() * 256, dark = r() < 0.5, a = 0.03 + r() * 0.07;
    g.fillStyle = dark ? `rgba(8,40,24,${a.toFixed(3)})` : `rgba(190,255,150,${(a * 0.7).toFixed(3)})`;
    for (const q of [x, x - 256, x + 256]) {
      g.beginPath();
      g.ellipse(q, y, w, 1.5 + w * 0.28, 0, 0, Math.PI * 2);
      g.fill();
    }
  }
  return (grain = c);
}

function paintScene(g: CanvasRenderingContext2D, img: HTMLCanvasElement, s: Fk8State, cam: CameraMatrices, f: Flat10, up: boolean): void {
  const h = fk8View.h, P = (x: number, y: number, z: number) => fk8Px(cam, x, y, z);
  /* The night, the floodlights on their masts, the roof. */
  const lip = f.lampY + 24;
  const sky = g.createLinearGradient(0, 0, 0, lip);
  sky.addColorStop(0, "#0A1330"); // design-lint-ignore: game art (night sky)
  sky.addColorStop(1, "#24386E"); // design-lint-ignore: game art (night sky)
  g.fillStyle = sky;
  g.fillRect(0, 0, FK8_W, lip);
  g.fillStyle = "#070D22"; // design-lint-ignore: game art (the stand's back wall)
  g.fillRect(0, lip, FK8_W, h);
  /* The stand, on its own line across the back of the pitch as this camera sees it. */
  const a = P(-9000, 0, STAND_Z), b = P(9000, 0, STAND_Z), mid = P(0, 0, STAND_Z);
  const m = fk8PxPerMetre(cam, 0, 500, STAND_Z);
  const cut = up ? CUT.feet : CUT.stand;
  const k = m / cut[6];
  g.save();
  g.beginPath();
  g.rect(0, lip, FK8_W, h - lip);
  g.clip();
  g.transform(1, (b.y - a.y) / (b.x - a.x), 0, 1, 0, 0);
  const y0 = mid.y - ((b.y - a.y) / (b.x - a.x)) * mid.x;
  const top = y0 - cut[5] * k, wide = cut[2] * k;
  // A tall slot shows more of the crowd than the picture holds: its upper rows again behind it, half a row along.
  if (top > lip - 6) g.drawImage(img, cut[0], cut[1], cut[2], cut[3] * 0.5, mid.x - cut[4] * k - 40 * k, top - cut[3] * 0.42 * k, wide, cut[3] * 0.5 * k);
  g.drawImage(img, cut[0], cut[1], cut[2], cut[3], mid.x - cut[4] * k, top, wide, cut[3] * k);
  g.restore();
  const deep = g.createLinearGradient(0, lip, 0, lip + 46);
  deep.addColorStop(0, "rgba(4,8,24,0.62)");
  deep.addColorStop(1, "rgba(4,8,24,0)");
  g.fillStyle = deep;
  g.fillRect(0, lip, FK8_W, 46);

  /* The pitch: mown bands, the floodlights' pools, the grain and, near the camera, its blades. */
  const foot = P(0, 0, STAND_Z - 300).y + 1;
  g.save();
  g.beginPath();
  g.rect(0, foot, FK8_W, h - foot);
  g.clip();
  g.fillStyle = "#4C9A53"; // design-lint-ignore: game art (grass)
  g.fillRect(0, foot, FK8_W, h - foot);
  for (let z = -8000, i = 0; z < 60000; z += 4000, i++) if (i % 2) f.ground(g, -60000, z, 60000, z + 4000, "#33704D"); // design-lint-ignore: game art (grass)
  const tile = grainOf();
  for (let y = Math.ceil(foot); y < h; y += 2) {
    const t = (y - foot) / (h - foot), w = 110 + 560 * t, row = Math.floor((300 * Math.log1p(t * 7)) % 254), off = w * 0.5 * t + 40;
    for (let x = -off; x < FK8_W; x += w) g.drawImage(tile, 0, row, 256, 2, x, y, w, 2);
  }
  g.globalCompositeOperation = "soft-light";
  for (const [x, y, r, o] of [[0.2, 0.3, 0.7, 0.5], [0.85, 0.42, 0.6, 0.42], [0.6, 0.62, 0.5, 0.3]] as const) {
    const cx = x * FK8_W, cy = foot + y * (h - foot), q = g.createRadialGradient(0, 0, 4, 0, 0, r * FK8_W);
    q.addColorStop(0, `rgba(230,255,220,${o})`);
    q.addColorStop(1, "rgba(230,255,220,0)");
    g.save();
    g.translate(cx, cy);
    g.scale(1, 0.32);
    g.fillStyle = q;
    g.fillRect(-FK8_W, -FK8_W, FK8_W * 2, FK8_W * 2);
    g.restore();
  }
  g.globalCompositeOperation = "source-over";
  const near = g.createLinearGradient(0, foot + (h - foot) * 0.5, 0, h);
  near.addColorStop(0, "rgba(6,36,28,0)");
  near.addColorStop(1, "rgba(6,36,28,0.42)");
  g.fillStyle = near;
  g.fillRect(0, foot, FK8_W, h - foot);
  const r = rnd(31);
  for (let i = 0; i < 1100; i++) {
    const t = Math.sqrt(r()), y = foot + (h - foot) * (0.5 + 0.5 * t), x = r() * FK8_W, l = 0.8 + 3.2 * t * t * r();
    g.strokeStyle = r() < 0.55 ? `rgba(170,236,130,${(0.1 + 0.26 * t).toFixed(2)})` : `rgba(8,52,30,${(0.1 + 0.3 * t).toFixed(2)})`;
    g.lineWidth = 0.7;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (r() - 0.5) * l, y - l);
    g.stroke();
  }
  g.restore();
  f.line(g, [[-40000, 0], [40000, 0]], 1.6);
  f.line(g, [[-9160, 0], [-9160, 5500], [9160, 5500], [9160, 0]], 1.7);
  f.line(g, [[-20160, 0], [-20160, 16500], [20160, 16500], [20160, 0]], 2);
  const arc: [number, number][] = [];
  for (let q = -53; q <= 53; q += 4) arc.push([Math.sin((q * Math.PI) / 180) * 9150, 11000 + Math.cos((q * Math.PI) / 180) * 9150]);
  f.line(g, arc.filter(([, z]) => z >= 16500), 2.6);

  /* The goal: the net's back, sides and roof, then the frame. */
  const W = FK8_GOAL_HALF_W + 60, H = FK8_GOAL_H + 60, B = -2200, R = -1300;
  g.strokeStyle = "rgba(226,236,250,0.34)";
  g.lineWidth = 0.55;
  g.beginPath();
  const mesh = (nx: number, ny: number, at: (u: number, v: number) => { x: number; y: number }) => {
    // A six-sided mesh: short uprights, joined by slants.
    for (let j = 0; j < ny; j++)
      for (let i = 0; i <= nx; i++) {
        const o = j % 2 ? 0.5 : 0, u = Math.min(1, (i + o) / nx), p0 = at(u, j / ny), p1 = at(u, (j + 0.55) / ny);
        g.moveTo(p0.x, p0.y);
        g.lineTo(p1.x, p1.y);
        for (const d of [-0.5, 0.5]) {
          const v = (i + o + d) / nx;
          if (v < 0 || v > 1) continue;
          const p2 = at(v, (j + 1) / ny);
          g.moveTo(p1.x, p1.y);
          g.lineTo(p2.x, p2.y);
        }
      }
  };
  mesh(38, 14, (u, v) => P(-W + 2 * W * u, H * v, B + (R - B) * v));
  mesh(38, 5, (u, v) => P(-W + 2 * W * u, H, R * (1 - v)));
  for (const sd of [-1, 1]) mesh(8, 14, (u, v) => P(sd * W, H * v, (B + (R - B) * v) * u));
  g.stroke();
  const ppm = fk8PxPerMetre(cam, 0, 1200, 0), l0 = P(-W, 0, 0), l1 = P(-W, H, 0), r1 = P(W, H, 0), r0 = P(W, 0, 0);
  g.lineJoin = "round";
  for (const [c, w, dx, dy] of [["#8E9DBE", 1, 0, 0], ["#F4F7FC", 0.66, -0.12, -0.12]] as const) { // design-lint-ignore: game art (posts)
    const q = Math.max(2.4, 0.12 * ppm);
    g.strokeStyle = c;
    g.lineWidth = q * w;
    g.beginPath();
    g.moveTo(l0.x + dx * q, l0.y);
    g.lineTo(l1.x + dx * q, l1.y + dy * q);
    g.lineTo(r1.x + dx * q, r1.y + dy * q);
    g.lineTo(r0.x + dx * q, r0.y);
    g.stroke();
  }
}

const kept: Record<string, { key: string; c: HTMLCanvasElement }> = {};
function scene(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, s: Fk8State, cam: CameraMatrices, f: Flat10, up: boolean): HTMLCanvasElement {
  const p = fk8StrikePoint(s), h = fk8View.h, scale = Math.max(1, Math.min(2.5, Math.abs(ctx.getTransform().a) || 1)), key = `${p.x}:${p.z}:${h.toFixed(1)}:${scale.toFixed(2)}`;
  const hit = (kept[up ? "up" : "sat"] ??= { key: "", c: document.createElement("canvas") });
  if (hit.key !== key) {
    hit.key = key;
    hit.c.width = Math.ceil(FK8_W * scale);
    hit.c.height = Math.ceil(h * scale);
    const g = hit.c.getContext("2d")!;
    g.scale(scale, scale);
    g.imageSmoothingQuality = "high";
    paintScene(g, img, s, cam, f, up);
  }
  return hit.c;
}

/** The floodlights over the roof: each bank as bright as it is let be. */
function floodlights(ctx: CanvasRenderingContext2D, lip: number, power: (bank: number) => number): void {
  const y1 = lip - 2, rows = Math.min(4, Math.ceil(y1 / 17));
  for (const [bank, cx] of [52, 338].entries()) {
    const p = Math.max(0, power(bank));
    ctx.fillStyle = "#0B1226"; // design-lint-ignore: game art (the floodlights' frames)
    ctx.fillRect(cx - 55, y1 - rows * 17 - 3, 110, rows * 17 + 3);
    ctx.globalAlpha = Math.min(1, 0.12 + 0.88 * p);
    ctx.fillStyle = "#F6F9FF"; // design-lint-ignore: game art (the floodlights)
    ctx.beginPath();
    for (let j = 0; j < rows; j++) for (let i = 0; i < 6; i++) ctx.roundRect(cx - 50 + i * 17, y1 - 15 - j * 17, 14, 14, 7);
    ctx.fill();
    ctx.globalAlpha = 1;
    const g = ctx.createRadialGradient(cx, y1 - rows * 4, 6, cx, y1 - rows * 4, 130);
    g.addColorStop(0, `rgba(200,220,255,${Math.min(0.75, 0.42 * p).toFixed(3)})`);
    g.addColorStop(1, "rgba(200,220,255,0)");
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = g;
    ctx.fillRect(cx - 130, 0, 260, y1 + 130);
    ctx.globalCompositeOperation = "source-over";
  }
}

/* ------------------------------------------------------------------ the people */

function shadow(ctx: CanvasRenderingContext2D, cam: CameraMatrices, x: number, z: number, w: number, a: number): void {
  const c = fk8Px(cam, x, 0, z), m = fk8PxPerMetre(cam, x, 0, z);
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.scale(1, 0.26);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w * m);
  g.addColorStop(0, `rgba(2,22,16,${a})`);
  g.addColorStop(0.55, `rgba(2,22,16,${(a * 0.6).toFixed(3)})`);
  g.addColorStop(1, "rgba(2,22,16,0)");
  ctx.fillStyle = g;
  ctx.fillRect(-w * m, -w * m, 2 * w * m, 2 * w * m);
  ctx.restore();
}

const DIVES = Object.entries(FREEKICK_KEEPER_AT).filter(([n]) => n !== "kready" && n !== "kland") as [keyof typeof FREEKICK_KEEPER_AT, readonly number[]][];
/** Which picture of the keeper, and how it is laid so its middle and gloves fall on the sim's (m). */
export function fk10KeeperCut(s: Readonly<Fk8State>): { cut: FlatCut; x: number; y: number; from: readonly [number, number]; size: number; turn: number; flip: boolean } {
  const j = fk10KeeperJoints(s), px = j.pelvis[0], py = j.pelvis[1];
  const hx = (j.haL[0] + j.haR[0]) / 2 - px, hy = (j.haL[1] + j.haR[1]) / 2 - py;
  const R = FREEKICK_KEEPER_AT.kready, still = { cut: CUT.kready as FlatCut, x: px, y: py, from: [R[0], R[1]] as readonly [number, number], size: 1 as number, turn: 0 as number, flip: false as boolean };
  if (!s.fly || Math.hypot(hx, hy - (R[3] - R[1])) < 0.12) return still;
  let best = still, low = Infinity;
  for (const [n, a] of DIVES)
    for (const flip of [false, true]) {
      const ax = (a[2]! - a[0]!) * (flip ? -1 : 1), ay = a[3]! - a[1]!;
      const size = Math.hypot(hx, hy) / Math.hypot(ax, ay);
      let turn = Math.atan2(ay, ax) - Math.atan2(hy, hx);
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      const cost = Math.abs(turn) + 2.2 * Math.abs(Math.log(size));
      if (cost < low) (low = cost), (best = { cut: CUT[n], x: px, y: py, from: [a[0]!, a[1]!], size, turn, flip });
    }
  return best;
}

function drawKeeper(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, cam: CameraMatrices, s: Fk8State, hold: number): void {
  const j = fk10KeeperJoints(s), z = FK10_KEEPER_Z, m = fk8PxPerMetre(cam, 0, 900, z), x = j.pelvis[0];
  shadow(ctx, cam, x * 1000, z, 0.75, 0.55);
  if (hold > 0.5) {
    // Down on the grass with it in both hands, his head the way he went.
    const c = fk8Px(cam, x * 1000, 0, 450);
    drawCut(ctx, img, CUT.kclaim, c.x, c.y, fk8PxPerMetre(cam, 0, 900, 450), 0, (Math.abs(j.head[0] - x) > 0.3 ? j.head[0] - x : x) < 0);
    return;
  }
  const f = s.fly, done = (s.phase === FK8_SETTLE || s.phase === FK8_OVER) && f?.outT ? (s.phase === FK8_OVER ? 99 : f.t - f.outT) : -1;
  if (done > 22) {
    const lying = Math.abs(j.head[0] - j.pelvis[0]) > 0.3, c = fk8Px(cam, x * 1000, 0, z);
    const at = FREEKICK_KEEPER_AT[lying ? "kland" : "kready"], flip = lying && j.head[0] < j.pelvis[0];
    if (lying || s.outs[Math.min(s.k, FK8_KICKS - 1)] !== FK8_OUT_SAVED) return drawCut(ctx, img, lying ? CUT.kland : CUT.kready, c.x - (flip ? -at[0] : at[0]) * m, c.y, m, 0, flip);
  }
  const p = fk10KeeperCut(s), c = fk8Px(cam, p.x * 1000, p.y * 1000, z), k = p.cut as readonly [number, number, number, number, number, number, number];
  // Turned and sized about his middle, which is what lies on the sim's.
  drawCut(ctx, img, [k[0], k[1], k[2], k[3], k[4] + p.from[0] * k[6], k[5] - p.from[1] * k[6], k[6]], c.x, c.y, m * p.size, p.turn, p.flip);
}

function heroCut(s: Fk8State, end: Fk8End | null): FlatCut {
  const goal = s.outs[Math.min(s.k, FK8_KICKS - 1)] === FK8_OUT_GOAL;
  if (end && (end.still || end.p > 0.1)) return end.win ? CUT.arms : CUT.heads;
  if (s.fly) {
    if (s.phase === FK8_OVER || (s.phase === FK8_SETTLE && s.tick - s.phaseTick > (goal ? 8 : 18))) return goal ? CUT.arms : CUT.heads;
    const t = s.tick - s.kickTick;
    return t < 4 ? CUT.hit : t < 17 ? CUT.follow : CUT.watch;
  }
  const run = (s.runAt ?? -1) >= 0 && s.phase !== FK8_SETUP ? s.tick - s.runAt! : -1;
  return run < 0 ? CUT.ready : run < 3 ? CUT.run1 : run < 7 ? CUT.run2 : CUT.back;
}

const WALL = [CUT.wall0, CUT.wall1, CUT.wall2, CUT.wall3, CUT.wall4];
const JUMP = [CUT.jump0, CUT.jump1, CUT.jump2, CUT.jump3, CUT.jump4];
const RUN = [CUT.run3, CUT.run4, CUT.run5, CUT.run6];

/** The world under the 2D layer, drawn from the pictures; false until they have arrived (then the code figures are drawn). */
export function drawFreekick10Flat(ctx: CanvasRenderingContext2D, s: Fk8State, f: Flat10): boolean {
  const img = flatImage();
  if (!img || typeof document === "undefined") return false;
  const cam = fk8Camera(s), kick = fk8KickOf(s), { pose, end } = f, h = fk8View.h;
  const sec = end?.still ? 0 : f.nowMs / 1000, kk = Math.min(s.k, FK8_KICKS - 1), out = s.outs[kk] ?? -1;
  const settled = s.phase === FK8_SETTLE || s.phase === FK8_OVER, scored = settled && out === FK8_OUT_GOAL;
  const win = end?.win ? ease(end.p * 4) : 0, dim = end && !end.win ? ease(end.p * 2.2) : 0, dark = !!end && !end.win && end.cause === "clock";
  ctx.imageSmoothingQuality = slowPaint(ctx) ? "low" : "high";
  ctx.drawImage(scene(ctx, img, s, cam, f, false), 0, 0, FK8_W, h);
  const feet = Math.max(win, scored && !end ? ease((s.tick - s.phaseTick) / 14) : 0);
  if (feet > 0) {
    ctx.globalAlpha = feet;
    ctx.drawImage(scene(ctx, img, s, cam, f, true), 0, 0, FK8_W, h);
    ctx.globalAlpha = 1;
  }
  floodlights(ctx, f.lampY - 22, (bank) => (dark ? 1 - 0.95 * ease((end!.p * 1.5 - 0.3 * bank) * 5) : 1 + 0.9 * win - 0.72 * dim));
  if (win > 0) {
    // A mast's beam each, crossed over the ground at the flash's height and swinging back out as it settles (the signed clip).
    const t = end!.p * 3.3, flash = ease(t / 0.75) * (1 - 0.62 * ease((t - 1.05) / 1.1)), swing = ease((t - 0.7) / 1.6);
    ctx.globalCompositeOperation = "lighter";
    for (const [x, far] of [[52, 300 - 130 * swing], [338, 90 + 130 * swing]] as const) {
      const y1 = h * 0.72, g = ctx.createLinearGradient(0, 0, 0, y1);
      g.addColorStop(0, `rgba(219,231,255,${(0.2 * flash).toFixed(3)})`);
      g.addColorStop(1, "rgba(219,231,255,0)");
      ctx.fillStyle = g;
      // Three widths laid over each other: a soft edge.
      for (const w of [1, 0.72, 0.42]) {
        ctx.beginPath();
        ctx.moveTo(x - 14 * w, 0);
        ctx.lineTo(x + 14 * w, 0);
        ctx.lineTo(far + 80 * w, y1);
        ctx.lineTo(far - 80 * w, y1);
        ctx.fill();
      }
    }
    ctx.globalCompositeOperation = "source-over";
  }
  f.pennants();
  /* The two targets. */
  const hoop = fk8Hoop(kick), topBin = scored && ((s.flags[kk] ?? 0) & 1) === 1, went = Math.sign(s.at[kk * 2] ?? 1) || 1, idle = s.phase === FK8_AIM || !settled ? 1 : 0.55;
  for (const sd of [-1, 1]) {
    if (!kick.both && Math.sign(hoop.x) !== sd) continue;
    const c = fk8Px(cam, sd * Math.abs(hoop.x), hoop.y, 0), r = (hoop.r / 1000) * fk8PxPerMetre(cam, sd * Math.abs(hoop.x), hoop.y, 0), hit = topBin && went === sd;
    ctx.fillStyle = `rgba(255,200,72,${hit ? 0.5 : (0.15 * idle).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(255,200,72,${hit ? 1 : 0.8 * idle})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r + 0.75, 0, Math.PI * 2);
    ctx.stroke();
  }
  /* The ball: the sim's, then what the net, the grass or the keeper does with it. */
  const hold = end && !end.win && end.cause === "save" && out === FK8_OUT_SAVED ? ease((end.p - 0.18) / 0.3) : 0;
  const keep = fk10KeeperJoints(s), lies = (Math.abs(keep.head[0] - keep.pelvis[0]) > 0.3 ? keep.head[0] - keep.pelvis[0] : keep.pelvis[0]) < 0 ? -1 : 1;
  const claim = hold > 0 ? { x: keep.pelvis[0] + lies * 0.78, y: 0.16, z: 0.81, k: hold } : null;
  const ball = fk10BallPlace(s, end, { x: pose.ball.x / 1000, y: pose.ball.y / 1000, z: pose.ball.z / 1000 }, FK8_BALL_R / 1000, claim);
  const drawBall = () => {
    const c = fk8Px(cam, ball.x * 1000, ball.y * 1000, ball.z * 1000), m = fk8PxPerMetre(cam, ball.x * 1000, ball.y * 1000, ball.z * 1000);
    const up = Math.min(1, (ball.y - 0.11) / 2.4);
    if (!claim) shadow(ctx, cam, ball.x * 1000, ball.z * 1000, 0.17 + 0.12 * up, 0.75 - 0.5 * up);
    drawCut(ctx, img, CUT.ball, c.x, c.y, Math.max(m, 2.4 / 0.11), ball.turn);
  };
  const far = !!s.fly && s.fly.past === 1 && s.fly.out !== FK8_OUT_WALL && ball.z < 2;
  drawKeeper(ctx, img, cam, s, hold);
  if (far) drawBall();
  /* The wall, far man first, up as the sim lifts it. */
  const jump = pose.lift > 60 ? JUMP : WALL;
  for (const w of f.men.map((q, i) => ({ ...q, i, depth: fk8Px(cam, q.x, 0, q.z).depth })).sort((p, q) => q.depth - p.depth)) {
    shadow(ctx, cam, w.x, w.z, 0.5 + pose.lift / 3000, 0.6 - pose.lift / 2000);
    const at = fk8Px(cam, w.x, pose.lift, w.z);
    drawCut(ctx, img, jump[w.i % 5]!, at.x, at.y, fk8PxPerMetre(cam, w.x, pose.lift + 900, w.z));
  }
  /* The short pass: the ring closing on where he meets it, and the man who runs at it. */
  const sp = fk8StrikePoint(s), share = s.mode === 1 && !end ? fk8RingShare(s) : null;
  if (share !== null) {
    const c = fk8Px(cam, sp.x, 0, sp.z), m = fk8PxPerMetre(cam, sp.x, 0, sp.z), r = (0.45 + 2.2 * share) * m;
    ctx.strokeStyle = "#FFC83D"; // design-lint-ignore: game art (the pass's ring)
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, r, r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (pose.defender) {
    const d = pose.defender, c = fk8Px(cam, d.x, 0, d.z);
    shadow(ctx, cam, d.x, d.z, 0.5, 0.55);
    drawCut(ctx, img, RUN[Math.floor(((s.tick / 60) * 11) / (Math.PI / 2)) % 4]!, c.x, c.y, fk8PxPerMetre(cam, d.x, 900, d.z), 0, sp.x < d.x);
  }
  /* The ball's wake, then the ball, then the number 10 nearest. */
  const way = s.fly && !end ? fk10Trace(s).slice(-22) : [];
  if (way.length > 1) {
    const fade = s.phase === FK8_SETTLE ? Math.max(0, 1 - (s.tick - s.phaseTick) / 26) : 1;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#FFFFFF"; // design-lint-ignore: game art (the ball's wake)
    for (let i = 1; i < way.length; i++) {
      const a = fk8Px(cam, way[i - 1]!.x, way[i - 1]!.y, way[i - 1]!.z), b = fk8Px(cam, way[i]!.x, way[i]!.y, way[i]!.z), t = i / way.length;
      ctx.globalAlpha = 0.7 * fade * t;
      ctx.lineWidth = Math.max(1, 0.15 * t * fk8PxPerMetre(cam, way[i]!.x, way[i]!.y, way[i]!.z));
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.lineCap = "butt";
  }
  /* The light on it all: the last spotlight stays on the ball when time runs out. */
  const shade = () => {
    if (win > 0) {
      const g = ctx.createRadialGradient(FK8_W / 2, 0, 20, FK8_W / 2, 0, h * 0.8);
      g.addColorStop(0, `rgba(214,230,255,${(0.2 * win).toFixed(3)})`);
      g.addColorStop(1, "rgba(214,230,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, FK8_W, h);
    } else if (dim > 0) {
      if (dark) {
        const c = fk8Px(cam, ball.x * 1000, 110, ball.z * 1000);
        const g = ctx.createRadialGradient(c.x, c.y / 0.42, 18, c.x, c.y / 0.42, 330);
        g.addColorStop(0, "rgba(3,6,18,0)");
        g.addColorStop(0.42, `rgba(3,6,18,${(0.08 * dim).toFixed(3)})`);
        g.addColorStop(1, `rgba(3,6,18,${(0.72 * dim).toFixed(3)})`);
        ctx.save();
        ctx.scale(1, 0.42);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, FK8_W, h / 0.42);
        ctx.restore();
      } else {
        ctx.fillStyle = `rgba(3,6,18,${(0.5 * dim).toFixed(3)})`;
        ctx.fillRect(0, 0, FK8_W, h);
      }
    }
  };
  if (!far && !(end && !end.win && ball.z > 2)) drawBall();
  const at = fk10HeroAt(s), hx = at.x * 1000, hz = at.z * 1000, hc = fk8Px(cam, hx, 0, hz), hm = fk8PxPerMetre(cam, hx, 900, hz) * FK10_HERO_SIZE;
  shadow(ctx, cam, hx, hz, 0.62, 0.6);
  drawCut(ctx, img, heroCut(s, end), hc.x, hc.y - (end?.win && !end.still ? 0.1 * Math.abs(Math.sin(sec * 7)) * win * hm : 0), hm);
  shade();
  // Back at the kicker's feet, or waiting on its spot, the ball keeps its light.
  if (end && !end.win && ball.z > 2 && !far) drawBall();
  f.lamps(dim);
  return true;
}
