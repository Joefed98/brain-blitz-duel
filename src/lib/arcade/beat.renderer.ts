import { fxShards, fxSparks, fxStreak, retroFx, retroRunBanked } from "./retroFx.renderer";
import { reducedMotion } from "./art.renderer";
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import { worldContinuedScene } from "./worldContinued.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { arcadeFx } from "./arcadeFx.renderer";
import { beatFxFor } from "./arcadeFxGames.renderer";
import { successHud, successFrame, SUCCESS_ACCENTS } from "./success.renderer";
/** Beat in the Retro Arcade world. Render only; the chart, judging and score are untouched. */
import {
  beatGame,
  BEAT_COMBO_TIERS,
  BEAT_FALL_TICKS,
  beatFallOf,
  BEAT_HUD_H,
  BEAT_JUDGE_MISS,
  BEAT_JUDGE_NONE,
  BEAT_JUDGE_PENDING,
  BEAT_JUDGE_PERFECT,
  BEAT_JUDGE_TEXT,
  BEAT_LANE_COLOURS,
  BEAT_LANES,
  BEAT_NOTE_H,
  BEAT_WORLD_W,
  beatWindows,
  beatHitLineY,
  beatLaneX,
  beatWorldH,
  type BeatState,
  beatLanesAt,
  beatLaneXOf,
  beatStdBonus,
  beatV9Bonus,
  BEAT_FEVER_FULL,
  BEAT_FEVER_TICKS,
  BEAT_V9_FIVE_FROM,
  BEAT_V9_BREAK,
  BEAT_RUN_TICKS,
  BEAT_V9_RUN_TICKS,
} from "./beat";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import { blob, glow, linear } from "./polishA1.renderer";
import { pixelRect, pixelShape, retroBloom, retroMix, retroNeon, retroHud, retroScreen, retroText, RETRO_HUD_MIN_PX, RETRO_RED, RETRO_WHITE } from "./retro.renderer";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { drawBeatHighway } from "./beatHighway.renderer";
import { drawBeatSignal } from "./beatSignal.renderer";

/** beatRev 9's fifth lane takes a hot pink (the four lanes keep their colours). */
const FIFTH_LANE = "#FF6FAE";
/**
 * beatRev 13's Expert (D5's ladder, 23 Nov 2026): a sixth lane, in a warm orange so six lanes of 65 px read apart (display
 * only; every lane is drawn by the same lane-count-generic stage, buttons and notes, each lane a sixth of the width).
 * Three-lane Easy uses the first three colours.
 */
const SIXTH_LANE = "#FF9A3C";
const NEON = [...BEAT_LANE_COLOURS, FIFTH_LANE, SIXTH_LANE].map(retroNeon);
const GOLD = "#FFD84A";
const lanePulses=new WeakMap<CanvasRenderingContext2D,{tick:number;event:number;at:number}>();

function draw(ctx: CanvasRenderingContext2D, state: BeatState, size: CanvasSize): void {
  // beatRev 15 (the Retro redesign, 18 Dec 2026): the note highway, in the box's own px (beatHighway.renderer.ts).
  // The signed look (24 Dec 2026): rounds that play a track; beatRev 15 keeps its highway.
  if (state.song) return drawBeatSignal(ctx, state, size);
  if (state.s25) return drawBeatHighway(ctx, state, size);
  // Stretch, exactly as the original draw, so taps map to the same lanes.
  retroScreen(ctx, size, BEAT_WORLD_W, beatWorldH(state), "stretch", (c) => arcadeFx(c, beatFxFor(state), state, () => drawWorld(c, state)));
}

