/**
 * Puck Rush's signed look (the December 2026 looks build; puckRev 3, today's stamp; display only). The air-hockey table of
 * the signed mock-up (branch claude/sports-mockups-a, round-2/puckrush) in its neon hall: cobalt glass with its air holes,
 * mint rails, the magenta goal under a hood of lamps, the robot keeper, the red puck and the gold stick. The mock-up's own
 * Blender model, seen by the game's own cameras (puckrushView.ts) and rendered to pieces by scripts/looks-art/sports-a/.
 *
 * Everything that is hit is the sim's size and place: the stick, the puck, the keeper, the pillars, the bar and the goal's
 * mouth. A lamp lights for each goal, as many as the level asks for. The stick's black ring lights with its speed; a puck that
 * has come back into play glows. There are no words, numbers or aim guide. Older stamps keep puckrush.renderer.ts.
 */
import { prTarget } from "./puckrush";
import { cutSince } from "./demoFeed";
import { puckrushSetback } from "@/lib/roundEnd/setbacks";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import type { CameraMatrices } from "@/lib/three/projection";
import type { CanvasSize } from "./engine";
import { clamp01, kitDraw, lightAt, mix, ramp, shadeAt, smooth, spareCanvas, type KitPiece } from "./lookKit.renderer";
import { countWord, placeWord, lookFinishNow, type LookFinish } from "./lookFinish";
import {
  PR3_TRIAL, PR_HL, PR_HW, PR_KY, PR_LIVE, PR_OUT_GOAL, PR_OUT_SAVE, PR_PILLAR_R, PR_PR, PR_SERVE, PR_U, prBarX, prCanShoot, prDealOf, prMouth, PUCKRUSH_REV_STICK, type PrState,
} from "./puckrush";
import { PUCKRUSH_KIT } from "./puckrushLook.data";
import { prAt, prBarClock, prCamera, prCamSpec, prPuckLift, prScaleAt, type PrCam, type PrCamSpec } from "./puckrushView";
import { sportsSprite } from "./sportsSprites";

type Ctx = CanvasRenderingContext2D;
type Pt = { x: number; y: number };
type Img = CanvasImageSource | null;
const KIT = PUCKRUSH_KIT as unknown as Record<string, KitPiece>;
const tu = (v: number) => v / PR_U;

/** public/sports/puckrush/: the pictures the play screen draws, and the reveal's whole table. */
export const PUCKRUSH_LOOK_ART = ["table", "kit"] as const;
export const PUCKRUSH_REVEAL_ART = ["whole", "kit"] as const;
/** Today's stamp wears the signed look; every older one keeps its own. */
export const plSignedLook = (s: { rev?: number }) => (s.rev ?? 0) >= PUCKRUSH_REV_STICK;

/**
 * A live match on this table (src/lib/live/games/puckrush): no keeper, but the other player's stick, a goal at each end, and
 * the hood's lamps five a player. A Practice state has none of it, and is drawn as it always was.
 */
export interface PlMatch {
  /** The other player's stick (table units, this end at the bottom), and whether they have gone quiet. */
  x: number;
  y: number;
  away: boolean;
  /** Each player's goals, the near end's first, and how many win. */
  goals: readonly [number, number];
  of: number;
  /** The goal just scored: the near player’s (it lights the far end) or the other’s, and how much of its light is left, 1 to 0. */
  goal: { near: boolean; k: number } | null;
  /** The last strike was the far stick's. */
  struck: "near" | "far";
  /** Seen from the rival's end (a replay turned round): the near stick is the red one. */
  flip: boolean;
}
export type PlState = PrState & { match?: PlMatch | undefined };
export const plMatch = (s: PrState): PlMatch | null => (s as PlState).match ?? null;
/** How the hood's lamp `i` burns in a match: whose it is (0 this phone's own, 1 the rival's) and how bright. */
export function plMatchLamp(m: PlMatch, i: number): { who: 0 | 1; glow: number } {
  const near = i < m.of;
  const n = near ? i : 2 * m.of - 1 - i;
  const lit = n < m.goals[near ? 0 : 1];
  const fresh = m.goal && m.goal.near === near && n === m.goals[near ? 0 : 1] - 1 ? m.goal.k : 0;
  return { who: near === m.flip ? 1 : 0, glow: lit ? 0.3 + 0.65 * fresh : 0 };
}
/** A goal's light on the glass, at the end it went in. */
const matchGlow = (m: PlMatch) => m.goal && { x: 0, y: m.goal.near ? 1.55 : -1.55, r: 1.15, rgb: m.goal.near !== m.flip ? ([255, 190, 60] as const) : ([255, 84, 40] as const), a: 0.85 * m.goal.k };

const R = { puck: tu(PR_PR), stick: tu(PR3_TRIAL.stickR), pillar: tu(PR_PILLAR_R) };
const HW = tu(PR_HW);
const HL = tu(PR_HL);
const KY = tu(PR_KY);
/** The hood's face and the lamps' height on it, and the gap between two lamps (table units), as modelled. */
const HOOD = { y: 1.98, z: 0.44, gap: 0.216, wide: 2.16 };
/** The rails' light tube. */
const TUBE = 0.078;

/* ------------------------------------------------------------------ the pieces, seen from where they are */

/** The camera the pieces were rendered through. */
const CUT = prCamera(390, 792, "stick");
const CUT_EYE = prCamSpec(390, 792, "stick").loc;
/** Where on the table each picture of a piece was taken (table units), and the height it hangs from. */
const TAKEN: Readonly<Record<string, readonly number[]>> = {
  puck: [-1.65, -1.2, -0.7, -0.1, 0.6, 1.5],
  dish: [-1.65, -1.3, -0.95, -0.6, -0.23],
};
const seenFrom = (eye: readonly [number, number, number], y: number) => Math.atan2(eye[2], y - eye[1]);

/** The two pictures of a piece nearest to how it is seen now, and how far from the first to the second. */
function views(kind: "puck" | "dish", spec: PrCamSpec, ty: number): { a: number; b: number; t: number } {
  const e = seenFrom(spec.loc, ty);
  const at = TAKEN[kind]!.map((y) => seenFrom(CUT_EYE, y));
  let i = 0;
  while (i < at.length - 2 && e < at[i + 1]!) i++;
  return { a: i, b: i + 1, t: clamp01((at[i]! - e) / (at[i]! - at[i + 1]!)) };
}

/** How a table point's surroundings land on the screen: px across a unit right, and across a unit up the table. */
function lay(cam: CameraMatrices, x: number, y: number, h: number): { at: Pt; r: Pt; u: Pt } {
  const d = 0.05;
  const [a, b, p, q] = [prAt(cam, x - d, y, h), prAt(cam, x + d, y, h), prAt(cam, x, y - d, h), prAt(cam, x, y + d, h)];
  return { at: prAt(cam, x, y, h), r: { x: (b.x - a.x) / (2 * d), y: (b.y - a.y) / (2 * d) }, u: { x: (q.x - p.x) / (2 * d), y: (q.y - p.y) / (2 * d) } };
}

/** A flat round piece: its picture, taken at (0, y0), laid at (x, y) `lift` up, turned with the table under it. `k` sizes it. */
function flat(ctx: Ctx, img: CanvasImageSource, cam: CameraMatrices, name: string, y0: number, x: number, y: number, h: number, lift = 0, alpha = 1, k = 1): void {
  if (alpha <= 0.004) return;
  const from = lay(CUT, 0, y0, h);
  const to = lay(cam, x, y, h + lift);
  // the picture's across is `from.r` and its up is `from.u`, both upright at x = 0
  const [a, b] = [(to.r.x / from.r.x) * k, (to.r.y / from.r.x) * k];
  const [c, d] = [(to.u.x / from.u.y) * k, (to.u.y / from.u.y) * k];
  const base = prAt(CUT, 0, y0, 0);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.transform(a, b, c, d, to.at.x, to.at.y);
  kitDraw(ctx, img, KIT[name]!, base.x - from.at.x, base.y - from.at.y, 1);
  ctx.restore();
}

