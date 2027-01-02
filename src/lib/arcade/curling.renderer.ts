/**
 * Curling's art (display only; never imported by the sim or the server): the broadcast view from behind the thrower,
 * looking down the whole sheet in perspective to the far house, the near house cut by the bottom of the screen; a
 * top-down inset of the far house (top right) shows exactly where every stone sits.
 *
 * The arena (roof lights, the lit gallery, the boards' LED strips, the neighbouring sheets, the pebbled ice and the
 * lights' reflections on it) is painted once per canvas size into a cached layer; each frame draws only the stones,
 * the broom, the HUD chips and the inset over it. No curl line is ever drawn: reading the ice is the game.
 *
 * curlRev 2 (31 Oct 2026) draws a shorter world (390 × 540, CURL_VIEW_V2: the same camera with the arena's top and the
 * near house's ice cropped, so the world fills the width of a 375 × 667 phone), the stone at its start on the near hog
 * line with arrows to slide it, a straight aiming line from the stone to the broom (where it is released towards, not
 * the curl), the brushers on the side being brushed and a larger stone chip. Every view is chosen by the state's rev.
 *
 * curlRev 3 (1 Nov 2026, "prepare the shot") draws curlRev 2's view with two aids the stage works out (CurlAim `zone`
 * and `path`, from the sim's pure helpers curlDrawZone and curlAimPath): a faint aim line along the first third of
 * the stone's path for the chosen start, target and turn, in place of the straight dashed line, and the weight meter
 * on the right (weightMeter): the draw zone marked (the weights that bring an unswept stone to rest in the house), its
 * tee mark, the swipe filling it live and a tick where the last throw was released.
 */
import type { CanvasSize } from "./engine";
import { NO_LOOK, type GameLook } from "./skins/look";
import { curlStoneSkin, DEFAULT_RINK, neonRinkArena, neonRinkCacheTag, neonRinkIce, neonRinkPalette, neonStroke, paintSkinStone } from "./skins/curling.skins";
import type { ArenaAmbient, ArenaSceneView } from "./arenaScene.renderer";
import { artHash, reducedMotion } from "./art.renderer";
import { arcadeReducedEffects } from "../fx/lowEnd";
import {
  CURL_FX_RING_TICKS,
  CURL_FX_STROKE_TICKS,
  CURL_FX_VERDICT_TICKS,
  CURL_FX_ZOOM_MS as CURL_FX_ZOOM_MS_R,
  CURL_FX_BANKED_MS,
  curlEndCounting,
  curlEndLit,
  curlEndOutcome,
  curlEndZoom,
  type CurlFxTracker,
} from "./curlingFx";
import { sportsSprite, sportsSpritesVersion } from "./sportsSprites";
import { CURL_CAM_AIM, CURL_CAM_AIM_V5, CURL_CAM_HOUSE, CURL_RAIL_Z, curlGround, curlPose, curlShot, type CurlPose, type CurlShot } from "./curlingView";
import { roundEndNow } from "@/lib/roundEnd/moment";
import { curlHallFixed, curlHallFrame, curlHallView, drawCurlPower, drawCurlScreen, paintCurlHall, paintCurlHallFrame, type CurlHallCam, type CurlHallFrame, type CurlHallPaint } from "./curlingHall.renderer";
import { noteHud } from "./hudPlacement";
import type { Curl9Aids, CurlGuide } from "./curlingGuide";
import { drawCurlGuideHud } from "./curlingGuide.renderer";
import {
  BACK_FAR,
  BACK_NEAR,
  BUTTON_R,
  CU,
  CURL_AIM,
  CURL_START_MAX,
  CURL_DONE,
  CURL_OPP_SHOW,
  CURL_OPP_TRAVEL,
  CURL_SLIDE,
  CURL_TRAVEL,
  curlHeldAt,
  CURLING_H,
  CURLING_H_V5,
  curlNextRed,
  curlRedPath,
  curlRedIntent,
  CURLING_H_V2,
  CURLING_H_V4,
  CURLING_STONES,
  curlStonesFor,
  CURLING_W,
  EIGHT_FOOT_R,
  FOUR_FOOT_R,
  HOG_FAR,
  HOG_NEAR,
  HOUSE_R,
  SHEET_HALF_W,
  STONE_R,
  SWEEP_MAX,
  TEAM_MINE,
  TEE_NEAR,
  type CurlingState,
} from "./curling";

/* ============================== Projection ============================== */

/** The camera: CAM_Y cm along the sheet (behind the near house), FOCAL px a unit of x ÷ depth, HF = height × FOCAL. */
const CAM_Y = TEE_NEAR + 2025;
const FOCAL = 2200;
const HF = 1_551_000;
const HORIZON = -22;
const CX = CURLING_W / 2;
/** Neighbouring sheets sit this far apart (cm, centre to centre). */
const SHEET_PITCH = 505;

/**
 * A view of the sheet (display only): the world's size and the horizon's height. curlRev 2's is the same camera as
 * curlRev 1's 90 px higher on a world 180 px shorter (the arena's top and the ice nearest the camera cropped).
 */
export interface CurlView {
  rev: number;
  w: number;
  h: number;
  horizon: number;
  /** The neighbouring sheets' dimming. */
  dim: number;
  /** The camera (curlRev 4's view only; the others use CAM_Y, FOCAL and HF): its place along the sheet, focal, height × focal. */
  camY?: number;
  focal?: number;
  hf?: number;
  /** curlRev 5's cameras (curlingView.ts curlGround): the place across the sheet (cm), the column it stands on, the pitch's cosine. */
  camX?: number;
  cx?: number;
  tilt?: number;
  /** curlRev 5: which camera this is; the running stone's moves every tick, so its picture is never cached. */
  shot?: CurlShot;
  /** curlRev 7: this camera is drawn in the signed arena (curlingHall.renderer.ts). */
  hall?: CurlHallCam;
}
export const CURL_VIEW_V1: CurlView = { rev: 1, w: CURLING_W, h: CURLING_H, horizon: HORIZON, dim: 0.42 };
export const CURL_VIEW_V2: CurlView = { rev: 2, w: CURLING_W, h: CURLING_H_V2, horizon: HORIZON - 90, dim: 0.3 };
/**
 * curlRev 4's view (3 Nov 2026, display only; Joe's audit): the near house behind the thrower took about a quarter of the
 * screen while the far house was small. A longer lens from a little further back on a taller world (390 × 640): the far
 * house is about 1.4 times as wide, the stone's path from the near hog line (world row 540) to the house gets 340 rows
 * instead of 300, and only the top of the near house shows, below the In / Out / Throw row (CURL_TURN_ROW_TOP is worked
 * out from this view). Every input that reads the view (the broom, the start slide, the sweep side) reads it.
 */
export const CURL_VIEW_V4: CurlView = { rev: 4, w: CURLING_W, h: CURLING_H_V4, horizon: -163, dim: 0.3, camY: 5863, focal: 3204, hf: 2_129_000 };
/** The view a state's (or a stored round's) curlRev draws. */
/**
 * curlRev 5's 2D view (the signed redesign, Dec 2026; display only): curlRev 4's camera on a taller world (390 × 720),
 * so the world reaches the In / Out / Throw row at the bottom of a 390 × 844 phone, as the signed mockup's arena does.
 */
export const CURL_VIEW_V5: CurlView = { ...CURL_VIEW_V4, rev: 5, h: CURLING_H_V5 };
export function curlViewFor(rev: number | null | undefined): CurlView {
  return (rev ?? 1) >= 5 ? CURL_VIEW_V5 : (rev ?? 1) >= 4 ? CURL_VIEW_V4 : (rev ?? 1) >= 2 ? CURL_VIEW_V2 : CURL_VIEW_V1;
}

const viewOf = (pose: CurlPose, shot: CurlShot): CurlView => ({ ...CURL_VIEW_V5, ...curlGround(pose, CURLING_W, CURLING_H_V5), shot });
/** The aiming camera, for the stage: a finger on the house is a place on the sheet. */
export const CURL_VIEW_AIM = viewOf(CURL_CAM_AIM, "aim");
const VIEW_AIM_V5 = viewOf(CURL_CAM_AIM_V5, "aim");
const VIEW_HOUSE = viewOf(CURL_CAM_HOUSE, "house");
/** The view a state is drawn through: a fixed one to curlRev 4, curlRev 5's cameras after (curlingView.ts). */
export function curlStateView(s: CurlingState): CurlView {
  if (s.rev < 5) return curlViewFor(s.rev);
  const shot = curlShot(s);
  if (s.rev >= 9 && !s.over) return curlHallView(s, null, 0);
  return shot === "aim" ? (s.rev >= 7 ? CURL_VIEW_AIM : VIEW_AIM_V5) : shot === "house" ? VIEW_HOUSE : viewOf(curlPose(s), "throw");
}

/** How flat a circle on the ice looks at y (its height on screen over its width). */
const curlFlat = (y: number, v: CurlView): number => (v.shot ? v.hf! / v.focal! / Math.max(60, v.camY! - y) : 0.42);

/** A sheet point (cm) on screen (world px); k is the px per cm across at that depth. */
export function curlProject(x: number, y: number, v: CurlView = CURL_VIEW_V1): { sx: number; sy: number; k: number } {
  const z = Math.max(60, (v.camY ?? CAM_Y) - y);
  const f = v.focal ?? FOCAL;
  return { sx: (v.cx ?? CX) + ((x - (v.camX ?? 0)) * f) / z, sy: v.horizon + (v.hf ?? HF) / z, k: f / z };
}

/** A screen point (world px) back on the sheet (cm); null above the far boards. */
export function curlUnproject(sx: number, sy: number, v: CurlView = CURL_VIEW_V1): { x: number; y: number } | null {
  if (sy <= v.horizon + 1) return null;
  const z = (v.hf ?? HF) / (sy - v.horizon);
  return { x: ((sx - CX) * z) / (v.focal ?? FOCAL), y: (v.camY ?? CAM_Y) - z };
}

/** The far house on screen (world px) in a view: its centre and its across-radius, for the stage's broom drag. */
export function curlFarHouse(v: CurlView): { sx: number; sy: number; rx: number; top: number; bottom: number } {
  const c = curlProject(0, 0, v);
  return { sx: c.sx, sy: c.sy, rx: HOUSE_R * c.k, top: curlProject(0, -HOUSE_R, v).sy - 18, bottom: curlProject(0, HOUSE_R, v).sy + 26 };
}
export const CURL_FAR_HOUSE = curlFarHouse(CURL_VIEW_V1);

/** The inset (top right): its box (world px) and its scale (px a cm), centred on the far tee. */
export const CURL_INSET = { x: 262, y: 10, w: 120, h: 120, scale: 120 / 2 / 205 };
/**
 * curlRev 4's inset (the Sports overhaul, 15 Nov 2026, display and tap mapping only): larger (138 px square) on a solid
 * panel. Older views keep CURL_INSET: in curlRev 2 and 3's view the larger box would cover the far house's right edge.
 */
export const CURL_INSET_V4 = { x: 246, y: 6, w: 138, h: 138, scale: 138 / 2 / 205 };
/** The inset a revision draws (and its taps map through). */
/** curlRev 5's inset (the signed mockup): small, top left under the STONE chip, 12 px in and 56 px down, 96 px square. */
export const CURL_INSET_V5 = { x: 12, y: 56, w: 96, h: 96, scale: 96 / 2 / 205 };
/** curlRev 7's: the house on the arena's hanging screen, top left (the signed picture); its gold frame is 3 px round it. */
export const CURL_INSET_V7 = { x: 17, y: 19, w: 82, h: 82, scale: 82 / 2 / 205 };
export function curlInsetFor(rev: number | null | undefined): typeof CURL_INSET {
  return (rev ?? 1) >= 7 ? CURL_INSET_V7 : (rev ?? 1) >= 5 ? CURL_INSET_V5 : (rev ?? 1) >= 4 ? CURL_INSET_V4 : CURL_INSET;
}

/** An inset point (world px) as sheet cm, or null outside the inset (curlRev 4's larger one with its rev). */
export function curlInsetToSheet(px: number, py: number, rev?: number | null): { x: number; y: number } | null {
  const i = curlInsetFor(rev);
  if (px < i.x || px > i.x + i.w || py < i.y || py > i.y + i.h) return null;
  // Top down with the far end up: up the screen is further down the sheet (smaller y).
  return { x: (px - (i.x + i.w / 2)) / i.scale, y: (py - (i.y + i.h / 2)) / i.scale };
}

/** Screen px a cm across at the far house (the broom drag's step). */
export const CURL_PX_PER_CM_FAR = curlProject(0, 0).k;

/* ================================ Palette ================================ */

const ICE = "#E9F1F6";
const ICE_FAR = "#B9C9D6";
const RING_BLUE = "#1F5FB8";
const RING_RED = "#C8202E";
const GOLD = "#E8B53A";
const GOLD_HI = "#FFE29A";
const RED = "#C42A2E";
const RED_HI = "#FF8A80";

/* ============================ The static layer ============================ */

let cache: { canvas: HTMLCanvasElement; w: number; h: number; rev: number; key: string } | null = null;

/** The look this draw uses (wave 2 skins): set by drawCurling / curlingScene for their length, the default otherwise. */
let L: GameLook = NO_LOOK;
/** The sheet's colours: the default's, or the Neon Rink's. */
const sheetPal = () => (L.world ? neonRinkPalette() : DEFAULT_RINK);

