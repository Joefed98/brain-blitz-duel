/**
 * Tempo's note highway on beatRev 15 (the Retro redesign, 18 Dec 2026; Joe's gallery #711, signed 14 Dec 2026; display
 * only, never read by the sim). The lanes run away from the player down a lit highway (beatHighway.ts's camera, fitted to
 * the arena's box, so it fills the screen to the controls, edge to edge, and the hit line spans it exactly): glowing
 * note bars fall to the line, a row of ring keys sits under it in the columns a tap reads, the COMBO and BONUS chips sit
 * over the far end (the strip a tap reads as fever), the fever meter is a thin bar down the right edge, and the
 * PERFECT STREAK count is the line under the keys. In fever the whole highway turns gold.
 *
 * `drawBeatHighway` draws all of it on a 2D canvas in the box's CSS px (the fallback and every 2D context);
 * `drawBeatHighwayOverlay` draws only the keys, words, HUD and finishes over the 3D view (lib/three/games/beat3d.ts),
 * which draws the highway and its notes through the same camera.
 *
 * The finishes (in the world, then RUN BANKED): a run with no miss ends on a gold chord across every lane, every key
 * flaring (PERFECT ×n); any other run ends with the highway winding down, its colour draining and the pitch line sinking.
 */
import type { CanvasSize } from "./engine";
import { reducedMotion } from "./art.renderer";
import { RETRO_RED, RETRO_WHITE, retroNeon, retroText, withRetroTextFloor } from "./retro.renderer";
import { bank, chips, finishProgress } from "./retroRound.renderer";
import {
  BEAT_FEVER_FULL,
  BEAT_FEVER_TICKS,
  BEAT_JUDGE_MISS,
  BEAT_JUDGE_NONE,
  BEAT_JUDGE_PENDING,
  BEAT_JUDGE_PERFECT,
  BEAT_JUDGE_TEXT,
  BEAT_LANE_COLOURS,
  BEAT_LANES,
  BEAT_NOTE_H,
  BEAT_RUN_TICKS,
  BEAT_V9_BREAK,
  BEAT_V9_RUN_TICKS,
  BEAT_WORLD_W,
  beatFallOf,
  beatLanesAt,
  beatStdBonus,
  beatWindows,
  beatWorldH,
  type BeatState,
} from "./beat";
import { SONG_BLUE, SONG_GOLD, SONG_LET_GO, SONG_OPEN, SONG_TRACKS, beatSongPoints, songChart, songForkAt, songLanes, songSide, type SongNotes } from "./beatSong";
import { SONG_ADVANCED, SONG_FEVER, SONG_STANDARD } from "./beatSongTuning";
import { BEAT_KEYS_H, beatHighwayCam } from "./beatHighway";
import { courtAt, type RallyCourtCam } from "./rallyCourt";

type Ctx = CanvasRenderingContext2D;

/** The lane colours (Tempo's own four, the fifth lane's pink, Expert's sixth lane's orange). */
export const BH_LANES = [...BEAT_LANE_COLOURS, "#FF6FAE", "#FF9A3C"].map(retroNeon);
export const BH_GOLD = "#FFD45A";
export const BH_GOLD_SOFT = "#FFF1B8";
const BH_BG_TOP = "#14082A";
const BH_BG_BOTTOM = "#07040F";
const BH_FEVER_TOP = "#3A2A08";
const BH_FEVER_BOTTOM = "#120C02";

/** The run's end: `won` when it ended with no miss (FULL COMBO), else the song wound down on a run with misses. */
export function beatHighwayEnd(state: BeatState): { ended: boolean; won: boolean } {
  const ended = state.tick >= (state.exp ? BEAT_V9_RUN_TICKS : BEAT_RUN_TICKS);
  return { ended, won: ended && state.misses === 0 && state.chart.ticks.length > 0 };
}

/** The lanes the highway shows: the next section's (the stage switches in the break before it, as before). */
export function beatHighwayLanes(state: BeatState): number {
  // beatRev 16 has no quiet second before its change: the lanes turn on the tick a tap reads them.
  if (state.song) return songLanes(state.song, state.tick + 1);
  return state.exp ? beatLanesAt(state, state.tick + BEAT_V9_BREAK) : BEAT_LANES;
}