function drawWorld(ctx: CanvasRenderingContext2D, state: BeatState): void {
  // beatRev 6: the taller lanes and their hit line (the original 620 / 520 otherwise).
  const BEAT_WORLD_H = beatWorldH(state);
  const BEAT_HIT_LINE_Y = beatHitLineY(state);
  // beatRev 9: four lanes, then five from its fifth-lane section (the stage switches in the break before it).
  const LANES = beatStageLanes(state);
  const laneW = BEAT_WORLD_W / LANES;
  const laneX = (lane: number) => beatLaneXOf(lane, LANES);
  const noteLanes = (tick: number) => (state.exp ? beatLanesAt(state, tick) : BEAT_LANES);
  const bloom = retroBloom();
  const tier = BEAT_COMBO_TIERS.filter((t) => state.combo >= t).length;
  const eventTick=state.tick-state.judgeAge;
  let pulse=lanePulses.get(ctx);
  if(!pulse||state.tick<pulse.tick)pulse={tick:state.tick,event:-Infinity,at:-Infinity};
  if(state.lastJudge===1&&eventTick!==pulse.event){if(eventTick-pulse.at>=20)pulse.at=eventTick;pulse.event=eventTick;}
  pulse.tick=state.tick;lanePulses.set(ctx,pulse);
  const hit = !reducedMotion() && state.lastJudge === 1 && eventTick===pulse.at && state.judgeAge < 12;

  drawStage(ctx, BEAT_WORLD_H, LANES);
  if (state.exp) drawFever(ctx, state, BEAT_WORLD_H, BEAT_HIT_LINE_Y);
  for (let lane = 0; lane < LANES; lane++) {
    const x = lane * laneW;
    const colour = NEON[lane]!;
    const h = BEAT_WORLD_H - BEAT_HUD_H;
    if (tier > 0) {
      // Combo glow in stepped pixel bands above the hit line (display only).
      const bands = 2 + tier * 2;
      for (let b = 0; b < bands; b++) {
        const alpha = Math.round((0.18 + tier * 0.06) * (1 - b / bands) * 255).toString(16).padStart(2, "0");
        pixelRect(ctx, x, BEAT_HIT_LINE_Y - (b + 1) * 24, laneW, 24, `${(tier>=3?GOLD:tier===2?SUCCESS_ACCENTS.pink:SUCCESS_ACCENTS.cyan)}${alpha}`);
      }
    }
    if (hit && state.lastLane === lane) {
      ctx.globalAlpha = 1 - state.judgeAge / 12;
      pixelRect(ctx, x, BEAT_HUD_H, laneW, h, `${colour}55`);
      ctx.globalAlpha = 1;
    }
    // Tuning C: no highlight box at the hit line while a hold note is held (the brighter beam shows it).
  }

  pixelRect(ctx, 0, BEAT_HIT_LINE_Y - 1, BEAT_WORLD_W, 2, "rgba(244,255,248,0.75)");
  // The Retro overhaul (15 Nov 2026, concept A): each lane's round glass button on the hit line, lit in the lane's
  // colour as its note is struck (today's warm glow kept round the lit one).
  for (let lane = 0; lane < LANES; lane++) {
    const lit = !reducedMotion() && state.lastLane === lane && state.judgeAge < 12 && (state.lastJudge === 1 || state.lastJudge === 2);
    drawLaneButton(ctx, laneX(lane), BEAT_HIT_LINE_Y, Math.min(19, laneW * 0.24), NEON[lane]!, lit ? 1 - state.judgeAge / 12 : 0, state.holding[lane] !== undefined && state.holding[lane]! >= 0);
  }

  const travel = BEAT_HIT_LINE_Y - BEAT_HUD_H;
  // A level's own fall time (stage 3 of the Retro overhaul; display only: the judging is by tick).
  const FALL = beatFallOf(state);
  const yAt = (remaining: number) => BEAT_HUD_H + (travel * (FALL - remaining)) / FALL;
  for (let index = 0; index < state.chart.ticks.length; index++) {
    const lane = state.chart.lanes[index]!;
    const hold = state.chart.holds[index]!;
    const held = state.holding[lane] === index;
    if (state.judged[index] !== BEAT_JUDGE_NONE && !held) continue;
    const remaining = state.chart.ticks[index]! - state.tick;
    if (remaining > FALL || remaining + hold < -beatWindows(state).ok) continue;
    const colour = NEON[lane % NEON.length]!;
    // beatRev 9: a note sits in its own section's lanes (five from the fifth-lane section).
    const laneW = BEAT_WORLD_W / noteLanes(state.chart.ticks[index]!);
    if (hold > 0) {
      const headY = held ? BEAT_HIT_LINE_Y : yAt(remaining);
      const tailY = yAt(remaining + hold);
      // Beam, then pixel end caps, at the original tail/cap rects.
      pixelRect(ctx, lane * laneW + laneW / 2 - 9, tailY, 18, Math.max(0, headY - tailY), `${colour}${held ? "CC" : "A0"}`);
      pixelRect(ctx, lane * laneW + laneW / 2 - 3, tailY, 6, Math.max(0, headY - tailY), colour);
      pixelRect(ctx, lane * laneW + 14, tailY - 4, laneW - 28, 8, colour, bloom);
      drawBar(ctx, lane * laneW + 10, headY - BEAT_NOTE_H / 2, laneW - 20, colour, bloom);
      continue;
    }
    const swipe = state.chart.swipes?.[index] ?? 0;
    if (swipe) {
      drawSwipe(ctx, lane * laneW + 10, yAt(remaining) - BEAT_NOTE_H / 2, laneW - 20, colour, swipe, bloom);
      continue;
    }
    if (state.chart.golds?.[index]) {
      drawGolden(ctx, lane * laneW + 10, yAt(remaining) - BEAT_NOTE_H / 2, laneW - 20, state.tick);
      continue;
    }
    drawBar(ctx, lane * laneW + 10, yAt(remaining) - BEAT_NOTE_H / 2, laneW - 20, colour, bloom);
    // beatRev 9 double tap: both notes carry two white pips; the second is tied to the first by a bridge.
    const first = state.chart.pairs?.[index] ?? -1;
    const isFirst = firstsOf(state.chart).has(index);
    if (first >= 0 || isFirst) {
      const y = yAt(remaining);
      const cx = lane * laneW + laneW / 2;
      pixelRect(ctx, cx - 7, y - 2, 4, 4, RETRO_WHITE);
      pixelRect(ctx, cx + 3, y - 2, 4, 4, RETRO_WHITE);
      if (first >= 0) pixelRect(ctx, cx - 1, y + BEAT_NOTE_H / 2, 2, Math.max(0, yAt(state.chart.ticks[first]! - state.tick) - y - BEAT_NOTE_H), RETRO_WHITE);
    }
  }

  // Combo in pixel font, growing with the combo.
  if (state.combo > 0) {
    const sizePx = Math.min(22, 14 + tier * 3 + Math.floor(Math.min(state.combo, 40) / 10));
    const colour = tier >= 3 ? GOLD : tier === 2 ? NEON[2]! : tier === 1 ? NEON[0]! : RETRO_WHITE;
    // Under the lane buttons (the Retro overhaul, 15 Nov 2026), clear of the fourth button.
    retroText(ctx, `${state.combo}x`, BEAT_WORLD_W - 8, BEAT_HIT_LINE_Y + Math.min(19, laneW * 0.24) + 8, sizePx, colour, "right", bloom);
  }

  // Polish A1: a PERFECT bursts in its lane's colour at the hit line (pixel rays and a flash, kept
  // inside the lane, timed by the sim tick like the word itself).
  if (state.lastJudge === BEAT_JUDGE_PERFECT && state.judgeAge < 14 && state.lastLane >= 0 && !reducedMotion()) {
    const lane = state.lastLane, colour = NEON[lane % NEON.length]!;
    const cx = laneX(lane), p = state.judgeAge / 14;
    ctx.save();
    ctx.beginPath();
    ctx.rect(lane * laneW, BEAT_HUD_H, laneW, BEAT_WORLD_H - BEAT_HUD_H);
    ctx.clip();
    glow(ctx, colour, cx, BEAT_HIT_LINE_Y, laneW * 0.55, 26 + 20 * p, 0.8 * (1 - p));
    ctx.globalAlpha = 1 - p;
    for (let i = 0; i < 10; i++) {
      const a = Math.PI + (i / 9) * Math.PI;
      const d = 8 + 46 * p * (0.7 + ((i * 7) % 5) / 10);
      pixelRect(ctx, cx + Math.cos(a) * d - 2, BEAT_HIT_LINE_Y + Math.sin(a) * d * 0.8 - 2, 4, 4, i % 3 === 0 ? RETRO_WHITE : colour);
    }
    ctx.restore();
  }

  beatEffects(ctx, state, laneX, laneW, BEAT_HIT_LINE_Y, LANES);

  // Judgement word pops at the hit line.
  if (state.lastJudge !== BEAT_JUDGE_NONE && state.lastJudge !== BEAT_JUDGE_PENDING && state.judgeAge < 24) {
    const pop = state.judgeAge < 4 ? 18 - state.judgeAge : 14;
    ctx.globalAlpha = Math.max(0, 1 - state.judgeAge / 24);
    retroText(
      ctx,
      BEAT_JUDGE_TEXT[state.lastJudge] ?? "",
      laneX(Math.max(0, state.lastLane)),
      BEAT_HIT_LINE_Y - 30 - Math.floor(state.judgeAge / 2),
      pop,
      state.lastJudge === BEAT_JUDGE_MISS ? RETRO_RED : GOLD,
      "center",
      bloom,
    );
    ctx.globalAlpha = 1;
  }

  pixelRect(ctx, 0, 0, BEAT_WORLD_W, BEAT_HUD_H, "#000000");
  for (let lane = 0; lane < LANES; lane++) pixelRect(ctx, lane * laneW, BEAT_HUD_H - 2, laneW, 2, `${NEON[lane]!}90`);
  const reward=successFrame(ctx,{id:'beat',tick:state.tick,count:state.combo,eventTick:state.lastJudge===1?state.tick-state.judgeAge:0,misses:state.misses,every:10,colour:tier>=3?GOLD:tier===2?SUCCESS_ACCENTS.pink:SUCCESS_ACCENTS.cyan,width:BEAT_WORLD_W,height:BEAT_WORLD_H,point:{x:laneX(Math.max(0,state.lastLane)),y:BEAT_HIT_LINE_Y,shape:'ring',radius:6},hud:{x:12,y:20,text:`COMBO ${state.combo}`}});
  if(state.lastJudge===1&&state.judgeAge<10){ctx.save();ctx.globalAlpha=.45*(1-state.judgeAge/10);ctx.strokeStyle=RETRO_WHITE;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(laneX(Math.max(0,state.lastLane)),BEAT_HIT_LINE_Y,8+state.judgeAge*3,3,0,0,Math.PI*2);ctx.stroke();ctx.restore();}
  // One Retro HUD (3 Nov 2026): the combo top left, the bonus so far top right; the fever bar (beatRev 9+) is
  // the strip's second row, full width. No "1UP".
  retroHud(
    ctx,
    BEAT_WORLD_W,
    { text: `COMBO ${state.combo}` },
    [state.exp ? { text: `BONUS +${state.std ? beatStdBonus(state) : beatV9Bonus(state).paid}`, colour: GOLD } : null],
    { top: 4, wrapMain: (draw) => successHud(ctx, "beat", state.tick, 12, 4, draw) },
  );
  if (state.exp) drawMeter(ctx, state);
  // Stage 12 F4: at the end of the chart every run banks it under the Retro marquee over the lanes, the notes hit, the
  // perfects and the best streak counting up; a run with no miss keeps FULL COMBO! (the success layer) instead.
  // Display only.
  const notes = state.chart.ticks.length;
  const fullCombo = notes > 0 && state.maxCombo >= notes;
  retroRunBanked(
    ctx,
    ctx,
    "beat",
    !fullCombo && state.tick >= (state.exp ? BEAT_V9_RUN_TICKS : BEAT_RUN_TICKS),
    state.tick,
    BEAT_WORLD_W,
    beatWorldH(state),
    [
      { label: "NOTES", value: state.perfect + state.good + state.ok, suffix: `/${notes}` },
      { label: "PERFECT", value: state.perfect },
      { label: "BEST STREAK", value: state.maxCombo },
    ],
    { accent: NEON[2] ?? GOLD },
  );
}