/** How far down a standing piece goes so the front of its round foot (radius r) meets the glass, seen from higher or lower than in its picture. */
const footDrop = (sc: PlScene, x: number, y: number, r: number, y0: number) => prScaleAt(sc.cam, x, y) * r * (Math.sin(seenFrom(sc.spec.loc, y)) - Math.sin(seenFrom(CUT_EYE, y0)));

/** A standing piece on (x, y), its picture taken at (x0, y0); it leans as an upright thing there does, plus `lean` px at `h`. */
function stand(ctx: Ctx, img: CanvasImageSource, cam: CameraMatrices, name: string, x0: number, y0: number, x: number, y: number, h0: number, h: number, k = 1, lean: Pt = { x: 0, y: 0 }, flip = false, alpha = 1): void {
  if (alpha <= 0.004) return;
  const s = (prScaleAt(cam, x, y, h0) / prScaleAt(CUT, x0, y0, h0)) * k;
  const [p0, p1] = [prAt(CUT, x0, y0, h0), prAt(CUT, x0, y0, h)];
  const [q0, q1] = [prAt(cam, x, y, h0), prAt(cam, x, y, h)];
  const tall = p1.y - p0.y;
  const base = prAt(CUT, x0, y0, 0);
  const side = flip ? -1 : 1;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(q0.x, q0.y);
  // upright things lean from the middle of the picture out: a turn, so what is round stays round
  ctx.rotate(Math.atan2(q1.x - q0.x + lean.x, q0.y - q1.y) - side * Math.atan2(p1.x - p0.x, p0.y - p1.y));
  ctx.scale(side * s, (Math.hypot(q1.x - q0.x, q1.y - q0.y + lean.y) / Math.abs(tall)));
  kitDraw(ctx, img, KIT[name]!, base.x - p0.x, base.y - p0.y, 1);
  ctx.restore();
}

/* ------------------------------------------------------------------ the sim's shapes, for the picture and the check */

export interface PlScene {
  cam: CameraMatrices;
  spec: PrCamSpec;
  w: number;
  h: number;
  reveal: boolean;
}
export function plScene(size: CanvasSize, reveal = false): PlScene {
  const which: PrCam = reveal ? "reveal" : "stick";
  return { cam: prCamera(size.width, size.height, which), spec: prCamSpec(size.width, size.height, which), w: size.width, h: size.height, reveal };
}

/* ------------------------------------------------------------------ the table's picture */

/** The two pictures of the table: css size, the camera's distance in px and its tilt (radians below level). */
const PLATES = {
  table: { w: 440, h: 832, f: (55 / 36) * 390, tilt: Math.atan2(2.2, 2.28) },
  whole: { w: 400, h: 640, f: (42 / 36) * 390, tilt: Math.atan2(3.6, 2.8) },
} as const;
interface Laid {
  key: string;
  img: CanvasImageSource;
  c: HTMLCanvasElement | null;
}
const laid = new Map<string, Laid>();

/** The table's picture for this camera: the same eye at another tilt or lens, so each of its rows lands whole on one row. */
function layPlate(ctx: Ctx, img: CanvasImageSource, sc: PlScene, name: keyof typeof PLATES): void {
  const pl = PLATES[name];
  const iw = (img as HTMLImageElement).naturalWidth || (img as HTMLCanvasElement).width;
  const px = iw / pl.w;
  const f = (sc.spec.lens / 36) * sc.w;
  const tilt = Math.atan2(sc.spec.loc[2] - sc.spec.at[2], sc.spec.at[1] - sc.spec.loc[1]);
  if (Math.abs(tilt - pl.tilt) < 1e-4) {
    const k = f / pl.f;
    ctx.drawImage(img, sc.w / 2 - (pl.w / 2) * k, sc.h / 2 - (pl.h / 2) * k, pl.w * k, pl.h * k);
    return;
  }
  const rows = (g: Ctx) => {
    const step = 2;
    for (let y = 0; y < sc.h; y += step) {
      const to = (v: number) => {
        const a = Math.atan((sc.h / 2 - v) / f) - tilt + pl.tilt;
        return { y: pl.h / 2 - pl.f * Math.tan(a), k: pl.f / Math.cos(a) / Math.hypot(f, sc.h / 2 - v) };
      };
      const [p, q, m] = [to(y), to(y + step), to(y + step / 2)];
      if (q.y <= 0 || p.y >= pl.h) continue;
      g.drawImage(img, (pl.w / 2 - (sc.w / 2) * m.k) * px, p.y * px, sc.w * m.k * px, (q.y - p.y) * px, 0, y, sc.w, step + 0.6);
    }
  };
  const dpr = Math.min(3, Math.max(1, ctx.getTransform?.().a || 1));
  const key = `${name}:${sc.w}x${sc.h}@${dpr}`;
  let had = laid.get(key);
  if (!had || had.img !== img) {
    const c = spareCanvas(Math.ceil(sc.w * dpr), Math.ceil(sc.h * dpr));
    const g = c?.getContext("2d");
    if (c && g) {
      g.scale(dpr, dpr);
      rows(g as Ctx);
    }
    if (laid.size > 3) laid.clear();
    laid.set(key, (had = { key, img, c: g ? c : null }));
  }
  if (had.c) ctx.drawImage(had.c, 0, 0, sc.w, sc.h);
  else rows(ctx);
}

const path = (ctx: Ctx, pts: readonly Pt[]) => {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
};

function drawTable(ctx: Ctx, sc: PlScene, s: PrState): void {
  ctx.fillStyle = "#03030c";
  ctx.fillRect(0, 0, sc.w, sc.h);
  const name = sc.reveal ? "whole" : "table";
  const img = sportsSprite("puckrush", name);
  if (img) layPlate(ctx, img, sc, name);
  else {
    // before the picture is here: the table, its goal and its lines in their own colours
    const quad = (c: string, x: number, y0: number, y1: number) => {
      ctx.fillStyle = c;
      path(ctx, [prAt(sc.cam, -x, y0), prAt(sc.cam, x, y0), prAt(sc.cam, x, y1), prAt(sc.cam, -x, y1)]);
      ctx.fill();
    };
    quad("#0d1240", HW + 0.2, -HL - 0.2, HL + 0.2);
    quad("#1452e0", HW, -HL, HL);
    quad("#c02a86", tu(prMouth(prDealOf(s).rules)), HL, HL + 0.2);
    ctx.strokeStyle = "#5dffa6";
    ctx.lineWidth = 1.5;
    path(ctx, [prAt(sc.cam, -HW, 0), prAt(sc.cam, HW, 0)]);
    ctx.stroke();
  }
  if (!sc.reveal) {
    // the table's own front goes back into the dark of the hall
    const y0 = prAt(sc.cam, 0, -HL - 0.02, TUBE).y;
    if (y0 < sc.h) {
      const g = ctx.createLinearGradient(0, y0, 0, Math.max(sc.h, y0 + 1));
      g.addColorStop(0, "rgba(4,5,24,0.3)");
      g.addColorStop(0.5, "rgba(4,5,24,0.66)");
      g.addColorStop(1, "rgba(3,4,16,0.9)");
      ctx.fillStyle = g;
      ctx.fillRect(0, y0, sc.w, sc.h - y0);
    }
  }
}

