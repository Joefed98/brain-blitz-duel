import { reducedMotion } from "./art.renderer";
import { fxFlash, fxRing, fxSparks, retroFx, retroRunBanked } from "./retroFx.renderer";
import { rallyEdgeSave } from "./retroMoments";
import { drawRallyCourt } from "./rallyCourt.renderer";
import { drawRallyTable } from "./rallyTable.renderer";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { arcadeFx, drawFxGlow } from "./arcadeFx.renderer";
import { rallyFxFor } from "./arcadeFxGames.renderer";
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import { worldContinuedScene } from "./worldContinued.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { successHud, successFrame, SUCCESS_ACCENTS } from "./success.renderer";
import {
  rallyGame,
  rallyPaddleW,
  rallyTargetLeft,
  rallyTotalHits,
  RALLY_BALL_R,
  RALLY_BUMPER_R,
  RALLY_GOLD_POINTS,
  RALLY_HUD_H,
  RALLY_PADDLE_H,
  rallyPaddleY,
  rallyWorldH,
  RALLY_REV,
  RALLY_TARGET_POINTS,
  RALLY_TARGET_W,
  RALLY_WALL,
  RALLY_WORLD_W,
  RALLY_V10_BONUS_COUNT,
  rallyBonusLife,
  rallyBonusPtsOf,
  RALLY_V10_BONUS_R,
  rallyBonusCount,
  rallyLivesOf,
  RALLY_V13_LIVES,
  RALLY_V13_RELAUNCH,
  rallyBonusNow,
  rallyWorldW,
  RALLY_V11_EXP,
  type RallyState, rallyBumperFromTick, rallyPaddleWOf, RALLY_RUN_TICKS } from "./rally";
import { px, type ArcadeGame, type ArcadeInputEvent, type CanvasSize } from "./engine";
import type { BandFields } from "./scoreBands";
import {
  drawRetroTrail,
  pixelRect,
  pixelShape,
  retroBall,
  retroBloom,
  retroBurst,
  retroClock,
  retroEventAge,
  retroPaddle,
  retroHud,
  retroScreen,
  retroText,
  retroTrail,
  RETRO_WHITE,
} from "./retro.renderer";
import { addPop, blob, drawPops, glow, linear, rise } from "./polishA1.renderer";

export const COURT = "#1F6F8B";
// Tuning D: a near-black court so the ball, paddle and lights carry the screen.
const COURT_DIM = "#06141A";
const FLOOR_A = "#020507";
const FLOOR_B = "#04080B";
export const PADDLE = "#3DFFE0";
const GOLD = "#FFD84A";
export const PAD = "#FF6FD8";
const BUMPER = "#B49CFF";
/** The blue ball's hottest colour (a warm red, apart from the crash flash's pink-red). */
const HEAT_RED = "#FF3A24";

function draw(ctx: CanvasRenderingContext2D, state: RallyState, size: CanvasSize): void {
  // rallyRev 16 (the Retro redesign): the neon table through its own camera, fitted to the box (rallyCourt.renderer.ts).
  if (state.atk) return drawRallyTable(ctx, state, size);
  if (state.place) return drawRallyCourt(ctx, state, size);
  retroScreen(ctx, size, rallyWorldW(state), rallyWorldH(state), "stretch", (c) => arcadeFx(c, rallyFxFor(state), state, () => drawWorld(c, state, ctx)));
}
function drawReveal(ctx: CanvasRenderingContext2D, state: RallyState, size: CanvasSize): void {
  if (state.atk) return drawRallyTable(ctx, state, size, true);
  if (state.place) return drawRallyCourt(ctx, state, size);
  retroScreen(ctx, size, rallyWorldW(state), rallyWorldH(state), "stretch", (c) => arcadeFx(c, rallyFxFor(state), state, () => drawWorld(c, state, ctx, false)));
}

/**
 * The arena floor and markings, drawn once per canvas size into a cached layer:
 * a checkered pixel floor, a neon grid, the centre line and circle, service
 * boxes and the baseline under the paddle. Flat floor paint only — nothing
 * here is something a ball can hit.
 */
const courts = new WeakMap<CanvasRenderingContext2D, { key: string; layer: ArtCanvas }>();
function courtLayer(ctx: CanvasRenderingContext2D, RALLY_WORLD_H: number, RALLY_WORLD_W = 390): ArtCanvas | null {
  const t = ctx.getTransform();
  const sx = Math.max(1, Math.abs(t.a));
  const sy = Math.max(1, Math.abs(t.d));
  // rallyRev 6: the court's height is part of the key (the taller court has its own layer).
  const key = `${sx.toFixed(3)}x${sy.toFixed(3)}:${RALLY_WORLD_W}x${RALLY_WORLD_H}`;
  const old = courts.get(ctx);
  if (old && old.key === key) return old.layer;
  const layer = artCanvas(Math.ceil(RALLY_WORLD_W * sx), Math.ceil(RALLY_WORLD_H * sy));
  const c = layer && (artContext(layer) as CanvasRenderingContext2D | null);
  if (!layer || !c) return null;
  c.scale(sx, sy);
  paintCourt(c, RALLY_WORLD_H, RALLY_WORLD_W);
  courts.set(ctx, { key, layer });
  return layer;
}

