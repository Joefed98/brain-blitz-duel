import {portrait,pool,light,shatter,rng} from "./gallery.renderer";
import { chips, finishProgress, bank, fragments } from "./retroRound.renderer";
import { successFrame } from "./success.renderer";
import { courseGhostsNow, drawGhostFigure, nearestCourseGhosts } from "./courseGhosts.renderer";
import { arcadeFx } from "./arcadeFx.renderer";
import { hoverFxFor } from "./arcadeFxGames.renderer";
import { reducedMotion } from './art.renderer';
/** Hover in the Retro Arcade world. Render only; the sim and its bounds are untouched. */
import {
  hoverGame,
  hoverGapTop,
  hoverScroll,
  hoverStarY,
  pillarX,
  HOVER_MOVE_AMP,
  HOVER_STAR_R,
  HOVER_DISC_R,
  HOVER_DISC_X,
  HOVER_IMPULSE,
  HOVER_PILLAR_W,
  HOVER_TALL_H,
  HOVER_WORLD_W,
  HOVER_SHIELD_INVULN,
  HOVER_TERMINAL,
  HOVER_SHIELD_R,
  hoverCentreGrade,
  hoverCentreY,
  hoverFeatureTotals,
  hoverWorldH,
  HOVER_CENTRE_TOL,
  hoverSurvived,
  type HoverState,
} from "./hover";
import type { ArcadeGame, CanvasSize } from "./engine";
import { artCanvas, artContext, deviceLayer, type ArtCanvas } from "./cache.renderer";
import { arcadeReducedEffects } from "../fx/lowEnd";
import { blob } from "./polishA1.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { worldContinuedScene } from "./worldContinued.renderer";
import { pixelRect, pixelShape, retroBloom, retroClock, retroScreen, retroText, retroHudFloorPx, RETRO_FONT, RETRO_RED, RETRO_WHITE } from "./retro.renderer";
import { RETRO_PAYOFF_MS, fxFlash, fxShards, fxSparks, retroFx } from "./retroFx.renderer";
import { hoverScrape } from "./retroMoments";

const FP = 256;
const px = (v: number) => v / FP;
const BARRIER_CYCLES = ["#FF4DFF", "#3DFFE0", "#FFD84A", "#4BFF7A", "#FF9A3C", "#B49CFF"];
const SAUCER = "#FFD84A";
const SAUCER_DARK = "#B8901C";
const DOME = "#5CD0FF";
const barrierCache = new Map<string, ArtCanvas>();

/** Two finite, full-height raster columns; cropped without scaling to each collision box. */
function barrierSprite(w: number, colour: string): ArtCanvas | null {
  const cached = barrierCache.get(colour);
  if (cached) return cached;
  const RH = HOVER_TALL_H + 48;
  const layer = artCanvas(w * 2, RH * 2);
  const c = layer && artContext(layer);
  if (!layer || !c) return null;
  c.scale(2, 2);
  c.fillStyle = colour; c.fillRect(0, 0, w, RH);
  c.fillStyle = "rgba(0,0,0,0.72)"; c.fillRect(0, 0, w, RH);
  // One baked glow pass, clipped by the raster's exact rectangular footprint.
  c.shadowColor = colour; c.shadowBlur = 3;
  for (let y = 0; y < RH; y += 12) {
    c.fillStyle = colour; c.fillRect(0, y, w, 11);
  }
  c.shadowBlur = 0;
  for (let y = 0; y < RH; y += 12) {
    c.fillStyle = Math.floor(y / 12) % 2 ? "rgba(0,0,0,0.38)" : "rgba(0,0,0,0.22)"; c.fillRect(0, y, w, 11);
    c.fillStyle = "rgba(255,255,255,0.55)"; c.fillRect(2, y + 2, w - 4, 1);
    c.fillStyle = "rgba(0,0,0,0.45)"; c.fillRect(w / 2, y + 3, 1, 7);
  }
  // Polish A2 (display only): rounded shading across the column, lit on the left, in shade on the right.
  const shade = c.createLinearGradient(0, 0, w, 0);
  shade.addColorStop(0, "rgba(255,255,255,0.22)");
  shade.addColorStop(0.18, "rgba(255,255,255,0.06)");
  shade.addColorStop(0.55, "rgba(0,0,0,0)");
  shade.addColorStop(1, "rgba(0,0,0,0.42)");
  c.fillStyle = shade; c.fillRect(0, 0, w, RH);
  c.fillStyle = "rgba(255,255,255,0.32)"; c.fillRect(2, 0, 1, RH);
  c.fillStyle = "rgba(0,0,0,0.5)"; c.fillRect(w - 2, 0, 2, RH);
  barrierCache.set(colour, layer);
  return layer;
}

/**
 * Polish A2 (display only): the soft light round a barrier's gap end, a sprite per colour (painted
 * once): a faint halo just past the lip into the gap and down the column's sides, kept dim so it
 * reads as light, never as part of the barrier.
 */
const GLOW_REACH = 7;
const capGlowCache = new Map<string, ArtCanvas | null>();
function capGlowSprite(w: number, colour: string): ArtCanvas | null {
  if (capGlowCache.has(colour)) return capGlowCache.get(colour)!;
  const W = w + GLOW_REACH * 2;
  const H = GLOW_REACH * 3;
  const layer = artCanvas(W * 2, H * 2);
  const c = layer && artContext(layer);
  if (layer && c) {
    c.scale(2, 2);
    const g = c.createRadialGradient(W / 2, 0, 2, W / 2, 0, W / 2);
    g.addColorStop(0, `${colour}AA`);
    g.addColorStop(0.55, `${colour}33`);
    g.addColorStop(1, `${colour}00`);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  }
  capGlowCache.set(colour, layer && c ? layer : null);
  return layer && c ? layer : null;
}

/**
 * The deep space behind the course (display only; Joe's phone notes, 27 Oct 2026: no city), painted once
 * per canvas size into a device layer: a near-black sky with a faint blue lift low down, a soft band of
 * far star dust across it and a field of fixed stars (a few brighter, with a small four-point glint).
 * Seeded, so every phone and the reveal draw the same sky.
 */
export const HOVER_SKY_TOP = "#02030A";
export const HOVER_SKY_MID = "#050817";
export const HOVER_SKY_LOW = "#080B20";
const SPACE_STAR_TONES = ["#FFFFFF", "#CFD8FF", "#A9BDFF", "#FFE9C4"] as const;
function hash(a: number, b: number): number {
  let h = Math.imul((a | 0) ^ Math.imul(b | 0, 0x9e3779b1), 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}
/** Fixed stars over a rectangle (in the layer's own units): density per 1,000 px², seeded. */
function spaceStars(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number, density: number, alpha: number): void {
  const count = Math.round((w * h * density) / 1000);
  for (let k = 0; k < count; k++) {
    const r = hash(seed, k);
    const sx = Math.floor(x + ((r % 10000) / 10000) * w);
    const sy = Math.floor(y + (((r >>> 14) % 10000) / 10000) * h);
    const bright = r % 23 === 0;
    c.globalAlpha = Math.min(1, alpha * (0.35 + ((r >>> 5) % 50) / 60) * (bright ? 1.6 : 1));
    c.fillStyle = SPACE_STAR_TONES[(r >>> 9) % SPACE_STAR_TONES.length]!;
    c.fillRect(sx, sy, bright ? 2 : 1, bright ? 2 : 1);
    if (bright) {
      // A small four-point glint on the brightest.
      c.globalAlpha *= 0.45;
      c.fillRect(sx - 2, sy, 2, 1);
      c.fillRect(sx + 2, sy + 1, 2, 1);
      c.fillRect(sx, sy - 2, 1, 2);
      c.fillRect(sx + 1, sy + 2, 1, 2);
    }
  }
  c.globalAlpha = 1;
}
function paintNight(c: CanvasRenderingContext2D, H: number, idx = 0): void {
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, HOVER_SKY_TOP);
  sky.addColorStop(0.55, HOVER_SKY_MID);
  sky.addColorStop(1, HOVER_SKY_LOW);
  c.fillStyle = sky;
  c.fillRect(0, 0, HOVER_WORLD_W, H);
  // A faint band of far star dust across the sky, top left to lower right.
  c.save();
  c.translate(HOVER_WORLD_W / 2, H * 0.45);
  c.rotate(0.35);
  const band = c.createLinearGradient(0, -90, 0, 90);
  band.addColorStop(0, "rgba(120,140,255,0)");
  band.addColorStop(0.5, "rgba(120,140,255,0.07)");
  band.addColorStop(1, "rgba(120,140,255,0)");
  c.fillStyle = band;
  c.fillRect(-HOVER_WORLD_W, -90, HOVER_WORLD_W * 2, 180);
  spaceStars(c, -HOVER_WORLD_W, -70, HOVER_WORLD_W * 2, 140, 77, 1.1, 0.5);
  c.restore();
  paintNebula(c, H, idx);
  spaceStars(c, 0, 0, HOVER_WORLD_W, H, 41, 0.9, 0.55);
}

