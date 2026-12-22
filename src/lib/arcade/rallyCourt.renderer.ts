/**
 * Rally's court on rallyRev 16 (the Retro redesign, 18 Dec 2026; Joe's gallery #711, signed 14 Dec 2026; display only,
 * never read by the sim). The neon table seen from behind the paddle (rallyCourt.ts's camera, fitted to the arena's
 * box, so it fills the screen to the controls, edge to edge, and the paddle's line spans it exactly): the standing far
 * wall with its pink pads, the striped corner pads in the far quarter, the gold targets on the court, the bumpers, the
 * capsule paddle and the balls, with the HUD strip (POINTS, STREAK) over the far wall.
 *
 * `drawRallyCourt` draws all of it on a 2D canvas in the box's CSS px (the fallback and every 2D context);
 * `drawRallyCourtOverlay` draws only the words, plates, HUD and finishes over the 3D view (lib/three/games/rally3d.ts),
 * which draws the world itself through the same camera. Every shape that collides is drawn at its sim size and place
 * through the camera (the bounds rule; three-rally-check measures it): the ball's circle is its sphere's outline, the
 * corner pads, pink pads, gold targets, bumpers and the paddle their own boxes and circles.
 *
 * The finishes (in the world, then RUN BANKED): a run that lasts the minute ends with its last return blazing into a
 * gold target (TARGET +5); a run that loses its last ball ends with the ball skipping past the paddle, the near edge red.
 */
import type { CanvasSize } from "./engine";
import { reducedMotion } from "./art.renderer";
import { RETRO_WHITE, retroBall, retroText, withRetroTextFloor } from "./retro.renderer";
import { bank, chips, finishProgress } from "./retroRound.renderer";
import {
  RALLY_BALL,
  RALLY_BALL_R,
  RALLY_BUMPER_R,
  RALLY_PADDLE_H,
  RALLY_RUN_TICKS,
  RALLY_TARGET_W,
  RALLY_V10_BONUS_R,
  RALLY_V13_RELAUNCH,
  RALLY_V16_BALL_R,
  RALLY_V16_CORNER_PTS,
  RALLY_V16_KIND_CORNER,
  RALLY_V16_KIND_PAD,
  RALLY_V16_KIND_TARGET,
  RALLY_V16_PAD_PTS,
  RALLY_V16_PLAIN_PTS,
  RALLY_V16_TARGET_PTS,
  RALLY_WALL,
  rallyBonusLive,
  rallyBumperFromTick,
  rallyPaddleWOf,
  rallyPaddleY,
  rallyTargetLeft,
  rallyV16Corner,
  rallyV16Points,
  rallyWorldH,
  rallyWorldW,
  type RallyState,
} from "./rally";
import { RALLY_FINISH_PTS, RALLY_KIND_DIFFICULT, RALLY_KIND_MISSED, RALLY_KIND_SETUP, RALLY_KIND_STANDARD, RALLY_SETUP_PTS, rallyAttackLit, rallyAttackParts } from "./rallyAttack";
import { RALLY_FAR_WALL_H, RALLY_RAIL_H, courtAt, rallyCourtCam, type RallyCourtCam } from "./rallyCourt";

type Ctx = CanvasRenderingContext2D;

// The gallery's colours (#711 round 4).
export const RC_FLOOR_FAR = "#174a7a";
export const RC_FLOOR_NEAR = "#0f3561";
export const RC_EDGE = "#36E2F5";
export const RC_PAD = "#E23BD0";
export const RC_GOLD = "#FFD45A";
export const RC_BALL = "#FF8A1E";
export const RC_PADDLE = "#9FF3FF";
export const RC_BUMPER = "#B49CFF";
const RC_BG_TOP = "#071226";
const RC_BG_BOTTOM = "#030814";
const RC_WALL = "#0B1630";
const RC_LINE = "rgba(220,235,255,0.55)";
const RC_RED = "#FF3B5C";
const RC_LOST_DIM = "rgba(2,6,14,0.45)";

/** How long a placement's word and lit pad stay, ticks. */
const PLACE_SHOW = 54;

/** Whether the run is over and how: `won` when it lasted the minute (balls left), else the last ball was lost. */
export function rallyCourtEnd(state: RallyState): { ended: boolean; won: boolean } {
  const ended = state.dead || state.tick >= RALLY_RUN_TICKS || Boolean(state.atk?.doneAt);
  return { ended, won: ended && !state.dead };
}

