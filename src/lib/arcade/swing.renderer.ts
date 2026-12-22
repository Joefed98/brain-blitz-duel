import { brushes } from "./actionBrushes.renderer.js";
import { actionFoot, actionPill, finishAction } from "./action.renderer";
import { successHud, successFrame, SUCCESS_ACCENTS } from "./success.renderer";
import { courseGhostsNow, drawGhostFigure, nearestCourseGhosts } from "./courseGhosts.renderer";
import { drawArtSprite } from "./sprites.renderer";
import { arcadeFx, ARCADE_FX_DISPLAY_FONT } from "./arcadeFx.renderer";
import { SWING_FX_V14, swingFxFor } from "./arcadeFxGames.renderer";
/**
 * Swing art pass. Render only: reads SwingState and never mutates it. The lava
 * surface is the sim's floor line, stalactites use the sim's spike polygon and
 * the figure stays inside the sim's 10 px body radius.
 */
import type { CanvasSize } from "./engine";
import {
  swingGame,
  swingGameFor,
  swingJetAt,
  swingMetres,
  SWING_CHASE_REACH,
  SWING_FINISH_M,
  SWING_JET_BUBBLE,
  SWING_JET_ERUPT,
  SWING_JET_HALF_W,
  SWING_REV,
  SWING_REV_BAND,
  SWING_ROCK_HALF_H,
  SWING_ROCK_HALF_W,
  SWING_ROCK_WARN,
  SWING_ROCK_WARN_V6,
  SWING_REV_TUNED,
  SWING_REV_TUNEC,
  SWING_REV_SPREAD,
  SWING_REV_TALL, SWING_REV_TARGET, SWING_REV_STRICT,
  SWING_STAR_R,
  swingStarTotal,
  SWING_GOLD,
  swingWorldH,
  swingWorldW,
  swingFeatureCounts,
  swingRunningSection,
  swingSectionPar,
  expand13LedgeGone,
  SWING_COMBO_EVERY,
  SWING_GATE_HALF_W,
  SWING_GEM_R,
  SWING_LEDGE_CRUMBLE,
  SWING_LEDGE_THICK,
  SWING_V18_RADIUS,
  SWING_REV_EXPAND,
  SWING_REV_ASSAULT,
  SWING_REV_REWORK,
  SWING_REV_DARK,
  SWING_REV_SLIDE,
  SWING_REV_BIG,
  SWING_REV_LADDER,
  swingLadderLevel,
  swingAnchorAt,
  swingStreakNow,
  SWING_V17_STREAK_BLOCK,
  SWING_NO_DARK,
  SWING_KIND_SWING,
  SWING_V16_HOOK_LIGHT,
  swingDarkFrom,
  swingHookLit,
  swingAssaultClock,
  swingAssaultCounts,
  swingAssaultPar,
  swingAssaultLedges,
  type SwingState,
  swingLevelGame,
  swingPuzzleLevel,
} from "./swing";
import { artHash, reducedMotion } from "./art.renderer";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { GRAPPLER_HERO_GROW, GRAPPLER_V18_SCALE, drawHero, heroGrow, heroPose } from "./hero.renderer";
import { ANG_PER_RAD } from "./trig";
import { ACTION_HUD_EDGE, ACTION_HUD_TOP, ACTION_ROW_STEP, ACTION_CHIP_H, actionChipWidth, drawActionHud, type ActionChip } from "./actionHud.renderer";
import { drawPteroShadow, drawSpeedStreak, drawStreakMeter, drawSwingEnd, swingGrabFlex } from "./swingEffects.renderer";
import { swingOutOfReach } from "./swingPress";
import { isSwingRace, isSwingRaceState, raceTarget, SR, SWING_RACE_OF, swingRaceShare, swingRaceWon, type SwingRaceState } from "./swingRace";
import {
  JUNGLE,
  drawJungleBackdrop,
  drawJungleCanopy,
  drawJungleGate,
  drawJungleGlow,
  drawJungleGrabPoints,
  drawJunglePlatform,
  drawJungleRiver,
  drawJungleRope,
  drawJungleSqueeze,
  drawJungleVinePaths,
  drawPterodactyl,
  swingJungleDepthStep,
  SWING_DEPTH_STEPS,
} from "./swingJungle.renderer";

/** Grappler's hero pose (stick figure joints, 3.4 px head, 2.4 px stick), refilled every frame. */
const grapplerHero = heroGrow(Object.assign(heroPose(), { headR: 3.4, stick: 2.4 }), GRAPPLER_HERO_GROW);
/** The sim's angle units per radian on a rope (swing.ts's SUB × ANG_PER_RAD): om / ROPE_RAD is radians a tick. */
const ROPE_RAD = 16 * ANG_PER_RAD;
import { drawGrapplerDragon } from "./grapplerDragon.renderer";
import { drawGrapplerDragonV3 } from "./grapplerDragonV3.renderer";

/* Mirrors of private sim constants, used only to place art on the same geometry. */
const FP = 256;
const COL = 40 * FP;
const START_X = 3000 * FP;
const METRE = 40 * FP;
const SPIKE_HALF = 16;
const SPIKE_DEPTH = 56;

function lerpAt(arr: readonly number[], x: number): number {
  const i = Math.max(0, Math.min(arr.length - 2, Math.trunc(x / COL)));
  const f = x - i * COL;
  return arr[i]! + Math.trunc(((arr[i + 1]! - arr[i]!) * f) / COL);
}

/** The game's drawing through the shared success layer (presentation only). */
const jungleFx = { ...SWING_FX_V14, events: [] };
export function drawSwingArt(ctx: CanvasRenderingContext2D, state: SwingState, size: CanvasSize): void {
  if(state.dark===2 && state.ended){
    const counts=swingAssaultCounts(state);
    return finishAction(ctx,state,size.width,size.height,"grap",isSwingRaceState(state)?swingRaceWon(state):counts.sections===counts.sectionTotal);
  }
  arcadeFx(ctx, state.dark === 2 ? jungleFx : swingFxFor(state), state, () => drawSwingArtWorld(ctx, state, size), size);
}