/**
 * The nebula (the polish plan's C1.3, Joe, 20 Nov 2026): soft gas clouds, no pixel blocks, tinted towards the colour of
 * the next gate (`BARRIER_CYCLES`, a new colour every 7 gates, the rule the pillars use), so the sky follows the course.
 * Six layers at most, one per gate colour, each painted once into the sky's device layer. The clouds stop short of the
 * world's top and bottom rows, which stay `HOVER_SKY_TOP` / `HOVER_SKY_LOW`, so the fill meets the world with no seam.
 * Seeded and fixed: every phone and the reveal draw the same sky. Kept dark under the barriers, the saucer and the stars.
 */
const NEB_CLOUDS: readonly (readonly [x: number, y: number, r: number, alpha: number, sy: number, tint: number])[] = [
  [70, 0.2, 150, 0.32, 0.62, 0.35],
  [300, 0.34, 170, 0.26, 0.55, 0.5],
  [180, 0.5, 200, 0.2, 0.5, 0.25],
  [60, 0.68, 140, 0.24, 0.6, 0.55],
  [320, 0.78, 150, 0.22, 0.58, 0.35],
];
/** A hex colour mixed towards another by t (both #RRGGBB). */
function nebMix(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [ar, ag, ab] = p(a);
  const [br, bg, bb] = p(b);
  const c = (x: number, y: number) => Math.round(x + (y - x) * t).toString(16).padStart(2, "0");
  return `#${c(ar!, br!)}${c(ag!, bg!)}${c(ab!, bb!)}`;
}
function paintNebula(c: CanvasRenderingContext2D, H: number, idx: number): void {
  const gate = BARRIER_CYCLES[idx % BARRIER_CYCLES.length] ?? "#3DFFE0";
  for (const [x, yy, r, alpha, sy, tint] of NEB_CLOUDS) {
    const y = yy * H;
    // Keep every cloud's soft edge inside the world (its squashed half-height off the top and bottom rows).
    const half = r * sy;
    const cy = Math.min(H - half - 6, Math.max(half + 6, y));
    blob(c, x, cy, r, nebMix("#2A3C9E", gate, tint), alpha, sy);
  }
  // A brighter heart in the gate's colour, small and low in alpha.
  blob(c, 230, Math.min(H - 70, Math.max(70, H * 0.42)), 90, nebMix("#5A78E0", gate, 0.6), 0.18, 0.7);
}
/** The gate colour index the sky follows: the next gate's (pillar `gates`), as the barriers colour themselves. */
export function hoverSkyIndex(state: HoverState): number {
  return Math.floor(state.gates / 7) % BARRIER_CYCLES.length;
}
function drawNight(ctx: CanvasRenderingContext2D, H: number, idx: number): void {
  deviceLayer(ctx, `hover-space-${H}-${idx}`, (c) => paintNight(c, H, idx));
}

function draw(ctx: CanvasRenderingContext2D, state: HoverState, size: CanvasSize): void {
  if(state.discR)return portrait(ctx,size,HOVER_WORLD_W,height=>
    arcadeFx(ctx,{...hoverFxFor(state),height},state,()=>drawWorld(ctx,state,true,height)));
  retroScreen(ctx, size, HOVER_WORLD_W, hoverWorldH(state), "fit", (c) => arcadeFx(c, hoverFxFor(state), state, () => drawWorld(c, state)));
}
function drawReveal(ctx: CanvasRenderingContext2D, state: HoverState, size: CanvasSize): void {
  retroScreen(ctx, size, HOVER_WORLD_W, hoverWorldH(state), "fit", (c) => arcadeFx(c, hoverFxFor(state), state, () => drawWorld(c, state, false)));
}

/**
 * A faint star field behind the course (display only, every revision): small,
 * dim points drifting left at a twentieth of the course's scroll, keyed to the
 * sim's distance so every phone and the reveal draw the same sky. Kept well
 * under the barriers' and saucer's brightness.
 */
const STAR_COUNT = 90;
const STARS = (() => {
  let v = 0x5eed_4a11 | 0;
  const next = () => {
    v = (Math.imul(v, 1103515245) + 12345) | 0;
    return ((v >>> 8) % 10000) / 10000;
  };
  return Array.from({ length: STAR_COUNT }, (_, i) => ({ x: next() * HOVER_WORLD_W, y: next(), big: i % 9 === 0, a: 0.16 + next() * 0.16 }));
})();
/**
 * A nearer star layer (the Retro overhaul, 15 Nov 2026): fewer, brighter stars drifting at three times the far layer's
 * pace, so the sky has depth as the course scrolls (parallax). Display only, keyed to the sim's distance.
 */
const NEAR_STARS = (() => {
  let v = 0x0b5e_ed77 | 0;
  const next = () => {
    v = (Math.imul(v, 1103515245) + 12345) | 0;
    return ((v >>> 8) % 10000) / 10000;
  };
  return Array.from({ length: 26 }, () => ({ x: next() * HOVER_WORLD_W, y: next(), a: 0.45 + next() * 0.35 }));
})();
function drawNearStars(ctx: CanvasRenderingContext2D, state: HoverState, H: number): void {
  const drift = (state.distance / FP) * 0.15;
  ctx.save();
  for (const star of NEAR_STARS) {
    const x = Math.round((((star.x - drift) % HOVER_WORLD_W) + HOVER_WORLD_W) % HOVER_WORLD_W);
    const y = Math.round(star.y * (H - 4));
    ctx.globalAlpha = star.a;
    ctx.fillStyle = "#EAF0FF";
    ctx.fillRect(x, y, 2, 2);
    ctx.globalAlpha = star.a * 0.4;
    ctx.fillRect(x - 2, y, 1, 2);
    ctx.fillRect(x + 3, y, 1, 2);
  }
  ctx.restore();
}
function drawStarField(ctx: CanvasRenderingContext2D, state: HoverState, H: number): void {
  const drift = (state.distance / FP) * 0.05;
  ctx.save();
  ctx.fillStyle = "#CFC8FF";
  for (const star of STARS) {
    const x = (((star.x - drift) % HOVER_WORLD_W) + HOVER_WORLD_W) % HOVER_WORLD_W;
    ctx.globalAlpha = star.a;
    const s = star.big ? 2 : 1;
    ctx.fillRect(Math.round(x), Math.round(star.y * (H - 2)), s, s);
  }
  ctx.restore();
}