/** rallyRev 17's two finish panels on the far wall, at the sim's own places and widths. */
export function rallyFinishPanels(state: RallyState): { left: number; w: number; pts: number; colour: string }[] {
  const a = state.atk;
  if (!a) return [];
  return [
    { left: a.standard, w: a.lv.standardW, pts: RALLY_FINISH_PTS.standard, colour: RC_EDGE },
    { left: a.difficult, w: a.lv.difficultW, pts: RALLY_FINISH_PTS.difficult, colour: RC_GOLD },
  ];
}

/** The main ball's colour: rallyRev 17's blue (gold attacks, blue is kept alive), the older rounds' orange. */
export const rallyMainBall = (state: RallyState): { colour: string; core: string } => (state.atk ? { colour: RALLY_BALL, core: "#E3EEFF" } : { colour: RC_BALL, core: "#FFE2C0" });

/** The camera for a state's court in a box. */
export function rallyCamFor(state: RallyState, size: CanvasSize): RallyCourtCam {
  return rallyCourtCam(rallyWorldW(state), rallyWorldH(state), size.width, size.height);
}

function poly(ctx: Ctx, pts: { x: number; y: number }[]): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}

/** A rectangle on the court (sim px) at height h, through the camera. */
function courtRect(ctx: Ctx, cam: RallyCourtCam, x0: number, y0: number, x1: number, y1: number, h = 0): void {
  poly(ctx, [courtAt(cam, x0, y0, h), courtAt(cam, x1, y0, h), courtAt(cam, x1, y1, h), courtAt(cam, x0, y1, h)]);
}

/** An upright rectangle on the far wall's face (sim x, heights h0…h1). */
function wallRect(ctx: Ctx, cam: RallyCourtCam, x0: number, x1: number, h0: number, h1: number): void {
  poly(ctx, [courtAt(cam, x0, cam.yF, h1), courtAt(cam, x1, cam.yF, h1), courtAt(cam, x1, cam.yF, h0), courtAt(cam, x0, cam.yF, h0)]);
}

/** A circle lying on the court (centre, radius in sim px) through the camera: its outline, as drawn. */
function courtCircle(ctx: Ctx, cam: RallyCourtCam, x: number, y: number, r: number, h = 0): void {
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    pts.push(courtAt(cam, x + Math.cos(a) * r, y + Math.sin(a) * r, h));
  }
  poly(ctx, pts);
}

/** The ball's sphere (radius r, resting on the court at x, y) as drawn: its outline's centre and radius in the box. */
export function rallyBallOnScreen(cam: RallyCourtCam, x: number, y: number, r: number): { x: number; y: number; r: number } {
  const c = courtAt(cam, x, y, r);
  return { x: c.x, y: c.y, r: r * c.s };
}

function plate(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string, edge: string): void {
  ctx.fillStyle = fill;
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") ctx.roundRect(x - w / 2, y - h / 2, w, h, 6);
  else ctx.rect(x - w / 2, y - h / 2, w, h);
  ctx.fill();
  ctx.stroke();
}

/** The latest placement (kind, x) while it shows, with its age in ticks. */
function latestPlace(state: RallyState): { kind: number; x: number; age: number } | null {
  if (!state.placeAt) return null;
  const age = state.tick - state.placeAt;
  return age >= 0 && age < PLACE_SHOW ? { kind: state.placeKind ?? 0, x: state.placeX ?? 0, age } : null;
}

/* ================================ The world (2D) ================================ */

