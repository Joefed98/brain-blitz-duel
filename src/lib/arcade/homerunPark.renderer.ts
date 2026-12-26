/**
 * Home Run's night park as signed in December 2026 (homerunRev 9; display only, never read by the sim): the mockup's own
 * 3D park and players, rendered through the signed camera to pictures (scripts/three-art/homerun/README.md), with
 * everything that changes drawn over them by code: the scoreboard's lamps, the lit gaps, the balls and their trails, the
 * swipe's streak and the round's ends.
 *
 * Units are metres in the mockup's frame: the plate at the origin, x toward first base, y up, −z toward centre field.
 * The signed camera sees a narrow slice of the park, so a spray is drawn at SPREAD of its angle: the whole of fair ground
 * lies between the screen's edges and every gap can be seen and aimed at. The pitch and the strike zone keep the sim's
 * own sizes to each other at the plate (ZONE_M metres a sim px for both), so what touches the zone on screen is what the
 * sim calls a strike.
 */
import { reducedMotion } from "./art.renderer";
import { ARCADE_FX_DISPLAY_FONT } from "./arcadeFx.renderer";
import { deviceLayer } from "./cache.renderer";
import type { ArenaAmbient, ArenaSceneView } from "./arenaScene.renderer";
import type { CanvasSize } from "./engine";
import {
  homerunBallAt,
  HOMERUN_REV_4,
  HOMERUN_SWING_TICKS,
  HOMERUN_WINDUP_TICKS,
  HOMERUN_ZONE_X0,
  HOMERUN_ZONE_X1,
  HOMERUN_ZONE_Y0,
  HOMERUN_ZONE_Y1,
  type HomerunState,
} from "./homerun";
import { HR_CAM, homerunV5Ui, hr7GapRuns, hr7PitchFeet, hr7View } from "./homerun.renderer";
import {
  homerunInningsPlan,
  HR5_BALL,
  HR5_CHOICE,
  HR5_FOUL,
  HR5_GROUND_Q,
  HR5_HOMER,
  HR5_OUT_CAUGHT,
  HR5_PLAN_PITCHES,
  HR5_STRIKE_CALLED,
  HR5_WHIFF,
  HR7_BALL_R,
  HR7_VIEW_H,
  HR8_RUNS_FULL,
  HR10_BREAK,
  HR10_INNINGS,
  HR10_LEAD,
  HR10_OUT_EACH,
  HR10_OUTS,
  HR10_PITCHES,
  HR10_RUNS_FULL,
  HR_LEVEL_SETTINGS,
  hr10Bell,
  hr10InningsAt,
  hr10Kept,
  hr10Start,
  hr5BasesBefore,
  hr5Fence,
  hr5Moves,
  type Hr5Fielder,
  type Hr5Hit,
  type Hr5Inn,
  type Hr5Pitch,
} from "./homerunInnings";
import { HOMERUN_PARK_FIGURES, HOMERUN_PARK_PLATES } from "./homerunPark.data";
import { sportsSprite, sportsSpritesVersion } from "./sportsSprites";
import { roundEndNow } from "../roundEnd/moment";

const GAME = "homerun-park";
export const HOMERUN_PARK_PICTURES: readonly string[] = [...Object.keys(HOMERUN_PARK_PLATES), ...Object.keys(HOMERUN_PARK_FIGURES)];
/** How long each round end plays (ms). */
export const HOMERUN_FINISH_MS = { win: 3400, loss: { clock: 3000, catch: 3000, strikeout: 3000 } } as const;

export type ParkV3 = V3;
type V3 = readonly [number, number, number];
interface Pt {
  x: number;
  y: number;
  /** View px a metre at that depth. */
  k: number;
}

/* ------------------------------------------------------------------ camera */

const W = 390;
export const HOMERUN_PARK_EYE: V3 = [-0.2, 2.1, 5];
const EYE = HOMERUN_PARK_EYE;
export const HOMERUN_PARK_DIR: V3 = [-0.1, -0.6, -8];
/** The pictures' focal length in their own CSS px (shoot.cjs). */
const PLATE_F = 956;
const unit = (v: V3): V3 => {
  const n = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / n, v[1] / n, v[2] / n];
};
const FWD = unit(HOMERUN_PARK_DIR);
const RIGHT = unit([-FWD[2], 0, FWD[0]]);
const UP: V3 = [RIGHT[1] * FWD[2] - RIGHT[2] * FWD[1], RIGHT[2] * FWD[0] - RIGHT[0] * FWD[2], RIGHT[0] * FWD[1] - RIGHT[1] * FWD[0]];

export interface HomerunParkCam {
  h: number;
  f: number;
  /** Where the camera looks, in view px. */
  cx: number;
  cy: number;
  /** 0 the short phone's framing, 1 the tall one's. */
  tall: number;
}
/** The signed framing for a view 390 wide and `h` tall: 640 is the 375 × 667 picture's, 792 the 390 × 844 one's. */
export function homerunParkCam(h: number): HomerunParkCam {
  if (h < 640) return { h, f: (879 * h) / 640, cx: W / 2, cy: (295 * h) / 640, tall: 0 };
  const t = Math.min(1, (h - 640) / 152);
  return { h, f: 879 + (PLATE_F - 879) * t, cx: W / 2, cy: 295 + 101 * t + Math.max(0, h - 792) * 0.6, tall: t };
}
export function homerunParkPt(cam: HomerunParkCam, p: V3): Pt {
  const d: V3 = [p[0] - EYE[0], p[1] - EYE[1], p[2] - EYE[2]];
  const z = Math.max(0.2, d[0] * FWD[0] + d[1] * FWD[1] + d[2] * FWD[2]);
  const k = cam.f / z;
  return { x: cam.cx + (d[0] * RIGHT[0] + d[2] * RIGHT[2]) * k, y: cam.cy - (d[0] * UP[0] + d[1] * UP[1] + d[2] * UP[2]) * k, k };
}

/* -------------------------------------------------------------- sim to park */

/** A spray's angle as drawn, of its own: 45° (the foul line) lies at the screen's edge. */
const SPREAD = 0.262;
/** Feet from the plate → metres in the mockup's park (its mound, second base, fielders and wall stand nearer than life). */
const REACH: readonly (readonly [number, number])[] = [
  [0, 0],
  [60.5, 14.2],
  [90, 18.6],
  [135, 26.6],
  [190, 31.5],
  [305, 42],
];
const WALL_R = 37;
const WALL_Z = -17;
function wallAt(a: number): number {
  const b = -WALL_Z * Math.cos(a);
  return b + Math.sqrt(b * b - WALL_Z * WALL_Z + WALL_R * WALL_R);
}
function reachM(feet: number, spray: number, a: number): number {
  for (let i = 1; i < REACH.length; i++) {
    const [f1, m1] = REACH[i]!;
    const [f0, m0] = REACH[i - 1]!;
    if (feet <= f1) return m0 + ((m1 - m0) * (feet - f0)) / (f1 - f0);
  }
  const fence = Math.max(330, hr5Fence(spray));
  const wall = wallAt(a) - 0.6;
  return feet <= fence ? 42 + ((wall - 42) * (feet - 305)) / (fence - 305) : wall + 2 + (feet - fence) * 0.12;
}
/** A spray (tenths of a degree, + to left field) and a distance in feet → the ground there. */
export function homerunParkAt(spray: number, feet: number, y = 0): V3 {
  const a = ((spray / 10) * Math.PI * SPREAD) / 180;
  const r = reachM(feet, spray, a);
  return [-Math.sin(a) * r, y, -Math.cos(a) * r];
}

/** Metres a sim px at the plate, for the zone and the ball alike. */
const ZONE_M = 0.0055;
const ZONE_CX = (HOMERUN_ZONE_X0 + HOMERUN_ZONE_X1) / 2;
const ZONE_CY = (HOMERUN_ZONE_Y0 + HOMERUN_ZONE_Y1) / 2;
const ZONE_Y = 0.81;
const BALL_M = HR7_BALL_R * ZONE_M;
const MOUND: V3 = [0.02, 0.23, -14.1];
/** The pitcher's hand as the ball leaves it: over the top, and from the low slot. */
const HANDS: readonly V3[] = [
  [-0.4, 1.86, -13.36],
  [-0.7, 1.3, -13.48],
];
/** hr7PitchFeet's field feet → the park: worked out on use (homerun.renderer.ts imports this file too). */
let feet: { k: number; x: number; y: number } | null = null;
const feetToPark = (): { k: number; x: number; y: number } =>
  (feet ??= {
    k: (ZONE_M * HR_CAM.F) / HR_CAM.CAM_BACK,
    x: ((ZONE_CX - HR_CAM.CX) * HR_CAM.CAM_BACK) / HR_CAM.F + HR_CAM.CAM_X,
    y: HR_CAM.CAM_H - ((ZONE_CY - HR_CAM.YH) * HR_CAM.CAM_BACK) / HR_CAM.F,
  });