/** How bright the hood's lamp `i` burns: 0 unlit; a new one flares, and the win runs along them all. */
export function plLampGlow(s: PrState, fin: PlFinish | null, i: number): number {
  if (i >= s.goals) return 0;
  const since = s.out === PR_OUT_GOAL ? s.tick - s.outTick + (fin ? (fin.t * 60) / 1000 : 0) : 999;
  const flare = i === s.goals - 1 && since < 40 ? 0.5 * (1 - since / 40) : 0;
  return 0.24 + flare + (fin?.win ? 0.4 * Math.max(0, Math.sin(fin.t / 130 - i * 0.7)) * (1 - ramp(fin.t, 2100, 2900)) + 0.1 : 0);
}

/** The hood's lamps: one for each goal the level asks for, lit as they go in. */
function drawLamps(ctx: Ctx, img: Img, sc: PlScene, s: PrState, fin: PlFinish | null): void {
  if (!img) return;
  const match = plMatch(s);
  const n = match ? 2 * match.of : prDealOf(s).rules.target;
  const gap = Math.min(HOOD.gap, HOOD.wide / n);
  const k = Math.min(1, (gap / HOOD.gap) * 1.04);
  const px = prScaleAt(sc.cam, 0, HOOD.y, HOOD.z);
  const s0 = px / prScaleAt(CUT, 0, HOOD.y, HOOD.z);
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * gap;
    const p = prAt(sc.cam, x, HOOD.y, HOOD.z);
    const lamp = match && plMatchLamp(match, i);
    const glow = lamp ? lamp.glow : plLampGlow(s, fin, i);
    const red = lamp?.who === 1;
    kitDraw(ctx, glow > 0 && red ? dyed(img, "red") : img, KIT[glow > 0 ? "lamp1" : "lamp0"]!, p.x, p.y, s0 * k);
    if (glow <= 0) continue;
    lightAt(ctx, p.x, p.y, 0.22 * px, red ? "255,58,24" : "255,132,20", glow);
    // and in the table's shine
    const m = prAt(sc.cam, x, HOOD.y, -HOOD.z);
    lightAt(ctx, m.x, m.y, 0.075 * px, "255,130,190", 0.42);
  }
}

/** The neon at a rail lights where the puck has just struck it, and the light runs away along it. */
function railLight(ctx: Ctx, sc: PlScene, hit: Hit, age: number): void {
  if (age < 0 || age > 22) return;
  const k = 1 - age / 22;
  const p = prAt(sc.cam, hit.x, hit.y, TUBE);
  const px = prScaleAt(sc.cam, hit.x, hit.y, TUBE);
  const reach = 0.12 + age * 0.045;
  const along = (d: number) => (hit.side ? prAt(sc.cam, hit.x, Math.max(-HL, Math.min(HL, hit.y + d)), TUBE) : prAt(sc.cam, Math.max(-HW, Math.min(HW, hit.x + d)), hit.y, TUBE));
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  for (const [w, a] of [[0.1, 0.16], [0.05, 0.34], [0.018, 0.95]] as const) {
    ctx.strokeStyle = `rgba(214,255,232,${a * k * hit.hard})`;
    ctx.lineWidth = w * px;
    path(ctx, [-1, -0.5, 0, 0.5, 1].map((d) => along(d * reach)));
    ctx.stroke();
  }
  ctx.restore();
  lightAt(ctx, p.x, p.y, 0.34 * px, "234,255,239", 0.95 * k * k * hit.hard);
}

/** The streak a moving puck leaves on the glass: pale on the way up, warm once it has come back. */
function streak(ctx: Ctx, sc: PlScene, trail: readonly Step[], x: number, y: number): void {
  const pts = [...trail, { t: 0, x, y, back: trail.at(-1)?.back ?? false }];
  if (pts.length < 3) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    if (d < 0.004) continue;
    const [nx, ny] = [-(b.y - a.y) / d, (b.x - a.x) / d];
    const w = (j: number) => R.puck * 0.92 * (j / (pts.length - 1));
    const q = (p: Step, v: number) => prAt(sc.cam, p.x + nx * v, p.y + ny * v, 0.004);
    ctx.fillStyle = `rgba(${b.back ? "255,190,110" : "150,210,255"},${0.5 * (i / pts.length) ** 1.5})`;
    path(ctx, [q(a, -w(i - 1)), q(b, -w(i)), q(b, w(i)), q(a, w(i - 1))]);
    ctx.fill();
  }
  ctx.restore();
}

/** Set while one piece is painted by itself (the bounds check): no shade or light round it. */
let bare = false;
/** A soft shade on the glass under a round thing. */
function shade(ctx: Ctx, sc: PlScene, x: number, y: number, r: number, alpha: number): void {
  if (bare) return;
  const p = prAt(sc.cam, x, y - r * 0.12);
  const rx = prScaleAt(sc.cam, x, y) * r;
  shadeAt(ctx, p.x, p.y, rx, rx * Math.sin(seenFrom(sc.spec.loc, y)), alpha, "2,6,40");
}
/** A pool of light on the glass. */
function pool(ctx: Ctx, sc: PlScene, x: number, y: number, r: number, rgb: string, alpha: number): void {
  if (bare) return;
  const p = prAt(sc.cam, x, y);
  const rx = prScaleAt(sc.cam, x, y) * r;
  lightAt(ctx, p.x, p.y, rx, rgb, alpha, rx * Math.sin(seenFrom(sc.spec.loc, y)));
}

/* ------------------------------------------------------------------ the pieces */

