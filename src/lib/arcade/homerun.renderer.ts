/**
 * Home Run's art (display only; never imported by the sim or the server; redrawn 31 Oct 2026 for the Sports tuning
 * batch). A fixed camera behind the plate, just over the batter's right shoulder: the night park (sky, floodlight
 * banks with bloom, two packed tiers of fans with an LED ribbon, the radar board, the padded wall with its distance
 * markers, the foul poles, the seeded signs, the outfield, the infield, the mound and the plate's dirt) is painted once
 * per canvas size and seed (deviceLayer); per frame the pitcher, the pitch, the batter and his swing, the batted ball,
 * the crowd's flashes and cheers, the call with Early / Perfect / Late and the contact-height marker, the radar
 * board's reading and the HUD chips are drawn.
 *
 * homerunRev 3 (1 Nov 2026): the pitcher's tell for the last HOMERUN_TELL_TICKS of the wind-up (the arm slot on the
 * figure, a flash of the pitch's colour at the glove and a grip bubble beside him: `paintTell`), the swing chip
 * (CONTACT / POWER, the choice standing, locked at the release) and Early / Perfect / Late against the pitch kind's own
 * perfect tick (homerunPerfectOffset). Earlier revisions draw as before.
 *
 * homerunRev 4 (3 Nov 2026, pick your spot): no tell and no swing chip; the five fixed signs (HOMERUN_V4_SIGNS) on the
 * fence, the scoreboard and the upper deck, the pitch's lit one glowing with a BONUS tag; the six fielders standing in
 * their catch areas (shifting between pitches); the batter's spot marker; a faint ring closing on the pitch as the tap's
 * moment comes; the pitch's name beside it in flight; CAUGHT calls; the perfect-streak chip. The batted ball lands where
 * the sim put it (homerunV4Landing), on the same field mapping a spot is tapped on.
 *
 * The near field (plate, batter, mound) is a pinhole projection (`proj`, feet); the outfield wall and the stands use a
 * panoramic angle mapping (spray angle → screen x) so both foul poles stay in view. The strike zone and the pitch's
 * plate point are the sim's own world px (homerunBallAt, the plan); the batter is a jointed 3-D figure projected
 * through the same camera, and his swing reaches the plate on the sim's contact tick at the swipe's height, so a
 * mistimed swing visibly passes before or after the ball. The park is painted out to any extent, so the play screen's
 * scenery beyond the world (homerunScene) is the same park carried on with no seam.
 */
import { artHash, reducedMotion } from "./art.renderer";
import { artCanvas, artContext, deviceLayer } from "./cache.renderer";
import { arcadeFx, ARCADE_FX_DISPLAY_FONT } from "./arcadeFx.renderer";
import { glassPill, glossSpot } from "./sportsGlass.renderer";
import { HOMERUN_FX, HOMERUN_FX_V2 } from "./sportsFx.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import type { CanvasSize } from "./engine";
import type { HrSwipe } from "./homerunSwipe";
import { drawHomerunPark } from "./homerunPark.renderer";
import {
  homerunBallAt,
  homerunCurrent,
  homerunFence,
  homerunGame,
  homerunPerfectOffset,
  homerunPlan,
  HOMERUN_MODE_POWER,
  HOMERUN_REV_3,
  HOMERUN_REV_4,
  HOMERUN_TELL_TICKS,
  HOMERUN_V4_SIGNS,
  homerunGroundY,
  homerunStandY,
  homerunV4Target,
  homerunV4XOf,
  OUT_CAUGHT,
  type HomerunFielder,
  type HomerunV4Sign,
  PITCH_CHANGEUP,
  PITCH_CURVE,
  PITCH_DROP,
  HOMERUN_PITCHES,
  HOMERUN_PITCH_NAMES,
  HOMERUN_SIGNS,
  HOMERUN_SWING_TICKS,
  HOMERUN_WINDUP_TICKS,
  HOMERUN_WORLD_H,
  HOMERUN_WORLD_W,
  HOMERUN_ZONE_X0,
  HOMERUN_ZONE_X1,
  HOMERUN_ZONE_Y0,
  HOMERUN_ZONE_Y1,
  OUT_FAIR,
  OUT_FOUL,
  OUT_HOMER,
  OUT_TAKEN,
  OUT_WHIFF,
  type HomerunHit,
  type HomerunPitch,
  type HomerunPlan,
  type HomerunSign,
  type HomerunState,
  HOMERUN_REV_5,
} from "./homerun";
import {
  hr5Fence,
  homerunInningsPlan,
  hr5BasesBefore,
  hr5Moves,
  HR_LEVEL_SETTINGS,
  HR5_CHOICE,
  HR5_BALL,
  HR5_FOUL,
  HR5_GROUND_Q,
  HR5_HOMER,
  HR5_MODE_POWER,
  HR5_OUT_CAUGHT,
  HR5_OUTCOME_NAMES,
  HR5_PLAN_PITCHES,
  HR5_SINGLE,
  HR5_STRIKE_CALLED,
  HR5_WHIFF,
  type Hr5Hit,
  type Hr5Inn,
  type Hr5Pitch,
  type Hr5Fielder,
  hr7InGap,
  HR5_DOUBLE,
  HR5_TRIPLE,
  HR7_BALL_R,
  HR7_BALL_R0,
  HR7_PITCH_NAMES,
  HR7_PITCH_SPIN,
  HR7_SHIFT_NAMES,
  HR7_CROP,
  HR8_ON_BASE_FULL,
  HR8_RUNS_FULL,
  HR7_VIEW_H,
} from "./homerunInnings";

export const HOMERUN_ART_BG = "#04060D";

const W = HOMERUN_WORLD_W;
const H = HOMERUN_WORLD_H;
const MONO = "'Duelz Mono', 'JetBrains Mono', ui-monospace, monospace";

/* ------------------------------------------------------------ the camera */

/**
 * The camera: 16 ft behind the plate, 9 ft up, 1.21 ft toward the batter's side, looking level at centre field. The
 * strike zone (world px 212–304 × 446–566) is then 1.25–3.56 ft up over the plate, 52 px to the foot at its depth.
 */
const CX = 195;
const YH = 163;
const F = 832;
const CAM_H = 9;
const CAM_BACK = 16;
const CAM_X = -1.21;

interface Pt {
  x: number;
  y: number;
  s: number;
  d: number;
}

/** A field point (x toward first base, y up, z toward centre field, feet; the plate at the origin) on screen. */
function proj(x: number, z: number, y = 0): Pt {
  const d = Math.max(0.8, z + CAM_BACK);
  return { x: CX + (F * (x - CAM_X)) / d, y: YH + (F * (CAM_H - y)) / d, s: F / d, d };
}
type V3 = [number, number, number];
const P = (v: V3): Pt => proj(v[0], v[2], v[1]);

/** The plate plane (z = 0): a screen point back to field feet (x, height). */
function plateFeet(sx: number, sy: number): { x: number; h: number } {
  return { x: ((sx - CX) * CAM_BACK) / F + CAM_X, h: CAM_H - ((sy - YH) * CAM_BACK) / F };
}

/* ------------------------------------------------- homerunRev 4's play view */

/**
 * homerunRev 4's play view (3 Nov 2026, display only; Joe's audit): the camera pulled up and back. The batter used to
 * fill the left half and the outfield, where the spot is tapped, was a thin band. The view is now a warp of the world
 * the sim measures in (`hvPt`): the stands as they were (rows 0–168, so the signs keep their size), the outfield and
 * infield (rows 168–300) drawn about twice as tall, a smooth blend (300–380), then the near field, the plate and the
 * batter at HV_NEAR_K of their size, scaled about the centre line. The static park is painted in world px and blitted
 * through the warp once per size (`paintWarpedPark`); fielders, the spot, the pitcher and the balls are placed through
 * it at their own shape; a tap is taken back through the exact inverse (`homerunV4ViewToWorld`) before it is sent, so
 * the sim's field coordinates, timing and every input are unchanged. Earlier revisions draw as before.
 */
const HV_OLD = [168, 300, 380, H] as const;
const HV_NEW = [168, 450, 520, H] as const;
export const HV_NEAR_K = (HV_NEW[3] - HV_NEW[2]) / (HV_OLD[3] - HV_OLD[2]);
const HV_AX = CX;
/** A world row's row in the view (identity above the stands' foot, the near field's slope extended below the world). */
function hvY(y: number): number {
  if (y <= HV_OLD[0]) return y;
  for (let i = 1; i < HV_OLD.length; i++) {
    if (y <= HV_OLD[i]!) {
      const a = HV_OLD[i - 1]!;
      return HV_NEW[i - 1]! + ((y - a) * (HV_NEW[i]! - HV_NEW[i - 1]!)) / (HV_OLD[i]! - a);
    }
  }
  return H + (y - H) * HV_NEAR_K;
}
/** The inverse of hvY. */
function hvUnY(y: number): number {
  if (y <= HV_NEW[0]) return y;
  for (let i = 1; i < HV_NEW.length; i++) {
    if (y <= HV_NEW[i]!) {
      const a = HV_NEW[i - 1]!;
      return HV_OLD[i - 1]! + ((y - a) * (HV_OLD[i]! - HV_OLD[i - 1]!)) / (HV_NEW[i]! - a);
    }
  }
  return H + (y - H) / HV_NEAR_K;
}
/** The horizontal scale at a world row: 1 down to the infield, blending to HV_NEAR_K over the blend rows. */
function hvSX(y: number): number {
  if (y <= HV_OLD[1]) return 1;
  if (y >= HV_OLD[2]) return HV_NEAR_K;
  return 1 + ((y - HV_OLD[1]) / (HV_OLD[2] - HV_OLD[1])) * (HV_NEAR_K - 1);
}
/** A drawn item's size at a world row (fielders and balls a little larger on the taller outfield, smaller near the plate). */
function hvItemK(y: number): number {
  if (y <= 160) return 1;
  if (y <= 190) return 1 + ((y - 160) / 30) * 0.3;
  if (y <= HV_OLD[1]) return 1.3;
  if (y >= HV_OLD[2]) return HV_NEAR_K;
  return 1.3 + ((y - HV_OLD[1]) / (HV_OLD[2] - HV_OLD[1])) * (HV_NEAR_K - 1.3);
}
/** Whether the frame being drawn is homerunRev 4's warped view (set by drawHomerunWorld for the frame). */
let hvOn = false;
/** A world point in the frame's view (identity when the view is not warped). */
function hvPt(x: number, y: number): { x: number; y: number } {
  if (!hvOn) return { x, y };
  return { x: HV_AX + (x - HV_AX) * hvSX(y), y: hvY(y) };
}
/** A view point (world px of the stage) back to the world px the sim measures in: the exact inverse of the warp. */
export function homerunV4ViewToWorld(x: number, y: number): { x: number; y: number } {
  const wy = hvUnY(y);
  return { x: HV_AX + (x - HV_AX) / hvSX(wy), y: wy };
}
/** A world point drawn in the view (for checks and the shots tool). */
export function homerunV4WorldToView(x: number, y: number): { x: number; y: number } {
  return { x: HV_AX + (x - HV_AX) * hvSX(y), y: hvY(y) };
}
/** Draws `paint` (in world px about (x, y)) at that point's place in the view, at its own shape scaled by `k`. */
function hvAt(ctx: CanvasRenderingContext2D, x: number, y: number, paint: () => void, k = hvOn ? hvItemK(y) : 1): void {
  if (!hvOn) {
    paint();
    return;
  }
  const q = hvPt(x, y);
  ctx.save();
  ctx.translate(q.x, q.y);
  ctx.scale(k, k);
  ctx.translate(-x, -y);
  paint();
  ctx.restore();
}
/** The near field's affine part of the warp (rows HV_OLD[2] and below), for the batter, the plate and the zone. */
function hvNear(ctx: CanvasRenderingContext2D): void {
  if (!hvOn) return;
  ctx.translate(HV_AX - HV_AX * HV_NEAR_K, HV_NEW[2] - HV_OLD[2] * HV_NEAR_K);
  ctx.scale(HV_NEAR_K, HV_NEAR_K);
}

/**
 * The static park through the warp, over a view rectangle (world px of the stage): painted once at world px into an
 * offscreen canvas wide and tall enough to cover the rectangle once warped, then copied in bands (the stands and the
 * near field in one copy each, the outfield stretched in one, the blend in one-row strips). Painted straight (no warp)
 * where no offscreen canvas exists.
 */
function paintWarpedPark(c: CanvasRenderingContext2D, plan: HomerunPlan | null, v: Extent): void {
  const t = typeof c.getTransform === "function" ? c.getTransform() : null;
  const ds = t ? Math.max(0.5, Math.min(4, Math.hypot(t.a, t.b))) : 1;
  const x0o = HV_AX + (v.x0 - HV_AX) / HV_NEAR_K - 4;
  const x1o = HV_AX + (v.x1 - HV_AX) / HV_NEAR_K + 4;
  const y0o = Math.min(v.y0, 0) - 4;
  const y1o = hvUnY(v.y1) + 4;
  const e: Extent = { x0: x0o, x1: x1o, y0: y0o, y1: y1o };
  const sw = Math.ceil((x1o - x0o) * ds);
  const sh = Math.ceil((y1o - y0o) * ds);
  const src = sw * sh <= 24_000_000 ? artCanvas(sw, sh) : null;
  const sc = src ? (artContext(src) as CanvasRenderingContext2D | null) : null;
  if (!src || !sc) {
    paintHomerunPark(c, plan, v, true);
    return;
  }
  sc.scale(ds, ds);
  sc.translate(-x0o, -y0o);
  sc.fillStyle = "#3E2B1C";
  sc.fillRect(x0o, y0o, x1o - x0o, y1o - y0o);
  paintHomerunPark(sc, plan, e, true);
  const img = src as CanvasImageSource;
  const band = (ya: number, yb: number) => {
    if (yb <= ya) return;
    const ua = hvUnY(ya);
    const ub = hvUnY(yb);
    const k = hvSX((ua + ub) / 2);
    const oa = HV_AX + (v.x0 - HV_AX) / k;
    const ob = HV_AX + (v.x1 - HV_AX) / k;
    c.drawImage(img, (oa - x0o) * ds, (ua - y0o) * ds, (ob - oa) * ds, (ub - ua) * ds, v.x0, ya, v.x1 - v.x0, yb - ya + 0.6);
  };
  band(v.y0, Math.min(v.y1, HV_NEW[0]));
  band(Math.max(v.y0, HV_NEW[0]), Math.min(v.y1, HV_NEW[1]));
  for (let y = Math.max(v.y0, HV_NEW[1]); y < Math.min(v.y1, HV_NEW[2]); y += 1) band(y, Math.min(y + 1, HV_NEW[2]));
  band(Math.max(v.y0, HV_NEW[2]), v.y1);
}

/** The outfield's panoramic mapping: spray angle (tenths of a degree, + = left field) → screen x. */
export function homerunSprayX(spray: number): number {
  return CX - (spray / 10) * 4;
}
const sprayAt = (x: number) => ((CX - x) / 4) * 10;
/** The top of the outfield wall at a spray angle (deepest in centre, so highest on screen). */
function wallTop(spray: number): number {
  return 168 + (400 - homerunFence(spray)) * 0.08;
}
const WALL_H = 10;