function drawWorld(ctx: CanvasRenderingContext2D, state: HoverState, crashIndicator = true,viewH=hoverWorldH(state)): void {
  const HOVER_WORLD_H = hoverWorldH(state);
  ctx.save();
  if (state.discR) {
    hoverCamera(ctx,state,viewH,viewH);
  }
  if(!state.discR){drawNight(ctx, HOVER_WORLD_H, hoverSkyIndex(state));
  drawStarField(ctx, state, HOVER_WORLD_H);
  drawNearStars(ctx, state, HOVER_WORLD_H);}
  const discLeft = HOVER_DISC_X - (state.discR ?? HOVER_DISC_R);
  gates(ctx,state,HOVER_WORLD_H);
  // hoverRev 9: star chains and shield bubbles in the open space between barriers.
  if (state.xp) {
    drawChains(ctx, state);
    drawPickups(ctx, state);
  }

  // Ordinary passes are rewarded by the barrier itself, not a saucer trace.
  // Feed only each five-gate milestone to the shared burst/edge/HUD reward.
  const reward=successFrame(ctx,{id:'hover',tick:state.tick,count:Math.floor(state.gates/5),every:1,colour:BARRIER_CYCLES[Math.floor(Math.max(0,state.gates-1)/7)%6]??SAUCER,width:HOVER_WORLD_W,height:HOVER_WORLD_H,point:{x:px(HOVER_DISC_X),y:px(state.y),shape:'spark',radius:20},hud:{x:10,y:28,text:`BARRIERS ${state.gates}/${state.totalGates}`}});
  const latest = state.pillars[state.gates - 1];
  const colourAge = latest ? px(state.distance - (latest.x0 + HOVER_PILLAR_W - discLeft)) / px(hoverScroll(state.gates)) : Infinity;
  if(!reducedMotion()&&state.gates>0&&state.gates%7===0&&colourAge<20){ctx.save();ctx.globalAlpha=.22*(1-colourAge/20);ctx.strokeStyle=BARRIER_CYCLES[Math.floor(state.gates/7)%6]??SAUCER;ctx.lineWidth=1;ctx.strokeRect(4,4,HOVER_WORLD_W-8,HOVER_WORLD_H-8);ctx.restore();}
  if (!(state.crashed && crashIndicator)) drawShipLight(ctx, state);
  // hoverRev 9: the saucer blinks while a broken shield keeps it untouchable.
  if ((state.invuln ?? 0) > 0 && !state.crashed) ctx.globalAlpha = reducedMotion() ? 0.7 : Math.floor(state.tick / 4) % 2 ? 0.4 : 0.9;
  // Stage 3 of the Retro overhaul: a run flown to the end lifts the saucer off the top of the screen with a streak
  // under it (the round-end payoff, on the presentation clock while the stage holds the submit; display only).
  const won = hoverSurvived(state);
  const ended = crashIndicator && (won || state.crashed);
  const k = finishProgress(ctx,"hover",state.tick,ended) ?? 0;
  const flyAge = won ? 950*k : null;
  const lift = flyAge === null ? 0 : Math.min(1, flyAge / 900) ** 2 * (px(state.y) + 60);
  if (lift > 0) {
    ctx.save();
    ctx.globalAlpha = 0.7 * Math.max(0, 1 - (flyAge ?? 0) / RETRO_PAYOFF_MS);
    for (let k = 0; k < 4; k++) {
      const x = px(HOVER_DISC_X) - 6 + k * 4;
      const top = px(state.y) - lift + 10;
      const g = ctx.createLinearGradient(0, top, 0, top + Math.min(160, lift));
      g?.addColorStop(0, "rgba(255,226,140,0.9)");
      g?.addColorStop(1, "rgba(255,226,140,0)");
      ctx.fillStyle = g ?? "rgba(255,226,140,0.5)";
      ctx.fillRect(x, top, 2, Math.min(160, lift));
    }
    ctx.restore();
  }
  // Stage 3 PR 4: the other players' ghosts, under the saucer (none unless a room's live stage set a source).
  const ghosts = courseGhostsNow();
  if (ghosts.length) {
    const r = (state.discR ?? HOVER_DISC_R) / 256;
    const ghostState = { ...state, crashed: false } as HoverState;
    for (const g of nearestCourseGhosts(ghosts, state.distance, state.y)) {
      const gx = px(HOVER_DISC_X + g.gx - state.distance);
      const gy = px(g.gy);
      // The player's craft, level, lights steady.
      drawGhostFigure(ctx, g, { x: gx - r, y: gy - r, w: r * 2, h: r * 2 }, (c) => drawSaucerBody(c, ghostState, false, gx, gy, r, 0, SAUCER), 390);
    }
  }
  ctx.save();
  if (state.crashed && crashIndicator) {
    const x=px(HOVER_DISC_X),y=px(state.y);
    shatter(ctx,x,y,k);
    ctx.translate(x+48*k,y-120*k+(HOVER_WORLD_H-y+175)*k*k);
    ctx.rotate(k*9);
    ctx.translate(-x,-y);
  }
  ctx.translate(0, -lift);
  drawSaucer(ctx, state, crashIndicator);
  ctx.restore();
  ctx.globalAlpha = 1;
  if (state.xp && !ended) drawShield(ctx, state);
  hoverEffects(ctx, state);
  ctx.restore();
  const totals = state.xp ? hoverFeatureTotals(state) : null;
  const right: [string,string,string][] = [];
  if(state.totalStars) right.push(["GOLD", (state.stars ?? 0)+"/"+state.totalStars, STAR_GOLD]);
  if(totals) right.push(["CHAINS",(state.chainsDone ?? 0)+"/"+totals.chains,"#9AEFFF"]);
  chips(ctx,HOVER_WORLD_W,[["BARRIERS",state.gates+"/"+state.totalGates]],right.slice(0,1));
  if (right.length > 1) chips(ctx,HOVER_WORLD_W,[],right.slice(1),0,35);
  bank(ctx,ctx,"hover",state.tick,ended,HOVER_WORLD_W,viewH,won?"COURSE COMPLETE":"",
    [{label:"BARRIERS",value:state.gates,suffix:"/"+state.totalGates},{label:"GOLD STARS",value:state.stars??0}],SAUCER);
}

const STAR_GOLD = "#FFD84A";
/**
 * The gap stars' drawn radius: 1.2× their 7 px collection radius (Joe's phone notes, 27 Oct 2026), so 8.4 px,
 * inside the arcade bounds rule's 2 px of the collision circle. Display only: the sim's pickup is unchanged.
 * Since 28 Oct 2026 only the stars in a barrier's gap (drawStar) are drawn larger; chain stars are drawn
 * at their collection radius again (CHAIN_STAR_DRAW_SCALE).
 */
const STAR_DRAW_SCALE = 1.2;
const CHAIN_STAR_DRAW_SCALE = 1;

/** The HUD's gold-star count (display only): taken of the course's gold stars. */
export function hoverGoldHudText(state: Pick<HoverState, "stars" | "totalStars">): string {
  return `GOLD STARS ${state.stars ?? 0}/${state.totalStars ?? 0}`;
}

/** A gold star (hoverRev 2) drawn in 2 px blocks inside its collection circle; gone once taken. */
export function drawStar(ctx: CanvasRenderingContext2D, state: HoverState, pillar: HoverState["pillars"][number], index: number, cx: number): void {
  const starY = hoverStarY(pillar, state.tick);
  if (starY === null || state.starsTaken?.includes(index)) return;
  const r = px(HOVER_STAR_R) * STAR_DRAW_SCALE;
  const cy = px(starY);
  // Polish A2: a soft gold glow round the star (a cached sprite; skipped with reduced effects).
  const glow = !arcadeReducedEffects() ? starGlowSprite() : null;
  if (glow) {
    const pulse = reducedMotion() ? 0.7 : 0.6 + 0.2 * Math.sin(retroClock() / 260 + index);
    ctx.globalAlpha = pulse;
    ctx.drawImage(glow, cx - r * 2.4, cy - r * 2.4, r * 4.8, r * 4.8);
    ctx.globalAlpha = 1;
  }
  if (state.discR) {
    const t = reducedMotion()?0:retroClock()/1800;
    pool(ctx,cx,cy,23+2*Math.sin(t*8),"rgba(255,193,28,.82)");
    ctx.fillStyle=STAR_GOLD;
    for(let j=0;j<24;j++){
      const a = Math.PI*j/12+t;
      ctx.fillRect(Math.round(cx+18*Math.sin(a))-1,Math.round(cy+18*Math.cos(a))-1,2,2);
    }
    pixelShape(ctx,cx,cy,r,1,(x,y)=>{
      const a = Math.atan2(x,-y);
      const angle = Math.abs(Math.atan2(Math.sin(5*a),Math.cos(5*a)))/5;
      if(Math.hypot(x,y)*(Math.cos(angle)+1.48*Math.sin(angle))>r) return null;
      return y<0?"#FFF7AB":STAR_GOLD;
    });
    return;
  }
  const twinkle = reducedMotion() ? 0 : Math.floor(retroClock() / 180) % 4;
  pixelShape(ctx, cx, cy, r, 2, (dx, dy) => {
    // A four-point pixel star: a plus with a filled core.
    const ax = Math.abs(dx), ay = Math.abs(dy);
    if (ax * ax + ay * ay > r * r) return null;
    if (ax <= 2.4 && ay <= 2.4) return RETRO_WHITE;
    if (ax <= 3 || ay <= 3 || ax + ay <= r * 0.8) return STAR_GOLD;
    return null;
  });
  if (twinkle === 0) pixelRect(ctx, cx + r - 1, cy - r - 1, 2, 2, RETRO_WHITE);
}