/** Where a pitch is `u` of the way to the plate (past 1 it runs on by the viewer). At u = 1 it is exactly the sim's point. */
export function homerunParkPitch(p: Hr5Pitch, u: number): V3 {
  const z = feetToPark();
  const at = (v: number): readonly [number, number] => {
    const raw = homerunBallAt({ kind: p.kind, release: 0, arrive: 1000, plateX: p.plateX, plateY: p.plateY, breakX: p.breakX, breakY: p.breakY, mph: p.mph }, v * 1000, HOMERUN_REV_4)!;
    const f = hr7PitchFeet(raw.x, raw.y, v);
    return [(f[0] - z.x) * z.k, ZONE_Y + (f[1] - z.y) * z.k];
  };
  const hand = HANDS[p.slot ? 1 : 0]!;
  if (u > 1) {
    const a = at(1);
    const b = at(0.9);
    const k = u - 1;
    // Past the plate it comes on at the viewer's feet.
    const run = (a[0] - b[0]) * 10;
    return [a[0] + run * k - (0.5 * a[0] + 0.2 + run * 0.24) * Math.min(1, (k / 0.24) ** 2), a[1] - 1.1 * k - 1.4 * k * k, -hand[2] * k];
  }
  const s = at(Math.max(0, u));
  const o = at(0);
  const e = 1 - u;
  return [s[0] + (hand[0] - o[0]) * e, s[1] + (hand[1] - o[1]) * e, hand[2] * e];
}

/** The drawn ball's radius at the plate and the drawn zone's half width, in sim px (for the bounds check: the sim's own). */
export function homerunParkPlatePx(): { ball: number; zoneW: number; zoneH: number } {
  return { ball: BALL_M / ZONE_M, zoneW: HOMERUN_ZONE_X1 - HOMERUN_ZONE_X0, zoneH: HOMERUN_ZONE_Y1 - HOMERUN_ZONE_Y0 };
}

/* ----------------------------------------------------------------- pictures */

/* Colours below are the signed picture's own: game art, not tokens. */
function plate(ctx: CanvasRenderingContext2D, cam: HomerunParkCam, name: keyof typeof HOMERUN_PARK_PLATES): boolean {
  const img = sportsSprite(GAME, name);
  if (!img) return false;
  const [w, h] = HOMERUN_PARK_PLATES[name];
  const k = cam.f / PLATE_F;
  ctx.drawImage(img, cam.cx - (w * k) / 2, cam.cy - (h * k) / 2, w * k, h * k);
  return true;
}

/** Sky, stands, wall, turf and dirt as flat bands: what shows until the pictures have loaded, and past their edges. */
function bands(ctx: CanvasRenderingContext2D, cam: HomerunParkCam, x0: number, x1: number, y0: number, y1: number): void {
  const wall = homerunParkPt(cam, [0, 2.7, -54]).y;
  const foot = homerunParkPt(cam, [0, 0, -54]).y;
  const dirt = homerunParkPt(cam, [0, 0, -4.2]).y;
  const rows: [number, string][] = [
    [y0, "#0b1233"],
    [wall - 160 * (cam.f / PLATE_F), "#141d47"],
    [wall, "#10312f"],
    [foot, "#2a6a35"],
    [dirt, "#8a4a35"],
    [y1, "#8a4a35"],
  ];
  for (let i = 0; i < rows.length - 1; i++) {
    const [y, c] = rows[i]!;
    ctx.fillStyle = c;
    ctx.fillRect(x0, y, x1 - x0, Math.max(0, rows[i + 1]![0] - y) + 1);
  }
}

export type ParkFigure = Figure;
type Figure = keyof typeof HOMERUN_PARK_FIGURES;
/** A person standing at `p`, drawn at that depth's size. */
function person(ctx: CanvasRenderingContext2D, cam: HomerunParkCam, name: Figure, p: V3, flip = false): void {
  const img = sportsSprite(GAME, name);
  if (!img) return;
  const [fx, fy, w, h, ppm] = HOMERUN_PARK_FIGURES[name];
  const q = homerunParkPt(cam, p);
  const k = q.k / ppm;
  ctx.save();
  ctx.translate(q.x, q.y);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(img, -fx * k, -fy * k, w * k, h * k);
  ctx.restore();
}
/** The batter's pictures were taken by the play camera itself: they lie where it saw them. */
function batterPose(ctx: CanvasRenderingContext2D, cam: HomerunParkCam, name: Figure, alpha = 1): void {
  const img = sportsSprite(GAME, name);
  if (!img) return;
  const [x, y, w, h, ppm] = HOMERUN_PARK_FIGURES[name];
  const k = cam.f / PLATE_F;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.drawImage(img, cam.cx + x * k, cam.cy + y * k, (w / ppm) * k, (h / ppm) * k);
  ctx.restore();
}

/* -------------------------------------------------------------- scoreboard */

export const HOMERUN_PARK_BOARD_Z = -66.4;
/** Past the play view's edges the park carries on this far at most (view px, a computer's screen). */
const SIDE = 2000;
export interface BoardState {
  b: number;
  s: number;
  o: number;
  bases: number;
  runs: number;
  /** Lamps in the runs' row: the runs that fill the part. */
  full: number;
  /** homerunRev 10: the innings (1 to 3) and the seconds to its bell. */
  innings?: { n: number; left: number };
  /** homerunRev 10: between innings the board says what the outs left paid and which innings is next. */
  line?: readonly [string, string];
}
/** Everything the board's face shows, as one key (it is painted afresh only when this changes). */
export const homerunParkBoardKey = (s: BoardState): string => `${s.b}${s.s}${s.o}:${s.bases}:${s.runs}/${s.full}:${s.innings ? `${s.innings.n}.${s.innings.left}` : ""}:${s.line?.join("|") ?? ""}`;
const LAMP = { b: "#48e08a", s: "#ffb52e", o: "#ff4a5c", run: "#ffd27a" } as const;
export const homerunParkBoardY = (cam: HomerunParkCam): number => 15.3 + 1.1 * cam.tall;
const boardPt = (cam: HomerunParkCam, x: number, y: number): Pt => homerunParkPt(cam, [x, homerunParkBoardY(cam) + y, HOMERUN_PARK_BOARD_Z]);
const lampAt = {
  b: (i: number) => [-5.9 + i * 1.5, 2.05] as const,
  s: (i: number) => [-5.9 + i * 1.5, 0.5] as const,
  o: (i: number) => [-5.9 + i * 1.5, -1.05] as const,
  run: (i: number, of = HR8_RUNS_FULL) => [-6.3 + (i * 12.6) / (of - 1), -2.72] as const,
};
const BASE_AT: readonly (readonly [number, number])[] = [
  [6.5, 0.15],
  [4.35, 1.95],
  [2.2, 0.15],
];

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, a: number): void {
  if (a <= 0 || r <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a.toFixed(3)})`);
  g.addColorStop(0.35, `rgba(${rgb},${(a * 0.36).toFixed(3)})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
const RGB: Readonly<Record<string, string>> = { [LAMP.b]: "72,224,138", [LAMP.s]: "255,181,46", [LAMP.o]: "255,74,92", [LAMP.run]: "255,210,122" };