/** The court layer's paint (world units). `marks` false leaves out the court's lines and brackets (the floor alone). */
function paintCourt(c: CanvasRenderingContext2D, RALLY_WORLD_H: number, RALLY_WORLD_W: number, marks = true): void {
  const RALLY_PADDLE_Y = rallyPaddleY({ worldH: RALLY_WORLD_H });
  const top = RALLY_HUD_H + RALLY_WALL;
  const left = RALLY_WALL;
  const right = RALLY_WORLD_W - RALLY_WALL;
  const tile = 26;
  // Checkered floor.
  for (let y = top; y < RALLY_WORLD_H; y += tile) {
    for (let x = left; x < right; x += tile) {
      c.fillStyle = ((x - left) / tile + (y - top) / tile) % 2 === 0 ? FLOOR_A : FLOOR_B;
      c.fillRect(Math.round(x), Math.round(y), Math.min(tile, right - x), tile);
    }
  }
  // Polish A1: a deep blue glow behind the court (the checker floor stays faint under it), settling
  // back to the floor's own dark over the last stretch, where the screen fill takes over.
  blob(c, RALLY_WORLD_W / 2, (top + RALLY_PADDLE_Y) / 2, RALLY_WORLD_W * 0.75, "#123A8C", 0.42, 1.55);
  blob(c, RALLY_WORLD_W / 2, (top + RALLY_PADDLE_Y) / 2, RALLY_WORLD_W * 0.38, "#1E5FC0", 0.16, 1.3);
  blob(c, RALLY_WORLD_W / 2, top + 10, RALLY_WORLD_W * 0.5, "#7A2C8C", 0.12, 0.5);
  // The court surface (3 Nov 2026, Joe's audit; display only): a hard court in deep teal-blue set inside the
  // walls, its own white lines round it, and a soft neon glow along every wall's inner edge so the court's edge reads.
  const inset = 12;
  const courtTop = top + inset;
  const courtBottom = RALLY_PADDLE_Y + RALLY_PADDLE_H + 10;
  c.fillStyle = linear(c, 0, courtTop, 0, courtBottom, [[0, "rgba(22,64,112,0.55)"], [1, "rgba(14,86,110,0.6)"]]);
  c.fillRect(left + inset, courtTop, right - left - 2 * inset, courtBottom - courtTop);
  c.fillStyle = "rgba(230,250,255,0.8)";
  c.fillRect(left + inset, courtTop, right - left - 2 * inset, 2);
  c.fillRect(left + inset, courtTop, 2, courtBottom - courtTop);
  c.fillRect(right - inset - 2, courtTop, 2, courtBottom - courtTop);
  paintCourtFinish(c, left + inset, courtTop, right - left - 2 * inset, courtBottom - courtTop);
  for (const [x0, dir] of [[left, 1], [right, -1]] as const) {
    c.fillStyle = linear(c, x0, 0, x0 + dir * 22, 0, [[0, "rgba(61,255,224,0.32)"], [1, "rgba(61,255,224,0)"]]);
    c.fillRect(dir > 0 ? x0 : x0 - 22, top, 22, RALLY_WORLD_H - top);
  }
  c.fillStyle = linear(c, 0, top, 0, top + 22, [[0, "rgba(255,111,216,0.3)"], [1, "rgba(255,111,216,0)"]]);
  c.fillRect(left, top, right - left, 22);
  const fade = Math.min(60, RALLY_WORLD_H - RALLY_PADDLE_Y);
  c.fillStyle = linear(c, 0, RALLY_WORLD_H - fade, 0, RALLY_WORLD_H, [[0, "rgba(2,5,7,0)"], [1, "rgba(2,5,7,0.85)"]]);
  c.fillRect(left, RALLY_WORLD_H - fade, right - left, fade);
  // Neon grid, brighter towards the paddle.
  for (let y = top + tile; y < RALLY_WORLD_H; y += tile) {
    c.fillStyle = `rgba(31,111,139,${(0.06 + 0.16 * ((y - top) / (RALLY_WORLD_H - top))).toFixed(3)})`;
    c.fillRect(left, Math.round(y), right - left, 1);
  }
  for (let x = left + tile; x < right; x += tile) {
    c.fillStyle = "rgba(31,111,139,0.09)";
    c.fillRect(Math.round(x), top, 1, RALLY_WORLD_H - top);
  }
  if (!marks) return;
  // Centre line, centre circle and the two service boxes.
  const mid = Math.round((top + RALLY_PADDLE_Y) / 2);
  c.fillStyle = `${COURT}88`;
  for (let x = left + 6; x < right - 6; x += 16) c.fillRect(x, mid - 1, 8, 2);
  const ring = 34;
  for (let a = 0; a < 48; a++) {
    const ang = (a / 48) * Math.PI * 2;
    c.fillRect(Math.round(RALLY_WORLD_W / 2 + Math.cos(ang) * ring) - 1, Math.round(mid + Math.sin(ang) * ring) - 1, 2, 2);
  }
  // The service lines painted on (the Retro overhaul, 15 Nov 2026): brighter, each with a 1 px shadow under it so the
  // paint sits on the surface.
  c.fillStyle = "rgba(0,8,20,0.45)";
  const shadowBox = 96;
  c.fillRect(Math.round(RALLY_WORLD_W / 2) + 1, mid + 1, 1, shadowBox);
  c.fillRect(left + 30, mid + shadowBox + 2, right - left - 60, 1);
  c.fillRect(left + 30, mid - shadowBox, right - left - 60, 1);
  c.fillStyle = "rgba(225,245,255,0.62)";
  const box = 96;
  c.fillRect(Math.round(RALLY_WORLD_W / 2) - 1, mid + 1, 2, box);
  c.fillRect(left + 30, mid + box, right - left - 60, 2);
  c.fillRect(Math.round(RALLY_WORLD_W / 2) - 1, mid - box - 1, 2, box);
  c.fillRect(left + 30, mid - box - 2, right - left - 60, 2);
  // Baseline under the paddle (the red danger strip at the bottom edge went with the fill-ins, 17 Oct 2026).
  c.fillStyle = `${COURT}CC`;
  c.fillRect(left, RALLY_PADDLE_Y + RALLY_PADDLE_H + 10, right - left, 2);
  // Corner brackets.
  c.fillStyle = COURT;
  for (const [x, y, dx, dy] of [[left + 4, top + 4, 1, 1], [right - 4, top + 4, -1, 1], [left + 4, RALLY_WORLD_H - 14, 1, -1], [right - 4, RALLY_WORLD_H - 14, -1, -1]] as const) {
    c.fillRect(Math.min(x, x + dx * 14), y, 14, 2);
    c.fillRect(x - (dx < 0 ? 2 : 0), Math.min(y, y + dy * 14), 2, 14);
  }
}