let starGlow: ArtCanvas | null | undefined;
function starGlowSprite(): ArtCanvas | null {
  if (starGlow !== undefined) return starGlow;
  const layer = artCanvas(48, 48);
  const c = layer && artContext(layer);
  if (layer && c) {
    const g = c.createRadialGradient(24, 24, 2, 24, 24, 24);
    g.addColorStop(0, "rgba(255,216,74,0.75)");
    g.addColorStop(0.45, "rgba(255,190,60,0.28)");
    g.addColorStop(1, "rgba(255,190,60,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 48, 48);
  }
  starGlow = layer && c ? layer : null;
  return starGlow;
}

/** Polish A2: a "+1" in pixel type rising from a star just taken (age recovered from the course's distance). */
function drawStarPlusOne(ctx: CanvasRenderingContext2D, state: HoverState, pillar: HoverState["pillars"][number], index: number, cx: number): void {
  if (!state.starsTaken?.includes(index)) return;
  const starY = hoverStarY(pillar, state.tick);
  if (starY === null) return;
  const passed = px(state.distance - (pillar.x0 + HOVER_PILLAR_W / 2 - HOVER_DISC_X));
  const age = passed / px(hoverScroll(index + 1));
  const span = 40;
  if (!(age >= 0 && age < span)) return;
  const k = age / span;
  ctx.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
  const lift = reducedMotion() ? 10 : 6 + k * 18;
  retroText(ctx, "+1", cx, px(starY) - lift, 14, STAR_GOLD, "center", 4);
  ctx.globalAlpha = 1;
}

/**
 * Moving barrier (hoverRev 2): white rail marks inside the barrier at the two
 * ends of its gap's slide, and arrows on the lips pointing the way it moves.
 * Everything sits on the solid barrier, inside its collision rectangle.
 */
function drawSlideRail(ctx: CanvasRenderingContext2D, left: number, width: number, pillar: HoverState["pillars"][number], tick: number): void {
  const base = px(pillar.gapTop);
  const gap = px(pillar.gapH);
  const amp = px(HOVER_MOVE_AMP);
  const top = px(hoverGapTop(pillar, tick));
  ctx.globalAlpha = 0.8;
  for (const y of [base - amp - 2, base + gap + amp]) {
    for (let x = 2; x < width - 2; x += 4) pixelRect(ctx, left + x, Math.round(y), 2, 2, RETRO_WHITE);
  }
  const rising = hoverGapTop(pillar, tick + 1) < hoverGapTop(pillar, tick);
  const cx = left + width / 2;
  for (const lip of [top - 6, top + gap + 2]) {
    const y = Math.round(lip);
    pixelRect(ctx, cx - 1, rising ? y : y + 2, 2, 2, RETRO_WHITE);
    pixelRect(ctx, cx - 3, rising ? y + 2 : y, 6, 2, RETRO_WHITE);
  }
  ctx.globalAlpha = 1;
}

/** Two-gap barrier (hoverRev 2): white chevrons on the middle block pointing to both gaps. */
function drawForkArrows(ctx: CanvasRenderingContext2D, x: number, wallTop: number, wallBottom: number): void {
  if (wallBottom - wallTop < 24) return;
  const colour = RETRO_WHITE;
  ctx.globalAlpha = 0.7;
  const mid = (wallTop + wallBottom) / 2;
  for (const dir of [-1, 1]) {
    const y = mid + dir * 6;
    pixelRect(ctx, x + 2, Math.round(y), 2, 2, colour);
    pixelRect(ctx, x, Math.round(y + dir * 2), 2, 2, colour);
    pixelRect(ctx, x + 4, Math.round(y + dir * 2), 2, 2, colour);
  }
  ctx.globalAlpha = 1;
}

/** Stacked energy blocks fill the exact pillar rectangle, without a cap or lip. */
export function drawPipe(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  colour: string,
  bloom: number,
  flash: number,
  capAt: "top" | "bottom" | "both",
  /** 0…1: the white pass-through pulse (Tuning D), inside the barrier's own rectangle. */
  pulse = 0,
): void {
  if (h <= 0) return;
  const ends = capAt === "both" ? (["top", "bottom"] as const) : [capAt];
  // Polish A2: the soft light the gap's lip throws into the gap (a cached sprite; reduced effects skip it).
  const glow = !arcadeReducedEffects() ? capGlowSprite(w, colour) : null;
  if (glow) {
    ctx.globalAlpha = 1;
    for (const end of ends) {
      if (end === "bottom") ctx.drawImage(glow, x - GLOW_REACH, y + h - 1, w + GLOW_REACH * 2, GLOW_REACH * 3);
      else {
        ctx.save();
        ctx.translate(0, y + 1);
        ctx.scale(1, -1);
        ctx.drawImage(glow, x - GLOW_REACH, 0, w + GLOW_REACH * 2, GLOW_REACH * 3);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }
  const stamp = barrierSprite(w, colour);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  if (stamp) ctx.drawImage(stamp, 0, 0, w * 2, h * 2, x, y, w, h);
  else {
    pixelRect(ctx, x, y, w, h, "#39114F");
    for (let row = 0; row < h; row += 12)
      pixelRect(ctx, x, y + row, w, Math.min(11, h - row), colour);
  }
  for (let row=0;row<h;row+=12) {
    ctx.fillStyle="rgba(255,255,255,.32)";
    ctx.fillRect(x+4,y+row,4,10);
    ctx.fillStyle="rgba(10,0,38,.4)";
    ctx.fillRect(x+w-8,y+row,6,11);
    ctx.fillRect(x,y+row+10,w,2);
  }
  // Polish A2: a lit cap at the gap end, the colour at full strength brightening to the lip.
  for (const end of ends) {
    const cap = Math.min(8, h);
    const capTop = end === "bottom" ? y + h - cap : y;
    ctx.fillStyle = colour;
    ctx.fillRect(x, capTop, w, cap);
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.fillRect(x, end === "bottom" ? y + h - 3 : y, w, 3);
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(x, end === "bottom" ? capTop : capTop + cap - 1, w, 1);
  }
  ctx.restore();
  ctx.save();
  light(ctx,colour,16);
  for(const end of ends){
    const cy=end==="bottom"?y+h-6:y;
    ctx.fillStyle=colour;ctx.fillRect(x-1,cy,w+2,6);
    ctx.fillStyle="#FFF1FF";ctx.fillRect(x-1,end==="bottom"?cy+4:cy,w+2,2);
  }
  ctx.restore();
  ctx.save();
  // A thin jagged energy trace remains inside the flat facing block edge.
  for (const end of ends) {
    const edge = end === "bottom" ? y + h - 1 : y;
    pixelRect(ctx, x, edge, w, 1, colour);
    for (let column = 2; column < w; column += 6)
      pixelRect(ctx, x + column, end === "bottom" ? edge - 1 : edge + 1, Math.min(3, w - column), 1, RETRO_WHITE);
  }
  if (flash > 0) {
    ctx.globalAlpha = flash * 0.34;
    pixelRect(ctx, x, y, w, h, colour);
    ctx.globalAlpha = 1;
  }
  if (pulse > 0.01) {
    // White wash over the whole barrier, brightest on the lips the saucer slips between.
    ctx.globalAlpha = pulse * 0.42;
    pixelRect(ctx, x, y, w, h, RETRO_WHITE);
    ctx.globalAlpha = pulse * 0.9;
    for (const end of ends) pixelRect(ctx, x, end === "bottom" ? y + h - 4 : y, w, 4, RETRO_WHITE);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/**
 * Polish A2 (display only): a soft gold glow round the saucer and a faint beam under it, both cached
 * sprites, drawn under the saucer's own blocks (the saucer stays exactly its gold). Reduced effects
 * skip them.
 */
let shipLight: ArtCanvas | null | undefined;
function shipLightSprite(): ArtCanvas | null {
  if (shipLight !== undefined) return shipLight;
  const W = 72;
  const H = 96;
  const layer = artCanvas(W * 2, H * 2);
  const c = layer && artContext(layer);
  if (layer && c) {
    c.scale(2, 2);
    const glow = c.createRadialGradient(W / 2, 24, 4, W / 2, 24, 30);
    glow.addColorStop(0, "rgba(255,216,74,0.34)");
    glow.addColorStop(0.5, "rgba(255,200,70,0.14)");
    glow.addColorStop(1, "rgba(255,200,70,0)");
    c.fillStyle = glow;
    c.fillRect(0, 0, W, 56);
    const beam = c.createLinearGradient(0, 30, 0, H);
    beam.addColorStop(0, "rgba(255,226,120,0.11)");
    beam.addColorStop(1, "rgba(255,226,120,0)");
    c.fillStyle = beam;
    c.beginPath();
    c.moveTo(W / 2 - 7, 30);
    c.lineTo(W / 2 + 7, 30);
    c.lineTo(W / 2 + 20, H);
    c.lineTo(W / 2 - 20, H);
    c.closePath();
    c.fill();
  }
  shipLight = layer && c ? layer : null;
  return shipLight;
}
export function drawShipLight(ctx: CanvasRenderingContext2D, state: HoverState): void {
  if (arcadeReducedEffects()) return;
  const sprite = shipLightSprite();
  if (!sprite) return;
  ctx.drawImage(sprite, px(HOVER_DISC_X) - 36, px(state.y) - 24, 72, 96);
}

/** Saucer drawn in 2 px blocks, every block inside the sim's disc. */
export function drawSaucer(ctx: CanvasRenderingContext2D, state: HoverState, crashIndicator: boolean): void {
  const cx = px(HOVER_DISC_X);
  const cy = px(state.y);
  const r = (state.discR ?? HOVER_DISC_R) / 256;
  // Thruster puff for a few ticks after a tap; background decoration under the saucer.
  const sinceTap = Math.round((state.vy - HOVER_IMPULSE) / 90);
  if (!state.crashed && sinceTap >= 0 && sinceTap < 8) {
    ctx.globalAlpha = 0.6 * (1 - sinceTap / 8);
    pixelRect(ctx, cx - 4, cy + r * 0.5 + sinceTap, 8, 4, "#FF9A3C", 6);
    pixelRect(ctx, cx - 2, cy + r * 0.5 + sinceTap + 4, 4, 3, "#FFE08A");
    ctx.globalAlpha = 1;
  }
  const t = retroClock();
  const blink = Math.floor(t / 160) % 3;
  const body = state.crashed && crashIndicator ? RETRO_RED : SAUCER;
  // The Retro overhaul (stage 2): the saucer tilts nose up as a tap lifts it and nose down as it falls (a shear about
  // its centre, at most hoverTiltSlope's 0.12, so no block moves more than about 1.3 px: inside the disc's 2 px rule).
  const slope = state.crashed || reducedMotion() ? 0 : hoverTiltSlope(state.vy);
  ctx.save();
  if(state.discR){
    if(!state.crashed){
      // The transparent canopy and engine surround trace the actual disc.
      ctx.strokeStyle="rgba(255,223,118,.78)";
      ctx.lineWidth=1;
      ctx.beginPath();ctx.arc(cx,cy,r-.5,0,2*Math.PI);ctx.stroke();
      const beam=ctx.createLinearGradient(cx,cy+6,cx,cy+49);
      beam.addColorStop(0,"rgba(255,220,90,.48)");beam.addColorStop(1,"rgba(255,210,77,0)");
      ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(cx-6,cy+8);ctx.lineTo(cx+6,cy+8);
      ctx.lineTo(cx+15,cy+49);ctx.lineTo(cx-15,cy+49);ctx.fill();
    }
    pool(ctx,cx,cy,25,state.crashed?"rgba(255,62,90,.82)":"rgba(255,217,68,.55)");
  }
  if (slope !== 0) ctx.transform(1, slope, 0, 1, 0, -slope * cx);
  drawSaucerBody(ctx, state, crashIndicator, cx, cy, r, blink, body);
  ctx.restore();
}

/** The saucer's tilt (the slope of its shear) for a vertical speed: nose up rising, nose down falling. */
export function hoverTiltSlope(vy: number): number {
  return Math.max(-0.12, Math.min(0.12, (vy / HOVER_TERMINAL) * 0.12));
}

function drawSaucerBody(ctx: CanvasRenderingContext2D, state: HoverState, crashIndicator: boolean, cx: number, cy: number, r: number, blink: number, body: string): void {
  pixelShape(ctx, cx, cy, r, 2, (dx, dy) => {
    if (dx * dx + dy * dy > r * r) return null;
    // Dome above the hull. Since 3 Nov 2026 (Joe's audit, display only) the craft fills more of its round
    // collision disc: a taller hull and a larger dome, still inside the disc's radius, so it reads larger.
    const domeY = dy + r * 0.12;
    if (domeY < 0 && dx * dx + domeY * domeY <= (r * 0.66) ** 2) {
      if (state.crashed && crashIndicator) return RETRO_RED;
      // The Retro overhaul (15 Nov 2026): a glass dome, a crisp highlight on its upper-left curve and a darker rim.
      if (dx < -r * 0.08 && dx > -r * 0.5 && domeY < -r * 0.22 && domeY > -r * 0.52) return "#E9FBFF";
      if (dx * dx + domeY * domeY > (r * 0.5) ** 2) return "#2E8FC4";
      return DOME;
    }
    // Hull ellipse.
    const ey = (dy - r * 0.18) / (r * 0.52);
    const ex = dx / r;
    if (ex * ex + ey * ey > 1) return null;
    if (ey > 0.4) {
      const slot = Math.floor((dx + r) / 4);
      return slot % 3 === blink ? RETRO_WHITE : SAUCER_DARK;
    }
    // Polished metal: a bright band along the hull's upper curve, its shade beneath (the crash red stays flat).
    if (body === SAUCER && ey < -0.45) return "#FFF1B0";
    if (body === SAUCER && ey > 0.1) return "#E2B32E";
    return body;
  });
}

export const hoverArtGame: ArcadeGame<HoverState> = { ...hoverGame, draw };
/** Preserve the actual final state and live death art, but omit the reveal's red indicator. */
export const hoverRevealGame = { draw: drawReveal };

/**
 * The play screen round the course (stage 12 N1, 5 Dec 2026; display only): the world's own night sky (its gradient,
 * star dust, nebula and stars) continued past the board, reflected at its edges so there is no seam, at the sky's
 * current gate colour (`hoverSkyIndex`, the stage's sceneKey): repainted only when the nebula changes colour.
 */
export function hoverNightFill(H: number, idx: number): (ctx: CanvasRenderingContext2D, view: ArenaSceneView) => void {
  return worldContinuedScene(`hover-night:${H}:${idx}`, (c) => paintNight(c, H, idx));
}

/* ===================== the 200 expansion (hoverRev 9): display only ===================== */

const RIM_GOLD = "#FFD84A";
const RIM_DARK = "#8A6512";
const SHIELD_CYAN = DOME;

/**
 * A tight gate's gold rims: the barrier-cap style of Polish A2 in gold (the full-strength cap,
 * the bright lip and the dark seam), with the gold light thrown into the gap and two rivets.
 * Everything solid sits on the barrier, inside its collision rectangle; a gate just threaded
 * flashes white for a moment.
 */
function drawTightRims(ctx: CanvasRenderingContext2D, state: HoverState, index: number, x: number, w: number, top: number, bottom: number): void {
  const glow = !arcadeReducedEffects() ? capGlowSprite(w, RIM_GOLD) : null;
  if (glow) {
    ctx.globalAlpha = 0.8;
    ctx.drawImage(glow, x - GLOW_REACH, top - 1, w + GLOW_REACH * 2, GLOW_REACH * 3);
    ctx.save();
    ctx.translate(0, bottom + 1);
    ctx.scale(1, -1);
    ctx.drawImage(glow, x - GLOW_REACH, 0, w + GLOW_REACH * 2, GLOW_REACH * 3);
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  const CAP = 8;
  const caps: [number, number, number][] = [
    [top - CAP, top - 3, top - CAP],
    [bottom, bottom, bottom + CAP - 1],
  ];
  for (const [capTop, lip, seam] of caps) {
    ctx.fillStyle = RIM_GOLD;
    ctx.fillRect(x, capTop, w, CAP);
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.fillRect(x, lip, w, 3);
    ctx.fillStyle = RIM_DARK;
    ctx.fillRect(x, seam, w, 1);
    pixelRect(ctx, x + 3, capTop + 3, 2, 2, RIM_DARK);
    pixelRect(ctx, x + w - 5, capTop + 3, 2, 2, RIM_DARK);
  }
  // A glint running along the rims (still under reduced motion).
  const t = retroClock();
  if (t > 0) {
    const gx = x + (((t / 9) % (w + 24)) - 12);
    ctx.globalAlpha = 0.85;
    for (const y of [top - 3, bottom]) if (gx >= x && gx <= x + w - 3) pixelRect(ctx, gx, y, 3, 3, RETRO_WHITE);
    ctx.globalAlpha = 1;
  }
  if (state.tightTaken?.includes(index)) {
    const pillar = state.pillars[index]!;
    const age = px(state.distance - (pillar.x0 + HOVER_PILLAR_W - (HOVER_DISC_X - (state.discR ?? HOVER_DISC_R)))) / px(hoverScroll(index + 1));
    if (age >= 0 && age < 24) {
      ctx.globalAlpha = 0.7 * (1 - age / 24);
      ctx.fillStyle = RETRO_WHITE;
      ctx.fillRect(x, top - CAP, w, CAP);
      ctx.fillRect(x, bottom, w, CAP);
      ctx.globalAlpha = 1;
    }
  }
}

/** The gold star's pixel art (the same shape drawStar paints), cached once at twice the world scale. */
let chainStar: ArtCanvas | null | undefined;
const CHAIN_STAR_BOX = 20;
function chainStarSprite(): ArtCanvas | null {
  if (chainStar !== undefined) return chainStar;
  const layer = artCanvas(CHAIN_STAR_BOX * 2, CHAIN_STAR_BOX * 2);
  const c = layer && (artContext(layer) as CanvasRenderingContext2D | null);
  if (layer && c) {
    c.scale(2, 2);
    const r = px(HOVER_STAR_R) * CHAIN_STAR_DRAW_SCALE;
    pixelShape(c, CHAIN_STAR_BOX / 2, CHAIN_STAR_BOX / 2, r, 2, (dx, dy) => {
      const ax = Math.abs(dx);
      const ay = Math.abs(dy);
      if (ax * ax + ay * ay > r * r) return null;
      if (ax <= 2.4 && ay <= 2.4) return RETRO_WHITE;
      if (ax <= 3 || ay <= 3 || ax + ay <= r * 0.8) return STAR_GOLD;
      return null;
    });
  }
  chainStar = layer && c ? layer : null;
  return chainStar;
}

/**
 * Star chains (hoverRev 9): each untaken star in the gold star's art and glow (the arc they sit
 * on reads as a chain by itself; no thread is drawn, so nothing is shown that does not collect),
 * and the "+1" rising from each one taken. A chain already broken (a star gone by untaken)
 * fades, since it can no longer pay out.
 */
function drawChains(ctx: CanvasRenderingContext2D, state: HoverState): void {
  const hits = state.chainHits ?? [];
  const r = px(HOVER_STAR_R) * CHAIN_STAR_DRAW_SCALE;
  const glow = !arcadeReducedEffects() ? starGlowSprite() : null;
  const sprite = chainStarSprite();
  const reachBack = (state.discR ?? HOVER_DISC_R) + HOVER_STAR_R;
  (state.chains ?? []).forEach((chain, c) => {
    const first = chain.stars[0]!;
    const last = chain.stars[chain.stars.length - 1]!;
    if (px(first.x0 - state.distance) > HOVER_WORLD_W + 20 || px(last.x0 - state.distance) < -40) return;
    const broken = chain.stars.some((star, j) => !hits.includes(c * 8 + j) && star.x0 - state.distance < HOVER_DISC_X - reachBack);
    const alpha = broken ? 0.32 : 1;
    chain.stars.forEach((star, j) => {
      const cx = px(star.x0 - state.distance);
      const cy = px(star.y);
      if (cx < -30 || cx > HOVER_WORLD_W + 20) return;
      if (hits.includes(c * 8 + j)) {
        const age = px(state.distance - (star.x0 - HOVER_DISC_X)) / px(hoverScroll(chain.after + 1));
        const span = 40;
        if (age >= 0 && age < span) {
          const k = age / span;
          ctx.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
          retroText(ctx, "+1", cx, cy - (reducedMotion() ? 10 : 6 + k * 18), 12, STAR_GOLD, "center");
          ctx.globalAlpha = 1;
        }
        return;
      }
      if (glow) {
        const pulse = reducedMotion() ? 0.7 : 0.6 + 0.2 * Math.sin(retroClock() / 260 + j);
        ctx.globalAlpha = pulse * alpha;
        ctx.drawImage(glow, cx - r * 2.4, cy - r * 2.4, r * 4.8, r * 4.8);
      }
      ctx.globalAlpha = alpha;
      if (sprite) ctx.drawImage(sprite, cx - CHAIN_STAR_BOX / 2, cy - CHAIN_STAR_BOX / 2, CHAIN_STAR_BOX, CHAIN_STAR_BOX);
      ctx.globalAlpha = 1;
    });
  });
}

/** A shield bubble: a cyan pixel ring with a lit edge and a small shield inside, cached once (twice the world scale). */
let bubble: ArtCanvas | null | undefined;
const BUBBLE_BOX = 24;
function bubbleSprite(): ArtCanvas | null {
  if (bubble !== undefined) return bubble;
  const layer = artCanvas(BUBBLE_BOX * 2, BUBBLE_BOX * 2);
  const c = layer && (artContext(layer) as CanvasRenderingContext2D | null);
  if (layer && c) {
    c.scale(2, 2);
    const r = px(HOVER_SHIELD_R);
    const m = BUBBLE_BOX / 2;
    const fill = c.createRadialGradient(m - 3, m - 3, 1, m, m, r);
    fill.addColorStop(0, "rgba(92,208,255,0.35)");
    fill.addColorStop(1, "rgba(92,208,255,0.08)");
    c.fillStyle = fill;
    c.beginPath();
    c.arc(m, m, r - 1, 0, Math.PI * 2);
    c.fill();
    pixelShape(c, m, m, r, 1, (dx, dy) => {
      const d = Math.hypot(dx, dy);
      if (d > r || d < r - 2) {
        // The emblem: a small pointed shield in the middle.
        const ax = Math.abs(dx);
        if (dy >= -4 && dy <= 1 && ax <= 3.5) return ax <= 1 ? RETRO_WHITE : SHIELD_CYAN;
        if (dy > 1 && dy <= 5 && ax <= 3.5 - (dy - 1)) return SHIELD_CYAN;
        return null;
      }
      return dx < -1 && dy < -1 ? RETRO_WHITE : SHIELD_CYAN;
    });
  }
  bubble = layer && c ? layer : null;
  return bubble;
}

/** Shield bubbles (hoverRev 9) still to be picked up, with a slow breath of light round them. */
function drawPickups(ctx: CanvasRenderingContext2D, state: HoverState): void {
  const sprite = bubbleSprite();
  (state.pickups ?? []).forEach((pickup, k) => {
    if (state.pickupsTaken?.includes(k)) return;
    const cx = px(pickup.x0 - state.distance);
    const cy = px(pickup.y);
    if (cx < -20 || cx > HOVER_WORLD_W + 20) return;
    const glow = !arcadeReducedEffects() ? starGlowSprite() : null;
    if (glow) {
      ctx.globalAlpha = reducedMotion() ? 0.25 : 0.2 + 0.1 * Math.sin(retroClock() / 300 + k);
      ctx.drawImage(glow, cx - 16, cy - 16, 32, 32);
      ctx.globalAlpha = 1;
    }
    if (sprite) ctx.drawImage(sprite, cx - BUBBLE_BOX / 2, cy - BUBBLE_BOX / 2, BUBBLE_BOX, BUBBLE_BOX);
  });
}

/**
 * The shield held (hoverRev 9): a cyan ring hugging the saucer (within 2 px of its edge) with a
 * glint going round. When one breaks, its pieces fly off while the saucer blinks.
 */
function drawShield(ctx: CanvasRenderingContext2D, state: HoverState): void {
  const cx = px(HOVER_DISC_X);
  const cy = px(state.y);
  const r = (state.discR ?? HOVER_DISC_R) / 256;
  if (state.shield && !state.crashed) {
    ctx.strokeStyle = SHIELD_CYAN;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 0.7, 0, Math.PI * 2);
    ctx.stroke();
    const t = retroClock();
    const a = t === 0 ? -Math.PI * 0.75 : t / 380;
    pixelRect(ctx, cx + Math.cos(a) * r - 1, cy + Math.sin(a) * r - 1, 2, 2, RETRO_WHITE);
    ctx.globalAlpha = 1;
  }
  const since = HOVER_SHIELD_INVULN - (state.invuln ?? 0);
  if ((state.invuln ?? 0) > 0 && since < 20 && !reducedMotion()) {
    ctx.globalAlpha = 1 - since / 20;
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4 + 0.4;
      const d = r + 2 + since * 1.6;
      pixelRect(ctx, cx + Math.cos(ang) * d - 1, cy + Math.sin(ang) * d - 1, 2, 2, i % 2 ? RETRO_WHITE : SHIELD_CYAN);
    }
    ctx.globalAlpha = 1;
  }
}

/** The centre line's brightness for a grade (0: at rest; 3: dead centre). */
const CENTRE_ALPHA = [0.14, 0.32, 0.5, 0.78] as const;
const CENTRE_FADE = 30;
/** How far either side of the saucer the line's bright run reaches (px). */
const CENTRE_GLOW = 22;

/**
 * The centre line through a tight gate (hoverRev 9; display only, drawn on the sim's line: the gate's middle,
 * across the barrier's columns). At rest a faint 1 px gold line. While the saucer's centre is within the
 * columns on a clean thread, the part of the line it has flown along lights up, as bright as the grade the
 * pass holds so far (HOVER_CENTRE_TOL), with a small glow under the saucer that rises the closer it is to the
 * line. A pass that scored stays lit at its grade and fades over CENTRE_FADE ticks. Reduced effects: the line
 * and its lit part only, no glow.
 */
function drawCentreLine(ctx: CanvasRenderingContext2D, state: HoverState, index: number, left: number, width: number): void {
  const pillar = state.pillars[index]!;
  const cy = Math.round(px(hoverCentreY(pillar)));
  const glow = !arcadeReducedEffects();
  ctx.save();
  ctx.fillStyle = STAR_GOLD;
  ctx.globalAlpha = CENTRE_ALPHA[0];
  ctx.fillRect(left, cy, width, 1);
  const logged = (state.ctrLog ?? []).find((e) => e >> 2 === index);
  if (state.ctrOn === index && !state.crashed) {
    // Being threaded now: light the line from the barrier's left edge to the saucer.
    const dev = state.ctrDev ?? 0;
    const grade = hoverCentreGrade(dev);
    const lit = Math.max(0, Math.min(width, px(HOVER_DISC_X) - left));
    ctx.globalAlpha = CENTRE_ALPHA[grade]!;
    ctx.fillRect(left, cy, lit, 1);
    if (glow && grade > 0) {
      ctx.globalAlpha = CENTRE_ALPHA[grade]! * 0.35;
      ctx.fillRect(left, cy - 1, lit, 3);
    }
    // The glow under the saucer: brighter the nearer its centre is to the line right now.
    const near = Math.max(0, 1 - Math.abs(state.y - hoverCentreY(pillar)) / HOVER_CENTRE_TOL[2]);
    if (near > 0) {
      // A short bright run of the line under and either side of the saucer, fading out over CENTRE_GLOW px.
      const x = px(HOVER_DISC_X);
      for (let d = 0; d < CENTRE_GLOW; d += 2) {
        const k = 1 - d / CENTRE_GLOW;
        for (const x0 of d === 0 ? [x - 1] : [x - d - 2, x + d]) {
          const a = Math.max(left, x0);
          const b = Math.min(left + width, x0 + 2);
          if (b <= a) continue;
          ctx.globalAlpha = (0.2 + 0.65 * near) * k;
          ctx.fillStyle = near > 0.6 && d < 6 ? RETRO_WHITE : STAR_GOLD;
          ctx.fillRect(a, cy, b - a, 1);
          if (glow) {
            ctx.fillStyle = STAR_GOLD;
            ctx.globalAlpha = 0.28 * near * k;
            ctx.fillRect(a, cy - 1, b - a, 3);
          }
        }
      }
    }
  } else if (logged !== undefined) {
    // Threaded and graded: the whole line stays lit at its grade, fading as the barrier scrolls away.
    const grade = logged & 3;
    const age = px(state.distance - (pillar.x0 + HOVER_PILLAR_W - (HOVER_DISC_X - (state.discR ?? HOVER_DISC_R)))) / px(hoverScroll(index + 1));
    const fade = age < 0 ? 1 : Math.max(0, 1 - age / CENTRE_FADE);
    if (fade > 0) {
      ctx.globalAlpha = CENTRE_ALPHA[0] + (CENTRE_ALPHA[grade]! - CENTRE_ALPHA[0]) * fade;
      ctx.fillStyle = grade === 3 && fade > 0.5 ? RETRO_WHITE : STAR_GOLD;
      ctx.fillRect(left, cy, width, 1);
      if (glow) {
        ctx.fillStyle = STAR_GOLD;
        ctx.globalAlpha = CENTRE_ALPHA[grade]! * 0.35 * fade;
        ctx.fillRect(left, cy - 1, width, 3);
      }
    } else {
      ctx.globalAlpha = CENTRE_ALPHA[1];
      ctx.fillRect(left, cy, width, 1);
    }
  }
  ctx.restore();
}

/**
 * The Retro overhaul's in-world moments (stage 2; display only, retroFx.renderer.ts): sparks where the saucer scrapes
 * a barrier's gap edge (hoverScrape, the same read the "zing" plays on), glass shards as a shield shatters, and the
 * dead-centre gate's rims flashing gold.
 */
function hoverEffects(ctx: CanvasRenderingContext2D, state: HoverState): void {
  const fx = retroFx(ctx, "hover", state.tick);
  const scrape = hoverScrape(state);
  if (scrape && scrape.index > fx.get("scraped", -1)) {
    fx.set("scraped", scrape.index);
    fx.log("scrape", { x: scrape.x + px(state.discR ?? HOVER_DISC_R) * 0.4, y: scrape.y, n: scrape.index });
  }
  fx.each("scrape", 18, (e, age) => fxSparks(fx, ctx, e.x, e.y, age, "#FFE9A8", { n: 6, spread: 10, seed: e.n * 31 + 7 }));
  if (state.discR && !state.crashed && !state.invuln) {
    fx.each("scrape", 64, (e, age) => {
      if (state.gates <= e.n) return;
      // Start just beyond the cleared rim. Outline the glyphs, leaving the
      // flight path visible even as the next neon barrier scrolls underneath.
      const text = "SLIPPED THROUGH!";
      // Near the HUD, ease right of the saucer instead of crossing it.
      const shipY = px(state.y);
      const x = px(HOVER_DISC_X) - 7 + Math.round(Math.max(0, Math.min(26, 134 - shipY)));
      const y = Math.round(Math.max(64, shipY - 42 - 12 * age));
      ctx.save();
      ctx.globalAlpha = Math.min(1, (1 - age) * 5);
      ctx.font = `${retroHudFloorPx(11)}px ${RETRO_FONT}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.lineJoin = "round";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#07091C";
      ctx.strokeText(text, x, y);
      retroText(ctx, text, x, y, 11, "#63FFE1", "left", 2);
      ctx.restore();
    });
  }
  fx.rise("shatter", state.shieldBreaks ?? 0, () => ({ x: px(HOVER_DISC_X), y: px(state.y), n: state.shieldBreaks ?? 0 }));
  fx.each("shatter", 30, (e, age) => {
    fxShards(fx, ctx, e.x, e.y, age, SHIELD_CYAN, { n: 12, r: px(state.discR ?? HOVER_DISC_R) + 2, seed: e.n * 13, size: 3 });
    fxShards(fx, ctx, e.x, e.y, Math.min(0.99, age * 1.2), RETRO_WHITE, { n: 6, r: px(state.discR ?? HOVER_DISC_R), seed: e.n * 13 + 5, size: 2 });
  });
  fx.rise("centre", state.ctrLog?.length ?? 0, () => {
    const last = state.ctrLog?.at(-1) ?? 0;
    return (last & 3) === 3 ? { x: 0, y: 0, n: last >> 2 } : null;
  });
  fx.each("centre", 24, (e, age) => {
    const pillar = state.pillars[e.n];
    if (!pillar || pillar.tightTop === undefined) return;
    const left = px(pillarX(pillar, state.distance));
    const w = px(HOVER_PILLAR_W);
    const top = px(pillar.tightTop);
    const bottom = top + px(pillar.tightH ?? 0);
    const on = fx.still || Math.floor(age * 6) % 2 === 0;
    if (!on) return;
    fxFlash(ctx, left - 1, top - 3, w + 2, 3, age, STAR_GOLD, 0.9);
    fxFlash(ctx, left - 1, bottom, w + 2, 3, age, STAR_GOLD, 0.9);
  });
}

// Round 3 nebula and seeded parallax layers.
export function space(ctx: CanvasRenderingContext2D, W: number, H: number, t: number, camX: number, bottom:number) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#0B0F2A");
  sky.addColorStop(1, "#06081A");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, bottom);
  const neb = (ox: number, oy: number, rr: number, col: string, par: number) => {
    const x = ((((ox - camX * par) % (W * 1.6)) + W * 1.6) % (W * 1.6)) - W * 0.3;
    const g = ctx.createRadialGradient(x, oy, 0, x, oy, rr);
    g.addColorStop(0, col);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, bottom);
  };
  neb(W * 0.3, H * 0.45, W * 0.75, "rgba(120,40,150,0.30)", 0.04);
  neb(W * 1.1, H * 0.7, W * 0.6, "rgba(90,50,170,0.22)", 0.04);
  neb(W * 0.8, H * 0.2, W * 0.45, "rgba(60,90,200,0.14)", 0.1);
  const star = (seed: number, n: number, par: number, size: number, a: number) => {
    const q = rng(seed);
    for (let i = 0; i < n; i++) {
      const x = (((q() * W * 1.5 - camX * par) % (W * 1.5)) + W * 1.5) % (W * 1.5);
      const y = q() * H,
        tw = 0.6 + 0.4 * Math.sin(t / 500 + i);
      if (x > W) continue;
      ctx.globalAlpha = a * tw;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(Math.round(x), Math.round(y), size, size);
    }
    ctx.globalAlpha = 1;
  };
  star(5, 110, 0.08, 1, 0.55);
  star(9, 40, 0.3, 2, 0.8);
  ctx.fillStyle = "rgba(0,0,0,0.06)";
  for (let y = 0; y < bottom; y += 3) ctx.fillRect(0, y, W, 1);
}

function hoverCamera(ctx: CanvasRenderingContext2D, state: HoverState, viewH: number, bottom: number) {
  const HOVER_WORLD_H = hoverWorldH(state);
  space(ctx, HOVER_WORLD_W, viewH, reducedMotion() ? 0 : retroClock(), px(state.distance), bottom);
  const zoom = Math.max(1.15, viewH / HOVER_WORLD_H);
  const camY = Math.max(0, Math.min(HOVER_WORLD_H - viewH / zoom, px(state.y) - viewH / zoom / 2));
  ctx.translate(HOVER_WORLD_W * 0.3, 0);
  ctx.scale(zoom, zoom);
  ctx.translate(-px(HOVER_DISC_X), -camY);

  return zoom;
}

export function hoverFoot(ctx: CanvasRenderingContext2D, state: HoverState, height: number, bottom: number) {
  const zoom = hoverCamera(ctx, state, height, bottom);
  gates(ctx, state, hoverWorldH(state) + (bottom - height) / zoom);
}

function gates(ctx: CanvasRenderingContext2D, state: HoverState, HOVER_WORLD_H: number) {
  const bloom = retroBloom();
  const discLeft = HOVER_DISC_X - (state.discR ?? HOVER_DISC_R);
  const width = px(HOVER_PILLAR_W);

  state.pillars.forEach((pillar, index) => {
    const left = px(pillarX(pillar, state.distance));
    if (left > HOVER_WORLD_W || left + width < 0) return;
    const colour = state.discR
      ? pillar.tightTop !== undefined
        ? "#FF3496"
        : pillar.gap2Top !== undefined
          ? "#C04AFF"
          : pillar.movePhase !== undefined
            ? "#DB45FF"
            : "#FF36E6"
      : (BARRIER_CYCLES[Math.floor(index / 7) % 6] ?? "#FF4DFF");
    // After crossing, scroll speed is constant until the next gate. Recover
    // the pass age from distance, even on a fresh reveal or a skipped frame.
    const passedBy = px(state.distance - (pillar.x0 + HOVER_PILLAR_W - discLeft));
    const duration = reducedMotion() ? 9 : 18;
    const age = passedBy / px(hoverScroll(index + 1));
    const flash = index < state.gates && age >= 0 && age < duration ? 1 - age / duration : 0;
    // Tuning D: one white pulse while the saucer passes through, from its nose
    // reaching the barrier until just after its tail clears it (crash excluded).
    const through = px(state.distance - (pillar.x0 - (HOVER_DISC_X + (state.discR ?? HOVER_DISC_R))));
    const span = width + 2 * px(state.discR ?? HOVER_DISC_R) + 10;
    const live = index < state.gates || (index === state.gates && !state.crashed);
    const pulse = live && through >= 0 && through < span ? Math.sin((Math.PI * through) / span) : 0;
    const top = px(hoverGapTop(pillar, state.tick));
    const bottom = top + px(pillar.gapH);
    if (pillar.tightTop !== undefined) {
      // hoverRev 9 tight gate: the barrier has its main gap and a narrow gold-rimmed one.
      const tTop = px(pillar.tightTop);
      const tBot = tTop + px(pillar.tightH ?? 0);
      const [a, b] =
        tTop < top
          ? [
              [tTop, tBot],
              [top, bottom],
            ]
          : [
              [top, bottom],
              [tTop, tBot],
            ];
      drawPipe(ctx, left, 0, width, a[0]!, colour, bloom, flash, "bottom", pulse);
      drawPipe(ctx, left, a[1]!, width, b[0]! - a[1]!, colour, bloom, flash, "both", pulse);
      drawPipe(ctx, left, b[1]!, width, HOVER_WORLD_H - b[1]!, colour, bloom, flash, "top", pulse);
      drawTightRims(ctx, state, index, left, width, tTop, tBot);
      drawCentreLine(ctx, state, index, left, width);
    } else {
      drawPipe(ctx, left, 0, width, top, colour, bloom, flash, "bottom", pulse);
      if (pillar.gap2Top !== undefined) {
        // hoverRev 2 two-gap barrier: a middle block between the upper and lower gaps.
        const top2 = px(pillar.gap2Top);
        const bottom2 = top2 + px(pillar.gap2H ?? 0);
        drawPipe(ctx, left, bottom, width, top2 - bottom, colour, bloom, flash, "both", pulse);
        drawPipe(ctx, left, bottom2, width, HOVER_WORLD_H - bottom2, colour, bloom, flash, "top", pulse);
        drawForkArrows(ctx, left + width / 2 - 3, bottom, top2);
      } else drawPipe(ctx, left, bottom, width, HOVER_WORLD_H - bottom, colour, bloom, flash, "top", pulse);
    }
    if (pillar.movePhase !== undefined) drawSlideRail(ctx, left, width, pillar, state.tick);
    drawStar(ctx, state, pillar, index, left + width / 2);
    drawStarPlusOne(ctx, state, pillar, index, left + width / 2);
  });
}