function paintBoard(ctx: CanvasRenderingContext2D, cam: HomerunParkCam, s: BoardState): void {
  // Two posts down into the seats, then the panel in its steel frame.
  ctx.fillStyle = "#1c2748";
  for (const x of [-6, 6]) {
    const p = boardPt(cam, x, -3.4);
    ctx.fillRect(p.x - 0.3 * p.k, p.y, 0.6 * p.k, 1.1 * p.k);
  }
  homerunParkBoardFace(ctx, (x, y) => boardPt(cam, x, y), s);
}
/** The scoreboard's face, wherever `on` puts a point of it (metres from its middle). */
export function homerunParkBoardFace(ctx: CanvasRenderingContext2D, on: (x: number, y: number) => Pt, s: BoardState): void {
  const a = on(-8.7, 3.4);
  const z = on(8.7, -3.4);
  const k = a.k;
  ctx.save();
  ctx.fillStyle = "#1a2444";
  ctx.fillRect(a.x, a.y, z.x - a.x, z.y - a.y);
  const g = ctx.createLinearGradient(0, a.y, 0, z.y);
  g.addColorStop(0, "#070d24");
  g.addColorStop(1, "#050a1c");
  ctx.fillStyle = g;
  ctx.fillRect(a.x + 0.14 * k, a.y + 0.14 * k, z.x - a.x - 0.28 * k, z.y - a.y - 0.28 * k);
  const lamp = (at: readonly [number, number], r: number, lit: boolean, col: string) => {
    const p = on(at[0], at[1]);
    if (lit) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, p.x, p.y, r * k * 2.6, RGB[col]!, 0.42);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * k * 1.08, 0, Math.PI * 2);
    ctx.fillStyle = lit ? col : "#0a1633";
    ctx.fill();
    ctx.strokeStyle = lit ? col : "#24407c";
    ctx.lineWidth = Math.max(0.7, r * k * 0.16);
    ctx.stroke();
    if (lit) glow(ctx, p.x, p.y, r * k, "255,255,255", 0.5);
  };
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 ${(1.14 * k).toFixed(1)}px ${ARCADE_FX_DISPLAY_FONT}`;
  const say = (text: string, x: number, y: number, size: number, col: string) => {
    const p = on(x, y);
    ctx.font = `800 ${(size * k).toFixed(1)}px ${ARCADE_FX_DISPLAY_FONT}`;
    ctx.fillStyle = col;
    ctx.fillText(text, p.x, p.y + 0.06 * k);
  };
  for (let i = 0; i < s.full; i++) lamp(lampAt.run(i, s.full), 0.36, i < s.runs, LAMP.run);
  if (s.line) {
    say(s.line[0], 0, 1.62, 1.6, "#EEF2FF");
    say(s.line[1], 0, -0.36, 1.3, LAMP.run);
    ctx.restore();
    return;
  }
  if (s.innings) {
    // The innings and its clock, in the space between the count and the bases.
    say(`Inn ${s.innings.n}`, -0.65, 2.05, 1.05, "#EEF2FF");
    say(String(s.innings.left), -0.65, 0.2, 2.1, s.innings.left <= 5 ? LAMP.s : "#EEF2FF");
  }
  ctx.font = `800 ${(1.14 * k).toFixed(1)}px ${ARCADE_FX_DISPLAY_FONT}`;
  for (const [ch, n, of, key] of [
    ["B", s.b, 3, "b"],
    ["S", s.s, 2, "s"],
    ["O", s.o, s.innings || s.o > 2 ? 3 : 2, "o"],
  ] as const) {
    const p = on(-7.4, lampAt[key](0)[1]);
    ctx.fillStyle = "#EEF2FF";
    ctx.fillText(ch, p.x, p.y + 0.06 * k);
    for (let i = 0; i < of; i++) lamp(lampAt[key](i), 0.52, i < n, LAMP[key]);
  }
  BASE_AT.forEach(([x, y], i) => {
    const held = (s.bases & (1 << i)) !== 0;
    const p = on(x, y);
    if (held) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, p.x, p.y, 2.2 * k, "255,194,77", 0.4);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = held ? "#e2b04a" : "#2a4482";
    ctx.fillRect(-0.81 * k, -0.81 * k, 1.62 * k, 1.62 * k);
    ctx.fillStyle = held ? "#ffd766" : "#0b1536";
    ctx.fillRect(-0.67 * k, -0.67 * k, 1.34 * k, 1.34 * k);
    ctx.restore();
  });
  ctx.restore();
}

/** What the board reads: the innings as it stands, or, once the third out has cleared the bases, the runners it left. */
function boardState(inn: Hr5Inn, tick: number): BoardState {
  if (inn.kept) return boardState10(inn, tick);
  const last = inn.hits.length - 1;
  const left = inn.endAt > 0 && inn.outs >= (HR_LEVEL_SETTINGS[inn.level].outs ?? 3) && last >= 0 ? hr5BasesBefore(inn, last) : inn.bases;
  return { b: Math.min(3, inn.balls), s: Math.min(2, inn.strikes), o: inn.outs, bases: left, runs: Math.min(HR8_RUNS_FULL, inn.runs), full: HR8_RUNS_FULL };
}
/** The line stays up this long into an innings: gone before its first wind-up is half done. */
const LINE_TICKS = 40;
/** homerunRev 10's board: the count, the innings and its clock; between innings, what the outs left paid. */
function boardState10(inn: Hr5Inn, tick: number): BoardState {
  const kept = inn.kept ?? [];
  const base = { b: Math.min(3, inn.balls), s: Math.min(2, inn.strikes), o: inn.outs, bases: inn.bases, runs: Math.min(HR10_RUNS_FULL, inn.runs), full: HR10_RUNS_FULL };
  const k = hr10InningsAt(tick);
  const n = kept.length;
  if (n > 0 && (n === HR10_INNINGS || tick < hr10Bell(n - 1) + HR10_BREAK + LINE_TICKS)) {
    const left = kept[n - 1]!;
    const swung = inn.hits.slice((n - 1) * HR10_PITCHES, n * HR10_PITCHES).some((h) => h.st >= 0);
    return { ...base, line: [swung ? `${left} out${left === 1 ? "" : "s"} left: +${left * HR10_OUT_EACH}` : "No swing: +0", n === HR10_INNINGS ? `Outs left: ${hr10Kept(inn)} of ${HR10_OUTS * HR10_INNINGS}` : `Innings ${n + 1} of ${HR10_INNINGS}`] };
  }
  if (tick < HR10_LEAD + LINE_TICKS) return { ...base, line: [`Innings 1 of ${HR10_INNINGS}`, "25 seconds each"] };
  return { ...base, innings: { n: k + 1, left: Math.max(0, Math.min(25, Math.ceil((hr10Bell(k) - Math.max(tick, hr10Start(k))) / 60))) } };
}

/* ------------------------------------------------------------ field and play */

/** The grass between fielders, lit from the infield's edge to the wall, brightest at the wall. */
function paintGaps(ctx: CanvasRenderingContext2D, cam: HomerunParkCam, fielders: readonly Hr5Fielder[], hot: number | null, a: number): void {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const [lo, hi] of hr7GapRuns(fielders)) {
    const on = hot !== null && hot >= lo && hot <= hi;
    const n = 8;
    for (let j = 0; j < n; j++) {
      const f0 = 112 + (j / n) * (hr5Fence((lo + hi) / 2) - 112);
      const f1 = 112 + ((j + 1) / n) * (hr5Fence((lo + hi) / 2) - 112);
      const q = [
        homerunParkPt(cam, homerunParkAt(hi, f0)),
        homerunParkPt(cam, homerunParkAt(lo, f0)),
        homerunParkPt(cam, homerunParkAt(lo, f1)),
        homerunParkPt(cam, homerunParkAt(hi, f1)),
      ];
      const u = (j + 0.5) / n;
      const k = Math.min(1, u * 2.2) * (0.3 + 0.55 * u) * (on ? 1.35 : 1) * a;
      ctx.fillStyle = `rgba(${on ? "120,245,255" : "40,215,240"},${Math.min(1, k).toFixed(3)})`;
      ctx.beginPath();
      q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

/** The mockup's own bases (feet do not apply: first and third lie outside the signed picture). */
const BASES: readonly V3[] = [
  [0, 0, 0],
  [12.4, 0, -12.4],
  [0, 0, -24.8],
  [-12.4, 0, -12.4],
  [0, 0, 0],
];
function onPath(s: number): V3 {
  const i = Math.max(0, Math.min(3, Math.floor(s)));
  const t = Math.max(0, Math.min(1, s - i));
  const a = BASES[i]!;
  const b = BASES[i + 1]!;
  return [a[0] + (b[0] - a[0]) * t, 0, a[2] + (b[2] - a[2]) * t];
}

/** A batted ball's flight time in ticks (the sim's play has the same length, homerun.renderer.ts). */
const flightTicks = (hit: Hr5Hit): number => (hit.out === HR5_FOUL ? 46 : 40 + Math.round(hit.feet / 9));
const HOLD_UP = 2.12;
function landing(hit: Hr5Hit): V3 {
  if (hit.out === HR5_FOUL) return homerunParkAt(hit.spray < 0 ? -620 : 620, 300, 9);
  if (hit.out === HR5_HOMER) {
    const fence = hr5Fence(hit.spray);
    const over = Math.max(18, hit.feet - fence);
    const p = homerunParkAt(hit.spray, fence + over);
    return [p[0], 3.4 + over * 0.07, p[2]];
  }
  if (hit.out === HR5_OUT_CAUGHT) {
    const p = catchAt(hit);
    return [p[0] + 0.34, HOLD_UP, p[2] + 0.15];
  }
  return homerunParkAt(hit.spray, Math.max(40, hit.feet), 0.06);
}
function catchAt(hit: Hr5Hit): V3 {
  return homerunParkAt(hit.spray, Math.min(hr5Fence(hit.spray) - 6, Math.max(70, hit.feet)));
}
function batted(p: Hr5Pitch, hit: Hr5Hit, k: number): V3 {
  const from = homerunParkPitch(p, 1);
  const to = landing(hit);
  const u = Math.min(1, Math.max(0, k / flightTicks(hit)));
  const e = 1 - (1 - u) * (1 - u) * (1 - 0.35 * u);
  const ground = hit.q < HR5_GROUND_Q;
  const peak = ground ? 0.5 : hit.out === HR5_FOUL ? 7 : 2.5 + Math.min(9.5, hit.feet * 0.024);
  return [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e + peak * Math.sin(Math.PI * Math.min(1, e * 1.02)) * (e < 0.98 ? 1 : (1 - e) / 0.02), from[2] + (to[2] - from[2]) * e];
}

function ball(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, spin: number): void {
  ctx.save();
  const g = ctx.createRadialGradient(x - r * 0.32, y - r * 0.38, r * 0.1, x, y, r);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.62, "#eceaea");
  g.addColorStop(1, "#aeb0bd");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (r > 3.2) {
    ctx.clip();
    ctx.strokeStyle = "rgba(196,38,52,0.85)";
    ctx.lineWidth = Math.max(0.7, r * 0.11);
    ctx.setLineDash([Math.max(0.8, r * 0.1), Math.max(0.6, r * 0.09)]);
    ctx.translate(x, y);
    ctx.rotate(spin);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(side * r * 1.18, 0, r * 0.86, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** A ball's trail: `pts` from its tail to the ball, thin and clear at the tail, slimmer than the ball at the ball (signed). */
function trail(ctx: CanvasRenderingContext2D, pts: readonly { x: number; y: number; r: number }[], rgb: string, a: number): void {
  ctx.save();
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1]!;
    const q = pts[i]!;
    const n = Math.hypot(q.x - p.x, q.y - p.y);
    if (n < 0.01) continue;
    const u = i / (pts.length - 1);
    const nx = -(q.y - p.y) / n;
    const ny = (q.x - p.x) / n;
    const w0 = p.r * (0.18 + 0.44 * ((i - 1) / (pts.length - 1)));
    const w1 = q.r * (0.18 + 0.44 * u);
    // Overlap each piece a touch along the path so no seam shows between them.
    const ox = ((q.x - p.x) / n) * 0.4;
    const oy = ((q.y - p.y) / n) * 0.4;
    ctx.fillStyle = `rgba(${rgb},${(a * (0.12 + 0.88 * u)).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(p.x + nx * w0, p.y + ny * w0);
    ctx.lineTo(q.x + nx * w1 + ox, q.y + ny * w1 + oy);
    ctx.lineTo(q.x - nx * w1 + ox, q.y - ny * w1 + oy);
    ctx.lineTo(p.x - nx * w0, p.y - ny * w0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
/** Each pitch kind's light in its trail near the ball and at the pitcher's hand: how it is read without a word. */
const KIND_RGB: Readonly<Record<number, string>> = { 0: "255,255,255", 1: "255,122,122", 3: "130,240,170", 4: "126,226,255", 5: "250,214,120" };

/** A ball as it is drawn: where it is in the park, moved on the screen by dx, dy (view px), its radius (view px), and what it leaves behind it. */
export interface ParkBall {
  at: V3;
  dx: number;
  dy: number;
  r: number;
  spin: number;
  /** From the tail to the ball. */
  trails: { pts: { at: V3; r: number }[]; rgb: string; a: number }[];
  /** Easy: a ring closes on the ball as it reaches the plate. */
  ring: { r: number; a: number } | null;
}
function pitchBall(cam: HomerunParkCam, p: Hr5Pitch, u: number, tick: number, still: boolean, ring: boolean): ParkBall | null {
  const px = (v: number) => {
    const at = homerunParkPitch(p, v);
    return { at, r: BALL_M * homerunParkPt(cam, at).k };
  };
  const b = px(u);
  if (homerunParkPt(cam, b.at).y - b.r > cam.h + 4) return null;
  const out: ParkBall = { at: b.at, dx: 0, dy: 0, r: b.r, spin: still ? 0.6 : tick * 0.42, trails: [], ring: null };
  if (!still) {
    const from = Math.max(0, u - (u > 1 ? 0.34 : 0.62));
    const n = 22;
    const pts = Array.from({ length: n + 1 }, (_, i) => px(from + ((u - from) * i) / n));
    out.trails.push({ pts, rgb: "255,255,255", a: u > 1 ? 0.2 : 0.34 }, { pts: pts.slice(n - 13), rgb: KIND_RGB[p.kind] ?? KIND_RGB[0]!, a: u > 1 ? 0.18 : 0.62 });
    if (ring && u > 0.15 && u <= 1) out.ring = { r: b.r + 3 + 24 * (1 - u), a: 0.3 + 0.45 * u };
  }
  return out;
}
function paintBall(ctx: CanvasRenderingContext2D, cam: HomerunParkCam, b: ParkBall): void {
  for (const t of b.trails) {
    trail(
      ctx,
      t.pts.map((q) => ({ ...homerunParkPt(cam, q.at), r: q.r })),
      t.rgb,
      t.a,
    );
  }
  const at = homerunParkPt(cam, b.at);
  if (b.ring) paintRing(ctx, at, b.ring);
  if (b.r > 0) ball(ctx, at.x + b.dx, at.y + b.dy, b.r, b.spin);
}
function paintRing(ctx: CanvasRenderingContext2D, at: Pt, ring: { r: number; a: number }): void {
  ctx.save();
  ctx.strokeStyle = `rgba(255,255,255,${ring.a.toFixed(3)})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(at.x, at.y, ring.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** How far past the plate a last strike comes to rest: half in view at the foot of the screen, whatever its height. */
function restOf(cam: HomerunParkCam, p: Hr5Pitch): number {
  let u = 1;
  while (u < 1.6 && homerunParkPt(cam, homerunParkPitch(p, u)).y < cam.h - 2) u += 0.004;
  return u;
}

/** The strike zone as drawn, at the plate: half its width, half its height and its middle's height (m). */
export const HOMERUN_PARK_ZONE = { hw: ((HOMERUN_ZONE_X1 - HOMERUN_ZONE_X0) / 2) * ZONE_M, hh: ((HOMERUN_ZONE_Y1 - HOMERUN_ZONE_Y0) / 2) * ZONE_M, y: ZONE_Y } as const;
/** The strike zone: the signed picture's four corners, at the plate. */
function paintZone(ctx: CanvasRenderingContext2D, cam: HomerunParkCam, bright: boolean): void {
  const { hw, hh } = HOMERUN_PARK_ZONE;
  const a = homerunParkPt(cam, [-hw, ZONE_Y + hh, 0]);
  const b = homerunParkPt(cam, [hw, ZONE_Y - hh, 0]);
  const n = 0.11 * a.k;
  ctx.save();
  ctx.strokeStyle = `rgba(223,233,255,${bright ? 0.85 : 0.6})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (const [x, y, dx, dy] of [
    [a.x, a.y, n, n],
    [b.x, a.y, -n, n],
    [a.x, b.y, n, -n],
    [b.x, b.y, -n, -n],
  ] as const) {
    ctx.moveTo(x + dx, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + dy);
  }
  ctx.stroke();
  ctx.restore();
}

/* ---------------------------------------------------------------- the swing */

/** The bat through a swing: ticks from its start, the hands' end and which way the barrel points (metres, the park's). */
const BAT_KEYS: readonly { t: number; at: V3; dir: V3 }[] = (
  [
    [0, [-0.24, 1.36, 0.22], [-0.3, 0.84, -0.42]],
    [3.4, [-0.04, 1.2, 0.34], [-0.8, 0.22, 0.42]],
    [HOMERUN_SWING_TICKS, [0.17, 1.02, 0.42], [0.3, -0.1, 0.95]],
    [HOMERUN_SWING_TICKS + 3, [0.33, 1.22, 0.26], [0.84, 0.3, -0.42]],
    [HOMERUN_SWING_TICKS + 7, [0.3, 1.5, 0.02], [-0.35, 0.1, -0.92]],
  ] as [number, V3, V3][]
).map(([t, a, d]) => ({ t, at: [a[2] - 0.98, a[1], 0.12 - a[0]] as V3, dir: unit([d[2], d[1], -d[0]]) }));
function batTip(t: number, share: number): V3 {
  let i = 1;
  while (i < BAT_KEYS.length - 1 && t > BAT_KEYS[i]!.t) i++;
  const a = BAT_KEYS[i - 1]!;
  const b = BAT_KEYS[i]!;
  const u = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t)));
  const d = unit([a.dir[0] + (b.dir[0] - a.dir[0]) * u, a.dir[1] + (b.dir[1] - a.dir[1]) * u, a.dir[2] + (b.dir[2] - a.dir[2]) * u]);
  return [0, 1, 2].map((j) => a.at[j]! + (b.at[j]! - a.at[j]!) * u + d[j]! * 0.86 * share) as unknown as V3;
}