/**
 * Rev 2 swipe note: the same rect as a tap note, outlined, with a pixel arrow
 * pointing the way to swipe (white, so it reads on every lane colour).
 */
function drawSwipe(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, colour: string, dir: number, bloom: number): void {
  pixelRect(ctx, x, y, w, BEAT_NOTE_H, "#000000");
  pixelRect(ctx, x, y, w, 2, colour, bloom);
  pixelRect(ctx, x, y + BEAT_NOTE_H - 2, w, 2, colour, bloom);
  pixelRect(ctx, x, y, 2, BEAT_NOTE_H, colour, bloom);
  pixelRect(ctx, x + w - 2, y, 2, BEAT_NOTE_H, colour, bloom);
  const cx = x + w / 2;
  const cy = y + BEAT_NOTE_H / 2;
  // Shaft, then a stepped head.
  pixelRect(ctx, cx - 12, cy - 1, 24, 2, RETRO_WHITE);
  for (let k = 0; k < 5; k++) {
    const hx = dir > 0 ? cx + 12 - k * 2 : cx - 12 + k * 2;
    pixelRect(ctx, hx - 1, cy - 1 - k, 2, 2 + 2 * k, RETRO_WHITE);
  }
}

/**
 * A glowing pixel bar on the note's exact rect, with a darker inner line.
 * Polish G: drawn from a cached sprite per colour (lit top row, shaded bottom
 * row, a 2 px glow at most) instead of a shadowBlur per note.
 */