function drawPuck(ctx: Ctx, img: Img, sc: PlScene, x: number, y: number, lift: number, hot: number): void {
  if (hot > 0) {
    pool(ctx, sc, x, y, 0.27, "255,150,70", 0.75 * hot);
    pool(ctx, sc, x, y, 0.17, "255,226,170", 0.6 * hot);
  }
  shade(ctx, sc, x, y, R.puck * (1.45 + lift), (0.72 - lift * 0.8) * (1 - hot * 0.7));
  if (!img) {
    const p = prAt(sc.cam, x, y, lift);
    ctx.fillStyle = "#e3122e";
    ctx.beginPath();
    const rx = prScaleAt(sc.cam, x, y, lift) * R.puck;
    ctx.ellipse(p.x, p.y, rx, rx * Math.sin(seenFrom(sc.spec.loc, y)), 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const v = views("puck", sc.spec, y);
  const i = v.t < 0.5 ? v.a : v.b;
  flat(ctx, img, sc.cam, `puck${i}`, TAKEN["puck"]![i]!, x, y, 0.0145, lift);
  flat(ctx, img, sc.cam, `hot${i}`, TAKEN["puck"]![i]!, x, y, 0.0145, lift, hot);
}

/** The knob flexes on the strike: back against the way the puck goes, and settles (table x, y; at most 1 long). */
export function plKnobFlex(s: PrState): Pt {
  const age = s.tick - (s.hitTick ?? -999);
  if (s.ended || age < 0 || age >= 26 || s.hvx === undefined || plMatch(s)?.struck === "far") return { x: 0, y: 0 };
  const v0 = Math.hypot(s.hvx, s.hvy!) || 1;
  const k = clamp01((s.hitV ?? 0) / PR3_TRIAL.puckMax) * Math.exp(-age / 6) * Math.cos(age / 2.1);
  return { x: (-s.hvx / v0) * k, y: (-s.hvy! / v0) * k };
}

/** The pieces' picture in the rival's red, or in grey for one who has gone quiet: dyed once each. */
const dyes = new Map<string, { img: CanvasImageSource; c: HTMLCanvasElement | null }>();
function dyed(img: CanvasImageSource, dye: "red" | "grey"): CanvasImageSource {
  let had = dyes.get(dye);
  if (!had || had.img !== img) {
    const [w, h] = [(img as HTMLImageElement).naturalWidth || (img as HTMLCanvasElement).width, (img as HTMLImageElement).naturalHeight || (img as HTMLCanvasElement).height];
    const c = spareCanvas(w, h);
    const g = c?.getContext("2d") as Ctx | null | undefined;
    if (c && g) {
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = "saturation";
      g.fillStyle = "#808080";
      if (dye === "grey") g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "multiply";
      g.fillStyle = dye === "red" ? "#ff5a3c" : "#8a94b4";
      g.fillRect(0, 0, w, h);
      if (dye === "red") {
        g.globalCompositeOperation = "color";
        g.globalAlpha = 0.72;
        g.fillStyle = "#ff4a1c";
        g.fillRect(0, 0, w, h);
        g.globalAlpha = 1;
      }
      // Only where the picture was.
      g.globalCompositeOperation = "destination-in";
      g.drawImage(img, 0, 0);
    }
    dyes.set(dye, (had = { img, c: g ? c : null }));
  }
  return had.c ?? img;
}

/** The stick: its dish, the ring of light its speed fills, then the knob, which whips back as it meets the puck. `at`: the other player's, in a match. */
function drawStick(ctx: Ctx, kit: Img, sc: PlScene, s: PrState, power: number, at: Pt | null = null): void {
  const match = plMatch(s);
  const red = match !== null && (at === null) === match.flip;
  const gone = match !== null && at !== null && match.away;
  const img = kit && (gone ? dyed(kit, "grey") : red ? dyed(kit, "red") : kit);
  const { x, y } = at ?? { x: tu(s.mx ?? 0), y: tu(s.my ?? 0) };
  shade(ctx, sc, x, y, R.stick * 1.42, 0.78);
  if (!gone) pool(ctx, sc, x, y - R.stick * 1.12, R.stick * 0.6, red ? "255,90,50" : "255,170,70", 0.26);
  if (!img) {
    const p = prAt(sc.cam, x, y);
    const rx = prScaleAt(sc.cam, x, y) * R.stick;
    ctx.fillStyle = gone ? "#5a6480" : red ? "#e0481f" : "#c98f22";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rx, rx * Math.sin(seenFrom(sc.spec.loc, y)), 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const v = views("dish", sc.spec, y);
  const both = (draw: (i: number, alpha: number) => void) => {
    draw(v.a, 1);
    if (v.t > 0.02) draw(v.b, v.t);
  };
  both((i, a) => flat(ctx, img, sc.cam, `dish${i}`, TAKEN["dish"]![i]!, x, y, 0.021, 0, a));
  if (power > 0.03) {
    const px = prScaleAt(sc.cam, x, y, 0.04);
    const n = Math.max(2, Math.ceil(power * 40));
    const pts = Array.from({ length: n + 1 }, (_, i) => {
      const a = Math.PI / 2 - (i / n) * power * Math.PI * 2;
      return prAt(sc.cam, x + 0.85 * R.stick * Math.cos(a), y + 0.85 * R.stick * Math.sin(a), 0.0415);
    });
    ctx.save();
    ctx.lineCap = "butt";
    ctx.lineJoin = "round";
    ctx.globalCompositeOperation = "lighter";
    for (const [w, a] of [[0.045, 0.14], [0.026, 0.3]] as const) {
      ctx.strokeStyle = `rgba(93,255,166,${a})`;
      ctx.lineWidth = w * px;
      path(ctx, pts);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = "#eafff2";
    ctx.lineWidth = 0.0125 * px;
    path(ctx, pts);
    ctx.stroke();
    ctx.restore();
  }
  const flex = at ? { x: 0, y: 0 } : plKnobFlex(s);
  const bend = prScaleAt(sc.cam, x, y) * 0.05;
  const lean = { x: flex.x * bend, y: -flex.y * bend * 0.6 };
  both((i, a) => stand(ctx, img, sc.cam, `knob${i}`, 0, TAKEN["dish"]![i]!, x, y, 0.024, 0.14, 1, lean, false, a));
}

/** Where the keeper stands and how it leans: its own place in play; knocked aside once the last goal is in. */
export function plKeeper(s: PrState, fin: PlFinish | null): { x: number; y: number; tip: number; hop: number; rock: number } {
  const r = tu(prDealOf(s).rules.keeperR);
  let x = tu(s.kx);
  let y = KY;
  let tip = 0;
  let hop = 0;
  if (fin?.win) {
    // away from the puck: over against the rail, tipped on its edge
    const side = x >= tu(s.x) ? 1 : -1;
    const go = 1 - Math.exp(-Math.max(0, fin.t - 60) / 260);
    x = mix(x, side * (HW - r * 0.72), go);
    y = mix(KY, KY + 0.02, go);
    const b = clamp01((fin.t - 60) / 900);
    hop = Math.sin(b * Math.PI) * 0.11 + (fin.t > 960 ? 0.02 * Math.abs(Math.sin((fin.t - 960) / 110)) * Math.exp(-(fin.t - 960) / 200) : 0);
    tip = side * 0.6 * smooth(clamp01((fin.t - 60) / 620)) * (1 + 0.14 * Math.exp(-Math.max(0, fin.t - 700) / 220) * Math.sin(Math.max(0, fin.t - 700) / 70));
  }
  // a save: it rocks back off the puck it has just met
  const age = keeperSaved(s, fin);
  return { x, y, tip, hop, rock: age < 30 && !s.ended ? Math.exp(-age / 7) * Math.cos(age / 3) : 0 };
}
/** Ticks since the keeper's last save (999: none), the clock running on through the finish. */
const keeperSaved = (s: PrState, fin: PlFinish | null) => (s.out === PR_OUT_SAVE ? s.tick - s.outTick + (fin ? (fin.t * 60) / 1000 : 0) : 999);
/** ... and its light flares. */
function keeperFlare(ctx: Ctx, sc: PlScene, s: PrState, fin: PlFinish | null): void {
  const age = keeperSaved(s, fin);
  if (age >= 24) return;
  const { x, y } = plKeeper(s, fin);
  const p = prAt(sc.cam, x, y);
  lightAt(ctx, p.x, p.y, 0.3 * prScaleAt(sc.cam, x, y), "255,140,190", 0.8 * (1 - age / 24) ** 2);
}

function drawKeeper(ctx: Ctx, img: Img, sc: PlScene, s: PrState, turn: number, fin: PlFinish | null): void {
  const r = tu(prDealOf(s).rules.keeperR);
  const k = r / 0.15;
  const { x, y, tip, hop, rock } = plKeeper(s, fin);
  const p = prAt(sc.cam, x, y);
  const px = prScaleAt(sc.cam, x, y);
  shade(ctx, sc, x, y, r * 1.42, 0.62 * (1 - hop * 3));
  if (!img) {
    ctx.fillStyle = "#e4e8f8";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, px * r, px * r * Math.sin(seenFrom(sc.spec.loc, y)), 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.save();
  ctx.translate(0, footDrop(sc, x, y, r, KY));
  if (tip || hop) {
    ctx.translate(p.x, p.y - hop * px);
    ctx.rotate(tip);
    ctx.translate(-p.x, -p.y);
  }
  const lean = { x: Math.sign(tu(s.kx) - tu(s.x)) * 3 * rock, y: -1.5 * Math.abs(rock) };
  stand(ctx, img, sc.cam, Math.abs(turn) > 0.5 ? "keep1" : "keep0", 0, KY, x, y, 0, 0.18, k, lean, turn < 0);
  ctx.restore();
  keeperFlare(ctx, sc, s, fin);
}

function drawPillars(ctx: Ctx, img: Img, sc: PlScene, s: PrState, fin: PlFinish | null): void {
  for (const [px, py] of prDealOf(s).rules.pillars) {
    const [x, y] = [tu(px), tu(py)];
    const gold = fin?.win ? ramp(fin.t, 500, 1100) : 0;
    shade(ctx, sc, x, y, 0.13, 0.55);
    pool(ctx, sc, x, y, 0.24, "47,216,255", 0.6 * (1 - gold));
    pool(ctx, sc, x, y, 0.26, "255,185,58", 0.7 * gold);
    if (img) {
      const y0 = x ? 0.7 : 0.72;
      ctx.save();
      ctx.translate(0, footDrop(sc, x, y, R.pillar, y0));
      stand(ctx, img, sc.cam, x ? "pill1" : "pill0", x ? 0.46 : 0, y0, x, y, 0, 0.12, 0.95, undefined, x < 0);
      ctx.restore();
    } else {
      const p = prAt(sc.cam, x, y);
      ctx.fillStyle = "#35c8f8";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, prScaleAt(sc.cam, x, y) * R.pillar, prScaleAt(sc.cam, x, y) * R.pillar * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Which bar picture each half length has. */
const BARS = [0.22, 0.24, 0.28];
function drawBar(ctx: Ctx, img: Img, sc: PlScene, s: PrState): void {
  const deal = prDealOf(s);
  const bar = deal.rules.bar;
  if (!bar) return;
  const x = tu(prBarX(deal, prBarClock(s)));
  const y = tu(bar.y);
  const half = tu(bar.half);
  const c = prAt(sc.cam, x, y);
  const px = prScaleAt(sc.cam, x, y);
  if (!bare) {
    shadeAt(ctx, c.x, c.y + 0.02 * px, half * 1.25 * px, 0.1 * px, 0.6, "2,6,40");
    lightAt(ctx, c.x, prAt(sc.cam, x, y - 0.05).y, half * 1.3 * px, "47,216,255", 0.5, 0.1 * px);
  }
  const i = Math.max(0, BARS.findIndex((h) => Math.abs(h - half) < 0.005));
  if (img) kitDraw(ctx, img, KIT[`bar${i}`]!, c.x, c.y, (px / prScaleAt(CUT, 0, -0.05)) * (half / BARS[i]!), px / prScaleAt(CUT, 0, -0.05));
  else {
    ctx.fillStyle = "#151a4d";
    path(ctx, [prAt(sc.cam, x - half, y - 0.03), prAt(sc.cam, x + half, y - 0.03), prAt(sc.cam, x + half, y + 0.03, 0.077), prAt(sc.cam, x - half, y + 0.03, 0.077)]);
    ctx.fill();
  }
}

/* ------------------------------------------------------------------ what the picture remembers */

interface Step {
  t: number;
  x: number;
  y: number;
  back: boolean;
}
interface Hit {
  t: number;
  x: number;
  y: number;
  side: boolean;
  hard: number;
}
interface Memory {
  seed: number;
  last: { t: number; x: number; y: number; vx: number; vy: number } | null;
  trail: Step[];
  hits: Hit[];
  turn: number;
  power: number;
  hot: number;
  tick: number;
}
const memories = new WeakMap<object, Memory>();
const TRAIL = 11;

/** A puck back in your half after a shot, not yet struck again: it glows until the stick meets it. */
const returned = (s: PrState) => prCanShoot(s) && s.struck !== 1 && (s.hitTick ?? -1) > s.readyTick;

function remember(view: object, s: PrState): Memory {
  let m = memories.get(view);
  if (!m || cutSince(m) || m.seed !== s.seed || s.tick < m.tick) {
    m = { seed: s.seed, last: null, trail: [], hits: [], turn: 0, power: 0, hot: 0, tick: 0 };
    memories.set(view, m);
  }
  if (s.tick === m.tick) return m;
  const ticks = Math.min(20, s.tick - m.tick);
  m.tick = s.tick;
  const now = { t: s.tick, x: tu(s.x), y: tu(s.y), vx: tu(s.vx), vy: tu(s.vy) };
  const was = m.last;
  if (s.phase === PR_SERVE) m.trail = [];
  else if (was) {
    // off a rail since the last picture
    const lim = HW - R.puck;
    const reach = Math.max(0.03, Math.abs(now.vx) * (ticks + 1));
    if (was.vx * now.vx < 0 && Math.abs(now.x) > lim - reach && Math.sign(was.vx) === Math.sign(now.x) && Math.abs(was.vx) > 0.008) {
      const back = (lim - Math.abs(now.x)) / Math.max(0.001, Math.abs(now.vx));
      m.hits.push({ t: s.tick, x: Math.sign(now.x) * HW, y: now.y - now.vy * back, side: true, hard: clamp01(Math.abs(was.vx) / 0.04) });
    }
    if (was.vy * now.vy < 0 && Math.abs(was.vy) > 0.008) {
      const end = was.vy < 0 ? -HL : HL;
      // off the end rail itself, not the keeper or a pillar in front of it
      const rail = end < 0 || (Math.abs(now.x) > tu(prMouth(prDealOf(s).rules)) && !(s.out === PR_OUT_SAVE && s.tick - s.outTick <= ticks + 1));
      if (rail && Math.abs(end - now.y) < R.puck + Math.abs(now.vy) * (ticks + 1) + 0.03) m.hits.push({ t: s.tick, x: now.x, y: end, side: false, hard: clamp01(Math.abs(was.vy) / 0.04) });
    }
  }
  const moving = Math.hypot(now.vx, now.vy) > 0.006;
  if (s.phase !== PR_SERVE && moving) m.trail.push({ t: s.tick, x: now.x, y: now.y, back: now.vy < 0 });
  while (m.trail.length && m.trail[0]!.t < s.tick - TRAIL) m.trail.shift();
  while (m.hits.length && m.hits[0]!.t < s.tick - 24) m.hits.shift();
  m.last = now;
  const way = Math.abs(s.ktx - s.kx) > PR_U * 0.012 && s.phase === PR_LIVE ? s.kdir : 0;
  m.turn += (way - m.turn) * Math.min(1, 0.22 * ticks);
  const speed = clamp01(Math.hypot(s.m1x ?? 0, s.m1y ?? 0) / PR3_TRIAL.stickMax);
  m.power = Math.max(speed, m.power * 0.93 ** ticks);
  m.hot = clamp01(m.hot + (returned(s) ? 0.16 : -0.2) * ticks);
  return m;
}

/* ------------------------------------------------------------------ the finish */

/** The box's signed line from what the server stored: the goal that won it, or the goals in when the clock ran out. */
export function plResultLine(stored: Readonly<Record<string, unknown>>): string | null {
  const { goals, finished } = stored;
  if (finished === true) return placeWord(goals) && `${placeWord(goals)} goal past the keeper`;
  return countWord(goals) && `${countWord(goals)} ${goals === 1 ? "goal" : "goals"} at the buzzer`;
}

export const PL_FINISH_MS = { win: 3500, loss: 3000 } as const;
export type PlCause = "clock" | "save" | "conceded";
export const plWon = (s: Pick<PrState, "ended">) => s.ended === 1;

/**
 * The round's outcome: the goals the level asks for, or the clock, whose picture is what last set the player back (any shot
 * the keeper stopped: setbacks.ts). "conceded" is the live match's alone, where a puck can be scored against you.
 */
export const plOutcome = (s: Pick<PrState, "ended" | "saves">): RoundOutcome => (plWon(s) ? { result: "win" } : { result: "loss", cause: puckrushSetback(s) });
export type PlFinish = LookFinish<PlCause>;
export const plFinishNow = (s: PrState, view: object): PlFinish | null => lookFinishNow("puckrush", view, !!s.ended, () => plOutcome(s), PL_FINISH_MS);

/** Where the puck runs on to after the last tick, one place a sixtieth of a second (table units; the picture's alone). */
const glides = new WeakMap<object, Pt[]>();
export function plGlide(s: PrState): Pt[] {
  let out = glides.get(s);
  if (out) return out;
  out = [];
  let [x, y, vx, vy] = [tu(s.x), tu(s.y), tu(s.vx), tu(s.vy)];
  const rules = prDealOf(s).rules;
  const things: (readonly [number, number, number])[] = [...rules.pillars.map(([a, b]) => [tu(a), tu(b), R.pillar] as const), [tu(s.kx), KY, tu(rules.keeperR)], [tu(s.mx ?? 0), tu(s.my ?? 0), R.stick]];
  const bar = rules.bar;
  const bx = bar ? tu(prBarX(prDealOf(s), prBarClock(s))) : 0;
  for (let i = 0; i < 100; i++) {
    out.push({ x, y });
    x += vx;
    y += vy;
    const slow = 0.958;
    vx *= slow;
    vy *= slow;
    const lim = HW - R.puck;
    if (Math.abs(x) > lim) [x, vx] = [Math.sign(x) * (2 * lim - Math.abs(x)), -vx * 0.9];
    const end = HL - R.puck;
    if (Math.abs(y) > end) [y, vy] = [Math.sign(y) * (2 * end - Math.abs(y)), -vy * 0.9];
    for (const [ox, oy, r] of things) {
      const [dx, dy] = [x - ox, y - oy];
      const d = Math.hypot(dx, dy);
      if (d >= r + R.puck || d < 1e-6) continue;
      const [nx, ny] = [dx / d, dy / d];
      [x, y] = [ox + nx * (r + R.puck), oy + ny * (r + R.puck)];
      const into = vx * nx + vy * ny;
      if (into < 0) [vx, vy] = [vx - 1.7 * into * nx, vy - 1.7 * into * ny];
    }
    if (bar) {
      const [px, py] = [tu(bar.half) + R.puck - Math.abs(x - bx), 0.03 + R.puck - Math.abs(y - tu(bar.y))];
      if (px > 0 && py > 0) {
        if (py < px) [y, vy] = [y + Math.sign(y - tu(bar.y)) * py, -vy * 0.8];
        else [x, vx] = [x + Math.sign(x - bx) * px, -vx * 0.8];
      }
    }
  }
  glides.set(s, out);
  return out;
}
const glideAt = (g: Pt[], t: number): Pt => {
  const i = Math.min(g.length - 1, Math.max(0, (t / 1000) * 60));
  const [a, b] = [g[Math.floor(i)]!, g[Math.min(g.length - 1, Math.floor(i) + 1)]!];
  return { x: mix(a.x, b.x, i % 1), y: mix(a.y, b.y, i % 1) };
};

/** An arc of light on the glass about a table point. */
function arc(ctx: Ctx, sc: PlScene, x: number, y: number, r: number, rgb: string, alpha: number, w: number): void {
  if (alpha <= 0.004 || r <= 0) return;
  const pts: Pt[][] = [[]];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const [px, py] = [x + r * Math.cos(a), y + r * Math.sin(a)];
    if (Math.abs(px) > HW || Math.abs(py) > HL) {
      if (pts.at(-1)!.length) pts.push([]);
      continue;
    }
    pts.at(-1)!.push(prAt(sc.cam, px, py, 0.003));
  }
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const [k, a] of [[5, 0.14], [2.4, 0.3], [1, 0.85]] as const) {
    ctx.strokeStyle = `rgba(${rgb},${alpha * a})`;
    ctx.lineWidth = w * k;
    for (const run of pts) {
      if (run.length < 2) continue;
      path(ctx, run);
      ctx.stroke();
    }
  }
  ctx.restore();
}

const plWinPool = (t: number) => 0.36 * ramp(t, 160, 600) * (1 - 0.55 * ramp(t, 1500, 3000));
/** The win's rings on the glass about the goal: three roll down to the player, one stays. */
function plWinRings(t: number): { r: number; a: number; rgb: string; w: number }[] {
  const out = [320, 730, 1180].flatMap((from) => {
    const q = clamp01((t - from) / 1500);
    return q > 0 && q < 1 ? [{ r: 0.3 + 3.2 * q, a: Math.sin(q * Math.PI) ** 0.6 * 0.8, rgb: "150,236,255", w: 3 }] : [];
  });
  return [...out, { r: 3.02, a: 0.42 * ramp(t, 2000, 2700), rgb: "130,226,255", w: 2.6 }];
}

/** The win: light bursts from the goal, runs gold down both rails, and rings roll down the glass to the player. */
function drawWin(ctx: Ctx, sc: PlScene, t: number, k: number, over = false): void {
  const goal = prAt(sc.cam, 0, HL + 0.1, 0.1);
  const px = prScaleAt(sc.cam, 0, HL, 0.1);
  const burst = ramp(t, 60, 260) * (1 - ramp(t, 500, 1500));
  lightAt(ctx, goal.x, goal.y, 1.5 * px, "255,196,120", 0.6 * burst);
  if (!over) pool(ctx, sc, 0, HL - 0.5, 1.3, "255,186,130", plWinPool(t));
  // One fan swings across the back wall while the other two meet on the glass.
  const sweep = ramp(t, 420, 800) * mix(1, 0.16, ramp(t, 2050, 2900));
  if (sweep > 0) {
    ctx.save();
    const turn = smooth((t - 420) / 2600);
    for (const side of [-1, 0, 1]) {
      const a = side === 0 ? mix(-2.8, -0.35, turn) : side * mix(1.5, 0.12, turn) + Math.PI / 2;
      const far = Math.max(sc.w, sc.h);
      const g = ctx.createLinearGradient(goal.x, goal.y, goal.x + Math.cos(a) * far * 0.8, goal.y + Math.sin(a) * far * 0.8);
      g.addColorStop(0, `rgba(255,214,132,${0.52 * sweep})`);
      g.addColorStop(1, `rgba(255,206,130,${0.08 * sweep})`);
      ctx.fillStyle = g;
      for (const w of [0.15, 0.09]) {
        path(ctx, [goal, { x: goal.x + Math.cos(a - w) * far, y: goal.y + Math.sin(a - w) * far }, { x: goal.x + Math.cos(a + w) * far, y: goal.y + Math.sin(a + w) * far }]);
        ctx.globalAlpha = 0.6;
        ctx.fill();
      }
    }
    ctx.restore();
  }
  // gold runs down the rails and stays
  const run = ramp(t, 260, 1000);
  if (run > 0) {
    const foot = HL - 2 * HL * run;
    const stay = mix(1, 0.62, ramp(t, 1900, 2950));
    ctx.save();
    ctx.lineCap = "round";
    for (const x of [-HW, HW]) {
      const pts = [0, 0.25, 0.5, 0.75, 1].map((q) => prAt(sc.cam, x, mix(HL, foot, q), TUBE));
      for (const [w, a] of [[22, 0.14], [11, 0.34], [5, 0.95]] as const) {
        ctx.strokeStyle = `rgba(255,${w === 5 ? "208,116" : "176,66"},${a * stay})`;
        ctx.lineWidth = w * k;
        path(ctx, pts);
        ctx.stroke();
      }
    }
    ctx.restore();
    for (const x of [-HW, HW]) {
      const middle = prAt(sc.cam, x, 0, TUBE);
      const near = prAt(sc.cam, x, -HL, TUBE);
      // The stick camera crops the corners. Pool the light where the near rail meets the frame.
      const edge = Math.max(0, Math.min(sc.w, near.x));
      lightAt(ctx, middle.x, middle.y, 78 * k, "255,184,88", 0.65 * stay * ramp(run, 0.42, 0.58));
      lightAt(ctx, edge, near.y, 108 * k, "255,208,108", 0.84 * stay * ramp(run, 0.88, 1));
      const p = prAt(sc.cam, x, foot, TUBE);
      lightAt(ctx, p.x, p.y, 64 * k, "255,196,120", 0.6 * (1 - ramp(t, 900, 1700)));
    }
  }
  if (!over) for (const r of plWinRings(t)) arc(ctx, sc, 0, HL, r.r, r.rgb, r.a, r.w * k);
}

/** A loss: the hall's light goes, and one soft lamp stays on the puck where it stops. */
function drawLoss(ctx: Ctx, sc: PlScene, s: PrState, fin: PlFinish, at: Pt, k: number): void {
  const t = fin.t;
  const d = ramp(t, 80, s.goals === prTarget(s) - 1 ? 1700 : 1100);
  const p = prAt(sc.cam, at.x, at.y);
  const g = ctx.createRadialGradient(p.x, p.y, 34 * k, p.x, p.y, 430 * k);
  g.addColorStop(0, `rgba(4,8,40,${0.06 * d})`);
  g.addColorStop(0.3, `rgba(4,8,40,${0.32 * d})`);
  g.addColorStop(1, `rgba(4,6,30,${0.68 * d})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sc.w, sc.h);
  const top = ctx.createLinearGradient(0, 0, 0, prAt(sc.cam, 0, HL).y);
  top.addColorStop(0, `rgba(5,5,22,${0.3 * d})`);
  top.addColorStop(1, "rgba(5,5,22,0)");
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, sc.w, prAt(sc.cam, 0, HL).y);
  // what set the player back throws one last ring
  if (fin.cause === "clock") return;
  const q = clamp01((t - 60) / 1300);
  const ring = fin.cause === "save" ? { x: tu(s.kx), y: KY } : { x: at.x, y: Math.max(-HL + R.puck, at.y) };
  const c = prAt(sc.cam, ring.x, ring.y, 0.05);
  const px = prScaleAt(sc.cam, ring.x, ring.y);
  lightAt(ctx, c.x, c.y, 0.55 * px, "255,120,170", 0.75 * ramp(t, 0, 120) * (1 - ramp(t, 260, 1000)));
  if (q > 0 && q < 1) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const r = (0.12 + 1.3 * q) * px;
    for (const [w, a] of [[7, 0.12], [3, 0.3], [1.2, 0.7]] as const) {
      ctx.strokeStyle = `rgba(255,130,180,${a * (1 - q)})`;
      ctx.lineWidth = w * k;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, r, r * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ the picture */

const alone = {};
/** Everything one frame shows that the sim's state alone does not say: the same for the 2D picture and the 3D view. */
export interface PlFrame {
  fin: PlFinish | null;
  mem: Memory | null;
  puck: Pt;
  /** The puck glows (0–1): back in your half and not yet struck, or the finish's own. */
  hot: number;
  trail: readonly Step[];
  /** The stick's ring of light, 0–1. */
  power: number;
  /** Ticks since the goal just scored (999: none). */
  goal: number;
}
export function plFrame(s: PrState, view: object | null, reveal = false): PlFrame {
  const mem = view ? remember(view, s) : null;
  const fin = reveal ? null : plFinishNow(s, view ?? alone);
  let puck: Pt = { x: tu(s.x), y: tu(s.y) };
  let hot = mem ? mem.hot : returned(s) ? 1 : 0;
  let trail: readonly Step[] = mem && s.phase === PR_LIVE && !fin ? mem.trail : [];
  if (fin?.win) {
    // on over the line and into the back of the goal
    const go = 1 - Math.exp(-fin.t / 110);
    const m = tu(prMouth(prDealOf(s).rules)) - R.puck * 0.9;
    puck = { x: mix(puck.x, Math.max(-m, Math.min(m, puck.x + tu(s.vx) * 2)), go), y: mix(puck.y, HL + 0.12, go) };
    hot = Math.max(hot, ramp(fin.t, 0, 160));
  } else if (fin) {
    const g = plGlide(s);
    puck = glideAt(g, fin.t);
    trail = Array.from({ length: TRAIL }, (_, i) => ({ t: i, ...glideAt(g, fin.t - (TRAIL - i) * 17), back: tu(s.vy) < 0 }));
    hot = Math.max(hot, ramp(fin.t, 0, 260));
  }
  return { fin, mem, puck, hot, trail, power: mem ? mem.power * (fin && !fin.win ? 1 - ramp(fin.t, 200, 900) : 1) : 0, goal: s.out === PR_OUT_GOAL && !fin ? s.tick - s.outTick : 999 };
}
/** Whether the puck is on the table to be drawn (not in the first moment of a serve). */
export const plPuckShown = (s: PrState) => !(s.phase === PR_SERVE && s.tick - s.phaseTick < 2);

/** Light and shade on the glass under the pieces, for the 3D table (`rgb` null: shade; `ring`: a ring this wide). */
export function plGlassLights(s: PrState, f: PlFrame): { x: number; y: number; r: number; rgb: readonly [number, number, number] | null; a: number; ring?: number }[] {
  const { fin, puck, hot } = f;
  const [mx, my] = [tu(s.mx ?? 0), tu(s.my ?? 0)];
  const lift = prPuckLift(s);
  const kp = plKeeper(s, fin);
  const out: ReturnType<typeof plGlassLights> = [];
  if (plPuckShown(s)) out.push({ ...puck, r: R.puck * (1.45 + lift), rgb: null, a: (0.72 - lift * 0.8) * (1 - hot * 0.7) });
  const match = plMatch(s);
  out.push({ x: mx, y: my, r: R.stick * 1.42, rgb: null, a: 0.78 });
  out.push(match ? { x: match.x, y: match.y, r: R.stick * 1.42, rgb: null, a: 0.78 } : { x: kp.x, y: kp.y, r: tu(prDealOf(s).rules.keeperR) * 1.42, rgb: null, a: 0.62 * (1 - kp.hop * 3) });
  const glow = match && matchGlow(match);
  if (glow) out.push(glow);
  const gold = fin?.win ? ramp(fin.t, 500, 1100) : 0;
  for (const [px, py] of prDealOf(s).rules.pillars) out.push({ x: tu(px), y: tu(py), r: 0.13, rgb: null, a: 0.55 }, { x: tu(px), y: tu(py), r: 0.25, rgb: gold > 0.5 ? [255, 185, 58] : [47, 216, 255], a: 0.6 });
  if (hot > 0 && plPuckShown(s)) out.push({ ...puck, r: 0.27, rgb: [255, 150, 70], a: 0.75 * hot }, { ...puck, r: 0.17, rgb: [255, 226, 170], a: 0.6 * hot });
  out.push({ x: mx, y: my - R.stick * 1.12, r: R.stick * 0.6, rgb: match?.flip ? [255, 90, 50] : [255, 170, 70], a: 0.26 });
  if (f.goal < 34) out.push({ x: 0, y: HL - 0.25, r: 0.8, rgb: [255, 120, 190], a: 0.5 * (1 - f.goal / 34) });
  if (fin?.win) {
    out.push({ x: 0, y: HL - 0.5, r: 1.3, rgb: [255, 186, 130], a: plWinPool(fin.t) });
    for (const q of plWinRings(fin.t)) out.push({ x: 0, y: HL, r: q.r, rgb: q.rgb.split(",").map(Number) as [number, number, number], a: q.a, ring: 0.006 * q.w });
  }
  return out;
}

/** What lies over everything: struck rails, flares, the finish. */
function drawAbove(ctx: Ctx, sc: PlScene, s: PrState, f: PlFrame, k: number): void {
  const { fin } = f;
  if (s.phase === PR_SERVE && !fin) {
    // Show which end to move while the puck is being served.
    const x = tu(s.mx ?? 0), y = tu(s.my ?? 0);
    const p = prAt(sc.cam, x, y, 0.03);
    const r = R.stick * prScaleAt(sc.cam, x, y);
    ctx.save();
    ctx.beginPath();
    for (const side of [-1, 1]) {
      const edge = p.x + side * (r + 6);
      ctx.moveTo(edge, p.y - 6);
      ctx.lineTo(edge + side * 6, p.y);
      ctx.lineTo(edge, p.y + 6);
    }
    ctx.strokeStyle = "#111639";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = "#FFDE76";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }
  // the strike: a spark where the stick met the puck
  const age = s.tick - (s.hitTick ?? -999);
  if (age >= 0 && age < 9 && !fin && s.hx !== undefined) {
    const v0 = Math.hypot(s.hvx!, s.hvy!) || 1;
    const p = prAt(sc.cam, tu(s.hx) - (s.hvx! / v0) * R.puck, tu(s.hy!) - (s.hvy! / v0) * R.puck, 0.03);
    lightAt(ctx, p.x, p.y, 0.2 * prScaleAt(sc.cam, tu(s.hx), tu(s.hy!)), "255,244,214", 0.9 * clamp01((s.hitV ?? 0) / PR3_TRIAL.puckMax) * (1 - age / 9));
  }
  if (fin && !fin.win) drawLoss(ctx, sc, s, fin, f.puck, k);
}

/** Struck rails and a goal's flare. */
function drawFlares(ctx: Ctx, sc: PlScene, s: PrState, f: PlFrame, over: boolean): void {
  if (f.goal < 34) {
    const g = prAt(sc.cam, 0, HL + 0.12, 0.1);
    lightAt(ctx, g.x, g.y, 0.75 * prScaleAt(sc.cam, 0, HL, 0.1), "255,196,224", 0.9 * (1 - f.goal / 34) ** 1.5);
    if (!over) pool(ctx, sc, 0, HL - 0.25, 0.8, "255,120,190", 0.5 * (1 - f.goal / 34));
  }
  const past = f.fin ? (f.fin.t * 60) / 1000 : 0; // the clock has stopped, the lights go on fading
  const hits = f.mem ? (arcadeReducedEffects() ? f.mem.hits.slice(-1) : f.mem.hits) : [];
  for (const h of hits) railLight(ctx, sc, h, s.tick - h.t + past);
}

/** A match's goal at the near end, its gap the sim's own: dark, with its line in its player's colour. */
function drawNearGoal(ctx: Ctx, sc: PlScene, s: PrState, match: PlMatch): void {
  const half = tu(prMouth(prDealOf(s).rules));
  const [a, b] = [prAt(sc.cam, -half, -HL, 0.08), prAt(sc.cam, half, -HL, 0.08)];
  const k = sc.w / 390;
  // Its light on the glass, nothing below the line.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, sc.w, a.y - 5 * k);
  ctx.clip();
  ctx.translate((a.x + b.x) / 2, a.y - 5 * k);
  ctx.scale((b.x - a.x) * 0.62, 50 * k);
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (const [at, alpha] of [[0, 0.96], [0.35, 0.72], [0.65, 0.28], [1, 0]] as const) light.addColorStop(at, match.flip ? `rgba(255,214,206,${alpha})` : `rgba(255,246,224,${alpha})`);
  ctx.fillStyle = light;
  ctx.fillRect(-1, -1, 2, 1);
  ctx.restore();
  ctx.save();
  ctx.fillStyle = "#05060F";
  ctx.fillRect(a.x, a.y - 4 * k, b.x - a.x, 26 * k);
  ctx.lineCap = "round";
  ctx.strokeStyle = ctx.shadowColor = match.flip ? "#FF5238" : "#FFB21C";
  ctx.shadowBlur = arcadeReducedEffects() ? 0 : 14 * k * (ctx.getTransform?.().a || 1);
  ctx.lineWidth = 6 * k;
  ctx.beginPath();
  ctx.moveTo(a.x + 3 * k, a.y);
  ctx.lineTo(b.x - 3 * k, b.y);
  ctx.stroke();
  ctx.restore();
}

/** The lights laid over the 3D table (puckhall3d.ts), which draws the hall, the pieces and what lies on the glass. */
export function drawPuckLookOver(ctx: Ctx, s: PrState, size: CanvasSize, view: object): void {
  const sc = plScene(size);
  const f = plFrame(s, view);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, sc.w, sc.h);
  ctx.clip();
  const match = plMatch(s);
  if (match) drawNearGoal(ctx, sc, s, match);
  drawFlares(ctx, sc, s, f, true);
  if (f.fin?.win) drawWin(ctx, sc, f.fin.t, sc.w / 390, true);
  keeperFlare(ctx, sc, s, f.fin);
  drawAbove(ctx, sc, s, f, sc.w / 390);
  ctx.restore();
}

/**
 * The whole picture. `view` is what holds the picture's own memory between frames (null: a still, with no streaks);
 * `reveal` draws the whole table through the reveal's camera, settled, with no finish over it.
 */
export function drawPuckLook(ctx: Ctx, s: PrState, size: CanvasSize, view: object | null, reveal = false): void {
  const sc = plScene(size, reveal);
  const k = sc.w / 390;
  const img = sportsSprite("puckrush", "kit") as Img;
  const f = plFrame(s, view, reveal);
  const { fin, puck } = f;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, sc.w, sc.h);
  ctx.clip();
  drawTable(ctx, sc, s);
  drawLamps(ctx, img, sc, s, fin);
  drawFlares(ctx, sc, s, f, false);
  const match = plMatch(s);
  const glow = match && matchGlow(match);
  if (glow) pool(ctx, sc, glow.x, glow.y, glow.r, glow.rgb.join(), glow.a);
  if (match) drawNearGoal(ctx, sc, s, match);
  if (f.trail.length) streak(ctx, sc, f.trail, puck.x, puck.y);
  if (fin?.win) drawWin(ctx, sc, fin.t, k);

  const list: [number, () => void][] = [
    match ? [match.y, () => drawStick(ctx, img, sc, s, 0, match)] : [KY, () => drawKeeper(ctx, img, sc, s, f.mem?.turn ?? 0, fin)],
    [prDealOf(s).rules.pillars[0] ? tu(prDealOf(s).rules.pillars[0]![1]) : 9, () => drawPillars(ctx, img, sc, s, fin)],
    [prDealOf(s).rules.bar ? tu(prDealOf(s).rules.bar!.y) : 9, () => drawBar(ctx, img, sc, s)],
    [tu(s.my ?? 0), () => drawStick(ctx, img, sc, s, f.power)],
  ];
  if (plPuckShown(s)) list.push([puck.y, () => drawPuck(ctx, img, sc, puck.x, puck.y, prPuckLift(s), f.hot)]);
  list.sort((a, b) => b[0] - a[0]).forEach(([, draw]) => draw());
  drawAbove(ctx, sc, s, f, k);
  ctx.restore();
}

/** One of the things a puck can meet, painted alone as the picture paints it (sports-looks-check measures it against the sim). */
export function plLookAlone(ctx: Ctx, s: PrState, size: CanvasSize, what: "puck" | "stick" | "keeper" | "pillars" | "bar" | "rival", reveal = false): void {
  const sc = plScene(size, reveal);
  const img = sportsSprite("puckrush", "kit") as Img;
  bare = true;
  try {
    if (what === "puck") drawPuck(ctx, img, sc, tu(s.x), tu(s.y), 0, 0);
    else if (what === "stick") drawStick(ctx, img, sc, s, 0);
    else if (what === "rival") drawStick(ctx, img, sc, s, 0, plMatch(s));
    else if (what === "keeper") drawKeeper(ctx, img, sc, s, 0, null);
    else if (what === "pillars") drawPillars(ctx, img, sc, s, null);
    else drawBar(ctx, img, sc, s);
  } finally {
    bare = false;
  }
}