export function beatCamFor(state: BeatState, size: CanvasSize): RallyCourtCam {
  return beatHighwayCam(beatWorldH(state), size.width, size.height);
}

/** Whether fever is on (the gold highway). */
export function beatHighwayGold(state: BeatState): boolean {
  return (state.fever ?? 0) > 0;
}

/** A note's depth (world y) `remaining` ticks before its line: the old renderer's linear fall. */
export function beatNoteDepth(state: BeatState, cam: RallyCourtCam, remaining: number): number {
  const fall = beatFallOf(state);
  return cam.yF + ((cam.yN - cam.yF) * (fall - remaining)) / fall;
}

/** The notes on screen: lane, lanes of its section, depth of its head and tail, kind. */
export interface HighwayNote {
  index: number;
  lane: number;
  lanes: number;
  head: number;
  tail: number;
  held: boolean;
  gold: boolean;
  swipe: number;
  pair: boolean;
}

export function beatHighwayNotes(state: BeatState, cam: RallyCourtCam): HighwayNote[] {
  const out: HighwayNote[] = [];
  const fall = beatFallOf(state);
  const ok = beatWindows(state).ok;
  for (let index = 0; index < state.chart.ticks.length; index++) {
    const lane = state.chart.lanes[index]!;
    const hold = state.chart.holds[index]!;
    const held = state.holding[lane] === index;
    if (state.judged[index] !== BEAT_JUDGE_NONE && !held) continue;
    const remaining = state.chart.ticks[index]! - state.tick;
    if (remaining > fall || remaining + hold < -ok) continue;
    const lanes = state.exp ? beatLanesAt(state, state.chart.ticks[index]!) : BEAT_LANES;
    const head = held ? cam.yN : beatNoteDepth(state, cam, remaining);
    const tail = hold > 0 ? beatNoteDepth(state, cam, Math.min(fall, remaining + hold)) : head;
    out.push({ index, lane, lanes, head: Math.min(cam.yN + 14, head), tail, held, gold: Boolean(state.chart.golds?.[index]), swipe: state.chart.swipes?.[index] ?? 0, pair: (state.chart.pairs?.[index] ?? -1) >= 0 });
  }
  return out;
}

function quad(ctx: Ctx, cam: RallyCourtCam, x0: number, x1: number, y0: number, y1: number): void {
  const a = courtAt(cam, x0, y0);
  const b = courtAt(cam, x1, y0);
  const c = courtAt(cam, x1, y1);
  const d = courtAt(cam, x0, y1);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(c.x, c.y);
  ctx.lineTo(d.x, d.y);
  ctx.closePath();
}

/** The spotlights from the top edge down to the highway's far end (four soft beams, gold when lit). */
function drawBeams(ctx: Ctx, state: BeatState, cam: RallyCourtCam, size: CanvasSize): void {
  const bw = size.width;
  const { ended, won } = beatHighwayEnd(state);
  const lit = beatHighwayGold(state) || (ended && won);
  const far = courtAt(cam, 0, cam.yF);
  for (let i = 0; i < 4; i++) {
    const x = bw * (0.15 + i * 0.235);
    ctx.fillStyle = lit ? "rgba(255,212,90,0.16)" : i % 2 ? "rgba(226,59,208,0.16)" : "rgba(80,140,255,0.16)";
    ctx.beginPath();
    ctx.moveTo(x - 6, 0);
    ctx.lineTo(x + 6, 0);
    ctx.lineTo(x + 22, far.y);
    ctx.lineTo(x - 22, far.y);
    ctx.closePath();
    ctx.fill();
  }
}