export function drawBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, colour: string, bloom: number): void {
  const sprite = noteSprite(colour, w);
  if (sprite) {
    ctx.drawImage(sprite as CanvasImageSource, Math.round(x) - 2, Math.round(y) - 2, Math.round(w) + 4, BEAT_NOTE_H + 4);
    return;
  }
  pixelRect(ctx, x, y, w, BEAT_NOTE_H, colour, bloom);
  pixelRect(ctx, x + 4, y + 6, w - 8, 4, "rgba(0,0,0,0.35)");
}

const NOTE_SCALE = 3;
/** A note bar's art with its 2 px halo, the bar at (0, 0) (the sprite below; the game icon paints it at its real size). */
export function paintNote(c: CanvasRenderingContext2D, colour: string, w: number): void {
  // Soft 2 px halo, then the bar itself (the polish plan, 20 Nov 2026: a stronger glow, still inside 2 px of the bar).
  c.fillStyle = `${colour}58`;
  c.fillRect(-2, -2, w + 4, BEAT_NOTE_H + 4);
  c.fillStyle = `${colour}A0`;
  c.fillRect(-1, -1, w + 2, BEAT_NOTE_H + 2);
  c.fillStyle = colour;
  c.fillRect(0, 0, w, BEAT_NOTE_H);
  // Polish A1: a bright top edge, then the lit row under it.
  c.fillStyle = "rgba(255,255,255,0.8)";
  c.fillRect(1, 0, w - 2, 2);
  c.fillStyle = "rgba(255,255,255,0.4)";
  c.fillRect(2, 2, w - 4, 2);
  c.fillStyle = "rgba(0,0,0,0.3)";
  c.fillRect(0, BEAT_NOTE_H - 2, w, 2);
  c.fillStyle = "rgba(0,0,0,0.35)";
  c.fillRect(4, 6, w - 8, 4);
  c.fillStyle = "rgba(255,255,255,0.9)";
  c.fillRect(0, 0, 2, 2);
  c.fillRect(w - 2, 0, 2, 2);
}
const noteSprites = new Map<string, ArtCanvas | null>();
function noteSprite(colour: string, width: number): ArtCanvas | null {
  const w = Math.round(width);
  const key = `${colour}:${w}`;
  if (noteSprites.has(key)) return noteSprites.get(key) ?? null;
  const canvas = artCanvas((w + 4) * NOTE_SCALE, (BEAT_NOTE_H + 4) * NOTE_SCALE);
  const c = canvas && (artContext(canvas) as CanvasRenderingContext2D | null);
  if (canvas && c) {
    c.scale(NOTE_SCALE, NOTE_SCALE);
    c.translate(2, 2);
    paintNote(c, colour, w);
  }
  noteSprites.set(key, canvas && c ? canvas : null);
  return canvas && c ? canvas : null;
}