function drawWorld(ctx: Ctx, state: RallyState, cam: RallyCourtCam, size: CanvasSize): void {
  const W = cam.W;
  const { ended, won } = rallyCourtEnd(state);
  const k = ended ? finishProgress(ctx, "rally", state.tick, true) ?? 1 : 0;
  // The room around the court.
  const bg = ctx.createLinearGradient(0, 0, 0, size.height);
  bg.addColorStop(0, RC_BG_TOP);
  bg.addColorStop(1, RC_BG_BOTTOM);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size.width, size.height);

  // The floor: the court's whole length, far wall to near edge, with its faint scan lines and two service lines.
  const floor = ctx.createLinearGradient(0, courtAt(cam, 0, cam.yF).y, 0, courtAt(cam, 0, cam.yN).y);
  floor.addColorStop(0, RC_FLOOR_FAR);
  floor.addColorStop(1, RC_FLOOR_NEAR);
  ctx.fillStyle = floor;
  courtRect(ctx, cam, 0, cam.yF, W, cam.yN);
  ctx.fill();
  ctx.save();
  courtRect(ctx, cam, 0, cam.yF, W, cam.yN);
  ctx.clip();
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  for (let y = cam.yF; y < cam.yN; y += 12) {
    courtRect(ctx, cam, 0, y, W, y + 3);
    ctx.fill();
  }
  ctx.restore();
  const third = cam.yF + Math.round((cam.yN - cam.yF) * 0.36);
  const twoThirds = cam.yF + Math.round((cam.yN - cam.yF) * 0.66);
  ctx.strokeStyle = RC_LINE;
  ctx.lineWidth = 1;
  for (const [a, b] of [[courtAt(cam, RALLY_WALL, third), courtAt(cam, W - RALLY_WALL, third)], [courtAt(cam, RALLY_WALL, twoThirds), courtAt(cam, W - RALLY_WALL, twoThirds)], [courtAt(cam, W / 2, third), courtAt(cam, W / 2, twoThirds)]] as const) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // The corner pads: the sim's own boxes (the far quarter's outer edges).
  const corner = rallyV16Corner(W);
  const last = latestPlace(state);
  for (const side of state.atk ? [] : [0, 1]) {
    const x0 = side ? W - corner.w : 0;
    const x1 = side ? W : corner.w;
    const lit = !!last && last.kind === RALLY_V16_KIND_CORNER && (side ? last.x >= W / 2 : last.x < W / 2);
    ctx.fillStyle = lit ? "rgba(180,245,255,0.55)" : "rgba(54,226,245,0.16)";
    courtRect(ctx, cam, x0, cam.yF, x1, corner.y);
    ctx.fill();
    // The stripes (the gallery's striped pad), clipped to the box.
    ctx.save();
    courtRect(ctx, cam, x0, cam.yF, x1, corner.y);
    ctx.clip();
    ctx.strokeStyle = lit ? "rgba(255,255,255,0.35)" : "rgba(54,226,245,0.22)";
    ctx.lineWidth = 3;
    for (let d = -200; d < 260; d += 22) {
      const a = courtAt(cam, x0 + d, cam.yF);
      const b = courtAt(cam, x0 + d + 120, corner.y);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = lit ? "#FFFFFF" : RC_EDGE;
    ctx.lineWidth = lit ? 3 : 2;
    courtRect(ctx, cam, x0, cam.yF, x1, corner.y);
    ctx.stroke();
  }

  // The side rails (the court's walls, RALLY_WALL wide) and their bulbs; the near edge's bulbs.
  for (const side of [0, 1]) {
    const x0 = side ? W - RALLY_WALL : 0;
    const x1 = side ? W : RALLY_WALL;
    ctx.fillStyle = RC_WALL;
    poly(ctx, [courtAt(cam, x0, cam.yF, RALLY_RAIL_H), courtAt(cam, x1, cam.yF, RALLY_RAIL_H), courtAt(cam, x1, cam.yN, RALLY_RAIL_H), courtAt(cam, x0, cam.yN, RALLY_RAIL_H)]);
    ctx.fill();
    ctx.strokeStyle = RC_EDGE;
    ctx.lineWidth = 2;
    const e0 = courtAt(cam, side ? x0 : x1, cam.yF, RALLY_RAIL_H);
    const e1 = courtAt(cam, side ? x0 : x1, cam.yN, RALLY_RAIL_H);
    ctx.beginPath();
    ctx.moveTo(e0.x, e0.y);
    ctx.lineTo(e1.x, e1.y);
    ctx.stroke();
    for (let y = cam.yF + 24; y < cam.yN; y += 44) {
      const b = courtAt(cam, side ? W + 14 : -14, y, RALLY_RAIL_H);
      ctx.fillStyle = (y / 44) % 3 < 1 ? "#FFF1B8" : RC_GOLD;
      ctx.fillRect(Math.round(b.x) - 1.5, Math.round(b.y) - 1.5, 3, 3);
    }
  }
  const nearL = courtAt(cam, 0, cam.yN);
  const nearR = courtAt(cam, W, cam.yN);
  ctx.strokeStyle = ended && !won ? RC_RED : RC_EDGE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(nearL.x, nearL.y);
  ctx.lineTo(nearR.x, nearR.y);
  ctx.stroke();
  for (let x = 6; x < size.width; x += 22) {
    ctx.fillStyle = Math.round(x / 22) % 4 === 0 ? "#FFF1B8" : RC_GOLD;
    ctx.fillRect(x, Math.min(size.height - 3, nearL.y + 5), 3, 3);
  }

  // The standing far wall and its pink pads (the sim's pads: 44 px from each live spot's left edge).
  ctx.fillStyle = RC_WALL;
  wallRect(ctx, cam, 0, W, 0, RALLY_FAR_WALL_H);
  ctx.fill();
  ctx.strokeStyle = RC_EDGE;
  ctx.lineWidth = 2;
  const wt0 = courtAt(cam, 0, cam.yF, RALLY_FAR_WALL_H);
  const wt1 = courtAt(cam, W, cam.yF, RALLY_FAR_WALL_H);
  ctx.beginPath();
  ctx.moveTo(wt0.x, wt0.y);
  ctx.lineTo(wt1.x, wt1.y);
  ctx.stroke();
  const f0 = courtAt(cam, 0, cam.yF);
  const f1 = courtAt(cam, W, cam.yF);
  ctx.beginPath();
  ctx.moveTo(f0.x, f0.y);
  ctx.lineTo(f1.x, f1.y);
  ctx.stroke();
  const struck = state.struckTick && state.tick - state.struckTick < 18 ? state.struckLeft : undefined;
  for (const spot of state.live ?? []) {
    const left = rallyTargetLeft(state.spots ?? [], spot);
    ctx.fillStyle = RC_PAD;
    wallRect(ctx, cam, left, left + RALLY_TARGET_W, 8, RALLY_FAR_WALL_H - 10);
    ctx.fill();
  }
  // rallyRev 17's finish panels: an outline while no chance is lit, filled while one is.
  const lit = !!state.atk && rallyAttackLit(state);
  for (const p of rallyFinishPanels(state)) {
    wallRect(ctx, cam, p.left, p.left + p.w, 4, RALLY_FAR_WALL_H - 4);
    ctx.globalAlpha = lit ? 1 : 0.5;
    ctx.strokeStyle = ctx.fillStyle = p.colour;
    ctx.lineWidth = 2;
    if (lit) ctx.fill();
    else ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (struck !== undefined && !reducedMotion()) {
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    wallRect(ctx, cam, struck, struck + RALLY_TARGET_W, 8, RALLY_FAR_WALL_H - 10);
    ctx.fill();
  }

  // The gold targets lying on the court (the sim's circle, RALLY_V10_BONUS_R).
  (state.bonus ?? []).forEach((t, n) => {
    if (!rallyBonusLive(state, n, state.tick)) return;
    for (const [r, colour] of [[RALLY_V10_BONUS_R, RC_GOLD], [RALLY_V10_BONUS_R * 0.66, "#5A3A00"], [RALLY_V10_BONUS_R * 0.4, RC_GOLD]] as const) {
      ctx.fillStyle = colour;
      courtCircle(ctx, cam, t.x, t.y, r);
      ctx.fill();
    }
  });

  // The bumpers: violet posts of the sim's radius; a blinking outline for the two seconds before one appears.
  const posts: [{ x: number; y: number } | undefined, number][] = [[state.bumper, rallyBumperFromTick(state, 0)], [state.bumper2, rallyBumperFromTick(state, 1)]];
  for (const [b, from] of posts) {
    if (!b) continue;
    const until = from - state.tick;
    if (until > 120) continue;
    if (until > 0) {
      if (reducedMotion() || Math.floor(until / 10) % 2 === 0) {
        ctx.strokeStyle = RC_BUMPER;
        ctx.lineWidth = 2;
        courtCircle(ctx, cam, b.x, b.y, RALLY_BUMPER_R);
        ctx.stroke();
      }
      continue;
    }
    ctx.fillStyle = "#3B2A6B";
    courtCircle(ctx, cam, b.x, b.y, RALLY_BUMPER_R);
    ctx.fill();
    ctx.fillStyle = RC_BUMPER;
    courtCircle(ctx, cam, b.x, b.y, RALLY_BUMPER_R, 22);
    ctx.fill();
  }

  // The paddle: a capsule over the sim's box (its top edge at the paddle line, RALLY_PADDLE_H deep).
  const pw = rallyPaddleWOf(state);
  const py = rallyPaddleY(state);
  const a = courtAt(cam, state.paddleX - pw / 2, py, 6);
  const b = courtAt(cam, state.paddleX + pw / 2, py + RALLY_PADDLE_H, 0);
  ctx.save();
  ctx.shadowColor = "rgba(120,240,255,0.8)";
  ctx.shadowBlur = reducedMotion() ? 0 : 18;
  ctx.fillStyle = "rgba(120,240,255,0.25)";
  ctx.beginPath();
  ctx.ellipse((a.x + b.x) / 2, b.y + 2, (b.x - a.x) / 2 + 6, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const body = ctx.createLinearGradient(0, a.y, 0, b.y);
  body.addColorStop(0, "#FFFFFF");
  body.addColorStop(1, RC_PADDLE);
  ctx.fillStyle = body;
  ctx.beginPath();
  const ph = b.y - a.y;
  if (typeof ctx.roundRect === "function") ctx.roundRect(a.x, a.y, b.x - a.x, ph, ph / 2);
  else ctx.rect(a.x, a.y, b.x - a.x, ph);
  ctx.fill();

  // The balls: each a sphere of the sim's radius resting on the court, its shadow under it.
  const R = state.place ? RALLY_V16_BALL_R : RALLY_BALL_R;
  const ball = (x: number, y: number, colour: string, core: string) => {
    const shadow = courtAt(cam, x, y);
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(shadow.x, shadow.y, R * shadow.s * 0.9, R * shadow.s * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    const s = rallyBallOnScreen(cam, x, y, R);
    retroBall(ctx, s.x, s.y, s.r, colour, core);
  };
  for (const g of state.golds) ball(g.x / 256, g.y / 256, RC_GOLD, "#FFF6C8");
  const serveLeft = (state.relaunch ?? 0) > state.tick ? (state.relaunch ?? 0) - state.tick : 0;
  const main = rallyMainBall(state);
  if (ended && !won && k > 0) {
    // The loss: the last ball skips on past the paddle.
    ball(state.x / 256 + 30 * k, Math.min(cam.yN - R, state.y / 256 + 50 * k), main.colour, main.core);
  } else if (!(ended && won) && (serveLeft === 0 || Math.floor(serveLeft / 8) % 2 === 0)) {
    ball(state.x / 256, state.y / 256, main.colour, main.core);
  }
  if (ended && !won) {
    ctx.fillStyle = RC_LOST_DIM;
    ctx.globalAlpha = Math.min(1, k);
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.globalAlpha = 1;
  }
}

/* ============================ Words, HUD and finishes ============================ */

function drawOverlay(ctx: Ctx, state: RallyState, cam: RallyCourtCam, size: CanvasSize): void {
  const W = cam.W;
  const { ended, won } = rallyCourtEnd(state);
  const k = ended ? finishProgress(ctx, "rally-over", state.tick, true) ?? 1 : 0;
  const corner = rallyV16Corner(W);
  const last = latestPlace(state);
  // The corner plates (+3 CORNER), upright at each pad's middle; gold while just struck.
  for (const side of state.atk ? [] : [0, 1]) {
    const c = courtAt(cam, side ? W - corner.w / 2 : corner.w / 2, (cam.yF + corner.y) / 2);
    const lit = !!last && last.kind === RALLY_V16_KIND_CORNER && (side ? last.x >= W / 2 : last.x < W / 2);
    const pw = Math.max(44, corner.w * c.s * 0.62);
    plate(ctx, c.x, c.y - 10, pw, 30, lit ? RC_GOLD : "rgba(4,12,26,0.92)", lit ? "#FFF6C8" : RC_EDGE);
    retroText(ctx, `+${RALLY_V16_CORNER_PTS}`, c.x, c.y - 10, 16, lit ? "#1A1200" : RETRO_WHITE, "center");
    retroText(ctx, "CORNER", c.x, c.y + 16, 12, lit ? RC_GOLD : "#BFEFFF", "center");
  }
  // The pads' +2 (upright, on each pad).
  for (const spot of state.live ?? []) {
    const left = rallyTargetLeft(state.spots ?? [], spot);
    const c = courtAt(cam, left + RALLY_TARGET_W / 2, cam.yF, RALLY_FAR_WALL_H / 2 - 1);
    retroText(ctx, `+${state.atk ? RALLY_SETUP_PTS : RALLY_V16_PAD_PTS}`, c.x, c.y, 12, RETRO_WHITE, "center");
  }
  // rallyRev 17: each finish's points on its panel, and a white ring on a gold ball whose chance is lit.
  const lit = !!state.atk && rallyAttackLit(state);
  for (const p of rallyFinishPanels(state)) {
    const c = courtAt(cam, p.left + p.w / 2, cam.yF, RALLY_FAR_WALL_H / 2 - 1);
    retroText(ctx, `+${p.pts}`, c.x, c.y, 12, lit ? RETRO_WHITE : p.colour, "center", 3);
  }
  if (state.atk) for (const g of state.golds) {
    if (!g.lit) continue;
    const s = rallyBallOnScreen(cam, g.x / 256, g.y / 256, RALLY_V16_BALL_R);
    ctx.strokeStyle = RETRO_WHITE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // The live gold targets' +5 over them.
  (state.bonus ?? []).forEach((t, n) => {
    if (!rallyBonusLive(state, n, state.tick)) return;
    const c = courtAt(cam, t.x, t.y - RALLY_V10_BONUS_R, 26);
    retroText(ctx, `+${RALLY_V16_TARGET_PTS}`, c.x, c.y, 13, RC_GOLD, "center");
  });

  // The landing word beside the latest placement (CORNER +3, PAD +2, TARGET +5, +1).
  if (last && !ended && state.atk) {
    const [word, colour] =
      last.kind === RALLY_KIND_SETUP ? [`SETUP +${RALLY_SETUP_PTS}`, "#FF8BE6"]
      : last.kind === RALLY_KIND_STANDARD ? [`FINISH +${RALLY_FINISH_PTS.standard}`, RC_EDGE]
      : last.kind === RALLY_KIND_DIFFICULT ? [`FINISH +${RALLY_FINISH_PTS.difficult}`, RC_GOLD]
      : last.kind === RALLY_KIND_MISSED ? ["MISSED", RETRO_WHITE] : ["", RETRO_WHITE];
    const at = courtAt(cam, Math.max(110, Math.min(W - 110, last.x)), corner.y + 70);
    retroText(ctx, word!, at.x, at.y - (reducedMotion() ? 0 : last.age * 0.3), 15, colour!, "center", 3);
  } else if (last && !ended) {
    const word = last.kind === RALLY_V16_KIND_CORNER ? `CORNER +${RALLY_V16_CORNER_PTS}` : last.kind === RALLY_V16_KIND_PAD ? `PAD +${RALLY_V16_PAD_PTS}` : last.kind === RALLY_V16_KIND_TARGET ? `TARGET +${RALLY_V16_TARGET_PTS}` : `+${RALLY_V16_PLAIN_PTS}`;
    const colour = last.kind === RALLY_V16_KIND_PAD ? "#FF8BE6" : last.kind === RALLY_V16_KIND_TARGET ? RC_GOLD : RC_EDGE;
    const at = courtAt(cam, Math.max(110, Math.min(W - 110, last.x)), corner.y + 70);
    const lift = reducedMotion() ? 0 : last.age * 0.3;
    ctx.globalAlpha = reducedMotion() ? 1 : Math.min(1, (PLACE_SHOW - last.age) / 14);
    retroText(ctx, word, at.x, at.y - lift, 15, colour, "center", 3);
    ctx.globalAlpha = 1;
  }

  // The serve countdown over a lost ball; the lives left by the paddle's end of the court.
  const serveLeft = (state.relaunch ?? 0) > state.tick ? (state.relaunch ?? 0) - state.tick : 0;
  if (serveLeft > 0 && !ended) {
    const s = rallyBallOnScreen(cam, state.x / 256, state.y / 256, RALLY_V16_BALL_R);
    retroText(ctx, String(Math.ceil((serveLeft * 3) / RALLY_V13_RELAUNCH)), s.x, s.y - s.r - 18, 14, RETRO_WHITE, "center", 3);
  }
  const lives = state.lives ?? 0;
  const near = courtAt(cam, 24, cam.yN - 22);
  for (let i = 0; i < lives; i++) retroBall(ctx, near.x + i * 16, near.y, 5, rallyMainBall(state).colour, rallyMainBall(state).core);

  // The HUD strip over the far wall: only what scores, POINTS and STREAK (gold from 5). Joe's review of #761 (18 Dec
  // 2026): no GOLD count, since gold-ball returns no longer score (a gold target's +5 is in POINTS).
  const streak = state.streak ?? 0;
  if (state.atk) {
    const points = rallyAttackParts(state)!.reduce((n, p) => n + p.points, 0);
    const finishes = state.atk.standards + state.atk.difficults;
    chips(ctx, size.width, [["POINTS", points, RC_EDGE]], [["FINISHES", finishes, lit ? RC_GOLD : RETRO_WHITE]]);
    bank(ctx, ctx, "rally", state.tick, ended, size.width, size.height, state.atk.doneAt ? "ALL 200" : won ? "MINUTE PLAYED" : "", [
      { label: "FINISHES", value: finishes },
      { label: "SETUPS", value: state.atk.setups },
    ], RC_EDGE);
    return;
  }
  chips(ctx, size.width, [["POINTS", rallyV16Points(state), RC_EDGE]], [["STREAK", streak, streak >= 5 ? RC_GOLD : RETRO_WHITE]]);

  // The finishes.
  if (ended && won) {
    const t = (state.bonus ?? []).at(-1);
    const at = courtAt(cam, t?.x ?? W / 2, t?.y ?? cam.yF + 120);
    if (!reducedMotion() && k < 1) {
      ctx.strokeStyle = RC_GOLD;
      ctx.lineWidth = 3;
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const r0 = 18 + 40 * k;
        const r1 = r0 + 30 + 40 * k;
        ctx.globalAlpha = 1 - k * 0.6;
        ctx.beginPath();
        ctx.moveTo(at.x + Math.cos(ang) * r0, at.y + Math.sin(ang) * r0);
        ctx.lineTo(at.x + Math.cos(ang) * r1, at.y + Math.sin(ang) * r1);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = RC_GOLD;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(at.x, at.y, 40 + 20 * Math.min(1, k), 0, Math.PI * 2);
    ctx.stroke();
    const s = rallyBallOnScreen(cam, t?.x ?? W / 2, t?.y ?? cam.yF + 120, RALLY_V16_BALL_R);
    retroBall(ctx, s.x, s.y, s.r, RC_BALL, "#FFE2C0");
    retroText(ctx, `TARGET +${RALLY_V16_TARGET_PTS}`, at.x, at.y + 72, 15, RC_GOLD, "center", 3);
  }
  bank(ctx, ctx, "rally", state.tick, ended, size.width, size.height, won ? "MINUTE PLAYED" : "", [
    { label: "POINTS", value: rallyV16Points(state) },
    { label: "BEST STREAK", value: state.bestStreak ?? 0 },
  ], RC_EDGE);
}

/** rallyRev 16's whole court on a 2D canvas, in the box's CSS px. */
export function drawRallyCourt(ctx: Ctx, state: RallyState, size: CanvasSize): void {
  const cam = rallyCamFor(state, size);
  withRetroTextFloor(size.width, size.height, () => {
    drawWorld(ctx, state, cam, size);
    drawOverlay(ctx, state, cam, size);
  });
}

/** The words, plates, HUD and finishes alone, over the 3D view (the stage clears the 2D canvas first). */
export function drawRallyCourtOverlay(ctx: Ctx, state: RallyState, size: CanvasSize): void {
  const cam = rallyCamFor(state, size);
  withRetroTextFloor(size.width, size.height, () => {
    const { ended, won } = rallyCourtEnd(state);
    if (ended && !won) {
      // The loss's red near edge and dim over the 3D court.
      const k = finishProgress(ctx, "rally", state.tick, true) ?? 1;
      ctx.fillStyle = RC_LOST_DIM;
      ctx.globalAlpha = Math.min(1, k);
      ctx.fillRect(0, 0, size.width, size.height);
      ctx.globalAlpha = 1;
      const l = courtAt(cam, 0, cam.yN);
      const r = courtAt(cam, cam.W, cam.yN);
      ctx.strokeStyle = RC_RED;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(l.x, l.y);
      ctx.lineTo(r.x, r.y);
      ctx.stroke();
    }
    drawOverlay(ctx, state, cam, size);
  });
}