/** The world: backdrop, spotlights, side bulbs, the highway and its lanes, the notes, the hit line. */
function drawWorld(ctx: Ctx, state: BeatState, cam: RallyCourtCam, size: CanvasSize): void {
  const { width: bw, height: bh } = size;
  const lanes = beatHighwayLanes(state);
  const gold = beatHighwayGold(state);
  const { ended, won } = beatHighwayEnd(state);
  const k = ended ? finishProgress(ctx, "beat-hw", state.tick, true) ?? 1 : 0;
  const lit = gold || (ended && won);
  const bg = ctx.createLinearGradient(0, 0, 0, bh);
  bg.addColorStop(0, lit ? BH_FEVER_TOP : BH_BG_TOP);
  bg.addColorStop(1, lit ? BH_FEVER_BOTTOM : BH_BG_BOTTOM);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, bw, bh);

  drawBeams(ctx, state, cam, size);
  for (let i = 0; i < 14; i++) {
    const y = cam.yF + ((cam.yN - cam.yF) * i) / 13;
    const l = courtAt(cam, 0, y);
    const r = courtAt(cam, cam.W, y);
    const on = reducedMotion() || (Math.floor(state.tick / 15) + i) % 3 !== 0;
    ctx.fillStyle = lit ? (on ? BH_GOLD : "#7A5A1A") : on ? "#7C6BD6" : "#3A2F6A";
    ctx.fillRect(Math.max(2, l.x / 2 - 1), l.y - 1, 3, 3);
    ctx.fillRect(Math.min(bw - 5, r.x + (bw - r.x) / 2 - 1), r.y - 1, 3, 3);
  }

  // The highway: each lane a strip in its own colour (gold in fever), scanlines over it.
  const laneW = BEAT_WORLD_W / lanes;
  for (let lane = 0; lane < lanes; lane++) {
    const colour = lit ? BH_GOLD : BH_LANES[lane % BH_LANES.length]!;
    const fade = ended && !won ? 1 - 0.6 * k : 1;
    quad(ctx, cam, lane * laneW, (lane + 1) * laneW, cam.yF, cam.yN);
    const g = ctx.createLinearGradient(0, courtAt(cam, 0, cam.yF).y, 0, courtAt(cam, 0, cam.yN).y);
    g.addColorStop(0, `${colour}${lit ? "30" : "14"}`);
    g.addColorStop(1, `${colour}${lit ? "48" : "30"}`);
    ctx.globalAlpha = fade;
    ctx.fillStyle = "#0A0618";
    ctx.fill();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = "rgba(0,0,0,0.16)";
  const top = courtAt(cam, 0, cam.yF).y;
  const near = courtAt(cam, 0, cam.yN).y;
  for (let y = Math.ceil(top); y < near; y += 4) ctx.fillRect(0, y, bw, 1);
  // Lane lines (the edges in the outer lanes' colours, the dividers in each lane's own).
  for (let i = 0; i <= lanes; i++) {
    const a = courtAt(cam, i * laneW, cam.yF);
    const b = courtAt(cam, i * laneW, cam.yN);
    ctx.strokeStyle = lit ? BH_GOLD : BH_LANES[Math.min(i, lanes - 1) % BH_LANES.length]!;
    ctx.globalAlpha = ended && !won ? 0.5 : 0.85;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // The notes: glowing bars (gold in fever), hold beams to their tails, swipe arrows, double pips.
  if (!ended) for (const n of beatHighwayNotes(state, cam)) drawNote(ctx, cam, n, lit);

  // The hit line.
  const l = courtAt(cam, 0, cam.yN);
  const r = courtAt(cam, cam.W, cam.yN);
  ctx.fillStyle = lit ? BH_GOLD_SOFT : "rgba(244,255,248,0.8)";
  ctx.fillRect(l.x, l.y - 1.5, r.x - l.x, 3);

  drawFinish(ctx, state, cam, size);
}

/** The finishes in the world: the gold chord across every lane rising to the line; the wind-down's sinking pitch line. */
function drawFinish(ctx: Ctx, state: BeatState, cam: RallyCourtCam, size: CanvasSize): void {
  const { ended, won } = beatHighwayEnd(state);
  if (!ended) return;
  const bw = size.width;
  const k = finishProgress(ctx, "beat-hw", state.tick, true) ?? 1;
  if (ended && won) {
    const y = cam.yN - (cam.yN - cam.yF) * 0.3 * (1 - Math.min(1, k));
    const a = courtAt(cam, 0, y);
    const b = courtAt(cam, cam.W, y);
    ctx.save();
    ctx.shadowColor = BH_GOLD;
    ctx.shadowBlur = reducedMotion() ? 0 : 14;
    ctx.fillStyle = BH_GOLD_SOFT;
    ctx.fillRect(a.x, a.y - 2, b.x - a.x, 4);
    ctx.restore();
  } else if (ended) {
    // The mockup's line sits about two fifths down the screen: it sinks from a fifth of the highway to a third, above
    // the RUN BANKED panel.
    const y0 = cam.yF + (cam.yN - cam.yF) * (0.2 + 0.12 * Math.min(1, k));
    ctx.strokeStyle = "rgba(196,178,240,0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= bw; x += 6) {
      const wave = Math.sin((x / bw) * Math.PI * 3 + (reducedMotion() ? 0 : k * 6)) * 16 * (1 - 0.5 * Math.min(1, k));
      const yy = courtAt(cam, 0, y0).y + wave;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

function drawNote(ctx: Ctx, cam: RallyCourtCam, n: HighwayNote, lit: boolean): void {
  const laneW = BEAT_WORLD_W / n.lanes;
  const colour = n.gold || lit ? BH_GOLD : BH_LANES[n.lane % BH_LANES.length]!;
  const x0 = n.lane * laneW + 10;
  const x1 = (n.lane + 1) * laneW - 10;
  if (n.tail < n.head - 1) {
    // The hold beam, from the head (or the line, while held) up to its tail.
    const cx = n.lane * laneW + laneW / 2;
    quad(ctx, cam, cx - 9, cx + 9, n.tail, n.head);
    ctx.fillStyle = `${colour}${n.held ? "CC" : "88"}`;
    ctx.fill();
    quad(ctx, cam, x0 + 4, x1 - 4, n.tail - 3, n.tail + 3);
    ctx.fillStyle = colour;
    ctx.fill();
  }
  // The bar: its sim height in depth, lifted a little so it glows off the floor.
  quad(ctx, cam, x0, x1, n.head - BEAT_NOTE_H / 2, n.head + BEAT_NOTE_H / 2);
  ctx.save();
  ctx.shadowColor = colour;
  ctx.shadowBlur = reducedMotion() ? 0 : 12;
  ctx.fillStyle = n.gold ? BH_GOLD : lit ? BH_GOLD_SOFT : `${colour}`;
  ctx.fill();
  ctx.restore();
  quad(ctx, cam, x0 + 3, x1 - 3, n.head - BEAT_NOTE_H / 2 + 2, n.head - 1);
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.fill();
  const c = courtAt(cam, n.lane * laneW + laneW / 2, n.head);
  if (n.swipe) {
    // A swipe note's arrow, pointing the way to flick.
    const dir = n.swipe > 0 ? 1 : -1;
    ctx.fillStyle = "#14082A";
    ctx.beginPath();
    ctx.moveTo(c.x + dir * 10, c.y);
    ctx.lineTo(c.x - dir * 6, c.y - 6);
    ctx.lineTo(c.x - dir * 6, c.y + 6);
    ctx.closePath();
    ctx.fill();
  } else if (n.pair) {
    ctx.fillStyle = "#14082A";
    ctx.fillRect(c.x - 8, c.y - 2, 4, 4);
    ctx.fillRect(c.x + 4, c.y - 2, 4, 4);
  }
}

function ring(ctx: Ctx, x: number, y: number, r: number, colour: string, filled: boolean): void {
  ctx.lineWidth = Math.max(3, r * 0.28);
  ctx.strokeStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  if (filled) {
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(x, y, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
  }
}

function rays(ctx: Ctx, x: number, y: number, r: number, colour: string, k: number): void {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.5;
  ctx.globalAlpha = Math.max(0, 1 - k);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + (i / 6) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.lineTo(x + Math.cos(a) * (r + 10 + 8 * k), y + Math.sin(a) * (r + 10 + 8 * k));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** The keys, words, chips, meter, streak line and the finishes (over the 2D world or the 3D view). */
function drawOverlay(ctx: Ctx, state: BeatState, cam: RallyCourtCam, size: CanvasSize): void {
  const { width: bw, height: bh } = size;
  const lanes = beatHighwayLanes(state);
  const gold = beatHighwayGold(state);
  const { ended, won } = beatHighwayEnd(state);
  const k = ended ? finishProgress(ctx, "beat-over", state.tick, true) ?? 1 : 0;
  const lit = gold || (ended && won);
  const lineY = courtAt(cam, 0, cam.yN).y;
  const keysH = bh * BEAT_KEYS_H;
  const keyW = bw / lanes;

  // The ring keys under the line, one per lane, in the columns a tap reads; lit as their note is struck.
  for (let lane = 0; lane < lanes; lane++) {
    const colour = lit ? BH_GOLD : BH_LANES[lane % BH_LANES.length]!;
    const struck = !reducedMotion() && state.lastLane === lane && state.judgeAge < 12 && (state.lastJudge === BEAT_JUDGE_PERFECT || state.lastJudge === 2 || state.lastJudge === 3);
    const held = state.holding[lane] !== undefined && state.holding[lane]! >= 0;
    const on = struck || held || (ended && won);
    const x = lane * keyW + 5;
    const w = keyW - 10;
    const g = ctx.createLinearGradient(0, lineY + 4, 0, lineY + 4 + keysH);
    g.addColorStop(0, on ? `${colour}80` : `${colour}26`);
    g.addColorStop(1, "rgba(10,6,24,0.9)");
    ctx.fillStyle = g;
    ctx.fillRect(x, lineY + 4, w, keysH);
    ctx.fillStyle = colour;
    ctx.globalAlpha = ended && !won ? 0.45 : 0.85;
    ctx.fillRect(x, lineY + 4 + keysH - 2, w, 2);
    ctx.globalAlpha = 1;
    const r = Math.min(w * 0.28, keysH * 0.32);
    ctx.globalAlpha = ended && !won ? 0.5 : 1;
    ring(ctx, x + w / 2, lineY + 4 + keysH * 0.52, r, colour, on);
    ctx.globalAlpha = 1;
    if (struck && state.lastJudge === BEAT_JUDGE_PERFECT) rays(ctx, x + w / 2, lineY, 10, RETRO_WHITE, state.judgeAge / 12);
    if (ended && won && !reducedMotion()) {
      ctx.strokeStyle = BH_GOLD;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.9 * (1 - 0.5 * Math.min(1, k));
      ctx.beginPath();
      ctx.arc(x + w / 2, lineY, r + 14 + 10 * Math.min(1, k), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // The judgement word over the line, in its lane (PERFECT, GOOD, OK, MISS).
  if (!ended && state.lastJudge !== BEAT_JUDGE_NONE && state.lastJudge !== BEAT_JUDGE_PENDING && state.judgeAge < 24) {
    const x = Math.max(56, Math.min(bw - 56, (Math.max(0, state.lastLane) + 0.5) * keyW));
    ctx.globalAlpha = Math.max(0, 1 - state.judgeAge / 24);
    retroText(ctx, BEAT_JUDGE_TEXT[state.lastJudge] ?? "", x, lineY - 26 - Math.floor(state.judgeAge / 2), 15, state.lastJudge === BEAT_JUDGE_MISS ? RETRO_RED : RETRO_WHITE, "center", 3);
    ctx.globalAlpha = 1;
  }

  // The PERFECT STREAK line under the keys.
  const streak = state.streak ?? 0;
  const sy = lineY + 4 + keysH + (bh - (lineY + 4 + keysH)) / 2;
  retroText(ctx, "PERFECT STREAK", bw / 2 + 2, sy, 11, ended && !won ? "#5C5470" : "#E8C873", "right");
  retroText(ctx, String(ended && won ? state.maxStreak ?? 0 : streak), bw / 2 + 14, sy, 22, ended && !won ? "#5C5470" : lit || streak >= 10 ? BH_GOLD : RETRO_WHITE, "left", 2);

  // The fever meter: a thin bar down the right edge, filling up (gold), draining in fever.
  const fever = state.fever ?? 0;
  const [feverFull, feverTicks] = state.song ? [SONG_FEVER.full, SONG_FEVER.ticks] : [BEAT_FEVER_FULL, BEAT_FEVER_TICKS];
  const share = fever > 0 ? fever / feverTicks : (state.meter ?? 0) / feverFull;
  const top = courtAt(cam, cam.W, cam.yF).y + 40;
  const bottom = lineY - 40;
  ctx.fillStyle = "rgba(255,255,255,0.1)";
  ctx.fillRect(bw - 4, top, 3, bottom - top);
  ctx.fillStyle = fever > 0 ? "#FF6FAE" : BH_GOLD;
  const fill = (bottom - top) * Math.min(1, share);
  ctx.fillRect(bw - 4, bottom - fill, 3, fill);

  // The chips over the far end (the strip a tap reads as fever): COMBO left, BONUS right; TAP FEVER! between when full.
  if (state.song) {
    chips(ctx, bw, [["COMBO", state.combo, "#68F6FF"]], [["CHOICES", `+${beatSongPoints(state).choices}`, BH_GOLD]]);
    if (!ended) drawChoice(ctx, state, size, lineY, keysH);
  } else chips(ctx, bw, [["COMBO", state.combo, "#68F6FF"]], [["BONUS", fever > 0 ? "×2" : `+${state.std ? beatStdBonus(state) : 0}`, BH_GOLD]]);
  if (!state.song && !ended && fever === 0 && (state.meter ?? 0) >= BEAT_FEVER_FULL && (reducedMotion() || Math.floor(state.tick / 15) % 2 === 0)) {
    retroText(ctx, "TAP FEVER!", bw / 2, 19, 12, BH_GOLD, "center", 2);
  }

  if (ended && won) retroText(ctx, `PERFECT ×${lanes}`, bw / 2, lineY - 46, 16, BH_GOLD, "center", 3);
  if (ended && !won) {
    ctx.fillStyle = "rgba(4,2,12,0.35)";
    ctx.globalAlpha = Math.min(1, k);
    ctx.fillRect(0, 0, bw, bh);
    ctx.globalAlpha = 1;
  }
  const notes = state.chart.ticks.length;
  bank(ctx, ctx, "beat", state.tick, ended, bw, bh, won ? "FULL COMBO" : "", [
    { label: "NOTES", value: state.perfect + state.good + state.ok, suffix: `/${notes}` },
    { label: "PERFECT", value: state.perfect },
    { label: "BEST STREAK", value: state.maxStreak ?? 0 },
  ], BH_GOLD);
}

/** Standard's blue and Advanced's gold (beatRev 16). */
const CHOICE_BLUE = "#5AA9FF";

/** A branch in small: its lanes across, its bars from the bottom up. */
function drawPreview(ctx: Ctx, notes: SongNotes, lanes: number, from: number, to: number, x: number, y: number, w: number, h: number, colour: string): void {
  const laneW = w / lanes;
  ctx.fillStyle = "rgba(255,255,255,0.07)";
  for (let l = 0; l < lanes; l += 2) ctx.fillRect(x + l * laneW, y, laneW, h);
  ctx.fillStyle = colour;
  notes.ticks.forEach((tick, i) => {
    const at = y + h - 2 - ((tick - from) / (to - from)) * (h - 3);
    const tail = ((notes.holds[i] ?? 0) / (to - from)) * (h - 3);
    ctx.fillRect(x + notes.lanes[i]! * laneW + 1, at - tail, Math.max(2, laneW - 2), 2 + tail);
  });
}

/**
 * beatRev 16's choice, drawn plainly: before it opens and until it closes, two cards at the far end (Standard in blue on
 * the left, Advanced in gold on the right, each with its branch in small and the most it pays), and under them the lanes
 * each side takes, marked at the line; lit while a tap counts, with the time left. Then the one taken, until it begins.
 */
function drawChoice(ctx: Ctx, state: BeatState, size: CanvasSize, lineY: number, keysH: number): void {
  const song = state.song!;
  const { width: bw, height: bh } = size;
  const at = songForkAt(song, state.tick + 1);
  // A section's name as it begins (and the lanes, where they change).
  const track = SONG_TRACKS[song.track]!;
  const section = [...track.sections].reverse().find((s) => state.tick >= s.from);
  if (section && state.tick - section.from < 70 && !at) {
    const changed = songLanes(song, section.from + 1) !== songLanes(song, Math.max(0, section.from - 60));
    retroText(ctx, (section.from === 0 ? track.name : section.name).toUpperCase(), bw / 2, bh * 0.2, 15, RETRO_WHITE, "center", 3);
    if (changed) retroText(ctx, `${songLanes(song, section.from + 1)} LANES`, bw / 2, bh * 0.2 + 22, 13, BH_GOLD, "center", 3);
  }
  if (!at) return;
  const pick = song.picks[at.index]!;
  if (pick !== SONG_OPEN) {
    const gold = pick === SONG_GOLD;
    retroText(ctx, pick === SONG_LET_GO ? "NO CHOICE: STANDARD" : gold ? "ADVANCED" : "STANDARD", bw / 2, bh * 0.2, 14, pick === SONG_LET_GO ? RETRO_RED : gold ? BH_GOLD : CHOICE_BLUE, "center", 3);
    return;
  }
  const chart = songChart(song.track, song.level, song.rev);
  const lanes = songLanes(song, at.fork.from);
  const now = songLanes(song, state.tick + 1);
  const top = Math.max(42, bh * 0.075);
  const h = bh * 0.2;
  const gap = 6;
  const w = (bw - gap * 3) / 2;
  const left = Math.max(0, Math.min(1, (at.fork.close - state.tick) / (at.fork.close - at.fork.open)));
  for (const side of [SONG_BLUE, SONG_GOLD] as const) {
    const gold = side === SONG_GOLD;
    const colour = gold ? BH_GOLD : CHOICE_BLUE;
    const x = gold ? gap * 2 + w : gap;
    ctx.fillStyle = "rgba(8,5,20,0.92)";
    ctx.fillRect(x, top, w, h);
    ctx.strokeStyle = colour;
    ctx.lineWidth = at.open ? 3 : 1.5;
    ctx.strokeRect(x + 1, top + 1, w - 2, h - 2);
    retroText(ctx, gold ? "ADVANCED" : "STANDARD", x + w / 2, top + 8, 12, colour, "center");
    retroText(ctx, `UP TO ${gold ? SONG_ADVANCED : SONG_STANDARD}`, x + w / 2, top + 24, 11, RETRO_WHITE, "center");
    const forks = chart.forks[at.index]!;
    drawPreview(ctx, gold ? forks.advanced : forks.standard, lanes, at.fork.from, at.fork.to, x + 12, top + 40, w - 24, h - 50, colour);
    // The lanes this side takes, at the line.
    let from = now;
    let to = -1;
    for (let lane = 0; lane < now; lane++)
      if (songSide(lane, now) === side) {
        from = Math.min(from, lane);
        to = lane;
      }
    const lx = (from * bw) / now;
    const lw = ((to + 1 - from) * bw) / now;
    ctx.globalAlpha = at.open ? 0.55 : 0.2;
    ctx.fillStyle = colour;
    ctx.fillRect(lx + 4, lineY - 34, lw - 8, 34 + keysH);
    ctx.globalAlpha = 1;
    if (at.open) {
      ctx.fillStyle = colour;
      ctx.fillRect(x, top + h + 3, w * left, 4);
      retroText(ctx, "TAP", lx + lw / 2, lineY - 24, 13, RETRO_WHITE, "center", 2);
    }
  }
}

/** beatRev 15's whole highway on a 2D canvas, in the box's CSS px. */
export function drawBeatHighway(ctx: Ctx, state: BeatState, size: CanvasSize): void {
  const cam = beatCamFor(state, size);
  withRetroTextFloor(size.width, size.height, () => {
    drawWorld(ctx, state, cam, size);
    drawOverlay(ctx, state, cam, size);
  });
}

/** The keys, words, HUD and finishes alone, over the 3D view (the stage clears the 2D canvas first). */
export function drawBeatHighwayOverlay(ctx: Ctx, state: BeatState, size: CanvasSize): void {
  const cam = beatCamFor(state, size);
  withRetroTextFloor(size.width, size.height, () => {
    drawBeams(ctx, state, cam, size);
    drawFinish(ctx, state, cam, size);
    drawOverlay(ctx, state, cam, size);
  });
}