/** One sheet's ice, rings and lines, centred `offset` cm across. */
function sheet(ctx: CanvasRenderingContext2D, offset: number, dim: number, v: CurlView, moving = false): void {
  const P = (x: number, y: number) => curlProject(x, y, v);
  const near = BACK_NEAR + 300;
  const far = BACK_FAR - 120;
  const q = [P(offset - SHEET_HALF_W, far), P(offset + SHEET_HALF_W, far), P(offset + SHEET_HALF_W, near), P(offset - SHEET_HALF_W, near)];
  const g = ctx.createLinearGradient(0, q[0]!.sy, 0, v.h);
  const pal = sheetPal();
  g.addColorStop(0, pal.iceFar);
  g.addColorStop(0.35, pal.iceMid);
  g.addColorStop(1, pal.ice);
  ctx.save();
  ctx.beginPath();
  q.forEach((p, i) => (i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy)));
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  if (L.world) neonRinkIce(ctx, q[0]!.sy, v.w, v.h);
  // Both houses, their rings about this sheet's centre line.
  {
    for (const cy of [0, TEE_NEAR]) {
      for (const [r, fill, edge] of [
        [HOUSE_R, pal.house[0], pal.ring[0]],
        [EIGHT_FOOT_R, pal.house[1], pal.ring[1]],
        [FOUR_FOOT_R, pal.house[2], pal.ring[2]],
        [BUTTON_R, pal.house[3], pal.ring[3]],
      ] as const) {
        ctx.beginPath();
        for (let i = 0; i <= 64; i++) {
          const a = (i / 64) * Math.PI * 2;
          const p = P(offset + Math.cos(a) * r, cy + Math.sin(a) * r);
          if (i === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        }
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        if (edge) neonStroke(ctx, edge, Math.max(1, 5 * P(offset, cy).k));
        else if (!L.world) {
          // A crisp painted rim (the default rink), seen through the ice.
          ctx.strokeStyle = "rgba(16,28,52,0.32)";
          ctx.lineWidth = Math.max(0.5, 1.4 * P(offset, cy).k);
          ctx.stroke();
        }
      }
    }
  }
  // The rings are paint under the ice (the default rink): a thin clear veil of ice over them, the pebble on top.
  if (!L.world) {
    ctx.fillStyle = "rgba(244,249,252,0.1)";
    ctx.fillRect(-400, q[0]!.sy, v.w + 800, v.h + 400);
  }
  const across = (y: number, colour: string, w: number) => {
    const a = P(offset - SHEET_HALF_W, y);
    const b = P(offset + SHEET_HALF_W, y);
    ctx.strokeStyle = colour;
    ctx.lineWidth = Math.max(0.5, w * a.k);
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.stroke();
  };
  across(0, pal.line, 1.3);
  across(BACK_FAR, pal.line, 1.3);
  across(TEE_NEAR, pal.line, 1.3);
  if (pal.glowHog) {
    ctx.save();
    ctx.shadowColor = pal.hog;
    ctx.shadowBlur = moving ? 0 : 5;
  }
  across(HOG_FAR, pal.hog, 10);
  across(HOG_NEAR, pal.hog, 10);
  if (pal.glowHog) ctx.restore();
  // The centre line.
  const c0 = P(offset, BACK_FAR - 120);
  const c1 = P(offset, near);
  ctx.strokeStyle = pal.centre;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(c0.sx, c0.sy);
  ctx.lineTo(c1.sx, c1.sy);
  ctx.stroke();
  // Pebble: fine frozen droplets, denser and softer far away.
  for (let i = 0; i < (moving ? 0 : 1400); i++) {
    const u = artHash(i, 11 + offset) / 4294967296;
    const v = artHash(i, 23 + offset) / 4294967296;
    const y = far + (near - far) * Math.sqrt(v);
    const x = offset + (u * 2 - 1) * SHEET_HALF_W;
    const p = P(x, y);
    ctx.fillStyle = i % 3 ? pal.pebble[0] : pal.pebble[1];
    ctx.fillRect(p.sx, p.sy, Math.max(0.5, p.k * 1.4), Math.max(0.5, p.k * 1.1));
  }
  // Behind a running stone: the same droplets, only those near the camera (they show how fast it runs).
  if (moving && offset === 0) {
    const lane = 40;
    const from = Math.floor((v.camY! - 1400) / lane);
    for (let row = Math.max(Math.ceil(far / lane), from); row * lane < v.camY! - 90; row++) {
      for (let i = 0; i < 7; i++) {
        const h = artHash(row + 500, i);
        const p = P(((h % 1000) / 500 - 1) * SHEET_HALF_W, row * lane + ((h >>> 12) % lane));
        ctx.fillStyle = i % 3 ? pal.pebble[0] : pal.pebble[1];
        ctx.fillRect(p.sx, p.sy, Math.max(0.5, p.k * 1.4), Math.max(0.5, p.k * 1.1));
      }
    }
  }
  // The main sheet's depth (the default rink): the sheen and the roof lights' long reflections (iceDepth).
  if (!L.world && offset === 0) iceDepth(ctx, offset, v, far, near, moving);
  // The neighbouring sheets' roof-light reflections: soft streaks down the ice.
  for (const lx of !moving && pal.reflections && (L.world || offset !== 0) ? [-120, 120] : []) {
    for (const ly of [300, 1300, 2300]) {
      const p = P(offset + lx, ly);
      const r = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, 70 * p.k + 6);
      r.addColorStop(0, "#FFFFFF55");
      r.addColorStop(1, "#FFFFFF00");
      ctx.fillStyle = r;
      ctx.save();
      ctx.translate(p.sx, p.sy);
      ctx.scale(0.45, 1.6);
      ctx.translate(-p.sx, -p.sy);
      ctx.fillRect(p.sx - 90 * p.k - 8, p.sy - 90 * p.k - 8, 180 * p.k + 16, 180 * p.k + 16);
      ctx.restore();
    }
  }
  if (dim > 0) {
    ctx.fillStyle = `rgba(10,16,28,${dim})`;
    // Clipped to this sheet: the whole of it, out past the world's edges (the scene beyond) as well.
    ctx.fillRect(-400, -400, v.w + 800, v.h + 800);
  }
  ctx.restore();
  // The side boards and their LED strips (the default rink: a solid dark board, its lit top edge, so the sheet glows
  // by contrast).
  for (const side of L.world ? [] : [-1, 1]) {
    const e0 = offset + side * (SHEET_HALF_W + 1);
    const e1 = offset + side * (SHEET_HALF_W + 18);
    const qa = [P(e0, far), P(e1, far), P(e1, near), P(e0, near)];
    ctx.fillStyle = "#070A11";
    ctx.beginPath();
    qa.forEach((pt, i) => (i ? ctx.lineTo(pt.sx, pt.sy) : ctx.moveTo(pt.sx, pt.sy)));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(190,212,236,0.42)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(qa[0]!.sx, qa[0]!.sy);
    ctx.lineTo(qa[3]!.sx, qa[3]!.sy);
    ctx.stroke();
  }
  for (const side of [-1, 1]) {
    const a = P(offset + side * (SHEET_HALF_W + 4), far);
    const b = P(offset + side * (SHEET_HALF_W + 4), near);
    if (L.world) {
      ctx.strokeStyle = pal.board;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    }
    ctx.save();
    ctx.shadowColor = pal.led;
    ctx.shadowBlur = moving ? 0 : L.world ? 6 : 2;
    ctx.strokeStyle = dim > 0 ? `${pal.led}88` : pal.led;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy - 1.5);
    ctx.lineTo(b.sx, b.sy - 1.5);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * The main sheet's depth (the Sports overhaul, 15 Nov 2026; the default rink): polished ice, a sheen darkening towards
 * the boards and the roof lights reflected as long soft highlights running down the sheet (several nested bands, each
 * faint, brightest a third of the way down and gone before the near end: no glare over the stones or the HUD).
 * Drawn inside the sheet's clip, under the stones; geometry and projection unchanged.
 */
function iceDepth(ctx: CanvasRenderingContext2D, offset: number, v: CurlView, far: number, near: number, moving: boolean): void {
  const P = (x: number, y: number) => curlProject(x, y, v);
  const quad = (x0: number, x1: number, y0: number, y1: number) => {
    const a = P(offset + x0, y0);
    const b = P(offset + x1, y0);
    const c = P(offset + x1, y1);
    const d = P(offset + x0, y1);
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.lineTo(c.sx, c.sy);
    ctx.lineTo(d.sx, d.sy);
    ctx.closePath();
  };
  // The sheen across: the middle of the sheet brightest, darker towards the boards.
  const strips = 28;
  for (let i = 0; i < strips; i++) {
    const u0 = -1 + (2 * i) / strips;
    const u1 = u0 + 2 / strips;
    const m = Math.abs((u0 + u1) / 2);
    quad(u0 * SHEET_HALF_W, u1 * SHEET_HALF_W, far, near);
    ctx.fillStyle = `rgba(30,50,82,${(0.3 * m ** 2).toFixed(3)})`;
    ctx.fill();
  }
  // A cool sheen falling off with distance (the far end catches less of the lights).
  const top = P(offset, far).sy;
  const bottom = Math.min(v.h + 40, P(offset, near).sy);
  const fall = ctx.createLinearGradient(0, top, 0, bottom);
  fall.addColorStop(0, "rgba(120,146,176,0.22)");
  fall.addColorStop(0.35, "rgba(120,146,176,0.06)");
  fall.addColorStop(0.7, "rgba(60,82,108,0.04)");
  fall.addColorStop(1, "rgba(60,82,108,0.1)");
  quad(-SHEET_HALF_W, SHEET_HALF_W, far, near);
  ctx.fillStyle = fall;
  ctx.fill();
  // The roof lights' reflections: long, gentle highlights down the sheet.
  for (const lx of [-150, -58, 58, 150]) {
    // Painted every frame behind a running stone: one band a light there, not three.
    for (const [half, a] of moving ? [[18, 0.2] as const] : ([
      [30, 0.08],
      [15, 0.1],
      [6, 0.12],
    ] as const)) {
      const g = ctx.createLinearGradient(0, top, 0, bottom);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.12, `rgba(255,255,255,${a * 0.6})`);
      g.addColorStop(0.38, `rgba(255,255,255,${a})`);
      g.addColorStop(0.72, `rgba(255,255,255,${a * 0.45})`);
      g.addColorStop(1, "rgba(255,255,255,0)");
      quad(lx - half, lx + half, far + 60, near);
      ctx.fillStyle = g;
      ctx.fill();
    }
  }
  // The glossy veil: a faint brighter band where the lights' glow pools mid-sheet.
  const pool = ctx.createLinearGradient(0, top, 0, bottom);
  pool.addColorStop(0, "rgba(255,255,255,0)");
  pool.addColorStop(0.45, "rgba(255,255,255,0.05)");
  pool.addColorStop(1, "rgba(255,255,255,0)");
  quad(-SHEET_HALF_W * 0.7, SHEET_HALF_W * 0.7, far, near);
  ctx.fillStyle = pool;
  ctx.fill();
}

/**
 * The arena above the far boards (the Sports overhaul, 15 Nov 2026, concept A): a packed stand of seated spectators in
 * bright team colours, row over row up into the dark roof, a quiet warm wash from the roof lights (no glare), the
 * balcony rail and the far boards with a thin cool LED strip.
 */
function arena(ctx: CanvasRenderingContext2D, top: number, bottom: number): void {
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, "#030408");
  g.addColorStop(0.6, "#0A0D16");
  g.addColorStop(1, "#141826");
  ctx.fillStyle = g;
  ctx.fillRect(-400, top, CURLING_W + 800, bottom - top);
  // The stand: tiers from the boards up, each a dark seat row with its spectators, smaller and dimmer further up.
  const shirts = ["#D8352F", "#F2C230", "#2F6FD6", "#F3F1EC", "#E8752A", "#1FA38A", "#C8202E", "#3B4A6B", "#E9A6C8", "#7A55C9"];
  const skins = ["#F2D2B6", "#D9A982", "#B47B55", "#8A5A3C", "#F7E1CC"];
  const rows = 11;
  let y = bottom - 12;
  for (let tier = 0; tier < rows; tier++) {
    const sc = 1 - tier * 0.045;
    const pitch = 11.2 * sc;
    const rowH = 15.5 * sc;
    const shade = Math.min(0.78, tier * 0.07);
    // The seat backs.
    ctx.fillStyle = "#1A2034";
    ctx.fillRect(-400, y - 2.5 * sc, CURLING_W + 800, 4.2 * sc);
    for (let i = -2; i < Math.ceil((CURLING_W + 40) / pitch) + 2; i++) {
      const h = artHash(i + 97, tier * 13 + 5);
      if (h % 11 === 0) continue; // an empty seat
      const x = -20 + i * pitch + (tier % 2) * pitch * 0.5 + ((h >>> 8) % 3) - 1;
      const bob = ((h >>> 12) % 3) * 0.6 * sc;
      // Torso: a rounded block in a team colour.
      ctx.fillStyle = shirts[(h >>> 4) % shirts.length]!;
      ctx.beginPath();
      ctx.roundRect(x - 4 * sc, y - 9.5 * sc - bob, 8 * sc, 8.5 * sc, 2.2 * sc);
      ctx.fill();
      // Head.
      ctx.fillStyle = skins[(h >>> 16) % skins.length]!;
      ctx.beginPath();
      ctx.arc(x, y - 12.6 * sc - bob, 2.9 * sc, 0, Math.PI * 2);
      ctx.fill();
      // A few hats and scarves for texture.
      if ((h >>> 20) % 6 === 0) {
        ctx.fillStyle = shirts[(h >>> 24) % shirts.length]!;
        ctx.fillRect(x - 3 * sc, y - 15.6 * sc - bob, 6 * sc, 2 * sc);
      }
    }
    if (shade > 0) {
      ctx.fillStyle = `rgba(3,4,8,${shade.toFixed(3)})`;
      ctx.fillRect(-400, y - rowH, CURLING_W + 800, rowH + 2);
    }
    y -= rowH;
    if (y < top) break;
  }
  // The roof lights' quiet wash over the lower tiers (no hot spots).
  const wash = ctx.createLinearGradient(0, bottom - 120, 0, bottom);
  wash.addColorStop(0, "rgba(255,236,200,0)");
  wash.addColorStop(1, "rgba(255,236,200,0.07)");
  ctx.fillStyle = wash;
  ctx.fillRect(-400, bottom - 120, CURLING_W + 800, 120);
  // The balcony rail and the far boards with their LED strip.
  ctx.fillStyle = "#0C111C";
  ctx.fillRect(-400, bottom - 8, CURLING_W + 800, 8);
  ctx.fillStyle = "#2A3246";
  ctx.fillRect(-400, bottom - 8, CURLING_W + 800, 1);
  ctx.fillStyle = "#7FE3FF";
  ctx.fillRect(-400, bottom - 3.5, CURLING_W + 800, 1.2);
}

/** The arena as one picture (CURLING_W * 2 wide, its boards' foot at the bottom), for curlRev 5's cameras: they set its size and place. */
const ARENA_STRIP = { w: CURLING_W * 2, h: 420 };
let arenaStrip: { canvas: HTMLCanvasElement; key: string } | null = null;
function arenaPicture(): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const key = (L.world ?? "") + (L.world ? neonRinkCacheTag() : `:${sportsSpritesVersion()}`);
  if (arenaStrip?.key === key) return arenaStrip.canvas;
  const canvas = document.createElement("canvas");
  canvas.width = ARENA_STRIP.w * 2;
  canvas.height = ARENA_STRIP.h * 2;
  const c = canvas.getContext("2d");
  if (!c) return null;
  c.scale(2, 2);
  c.translate((ARENA_STRIP.w - CURLING_W) / 2, 0);
  paintArena(c, ARENA_STRIP.h);
  arenaStrip = { canvas, key };
  return canvas;
}
function paintArena(ctx: CanvasRenderingContext2D, farEdge: number): void {
  if (L.world) neonRinkArena(ctx, -200, farEdge, CURLING_W);
  else {
    arena(ctx, -200, farEdge);
    renderedArena(ctx, farEdge);
  }
}