function drawSwingArtWorld(ctx: CanvasRenderingContext2D, state: SwingState, size: CanvasSize): void {
  // swingRev 17 (the revision rooms deal) draws the prehistoric jungle canopy (3 Nov 2026; display only).
  if (state.slide) {
    drawSwingJungleWorld(ctx, state, size);
    return;
  }
  // swingRev 9: the taller cavern (its lava 110 px lower); 620 on every earlier revision.
  // swingRev 13: the expansion's wider, taller view (450 × 844); 390 wide on every earlier revision.
  const SWING_WORLD_H = swingWorldH(state);
  const SWING_WORLD_W = swingWorldW(state);
  const deep = SWING_WORLD_H - 620;
  const still = reducedMotion();
  // Reduced effects (lib/fx/lowEnd.ts, slow devices only): no distant parallax rock, lava light,
  // molten swirls, floating crust or soft surface glow. Nothing that collides or scores is skipped.
  const lite = arcadeReducedEffects();
  const t = still ? 0 : state.tick / 60;
  const scale = Math.min(size.width / SWING_WORLD_W, size.height / SWING_WORLD_H);
  const ox = (size.width - SWING_WORLD_W * scale) / 2;
  const oy = (size.height - SWING_WORLD_H * scale) / 2;
  ctx.save();
  ctx.clearRect(0, 0, size.width, size.height);
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.rect(0, 0, SWING_WORLD_W, SWING_WORLD_H);
  ctx.clip();
  const cam = state.camX / FP;
  const sx = (x: number) => x / FP - cam;
  const first = Math.max(0, Math.min(state.ceil.length - 2, Math.trunc(state.camX / COL) - 1));
  const last = Math.min(state.ceil.length - 1, first + Math.ceil(SWING_WORLD_W / 40) + 2);
  const ceilingAt = (x: number) => lerpAt(state.ceil, Math.round((x + cam) * FP)) / FP;
  // Polish G: the solid rock above the ceiling line (the sim's boundary), shaded and faceted.
  drawRockMass(ctx, state, first, last, sx);
  // All cave scenery stays below the authoritative ceiling, not the screen edge.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(sx(first * COL), ceilingAt(sx(first * COL)));
  for (let i = first + 1; i <= last; i++) ctx.lineTo(sx(i * COL), ceilingAt(sx(i * COL)));
  ctx.lineTo(sx(last * COL), SWING_WORLD_H);
  ctx.lineTo(sx(first * COL), SWING_WORLD_H);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = "#08060A";
  ctx.fillRect(0, 0, SWING_WORLD_W, SWING_WORLD_H);

  // Cavern back wall: a deep warm haze, then two layers of distant rock at slow parallax.
  const haze = ctx.createLinearGradient(0, 80, 0, SWING_WORLD_H);
  haze.addColorStop(0, "#0A070B");
  haze.addColorStop(0.6, "#160B0C");
  haze.addColorStop(1, "#2A0D08");
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, SWING_WORLD_W, SWING_WORLD_H);
  // Polish A4 (25 Oct 2026, display only): a far ceiling of stalactites at slow parallax, behind
  // everything and darker than any hazard, so it reads as distance (the near ceiling's own spikes are the sim's).
  if (!lite) drawFarStalactites(ctx, cam, SWING_WORLD_W);
  // The distant rock keeps its height above the lava.
  for (const [par, base, span, colour, step] of lite ? [] : ([[0.15, 250 + deep, 90, "#160D10", 46], [0.3, 330 + deep, 70, "#21131A", 30]] as const)) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(-20, SWING_WORLD_H);
    const off = (cam * par) % step;
    const k0 = Math.floor((cam * par) / step);
    for (let k = -1; k <= SWING_WORLD_W / step + 2; k++) {
      const h = artHash(k0 + k, step);
      ctx.lineTo(k * step - off, base + (h % span));
    }
    ctx.lineTo(SWING_WORLD_W + 20, SWING_WORLD_H);
    ctx.closePath();
    ctx.fill();
    // Polish A4: the layer's face warms towards the lava below it, and its ridge catches an orange rim light.
    ctx.save();
    ctx.clip();
    const face = ctx.createLinearGradient(0, base, 0, SWING_WORLD_H);
    face.addColorStop(0, "rgba(255,110,50,0)");
    face.addColorStop(1, `rgba(255,96,40,${par > 0.2 ? 0.2 : 0.12})`);
    ctx.fillStyle = face;
    ctx.fillRect(0, base, SWING_WORLD_W, SWING_WORLD_H - base);
    ctx.restore();
    ctx.strokeStyle = par > 0.2 ? "rgba(255,138,70,0.34)" : "rgba(255,120,70,0.2)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  // Lava light cast up onto nearby rock.
  const lavaTop = Math.min(...state.floor.slice(first, last + 1)) / FP;
  if (!lite) {
    // Polish A4: a taller, warmer glow over the lower cave, breathing slowly with the lava.
    const cast = ctx.createLinearGradient(0, lavaTop - 260, 0, lavaTop + 10);
    cast.addColorStop(0, "rgba(255,90,30,0)");
    cast.addColorStop(0.55, `rgba(255,100,36,${0.1 + (still ? 0 : 0.02 * Math.sin(t * 1.7))})`);
    cast.addColorStop(1, `rgba(255,96,30,${0.34 + (still ? 0 : 0.05 * Math.sin(t * 1.7))})`);
    ctx.fillStyle = cast;
    ctx.fillRect(0, lavaTop - 260, SWING_WORLD_W, SWING_WORLD_H - lavaTop + 260);
  }

  // Narrow rock band begins at the sim's ceiling line and faces down into the cave.
  ctx.beginPath();
  ctx.moveTo(sx(first * COL), ceilingAt(sx(first * COL)));
  for (let i = first + 1; i <= last; i++) ctx.lineTo(sx(i * COL), ceilingAt(sx(i * COL)));
  for (let i = last; i >= first; i--) ctx.lineTo(sx(i * COL), ceilingAt(sx(i * COL)) + 5);
  ctx.closePath();
  const rock = ctx.createLinearGradient(0, 0, 0, 110);
  rock.addColorStop(0, "#0E0B0E");
  rock.addColorStop(1, "#2A2024");
  ctx.fillStyle = rock;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,170,120,0.22)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = first; i <= last; i++) {
    const x = sx(i * COL);
    const y = state.ceil[i]! / FP;
    if (i === first) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Stalactites: the sim's spike polygon in dark rock, some dripping lava.
  for (const s of state.spikes) {
    const x = sx(s.x);
    if (x < -40 || x > SWING_WORLD_W + 40) continue;
    const top = s.top / FP;
    // Intersection of cave ceiling and the unchanged full-width hazard envelope.
    ctx.save();
    ctx.beginPath();
    ctx.rect(Math.max(0, x - SPIKE_HALF), Math.max(0, top),
      Math.max(0, Math.min(SWING_WORLD_W, x + SPIKE_HALF) - Math.max(0, x - SPIKE_HALF)),
      Math.max(0, Math.min(SWING_WORLD_H, top + SPIKE_DEPTH) - Math.max(0, top)));
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(x - SPIKE_HALF, Math.max(top, ceilingAt(x - SPIKE_HALF)));
    ctx.lineTo(x - 8, Math.max(0, top + SPIKE_DEPTH));
    ctx.lineTo(x, Math.max(0, top + 24));
    ctx.lineTo(x + 8, Math.max(0, top + SPIKE_DEPTH));
    ctx.lineTo(x + SPIKE_HALF, Math.max(top, ceilingAt(x + SPIKE_HALF)));
    for (let px = x + SPIKE_HALF; px >= x - SPIKE_HALF; px -= 4) ctx.lineTo(px, Math.max(top, ceilingAt(px)));
    ctx.closePath();
    // Clip the rim to the sim's full-width, top-to-lowest-tip hazard zone.
    ctx.save();
    ctx.clip();
    const g = ctx.createLinearGradient(x - SPIKE_HALF, 0, x + SPIKE_HALF, 0);
    g.addColorStop(0, "#54404A");
    g.addColorStop(0.35, "#33262B");
    g.addColorStop(0.7, "#1E1519");
    g.addColorStop(1, "#110B0E");
    ctx.fillStyle = g;
    ctx.fill();
    // Lava light from below warms the tips; a lit ridge runs down each point (inside the polygon).
    const warm = ctx.createLinearGradient(0, top + SPIKE_DEPTH - 22, 0, top + SPIKE_DEPTH);
    warm.addColorStop(0, "rgba(255,110,40,0)");
    warm.addColorStop(1, "rgba(255,110,40,0.35)");
    ctx.fillStyle = warm;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,214,170,0.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 13, Math.max(top, ceilingAt(x - 13)) + 4);
    ctx.lineTo(x - 8.5, top + SPIKE_DEPTH - 4);
    ctx.moveTo(x + 2, top + 18);
    ctx.lineTo(x + 6.5, top + SPIKE_DEPTH - 8);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,120,60,0.6)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - SPIKE_HALF, Math.max(top, ceilingAt(x - SPIKE_HALF)));
    ctx.lineTo(x - 8, Math.max(0, top + SPIKE_DEPTH));
    ctx.lineTo(x, Math.max(0, top + 24));
    ctx.lineTo(x + 8, Math.max(0, top + SPIKE_DEPTH));
    ctx.lineTo(x + SPIKE_HALF, Math.max(top, ceilingAt(x + SPIKE_HALF)));
    ctx.stroke();
    ctx.restore();
    ctx.restore();
    const h = artHash(s.x);
    if (h % 3 === 0) {
      // Glowing lava seam on the tips, and a falling drip.
      for (const tip of [x - 8, x + 8]) {
        ctx.fillStyle = "#FF7A2A";
        ctx.beginPath();
        ctx.arc(tip, top + SPIKE_DEPTH - 1.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!still) {
        const cycle = ((state.tick + (h % 90)) % 90) / 90;
        const tip = (h >>> 3) % 2 ? x - 8 : x + 8;
        ctx.globalAlpha = 1 - cycle;
        ctx.fillStyle = "#FFB040";
        ctx.beginPath();
        ctx.arc(tip, top + SPIKE_DEPTH + cycle * 40, 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  for (const [i, dragon] of (state.dragons ?? []).entries()) {
    const x = sx(dragon.x);
    if (x < -30 || x > SWING_WORLD_W + 30) continue;
    const phase = still ? 0 : Math.floor(state.tick / 8) + i * 2;
    if (dragon.hw > 20 * FP) drawGrapplerDragonV3(ctx, x, dragon.y / FP, phase);
    else drawGrapplerDragon(ctx, x, dragon.y / FP, phase);
  }

  // swingRev 4: loose stalactites. Hanging, they look cracked; warning, they shake and throw a
  // shadow on the lava below; falling, the rock fills its 18 × 32 hit box.
  for (const r of state.rocks ?? []) {
    if (r.phase === 3) continue;
    const x = sx(r.x);
    if (x < -30 || x > SWING_WORLD_W + 30) continue;
    const hw = SWING_ROCK_HALF_W / FP;
    const hh = SWING_ROCK_HALF_H / FP;
    const floorY = lerpAt(state.floor, r.x) / FP;
    let cy = r.phase === 2 ? r.y / FP : r.top / FP + hh;
    let shake = 0;
    if (r.phase === 1 && !still) shake = Math.sin(state.tick * 2.3) * 1.5;
    const warnTicks = state.tuned ? SWING_ROCK_WARN_V6 : SWING_ROCK_WARN;
    if (r.phase === 1 && state.tuned) {
      // swingRev 6: no warning line; grit and chips crumble off the stalactite, more as the drop nears.
      drawCrumble(ctx, x, r.top / FP + hh * 2, floorY, r.t / warnTicks, r.t, r.x, still);
    }
    if (r.phase >= 1 && state.tuned) {
      const k = r.phase === 1 ? r.t / warnTicks : 1;
      ctx.fillStyle = `rgba(0,0,0,${0.25 + 0.35 * k})`;
      ctx.beginPath();
      ctx.ellipse(x, floorY - 2, hw * (0.6 + 0.8 * k), 3 + 2 * k, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (r.phase >= 1) {
      // Shadow on the lava: grows and darkens as the drop nears.
      const k = r.phase === 1 ? r.t / warnTicks : 1;
      ctx.fillStyle = `rgba(0,0,0,${0.35 + 0.35 * k})`;
      ctx.beginPath();
      ctx.ellipse(x, floorY - 2, hw * (0.6 + 0.8 * k), 3 + 2 * k, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(255,77,94,${0.4 + 0.4 * k})`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(x, cy + hh + 2);
      ctx.lineTo(x, floorY - 6);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (r.phase === 2 && !still) {
      ctx.fillStyle = "rgba(255,200,160,0.18)";
      ctx.fillRect(x - hw + 3, cy - hh - 18, hw * 2 - 6, 18);
    }
    cy = Math.round(cy);
    const left = x - hw + shake;
    const stone = ctx.createLinearGradient(left, 0, left + hw * 2, 0);
    stone.addColorStop(0, r.phase === 0 ? "#6A565C" : "#8A6E74");
    stone.addColorStop(0.55, r.phase === 0 ? "#45363A" : "#62494F");
    stone.addColorStop(1, r.phase === 0 ? "#2A1F23" : "#3E2C31");
    ctx.fillStyle = stone;
    ctx.strokeStyle = r.phase === 0 ? "rgba(255,170,120,0.45)" : "#FF4D5E";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(left, cy - hh);
    ctx.lineTo(left + hw * 2, cy - hh);
    ctx.lineTo(left + hw * 1.4, cy + hh * 0.3);
    ctx.lineTo(left + hw, cy + hh);
    ctx.lineTo(left + hw * 0.6, cy + hh * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.6)";
    ctx.beginPath();
    ctx.moveTo(left + hw * 0.7, cy - hh + 3);
    ctx.lineTo(left + hw * 1.1, cy - hh * 0.2);
    ctx.lineTo(left + hw * 0.9, cy + hh * 0.2);
    ctx.stroke();
  }

  // swingRev 4: the chasing dragon, its jaws on the catch line.
  if ((state.chaseX ?? 0) !== 0) {
    const x = sx((state.chaseX ?? 0) + SWING_CHASE_REACH - 32 * FP);
    if (x > -40 && x < SWING_WORLD_W + 40) drawGrapplerDragonV3(ctx, x, (state.chaseY ?? 0) / FP, still ? 0 : Math.floor(state.tick / 6));
  }

  // Distance posts every 100 m; 500 m is a gold gate (swingRev 14's course counts sections instead).
  for (let m = 100; m <= (state.assault ? 0 : SWING_FINISH_M); m += 100) {
    const x = sx(START_X + m * METRE);
    if (x < -30 || x > SWING_WORLD_W + 30) continue;
    const floorY = lerpAt(state.floor, START_X + m * METRE) / FP;
    const ceilY = lerpAt(state.ceil, START_X + m * METRE) / FP;
    if (m === SWING_FINISH_M) {
      const glow = ctx.createLinearGradient(x - 14, 0, x + 14, 0);
      glow.addColorStop(0, "rgba(245,184,46,0)");
      glow.addColorStop(0.5, "rgba(245,184,46,0.28)");
      glow.addColorStop(1, "rgba(245,184,46,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(x - 14, ceilY, 28, floorY - ceilY);
      ctx.strokeStyle = SWING_GOLD;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 10, floorY);
      ctx.lineTo(x - 10, ceilY);
      ctx.moveTo(x + 10, floorY);
      ctx.lineTo(x + 10, ceilY);
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(x, ceilY);
      ctx.lineTo(x, floorY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = SWING_GOLD;
      ctx.font = "700 13px 'JetBrains Mono', ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(`${m} m`, x, ceilY + 18);
    } else {
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, floorY - 4);
      ctx.lineTo(x, floorY - 70);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.3)";
      ctx.font = "600 11px 'JetBrains Mono', ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(`${m} m`, x, floorY - 76);
    }
  }

  // Lava: surface on the sim floor line (waves within 1.5 px), crust at the edges.
  const wave = (wx: number) => (still ? 0 : Math.sin(wx * 0.045 + t * 1.2) * 1.2 + Math.sin(wx * 0.11 - t * 0.8) * 0.3);
  const surface: Array<[number, number]> = [];
  for (let px = -4; px <= SWING_WORLD_W + 4; px += 6) {
    surface.push([px, lerpAt(state.floor, Math.round((px + cam) * FP)) / FP + wave(px + cam)]);
  }
  ctx.beginPath();
  ctx.moveTo(-4, SWING_WORLD_H);
  for (const [px, py] of surface) ctx.lineTo(px, py);
  ctx.lineTo(SWING_WORLD_W + 4, SWING_WORLD_H);
  ctx.closePath();
  const lava = ctx.createLinearGradient(0, lavaTop, 0, SWING_WORLD_H);
  lava.addColorStop(0, "#FFB23A");
  lava.addColorStop(0.15, "#FF5A1F");
  lava.addColorStop(0.6, "#B3200F");
  lava.addColorStop(1, "#4A0B08");
  ctx.fillStyle = lava;
  ctx.fill();
  // Slow molten swirls inside.
  ctx.save();
  ctx.clip();
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = "#FFE08A";
  ctx.lineWidth = 2;
  if (!lite) for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    for (let px = 0; px <= SWING_WORLD_W; px += 10) {
      const y = lavaTop + 14 + k * 16 + Math.sin((px + cam) * 0.03 + t * (0.5 + k * 0.2) + k) * 4;
      if (px === 0) ctx.moveTo(px, y);
      else ctx.lineTo(px, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Dark crust at the screen edges of the pool.
  for (const [x0, x1] of [[0, 40], [SWING_WORLD_W, SWING_WORLD_W - 40]] as const) {
    const crust = ctx.createLinearGradient(x0, 0, x1, 0);
    crust.addColorStop(0, "rgba(20,8,6,0.85)");
    crust.addColorStop(1, "rgba(20,8,6,0)");
    ctx.fillStyle = crust;
    ctx.fillRect(Math.min(x0, x1), lavaTop - 4, 40, SWING_WORLD_H);
  }
  // Polish A4: a bright highlight flowing along under the surface.
  if (!lite) {
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = "rgba(255,214,120,0.22)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let px = -4; px <= SWING_WORLD_W + 4; px += 8) {
      const flow = still ? 0 : t * 22;
      const y = lerpAt(state.floor, Math.round((px + cam) * FP)) / FP + wave(px + cam) + 7 + Math.sin((px + cam - flow) * 0.06) * 2.2;
      if (px === -4) ctx.moveTo(px, y);
      else ctx.lineTo(px, y);
    }
    ctx.stroke();
    ctx.globalCompositeOperation = "source-over";
  }
  // Floating crust plates, each with a glowing molten edge.
  if (!lite) for (let k = Math.floor(cam / 90) - 1; k < Math.floor(cam / 90) + 6; k++) {
    const h = artHash(k, 77);
    if (h % 3) continue;
    const wx = k * 90 + (h % 60);
    const px = wx - cam;
    const py = lerpAt(state.floor, Math.round(wx * FP)) / FP + wave(wx) + 3;
    const rx = 8 + (h >>> 4) % 8;
    ctx.fillStyle = "rgba(255,170,70,0.55)";
    ctx.beginPath();
    ctx.ellipse(px, py + 1, rx + 1.6, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(40,14,10,0.85)";
    ctx.beginPath();
    ctx.ellipse(px, py + 1, rx, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Polish A4: bubbles swelling and popping on the surface, each on its own seeded beat.
  if (!lite && !still) for (let k = Math.floor(cam / 60) - 1; k < Math.floor(cam / 60) + 8; k++) {
    const h = artHash(k, 131);
    if (h % 2) continue;
    const life = 70 + (h % 50);
    const age = (state.tick + ((h >>> 6) % life)) % life;
    const wx = k * 60 + ((h >>> 3) % 50);
    const px = wx - cam;
    const py = lerpAt(state.floor, Math.round(wx * FP)) / FP + wave(wx) + 4;
    const grow = age / life;
    if (grow < 0.85) {
      const r = 1 + grow * 3.2;
      ctx.fillStyle = "rgba(120,24,10,0.6)";
      ctx.beginPath();
      ctx.arc(px, py, r, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,226,150,0.85)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(px, py, r, Math.PI * 1.05, Math.PI * 1.6);
      ctx.stroke();
    } else {
      const pop = (grow - 0.85) / 0.15;
      ctx.strokeStyle = `rgba(255,214,130,${(1 - pop) * 0.8})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(px, py, 4 + pop * 5, 1.4 + pop, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
  // Glowing surface line.
  // Polish G: the glow is two soft strokes above the surface (no shadowBlur), then the bright line.
  if (!lite) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, SWING_WORLD_W, SWING_WORLD_H);
    ctx.moveTo(-4, SWING_WORLD_H);
    for (const [px, py] of surface) ctx.lineTo(px, py);
    ctx.lineTo(SWING_WORLD_W + 4, SWING_WORLD_H);
    ctx.closePath();
    ctx.clip("evenodd");
    ctx.beginPath();
    surface.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(255,120,40,0.16)";
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,150,60,0.3)";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();
  }
  ctx.strokeStyle = "#FFD27A";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  surface.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.stroke();
  // Bright ripple glints riding the surface.
  ctx.strokeStyle = "rgba(255,240,190,0.7)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let k = Math.floor(cam / 70) - 1; k < Math.floor(cam / 70) + 7; k++) {
    const h = artHash(k, 59);
    const wx = k * 70 + (h % 40) + (still ? 0 : Math.sin(t * 0.9 + k) * 6);
    const px = wx - cam;
    const py = lerpAt(state.floor, Math.round(wx * FP)) / FP + wave(wx) + 5 + (h >>> 7) % 10;
    ctx.moveTo(px, py);
    ctx.lineTo(px + 6 + (h >>> 3) % 8, py);
  }
  ctx.stroke();

  // swingRev 4 lava jets: bubbles on the surface during the warning, then a molten column
  // as tall and as wide as the sim's jet.
  for (const jet of state.jets ?? []) {
    const x = sx(jet.x);
    if (x < -30 || x > SWING_WORLD_W + 30) continue;
    const floorY = lerpAt(state.floor, jet.x) / FP;
    const { h, bubbling } = swingJetAt(jet, state.tick);
    const half = SWING_JET_HALF_W / FP;
    if (bubbling) {
      const c = (state.tick + jet.phase) % jet.period;
      const k = (c - (jet.period - SWING_JET_ERUPT - SWING_JET_BUBBLE)) / SWING_JET_BUBBLE;
      ctx.fillStyle = "rgba(255,220,140,0.9)";
      for (let b = 0; b < 4; b++) {
        const age = still ? 0.5 : ((state.tick * 0.07 + b * 0.27) % 1);
        ctx.globalAlpha = (1 - age) * (0.5 + 0.5 * k);
        ctx.beginPath();
        ctx.arc(x + (b - 1.5) * 6, floorY - 2 - age * 10 * k, 1.5 + 2 * k, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = `rgba(255,120,40,${0.3 + 0.5 * k})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, floorY, half, 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (h > 0) {
      const top = floorY - h / FP;
      const g = ctx.createLinearGradient(0, top, 0, floorY);
      g.addColorStop(0, "#FFE08A");
      g.addColorStop(0.3, "#FF8A2A");
      g.addColorStop(1, "#C3260F");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - half, floorY);
      ctx.lineTo(x - half + 2, top + 6);
      ctx.quadraticCurveTo(x, top - 4, x + half - 2, top + 6);
      ctx.lineTo(x + half, floorY);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Embers rising.
  if (!still) {
    for (let k = 0; k < 18; k++) {
      const h = artHash(k, 991);
      const life = 120 + (h % 80);
      const age = (state.tick + (h % life)) % life;
      const wx = Math.floor(cam / 400) * 400 + ((h >>> 5) % 520) - 60;
      const px = wx - cam + Math.sin(age * 0.05 + k) * 6;
      const base = lerpAt(state.floor, Math.round((px + cam) * FP)) / FP;
      const py = base - age * 0.9;
      const fade = Math.max(0, 1 - age / life);
      // Polish A4: each ember carries a soft glow (skipped with reduced effects).
      if (!lite) {
        ctx.globalAlpha = fade * 0.35;
        ctx.fillStyle = "#FF7A2A";
        ctx.beginPath();
        ctx.arc(px + 0.8, py + 0.8, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = fade * 0.9;
      ctx.fillStyle = k % 2 ? "#FFC860" : "#FF6A2A";
      ctx.fillRect(px, py, 1.6, 1.6);
    }
    ctx.globalAlpha = 1;
  }

  // swingRev 13: speed gates, set-route ledges and gems.
  if (state.expand) drawExpand(ctx, state, sx, SWING_WORLD_W, still, lite);
  // swingRev 14: the section in play (its squeeze, ledges, gate and gems); nothing past its landing ledge.
  // swingRev 15's swinging course shows the cave ahead (no veil): its hooks are the choices.
  const ahead = state.assault && !state.rework ? assaultLimit(state) : Infinity;
  if (state.assault) drawAssault(ctx, state, sx, SWING_WORLD_W, SWING_WORLD_H, still, lite, ahead);

  // swingRev 6: star pickups, taken by touching them.
  const spotsTaken = new Set(state.starSpots ? (state.starsTaken ?? []) : []);
  (state.starSpots ?? []).forEach(([wx, wy], i) => {
    if (spotsTaken.has(i) || wx > ahead) return;
    const x = sx(wx);
    if (x < -20 || x > SWING_WORLD_W + 20) return;
    drawCoin(ctx, x, wy / FP, SWING_STAR_R / FP, still ? 0 : state.tick + i * 17, lite);
  });

  // swingRev 16: the dark beyond the next ledge of a ledge run (or the first hook after one), over everything drawn so
  // far; the hooks in it are not drawn at all (swingHookLit, the sim's own grab rule), so a hook shows exactly when it can be grabbed.
  if (state.dark) drawDark(ctx, state, sx, SWING_WORLD_W, SWING_WORLD_H, still);

  // Anchors: iron rings bolted in the rock.
  const starAt = new Set(state.starAnchors ?? []);
  const taken = new Set(state.starsTaken ?? []);
  // swingRev 14: only the hooks of the sections reached (the next section's appear when its start ledge is reached).
  const hooksShown = state.assault && !state.rework ? (() => { const sec = state.sections![Math.min(state.sec ?? 0, state.sections!.length - 1)]!; return sec.hook0 + sec.hooks; })() : Infinity;
  // swingRev 17: each sliding hook's rail first (a slot in the rock, end to end of its travel), under its ring.
  if (state.slide) drawRails(ctx, state, sx, SWING_WORLD_W);
  state.anchors.forEach((home, i) => {
    // swingRev 17: a sliding hook is drawn where the sim has it this tick (swingAnchorAt; a stopped one where it stopped).
    const a = state.slide ? swingAnchorAt(state, i, state.tick) : home;
    const x = sx(a.x);
    if (x < -20 || x > SWING_WORLD_W + 20 || i >= hooksShown || (state.dark && !swingHookLit(state, i))) return;
    // swingRev 4: a gold star around each star anchor until it is taken.
    if (starAt.has(i) && !taken.has(i)) drawCoin(ctx, x, a.y / FP, 11, still ? 0 : state.tick, lite);
    const flash = i === state.rope && state.tick - state.grabTick < 12;
    // Art pilot (Cave & Lava): anchor sprite at the ring's size; the gold grab flash stays code-drawn.
    if (!flash && drawArtSprite(ctx, "cavelava", "anchor", x - 6, a.y / FP - 6, 12, 12)) return;
    ctx.strokeStyle = flash ? SWING_GOLD : "#C9A25A";
    ctx.lineWidth = flash ? 4 : 2.5;
    ctx.beginPath();
    ctx.arc(x, a.y / FP, flash ? 8 : 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath();
    ctx.arc(x - 2, a.y / FP - 3, 1.2, 0, Math.PI * 2);
    ctx.fill();
  });

  const anchor=state.anchors[state.rope];
  if(anchor)successFrame(ctx,{id:'swing',tick:state.tick,count:Math.max(0,state.rope),eventTick:state.grabTick,colour:SWING_GOLD,width:SWING_WORLD_W,height:SWING_WORLD_H,point:{x:sx(anchor.x),y:anchor.y/FP,shape:'spark'}});
  const fx = sx(state.x);
  const fy = state.y / FP;
  let armX = -0.6;
  let armY = 0.8;
  if (state.rope >= 0) {
    const a = state.anchors[state.rope]!;
    const ax = sx(a.x);
    const ay = a.y / FP;
    // Thin textured rope: dark core with a twisted light dash.
    ctx.lineCap = "round";
    ctx.strokeStyle = "#6B4A2A";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(fx, fy - 6);
    ctx.stroke();
    ctx.strokeStyle = "#D8B27A";
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    const d = Math.hypot(ax - fx, ay - fy) || 1;
    armX = (ax - fx) / d;
    armY = (ay - fy) / d;
  } else {
    const d = Math.hypot(state.vx, state.vy) || 1;
    armX = -state.vx / d;
    armY = -state.vy / d;
  }

  // The Joulz hero on the stick figure's joints, inside the 10 px body radius: head, torso, arms to the rope, legs.
  const dead = state.ended === 2;
  const hero = grapplerHero;
  hero.headX = fx; hero.headY = fy - 6.5;
  hero.neckX = fx; hero.neckY = fy - 3;
  hero.hipX = fx; hero.hipY = fy + 3;
  hero.shoulderX = fx; hero.shoulderY = fy - 3;
  hero.handAX = fx + armX * 8; hero.handAY = fy - 3 + armY * 8;
  hero.handBX = fx + armX * 7 + armY * 2; hero.handBY = fy - 3 + armY * 7 - armX * 2;
  hero.footAX = fx - 3; hero.footAY = fy + 9;
  hero.footBX = fx + 3; hero.footBY = fy + 9;
  // Velocity in px a tick: on a rope the sim keeps only the angular rate, so the swing's is its tangent.
  let vx = state.vx / FP;
  let vy = state.vy / FP;
  if (state.rope >= 0) {
    const a = state.anchors[state.rope]!;
    const turn = state.om / ROPE_RAD;
    vx = (fy - a.y / FP) * turn;
    vy = -(fx - sx(a.x)) * turn;
  }
  const speed = Math.hypot(vx, vy);
  hero.moveX = vx;
  hero.moveY = vy;
  hero.speed = Math.min(1, speed / 8);
  hero.face = speed > 0 ? vx / speed : 0;
  hero.core = dead ? "#FF4D5E" : null;
  hero.gentle = still;
  // Stage 3 PR 4: the other players' ghosts, under the hero, on the same rig in the same pose (none unless a room's live
  // stage set a source).
  const ghosts = courseGhostsNow();
  if (ghosts.length) {
    for (const g of nearestCourseGhosts(ghosts, state.x, state.y)) {
      const gx = sx(g.gx);
      const gy = g.gy / FP;
      drawGhostFigure(ctx, g, { x: gx - 12, y: gy - 14, w: 24, h: 28 }, (c) => {
        c.translate(gx - fx, gy - fy);
        drawHero(c, hero);
      }, SWING_WORLD_W);
    }
  }
  // swingRev 14: back on the start ledge after a miss, the hero blinks for the respawn hold (steady with reduced motion).
  const blink = (state.respawn ?? 0) > 0 && !still && Math.floor(state.tick / 4) % 2 === 1;
  if (blink) ctx.globalAlpha = 0.35;
  drawHero(ctx, hero);
  ctx.globalAlpha = 1;

  // swingRev 4 edge warnings: the dragon behind (off the left edge) and a shadow ahead (off the right); swingRev 14's dragon too.
  const drawWarnings = () => {
  if ((state.rev === SWING_REV || state.assault) && state.ended === 0) {
    const chase = state.chaseX ?? 0;
    if (chase !== 0) {
      const behind = Math.max(0, Math.trunc((state.x - chase - SWING_CHASE_REACH) / (40 * FP)));
      if (sx(chase + SWING_CHASE_REACH) < 0) {
        ctx.fillStyle = behind < 4 ? "#FF4D5E" : "#FF7884";
        ctx.beginPath();
        ctx.moveTo(4, state.y / FP);
        ctx.lineTo(16, state.y / FP - 9);
        ctx.lineTo(16, state.y / FP + 9);
        ctx.closePath();
        ctx.fill();
        // The distance label grows as the dragon closes in (display only, every revision).
        const k = swingDragonLabelScale(behind);
        if (k > 0) {
          const px = Math.round(SWING_DRAGON_LABEL_PX * k * 10) / 10;
          const ty = Math.max(px + 4, Math.min(SWING_WORLD_H - 6, state.y / FP + px * 0.36));
          ctx.font = `800 ${px}px 'JetBrains Mono', ui-monospace, monospace`;
          ctx.textAlign = "left";
          ctx.lineJoin = "round";
          ctx.lineWidth = Math.max(2, px * 0.22);
          ctx.strokeStyle = "rgba(7,7,13,0.85)";
          ctx.strokeText(`DRAGON ${behind} m`, 20, ty);
          ctx.fillText(`DRAGON ${behind} m`, 20, ty);
        }
      }
    }
    for (const r of state.rocks ?? []) {
      if (r.phase !== 1 || sx(r.x) <= SWING_WORLD_W - 4) continue;
      const y = lerpAt(state.floor, r.x) / FP - 18;
      ctx.fillStyle = "#FF4D5E";
      ctx.beginPath();
      ctx.moveTo(SWING_WORLD_W - 4, y);
      ctx.lineTo(SWING_WORLD_W - 16, y - 8);
      ctx.lineTo(SWING_WORLD_W - 16, y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.font = "800 12px 'JetBrains Mono', ui-monospace, monospace";
      ctx.textAlign = "right";
      ctx.fillText("!", SWING_WORLD_W - 18, y + 4);
    }
  }
  };
  // swingRev 16 draws its warnings over the ledge-run dim, after the cave's clip; every earlier revision inside it.
  if (!state.dark) drawWarnings();

  ctx.restore();
  // swingRev 16: the whole scene (rock, cave, hero) dimmed under a soft vignette while a ledge run is in play, so a
  // platform section reads even when the dark sits at the screen's edge; the edge warnings and the HUD stay bright.
  if (state.dark) {
    drawLedgeDim(ctx, state, SWING_WORLD_W, SWING_WORLD_H, still);
    drawWarnings();
  }
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "600 16px 'JetBrains Mono', ui-monospace, monospace";
  ctx.textAlign = "left";
  if (state.assault) drawAssaultHud(ctx, state, SWING_WORLD_W);
  else successHud(ctx,'swing',state.tick,14,26,()=>ctx.fillText(`${Math.min(SWING_FINISH_M,swingMetres(state))} / ${SWING_FINISH_M} m`,14,26));
  if (state.rev === SWING_REV) {
    ctx.fillStyle = SWING_GOLD;
    ctx.textAlign = "right";
    const label = `${state.stars ?? 0} / ${swingStarTotal(state)}`;
    ctx.fillText(label, SWING_WORLD_W - 14, 26);
    drawCoin(ctx, SWING_WORLD_W - 22 - ctx.measureText(label).width, 20, 8, 0, true);
    ctx.textAlign = "left";
  }
  if (state.expand) drawExpandHud(ctx, state, SWING_WORLD_W);
  ctx.restore();
}

/**
 * swingRev 6 stalactite warning: chips and grit break off the stalactite's tip
 * and fall to the lava, a few at first and a shower just before it drops (k
 * 0 → 1). Positions are a closed form of the warning tick; presentation only.
 */
function drawCrumble(ctx: CanvasRenderingContext2D, x: number, tipY: number, floorY: number, k: number, t: number, seed: number, still: boolean): void {
  const count = 3 + Math.floor(k * 10);
  ctx.save();
  for (let n = 0; n < count; n++) {
    const h = artHash(seed, n + 1) / 4294967296;
    // Each chip leaves every 30 ticks or so on its own beat, falling under gravity.
    const life = 30;
    const age = still ? 6 + n * 3 : (t + Math.floor(h * life)) % life;
    const fall = 0.12 * age * age;
    const cy = tipY + fall;
    if (cy > floorY - 4) continue;
    const cx = x + (artHash(seed, n + 50) / 4294967296 - 0.5) * 12 + (artHash(seed, n + 90) / 4294967296 - 0.5) * age * 0.3;
    const size = n % 3 === 0 ? 4 : 2.4;
    ctx.globalAlpha = 0.9 - age / (life * 1.6);
    ctx.fillStyle = n % 3 === 0 ? "#6A5258" : "#B89A8E";
    ctx.fillRect(cx - size / 2, cy - size / 2, size, size);
  }
  ctx.restore();
}

/**
 * Polish A4 (25 Oct 2026, display only): a pickup is a glowing gold coin (radius r, the pickup's own
 * radius) with a small raised star on its face, slowly catching the light. The glow round it is
 * light, not a body; with reduced effects (`flat`) only the coin is drawn.
 */
export function drawCoin(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, tick: number, flat: boolean): void {
  ctx.save();
  if (!flat) {
    const glow = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 2.1);
    glow.addColorStop(0, `rgba(255,214,90,${0.38 + 0.12 * Math.sin(tick * 0.09)})`);
    glow.addColorStop(1, "rgba(255,180,60,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rim, then the face a little inside it.
  const rim = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  rim.addColorStop(0, "#FFE9A0");
  rim.addColorStop(0.5, "#E8A520");
  rim.addColorStop(1, "#8A5A10");
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  const face = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r * 0.8);
  face.addColorStop(0, "#FFF2A8");
  face.addColorStop(0.6, "#FFD84A");
  face.addColorStop(1, "#E3A124");
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
  ctx.fill();
  // The raised star: a dark under-edge, then the gold star.
  const star = (dy: number) => {
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const rad = p % 2 === 0 ? r * 0.52 : r * 0.23;
      const a = -Math.PI / 2 + (p * Math.PI) / 5;
      if (p === 0) ctx.moveTo(cx + Math.cos(a) * rad, cy + dy + Math.sin(a) * rad);
      else ctx.lineTo(cx + Math.cos(a) * rad, cy + dy + Math.sin(a) * rad);
    }
    ctx.closePath();
  };
  ctx.fillStyle = "rgba(138,90,16,0.75)";
  star(Math.max(0.6, r * 0.07));
  ctx.fill();
  ctx.fillStyle = "#FFF6C8";
  star(0);
  ctx.fill();
  // A glint that slides across the face now and then.
  const sweep = ((tick % 150) / 150) * 3 - 1;
  if (sweep > -0.8 && sweep < 0.8) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.beginPath();
    ctx.moveTo(cx + sweep * r - r * 0.2, cy - r);
    ctx.lineTo(cx + sweep * r + r * 0.05, cy - r);
    ctx.lineTo(cx + sweep * r - r * 0.25, cy + r);
    ctx.lineTo(cx + sweep * r - r * 0.5, cy + r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath();
  ctx.arc(cx - r * 0.42, cy - r * 0.42, Math.max(0.7, r * 0.1), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Polish A4: the far ceiling, a dark band with hanging stalactites at a slow parallax behind the
 * cave (between the back wall and the near rock). Scenery only: nothing in it collides.
 */
function drawFarStalactites(ctx: CanvasRenderingContext2D, cam: number, width: number): void {
  const par = 0.22;
  const step = 22;
  const off = (cam * par) % step;
  const k0 = Math.floor((cam * par) / step);
  const roof = (k: number) => 100 + (artHash(k0 + k, 401) % 26);
  ctx.save();
  ctx.fillStyle = "rgba(62,36,40,0.4)";
  ctx.beginPath();
  ctx.moveTo(-step, 0);
  for (let k = -1; k <= width / step + 2; k++) {
    const x = k * step - off;
    const h = artHash(k0 + k, 313);
    const y = roof(k);
    ctx.lineTo(x, y);
    // About two in three joints carry a stalactite of seeded length.
    if (h % 3) {
      const len = 8 + (h >>> 4) % 20;
      const w = 4 + (h >>> 9) % 5;
      ctx.lineTo(x + step * 0.5 - w, y + 2);
      ctx.lineTo(x + step * 0.5, y + len);
      ctx.lineTo(x + step * 0.5 + w, y + 2);
    }
  }
  ctx.lineTo(width + step * 2, 0);
  ctx.closePath();
  ctx.fill();
  // Lava light catches the stalactites' tips faintly from far below.
  const warm = ctx.createLinearGradient(0, 110, 0, 150);
  warm.addColorStop(0, "rgba(255,110,50,0)");
  warm.addColorStop(1, "rgba(255,110,50,0.22)");
  ctx.clip();
  ctx.fillStyle = warm;
  ctx.fillRect(0, 100, width, 60);
  ctx.restore();
}

/**
 * Polish G: the solid rock above the ceiling line, which the sim never lets
 * the player into: a dark gradient with hashed facets anchored to the course,
 * a lit lip along the ceiling line. Drawn before the cave so nothing hides.
 */
function drawRockMass(ctx: CanvasRenderingContext2D, state: SwingState, first: number, last: number, sx: (x: number) => number): void {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(sx(first * COL), -2);
  for (let i = first; i <= last; i++) ctx.lineTo(sx(i * COL), state.ceil[i]! / FP);
  ctx.lineTo(sx(last * COL), -2);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, 0, 110);
  g.addColorStop(0, "#0C090B");
  g.addColorStop(1, "#241A1D");
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  // Facets: each course column gets a lighter and a darker plane.
  for (let i = first; i < last; i++) {
    const h = artHash(i, 211);
    const x0 = sx(i * COL), x1 = sx((i + 1) * COL);
    const y0 = state.ceil[i]! / FP, y1 = state.ceil[i + 1]! / FP;
    const up = 14 + (h % 26);
    ctx.fillStyle = h % 3 === 0 ? "rgba(255,200,170,0.05)" : "rgba(0,0,0,0.22)";
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + (x1 - x0) * (0.3 + ((h >>> 5) % 40) / 100), Math.min(y0, y1) - up);
    ctx.lineTo(x1, y1);
    ctx.closePath();
    ctx.fill();
    if (h % 5 === 0) {
      ctx.fillStyle = "rgba(255,150,90,0.25)";
      ctx.fillRect(x0 + (h >>> 8) % 30, Math.min(y0, y1) - 10 - (h >>> 11) % 20, 1.5, 1.5);
    }
  }
  ctx.restore();
  // Warm lit lip just above the ceiling line.
  ctx.strokeStyle = "rgba(255,150,100,0.14)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = first; i <= last; i++) {
    const y = state.ceil[i]! / FP - 2;
    if (i === first) ctx.moveTo(sx(i * COL), y);
    else ctx.lineTo(sx(i * COL), y);
  }
  ctx.stroke();
}

/** The "DRAGON N m" label's full size (world px), reached at 10 m or closer. */
export const SWING_DRAGON_LABEL_PX = 16;
/**
 * The label's size as a share of full size for the dragon `metres` behind:
 * 1 at 10 m or closer, easing smoothly down to 0.55 at 40 m, 0.55 from 40 to
 * 50 m, and 0 (hidden) beyond 50 m. Never larger further away.
 */
export function swingDragonLabelScale(metres: number): number {
  if (metres > 50) return 0;
  if (metres >= 40) return 0.55;
  if (metres <= 10) return 1;
  const t = (metres - 10) / 30;
  return 1 - 0.45 * t * t * (3 - 2 * t);
}

/** The sim with the art renderer swapped in; step/score are the sim's own. */
export const swingArtGame ={ ...swingGame, draw: drawSwingArt };
const dragonArtGameV2 = { ...swingGameFor(2), draw: drawSwingArt };
const dragonArtGameV3 = { ...swingGameFor(3), draw: drawSwingArt };
const chaseArtGameV4 = { ...swingGameFor(SWING_REV), draw: drawSwingArt };
const bandArtGameV5 = { ...swingGameFor(SWING_REV_BAND), draw: drawSwingArt };
const tunedArtGameV6 = { ...swingGameFor(SWING_REV_TUNED), draw: drawSwingArt };
const tunecArtGameV7 = { ...swingGameFor(SWING_REV_TUNEC), draw: drawSwingArt };
const spreadArtGameV8 = { ...swingGameFor(SWING_REV_SPREAD), draw: drawSwingArt };
const tallArtGameV9 = { ...swingGameFor(SWING_REV_TALL), draw: drawSwingArt };
const tallArtGameV9Target = { ...swingGameFor(SWING_REV_TARGET), draw: drawSwingArt };
const tallArtGameV9Strict = { ...swingGameFor(SWING_REV_STRICT), draw: drawSwingArt };
const expandArtGameV13 = { ...swingGameFor(SWING_REV_EXPAND), draw: drawSwingArt };
const assaultArtGameV14 = { ...swingGameFor(SWING_REV_ASSAULT), draw: drawSwingArt };
const reworkArtGameV15 = { ...swingGameFor(SWING_REV_REWORK), draw: drawSwingArt };
const darkArtGameV16 = { ...swingGameFor(SWING_REV_DARK), draw: drawSwingArt };
const slideArtGameV17 = { ...swingGameFor(SWING_REV_SLIDE), draw: drawSwingArt };
/** swingRev 18 (the bigger hero): the jungle with the hero and the held vine drawn 1.4× (display reads the state's `big`). */
const bigArtGameV18 = { ...swingGameFor(SWING_REV_BIG), draw: drawSwingArt };
const levelArtGames = new Map<string, typeof swingArtGame>();
export function swingArtGameFor(rev?: number, level?: unknown): typeof swingArtGame {
  // (swingRev 19, the ladder: the stored level's course and rules, Normal when absent, drawn by swingRev 18's art; 21, the race.)
  if (isSwingRace(rev) || rev === 20 || rev === SWING_REV_LADDER) {
    const key = `${rev}:ladder:${swingLadderLevel(level)}`;
    let g = levelArtGames.get(key);
    if (!g) levelArtGames.set(key, (g = { ...swingGameFor(rev, level), draw: drawSwingArt }));
    return g;
  }
  // (swingRev 18's levels: the puzzle's stored level's course and rules, drawn by the same art.)
  const lvl = swingPuzzleLevel(rev, level);
  if (lvl) {
    let g = levelArtGames.get(lvl);
    if (!g) levelArtGames.set(lvl, (g = { ...swingLevelGame(lvl), draw: drawSwingArt }));
    return g;
  }
  if (rev === SWING_REV_BIG) return bigArtGameV18;
  if (rev === SWING_REV_SLIDE) return slideArtGameV17;
  if (rev === SWING_REV_DARK) return darkArtGameV16;
  if (rev === SWING_REV_REWORK) return reworkArtGameV15;
  if (rev === SWING_REV_ASSAULT) return assaultArtGameV14;
  if (rev === SWING_REV_EXPAND) return expandArtGameV13;
  if (rev === SWING_REV_STRICT) return tallArtGameV9Strict;
  if (rev === SWING_REV_TARGET) return tallArtGameV9Target;
  if (rev === SWING_REV_TALL) return tallArtGameV9;
  if (rev === SWING_REV_SPREAD) return spreadArtGameV8;
  if (rev === SWING_REV_TUNEC) return tunecArtGameV7;
  if (rev === SWING_REV_TUNED) return tunedArtGameV6;
  if (rev === SWING_REV_BAND) return bandArtGameV5;
  if (rev === SWING_REV) return chaseArtGameV4;
  if (rev === 3) return dragonArtGameV3;
  if (rev === 2) return dragonArtGameV2;
  return swingArtGame;
}

/* ======================= swingRev 13: the expansion's art ======================= */

/**
 * The expansion's features in the cave's own materials (presentation only; each shape on the sim's
 * geometry). Ledges: a rock shelf whose top is the sim's landing line (± 0 px), its width the landing
 * reach, hung from the ceiling by two iron chains; gold trim once landed on, a cracked face on a
 * collapsing ledge that shakes once stood on and is gone when the sim says so (a few falling chips
 * after, scenery only). The start ledge carries a small gold arrow, the finish ledge a gold flag.
 * Gems: cave crystals at the pickup's own radius (cool cyan against the lava light, so they never
 * read as a star coin), a soft glow skipped with reduced effects. Speed gates: two rock posts above
 * and below the sim's opening with a glowing band between them that lights gold when the gate is lit.
 */
function drawExpand(ctx: CanvasRenderingContext2D, state: SwingState, sx: (x: number) => number, width: number, still: boolean, lite: boolean): void {
  const tick = state.tick;
  // Speed gates (behind everything else of the expansion).
  (state.gates ?? []).forEach((g, i) => {
    const x = sx(g.x);
    if (x < -30 || x > width + 30) return;
    const lit = ((state.gatesLit ?? 0) & (1 << i)) !== 0;
    const y0 = g.y0 / FP;
    const y1 = g.y1 / FP;
    const half = SWING_GATE_HALF_W / FP;
    // The opening: a soft band (gold once lit, a faint ember red until then) with chevrons for speed.
    if (!lite) {
      const band = ctx.createLinearGradient(x - 14, 0, x + 14, 0);
      band.addColorStop(0, "rgba(255,170,60,0)");
      band.addColorStop(0.5, lit ? "rgba(255,214,90,0.42)" : `rgba(255,120,60,${0.12 + (still ? 0 : 0.05 * Math.sin(tick * 0.12 + i))})`);
      band.addColorStop(1, "rgba(255,170,60,0)");
      ctx.fillStyle = band;
      ctx.fillRect(x - 14, y0, 28, y1 - y0);
    }
    ctx.strokeStyle = lit ? "#FFE08A" : "rgba(255,170,110,0.55)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y1);
    ctx.stroke();
    ctx.setLineDash([]);
    if (!lit) {
      ctx.strokeStyle = "rgba(255,200,140,0.7)";
      ctx.lineWidth = 1.6;
      const cy = (y0 + y1) / 2;
      for (const k of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x - 4 + k * 5, cy - 5);
        ctx.lineTo(x + k * 5 + 1, cy);
        ctx.lineTo(x - 4 + k * 5, cy + 5);
        ctx.stroke();
      }
    }
    // Rock posts: one hanging over the opening, one standing under it, gold-rimmed caps on the opening's edges.
    for (const [top, bottom, cap] of [[y0 - 34, y0, y0], [y1, y1 + 34, y1]] as const) {
      const stone = ctx.createLinearGradient(x - half, 0, x + half, 0);
      stone.addColorStop(0, "#54404A");
      stone.addColorStop(0.5, "#33262B");
      stone.addColorStop(1, "#1A1215");
      ctx.fillStyle = stone;
      ctx.beginPath();
      ctx.roundRect(x - half, top, half * 2, bottom - top, 3);
      ctx.fill();
      ctx.fillStyle = lit ? SWING_GOLD : "#C9A25A";
      ctx.fillRect(x - half - 1, cap - 1.5, half * 2 + 2, 3);
    }
  });

  // Ledges.
  (state.ledges ?? []).forEach((l, i) => {
    const x = sx(l.x);
    const half = l.half / FP;
    if (x < -half - 40 || x > width + half + 40) return;
    const top = l.top / FP;
    const first = state.ledgeTicks?.[i] ?? 0;
    const gone = expand13LedgeGone(state, i, tick);
    if (gone) {
      // A few chips falling away for half a second after it gives way (scenery only).
      const age = tick - first - SWING_LEDGE_CRUMBLE;
      if (still || age > 40) return;
      ctx.fillStyle = "#45363A";
      for (let k = 0; k < 6; k++) {
        const h = artHash(l.x, k + 3);
        const cx = x - half + ((h % 100) / 100) * half * 2;
        const cy = top + 4 + age * age * 0.12 + (h >>> 8) % 6;
        ctx.globalAlpha = Math.max(0, 1 - age / 40);
        ctx.fillRect(cx, cy, 3 + (h >>> 4) % 3, 3);
      }
      ctx.globalAlpha = 1;
      return;
    }
    const thick = SWING_LEDGE_THICK / FP;
    const shaking = l.crumble && first > 0 && !still ? Math.sin(tick * 2.1) * 1.2 : 0;
    const left = x - half + shaking;
    // Chains up to the ceiling, behind the slab.
    const ceil = (wx: number) => {
      const c = state.ceil;
      const k = Math.max(0, Math.min(c.length - 2, Math.trunc(wx / COL)));
      return (c[k]! + Math.trunc(((c[k + 1]! - c[k]!) * (wx - k * COL)) / COL)) / FP;
    };
    ctx.strokeStyle = "rgba(150,130,120,0.55)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    for (const dx of [-half + 6, half - 6]) {
      ctx.moveTo(x + dx, top);
      ctx.lineTo(x + dx, ceil(l.x + dx * FP));
    }
    ctx.stroke();
    ctx.setLineDash([]);
    // The slab: its top on the sim's landing line.
    const stone = ctx.createLinearGradient(0, top, 0, top + thick);
    stone.addColorStop(0, l.crumble ? "#6A5052" : "#5A4A50");
    stone.addColorStop(1, "#211619");
    ctx.fillStyle = stone;
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(left + half * 2, top);
    ctx.lineTo(left + half * 2 - 4, top + thick);
    ctx.lineTo(left + 4, top + thick);
    ctx.closePath();
    ctx.fill();
    // Lava light on its underside.
    if (!lite) {
      ctx.fillStyle = "rgba(255,110,40,0.22)";
      ctx.fillRect(left + 4, top + thick - 2, half * 2 - 8, 2);
    }
    ctx.strokeStyle = first > 0 ? SWING_GOLD : "rgba(255,190,140,0.55)";
    ctx.lineWidth = first > 0 ? 2 : 1.2;
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(left + half * 2, top);
    ctx.stroke();
    if (l.crumble) {
      ctx.strokeStyle = "rgba(0,0,0,0.65)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left + half * 0.6, top + 1);
      ctx.lineTo(left + half * 0.9, top + thick * 0.6);
      ctx.lineTo(left + half * 0.75, top + thick);
      ctx.moveTo(left + half * 1.4, top + 1);
      ctx.lineTo(left + half * 1.2, top + thick * 0.7);
      ctx.stroke();
    }
    if (l.kind === 0) {
      // Start: a small gold arrow on the slab's face.
      ctx.fillStyle = SWING_GOLD;
      ctx.beginPath();
      ctx.moveTo(x - 5, top + 3);
      ctx.lineTo(x + 4, top + thick / 2 + 0.5);
      ctx.lineTo(x - 5, top + thick - 2);
      ctx.closePath();
      ctx.fill();
      // swingRev 13: the section's par time, small and muted above the start ledge until the section is done.
      const par = swingSectionPar(state, l.section);
      if (par.par > 0 && par.flag <= 0) {
        ctx.font = "600 11px 'JetBrains Mono', ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(255,224,138,0.72)";
        ctx.fillText(`PAR ${(par.par / 60).toFixed(1)} s`, x, top - 8);
        ctx.textAlign = "left";
      }
    } else if (l.kind === 2) {
      // The finish flag: a pole at the slab's far end with a gold pennant that ripples.
      const pole = left + half * 2 - 6;
      ctx.strokeStyle = "#C9A25A";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pole, top);
      ctx.lineTo(pole, top - 26);
      ctx.stroke();
      const wave = still ? 0 : Math.sin(tick * 0.15) * 2;
      ctx.fillStyle = first > 0 ? "#FFE08A" : SWING_GOLD;
      ctx.beginPath();
      ctx.moveTo(pole, top - 26);
      ctx.quadraticCurveTo(pole - 8, top - 23 + wave, pole - 15, top - 21 + wave);
      ctx.lineTo(pole, top - 16);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Gems.
  const taken = state.gemsTaken ?? 0;
  (state.gems ?? []).forEach(([gx, gy], i) => {
    if (taken & (1 << i)) return;
    const x = sx(gx);
    if (x < -20 || x > width + 20) return;
    drawCrystal(ctx, x, gy / FP, SWING_GEM_R / FP, still ? 0 : tick + i * 23, lite);
  });
}

/** A cave crystal of radius r (the gem's pickup radius): a faceted cyan cut with a white glint. */
function drawCrystal(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, tick: number, flat: boolean): void {
  ctx.save();
  if (!flat) {
    const glow = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 2.2);
    glow.addColorStop(0, `rgba(120,240,255,${0.32 + 0.1 * Math.sin(tick * 0.08)})`);
    glow.addColorStop(1, "rgba(120,240,255,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  const body = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  body.addColorStop(0, "#E6FDFF");
  body.addColorStop(0.45, "#5FDCF0");
  body.addColorStop(1, "#1C6E8A");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r * 0.8, cy - r * 0.25);
  ctx.lineTo(cx + r * 0.5, cy + r);
  ctx.lineTo(cx - r * 0.5, cy + r);
  ctx.lineTo(cx - r * 0.8, cy - r * 0.25);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(220,255,255,0.75)";
  ctx.lineWidth = 0.9;
  ctx.stroke();
  // Facets.
  ctx.strokeStyle = "rgba(20,80,100,0.6)";
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.8, cy - r * 0.25);
  ctx.lineTo(cx + r * 0.8, cy - r * 0.25);
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx - r * 0.25, cy - r * 0.25);
  ctx.lineTo(cx, cy + r);
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r * 0.25, cy - r * 0.25);
  ctx.lineTo(cx, cy + r);
  ctx.stroke();
  const glint = (tick % 120) / 120;
  if (glint < 0.25) {
    ctx.fillStyle = `rgba(255,255,255,${0.9 - glint * 3})`;
    ctx.beginPath();
    ctx.arc(cx - r * 0.3, cy - r * 0.45, Math.max(0.8, r * 0.16), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** swingRev 13's HUD row under the metres: the chain while it runs, a running section's par clock, then gems. */
function drawExpandHud(ctx: CanvasRenderingContext2D, state: SwingState, width: number): void {
  const f = swingFeatureCounts(state);
  ctx.font = "600 13px 'JetBrains Mono', ui-monospace, monospace";
  ctx.textAlign = "left";
  const chain = state.chain ?? 0;
  if (chain >= 2) {
    ctx.fillStyle = chain >= SWING_COMBO_EVERY ? SWING_GOLD : "rgba(255,255,255,0.75)";
    ctx.fillText(`CHAIN ×${chain}`, 14, 46);
  }
  // swingRev 13: a running section's clock against its par (gold while under it, grey once past it).
  const run = swingRunningSection(state);
  if (run) {
    ctx.textAlign = "center";
    ctx.fillStyle = run.elapsed < run.par ? "rgba(255,224,138,0.9)" : "rgba(200,200,210,0.6)";
    ctx.fillText(`${(run.elapsed / 60).toFixed(1)} s · PAR ${(run.par / 60).toFixed(1)}`, width / 2, 46);
  }
  ctx.textAlign = "right";
  ctx.fillStyle = "#BDF6FF";
  const gems = `${f.gems} / ${f.gemTotal}`;
  ctx.fillText(gems, width - 14, 46);
  drawCrystal(ctx, width - 24 - ctx.measureText(gems).width, 41, 6, 0, true);
  ctx.textAlign = "left";
}

/* ============================ swingRev 14 ============================ */

/** The furthest x (1/256 px) drawn of the section in play: its landing ledge's far edge (nothing past it shows). */
function assaultLimit(state: SwingState): number {
  const { to } = swingAssaultLedges(state, Math.min(state.sec ?? 0, state.sections!.length - 1));
  return to.x + to.half;
}

/**
 * swingRev 14's course (presentation only, on the sim's geometry): the squeezes are rock exactly over the sim's two
 * rectangles (the roof down to its top, the floor up from its bottom across x0–x1), their opening's edges lit; the
 * ledges, gates and gems are swingRev 13's art (drawExpand) for the ones reached: the section's start ledge carries
 * the gold arrow, the ledges behind gold trim, the last ledge the finish flag; nothing past the landing ledge is
 * drawn, and a dark veil falls over the cave beyond it (no long preview).
 */
function drawAssault(ctx: CanvasRenderingContext2D, state: SwingState, sx: (x: number) => number, width: number, height: number, still: boolean, lite: boolean, limit: number): void {
  const k = Math.min(state.sec ?? 0, state.sections!.length - 1);
  const total = state.sections!.length;
  const far = -1e9;
  for (const sq of state.squeezes ?? []) {
    const x0 = sx(sq.x0);
    const x1 = sx(sq.x1);
    if (x1 < -10 || x0 > width + 10 || sq.x0 > limit) continue;
    const ceilY = (wx: number) => lerpAt(state.ceil, wx) / FP;
    const floorY = (wx: number) => lerpAt(state.floor, wx) / FP;
    const top = sq.top / FP;
    const bottom = sq.bottom / FP;
    const roofFrom = Math.min(ceilY(sq.x0), ceilY(sq.x1), top) - 2;
    const floorTo = Math.min(height, Math.max(floorY(sq.x0), floorY(sq.x1)) + 4);
    for (const [y0, y1, edge] of [[roofFrom, top, top], [bottom, floorTo, bottom]] as const) {
      const stone = ctx.createLinearGradient(x0, 0, x1, 0);
      stone.addColorStop(0, "#54404A");
      stone.addColorStop(0.45, "#3A2B31");
      stone.addColorStop(1, "#1A1215");
      ctx.fillStyle = stone;
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      // Facets inside the rock (never past its edges).
      ctx.strokeStyle = "rgba(0,0,0,0.45)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let n = 1; n < 4; n++) {
        const h = artHash(sq.x0, n * 7 + (edge === top ? 1 : 2));
        const fy = y0 + ((h % 100) / 100) * (y1 - y0);
        ctx.moveTo(x0 + 3, fy);
        ctx.lineTo(x1 - 3, fy + ((h >>> 8) % 9) - 4);
      }
      ctx.stroke();
      // The opening's edge: a warm lit rim on the rock's face.
      ctx.fillStyle = "rgba(255,150,90,0.75)";
      ctx.fillRect(x0, edge === top ? top - 2 : bottom, x1 - x0, 2);
    }
    if (!lite) {
      // A faint glow through the gap, so the opening reads from afar.
      const glow = ctx.createLinearGradient(0, top, 0, bottom);
      glow.addColorStop(0, "rgba(255,214,140,0)");
      glow.addColorStop(0.5, `rgba(255,214,140,${0.12 + (still ? 0 : 0.04 * Math.sin(state.tick * 0.1))})`);
      glow.addColorStop(1, "rgba(255,214,140,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(x0, top, x1 - x0, bottom - top);
    }
  }
  // swingRev 15: every ledge shows (the start ledge of the stretch in play carries the arrow, the last the flag; those
  // reached gold trim); swingRev 14: only the section's two, by section index.
  const cur = state.sections![k]!;
  const reached = (i: number) => i === cur.from || state.sections!.some((sec, j) => j < (state.sec ?? 0) && sec.to === i);
  const ledges = state.rework
    ? state.ledges!.map((l, i) => ({ ...l, kind: i === state.ledges!.length - 1 ? 2 : i === cur.from ? 0 : 1, crumble: 0 }))
    : state.ledges!.map((l, i) =>
      i > k + 1 ? { ...l, x: far } : { ...l, kind: i === total ? 2 : i === k ? 0 : 1, crumble: 0 },
    );
  const view: SwingState = {
    ...state,
    ledges,
    ledgeTicks: ledges.map((_, i) => (state.rework ? (reached(i) ? 1 : 0) : i <= k ? 1 : 0)),
    gates: (state.gates ?? []).map((g) => (g.x > limit ? { ...g, x: far } : g)),
    gems: (state.gems ?? []).map(([x, y]) => (x > limit ? [far, y] : [x, y]) as [number, number]),
  };
  drawExpand(ctx, view, sx, width, still, lite);
  // The veil beyond the landing ledge (swingRev 14; the limit is past the world on swingRev 15).
  const veil = sx(limit) + 24;
  if (veil < width && Number.isFinite(limit)) {
    const g = ctx.createLinearGradient(veil, 0, veil + 60, 0);
    g.addColorStop(0, "rgba(6,4,8,0)");
    g.addColorStop(1, "rgba(6,4,8,0.55)");
    ctx.fillStyle = g;
    ctx.fillRect(veil, 0, width - veil, height);
  }
}

/** swingRev 14's HUD (and 15's, "STRETCH x / y"): "SECTION x / y" left, the section's par clock in the middle, stars and gems right. */
function drawAssaultHud(ctx: CanvasRenderingContext2D, state: SwingState, width: number): void {
  const c = swingAssaultCounts(state);
  const shown = Math.min(c.sectionTotal, c.sections + (c.sections < c.sectionTotal ? 1 : 0));
  // swingRev 15 counts stretches (the help's word); swingRev 14 sections.
  successHud(ctx, "swing", state.tick, 14, 26, () => ctx.fillText(state.rework ? `STRETCH ${shown} / ${c.sectionTotal}` : `SECTION ${shown} / ${c.sectionTotal}`, 14, 26));
  ctx.font = "600 13px 'JetBrains Mono', ui-monospace, monospace";
  const clock = swingAssaultClock(state);
  if (clock && clock.par > 0) {
    ctx.textAlign = "center";
    ctx.fillStyle = clock.elapsed < clock.par ? "rgba(255,224,138,0.9)" : "rgba(200,200,210,0.6)";
    ctx.fillText(`${(clock.elapsed / 60).toFixed(1)} s · PAR ${(clock.par / 60).toFixed(1)}`, width / 2, 46);
  }
  ctx.textAlign = "right";
  ctx.fillStyle = SWING_GOLD;
  if (state.slide) {
    // swingRev 17: the clean-swing streak (gold from a whole block on) and the gates lit; no stars or gems.
    const streak = swingStreakNow(state);
    ctx.font = "600 16px 'JetBrains Mono', ui-monospace, monospace";
    ctx.fillStyle = streak >= SWING_V17_STREAK_BLOCK ? SWING_GOLD : "rgba(235,235,245,0.85)";
    ctx.fillText(`STREAK ×${streak}`, width - 14, 26);
    ctx.font = "600 13px 'JetBrains Mono', ui-monospace, monospace";
    ctx.fillStyle = "rgba(255,224,138,0.9)";
    ctx.fillText(`GATES ${c.gates} / ${c.gateTotal}`, width - 14, 46);
    ctx.textAlign = "left";
    return;
  }
  const stars = `${(state.starsTaken ?? []).length} / ${c.starTotal}`;
  ctx.font = "600 16px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillText(stars, width - 14, 26);
  drawCoin(ctx, width - 22 - ctx.measureText(stars).width, 20, 8, 0, true);
  ctx.font = "600 13px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillStyle = "#BDF6FF";
  const gems = `${bitsOf(state.gemsTaken ?? 0)} / ${c.gemTotal}`;
  ctx.fillText(gems, width - 14, 46);
  drawCrystal(ctx, width - 24 - ctx.measureText(gems).width, 41, 6, 0, true);
  ctx.textAlign = "left";
}

/**
 * swingRev 17: each sliding hook's rail, a dark slot cut in the rock from one end of its travel to the other with a
 * faint warm edge and a small stop at each end; a stopped hook's rail is drawn fainter. Not drawn in the dark (as its hook).
 */
function drawRails(ctx: CanvasRenderingContext2D, state: SwingState, sx: (x: number) => number, width: number): void {
  const list = state.sliders ?? [];
  list.forEach((sl, n) => {
    if (state.dark && !swingHookLit(state, sl.i)) return;
    const x0 = sx(sl.x - sl.amp);
    const x1 = sx(sl.x + sl.amp);
    if (x1 < -20 || x0 > width + 20) return;
    const y = state.anchors[sl.i]!.y / FP;
    const stopped = ((state.slideLock ?? 0) & (1 << n)) !== 0;
    ctx.save();
    ctx.globalAlpha = stopped ? 0.45 : 1;
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(6,4,8,0.9)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.stroke();
    ctx.strokeStyle = "rgba(201,162,90,0.55)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, y - 2.5);
    ctx.lineTo(x1, y - 2.5);
    ctx.stroke();
    ctx.fillStyle = "#8A6E3E";
    for (const ex of [x0, x1]) {
      ctx.beginPath();
      ctx.arc(ex, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}

function bitsOf(n: number): number {
  let c = 0;
  for (let b = n; b; b &= b - 1) c += 1;
  return c;
}

/* ============================ swingRev 16 ============================ */

/** The dark's alpha (the cave beyond it shows only faintly) and the soft edge it fades in over (px). */
const DARK_ALPHA = 0.9;
const DARK_EDGE = 22;
/** A landing lights the next part: the newly lit cave brightens over this many ticks (still with reduced motion). */
const LIGHT_TICKS = 20;

/**
 * swingRev 16's dark (presentation only, on the sim's swingDarkFrom): a near-black veil from where the dark starts to
 * the world's right edge, faded in over its first few pixels, with a faint gold line at its edge so the lit part reads
 * as a lantern-lit stretch. When a landing (or the first hook after a ledge run) lights the next part, the newly lit
 * cave (from where the dark started before to where it starts now) brightens over LIGHT_TICKS. The hooks in the dark
 * are skipped by the anchor pass (swingHookLit), so none shows behind the veil.
 */
function drawDark(ctx: CanvasRenderingContext2D, state: SwingState, sx: (x: number) => number, width: number, height: number, still: boolean, shade = "4,3,6"): void {
  const from = swingDarkFrom(state);
  const fill = (x0: number, alpha: number, soft: boolean) => {
    if (x0 >= width || alpha <= 0) return;
    if (soft) {
      const g = ctx.createLinearGradient(x0, 0, x0 + DARK_EDGE, 0);
      g.addColorStop(0, `rgba(${shade},0)`);
      g.addColorStop(1, `rgba(${shade},${alpha})`);
      ctx.fillStyle = g;
      ctx.fillRect(Math.max(0, x0), 0, Math.min(width, x0 + DARK_EDGE) - Math.max(0, x0), height);
      if (x0 + DARK_EDGE < width) {
        ctx.fillStyle = `rgba(${shade},${alpha})`;
        ctx.fillRect(Math.max(0, x0 + DARK_EDGE), 0, width - Math.max(0, x0 + DARK_EDGE), height);
      }
    } else {
      ctx.fillStyle = `rgba(${shade},${alpha})`;
      ctx.fillRect(Math.max(0, x0), 0, width - Math.max(0, x0), height);
    }
  };
  // The part just lit: where the dark started before this stretch (its start ledge's edge, or past the first hook).
  const k = state.sec ?? 0;
  const sec = state.sections?.[k];
  const age = still ? LIGHT_TICKS : state.tick - Math.max(state.secStart ?? 0, from === SWING_NO_DARK ? state.grabTick : 0);
  if (sec && age >= 0 && age < LIGHT_TICKS) {
    let before = SWING_NO_DARK;
    if (from === SWING_NO_DARK && (sec.from ?? -1) >= 0 && (state.hangHook ?? -1) === sec.hook0) before = state.anchors[sec.hook0]!.x + SWING_V16_HOOK_LIGHT;
    else if ((sec.from ?? -1) >= 0 && from !== SWING_NO_DARK) {
      const l = state.ledges![sec.from!]!;
      before = l.x + l.half;
    }
    if (before < from) {
      const fade = DARK_ALPHA * (1 - age / LIGHT_TICKS);
      const x0 = sx(before);
      const x1 = from === SWING_NO_DARK ? width : sx(from);
      if (x1 > 0 && x0 < width) {
        ctx.fillStyle = `rgba(${shade},${fade})`;
        ctx.fillRect(Math.max(0, x0), 0, Math.min(width, x1) - Math.max(0, x0), height);
      }
    }
  }
  if (from === SWING_NO_DARK) return;
  const x = sx(from);
  if (x >= width) return;
  fill(x, DARK_ALPHA, true);
  // The lit stretch's edge: a faint warm line where the dark begins.
  if (x > 0) {
    ctx.fillStyle = "rgba(255,200,120,0.18)";
    ctx.fillRect(x, 0, 1.5, height);
  }
}

/** The ledge-run dim: a soft vignette over the whole scene, DIM_CENTRE in the middle to DIM_EDGE at the corners (about 30 % over the view). */
const DIM_CENTRE = 0.25;
const DIM_EDGE = 0.55;
/** The vignette, built once per context and world size (never per frame). */
const dimCache = new WeakMap<CanvasRenderingContext2D, { w: number; h: number; shade: string; fill: CanvasGradient }>();

/**
 * How far the ledge-run dim is on (0–1; presentation only, from the sim's swingDarkFrom): on from the stretch that ends
 * on a run's first ledge until the dark lifts at the first hook after the run. It fades in over LIGHT_TICKS from that
 * stretch's start and out over LIGHT_TICKS from that hook's grab, like the light-up; with reduced motion it is on or off.
 */
export function swingLedgeDim(state: SwingState, still = false): number {
  if (!state.dark || !state.sections) return 0;
  const k = state.sec ?? 0;
  const sec = state.sections[k];
  if (!sec) return 0;
  const on = swingDarkFrom(state) !== SWING_NO_DARK;
  if (still) return on ? 1 : 0;
  if (on) {
    // Only the stretch leading into a run turns it on (a run's sections and the stretch after it carry it over).
    if (sec.kind !== SWING_KIND_SWING || (sec.from ?? -1) >= 0) return 1;
    return Math.min(1, Math.max(0, (state.tick - (state.secStart ?? 0)) / LIGHT_TICKS));
  }
  // The dark just lifted: the first hook after the run grabbed.
  if (sec.kind !== SWING_KIND_SWING || (sec.from ?? -1) < 0 || (state.hangHook ?? -1) !== sec.hook0) return 0;
  return Math.max(0, 1 - (state.tick - state.grabTick) / LIGHT_TICKS);
}

function drawLedgeDim(ctx: CanvasRenderingContext2D, state: SwingState, width: number, height: number, still: boolean, shade = "4,3,6"): void {
  const level = swingLedgeDim(state, still);
  if (level <= 0) return;
  let c = dimCache.get(ctx);
  if (!c || c.w !== width || c.h !== height || c.shade !== shade) {
    const r = Math.hypot(width, height) / 2;
    const g = ctx.createRadialGradient(width / 2, height / 2, r * 0.25, width / 2, height / 2, r);
    g.addColorStop(0, `rgba(${shade},${DIM_CENTRE})`);
    g.addColorStop(1, `rgba(${shade},${DIM_EDGE})`);
    c = { w: width, h: height, shade, fill: g };
    dimCache.set(ctx, c);
  }
  ctx.globalAlpha = level;
  ctx.fillStyle = c.fill;
  ctx.fillRect(0, 0, width, height);
  ctx.globalAlpha = 1;
}

/* ============================ The jungle canopy (swingRev 17) ============================ */

/** The jungle hero's pose: the Joulz hero filling the sim's 10 px body radius (head 4.2, stick 3; ±11 px, inside 2 px). */
const jungleHero = heroGrow(Object.assign(heroPose(), { headR: 4.2, stick: 3 }), GRAPPLER_HERO_GROW);
/** The "PTERODACTYL N m" label's full size (world px); its scale is swingDragonLabelScale's. */
export const SWING_PTERO_LABEL_PX = 15;
/** swingRev 21 (the race): how far under the hero's height the label stands, clear of the body (px). */
export const SWING_RACE_PTERO_LABEL_DY = 38;
/**
 * The Action overhaul (15 Nov 2026; display only): the held vine 1.35× as thick, the HUD chips 1.3× (their 10 px label
 * was about 8.7 px on a 390-wide phone; now about 11.3, the values about 17), the platform's PAR label 14 px (was 11).
 */
export const SWING_JUNGLE_ROPE_W = 1.35;
/** swingRev 18 (the bigger hero, 15 Nov 2026): the held vine 1.85× (the figure 1.4×), so the rope reads at speed. */
export const SWING_V18_ROPE_W = 1.85;
export const SWING_HUD_SCALE = 1.3;
export const SWING_PAR_LABEL_PX = 14;

/**
 * What the screen fill beside and below the world must match (edge to edge, 15 Nov 2026; display only): the depth step,
 * whether the deep shade of a platform run covers the world's right edge, and whether the platform-run dim is on (at
 * half or more). The stage's sceneKey turns it into a key, so the static fill is repainted only when one of them changes.
 */
export interface SwingJungleScene {
  step: number;
  darkRight: boolean;
  dim: boolean;
}
export function swingJungleScene(state: SwingState): SwingJungleScene {
  const W = swingWorldW(state);
  const from = state.dark ? swingDarkFrom(state) : SWING_NO_DARK;
  const darkRight = from !== SWING_NO_DARK && (from - state.camX) / FP + DARK_EDGE <= W;
  return { step: swingJungleDepthStep(state, W), darkRight, dim: swingLedgeDim(state) >= 0.5 };
}
/** The scene's key (ArcadeArenaSlot sceneKey). */
export function swingJungleSceneKey(scene: SwingJungleScene): number {
  return scene.step + (scene.darkRight ? 100 : 0) + (scene.dim ? 1000 : 0);
}

/**
 * Grappler on swingRev 17 (3 Nov 2026; display only): the jungle canopy of swingJungle.renderer.ts on the sim's own
 * geometry, the hero larger (filling the 10 px body radius) and brighter on a visible vine, the Action HUD's chips.
 * Same course, rules and timings as the cave it replaced; nothing here writes the state.
 */
// A platform pair stays fixed through a landing. Long airborne stretches
// can span several screens. Reframe only as necessary to keep the next grip
// visible, using the original ledges and hook positions.
const heldViews = new WeakMap<
  CanvasRenderingContext2D,
  { tick: number; section: number; x: number }
>();
export const GRAP_VIEW_W = 420;
function heldView(ctx: CanvasRenderingContext2D, s: SwingState, w: number) {
  const prev = heldViews.get(ctx);
  const section = s.sec ?? 0;
  const stretch = s.sections?.[section];
  const start = stretch?.from == null ? undefined : s.ledges?.[stretch.from];
  const end = stretch?.to == null ? undefined : s.ledges?.[stretch.to];
  const hero = s.x / FP;
  let x = prev && prev.tick <= s.tick && prev.section === section ? prev.x : hero - w * 0.18;
  if (start && end && end.x - start.x <= (w - 68) * FP) {
    x = (start.x + end.x) / (2 * FP) - w / 2;
  } else if (end && end.x / FP - hero < w - 78) {
    x = end.x / FP - w + 40;
  } else if (hero - x > w * 0.48 && s.grabTick === s.tick) {
    x = hero - w * 0.2;
  }
  x = Math.min(hero - 28, Math.max(x, hero - w + (start && end ? 28 : 110)));
  heldViews.set(ctx, { tick: s.tick, section, x });
  return x;
}

// A taller scale through the swing band while retaining the canopy and
// river at their world edges. Apply to contacts, deck tops and the hero.
export function grapHeight(y: number) {
  if (y <= 90 || y >= 740) return y;
  if (y < 270) return 90 + (y - 90) * 0.2;
  if (y <= 690) return 126 + (y - 270) * 1.38;
  return 705.6 + (y - 690) * 0.688;
}

// Cache complete poses, trimming only transparent padding. Keep all ink,
// including the raised hand and boots, inside the projected body.
const captains = new Map<
  string,
  { canvas: HTMLCanvasElement; left: number; top: number; width: number; height: number }
>();
export function drawGrapCaptain(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  held: boolean,
  t: number,
  sy: (y: number) => number = grapHeight,
) {
  const frame = Math.floor(t * 24) % 24;
  const key = (held ? "hang" : "jump") + frame;
  let sprite = captains.get(key);
  if (!sprite) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 160;
    const c = canvas.getContext("2d")!;
    const phase = (frame * Math.PI) / 12;
    brushes.captain(c, 80, 128, 88, brushes.pose(held ? "hang" : "jump", phase), {
      t: phase / 9,
      wind: 0.35,
    });
    const data = c.getImageData(0, 0, 160, 160).data;
    let left = 160,
      top = 160,
      right = 0,
      bottom = 0;
    for (let i = 3; i < data.length; i += 4)
      if (data[i]) {
        const u = (i >> 2) % 160,
          v = Math.floor(i / 640);
        left = Math.min(left, u);
        right = Math.max(right, u);
        top = Math.min(top, v);
        bottom = Math.max(bottom, v);
      }
    sprite = { canvas, left, top, width: right - left + 1, height: bottom - top + 1 };
    captains.set(key, sprite);
  }
  const r = SWING_V18_RADIUS / FP;
  const top = sy(y - r),
    height = sy(y + r) - top;
  const width = 2 * r - 2; // One world pixel of side clearance in either pose.
  ctx.drawImage(
    sprite.canvas,
    sprite.left,
    sprite.top,
    sprite.width,
    sprite.height,
    x - width / 2,
    top,
    width,
    height,
  );
}
const jungleLayers = new WeakMap<CanvasRenderingContext2D, { canvas: HTMLCanvasElement; x: number }>();
function jungleLayer(ctx: CanvasRenderingContext2D, W:number,H:number,cam:number,t:number){
  let layer = jungleLayers.get(ctx);
  if (!layer || layer.canvas.width !== W + 160 || cam < layer.x || cam > layer.x + 160) {
    const canvas = document.createElement("canvas");
    canvas.width = W + 160;
    canvas.height = H;
    layer = {canvas, x: Math.floor(cam) - 12};
    brushes.grap.back(canvas.getContext("2d")!,canvas.width,H,layer.x,t);
    jungleLayers.set(ctx,layer);
  }
  ctx.drawImage(layer.canvas,layer.x - cam,0);
  brushes.grap.motes(ctx,W,H,t);
}
// Follow the piecewise-linear collision boundaries, including their original
// column breaks. Texture stays on the solid side of each edge.
function drawGrapBanks(
  ctx: CanvasRenderingContext2D, state: SwingState, cam: number,
  W: number, H: number, t: number,
) {
  const edge = (samples: readonly number[], x: number) =>
    lerpAt(samples, Math.round((cam + x) * FP)) / FP;
  function bank(samples: readonly number[], outside: number) {
    ctx.beginPath();
    const step = COL / FP;
    const start = Math.floor(cam / step) * step - cam;
    ctx.moveTo(start - step, outside * 2 - 20);
    for (let x = start; x <= W + step; x += step) {
      const y = edge(samples, x);
      const left = (y - edge(samples, x - step)) / step;
      const right = (edge(samples, x + step) - y) / step;
      // The quadratic deviates by d * |right-left| / 4 at the join.
      // Limit rounding to 1 world pixel, including on steep river bends.
      const d = outside ? Math.min(step / 2, 4 / Math.max(0.001, Math.abs(right - left))) : 0;
      ctx.lineTo(x - d, y - d * left);
      if (d) ctx.quadraticCurveTo(x, y, x + d, y + d * right);
    }
    ctx.lineTo(W + step, outside * 2 - 20);
    ctx.closePath();
    ctx.clip();
  }

  ctx.save();
  bank(state.ceil, 0);
  ctx.fillStyle = "#12351f";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#362416";
  ctx.lineWidth = 24;
  ctx.stroke();
  // Seed the leaf silhouettes by world position so they stay on the branch.
  for (let u = Math.floor(cam / 23) * 23 - 23; u < cam + W + 32; u += 23) {
    const x = u - cam;
    const y = edge(state.ceil, x) - 20 + Math.sin(u) * 5;
    const tilt = Math.sin(u * 3) * 0.55;
    ctx.fillStyle = Math.sin(u * 0.37) > 0 ? "#205b36" : "#19492e";
    ctx.beginPath();
    ctx.ellipse(x, y, 24, 12, tilt, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(170,230,190,.17)";
    ctx.beginPath();
    ctx.ellipse(x - 4, y - 4, 13, 4, tilt, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Distant trees move more slowly than the bank. Leave the line of
  // travel and every real platform in front of their silhouettes.
  for (let i = 0; i < 2; i++) {
    const offset = cam * (0.12 + i * 0.15);
    ctx.fillStyle = i ? "rgba(10,59,52,.33)" : "rgba(52,105,75,.3)";
    ctx.beginPath();
    ctx.moveTo(-80, H);
    for (let x = -80 - offset % 64; x <= W + 64; x += 64) {
      const y = H - 135 + i * 41 + 33 * Math.sin((x + offset) * 0.032);
      ctx.quadraticCurveTo(x + 32, y - 64, x + 64, y);
    }
    ctx.lineTo(W + 80, H);
    ctx.fill();
  }
  ctx.save();
  bank(state.floor, H);
  river(ctx, W, H, H, t);
  ctx.restore();
}

function river(ctx: CanvasRenderingContext2D, W: number, H: number, end: number, t: number) {
  const water = ctx.createLinearGradient(0, H - 112, 0, H + 36);
  water.addColorStop(0, "#207e78");
  water.addColorStop(0.5, "#0a5357");
  water.addColorStop(1, "#062e3b");
  ctx.fillStyle = water;
  ctx.fillRect(0, 0, W, end);
  ctx.fillStyle = "rgba(174,247,222,.16)";
  for (let i = 0; i < 45; i++) {
    const x = ((i * 97 - t * 9) % (W + 60) + W + 60) % (W + 60) - 30;
    const y = H - 119 + (i * 37) % 169 + Math.sin(t + i);
    ctx.beginPath();
    ctx.ellipse(x, y, 5 + (i % 5) * 3, 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSwingJungleWorld(ctx: CanvasRenderingContext2D, state: SwingState, size: CanvasSize): void {
  const live = state.dark === 2;
  // swingRev 21 (the race): the sim's own smooth camera and its heights as they are.
  const race = isSwingRaceState(state) ? state : null;
  const W = race ? SR.viewW : live ? GRAP_VIEW_W : swingWorldW(state);
  const sy = live && !race ? grapHeight : (y:number)=>y;
  const H = swingWorldH(state);
  const still = reducedMotion();
  const lite = arcadeReducedEffects();
  const t = still ? 0 : state.tick / 60;
  const scale = Math.min(size.width / W, size.height / H);
  ctx.save();
  ctx.clearRect(0, 0, size.width, size.height);
  if (live) ctx.scale(size.width / W, size.height / H);
  else {
    ctx.translate((size.width - W * scale) / 2, (size.height - H * scale) / 2);
    ctx.scale(scale, scale);
  }
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();
  const cam = live && !race ? heldView(ctx,state,W) : state.camX / FP;
  const sx = (x: number) => x / FP - cam;
  const first = Math.max(0, Math.min(state.ceil.length - 2, Math.trunc(cam*FP / COL) - 1));
  const last = Math.min(state.ceil.length - 1, first + Math.ceil(W / 40) + 2);

  // The setting deepens through the course (the Action overhaul, 15 Nov 2026): from the camera, the same for everyone.
  const depth = swingJungleDepthStep(state, W) / SWING_DEPTH_STEPS;
  if(state.dark===2 && !lite) { jungleLayer(ctx,W,H,cam,t); }
  else drawJungleBackdrop(ctx, cam, W, H, t, lite, depth);
  if (live) {
    drawGrapBanks(ctx, state, cam, W, H, t);
    actionFoot(ctx, size.width, size.height, (c, end) => {
      c.scale(size.width / W, size.height / H);
      river(c, W, H, end * H / size.height, t);
    });
  }
  else {
    drawJungleCanopy(ctx, state, first, last, sx, W, t, lite, depth);
    drawJungleRiver(ctx, state, cam, W, H, t, still, lite, depth);
  }
  // Stage 2: the pterodactyl's shadow sweeping across as the chase starts (behind everything that collides).
  drawPteroShadow(ctx, state, W, H, still);

  // Squeezes: a hanging trunk over the roof rectangle and a boulder stack over the floor one.
  for (const sq of state.squeezes ?? []) {
    const x0 = sx(sq.x0);
    const x1 = sx(sq.x1);
    if (x1 < -10 || x0 > W + 10) continue;
    const roofFrom = Math.min(lerpAt(state.ceil, sq.x0), lerpAt(state.ceil, sq.x1), sq.top) / FP - 2;
    const floorTo = Math.min(H, Math.max(lerpAt(state.floor, sq.x0), lerpAt(state.floor, sq.x1)) / FP + 4);
    drawJungleSqueeze(ctx, x0, x1, roofFrom, sy(sq.top / FP), true, sq.x0);
    drawJungleSqueeze(ctx, x0, x1, sy(sq.bottom / FP), floorTo, false, sq.x0);
  }
  // swingRev 21: the rocks and fallen trunks, on the sim's own edges.
  for (const b of race?.race.blocks ?? []) {
    const x0 = sx(b.x0), x1 = sx(b.x1);
    if (x1 < -10 || x0 > W + 10) continue;
    const roof = b.y0 <= 0;
    drawJungleSqueeze(ctx, x0, x1, roof ? 0 : b.y0 / FP, roof ? b.y1 / FP : H, roof, b.x0);
  }
  // Speed gates.
  (state.gates ?? []).forEach((g, i) => {
    const x = sx(g.x);
    if (x < -30 || x > W + 30) return;
    drawJungleGate(ctx, live ? { ...g, y0: sy(g.y0/FP)*FP, y1: sy(g.y1/FP)*FP } : g, x, ((state.gatesLit ?? 0) & (1 << i)) !== 0, i, state.tick, still, lite);
  });
  // Tree platforms: the stretch in play's start carries the arrow, the last the flag, those reached gold.
  const sections = state.sections ?? [];
  const cur = sections[Math.min(state.sec ?? 0, sections.length - 1)];
  const reached = (i: number) => race ? state.ledges![i]!.x <= race.race.best : i === cur?.from || sections.some((sec, j) => j < (state.sec ?? 0) && sec.to === i);
  (state.ledges ?? []).forEach((l, i) => {
    const x = sx(l.x);
    const half = l.half / FP;
    if (x < -half - 40 || x > W + half + 40) return;
    const kind = i === state.ledges!.length - 1 ? 2 : i === cur?.from ? 0 : 1;
    if (live) {
      const top=sy(l.top/FP);
      const thickness=sy((l.top+SWING_LEDGE_THICK)/FP)-top;
      brushes.grap3.platform(ctx,x,top,lerpAt(state.floor,l.x)/FP,{W:2*half/.17,thickness},reached(i));
      return;
    }
    drawJunglePlatform(ctx, l, x, lerpAt(state.floor, l.x) / FP, kind, reached(i), state.tick, still);
    if (kind === 0) {
      const par = swingSectionPar(state, l.section);
      if (par.par > 0 && par.flag <= 0) {
        ctx.font = `700 ${SWING_PAR_LABEL_PX}px ${ARCADE_FX_DISPLAY_FONT}`;
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(255,236,160,0.8)";
        ctx.fillText(`PAR ${(par.par / 60).toFixed(1)} s`, x, l.top / FP - 8);
      }
    }
  });
  // The deep canopy shade beyond the next platform of a platform run; its vines are not drawn (swingHookLit).
  if (state.dark===1) drawDark(ctx, state, sx, W, H, still, JUNGLE.shade);
  // Swinging vines' paths under their loops, then every grab point where the sim has it this tick.
  if (live) {
    for (const sl of state.sliders ?? []) {
      const a = swingAnchorAt(state, sl.i, state.tick);
      if (sx(sl.x + sl.amp) >= 0 && sx(sl.x - sl.amp) <= W)
        brushes.grap3.track(ctx, sx(sl.x - sl.amp), sx(sl.x + sl.amp), sy(a.y / FP), sx(a.x));
    }
    state.anchors.forEach((_, i) => {
      const a = swingAnchorAt(state, i, state.tick);
      const x = sx(a.x);
      const held = i === state.rope;
      if (!held && (x < -24 || x > W + 24)) return;
      brushes.grap3.vine(ctx, x, lerpAt(state.ceil, a.x) / FP, x, sy(a.y / FP) - (held ? 0 : 6), held ? 0 : 0.8, t, held);
    });
  } else {
    if (state.slide) drawJungleVinePaths(ctx, state, sx, W);
    drawJungleGrabPoints(ctx, state, sx, W, t, still, lite, swingOutOfReach(state));
  }

  // swingRev 21: a plain ring round the vine a press would take now.
  if (race && !state.ended && state.rope < 0 && !(state.respawn ?? 0)) {
    const next = raceTarget(race, state.x, state.y, state.tick);
    if (next >= 0) {
      const a = swingAnchorAt(state, next, state.tick);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx(a.x), sy(a.y / FP), 16, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const anchor = state.anchors[state.rope];
  if (anchor) successFrame(ctx, { id: "swing", tick: state.tick, count: Math.max(0, state.rope), eventTick: state.grabTick, colour: SWING_GOLD, width: W, height: H, point: { x: sx(swingAnchorAt(state, state.rope, state.tick).x), y: sy(anchor.y / FP), shape: "spark" } });

  // The pterodactyl, its beak on the catch line.
  if ((state.chaseX ?? 0) !== 0) {
    const x = sx((state.chaseX ?? 0) + SWING_CHASE_REACH) - 34;
    if (x > -50 && x < W + 50) drawPterodactyl(ctx, x, sy((state.chaseY ?? 0) / FP), still ? 0 : Math.floor(state.tick / 5));
  }

  const fx = sx(state.x);
  const fy = sy(state.y / FP);
  // swingRev 18: the figure drawn 1.4× about the body's centre (its body is 14 px; 10 on every earlier revision).
  const heroK = state.big ? GRAPPLER_V18_SCALE : 1;
  let armX = -0.6;
  let armY = 0.8;
  if (state.rope >= 0) {
    const a = swingAnchorAt(state, state.rope, state.tick);
    const ax = sx(a.x);
    const ay = sy(a.y / FP);
    // swingRev 18: the hands 1.4× further from the body's centre, the vine thicker.
    if (live) brushes.grap3.vine(ctx, ax, ay, fx, sy(state.y / FP - 12), 0, t, true);
    else drawJungleRope(ctx, ax, ay, fx, fy - 4 * heroK, state.big ? SWING_V18_ROPE_W : SWING_JUNGLE_ROPE_W, swingGrabFlex(state.tick - state.grabTick, still));
    const d = Math.hypot(ax - fx, ay - fy) || 1;
    armX = (ax - fx) / d;
    armY = (ay - fy) / d;
  } else {
    const d = Math.hypot(state.vx, state.vy) || 1;
    armX = -state.vx / d;
    armY = -state.vy / d;
  }
  // The hero, larger than the cave's: head at -7.5 (top -11.7), feet at +11, inside the 10 px radius plus 2 px; the
  // joints are set about the body's centre and drawn under heroK (swingRev 18's larger body).
  const hero = jungleHero;
  hero.headX = 0; hero.headY = -7.5;
  hero.neckX = 0; hero.neckY = -3.2;
  hero.hipX = 0; hero.hipY = 3.6;
  hero.shoulderX = 0; hero.shoulderY = -3.2;
  hero.handAX = armX * 9.5; hero.handAY = -3.2 + armY * 9.5;
  hero.handBX = armX * 8.5 + armY * 2.4; hero.handBY = -3.2 + armY * 8.5 - armX * 2.4;
  hero.footAX = -3.6; hero.footAY = 11;
  hero.footBX = 3.6; hero.footBY = 11;
  hero.detailScale = heroK;
  let vx = state.vx / FP;
  let vy = state.vy / FP;
  if (state.rope >= 0) {
    const a = swingAnchorAt(state, state.rope, state.tick);
    const turn = state.om / ROPE_RAD;
    vx = (fy - a.y / FP) * turn;
    vy = -(fx - sx(a.x)) * turn;
  }
  const speed = Math.hypot(vx, vy);
  hero.moveX = vx;
  hero.moveY = vy;
  hero.speed = Math.min(1, speed / 8);
  hero.face = speed > 0 ? vx / speed : 0;
  hero.core = state.ended === 2 ? "#FF4D5E" : null;
  hero.gentle = still;
  // A soft light round the hero so it reads against the leaves, then (the Action overhaul, 15 Nov 2026) a dark pool
  // under the figure itself, so its gold and black read at once against leaves, trunks, water or the deep shade: a
  // backlit silhouette. The figure is already as large as its 10 px hit circle allows (art-check's Grappler allowance).
  // Stage 3 PR 4: the other players' ghosts, under the hero, on the same rig in the same pose (none unless a room's live
  // stage set a source).
  const ghosts = courseGhostsNow();
  if (ghosts.length) {
    for (const g of nearestCourseGhosts(ghosts, state.x, state.y)) {
      const gx = sx(g.gx);
      const gy = sy(g.gy / FP);
      drawGhostFigure(ctx, g, { x: gx - 14 * heroK, y: gy - 18 * heroK, w: 28 * heroK, h: 34 * heroK }, (c) => {
        c.translate(gx, gy);
        if (heroK !== 1) c.scale(heroK, heroK);
        drawHero(c, hero);
      }, W);
    }
  }
  drawSpeedStreak(ctx, state, fx, fy, heroK, still, lite);
  if (!lite) drawJungleGlow(ctx, fx, fy, 30 * heroK, "rgba(255,230,150,0.3)", "rgba(255,230,150,0.1)");
  drawJungleGlow(ctx, fx, fy - 2 * heroK, 20 * heroK, "rgba(3,10,6,0.62)", "rgba(3,10,6,0.36)");
  const blink = (state.respawn ?? 0) > 0 && !still && Math.floor(state.tick / 4) % 2 === 1;
  if (blink) ctx.globalAlpha = 0.35;
  ctx.save();
  if (live) drawGrapCaptain(ctx,fx,state.y/FP,!!anchor,t,sy);
  else {
    const radius=state.big?14:10;
    ctx.beginPath();ctx.rect(fx-radius-2,fy-radius-2,radius*2+4,radius*2+4);ctx.clip();
    ctx.translate(fx, fy);
    if (heroK !== 1) ctx.scale(heroK, heroK);
    drawHero(ctx, hero);
  }
  ctx.restore();
  ctx.globalAlpha = 1;

  ctx.restore();
  // The platform-run dim (deep shade over the whole view), then the edge warning and the HUD over it.
  if (state.dark===1) {
    ctx.save();
    ctx.translate((size.width - W * scale) / 2, (size.height - H * scale) / 2);
    ctx.scale(scale, scale);
    drawLedgeDim(ctx, state, W, H, still, JUNGLE.shade);
    ctx.restore();
  }
  ctx.save();
  if (live) ctx.scale(size.width / W, size.height / H);
  else {
    ctx.translate((size.width - W * scale) / 2, (size.height - H * scale) / 2);
    ctx.scale(scale, scale);
  }
  if (state.ended === 0 && (state.chaseX ?? 0) !== 0) {
    const chase = state.chaseX ?? 0;
    const behind = Math.max(0, Math.trunc((state.x - chase - SWING_CHASE_REACH) / (40 * FP)));
    if (sx(chase + SWING_CHASE_REACH) < 0) {
      ctx.fillStyle = behind < 4 ? "#FF4D5E" : "#FF7884";
      ctx.beginPath();
      ctx.moveTo(4, fy);
      ctx.lineTo(16, fy - 9);
      ctx.lineTo(16, fy + 9);
      ctx.closePath();
      ctx.fill();
      const k2 = swingDragonLabelScale(behind);
      if (k2 > 0) {
        const px = Math.round(SWING_PTERO_LABEL_PX * k2 * 10) / 10;
        // (The race holds the hero in the left third, under the label: there it stands clear below the hero.)
        const ty = Math.max(px + 4, Math.min(H - 6, fy + px * 0.36 + (race ? SWING_RACE_PTERO_LABEL_DY : 0)));
        ctx.font = `800 ${px}px ${ARCADE_FX_DISPLAY_FONT}`;
        ctx.textAlign = "left";
        ctx.lineJoin = "round";
        ctx.lineWidth = Math.max(2, px * 0.22);
        ctx.strokeStyle = "rgba(7,7,13,0.85)";
        ctx.strokeText(`PTERODACTYL ${behind} m`, 20, ty);
        ctx.fillText(`PTERODACTYL ${behind} m`, 20, ty);
      }
    }
  }
  if(live){
    ctx.scale(W/size.width,H/size.height);
    drawSwingActionHud(ctx,state,size.width,still,lite);
  } else drawSwingActionHud(ctx, state, W, still, lite);
  // Stage 2: the end, "COURSE CLEARED!" (or "TIME") and the stretches tallying.
  if (state.ended !== 0) drawSwingEnd(ctx, state, W, H, still);
  ctx.restore();
}

/**
 * Grappler's Action HUD (swingRev 17): STRETCH x / y (the main count) and STREAK ×n on the first row, the stretch's
 * par clock and GATES n / y on the second.
 */
function drawSwingActionHud(ctx: CanvasRenderingContext2D, state: SwingState, W: number, still = false, lite = false): void {
  if (isSwingRaceState(state)) {
    const s = state as SwingRaceState;
    actionPill(ctx, 10, 10, "COURSE", `${swingRaceWon(s) ? 100 : Math.min(99, Math.trunc(swingRaceShare(s, SWING_RACE_OF) / 10))} %`);
    actionPill(ctx, W - 10, 10, "STREAK", "×" + swingStreakNow(state), true, true);
    return;
  }
  const c = swingAssaultCounts(state);
  const shown = Math.min(c.sectionTotal, c.sections + (c.sections < c.sectionTotal ? 1 : 0));
  const streak = swingStreakNow(state);
  if(state.dark===2){
    // One HUD slot for the latest completed stretch, never over a target.
    const index = (state.sec ?? 0) - 1;
    const end = state.secTicks?.[index];
    if (end && state.tick >= end && state.tick - end < 30) {
      const under = swingAssaultPar(state, index).beat > 0;
      ctx.save();
      ctx.globalAlpha = still ? 1 : Math.min(1, (end + 30 - state.tick) / 10);
      ctx.font = "900 12px Archivo";
      ctx.textAlign = "center";
      ctx.fillStyle = under ? "#ffe9a8" : "#ffffff";
      ctx.fillText(under ? "UNDER PAR" : "CLEAR", W / 2, 32, Math.max(1, W - 260));
      ctx.restore();
    }
    actionPill(ctx,10,10,"STRETCH",shown+"/"+c.sectionTotal);
    actionPill(ctx,10,50,"GATES",c.gates+"/"+c.gateTotal);
    actionPill(ctx,W-10,10,"STREAK","×"+streak,true,true);
    return;
  }
  const clock = swingAssaultClock(state);
  const row2: ActionChip[] = [];
  if (clock && clock.par > 0) {
    const under = clock.elapsed < clock.par;
    row2.push({ label: "PAR", value: `${(clock.elapsed / 60).toFixed(1)} / ${(clock.par / 60).toFixed(1)} s`, tone: under ? "gold" : "dim", meter: Math.min(1, clock.elapsed / clock.par) });
  }
  // 1.3× (the Action overhaul): the helper's chips drawn larger, laid out on the narrower width that scale leaves.
  ctx.save();
  ctx.scale(SWING_HUD_SCALE, SWING_HUD_SCALE);
  // Stage 2 (15 Nov 2026): GATES moves beside PAR so the streak's arc meter sits under STREAK.
  const streakChip: ActionChip = { label: "STREAK", value: `×${streak}`, tone: streak >= SWING_V17_STREAK_BLOCK ? "gold" : "plain" };
  drawActionHud(ctx, W / SWING_HUD_SCALE, [
    { left: [{ label: "STRETCH", value: `${shown} / ${c.sectionTotal}`, pulse: { id: "swing", tick: state.tick } }], right: [streakChip] },
    { left: [...row2, { label: "GATES", value: `${c.gates} / ${c.gateTotal}`, tone: c.gates > 0 ? "gold" : "plain" }] },
  ]);
  // The streak meter: eight segments in an arc under the STREAK chip, one per clean grab of the block of eight.
  const sw = actionChipWidth(ctx, streakChip);
  const cx = W / SWING_HUD_SCALE - ACTION_HUD_EDGE - sw / 2;
  drawStreakMeter(ctx, state, cx, ACTION_HUD_TOP + ACTION_ROW_STEP + ACTION_CHIP_H + 4, 22, still, lite);
  ctx.restore();
}
