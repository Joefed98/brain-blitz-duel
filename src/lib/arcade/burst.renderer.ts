import { drawBurstChamber } from "./burstChamber.renderer";
import { drawReactor } from "./burstRetro.renderer";
import { isBurstRetro } from "./burst";
import { successFrame, SUCCESS_ACCENTS, SUCCESS_PARTICLES, SUCCESS_TICKS } from "./success.renderer";
import { worldContinuedScene } from "./worldContinued.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import type { Level } from "@/lib/levels/levels";
import { arcadeFx } from "./arcadeFx.renderer";
import { burstFxFor } from "./arcadeFxGames.renderer";
/** Burst in the Retro Arcade world. Render only; the sim and its bounds are untouched. */
import {
  burstGame,
  burstAtomsOf,
  burstGameFor,
  BURST_V10_WAVES,
  BURST_COLOURS,
  BURST_ICON_FREEZE,
  BURST_REV,
  BURST_REV_BAND,
  burstFloorY,
  BURST_REV_TALL, BURST_REV_TARGET, BURST_REV_STRICT, BURST_REV_CLEAN, BURST_REV_CARRY, BURST_REV_STD, BURST_REV_AIM, BURST_REV_WIDE, BURST_REV_BIG, BURST_REV_SMALL, BURST_REV_OVERCHARGE,
  BURST_V9_GOLDEN_LIFE,
  burstV9ClearNow,
  burstV10ClearNow,
  burstGoldenUntil,
  BURST_V10_GOLDEN_PTS,
  burstCeilingOf,
  burstGoldenNow,
  BURST_V8_CLEAN_PTS,
  BURST_V8_GOLDEN_LIFE,
  BURST_V8_GOLDEN_PTS,
  BURST_ICON_DOUBLE,
  BURST_GOLD_R,
  BURST_LIVES, burstLivesOf,
  burstRadius,
  BURST_SHORT_LEN,
  BURST_WORLD_W,
  type BurstState,
} from "./burst";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import {
  pixelRect,
  retroBloom,
  retroClock,
  retroEventAge,
  retroNeon,
  retroHud,
  RETRO_FONT,
  retroText,
  retroScreen,
  RETRO_RED,
  RETRO_WHITE,
  type RetroHudItem,
} from "./retro.renderer";

import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import { reducedMotion } from "./art.renderer";
import { fxPuff, fxRing, fxShards, fxSparks, retroFx, retroRunBanked } from "./retroFx.renderer";
import { burstOverhead } from "./retroMoments";
import { FX_PARTICLE_LIMIT } from "@/lib/fx/limits";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { addPop, addShatter, backdrop, blob, drawPops, glow, linear, pixelStars, radial, rise } from "./polishA1.renderer";

export const BURST_FX_ENEMY_THRESHOLD = 24;
export const BURST_FX_SHOT_THRESHOLD = 8;
const FP = 256;
/** Mirrors of private sim geometry (player box and icon half-size). */
const PLAYER_HALF_W = 12;
const PLAYER_H = 36;
const ICON_HALF = 8;
const BEAM = "#4BFF7A";
const WALL = "#B49CFF";
const SHIP = "#FFD84A";
const SHIELD = "#3DFFE0";
/** burstRev 2 FREEZE: ice blue icon, frost on frozen atoms. */
const ICE = "#9FE8FF";
const SNOWFLAKE = ["X..X..X.", ".X.X.X..", "..XXX...", "XXXXXXX.", "..XXX...", ".X.X.X..", "X..X..X."];