/** How far the static park is painted (the world, or the play screen's whole box for the scenery). */
interface Extent {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
const WORLD_EXTENT: Extent = { x0: -24, x1: W + 24, y0: -8, y1: H + 8 };

/* ------------------------------------------------------------ the park */

function paintSky(ctx: CanvasRenderingContext2D, e: Extent): void {
  const g = ctx.createLinearGradient(0, -60, 0, 60);
  g.addColorStop(0, "#02040A");
  g.addColorStop(0.6, "#060B1A");
  g.addColorStop(1, "#0C1430");
  ctx.fillStyle = g;
  ctx.fillRect(e.x0, e.y0, e.x1 - e.x0, 60 - e.y0);
  const sx0 = Math.floor(e.x0 / 20) * 20;
  for (let x = sx0; x < e.x1; x += 20) {
    const h = artHash(Math.round(x), 77);
    if (h % 3) continue;
    ctx.fillStyle = `rgba(220,230,255,${0.25 + ((h >>> 20) % 50) / 100})`;
    ctx.fillRect(x + ((h >>> 4) % 20), -2 + ((h >>> 9) % 26), (h >>> 6) % 5 === 0 ? 1.6 : 1, (h >>> 6) % 5 === 0 ? 1.6 : 1);
  }
}

/** One floodlight bank on its gantry above the roof: the lamps, their bloom and a soft beam down onto the field. */
function paintFloodlight(ctx: CanvasRenderingContext2D, cx: number, top: number, w: number): void {
  ctx.fillStyle = "#0A0E17";
  ctx.fillRect(cx - 1.5, top + 16, 3, 32 - top);
  ctx.fillStyle = "#161C2A";
  ctx.fillRect(cx - w / 2 - 3, top - 3, w + 6, 19);
  const cols = Math.round(w / 6.5);
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (c + r) % 5 === 0 ? "#FFE9C4" : "#FFF9EC";
      ctx.fillRect(cx - w / 2 + 1.5 + c * ((w - 3) / cols), top + 1 + r * 6.5, 4, 4.4);
    }
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const bloom = ctx.createRadialGradient(cx, top + 6, 2, cx, top + 6, w * 1.5);
  bloom.addColorStop(0, "rgba(255,246,222,0.9)");
  bloom.addColorStop(0.22, "rgba(255,236,196,0.32)");
  bloom.addColorStop(1, "rgba(255,230,180,0)");
  ctx.fillStyle = bloom;
  ctx.fillRect(cx - w * 1.5, top + 6 - w * 1.5, w * 3, w * 3);
  const beam = ctx.createLinearGradient(0, top + 14, 0, 420);
  beam.addColorStop(0, "rgba(255,240,205,0.10)");
  beam.addColorStop(1, "rgba(255,240,205,0)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, top + 14);
  ctx.lineTo(cx + w / 2, top + 14);
  ctx.lineTo(CX + (cx - CX) * 0.35 + 90, 420);
  ctx.lineTo(CX + (cx - CX) * 0.35 - 90, 420);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

const SHIRTS = ["#E9ECF2", "#1F2E5C", "#F2C75C", "#B8443A", "#2B4C8C", "#D9D2BC", "#7A2C3A", "#3E6E7E", "#F4F4F4", "#18223F", "#C9A24A", "#5B6B8C"];
const SKIN = ["#3A2A20", "#C69C7A", "#8A5E44", "#E2B596", "#5C3F2C"];

/**
 * A packed tier of fans between y0 and y1: rows of shaded heads (some capped) and shirts, a concrete step under each,
 * a few standing; lit warm from the floodlights at the front and falling off toward the back.
 */
function paintCrowd(ctx: CanvasRenderingContext2D, e: Extent, y0: number, y1: number, size: number, salt: number): void {
  const rowH = size * 1.45;
  const step = size * 1.02;
  let row = 0;
  for (let y = y1 - rowH; y >= y0 - rowH * 0.5; y -= rowH, row++) {
    const depth = (y - y0) / Math.max(1, y1 - y0);
    ctx.fillStyle = "#0B0F19";
    ctx.fillRect(e.x0, y + rowH - 1.1, e.x1 - e.x0, 1.1);
    const start = Math.floor(e.x0 / step) * step + (row % 2) * (step / 2);
    for (let x = start; x < e.x1 + step; x += step) {
      const h = artHash(Math.round(x * 10) + row * 997, salt);
      if (h % 13 === 0) continue;
      const stand = h % 17 === 1 ? size * 0.5 : 0;
      const lit = 0.5 + 0.5 * depth;
      ctx.globalAlpha = 0.55 + 0.45 * lit;
      ctx.fillStyle = SHIRTS[(h >>> 3) % SHIRTS.length]!;
      ctx.beginPath();
      ctx.roundRect(x - size * 0.46, y + size * 0.55 - stand, size * 0.92, size * 0.95 + stand, size * 0.25);
      ctx.fill();
      ctx.fillStyle = SKIN[(h >>> 7) % SKIN.length]!;
      ctx.beginPath();
      ctx.arc(x, y + size * 0.33 - stand, size * 0.31, 0, Math.PI * 2);
      ctx.fill();
      if ((h >>> 11) % 4 === 0) {
        ctx.fillStyle = (h >>> 13) % 2 ? "#1F2E5C" : "#B8443A";
        ctx.fillRect(x - size * 0.33, y + size * 0.08 - stand, size * 0.66, size * 0.22);
      }
    }
  }
  ctx.globalAlpha = 1;
  const wash = ctx.createLinearGradient(0, y0, 0, y1);
  wash.addColorStop(0, "rgba(4,7,16,0.45)");
  wash.addColorStop(1, "rgba(255,226,170,0.07)");
  ctx.fillStyle = wash;
  ctx.fillRect(e.x0, y0 - rowH, e.x1 - e.x0, y1 - y0 + rowH);
}

function signText(i: number): string {
  return ["450 CLUB", "DEEP", "LIGHTS OUT", "JOULZ", "MOONSHOT"][i % 5]!;
}

/** Where sign `s` sits on screen (on the lower tier's front, just above the wall). */
export function homerunSignBox(s: HomerunSign): { x: number; y: number; w: number; h: number } {
  const x0 = homerunSprayX(s.angle + s.half);
  const x1 = homerunSprayX(s.angle - s.half);
  const y = wallTop(s.angle) - 21 - Math.round((s.lift - 30) * 0.3);
  return { x: x0, y, w: x1 - x0, h: 12 };
}

function paintSign(ctx: CanvasRenderingContext2D, s: HomerunSign, i: number, lit: boolean): void {
  const b = homerunSignBox(s);
  ctx.save();
  ctx.fillStyle = "#05070D";
  ctx.fillRect(b.x - 1.5, b.y - 1.5, b.w + 3, b.h + 3);
  const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
  g.addColorStop(0, lit ? "#2E2510" : "#14161E");
  g.addColorStop(1, lit ? "#140F05" : "#0B0C12");
  ctx.fillStyle = g;
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = lit ? "#F2C75C" : "rgba(242,199,92,0.3)";
  ctx.lineWidth = 1;
  ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
  ctx.fillStyle = lit ? "#FFE7A3" : "rgba(255,231,163,0.4)";
  ctx.font = `800 7px ${ARCADE_FX_DISPLAY_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(signText(i), b.x + b.w / 2, b.y + b.h / 2 + 0.5);
  if (lit) {
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = "rgba(242,199,92,0.08)";
    ctx.fillRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8);
  }
  ctx.restore();
}

/**
 * homerunRev 4's sign (a fixed box of the sim's own): a fence board, the scoreboard panel or an upper-deck banner. Lit,
 * it glows gold with a pulse `k` (0…1) and a BONUS tag under it.
 */
function paintV4Sign(ctx: CanvasRenderingContext2D, s: HomerunV4Sign, lit: boolean, k: number): void {
  ctx.save();
  ctx.fillStyle = "#05070D";
  ctx.fillRect(s.x - 1.5, s.y - 1.5, s.w + 3, s.h + 3);
  if (s.tier === "board") {
    // The scoreboard: a framed panel on two legs.
    ctx.fillStyle = "#0C0F18";
    ctx.fillRect(s.x + 6, s.y + s.h, 3, 6);
    ctx.fillRect(s.x + s.w - 9, s.y + s.h, 3, 6);
  }
  const g = ctx.createLinearGradient(0, s.y, 0, s.y + s.h);
  g.addColorStop(0, lit ? "#3A2E10" : s.tier === "upper" ? "#1A1426" : "#14161E");
  g.addColorStop(1, lit ? "#1A1306" : "#0B0C12");
  ctx.fillStyle = g;
  ctx.fillRect(s.x, s.y, s.w, s.h);
  ctx.strokeStyle = lit ? "#F2C75C" : "rgba(242,199,92,0.35)";
  ctx.lineWidth = lit ? 1.4 : 1;
  ctx.strokeRect(s.x + 0.5, s.y + 0.5, s.w - 1, s.h - 1);
  ctx.fillStyle = lit ? "#FFE7A3" : "rgba(255,231,163,0.5)";
  ctx.font = `800 ${s.tier === "board" ? 9 : 7}px ${ARCADE_FX_DISPLAY_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(s.text, s.x + s.w / 2, s.y + s.h / 2 + 0.5);
  if (lit) {
    ctx.globalCompositeOperation = "lighter";
    const r = Math.max(s.w, s.h) * (0.9 + 0.25 * k);
    const glow = ctx.createRadialGradient(s.x + s.w / 2, s.y + s.h / 2, 2, s.x + s.w / 2, s.y + s.h / 2, r);
    glow.addColorStop(0, `rgba(255,214,110,${0.3 + 0.15 * k})`);
    glow.addColorStop(1, "rgba(255,214,110,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(s.x + s.w / 2 - r, s.y + s.h / 2 - r, r * 2, r * 2);
    ctx.globalCompositeOperation = "source-over";
    // The BONUS tag under the sign.
    ctx.font = `800 7.5px ${MONO}`;
    const tw = ctx.measureText("BONUS").width + 8;
    const ty = s.y + s.h + (s.tier === "board" ? 7 : 2);
    ctx.fillStyle = "rgba(242,199,92,0.95)";
    ctx.beginPath();
    ctx.roundRect(s.x + s.w / 2 - tw / 2, ty, tw, 10, 5);
    ctx.fill();
    ctx.fillStyle = "#1A1206";
    ctx.fillText("BONUS", s.x + s.w / 2, ty + 5.5);
  }
  ctx.restore();
}

/** homerunRev 4: where a fielder stands on screen (the same field mapping a spot is tapped on). */
function fielderAt(f: Pick<HomerunFielder, "spray" | "feet">): { x: number; y: number; s: number } {
  return { x: homerunV4XOf(f.spray), y: homerunGroundY(f.feet), s: F / (f.feet + CAM_BACK) };
}

/** A fielder's catch area: a soft disc on the grass (its sim area: ±half degrees, ±depth feet). */
function paintCatchArea(ctx: CanvasRenderingContext2D, f: HomerunFielder, alpha = 1): void {
  const c = fielderAt(f);
  // Its near and far edges through the frame's view (homerunRev 4's warp; identity otherwise).
  const near = hvPt(c.x, homerunGroundY(f.feet - f.depth));
  const far = hvPt(c.x, homerunGroundY(f.feet + f.depth));
  const rx = (f.half / 10) * 4 * (hvOn ? hvSX(c.y) : 1);
  const ry = Math.max(3, (near.y - far.y) / 2);
  const cy = (near.y + far.y) / 2;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "rgba(220,255,225,0.10)";
  ctx.strokeStyle = "rgba(220,255,225,0.28)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(c.x, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * A fielder (the polish plan's C4.10, Joe, 20 Nov 2026): a small Captain-style figure in white kit with navy trim, a
 * navy helmet with a gold visor line, standing on a clear shadow disc, glove out (raised when making a catch). Display
 * only; the catch area is the sim's.
 */
function paintFielder(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, catching: number): void {
  const h = Math.max(9, Math.min(34, s * 6));
  const u = h / 16;
  ctx.save();
  // The shadow disc on the grass.
  ctx.fillStyle = "rgba(0,0,0,0.42)";
  ctx.beginPath();
  ctx.ellipse(x + 0.8 * u, y + 0.3 * u, 4.6 * u, 1.6 * u, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs: white trousers, navy boots.
  ctx.fillStyle = "#EEF1F6";
  ctx.fillRect(x - 2.2 * u, y - 6 * u, 1.8 * u, 5.2 * u);
  ctx.fillRect(x + 0.4 * u, y - 6 * u, 1.8 * u, 5.2 * u);
  ctx.fillStyle = "#1B2547";
  ctx.fillRect(x - 2.4 * u, y - 1.1 * u, 2.1 * u, 1.1 * u);
  ctx.fillRect(x + 0.3 * u, y - 1.1 * u, 2.1 * u, 1.1 * u);
  // Body: a white shirt lit from the left, a navy belt and a gold bolt on the chest.
  const body = ctx.createLinearGradient(x - 3 * u, 0, x + 3 * u, 0);
  body.addColorStop(0, "#FFFFFF");
  body.addColorStop(1, "#C9D0DC");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.roundRect(x - 2.8 * u, y - 12 * u, 5.6 * u, 6.6 * u, 1.4 * u);
  ctx.fill();
  ctx.strokeStyle = "rgba(27,37,71,0.7)";
  ctx.lineWidth = Math.max(0.6, 0.5 * u);
  ctx.stroke();
  ctx.fillStyle = "#1B2547";
  ctx.fillRect(x - 2.8 * u, y - 6.4 * u, 5.6 * u, 0.9 * u);
  ctx.fillStyle = "#F2C75C";
  ctx.beginPath();
  ctx.moveTo(x + 0.3 * u, y - 11 * u);
  ctx.lineTo(x - 0.9 * u, y - 8.8 * u);
  ctx.lineTo(x + 0.1 * u, y - 8.8 * u);
  ctx.lineTo(x - 0.4 * u, y - 7.2 * u);
  ctx.lineTo(x + 1 * u, y - 9.4 * u);
  ctx.lineTo(x, y - 9.4 * u);
  ctx.closePath();
  ctx.fill();
  // Glove arm.
  ctx.strokeStyle = "#E6EAF1";
  ctx.lineWidth = 1.3 * u;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x + 2.4 * u, y - 10.5 * u);
  const gx = x + 4.2 * u;
  const gy = y - (catching > 0 ? 16 * u : 8.5 * u);
  ctx.lineTo(gx, gy);
  ctx.stroke();
  ctx.fillStyle = "#6B4325";
  ctx.beginPath();
  ctx.arc(gx, gy, 1.4 * u, 0, Math.PI * 2);
  ctx.fill();
  // The helmet: navy, round, with the gold visor line.
  ctx.fillStyle = "#1B2547";
  ctx.beginPath();
  ctx.arc(x, y - 14 * u, 2.2 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#F2C75C";
  ctx.lineWidth = Math.max(0.6, 0.6 * u);
  ctx.beginPath();
  ctx.moveTo(x - 1.5 * u, y - 13.6 * u);
  ctx.lineTo(x + 1.5 * u, y - 13.6 * u);
  ctx.stroke();
  ctx.restore();
}

/** The batter's spot: a gold reticle where it was tapped, YOUR SPOT under it (red when it sits in a fielder's area). */
function paintSpot(ctx: CanvasRenderingContext2D, x: number, y: number, risky: boolean, locked: boolean, tick: number, still: boolean): void {
  const pulse = still ? 0 : 0.5 + 0.5 * Math.sin(tick * 0.12);
  ctx.save();
  ctx.strokeStyle = "rgba(0,0,0,0.55)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = locked ? "#FFFFFF" : `rgba(255,255,255,${0.75 + 0.25 * pulse})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (const [dx, dy] of [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ] as const) {
    ctx.moveTo(x + dx * 6, y + dy * 6);
    ctx.lineTo(x + dx * 13, y + dy * 13);
  }
  ctx.stroke();
  ctx.fillStyle = "#F2C75C";
  ctx.beginPath();
  ctx.arc(x, y, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = `800 8px ${MONO}`;
  ctx.textAlign = "center";
  // In the stands the label goes above the reticle (a lit sign's BONUS tag sits under the sign); on the grass below it.
  const above = y < 170;
  ctx.textBaseline = above ? "bottom" : "top";
  const ly = above ? y - 15 : y + 15;
  const label = risky ? "YOUR SPOT · FIELDER" : "YOUR SPOT";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(0,0,0,0.6)";
  ctx.strokeText(label, x, ly);
  ctx.fillStyle = risky ? "#FF8A6B" : "#F3F1EC";
  ctx.fillText(label, x, ly);
  ctx.restore();
}

/** The radar board in the upper deck (right field side), its LED face dark until a pitch is read out. */
const RADAR = { x: 286, y: 40, w: 92, h: 34 };
function paintRadarBoard(ctx: CanvasRenderingContext2D): void {
  const b = RADAR;
  ctx.fillStyle = "#06080E";
  ctx.fillRect(b.x - 3, b.y - 3, b.w + 6, b.h + 6);
  ctx.fillStyle = "#11151F";
  ctx.fillRect(b.x + b.w / 2 - 2, b.y + b.h + 3, 4, 10);
  ctx.fillStyle = "#020306";
  ctx.fillRect(b.x, b.y, b.w, b.h);
  // The unlit LED matrix.
  ctx.fillStyle = "rgba(255,140,40,0.06)";
  for (let y = b.y + 2; y < b.y + b.h - 1; y += 2.4) for (let x = b.x + 2; x < b.x + b.w - 1; x += 2.4) ctx.fillRect(x, y, 1.4, 1.4);
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 1;
  ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
}

function paintStands(ctx: CanvasRenderingContext2D, e: Extent): void {
  // The roof's underside, the upper deck, its fascia with the LED ribbon, the lower bowl and the front rail.
  ctx.fillStyle = "#0A0E19";
  ctx.fillRect(e.x0, 26, e.x1 - e.x0, 142);
  ctx.fillStyle = "#121827";
  ctx.fillRect(e.x0, 24, e.x1 - e.x0, 7);
  for (let x = Math.floor(e.x0 / 26) * 26; x < e.x1; x += 26) {
    ctx.fillStyle = "#0E1320";
    ctx.fillRect(x, 31, 2, 6);
  }
  paintCrowd(ctx, e, 36, 90, 4.4, 11);
  ctx.fillStyle = "#171E2F";
  ctx.fillRect(e.x0, 90, e.x1 - e.x0, 11);
  const ribbon = ctx.createLinearGradient(-200, 0, W + 200, 0);
  ribbon.addColorStop(0, "#1C3F78");
  ribbon.addColorStop(0.3, "#2B6CD8");
  ribbon.addColorStop(0.5, "#F2C75C");
  ribbon.addColorStop(0.7, "#2B6CD8");
  ribbon.addColorStop(1, "#1C3F78");
  ctx.fillStyle = ribbon;
  ctx.fillRect(e.x0, 93.5, e.x1 - e.x0, 3.5);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = "rgba(80,150,255,0.16)";
  ctx.fillRect(e.x0, 89, e.x1 - e.x0, 12);
  ctx.restore();
  paintCrowd(ctx, e, 101, 160, 5.6, 23);
  ctx.fillStyle = "#0D121C";
  ctx.fillRect(e.x0, 159, e.x1 - e.x0, 12);
  ctx.fillStyle = "rgba(200,210,230,0.35)";
  ctx.fillRect(e.x0, 160, e.x1 - e.x0, 0.8);
}

function wallPath(ctx: CanvasRenderingContext2D, e: Extent, dy: number): void {
  for (let x = Math.floor(e.x0 / 4) * 4; x <= e.x1 + 4; x += 4) {
    const y = wallTop(sprayAt(x)) + dy;
    if (x === Math.floor(e.x0 / 4) * 4) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
}

function paintWall(ctx: CanvasRenderingContext2D, e: Extent): void {
  ctx.beginPath();
  wallPath(ctx, e, 0);
  ctx.lineTo(e.x1 + 4, 200);
  ctx.lineTo(e.x0, 200);
  ctx.closePath();
  // The polish plan's C4.10 (20 Nov 2026): the padded wall a fifth lighter, so the fence reads (was #22543A → #0E2619).
  const g = ctx.createLinearGradient(0, 166, 0, 184);
  g.addColorStop(0, "#2A6948");
  g.addColorStop(1, "#11301F");
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = "#E8C547";
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  wallPath(ctx, e, 0);
  ctx.stroke();
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = 1;
  for (let x = Math.floor(e.x0 / 18) * 18 + 9; x < e.x1; x += 18) {
    const y = wallTop(sprayAt(x));
    ctx.beginPath();
    ctx.moveTo(x, y + 1);
    ctx.lineTo(x, y + WALL_H);
    ctx.stroke();
  }
  ctx.fillStyle = "#F4F6FA";
  ctx.font = `700 6.5px ${MONO}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const spray of [-420, -220, 0, 220, 420]) ctx.fillText(String(homerunFence(spray)), homerunSprayX(spray), wallTop(spray) + 5.5);
  // Warning track.
  ctx.fillStyle = "#5A4130";
  ctx.beginPath();
  wallPath(ctx, e, WALL_H);
  ctx.lineTo(e.x1 + 4, 189);
  ctx.lineTo(e.x0, 189);
  ctx.closePath();
  ctx.fill();
}

function paintPole(ctx: CanvasRenderingContext2D, x: number): void {
  const g = ctx.createLinearGradient(x - 2, 0, x + 2, 0);
  g.addColorStop(0, "#9C7B12");
  g.addColorStop(0.5, "#FFE15A");
  g.addColorStop(1, "#B38E1A");
  ctx.fillStyle = g;
  ctx.fillRect(x - 1.4, 92, 2.8, 92);
  ctx.fillRect(x - (x < CX ? 0 : 6), 100, 6, 40);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = "rgba(255,225,90,0.12)";
  ctx.fillRect(x - 5, 92, 10, 92);
  ctx.restore();
}

function polyFill(ctx: CanvasRenderingContext2D, pts: Pt[], fill: string | CanvasGradient): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
}

function paintField(ctx: CanvasRenderingContext2D, e: Extent): void {
  // The outfield, mowed in bands across and stripes toward the plate.
  const grass = ctx.createLinearGradient(0, 186, 0, 460);
  grass.addColorStop(0, "#1A4528");
  grass.addColorStop(0.4, "#24603A");
  grass.addColorStop(1, "#1E5131");
  ctx.fillStyle = grass;
  ctx.fillRect(e.x0, 188, e.x1 - e.x0, e.y1 - 188);
  ctx.save();
  ctx.beginPath();
  ctx.rect(e.x0, 188.5, e.x1 - e.x0, e.y1 - 188.5);
  ctx.clip();
  for (let i = -30; i <= 30; i += 2) {
    polyFill(ctx, [proj(i * 14, 420), proj((i + 1) * 14, 420), proj((i + 1) * 14, 2), proj(i * 14, 2)], "rgba(255,255,255,0.03)");
  }
  for (let z = 120; z < 400; z += 40) {
    polyFill(ctx, [proj(-600, z + 20), proj(600, z + 20), proj(600, z), proj(-600, z)], "rgba(0,0,0,0.05)");
  }
  // The infield's dirt arc beyond the bases (radius 95 ft round the mound, out to the foul lines).
  const arc: Pt[] = [];
  for (let a = -46; a <= 46; a += 2) {
    const t = (a * Math.PI) / 180;
    arc.push(proj(Math.sin(t) * 155, Math.cos(t) * 155));
  }
  for (let a = 46; a >= -46; a -= 2) {
    const t = (a * Math.PI) / 180;
    arc.push(proj(Math.sin(t) * 98, Math.cos(t) * 98));
  }
  polyFill(ctx, arc, "#7C5839");
  // The infield grass's cut edge (the diamond inside the base paths).
  polyFill(ctx, [proj(0, 6), proj(57, 63.5), proj(0, 121), proj(-57, 63.5)], "#26663D");
  polyFill(ctx, [proj(0, 10), proj(54, 63.5), proj(0, 117), proj(-54, 63.5)], "rgba(255,255,255,0.025)");
  // Second base.
  const b2 = proj(0, 127);
  ctx.fillStyle = "#EDEFF3";
  ctx.fillRect(b2.x - 2.5, b2.y - 0.8, 5, 1.6);
  // The mound.
  const m = proj(0, 60.5);
  const mr = 9 * m.s;
  const md = ctx.createRadialGradient(m.x, m.y - 2, 2, m.x, m.y, mr);
  md.addColorStop(0, "#A07250");
  md.addColorStop(1, "#6E4C31");
  ctx.fillStyle = md;
  ctx.beginPath();
  ctx.ellipse(m.x, m.y, mr, 9 * (proj(0, 51.5).y - proj(0, 69.5).y) / 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#F2F2EE";
  ctx.fillRect(m.x - 7, m.y - 1, 14, 1.4);
  // The home plate's dirt circle (radius 13 ft) and the base paths' cut-outs.
  const circle: Pt[] = [];
  for (let a = 0; a <= 360; a += 4) {
    const t = (a * Math.PI) / 180;
    circle.push(proj(Math.sin(t) * 13, Math.cos(t) * 13));
  }
  const p0 = proj(0, 0);
  const dirt = ctx.createRadialGradient(p0.x, p0.y - 40, 10, p0.x, p0.y, 520);
  dirt.addColorStop(0, "#94694A");
  dirt.addColorStop(1, "#5E412A");
  polyFill(ctx, circle, dirt);
  ctx.fillStyle = dirt;
  ctx.fillRect(e.x0, proj(0, -2).y, e.x1 - e.x0, e.y1 - proj(0, -2).y);
  for (const side of [-1, 1]) {
    polyFill(ctx, [proj(side * 1.5, 0), proj(side * 64, 62), proj(side * 60, 66), proj(side * 4, 4)], "#7C5839");
  }
  // Raked dirt: fine seeded specks and footprint scuffs by the boxes.
  for (let gy = 410; gy < e.y1; gy += 14) {
    for (let gx = Math.floor(e.x0 / 14) * 14; gx < e.x1; gx += 14) {
      const h = artHash(gx * 7 + gy * 131, 4049);
      for (let k = 0; k < 3; k++) {
        const hh = artHash(h + k, 17);
        ctx.fillStyle = (hh >>> 22) % 2 ? "rgba(255,225,190,0.07)" : "rgba(30,18,10,0.16)";
        ctx.fillRect(gx + (hh % 14), gy + ((hh >>> 5) % 14), 1 + ((hh >>> 3) % 2), 1);
      }
    }
  }
  ctx.fillStyle = "rgba(10,6,3,0.12)";
  for (let i = 0; i < 6; i++) {
    const f = proj(-2.6 - (i % 2) * 0.9, -1.2 + i * 0.5);
    ctx.beginPath();
    ctx.ellipse(f.x, f.y, 0.5 * f.s, 0.12 * f.s, 0.1 * (i % 2 ? 1 : -1), 0, Math.PI * 2);
    ctx.fill();
  }
  // Chalk: the foul lines out past the edges and the batter's boxes.
  ctx.strokeStyle = "rgba(245,245,240,0.85)";
  ctx.lineCap = "butt";
  for (const side of [-1, 1]) {
    const a = proj(side * 0.7, 0.7);
    const b = proj(side * 300, 300);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(245,245,240,0.6)";
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    const pts = [proj(side * 1.2, -3), proj(side * 5.2, -3), proj(side * 5.2, 3), proj(side * 1.2, 3)];
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.stroke();
  }
  // The plate, with its black bevel.
  const plate = [proj(-0.71, 0.0), proj(0.71, 0.0), proj(0.71, -0.71), proj(0, -1.42), proj(-0.71, -0.71)];
  polyFill(ctx, plate.map((p) => ({ ...p, y: p.y + 2 })), "#2A2016");
  polyFill(ctx, plate, "#F5F6F2");
  ctx.restore();
  // Floodlight pools on the infield and the plate, and the night closing in at the far sides.
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const pool = ctx.createRadialGradient(CX + 30, 300, 10, CX + 30, 300, 300);
  pool.addColorStop(0, "rgba(255,238,200,0.09)");
  pool.addColorStop(1, "rgba(255,238,200,0)");
  ctx.fillStyle = pool;
  ctx.fillRect(e.x0, 188, e.x1 - e.x0, e.y1 - 188);
  const plateLight = ctx.createRadialGradient(p0.x - 40, p0.y - 40, 10, p0.x - 40, p0.y - 40, 260);
  plateLight.addColorStop(0, "rgba(255,232,190,0.10)");
  plateLight.addColorStop(1, "rgba(255,232,190,0)");
  ctx.fillStyle = plateLight;
  ctx.fillRect(e.x0, 380, e.x1 - e.x0, e.y1 - 380);
  ctx.restore();
  const vig = ctx.createRadialGradient(CX, 420, 260, CX, 420, 640);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.5)");
  ctx.fillStyle = vig;
  ctx.fillRect(e.x0, e.y0, e.x1 - e.x0, e.y1 - e.y0);
}

/** The park behind everything (sky to the plate), signs and the radar board included; painted once per size and seed. */
export function paintHomerunPark(ctx: CanvasRenderingContext2D, plan: HomerunPlan | null, extent: Extent = WORLD_EXTENT, v4 = false): void {
  const e = extent;
  paintSky(ctx, e);
  paintStands(ctx, e);
  for (let cx = Math.floor((e.x0 - 120) / 130) * 130 + 65; cx < e.x1 + 120; cx += 130) paintFloodlight(ctx, cx, 4 + (artHash(cx, 5) % 6), 46);
  paintRadarBoard(ctx);
  if (plan) plan.signs.forEach((s, i) => paintSign(ctx, s, i, true));
  if (v4) HOMERUN_V4_SIGNS.forEach((s) => paintV4Sign(ctx, s, false, 0));
  paintWall(ctx, e);
  paintPole(ctx, homerunSprayX(450));
  paintPole(ctx, homerunSprayX(-450));
  paintField(ctx, e);
}

/* --------------------------------------------------------------- people */

/**
 * The pitcher on the mound: a clean shaded figure with a warm rim light. `phase` runs 0 (set) → 1 (release) → 2
 * (follow-through); drawn at its feet (x, y) and height h px.
 */
export function paintPitcher(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, phase: number, tell?: { kind: number; k: number }): void {
  const u = h / 60;
  const lift = phase < 1 ? Math.sin(Math.min(1, phase / 0.6) * Math.PI) : 0;
  const lean = phase < 0.6 ? -0.1 * (phase / 0.6) : phase < 1 ? -0.1 + 0.45 * ((phase - 0.6) / 0.4) : 0.35 - 0.2 * Math.min(1, phase - 1);
  let arm = phase < 0.6 ? -2.4 * (phase / 0.6) : phase < 1 ? -2.4 + 4.4 * ((phase - 0.6) / 0.4) : 2 + 0.6 * Math.min(1, phase - 1);
  // homerunRev 3's tell: the arm held in its slot (fastball high over the top, changeup low, curve and drop between)
  // while the tell shows, then the delivery from there.
  if (tell && phase < 1) arm = arm * (1 - tell.k) + TELL_ARM[tell.kind]! * tell.k;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(u, u);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineCap = "round";
  // Legs: grey road pants, the front leg lifting in the wind-up.
  ctx.strokeStyle = "#9AA2B2";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-3, -26);
  ctx.lineTo(-5, 0);
  ctx.moveTo(3, -26);
  ctx.lineTo(4 + 6 * lift, -12 * lift);
  ctx.lineTo(6 + 4 * lift, -2 - 10 * lift);
  ctx.stroke();
  ctx.save();
  ctx.translate(0, -26);
  ctx.rotate(lean);
  const body = ctx.createLinearGradient(-9, 0, 9, 0);
  body.addColorStop(0, "#4A1820");
  body.addColorStop(0.7, "#8C2C36");
  body.addColorStop(1, "#B8505A");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-7, 0);
  ctx.lineTo(-8, -20);
  ctx.quadraticCurveTo(0, -25, 8, -20);
  ctx.lineTo(7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#8C2C36";
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(6, -18);
  ctx.lineTo(6 + Math.cos(arm) * 9, -18 + Math.sin(arm) * 9);
  ctx.lineTo(6 + Math.cos(arm) * 17, -18 + Math.sin(arm) * 17 - 2);
  ctx.moveTo(-6, -17);
  ctx.lineTo(-11, -9);
  ctx.stroke();
  ctx.fillStyle = "#3A2A1A";
  ctx.beginPath();
  ctx.arc(-11.5, -8, 3.4, 0, Math.PI * 2);
  ctx.fill();
  if (tell && tell.k > 0) {
    // The throwing hand: a flash of the pitch's colour (the glove side lights too), and the curve's hooked wrist.
    const hx = 6 + Math.cos(arm) * 17;
    const hy = -18 + Math.sin(arm) * 17 - 2;
    const c = TELL_COLOUR[tell.kind]!;
    ctx.save();
    ctx.globalAlpha = tell.k;
    ctx.globalCompositeOperation = "lighter";
    for (const [cx, cy, r] of [[hx, hy, 7], [-11.5, -8, 5.5]] as const) {
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, c);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = tell.k;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(hx, hy, 2.4, 0, Math.PI * 2);
    ctx.fill();
    if (tell.kind === PITCH_CURVE) {
      ctx.strokeStyle = c;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.quadraticCurveTo(hx + 4, hy - 1, hx + 3, hy + 4);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.fillStyle = "#C69C7A";
  ctx.beginPath();
  ctx.arc(0, -28, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3A121A";
  ctx.beginPath();
  ctx.arc(0, -29.5, 5, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-1, -30, 8.5, 1.8);
  ctx.strokeStyle = "rgba(255,232,190,0.75)";
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(0, -28, 4.6, -1.2, 0.9);
  ctx.moveTo(8, -20);
  ctx.lineTo(7, 0);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

/* ------------------------------------------------------------- the tell */

/** homerunRev 3: each pitch kind's tell colour (fastball red, curve blue, drop purple, changeup
 * green; homerunRev 7's slider cyan and splitter gold, their wakes' colours: without them the frame could not be drawn). */
export const TELL_COLOUR: Record<number, string> = { 0: "#FF5A4E", [PITCH_CURVE]: "#4EA8FF", [PITCH_DROP]: "#B784FF", [PITCH_CHANGEUP]: "#5BE38A", 4: "#60DEFF", 5: "#F2C75C" };
/** The arm's slot while the tell shows (radians, as paintPitcher's arm): high for the fastball, low for the changeup. */
const TELL_ARM: Record<number, number> = { 0: -1.85, [PITCH_CURVE]: -2.35, [PITCH_DROP]: -2.25, [PITCH_CHANGEUP]: -2.85, 4: -2.15, 5: -2.05 };
/** Where the grip bubble sits (beside the pitcher, clear of the pitch's path to the plate). */
export const TELL_BUBBLE = { x: 158, y: 212, r: 26 } as const;

/** How strongly the tell shows at tick `t` for pitch `p` (0 when hidden; fades in over 4 ticks, out 8 after the release). */
export function homerunTellAlpha(p: HomerunPitch, t: number): number {
  const from = p.release - HOMERUN_TELL_TICKS;
  if (t < from || t > p.release + 8) return 0;
  if (t < from + 4) return (t - from) / 4;
  if (t > p.release) return 1 - (t - p.release) / 8;
  return 1;
}

/**
 * The grip bubble: the ball in the pitcher's fingers, close up, ringed in the pitch's colour. Fastball: two fingers
 * across the top of the seams. Curve: the fingers hooked along a seam, the wrist cocked. Drop: two fingers split wide
 * either side. Changeup: a circle of thumb and forefinger on the side.
 */
export function paintTellBubble(ctx: CanvasRenderingContext2D, kind: number, alpha: number, bx: number = TELL_BUBBLE.x, by: number = TELL_BUBBLE.y, r: number = TELL_BUBBLE.r): void {
  if (alpha <= 0) return;
  const c = TELL_COLOUR[kind] ?? "#FFFFFF";
  ctx.save();
  ctx.globalAlpha = alpha;
  // Glow and the dark disc.
  const glow = ctx.createRadialGradient(bx, by, r * 0.8, bx, by, r * 1.6);
  glow.addColorStop(0, c);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = alpha * 0.45;
  ctx.fillStyle = glow;
  ctx.fillRect(bx - r * 1.6, by - r * 1.6, r * 3.2, r * 3.2);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "rgba(6,9,18,0.9)";
  ctx.beginPath();
  ctx.arc(bx, by, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = c;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // The ball.
  const br = r * 0.56;
  const g = ctx.createRadialGradient(bx - br * 0.3, by - br * 0.35, br * 0.1, bx, by, br);
  g.addColorStop(0, "#FFFFFF");
  g.addColorStop(1, "#C9C6BA");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(bx, by, br, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#C2373A";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(bx - br * 0.95, by, br * 0.7, -0.95, 0.95);
  ctx.moveTo(bx + br * 0.95 + Math.cos(Math.PI - 0.95) * br * 0.7, by + Math.sin(Math.PI - 0.95) * br * 0.7);
  ctx.arc(bx + br * 0.95, by, br * 0.7, Math.PI - 0.95, Math.PI + 0.95);
  ctx.stroke();
  // The fingers (skin, outlined in the pitch's colour so the shape reads at a glance).
  const finger = (x0: number, y0: number, x1: number, y1: number, cx?: number, cy?: number) => {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    if (cx !== undefined && cy !== undefined) ctx.quadraticCurveTo(cx, cy, x1, y1);
    else ctx.lineTo(x1, y1);
    ctx.lineCap = "round";
    ctx.strokeStyle = c;
    ctx.lineWidth = 6.4;
    ctx.stroke();
    ctx.strokeStyle = "#E2B596";
    ctx.lineWidth = 3.8;
    ctx.stroke();
  };
  const u = br;
  if (kind === PITCH_CURVE) {
    finger(bx - u * 0.9, by - u * 0.9, bx + u * 0.55, by + u * 0.2, bx + u * 0.4, by - u * 1.0);
    finger(bx - u * 0.9, by - u * 0.45, bx + u * 0.3, by + u * 0.55, bx + u * 0.25, by - u * 0.45);
  } else if (kind === PITCH_DROP) {
    finger(bx - u * 0.4, by - u * 1.15, bx - u * 0.75, by + u * 0.5);
    finger(bx + u * 0.4, by - u * 1.15, bx + u * 0.75, by + u * 0.5);
  } else if (kind === PITCH_CHANGEUP) {
    ctx.strokeStyle = c;
    ctx.lineWidth = 6.4;
    ctx.beginPath();
    ctx.arc(bx - u * 0.35, by + u * 0.1, u * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#E2B596";
    ctx.lineWidth = 3.8;
    ctx.stroke();
    finger(bx + u * 0.25, by - u * 1.1, bx + u * 0.35, by + u * 0.2);
    finger(bx + u * 0.7, by - u * 0.95, bx + u * 0.75, by + u * 0.25);
  } else {
    finger(bx - u * 0.28, by - u * 1.15, bx - u * 0.28, by + u * 0.15);
    finger(bx + u * 0.28, by - u * 1.15, bx + u * 0.28, by + u * 0.15);
  }
  ctx.restore();
}

/* ------------------------------------------------------------ the batter */

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const ease = (t: number) => t * t * (3 - 2 * t);

/** The bat: 34 in (2.85 ft); its sweet spot at four fifths of its length. */
const BAT_L = 2.85;
const SWEET = 0.8;

interface Pose {
  /** Body turn (radians: 0 = chest to the plate, π/2 = chest to the pitcher) for the shoulders and the hips. */
  turn: number;
  hips: number;
  /** Hands (the bottom hand on the knob) and the bat's direction from them. */
  hands: V3;
  bat: V3;
  /** The back heel's lift and pivot (0…1) and the stride (front foot forward, feet). */
  heel: number;
  stride: number;
  /** How far down the knees bend (feet). */
  sink: number;
}

const STANCE: Pose = { turn: -0.25, hips: -0.12, hands: [-2.75, 4.95, -0.75], bat: norm([0.25, 0.85, -0.45]), heel: 0, stride: 0, sink: 0.05 };
const FINISH = (h: number): Pose => ({ turn: 1.75, hips: 1.25, hands: [-3.05, 4.9, 0.75], bat: norm([-0.8, 0.45, 0.35]), heel: 1, stride: 0.35, sink: 0.12 - (h - 2.4) * 0.05 });

/** The contact pose for a swing at plate height `h` (feet) toward screen x `sx`, aimed by the swipe angle `b`. */
function contactPose(sx: number, h: number, b: number): Pose {
  // A pulled ball is met out in front (the barrel ahead of the hands), an opposite-field one deeper (the barrel behind).
  const theta = Math.max(-0.6, Math.min(0.6, (b / 10) * (Math.PI / 180) * 0.8));
  const bat = norm([Math.cos(theta), -0.04 - (h < 2 ? (2 - h) * 0.18 : 0), Math.sin(theta)]);
  const sweet: V3 = [plateFeet(sx, 0).x, h, 0.15];
  const hands = add(sweet, mul(bat, -SWEET * BAT_L));
  return { turn: 0.85 + theta * 0.4, hips: 0.75, hands, bat, heel: 0.6, stride: 0.35, sink: 0.12 + Math.max(0, 2.6 - h) * 0.22 };
}

function blend(a: Pose, b: Pose, t: number): Pose {
  return {
    turn: a.turn + (b.turn - a.turn) * t,
    hips: a.hips + (b.hips - a.hips) * t,
    hands: mix(a.hands, b.hands, t),
    bat: norm(mix(a.bat, b.bat, t)),
    heel: a.heel + (b.heel - a.heel) * t,
    stride: a.stride + (b.stride - a.stride) * t,
    sink: a.sink + (b.sink - a.sink) * t,
  };
}

/** The swing at `k` ticks after it started (contact on HOMERUN_SWING_TICKS), with the swipe's height and angle. */
function swingPose(k: number, a: number, b: number, sx: number): Pose {
  const h = Math.max(0.6, Math.min(4.2, plateFeet(sx, a).h));
  const c = contactPose(sx, h, b);
  // The load into the lag (the bat laid flat behind, the hands dropped to the zone), then the barrel whipped through.
  const lag: Pose = { turn: 0.25, hips: 0.45, hands: mix(STANCE.hands, add(c.hands, [-0.35, 0.35, -0.55]), 0.85), bat: norm([-0.25, 0.25, -1]), heel: 0.3, stride: 0.35, sink: (STANCE.sink + c.sink) / 2 };
  const through: Pose = { ...blend(c, FINISH(h), 0.45), bat: norm([0.05, 0.2, 1]), hands: add(c.hands, [0.15, 0.25, 0.8]) };
  const T = HOMERUN_SWING_TICKS;
  if (k <= 0) return STANCE;
  if (k <= T / 2) return blend(STANCE, lag, ease(k / (T / 2)));
  if (k <= T) return blend(lag, c, (k - T / 2) / (T / 2));
  if (k <= T + 4) return blend(c, through, (k - T) / 4);
  if (k <= T + 12) return blend(through, FINISH(h), ease((k - T - 4) / 8));
  if (k <= 70) return FINISH(h);
  if (k <= 100) return blend(FINISH(h), STANCE, ease((k - 70) / 30));
  return STANCE;
}

/** A tapered limb (a capsule) from a to b, radii in feet at each end. */
function limb(ctx: CanvasRenderingContext2D, a: V3, b: V3, ra: number, rb: number, fill: string | CanvasGradient): void {
  const p = P(a);
  const q = P(b);
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l;
  const ny = dx / l;
  const wa = ra * p.s;
  const wb = rb * q.s;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(p.x + nx * wa, p.y + ny * wa);
  ctx.lineTo(q.x + nx * wb, q.y + ny * wb);
  ctx.arc(q.x, q.y, wb, Math.atan2(ny, nx), Math.atan2(ny, nx) + Math.PI, true);
  ctx.lineTo(p.x - nx * wa, p.y - ny * wa);
  ctx.arc(p.x, p.y, wa, Math.atan2(-ny, -nx), Math.atan2(-ny, -nx) + Math.PI, true);
  ctx.closePath();
  ctx.fill();
}

/** The convex hull of projected points (the torso's silhouette from its box corners). */
function hull(pts: Pt[]): Pt[] {
  const s = [...pts].sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: Pt[] = [];
  for (const p of s) {
    while (lower.length >= 2 && cross(lower[lower.length - 2]!, lower[lower.length - 1]!, p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: Pt[] = [];
  for (const p of s.reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2]!, upper[upper.length - 1]!, p) <= 0) upper.pop();
    upper.push(p);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

/** The bat from its knob along `dir`: ash, tapered from the handle to the barrel, with a rim light. */
function paintBat3(ctx: CanvasRenderingContext2D, knob: V3, dir: V3, alpha: number): void {
  const stations: [number, number][] = [
    [0, 0.085],
    [0.04, 0.05],
    [0.42, 0.055],
    [0.62, 0.1],
    [0.97, 0.115],
    [1, 0.09],
  ];
  const pts = stations.map(([t, r]) => ({ p: P(add(knob, mul(dir, t * BAT_L))), r }));
  const a = pts[0]!.p;
  const b = pts[pts.length - 1]!.p;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l = Math.hypot(dx, dy);
  ctx.save();
  ctx.globalAlpha = alpha;
  if (l < 3) {
    ctx.fillStyle = "#C79A62";
    ctx.beginPath();
    ctx.arc(b.x, b.y, 0.115 * b.s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  const nx = -dy / l;
  const ny = dx / l;
  const g = ctx.createLinearGradient(a.x + nx * 8, a.y + ny * 8, a.x - nx * 8, a.y - ny * 8);
  g.addColorStop(0, "#E9C48E");
  g.addColorStop(0.45, "#C08A52");
  g.addColorStop(1, "#6E4524");
  ctx.fillStyle = g;
  ctx.beginPath();
  pts.forEach(({ p, r }, i) => (i ? ctx.lineTo(p.x + nx * r * p.s, p.y + ny * r * p.s) : ctx.moveTo(p.x + nx * r * p.s, p.y + ny * r * p.s)));
  for (let i = pts.length - 1; i >= 0; i--) {
    const { p, r } = pts[i]!;
    ctx.lineTo(p.x - nx * r * p.s, p.y - ny * r * p.s);
  }
  ctx.closePath();
  ctx.fill();
  // The end cap and the knob's tape.
  ctx.fillStyle = "#8A5A30";
  ctx.beginPath();
  ctx.ellipse(b.x, b.y, 0.09 * b.s, 0.09 * b.s * 0.55, Math.atan2(dy, dx), 0, Math.PI * 2);
  ctx.fill();
  const k1 = P(add(knob, mul(dir, 0.16 * BAT_L)));
  ctx.strokeStyle = "#1A1A22";
  ctx.lineWidth = Math.max(1, 0.1 * a.s);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(k1.x, k1.y);
  ctx.stroke();
  const r0 = pts[3]!.p;
  const r1 = pts[4]!.p;
  ctx.strokeStyle = "rgba(255,240,215,0.55)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(r0.x + nx * 0.07 * r0.s, r0.y + ny * 0.07 * r0.s);
  ctx.lineTo(r1.x + nx * 0.08 * r1.s, r1.y + ny * 0.08 * r1.s);
  ctx.stroke();
  ctx.restore();
}

/** The batter's kit: the plain navy one (every revision before 5), Captain Joulz's on homerunRev 5 (set for the frame). */
const PLAIN_KIT = { navy: "#17244A", navyLit: "#2C4282", pants: "#E7E9EF", pantsShade: "#A9AFBE", trim: "#F2C75C" } as const;
let KIT: { navy: string; navyLit: string; pants: string; pantsShade: string; trim: string } = PLAIN_KIT;

/** The batter (a right-hander in the left box, seen from behind his right shoulder) in `pose`, at full or `ghost` alpha. */
function paintBatter(ctx: CanvasRenderingContext2D, pose: Pose, blur: Pose[] = []): void {
  const NAVY = KIT.navy;
  const NAVY_LIT = KIT.navyLit;
  const PANTS = KIT.pants;
  const PANTS_SHADE = KIT.pantsShade;
  const base: V3 = [-2.95, 0, 0.15];
  const sink = pose.sink;
  const rot = (r: number, v: V3): V3 => [v[0] * Math.cos(r) - v[2] * Math.sin(r), v[1], v[0] * Math.sin(r) + v[2] * Math.cos(r)];
  // Hips and shoulders: the axis from the right (back) side to the left (front) side, turning with the body.
  const hipC: V3 = add(base, [0.05 + pose.stride * 0.15, 3.05 - sink, 0.05 + pose.stride * 0.2]);
  const shC: V3 = add(hipC, [0.22 + pose.turn * 0.05, 1.75, 0.02]);
  const hipAxis = rot(pose.hips, [0, 0, 1]);
  const shAxis = rot(pose.turn, [0, 0, 1]);
  const chest = rot(pose.turn, [1, 0, 0]);
  const hipR = add(hipC, mul(hipAxis, -0.45));
  const hipL = add(hipC, mul(hipAxis, 0.45));
  const shR = add(shC, mul(shAxis, -0.68));
  const shL = add(shC, mul(shAxis, 0.68));
  const head = add(shC, add([0.08, 0.68, 0.05], mul(chest, 0.08)));
  // Feet: the back foot planted (its heel turning up through the swing), the front foot striding toward the pitcher.
  const footB: V3 = add(base, [-0.05, 0.05 + 0.18 * pose.heel, -1.1]);
  const footF: V3 = add(base, [0.15, 0.05, 1.05 + pose.stride]);
  const kneeB: V3 = add(mix(hipR, footB, 0.5), [0.42 + 0.25 * pose.heel, -0.05, 0.1 * pose.heel]);
  const kneeF: V3 = add(mix(hipL, footF, 0.5), [0.32, 0.05, 0.05]);
  // Hands: the bottom (left) hand on the knob, the top (right) hand just above it on the handle.
  const handL = pose.hands;
  const handR = add(pose.hands, mul(pose.bat, 0.32));
  const elbow = (sh: V3, hand: V3, out: number): V3 => add(mix(sh, hand, 0.5), [-0.12, -0.32 * out, -0.2 * out]);
  const elbowR = elbow(shR, handR, 1);
  const elbowL = elbow(shL, handL, 0.6);

  // Shadow under him.
  const sh = proj(base[0] + 0.1, base[2]);
  ctx.fillStyle = "rgba(0,0,0,0.32)";
  ctx.beginPath();
  ctx.ellipse(sh.x + 6, sh.y, 1.8 * sh.s, 0.42 * sh.s, 0, 0, Math.PI * 2);
  ctx.fill();

  const pantsG = (a: V3, b: V3) => {
    const p = P(a);
    const q = P(b);
    const g = ctx.createLinearGradient(p.x - 12, p.y, p.x + 12, q.y);
    g.addColorStop(0, PANTS_SHADE);
    g.addColorStop(0.55, PANTS);
    g.addColorStop(1, PANTS_SHADE);
    return g;
  };
  const batBehind = pose.bat[2] > 0.3 || add(pose.hands, mul(pose.bat, BAT_L))[2] > 1.1;
  const drawBat = () => {
    blur.forEach((g, i) => paintBat3(ctx, g.hands, g.bat, 0.14 + 0.12 * i));
    paintBat3(ctx, pose.hands, pose.bat, 1);
  };
  if (batBehind) drawBat();
  // Front (far) leg and arm first.
  limb(ctx, hipL, kneeF, 0.36, 0.26, pantsG(hipL, kneeF));
  limb(ctx, kneeF, add(footF, [0.05, 0.35, 0]), 0.24, 0.18, NAVY);
  limb(ctx, footF, add(footF, [0.55, -0.02, 0.05]), 0.16, 0.14, "#0B0B10");
  limb(ctx, shL, elbowL, 0.2, 0.17, NAVY);
  limb(ctx, elbowL, handL, 0.16, 0.13, NAVY);
  // Torso: the silhouette of its box (hips to shoulders, chest-to-back depth), navy with a lit edge and gold trim.
  const corners: V3[] = [];
  for (const [c, axis, half, depth] of [
    [hipC, hipAxis, 0.52, 0.42],
    [shC, shAxis, 0.74, 0.46],
  ] as const) {
    const f = rot(c === hipC ? pose.hips : pose.turn, [1, 0, 0]);
    for (const s of [-1, 1]) for (const t of [-1, 1]) corners.push(add(c, add(mul(axis, s * half), mul(f, t * depth))));
  }
  const torso = hull(corners.map(P));
  const tb = P(hipC);
  const tt = P(shC);
  const tg = ctx.createLinearGradient(tb.x - 30, tt.y, tb.x + 30, tb.y);
  tg.addColorStop(0, "#0E1530");
  tg.addColorStop(0.55, NAVY);
  tg.addColorStop(1, NAVY_LIT);
  polyFill(ctx, torso, tg);
  ctx.save();
  ctx.beginPath();
  torso.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.clip();
  // The number on his back (seen past the right shoulder) and the belt.
  const back = P(add(mix(hipC, shC, 0.62), mul(chest, -0.44)));
  ctx.fillStyle = "#F2C75C";
  ctx.font = `800 ${Math.round(0.62 * back.s)}px ${ARCADE_FX_DISPLAY_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.globalAlpha = Math.max(0, Math.min(1, -chest[0] * 1.5 + 0.9));
  ctx.fillText("7", back.x, back.y);
  ctx.globalAlpha = 1;
  const belt = P(add(hipC, [0, 0.22, 0]));
  ctx.fillStyle = "#0A0E1C";
  ctx.fillRect(belt.x - 0.9 * belt.s, belt.y - 0.06 * belt.s, 1.8 * belt.s, 0.13 * belt.s);
  ctx.restore();
  ctx.strokeStyle = "rgba(255,226,180,0.45)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  torso.slice(0, Math.ceil(torso.length / 2)).forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  // Back (near) leg.
  limb(ctx, hipR, kneeB, 0.38, 0.27, pantsG(hipR, kneeB));
  limb(ctx, kneeB, add(footB, [0, 0.35, 0]), 0.25, 0.19, NAVY);
  limb(ctx, footB, add(footB, [0.5, -0.04 - 0.15 * pose.heel, 0.1]), 0.17, 0.14, "#0B0B10");
  // Neck, head and helmet: a glossy navy shell, its brim toward his chest, a gold logo, the lights on top.
  const hp = P(head);
  const r = 0.43 * hp.s;
  ctx.fillStyle = "#B88A68";
  const neck = P(add(shC, [0.05, 0.3, 0]));
  ctx.fillRect(neck.x - 0.16 * neck.s, neck.y - 0.25 * neck.s, 0.32 * neck.s, 0.32 * neck.s);
  const brim = P(add(head, add(mul(chest, 0.48), [0, -0.05, 0])));
  ctx.fillStyle = "#0C1430";
  ctx.beginPath();
  ctx.ellipse(brim.x, brim.y, 0.26 * brim.s, 0.07 * brim.s, Math.atan2(brim.y - hp.y, brim.x - hp.x), 0, Math.PI * 2);
  ctx.fill();
  const hg = ctx.createRadialGradient(hp.x - r * 0.35, hp.y - r * 0.45, r * 0.1, hp.x, hp.y, r * 1.05);
  hg.addColorStop(0, "#5D78C2");
  hg.addColorStop(0.35, NAVY_LIT);
  hg.addColorStop(1, "#0A1129");
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(hp.x, hp.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.beginPath();
  ctx.ellipse(hp.x - r * 0.3, hp.y - r * 0.55, r * 0.32, r * 0.12, -0.5, 0, Math.PI * 2);
  ctx.fill();
  const logo = P(add(head, add(mul(chest, -0.3), [0, 0.08, -0.2])));
  ctx.fillStyle = "#F2C75C";
  ctx.globalAlpha = Math.max(0, Math.min(1, -chest[0] + 0.8));
  ctx.beginPath();
  ctx.arc(logo.x, logo.y, 0.07 * logo.s, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Back (near) arm, the gloves, then the bat when it is nearer the camera than he is.
  limb(ctx, shR, elbowR, 0.22, 0.18, NAVY_LIT);
  limb(ctx, elbowR, handR, 0.17, 0.13, NAVY_LIT);
  if (!batBehind) drawBat();
  for (const hnd of [handL, handR]) {
    const q = P(hnd);
    ctx.fillStyle = "#F2C75C";
    ctx.beginPath();
    ctx.arc(q.x, q.y, 0.14 * q.s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(60,40,10,0.6)";
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
}

/* -------------------------------------------------------------- per frame */

const PITCHER_FEET = proj(0, 60.5);
const PITCHER_H = 62;

function pitcherPhase(state: HomerunState): number {
  const p = homerunCurrent(state);
  if (!p) return 2;
  const since = state.tick - (p.release - HOMERUN_WINDUP_TICKS);
  if (since < 0) {
    const prev = homerunPlan(state.seed).pitches[state.pitch - 1];
    return prev && state.tick - prev.release < 50 ? 1 + (state.tick - prev.release) / 50 : 0;
  }
  if (state.tick < p.release) return since / HOMERUN_WINDUP_TICKS;
  return Math.min(2, 1 + (state.tick - p.release) / 40);
}

/** The swing being shown: the current pitch's (once started) or the one that decided the last pitch. */
function shownSwing(state: HomerunState, plan: HomerunPlan): { st: number; a: number; b: number; pitch: HomerunPitch } | null {
  const cur = homerunCurrent(state);
  // homerunRev 4 has no swipe: the bat meets the ball at its height, turned toward the spot (pull or opposite field).
  const v4 = state.rev >= HOMERUN_REV_4;
  const aimB = (x: number, y: number) => Math.round((homerunV4Target(x, y).spray * 16) / 9);
  if (state.swingTick >= 0 && cur)
    return v4 ? { st: state.swingTick, a: cur.plateY, b: aimB(state.pspotX ?? 195, state.pspotY ?? 193), pitch: cur } : { st: state.swingTick, a: state.swingA, b: state.swingB, pitch: cur };
  const last = state.hits[state.hits.length - 1];
  const pitch = plan.pitches[state.hits.length - 1];
  if (last && pitch && last.st >= 0 && state.tick - last.st < 110) return v4 ? { st: last.st, a: pitch.plateY, b: aimB(last.a, last.b), pitch } : { st: last.st, a: last.a, b: last.b, pitch };
  return null;
}

/** homerunRev 4's field layer: the lit sign, the fielders in their catch areas and the batter's spot. */
function paintFieldV4(ctx: CanvasRenderingContext2D, state: HomerunState, plan: HomerunPlan, last: HomerunHit | undefined, sinceLast: number, still: boolean): void {
  const index = Math.min(state.pitch, HOMERUN_PITCHES - 1);
  const lit = plan.lit![index]!;
  const pulse = still ? 0.5 : 0.5 + 0.5 * Math.sin(state.tick * 0.1);
  if (state.pitch < HOMERUN_PITCHES) paintV4Sign(ctx, HOMERUN_V4_SIGNS[lit]!, true, pulse);
  // The fielders: the last pitch's places while its ball is out, then a walk to this pitch's places.
  const now = plan.fielders![index]!;
  const before = last ? plan.fielders![state.hits.length - 1]! : now;
  const walk = !last ? 1 : Math.max(0, Math.min(1, (sinceLast - 100) / 50));
  const shown = now.map((f, i) => {
    const b = before[i]!;
    return { ...f, spray: b.spray + (f.spray - b.spray) * walk, feet: b.feet + (f.feet - b.feet) * walk };
  });
  const order = shown.map((f, i) => ({ f, i })).sort((a, b) => b.f.feet - a.f.feet);
  for (const { f } of order) paintCatchArea(ctx, f, state.pitch < HOMERUN_PITCHES ? 1 : 0.5);
  const catcher = last && last.out === OUT_CAUGHT && sinceLast < 120 ? last.c ?? -1 : -1;
  for (const { f, i } of order) {
    let at = fielderAt(f);
    if (i === catcher && last) {
      // The catcher runs under the ball: from his place to where it comes down, as it flies.
      const land = homerunV4Landing(last);
      const u = Math.min(1, sinceLast / (60 + last.feet / 10));
      at = { ...at, x: at.x + (land.x - at.x) * u, y: at.y + (land.y - at.y) * u };
    }
    hvAt(ctx, at.x, at.y, () => paintFielder(ctx, at.x, at.y, at.s, i === catcher ? 1 : 0));
  }
  // The spot (the one standing; locked at the release, so a new tap after it shows for the next pitch).
  if (state.pitch < HOMERUN_PITCHES) {
    const cur = plan.pitches[state.pitch]!;
    const locked = state.tick >= cur.release;
    const sx = locked ? state.pspotX ?? 195 : state.spotX ?? 195;
    const sy = locked ? state.pspotY ?? 193 : state.spotY ?? 193;
    const t = homerunV4Target(sx, sy);
    const risky = t.feet < homerunFence(t.spray) && now.some((f) => Math.abs(t.spray - f.spray) <= f.half && Math.abs(t.feet - f.feet) <= f.depth);
    hvAt(ctx, sx, sy, () => paintSpot(ctx, sx, sy, risky, locked, state.tick, still), 1);
  }
}

/**
 * homerunRev 4's timing ring: from the release a faint ring round the pitch closes in, meeting the ball on the tick a
 * tap meets it perfectly (HOMERUN_SWING_TICKS before it reaches the plate), then fades. The pitch's name rides beside it.
 */
function paintTapRing(ctx: CanvasRenderingContext2D, p: HomerunPitch, b: { x: number; y: number; u: number }, r: number, state: HomerunState): void {
  const perfectTap = p.arrive - HOMERUN_SWING_TICKS;
  const left = perfectTap - state.tick;
  if (state.swingTick < 0 && left > -4) {
    const span = perfectTap - p.release;
    const k = Math.max(0, left) / span;
    const rr = r + 2 + 34 * k;
    const a = left < 0 ? 0.45 * (1 + left / 4) : 0.18 + 0.27 * (1 - k);
    ctx.save();
    ctx.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(b.x, b.y, rr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (b.u < 0.85) {
    ctx.save();
    ctx.font = `800 9px ${MONO}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const name = HOMERUN_PITCH_NAMES_V4[p.kind] ?? "";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(0,0,0,0.55)";
    ctx.strokeText(name, b.x + 14, b.y - 6);
    ctx.fillStyle = "rgba(243,241,236,0.85)";
    ctx.fillText(name, b.x + 14, b.y - 6);
    ctx.restore();
  }
}
const HOMERUN_PITCH_NAMES_V4: Record<number, string> = { 0: "FASTBALL", [PITCH_CURVE]: "CURVEBALL", [PITCH_CHANGEUP]: "CHANGEUP" };

function paintBall(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, spin: number): void {
  ctx.save();
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, "#FFFFFF");
  g.addColorStop(0.7, "#ECEBE4");
  g.addColorStop(1, "#B9B6AA");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (r > 3) {
    ctx.strokeStyle = "#C2373A";
    ctx.lineWidth = Math.max(0.6, r * 0.12);
    ctx.beginPath();
    ctx.arc(x - r * 0.9, y, r * 0.75, -0.9 + spin, 0.9 + spin);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + r * 0.9, y, r * 0.75, Math.PI - 0.9 + spin, Math.PI + 0.9 + spin);
    ctx.stroke();
  }
  ctx.restore();
}

/** The pitch's screen radius as it comes in (u: 0 at release, 1 at the plate). */
const pitchR = (u: number) => 1.3 + 5.2 * u * u;

/** Where a batted ball is `k` ticks after contact: from the plate out to its landing (or the stands), shrinking. */
export function homerunFlight(hit: HomerunHit, from: { x: number; y: number }, k: number, sign?: HomerunSign, rev?: number | null): { x: number; y: number; r: number; done: boolean } {
  if ((rev ?? 1) >= HOMERUN_REV_4) return flightV4(hit, from, k);
  const dur = hit.out === OUT_FOUL ? 50 : 70 + Math.round(hit.feet / 10);
  const u = Math.min(1, k / dur);
  const landX = homerunSprayX(hit.out === OUT_FOUL ? (hit.spray < 0 ? -560 : 560) : hit.spray);
  const fence = homerunFence(hit.spray);
  const box = sign ? homerunSignBox(sign) : null;
  const landY = box
    ? box.y + box.h / 2
    : hit.out === OUT_HOMER
      ? wallTop(hit.spray) - 10 - Math.min(100, (hit.feet - fence) * 1.1)
      : YH + (F * CAM_H) / (Math.max(30, hit.feet) * Math.cos((hit.spray / 1800) * Math.PI) + CAM_BACK);
  const peak = 60 + (hit.launch / 10) * 3.2;
  const e = 1 - (1 - u) * (1 - u);
  const x = from.x + (landX - from.x) * e;
  const yLine = from.y + (landY - from.y) * e;
  const y = yLine - peak * Math.sin(Math.PI * Math.min(1, u * (hit.out === OUT_HOMER && !box ? 0.62 : 1)));
  return { x, y, r: Math.max(1.1, 6.5 * (1 - e) + 1.2 * e), done: u >= 1 };
}

/** homerunRev 4: where the sim put the ball (a sign hit on the spot itself; a home run in the stands; else on the grass). */
export function homerunV4Landing(hit: HomerunHit): { x: number; y: number } {
  if (hit.sign >= 0) return { x: hit.a, y: hit.b };
  const x = homerunV4XOf(hit.out === OUT_FOUL ? (hit.spray < 0 ? -560 : 560) : hit.spray);
  if (hit.out === OUT_HOMER) return { x, y: Math.max(30, homerunStandY(hit.spray, hit.feet)) };
  return { x, y: homerunGroundY(Math.max(20, hit.feet)) };
}

function flightV4(hit: HomerunHit, from: { x: number; y: number }, k: number): { x: number; y: number; r: number; done: boolean } {
  const dur = hit.out === OUT_FOUL ? 50 : 60 + Math.round(hit.feet / 10);
  const u = Math.min(1, k / dur);
  const land = homerunV4Landing(hit);
  const peak = 40 + Math.min(220, hit.launch * 0.45);
  const e = 1 - (1 - u) * (1 - u);
  const x = from.x + (land.x - from.x) * e;
  const y = from.y + (land.y - from.y) * e - peak * Math.sin(Math.PI * u);
  return { x, y, r: Math.max(1.1, 6.5 * (1 - e) + 1.2 * e), done: u >= 1 };
}

function chip(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, accent = false, align: "left" | "right" | "center" = "left"): number {
  ctx.save();
  ctx.font = `700 11px ${MONO}`;
  const w = Math.ceil(ctx.measureText(text).width) + 18;
  const x0 = align === "left" ? x : align === "right" ? x - w : x - w / 2;
  ctx.fillStyle = "rgba(6,9,18,0.7)";
  ctx.beginPath();
  ctx.roundRect(x0, y, w, 22, 11);
  ctx.fill();
  ctx.strokeStyle = accent ? "rgba(242,199,92,0.75)" : "rgba(255,255,255,0.14)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = accent ? "#F2C75C" : "#F3F1EC";
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.fillText(text, x0 + w / 2, y + 11.5);
  ctx.restore();
  return w;
}

function outcomeText(hit: HomerunHit): { big: string; small: string; gold: boolean } {
  if (hit.out === OUT_CAUGHT) return { big: "CAUGHT", small: `${hit.feet} FT · FIND A GAP`, gold: false };
  if (hit.out === OUT_HOMER && hit.dt !== undefined) return { big: hit.sign >= 0 ? "BONUS SIGN!" : "HOME RUN", small: `${hit.feet} FT`, gold: true };
  if (hit.out === OUT_HOMER) return { big: hit.sign >= 0 ? "SIGN HIT!" : "HOME RUN", small: `${hit.feet} FT`, gold: true };
  if (hit.out === OUT_FAIR) return { big: `${hit.feet} FT`, small: hit.feet >= 300 ? "OFF THE WALL" : "IN PLAY", gold: false };
  if (hit.out === OUT_FOUL) return { big: "FOUL", small: "", gold: false };
  if (hit.out === OUT_WHIFF) return { big: "STRIKE", small: "SWING AND MISS", gold: false };
  return { big: "STRIKE", small: "LOOKING", gold: false };
}

/**
 * Early / Perfect / Late: how many ticks the bat reached the plate before or after the perfect tick (null when not
 * swung). The perfect tick is the ball's arrival, on homerunRev 3 moved by the pitch kind (homerunPerfectOffset).
 */
export function homerunTimingCall(hit: HomerunHit, pitch: HomerunPitch, rev?: number | null): { label: string; ms: number; perfect: boolean } | null {
  if (hit.st < 0) return null;
  const dt = hit.st + HOMERUN_SWING_TICKS - pitch.arrive - homerunPerfectOffset(pitch.kind, rev);
  const ms = Math.round((Math.abs(dt) * 1000) / 60);
  if (dt === 0) return { label: "PERFECT", ms: 0, perfect: true };
  return { label: dt < 0 ? "EARLY" : "LATE", ms, perfect: false };
}

/** The call, the timing word and, over the zone, where the bat met against where the ball crossed. */
function paintCall(ctx: CanvasRenderingContext2D, hit: HomerunHit, pitch: HomerunPitch, k: number, rev: number): void {
  const t = outcomeText(hit);
  const alpha = k < 100 ? 1 : (120 - k) / 20;
  const cx = 250;
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 30px ${ARCADE_FX_DISPLAY_FONT}`;
  ctx.lineWidth = 5;
  ctx.strokeStyle = "rgba(0,0,0,0.6)";
  ctx.strokeText(t.big, cx, 318);
  ctx.fillStyle = t.gold ? "#F2C75C" : "#F3F1EC";
  ctx.fillText(t.big, cx, 318);
  if (t.small) {
    ctx.font = `700 13px ${MONO}`;
    ctx.strokeText(t.small, cx, 345);
    ctx.fillStyle = "#E6E4DE";
    ctx.fillText(t.small, cx, 345);
  }
  const timing = homerunTimingCall(hit, pitch, rev);
  if (timing) {
    const text = timing.perfect ? "PERFECT" : `${timing.label} · ${timing.ms} MS`;
    ctx.font = `800 12px ${MONO}`;
    const w = ctx.measureText(text).width + 22;
    ctx.fillStyle = timing.perfect ? "rgba(242,199,92,0.95)" : "rgba(8,11,20,0.78)";
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, 362, w, 22, 11);
    ctx.fill();
    ctx.strokeStyle = timing.perfect ? "rgba(255,240,200,0.9)" : "rgba(255,255,255,0.25)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = timing.perfect ? "#1A1206" : "#F3F1EC";
    ctx.fillText(text, cx, 373.5);
    // The timing meter: early ← centre → late, its notch where the bat met.
    const mx = cx;
    const my = 394;
    ctx.fillStyle = "rgba(8,11,20,0.7)";
    ctx.fillRect(mx - 60, my - 2, 120, 4);
    ctx.fillStyle = "#F2C75C";
    ctx.fillRect(mx - 1.5, my - 5, 3, 10);
    const dt = hit.st + HOMERUN_SWING_TICKS - pitch.arrive - homerunPerfectOffset(pitch.kind, rev);
    const nx = mx + Math.max(-1, Math.min(1, dt / 8)) * 58;
    ctx.fillStyle = timing.perfect ? "#FFF1C2" : "#FF8A6B";
    ctx.beginPath();
    ctx.moveTo(nx, my - 4);
    ctx.lineTo(nx - 4, my - 10);
    ctx.lineTo(nx + 4, my - 10);
    ctx.closePath();
    ctx.fill();
    ctx.font = `700 8px ${MONO}`;
    ctx.fillStyle = "rgba(243,241,236,0.7)";
    ctx.fillText("EARLY", mx - 74, my + 0.5);
    ctx.fillText("LATE", mx + 72, my + 0.5);
    // Contact height: the ball's crossing (ring) and the bat's line at the swipe's height (no height on homerunRev 4).
    if (k < 110 && rev < HOMERUN_REV_4) {
      const zx0 = HOMERUN_ZONE_X0 - 8;
      const zx1 = HOMERUN_ZONE_X1 + 8;
      const close = Math.abs(hit.a - pitch.plateY) <= (rev >= HOMERUN_REV_3 ? (hit.m === HOMERUN_MODE_POWER ? 4 : 8) : 4);
      ctx.strokeStyle = close ? "rgba(242,199,92,0.95)" : "rgba(255,138,107,0.95)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(zx0, hit.a);
      ctx.lineTo(zx1, hit.a);
      ctx.stroke();
      ctx.fillStyle = ctx.strokeStyle;
      ctx.font = `800 9px ${MONO}`;
      ctx.textAlign = "left";
      ctx.fillText("BAT", zx1 + 4, hit.a + 0.5);
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pitch.plateX, pitch.plateY, 6.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.fillText("BALL", zx1 + 4, pitch.plateY + (Math.abs(pitch.plateY - hit.a) < 12 ? (pitch.plateY < hit.a ? -10 : 10) : 0) + 0.5);
    }
  }
  ctx.restore();
}

/** A batted ball's flight point through the frame's view (its size scaled at its row). */
function hvFlight(f: { x: number; y: number; r: number; done: boolean }): { x: number; y: number; r: number; done: boolean } {
  if (!hvOn) return f;
  return { ...f, ...hvPt(f.x, f.y), r: f.r * hvItemK(f.y) };
}

/**
 * homerunRev 4's call (3 Nov 2026, display only): one banner along the bottom of the view, below the batter, so it never
 * covers the field: the result on the left ("37 FT · IN PLAY", "HOME RUN · 412 FT"), the timing pill on the right
 * ("LATE · 117 MS", gold "PERFECT").
 */
function paintCallBanner(ctx: CanvasRenderingContext2D, hit: HomerunHit, pitch: HomerunPitch, k: number, rev: number): void {
  const t = outcomeText(hit);
  const alpha = k < 100 ? Math.min(1, k / 4 + 0.25) : (120 - k) / 20;
  const y0 = H - 40;
  const h = 32;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = "rgba(6,9,18,0.82)";
  ctx.beginPath();
  ctx.roundRect(8, y0, W - 16, h, 16);
  ctx.fill();
  ctx.strokeStyle = t.gold ? "rgba(242,199,92,0.8)" : "rgba(255,255,255,0.16)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const timing = homerunTimingCall(hit, pitch, rev);
  const label = timing ? (timing.perfect ? "PERFECT" : `${timing.label} · ${timing.ms} MS`) : "";
  ctx.font = `800 11px ${MONO}`;
  const pw = label ? Math.ceil(ctx.measureText(label).width) + 20 : 0;
  // The result: the big word, then its detail after one dot, shrunk to fit the space left of the timing pill.
  const text = t.small ? `${t.big} · ${t.small}` : t.big;
  const room = W - 16 - 28 - (pw ? pw + 10 : 0);
  let size = 17;
  ctx.font = `800 ${size}px ${ARCADE_FX_DISPLAY_FONT}`;
  while (size > 11 && ctx.measureText(text).width > room) {
    size -= 1;
    ctx.font = `800 ${size}px ${ARCADE_FX_DISPLAY_FONT}`;
  }
  ctx.fillStyle = t.gold ? "#F2C75C" : "#F3F1EC";
  ctx.fillText(text, 22, y0 + h / 2 + 0.5);
  if (label && timing) {
    const px0 = W - 8 - 6 - pw;
    ctx.fillStyle = timing.perfect ? "rgba(242,199,92,0.95)" : "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.roundRect(px0, y0 + 5, pw, h - 10, (h - 10) / 2);
    ctx.fill();
    ctx.strokeStyle = timing.perfect ? "rgba(255,240,200,0.9)" : "rgba(255,255,255,0.25)";
    ctx.stroke();
    ctx.font = `800 11px ${MONO}`;
    ctx.textAlign = "center";
    ctx.fillStyle = timing.perfect ? "#1A1206" : "#F3F1EC";
    ctx.fillText(label, px0 + pw / 2, y0 + h / 2 + 0.5);
  }
  ctx.restore();
}

/** The radar board's reading for the last pitch thrown, once it is decided (never before). */
function paintRadarReading(ctx: CanvasRenderingContext2D, pitch: HomerunPitch, k: number): void {
  if (k < 0 || k > 170) return;
  const b = RADAR;
  const a = k < 6 ? k / 6 : k > 150 ? (170 - k) / 20 : 1;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(255,150,40,0.8)";
  ctx.shadowBlur = 6;
  ctx.fillStyle = "#FFB347";
  ctx.font = `800 10px ${MONO}`;
  ctx.fillText(HOMERUN_PITCH_NAMES[pitch.kind]!.toUpperCase(), b.x + b.w / 2, b.y + 10);
  ctx.fillStyle = "#FFD27A";
  ctx.font = `800 14px ${MONO}`;
  ctx.fillText(`${pitch.mph} MPH`, b.x + b.w / 2, b.y + 24);
  ctx.restore();
}

/** The play screen's frame: the park and the run, under the shared success and miss effects (sportsFx.renderer.ts). */
export function drawHomerunArt(ctx: CanvasRenderingContext2D, state: HomerunState, size: CanvasSize): void {
  // homerunRev 3's stage view is taller than the world (homerunViewHFor, display only): the park carries on below
  // it and the success layer covers the whole view with the world's own coordinates (no centring offset).
  const viewH = Math.max(H, Math.round(size.height));
  // homerunRev 7 (comebacks build 2): its own calls, fireworks and finish edges (gold win, red loss); no family-colour
  // success layer.
  // Its view is the world's bottom rows, 390 wide (HR7_CROP down at 390 × HR7_VIEW_H): the world drawn whole, shifted
  // up. On the play screen the stage draws at the canvas's own size (renderAtCanvasSize, portraitFill), so the view is
  // 390 wide and as tall as the slot: the plate stays at the bottom and the top of the park is cut to fit (display only).
  // homerunRev 9 (December 2026's signed look): the night park (homerunPark.renderer.ts), drawn at the canvas's own size.
  if (state.inn && HR_LEVEL_SETTINGS[state.inn.level].v9 && !hr7Layer.overlay) return drawHomerunPark(ctx, state, size);
  if (state.inn && HR_LEVEL_SETTINGS[state.inn.level].v7) {
    const scale = size.width > 0 ? size.width / W : 1;
    const viewH = size.height > 0 ? size.height / scale : HR7_VIEW_H;
    hr7View.h = viewH;
    hr7Crop = Math.max(0, Math.round(H - viewH));
    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(0, -hr7Crop);
    try {
      drawHomerunWorld(ctx, state, H);
    } finally {
      ctx.restore();
    }
    return;
  }
  arcadeFx(ctx, homerunFxFor(viewH), state, () => drawHomerunWorld(ctx, state, viewH), size);
}

/** The success layer's spec for a view height (the world's own above; the same events, the edges round the view). */
const FX_BY_VIEW = new Map<number, typeof HOMERUN_FX>();
function homerunFxFor(viewH: number): typeof HOMERUN_FX {
  if (viewH <= H) return HOMERUN_FX_V2;
  if (viewH === HOMERUN_FX.height) return HOMERUN_FX;
  let spec = FX_BY_VIEW.get(viewH);
  if (!spec) FX_BY_VIEW.set(viewH, (spec = { ...HOMERUN_FX, height: viewH }));
  return spec;
}

function drawHomerunWorld(ctx: CanvasRenderingContext2D, state: HomerunState, viewH: number = H): void {
  hvOn = (state.rev >= HOMERUN_REV_4 && viewH <= H) || state.rev >= HOMERUN_REV_5;
  try {
    if (state.rev >= HOMERUN_REV_5) drawInnings(ctx, state, viewH);
    else drawHomerunFrame(ctx, state, viewH);
  } finally {
    hvOn = false;
  }
}

function drawHomerunFrame(ctx: CanvasRenderingContext2D, state: HomerunState, viewH: number): void {
  const plan = homerunPlan(state.seed, state.rev);
  const v4 = state.rev >= HOMERUN_REV_4;
  if (viewH > H) {
    const e: Extent = { ...WORLD_EXTENT, y1: viewH + 8 };
    deviceLayer(ctx, `homerun-park2:${state.seed}:${viewH}`, (c) => paintHomerunPark(c, plan, e));
  } else if (v4) deviceLayer(ctx, `homerun-park4w:${state.seed}`, (c) => paintWarpedPark(c, plan, WORLD_EXTENT));
  else deviceLayer(ctx, `homerun-park2:${state.seed}`, (c) => paintHomerunPark(c, plan));
  const still = reducedMotion();

  plan.signs.forEach((s, i) => {
    if (state.signs & (1 << i)) paintSign(ctx, s, i, false);
  });

  const last = state.hits[state.hits.length - 1];
  const lastPitch = plan.pitches[state.hits.length - 1];
  const sinceLast = last ? state.tick - last.at : 1e9;
  const cheering = last && last.out === OUT_HOMER && sinceLast >= 20 && sinceLast < 150;

  // The crowd: camera flashes (a storm of them after a home run) and fans on their feet, arms up.
  if (!still) {
    const n = cheering ? 14 : 4;
    for (let i = 0; i < n; i++) {
      const h = artHash(state.tick >> (cheering ? 1 : 3), i * 31 + 7);
      if (!cheering && h % 5 !== 0) continue;
      const x = h % W;
      const y = 40 + ((h >>> 10) % 118);
      const r = 2.5 + ((h >>> 20) % 4);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.2);
      g.addColorStop(0, "rgba(255,255,255,0.95)");
      g.addColorStop(1, "rgba(200,220,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
      ctx.restore();
    }
    if (cheering) {
      const bounce = Math.abs(Math.sin(state.tick * 0.35));
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 70; i++) {
        const h = artHash(i, 911);
        const x = (h % (W + 20)) - 10;
        const y = 108 + ((h >>> 9) % 50) - bounce * ((h >>> 3) % 3);
        ctx.strokeStyle = SKIN[(h >>> 13) % SKIN.length]!;
        ctx.beginPath();
        ctx.moveTo(x - 2, y + 3);
        ctx.lineTo(x - 3.5, y - 3);
        ctx.moveTo(x + 2, y + 3);
        ctx.lineTo(x + 3.5, y - 3);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // The radar board reads out the last pitch once it is decided.
  if (last && lastPitch) paintRadarReading(ctx, lastPitch, sinceLast);

  // homerunRev 4: the lit bonus sign, the fielders (shifting to the next pitch's places after a ball lands) and the spot.
  const cur = homerunCurrent(state);
  if (v4) paintFieldV4(ctx, state, plan, last, sinceLast, still);

  // The pitcher (homerunRev 3: his tell late in the wind-up, and the grip bubble beside him).
  const tellK = state.rev === HOMERUN_REV_3 && cur ? homerunTellAlpha(cur, state.tick) : 0;
  hvAt(ctx, PITCHER_FEET.x, PITCHER_FEET.y, () => paintPitcher(ctx, PITCHER_FEET.x, PITCHER_FEET.y, PITCHER_H, pitcherPhase(state), tellK > 0 && cur ? { kind: cur.kind, k: tellK } : undefined));
  if (tellK > 0 && cur) paintTellBubble(ctx, cur.kind, tellK);

  // The faint dashed strike zone (with the batter, under the near field's part of the view).
  ctx.save();
  hvNear(ctx);
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = "rgba(255,255,255,0.26)";
  ctx.lineWidth = 1;
  ctx.strokeRect(HOMERUN_ZONE_X0 + 0.5, HOMERUN_ZONE_Y0 + 0.5, HOMERUN_ZONE_X1 - HOMERUN_ZONE_X0, HOMERUN_ZONE_Y1 - HOMERUN_ZONE_Y0);
  ctx.restore();

  // The batter and his swing (the pitch is drawn over him: it is nearer the plate than he is once it arrives).
  const sw = shownSwing(state, plan);
  ctx.save();
  hvNear(ctx);
  if (sw) {
    const k = state.tick - sw.st;
    const blur = !still && k > 0 && k <= HOMERUN_SWING_TICKS + 3 ? [swingPose(k - 0.66, sw.a, sw.b, sw.pitch.plateX), swingPose(k - 0.33, sw.a, sw.b, sw.pitch.plateX)] : [];
    paintBatter(ctx, swingPose(k, sw.a, sw.b, sw.pitch.plateX), blur);
  } else paintBatter(ctx, STANCE);
  ctx.restore();

  // The pitch in flight (and a pitch taken or missed, carrying on past the plate).
  const p = homerunCurrent(state);
  if (p) {
    const raw = homerunBallAt(p, state.tick, state.rev);
    if (raw) {
      const rawPrev = homerunBallAt(p, Math.max(p.release, state.tick - 2), state.rev);
      // Through the view (homerunRev 4's warp): the pitch's place and size at its row; identity otherwise.
      const b = { ...raw, ...hvPt(raw.x, raw.y) };
      const prev = rawPrev ? hvPt(rawPrev.x, rawPrev.y) : null;
      const r = pitchR(b.u) * (hvOn ? hvItemK(raw.y) : 1);
      if (prev && b.u > 0.3) {
        ctx.save();
        ctx.strokeStyle = "rgba(255,255,255,0.16)";
        ctx.lineWidth = r * 1.4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.restore();
      }
      paintBall(ctx, b.x, b.y, r, state.tick * 0.9);
      if (v4) paintTapRing(ctx, p, b, r, state);
    }
  }

  // The last decided pitch: its batted ball (or the missed pitch carrying on), then the call.
  if (last && lastPitch) {
    const k = sinceLast;
    if (last.out === OUT_CAUGHT) {
      // Caught: the ball flies out to the fielder's glove and stays there.
      const f = hvFlight(homerunFlight(last, { x: lastPitch.plateX, y: lastPitch.plateY }, k, undefined, state.rev));
      if (!f.done) paintBall(ctx, f.x, f.y, f.r, k * 0.6);
    } else if (last.out === OUT_FAIR || last.out === OUT_HOMER || last.out === OUT_FOUL) {
      const f = hvFlight(homerunFlight(last, { x: lastPitch.plateX, y: lastPitch.plateY }, k, last.sign >= 0 && !v4 ? plan.signs[last.sign] : undefined, state.rev));
      if (!f.done || k < 140) {
        if (k < 6 && !still) {
          ctx.save();
          hvNear(ctx);
          ctx.globalCompositeOperation = "lighter";
          const g = ctx.createRadialGradient(lastPitch.plateX, lastPitch.plateY, 0, lastPitch.plateX, lastPitch.plateY, 36);
          g.addColorStop(0, `rgba(255,240,200,${0.75 - k * 0.11})`);
          g.addColorStop(1, "rgba(255,240,200,0)");
          ctx.fillStyle = g;
          ctx.fillRect(lastPitch.plateX - 36, lastPitch.plateY - 36, 72, 72);
          ctx.restore();
        }
        if (!f.done) paintBall(ctx, f.x, f.y, f.r, k * 0.6);
        if (f.done && last.sign >= 0 && k < 140) {
          const sb = v4 ? HOMERUN_V4_SIGNS[last.sign]! : homerunSignBox(plan.signs[last.sign]!);
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          ctx.fillStyle = `rgba(255,214,110,${0.5 * (1 - (k % 20) / 20)})`;
          ctx.fillRect(sb.x - 4, sb.y - 4, sb.w + 8, sb.h + 8);
          ctx.restore();
        }
      }
    } else if (k < 20) {
      // Missed or taken: the ball carries on past the plate, down and out of the picture.
      const u = k / 20;
      ctx.save();
      hvNear(ctx);
      paintBall(ctx, lastPitch.plateX + lastPitch.breakX * 0.3 * u, lastPitch.plateY + 140 * u + 60 * u * u, pitchR(1) * (1 + 0.8 * u), state.tick * 0.9);
      ctx.restore();
    }
    if (k >= 0 && k < 120) {
      if (hvOn) paintCallBanner(ctx, last, lastPitch, k, state.rev);
      else paintCall(ctx, last, lastPitch, k, state.rev);
    }
  }

  // HUD chips along the top (nothing names the pitch before it is thrown).
  const shown = Math.min(state.hits.length + 1, HOMERUN_PITCHES);
  if (v4) {
    let x4 = 10;
    x4 += chip(ctx, x4, 10, `PITCH ${shown}/${HOMERUN_PITCHES}`) + 6;
    x4 += chip(ctx, x4, 10, `HR ${state.homers}`, state.homers > 0) + 6;
    chip(ctx, x4, 10, `BONUS ${state.bonus ?? 0}`, (state.bonus ?? 0) > 0);
    const streak = state.streak ?? 0;
    chip(ctx, W - 10, 10, streak > 0 ? `PERFECT ×${streak}` : "PERFECT ×0", streak > 0, "right");
    return;
  }
  let x = 10;
  x += chip(ctx, x, 10, `PITCH ${shown}/${HOMERUN_PITCHES}`) + 6;
  x += chip(ctx, x, 10, `HR ${state.homers}`, state.homers > 0) + 6;
  let signs = 0;
  for (let i = 0; i < HOMERUN_SIGNS; i++) if (state.signs & (1 << i)) signs++;
  chip(ctx, x, 10, `SIGNS ${signs}/${HOMERUN_SIGNS}`, signs > 0);
  // homerunRev 3: the swing this pitch is played with (the choice standing until the release, then locked).
  if (state.rev >= HOMERUN_REV_3 && cur) {
    const locked = state.tick >= cur.release;
    const m = locked ? state.pmode : state.mode;
    chip(ctx, W - 10, 10, `${locked ? "" : "NEXT "}${m === HOMERUN_MODE_POWER ? "POWER" : "CONTACT"}`, m === HOMERUN_MODE_POWER, "right");
  }
}

export const homerunArtGame = { ...homerunGame, draw: drawHomerunArt };

/**
 * The play screen's scenery beyond the world (painted once per size, world units, the world's own transform): the park
 * itself carried on out to the box (sky, lights, stands, wall, field, the plate's dirt), so every edge continues with
 * no seam, settling a little darker far below the world.
 */
export function homerunScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView): void {
  const e: Extent = { x0: view.left - 2, x1: view.right + 2, y0: Math.min(view.top, 0) - 2, y1: view.bottom + 2 };
  ctx.fillStyle = "#3E2B1C";
  ctx.fillRect(e.x0, e.y0, e.x1 - e.x0, e.y1 - e.y0);
  paintHomerunPark(ctx, null, e);
  if (view.bottom > H + 60) {
    const g = ctx.createLinearGradient(0, H + 60, 0, view.bottom);
    g.addColorStop(0, "rgba(10,6,3,0)");
    g.addColorStop(1, "rgba(10,6,3,0.35)");
    ctx.fillStyle = g;
    ctx.fillRect(e.x0, H + 60, e.x1 - e.x0, view.bottom - H - 60);
  }
}

/** homerunRev 4's scenery beyond the world: the same park through the same warp, so the box's edges carry on with no seam. */
export function homerunSceneV4(ctx: CanvasRenderingContext2D, view: ArenaSceneView): void {
  const v: Extent = { x0: view.left - 2, x1: view.right + 2, y0: Math.min(view.top, 0) - 2, y1: view.bottom + 2 };
  ctx.fillStyle = "#3E2B1C";
  ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
  paintWarpedPark(ctx, null, v);
  if (view.bottom > H + 60) {
    const g = ctx.createLinearGradient(0, H + 60, 0, view.bottom);
    g.addColorStop(0, "rgba(10,6,3,0)");
    g.addColorStop(1, "rgba(10,6,3,0.35)");
    ctx.fillStyle = g;
    ctx.fillRect(v.x0, H + 60, v.x1 - v.x0, view.bottom - H - 60);
  }
}

/** Tile icon helper: the batter driving the ball toward the lit seats, at the icon's size (scripts/shots/tile-scenes). */
export function paintHomerunTile(ctx: CanvasRenderingContext2D, size: number, seed = 7): void {
  const plan = homerunPlan(seed);
  ctx.save();
  const s = size / 300;
  ctx.scale(s, s);
  ctx.translate(-30, -300);
  paintHomerunPark(ctx, plan, { x0: 0, x1: 360, y0: 280, y1: 620 });
  const pose = swingPose(HOMERUN_SWING_TICKS + 3, 470, 150, 258);
  paintBatter(ctx, pose, [swingPose(HOMERUN_SWING_TICKS + 1, 470, 150, 258), swingPose(HOMERUN_SWING_TICKS + 2, 470, 150, 258)]);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = "rgba(255,255,255,0.4)";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(262, 468);
  ctx.quadraticCurveTo(262, 380, 236, 330);
  ctx.stroke();
  ctx.restore();
  paintBall(ctx, 236, 328, 7, 0.4);
  ctx.restore();
}

/* ============================================================ homerunRev 5: the innings */

/** The UI's live swipe (the stage sets it while a finger drags, display only): the aim it would send, or null; homerunRev 9 also hands over the swipe itself. */
export const homerunV5Ui: { aim: number | null; at: number; swipe: HrSwipe | null } = { aim: null, at: 0, swipe: null };

/** One font for every word on homerunRev 5's screen (Archivo, the app's), sized to be read at a glance. */
const UI = ARCADE_FX_DISPLAY_FONT;
/** Captain Joulz's kit on the batter (homerunRev 5; the hero's black suit, gold trim, gold gloves). */
const CAPTAIN_KIT = { navy: "#121218", navyLit: "#3C3C4C", pants: "#1E1E26", pantsShade: "#08080C", trim: "#F2C75C" } as const;

/** Base path points (field feet, x toward first, z out): home, first, second, third, home. */
const BASE_FEET: readonly [number, number][] = [
  [0, 0],
  [63.6, 63.6],
  [0, 127.3],
  [-63.6, 63.6],
  [0, 0],
];
/** A point on the base path at `s` (0 home … 4 home again), through the frame's view. */
function basePathAt(s: number): { x: number; y: number; k: number } {
  const i = Math.max(0, Math.min(3, Math.floor(s)));
  const t = Math.max(0, Math.min(1, s - i));
  const a = BASE_FEET[i]!;
  const b = BASE_FEET[i + 1]!;
  const q = proj(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
  const v = hvPt(q.x, q.y);
  return { x: v.x, y: v.y, k: q.s };
}

/** The four bags on the infield (white squares through the view). */
function paintBags(ctx: CanvasRenderingContext2D, bases: number): void {
  for (let b = 1; b <= 3; b++) {
    const p = basePathAt(b);
    const r = Math.max(2.5, p.k * 1.1);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(1, 0.5);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = bases & (1 << (b - 1)) ? "#FFE7A3" : "#F4F3EE";
    ctx.fillRect(-r, -r, 2 * r, 2 * r);
    ctx.restore();
  }
}

/** A runner (the batting side's black and gold kit), sprinting with a lean, or sliding flat at `slide` 0…1. */
function paintRunner(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, phase: number, slide: number, out: boolean): void {
  const h = Math.max(10, Math.min(26, k * 4.2));
  const u = h / 16;
  ctx.save();
  ctx.globalAlpha = out ? 0.45 : 1;
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(0, 0, 3.6 * u, 1.1 * u, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(-slide * 1.1);
  ctx.lineCap = "round";
  ctx.strokeStyle = "#121218";
  ctx.lineWidth = 1.9 * u;
  const step = Math.sin(phase) * 3 * u * (1 - slide);
  ctx.beginPath();
  ctx.moveTo(0, -6 * u);
  ctx.lineTo(-2 * u + step, 0);
  ctx.moveTo(0, -6 * u);
  ctx.lineTo(2 * u - step, 0);
  ctx.stroke();
  ctx.fillStyle = "#121218";
  ctx.beginPath();
  ctx.roundRect(-2.6 * u, -12.5 * u, 5.2 * u, 7 * u, 1.4 * u);
  ctx.fill();
  ctx.fillStyle = CAPTAIN_KIT.trim;
  ctx.fillRect(-0.6 * u, -11.5 * u, 1.2 * u, 4.4 * u);
  ctx.beginPath();
  ctx.arc(0, -14.6 * u, 2.1 * u, 0, Math.PI * 2);
  ctx.fillStyle = "#121218";
  ctx.fill();
  ctx.strokeStyle = CAPTAIN_KIT.trim;
  ctx.lineWidth = 0.7 * u;
  ctx.stroke();
  ctx.restore();
}

/** homerunRev 5's ball: the stitched leather ball with a crisp specular spot (glossy, lit by the towers). */
function paintBall5(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, spin: number): void {
  paintBall(ctx, x, y, r, spin);
  glossSpot(ctx, x, y, r);
}

/**
 * homerunRev 5's turf (display only, painted once a size): the outfield mown in a checkerboard (bands by spray angle
 * and by depth, alternately a shade lighter, as a groundskeeper's mower leaves it) and soft pools of floodlight on it,
 * so the grass reads as real turf under the towers rather than one flat green.
 */
function paintTurf(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  const quad = (s0: number, s1: number, f0: number, f1: number) => {
    const pts = [
      [s0, f0],
      [s1, f0],
      [s1, f1],
      [s0, f1],
    ].map(([sp, ft]) => hvPt(homerunV4XOf(sp!), homerunGroundY(ft!)));
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
  };
  for (let sp = -450, i = 0; sp < 450; sp += 75, i++) {
    for (let ft = 160, j = 0; ft < 400; ft += 40, j++) {
      const top = Math.min(ft + 40, hr5Fence(sp) - 4, hr5Fence(sp + 75) - 4);
      if (top <= ft) continue;
      quad(sp, sp + 75, ft, top);
      ctx.fillStyle = (i + j) % 2 ? "rgba(214,255,200,0.07)" : "rgba(0,22,6,0.07)";
      ctx.fill();
    }
  }
  // Light pools from the towers (left and right field), the turf brighter under them.
  for (const [sp, ft] of [
    [300, 300],
    [-300, 300],
    [0, 230],
  ] as const) {
    const c = hvPt(homerunV4XOf(sp), homerunGroundY(ft));
    const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, 120);
    g.addColorStop(0, "rgba(255,250,225,0.09)");
    g.addColorStop(1, "rgba(255,250,225,0)");
    ctx.fillStyle = g;
    ctx.fillRect(c.x - 120, c.y - 120, 240, 240);
  }
  ctx.restore();
}

/** The pitch being faced, as rev 4's pitch shape (for homerunBallAt). */
function v5Pitch(p: Hr5Pitch, release: number): HomerunPitch {
  return { kind: p.kind, release, arrive: release + p.flight, plateX: p.plateX, plateY: p.plateY, breakX: p.breakX, breakY: p.breakY, mph: p.mph };
}

/** A batted ball's landing in the view's world px (stands for a home run, grass otherwise, the foul side for a foul). */
function v5Landing(hit: Hr5Hit): { x: number; y: number } {
  const x = homerunV4XOf(hit.out === HR5_FOUL ? (hit.spray < 0 ? -560 : 560) : hit.spray);
  if (hit.out === HR5_HOMER) return { x, y: Math.max(30, homerunStandY(hit.spray, hit.feet)) };
  return { x, y: homerunGroundY(Math.max(20, hit.feet)) };
}

/** A batted ball's flight (k ticks after contact): from the plate to its landing, its arc by distance. */
function v5Flight(hit: Hr5Hit, from: { x: number; y: number }, k: number): { x: number; y: number; r: number; u: number } {
  const dur = hit.out === HR5_FOUL ? 46 : 40 + Math.round(hit.feet / 9);
  const u = Math.min(1, k / dur);
  const land = v5Landing(hit);
  const ground = hit.q < HR5_GROUND_Q;
  const peak = ground ? 6 : 30 + Math.min(200, hit.feet * 0.42);
  const e = 1 - (1 - u) * (1 - u);
  const x = from.x + (land.x - from.x) * e;
  const y = from.y + (land.y - from.y) * e - peak * Math.sin(Math.PI * u);
  return { x, y, r: Math.max(1.2, 6.5 * (1 - e) + 1.3 * e), u };
}

/** The call for a decided pitch: the big word, a small line, gold for a hit. */
function v5Call(inn: Hr5Inn, hit: Hr5Hit): { big: string; small: string; gold: boolean; ump: boolean } {
  const after = inn.hits.indexOf(hit);
  const later = inn.hits.slice(0, after + 1);
  // The count after this pitch (for the call's small line).
  let balls = 0;
  let strikes = 0;
  let outs = 0;
  for (const h of later) {
    if (h.out === HR5_BALL) balls += 1;
    else if (h.out === HR5_STRIKE_CALLED || h.out === HR5_WHIFF) strikes += 1;
    else if (h.out === HR5_FOUL) strikes = Math.min(2, strikes + 1);
    if (h.out === HR5_OUT_CAUGHT || h.out === HR5_CHOICE || ((h.out === HR5_STRIKE_CALLED || h.out === HR5_WHIFF) && strikes >= 3)) outs += 1;
    if (h.out >= HR5_OUT_CAUGHT || balls >= 4 || strikes >= 3) {
      if (h !== hit) {
        balls = 0;
        strikes = 0;
      }
    }
  }
  const runs = hit.runs > 0 ? (hit.runs === 1 ? " · 1 RUN SCORES" : ` · ${hit.runs} RUNS SCORE`) : "";
  switch (hit.out) {
    case HR5_BALL:
      return balls >= 4 ? { big: "WALK", small: `TAKE YOUR BASE${runs}`, gold: false, ump: false } : { big: `BALL ${balls}`, small: "GOOD EYE", gold: false, ump: false };
    case HR5_STRIKE_CALLED:
      return strikes >= 3 ? { big: "STRIKE THREE!", small: "CAUGHT LOOKING", gold: false, ump: true } : { big: `STRIKE ${strikes}`, small: "LOOKING", gold: false, ump: true };
    case HR5_WHIFF:
      return strikes >= 3 ? { big: "STRIKE THREE!", small: "SWING AND MISS", gold: false, ump: true } : { big: `STRIKE ${strikes}`, small: "SWING AND MISS", gold: false, ump: true };
    case HR5_FOUL:
      return { big: "FOUL", small: "", gold: false, ump: false };
    case HR5_OUT_CAUGHT:
      return { big: "OUT", small: `CAUGHT · ${hit.feet} FT`, gold: false, ump: true };
    case HR5_CHOICE:
      return { big: "FIELDER’S CHOICE", small: `OUT AT SECOND${runs}`, gold: false, ump: false };
    case HR5_HOMER:
      return { big: "HOME RUN!", small: `${hit.feet} FT${runs}`, gold: true, ump: false };
    default:
      return { big: HR5_OUTCOME_NAMES[hit.out]!.toUpperCase(), small: `${hit.feet} FT${runs}`, gold: true, ump: false };
  }
}

/** A pill (Archivo, legible at a glance). */
function pill(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, opts: { gold?: boolean; align?: "left" | "right" | "center"; size?: number; h?: number } = {}): number {
  const size = opts.size ?? 13;
  const h = opts.h ?? 26;
  ctx.save();
  ctx.font = `800 ${size}px ${UI}`;
  const w = Math.ceil(ctx.measureText(text).width) + 20;
  const x0 = opts.align === "right" ? x - w : opts.align === "center" ? x - w / 2 : x;
  glassPill(ctx, x0, y, w, h, opts.gold);
  ctx.fillStyle = opts.gold ? "#1A1206" : "#F3F1EC";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x0 + w / 2, y + h / 2 + 0.5);
  ctx.restore();
  return w;
}

/** The scorebug, top left: runs, the base diamond, the outs as three dots, the count. */
function paintScorebug(ctx: CanvasRenderingContext2D, inn: Hr5Inn): void {
  const x = 8;
  const y = 8;
  const w = 168;
  const h = 46;
  ctx.save();
  glassPill(ctx, x, y, w, h);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = "#F2C75C";
  ctx.font = `900 24px ${UI}`;
  ctx.fillText(String(inn.runs), x + 12, y + h / 2 + 1);
  ctx.fillStyle = "rgba(243,241,236,0.8)";
  ctx.font = `800 10px ${UI}`;
  ctx.fillText("RUNS", x + 12 + ctx.measureText(String(inn.runs)).width * 2.4 + 4, y + h / 2 + 1);
  // The diamond.
  const dx = x + 92;
  const dy = y + h / 2;
  const d = 7;
  for (const [b, ox, oy] of [
    [0, d, 0],
    [1, 0, -d],
    [2, -d, 0],
  ] as const) {
    ctx.save();
    ctx.translate(dx + ox, dy + oy + 2);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = inn.bases & (1 << b) ? "#F2C75C" : "rgba(255,255,255,0.12)";
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.fillRect(-4.2, -4.2, 8.4, 8.4);
    ctx.strokeRect(-4.2, -4.2, 8.4, 8.4);
    ctx.restore();
  }
  // Outs and the count.
  const cx = x + 114;
  ctx.font = `800 13px ${UI}`;
  ctx.fillStyle = "#F3F1EC";
  ctx.fillText(`${inn.balls}–${inn.strikes}`, cx, y + 15);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < inn.outs ? "#FF6A5C" : "rgba(255,255,255,0.2)";
    ctx.beginPath();
    ctx.arc(cx + 5 + i * 13, y + 33, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The innings summary on the field once it is over: every hit's landing spot, coloured by what it was. */
function paintInningsSummary(ctx: CanvasRenderingContext2D, inn: Hr5Inn, k: number): void {
  const a = Math.min(1, k / 20);
  ctx.save();
  ctx.globalAlpha = a;
  for (const [n, hit] of inn.hits.entries()) {
    if (hit.st < 0 || hit.out === HR5_WHIFF) continue;
    const show = Math.min(1, Math.max(0, (k - n * 3) / 10));
    if (show <= 0) continue;
    const l = v5Landing(hit);
    const p = hvPt(l.x, l.y);
    const col = hit.out === HR5_HOMER ? "#F2C75C" : hit.out >= HR5_SINGLE ? "#FFFFFF" : hit.out === HR5_FOUL ? "rgba(255,255,255,0.35)" : "#FF6A5C";
    ctx.fillStyle = col;
    ctx.strokeStyle = "rgba(0,0,0,0.6)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5 * show, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();
  }
  // Runs counting up, big, over the outfield.
  const shown = Math.min(inn.runs, Math.floor(k / 6));
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 44px ${UI}`;
  ctx.lineWidth = 6;
  ctx.strokeStyle = "rgba(4,6,12,0.85)";
  ctx.strokeText(`${shown} RUN${shown === 1 ? "" : "S"}`, W / 2, 228);
  ctx.fillStyle = "#F2C75C";
  ctx.fillText(`${shown} RUN${shown === 1 ? "" : "S"}`, W / 2, 228);
  ctx.font = `800 14px ${UI}`;
  ctx.lineWidth = 4;
  const homers = inn.hits.filter((h) => h.out === HR5_HOMER).length;
  // Stage 12 F6 (5 Dec 2026, the arcade finishes audit): only what the innings achieved, never a "0" (a poor run's
  // "0 home runs · best 0 perfect" read as a list of failures).
  const hits = inn.hits.filter((h) => h.out >= HR5_SINGLE && h.out <= HR5_HOMER).length;
  const parts = [
    hits > 0 ? `${hits} HIT${hits === 1 ? "" : "S"}` : "",
    homers > 0 ? `${homers} HOME RUN${homers === 1 ? "" : "S"}` : "",
    inn.best > 0 ? `BEST ${inn.best} PERFECT` : "",
  ].filter((x) => x !== "");
  const line = parts.length > 0 ? parts.join(" · ") : "ONE FULL INNINGS";
  ctx.strokeText(line, W / 2, 262);
  ctx.fillStyle = "#F3F1EC";
  ctx.fillText(line, W / 2, 262);
  ctx.restore();
}

/** homerunRev 5's frame: the park through the view, the fielders, the bags and runners, the pitcher, the batter, the pitch, the play, the scorebug. */
/* ---------------------------------------------- homerunRev 7 (comebacks build 2) */

/**
 * homerunRev 7's drawn view (display only): its height in world px (390 wide; the stage's slot) and the world rows cut
 * off its top. drawHomerunArt sets both before it draws; the stage reads `hr7View.h` to map a pointer.
 */
export const hr7View = { h: HR7_VIEW_H };
let hr7Crop: number = HR7_CROP;

/**
 * The 3D view's overlay pass (display only; src/lib/three/games/homerun3d.ts): while `overlay` is set, drawInnings draws
 * only the 2D layer over the 3D park (the count board, the radar, the lens, the coach, the calls and the finish's word,
 * dim and edge); the 3D view draws the park, the players, the zone, the balls and the fireworks. `project` places the
 * reading aids' chips at a field point (feet: x toward first base, y up, z toward centre field) as the 3D camera draws it.
 */
export const hr7Layer: {
  overlay: boolean;
  project: ((x: number, y: number, z: number) => { x: number; y: number }) | null;
} = { overlay: false, project: null };

/** The 2D camera (world px; feet): the sim's ball and zone are measured through it (the 3D view's mapping). */
export const HR_CAM = { CX, YH, F, CAM_H, CAM_BACK, CAM_X } as const;
/** How far from the plate (feet) the pitch is at flight share u: 55 ft (the release) to 0 (the plate). */
export const HR7_RELEASE_FT = 55;

/**
 * A pitch's place in field feet (x toward first base, y up, z toward centre field) from the sim's world px at flight
 * share u: the 2D camera's ray through the point, at the pitch's distance (display only). At the plate (u = 1) it is the
 * plate plane's point, where the zone is measured, so a ball and the zone keep the sim's sizes to each other.
 */
export function hr7PitchFeet(px: number, py: number, u: number): [number, number, number] {
  const z = HR7_RELEASE_FT * (1 - Math.max(0, Math.min(1, u)));
  const d = z + CAM_BACK;
  return [((px - CX) * d) / F + CAM_X, CAM_H - ((py - YH) * d) / F, z];
}

/**
 * homerunRev 7's pitch radius in world px at flight share u (Joe's signed gallery, 18 Dec 2026): the sim's ball grown
 * from 6.5 to HR7_BALL_R at the plate (HR7_BALL_R0 at the release), the zone call taken at the ball's edge to match, so
 * the drawn ball and the ball the sim calls stay the same size (the bounds rule).
 */
export const hr7PitchR = (u: number): number => HR7_BALL_R0 + (HR7_BALL_R - HR7_BALL_R0) * u * u;
/** The drawn ball's radius as it crosses the plate at world row `plateY`, in the sim's px (the frame's warp divided out). */
export function homerunV7DrawnBallR(plateY: number): number {
  return (hr7PitchR(1) * hvItemK(plateY)) / hvSX(plateY);
}
/** Each pitch kind's wake (an effect behind the ball, not the ball): fastball white, curve red, slider cyan, changeup green, splitter gold. */
const HR7_WAKE: Readonly<Record<number, string>> = { 0: "255,255,255", 1: "255,96,96", 3: "110,232,150", 4: "96,222,255", 5: "242,199,92" };
const HR7_CYAN = "#5FE0FF";
/** The coach card goes this many ticks before the first release. */
const HR5_COACH_LEAD = 30;

/** The lit gaps for a batter's fielders: runs of spray (tenths of a degree) where a fair ball past the infield is in a gap. */
export function hr7GapRuns(fielders: readonly Hr5Fielder[]): [number, number][] {
  const runs: [number, number][] = [];
  let from: number | null = null;
  for (let sp = -450; sp <= 450; sp += 5) {
    const lit = hr7InGap(fielders, sp);
    if (lit && from === null) from = sp;
    if ((!lit || sp === 450) && from !== null) {
      runs.push([from, lit ? sp : sp - 5]);
      from = null;
    }
  }
  return runs.filter(([a, b]) => b - a >= 10);
}

/** The lit gaps on the grass (cyan, from 190 ft to just short of the wall); the gap the last ball went into brighter. */
function paintGaps7(ctx: CanvasRenderingContext2D, fielders: readonly Hr5Fielder[], hot: number | null): void {
  ctx.save();
  for (const [a, b] of hr7GapRuns(fielders)) {
    const pts: { x: number; y: number }[] = [];
    for (let sp = a; sp <= b; sp += 5) pts.push(hvPt(homerunV4XOf(sp), homerunGroundY(hr5Fence(sp) - 12)));
    for (let sp = b; sp >= a; sp -= 5) pts.push(hvPt(homerunV4XOf(sp), homerunGroundY(190)));
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    const on = hot !== null && hot >= a && hot <= b;
    ctx.fillStyle = on ? "rgba(95,224,255,0.30)" : "rgba(95,224,255,0.16)";
    ctx.fill();
    ctx.strokeStyle = on ? "rgba(95,224,255,0.7)" : "rgba(95,224,255,0.4)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}

/** The count board (top left): balls, strikes and outs as rows of dots, the bases diamond and the runs. */
function paintScorebug7(ctx: CanvasRenderingContext2D, inn: Hr5Inn): void {
  const x = 8;
  const y = 8 + hr7Crop;
  const w = 120;
  const h = 48;
  ctx.save();
  ctx.fillStyle = "rgba(6,9,18,0.82)";
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const rows: [string, number, number, string][] = [
    ["B", inn.balls, 3, "#4ADE80"],
    ["S", inn.strikes, 2, "#F5D04A"],
    ["O", inn.outs, 2, "#FF5A5A"],
  ];
  rows.forEach(([label, n, of, colour], r) => {
    const ry = y + 11 + r * 13;
    ctx.font = `800 9px ${UI}`;
    ctx.fillStyle = "rgba(243,241,236,0.7)";
    ctx.fillText(label, x + 8, ry);
    for (let i = 0; i < of; i++) {
      ctx.beginPath();
      ctx.arc(x + 22 + i * 10, ry, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = i < n ? colour : "rgba(255,255,255,0.16)";
      ctx.fill();
    }
  });
  const dx = x + 66;
  const dy = y + h / 2;
  const d = 7;
  for (const [b, ox, oy] of [
    [0, d, 0],
    [1, 0, -d],
    [2, -d, 0],
  ] as const) {
    ctx.save();
    ctx.translate(dx + ox, dy + oy + 2);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = inn.bases & (1 << b) ? "#F2C75C" : "rgba(255,255,255,0.12)";
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.fillRect(-4, -4, 8, 8);
    ctx.strokeRect(-4, -4, 8, 8);
    ctx.restore();
  }
  ctx.textAlign = "center";
  ctx.fillStyle = "#F3F1EC";
  ctx.font = `900 20px ${UI}`;
  ctx.fillText(String(inn.runs), x + 100, y + 20);
  ctx.font = `700 9px ${UI}`;
  ctx.fillStyle = "rgba(243,241,236,0.7)";
  ctx.fillText(inn.runs === 1 ? "run" : "runs", x + 100, y + 36);
  ctx.restore();
}

/** The shift radar (top right): the field as a fan, this batter's seven fielders as dots, the shift named under it. */
function paintRadar7(ctx: CanvasRenderingContext2D, fielders: readonly Hr5Fielder[], shift: number): void {
  const w = 76;
  const h = 64;
  const x = W - 8 - w;
  const y = 8 + hr7Crop;
  ctx.save();
  ctx.fillStyle = "rgba(6,9,18,0.82)";
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  const px = x + w / 2;
  const py = y + 44;
  const R = 34;
  const at = (spray: number, feet: number) => {
    const a = (spray / 10) * (Math.PI / 180);
    const k = (feet / 400) * R;
    return { x: px - Math.sin(a) * k, y: py - Math.cos(a) * k };
  };
  ctx.beginPath();
  ctx.moveTo(px, py);
  for (let sp = -450; sp <= 450; sp += 30) {
    const p = at(sp, hr5Fence(sp));
    ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
  ctx.fillStyle = "rgba(38,130,80,0.85)";
  ctx.fill();
  // The lit gaps on the radar too.
  ctx.fillStyle = "rgba(95,224,255,0.35)";
  for (const [a, b] of hr7GapRuns(fielders)) {
    ctx.beginPath();
    ctx.moveTo(at(a, 190).x, at(a, 190).y);
    for (let sp = a; sp <= b; sp += 10) ctx.lineTo(at(sp, hr5Fence(sp)).x, at(sp, hr5Fence(sp)).y);
    ctx.lineTo(at(b, 190).x, at(b, 190).y);
    ctx.closePath();
    ctx.fill();
  }
  // The infield diamond.
  ctx.fillStyle = "rgba(170,90,60,0.9)";
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(at(-450, 90).x, at(-450, 90).y);
  ctx.lineTo(at(0, 127).x, at(0, 127).y);
  ctx.lineTo(at(450, 90).x, at(450, 90).y);
  ctx.closePath();
  ctx.fill();
  for (const f of fielders) {
    const p = at(f.spray, f.feet);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2);
    ctx.fillStyle = "#F3F1EC";
    ctx.fill();
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 9px ${UI}`;
  ctx.fillStyle = HR7_CYAN;
  ctx.fillText(HR7_SHIFT_NAMES[shift] ?? "Straight up", px, y + h - 8);
  ctx.restore();
}

/** A small dark chip with a label (the level's reading aids: Same tunnel, Low arm slot, Climbs the wall), kept on the world. */
function chip7(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, colour = "#F3F1EC"): void {
  ctx.save();
  ctx.font = `800 11px ${UI}`;
  const w = ctx.measureText(text).width + 18;
  const h = 20;
  const left = Math.max(6, Math.min(W - 6 - w, x - w / 2));
  ctx.fillStyle = "rgba(6,9,18,0.85)";
  ctx.strokeStyle = "rgba(255,255,255,0.2)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(left, y - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = colour;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, left + w / 2, y + 1);
  ctx.restore();
}

/** The pitch lens (Easy and Normal): the ball close up, its seams turning as the kind spins, and the read named under it. */
function paintLens7(ctx: CanvasRenderingContext2D, kind: number, k: number, viewH: number, tick: number): void {
  const r = 26;
  const cx = W - 14 - r;
  const cy = viewH - 74;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, k));
  ctx.beginPath();
  ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(6,9,18,0.85)";
  ctx.fill();
  ctx.strokeStyle = "rgba(242,199,92,0.9)";
  ctx.lineWidth = 2;
  ctx.stroke();
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 2, cx, cy, r);
  g.addColorStop(0, "#FFFFFF");
  g.addColorStop(1, "#C9CCD6");
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  // The seams: two arcs turning about the spin's axis (backspin up, topspin down, the slider's tilted, the changeup slow).
  const rate = kind === 3 ? 0.05 : kind === 5 ? 0.22 : 0.16;
  const tilt = kind === 4 ? Math.PI / 4 : kind === 5 ? Math.PI / 2 : 0;
  const dir = kind === 1 ? 1 : -1;
  const phase = (tick * rate * dir) % (Math.PI * 2);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  ctx.strokeStyle = "#D23B3B";
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    const off = Math.sin(phase + (side > 0 ? Math.PI : 0)) * r * 0.55;
    ctx.beginPath();
    ctx.ellipse(off, 0, r * 0.32, r * 0.9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (kind === 1 || kind === 4) {
    // The red dot of the spin axis (topspin, the slider's tilted dot).
    ctx.fillStyle = "#D23B3B";
    ctx.beginPath();
    ctx.arc(0, kind === 1 ? r * 0.45 : 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
  // The read, under the lens: "Read" in gold, the kind and its spin.
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, k));
  const name = `${HR7_PITCH_NAMES[kind] ?? "Fastball"}, ${HR7_PITCH_SPIN[kind] ?? ""}`;
  ctx.font = `800 11px ${UI}`;
  const nw = ctx.measureText(name).width;
  ctx.font = `800 11px ${UI}`;
  const rw = ctx.measureText("Read ").width;
  const w = nw + rw + 18;
  const left = W - 8 - w;
  const y = viewH - 28;
  ctx.fillStyle = "rgba(6,9,18,0.85)";
  ctx.beginPath();
  ctx.roundRect(left, y - 10, w, 20, 10);
  ctx.fill();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = "#F2C75C";
  ctx.fillText("Read", left + 9, y + 1);
  ctx.fillStyle = "#F3F1EC";
  ctx.fillText(name, left + 9 + rw, y + 1);
  ctx.restore();
}

/** The coach before the first pitch: what to do, in one card. */
function paintCoach7(ctx: CanvasRenderingContext2D, viewH: number, k: number): void {
  const w = 300;
  const h = 76;
  const x = (W - w) / 2;
  const y = hr7Crop + (viewH - hr7Crop) * 0.36;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, k));
  ctx.fillStyle = "rgba(6,9,18,0.88)";
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#F3F1EC";
  ctx.font = `900 15px ${UI}`;
  ctx.fillText("Swing or take", W / 2, y + 18);
  ctx.font = `600 12px ${UI}`;
  ctx.fillStyle = "rgba(243,241,236,0.85)";
  ctx.fillText("Swipe the pad as the ball arrives. Swipe towards", W / 2, y + 39);
  ctx.fillText("a lit gap to place it. Leave a ball outside the zone.", W / 2, y + 56);
  ctx.restore();
}

const NUM7 = ["no", "one", "two", "three", "four"];
/** The finish's word, line and edge. */
function paintFinishWord7(ctx: CanvasRenderingContext2D, word: string, line: string, win: boolean, viewH: number, a: number): void {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const y = hr7Crop + (viewH - hr7Crop) * 0.42;
  ctx.font = `italic 900 40px ${UI}`;
  ctx.lineWidth = 7;
  ctx.strokeStyle = "rgba(4,6,12,0.85)";
  ctx.strokeText(word, W / 2, y);
  ctx.fillStyle = win ? "#F2C75C" : "#FF8A96";
  ctx.fillText(word, W / 2, y);
  ctx.font = `800 14px ${UI}`;
  ctx.lineWidth = 4;
  ctx.strokeText(line, W / 2, y + 30);
  ctx.fillStyle = "#F3F1EC";
  ctx.fillText(line, W / 2, y + 30);
  ctx.strokeStyle = win ? "#F2C75C" : "#E5484D";
  ctx.lineWidth = 3;
  ctx.globalAlpha = 1;
  ctx.strokeRect(1.5, hr7Crop + 1.5, W - 3, viewH - hr7Crop - 3);
  ctx.restore();
}
/** The finish (the innings over): its big word and line, gold for a win (the last pitch a hit), red for a loss. */
function paintFinish7(ctx: CanvasRenderingContext2D, inn: Hr5Inn, viewH: number, k: number, tick: number): void {
  const last = inn.hits[inn.hits.length - 1];
  // A win: the innings survived to the clock (fewer than three out), or its last pitch was a hit; a loss: three out.
  const hitLast = !!last && last.out >= HR5_SINGLE && last.out <= HR5_HOMER;
  const win = hitLast || inn.outs < (HR_LEVEL_SETTINGS[inn.level].outs ?? 3);
  const a = Math.max(0, Math.min(1, k / 8));
  ctx.save();
  if (!win) {
    ctx.fillStyle = `rgba(40,4,10,${(0.38 * a).toFixed(3)})`;
    ctx.fillRect(0, hr7Crop, W, viewH - hr7Crop);
  } else if (inn.hits.some((h) => h.out === HR5_HOMER) && !reducedMotion() && !hr7Layer.overlay) {
    // Fireworks over the stands (the 3D view draws its own): bursts on a fixed rhythm (display only).
    for (let b = 0; b < 3; b++) {
      const t = (k + b * 23) % 70;
      const bx = 90 + b * 105;
      const by = hr7Crop + 70 + (b % 2) * 30;
      const rr = 6 + t * 0.7;
      ctx.globalAlpha = Math.max(0, 1 - t / 70);
      ctx.fillStyle = b === 1 ? "#5FE0FF" : b === 2 ? "#F2C75C" : "#FF7AB8";
      for (let s = 0; s < 14; s++) {
        const an = (s / 14) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(bx + Math.cos(an) * rr, by + Math.sin(an) * rr + t * 0.12, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
  const homers = inn.hits.filter((h) => h.out === HR5_HOMER).length;
  let word = `${inn.runs} run${inn.runs === 1 ? "" : "s"}!`;
  let line = `${homers} home run${homers === 1 ? "" : "s"}, ${inn.gaps ?? 0} gap hit${inn.gaps === 1 ? "" : "s"}, the clock beaten`;
  // homerunRev 8: runs, hits and walks are the whole score; both full ends the innings.
  if (HR_LEVEL_SETTINGS[inn.level].v8) {
    line = `${inn.onBase ?? 0} hit${inn.onBase === 1 ? " or walk" : "s and walks"}, the clock beaten`;
    if (inn.runs >= HR8_RUNS_FULL && (inn.onBase ?? 0) >= HR8_ON_BASE_FULL) {
      ctx.restore();
      paintFinishWord7(ctx, "Full innings!", `${inn.runs} runs on ${inn.onBase} hits and walks`, true, viewH, a);
      return;
    }
  }
  if (last) {
    const runs = last.runs;
    const runsIn = runs ? `${NUM7[runs] ?? runs} run${runs === 1 ? "" : "s"} in` : "nobody home";
    const side = last.spray > 60 ? "left" : last.spray < -60 ? "right" : "centre";
    const before = hr5BasesBefore(inn, inn.hits.length - 1);
    const on = before === 7 ? "Bases loaded" : before === 0 ? "Bases empty" : "Runners on";
    if (last.out === HR5_HOMER) {
      word = "Home run!";
      line = `${last.feet} ft to ${side}, ${runsIn}`;
    } else if (hitLast) {
      word = last.out === HR5_TRIPLE ? "Triple!" : last.out === HR5_DOUBLE ? "Double!" : "Base hit!";
      line = `${last.gap ? "Into the gap, " : ""}${runsIn}`;
    } else if (!win && last.out === HR5_STRIKE_CALLED || last.out === HR5_WHIFF || last.out === HR5_OUT_CAUGHT || last.out === HR5_CHOICE) {
      word = last.out === HR5_STRIKE_CALLED || last.out === HR5_WHIFF ? "Strike three" : last.out === HR5_CHOICE ? "Forced out" : "Caught";
      const how = last.out === HR5_STRIKE_CALLED ? "caught looking" : last.out === HR5_WHIFF ? "struck out swinging" : "the last out";
      line = inn.outs >= 3 ? `${on}, ${how}. Three out.` : `${on}, ${how}.`;
    }
  }
  ctx.restore();
  paintFinishWord7(ctx, word, line, win, viewH, a);
  void tick;
}

function drawInnings(ctx: CanvasRenderingContext2D, state: HomerunState, viewH: number): void {
  const inn = state.inn!;
  const plan = homerunInningsPlan(state.seed, inn.level);
  // homerunRev 7 (comebacks build 2): the grown ball, a shift per batter with its lit gaps, the reading aids by level.
  const L7 = HR_LEVEL_SETTINGS[inn.level];
  const v7 = L7.v7 === true;
  const still = reducedMotion();
  // The 3D view's overlay pass draws only the 2D layer (hr7Layer): the park, players, zone and balls are the 3D view's.
  const world = !(v7 && hr7Layer.overlay);
  if (world)
    deviceLayer(ctx, `homerun-park5:${viewH}`, (c) => {
      paintWarpedPark(c, null, { ...WORLD_EXTENT, y1: viewH + 8 });
      const on = hvOn;
      hvOn = true;
      try {
        paintTurf(c);
      } finally {
        hvOn = on;
      }
    });
  const last = inn.hits[inn.hits.length - 1];
  const since = last ? state.tick - last.at : 1e9;
  const over = inn.endAt > 0;
  const idx = Math.min(inn.i, HR5_PLAN_PITCHES - 1);
  const cur = !over ? plan.pitches[inn.i] : undefined;

  // Fielders: last pitch's places while its ball is out, then they shift to this pitch's places.
  const now = plan.fielders[v7 ? (inn.b ?? idx) : idx]!;
  const before = last ? plan.fielders[v7 ? (last.fb ?? last.i) : last.i]! : now;
  const walk = !last ? 1 : Math.max(0, Math.min(1, (since - 70) / 50));
  const shown = now.map((f, i) => {
    const b = before[i]!;
    return { ...f, spray: b.spray + (f.spray - b.spray) * walk, feet: b.feet + (f.feet - b.feet) * walk } as HomerunFielder;
  });
  const order = shown.map((f, i) => ({ f, i })).sort((a, b) => b.f.feet - a.f.feet);
  if (!over && world) {
    if (v7) paintGaps7(ctx, walk >= 1 ? now : before, last && last.gap && since < 150 ? last.spray : null);
    else for (const { f } of order) paintCatchArea(ctx, f, 0.8);
  }
  const catcher = last && (last.out === HR5_OUT_CAUGHT || last.out === HR5_CHOICE) && since < 120 ? last.c : -1;
  for (const { f, i } of world ? order : []) {
    let at = fielderAt(f);
    if (i === catcher && last && last.out === HR5_OUT_CAUGHT) {
      const land = v5Landing(last);
      const u = Math.min(1, since / (40 + last.feet / 9));
      at = { ...at, x: at.x + (land.x - at.x) * u, y: at.y + (land.y - at.y) * u };
    }
    hvAt(ctx, at.x, at.y, () => paintFielder(ctx, at.x, at.y, at.s, i === catcher && since > 30 ? 1 : 0));
  }

  // The bags and the runners: on a decided hit they run from where they were to where it sent them (a slide into the bag).
  const runT = last ? Math.min(1, since / 70) : 1;
  const prevBases = last ? hr5BasesBefore(inn, inn.hits.length - 1) : 0;
  if (world) paintBags(ctx, runT >= 1 ? inn.bases : prevBases);
  if (!world) {
    // The 3D view draws the runners.
  } else if (last && runT < 1 && !over) {
    for (const m of hr5Moves(prevBases, last)) {
      const s = m.from + (m.to - m.from) * (1 - (1 - runT) * (1 - runT));
      const p = basePathAt(s);
      const slide = m.to > m.from && runT > 0.82 && m.to < 4 ? (runT - 0.82) / 0.18 : 0;
      if (m.to >= 4 && runT > 0.95) continue;
      paintRunner(ctx, p.x, p.y, p.k, state.tick * 0.6, still ? 0 : slide, m.out && runT > 0.6);
    }
  } else {
    for (let b = 0; b < 3; b++) if (inn.bases & (1 << b)) {
      const p = basePathAt(b + 1);
      paintRunner(ctx, p.x - 4, p.y, p.k, 0, 0, false);
    }
  }

  // The pitcher: wind-up and delivery, with the pitch's tell (arm slot and glove colour) in the last 0.4 s.
  if (cur) {
    const rel = inn.release;
    const since0 = state.tick - (rel - HOMERUN_WINDUP_TICKS);
    const phase = since0 < 0 ? 0 : state.tick < rel ? since0 / HOMERUN_WINDUP_TICKS : Math.min(2, 1 + (state.tick - rel) / 40);
    const t0 = rel - HOMERUN_TELL_TICKS;
    const tellK = state.tick < t0 ? 0 : state.tick < t0 + 4 ? (state.tick - t0) / 4 : state.tick <= rel ? 1 : Math.max(0, 1 - (state.tick - rel) / 8);
    if (world) hvAt(ctx, PITCHER_FEET.x, PITCHER_FEET.y, () => paintPitcher(ctx, PITCHER_FEET.x, PITCHER_FEET.y, PITCHER_H, phase, tellK > 0 ? { kind: cur.kind, k: tellK } : undefined));
    // Easy shows the grip bubble too (a reading aid); every level shows the arm slot and glove.
    if ((inn.level === "easy" || inn.level === "easy6") && tellK > 0) paintTellBubble(ctx, cur.kind, tellK);
  } else if (world) hvAt(ctx, PITCHER_FEET.x, PITCHER_FEET.y, () => paintPitcher(ctx, PITCHER_FEET.x, PITCHER_FEET.y, PITCHER_H, 2));

  // The strike zone: a clear frame (the call is about it), brighter while a pitch comes in.
  const live = cur && state.tick >= inn.release - 12;
  ctx.save();
  if (!world) ctx.globalAlpha = 0;
  hvNear(ctx);
  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = live ? "rgba(255,255,255,0.55)" : "rgba(255,255,255,0.3)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(HOMERUN_ZONE_X0 + 0.5, HOMERUN_ZONE_Y0 + 0.5, HOMERUN_ZONE_X1 - HOMERUN_ZONE_X0, HOMERUN_ZONE_Y1 - HOMERUN_ZONE_Y0);
  ctx.restore();

  // The batter (Captain Joulz's kit) and his swing.
  const swingOf = (): { st: number; a: number; b: number; px: number } | null => {
    if (inn.st >= 0 && cur) return { st: inn.st, a: cur.plateY, b: Math.round((inn.aim * 16) / 9), px: cur.plateX };
    if (last && last.st >= 0 && state.tick - last.st < 90) {
      const p = plan.pitches[last.i]!;
      return { st: last.st, a: p.plateY, b: Math.round((last.aim * 16) / 9), px: p.plateX };
    }
    return null;
  };
  const sw = swingOf();
  // The 3D view draws its own batter (its overlay pass skips the 2D one: his bat and gloves set their own alpha).
  if (world) {
    KIT = CAPTAIN_KIT;
    try {
      ctx.save();
      hvNear(ctx);
      if (sw) {
        const k = state.tick - sw.st;
        // The bat trail: three frames behind the bat through the swing.
        const blur = !still && k > 0 && k <= HOMERUN_SWING_TICKS + 3 ? [swingPose(k - 1, sw.a, sw.b, sw.px), swingPose(k - 0.66, sw.a, sw.b, sw.px), swingPose(k - 0.33, sw.a, sw.b, sw.px)] : [];
        paintBatter(ctx, swingPose(k, sw.a, sw.b, sw.px), blur);
      } else paintBatter(ctx, STANCE);
      ctx.restore();
    } finally {
      KIT = PLAIN_KIT;
    }
  }

  // The live swipe's aim (while the finger drags): a faint line out to where it would go.
  if (homerunV5Ui.aim !== null && cur && !still && world) {
    const a = homerunV5Ui.aim;
    const fair = Math.abs(a) <= 450;
    const far = hvPt(homerunV4XOf(a), homerunGroundY(260));
    const home = hvPt(CX, homerunGroundY(30));
    ctx.save();
    ctx.strokeStyle = fair ? "rgba(255,255,255,0.4)" : "rgba(255,106,92,0.5)";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(home.x, home.y);
    ctx.lineTo(far.x, far.y);
    ctx.stroke();
    ctx.restore();
  }

  // The pitch coming in.
  if (cur && world) {
    const p = v5Pitch(cur, inn.release);
    const raw = homerunBallAt(p, state.tick, HOMERUN_REV_4);
    if (raw) {
      const b = { ...raw, ...hvPt(raw.x, raw.y) };
      const r = (v7 ? hr7PitchR(b.u) : pitchR(b.u)) * hvItemK(raw.y);
      const rawPrev = homerunBallAt(p, Math.max(p.release, state.tick - 2), HOMERUN_REV_4);
      if (v7 && !still) {
        // homerunRev 7: a short wake in the pitch's own colour (an effect behind the ball), over its last 8 ticks.
        const rgb = HR7_WAKE[cur.kind] ?? HR7_WAKE[0]!;
        ctx.save();
        ctx.lineCap = "round";
        for (let j = 8; j >= 1; j--) {
          const a0 = homerunBallAt(p, Math.max(p.release, state.tick - j), HOMERUN_REV_4);
          const a1 = homerunBallAt(p, Math.max(p.release, state.tick - j + 1), HOMERUN_REV_4);
          if (!a0 || !a1) continue;
          const q0 = hvPt(a0.x, a0.y);
          const q1 = hvPt(a1.x, a1.y);
          ctx.strokeStyle = `rgba(${rgb},${(0.5 * (1 - j / 9)).toFixed(3)})`;
          ctx.lineWidth = Math.max(1, hr7PitchR(a1.u) * hvItemK(a1.y) * 1.2);
          ctx.beginPath();
          ctx.moveTo(q0.x, q0.y);
          ctx.lineTo(q1.x, q1.y);
          ctx.stroke();
        }
        ctx.restore();
        // Easy: a timing ring that closes on the ball as it reaches the plate.
        if (L7.ring && b.u > 0.15) {
          ctx.save();
          ctx.strokeStyle = `rgba(255,255,255,${(0.35 + 0.5 * b.u).toFixed(3)})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(b.x, b.y, r + 4 + 22 * (1 - b.u), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      } else if (rawPrev && b.u > 0.3 && !still) {
        const prev = hvPt(rawPrev.x, rawPrev.y);
        ctx.save();
        ctx.strokeStyle = "rgba(255,255,255,0.18)";
        ctx.lineWidth = r * 1.4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.restore();
      }
      paintBall5(ctx, b.x, b.y, r, state.tick * 0.9);
    }
  }

  // The last decided pitch: the batted ball and its flight trail to where it lands; the contact flash sized by timing.
  if (last && !over) {
    const p = plan.pitches[last.i]!;
    const from = hvPt(p.plateX, p.plateY);
    const swung = last.st >= 0 && last.out !== HR5_WHIFF;
    if (!world) {
      // The 3D view draws the batted ball, its trail and the contact flash.
    } else if (swung) {
      if (since < 7 && !still) {
        const big = 14 + 34 * (last.q / 1000);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(from.x, from.y, 0, from.x, from.y, big);
        g.addColorStop(0, `rgba(255,255,255,${(0.85 - since * 0.11).toFixed(3)})`);
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(from.x - big, from.y - big, big * 2, big * 2);
        ctx.restore();
      }
      const f = v5Flight(last, from, since);
      // The trail: the whole arc so far, fading toward the plate.
      ctx.save();
      ctx.lineCap = "round";
      const steps = 18;
      for (let i = 1; i <= steps; i++) {
        const a = v5Flight(last, from, (since * (i - 1)) / steps);
        const b = v5Flight(last, from, (since * i) / steps);
        const pa = hvPt(a.x, a.y);
        const pb = hvPt(b.x, b.y);
        ctx.strokeStyle = `rgba(255,236,190,${(0.08 + 0.45 * (i / steps)) * (since < 150 ? 1 : 0)})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      }
      ctx.restore();
      if (f.u < 1) {
        const q = hvPt(f.x, f.y);
        paintBall5(ctx, q.x, q.y, f.r * hvItemK(f.y), since * 0.6);
      } else if (since < 150 && last.out !== HR5_OUT_CAUGHT) {
        // The landing spot: a small ring on the grass (or in the seats).
        const l = v5Landing(last);
        const q = hvPt(l.x, l.y);
        ctx.save();
        ctx.strokeStyle = last.out === HR5_HOMER ? "rgba(242,199,92,0.95)" : "rgba(255,255,255,0.8)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(q.x, q.y, 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    } else if (since < 20 && world) {
      const u = since / 20;
      ctx.save();
      hvNear(ctx);
      paintBall5(ctx, p.plateX + p.breakX * 0.3 * u, p.plateY + 140 * u + 60 * u * u, (v7 ? hr7PitchR(1) : pitchR(1)) * (1 + 0.8 * u), state.tick * 0.9);
      ctx.restore();
    }
    // The call: one banner under the field, the timing pill on its right.
    if (since < 110 && v7) {
      // homerunRev 7: the call as chips (the gallery's): the outcome, gold for a hit, and "Perfect contact" off a perfect swing.
      const c = v5Call(inn, last);
      const word = (last.gap && last.out >= HR5_SINGLE && last.out <= HR5_TRIPLE ? `Gap hit, ${c.big}` : c.big).toLowerCase();
      const text = word.charAt(0).toUpperCase() + word.slice(1);
      ctx.save();
      ctx.globalAlpha = since < 90 ? 1 : Math.max(0, (110 - since) / 20);
      chip7(ctx, W / 2, 300, text, c.gold ? "#F2C75C" : c.ump ? "#FF8A6B" : "#F3F1EC");
      if (last.perfect && last.st >= 0) chip7(ctx, W / 2, 326, "Perfect contact", HR7_CYAN);
      // homerunRev 9: what the swipe did, so the hit has its cause: how hard it was, and how far off the ball.
      if (last.sp !== undefined && last.st >= 0) {
        const swing = last.sp >= 667 ? "Full swing" : last.sp <= 333 ? "Smooth swing" : "Firm swing";
        chip7(ctx, W / 2, last.perfect ? 352 : 326, last.perfect ? swing : `${swing}, ${Math.round((Math.abs(last.dt) * 1000) / 60)} ms ${last.dt < 0 ? "early" : "late"}`, "#F3F1EC");
      }
      ctx.restore();
    } else if (since < 110) {
      const c = v5Call(inn, last);
      const alpha = since < 90 ? Math.min(1, since / 4 + 0.3) : (110 - since) / 20;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `900 ${c.ump ? 34 : 30}px ${UI}`;
      ctx.lineWidth = 6;
      ctx.strokeStyle = "rgba(4,6,12,0.85)";
      ctx.strokeText(c.big, W / 2, 300);
      ctx.fillStyle = c.gold ? "#F2C75C" : c.ump ? "#FF8A6B" : "#F3F1EC";
      ctx.fillText(c.big, W / 2, 300);
      if (c.small) {
        ctx.font = `800 14px ${UI}`;
        ctx.lineWidth = 4;
        ctx.strokeText(c.small, W / 2, 330);
        ctx.fillStyle = "#F3F1EC";
        ctx.fillText(c.small, W / 2, 330);
      }
      if (last.st >= 0) {
        const L = HR_LEVEL_SETTINGS[inn.level];
        const off = Math.abs(last.dt);
        const label = last.perfect ? "PERFECT" : off <= L.perfect ? "ON TIME" : `${last.dt < 0 ? "EARLY" : "LATE"} · ${Math.round((off * 1000) / 60)} MS`;
        pill(ctx, W / 2, 348, label, { gold: last.perfect, align: "center" });
      }
      ctx.restore();
    }
  }

  // HUD: the scorebug, the swing chip and the perfect streak, the pitch type name once it is in the air.
  if (v7) {
    // The count board and the shift radar; the swing choice is the footer's switch.
    paintScorebug7(ctx, inn);
    paintRadar7(ctx, walk >= 1 ? now : before, plan.shift?.[walk >= 1 ? (inn.b ?? 0) : (last?.fb ?? inn.b ?? 0)] ?? 0);
    // homerunRev 8: the hits and walks that score, in place of the perfect streak that no longer does.
    if (L7.v8) pill(ctx, 8, 62 + hr7Crop, `HITS AND WALKS ${Math.min(HR8_ON_BASE_FULL, inn.onBase ?? 0)}/${HR8_ON_BASE_FULL}`, { gold: (inn.onBase ?? 0) >= HR8_ON_BASE_FULL, size: 12, h: 22 });
    else if (inn.streak > 0) pill(ctx, 8, 62 + hr7Crop, `PERFECT ×${inn.streak}`, { gold: inn.streak >= 3, size: 12, h: 22 });
  } else {
    paintScorebug(ctx, inn);
    const locked = cur && state.tick >= inn.release;
    const m = locked ? inn.pmode : inn.mode;
    pill(ctx, W - 8, 8, m === HR5_MODE_POWER ? "POWER" : "CONTACT", { gold: m === HR5_MODE_POWER, align: "right" });
    if (inn.streak > 0) pill(ctx, 8, 60, `PERFECT ×${inn.streak}`, { gold: inn.streak >= 3, size: 12, h: 22 });
  }
  // The radar board reads out the last pitch once it is decided.
  if (last && !v7) paintRadarReading(ctx, v5Pitch(plan.pitches[last.i]!, last.rel), since);
  if (v7) {
    if (cur && !over) {
      const inAir = state.tick >= inn.release && state.tick < inn.release + cur.flight;
      // The level's reading aids: the lens (Easy, Normal), a tunnelled pitch, the low arm slot, the climbing centre fielder.
      if (L7.lens && state.tick >= inn.release - 4 && state.tick < inn.release + cur.flight + 30) paintLens7(ctx, cur.kind, Math.min((state.tick - inn.release + 4) / 6, (inn.release + cur.flight + 30 - state.tick) / 10), viewH, state.tick);
      if (inAir && (cur.tunnel ?? -1) >= 0) {
        const mid = homerunBallAt(v5Pitch(cur, inn.release), inn.release + cur.flight * 0.55, HOMERUN_REV_4);
        if (mid) {
          const q =
            !world && hr7Layer.project
              ? hr7Layer.project(...hr7PitchFeet(mid.x, mid.y, mid.u))
              : hvPt(mid.x, mid.y);
          chip7(ctx, q.x - 60, q.y, "Same tunnel");
        }
      }
      if (cur.slot && state.tick >= inn.release - HOMERUN_WINDUP_TICKS && state.tick < inn.release + cur.flight) {
        if (!world && hr7Layer.project) {
          const pf = hr7Layer.project(0, 7.6, 60.5);
          chip7(ctx, pf.x - 40, pf.y - 14, "Low arm slot");
        } else {
          const pf = hvPt(PITCHER_FEET.x, PITCHER_FEET.y);
          chip7(ctx, pf.x - 40, pf.y - PITCHER_H * HV_NEAR_K - 26, "Low arm slot");
        }
      }
      if (L7.climb) {
        const cf = now[1]!;
        const a = ((cf.spray / 10) * Math.PI) / 180;
        const fence = hr5Fence(cf.spray);
        const wall =
          !world && hr7Layer.project
            ? hr7Layer.project(-Math.sin(a) * fence, 0, Math.cos(a) * fence)
            : hvPt(homerunV4XOf(cf.spray), homerunGroundY(fence));
        chip7(ctx, wall.x + 60, wall.y + 16, "Climbs the wall", "#F2C75C");
      }
    }
    if (!over && inn.hits.length === 0 && state.tick < inn.release - HR5_COACH_LEAD) paintCoach7(ctx, viewH, Math.min(1, state.tick / 8, (inn.release - HR5_COACH_LEAD - state.tick) / 8));
  } else if (cur && state.tick >= inn.release && state.tick < inn.release + cur.flight) {
    const name = cur.kind === 0 ? "FASTBALL" : cur.kind === PITCH_CURVE ? "CURVEBALL" : "CHANGEUP";
    pill(ctx, W / 2, 64, `${name} · ${cur.mph} MPH`, { align: "center", size: 12, h: 22 });
  }
  if (over) {
    // homerunRev 9's round end is its finish and box (src/lib/roundEnd): no words over the 3D view.
    if (v7 && !L7.v9) paintFinish7(ctx, inn, viewH, state.tick - inn.endAt, state.tick);
    else paintInningsSummary(ctx, inn, state.tick - inn.endAt);
  }
}
