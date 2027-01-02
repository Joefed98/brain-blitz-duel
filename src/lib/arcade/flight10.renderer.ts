/**
 * Flightpath's comeback art (bullRev 10; display only, the sim is flight10.ts): the signed gallery's golden-hour meadow
 * range seen over the archer's shoulder (docs/mockups/retired-return-dec-2026/bullseye/ on draft PR 754, round 2), drawn
 * through the one camera in flightLayout.ts.
 *
 * Two layers, so the 3D view and this 2D fallback draw the same game:
 *  - `drawFlightWorld`: the range itself (the warm sky, the far hills and the richer far tree line the sign-off asked
 *    for, the meadow's mown stripes, the lit timber deck with its brass edges and gold shooting line, the lane bollards
 *    and their pools of light, the festoon of bulbs, the flags and the windsock, the hoop on its pole, the straw boss on
 *    its A-frame with the World Archery face and the arrows in it, the arrow in flight with its gold trace, the bow).
 *  - `drawFlightOverlay`: everything over the world in both modes (the pills, the sight and its sway, the breath's
 *    spotlight and cyan ring with its countdown, the tags, the coach, the in-world finishes with the gold win edge or the
 *    red loss edge) and the controls bar (the quiver, the draw and breath meters, a hint).
 *
 * The face is drawn at the boss's sim position with the sim's ring widths, the hoop at its centre and radius, every
 * arrow's tip on its sim point (in flight and in the face) (CLAUDE.md rule 3).
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import {
  FP_ARROWS, FP_BOSS_HALF, FP_CH, FP_D, FP_DONE, FP_DRAW, FP_DRAW_MAX, FP_FACE_R, FP_FLY, FP_FULL, FP_HOOP_R, FP_HOOP_Z, BULLSEYE_REV_COMEBACK, BULLSEYE_REV_SETS,
  FP_PER_END, FP_READY, FP_RING, FP_SHOW, FP_X_R, flightGame, fpBossAt, fpFlightPoint, fpGustAt, fpHoopTick, fpLevelName, fpPreview,
  fpSets, fpSettings, fpSight, fpTotals, type FpArrow, type FpLevel, type FpState,
} from "./flight10";
import { fpCamera, fpPx, fpScene, fpScreen, FP_EYE_AT } from "./flightLayout";
import { drawFlightLook, drawFlightLookReveal } from "./flightLook.renderer";
import type { CameraMatrices, Vec3 } from "@/lib/three/projection";

const FONT = "'Archivo', system-ui, sans-serif";
export const FP_GOLD = "#F6C445";
const CYAN = "#3fe8ff";
const LOSS_RED = "#e2364a";
const ORANGE = "#ff8a3d";
const P = 256;

/** The controls bar under the world (the gallery's: 104 px on a tall phone, 92 on a short one). */
export function fpBarHeight(h: number): number {
  return h >= 700 ? 104 : 92;
}

/** The view state the stage shares with the renderer. */
export interface FpView {
  level: FpLevel;
  size: { width: number; height: number; foot?: number };
  /** How much of the canvas's foot lies under the phone's home bar (px; SceneFoot). */
  foot?: number;
  /** The state last drawn (the stage reads the phase from it). */
  last: FpState | null;
  /** The finger while it holds the bow (canvas px): where it went down and where it is. */
  finger: { from: { x: number; y: number }; to: { x: number; y: number } } | null;
}

export function fpNewView(level: FpLevel = "normal"): FpView {
  return { level, size: { width: 390, height: 792 }, last: null, finger: null };
}

/** The world camera for a canvas of `size` (the bar taken off the bottom). */
export function fpWorldCamera(size: { width: number; height: number }): CameraMatrices {
  return fpCamera(size.width, size.height - fpBarHeight(size.height));
}

const pt = (cam: CameraMatrices, p: Vec3) => fpScreen(cam, p);

/** The arrow plan in play (the last one once all twelve are shot). */
function planNow(s: FpState) {
  return s.setup.arrows[Math.min(s.arrowIndex, FP_ARROWS - 1)]!;
}

/** The horizon's screen y. */
export function fpHorizon(cam: CameraMatrices): number {
  return pt(cam, fpScene(0, 200000, FP_EYE_AT[1])).y;
}

/** bullRev 11: a finished set's recap: its rings out of 30, its X count, its grouping. */
export function fpSetLine(s: FpState, set: number): string {
  const r = fpSets(s)[set];
  if (!r) return "";
  const on = r.arrows.filter((a) => a.ring > 0).length;
  return `Set ${set + 1}: ${r.rings} of 30, ${r.xs} X${r.xs === 1 ? "" : "s"}, ${r.group !== null ? `${r.group} cm group` : `${on} of ${FP_PER_END} on the face`}`;
}

/** The finish (null while the round runs). */
function finishWords(s: FpState): { big: string; small: string; win: boolean } | null {
  if (!s.ended) return null;
  const t = fpTotals(s);
  const last = s.arrows.at(-1);
  if (s.rev >= BULLSEYE_REV_SETS) {
    // The run's rings and inner tens, then the last set's recap.
    const sum = `${t.total} of ${FP_ARROWS * 10}, ${t.xs} X${t.xs === 1 ? "" : "s"}`;
    if (s.ended === 2) return { big: "Out of time", small: `${sum}. ${FP_ARROWS - s.arrows.length} arrow${FP_ARROWS - s.arrows.length === 1 ? "" : "s"} not shot`, win: false };
    const big = !last || last.ring === 0 ? "Off the boss" : last.x10 ? "Dead centre!" : last.ring >= 9 ? "In the gold!" : "Short of the gold";
    return { big, small: `${sum}. ${fpSetLine(s, 3)}`, win: Boolean(last && last.ring >= 9) };
  }
  const hoopWord = t.hoops === 0 ? "No hoops" : `${["One", "Two", "Three", "Four", "Five", "Six", "Seven"][t.hoops - 1] ?? t.hoops} hoop${t.hoops === 1 ? "" : "s"} through`;
  const ringWord = (a: FpArrow) => (a.x10 ? "X" : String(a.ring));
  const endNo = Math.floor((s.arrows.length - 1) / FP_PER_END);
  const lastEnd = s.arrows.slice(endNo * FP_PER_END).map(ringWord).join(", ");
  if (s.ended === 1 && last && last.ring >= 9) {
    return { big: last.x10 ? "Dead centre!" : "In the gold!", small: `Last end ${lastEnd}. ${hoopWord}.`, win: true };
  }
  if (s.ended === 1 && last) {
    const big = last.ring === 0 ? (last.gust ? "Wide in the gust" : "Off the boss") : last.gust ? "Caught by the gust" : "Short of the gold";
    return { big, small: `Last end ${lastEnd}. ${hoopWord}.`, win: false };
  }
  const end = Math.min(4, Math.floor(s.arrows.length / FP_PER_END) + 1);
  const left = FP_ARROWS - s.arrows.length;
  return { big: "Out of time", small: `Out of time on end ${end}: ${left} arrow${left === 1 ? "" : "s"} still in the quiver`, win: false };
}

/** Win and loss light: 1 normal, more on a win, 0 on a loss. */
function lightOf(s: FpState): number {
  const fin = finishWords(s);
  if (!fin) return 1;
  return fin.win ? 1.4 : 0;
}

/* ================================= The world ================================= */

function drawSky(ctx: CanvasRenderingContext2D, W: number, hz: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, hz);
  g.addColorStop(0, "#c98c62");
  g.addColorStop(0.45, "#e8b27c");
  g.addColorStop(1, "#f6d29c");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, hz + 1);
  const sun = ctx.createRadialGradient(W * 0.36, hz - 10, 4, W * 0.36, hz - 10, W * 0.6);
  sun.addColorStop(0, "rgba(255,246,214,0.95)");
  sun.addColorStop(0.25, "rgba(255,226,170,0.5)");
  sun.addColorStop(1, "rgba(255,210,150,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, W, hz + 1);
}

/** A seeded-looking but fixed tree line (display only; Math.sin of fixed indices, no clock). */
function treeHeights(n: number, k: number): number {
  return 0.5 + 0.5 * Math.abs(Math.sin(n * 12.9898 + k * 78.233) * 43758.5453 % 1);
}