/**
 * The play screen round the court (stage 12 N1, 5 Dec 2026; display only): Rally's own floor (its checker, glow, court
 * surface and grid; no lines or brackets) continued past the board, reflected at its edges so there is no seam. Static.
 */
export function rallyScene(W: number, H: number): (ctx: CanvasRenderingContext2D, view: ArenaSceneView) => void {
  return worldContinuedScene(`rally-floor:${W}x${H}`, (c) => paintCourt(c, H, W, false));
}

/**
 * The court's finish (the Retro overhaul; display only, painted once into the court layer). One hard court in today's
 * teal-blue, rich as a whole (stage 2, Joe: no box on the court): a deeper surface laid in large faint panels (a 2-tone
 * pixel checker, the way a hard court is poured), two soft floodlight pools from the far corners and the light falling
 * away towards the player, the court darkening towards its side lines, a fine grain of lighter and darker specks so it
 * reads as a surface, and a lacquer sheen along the near baseline. The CRT scanlines over it keep it retro. Nothing over
 * the play area is bright: the lines and the ball stay the clearest things on the court.
 */
function paintCourtFinish(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = linear(c, 0, y, 0, y + h, [[0, "rgba(10,56,110,0.62)"], [0.55, "rgba(8,60,100,0.6)"], [1, "rgba(6,70,92,0.62)"]]);
  c.fillRect(x, y, w, h);
  // Large faint panels.
  const panel = 52;
  for (let py = 0; py * panel < h; py++)
    for (let px = 0; px * panel < w; px++) {
      if ((px + py) % 2) continue;
      c.fillStyle = "rgba(120,200,255,0.035)";
      c.fillRect(Math.round(x + px * panel), Math.round(y + py * panel), panel, panel);
    }
  // Two floodlight pools at the far end.
  for (const fx of [x + w * 0.24, x + w * 0.76]) {
    const pool = c.createRadialGradient(fx, y + h * 0.1, 6, fx, y + h * 0.18, h * 0.42);
    pool.addColorStop(0, "rgba(190,236,255,0.2)");
    pool.addColorStop(0.45, "rgba(150,214,255,0.08)");
    pool.addColorStop(1, "rgba(150,214,255,0)");
    c.fillStyle = pool;
    c.fillRect(x, y, w, h);
  }
  // Darkening towards the side lines.
  for (const [x0, dir] of [[x, 1], [x + w, -1]] as const) {
    c.fillStyle = linear(c, x0, 0, x0 + dir * w * 0.24, 0, [[0, "rgba(0,10,26,0.42)"], [1, "rgba(0,10,26,0)"]]);
    c.fillRect(dir > 0 ? x0 : x0 - w * 0.24, y, w * 0.24, h);
  }
  let v = 0x2a11_5eed | 0;
  const next = () => {
    v = (Math.imul(v, 1103515245) + 12345) | 0;
    return ((v >>> 8) & 0xffff) / 0x10000;
  };
  const specks = Math.round((w * h) / 60);
  for (let i = 0; i < specks; i++) {
    const sx = Math.floor(x + next() * w);
    const sy = Math.floor(y + next() * h);
    c.fillStyle = next() < 0.5 ? "rgba(170,230,255,0.1)" : "rgba(0,10,24,0.24)";
    c.fillRect(sx, sy, next() < 0.15 ? 2 : 1, 1);
  }
  const sheen = c.createLinearGradient(0, y + h - 90, 0, y + h);
  sheen.addColorStop(0, "rgba(140,230,255,0)");
  sheen.addColorStop(0.7, "rgba(140,230,255,0.1)");
  sheen.addColorStop(1, "rgba(140,230,255,0)");
  c.fillStyle = sheen;
  c.fillRect(x, y + h - 90, w, 90);
  c.restore();
}