/** curlRev 5's sheet through one of its cameras: the arena at the size the far boards stand at, then the ice. */
function paintV5(ctx: CanvasRenderingContext2D, v: CurlView): void {
  const far = curlProject(0, BACK_FAR - 120, v);
  // The size it was drawn for: the fixed curlRev 5 view's far boards.
  const size = Math.max(0.55, far.k / curlProject(0, BACK_FAR - 120, CURL_VIEW_V5).k);
  const strip = arenaPicture();
  const w = ARENA_STRIP.w * size;
  const h = ARENA_STRIP.h * size;
  ctx.fillStyle = "#030408";
  ctx.fillRect(-400, -400, CURLING_W + 800, far.sy + 400);
  if (strip) {
    // Only what the picture shows of it.
    const x0 = Math.max(far.sx - w / 2, -60);
    const x1 = Math.min(far.sx + w / 2, CURLING_W + 60);
    const y0 = Math.max(far.sy - h, -60);
    const px = strip.width / w;
    ctx.drawImage(strip, (x0 - far.sx + w / 2) * px, (y0 - far.sy + h) * px, (x1 - x0) * px, (far.sy - y0) * px, x0, y0, x1 - x0, far.sy - y0);
  }
  else {
    ctx.save();
    ctx.translate(far.sx, far.sy);
    ctx.scale(size, size);
    ctx.translate(-CX, -200);
    paintArena(ctx, 200);
    ctx.restore();
  }
  ctx.fillStyle = sheetPal().floor;
  ctx.fillRect(-400, far.sy, CURLING_W + 800, v.h + 400 - far.sy);
  const moving = v.shot === "throw";
  const nd = L.world ? v.dim : Math.max(v.dim, 0.8);
  for (const off of [-SHEET_PITCH, SHEET_PITCH]) sheet(ctx, off, nd, v, moving);
  sheet(ctx, 0, 0, v, moving);
}

function paintStatic(ctx: CanvasRenderingContext2D, v: CurlView): void {
  if (v.hall && !L.world) return paintCurlHall(ctx, v);
  if (v.shot) return paintV5(ctx, v);
  const farEdge = curlProject(0, BACK_FAR - 120, v).sy;
  if (L.world) neonRinkArena(ctx, -200, farEdge, CURLING_W);
  else {
    arena(ctx, -200, farEdge);
    renderedArena(ctx, farEdge);
  }
  // The floor between sheets.
  ctx.fillStyle = sheetPal().floor;
  ctx.beginPath();
  ctx.moveTo(-400, farEdge);
  ctx.lineTo(CURLING_W + 400, farEdge);
  ctx.lineTo(CURLING_W + 400, CURLING_H + 200);
  ctx.lineTo(-400, CURLING_H + 200);
  ctx.closePath();
  ctx.fill();
  // The neighbouring sheets recede into the dark (concept A); the Neon Rink keeps its own dimming.
  const nd = L.world ? v.dim : Math.max(v.dim, 0.8);
  for (const off of [-2 * SHEET_PITCH, 2 * SHEET_PITCH, -SHEET_PITCH, SHEET_PITCH]) sheet(ctx, off, nd, v);
  sheet(ctx, 0, 0, v);
}

function staticLayer(ctx: CanvasRenderingContext2D, v: CurlView): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const t = ctx.getTransform();
  const w = Math.max(1, Math.round(v.w * t.a));
  const h = Math.max(1, Math.round(v.h * t.d));
  // Repainted once when a rendered image arrives (the arena behind the boards).
  const key = (v.shot ?? "") + (v.hall ? "-hall" : "") + (L.world ?? "") + (L.world ? neonRinkCacheTag() : `:${sportsSpritesVersion()}`);
  if (cache && cache.w === w && cache.h === h && cache.rev === v.rev && cache.key === key) return cache.canvas;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d");
  if (!c) return null;
  c.scale(w / v.w, h / v.h);
  paintStatic(c, v);
  cache = { canvas, w, h, rev: v.rev, key };
  return canvas;
}

/* ============================ Rendered materials ============================ */

/**
 * The rendered stones' frame (docs/design/game-art/sports/render_curling.py, public/sports/curling/stone-*.webp): a
 * 256 px square, the granite body's radius in px, and the row of the body's centre-bottom (the stone's contact point
 * on the ice). Seen 12.7° above the ice, as every stone in the game is drawn (top face ry = 0.22 rx).
 */
export const STONE_FRAME = { size: 256, radius: 98.46, base: 168.34 };
/** The rendered arena (public/sports/curling/arena.webp): 1560 × 610 px for 780 world px across, the boards' face at row 600. */
export const ARENA_FRAME = { w: 1560, h: 610, worldW: 780, boardsRow: 600 };

/**
 * The rendered stands (concept A: tiers of fans in team colours under the roof's lights) over the painted fallback,
 * aligned on the far boards and centred on the sheet; dark fades at its two sides hide where it meets the painted
 * crowd beyond (only a box wider than 780 px shows them).
 */
function renderedArena(ctx: CanvasRenderingContext2D, farEdge: number): void {
  const img = sportsSprite("curling", "arena");
  if (!img) return;
  const s = ARENA_FRAME.worldW / ARENA_FRAME.w;
  const x0 = CX - ARENA_FRAME.worldW / 2;
  const y0 = farEdge - ARENA_FRAME.boardsRow * s;
  ctx.drawImage(img, x0, y0, ARENA_FRAME.worldW, ARENA_FRAME.h * s);
  for (const side of [0, 1]) {
    const xa = side ? x0 + ARENA_FRAME.worldW - 40 : x0;
    const g = ctx.createLinearGradient(xa, 0, xa + 40, 0);
    g.addColorStop(side ? 0 : 1, "rgba(5,7,12,0)");
    g.addColorStop(side ? 1 : 0, "rgba(5,7,12,0.9)");
    ctx.fillStyle = g;
    ctx.fillRect(xa, y0, 40, farEdge - y0);
  }
}

/* ================================ Stones ================================ */