/**
 * Polish G: the static stage, painted once per device scale: each lane's tint
 * deepening towards the hit line, double neon rails, a retro floor grid, the
 * darker strip below the hit line and a target pad outline per lane where the
 * notes land. Flat paint only.
 * Polish A1 (display only): a purple synthwave sky with a magenta glow on the hit line's horizon, each
 * lane's tint brighter towards the bottom, glowing inner dividers and a soft tap zone per lane under
 * the line; the world's very edges stay as dark as before, where the screen fill takes over.
 */
function paintStage(c: CanvasRenderingContext2D, BEAT_WORLD_H: number, BEAT_LANES = 4): void {
  const BEAT_HIT_LINE_Y = beatHitLineY({ worldH: BEAT_WORLD_H });
  const laneW = BEAT_WORLD_W / BEAT_LANES;
  const h = BEAT_WORLD_H - BEAT_HUD_H;
  c.fillStyle = "#0B0A10";
  c.fillRect(0, 0, BEAT_WORLD_W, BEAT_WORLD_H);
  // The synthwave sky: deep purple at the top, warming to violet at the hit line, dark again below.
  c.fillStyle = linear(c, 0, BEAT_HUD_H, 0, BEAT_WORLD_H, [
    [0, "#0D0619"],
    [Math.max(0.05, (BEAT_HIT_LINE_Y - BEAT_HUD_H) / h - 0.25), "#1A0A33"],
    [(BEAT_HIT_LINE_Y - BEAT_HUD_H) / h, "#2A0E4A"],
    [Math.min(0.97, (BEAT_HIT_LINE_Y - BEAT_HUD_H) / h + 0.06), "#160A26"],
    [1, "#0D0A14"],
  ]);
  c.fillRect(0, BEAT_HUD_H, BEAT_WORLD_W, h);
  blob(c, BEAT_WORLD_W / 2, BEAT_HIT_LINE_Y, BEAT_WORLD_W * 0.62, "#C23CFF", 0.22, 0.42);
  blob(c, BEAT_WORLD_W / 2, BEAT_HIT_LINE_Y, BEAT_WORLD_W * 0.3, "#FF5FD0", 0.14, 0.35);
  // Darker towards the world's sides, so its edges meet the screen fill as before.
  for (const [x, x0, x1] of [[0, 0, 40], [BEAT_WORLD_W - 40, BEAT_WORLD_W, BEAT_WORLD_W - 40]] as const) {
    c.fillStyle = linear(c, x0, 0, x1, 0, [[0, "rgba(11,10,16,0.75)"], [1, "rgba(11,10,16,0)"]]);
    c.fillRect(x, BEAT_HUD_H, 40, h);
  }
  for (let lane = 0; lane < BEAT_LANES; lane++) {
    const x = lane * laneW;
    const colour = NEON[lane]!;
    const tint = c.createLinearGradient(0, BEAT_HUD_H, 0, BEAT_HIT_LINE_Y);
    // The polish plan (20 Nov 2026): brighter lanes, about a half again.
    tint.addColorStop(0, `${colour}0A`);
    tint.addColorStop(0.6, `${colour}22`);
    tint.addColorStop(1, `${colour}58`);
    c.fillStyle = tint;
    c.fillRect(x, BEAT_HUD_H, laneW, BEAT_HIT_LINE_Y - BEAT_HUD_H);
    // The lane's own glow, rising from the hit line.
    c.fillStyle = linear(c, 0, BEAT_HIT_LINE_Y, 0, BEAT_HIT_LINE_Y - 90, [[0, `${colour}4C`], [1, `${colour}00`]]);
    c.fillRect(x + 4, BEAT_HIT_LINE_Y - 90, laneW - 8, 90);
    c.fillStyle = `${colour}10`;
    c.fillRect(x, BEAT_HIT_LINE_Y, laneW, BEAT_WORLD_H - BEAT_HIT_LINE_Y);
    // Inner dividers glow softly (the world's outer edges stay plain).
    if (lane > 0) {
      c.fillStyle = linear(c, x - 8, 0, x + 8, 0, [[0, `${NEON[lane - 1]!}00`], [0.5, `${NEON[lane - 1]!}2A`], [0.5, `${colour}2A`], [1, `${colour}00`]]);
      c.fillRect(x - 8, BEAT_HUD_H, 16, h);
    }
    // The Retro overhaul (15 Nov 2026, concept A): one crisp 1 px rail a lane edge, in its colour (were two rails and
    // two hairlines); the lane's round button on the hit line marks where its notes land (drawn live, drawLaneButton).
    c.fillStyle = `${colour}C0`;
    c.fillRect(Math.round(x + 1), BEAT_HUD_H, 1, h);
    c.fillRect(Math.round(x + laneW - 2), BEAT_HUD_H, 1, h);
  }
  // Retro floor grid: rows closing up towards the top of the lanes.
  c.fillStyle = "rgba(200,140,255,0.08)";
  for (let k = 1; k < 18; k++) {
    const y = Math.round(BEAT_HIT_LINE_Y - (BEAT_HIT_LINE_Y - BEAT_HUD_H) * (1 - Math.pow(1 - k / 18, 1.7)));
    c.fillRect(0, y, BEAT_WORLD_W, 1);
  }
  c.fillStyle = "rgba(0,0,0,0.35)";
  c.fillRect(0, BEAT_HIT_LINE_Y + 2, BEAT_WORLD_W, BEAT_WORLD_H - BEAT_HIT_LINE_Y - 2);
  // Under the line, a dark glass floor with each lane's colour reflected faintly just below its button.
  for (let lane = 0; lane < BEAT_LANES; lane++) {
    const colour = NEON[lane]!;
    c.fillStyle = linear(c, 0, BEAT_HIT_LINE_Y + 2, 0, BEAT_HIT_LINE_Y + 70, [[0, `${colour}26`], [1, `${colour}00`]]);
    c.fillRect(Math.round(lane * laneW + 8), BEAT_HIT_LINE_Y + 2, Math.round(laneW - 16), 68);
  }
}