/** Side walls as neon tubes with running lights (presentation clock; still under reduced motion). */
function drawWalls(ctx: CanvasRenderingContext2D, colour: string, _bloom: number, RALLY_WORLD_H: number, RALLY_WORLD_W = 390, deep = false): void {
  const top = RALLY_HUD_H + RALLY_WALL;
  // The walls are real (the ball bounces off them): soft edges, not neon tubes round the court
  // (17 Oct 2026, display only); they still turn gold on a milestone.
  const soft = `${colour}70`;
  pixelRect(ctx, RALLY_WALL - 2, top - 2, RALLY_WORLD_W - 2 * RALLY_WALL + 4, 2, soft);
  pixelRect(ctx, RALLY_WALL - 2, top - 2, 2, RALLY_WORLD_H, soft);
  pixelRect(ctx, RALLY_WORLD_W - RALLY_WALL, top - 2, 2, RALLY_WORLD_H, soft);
  // The wall casing outside the play area: dark panels with rivets and lights.
  pixelRect(ctx, 0, top - 2, RALLY_WALL - 2, RALLY_WORLD_H, COURT_DIM);
  pixelRect(ctx, RALLY_WORLD_W - RALLY_WALL + 2, top - 2, RALLY_WALL - 2, RALLY_WORLD_H, COURT_DIM);
  pixelRect(ctx, 0, RALLY_HUD_H, RALLY_WORLD_W, RALLY_WALL - 2, COURT_DIM);
  const t = retroClock();
  const run = t === 0 ? -1 : Math.floor(t / 90) % 24;
  // rallyRev 10: lights the whole of its longer walls.
  const lights = deep ? Math.ceil((RALLY_WORLD_H - top) / 24) : 24;
  for (let i = 0; i < lights; i++) {
    const y = top + 10 + i * 24;
    const lit = i === run || i === (run + 12) % 24;
    if (lit) {
      // Polish A1: the running lights glow as they pass.
      glow(ctx, GOLD, 3, y + 2, 8, 10, 0.7);
      glow(ctx, GOLD, RALLY_WORLD_W - 3, y + 2, 8, 10, 0.7);
    }
    pixelRect(ctx, 2, y, 2, 4, lit ? GOLD : `${COURT}AA`);
    pixelRect(ctx, RALLY_WORLD_W - 4, y, 2, 4, lit ? GOLD : `${COURT}AA`);
  }
}

/** Rev 2: a target pad set into the far wall; the ball scores it by touching the wall within its span. */
export function drawPad(ctx: CanvasRenderingContext2D, left: number, bloom: number, blink: boolean): void {
  const top = RALLY_HUD_H + RALLY_WALL;
  // Polish A1: a soft magenta light under the pad. 3 Nov 2026 (Joe's audit; display only): the pad is drawn twice
  // as deep and brighter, up into the far wall's casing, with its light spilling onto the court. Its width is its
  // scoring span (the ball scores it by touching the far wall within it), unchanged.
  glow(ctx, PAD, left + RALLY_TARGET_W / 2, top + 2, RALLY_TARGET_W * 1.1, 26, 0.75);
  pixelRect(ctx, left, top - 12, RALLY_TARGET_W, 12, blink ? RETRO_WHITE : PAD, bloom + 4);
  pixelRect(ctx, left + 3, top - 9, RALLY_TARGET_W - 6, 6, "#5A1050");
  pixelRect(ctx, left + 3, top - 12, RALLY_TARGET_W - 6, 2, "#FFD6F4");
  retroText(ctx, `+${RALLY_TARGET_POINTS}`, left + RALLY_TARGET_W / 2, top + 4, 10, PAD, "center", 3);
}