/** The far hills and the richer far trees (the sign-off's build fix): three layers of rounded crowns and tall poplars. */
function drawTrees(ctx: CanvasRenderingContext2D, W: number, hz: number, lit: number): void {
  // Hills.
  ctx.fillStyle = "#8f9a5e";
  ctx.beginPath();
  ctx.moveTo(0, hz);
  for (let x = 0; x <= W; x += 8) ctx.lineTo(x, hz - 30 - 14 * Math.sin(x / 70) - 8 * Math.sin(x / 23 + 1));
  ctx.lineTo(W, hz);
  ctx.closePath();
  ctx.fill();
  const layers = [
    { y: hz - 22, h: 34, r: 14, c: "#6f7d44", hi: "#8d9a58", n: 22 },
    { y: hz - 8, h: 30, r: 13, c: "#556733", hi: "#73844a", n: 18 },
    { y: hz + 4, h: 26, r: 12, c: "#3f5027", hi: "#5a6d38", n: 16 },
  ];
  layers.forEach((L, li) => {
    for (let i = 0; i < L.n; i++) {
      const x = ((i + 0.5) / L.n) * W + Math.sin(i * 3.1 + li) * 9;
      const h = L.h * treeHeights(i, li);
      const r = L.r * (0.75 + 0.5 * treeHeights(i + 9, li));
      // Trunk.
      ctx.fillStyle = "#4a3a24";
      ctx.fillRect(x - 1, L.y - 4, 2, 6);
      // Crown: three overlapping lobes, lit on the sun side.
      ctx.fillStyle = L.c;
      for (const [dx, dy, rr] of [[-r * 0.45, -h * 0.35, r * 0.8], [r * 0.45, -h * 0.4, r * 0.75], [0, -h * 0.7, r * 0.85]] as const) {
        ctx.beginPath();
        ctx.arc(x + dx, L.y + dy, rr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = L.hi;
      ctx.globalAlpha = 0.55 * Math.min(1, lit);
      ctx.beginPath();
      ctx.arc(x - r * 0.35, L.y - h * 0.75, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Tall poplars between the crowns (the gallery's cones, now with a leafy edge).
    if (li < 2) {
      for (let i = 0; i < 4; i++) {
        const x = W * (0.12 + i * 0.27) + li * 23;
        const h = (li === 0 ? 96 : 120) * (0.8 + 0.3 * treeHeights(i, 7 + li));
        const w = 11 + li * 2;
        ctx.fillStyle = li === 0 ? "#5e6c39" : "#46572c";
        ctx.beginPath();
        ctx.moveTo(x, L.y - h);
        for (let k = 0; k <= 8; k++) {
          const yy = L.y - h + (h * k) / 8;
          ctx.lineTo(x + w * (k / 8) * (0.9 + 0.2 * ((k % 2) as number)), yy);
        }
        for (let k = 8; k >= 0; k--) {
          const yy = L.y - h + (h * k) / 8;
          ctx.lineTo(x - w * (k / 8) * (0.9 + 0.2 * (((k + 1) % 2) as number)), yy);
        }
        ctx.closePath();
        ctx.fill();
      }
    }
  });
}

/** The meadow: mown stripes across the range, darker toward the camera. */
function drawMeadow(ctx: CanvasRenderingContext2D, cam: CameraMatrices, W: number, hz: number, wh: number): void {
  const g = ctx.createLinearGradient(0, hz, 0, wh);
  g.addColorStop(0, "#7d9a48");
  g.addColorStop(1, "#4f7a2c");
  ctx.fillStyle = g;
  ctx.fillRect(0, hz, W, wh - hz);
  // Stripes every 2 m.
  for (let z = 400; z < 3200; z += 200) {
    const a = pt(cam, fpScene(0, z, 0)).y;
    const b = pt(cam, fpScene(0, z + 100, 0)).y;
    if (a < hz || b > wh + 40) continue;
    ctx.fillStyle = "rgba(255,255,220,0.07)";
    ctx.fillRect(0, b, W, a - b);
  }
}

/** The deck's half-width and length (cm along the range), the bollards' places: shared with the 3D view. */
export const FP_DECK_HALF = 62;
export const FP_DECK_LEN = 1100;
export const FP_BOLLARD_X = 96;
export const FP_BOLLARD_ZS: readonly number[] = [1500, 1150, 800, 450];
export const FP_BOLLARD_H = 42;

/** The lit timber deck from the line toward the boss, its brass edges and the gold shooting line. */
function drawDeck(ctx: CanvasRenderingContext2D, cam: CameraMatrices, lamps: number): void {
  const half = FP_DECK_HALF;
  const z0 = 0;
  const z1 = FP_DECK_LEN;
  const corners = [fpScene(-half, z0, 0), fpScene(half, z0, 0), fpScene(half, z1, 0), fpScene(-half, z1, 0)].map((p) => pt(cam, p));
  const g = ctx.createLinearGradient(0, corners[2]!.y, 0, corners[0]!.y);
  g.addColorStop(0, "#6e5038");
  g.addColorStop(1, "#8a6444");
  ctx.fillStyle = g;
  ctx.beginPath();
  corners.forEach((c, i) => (i ? ctx.lineTo(c.x, c.y) : ctx.moveTo(c.x, c.y)));
  ctx.closePath();
  ctx.fill();
  // Planks running toward the boss.
  ctx.strokeStyle = "rgba(40,24,12,0.45)";
  ctx.lineWidth = 1;
  for (let x = -half + 12; x < half; x += 12) {
    const a = pt(cam, fpScene(x, z0, 0));
    const b = pt(cam, fpScene(x, z1, 0));
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (let z = 120; z < z1; z += 160) {
    for (let x = -half + ((z / 160) % 2) * 12; x < half - 12; x += 48) {
      const a = pt(cam, fpScene(x, z, 0));
      const b = pt(cam, fpScene(x + 12, z, 0));
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
  // Clear coat sheen.
  const sheen = ctx.createLinearGradient(0, corners[2]!.y, 0, corners[0]!.y);
  sheen.addColorStop(0, "rgba(255,220,160,0.18)");
  sheen.addColorStop(0.6, "rgba(255,220,160,0)");
  ctx.fillStyle = sheen;
  ctx.beginPath();
  corners.forEach((c, i) => (i ? ctx.lineTo(c.x, c.y) : ctx.moveTo(c.x, c.y)));
  ctx.closePath();
  ctx.fill();
  // Brass edges with warm strip lights.
  for (const x of [-half, half]) {
    const a = pt(cam, fpScene(x, z0, 0));
    const b = pt(cam, fpScene(x, z1, 0));
    ctx.save();
    ctx.shadowColor = `rgba(255,200,110,${0.9 * lamps})`;
    ctx.shadowBlur = 10 * lamps;
    ctx.strokeStyle = lamps > 0.2 ? "#f2c879" : "#8a6a3a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }
  // The far edge.
  ctx.strokeStyle = "#c9a160";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(corners[3]!.x, corners[3]!.y);
  ctx.lineTo(corners[2]!.x, corners[2]!.y);
  ctx.stroke();
}

/** Lane bollards with lamps down both sides of the range and their pools of light. */
function drawBollards(ctx: CanvasRenderingContext2D, cam: CameraMatrices, lamps: number, far: boolean): void {
  const zs = FP_BOLLARD_ZS;
  for (const z of far ? zs : zs.slice().reverse()) {
    for (const x of [-FP_BOLLARD_X, FP_BOLLARD_X]) {
      const base = pt(cam, fpScene(x, z, 0));
      const top = pt(cam, fpScene(x, z, FP_BOLLARD_H));
      const w = Math.max(3, fpPx(cam, fpScene(x, z, 0), 9));
      if (lamps > 0) {
        const pool = ctx.createRadialGradient(base.x, base.y, 1, base.x, base.y, w * 4);
        pool.addColorStop(0, `rgba(255,226,150,${0.45 * lamps})`);
        pool.addColorStop(1, "rgba(255,226,150,0)");
        ctx.fillStyle = pool;
        ctx.beginPath();
        ctx.ellipse(base.x, base.y, w * 4, w * 1.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#1d1a18";
      ctx.fillRect(base.x - w / 2, top.y, w, base.y - top.y);
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(base.x - w / 2, top.y, w * 0.25, base.y - top.y);
      // The lamp.
      ctx.save();
      ctx.shadowColor = `rgba(255,220,140,${lamps})`;
      ctx.shadowBlur = 12 * lamps;
      ctx.fillStyle = lamps > 0.2 ? "#fff0c2" : "#6b6150";
      ctx.fillRect(base.x - w / 2, top.y, w, Math.max(2, w * 0.35));
      ctx.restore();
    }
  }
}

/** The festoon across the range (round 2): its bulbs' range points (shared with the 3D view). */
export const FP_FESTOON_Z = 900;
export function fpFestoonBulbs(): { x: number; h: number }[] {
  const out: { x: number; h: number }[] = [];
  for (let i = 0; i <= 12; i++) {
    const x = -260 + (520 * i) / 12;
    out.push({ x, h: 250 - 46 * (1 - (x / 260) * (x / 260)) });
  }
  return out;
}

function drawFestoon(ctx: CanvasRenderingContext2D, cam: CameraMatrices, lamps: number): void {
  const bulbs = fpFestoonBulbs().map((b) => pt(cam, fpScene(b.x, FP_FESTOON_Z, b.h)));
  ctx.strokeStyle = "rgba(30,22,16,0.85)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  bulbs.forEach((b, i) => (i ? ctx.lineTo(b.x, b.y) : ctx.moveTo(b.x, b.y)));
  ctx.stroke();
  for (const b of bulbs) {
    ctx.save();
    ctx.shadowColor = `rgba(255,220,140,${lamps})`;
    ctx.shadowBlur = 10 * lamps;
    ctx.fillStyle = lamps > 0.2 ? "#fff3cc" : "#5c5446";
    ctx.beginPath();
    ctx.arc(b.x, b.y + 4, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** A flag on its pole leaning with the wind (`lean` −1…1; 0 hangs still). */
function drawFlag(ctx: CanvasRenderingContext2D, cam: CameraMatrices, x: number, z: number, lean: number, colour: string, tick: number): void {
  const base = pt(cam, fpScene(x, z, 0));
  const top = pt(cam, fpScene(x, z, 270));
  const s = fpPx(cam, fpScene(x, z, 0), 70);
  ctx.strokeStyle = "#e9e3d6";
  ctx.lineWidth = Math.max(1.2, s * 0.05);
  ctx.beginPath();
  ctx.moveTo(base.x, base.y);
  ctx.lineTo(top.x, top.y);
  ctx.stroke();
  const flap = Math.sin(tick * 0.25 + x) * 0.12 * Math.abs(lean);
  const dir = lean === 0 ? 0 : Math.sign(lean);
  const reach = s * (0.35 + 0.65 * Math.abs(lean));
  const droop = s * (1 - Math.abs(lean)) * 0.9;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(top.x, top.y);
  if (dir === 0) {
    ctx.lineTo(top.x + s * 0.12, top.y + droop);
    ctx.lineTo(top.x, top.y + droop * 0.95);
  } else {
    ctx.lineTo(top.x + dir * reach, top.y + s * (0.18 + flap) + droop * 0.4);
    ctx.lineTo(top.x, top.y + s * 0.4);
  }
  ctx.closePath();
  ctx.fill();
}

/** The windsock by the line: a striped cone that fills and points downwind. */
function drawWindsock(ctx: CanvasRenderingContext2D, cam: CameraMatrices, x: number, z: number, lean: number): void {
  const base = pt(cam, fpScene(x, z, 0));
  const top = pt(cam, fpScene(x, z, 220));
  const s = fpPx(cam, fpScene(x, z, 0), 60);
  ctx.strokeStyle = "#e9e3d6";
  ctx.lineWidth = Math.max(1.4, s * 0.05);
  ctx.beginPath();
  ctx.moveTo(base.x, base.y);
  ctx.lineTo(top.x, top.y);
  ctx.stroke();
  const dir = lean === 0 ? 1 : Math.sign(lean);
  const len = s * (0.5 + 0.7 * Math.abs(lean));
  const hang = (1 - Math.abs(lean)) * s * 0.9;
  for (let k = 0; k < 4; k++) {
    const a = k / 4;
    const b = (k + 1) / 4;
    ctx.fillStyle = k % 2 ? "#f4f1ea" : ORANGE;
    ctx.beginPath();
    ctx.moveTo(top.x + dir * len * a, top.y + hang * a - s * 0.13 * (1 - a * 0.5));
    ctx.lineTo(top.x + dir * len * b, top.y + hang * b - s * 0.13 * (1 - b * 0.5));
    ctx.lineTo(top.x + dir * len * b, top.y + hang * b + s * 0.13 * (1 - b * 0.5));
    ctx.lineTo(top.x + dir * len * a, top.y + hang * a + s * 0.13 * (1 - a * 0.5));
    ctx.closePath();
    ctx.fill();
  }
}

/** The ring colours of a World Archery face, outside in (1 … 10). */
const RINGS = ["#f4f1ea", "#f4f1ea", "#1c1c1e", "#1c1c1e", "#2f8fd8", "#2f8fd8", "#e8423c", "#e8423c", "#f6cf3c", "#f6cf3c"];

/** The straw boss on its A-frame, the face on it (at the boss's sim position) and the lane card. */
function drawBoss(ctx: CanvasRenderingContext2D, cam: CameraMatrices, s: FpState, lit: number): { cx: number; cy: number; r: number } {
  const plan = planNow(s);
  const boss = fpBossAt(plan, s.tick);
  const bx = boss.x / P;
  const by = boss.y / P;
  const d = plan.d;
  const c = pt(cam, fpScene(bx, d, FP_CH + by));
  const r = fpPx(cam, fpScene(bx, d, FP_CH + by), FP_FACE_R);
  const half = fpPx(cam, fpScene(bx, d, FP_CH), FP_BOSS_HALF);
  // A-frame legs to the grass.
  const ground = pt(cam, fpScene(bx, d, 0)).y;
  ctx.strokeStyle = "#7a4e28";
  ctx.lineWidth = Math.max(2, r * 0.08);
  ctx.beginPath();
  ctx.moveTo(c.x - half * 0.7, c.y + half * 0.6);
  ctx.lineTo(c.x - half * 1.05, ground);
  ctx.moveTo(c.x + half * 0.7, c.y + half * 0.6);
  ctx.lineTo(c.x + half * 1.05, ground);
  ctx.moveTo(c.x, c.y);
  ctx.lineTo(c.x, ground + 2);
  ctx.stroke();
  // The straw boss (round, as the gallery draws it).
  const g = ctx.createRadialGradient(c.x - half * 0.3, c.y - half * 0.3, 2, c.x, c.y, half * 1.05);
  g.addColorStop(0, "#f2d79a");
  g.addColorStop(1, "#c79a52");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c.x, c.y, half, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(120,80,30,0.35)";
  ctx.lineWidth = 1;
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(c.x + Math.cos(a) * r * 1.02, c.y + Math.sin(a) * r * 1.02);
    ctx.lineTo(c.x + Math.cos(a) * half * 0.97, c.y + Math.sin(a) * half * 0.97);
    ctx.stroke();
  }
  // The face, ring by ring (each the sim's FP_RING wide).
  for (let k = 10; k >= 1; k--) {
    ctx.fillStyle = RINGS[10 - k]!;
    ctx.beginPath();
    ctx.arc(c.x, c.y, (r * k * FP_RING) / FP_FACE_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = k === 3 || k === 4 ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.25)";
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }
  // The X ring.
  ctx.strokeStyle = "rgba(60,40,0,0.7)";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(c.x, c.y, (r * FP_X_R) / FP_FACE_R, 0, Math.PI * 2);
  ctx.stroke();
  // Lane card on top.
  const card = { w: Math.max(18, r * 0.34), h: Math.max(11, r * 0.2) };
  ctx.fillStyle = "#f4efe2";
  ctx.fillRect(c.x - card.w / 2, c.y - half - card.h - 2, card.w, card.h);
  ctx.fillStyle = "#222";
  ctx.font = `800 ${Math.round(card.h * 0.8)}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("3", c.x, c.y - half - card.h / 2 - 1.5);
  // A win lights the inner ten gold.
  if (lit > 1) {
    ctx.save();
    ctx.shadowColor = "rgba(255,214,90,1)";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "rgba(255,226,120,0.85)";
    ctx.beginPath();
    ctx.arc(c.x, c.y, (r * FP_RING) / FP_FACE_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return { cx: c.x, cy: c.y, r };
}

/** An arrow stuck in the face: its tip exactly on the sim's point, the shaft and fletching toward the camera. */
function drawStuck(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, lastOne: boolean): void {
  const len = Math.max(9, r * 0.32);
  const ex = x - len * 0.35;
  const ey = y + len * 0.9;
  ctx.strokeStyle = lastOne ? "#111" : "#2a2a2a";
  ctx.lineWidth = Math.max(1.4, r * 0.03);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.fillStyle = lastOne ? CYAN : "#e8f4ff";
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  ctx.lineTo(ex - 4, ey + 2);
  ctx.lineTo(ex - len * 0.12, ey - len * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  ctx.lineTo(ex + 3, ey + 3);
  ctx.lineTo(ex + len * 0.04, ey - len * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#111";
  ctx.beginPath();
  ctx.arc(x, y, Math.max(1.3, r * 0.025), 0, Math.PI * 2);
  ctx.fill();
}

/** The arrows of this end in the face (where each met the face, from the boss's centre). */
function drawEndArrows(ctx: CanvasRenderingContext2D, s: FpState, face: { cx: number; cy: number; r: number }): void {
  const end = s.phase === FP_DONE ? Math.floor((s.arrows.length - 1) / FP_PER_END) : Math.floor(s.arrowIndex / FP_PER_END);
  const scale = face.r / FP_FACE_R;
  s.arrows.forEach((a, i) => {
    if (Math.floor(i / FP_PER_END) !== end || a.ring === 0) return;
    drawStuck(ctx, face.cx + (a.lx / P) * scale, face.cy - (a.ly / P) * scale, face.r, i === s.arrows.length - 1);
  });
}

/**
 * The hoop on its pole: the gold ring at its sim centre and radius, on a dark backing ring and inside a warm halo so it
 * reads against the face behind it (the gallery's lit hoop); brighter once an arrow is through it.
 */
function drawHoop(ctx: CanvasRenderingContext2D, cam: CameraMatrices, hoop: { x: number; y: number }, glow: boolean): { x: number; y: number; r: number } {
  const p = fpScene(hoop.x / P, FP_HOOP_Z, FP_CH + hoop.y / P);
  const c = pt(cam, p);
  const r = fpPx(cam, p, FP_HOOP_R);
  const ground = pt(cam, fpScene(hoop.x / P, FP_HOOP_Z, 0));
  const w = Math.max(2.4, r * 0.22);
  // The pole: a dark core with a light edge.
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(26,18,10,0.75)";
  ctx.lineWidth = Math.max(3, r * 0.2);
  ctx.beginPath();
  ctx.moveTo(c.x, c.y + r);
  ctx.lineTo(ground.x, ground.y);
  ctx.stroke();
  ctx.strokeStyle = "#efe7d6";
  ctx.lineWidth = Math.max(1.4, r * 0.1);
  ctx.stroke();
  // The halo (light only, outside the ring).
  const halo = ctx.createRadialGradient(c.x, c.y, r, c.x, c.y, r * 2.2 + 8);
  halo.addColorStop(0, glow ? "rgba(255,214,106,0.55)" : "rgba(255,214,106,0.32)");
  halo.addColorStop(1, "rgba(255,214,106,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(c.x, c.y, r * 2.2 + 8, 0, Math.PI * 2);
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2, true);
  ctx.fill();
  // The dark backing ring, then the gold ring on the sim's radius.
  ctx.strokeStyle = "rgba(24,14,4,0.8)";
  ctx.lineWidth = w + 2.4;
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowColor = "rgba(255,210,90,0.95)";
  ctx.shadowBlur = arcadeReducedEffects() ? 0 : glow ? 18 : 10;
  ctx.strokeStyle = glow ? "#ffe08a" : FP_GOLD;
  ctx.lineWidth = w;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,248,214,0.85)";
  ctx.lineWidth = Math.max(0.8, w * 0.3);
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, Math.PI * 1.05, Math.PI * 1.6);
  ctx.stroke();
  ctx.restore();
  return { x: c.x, y: c.y, r };
}

/** The bow's arrow rest on screen (the grip, where every drawn flight starts). */
function restPoint(W: number, wh: number): { x: number; y: number } {
  return { x: W * 0.79 - 6, y: wh * 0.5 - 6 };
}

/** Range (cm) by which a drawn flight has joined its true path (well short of the hoop at FP_HOOP_Z). */
const FP_BLEND_Z = 700;

/**
 * A flight point on screen: the sim's point through the camera, eased in from the bow's rest over the first FP_BLEND_Z
 * of range (display only: seen from behind the archer the first metres of a true path sit in the middle of the picture).
 * From FP_BLEND_Z on, and so at the hoop and the face, it is the sim's point exactly (CLAUDE.md rule 3).
 */
function flightOnScreen(cam: CameraMatrices, rest: { x: number; y: number }, q: { x: number; y: number; z: number }): { x: number; y: number } {
  const p = pt(cam, fpScene(q.x / P, q.z / P, q.y / P));
  const o = pt(cam, fpScene(0, 0, 150));
  const k = Math.max(0, 1 - q.z / P / FP_BLEND_Z);
  const e = k * k;
  return { x: p.x + (rest.x - o.x) * e, y: p.y + (rest.y - o.y) * e };
}

/** The arrow in flight: its tip on the sim's point, the shaft back along its path, the gold trace behind it. */
function drawArrowInFlight(ctx: CanvasRenderingContext2D, cam: CameraMatrices, s: FpState, W: number, wh: number): void {
  const f = s.flight;
  if (!f || s.phase !== FP_FLY) return;
  const t = Math.max(0, Math.min(f.T, s.tick - f.t0));
  const rest = restPoint(W, wh);
  // The trace (round 1's gold flight path): the sim's points so far, the wind's drift drawn as a straight share of the
  // drift so far at each earlier tick (display only), from the rest.
  const pts: { x: number; y: number }[] = [rest];
  for (let k = 1; k <= t; k++) pts.push(flightOnScreen(cam, rest, fpFlightPoint(f, k, Math.floor((f.dx * k * k) / Math.max(1, t * t)))));
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(246,196,69,0.9)";
  ctx.shadowColor = "rgba(255,210,90,0.85)";
  ctx.shadowBlur = 8;
  ctx.lineWidth = 3;
  ctx.beginPath();
  pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
  ctx.stroke();
  ctx.restore();
  if (t <= 0) return;
  // The shaft: back from the tip toward where it came from, long near the bow and never under 34 px so it reads at
  // phone size (round 2 shows the arrow in flight big); the tip is the sim's point.
  const A = flightOnScreen(cam, rest, fpFlightPoint(f, t, f.dx));
  const from = pts[Math.max(0, pts.length - 4)]!;
  const len = Math.hypot(A.x - from.x, A.y - from.y) || 1;
  const near = Math.max(0, 1 - t / Math.max(1, f.T));
  const L = Math.max(34, Math.min(96, Math.max(len, 34 + 62 * near * near)));
  const ux = (A.x - from.x) / len;
  const uy = (A.y - from.y) / len;
  const B = { x: A.x - ux * L, y: A.y - uy * L };
  const thick = 3 + 2.5 * near;
  ctx.save();
  ctx.lineCap = "round";
  // A light halo round the shaft so it reads on the face and the trees, then the carbon shaft.
  ctx.strokeStyle = "rgba(255,246,222,0.85)";
  ctx.shadowColor = "rgba(255,210,90,0.8)";
  ctx.shadowBlur = 8;
  ctx.lineWidth = thick + 3;
  ctx.beginPath();
  ctx.moveTo(A.x, A.y);
  ctx.lineTo(B.x, B.y);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#151515";
  ctx.lineWidth = thick;
  ctx.stroke();
  // The fletching: three vanes (red cock vane between two white) at the nock end.
  const fl = 10 + 8 * near;
  const fw = 5 + 4 * near;
  for (const [side, col] of [[-1, "#f4f1ea"], [1, "#f4f1ea"], [0, "#e0303a"]] as const) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(B.x + ux * 2, B.y + uy * 2);
    ctx.lineTo(B.x + ux * (fl * 0.55) - uy * fw * (side || 0.6), B.y + uy * (fl * 0.55) + ux * fw * (side || 0.6));
    ctx.lineTo(B.x + ux * fl, B.y + uy * fl);
    ctx.closePath();
    ctx.fill();
  }
  // The point: a steel pile with a bright glint on the sim's point.
  ctx.fillStyle = "#d9d9d9";
  ctx.beginPath();
  ctx.moveTo(A.x + ux * 2, A.y + uy * 2);
  ctx.lineTo(A.x - ux * 6 - uy * (thick * 0.7), A.y - uy * 6 + ux * (thick * 0.7));
  ctx.lineTo(A.x - ux * 6 + uy * (thick * 0.7), A.y - uy * 6 - ux * (thick * 0.7));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // The speed, beside the shaft (the gallery's "58 m/s"): range over flight time.
  if (near > 0.5) {
    const ms = Math.round((f.d / 100) / (f.T / 60));
    const mx = (A.x + B.x) / 2 - 64;
    const my = (A.y + B.y) / 2 + 6;
    pill(ctx, Math.max(8, mx), my, [{ t: `${ms} m/s`, c: FP_GOLD, w: 800 }], "left");
  }
}

/** The recurve bow in the foreground (right of the sight, as the gallery holds it) with its brass sight pin. */
function drawBow(ctx: CanvasRenderingContext2D, W: number, wh: number, draw: number): void {
  const pull = draw / FP_DRAW_MAX;
  // The limb: from above the top of the frame curving down past the grip to the bottom.
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "#1b1612";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(W * 0.98, -10);
  ctx.quadraticCurveTo(W * 0.8 - pull * 10, wh * 0.45, W * 0.71, wh + 10);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W * 0.975, -10);
  ctx.quadraticCurveTo(W * 0.795 - pull * 10, wh * 0.45, W * 0.705, wh + 10);
  ctx.stroke();
  // The string, drawn back with the draw.
  ctx.strokeStyle = "rgba(240,236,226,0.7)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(W * 0.98, -10);
  ctx.lineTo(W * (0.9 + pull * 0.05), wh * 0.52);
  ctx.lineTo(W * 0.71, wh + 10);
  ctx.stroke();
  // The grip (leather) and the arrow rest.
  const gx = W * 0.79 - pull * 6;
  const gy = wh * 0.5;
  // (restPoint is the grip's rest at no draw.)
  ctx.fillStyle = "#8a4a22";
  ctx.beginPath();
  ctx.roundRect(gx - 9, gy - 26, 18, 52, 8);
  ctx.fill();
  ctx.fillStyle = "rgba(255,200,150,0.25)";
  ctx.fillRect(gx - 6, gy - 22, 4, 44);
  // The sight bar and the brass pin.
  ctx.strokeStyle = "#2c2622";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(gx, gy - 34);
  ctx.lineTo(gx + 40, gy - 50);
  ctx.stroke();
  ctx.fillStyle = "#c9953a";
  ctx.beginPath();
  ctx.arc(gx + 42, gy - 51, 5, 0, Math.PI * 2);
  ctx.fill();
  // The arrow on the rest while drawn (pointing up the range).
  if (draw > 0) {
    ctx.strokeStyle = "#cdb48a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(gx - 4, gy - 6);
    ctx.lineTo(gx - 24 - pull * 10, gy - 44 - pull * 16);
    ctx.stroke();
  }
  ctx.restore();
}

/** The lane lines on the grass at the two ranges. */
function drawLaneLines(ctx: CanvasRenderingContext2D, cam: CameraMatrices): void {
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 1.4;
  for (const z of [1800, 2200]) {
    const a = pt(cam, fpScene(-2000, z, 0));
    const b = pt(cam, fpScene(2000, z, 0));
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
}

/** The sky, the far trees, the meadow and its lane lines (the 3D view paints its backdrop with this). */
export function drawFlightBackdrop(ctx: CanvasRenderingContext2D, size: CanvasSize, light: number): void {
  const bar = fpBarHeight(size.height);
  const cam = fpWorldCamera(size);
  const hz = fpHorizon(cam);
  drawSky(ctx, size.width, hz);
  drawMeadow(ctx, cam, size.width, hz, size.height - bar);
  drawTrees(ctx, size.width, hz, Math.min(1, light));
  drawLaneLines(ctx, cam);
  ctx.fillStyle = "#0b0a10";
  ctx.fillRect(0, size.height - bar, size.width, bar);
}

/** Whether this arrow can meet gusts (bullRev 11: only in the level's gust sets). */
function gustsNow(s: FpState): boolean {
  const L = fpSettings(s);
  return L.gusts && (!L.gustSets || L.gustSets.includes(Math.floor(Math.min(s.arrowIndex, FP_ARROWS - 1) / FP_PER_END) + 1));
}

/** The wind's lean for the flags now (−1…1): the arrow's wind, a gust on Expert. */
export function fpLean(s: FpState): number {
  const plan = planNow(s);
  const g = fpGustAt(s.rng, fpLevelName(s), s.tick, s.rev, s.arrowIndex);
  return Math.max(-1, Math.min(1, (plan.wind + g / 2) / 6));
}

/** The light of a state (1 normal, more on a win, 0 on a loss), for the 3D view. */
export function fpLightOf(s: FpState): number {
  return lightOf(s);
}

/** The boss's face on screen now (centre and radius), for the near layer. */
function faceNow(cam: CameraMatrices, s: FpState): { cx: number; cy: number; r: number } {
  const plan = planNow(s);
  const boss = fpBossAt(plan, s.tick);
  const c = pt(cam, fpScene(boss.x / P, plan.d, FP_CH + boss.y / P));
  return { cx: c.x, cy: c.y, r: fpPx(cam, fpScene(boss.x / P, plan.d, FP_CH + boss.y / P), FP_FACE_R) };
}

/**
 * The near layer, drawn over the range in both modes: this end's arrows in the face, Expert's gust streamer, the
 * windsock, the arrow in flight with its trace, the bow, and a loss's dimming.
 */
export function drawFlightNear(ctx: CanvasRenderingContext2D, s: FpState, size: CanvasSize, view: FpView): void {
  const bar = fpBarHeight(size.height);
  const W = size.width;
  const wh = size.height - bar;
  const cam = fpWorldCamera(size);
  const light = lightOf(s);
  const lean = fpLean(s);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, wh);
  ctx.clip();
  drawFlag(ctx, cam, -125, 1950, lean, ORANGE, s.tick);
  drawFlag(ctx, cam, 135, 1500, lean, ORANGE, s.tick);
  drawEndArrows(ctx, s, faceNow(cam, s));
  // Expert: a streamer by the boss shows the gusts as they come.
  if (gustsNow(s)) {
    const g = fpGustAt(s.rng, fpLevelName(s), s.tick, s.rev, s.arrowIndex);
    const p = pt(cam, fpScene(-180, planNow(s).d - 60, 260));
    const base = pt(cam, fpScene(-180, planNow(s).d - 60, 0));
    ctx.strokeStyle = "#e9e3d6";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.strokeStyle = g ? FP_GOLD : "rgba(246,196,69,0.6)";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    const dir = g ? Math.sign(g) : 0;
    ctx.quadraticCurveTo(p.x + dir * 20, p.y + (g ? 2 : 14), p.x + dir * 36, p.y + (g ? 6 : 26));
    ctx.stroke();
  }
  drawWindsock(ctx, cam, -150, 900, lean);
  drawArrowInFlight(ctx, cam, s, W, wh);
  drawBow(ctx, W, wh, s.phase === FP_DRAW ? s.drawV : 0);
  // A loss dims the range.
  if (light === 0) {
    ctx.fillStyle = "rgba(20,8,10,0.4)";
    ctx.fillRect(0, 0, W, wh);
  }
  ctx.restore();
}

export function drawFlightWorld(ctx: CanvasRenderingContext2D, state: FpState, size: CanvasSize, view: FpView): void {
  const s = state;
  const bar = fpBarHeight(size.height);
  const W = size.width;
  const wh = size.height - bar;
  const cam = fpWorldCamera(size);
  const hz = fpHorizon(cam);
  const light = lightOf(s);
  const lamps = Math.min(1, light);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, wh);
  ctx.clip();
  drawSky(ctx, W, hz);
  drawMeadow(ctx, cam, W, hz, wh);
  drawTrees(ctx, W, hz, lamps);
  drawLaneLines(ctx, cam);
  // Far to near: the boss, the hoop, the festoon, the deck, the bollards; then the near layer.
  drawBoss(ctx, cam, s, light);
  const plan = planNow(s);
  if (plan.hoop && s.phase !== FP_DONE) drawHoop(ctx, cam, plan.hoop, s.flight?.hoop === 1);
  drawFestoon(ctx, cam, lamps);
  drawDeck(ctx, cam, lamps);
  drawBollards(ctx, cam, lamps, true);
  ctx.restore();
  drawFlightNear(ctx, s, size, view);
}

/* ================================= The overlay ================================= */

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, parts: { t: string; c: string; w: number }[], align: "left" | "right"): number {
  const widths = parts.map((p) => {
    ctx.font = `${p.w} ${p.w >= 800 ? 13 : 12}px ${FONT}`;
    return ctx.measureText(p.t).width;
  });
  const w = widths.reduce((a, b) => a + b, 0) + 5 * (parts.length - 1) + 22;
  const left = align === "left" ? x : x - w;
  ctx.fillStyle = "rgba(20,18,22,0.82)";
  ctx.beginPath();
  ctx.roundRect(left, y, w, 26, 13);
  ctx.fill();
  let cx = left + 11;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  parts.forEach((p, i) => {
    ctx.font = `${p.w} ${p.w >= 800 ? 13 : 12}px ${FONT}`;
    ctx.fillStyle = p.c;
    ctx.fillText(p.t, cx, y + 13.5);
    cx += widths[i]! + 5;
  });
  return w;
}

function tag(ctx: CanvasRenderingContext2D, x: number, y: number, parts: { t: string; c?: string }[], kind: "dark" | "gold" | "cyan" | "orange"): void {
  ctx.font = `800 12px ${FONT}`;
  const widths = parts.map((p) => ctx.measureText(p.t).width);
  const w = widths.reduce((a, b) => a + b, 0) + 5 * (parts.length - 1) + 18;
  const W = ctx.canvas.width / (ctx.getTransform().a || 1);
  const left = Math.max(4, Math.min(W - w - 4, x - w / 2));
  ctx.fillStyle = kind === "gold" ? "rgba(240,206,128,0.95)" : kind === "cyan" ? "rgba(14,24,32,0.9)" : kind === "orange" ? "rgba(40,18,10,0.88)" : "rgba(20,18,22,0.88)";
  ctx.beginPath();
  ctx.roundRect(left, y - 11, w, 22, 11);
  ctx.fill();
  let cx = left + 9;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  parts.forEach((p, i) => {
    ctx.fillStyle = p.c ?? (kind === "gold" ? "#3a2405" : kind === "cyan" ? CYAN : kind === "orange" ? ORANGE : "#ffffff");
    ctx.fillText(p.t, cx, y + 0.5);
    cx += widths[i]! + 5;
  });
}

function arrow2(ctx: CanvasRenderingContext2D, a: { x: number; y: number }, b: { x: number; y: number }, colour: string): void {
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  for (const [p, q] of [[a, b], [b, a]] as const) {
    const ang = Math.atan2(p.y - q.y, p.x - q.x);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x - Math.cos(ang - 0.5) * 8, p.y - Math.sin(ang - 0.5) * 8);
    ctx.lineTo(p.x - Math.cos(ang + 0.5) * 8, p.y - Math.sin(ang + 0.5) * 8);
    ctx.closePath();
    ctx.fill();
  }
}

function bigWords(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, win: boolean): number {
  let size = 44;
  ctx.font = `italic 900 ${size}px ${FONT}`;
  while (ctx.measureText(text).width > maxW && size > 18) {
    size -= 2;
    ctx.font = `italic 900 ${size}px ${FONT}`;
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 5;
  ctx.strokeStyle = win ? "rgba(110,60,0,0.8)" : "rgba(110,0,20,0.8)";
  ctx.strokeText(text, x, y);
  const g = ctx.createLinearGradient(0, y - size / 2, 0, y + size / 2);
  g.addColorStop(0, win ? "#fff1b8" : "#ffd6dc");
  g.addColorStop(1, win ? FP_GOLD : "#ff5a6e");
  ctx.fillStyle = g;
  ctx.fillText(text, x, y);
  return size;
}

/** The controls bar's one line. */
export function fpHint(s: FpState, view: FpView): string {
  if (s.ended) return "Round over";
  const plan = planNow(s);
  if (s.arrowIndex === 0 && s.phase === FP_READY) return "Pull down anywhere, hold still, let go";
  if (s.rev >= BULLSEYE_REV_SETS) {
    const L = fpSettings(s);
    const secs = `${L.breath / 60} s`;
    if (s.phase === FP_DRAW && s.breathUsed >= L.breath) return "Held too long: the sight swings wider, let go";
    if (plan.slide) return "The boss moves: lead it and let go";
    if (gustsNow(s)) return "Gusts: shoot between them";
    if (plan.wind) return "Aim off for the wind";
    return `Hold still at full draw: steady for ${secs}`;
  }
  if (plan.hoop) return "Thread the hoop and still hit the gold";
  if (view.level === "easy") return "Breath lasts 2.5 s: plenty of time";
  if (view.level === "expert") return "Breath lasts 1 s: let go on the still beat";
  if (view.level === "hard" && plan.slide) return "The boss slides: lead it and let go";
  return "Hold still: the sway calms while breath lasts";
}

/** Everything over the world (both modes) and the controls bar under it. */
export function drawFlightOverlay(ctx: CanvasRenderingContext2D, state: FpState, size: CanvasSize, view: FpView): void {
  const s = state;
  view.size = { width: size.width, height: size.height };
  view.last = s;
  const bar = fpBarHeight(size.height);
  const wh = size.height - bar;
  const cam = fpWorldCamera(size);
  const W = size.width;
  const L = fpSettings(s);
  const live = s.ended === 0;
  const plan = planNow(s);
  const boss = fpBossAt(plan, s.tick);
  const faceC = pt(cam, fpScene(boss.x / P, plan.d, FP_CH + boss.y / P));
  const faceR = fpPx(cam, fpScene(boss.x / P, plan.d, FP_CH), FP_FACE_R);

  // The breath: the range dims to a spotlight round the sight (round 2).
  const sight = fpSight(s);
  const sp = pt(cam, fpScene(sight.x / P, plan.d, FP_CH + sight.y / P));
  if (live && s.phase === FP_DRAW && s.breath === 1) {
    const g = ctx.createRadialGradient(sp.x, sp.y, faceR * 0.9, sp.x, sp.y, Math.max(W, wh) * 0.7);
    g.addColorStop(0, "rgba(6,10,14,0)");
    g.addColorStop(0.18, "rgba(6,10,14,0.35)");
    g.addColorStop(1, "rgba(6,10,14,0.62)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, wh);
  }

  // The pills.
  const endNo = Math.min(4, Math.floor(Math.min(s.arrowIndex, FP_ARROWS - 1) / FP_PER_END) + 1);
  const arrowNo = (Math.min(s.arrowIndex, FP_ARROWS - 1) % FP_PER_END) + 1;
  const w1 = pill(ctx, 10, 10, [{ t: s.rev >= BULLSEYE_REV_SETS ? "Set" : "End", c: "#ffffff", w: 700 }, { t: String(endNo), c: "#ffffff", w: 800 }, { t: "of 4", c: "#ffffff", w: 700 }], "left");
  if (live && s.arrowIndex > 0) pill(ctx, 16 + w1, 10, [{ t: "Arrow", c: "#ffffff", w: 700 }, { t: String(arrowNo), c: "#ffffff", w: 800 }, { t: `of ${FP_PER_END}`, c: "#ffffff", w: 700 }], "left");
  const wind = plan.wind;
  if (L.wind === 0 || (s.rev >= BULLSEYE_REV_SETS && wind === 0)) pill(ctx, W - 10, 10, [{ t: "Wind", c: "#ffffff", w: 700 }, { t: "calm", c: "#ffffff", w: 800 }], "right");
  else {
    const word = `${wind < 0 ? "←" : "→"} ${Math.abs(wind)}`;
    pill(ctx, W - 10, 10, [{ t: "Wind", c: "#ffffff", w: 700 }, { t: word, c: "#ffffff", w: 800 }, ...(L.wind === 2 && !(s.rev >= BULLSEYE_REV_SETS ? gustsNow(s) : L.gusts) ? [{ t: "changing", c: "#ff5a6e", w: 800 }] : [])], "right");
  }

  if (live) {
    // The hoop's words.
    if (plan.hoop) {
      const hc = pt(cam, fpScene(plan.hoop.x / P, FP_HOOP_Z, FP_CH + plan.hoop.y / P));
      const hr = fpPx(cam, fpScene(plan.hoop.x / P, FP_HOOP_Z, FP_CH), FP_HOOP_R);
      if (s.phase === FP_FLY && s.flight?.hoop === 1) tag(ctx, hc.x - hr - 34, hc.y - hr - 12, [{ t: "Through the hoop" }], "cyan");
      else if (s.phase === FP_DRAW && s.drawV >= FP_FULL) {
        // On line: the release now (no gust) would pass through the hoop.
        const path = fpPreview(s);
        const T = path.length;
        const th = fpHoopTick(T, plan.d);
        const q = path[Math.min(T, th) - 1];
        if (q) {
          const ex = q.x - plan.hoop.x;
          const ey = q.y - FP_CH * P - plan.hoop.y;
          if (ex * ex + ey * ey <= FP_HOOP_R * P * (FP_HOOP_R * P)) tag(ctx, hc.x, hc.y - hr - 16, [{ t: "On line for the hoop" }], "cyan");
        }
      }
    }
    // The last arrow's score at the face.
    const last = s.arrows.at(-1);
    if (s.phase === FP_SHOW && last) {
      const word = last.ring === 0 ? "Miss" : last.x10 ? "X" : String(last.ring);
      const parts = last.hoop ? [{ t: `${word === "X" ? "10" : word} + hoop` }] : [{ t: word === "X" ? "X  10" : word }];
      tag(ctx, faceC.x + faceR * 0.9, faceC.y - faceR * 0.55, parts, last.ring >= 9 ? "gold" : "dark");
      if (last.gust) tag(ctx, faceC.x - faceR * 1.1, faceC.y - faceR * 1.4, [{ t: "Gust", c: ORANGE }], "dark");
    }
    // bullRev 11: a set's recap, from its third arrow until the next is drawn.
    if (s.rev >= BULLSEYE_REV_SETS && s.arrows.length > 0 && s.arrows.length % FP_PER_END === 0 && (s.phase === FP_SHOW || s.phase === FP_READY)) {
      const line = fpSetLine(s, s.arrows.length / FP_PER_END - 1);
      let fs = 14;
      ctx.font = `800 ${fs}px ${FONT}`;
      while (ctx.measureText(line).width > W - 44 && fs > 10) ctx.font = `800 ${--fs}px ${FONT}`;
      const w = ctx.measureText(line).width + 24;
      ctx.fillStyle = "rgba(28,26,30,0.86)";
      ctx.beginPath();
      ctx.roundRect(W / 2 - w / 2, 44, w, 28, 8);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(line, W / 2, 59);
    }
    // Moving boss: the slide's arrows and the bob's.
    if (plan.slide && (s.phase === FP_READY || s.phase === FP_DRAW)) {
      const y = faceC.y - faceR * 1.45;
      arrow2(ctx, { x: faceC.x - faceR * 0.6, y }, { x: faceC.x + faceR * 0.6, y }, ORANGE);
      tag(ctx, faceC.x, y - 17, [{ t: "Sliding" }], "orange");
      if (plan.bob) arrow2(ctx, { x: faceC.x + faceR * 1.25, y: faceC.y - faceR * 0.4 }, { x: faceC.x + faceR * 1.25, y: faceC.y + faceR * 0.4 }, ORANGE);
    }
    if (L.gusts && fpGustAt(s.rng, fpLevelName(s), s.tick, s.rev, s.arrowIndex) !== 0) {
      const p = pt(cam, fpScene(-180, plan.d - 60, 260));
      tag(ctx, p.x, p.y - 14, [{ t: "Gust", c: ORANGE }], "dark");
    }
    // The sight: the brass pin's ring on the face, the cyan breath ring with its ticks, the words under it.
    if (s.phase === FP_DRAW) {
      const pr = Math.max(9, faceR * 0.22);
      if (s.breath === 1) {
        const left = Math.max(0, L.breath - s.breathUsed);
        const R = pr * 2.6;
        ctx.save();
        ctx.lineCap = "round";
        ctx.strokeStyle = "rgba(63,232,255,0.25)";
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, R, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowColor = "rgba(63,232,255,0.9)";
        ctx.shadowBlur = 10;
        ctx.strokeStyle = CYAN;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, R, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * left) / L.breath);
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = "rgba(63,232,255,0.8)";
        ctx.lineWidth = 1.4;
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(sp.x + Math.cos(a) * (R + 6), sp.y + Math.sin(a) * (R + 6));
          ctx.lineTo(sp.x + Math.cos(a) * (R + 10), sp.y + Math.sin(a) * (R + 10));
          ctx.stroke();
        }
        tag(ctx, sp.x, sp.y + R + 22, [{ t: "Holding breath" }, { t: `${(left / 60).toFixed(1)} s`, c: "#ffffff" }], "cyan");
      } else if (s.drawV >= FP_FULL && s.breathUsed < L.breath) {
        tag(ctx, sp.x, sp.y + pr + 18, [{ t: "Steady" }], "cyan");
      } else if (s.breathUsed >= L.breath) {
        tag(ctx, sp.x, sp.y + pr + 18, [{ t: "Out of breath", c: "#ff5a6e" }], "dark");
      }
      ctx.save();
      ctx.shadowColor = "rgba(255,210,90,0.9)";
      ctx.shadowBlur = 6;
      ctx.strokeStyle = FP_GOLD;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, pr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "#5cff7a";
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(92,255,122,0.9)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, pr * 0.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    // The coach on the first arrow (frame 01): the card and the pull's dotted line.
    if (s.arrowIndex === 0 && s.phase === FP_READY) {
      const y = faceC.y - 24;
      ctx.fillStyle = "rgba(28,26,30,0.86)";
      ctx.beginPath();
      ctx.roundRect(W * 0.1, y - 4, W * 0.8, 62, 12);
      ctx.fill();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 14px ${FONT}`;
      ctx.fillText("Pull back to draw", W / 2, y + 13);
      ctx.fillStyle = "#e3dbe6";
      ctx.font = `600 11.5px ${FONT}`;
      ctx.fillText("More draw, more power and more sway. Keep", W / 2, y + 31);
      ctx.fillText("still to steady your breath, then let go.", W / 2, y + 46);
      const fx = W * 0.42;
      const fy = wh * 0.52;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(fx, fy, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(fx, fy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      for (let i = 1; i <= 12; i++) {
        ctx.beginPath();
        ctx.arc(fx, fy + 14 + i * 8, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fx - 6, fy + 116);
      ctx.lineTo(fx, fy + 122);
      ctx.lineTo(fx + 6, fy + 116);
      ctx.stroke();
    }
    // The finger's pull while it holds the bow.
    if (view.finger && (s.phase === FP_DRAW || s.phase === FP_READY)) {
      const { from, to } = view.finger;
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      const n = Math.max(2, Math.round(Math.hypot(to.x - from.x, to.y - from.y) / 9));
      for (let i = 1; i < n; i++) {
        ctx.beginPath();
        ctx.arc(from.x + ((to.x - from.x) * i) / n, from.y + ((to.y - from.y) * i) / n, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(to.x, to.y, 12, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // The finish in the world: big words and the edge (gold for a win, red for a loss).
  const fin = finishWords(s);
  if (fin) {
    const size2 = bigWords(ctx, fin.big, W / 2, wh * 0.6, W - 40, fin.win);
    let fs = 13;
    ctx.font = `700 ${fs}px ${FONT}`;
    while (ctx.measureText(fin.small).width > W - 28 && fs > 10) {
      fs -= 1;
      ctx.font = `700 ${fs}px ${FONT}`;
    }
    ctx.fillStyle = fin.win ? "#fff3cf" : "#ffe1e5";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(fin.small, W / 2, wh * 0.6 + size2 / 2 + 14);
    if (fin.win) {
      // Gold sparks from the X.
      for (let i = 0; i < 28; i++) {
        const k = (i * 37) % 28;
        const out = ((s.tick * 1.4 + i * 11) % 90) + 6;
        const a = (i / 28) * Math.PI * 2;
        ctx.fillStyle = `rgba(255,${200 + (k % 4) * 12},90,${1 - out / 100})`;
        ctx.beginPath();
        ctx.arc(faceC.x + Math.cos(a) * out * 0.7, faceC.y + Math.sin(a) * out * 0.7 - out * 0.2, 1.4 + (k % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = fin.win ? FP_GOLD : LOSS_RED;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, W - 4, wh - 4);
  }

  // The controls bar: the quiver (12 arrows in four groups), the draw and breath meters, and a hint.
  ctx.fillStyle = "#0b0a10";
  ctx.fillRect(0, wh, W, bar);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(0, wh, W, 1);
  const tall = bar >= 104;
  const qy = wh + (tall ? 26 : 22);
  const shot = s.ended ? FP_ARROWS : s.phase === FP_FLY || s.phase === FP_SHOW ? s.arrowIndex + 1 : s.arrowIndex;
  const step = 11;
  const gap = 9;
  const qw = FP_ARROWS * step + 3 * gap;
  const qx = W / 2 - (qw + 48) / 2;
  for (let i = 0; i < FP_ARROWS; i++) {
    const x = qx + i * step + Math.floor(i / FP_PER_END) * gap;
    const left = i >= shot;
    ctx.strokeStyle = left ? "#f4f2f7" : "#4b4f6a";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, qy - 9);
    ctx.lineTo(x, qy + 9);
    ctx.stroke();
    ctx.fillStyle = left ? "#f4f2f7" : "#4b4f6a";
    ctx.beginPath();
    ctx.moveTo(x, qy - 11);
    ctx.lineTo(x - 3, qy - 6);
    ctx.lineTo(x + 3, qy - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = left ? "#e8423c" : "#4b4f6a";
    ctx.fillRect(x - 2.5, qy + 5, 5, 4);
  }
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 13px ${FONT}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(`${FP_ARROWS - shot}`, qx + qw + 12, qy);
  ctx.fillStyle = "#cfc6d6";
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText("left", qx + qw + 12 + ctx.measureText(`${FP_ARROWS - shot}`).width + 14, qy);
  // Meters.
  const my = wh + (tall ? 54 : 47);
  const mw = Math.min(104, (W - 140) / 2);
  const drawn = s.phase === FP_DRAW ? s.drawV / FP_DRAW_MAX : 0;
  const breathLeft = s.ended ? 0 : Math.max(0, L.breath - (s.phase === FP_DRAW ? s.breathUsed : 0)) / L.breath;
  const meters: { label: string; x: number; v: number; c: string }[] = [
    { label: "Draw", x: W / 2 - 12 - mw, v: drawn, c: "#f4f2f7" },
    { label: "Breath", x: W / 2 + 64, v: breathLeft, c: CYAN },
  ];
  for (const m of meters) {
    ctx.fillStyle = "#e6e1ea";
    ctx.font = `700 12px ${FONT}`;
    ctx.textAlign = "right";
    ctx.fillText(m.label, m.x - 10, my);
    ctx.fillStyle = "#262838";
    ctx.beginPath();
    ctx.roundRect(m.x, my - 4, mw, 8, 4);
    ctx.fill();
    if (m.v > 0) {
      ctx.fillStyle = m.c;
      ctx.beginPath();
      ctx.roundRect(m.x, my - 4, Math.max(8, mw * m.v), 8, 4);
      ctx.fill();
    }
  }
  ctx.textAlign = "center";
  let hs = 12;
  const hint = fpHint(s, view);
  ctx.font = `600 ${hs}px ${FONT}`;
  while (ctx.measureText(hint).width > W - 24 && hs > 10) {
    hs -= 1;
    ctx.font = `600 ${hs}px ${FONT}`;
  }
  ctx.fillStyle = "#cfc6d6";
  ctx.fillText(hint, W / 2, wh + (tall ? 80 : 72));
}

/** bullRev 11 wears the signed look of December 2026 (flightLook.renderer.ts); an older stamp keeps this file's world. */
export const fpSignedLook = (state: Pick<FpState, "rev">) => state.rev >= BULLSEYE_REV_SETS;

/** The whole picture in 2D (the fallback): the world and the overlay. */
export function drawFlight(ctx: CanvasRenderingContext2D, state: FpState, size: CanvasSize, view: FpView): void {
  if (fpSignedLook(state)) {
    view.last = state;
    view.size = { width: size.width, height: size.height };
    drawFlightLook(ctx, state, size, view);
    return;
  }
  drawFlightWorld(ctx, state, size, view);
  drawFlightOverlay(ctx, state, size, view);
}

/** The stage's live view (display only): the 3D view reads the level from it. */
export const fpLive: { view: FpView | null } = { view: null };

export function flightArtGame(view: FpView, rev: number = BULLSEYE_REV_COMEBACK): ArcadeGame<FpState, ArcadeInputEvent | null> {
  fpLive.view = view;
  return { ...flightGame(view.level, rev), draw: (ctx, state, size) => drawFlight(ctx, state, size, view) };
}

export { FP_D, FP_SHOW };

/**
 * The reveal's stage (reveal B, frame 06): the boss close up with all twelve arrows where they met the face (each tip on
 * its sim point, scaled with the face), the lane card above, the grass below.
 */
export function drawFlightReveal(ctx: CanvasRenderingContext2D, state: FpState, size: CanvasSize): void {
  if (fpSignedLook(state)) return drawFlightLookReveal(ctx, state, size);
  const W = size.width;
  const H = size.height;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#e8b27c");
  sky.addColorStop(0.55, "#c9a467");
  sky.addColorStop(0.56, "#6f8f3d");
  sky.addColorStop(1, "#4f7a2c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  drawTrees(ctx, W, H * 0.4, 1);
  const r = Math.min(W * 0.46, H * 0.34);
  const cx = W / 2;
  const cy = H * 0.48;
  const half = (r * FP_BOSS_HALF) / FP_FACE_R;
  ctx.strokeStyle = "#7a4e28";
  ctx.lineWidth = Math.max(3, r * 0.06);
  ctx.beginPath();
  ctx.moveTo(cx - half * 0.7, cy + half * 0.6);
  ctx.lineTo(cx - half * 0.95, H);
  ctx.moveTo(cx + half * 0.7, cy + half * 0.6);
  ctx.lineTo(cx + half * 0.95, H);
  ctx.stroke();
  const g = ctx.createRadialGradient(cx - half * 0.3, cy - half * 0.3, 2, cx, cy, half * 1.05);
  g.addColorStop(0, "#f2d79a");
  g.addColorStop(1, "#c79a52");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, half, 0, Math.PI * 2);
  ctx.fill();
  for (let k = 10; k >= 1; k--) {
    ctx.fillStyle = RINGS[10 - k]!;
    ctx.beginPath();
    ctx.arc(cx, cy, (r * k * FP_RING) / FP_FACE_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.25)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(60,40,0,0.75)";
  ctx.beginPath();
  ctx.arc(cx, cy, (r * FP_X_R) / FP_FACE_R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#f4efe2";
  ctx.fillRect(cx - 22, cy - half - 34, 44, 30);
  ctx.fillStyle = "#222";
  ctx.font = `800 22px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("3", cx, cy - half - 18);
  const scale = r / FP_FACE_R;
  state.arrows.forEach((a, i) => {
    if (a.ring === 0) return;
    drawStuck(ctx, cx + (a.lx / P) * scale, cy - (a.ly / P) * scale, r * 0.55, i === state.arrows.length - 1);
  });
}