/** Full collision-disc atoms. Bloom is cached and clipped inside the disc. */
export function paintAtom(c: CanvasRenderingContext2D, r: number, colour: string, tier: number, bloom = true): void {
  c.save(); c.beginPath(); c.arc(r, r, r, 0, Math.PI * 2); c.clip();
  c.fillStyle = `${colour}22`; c.fill();
  // Polish A1: shaded like a sphere, lit from the top left, darker towards the bottom right (inside the disc).
  c.fillStyle = radial(c, r * 0.7, r * 0.62, r * 1.45, [[0, `${colour}66`], [0.45, `${colour}26`], [1, "rgba(0,0,0,0.45)"]]);
  c.fillRect(0, 0, r * 2, r * 2);
  c.strokeStyle = colour; c.lineWidth = 1.2;
  c.beginPath(); c.arc(r, r, r - .6, 0, Math.PI * 2); c.stroke();
  c.shadowColor = colour; c.shadowBlur = bloom ? 4 : 0;
  c.beginPath(); c.ellipse(r, r, r - 1.3, r * .42, -.55, 0, Math.PI * 2);
  if (tier < 3) c.ellipse(r, r, r - 1.3, r * .42, .75, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = colour; c.beginPath(); c.arc(r, r, Math.max(2, r * .27), 0, Math.PI * 2); c.fill();
  c.shadowBlur = 0; c.fillStyle = RETRO_WHITE;
  c.beginPath(); c.arc(r - r * .06, r - r * .06, Math.max(1, r * .12), 0, Math.PI * 2); c.fill();
  // No glass block (the polish plan's C1.7, Joe, 20 Nov 2026): no white highlight or rim, only the small centre dot.
  c.restore();
}

/** Pixel ship, 12 × 18 blocks of 2 px = exactly the 24 × 36 player box. */
export const SHIP_ROWS = [
  ".....XX.....",
  ".....XX.....",
  "....XXXX....",
  "....XXXX....",
  "....X..X....",
  "...XX..XX...",
  "...XXXXXX...",
  "...XXXXXX...",
  "..XXXXXXXX..",
  "..XXXXXXXX..",
  ".XXX.XX.XXX.",
  ".XXXXXXXXXX.",
  "XXXXXXXXXXXX",
  "XXXXXXXXXXXX",
  "XX.XXXXXX.XX",
  "XX..XXXX..XX",
  "X...X..X...X",
  "....X..X....",
];

const lifeMemo = new WeakMap<CanvasRenderingContext2D, { tick: number; lives: number }>();

function draw(ctx: CanvasRenderingContext2D, state: BurstState, size: CanvasSize): void {
  // burstRev 18: the signed December 2026 chamber; burstRev 16 and 17 keep the reactor they were played on.
  if (state.fu?.lv) return drawBurstChamber(ctx, state, size);
  if (state.retro) return drawReactor(ctx,state,size);
  const m = lifeMemo.get(ctx);
  const lost = !!m && state.tick >= m.tick && state.lives < m.lives;
  lifeMemo.set(ctx, { tick: state.tick, lives: state.lives });
  const age = retroEventAge(ctx, "life", lost);
  const flash = age < 400 ? 1 - age / 400 : 0;
  retroScreen(ctx, size, BURST_WORLD_W, burstFloorY(state), "fit", (c) => arcadeFx(c, burstFxFor(state), state, () => drawWorld(c, state, flash, ctx)), flash);
}

type Stamp = { layer: ArtCanvas; width: number; height: number; pad: number };
// Finite art variants only: 4 atoms, ship colours, icons, walls, beam types and shield.
const stamps = new Map<string, Stamp>();
function cachedArt(key: string, width: number, height: number, colour: string, glow: number,
  paint: (ctx: CanvasRenderingContext2D) => void): Stamp | null {
  const old = stamps.get(key);
  if (old) return old;
  const pad = glow ? 16 : 0;
  const layer = artCanvas(Math.ceil((width + pad * 2) * 2), Math.ceil((height + pad * 2) * 2));
  const c = layer && artContext(layer);
  if (!layer || !c) return null;
  c.scale(2, 2); c.translate(pad, pad);
  // Blur is paid once at cache creation, never on the live draw context.
  c.shadowColor = colour; c.shadowBlur = glow;
  paint(c as CanvasRenderingContext2D);
  const stamp = { layer, width, height, pad };
  stamps.set(key, stamp);
  return stamp;
}
function blit(ctx: CanvasRenderingContext2D, stamp: Stamp, left: number, top: number, width = stamp.width, height = stamp.height): void {
  ctx.drawImage(stamp.layer, left - stamp.pad, top - stamp.pad, width + stamp.pad * 2, height + stamp.pad * 2);
}
export function plainSprite(ctx: CanvasRenderingContext2D, rows: readonly string[], left: number, top: number, block: number, colour: string): void {
  ctx.fillStyle = colour;
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] === "X") ctx.fillRect(left + x * block, top + y * block, block, block);
  });
}
function sprite(ctx: CanvasRenderingContext2D, rows: readonly string[], left: number, top: number, block: number, colour: string, glow = 0): void {
  const width = (rows[0]?.length ?? 0) * block, height = rows.length * block;
  const stamp = cachedArt(`${rows.join("/")}:${block}:${colour}:${glow}`, width, height, colour, glow,
    c => plainSprite(c, rows, 0, 0, block, colour));
  if (stamp) blit(ctx, stamp, left, top);
  else plainSprite(ctx, rows, left, top, block, colour);
}
function glowRect(ctx: CanvasRenderingContext2D, left: number, top: number, width: number, height: number, colour: string, key: string, vertical = false): void {
  // Long beam glow uses a fixed-size shaft; its hard core remains one exact rect.
  const w = vertical ? 2 : BURST_WORLD_W, h = vertical ? BURST_SHORT_LEN : 2;
  const stamp = cachedArt(key, w, h, colour, 8, c => { c.fillStyle = colour; c.fillRect(0, 0, w, h); });
  if (stamp) {
    const pad = stamp.pad;
    ctx.globalAlpha = Math.min(1, retroBloom() / 9);
    if (vertical && height === BURST_SHORT_LEN) {
      blit(ctx, stamp, left, top);
    } else if (vertical) {
      // Slice the shaft and end caps separately: stretching never lengthens the caps.
      ctx.drawImage(stamp.layer, 0, pad * 2, stamp.layer.width, h * 2, left - pad, top, w + pad * 2, height);
      ctx.drawImage(stamp.layer, 0, 0, stamp.layer.width, pad * 2, left - pad, top - pad, w + pad * 2, pad);
      ctx.drawImage(stamp.layer, 0, (pad + h) * 2, stamp.layer.width, pad * 2, left - pad, top + height, w + pad * 2, pad);
    } else blit(ctx, stamp, left, top, width, height);
    ctx.globalAlpha = 1;
  }
  pixelRect(ctx, left, top, width, height, colour);
}
type Pop = { tick: number; x: number; y: number; colour: string; spread: number };
const popMemo = new WeakMap<CanvasRenderingContext2D, { tick: number; seen: number; pops: Pop[] }>();
/** Pre-effects pops keep the full shared cap; only a live full-split sparkle reserves its share. */
function popBudget(state: BurstState): number {
  const sparkle = state.popSize === 3 && state.tick - state.popTick >= 0 && state.tick - state.popTick < SUCCESS_TICKS;
  return sparkle ? FX_PARTICLE_LIMIT - SUCCESS_PARTICLES : FX_PARTICLE_LIMIT;
}
function particles(ctx: CanvasRenderingContext2D, state: BurstState): void {
  let memo = popMemo.get(ctx);
  if (!memo || state.tick < memo.tick) memo = { tick: state.tick, seen: -100, pops: [] };
  memo.tick = state.tick;
  const duration=reducedMotion()?10:18;
  memo.pops = memo.pops.filter(p => state.tick - p.tick < duration);
  if (state.popTick !== memo.seen) {
    memo.seen = state.popTick;
    if (state.tick - state.popTick >= 0 && state.tick - state.popTick < duration &&
      state.balls.length <= BURST_FX_ENEMY_THRESHOLD && state.shots.length <= BURST_FX_SHOT_THRESHOLD &&
      memo.pops.length * 8 + 8 <= popBudget(state)) {
      memo.pops.push({ tick: state.popTick, x: state.popX / FP, y: state.popY / FP,
        colour: retroNeon(BURST_COLOURS[state.popSize] ?? RETRO_WHITE), spread: burstRadius(state, state.popSize) });
    }
  }
  popMemo.set(ctx, memo);
  for (const pop of memo.pops) {
    const age = reducedMotion() ? 0 : (state.tick - pop.tick) / 18;
    ctx.globalAlpha = 1 - age;
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4 + 0.35, distance = pop.spread * age + 2;
      pixelRect(ctx, pop.x + Math.cos(angle) * distance - 2, pop.y + Math.sin(angle) * distance - 2, 4, 4, pop.colour);
    }
  }
  ctx.globalAlpha = 1;
}