/** Rev 2: the round bumper post, drawn exactly as its bounce circle. */
export function drawBumper(ctx: CanvasRenderingContext2D, x: number, y: number, flash: boolean, bloom: number): void {
  const r = RALLY_BUMPER_R;
  pixelShape(ctx, x, y, r, 2, (dx, dy) => {
    const d = dx * dx + dy * dy;
    if (d > r * r) return null;
    if (d > (r - 3) * (r - 3)) return flash ? RETRO_WHITE : BUMPER;
    return d < (r * 0.4) ** 2 ? (flash ? BUMPER : RETRO_WHITE) : "#3A2A6E";
  });
  if (bloom > 0 && !reducedMotion()) {
    ctx.save();
    ctx.globalAlpha = flash ? 0.5 : 0.18;
    ctx.strokeStyle = BUMPER;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r + 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawWorld(ctx: CanvasRenderingContext2D, state: RallyState, key: CanvasRenderingContext2D, crashIndicator = true): void {
  // rallyRev 6: the taller court's height and paddle line (the original 620 / 560 otherwise).
  const RALLY_WORLD_H = rallyWorldH(state);
  const RALLY_PADDLE_Y = rallyPaddleY(state);
  // rallyRev 10: the wider court (390 otherwise).
  const RALLY_WORLD_W = rallyWorldW(state);
  const deep = !!state.exp;
  const reward=successFrame(ctx,{id:'rally',tick:state.tick,count:rallyTotalHits(state),every:10,colour:GOLD,width:RALLY_WORLD_W,height:RALLY_WORLD_H,point:{x:px(state.x),y:RALLY_PADDLE_Y-4,shape:'spark'},hud:{x:14,y:26,text:`RALLY ${state.hits}`}});
  // The blue ball warms with the rally: white, then orange from 10 returns, red from 20 (Joe's phone notes,
  // 27 Oct 2026: no yellow step, so it never reads as a gold ball). Look only, every revision.
  const heat=reward.chain>=20?HEAT_RED:reward.chain>=10?SUCCESS_ACCENTS.orange:RETRO_WHITE;
  const bloom = retroBloom();
  const layer = courtLayer(ctx, RALLY_WORLD_H, RALLY_WORLD_W);
  if (layer) ctx.drawImage(layer as CanvasImageSource, 0, 0, RALLY_WORLD_W, RALLY_WORLD_H);
  drawWalls(ctx, !reducedMotion() && reward.milestoneAge < 30 ? GOLD : COURT, bloom, RALLY_WORLD_H, RALLY_WORLD_W, deep);

  // rallyRev 10's pads are today's, drawn as today.
  if (state.rev === RALLY_REV) for (const spot of state.live ?? []) drawPad(ctx, rallyTargetLeft(state.spots ?? [], spot), bloom, false);
  if (deep) drawBonusTarget(ctx, state, key, crashIndicator);
  if (state.rev === RALLY_REV) {
    // The pad that was just struck flashes where it was, under a fading pink light.
    if ((state.struckTick ?? 0) > 0 && state.tick - (state.struckTick ?? 0) < 18 && !reducedMotion()) {
      const left = state.struckLeft ?? 0;
      const p = (state.tick - (state.struckTick ?? 0)) / 18;
      lightUp(ctx, left + RALLY_TARGET_W / 2, RALLY_HUD_H + RALLY_WALL, PAD, 46 + 24 * p, 0.75 * (1 - p));
      retroBurst(ctx, left + RALLY_TARGET_W / 2, RALLY_HUD_H + RALLY_WALL, p, PAD, 22);
    }
    // The first bumper from 30 s; rallyRev 5's second from 45 s (a level's own times, as the sim reads them:
    // rallyBumperFromTick). Only the one the latest bounce came off flashes.
    const bounced = retroEventAge(key, "rally-bumper", false);
    const posts: [{ x: number; y: number } | undefined, number][] = [[state.bumper, rallyBumperFromTick(state, 0)], [state.bumper2, rallyBumperFromTick(state, 1)]];
    posts.forEach(([bumper, from], i) => {
      if (!bumper) return;
      const until = from - state.tick;
      if (until <= 0) {
        const flash = !reducedMotion() && bounced < 160 && (state.bumped ?? 0) === i;
        drawBumper(ctx, bumper.x, bumper.y, flash, bloom);
      } else if (until <= 120) {
        // Two seconds' warning: a blinking outline where the bumper will appear (it does not bounce yet).
        const on = reducedMotion() || Math.floor(until / 10) % 2 === 0;
        if (on) retroText(ctx, "BUMPER", bumper.x, bumper.y - 5, 8, BUMPER, "center");
      }
    });
  }

  const width = rallyPaddleWOf(state);
  // Tuning D: the paddle lights up on every hit (presentation clock, never sim state).
  const hitAge = retroEventAge(key, "rally-hit", false);
  if (!reducedMotion() && hitAge < 260) {
    const p = hitAge / 260;
    lightUp(ctx, state.paddleX, RALLY_PADDLE_Y + RALLY_PADDLE_H / 2, heat === RETRO_WHITE ? PADDLE : heat, width * 0.75 + 12 * p, 0.6 * (1 - p));
  }
  // Polish A1: the paddle's own teal light.
  glow(ctx, PADDLE, state.paddleX, RALLY_PADDLE_Y + RALLY_PADDLE_H / 2, width / 2 + 16, 16, 0.4);
  retroPaddle(ctx, state.paddleX - width / 2, RALLY_PADDLE_Y, width, RALLY_PADDLE_H, PADDLE, "#0E4A44", bloom);
  rallyEffects(ctx, state, width, RALLY_PADDLE_Y);

  state.golds.forEach((ball, i) => {
    const x = px(ball.x);
    const y = px(ball.y);
    drawRetroTrail(ctx, retroTrail(key, state.tick, `g${i}`, x, y, trailLen(state, ball.spin)), RALLY_BALL_R, GOLD);
    glow(ctx, GOLD, x, y, RALLY_BALL_R + 9, RALLY_BALL_R + 9, 0.6);
    retroBall(ctx, x, y, RALLY_BALL_R, GOLD, GOLD);
    if (deep && ball.spun) drawSpin(ctx, x, y, ball.spin ?? 0, state.tick, RETRO_WHITE);
  });

  const bx = px(state.x);
  const by = px(state.y);
  // rallyRev 13: a lost blue ball waits at the serve spot, blinking, with the serve countdown over it.
  const serveLeft = (state.relaunch ?? 0) > state.tick ? (state.relaunch ?? 0) - state.tick : 0;
  if (serveLeft > 0) {
    // The trail is fed the serve spot while the ball waits, so the relaunch carries no pixels from where it was missed.
    retroTrail(key, state.tick, "main", bx, by, 1);
    if (Math.floor(serveLeft / 8) % 2 === 0) retroBall(ctx, bx, by, RALLY_BALL_R, "#7AAAFF");
    retroText(ctx, String(Math.ceil((serveLeft * 3) / RALLY_V13_RELAUNCH)), bx, by - 30, 14, RETRO_WHITE, "center", 3);
  } else if (!state.dead) {
    drawRetroTrail(ctx, retroTrail(key, state.tick, "main", bx, by, trailLen(state, state.spin)), RALLY_BALL_R, heat);
    glow(ctx, heat, bx, by, RALLY_BALL_R + 8, RALLY_BALL_R + 8, 0.45);
  }
  retroBall(ctx, bx, by, RALLY_BALL_R, state.dead && crashIndicator ? "#FF3B5C" : heat);
  if (deep && state.spun && !state.dead) drawSpin(ctx, bx, by, state.spin ?? 0, state.tick, GOLD);
  // Polish A1: "RALLY ×n" above the paddle on each return from the second (the shared layer already
  // calls every tenth), on the presentation clock; a rewind clears it.
  if (crashIndicator) {
    if (rise(key, "rally-hits", state.tick, state.hits) > 0 && state.hits >= 2 && state.hits % 10 !== 0)
      addPop(key, state.paddleX, RALLY_PADDLE_Y - 22, `RALLY ×${state.hits}`, state.hits >= 20 ? HEAT_RED : state.hits >= 10 ? SUCCESS_ACCENTS.orange : PADDLE, 9, 2);
    drawPops(ctx, key, RALLY_WORLD_W);
  }

  // One Retro HUD (3 Nov 2026): the main count top left, one or two counts top right, no "1UP" and no "·"
  // chains. rallyRev 10+ lead with the gold-ball hits (the core's measure), then the pads and gold targets;
  // band rounds (rallyRev 3+) the rally, then gold and pads; older rounds keep their points readout.
  const pulse = { wrapMain: (draw: () => void) => successHud(ctx, "rally", state.tick, 12, 8, draw) };
  if (deep) {
    retroHud(ctx, RALLY_WORLD_W, { text: `GOLD ${state.goldHits}`, colour: GOLD }, [
      { text: `PADS ${state.targetHits ?? 0}`, colour: PAD },
      { text: `TARGETS ${rallyBonusCount(state)}/${RALLY_V10_BONUS_COUNT}`, colour: GOLD },
    ], pulse);
    // rallyRev 13: the blue-ball lives as small balls under the gold count (a spent one dim).
    const lives = rallyLivesOf(state);
    if (lives !== null) for (let i = 0; i < RALLY_V13_LIVES; i++) retroBall(ctx, 18 + i * 18, 34, 5, i < lives ? "#7AAAFF" : "rgba(122,170,255,0.22)");
  } else if ((state as RallyState & BandFields).band) {
    retroHud(ctx, RALLY_WORLD_W, { text: `RALLY ${state.hits}` }, [
      { text: `GOLD ${state.goldHits}`, colour: GOLD },
      { text: `PADS ${state.targetHits ?? 0}`, colour: PAD },
    ], pulse);
  } else {
    const points = state.rev === RALLY_REV
      ? Math.floor(RALLY_GOLD_POINTS * state.goldHits) + RALLY_TARGET_POINTS * (state.targetHits ?? 0)
      : Math.floor(RALLY_GOLD_POINTS * state.goldHits);
    retroHud(ctx, RALLY_WORLD_W, { text: `RALLY ${state.hits}` }, [
      { text: `GOLD ${state.goldHits}`, colour: GOLD },
      { text: `${points} PTS`, colour: GOLD },
    ], pulse);
  }

  if (state.dead && crashIndicator) {
    ctx.fillStyle = "rgba(255,59,92,0.2)";
    ctx.fillRect(0, 0, RALLY_WORLD_W, RALLY_WORLD_H);
  }
  // Stage 12 F4: every run ends on the Retro marquee, the court dimmed and the gold hits, pads (and, from rallyRev 10,
  // the gold targets) counting up; on the live stage only (the reveal's still draws none). Display only.
  if (crashIndicator) {
    retroRunBanked(
      ctx,
      key,
      "rally",
      state.dead || state.tick >= RALLY_RUN_TICKS,
      state.tick,
      rallyWorldW(state),
      rallyWorldH(state),
      [
        { label: "GOLD", value: state.goldHits },
        { label: "PADS", value: state.targetHits ?? 0 },
        ...(deep ? [{ label: "TARGETS", value: rallyBonusCount(state), suffix: `/${RALLY_V10_BONUS_COUNT}` }] : []),
      ],
      { accent: GOLD, delayMs: state.dead ? 200 : 0 },
    );
  }
}

/**
 * rallyRev 10's gold bonus target: three gold rings drawn exactly over its touch circle (the ring's outer
 * edge is RALLY_V10_BONUS_R), a countdown arc round it emptying over its four seconds, "+6" (rallyRev 12: "+5") above
 * it; when struck, a gold burst and its points rising where it was (presentation only, from the stored strike tick).
 */
function drawBonusTarget(ctx: CanvasRenderingContext2D, state: RallyState, key: CanvasRenderingContext2D, live: boolean): void {
  const still = reducedMotion() || arcadeReducedEffects();
  const up = rallyBonusNow(state, state.tick + 1);
  if (up >= 0) {
    const t = state.bonus![up]!;
    const age = state.tick - t.tick;
    const left = 1 - Math.max(0, age) / rallyBonusLife(state);
    const r = RALLY_V10_BONUS_R;
    const appear = still ? 1 : Math.min(1, (age + 1) / 12);
    glow(ctx, GOLD, t.x, t.y, r + 14, r + 14, 0.55 * appear);
    ctx.save();
    ctx.globalAlpha = appear;
    ctx.fillStyle = "#2A1E05";
    ctx.beginPath();
    ctx.arc(t.x, t.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    for (const rr of [r - 1, r - 5]) {
      ctx.beginPath();
      ctx.arc(t.x, t.y, rr, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 3, 0, Math.PI * 2);
    ctx.fill();
    // The countdown: an arc just outside the target, emptying clockwise; it reddens in the last second.
    ctx.strokeStyle = left < 0.25 ? "#FF6B4A" : GOLD;
    ctx.globalAlpha = 0.85 * appear;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(t.x, t.y, r + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left);
    ctx.stroke();
    ctx.restore();
    retroText(ctx, `+${rallyBonusPtsOf(state)}`, t.x, t.y - r - 14, 8, GOLD, "center");
  }
  // The latest strike: a burst and its points rising (render memory never needed: the strike tick is state).
  const at = state.bonusAt ?? 0;
  if (at > 0 && state.tick - at < 40 && live) {
    const n = (state.bonus ?? []).findIndex((t, i) => ((state.bonusHit ?? 0) & (1 << i)) !== 0 && at >= t.tick && at < t.tick + rallyBonusLife(state));
    const t = n >= 0 ? state.bonus![n]! : null;
    if (t) {
      const p = (state.tick - at) / 40;
      if (!still) {
        lightUp(ctx, t.x, t.y, GOLD, 30 + 30 * p, 0.8 * (1 - p));
        retroBurst(ctx, t.x, t.y, p, GOLD, 26);
      }
      retroText(ctx, `+${rallyBonusPtsOf(state)}`, t.x, t.y - 10 - (still ? 0 : 18 * p), 12, GOLD, "center");
    }
  }
  void key;
}

/**
 * rallyRev 11: a curving ball keeps a longer trail (16 frames, 6 otherwise), so the bend of its flight shows as an
 * arc behind it (presentation only; the trail is smaller than the ball, as ever).
 */
function trailLen(state: RallyState, spin: number | undefined): number {
  return (state.exp ?? 0) >= RALLY_V11_EXP && (spin ?? 0) !== 0 ? 16 : 6;
}

/** rallyRev 10: a spun ball's curl: two small dots circling it the way it bends (presentation only). */
function drawSpin(ctx: CanvasRenderingContext2D, x: number, y: number, spin: number, tick: number, colour: string): void {
  const turn = reducedMotion() || arcadeReducedEffects() ? 0 : (tick / 6) * (spin >= 0 ? 1 : -1);
  for (let i = 0; i < 2; i++) {
    const a = turn + i * Math.PI;
    pixelRect(ctx, Math.round(x + Math.cos(a) * (RALLY_BALL_R + 3)) - 1, Math.round(y + Math.sin(a) * (RALLY_BALL_R + 3)) - 1, 2, 2, colour);
  }
}

/** A soft additive light from the shared glow sprite; drawing only. */
function lightUp(ctx: CanvasRenderingContext2D, x: number, y: number, colour: string, radius: number, alpha: number): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  drawFxGlow(ctx, colour, x, y, radius, alpha);
  drawFxGlow(ctx, "#FFFFFF", x, y, radius * 0.35, alpha * 0.6);
  ctx.restore();
}

/** Marks bumper bounces and paddle hits on the presentation clock so they flash (render memory only). */
const lastBounces = new WeakMap<CanvasRenderingContext2D, number>();
const lastHits = new WeakMap<CanvasRenderingContext2D, { tick: number; hits: number }>();
function drawTracked(ctx: CanvasRenderingContext2D, state: RallyState, size: CanvasSize): void {
  const before = lastBounces.get(ctx) ?? state.bounces ?? 0;
  lastBounces.set(ctx, state.bounces ?? 0);
  retroEventAge(ctx, "rally-bumper", (state.bounces ?? 0) > before);
  const hits = rallyTotalHits(state);
  const seen = lastHits.get(ctx);
  // A rewind (new run or replay) or the first frame never fires.
  lastHits.set(ctx, { tick: state.tick, hits });
  retroEventAge(ctx, "rally-hit", !!seen && state.tick > seen.tick && hits > seen.hits);
  draw(ctx, state, size);
}

export const rallyArtGame: ArcadeGame<RallyState, ArcadeInputEvent | null> = { ...rallyGame, draw: drawTracked };
export const rallyRevealGame = { draw: drawReveal };

/**
 * Rally's in-world moments (the Retro overhaul, stage 2; display only): a return on the paddle's last 4 px throws sparks
 * off that end (an edge save), and a curling return draws a short white swirl behind the ball as it leaves.
 */
function rallyEffects(ctx: CanvasRenderingContext2D, state: RallyState, width: number, paddleY: number): void {
  const fx = retroFx(ctx, "rally", state.tick);
  // Each return flashes the paddle's face in the ball's colour (blue, or gold for a gold ball).
  fx.rise("blueRet", state.hits, () => ({ x: state.paddleX - width / 2, y: paddleY, n: 0, c: "#7FD3FF" }));
  fx.rise("goldRet", state.goldHits, () => ({ x: state.paddleX - width / 2, y: paddleY, n: 0, c: "#FFD84A" }));
  for (const kind of ["blueRet", "goldRet"]) fx.each(kind, 8, (e, age) => fxFlash(ctx, state.paddleX - width / 2, paddleY, width, RALLY_PADDLE_H, age, e.c ?? "#FFFFFF", 0.55));
  fx.rise("returns", state.hits + state.goldHits, () => {
    const edge = rallyEdgeSave(state, width);
    return edge ? { x: edge.x, y: paddleY, n: edge.side } : null;
  });
  fx.each("returns", 16, (e, age) => fxSparks(fx, ctx, e.x, e.y, age, "#FFF4C2", { n: 8, spread: 12, seed: e.tick, up: true }));
  fx.rise("spin", state.spun ?? 0, () => ({ x: state.x / 256, y: state.y / 256, n: state.spin ?? 0 }));
  fx.each("spin", 20, (e, age) => fxRing(fx, ctx, e.x, e.y, 4, 16, age, "#FFFFFF", 1));
}