const stages = new WeakMap<CanvasRenderingContext2D, { key: string; layer: ArtCanvas | null }>();
/** The lanes the stage is drawn with on this tick (the lanes ahead on beatRev 9+, four before). */
export function beatStageLanes(state: BeatState): number {
  // beatRev 16's lanes turn on the tick a tap reads them.
  return state.exp ? beatLanesAt(state, state.tick + (state.song ? 1 : BEAT_V9_BREAK)) : BEAT_LANES;
}

/**
 * The play screen round the stage (stage 12 N1, 5 Dec 2026; display only): Tempo's own stage (its synthwave sky, lanes,
 * rails, floor grid and glass floor) continued past the board, reflected at its edges so there is no seam, at the lanes
 * the stage shows (the stage's sceneKey): repainted only when the lane count changes.
 */
export function beatScene(H: number, lanes: number): (ctx: CanvasRenderingContext2D, view: ArenaSceneView) => void {
  return worldContinuedScene(`beat-stage:${H}:${lanes}`, (c) => paintStage(c, H, lanes));
}

function drawStage(ctx: CanvasRenderingContext2D, BEAT_WORLD_H: number, lanes = BEAT_LANES): void {
  const t = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  const sx = Math.min(3, Math.max(1, t ? Math.abs(t.a) : 1));
  const sy = Math.min(3, Math.max(1, t ? Math.abs(t.d) : 1));
  const key = `${sx.toFixed(3)}x${sy.toFixed(3)}:${BEAT_WORLD_H}:${lanes}`;
  let cached = stages.get(ctx);
  if (!cached || cached.key !== key) {
    const layer = artCanvas(Math.ceil(BEAT_WORLD_W * sx), Math.ceil(BEAT_WORLD_H * sy));
    const c = layer && (artContext(layer) as CanvasRenderingContext2D | null);
    if (layer && c) {
      c.scale(sx, sy);
      paintStage(c, BEAT_WORLD_H, lanes);
    }
    stages.set(ctx, (cached = { key, layer: layer && c ? layer : null }));
  }
  if (cached.layer) ctx.drawImage(cached.layer as CanvasImageSource, 0, 0, BEAT_WORLD_W, BEAT_WORLD_H);
  else paintStage(ctx, BEAT_WORLD_H, lanes);
}

export const beatArtGame: ArcadeGame<BeatState, ArcadeInputEvent | null> = { ...beatGame, draw };

/* ================= beatRev 9 features (display only) ================= */

const FEVER_PINK = "#FF4FD8";

/** The double taps' first notes, once per chart. */
const firstSets = new WeakMap<object, Set<number>>();
function firstsOf(chart: BeatState["chart"]): Set<number> {
  let set = firstSets.get(chart);
  if (!set) {
    set = new Set((chart.pairs ?? []).filter((p) => p >= 0));
    firstSets.set(chart, set);
  }
  return set;
}

/**
 * A golden note: the note's exact rect in gold with a white-hot core and two sparkle pixels at its ends
 * (still under reduced motion).
 */
function drawGolden(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, tick: number): void {
  // White-hot body in a gold frame with a pixel star in the middle, so it never reads as the gold lane's note.
  drawBar(ctx, x, y, w, "#FFF2B0", retroBloom());
  pixelRect(ctx, x, y, w, 2, GOLD);
  pixelRect(ctx, x, y + BEAT_NOTE_H - 2, w, 2, GOLD);
  pixelRect(ctx, x, y, 2, BEAT_NOTE_H, GOLD);
  pixelRect(ctx, x + w - 2, y, 2, BEAT_NOTE_H, GOLD);
  const cx = Math.round(x + w / 2), cy = Math.round(y + BEAT_NOTE_H / 2);
  pixelRect(ctx, cx - 1, cy - 6, 2, 12, "#C98A00");
  pixelRect(ctx, cx - 6, cy - 1, 12, 2, "#C98A00");
  pixelRect(ctx, cx - 3, cy - 3, 6, 6, "#C98A00");
  const twinkle = reducedMotion() ? 1 : 0.5 + 0.5 * Math.sin(tick / 5);
  ctx.globalAlpha = twinkle;
  pixelRect(ctx, x - 1, y - 3, 3, 3, RETRO_WHITE);
  pixelRect(ctx, x + w - 2, y + BEAT_NOTE_H, 3, 3, RETRO_WHITE);
  ctx.globalAlpha = 1;
}