/** A granite stone at a sheet point: a short cylinder with a speckled top and its handle (gold or red). */
function stone(ctx: CanvasRenderingContext2D, x: number, y: number, mine: boolean, seed: number, moving: boolean, v: CurlView): void {
  const p = curlProject(x, y, v);
  const rx = STONE_R * p.k;
  const ry = Math.max(rx * 0.22, (STONE_R * (v.hf ?? HF)) / Math.max(60, (v.camY ?? CAM_Y) - y) ** 2);
  const lift = Math.max(1.2, 11 * p.k * (v.tilt ?? 1));
  const skinned = curlStoneSkin(L, mine);
  if (skinned) {
    paintSkinStone(ctx, skinned, p.sx, p.sy, rx, ry, lift, seed, moving);
    return;
  }
  // curlRev 5's cameras look down on a stone more steeply than its rendered picture was taken from.
  if (v.shot && ry > rx * 0.3) return tiltedStone(ctx, p.sx, p.sy, rx, ry, lift, mine);
  // The rendered stone (polished granite, a gold or red handle; display only), its body exactly the sim's radius.
  const img = L.world ? null : sportsSprite("curling", mine ? "stone-gold" : "stone-red");
  if (img) {
    const sc = rx / STONE_FRAME.radius;
    const ix = p.sx - (STONE_FRAME.size / 2) * sc;
    const iy = p.sy - STONE_FRAME.base * sc;
    const is = STONE_FRAME.size * sc;
    // A faint reflection in the polished ice: the stone mirrored about its contact line, squashed and faded.
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.translate(0, p.sy);
    ctx.scale(1, -0.55);
    ctx.translate(0, -p.sy);
    ctx.drawImage(img, ix, iy, is, is);
    ctx.restore();
    // A soft contact shadow (the polish plan's C4.9, 20 Nov 2026: darker, so a stone sits on the ice, not over it).
    const sh = ctx.createRadialGradient(p.sx, p.sy + ry * 0.2, 0, p.sx, p.sy + ry * 0.2, rx * 1.15);
    sh.addColorStop(0, "rgba(10,22,40,0.52)");
    sh.addColorStop(1, "rgba(10,22,40,0)");
    ctx.save();
    ctx.translate(p.sx, p.sy + ry * 0.2);
    ctx.scale(1, Math.max(0.2, (ry * 1.3) / (rx * 1.15)));
    ctx.translate(-p.sx, -(p.sy + ry * 0.2));
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.arc(p.sx, p.sy + ry * 0.2, rx * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.drawImage(img, ix, iy, is, is);
    if (moving) {
      ctx.strokeStyle = "#FFFFFF66";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(p.sx, p.sy - lift, rx * 1.15, ry * 1.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    return;
  }
  // Shadow on the ice (C4.9: darker, so the stone sits on the ice).
  ctx.fillStyle = "#0B1A2A66";
  ctx.beginPath();
  ctx.ellipse(p.sx + rx * 0.08, p.sy + ry * 0.4, rx * 1.05, ry * 1.1, 0, 0, Math.PI * 2);
  ctx.fill();
  // The body (side band) and the striking band.
  ctx.fillStyle = "#4A4E57";
  ctx.beginPath();
  ctx.ellipse(p.sx, p.sy, rx, ry, 0, 0, Math.PI);
  ctx.lineTo(p.sx - rx, p.sy - lift);
  ctx.ellipse(p.sx, p.sy - lift, rx, ry, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#6C717C";
  ctx.fillRect(p.sx - rx, p.sy - lift * 0.55, rx * 2, Math.max(0.6, lift * 0.18));
  // The top: speckled granite.
  const top = ctx.createRadialGradient(p.sx - rx * 0.3, p.sy - lift - ry * 0.4, 0, p.sx, p.sy - lift, rx);
  top.addColorStop(0, "#A8ADB6");
  top.addColorStop(1, "#5D626C");
  ctx.fillStyle = top;
  ctx.beginPath();
  ctx.ellipse(p.sx, p.sy - lift, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  if (rx > 5) {
    for (let i = 0; i < 10; i++) {
      const h = artHash(seed, i);
      const a = (h % 628) / 100;
      const r = ((h >>> 10) % 90) / 100;
      ctx.fillStyle = i % 2 ? "#2F333A" : "#D3D7DE";
      ctx.fillRect(p.sx + Math.cos(a) * rx * r, p.sy - lift + Math.sin(a) * ry * r, Math.max(0.6, rx * 0.06), Math.max(0.5, ry * 0.1));
    }
  }
  // The handle: a shiny bar with a highlight.
  const hw = rx * 0.95;
  const hh = Math.max(1.2, lift * 0.55);
  const hg = ctx.createLinearGradient(0, p.sy - lift - hh, 0, p.sy - lift);
  hg.addColorStop(0, mine ? GOLD_HI : RED_HI);
  hg.addColorStop(0.5, mine ? GOLD : RED);
  hg.addColorStop(1, mine ? "#8A6416" : "#6E1214");
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.ellipse(p.sx - hw * 0.15, p.sy - lift - hh * 0.4, hw * 0.55, Math.max(1, hh * 0.65), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(p.sx - hw * 0.15, p.sy - lift - hh * 0.75, hw * 0.75, Math.max(1, hh * 0.6));
  if (moving) {
    ctx.strokeStyle = "#FFFFFF66";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy - lift, rx * 1.15, ry * 1.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/* ================================ The HUD ================================ */

/** The stone count's chip (all revisions, display only): larger type, near-black with a gold edge, white figures. */
function stoneChip(ctx: CanvasRenderingContext2D, x: number, y: number, text: string): number {
  // The Sports overhaul (15 Nov 2026): big and legible, 20 px figures on a solid chip.
  ctx.font = "800 20px Archivo, system-ui, sans-serif";
  const w = Math.ceil(ctx.measureText(text).width) + 28;
  ctx.fillStyle = "#05080F";
  ctx.strokeStyle = "#E8B53A";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 36, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#FFFFFF";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + 14, y + 18.5);
  return w;
}

function chip(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, w: number): void {
  ctx.fillStyle = "#05080FEE";
  ctx.strokeStyle = "#FFFFFF2E";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 28, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#F3F1EC";
  ctx.font = "800 14px Archivo, system-ui, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + 12, y + 14.5);
}

function inset(ctx: CanvasRenderingContext2D, s: CurlingState, aim: CurlAim | null): void {
  const i = curlInsetFor(s.rev);
  const cx = i.x + i.w / 2;
  const cy = i.y + i.h / 2;
  ctx.save();
  // A solid panel (the Sports overhaul): an opaque dark frame with a light rim, so the house never sits on the crowd.
  ctx.fillStyle = "#05080F";
  ctx.beginPath();
  ctx.roundRect(i.x - 3, i.y - 3, i.w + 6, i.h + 6, 12);
  ctx.fill();
  ctx.strokeStyle = "#FFFFFF66";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(i.x, i.y, i.w, i.h, 10);
  ctx.clip();
  const neon = L.world ? neonRinkPalette() : null;
  ctx.fillStyle = neon ? neon.ice : "#F1F6FA";
  ctx.fillRect(i.x, i.y, i.w, i.h);
  for (const [r, fill, edge] of [
    [HOUSE_R, neon ? neon.house[0] : RING_BLUE, neon?.ring[0]],
    [EIGHT_FOOT_R, neon ? neon.house[1] : "#F1F6FA", neon?.ring[1]],
    [FOUR_FOOT_R, neon ? neon.house[2] : RING_RED, neon?.ring[2]],
    [BUTTON_R, neon ? neon.house[3] : "#F1F6FA", neon?.ring[3]],
  ] as const) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(cx, cy, r * i.scale, 0, Math.PI * 2);
    ctx.fill();
    if (edge) neonStroke(ctx, edge, 1.5);
  }
  ctx.strokeStyle = neon ? neon.centre : "#2B2B3366";
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(i.x, cy);
  ctx.lineTo(i.x + i.w, cy);
  ctx.moveTo(cx, i.y);
  ctx.lineTo(cx, i.y + i.h);
  ctx.stroke();
  for (let k = 0; k < s.x.length; k++) {
    if (!s.live[k]) continue;
    const x = cx + (s.x[k]! / CU) * i.scale;
    const y = cy + (s.y[k]! / CU) * i.scale;
    if (y < i.y - 8 || y > i.y + i.h + 8) continue;
    const mine = s.team[k] === TEAM_MINE;
    const skin = curlStoneSkin(L, mine);
    ctx.fillStyle = skin ? skin.top : "#4C515B";
    ctx.beginPath();
    ctx.arc(x, y, STONE_R * i.scale, 0, Math.PI * 2);
    ctx.fill();
    if (!skin) {
      ctx.strokeStyle = "#1B1E24";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    if (skin?.topEdge) {
      ctx.strokeStyle = skin.topEdge;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = skin ? skin.handle : mine ? GOLD : RED;
    ctx.beginPath();
    ctx.arc(x, y, STONE_R * i.scale * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  if (aim && s.phase === CURL_AIM) {
    const x = cx + aim.broomX * i.scale;
    const y = cy + aim.broomY * i.scale;
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - 5, y);
    ctx.lineTo(x + 5, y);
    ctx.moveTo(x, y - 5);
    ctx.lineTo(x, y + 5);
    ctx.stroke();
  }
  ctx.restore();
}

/** What the stage shows over the sim (presentation only): the broom, the turn, the swipe's weight, the start. */
export interface CurlAim {
  broomX: number;
  broomY: number;
  /** curlRev 2: the stone's start x on the near hog line (cm); absent or 0 the centre line. */
  startX?: number;
  /** 0 In, 1 Out. */
  turn: number;
  /** A swipe in progress: its weight so far (1…1000), else null. */
  swipe: number | null;
  /** curlRev 3: the draw zone for this start, target and turn (weights), or null when no weight reaches the house. */
  zone?: { lo: number; hi: number; tee: number } | null;
  /** curlRev 3: the first third of the stone's path at the zone's tee weight (sheet cm). */
  path?: readonly { x: number; y: number }[] | null;
  /**
   * curlRev 3: the weight the last throw was released at (the meter's tick), and the keyboard's set weight. curlRev 4:
   * keyWeight is the weight set on the power bar (by a tap or drag, or − / +), its marker staying where it was set.
   */
  lastRelease?: number | null;
  keyWeight?: number | null;
  /**
   * curlRev 4 (the Sports overhaul's effects, display only): when the power bar's marker last clicked into place
   * (performance.now() ms), so the marker snaps for a moment; absent or null, no snap.
   */
  snapAt?: number | null;
  /**
   * curlRev 5 (display only): the sweep taps' ripples, where each finger landed (world px) and when (performance.now()
   * ms); the stage keeps the last few.
   */
  taps?: { x: number; y: number; at: number }[];
  /** curlRev 7 (display only): the finger brushing (world px and when it was last there), and the push while it lasts. */
  brush?: { x: number; y: number; at: number } | null;
  pushing?: boolean;
  /** Live Curl Champ (display only): the stone in hand is the other player's. It is red, with their rail and ring, and no figure of yours. */
  rival?: boolean;
  /** curlRev 9 (display only): what the player is asked to do now and where everything ends (curlingGuide.ts), and the level's aids. */
  guide?: CurlGuide | null;
  aids9?: Curl9Aids;
}

/** curlRev 3's weight meter (world px, curlRev 2's 390 × 540 view): a bar on the right, weight 0 at the bottom. */
export const CURL_METER = { x: 360, y: 214, w: 14, h: 252 };
/**
 * curlRev 4's power bar (world px): the same bar, wider and taller (a tap or drag on it sets the weight); its touch
 * area (CURL_METER_HIT_V4) runs from 30 px left of the bar to the world's right edge and 16 px past either end.
 */
export const CURL_METER_V4 = { x: 356, y: 172, w: 22, h: 300 };
/** How far left of the bar a touch still takes it (px; 30 until the Sports overhaul widened the grab area to 46). */
export const CURL_METER_GRAB = 46;
export const CURL_METER_HIT_V4 = { x: CURL_METER_V4.x - CURL_METER_GRAB, y: CURL_METER_V4.y - 16, w: 390 - (CURL_METER_V4.x - CURL_METER_GRAB), h: CURL_METER_V4.h + 32 };
/**
 * curlRev 5's power bar (the signed mockup): down the right edge, 12 px in, its "POWER" label over it, the track from
 * world row 108 to 620 (clear above the In / Out / Throw row), its touch area as curlRev 4's (46 px to its left).
 */
export const CURL_METER_V5 = { x: 344, y: 108, w: 22, h: 512 };
export const CURL_METER_HIT_V5 = { x: CURL_METER_V5.x - CURL_METER_GRAB, y: CURL_METER_V5.y - 16, w: 390 - (CURL_METER_V5.x - CURL_METER_GRAB), h: CURL_METER_V5.h + 32 };
/** The meter a revision draws. */
export function curlMeterFor(rev: number | null | undefined): { x: number; y: number; w: number; h: number } {
  return (rev ?? 1) >= 5 ? CURL_METER_V5 : (rev ?? 1) >= 4 ? CURL_METER_V4 : CURL_METER;
}
/** The meter's y (world px) for a weight. */
export function curlMeterY(w: number, m: { y: number; h: number } = CURL_METER): number {
  return m.y + m.h - (m.h * Math.max(0, Math.min(1000, w))) / 1000;
}
/** curlRev 4: the weight (1…1000) a touch at world y sets on the power bar. */
export function curlMeterWeightAt(y: number, rev = 4): number {
  const m = curlMeterFor(rev);
  return Math.max(1, Math.min(1000, Math.round(((m.y + m.h - y) / m.h) * 1000)));
}
/** curlRev 4: whether a touch at world (x, y) is on the power bar. */
export function curlOnMeterV4(x: number, y: number, rev = 4): boolean {
  const h = rev >= 5 ? CURL_METER_HIT_V5 : CURL_METER_HIT_V4;
  return x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h;
}

/** The weight's words for the swipe pill. */
export function curlWeightWord(w: number): string {
  if (w < 270) return "Light";
  if (w < 330) return "Draw";
  if (w < 400) return "Firm";
  return "Takeout";
}

function broom(ctx: CanvasRenderingContext2D, x: number, y: number, v: CurlView): void {
  const p = curlProject(x, y, v);
  ctx.save();
  ctx.shadowColor = GOLD;
  ctx.shadowBlur = 8;
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.ellipse(p.sx, p.sy, 7, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = GOLD_HI;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(p.sx, p.sy - 1);
  ctx.lineTo(p.sx + 3, p.sy - 22);
  ctx.stroke();
}

function turnMark(ctx: CanvasRenderingContext2D, turn: number, v: CurlView, x = 0, y = HOG_NEAR + 40): void {
  const p = curlProject(x, y, v);
  const r = 22;
  const dir = turn === 0 ? 1 : -1;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.beginPath();
  const a0 = -Math.PI * 0.85;
  const a1 = -Math.PI * 0.15;
  ctx.ellipse(p.sx, p.sy - 8, r, r * 0.35, 0, dir > 0 ? a0 : a1, dir > 0 ? a1 : a0, dir < 0);
  ctx.stroke();
  const end = dir > 0 ? a1 : a0;
  const ex = p.sx + Math.cos(end) * r;
  const ey = p.sy - 8 + Math.sin(end) * r * 0.35;
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(ex + dir * 5, ey + 1);
  ctx.lineTo(ex - dir * 2, ey - 4);
  ctx.lineTo(ex - dir * 2, ey + 5);
  ctx.closePath();
  ctx.fill();
}

/* ============================== Captain Joulz ============================== */

/**
 * Captain Joulz's delivery (the Sports overhaul, 15 Nov 2026; display only): the 3D Captain (#423) rendered from behind
 * and above (docs/design/game-art/sports/render_sports.py, public/sports/curling/), crouched beside the waiting stone
 * with his hand on it while aiming, then at the throw sliding a little way on and letting go, fading out as the stone
 * runs. He is drawn beside the stone's line, never over it: the path ahead, the far house, the inset, the power bar
 * and (curlRev 4) the In / Out / Throw row all stay clear (curling-overhaul-check proves it on every delivery frame).
 * Until his sprites load (and wherever there is no browser Image) nothing is drawn.
 */
export const CURL_CAPTAIN = {
  slide: { w: 258, h: 276, hand: [252, 166] as const },
  release: { w: 262, h: 276, hand: [256, 158] as const },
};
/** His height on the ice (cm, crouched), scaled by the perspective at his hand. */
const CAPTAIN_CM = 86;
/** At the throw: how far he slides on (cm), over how many ticks, then how long he takes to fade. */
const CAPTAIN_SLIDE_CM = 34;
const CAPTAIN_SLIDE_TICKS = 18;
const CAPTAIN_FADE_TICKS = 30;

export interface CurlCaptainPlace {
  pose: "slide" | "release";
  /** The sprite's box (world px) and whether it is mirrored (he crouches right of the line for a start far left). */
  x: number;
  y: number;
  w: number;
  h: number;
  flip: boolean;
  alpha: number;
  /** How far he has slid on past the hog line (cm along the sheet): his hand is on the line at HOG_NEAR − fwd. */
  fwd: number;
}

/** curlRev 5: he slides out with the stone, lets go at 0.9 s and glides, gone by 1.35 s (the 3D view's timing). */
export const CURL_CAPTAIN_V5 = { release: 54, gone: 81 } as const;

/** curlRev 7: the hero and the stone in his hands, from the push-off to the hog line. */
function heldV7(ctx: CanvasRenderingContext2D, s: CurlingState, v: CurlView, aim: CurlAim): void {
  const at = curlHeldAt(s, aim);
  stone(ctx, at.x, at.y, true, (s.theirs + s.thrown) * 7919 + s.seed, true, v);
  const img = sportsSprite("curling", "slide", true);
  if (!img) return;
  const spec = CURL_CAPTAIN.slide;
  const p = curlProject(at.x, at.y, v);
  const flip = curlCaptainRight(aim.startX ?? 0, aim.broomX);
  const k = (CAPTAIN_CM * p.k) / spec.h;
  ctx.save();
  ctx.translate(p.sx + (flip ? 1 : -1) * STONE_R * p.k * 1.02, p.sy - 5.5 * p.k);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(img, -spec.hand[0] * k, -spec.hand[1] * k, spec.w * k, spec.h * k);
  ctx.restore();
}

/** curlRev 5's delivery: his hand on the stone to the release, then falling behind it as he slows. */
function captainV5(ctx: CanvasRenderingContext2D, s: CurlingState, v: CurlView, startX: number, broomX: number): void {
  // curlRev 7 lets go at the hog line itself: his slide out came before it.
  const t = s.travelTicks + (s.rev >= 7 ? CURL_CAPTAIN_V5.release : 0);
  if (s.active < 0 || s.team[s.active] !== TEAM_MINE || t >= CURL_CAPTAIN_V5.gone) return;
  const after = Math.max(0, t - CURL_CAPTAIN_V5.release);
  const spec = CURL_CAPTAIN[after ? "release" : "slide"];
  const img = sportsSprite("curling", after ? "release" : "slide", true);
  if (!img) return;
  const p = curlProject(s.x[s.active]! / CU, s.y[s.active]! / CU + after * after * 0.12, v);
  const flip = curlCaptainRight(startX, broomX);
  const k = (CAPTAIN_CM * p.k) / spec.h;
  ctx.save();
  ctx.globalAlpha = 1 - after / (CURL_CAPTAIN_V5.gone - CURL_CAPTAIN_V5.release);
  ctx.translate(p.sx + (flip ? 1 : -1) * STONE_R * p.k * 1.02, p.sy - 5.5 * p.k);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(img, -spec.hand[0] * k, -spec.hand[1] * k, spec.w * k, spec.h * k);
  ctx.restore();
}

/** Where the Captain is drawn this frame for a start `startX` (cm), or null when he isn't. */
export function curlCaptainPlace(s: Pick<CurlingState, "phase" | "thrown" | "travelTicks" | "active">, startX: number, v: CurlView, broomX = 0): CurlCaptainPlace | null {
  let pose: "slide" | "release";
  let fwd = 0;
  let alpha = 1;
  if (s.phase === CURL_AIM && s.thrown < CURLING_STONES) pose = "slide";
  else if (s.phase === CURL_TRAVEL && s.active >= 0 && s.travelTicks < CAPTAIN_SLIDE_TICKS + CAPTAIN_FADE_TICKS) {
    pose = "release";
    const t = Math.min(1, s.travelTicks / CAPTAIN_SLIDE_TICKS);
    fwd = CAPTAIN_SLIDE_CM * (1 - (1 - t) * (1 - t));
    alpha = s.travelTicks <= CAPTAIN_SLIDE_TICKS ? 1 : 1 - (s.travelTicks - CAPTAIN_SLIDE_TICKS) / CAPTAIN_FADE_TICKS;
  } else return null;
  const spec = CURL_CAPTAIN[pose];
  const flip = curlCaptainRight(startX, broomX);
  const p = curlProject(startX, HOG_NEAR - fwd, v);
  const lift = Math.max(1.2, 11 * p.k);
  // His hand on the stone's near side (its striking band), never over its top: the line ahead stays clear.
  const handX = p.sx + (flip ? 1 : -1) * STONE_R * p.k * 1.02;
  const handY = p.sy - lift * 0.5;
  // Smaller where a wide start leaves less ice than his width before the world's edge (never cut off; at most 25 %).
  const room = flip ? v.w - 4 - handX : handX - 4;
  const reach = spec.hand[0]; // mirrored or not, his body runs this far (sprite px) from his hand
  const scale = Math.min((CAPTAIN_CM * p.k) / spec.h, Math.max((0.75 * CAPTAIN_CM * p.k) / spec.h, room / reach));
  const w = spec.w * scale;
  const h = spec.h * scale;
  const ax = spec.hand[0] * scale;
  const x = flip ? handX - (w - ax) : handX - ax;
  return { pose, x, y: handY - spec.hand[1] * scale, w, h, flip, alpha: Math.max(0, alpha), fwd };
}

/**
 * Which side of the line he crouches on: away from where the throw is aimed (the stone runs from its start towards the
 * broom), so it never runs back across him; with the broom on the line, the side with more ice. Fixed by the aim, so
 * he never switches sides during a delivery.
 */
export function curlCaptainRight(startX: number, broomX: number): boolean {
  const d = broomX - startX;
  if (Math.abs(d) > 4) return d < 0;
  return startX < -40;
}

function captain(ctx: CanvasRenderingContext2D, s: CurlingState, startX: number, v: CurlView, broomX: number): void {
  const place = curlCaptainPlace(s, startX, v, broomX);
  if (!place || place.alpha <= 0) return;
  const img = sportsSprite("curling", place.pose, true);
  if (!img) return;
  ctx.save();
  ctx.globalAlpha = place.alpha;
  if (place.flip) {
    ctx.translate(place.x + place.w, place.y);
    ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0, place.w, place.h);
  } else ctx.drawImage(img, place.x, place.y, place.w, place.h);
  ctx.restore();
}

/* ================================= Frame ================================= */

/** curlRev 2: the straight line the stone is released along, from its start to the broom (dashed gold, fading out). */
function aimLine(ctx: CanvasRenderingContext2D, fromX: number, toX: number, toY: number, v: CurlView): void {
  const a = curlProject(fromX, HOG_NEAR, v);
  const b = curlProject(toX, toY, v);
  const g = ctx.createLinearGradient(a.sx, a.sy, b.sx, b.sy);
  g.addColorStop(0, "#FFE29AE6");
  g.addColorStop(1, "#FFE29A40");
  ctx.save();
  ctx.strokeStyle = g;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(a.sx, a.sy - 4);
  ctx.lineTo(b.sx, b.sy);
  ctx.stroke();
  ctx.restore();
}

/** curlRev 3: the faint aim line, the first third of the path (sheet cm), fading as it runs on. */
function aimPath(ctx: CanvasRenderingContext2D, path: readonly { x: number; y: number }[], v: CurlView): void {
  if (path.length < 2) return;
  const pts = path.map((p) => curlProject(p.x, p.y, v));
  const a = pts[0]!;
  const b = pts[pts.length - 1]!;
  const g = ctx.createLinearGradient(a.sx, a.sy, b.sx, b.sy);
  g.addColorStop(0, "#FFF3C4C0");
  g.addColorStop(1, "#FFF3C410");
  ctx.save();
  ctx.strokeStyle = g;
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(a.sx, a.sy - 4);
  for (let k = 1; k < pts.length; k += 2) ctx.lineTo(pts[k]!.sx, pts[k]!.sy);
  ctx.lineTo(b.sx, b.sy);
  ctx.stroke();
  ctx.restore();
}

/**
 * curlRev 3's weight meter: the bar (light at the bottom, heavy at the top), the draw zone (gold, "HOUSE") with its tee
 * mark, the live swipe's fill and the last release's tick.
 */
function weightMeter(ctx: CanvasRenderingContext2D, aim: CurlAim, aiming: boolean, rev = 3): void {
  const m = curlMeterFor(rev);
  const v4 = rev >= 4;
  const my = (w: number) => curlMeterY(w, m);
  ctx.save();
  ctx.fillStyle = "#05080FD9";
  ctx.strokeStyle = "#FFFFFF33";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(m.x - 3, m.y - 3, m.w + 6, m.h + 6, 6);
  ctx.fill();
  ctx.stroke();
  ctx.font = "800 10px Archivo, system-ui, sans-serif";
  ctx.textBaseline = "alphabetic";
  {
    const label = v4 ? "POWER" : "WEIGHT";
    const lw = ctx.measureText(label).width + 12;
    const right = m.x + m.w + 3;
    ctx.fillStyle = "#05080FD9";
    ctx.beginPath();
    ctx.roundRect(right - lw, m.y - 24, lw, 16, 8);
    ctx.fill();
    ctx.textAlign = "center";
    ctx.fillStyle = "#F3F1EC";
    ctx.fillText(label, right - lw / 2, m.y - 12.5);
  }
  const zone = aim.zone;
  if (zone) {
    const top = my(zone.hi);
    const bottom = my(zone.lo);
    ctx.fillStyle = "#E8B53A59";
    ctx.fillRect(m.x, top, m.w, bottom - top);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(m.x + 0.75, top + 0.75, m.w - 1.5, bottom - top - 1.5);
    const tee = my(zone.tee);
    ctx.fillStyle = GOLD_HI;
    ctx.fillRect(m.x - 4, tee - 1, m.w + 8, 2);
    const lw = ctx.measureText("HOUSE").width + 10;
    ctx.fillStyle = "#05080FD9";
    ctx.beginPath();
    ctx.roundRect(m.x - 7 - lw, tee - 8, lw, 16, 8);
    ctx.fill();
    ctx.textAlign = "center";
    ctx.fillStyle = GOLD_HI;
    ctx.fillText("HOUSE", m.x - 7 - lw / 2, tee + 3.5);
  }
  const fill = aiming ? (aim.swipe ?? aim.keyWeight ?? null) : null;
  if (fill != null) {
    const y = my(fill);
    const inZone = zone && fill >= zone.lo && fill <= zone.hi;
    ctx.fillStyle = inZone ? "#FFE29ACC" : "#F3F1EC99";
    ctx.fillRect(m.x + 3, y, m.w - 6, m.y + m.h - y);
  }
  if (v4 && aiming && aim.keyWeight != null) {
    // curlRev 4: the set weight's marker, a bright handle across the bar that stays where it was set.
    const y = my(aim.keyWeight);
    // The marker clicks into place (stage 2): a short snap wider then back, and a notch flash, 160 ms (none under
    // reduced motion; the tone plays either way).
    const since = aim.snapAt != null && typeof performance !== "undefined" ? performance.now() - aim.snapAt : Infinity;
    const snap = since < CURL_SNAP_MS && !reducedMotion() ? 1 - since / CURL_SNAP_MS : 0;
    const grow = 5 * snap;
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#05080F";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(m.x - 6 - grow, y - 3.5 - grow * 0.3, m.w + 12 + grow * 2, 7 + grow * 0.6, 3.5);
    ctx.fill();
    ctx.stroke();
    if (snap > 0) {
      const inZone = !!zone && aim.keyWeight >= zone.lo && aim.keyWeight <= zone.hi;
      ctx.strokeStyle = inZone ? `rgba(255,226,154,${(0.9 * snap).toFixed(3)})` : `rgba(255,255,255,${(0.7 * snap).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(m.x - 12 - grow, y);
      ctx.lineTo(m.x - 7 - grow, y);
      ctx.moveTo(m.x + m.w + 7 + grow, y);
      ctx.lineTo(m.x + m.w + 12 + grow, y);
      ctx.stroke();
    }
  } else if (v4 && aiming) {
    // Nothing set yet: a quiet prompt down the bar.
    ctx.save();
    ctx.translate(m.x + m.w / 2, m.y + m.h / 2);
    ctx.font = "700 9px Archivo, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#F3F1ECB0";
    ctx.fillText("TAP", 0, -4);
    ctx.fillText("ME", 0, 7);
    ctx.restore();
  }
  if (aim.lastRelease != null) {
    const y = my(aim.lastRelease);
    ctx.fillStyle = "#F3F1EC";
    ctx.beginPath();
    ctx.moveTo(m.x + m.w + 2, y);
    ctx.lineTo(m.x + m.w + 9, y - 5);
    ctx.lineTo(m.x + m.w + 9, y + 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * curlRev 5: the start, on a rail across the ice (curlingView.ts CURL_RAIL_Z), the stone itself being off the bottom of
 * the picture while you aim: the start's whole range, a ring where the stone starts and the way it will turn.
 */
function startRail(ctx: CanvasRenderingContext2D, x: number, turn: number, v: CurlView): void {
  const y = HOG_NEAR - CURL_RAIL_Z * 100;
  const a = curlProject(-CURL_START_MAX, y, v);
  const b = curlProject(CURL_START_MAX, y, v);
  const p = curlProject(x, y, v);
  const r = STONE_R * p.k;
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "#1FA8FF";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(a.sx, a.sy);
  ctx.lineTo(b.sx, b.sy);
  ctx.stroke();
  ctx.fillStyle = "#1FA8FF";
  for (const q of [a, b]) {
    ctx.beginPath();
    ctx.arc(q.sx, q.sy, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 3;
  for (const [k, fill] of [[0.75, true], [1.5, false]] as const) {
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, r * k, r * k * curlFlat(y, v), 0, 0, Math.PI * 2);
    if (fill) ctx.fill();
    else ctx.stroke();
  }
  ctx.restore();
  turnMark(ctx, turn, v, x, y - 40);
}

/** curlRev 2: the slide arrows either side of the waiting stone (drag it along the hog line). */
function slideArrows(ctx: CanvasRenderingContext2D, x: number, v: CurlView): void {
  const p = curlProject(x, HOG_NEAR, v);
  const off = STONE_R * p.k + 9;
  ctx.fillStyle = "#FFE29AD9";
  for (const side of [-1, 1]) {
    const tx = p.sx + side * off;
    ctx.beginPath();
    ctx.moveTo(tx + side * 7, p.sy - 5);
    ctx.lineTo(tx, p.sy - 10);
    ctx.lineTo(tx, p.sy);
    ctx.closePath();
    ctx.fill();
  }
}

/**
 * One frame in world px (curlRev 1: 390 × 720; curlRev 2: 390 × 540): the cached arena and sheets, the stones, the
 * broom, the HUD chips and the inset.
 */
export function drawCurling(ctx: CanvasRenderingContext2D, s: CurlingState, aim: CurlAim | null, look: GameLook = NO_LOOK): void {
  L = look;
  try {
    drawCurlingLooked(ctx, s, aim);
  } finally {
    L = NO_LOOK;
  }
}

function drawCurlingLooked(ctx: CanvasRenderingContext2D, s: CurlingState, aim: CurlAim | null): void {
  if (s.rev >= 5) return drawCurlingLookedV5(ctx, s, aim);
  const v = curlViewFor(s.rev);
  const layer = staticLayer(ctx, v);
  if (layer) ctx.drawImage(layer, 0, 0, v.w, v.h);
  else paintStatic(ctx, v);
  const startX = v.rev >= 2 ? (aim?.startX ?? 0) : 0;
  if (s.phase === CURL_AIM && aim && s.rev >= 3) {
    if (aim.path) aimPath(ctx, aim.path, v);
  } else if (s.phase === CURL_AIM && aim && v.rev >= 2) aimLine(ctx, startX, aim.broomX, aim.broomY, v);
  // Stones, far ones first.
  const order = s.x.map((_, k) => k).filter((k) => s.live[k]).sort((a, b) => s.y[a]! - s.y[b]!);
  for (const k of order) stone(ctx, s.x[k]! / CU, s.y[k]! / CU, s.team[k] === TEAM_MINE, k * 7919 + s.seed, s.vx[k] !== 0 || s.vy[k] !== 0, v);
  // Captain Joulz beside the stone's line (behind the waiting stone, or letting go of the thrown one).
  if (aim) captain(ctx, s, startX, v, aim.broomX);
  // The stone waiting on the near hog line, and the turn and broom while aiming.
  if (s.phase === CURL_AIM && aim) {
    broom(ctx, aim.broomX, aim.broomY, v);
    stone(ctx, startX, HOG_NEAR, true, s.thrown * 31 + s.seed, false, v);
    turnMark(ctx, aim.turn, v, startX);
    if (v.rev >= 2) slideArrows(ctx, startX, v);
  }
  // Sweepers' brooms working the ice in front of the moving stone (curlRev 2: on the side being brushed).
  const brushing = v.rev >= 2 ? (s.bend ?? 0) !== 0 || s.sweep > 0 : s.sweep > 0;
  if (s.phase === CURL_TRAVEL && s.active >= 0 && brushing && s.live[s.active]) {
    const side = v.rev >= 2 ? Math.sign(s.bend ?? 0) : 0;
    const ahead = s.y[s.active]! / CU - 60;
    const p = curlProject(s.x[s.active]! / CU + side * 26, ahead, v);
    const wob = Math.sin(s.tick * 0.9) * 4 * p.k * 10;
    ctx.fillStyle = "#F3F1ECCC";
    for (const pair of side === 0 ? [-1, 1] : [side * 0.4, side * 1.4]) {
      ctx.beginPath();
      ctx.ellipse(p.sx + pair * 9 * p.k * 10 * 0.25 + wob * Math.sign(pair), p.sy, Math.max(2, 9 * p.k), Math.max(0.8, 2.4 * p.k), 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // HUD chips (top left): the stone and the brush (sweep) meter.
  stoneChip(ctx, 10, 8, `STONE ${Math.min(curlStonesFor(s.rev), s.thrown + (s.phase === CURL_AIM ? 1 : 0))}/${curlStonesFor(s.rev)}`);
  if (s.phase === CURL_TRAVEL) {
    const bend = s.bend ?? 0;
    const label = v.rev >= 2 ? (bend < 0 ? "BRUSH ◀" : bend > 0 ? "BRUSH ▶" : "BRUSH") : "SWEEP";
    chip(ctx, 10, 50, label, 170);
    ctx.fillStyle = "#FFFFFF26";
    ctx.beginPath();
    ctx.roundRect(100, 60, 70, 8, 4);
    ctx.fill();
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.roundRect(100, 60, Math.max(0.01, (70 * Math.min(s.sweep, SWEEP_MAX)) / SWEEP_MAX), 8, 4);
    ctx.fill();
  }
  inset(ctx, s, aim);
  // curlRev 3: the weight meter (while aiming and as the stone travels, with the last release's tick).
  if (aim && s.rev >= 3 && s.phase !== CURL_DONE) weightMeter(ctx, aim, s.phase === CURL_AIM, s.rev);
  // The swipe's weight pill, low on the lane (curlRev 1 and 2).
  if (aim?.swipe != null && s.phase === CURL_AIM && s.rev < 3) {
    const text = `${curlWeightWord(aim.swipe)} · ${Math.round(aim.swipe / 10)}%`;
    ctx.font = "700 12px Archivo, system-ui, sans-serif";
    const w = ctx.measureText(text).width + 24;
    chip(ctx, CX - w / 2, v.h - (v.rev >= 2 ? 150 : 120), text, w);
  }
}

/* ================= curlRev 5: the signed redesign (gallery #715 round 3, Dec 2026; display only) ================= */

/**
 * What the stage shares with the 3D view (display only, written by the mounted stage, read by curling3d.ts): the aim
 * (the start the camera stands behind) and the stage's own overlay painter, which brings its aids and the effects
 * observer up to date and draws the HUD over the 3D world exactly as over the 2D one.
 */
export const CURL_PRESENT: {
  aim: CurlAim | null;
  fx: CurlFxTracker | null;
  overlay: ((ctx: CanvasRenderingContext2D, s: CurlingState, size: CanvasSize) => void) | null;
  /** Where the 3D view draws the shot stone this frame (world px; for the SHOT! word), or null. */
  shotAt: { x: number; y: number } | null;
} = { aim: null, fx: null, overlay: null, shotAt: null };

const FONT = (px: number, weight = 800) => `${weight} ${px}px Archivo, system-ui, sans-serif`;
const HUD_INK = "#F3F1EC";
const HUD_INK_2 = "#B9C0CE";
const HUD_BG = "rgba(4,6,12,0.72)";
const HUD_EDGE = "rgba(255,255,255,0.14)";
const GOOD = "#5BD38A";
const BAD = "#D8314C";

/** The mockup's chip: 13 px heavy type in a pill (6 × 10 px padding), an optional small 11 px lead word. */
function pillV5(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, opts: { small?: string | undefined; tone?: "dark" | "gold" | "bad" | "good"; align?: "left" | "center" | "right"; alpha?: number } = {}): { w: number; h: number } {
  const tone = opts.tone ?? "dark";
  ctx.save();
  ctx.globalAlpha = opts.alpha ?? 1;
  ctx.font = FONT(11, 700);
  const sw = opts.small ? ctx.measureText(opts.small).width + 5 : 0;
  ctx.font = FONT(13);
  const tw = ctx.measureText(text).width;
  const w = Math.ceil(sw + tw + 20);
  const h = 28;
  const left = opts.align === "center" ? x - w / 2 : opts.align === "right" ? x - w : x;
  ctx.beginPath();
  ctx.roundRect(left, y, w, h, h / 2);
  if (tone === "gold") {
    const g = ctx.createLinearGradient(left, y, left, y + h);
    g.addColorStop(0, "#F6DB8C");
    g.addColorStop(1, "#D9A93E");
    ctx.fillStyle = g;
  } else ctx.fillStyle = tone === "bad" ? BAD : tone === "good" ? GOOD : HUD_BG;
  ctx.fill();
  if (tone === "dark") {
    ctx.strokeStyle = HUD_EDGE;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  if (opts.small) {
    ctx.font = FONT(11, 700);
    ctx.fillStyle = tone === "dark" ? HUD_INK_2 : tone === "bad" ? "rgba(255,255,255,0.72)" : "rgba(4,6,12,0.72)";
    ctx.fillText(opts.small, left + 10, y + h / 2 + 0.5);
  }
  ctx.font = FONT(13);
  ctx.fillStyle = tone === "gold" ? "#1A1205" : tone === "good" ? "#0B2414" : tone === "bad" ? "#FFFFFF" : HUD_INK;
  ctx.fillText(text, left + 10 + sw, y + h / 2 + 0.5);
  ctx.restore();
  return { w, h };
}

/** curlRev 5's short dotted aim line (the signed mockup): round dots along the level's share of the path, fading. */
function aimDots(ctx: CanvasRenderingContext2D, path: readonly { x: number; y: number }[], v: CurlView): void {
  if (path.length < 2) return;
  ctx.save();
  let run = 0;
  let next = 0;
  let total = 0;
  for (let k = 1; k < path.length; k++) total += Math.hypot(path[k]!.x - path[k - 1]!.x, path[k]!.y - path[k - 1]!.y);
  for (let k = 1; k < path.length; k++) {
    run += Math.hypot(path[k]!.x - path[k - 1]!.x, path[k]!.y - path[k - 1]!.y);
    if (run < next) continue;
    next = run + (v.shot ? 35 : 70);
    const p = curlProject(path[k]!.x, path[k]!.y, v);
    const a = 0.85 * (1 - run / (total + 1)) + 0.1;
    const w = v.shot ? 5 * p.k : 3.5 * p.k;
    const h = v.shot ? w * curlFlat(path[k]!.y, v) : 1.5 * p.k;
    // Seen from above the dots lie on white ice, so each carries a dark edge (the 3D view's are lit).
    if (v.shot) {
      ctx.fillStyle = `rgba(60,44,8,${(0.6 * a).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(p.sx, p.sy, w + 1.2, h + 1.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = v.shot ? `rgba(232,181,58,${a.toFixed(3)})` : `rgba(255,243,196,${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, Math.max(1.2, w), Math.max(0.8, h), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** curlRev 5: the red team's next stone, its whole path dashed in red and a ghost ring where it will stop. */
function redPreview(ctx: CanvasRenderingContext2D, s: CurlingState, v: CurlView): void {
  const path = curlRedPath(s);
  if (!path || path.length < 2) return;
  // The path draws on over the first half of the show, then holds.
  const k = Math.min(1, ((s.redShow ?? 0) + 1) / 30);
  const n = Math.max(2, Math.round(path.length * k));
  ctx.save();
  ctx.strokeStyle = "rgba(216,49,76,0.9)";
  ctx.lineWidth = 2.4;
  ctx.setLineDash([7, 6]);
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const p = curlProject(path[i]!.x, path[i]!.y, v);
    if (i === 0) ctx.moveTo(p.sx, p.sy);
    else ctx.lineTo(p.sx, p.sy);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  if (k >= 1) {
    const end = path[path.length - 1]!;
    const p = curlProject(end.x, end.y, v);
    ctx.strokeStyle = "rgba(255,138,128,0.95)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, STONE_R * 1.3 * p.k, STONE_R * 1.3 * p.k * curlFlat(end.y, v), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** curlRev 6: the next scheduled red's intended path while you play the pair before it, thin and dashed, and where it would stop. */
function redIntent(ctx: CanvasRenderingContext2D, s: CurlingState, v: CurlView): void {
  const path = curlRedIntent(s);
  if (!path || path.length < 2) return;
  ctx.save();
  ctx.strokeStyle = "rgba(216,49,76,0.6)";
  ctx.lineWidth = 1.6;
  ctx.setLineDash([4, 7]);
  ctx.beginPath();
  path.forEach((q, i) => {
    const p = curlProject(q.x, q.y, v);
    if (i === 0) ctx.moveTo(p.sx, p.sy);
    else ctx.lineTo(p.sx, p.sy);
  });
  ctx.stroke();
  const end = path[path.length - 1]!;
  const p = curlProject(end.x, end.y, v);
  ctx.beginPath();
  ctx.ellipse(p.sx, p.sy, STONE_R * p.k, STONE_R * p.k * curlFlat(end.y, v), 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** The red team's path in the house view (curlRev 5, while it shows; curlRev 6, the scheduled one while you aim). */
function insetRedPath(ctx: CanvasRenderingContext2D, s: CurlingState): void {
  const path = s.phase === CURL_OPP_SHOW ? curlRedPath(s) : s.phase === CURL_AIM ? curlRedIntent(s) : null;
  if (!path) return;
  const i = curlInsetFor(s.rev);
  const cx = i.x + i.w / 2;
  const cy = i.y + i.h / 2;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(i.x, i.y, i.w, i.h, 10);
  ctx.clip();
  ctx.strokeStyle = "rgba(216,49,76,0.95)";
  ctx.lineWidth = 1.6;
  ctx.setLineDash([3, 2.5]);
  ctx.beginPath();
  let first = true;
  for (const p of path) {
    const x = cx + p.x * i.scale;
    const y = cy + p.y * i.scale;
    if (y > i.y + i.h + 10) continue;
    if (first) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
    first = false;
  }
  ctx.stroke();
  ctx.setLineDash([]);
  const end = path[path.length - 1]!;
  ctx.beginPath();
  ctx.arc(cx + end.x * i.scale, cy + end.y * i.scale, STONE_R * i.scale * 1.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/**
 * curlRev 5's power bar (the signed mockup): a dark rounded case down the right edge, "POWER" at its top, the track a
 * green → gold → orange gradient (light at the bottom), the gold HOUSE zone boxed on it with a gold HOUSE chip to its
 * left at the zone's tee weight, and the white mark where the weight is set.
 */
function powerBarV5(ctx: CanvasRenderingContext2D, aim: CurlAim): void {
  const m = CURL_METER_V5;
  const my = (w: number) => curlMeterY(w, m);
  ctx.save();
  // The case: 12 px round the track, 28 px over it for the label.
  ctx.fillStyle = "rgba(4,6,12,0.62)";
  ctx.strokeStyle = HUD_EDGE;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(m.x - 12, m.y - 28, m.w + 24, m.h + 40, 14);
  ctx.fill();
  ctx.stroke();
  ctx.font = FONT(10);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = HUD_INK;
  ctx.fillText("POWER", m.x + m.w / 2, m.y - 11);
  // The track.
  ctx.fillStyle = "rgba(255,255,255,0.10)";
  ctx.beginPath();
  ctx.roundRect(m.x, m.y, m.w, m.h, m.w / 2);
  ctx.fill();
  const set = aim.keyWeight ?? null;
  if (set != null) {
    const y = my(set);
    const g = ctx.createLinearGradient(0, m.y + m.h, 0, m.y);
    g.addColorStop(0, "#4CC24A");
    g.addColorStop(0.55, "#F2C75C");
    g.addColorStop(1, "#FF7A3C");
    ctx.fillStyle = g;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(m.x, m.y, m.w, m.h, m.w / 2);
    ctx.clip();
    ctx.fillRect(m.x, y, m.w, m.y + m.h - y);
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(m.x + m.w / 2, m.y + m.h / 2);
    ctx.font = FONT(10, 700);
    ctx.fillStyle = "rgba(243,241,236,0.7)";
    ctx.fillText("TAP", 0, -4);
    ctx.fillText("ME", 0, 8);
    ctx.restore();
  }
  const zone = aim.zone;
  if (zone) {
    const top = my(zone.hi);
    const bottom = my(zone.lo);
    ctx.fillStyle = "rgba(232,181,58,0.18)";
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(m.x - 1, top, m.w + 2, Math.max(6, bottom - top), 6);
    ctx.fill();
    ctx.stroke();
    const tee = my(zone.tee);
    ctx.font = FONT(13);
    const lw = ctx.measureText("HOUSE").width + 20;
    const g = ctx.createLinearGradient(0, tee - 14, 0, tee + 14);
    g.addColorStop(0, "#F6DB8C");
    g.addColorStop(1, "#D9A93E");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(m.x - 22 - lw, tee - 14, lw, 28, 14);
    ctx.fill();
    ctx.fillStyle = "#1A1205";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("HOUSE", m.x - 22 - lw / 2, tee + 0.5);
  }
  if (set != null) {
    const y = my(set);
    const since = aim.snapAt != null && typeof performance !== "undefined" ? performance.now() - aim.snapAt : Infinity;
    const snap = since < CURL_SNAP_MS && !reducedMotion() ? 1 - since / CURL_SNAP_MS : 0;
    const grow = 4 * snap;
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#05080F";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(m.x - 5 - grow, y - 3 - grow * 0.3, m.w + 10 + grow * 2, 6 + grow * 0.6, 3);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** curlRev 7: the target in the house, the power while the stone is pushed and slides out, and the first stone's prompt. */
function deliveryHud(ctx: CanvasRenderingContext2D, s: CurlingState, aim: CurlAim): void {
  const aiming = s.phase === CURL_AIM;
  if (!aiming && s.phase !== CURL_SLIDE) return;
  broom(ctx, aim.broomX, aim.broomY, curlStateView(s));
  // Once it is let go the bar only shows the power thrown.
  if (aim.keyWeight != null) powerBarV5(ctx, aiming ? aim : { ...aim, zone: null });
  if (aiming && s.thrown === 0 && !aim.pushing) pillV5(ctx, CURLING_W / 2, 512, "PUSH THE STONE UP THE ICE", { align: "center" });
}

/** curlRev 7: the brush on the ice just ahead of the stone, going across with the finger, and the ice it has rubbed. */
function brushHead(ctx: CanvasRenderingContext2D, s: CurlingState, aim: CurlAim | null, nowMs: number): void {
  const b = aim?.brush;
  if (!b || nowMs - b.at > 160 || !s.live[s.active]) return;
  const v = curlStateView(s);
  const x = s.x[s.active]! / CU;
  const y = s.y[s.active]! / CU - CURL7_BRUSH_AHEAD;
  const mid = curlProject(x, y, v);
  const off = Math.max(-CURL7_BRUSH_REACH, Math.min(CURL7_BRUSH_REACH, (b.x - mid.sx) / mid.k));
  const quad = (cx: number, w: number, d: number) => {
    const at = [[cx - w, y - d], [cx + w, y - d], [cx + w, y + d], [cx - w, y + d]].map(([px, py]) => curlProject(px!, py!, v));
    ctx.beginPath();
    at.forEach((p, i) => (i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy)));
    ctx.closePath();
  };
  ctx.save();
  ctx.fillStyle = `rgba(255,255,255,${(0.55 * Math.min(1, s.sweep / 100)).toFixed(3)})`;
  quad(x, CURL7_BRUSH_REACH + 14, 6);
  ctx.fill();
  const head = curlProject(x + off, y, v);
  const side = off >= 0 ? 1 : -1;
  ctx.lineCap = "round";
  for (const [w, colour] of [[2.6, "#14181F"], [1.4, "#E8B53A"]] as const) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = w * Math.max(1, head.k);
    ctx.beginPath();
    ctx.moveTo(head.sx, head.sy - 2);
    ctx.lineTo(head.sx + side * 62 * head.k, head.sy - 46 * head.k);
    ctx.stroke();
  }
  ctx.fillStyle = "#14181F";
  quad(x + off, 14, 5);
  ctx.fill();
  ctx.restore();
}
/** The brush's place ahead of the stone's centre, and how far across it reaches (cm). */
const CURL7_BRUSH_AHEAD = 56;
const CURL7_BRUSH_REACH = 34;

/** curlRev 5's sweep taps: a ripple opening where each tap landed (44 px across at full size, 420 ms). */
function tapRipples(ctx: CanvasRenderingContext2D, aim: CurlAim | null, nowMs: number): void {
  const taps = aim?.taps;
  if (!taps?.length) return;
  const still = reducedMotion();
  ctx.save();
  for (const t of taps) {
    const age = nowMs - t.at;
    if (age < 0 || age > 420) continue;
    const k = still ? 1 : age / 420;
    ctx.strokeStyle = `rgba(255,255,255,${(0.9 * (1 - k)).toFixed(3)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 8 + 14 * k, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** The world's frame on curlRev 5 (2D): the arena and sheet, the aids, the stones, the Captain, then the HUD. */
function drawCurlingLookedV5(ctx: CanvasRenderingContext2D, s: CurlingState, aim: CurlAim | null): void {
  if (s.rev >= 7) return drawCurlingHall(ctx, s, aim, typeof performance !== "undefined" ? performance.now() : 0);
  const v = curlStateView(s);
  const layer = v.shot === "throw" ? null : staticLayer(ctx, v);
  if (layer) ctx.drawImage(layer, 0, 0, v.w, v.h);
  else paintStatic(ctx, v);
  const startX = aim?.startX ?? 0;
  if (s.phase === CURL_AIM && aim?.path) aimDots(ctx, aim.path, v);
  if (s.phase === CURL_AIM) redIntent(ctx, s, v);
  if (s.phase === CURL_OPP_SHOW) redPreview(ctx, s, v);
  const order = s.x.map((_, k) => k).filter((k) => s.live[k]).sort((a, b) => s.y[a]! - s.y[b]!);
  for (const k of order) stone(ctx, s.x[k]! / CU, s.y[k]! / CU, s.team[k] === TEAM_MINE, k * 7919 + s.seed, s.vx[k] !== 0 || s.vy[k] !== 0, v);
  if (aim && v.shot === "throw") captainV5(ctx, s, v, startX, aim.broomX);
  if (aim && v.shot === "throw" && s.phase !== CURL_TRAVEL) heldV7(ctx, s, v, aim);
  if (s.phase === CURL_AIM && aim && v.shot === "aim") {
    startRail(ctx, startX, aim.turn, v);
    if (s.rev < 7) broom(ctx, aim.broomX, aim.broomY, v);
  }
  drawCurlingHudV5(ctx, s, aim, typeof performance !== "undefined" ? performance.now() : 0);
}

/** What the signed arena is painted with: a skinned stone keeps its skin, and the Neon Rink its own hall and ice. */
const hallPaint = (past = false): CurlHallPaint => ({
  world: (c, v) => {
    const layer = past || v.shot === "throw" ? null : staticLayer(c, v);
    if (layer) c.drawImage(layer, 0, 0, v.w, v.h);
    else paintStatic(c, v);
  },
  body: curlStoneSkin(L, true) ? (c, x, y, mine, i, v) => stone(c, x, y, mine, i * 7919, false, v) : null,
});
let hallFrame: CurlHallFrame | null = null;

/** The hall with what is on its ice and nothing over it: live Curl Champ's screens have words of their own. */
export function drawCurlingWorld(ctx: CanvasRenderingContext2D, s: CurlingState, aim: CurlAim | null, nowMs: number, look: GameLook = NO_LOOK): void {
  L = look;
  try {
    paintCurlHallFrame(ctx, curlHallFrame(s, aim, nowMs, null), hallPaint());
  } finally {
    L = NO_LOOK;
  }
}

/** curlRev 7's frame (December 2026's signed arena, curlingHall.renderer.ts), then its screen and the push's power. */
function drawCurlingHall(ctx: CanvasRenderingContext2D, s: CurlingState, aim: CurlAim | null, nowMs: number): void {
  hallFrame = curlHallFrame(s, aim, nowMs, roundEndNow("curling"));
  paintCurlHallFrame(ctx, hallFrame, hallPaint());
  drawCurlHallHud(ctx, s, aim, hallFrame);
}

/** The hanging screen, and the power while the stone is pushed and slides out. */
export function drawCurlHallHud(ctx: CanvasRenderingContext2D, s: CurlingState, aim: CurlAim | null, frame: Pick<CurlHallFrame, "end" | "endMs">): void {
  drawCurlScreen(ctx, s, aim, frame.end, frame.endMs);
  const aiming = s.phase === CURL_AIM;
  // For the framed desktop screen's side board.
  noteHud({ label: "Stone", value: `${Math.max(1, Math.min(curlStonesFor(s.rev), s.thrown + (aiming || s.phase === CURL_SLIDE ? 1 : 0)))} / ${curlStonesFor(s.rev)}`, desk: true });
  if (s.rev >= 9) {
    if (aim?.guide && aim.aids9) drawCurlGuideHud(ctx, s, aim.guide, aim.aids9, curlStateView(s), typeof performance !== "undefined" ? performance.now() : 0);
  } else if (aim?.keyWeight != null && !s.over && (aiming || s.phase === CURL_SLIDE)) drawCurlPower(ctx, aim.keyWeight, aiming ? (aim.zone ?? null) : null);
}

/**
 * curlRev 5's HUD in world px (390 × 720), the same over the 2D and the 3D world (the signed mockup's layout): the STONE
 * chip top left, the house view under it, the power bar down the right while aiming, the red team's chip while it
 * throws, and while your stone runs the tap prompt at the bottom, the CARRY chip top right and the taps' ripples.
 */
export function drawCurlingHudV5(ctx: CanvasRenderingContext2D, s: CurlingState, aim: CurlAim | null, nowMs: number): void {
  const n = Math.min(curlStonesFor(s.rev), s.thrown + (s.phase === CURL_AIM || s.phase === CURL_SLIDE ? 1 : 0));
  pillV5(ctx, 12, 12, `STONE ${Math.max(1, n)}/${curlStonesFor(s.rev)}`);
  if (s.over) return;
  inset(ctx, s, aim);
  insetRedPath(ctx, s);
  if (s.rev >= 7 && aim) deliveryHud(ctx, s, aim);
  else if (s.phase === CURL_AIM && aim) powerBarV5(ctx, aim);
  if (s.phase === CURL_AIM && s.rev >= 6) {
    // The red due after this pair, and how many of your stones come before it.
    const next = s.redPlan?.[s.redNext ?? 0];
    if (next) pillV5(ctx, CURLING_W / 2 + 30, 12, `RED IN ${next[1]! - s.thrown}`, { tone: "bad", align: "center" });
  }
  if (s.phase === CURL_OPP_SHOW || s.phase === CURL_OPP_TRAVEL) {
    const left = Math.max(0, (s.redPlan?.length ?? 0) - (s.redNext ?? 0) + (s.phase === CURL_OPP_TRAVEL ? 1 : 0));
    pillV5(ctx, CURLING_W / 2 + 30, 12, s.phase === CURL_OPP_SHOW ? "RED TO THROW" : "RED THROWS", { tone: "bad", align: "center", small: left > 1 ? `${left} LEFT` : undefined });
  }
  if (s.phase === CURL_TRAVEL && s.active >= 0) {
    if (s.rev >= 7) brushHead(ctx, s, aim, nowMs);
    else tapRipples(ctx, aim, nowMs);
    pillV5(ctx, CURLING_W / 2, CURLING_H_V5 - 16 - 28, s.rev >= 7 ? "BRUSH AHEAD OF THE STONE" : "TAP FAST AHEAD OF THE STONE", { align: "center" });
    const gain = (s.gain ?? 0) / CU / 100;
    if (gain >= 0.05) pillV5(ctx, CURLING_W - 12, 12, `+${gain.toFixed(1)} m`, { small: "CARRY", tone: "good", align: "right" });
  }
}

/** curlRev 5's finish words over the world (2D and 3D): the END chip, the juice word, then the RUN BANKED pill. */
export function drawCurlingFinishV5(ctx: CanvasRenderingContext2D, s: CurlingState, fx: CurlFxTracker, nowMs: number, shotAt: { x: number; y: number } | null): void {
  const end = fx.end;
  if (!end) return;
  const t = nowMs - end.at;
  const still = reducedMotion();
  const fade = (a: number, b: number) => (still ? 1 : Math.max(0, Math.min(1, (t - a) / (b - a))));
  const out = curlEndOutcome(s);
  pillV5(ctx, 12, 12, `STONE ${Math.min(curlStonesFor(s.rev), Math.max(1, s.thrown))}/${curlStonesFor(s.rev)}`);
  // The END chip and the RUN BANKED pill come in solid, each with its words, rising a few px into place: never a
  // see-through pill (a half-faded dark pill over the white ice reads as an empty grey one).
  const rise = (k: number) => (1 - k) * (1 - k) * 8;
  const chipA = fade(400, 700);
  if (chipA > 0) {
    const text = out.kind === "win" ? `${out.counting.length} COUNTING` : out.kind === "red" ? "RED HOLDS SHOT" : "HOUSE EMPTY";
    pillV5(ctx, 130, 12 + rise(chipA), text, { small: "END", tone: out.kind === "win" ? "gold" : out.kind === "red" ? "bad" : "dark" });
  }
  if (out.kind === "win" && shotAt && t > 500 && t < 2600) {
    const a = still ? 1 : fade(500, 800) * (1 - Math.max(0, Math.min(1, (t - 2200) / 400)));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `italic ${FONT(20, 900)}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(255,200,90,0.55)";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillText("SHOT!", shotAt.x, shotAt.y - 46);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText("SHOT!", shotAt.x, shotAt.y - 48);
    ctx.restore();
  }
  const bankA = fade(CURL_FX_BANKED_MS, CURL_FX_BANKED_MS + 400);
  if (bankA > 0) {
    const line = out.kind === "win" ? `${out.counting.length} counting · end won` : out.kind === "red" ? "red holds shot" : "house empty";
    ctx.save();
    ctx.font = FONT(12);
    const kw = ctx.measureText("RUN BANKED").width + 12 * 0.12 * 10;
    ctx.font = FONT(12, 700);
    const lw = ctx.measureText(line).width;
    const w = 32 + kw + 10 + lw;
    const h = 34;
    const x = CURLING_W / 2 - w / 2;
    const y = CURLING_H_V5 - 22 - h + rise(bankA);
    ctx.fillStyle = "rgba(9,13,26,0.86)";
    ctx.strokeStyle = "rgba(226,192,122,0.55)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, h / 2);
    ctx.fill();
    ctx.stroke();
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.font = FONT(12);
    ctx.fillStyle = GOLD;
    let cx = x + 16;
    for (const ch of "RUN BANKED") {
      ctx.fillText(ch, cx, y + h / 2 + 0.5);
      cx += ctx.measureText(ch).width + 1.44;
    }
    ctx.font = FONT(12, 700);
    ctx.fillStyle = HUD_INK_2;
    ctx.fillText(line, x + 16 + kw + 10, y + h / 2 + 0.5);
    ctx.restore();
  }
}

/** A stone seen from straight above (curlRev 5's end view): the granite, its running band and the handle. */
function topStone(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, mine: boolean, dim: number): void {
  ctx.save();
  ctx.fillStyle = "rgba(10,16,28,0.28)";
  ctx.beginPath();
  ctx.arc(x + r * 0.08, y + r * 0.14, r * 1.04, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, "#B8BDC6");
  g.addColorStop(0.7, "#8B9098");
  g.addColorStop(1, "#5C616B");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#3A3F48";
  ctx.lineWidth = Math.max(1, r * 0.08);
  ctx.stroke();
  const skin = curlStoneSkin(L, mine);
  ctx.strokeStyle = skin ? skin.handle : mine ? "#E2B450" : "#D8232F";
  ctx.lineWidth = Math.max(2, r * 0.22);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - r * 0.08, y + r * 0.3);
  ctx.lineTo(x - r * 0.08, y - r * 0.25);
  ctx.quadraticCurveTo(x + r * 0.1, y - r * 0.5, x + r * 0.35, y - r * 0.3);
  ctx.stroke();
  if (dim > 0) {
    ctx.fillStyle = `rgba(40,44,52,${(0.6 * dim).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.02, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** A stone seen from `ry / rx` above the ice (curlRev 5's cameras): its shadow and side on its collision circle, then its top. */
function tiltedStone(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, lift: number, mine: boolean): void {
  ctx.fillStyle = "rgba(10,22,40,0.34)";
  ctx.beginPath();
  ctx.ellipse(x, y + ry * 0.12, rx * 1.04, ry * 1.06, 0, 0, Math.PI * 2);
  ctx.fill();
  const side = ctx.createLinearGradient(x - rx, 0, x + rx, 0);
  side.addColorStop(0, "#6A6F79");
  side.addColorStop(0.35, "#A9AEB7");
  side.addColorStop(1, "#4A4F58");
  ctx.fillStyle = side;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI);
  ctx.ellipse(x, y - lift, rx, ry, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.translate(x, y - lift);
  ctx.scale(1, ry / rx);
  topStone(ctx, 0, 0, rx, mine, 0);
  ctx.restore();
  // The handle stands up off the top, in the team's colour: a post at one end of a bar.
  const top = y - lift;
  const w = Math.max(2, rx * 0.26);
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [ink, extra] of [["rgba(20,16,10,0.55)", 1.5], [mine ? GOLD : RED, 0]] as const) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = w + extra;
    ctx.beginPath();
    ctx.moveTo(x - rx * 0.32, top);
    ctx.lineTo(x - rx * 0.32, top - rx * 0.3);
    ctx.lineTo(x + rx * 0.4, top - rx * 0.36);
    ctx.stroke();
  }
  ctx.restore();
}

/** curlRev 5's end in 2D: the house seen from overhead filling the world, lit gold under your counting stones (a win) or with red rings round the reds holding shot and your stones dimmed (a loss). Returns where the shot stone is drawn. */
function drawCurlingEndV5(ctx: CanvasRenderingContext2D, s: CurlingState, fx: CurlFxTracker, nowMs: number, still: boolean): { x: number; y: number } | null {
  const end = fx.end!;
  const i = curlInsetFor(s.rev);
  const z = still ? 1 : easeOut(curlEndZoom(end, nowMs));
  const t = nowMs - end.at;
  const k = still ? 1 : Math.max(0, Math.min(1, (t - 300) / 1300));
  const scale0 = i.scale;
  const scale1 = 205 / HOUSE_R;
  const sc = scale0 + (scale1 - scale0) * z;
  const cx = i.x + i.w / 2 + (CURLING_W / 2 - (i.x + i.w / 2)) * z;
  const cy = i.y + i.h / 2 + (395 - (i.y + i.h / 2)) * z;
  const out = curlEndOutcome(s);
  const neon = L.world ? neonRinkPalette() : null;
  ctx.save();
  // The ice under the house view grows from the inset's box to the whole world.
  const bx = i.x + (0 - i.x) * z;
  const by = i.y + (0 - i.y) * z;
  const bw = i.w + (CURLING_W - i.w) * z;
  const bh = i.h + (CURLING_H_V5 - i.h) * z;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 10 * (1 - z));
  ctx.clip();
  ctx.fillStyle = neon ? neon.ice : "#E6ECF2";
  ctx.fillRect(bx, by, bw, bh);
  for (const [r, fill] of [
    [HOUSE_R, neon ? neon.house[0] : "#1F63C9"],
    [EIGHT_FOOT_R, neon ? neon.house[1] : "#F4F7FB"],
    [FOUR_FOOT_R, neon ? neon.house[2] : "#D42A3C"],
    [BUTTON_R, neon ? neon.house[3] : "#F4F7FB"],
  ] as const) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(cx, cy, r * sc, 0, Math.PI * 2);
    ctx.fill();
  }
  if (out.kind === "win" && k > 0) {
    // The house lights gold: a warm wash on the rings and a pool of light under each counting stone.
    ctx.fillStyle = `rgba(255,200,90,${(0.3 * k).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(cx, cy, FOUR_FOOT_R * 1.25 * sc, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#26324A";
  ctx.lineWidth = Math.max(0.7, 1.2 * z);
  ctx.beginPath();
  ctx.moveTo(bx, cy);
  ctx.lineTo(bx + bw, cy);
  ctx.moveTo(cx, by);
  ctx.lineTo(cx, by + bh);
  ctx.moveTo(bx, cy - HOUSE_R * sc - 0.5);
  ctx.lineTo(bx + bw, cy - HOUSE_R * sc - 0.5);
  ctx.stroke();
  const P = (j: number) => ({ x: cx + (s.x[j]! / CU) * sc, y: cy + (s.y[j]! / CU) * sc });
  const r = STONE_R * sc;
  if (out.kind === "win") {
    for (const j of out.counting) {
      const p = P(j);
      const g = ctx.createRadialGradient(p.x, p.y, r * 0.5, p.x, p.y, r * 3.2);
      g.addColorStop(0, `rgba(255,214,110,${(0.85 * k).toFixed(3)})`);
      g.addColorStop(1, "rgba(255,214,110,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (out.kind === "red") {
    for (const j of out.holding) {
      const p = P(j);
      const g = ctx.createRadialGradient(p.x, p.y, r * 0.6, p.x, p.y, r * 2.8);
      g.addColorStop(0, `rgba(255,120,150,${(0.55 * k).toFixed(3)})`);
      g.addColorStop(1, "rgba(255,120,150,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (let j = 0; j < s.x.length; j++) {
    if (!s.live[j]) continue;
    const p = P(j);
    if (p.y < by - r || p.y > by + bh + r) continue;
    const mine = s.team[j] === TEAM_MINE;
    topStone(ctx, p.x, p.y, r, mine, out.kind === "red" && mine ? k : 0);
  }
  const pulse = still ? 1 : 0.75 + 0.25 * Math.sin(t / 200);
  if (out.kind === "win") {
    for (const j of out.counting) {
      const p = P(j);
      ctx.strokeStyle = `rgba(255,210,122,${(0.95 * k).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.5, r * 0.24);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 1.3, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (out.kind === "red") {
    for (const j of out.holding) {
      const p = P(j);
      ctx.strokeStyle = `rgba(232,48,72,${(0.95 * k * pulse).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.5, r * 0.24);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 1.35, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
  // The shot stone: your counting stone nearest the button.
  const counting = curlEndCounting(s);
  if (!counting.length) return null;
  let best = counting[0]!;
  for (const c of counting) if (Math.hypot(c.x, c.y) < Math.hypot(best.x, best.y)) best = c;
  return { x: cx + best.x * sc, y: cy + best.y * sc };
}

/**
 * The scenery beyond the world (display only): the world's own static layer (the arena, the floor and the dimmed
 * neighbouring sheets, which already run past the world's edges) carried on out to the box, so the ice and the
 * arena continue across every edge with no seam, then settling darker below the world.
 */
export function curlingScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView, rev: number | null = 1, look: GameLook = NO_LOOK): void {
  // curlRev 5's first paint, and the view with reduced motion; curlingAmbient carries the live view on over it.
  const v = (rev ?? 1) >= 7 ? curlHallFixed().aim : (rev ?? 1) >= 5 ? VIEW_AIM_V5 : curlViewFor(rev);
  L = look;
  try {
    ctx.fillStyle = sheetPal().floor;
    ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
    paintStatic(ctx, v);
  } finally {
    L = NO_LOOK;
  }
  const below = view.bottom - v.h;
  if (below > 0.01 && !v.hall) {
    const g = ctx.createLinearGradient(0, v.h, 0, view.bottom);
    g.addColorStop(0, "rgba(10,16,28,0)");
    g.addColorStop(1, "rgba(10,16,28,0.55)");
    ctx.fillStyle = g;
    ctx.fillRect(view.left, v.h, view.right - view.left, below);
  }
}

/* The view past the world's edges on curlRev 5 (as Downhill's downhillAmbient): the camera moves, so the ice below and
 * beside the world is painted with the world's own frames. */
let beyond: { ctx: CanvasRenderingContext2D; m: DOMMatrix; view: ArenaSceneView } | null = null;
let beyondShot: { v: CurlView; look: GameLook; hall?: CurlHallFrame | null } | null = null;
/** The state the hall round the world was last drawn from (curlRev 7), and whether the finish was moving in it. */
let beyondHall: { tick: number; phase: number; endMs: number; art: string } | null = null;
let beyondDrawn: CurlView | null = null;
const SEAM = 4;

function paintBeyond(): void {
  if (!beyond || !beyondShot) return;
  const { ctx, m, view } = beyond;
  const { v, look, hall } = beyondShot;
  ctx.save();
  ctx.setTransform(m);
  ctx.beginPath();
  const top = Math.max(view.top, view.boxTop ?? 0);
  if (view.left < 0) ctx.rect(view.left, top, SEAM - view.left, view.bottom - top);
  if (view.right > v.w) ctx.rect(v.w - SEAM, top, view.right - v.w + SEAM, view.bottom - top);
  if (view.bottom > v.h) ctx.rect(view.left, v.h - SEAM, view.right - view.left, view.bottom - v.h + SEAM);
  ctx.clip();
  L = look;
  try {
    // curlRev 7: the hero, the polished ice and the finish's light run on past the world's edges too.
    if (hall) paintCurlHallFrame(ctx, hall, hallPaint(true));
    else paintStatic(ctx, v);
  } finally {
    L = NO_LOOK;
  }
  ctx.restore();
  beyondDrawn = v;
}

/** The play screen's layer round the world on curlRev 5 (display only; ArcadeArenaSlot's ambient, under the world). */
export const curlingAmbient: ArenaAmbient = {
  region: "all",
  kept: () => beyondHall !== null || beyondDrawn !== null,
  draw(ctx, view) {
    beyond = { ctx, m: ctx.getTransform(), view };
    paintBeyond();
  },
};

/** The world's frame carried on past its edges: repainted only when the camera has moved (curling.tsx, curlRev 5). */
export function curlingBeyond(s: CurlingState, look: GameLook = NO_LOOK): void {
  const hall = s.rev >= 7 ? hallFrame : null;
  const v = hall?.v ?? curlStateView(s);
  beyondShot = { v, look, hall };
  if (!beyond) return;
  if (!(beyond.ctx.canvas as HTMLCanvasElement).isConnected) {
    beyond = null;
    return;
  }
  if (hall) {
    // Standing still it is one picture until the phase, the finish or the art changes.
    const art = `${look.world ?? ""}:${sportsSpritesVersion()}`;
    const was = beyondHall;
    const moving = v.shot === "throw" && (s.tick !== was?.tick || hall.endMs !== was.endMs);
    if (!moving && was && was.phase === s.phase && was.art === art && beyondDrawn === v && Math.min(4000, was.endMs) === Math.min(4000, hall.endMs)) return;
    beyondHall = { tick: s.tick, phase: s.phase, endMs: hall.endMs, art };
    return paintBeyond();
  }
  if (v !== beyondDrawn) paintBeyond();
}

/** The canvas background behind the world. */
export const CURLING_BG = "#05070C";

export type { CanvasSize };

/** One stone alone at a sheet point in a look (checks: a skin stays inside the default stone's outline). */
export function paintCurlingStoneIn(look: GameLook, ctx: CanvasRenderingContext2D, x: number, y: number, mine: boolean, rev: number): void {
  L = look;
  try {
    stone(ctx, x, y, mine, 1, false, curlViewFor(rev));
  } finally {
    L = NO_LOOK;
  }
}

/* ============================ Effects (the Sports overhaul, stage 2) ============================ */

/** The power bar's marker snap (ms). */
export const CURL_SNAP_MS = 160;
/** Where the end's house view lands (world px, curlRev 4's 390 × 640): centred, clear above the In / Out / Throw row. */
export const CURL_END_HOUSE = { x: 45, y: 96, w: 300, h: 300 };

const easeOut = (t: number) => 1 - (1 - t) * (1 - t) * (1 - t);

/**
 * The effects over the world (display only), from the observer (curlingFx.ts): broom strokes laid on the ice on the side
 * brushed, a ring where stones met, a red's trail as a takeout knocks it away, a gold line drawn from the button to a
 * stone that came to rest counting (with a gold ring) or a grey ring on a near miss, and at the end the house view zoomed
 * to the middle with the counting stones lit one by one. Reduced motion: each drawn still at its final size; reduced
 * effects (a slow phone, the battery saver): the strokes thinned to the latest few.
 */
export function drawCurlingFx(ctx: CanvasRenderingContext2D, s: CurlingState, fx: CurlFxTracker, nowMs: number): void {
  // curlRev 7's finish is the hall's own (curlingHall.renderer.ts).
  if (s.rev >= 7 && s.over) return;
  const v = curlStateView(s);
  const still = reducedMotion();
  const lite = arcadeReducedEffects();
  ctx.save();
  // Broom strokes: two short arcs laid across the line ahead of the stone, fading.
  const strokes = s.rev >= 7 ? [] : lite ? fx.strokes.slice(-3) : fx.strokes; // curlRev 7 polishes the ice itself
  for (const st of strokes) {
    const age = s.tick - st.tick;
    if (age < 0 || age >= CURL_FX_STROKE_TICKS) continue;
    const p = curlProject(st.x, st.y, v);
    const a = 0.8 * (1 - age / CURL_FX_STROKE_TICKS);
    const w = Math.max(7, 18 * p.k);
    ctx.strokeStyle = `rgba(86,118,152,${a.toFixed(3)})`;
    ctx.lineWidth = Math.max(1.6, 2.6 * p.k);
    ctx.lineCap = "round";
    for (const dy of [-3, 3]) {
      ctx.beginPath();
      ctx.moveTo(p.sx - w, p.sy + dy * p.k);
      ctx.quadraticCurveTo(p.sx, p.sy + dy * p.k - 4 * p.k * (st.side || 1), p.sx + w, p.sy + dy * p.k);
      ctx.stroke();
    }
  }
  // Stone on stone: a ring opening at the contact point.
  for (const c of fx.contacts) {
    const age = s.tick - c.tick;
    if (age < 0 || age >= CURL_FX_RING_TICKS) continue;
    const t = still ? 1 : easeOut(age / CURL_FX_RING_TICKS);
    const p = curlProject(c.x, c.y, v);
    ctx.strokeStyle = `rgba(255,255,255,${(0.85 * (1 - age / CURL_FX_RING_TICKS)).toFixed(3)})`;
    ctx.lineWidth = Math.max(1, 2.5 * p.k);
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, Math.max(2, (6 + 22 * t) * p.k), Math.max(1, (6 + 22 * t) * p.k * curlFlat(c.y, v)), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // A takeout: a fading red ring where the red left the house.
  for (const o of fx.takeouts) {
    const age = s.tick - o.tick;
    if (age < 0 || age >= CURL_FX_VERDICT_TICKS) continue;
    const p = curlProject(o.x, o.y, v);
    ctx.strokeStyle = `rgba(255,138,128,${(0.8 * (1 - age / CURL_FX_VERDICT_TICKS)).toFixed(3)})`;
    ctx.lineWidth = Math.max(1, 2 * p.k);
    ctx.setLineDash([4 * Math.max(0.5, p.k), 3 * Math.max(0.5, p.k)]);
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, STONE_R * 1.6 * p.k, STONE_R * 1.6 * p.k * curlFlat(o.y, v), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // A stone at rest: counting (a gold line from the button to it, then its gold ring) or a near miss (a grey ring).
  for (const d of fx.verdicts) {
    const age = s.tick - d.tick;
    if (age < 0 || age >= CURL_FX_VERDICT_TICKS) continue;
    const fade = age < CURL_FX_VERDICT_TICKS - 20 ? 1 : (CURL_FX_VERDICT_TICKS - age) / 20;
    const p = curlProject(d.x, d.y, v);
    const rx = STONE_R * 1.45 * p.k;
    if (d.kind === "count") {
      const grow = still ? 1 : Math.min(1, age / 18);
      const b = curlProject(0, 0, v);
      ctx.strokeStyle = `rgba(232,181,58,${(0.9 * fade).toFixed(3)})`;
      ctx.lineWidth = Math.max(1, 2.2 * p.k);
      ctx.beginPath();
      ctx.moveTo(b.sx, b.sy);
      ctx.lineTo(b.sx + (p.sx - b.sx) * grow, b.sy + (p.sy - b.sy) * grow);
      ctx.stroke();
      if (grow >= 1) {
        ctx.lineWidth = Math.max(1.5, 3 * p.k);
        ctx.beginPath();
        ctx.ellipse(p.sx, p.sy, rx, rx * curlFlat(d.y, v), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = `rgba(200,206,216,${(0.85 * fade).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.5, 2.6 * p.k);
      ctx.beginPath();
      ctx.ellipse(p.sx, p.sy, rx, rx * curlFlat(d.y, v), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
  // The far house is small on the sheet, so the house view (top right) carries the same moments where they read.
  if (!fx.end) insetFx(ctx, s, fx, still);
  if (fx.end && s.rev >= 5) {
    // curlRev 5: the house from overhead, then the finish words over it.
    const shot = drawCurlingEndV5(ctx, s, fx, nowMs, still);
    drawCurlingFinishV5(ctx, s, fx, nowMs, shot);
  } else if (fx.end && s.rev >= 4) drawCurlingEnd(ctx, s, fx, nowMs, still);
}

/** The house view's copy of the in-play moments: the contact ring, the takeout's trail, the gold and grey rings. */
function insetFx(ctx: CanvasRenderingContext2D, s: CurlingState, fx: CurlFxTracker, still: boolean): void {
  const i = curlInsetFor(s.rev);
  const cx = i.x + i.w / 2;
  const cy = i.y + i.h / 2;
  const P = (x: number, y: number) => ({ x: cx + x * i.scale, y: cy + y * i.scale });
  const sr = STONE_R * i.scale;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(i.x, i.y, i.w, i.h, 10);
  ctx.clip();
  for (const c of fx.contacts) {
    const age = s.tick - c.tick;
    if (age < 0 || age >= CURL_FX_RING_TICKS) continue;
    const t = still ? 1 : easeOut(age / CURL_FX_RING_TICKS);
    const p = P(c.x, c.y);
    ctx.strokeStyle = `rgba(27,30,36,${(0.85 * (1 - age / CURL_FX_RING_TICKS)).toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, sr * (0.5 + 1.6 * t), 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const o of fx.takeouts) {
    const age = s.tick - o.tick;
    if (age < 0 || age >= CURL_FX_VERDICT_TICKS) continue;
    const p = P(o.x, o.y);
    ctx.strokeStyle = `rgba(196,42,46,${(0.9 * (1 - age / CURL_FX_VERDICT_TICKS)).toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 2.5]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, sr * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const d of fx.verdicts) {
    const age = s.tick - d.tick;
    if (age < 0 || age >= CURL_FX_VERDICT_TICKS) continue;
    const fade = age < CURL_FX_VERDICT_TICKS - 20 ? 1 : (CURL_FX_VERDICT_TICKS - age) / 20;
    const p = P(d.x, d.y);
    if (d.kind === "count") {
      const grow = still ? 1 : Math.min(1, age / 18);
      ctx.strokeStyle = `rgba(232,181,58,${fade.toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + (p.x - cx) * grow, cy + (p.y - cy) * grow);
      ctx.stroke();
      if (grow >= 1) {
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, sr * 1.55, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = `rgba(110,118,132,${fade.toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, sr * 1.55, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** The end: the house view grows from its corner to the middle and the counting stones light one by one. */
function drawCurlingEnd(ctx: CanvasRenderingContext2D, s: CurlingState, fx: CurlFxTracker, nowMs: number, still: boolean): void {
  const end = fx.end!;
  const i = curlInsetFor(s.rev);
  const z = still ? 1 : easeOut(curlEndZoom(end, nowMs));
  const T = CURL_END_HOUSE;
  const w = i.w + (T.w - i.w) * z;
  const x = i.x + (T.x - i.x) * z;
  const y = i.y + (T.y - i.y) * z;
  const k = w / i.w;
  ctx.save();
  // A dim over the sheet behind it as it grows (the run is over: nothing below is live).
  ctx.fillStyle = `rgba(3,6,12,${(0.45 * z).toFixed(3)})`;
  ctx.fillRect(0, 0, CURLING_W, curlViewFor(s.rev).h);
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.translate(-i.x, -i.y);
  inset(ctx, s, null);
  const lit = curlEndLit(end, nowMs);
  const cx = i.x + i.w / 2;
  const cy = i.y + i.h / 2;
  end.stones.forEach((st, n) => {
    if (n >= lit) return;
    const since = nowMs - end.at - CURL_FX_ZOOM_MS_R - n * end.gap;
    const pop = still ? 1 : Math.min(1, Math.max(0, since / 140));
    const px = cx + st.x * i.scale;
    const py = cy + st.y * i.scale;
    const r = STONE_R * i.scale * (1.35 + 0.35 * (1 - pop));
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 1.6 / k + 0.8;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.stroke();
    // Its count beside it.
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(px + r * 0.9, py - r * 0.9, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#05080F";
    ctx.font = "800 5.5px Archivo, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(n + 1), px + r * 0.9, py - r * 0.9 + 0.3);
  });
  ctx.restore();
  // The count under the house, in plain words.
  if (z >= 1) {
    const text = end.stones.length === 0 ? "None counting" : `Counting ${Math.min(lit, end.stones.length)} of ${curlStonesFor(s.rev)}`;
    ctx.save();
    ctx.font = "800 18px Archivo, system-ui, sans-serif";
    const tw = ctx.measureText(text).width + 28;
    ctx.fillStyle = "#05080FE6";
    ctx.beginPath();
    ctx.roundRect(CURLING_W / 2 - tw / 2, T.y + T.h + 12, tw, 34, 17);
    ctx.fill();
    ctx.fillStyle = "#F3F1EC";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, CURLING_W / 2, T.y + T.h + 29);
    ctx.restore();
  }
}