/** Which of the batter's poses shows `k` ticks into his swing (null: not swinging). */
function batterAt(k: number | null, loaded: boolean, low: boolean): Figure {
  const c = HOMERUN_SWING_TICKS;
  if (k === null) return loaded ? "bat-load" : "bat-stance";
  return k < 1 ? "bat-load" : k < c - 1 ? "bat-drop" : k < c + 2 ? (low ? "bat-low" : "bat-swing") : k < c + 5 ? "bat-wrap" : "bat-follow";
}
/** The barrel's sweep: the band it has just covered, clearest behind it. */
function paintSweep(ctx: CanvasRenderingContext2D, cam: HomerunParkCam, k: number | null, low: boolean): void {
  if (k === null || k <= 1 || k >= HOMERUN_SWING_TICKS + 8) return;
  ctx.save();
  const n = 9;
  for (let i = 0; i < n; i++) {
    const t0 = k - 3 + (3 * i) / n;
    const t1 = t0 + 3 / n;
    const at = (t: number, share: number) => {
      const p = batTip(t, share);
      // A low pitch drops the barrel: most as the bat crosses the plate.
      return homerunParkPt(cam, [p[0], p[1] - (low ? 0.42 * Math.max(0, 1 - Math.abs(t - HOMERUN_SWING_TICKS) / 5) : 0), p[2]]);
    };
    const q = [at(t0, 1), at(t1, 1), at(t1, 0.45), at(t0, 0.45)];
    ctx.fillStyle = `rgba(255,226,170,${(0.34 * ((i + 1) / n) ** 2).toFixed(3)})`;
    ctx.beginPath();
    q.forEach((p, j) => (j ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** The swing is one swipe: what the finger has just drawn, thin where it began and broad at the finger. */
function paintSwipe(ctx: CanvasRenderingContext2D, now: number): void {
  const s = homerunV5Ui.swipe;
  if (!s || s.points.length < 2) return;
  const p = s.points;
  const a = Math.max(0, 1 - (now - p[p.length - 1]!.t) / 420);
  if (a <= 0) return;
  const A = p[0]!;
  const B = p[p.length - 1]!;
  const side = (R: number, dir: number) =>
    p.map((q, i) => {
      const before = p[Math.max(0, i - 1)]!;
      const after = p[Math.min(p.length - 1, i + 1)]!;
      const n = Math.hypot(after.x - before.x, after.y - before.y) || 1;
      const w = R * Math.pow(i / (p.length - 1), 0.8) * dir;
      return { x: q.x - ((after.y - before.y) / n) * w, y: q.y + ((after.x - before.x) / n) * w };
    });
  ctx.save();
  const g = ctx.createLinearGradient(A.x, A.y, B.x, B.y);
  g.addColorStop(0, "rgba(255,181,46,0)");
  g.addColorStop(0.45, "rgba(255,194,77,0.55)");
  g.addColorStop(1, "rgba(255,246,220,0.96)");
  for (const [R, k] of [
    [15, 0.2],
    [11.5, 0.24],
    [8, 1],
  ] as const) {
    ctx.globalAlpha = a * k;
    ctx.fillStyle = g;
    ctx.beginPath();
    side(R, 1).forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    side(R, -1).reverse().forEach((q) => ctx.lineTo(q.x, q.y));
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(B.x, B.y, R, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* ------------------------------------------------------------ the round's end */

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const smooth = (a: number, b: number, t: number) => {
  const u = clamp01((t - a) / (b - a));
  return u * u * (3 - 2 * u);
};

/** The win: the floods flare gold, their light crosses over the stands, and the runs glow on the board. */
function paintWin(ctx: CanvasRenderingContext2D, cam: HomerunParkCam, ms: number, still: boolean, full: number): void {
  const flare = still ? 0 : smooth(150, 620, ms) * (1 - smooth(1050, 2300, ms));
  const rest = still ? 1 : smooth(300, 900, ms);
  const foot = boardPt(cam, 0, -3.4);
  const k = foot.k;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const wall = homerunParkPt(cam, [0, 2.7, -54]).y;
  // Three shafts from under the board down to the wall, crossing.
  for (const [x0, x1, w0, w1, a] of [
    [-7.4, 1.8, 1.5, 4.4, 0.24],
    [-0.4, -2.6, 2.4, 5.2, 0.18],
    [7.4, -1.6, 1.5, 4.4, 0.24],
  ] as const) {
    const g = ctx.createLinearGradient(0, foot.y, 0, wall + 22);
    const al = a * (0.54 * rest + 0.92 * flare);
    g.addColorStop(0, `rgba(196,226,255,${al.toFixed(3)})`);
    g.addColorStop(0.7, `rgba(206,232,255,${(al * 0.7).toFixed(3)})`);
    g.addColorStop(1, "rgba(206,232,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(foot.x + (x0 - w0) * k, foot.y);
    ctx.lineTo(foot.x + (x0 + w0) * k, foot.y);
    ctx.lineTo(foot.x + (x1 + w1) * k, wall + 22);
    ctx.lineTo(foot.x + (x1 - w1) * k, wall + 22);
    ctx.closePath();
    ctx.fill();
  }
  if (flare > 0) {
    const top = boardPt(cam, 0, 3.4).y;
    for (const [x, y] of [
      [40, Math.max(34, top - 15)],
      [350, Math.max(34, top - 15)],
    ] as const) {
      glow(ctx, x, y, 136, "232,176,104", 0.82 * flare);
      glow(ctx, x, y, 18, "255,206,120", 0.5 * flare);
      ctx.fillStyle = `rgba(255,204,118,${(0.6 * flare).toFixed(3)})`;
      for (const [len, wide, turn] of [
        [66, 2.4, -0.13],
        [22, 1.8, 1.32],
      ] as const) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(turn);
        ctx.beginPath();
        ctx.moveTo(-len, 0);
        ctx.quadraticCurveTo(0, -wide, len, 0);
        ctx.quadraticCurveTo(0, wide, -len, 0);
        ctx.fill();
        ctx.restore();
      }
    }
    // The light along the foot of the stands: a warm band and a run of small lamps, the seats catching it.
    ctx.save();
    ctx.translate(W / 2, wall - 6);
    ctx.scale(1, 0.17);
    glow(ctx, 0, 0, 280, "255,204,120", 0.78 * flare);
    ctx.restore();
    // And a run of gold light that crosses the stands once, left to right, under the edge of the upper deck.
    const run = (ms - 260) / 1500;
    if (run > 0 && run < 1) {
      const on = Math.min(1, run * 6, (1 - run) * 4);
      ctx.save();
      ctx.translate(-30 + (W + 90) * run, homerunParkPt(cam, [0, 8.2, -65]).y + 16);
      ctx.scale(1, 0.24);
      glow(ctx, 0, 0, 96, "255,196,110", 0.95 * on);
      glow(ctx, 18, 0, 54, "255,224,170", 0.7 * on);
      ctx.restore();
    }
    for (let i = 0; i < 26; i++) glow(ctx, 8 + i * 15, wall - 12 - (i % 3), 5, "255,218,140", 0.85 * flare);
    for (let i = 0; i < 46; i++) {
      const s = Math.sin(i * 91.7) * 43758.5;
      const r = s - Math.floor(s);
      const blink = Math.max(0, Math.sin(ms / 70 + i * 2.4));
      glow(ctx, (i * 61.3) % W, foot.y + 8 + r * (wall - foot.y - 24), 5, "255,246,226", 0.75 * flare * blink);
    }
  }
  for (let i = 0; i < full; i++) {
    const p = boardPt(cam, ...lampAt.run(i, full));
    glow(ctx, p.x, p.y, k * 1.3, "255,224,150", 0.24 * rest + 0.4 * flare);
  }
  ctx.restore();
}

/** How far a loss's dusk has fallen, 0 to 1. */
export const homerunParkDusk = (ms: number, still: boolean): number => (still ? 1 : smooth(120, 1000, ms));
function paintDusk(ctx: CanvasRenderingContext2D, cam: HomerunParkCam, d: number): void {
  ctx.fillStyle = `rgba(6,9,26,${(0.3 * d).toFixed(3)})`;
  ctx.fillRect(-SIDE, -400, W + SIDE * 2, cam.h + 800);
  const v = ctx.createRadialGradient(W * 0.52, cam.h * 0.56, cam.h * 0.16, W * 0.52, cam.h * 0.56, cam.h * 0.62);
  v.addColorStop(0, "rgba(6,9,26,0)");
  v.addColorStop(1, `rgba(6,9,26,${(0.56 * d).toFixed(3)})`);
  ctx.fillStyle = v;
  ctx.fillRect(-SIDE, -400, W + SIDE * 2, cam.h + 800);
  // The stands and the city go darkest; the field keeps its colour.
  const wall = homerunParkPt(cam, [0, 2.7, -54]).y;
  const t = ctx.createLinearGradient(0, wall - 60, 0, wall + 12);
  t.addColorStop(0, `rgba(6,9,26,${(0.24 * d).toFixed(3)})`);
  t.addColorStop(1, "rgba(6,9,26,0)");
  ctx.fillStyle = t;
  ctx.fillRect(-SIDE, -400, W + SIDE * 2, wall + 412);
}
/** A loss: dusk over the park, a warm light left under the runs, and the light on what ended it. */
function paintLoss(ctx: CanvasRenderingContext2D, cam: HomerunParkCam, cause: string, ms: number, still: boolean, spot: Pt | null, board: BoardState, live: boolean): void {
  const d = homerunParkDusk(ms, still);
  ctx.save();
  if (!live) paintDusk(ctx, cam, d);
  ctx.globalCompositeOperation = "lighter";
  const mid = boardPt(cam, 0.6, -2.5);
  ctx.save();
  ctx.translate(mid.x, mid.y);
  ctx.scale(1, 0.19);
  glow(ctx, 0, 0, mid.k * 8.6, "255,212,130", 0.62 * d);
  ctx.restore();
  for (let i = 0; i < board.runs; i++) {
    const p = boardPt(cam, ...lampAt.run(i, board.full));
    glow(ctx, p.x, p.y, p.k * 1.1, "255,218,140", 0.7 * d);
  }
  const plateAt = homerunParkPt(cam, [0.4, 0, 0.1]);
  if (cause === "clock") {
    const b = still ? 0.12 : smooth(200, 700, ms) * (1 - 0.86 * smooth(1000, 2100, ms));
    for (const s of [-1, 1]) {
      const x = s < 0 ? 0 : W;
      const g = ctx.createLinearGradient(x, 60, W / 2 - s * 40, cam.h * 0.7);
      g.addColorStop(0, `rgba(150,214,236,${(0.46 * b).toFixed(3)})`);
      g.addColorStop(1, "rgba(150,214,236,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, cam.h * 0.11);
      ctx.lineTo(x - s * 88, cam.h * 0.78);
      ctx.lineTo(x + s * 60, cam.h * 0.78);
      ctx.lineTo(x + s * 60, cam.h * 0.11);
      ctx.closePath();
      ctx.fill();
    }
    const m = homerunParkPt(cam, [0, 1, MOUND[2]]);
    glow(ctx, m.x, m.y, 70, "255,214,150", 0.4 * b);
    glow(ctx, plateAt.x + 22, plateAt.y + 10, 80, "210,224,250", 0.24 * d);
  } else if (cause === "strikeout") {
    const near = still ? 0 : smooth(120, 420, ms) * (1 - smooth(620, 1500, ms));
    glow(ctx, plateAt.x + 24, plateAt.y - 30, 170, "255,240,226", 0.42 * near + 0.1 * d);
  }
  if (spot && cause === "catch") {
    const b = still ? 0.45 : smooth(120, 520, ms) * (1 - 0.5 * smooth(1100, 2300, ms));
    // Keep the glove readable against the seats even for a deep catch.
    glow(ctx, spot.x, spot.y, 58, "255,214,140", 0.72 * b);
    glow(ctx, spot.x, spot.y, 12, "255,245,215", 0.82 * b);
  }
  ctx.restore();
}

/* ---------------------------------------------------------------- the frame */

function paintPark(ctx: CanvasRenderingContext2D, cam: HomerunParkCam, inn: Hr5Inn, tick: number): void {
  const s = boardState(inn, tick);
  deviceLayer(ctx, `homerun-park9:${cam.h.toFixed(1)}:${sportsSpritesVersion()}:${homerunParkBoardKey(s)}`, (c) => {
    bands(c, cam, 0, W, 0, cam.h);
    if (cam.h > 920) plate(c, cam, "wide");
    plate(c, cam, "park");
    paintBoard(c, cam, s);
  });
}

/** On the play screen the field runs on under the world to the screen's edge: this much more to frame (view px). */
export const homerunParkStage = { foot: 0 };
export const homerunParkView = () => homerunParkCam(hr7View.h + homerunParkStage.foot);

/** Home Run on its play screen (homerunRev 9): 390 wide, as tall as the slot. */
export function drawHomerunPark(ctx: CanvasRenderingContext2D, state: HomerunState, size: CanvasSize): void {
  const scale = size.width > 0 ? size.width / W : 1;
  const h = size.height > 0 ? size.height / scale : HR7_VIEW_H;
  hr7View.h = h;
  const cam = homerunParkView();
  ctx.save();
  ctx.scale(scale, scale);
  try {
    paintPark(ctx, cam, state.inn!, state.tick);
    paintPlay(ctx, cam, state);
  } finally {
    ctx.restore();
  }
}

/** Everything in the park at one moment, in the park's own metres: both views draw this. */
export interface ParkPlay {
  end: ReturnType<typeof roundEndNow>;
  still: boolean;
  /** Into the round's end (ms). */
  ms: number;
  board: BoardState;
  gaps: { fielders: readonly Hr5Fielder[]; hot: number | null; a: number };
  people: { name: Figure; p: V3; flip: boolean }[];
  batter: { pose: Figure; k: number | null; low: boolean };
  /** The strike zone's corners (true: a pitch is on its way). */
  zone: boolean | null;
  /** The light in the pitcher's hand just before he lets go. */
  hand: { at: V3; rgb: string; a: number } | null;
  /** The ball meeting the bat. */
  hit: { at: V3; r: number; a: number } | null;
  /** Lamps on the board that have just come on. */
  blooms: { at: readonly [number, number]; r: number; rgb: string; a: number }[];
  /** Flashes in the seats round a home run. */
  flashes: { at: V3; t: number } | null;
  balls: ParkBall[];
  /** Where a caught ball is held up. */
  spot: V3 | null;
}

export function homerunParkPlay(state: HomerunState, cam: HomerunParkCam, now: number): ParkPlay {
  const inn = state.inn!;
  const end = roundEndNow("homerun");
  const still = reducedMotion() || end?.still === true;
  const plan = homerunInningsPlan(state.seed, inn.level);
  const L = HR_LEVEL_SETTINGS[inn.level];
  // Behind the box the finish stays as it settled (the moment's own clock starts again there).
  const ms = !end ? 0 : end.phase === "finish" && !still ? now - end.startedAt : 1e6;
  // The sim has stopped by the finish: what was still in the air comes down on the finish's own time.
  const tick = state.tick + Math.min(400, Math.round(ms * 0.06));
  const over = inn.endAt > 0;
  const last = inn.hits[inn.hits.length - 1];
  const since = last ? tick - last.at : 1e9;
  const cur = over ? undefined : plan.pitches[inn.i];
  /** The innings ended on this pitch (not on the clock, some way into the next wait). */
  const justOver = over && !!last && inn.endAt === last.at;
  const hitOut = !!last && last.st >= 0 && last.out !== HR5_WHIFF && last.out !== HR5_BALL && last.out !== HR5_STRIKE_CALLED;

  // The fielders: last pitch's places while its ball is out, then this batter's.
  const nowAt = plan.fielders[inn.b ?? Math.min(inn.i, HR5_PLAN_PITCHES - 1)]!;
  const before = last ? plan.fielders[last.fb ?? last.i]! : nowAt;
  // homerunRev 10's next pitch comes sooner: the play is told quicker, and always over before the next wind-up.
  const v10 = L.v10 === true;
  const wait = v10 && last && !over ? inn.release - last.at : 1e9;
  /** The ticks a decided play is shown for. */
  const play = v10 ? Math.min(150, wait - 14) : 150;
  const walk = !last ? 1 : v10 ? clamp01((since - Math.min(90, wait - 60)) / 34) : clamp01((since - 90) / 50);
  const out: ParkPlay = {
    end,
    still,
    ms,
    board: boardState(inn, state.tick),
    gaps: { fielders: over || walk < 0.5 ? before : nowAt, hot: last && last.gap && since < play && (!v10 || over || walk < 0.5) ? last.spray : null, a: over ? 0.9 : 0.35 + 0.65 * Math.abs(walk * 2 - 1) },
    people: [],
    batter: { pose: "bat-stance", k: null, low: false },
    zone: null,
    hand: null,
    hit: null,
    blooms: [],
    flashes: null,
    balls: [],
    spot: null,
  };

  // Lamps that have just come on: a short bloom, so the count's change is seen.
  if (last && since < 34 && !still) {
    const at = last.out === HR5_BALL ? lampAt.b(inn.balls - 1) : last.out === HR5_WHIFF || last.out === HR5_STRIKE_CALLED || last.out === HR5_FOUL ? (inn.strikes > 0 ? lampAt.s(inn.strikes - 1) : lampAt.o(inn.outs - 1)) : last.out === HR5_OUT_CAUGHT || last.out === HR5_CHOICE ? lampAt.o(inn.outs - 1) : null;
    if (at && at[0] > -7 && !out.board.line) out.blooms.push({ at, r: 26, rgb: "255,255,255", a: 0.8 * (1 - since / 34) });
    for (let i = Math.max(0, inn.runs - last.runs); i < out.board.runs; i++) out.blooms.push({ at: lampAt.run(i, out.board.full), r: 20, rgb: "255,226,150", a: 0.95 * (1 - since / 34) });
  }

  const stand = (name: Figure, p: V3, flip = false): void => {
    out.people.push({ name, p, flip });
  };
  const step = Math.floor(tick / 6) % 2 ? "fld-run0" : "fld-run1";
  nowAt.forEach((f, i) => {
    const b = before[i]!;
    const w = over ? 0 : walk * walk * (3 - 2 * walk);
    const p0 = homerunParkAt(b.spray + (f.spray - b.spray) * w, b.feet + (f.feet - b.feet) * w);
    const hold = v10 && last ? Math.max(flightTicks(last) + 8, Math.min(130, wait - 30)) : 130;
    const catches = last && last.out === HR5_OUT_CAUGHT && i === last.c && (over || since < hold);
    if (v10 && last && last.out === HR5_OUT_CAUGHT && i === last.c && !over && since >= hold && since < hold + 18) {
      // Back from where he caught it to this batter's place.
      const from = catchAt(last);
      const g = (since - hold) / 18;
      const p1: V3 = [from[0] + (p0[0] - from[0]) * g, 0, from[2] + (p0[2] - from[2]) * g];
      return stand(still ? "fld-ready" : step, p1, p0[0] > from[0]);
    }
    if (!catches || !last) {
      const moving = !over && !still && walk > 0.02 && walk < 0.98 && Math.abs(f.spray - b.spray) > 25;
      return stand(moving ? step : "fld-ready", p0, moving && f.spray < b.spray);
    }
    // The catch: he runs under it, takes it, and holds it up; at the wall he goes up for it.
    const to = catchAt(last);
    const T = flightTicks(last);
    const u = clamp01((since + 4) / T);
    const e = u * u * (3 - 2 * u);
    const p: V3 = [p0[0] + (to[0] - p0[0]) * e, 0, p0[2] + (to[2] - p0[2]) * e];
    const wall = last.feet >= hr5Fence(last.spray) - 12;
    if (u < 0.86 && Math.abs(to[0] - p0[0]) + Math.abs(to[2] - p0[2]) > 0.7) stand(step, p, to[0] > p0[0]);
    else if (wall && since < T + 16) stand("fld-leap", p);
    else stand(u < 0.86 ? "fld-ready" : "fld-hold", p);
    if (since >= T) out.spot = [p[0] + 0.34, HOLD_UP, p[2]];
  });

  // The runners: on a decided hit they run from where they were to where it sent them.
  const runT = last ? clamp01(since / (v10 ? Math.min(90, wait - 36) : 90)) : 1;
  const seen = (p: V3) => {
    const q = homerunParkPt(cam, p);
    return p[2] < -13 && q.x > -40 && q.x < W + 40;
  };
  const legs = Math.floor(tick / 5) % 2 ? "run-0" : "run-1";
  if (last && runT < 1) {
    for (const m of hr5Moves(hr5BasesBefore(inn, inn.hits.length - 1), last)) {
      const s = m.from + (m.to - m.from) * (1 - (1 - runT) * (1 - runT));
      const p = onPath(m.from === 2 && runT < 0.1 ? 2.3 : s);
      // He runs right to first, and left from there to third.
      if (seen(p)) stand(still ? "run-0" : legs, p, s < 1);
    }
  } else if (out.board.bases & 2) stand("run-stand", onPath(2.3));

  // The pitcher: set, his leg up, the stride, the throw on the release's tick, and his follow-through.
  let pose: Figure = "pit-after";
  let tell = 0;
  if (cur) {
    const t = tick - inn.release;
    const w = t / HOMERUN_WINDUP_TICKS;
    const low = !!cur.slot;
    pose = w < -0.72 ? "pit-set" : w < -0.34 ? "pit-lift" : t < -4 ? "pit-stride" : t < 12 ? (low ? "pit-low" : "pit-throw") : "pit-after";
    if (t > 60) pose = "pit-set";
    tell = t < -16 || t > 5 ? 0 : t < 0 ? smooth(-16, -5, t) : 1 - t / 5;
  } else if (over && !justOver) pose = "pit-set";
  // He watches the ball he has just thrown go before he sets himself again.
  if (pose === "pit-set" && last && since < 44) pose = "pit-after";
  // Hold the release in the signed contact finish, including the low slot.
  if (justOver && hitOut && end) pose = plan.pitches[last.i]?.slot ? "pit-low" : "pit-throw";
  stand(pose, MOUND);
  out.people.sort((a, b) => a.p[2] - b.p[2]);
  if (cur && tell > 0 && !still) out.hand = { at: HANDS[cur.slot ? 1 : 0]!, rgb: KIND_RGB[cur.kind] ?? KIND_RGB[0]!, a: 0.75 * tell };

  if (!(hitOut && since < play)) out.zone = !!cur && tick >= inn.release - 12;

  // The batter.
  const st = inn.st >= 0 && cur ? inn.st : last && last.st >= 0 && tick - last.st < (v10 ? 80 : 96) ? last.st : null;
  const swung = justOver && last.st >= 0 ? last.st : st;
  const gone = swung === null ? 0 : over ? Math.min(tick - swung, 40) : tick - swung;
  // A ball met holds the bat out over the plate for a few ticks as it flies (signed).
  const k = swung === null ? null : hitOut && gone > HOMERUN_SWING_TICKS ? Math.max(HOMERUN_SWING_TICKS, gone - 7) : gone;
  const low = ((cur && inn.st >= 0 ? cur : last ? plan.pitches[last.i] : undefined)?.plateY ?? 0) > ZONE_CY;
  // The swing that ends the round is held, bat out over the plate (signed).
  const held = justOver && hitOut && k !== null && k >= HOMERUN_SWING_TICKS - 1;
  out.batter = { pose: held ? (low ? "bat-low" : "bat-swing") : batterAt(k, !!cur && tick >= inn.release - 10, low), k: held || (k !== null && k < gone) ? null : k, low };

  // The batted ball and its trail.
  if (hitOut && last && (since < play || over)) {
    const p = plan.pitches[last.i]!;
    const T = flightTicks(last);
    const px = (v: number) => {
      const at = batted(p, last, v);
      return { at, r: Math.max(2.3, BALL_M * homerunParkPt(cam, at).k) };
    };
    if (since < 7 && !still) out.hit = { at: batted(p, last, 0), r: 22 + 44 * (last.q / 1000), a: 0.95 * (1 - since / 7) };
    const b: ParkBall = { at: batted(p, last, since), dx: 0, dy: 0, r: 0, spin: still ? 0 : tick * 0.3, trails: [], ring: null };
    const fade = clamp01(1 - (since - T) / 26);
    if (!still && fade > 0) {
      const to = Math.min(since, T);
      const from = Math.max(0, to - 34);
      b.trails.push({ pts: Array.from({ length: 23 }, (_, i) => px(from + ((to - from) * i) / 22)), rgb: "255,250,244", a: 0.62 * fade });
    }
    if (since < T || last.out === HR5_HOMER || last.out === HR5_OUT_CAUGHT) {
      if (last.out !== HR5_FOUL || since < T) b.r = last.out === HR5_OUT_CAUGHT && since >= T ? 2 : px(since).r;
      if (last.out === HR5_HOMER && since >= T && since < T + 70 && !still) out.flashes = { at: batted(p, last, T), t: since - T };
    } else if (last.out !== HR5_FOUL && since < T + 44) {
      // On the grass it runs on a little and dies.
      const a = homerunParkPt(cam, batted(p, last, T));
      const b0 = homerunParkPt(cam, batted(p, last, T - 3));
      const g = 1 - Math.pow(1 - (since - T) / 44, 2);
      b.dx = (a.x - b0.x) * 3 * g;
      b.dy = (a.y - b0.y) * 0.4 * g - Math.abs(Math.sin(g * 9)) * 5 * (1 - g);
      b.r = px(T).r;
      b.spin = tick * 0.3;
    }
    if (b.r > 0 || b.trails.length) out.balls.push(b);
  }

  // The pitch coming in, and, let through or missed, on past the plate.
  if (cur && tick >= inn.release) {
    const b = pitchBall(cam, cur, (tick - inn.release) / cur.flight, tick, still, L.ring === true);
    if (b) out.balls.push(b);
  } else if (last && !hitOut && (since < 60 || justOver)) {
    // The innings' last strike goes on by the plate and comes to rest at the viewer's feet.
    const u = (tick - last.rel) / plan.pitches[last.i]!.flight;
    const rest = over ? restOf(cam, plan.pitches[last.i]!) : 9;
    const b = pitchBall(cam, plan.pitches[last.i]!, Math.min(rest, u), u > rest ? 7 : tick, false, false);
    // Past the plate it comes up at the viewer, larger than its flight alone would make it (signed); nothing can meet it now.
    if (b && over && u > 1 && rest > 1) {
      const near = 1 + 0.6 * Math.min(1, (u - 1) / (rest - 1));
      b.r *= near;
      for (const t of b.trails) t.pts = t.pts.map((q) => ({ ...q, r: q.r * near }));
    }
    // Its light goes as it lies there; a trace is left by the ball (signed).
    if (b && over && u > rest) {
      const gone = smooth(300, 1300, ms);
      for (const t of b.trails) {
        t.a *= 1 - 0.55 * gone;
        t.pts = t.pts.slice(-Math.round(22 - 12 * gone));
      }
    }
    if (b) out.balls.push(b);
  }
  return out;
}

/**
 * Everything that moves in the park: the count's lamps, the players, both balls, the swipe and the round's end. Over the
 * live 3D park (`live`) only the light is painted: the people, the grass, the zone's corners and the balls are its own.
 */
function paintPlay(ctx: CanvasRenderingContext2D, cam: HomerunParkCam, state: HomerunState, live = false): void {
  const now = typeof performance === "undefined" ? 0 : performance.now();
  const v = homerunParkPlay(state, cam, now);
  const { still, ms, end } = v;
  const shine = (at: Pt, r: number, rgb: string, a: number) => {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    glow(ctx, at.x, at.y, r, rgb, a);
    ctx.restore();
  };
  ctx.save();
  try {
    for (const b of v.blooms) shine(boardPt(cam, b.at[0], b.at[1]), b.r, b.rgb, b.a);
    if (!live) {
      paintGaps(ctx, cam, v.gaps.fielders, v.gaps.hot, v.gaps.a);
      for (const p of v.people) person(ctx, cam, p.name, p.p, p.flip);
    }
    if (v.hand) shine(homerunParkPt(cam, v.hand.at), 17, v.hand.rgb, v.hand.a);
    if (v.zone !== null && !live) paintZone(ctx, cam, v.zone);
    if (!still) paintSweep(ctx, cam, v.batter.k, v.batter.low);
    if (!live) batterPose(ctx, cam, v.batter.pose);
    if (v.hit) shine(homerunParkPt(cam, v.hit.at), v.hit.r, "255,250,232", v.hit.a);
    for (const b of v.balls) {
      if (!live) paintBall(ctx, cam, b);
      else if (b.ring) paintRing(ctx, homerunParkPt(cam, b.at), b.ring);
    }
    if (v.flashes) {
      // Where a home run comes down, the seats around it go up with flashes.
      const b = homerunParkPt(cam, v.flashes.at);
      const t = v.flashes.t;
      for (let i = 0; i < 14; i++) {
        const on = Math.max(0, Math.sin(t * 0.45 + i * 1.9)) * (1 - t / 70);
        shine({ ...b, x: b.x + Math.sin(i * 7.1) * 44, y: b.y + Math.cos(i * 4.3) * 17 }, 7, "255,244,214", 0.95 * on);
      }
    }
    if (!end) paintSwipe(ctx, now);
    if (end) {
      if (end.outcome.result === "win") paintWin(ctx, cam, ms, still, v.board.full);
      else paintLoss(ctx, cam, end.outcome.cause, ms, still, v.spot && homerunParkPt(cam, v.spot), v.board, live);
    }
  } finally {
    ctx.restore();
  }
}

/** The light over the live 3D park (src/lib/three/games/homerun3dPark.ts). */
export function homerunParkOverlay(ctx: CanvasRenderingContext2D, state: HomerunState, size: CanvasSize): void {
  const scale = size.width > 0 ? size.width / W : 1;
  ctx.save();
  ctx.scale(scale, scale);
  try {
    paintPlay(ctx, homerunParkView(), state, true);
  } finally {
    ctx.restore();
  }
}

/** The park past the play view's edges (a computer, a tablet, behind the header): the same picture, wider. */
export function homerunParkScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView): void {
  const cam = homerunParkView();
  bands(ctx, cam, view.left - 2, view.right + 2, Math.min(view.top, 0) - 2, view.bottom + 2);
  plate(ctx, cam, "wide");
}

/* Below the world (the strip every arcade screen keeps at its foot) and, on a wide screen, beside it, the field, the bat,
 * a runner and the finish's light run on, so what moves is drawn there too. */
let beyond: { ctx: CanvasRenderingContext2D; m: DOMMatrix; view: ArenaSceneView } | null = null;
let beyondKey = "";
let seen: HomerunState | null = null;
const SEAM = 4;
function paintBeyond(state: HomerunState | null): void {
  if (!beyond) return;
  const { ctx, m, view } = beyond;
  const top = Math.max(view.top, view.boxTop ?? 0);
  ctx.save();
  ctx.setTransform(m);
  ctx.beginPath();
  if (view.left < 0) ctx.rect(view.left, top, SEAM - view.left, view.bottom - top);
  if (view.right > W) ctx.rect(W - SEAM, top, view.right - W + SEAM, view.bottom - top);
  if (view.bottom > hr7View.h) ctx.rect(view.left, hr7View.h - SEAM, view.right - view.left, view.bottom - hr7View.h + SEAM);
  ctx.clip();
  homerunParkScene(ctx, view);
  if (state?.inn) paintPlay(ctx, homerunParkView(), state);
  ctx.restore();
}
/** The play screen's layer round the world (ArcadeArenaSlot's ambient). */
export const homerunParkAmbient: ArenaAmbient = {
  region: "all",
  draw(ctx, view) {
    beyond = { ctx, m: ctx.getTransform(), view };
    beyondKey = "";
    // Redrawn once the round is over (its frames may have stopped), it keeps the evening it ended in.
    paintBeyond(roundEndNow("homerun") ? seen : null);
  },
};
/** The stage's frame carried on past the world's edges, repainted only while something there moves. */
export function homerunParkBeyond(state: HomerunState): void {
  if (!beyond || !state.inn) return;
  if (!(beyond.ctx.canvas as HTMLCanvasElement).isConnected) {
    beyond = null;
    return;
  }
  seen = state;
  const inn = state.inn;
  const last = inn.hits[inn.hits.length - 1];
  const end = roundEndNow("homerun");
  const ms = end ? Math.min(4000, performance.now() - end.startedAt) : -1;
  const busy = inn.st >= 0 || (!!last && state.tick - last.at < 150);
  const key = `${sportsSpritesVersion()}:${busy ? state.tick : inn.i}:${end?.phase === "finish" ? Math.round(ms) : end ? "end" : ""}`;
  if (key === beyondKey) return;
  beyondKey = key;
  paintBeyond(state);
}