/** Fever: the lanes wash gold and pink, pulsing on the beat (still under reduced motion), fading out in its last second. */
function drawFever(ctx: CanvasRenderingContext2D, state: BeatState, worldH: number, hitY: number): void {
  const fever = state.fever ?? 0;
  if (fever <= 0) return;
  const fade = Math.min(1, fever / 60, (BEAT_FEVER_TICKS - fever) / 10);
  const beat = reducedMotion() ? 0.5 : 0.5 + 0.5 * Math.cos(((state.tick % 30) / 30) * Math.PI * 2);
  ctx.globalAlpha = fade * (0.16 + 0.1 * beat);
  ctx.fillStyle = linear(ctx, 0, BEAT_HUD_H, 0, hitY, [[0, `${FEVER_PINK}00`], [0.6, `${FEVER_PINK}88`], [1, GOLD]]);
  ctx.fillRect(0, BEAT_HUD_H, BEAT_WORLD_W, hitY - BEAT_HUD_H);
  ctx.globalAlpha = 1;
  glow(ctx, GOLD, BEAT_WORLD_W / 2, hitY, BEAT_WORLD_W * 0.6, 40, 0.5 * fade);
  void worldH;
}

type V9Memo = { tick: number; gold: number; fevers: number; doubles: number; at: number; text: string; colour: string };
const v9Memos = new WeakMap<CanvasRenderingContext2D, V9Memo>();

/**
 * The fever meter in the HUD strip (right of COMBO): a pixel bar filling with Perfects and Goods; full,
 * it flashes "TAP FEVER!" (the strip is where the tap goes); during fever it reads "FEVER x2" and drains.
 * Under it, one feature moment at a time ("GOLD +1", "DOUBLE!", "FEVER!") floats up for half a second.
 */
function drawMeter(ctx: CanvasRenderingContext2D, state: BeatState): void {
  // 3 Nov 2026 (Joe's audit, display only): the bar is the HUD strip's whole second row, a bright pink frame
  // round a dark well, filling cyan → gold, pink while fever drains, glowing once full; the label sits inside.
  // The Retro overhaul (15 Nov 2026): 20 px tall (was 15), so its label reads at the 11 px floor; still inside the HUD strip.
  const x = 12, y = 22, w = BEAT_WORLD_W - 24, h = 20;
  const fever = state.fever ?? 0;
  const full = (state.meter ?? 0) >= BEAT_FEVER_FULL;
  const share = fever > 0 ? fever / BEAT_FEVER_TICKS : (state.meter ?? 0) / BEAT_FEVER_FULL;
  const blink = reducedMotion() || Math.floor(state.tick / 15) % 2 === 0;
  pixelRect(ctx, x, y, w, h, "#2A0A26");
  const fillW = Math.round((w - 4) * Math.min(1, share));
  if (fillW > 0) {
    ctx.fillStyle = fever > 0 ? FEVER_PINK : linear(ctx, x, 0, x + w, 0, [[0, NEON[0]!], [1, GOLD]]);
    ctx.fillRect(x + 2, y + 2, fillW, h - 4);
    pixelRect(ctx, x + 2, y + 2, fillW, 2, "rgba(255,255,255,0.45)");
  }
  const frame = fever > 0 || full ? (blink ? GOLD : FEVER_PINK) : FEVER_PINK;
  pixelRect(ctx, x, y, w, 2, frame, full || fever > 0 ? retroBloom() : 0);
  pixelRect(ctx, x, y + h - 2, w, 2, frame);
  pixelRect(ctx, x, y, 2, h, frame);
  pixelRect(ctx, x + w - 2, y, 2, h, frame);
  const label = fever > 0 ? (state.std ? "FEVER!" : "FEVER x2") : full ? "TAP FEVER!" : "FEVER";
  // A dark outline under the label keeps it legible over the fill (white on pink or gold).
  const labelColour = full && !fever && !blink ? "#000000" : RETRO_WHITE;
  if (labelColour === RETRO_WHITE) for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1]] as const) retroText(ctx, label, x + w / 2 + dx, y + 5 + dy, RETRO_HUD_MIN_PX, "#1A0614", "center");
  retroText(ctx, label, x + w / 2, y + 5, RETRO_HUD_MIN_PX, labelColour, "center");
  let memo = v9Memos.get(ctx);
  const now = { tick: state.tick, gold: state.goldsHit ?? 0, fevers: state.fevers ?? 0, doubles: state.doublesDone ?? 0 };
  if (!memo || state.tick < memo.tick) memo = { ...now, at: -99, text: "", colour: GOLD };
  if (now.fevers > memo.fevers) Object.assign(memo, { at: state.tick, text: "FEVER!", colour: FEVER_PINK });
  else if (now.gold > memo.gold) Object.assign(memo, { at: state.tick, text: "GOLD +1", colour: GOLD });
  else if (now.doubles > memo.doubles) Object.assign(memo, { at: state.tick, text: "DOUBLE!", colour: RETRO_WHITE });
  Object.assign(memo, now);
  v9Memos.set(ctx, memo);
  const age = state.tick - memo.at;
  if (age >= 0 && age < 30) {
    ctx.globalAlpha = 1 - age / 30;
    retroText(ctx, memo.text, BEAT_WORLD_W / 2, BEAT_HUD_H + 14 - (reducedMotion() ? 0 : Math.floor(age / 3)), 12, memo.colour, "center");
    ctx.globalAlpha = 1;
  }
  // The fifth lane's banner in the break before it (never on a beatRev 13 level, whose lanes stay the same all song).
  const toFive = BEAT_V9_FIVE_FROM - state.tick;
  if (!state.lv?.lanes && toFive > 0 && toFive <= BEAT_V9_BREAK + 30) retroText(ctx, "5 LANES!", BEAT_WORLD_W / 2, BEAT_HUD_H + 60, 16, NEON[4]!, "center");
}