function drawWorld(ctx: CanvasRenderingContext2D, state: BurstState, lifeFlash: number, key: object = ctx): void {
  const tick = state.tick;
  // burstRev 4: the taller arena's floor and its scaled ceiling (560 otherwise).
  const BURST_FLOOR_Y = burstFloorY(state);
  // burstRev 7: the higher arena's ceiling (burstCeilingOf gives the original's on older rounds).
  const ceil = burstCeilingOf(state);
  backdrop(ctx, "fission-space", BURST_WORLD_W, BURST_FLOOR_Y, (c) => paintSpace(c, BURST_FLOOR_Y));

  // Ceiling and side walls as neon; the ceiling flashes while a ball touches it.
  const touching = state.balls.some((b) => b.y / FP - (burstRadius(state, b.size)) <= ceil + 2);
  pixelRect(ctx, 0, 0, BURST_WORLD_W, ceil, "rgba(180,156,255,0.05)");
  // The ceiling, walls and floor are real (atoms bounce off them): soft edges at rest, not a neon frame
  // (17 Oct 2026, display only); the ceiling still flashes while a ball touches it.
  if (touching) glowRect(ctx, 0, ceil - 2, BURST_WORLD_W, 2, RETRO_WHITE, "ceiling-flash");
  else pixelRect(ctx, 0, ceil - 2, BURST_WORLD_W, 2, `${WALL}55`);
  pixelRect(ctx, 0, ceil, 2, BURST_FLOOR_Y - ceil, `${WALL}30`);
  pixelRect(ctx, BURST_WORLD_W - 2, ceil, 2, BURST_FLOOR_Y - ceil, `${WALL}30`);
  pixelRect(ctx, 0, BURST_FLOOR_Y - 2, BURST_WORLD_W, 2, `${SHIELD}30`);

  // Shots: thin green beams on the original shot lines.
  for (const shot of state.shots) {
    const x = shot.x / FP;
    const top = shot.top / FP;
    const bottom = shot.short ? top + BURST_SHORT_LEN : BURST_FLOOR_Y;
    if (bottom > top) {
      beamHalo(ctx, x, top, bottom - top);
      glowRect(ctx, x - 1, top, 2, bottom - top, BEAM, shot.short ? "beam-short" : "beam-long", true);
    }
  }

  // Power-up icons inside their 16 × 16 boxes.
  for (const icon of state.icons) {
    const x = icon.x / FP;
    const y = icon.y / FP;
    if (icon.kind === BURST_ICON_FREEZE) {
      sprite(ctx, SNOWFLAKE, x - 7, y - 7, 2, ICE, 8);
      continue;
    }
    if (icon.kind === BURST_ICON_DOUBLE) {
      // burstRev 7 DOUBLE beam: two green beams in a gold frame.
      sprite(ctx, DOUBLE_ICON, x - ICON_HALF, y - ICON_HALF, 2, BEAM, 8);
      continue;
    }
    if (icon.kind === 1) {
      sprite(ctx, ["..XXXX..", ".X....X.", "X..XX..X", "X.X..X.X", "X..XX..X", ".X....X.", "..XXXX.."], x - ICON_HALF, y - 7, 2, SHIELD);
    } else {
      sprite(ctx, ["...XX...", "..XXXX..", ".XXXXXX.", "XXXXXXXX", ".XXXXXX.", "..XXXX..", "...XX..."], x - ICON_HALF, y - 7, 2, SHIP);
    }
  }

  // Atoms fill the authoritative circle; electron rings never exceed it.
  for (const ball of state.balls) {
    const r = burstRadius(state, ball.size);
    const colour = retroNeon(BURST_COLOURS[ball.size] ?? RETRO_WHITE);
    const stamp = cachedArt(`atom:${ball.size}:${r}`, r * 2, r * 2, colour, 0,
      c => paintAtom(c, r, colour, ball.size));
    const x = ball.x / FP, y = ball.y / FP;
    // Polish A1: a soft glow in the atom's colour, at most 3 px past its disc.
    glow(ctx, colour, x, y, r + 3, r + 3, 0.42);
    if (stamp) blit(ctx, stamp, x - r, y - r);
    else { ctx.save(); ctx.translate(x - r, y - r); paintAtom(ctx, r, colour, ball.size, false); ctx.restore(); }
    // A bounded, short flash at the existing split event; daughters are sim objects.
    const age = tick - state.popTick;
    if (age >= 0 && age < 8 && Math.hypot(x - state.popX / FP, y - state.popY / FP) < burstRadius(state, state.popSize) * 2) {
      ctx.globalAlpha = .65 * (1 - age / 8);
      ctx.fillStyle = RETRO_WHITE; ctx.beginPath(); ctx.arc(x, y, r - .6, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    }
  }
  // burstRev 2: every atom frozen in place — an ice glaze inside each disc, thawing out over the last second.
  const freeze = state.freeze ?? 0;
  if (freeze > 0) {
    const glaze = Math.min(1, freeze / 60);
    for (const ball of state.balls) {
      const r = burstRadius(state, ball.size);
      const x = ball.x / FP, y = ball.y / FP;
      ctx.globalAlpha = 0.45 * glaze;
      ctx.fillStyle = ICE;
      ctx.beginPath(); ctx.arc(x, y, r - 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.9 * glaze;
      ctx.strokeStyle = RETRO_WHITE;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.5, y - r * 0.2); ctx.lineTo(x - r * 0.1, y - r * 0.55);
      ctx.moveTo(x + r * 0.15, y + r * 0.5); ctx.lineTo(x + r * 0.5, y + r * 0.1);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.18 * glaze;
    pixelRect(ctx, 0, ceil, BURST_WORLD_W, 4, ICE);
    pixelRect(ctx, 0, BURST_FLOOR_Y - 6, BURST_WORLD_W, 4, ICE);
    ctx.globalAlpha = 1;
  }
  if (state.carry) drawV9(ctx, state, key);
  else if (state.exp) drawV8(ctx, state, key);
  successFrame(ctx,{id:'burst',tick:state.tick,count:0,eventTick:state.popSize===3?state.popTick:0,colour:SHIP,width:BURST_WORLD_W,height:BURST_FLOOR_Y,point:{x:state.popX/FP,y:state.popY/FP,shape:'spark'},enabled:state.balls.length<=BURST_FX_ENEMY_THRESHOLD&&state.shots.length<=BURST_FX_SHOT_THRESHOLD});
  particles(ctx, state);
  splitPop(ctx, state, key);
  burstEffects(ctx, state, ceil, BURST_FLOOR_Y);

  // Ship in the exact player box; flashes while invulnerable or just hit.
  const hide = state.invuln > 0 && Math.trunc(tick / 5) % 2 === 1;
  if (!hide) {
    const left = state.x / FP - PLAYER_HALF_W;
    const top = BURST_FLOOR_Y - PLAYER_H;
    const colour = lifeFlash > 0 ? RETRO_RED : SHIP;
    const double = (state.double ?? 0) > 0;
    sprite(ctx, SHIP_ROWS, left, top, 2, lifeFlash > 0 ? RETRO_RED : state.burst ? "#FFF2A8" : double ? "#C8FFB0" : colour, state.burst || double ? 12 : 0);
    pixelRect(ctx, left + 10, top + 8, 4, 2, "#000000");
  }
  if (state.shield) {
    // Flickering neon ring at the original shield ring.
    const t = retroClock();
    ctx.globalAlpha = t === 0 ? 0.85 : 0.6 + 0.35 * (Math.floor(t / 70) % 2);
    const cx = state.x / FP;
    const cy = BURST_FLOOR_Y - 18;
    const paint = (c: CanvasRenderingContext2D) => {
      c.fillStyle = SHIELD;
      for (let i = 0; i < 32; i++) {
        const a = i / 32 * Math.PI * 2;
        c.fillRect(Math.round(28 + Math.cos(a) * 26 - 1), Math.round(28 + Math.sin(a) * 26 - 1), 3, 3);
      }
    };
    const shield = cachedArt("shield", 56, 56, SHIELD, 0, paint);
    if (shield) blit(ctx, shield, cx - 28, cy - 28);
    else { ctx.save(); ctx.translate(cx - 28, cy - 28); paint(ctx); ctx.restore(); }
    ctx.globalAlpha = 1;
  }

  // One Retro HUD (3 Nov 2026, Joe's audit): the wave top left ("WAVE 2 OF 5" on burstRev 10's five waves) and,
  // top right, the atoms left on screen (every piece their splits will make) over a live power-up, the wave-clear
  // bonus still to win (burstRev 9+) or the clean counter (burstRev 8), then the lives. No "1UP", no "·".
  // burstRev 8+ keep the slim 24 px band above the higher ceiling, so their HUD is two 11 px rows there (the Retro
  // overhaul, 15 Nov 2026: the floor for every Retro count; 10 and 8 px before).
  const atomsLeft = state.balls.reduce((n, b) => n + burstAtomsOf(b.size), 0);
  const waveText = state.std ? `WAVE ${Math.max(1, state.wave)} OF ${BURST_V10_WAVES}` : `WAVE ${Math.max(1, state.wave)}`;
  const double = state.double ?? 0;
  const burstT = state.burstT ?? 0;
  const status: RetroHudItem | null =
    freeze > 0 ? { text: `FREEZE ${Math.ceil(freeze / 60)}`, colour: ICE }
    : double > 0 ? { text: `DOUBLE ${Math.ceil(double / 60)}`, colour: BEAM }
    : burstT > 0 ? { text: `BURST ${Math.ceil(burstT / 60)}`, colour: SHIP }
    : state.burst ? { text: "BURST", colour: SHIP }
    : null;
  let extra: RetroHudItem | null = status;
  if (!extra && state.carry && state.balls.length > 0) {
    const clear = state.std ? burstV10ClearNow(state) : burstV9ClearNow(state);
    extra = { text: `CLEAR +${clear}`, colour: clear > 0 ? CLEAN : "rgba(255,255,255,0.5)" };
  } else if (!extra && state.exp && !state.carry) {
    extra = { text: `CLEAN ${state.landed ?? 0}/${state.fired ?? 0}`, colour: (state.missed ?? 0) > 0 ? "rgba(255,90,110,0.9)" : CLEAN };
  }
  const atoms: RetroHudItem = { text: `ATOMS LEFT ${atomsLeft}`, colour: RETRO_WHITE };
  const slim = Boolean(state.exp || state.carry);
  // Left: the wave over the lives; right: the atoms over the extra count.
  retroHud(ctx, BURST_WORLD_W, { text: waveText }, [atoms, extra], slim ? { top: 1, pitch: 12, mainPx: 11, sidePx: 11, glow: 0 } : { glow: 0 });
  // The lives: under the wave on the full HUD; in burstRev 8+'s slim band, on the wave's row just after its text.
  ctx.font = `${slim ? 11 : 14}px ${RETRO_FONT}`;
  const waveW = typeof ctx.measureText === "function" ? ctx.measureText(waveText)?.width ?? 0 : 0;
  const livesX = slim ? 12 + Math.ceil(Number.isFinite(waveW) && waveW > 0 ? waveW : waveText.length * 11) + 10 : 12;
  const livesY = slim ? 3 : 26;
  for (let i = 0; i < burstLivesOf(state); i++) sprite(ctx, SHIP_ROWS, livesX + i * 14, livesY, 0.75, i < state.lives ? SHIP : "rgba(255,216,74,0.2)");
  // Stage 12 F4: every run that isn't complete (the lives gone, the buzzer) banks it under the Retro marquee, the wave
  // reached and the atoms popped counting up, in place of the old game-over sting; a complete run keeps FLAWLESS! and
  // its gold flash. Display only.
  retroRunBanked(
    ctx,
    key,
    "burst",
    // Not on a complete run, nor where the success layer says FLAWLESS! (its own condition, BURST_FX).
    state.ended !== 0 && !state.done && !(state.ended === 1 && !state.fu && state.lives === burstLivesOf(state) && state.cleared >= 4),
    state.tick,
    BURST_WORLD_W,
    burstFloorY(state),
    [
      { label: "WAVE", value: Math.max(1, state.wave), suffix: state.std ? ` OF ${BURST_V10_WAVES}` : "" },
      { label: "ATOMS", value: state.hits },
    ],
    { accent: CLEAN, delayMs: state.ended === 2 ? 200 : 0 },
  );
}

/**
 * Polish A1: a split's pixel shatter in the atom's colour and white, with "SPLIT!" (the smallest atom,
 * which vanishes, gets the shatter alone). Blitted from cached squares, so the game's own particle
 * rects (and their shared cap) are unchanged; skipped while the arena is crowded, as the particles are.
 */
function splitPop(ctx: CanvasRenderingContext2D, state: BurstState, key: object): void {
  const fresh = rise(key, "burst-pop", state.tick, state.popTick) > 0 && state.tick - state.popTick < 4;
  if (fresh && state.balls.length <= BURST_FX_ENEMY_THRESHOLD && state.shots.length <= BURST_FX_SHOT_THRESHOLD) {
    const x = state.popX / FP, y = state.popY / FP;
    const colour = retroNeon(BURST_COLOURS[state.popSize] ?? RETRO_WHITE);
    const r = burstRadius(state, state.popSize);
    addShatter(key, x, y, [colour, RETRO_WHITE, colour], state.popSize < 3 ? 12 : 8, r + 10);
    if (state.popSize < 3) addPop(key, x, y - r - 8, "SPLIT!", colour, 9, 3);
  }
  drawPops(ctx, key, BURST_WORLD_W);
}

/** Polish A1: a soft green light round a beam (one stretched glow blit; skipped under reduced effects). */
const beamHalos = new Map<string, ArtCanvas | null>();
function beamHalo(ctx: CanvasRenderingContext2D, x: number, top: number, height: number): void {
  if (arcadeReducedEffects()) return;
  let layer = beamHalos.get("beam");
  if (layer === undefined) {
    const canvas = artCanvas(32, 2);
    const c = canvas && (artContext(canvas) as CanvasRenderingContext2D | null);
    if (canvas && c) {
      c.fillStyle = linear(c, 0, 0, 32, 0, [[0, `${BEAM}00`], [0.5, `${BEAM}88`], [1, `${BEAM}00`]]);
      c.fillRect(0, 0, 32, 2);
    }
    layer = canvas && c ? canvas : null;
    beamHalos.set("beam", layer);
  }
  if (!layer) return;
  ctx.globalAlpha = 0.45;
  ctx.drawImage(layer as CanvasImageSource, x - 8, top, 16, height);
  ctx.globalAlpha = 1;
}

/**
 * The play screen round the arena (stage 12 N1, 5 Dec 2026; display only): Fission's own sky (its green glows and
 * stars, settling to black at the floor and the sides) continued past the world, reflected at its edges so there is no
 * seam. Static: painted once per size.
 */
const burstScenes = new Map<number, (ctx: CanvasRenderingContext2D, view: ArenaSceneView) => void>();
export function burstScene(floorY: number): (ctx: CanvasRenderingContext2D, view: ArenaSceneView) => void {
  let scene = burstScenes.get(floorY);
  if (!scene) {
    const sky = worldContinuedScene(`fission-space:${floorY}`, (c) => paintSpace(c, floorY));
    scene = (ctx, view) => {
      sky(ctx, view);
      // Under the floor the ground's own dark teal (the floor's soft edge) settles into the continued sky, so the floor
      // stays a soft edge and never a line between two blacks.
      const h = view.bottom - view.worldH;
      if (h <= 0.01) return;
      const g = ctx.createLinearGradient(0, view.worldH, 0, view.worldH + Math.min(h, 56));
      g.addColorStop(0, "#0B2722");
      g.addColorStop(0.3, "rgba(6,21,15,0.85)");
      g.addColorStop(1, "rgba(6,21,15,0)");
      ctx.fillStyle = g;
      ctx.fillRect(view.left, view.worldH - 1, view.right - view.left, Math.min(h, 56) + 1);
    };
    burstScenes.set(floorY, scene);
  }
  return scene;
}

/**
 * Polish A1: Fission's sky, painted once per arena height (backdrop): near-black with a deep green
 * glow rising from the ground and a fainter one overhead, and a pixel starfield; it settles to the
 * ground's dark teal at the floor (where the screen fill takes over) and to black at the sides.
 */
function paintSpace(c: CanvasRenderingContext2D, floorY: number): void {
  const W = BURST_WORLD_W;
  c.fillStyle = linear(c, 0, 0, 0, floorY, [[0, "#020604"], [0.6, "#03100A"], [1, "#072019"]]);
  c.fillRect(0, 0, W, floorY);
  blob(c, W * 0.5, floorY * 1.02, W * 0.85, "#0F7A45", 0.5, 0.75);
  blob(c, W * 0.2, floorY * 0.3, W * 0.5, "#0B5A3A", 0.26, 1.3);
  blob(c, W * 0.82, floorY * 0.45, W * 0.42, "#126B5A", 0.2, 1.3);
  pixelStars(c, 0, 0, W, floorY * 0.85, 120, 1717, ["#FFFFFF", "#B8FFD0", "#9FF5EA", "#E8FFE0"], 0.8);
  // The last few px settle to black under the floor's soft edge, as before, so the floor stays a soft
  // edge (not a line) against the ground below.
  c.fillStyle = linear(c, 0, floorY - 12, 0, floorY - 2, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,1)"]]);
  c.fillRect(0, floorY - 12, W, 12);
  for (const [x, x0, x1] of [[0, 0, 8], [W - 8, W, W - 8]] as const) {
    c.fillStyle = linear(c, x0, 0, x1, 0, [[0, "rgba(0,0,0,0.75)"], [1, "rgba(0,0,0,0)"]]);
    c.fillRect(x, 0, 8, floorY);
  }
}

export const burstArtGame: ArcadeGame<BurstState, ArcadeInputEvent | null> = { ...burstGame, draw };
const burstArtGameV2: ArcadeGame<BurstState, ArcadeInputEvent | null> = { ...burstGameFor(BURST_REV), draw };
const burstArtGameBand: ArcadeGame<BurstState, ArcadeInputEvent | null> = { ...burstGameFor(BURST_REV_BAND), draw };
const burstArtGameTall: ArcadeGame<BurstState, ArcadeInputEvent | null> = { ...burstGameFor(BURST_REV_TALL), draw };
const burstArtGameTarget: ArcadeGame<BurstState, ArcadeInputEvent | null> = { ...burstGameFor(BURST_REV_TARGET), draw };
const burstArtGameStrict: ArcadeGame<BurstState, ArcadeInputEvent | null> = { ...burstGameFor(BURST_REV_STRICT), draw };
/** The art game for a stored burstRev; cached so the stage sees one object per revision. */
const burstArtGameV8: ArcadeGame<BurstState, ArcadeInputEvent | null> = { ...burstGameFor(BURST_REV_CLEAN), draw };
const burstArtGameV9: ArcadeGame<BurstState, ArcadeInputEvent | null> = { ...burstGameFor(BURST_REV_CARRY), draw };
const burstArtGameV10: ArcadeGame<BurstState, ArcadeInputEvent | null> = { ...burstGameFor(BURST_REV_STD), draw };
/** burstRev 11: burstRev 10's play and look, scored on the fair-play rules. */
const burstArtGameV11: ArcadeGame<BurstState, ArcadeInputEvent | null> = { ...burstGameFor(BURST_REV_AIM), draw };
/** burstRev 12: burstRev 11's play and look, its wave clears kinder. */
const burstArtGameV12: ArcadeGame<BurstState, ArcadeInputEvent | null> = { ...burstGameFor(BURST_REV_WIDE), draw };
/** burstRev 13: burstRev 12 with bigger atoms (drawn from the state, burstRadius). */
const burstArtGameV13: ArcadeGame<BurstState, ArcadeInputEvent | null> = { ...burstGameFor(BURST_REV_BIG), draw };
/** burstRev 14 (D5): burstRev 13 with the middle atoms (drawn from the state, burstRadius, as burstRev 13). */
const burstArtGameV14: ArcadeGame<BurstState, ArcadeInputEvent | null> = { ...burstGameFor(BURST_REV_SMALL), draw };
export function burstArtGameFor(rev?: number | null, level?: Level | null): ArcadeGame<BurstState, ArcadeInputEvent | null> {
  // burstRev 15 (Overcharge, stage 12 O1): burstRev 14 drawn as it is, the window's edge from the shared feel layer.
  if (isBurstRetro(rev)) return { ...burstGameFor(rev, level), draw: draw };
  if (rev === BURST_REV_OVERCHARGE) return { ...burstGameFor(BURST_REV_OVERCHARGE, level), draw };
  if (rev === BURST_REV_SMALL) return level && level !== "normal" ? { ...burstGameFor(BURST_REV_SMALL, level), draw } : burstArtGameV14;
  // Stage 3 of the Retro overhaul: a level's burstRev 13 (its own init), drawn as Normal's.
  if (rev === BURST_REV_BIG && level && level !== "normal") return { ...burstGameFor(BURST_REV_BIG, level), draw };
  if (rev === BURST_REV_BIG) return burstArtGameV13;
  if (rev === BURST_REV_WIDE) return burstArtGameV12;
  if (rev === BURST_REV_AIM) return burstArtGameV11;
  if (rev === BURST_REV_STD) return burstArtGameV10;
  if (rev === BURST_REV_CARRY) return burstArtGameV9;
  if (rev === BURST_REV_CLEAN) return burstArtGameV8;
  if (rev === BURST_REV_STRICT) return burstArtGameStrict;
  if (rev === BURST_REV_TARGET) return burstArtGameTarget;
  if (rev === BURST_REV_TALL) return burstArtGameTall;
  if (rev === BURST_REV_BAND) return burstArtGameBand;
  return rev === BURST_REV ? burstArtGameV2 : burstArtGame;
}

/* ================= burstRev 8 features (display only) ================= */

const GOLD_ATOM = "#FFD84A";
const GOLDEN_BODY = "#FFF6D5";
const CLEAN = "#7CFFB0";
const DOUBLE_ICON = ["XXXXXXXX", "X.X..X.X", "X.X..X.X", "X.X..X.X", "X.X..X.X", "X.X..X.X", "X.X..X.X", "XXXXXXXX"];
type V8Memo = { tick: number; golds: number; cleared: number; doubles: number; freezes: number; missed: number };
const v8Memos = new WeakMap<object, V8Memo>();

/**
 * burstRev 8's golden atom (a gold atom sprite in its 18 px hit disc with a soft glow and a countdown
 * ring emptying over its four seconds, reddening in the last) and pops for a golden atom ("GOLD +6"), a
 * fast wave ("FAST +n"), a clean wave ("CLEAN +5"), a missed shot ("MISS") and the power-ups. Under
 * reduced motion nothing turns; under reduced effects the glows are skipped (glow() does that itself).
 */
function drawV8(ctx: CanvasRenderingContext2D, state: BurstState, key: object): void {
  const still = reducedMotion();
  const n = burstGoldenNow(state, state.tick + 1);
  if (n >= 0) {
    const g = state.goldens![n]!;
    const x = g.x, y = g.y;
    const left = 1 - Math.max(0, state.tick - g.tick) / BURST_V8_GOLDEN_LIFE;
    glow(ctx, GOLD_ATOM, x, y, BURST_GOLD_R + 10, BURST_GOLD_R + 10, 0.75);
    const stamp = cachedArt("atom:golden", BURST_GOLD_R * 2, BURST_GOLD_R * 2, GOLDEN_BODY, 0, (c) => paintAtom(c, BURST_GOLD_R, GOLDEN_BODY, 3));
    if (stamp) blit(ctx, stamp, x - BURST_GOLD_R, y - BURST_GOLD_R);
    const turn = still ? 0 : state.tick * 0.12;
    ctx.fillStyle = RETRO_WHITE;
    for (let i = 0; i < 4; i++) {
      const a = turn + (i * Math.PI) / 2;
      ctx.fillRect(Math.round(x + Math.cos(a) * BURST_GOLD_R) - 1, Math.round(y + Math.sin(a) * BURST_GOLD_R) - 1, 3, 3);
    }
    // The countdown: 2 px pixels round it, the lit share emptying clockwise.
    const dots = 28;
    const lit = Math.ceil(dots * left);
    ctx.fillStyle = left < 0.25 ? "#FF6B4A" : GOLD_ATOM;
    for (let i = 0; i < lit; i++) {
      const a = -Math.PI / 2 + (i / dots) * Math.PI * 2;
      ctx.fillRect(Math.round(x + Math.cos(a) * (BURST_GOLD_R + 5)) - 1, Math.round(y + Math.sin(a) * (BURST_GOLD_R + 5)) - 1, 2, 2);
    }
    retroText(ctx, `+${BURST_V8_GOLDEN_PTS}`, x, y - BURST_GOLD_R - 16, 8, GOLD_ATOM, "center");
  }
  let golds = 0;
  for (let bits = state.goldHit ?? 0; bits; bits &= bits - 1) golds++;
  const now = { tick: state.tick, golds, cleared: state.cleared, doubles: state.doubles ?? 0, freezes: state.freezes ?? 0, missed: state.missed ?? 0 };
  let memo = v8Memos.get(key);
  if (!memo || state.tick < memo.tick) memo = now;
  const px = state.popX / FP, py = state.popY / FP;
  const floor = burstFloorY(state);
  if (now.golds > memo.golds) addPop(key, px, py - 12, `GOLD +${BURST_V8_GOLDEN_PTS}`, GOLD_ATOM, 10, 4);
  if (now.cleared > memo.cleared) {
    if ((state.lastClean ?? 0) > 0) addPop(key, BURST_WORLD_W / 2, floor / 2 - 16, `CLEAN +${BURST_V8_CLEAN_PTS}`, CLEAN, 10, 4);
    if ((state.lastClear ?? 0) > 0) addPop(key, BURST_WORLD_W / 2, floor / 2, `FAST +${state.lastClear}`, SHIP, 10, 4);
  }
  if (now.missed > memo.missed) addPop(key, state.x / FP, floor - 60, "MISS", "#FF5A6E", 8, 3);
  if (now.doubles > memo.doubles) addPop(key, state.x / FP, floor - 50, "DOUBLE!", BEAM, 10, 4);
  if (now.freezes > memo.freezes) addPop(key, state.x / FP, floor - 50, "FREEZE!", ICE, 10, 4);
  v8Memos.set(key, now);
}

/* ================= burstRev 9 (display only) ================= */

const BURST_ICON_ROWS = ["...XX...", "..XXXX..", ".XXXXXX.", "XXXXXXXX", ".XXXXXX.", "..XXXX..", "...XX..."];
type V9Memo = { tick: number; golds: number; cleared: number; doubles: number; freezes: number; bursts: number };
const v9Memos = new WeakMap<object, V9Memo>();

/** The power-up a carrier atom holds, drawn small in its nucleus (inside the disc), so players can see what it will drop. */
function carriedMark(ctx: CanvasRenderingContext2D, kind: number, x: number, y: number): void {
  if (kind === BURST_ICON_FREEZE) sprite(ctx, SNOWFLAKE, x - 3.5, y - 3.5, 1, ICE);
  else if (kind === BURST_ICON_DOUBLE) sprite(ctx, DOUBLE_ICON, x - 4, y - 4, 1, BEAM);
  else sprite(ctx, BURST_ICON_ROWS, x - 4, y - 3.5, 1, SHIP);
}

/**
 * burstRev 9: carrier atoms show their power-up in the nucleus; the golden atom bounces (a gold atom sprite in
 * its 18 px hit disc, a soft glow and a countdown ring emptying over its five seconds, reddening in the last);
 * pops for a golden atom ("GOLD +6"), a wave-clear bonus ("CLEAR +n") and the power-ups. Under reduced motion
 * nothing turns; under reduced effects the glows are skipped (glow() does that itself).
 */
function drawV9(ctx: CanvasRenderingContext2D, state: BurstState, key: object): void {
  const still = reducedMotion();
  const carriers = state.carriers ?? [];
  for (const ball of state.balls) {
    const c = ball.id === undefined ? undefined : carriers.find((item) => item.id === ball.id);
    if (c) carriedMark(ctx, c.kind, ball.x / FP, ball.y / FP);
  }
  const n = state.gn ?? -1;
  if (n >= 0) {
    const g = state.goldens![n]!;
    const x = (state.gx ?? 0) / FP, y = (state.gy ?? 0) / FP;
    // burstRev 10's golden atom appears with its wave, so its fade time is in the state.
    const left = state.std ? Math.max(0, burstGoldenUntil(state) - state.tick) / BURST_V9_GOLDEN_LIFE : 1 - Math.max(0, state.tick - g.tick) / BURST_V9_GOLDEN_LIFE;
    glow(ctx, GOLD_ATOM, x, y, BURST_GOLD_R + 10, BURST_GOLD_R + 10, 0.75);
    const stamp = cachedArt("atom:golden", BURST_GOLD_R * 2, BURST_GOLD_R * 2, GOLDEN_BODY, 0, (c) => paintAtom(c, BURST_GOLD_R, GOLDEN_BODY, 3));
    if (stamp) blit(ctx, stamp, x - BURST_GOLD_R, y - BURST_GOLD_R);
    const turn = still ? 0 : state.tick * 0.12;
    ctx.fillStyle = RETRO_WHITE;
    for (let i = 0; i < 4; i++) {
      const a = turn + (i * Math.PI) / 2;
      ctx.fillRect(Math.round(x + Math.cos(a) * BURST_GOLD_R) - 1, Math.round(y + Math.sin(a) * BURST_GOLD_R) - 1, 3, 3);
    }
    const dots = 28;
    const lit = Math.ceil(dots * left);
    ctx.fillStyle = left < 0.2 ? "#FF6B4A" : GOLD_ATOM;
    for (let i = 0; i < lit; i++) {
      const a = -Math.PI / 2 + (i / dots) * Math.PI * 2;
      ctx.fillRect(Math.round(x + Math.cos(a) * (BURST_GOLD_R + 5)) - 1, Math.round(y + Math.sin(a) * (BURST_GOLD_R + 5)) - 1, 2, 2);
    }
    retroText(ctx, `+${state.std ? BURST_V10_GOLDEN_PTS : BURST_V8_GOLDEN_PTS}`, x, y - BURST_GOLD_R - 16, 8, GOLD_ATOM, "center");
  }
  let golds = 0;
  for (let bits = state.goldHit ?? 0; bits; bits &= bits - 1) golds++;
  const now = { tick: state.tick, golds, cleared: state.cleared, doubles: state.doubles ?? 0, freezes: state.freezes ?? 0, bursts: state.bursts ?? 0 };
  let memo = v9Memos.get(key);
  if (!memo || state.tick < memo.tick) memo = now;
  const px = state.popX / FP, py = state.popY / FP;
  const floor = burstFloorY(state);
  if (now.golds > memo.golds) addPop(key, px, py - 12, `GOLD +${state.std ? BURST_V10_GOLDEN_PTS : BURST_V8_GOLDEN_PTS}`, GOLD_ATOM, 10, 4);
  if (now.cleared > memo.cleared && (state.lastClear ?? 0) > 0) addPop(key, BURST_WORLD_W / 2, floor / 2, `CLEAR +${state.lastClear}`, CLEAN, 10, 4);
  if (now.doubles > memo.doubles) addPop(key, state.x / FP, floor - 50, "DOUBLE!", BEAM, 10, 4);
  if (now.freezes > memo.freezes) addPop(key, state.x / FP, floor - 50, "FREEZE!", ICE, 10, 4);
  if (now.bursts > memo.bursts) addPop(key, state.x / FP, floor - 50, "BURST!", SHIP, 10, 4);
  v9Memos.set(key, now);
}

/**
 * Fission's in-world moments (the Retro overhaul, stage 2; display only, read from the state): a wasted beam (one that
 * reaches the ceiling with no hit, burstRev 11's whiffs) fizzles there in a grey puff; an atom skimming within 6 px over
 * the ship (burstOverhead, shared with its hum) shimmers a ring over it; a life lost breaks the ship's colour into shards.
 */
function burstEffects(ctx: CanvasRenderingContext2D, state: BurstState, ceil: number, floor: number): void {
  const fx = retroFx(ctx, "burst", state.tick);
  // The beam nearest the ceiling this frame, so a whiff counted on the next one knows where it ended.
  const lastX = fx.get("beamX", state.x / FP);
  let topShot: { x: number; top: number } | null = null;
  for (const shot of state.shots) if (!topShot || shot.top < topShot.top) topShot = { x: shot.x / FP, top: shot.top };
  fx.rise("fizzle", state.whiffs ?? 0, () => ({ x: lastX, y: ceil + 2, n: 0 }));
  if (topShot) fx.set("beamX", topShot.x);
  fx.each("fizzle", 18, (e, age) => {
    fxPuff(fx, ctx, e.x, e.y, age, "#9AA3B2", 7);
    fxSparks(fx, ctx, e.x, e.y, age, "#C9CED6", { n: 4, spread: 8, seed: e.tick });
  });
  const near = burstOverhead(state);
  if (near && !fx.latest("near", 24)) fx.log("near", { x: near.x, y: near.y, n: 0 });
  fx.each("near", 18, (e, age) => fxRing(fx, ctx, state.x / FP, e.y + 2, 8, 22, age, "#FFFFFF", 1));
  fx.rise("lives", -state.lives, () => ({ x: state.x / FP, y: floor - 18, n: 0 }));
  fx.each("lives", 30, (e, age) => fxShards(fx, ctx, e.x, e.y, age, RETRO_RED, { n: 12, r: 8, seed: e.tick }));
}