/**
 * A lane's button on the hit line (the Retro overhaul, 15 Nov 2026, concept A, kept retro): a round button in 2 px
 * blocks, dark glass in a ring of the lane's colour with a crisp highlight on its upper curve; struck (`lit` 1 → 0) it
 * fills with the lane's colour and a white-hot centre, a short ring of rays round it; held, it stays half lit. Display
 * only: taps are taken by lane, so the button marks the lane's spot and never changes what a tap does.
 */
function drawLaneButton(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, colour: string, lit: number, held: boolean): void {
  const fill = held ? Math.max(lit, 0.5) : lit;
  if (!arcadeReducedEffects()) glow(ctx, colour, cx, cy, r * 2.2, r * 1.2, 0.35 + 0.45 * fill);
  const face = retroMix("#0E0A18", colour, 0.18 + 0.7 * fill);
  const core = retroMix(colour, "#FFFFFF", 0.65);
  pixelShape(ctx, cx, cy, r, 2, (dx, dy) => {
    const d2 = dx * dx + dy * dy;
    if (d2 > r * r) return null;
    if (d2 > (r - 3) * (r - 3)) return colour;
    // The highlight on the upper curve of the glass.
    if (dy < -r * 0.35 && dx > -r * 0.6 && dx < r * 0.1 && d2 > (r * 0.45) ** 2) return "rgba(255,255,255,0.55)";
    if (fill > 0.35 && d2 < (r * 0.35) ** 2) return core;
    return face;
  });
  if (lit > 0 && !reducedMotion()) {
    ctx.save();
    ctx.globalAlpha = lit;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const d = r + 3 + (1 - lit) * 8;
      pixelRect(ctx, cx + Math.cos(a) * d - 1, cy + Math.sin(a) * d - 1, 2, i % 2 ? 2 : 4, i % 3 === 0 ? RETRO_WHITE : colour);
    }
    ctx.restore();
  }
}

/**
 * Tempo's in-world moments (the Retro overhaul, stage 2; display only, read from the state): a missed note drops a grey
 * block out of its lane, a held note crackles small sparks at its button for as long as it is held, and a Good throws a
 * smaller spark burst than a Perfect's (which keeps its own rays above).
 */
function beatEffects(ctx: CanvasRenderingContext2D, state: BeatState, laneX: (lane: number) => number, laneW: number, hitY: number, lanes: number): void {
  const fx = retroFx(ctx, "beat", state.tick);
  const lane = Math.max(0, state.lastLane);
  fx.rise("miss", state.misses, () => ({ x: laneX(lane), y: hitY, n: lane }));
  fx.each("miss", 26, (e, age) => fxShards(fx, ctx, e.x, e.y, age, "#6B7080", { n: 6, r: 4, seed: e.tick, size: 4 }));
  fx.rise("good", state.good, () => ({ x: laneX(lane), y: hitY, n: lane }));
  // A swipe struck: an arrow streak along the hit line in the swipe's direction.
  fx.rise("swipe", state.swipesHit ?? 0, () => {
    const swipes = state.chart.swipes ?? [];
    let dir = 0;
    for (let i = state.chart.ticks.length - 1; i >= 0; i--) {
      if (swipes[i] && state.chart.ticks[i]! <= state.tick + 12) { dir = swipes[i]!; break; }
    }
    return dir ? { x: laneX(lane), y: hitY, n: dir } : null;
  });
  fx.each("swipe", 14, (e, age) => fxStreak(fx, ctx, e.x - e.n * laneW * 0.6, e.y, e.x + e.n * laneW * 0.6, e.y, age, "#FFFFFF", 3));
  fx.each("good", 12, (e, age) => fxSparks(fx, ctx, e.x, e.y, age, NEON[e.n % NEON.length]!, { n: 5, spread: Math.min(14, laneW * 0.2), seed: e.tick, up: true }));
  if (fx.still) return;
  for (let l = 0; l < lanes; l++) {
    const held = state.holding[l];
    if (held === undefined || held < 0) continue;
    const phase = state.tick % 8;
    fxSparks(fx, ctx, laneX(l), hitY, phase / 8, "#FFFFFF", { n: 3, spread: 9, seed: Math.floor(state.tick / 8) * 7 + l, size: 2, up: true });
  }
}
