/**
 * Tempo as signed in December 2026 (docs/design/signed-dec-2026/beat, look and finish; display only, never read by the
 * sim): a steep highway on the 2 px pixel grid, an equaliser city and two spotlights behind it, tiles as wide as their
 * lane whose shape says what to do (a tap, a double, a hold, a swipe), and the keys edge to edge under the line. It draws
 * the rounds that play a track (beatRev 16); beatRev 15 and older keep their own drawings.
 *
 * What is where: a lane's near end is exactly the column a tap reads, a note meets the line on its own tick, and a hold's
 * tile is as long as the hold. A note falls at the pace beatRev 15's highway gave it, so the timing reads as it did.
 *
 * The finishes (signedEnd.renderer.ts): a win fills every lane with gold; a loss goes dark lane by lane but for the last
 * lane played well, and a broken hold's string snaps.
 */
import type { CanvasSize } from "./engine";
import { scoreOutcome, type RoundOutcome } from "@/lib/roundEnd/types";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { stdScore } from "./arcadeStandard";
import { artHash, reducedMotion } from "./art.renderer";
import { BEAT_JUDGE_GOOD, BEAT_JUDGE_MISS, BEAT_JUDGE_NONE, BEAT_JUDGE_OK, BEAT_JUDGE_PENDING, BEAT_JUDGE_PERFECT, beatFallOf, beatWindows, type BeatState } from "./beat";
import { SONG_BLUE, SONG_GOLD, SONG_OPEN, SONG_RUN_TICKS, SONG_TRACKS, beatSongParts, beatSongPoints, songChart, songForkAt, songLanes, type SongNotes } from "./beatSong";
import { SONG_FEVER } from "./beatSongTuning";
import { noteHud } from "./hudPlacement";
import { bankedSign, boxDim, signedEnd, type SignedEnd } from "./signedEnd.renderer";
import { star } from "./signedNeon.renderer";
import { ditherWash, fillShape, halo, inkAt, inkMix, pixelStage, wash, type PixelPass, type Point } from "./pixelStage.renderer";

type Ctx = CanvasRenderingContext2D;

/** The lanes' colours: line and light, a tile's face, its foot. */
interface LaneInk {
  line: string;
  face: string;
  foot: string;
  /** Its floor by the line. */
  floor: string;
}
const INKS: readonly LaneInk[] = [
  { line: "#3FE3C6", face: "#2FE8DA", foot: "#22BE94", floor: "#103842" },
  { line: "#F2C93A", face: "#FFDC1E", foot: "#F2A51C", floor: "#362B1A" },
  { line: "#B892FF", face: "#B98CFF", foot: "#8E68F0", floor: "#282349" },
  { line: "#4FB9FF", face: "#4CD0FF", foot: "#2F9BE4", floor: "#152D49" },
  { line: "#FF76B4", face: "#FF7DBB", foot: "#DE4A8C", floor: "#3B1D35" },
  { line: "#FF9A4A", face: "#FFA24E", foot: "#DE6C22", floor: "#3E2618" },
];
const GOLD: LaneInk = { line: "#FFD02E", face: "#FFE12E", foot: "#FFB52A", floor: "#46320E" };
const GREY: LaneInk = { line: "#6E7088", face: "#8E90AA", foot: "#55576E", floor: "#12162A" };
const inkOf = (lane: number): LaneInk => INKS[lane % INKS.length]!;

/** The finishes' lengths, ms (the signed clips). */
export const BEAT_FINISH_MS = { win: 3200, loss: { clock: 3000, notes: 3000, hold: 3200 } } as const;

/** The highway in a box `w` x `h`: its line, its far end's inset, its keys. */
export interface SignalCam {
  w: number;
  h: number;
  hit: number;
  inset: number;
}
export function signalCam(w: number, h: number): SignalCam {
  const hit = Math.round(h - Math.min(h * 0.11, 27.7 + 0.04 * h));
  return { w, h, hit, inset: ((51.3 + 0.0706 * hit) * w) / 390 };
}
/** A lane line's x at a height on the screen. */
export function signalX(cam: SignalCam, i: number, lanes: number, y: number): number {
  const k = y / cam.hit;
  const inset = cam.inset * (1 - k);
  return inset + ((cam.w - 2 * inset) * i) / lanes;
}
/** Where a note `remaining` ticks from its line stands (its middle): beatRev 15's fall, on this highway. */
export function signalY(cam: SignalCam, remaining: number, fall: number): number {
  const t = 1 - remaining / fall;
  return cam.hit * 5 * (4 / Math.max(1, 5 - t) - 0.8);
}
/** A tile's height there. */
const tileH = (cam: SignalCam, y: number): number => {
  const far = 1 - (2 * cam.inset) / cam.w;
  return Math.max(12, 50 * (far + (1 - far) * Math.max(0, Math.min(1.1, y / cam.hit))) * Math.min(1, cam.h / 640) * Math.min(1.3, Math.max(0.6, cam.w / 390)));
};

/** Won at 150 of 200 or more; else lost to the last thing that set the player back: a hold let go, or notes missed. */
export function beatOutcome(state: Readonly<BeatState>): RoundOutcome {
  const score = state.song ? stdScore(beatSongParts(state as BeatState), Boolean(state.acted)) : 0;
  for (let i = state.judged.length - 1; i >= 0; i--) if (state.judged[i] === BEAT_JUDGE_MISS) return scoreOutcome(score, state.chart.holds[i] ? "hold" : "notes");
  return scoreOutcome(score, "notes");
}

/* ------------------------------------------------------------------ what this canvas has seen (display only) */

interface LaneSeen {
  tick: number;
  judge: number;
}
interface Seen {
  seed: object;
  tick: number;
  lanes: LaneSeen[];
}
const seenBy = new WeakMap<object, Seen>();
/** Each lane's last judgement and its tick, read off the run as it is drawn. */
function laneSeen(ctx: Ctx, state: BeatState): LaneSeen[] {
  let s = seenBy.get(ctx);
  if (!s || state.tick < s.tick) seenBy.set(ctx, (s = { seed: ctx, tick: state.tick, lanes: [] }));
  s.tick = state.tick;
  const at = state.tick - state.judgeAge;
  if (state.lastLane >= 0 && state.lastJudge !== BEAT_JUDGE_NONE && state.lastJudge !== BEAT_JUDGE_PENDING) {
    const had = s.lanes[state.lastLane];
    if (!had || had.tick !== at || had.judge !== state.lastJudge) s.lanes[state.lastLane] = { tick: at, judge: state.lastJudge };
  }
  return s.lanes;
}

/* ------------------------------------------------------------------ the scenery */

function backdrop(c: Ctx, cam: SignalCam, gold: boolean): void {
  const { w, h, hit } = cam;
  c.fillStyle = wash(c, 0, 0, 0, h, gold ? [[0, "#2A170E"], [0.45, "#2C1A10"], [0.75, "#15101C"], [1, "#0A0A1A"]] : [[0, "#1C1038"], [0.32, "#1E1244"], [0.5, "#19123E"], [0.72, "#10102C"], [1, "#090D22"]]);
  c.fillRect(0, 0, w, h);
  // A wide glow down each side, where the spotlights land.
  for (const x of [w * 0.06, w * 0.94]) halo(c, x, hit * 0.42, hit * 0.42, gold ? "#B07A24" : "#4A30A0", 0.34);
}

/** The city's shape at a column: how far down its top stands (0 to 1 of the highway). */
function cityTop(i: number, n: number, tall: number): number {
  const edge = Math.min(i, n - 1 - i) / (n / 2);
  return 0.06 + 0.055 * tall + 0.2 * Math.min(1, edge * 1.5) + ((artHash(i, 5) % 100) / 100 - 0.5) * 0.11;
}
const CITY = ["#2FB9B4", "#2FB9B4", "#38C4BE", "#5AA8E8", "#D287C6", "#8F68E0", "#C98645", "#C98645", "#4F7CD8"] as const;
const CITY_GOLD = ["#F0B429", "#F6C033", "#E8A52C", "#FFD23E", "#E39A2C", "#D98A2C"] as const;

/** Every column at full height, a dot of 3 squares on a pitch of 4, fading out downwards. */
function cityFull(c: Ctx, cam: SignalCam, g: number, gold: boolean): void {
  const pitch = g * 4;
  const inks = gold ? CITY_GOLD : CITY;
  const foot = cam.hit * 0.46;
  for (let i = 0; i * pitch < cam.w; i++) {
    const ink = inks[artHash(i - (i % 2), 23) % inks.length]!;
    for (let y = 0; y < foot; y += pitch) {
      const fade = Math.min(1, (1 - y / foot) * 1.7);
      c.fillStyle = inkAt(ink, 0.42 * fade);
      c.fillRect(i * pitch, y, g * 3, g * 3);
      c.fillStyle = inkAt(ink, 0.82 * fade);
      c.fillRect(i * pitch, y, g * 2, g * 2);
    }
  }
}

/** The city as it stands on this beat. */
function city(pass: PixelPass, cam: SignalCam, state: BeatState, gold: boolean, alpha: number, quiet: number): void {
  const { c, grid } = pass;
  const sheet = pass.layer(`city${gold ? 1 : 0}`, (p) => cityFull(p, cam, grid.g, gold));
  if (!sheet || alpha <= 0) return;
  const step = SONG_TRACKS[state.song!.track]!.step * 4;
  const beat = Math.floor(state.tick / step);
  const into = reducedMotion() ? 0.5 : (state.tick % step) / step;
  const n = Math.ceil(grid.cols / 4);
  // The tall phone's city stands lower, clear of the header, as signed.
  const tall = Math.max(0, Math.min(1, (cam.hit - 550) / 160));
  const footRow = Math.ceil((cam.hit * 0.46) / grid.g / 4);
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < n; i++) {
    const jump = ((artHash(i, beat) % 100) / 100) * (1 - into) * 0.06 + ((artHash(i, beat + 1) % 100) / 100) * into * 0.03;
    const top = Math.max(0, Math.round(((cityTop(i, n, tall) - (reducedMotion() ? 0.03 : jump) + quiet) * cam.hit) / grid.g / 4));
    if (top >= footRow) continue;
    c.globalAlpha = alpha;
    c.drawImage(sheet as CanvasImageSource, i * 4, top * 4, 3, (footRow - top) * 4, i * 4, top * 4, 3, (footRow - top) * 4);
    c.globalAlpha = alpha * 0.42;
    c.fillStyle = "#FFFFFF";
    c.fillRect(i * 4, top * 4, 3, 3);
  }
  c.restore();
}

function spotlights(c: Ctx, cam: SignalCam, gold: boolean): void {
  const { w, hit } = cam;
  const ink = gold ? "#FFB92A" : "#8D5BFF";
  const bright = gold ? "#FFF2B0" : "#E6C4FF";
  for (const x of [w * 0.108, w * 0.892]) {
    const fill = wash(c, 0, 0, 0, hit * 0.7, [[0, inkAt(bright, 0.95)], [0.12, inkAt(ink, 0.6)], [0.4, inkAt(ink, 0.3)], [0.7, inkAt(ink, 0.1)], [1, inkAt(ink, 0)]]);
    fillShape(c, [[x - 3, 0], [x + 3, 0], [x + 9, hit * 0.18], [x + w * 0.06, hit * 0.7], [x - w * 0.11, hit * 0.7], [x - 9, hit * 0.18]], fill);
    halo(c, x, -4, w * 0.17, bright, 0.6);
  }
}

/** One lane's floor and the lines either side. `lit` 0 is a lane gone dark. */
function laneFloor(c: Ctx, cam: SignalCam, lane: number, lanes: number, ink: LaneInk, gold: boolean, lit: number): void {
  const { hit } = cam;
  const dark = "#070B1E";
  const quad: Point[] = [
    [signalX(cam, lane, lanes, 0), 0],
    [signalX(cam, lane + 1, lanes, 0), 0],
    [signalX(cam, lane + 1, lanes, hit), hit],
    [signalX(cam, lane, lanes, hit), hit],
  ];
  const near = inkMix(dark, gold ? GOLD.floor : ink.floor, lit);
  const far = inkMix(dark, gold ? "#3E2A0A" : inkMix(ink.floor, "#231C4C", 0.45), lit);
  const mid = inkMix(dark, gold ? "#221710" : inkMix(ink.floor, "#070A1A", 0.72), lit);
  fillShape(c, quad, wash(c, 0, 0, 0, hit, [[0, inkAt(far, 0.88)], [0.3, inkAt(inkMix(far, mid, 0.6), 0.9)], [0.52, inkAt(mid, 0.95)], [1, inkAt(near, 0.97)]]));
}

function laneLine(c: Ctx, cam: SignalCam, i: number, lanes: number, colour: string, alpha: number, g: number): void {
  const half = g / 2;
  const x0 = signalX(cam, i, lanes, 0);
  const x1 = Math.max(half, Math.min(cam.w - half, signalX(cam, i, lanes, cam.hit)));
  // A pale wire with its light close round it; the bloom carries the light on.
  for (const [wide, k] of [[g * 3, 0.08], [g * 1.5, 0.24]] as const) {
    c.globalAlpha = alpha * k;
    fillShape(c, [[x0 - wide, 0], [x0 + wide, 0], [x1 + wide, cam.hit], [x1 - wide, cam.hit]], colour);
  }
  c.globalAlpha = alpha;
  fillShape(c, [[x0 - half, 0], [x0 + half, 0], [x1 + half, cam.hit], [x1 - half, cam.hit]], inkMix(colour, "#FFFFFF", 0.3));
  c.globalAlpha = 1;
}

/** Whose colour a line takes: the lane on its right, but the far edge its own. */
const lineInk = (i: number, lanes: number): LaneInk => inkOf(Math.min(i, lanes - 1));

/* ------------------------------------------------------------------ tiles */

function tile(c: Ctx, points: readonly Point[], top: number, bottom: number, ink: LaneInk, g: number, lit = 1): void {
  const deep = inkAt("#04050F", 0.75);
  const drop = g * 2;
  fillShape(c, points.map(([x, y]) => [x, y + drop] as const), deep);
  const edge = inkMix(ink.face, "#FFFFFF", 0.52 * lit + 0.1);
  fillShape(c, points, edge);
  // Inside its edge, in whole squares: a white band, a pale one, its face, its foot and a dark seam along the bottom.
  const cx = points.reduce((n, p) => n + p[0], 0) / points.length;
  const span = Math.max(1, bottom - top);
  const inner = points.map(([x, y]) => [x + Math.sign(cx - x) * g, y <= top + 0.1 ? y : y >= bottom - 0.1 ? y - g : y] as const);
  const cap = Math.min(0.16, (g * 3) / span);
  const pale = Math.min(0.34, (g * 6) / span);
  const foot = 1 - Math.min(0.32, (g * 6) / span);
  const seam = 1 - Math.min(0.1, (g * 2) / span);
  const pick: [number, string][] = [
    [0, inkMix(ink.face, "#FFFFFF", 0.94)],
    [cap, inkMix(ink.face, "#FFFFFF", 0.9)],
    [cap + 0.01, inkMix(ink.face, "#FFFFFF", 0.52)],
    [pale, inkMix(ink.face, "#FFFFFF", 0.34)],
    [pale + 0.01, ink.face],
    [foot, ink.face],
    [Math.min(0.97, foot + 0.01), ink.foot],
    [seam, ink.foot],
    [Math.min(0.99, seam + 0.01), inkMix(ink.foot, "#04050F", 0.3)],
    [1, inkMix(ink.foot, "#04050F", 0.3)],
  ];
  fillShape(c, inner, wash(c, 0, top, 0, bottom, lit < 0.5 ? pick.map(([k, v]) => [k, inkMix(v, "#20222E", 0.35)] as const) : pick));
}

function slab(cam: SignalCam, lane: number, lanes: number, y0: number, y1: number, gap: number, from = 0, to = 1): Point[] {
  const at = (k: number, y: number) => {
    const l = signalX(cam, lane, lanes, y) + gap;
    const r = signalX(cam, lane + 1, lanes, y) - gap;
    return l + (r - l) * k;
  };
  return [[at(from, y0), y0], [at(to, y0), y0], [at(to, y1), y1], [at(from, y1), y1]];
}

interface Tile {
  index: number;
  lane: number;
  lanes: number;
  /** The middle of its head and, for a hold, of its tail. */
  y: number;
  tail: number;
  hold: boolean;
  held: boolean;
  swipe: number;
  /** The other half of a double: its middle, or null. */
  link: number | null;
  missed: boolean;
}

function tilesOf(state: BeatState, cam: SignalCam): Tile[] {
  const fall = beatFallOf(state);
  const ok = beatWindows(state).ok;
  const { ticks, lanes, holds, swipes, pairs } = state.chart;
  const out: Tile[] = [];
  for (let i = 0; i < ticks.length; i++) {
    const remaining = ticks[i]! - state.tick;
    if (remaining > fall + 8) break;
    const lane = lanes[i]!;
    const hold = holds[i]!;
    const held = state.holding[lane] === i;
    const judge = state.judged[i]!;
    // A missed tile slides on past the line, dark, until it is off the screen.
    const missed = judge === BEAT_JUDGE_MISS && !held;
    if (judge !== BEAT_JUDGE_NONE && !held && !missed) continue;
    if (remaining + hold < -ok - 6) continue;
    const y = held ? cam.hit : signalY(cam, remaining, fall);
    const pair = pairs?.[i] ?? -1;
    out.push({
      index: i,
      lane,
      lanes: songLanes(state.song!, ticks[i]!),
      y,
      tail: hold ? signalY(cam, remaining + hold, fall) : y,
      hold: hold > 0,
      held,
      swipe: swipes?.[i] ?? 0,
      link: pair >= 0 && state.judged[pair] === BEAT_JUDGE_NONE ? signalY(cam, ticks[pair]! - state.tick, fall) : null,
      missed,
    });
  }
  return out;
}

function drawTile(c: Ctx, cam: SignalCam, t: Tile, g: number): void {
  const ink = t.missed ? GREY : inkOf(t.lane);
  const lit = t.missed ? 0.3 : 1;
  const gap = g * 0.75;
  const half = tileH(cam, t.y) / 2;
  c.save();
  if (t.missed) c.globalAlpha = 0.85;
  if (t.hold) {
    const bottom = t.held ? cam.hit : t.y + half;
    const top = Math.min(bottom - 6, t.tail - tileH(cam, t.tail) * 0.15);
    tile(c, slab(cam, t.lane, t.lanes, top, bottom, gap), top, bottom, ink, g, lit);
    // The bar down its middle: how long to hold.
    const a = top + Math.max(g * 4, half * 0.4);
    const b = bottom - (t.held ? g * 2 : Math.max(g * 5, half * 0.5));
    if (b - a > g * 4) {
      fillShape(c, slab(cam, t.lane, t.lanes, a - g, b + g, gap, 0.41, 0.59), inkMix(ink.foot, "#04101E", 0.55));
      fillShape(c, slab(cam, t.lane, t.lanes, a, b, gap, 0.44, 0.56), wash(c, 0, a, 0, b, [[0, inkMix(ink.face, "#FFFFFF", 0.6)], [0.5, "#FFFFFF"], [1, "#FFFFFF"]]));
    }
  } else if (t.swipe) {
    const up = half * 1.12;
    const y0 = t.y - up;
    const y1 = t.y + up;
    const x = (k: number, y: number) => {
      const l = signalX(cam, t.lane, t.lanes, y) + gap;
      const r = signalX(cam, t.lane + 1, t.lanes, y) - gap;
      return t.swipe > 0 ? l + (r - l) * k : r - (r - l) * k;
    };
    tile(c, [[x(0, y0), y0], [x(0.52, y0), y0], [x(0.72, t.y), t.y], [x(0.52, y1), y1], [x(0, y1), y1]], y0, y1, ink, g, lit);
    tile(c, [[x(0.6, y0), y0], [x(0.78, y0), y0], [x(1, t.y), t.y], [x(0.78, y1), y1], [x(0.6, y1), y1], [x(0.8, t.y), t.y]], y0, y1, ink, g, lit);
  } else {
    if (t.link !== null) {
      const a = Math.min(t.y, t.link);
      const b = Math.max(t.y, t.link);
      fillShape(c, slab(cam, t.lane, t.lanes, a, b, gap, 0.35, 0.65), inkMix(ink.face, "#FFFFFF", 0.62));
      fillShape(c, slab(cam, t.lane, t.lanes, a, b, gap, 0.38, 0.62), inkMix(ink.face, "#FFFFFF", 0.3));
    }
    tile(c, slab(cam, t.lane, t.lanes, t.y - half, t.y + half, gap), t.y - half, t.y + half, ink, g, lit);
  }
  c.restore();
}

/* ------------------------------------------------------------------ the keys, the light on a lane */

function key(c: Ctx, cam: SignalCam, lane: number, lanes: number, ink: LaneInk, lit: number, dark: number, g: number, glow = inkMix(ink.face, "#FFFFFF", 0.55)): void {
  const w = cam.w / lanes;
  const x = Math.round((lane * w + 4) / g) * g;
  const r = Math.round(((lane + 1) * w - 4) / g) * g;
  const y = cam.hit + g;
  // Clear of the edge, so the strip under the arena on a phone with a home bar never meets a bright frame.
  const b = Math.floor((cam.h - 5) / g) * g;
  const wide = r - x;
  const tall = b - y;
  const line = inkMix(ink.line, "#0A0E20", dark * 0.72);
  // Round pixel corners: the frame, a dark line inside it, the face.
  const plate = (inset: number, fill: string | CanvasGradient) => {
    c.fillStyle = fill;
    c.fillRect(x + inset + g, y + inset, wide - 2 * (inset + g), tall - 2 * inset);
    c.fillRect(x + inset, y + inset + g, wide - 2 * inset, tall - 2 * (inset + g));
  };
  plate(0, inkMix(line, "#FFFFFF", lit * 0.5));
  plate(g, inkMix(line, "#FFFFFF", 0.46 * (1 - dark) + lit * 0.3));
  plate(g * 2, inkMix(line, "#05070F", 0.62 * (1 - lit)));
  const top = inkMix(inkMix(line, "#05070F", 0.24), glow, lit);
  const low = inkMix(inkMix(line, "#05070F", 0.74), ink.face, lit);
  plate(g * 3, wash(c, 0, y, 0, b, [[0, top], [0.35 + lit * 0.1, inkMix(top, low, 0.35)], [1, low]]));
  // One continuous strike line, split at lane boundaries. Keep the timing edge
  // visible above the bloom even while a key is down.
  c.fillStyle = "#121333";
  c.fillRect(x, cam.hit - 2, wide, 4);
  c.fillStyle = lit ? "#FFFFFF" : inkMix(ink.face, "#FFFFFF", 0.72);
  c.fillRect(x, cam.hit - 1, wide, 2);
  c.fillStyle = dark > 0.5 ? "rgba(214,220,240,0.7)" : inkMix(ink.face, "#FFFFFF", 0.78);
  c.fillRect(x + Math.round((wide * 0.2) / g) * g, b - g * 7, Math.round((wide * 0.6) / g) * g, g);
}

/** The light a struck or held lane throws back up the highway. */
function laneBeam(c: Ctx, cam: SignalCam, lane: number, lanes: number, colour: string, alpha: number, top = 0): void {
  if (alpha <= 0) return;
  const { hit } = cam;
  c.save();
  c.globalAlpha = alpha;
  const from = Math.max(0, Math.min(hit - 1, top));
  // Laid over the floor, not added to it, so its colour stays pure: deep where it starts, full by the key.
  const deep = colour === GOLD.line ? "#C68A1E" : inkMix(colour, "#0A1030", 0.3);
  const full = colour === GOLD.line ? "#FFF23A" : colour;
  fillShape(c, slab(cam, lane, lanes, from, hit, 0, 0.13, 0.87), wash(c, 0, from, 0, hit, [[0, inkAt(deep, 0.34)], [0.35, inkAt(deep, 0.72)], [0.62, inkAt(inkMix(deep, full, 0.4), 0.95)], [0.8, full], [1, inkMix(full, "#FFFFFF", 0.25)]]));
  c.globalCompositeOperation = "lighter";
  fillShape(c, slab(cam, lane, lanes, from, hit, 0, 0.485, 0.515), wash(c, 0, from, 0, hit, [[0, inkAt(colour, 0.3)], [0.5, inkAt(inkMix(colour, "#FFFFFF", 0.4), 0.8)], [1, "#FFFFFF"]]));
  c.restore();
}

/** The white burst on the line, with its rays. */
function strikeBurst(c: Ctx, cam: SignalCam, lane: number, lanes: number, ink: LaneInk, k: number, g: number): void {
  if (k >= 1) return;
  const w = cam.w / lanes;
  const x = (lane + 0.5) * w;
  const y = cam.hit;
  c.save();
  c.globalCompositeOperation = "lighter";
  const travel = k * (2 - k);
  c.globalAlpha = 1 - k;
  halo(c, x, y, w * (0.58 + travel * 0.22), ink.face, 0.93);
  halo(c, x, y, w * (0.39 - k * 0.19), "#FFFFFF", 1);
  c.fillStyle = inkAt("#FFFFFF", 0.7);
  c.fillRect(x - w * 0.36, y - g, w * 0.72, g * 2);
  const tip = inkMix(ink.face, "#FFFFFF", 0.69 - 0.33 * k);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + ((i + 0.5) / 7) * Math.PI;
    const long = w * (i === 3 ? 0.72 : 0.34 + 0.12 * (i % 2)) * (0.49 + 0.71 * travel);
    const ax = Math.cos(a + Math.PI / 2) * g * 1.4;
    const ay = Math.sin(a + Math.PI / 2) * g * 1.4;
    fillShape(c, [[x + ax, y + ay], [x + Math.cos(a) * long, y + Math.sin(a) * long], [x - ax, y - ay]], tip);
  }
  c.restore();
}

/* ------------------------------------------------------------------ words and the choice */

function word(ctx: Ctx, cam: SignalCam, lane: number, lanes: number, text: string, alpha: number, lift: number): void {
  const px = Math.round(20 * Math.min(1.25, Math.max(0.8, Math.min(cam.w / 390, cam.h / 700))));
  ctx.save();
  // The signed word is the app's font at its widest; a lane too narrow for that takes the plain width.
  ctx.font = `800 expanded ${px * 0.95}px Archivo, sans-serif`;
  if ((ctx.measureText?.(text)?.width ?? 0) > cam.w / lanes - 7) ctx.font = `800 ${px}px Archivo, sans-serif`;
  // Five and six lanes are narrower than "Perfect": the word shrinks to its lane, so two never touch.
  const wide = ctx.measureText?.(text)?.width ?? 0;
  const room = cam.w / lanes - 7;
  if (wide > room) ctx.font = `800 ${Math.max(12, Math.floor((px * room) / wide))}px Archivo, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const half = (ctx.measureText?.(text)?.width ?? 70) / 2 + 5;
  const x = Math.max(half, Math.min(cam.w - half, ((lane + 0.5) * cam.w) / lanes));
  const y = cam.hit - 16 - lift;
  ctx.globalAlpha = alpha;
  ctx.lineJoin = "round";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "rgba(38,26,18,0.82)";
  ctx.strokeText?.(text, x, y);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(text, x, y);
  ctx.restore();
}
const WORDS: Record<number, string> = { [BEAT_JUDGE_PERFECT]: "Perfect", [BEAT_JUDGE_GOOD]: "Good", [BEAT_JUDGE_OK]: "OK", [BEAT_JUDGE_MISS]: "Miss" };

interface Pill {
  side: typeof SONG_BLUE | typeof SONG_GOLD;
  x: number;
  w: number;
  ink: string;
  /** 1 while a tap takes it (or once taken), less before and for the one not taken. */
  lit: number;
  left: number;
  notes: SongNotes;
}
const PILL_Y = 4;
const PILL_H = 40;

/** The choice's two sides: Standard blue over the left lanes, Advanced gold over the right, each with its own next bars. */
function pillsOf(state: BeatState, cam: SignalCam): { pills: Pill[]; from: number; to: number; lanes: number } | null {
  const song = state.song!;
  const at = songForkAt(song, state.tick + 1);
  if (!at) return null;
  const pick = song.picks[at.index]!;
  const forks = songChart(song.track, song.level).forks[at.index]!;
  const from = at.fork.from;
  // As much of the branch as the busier side can show in a dozen bars: the same stretch for both.
  const last = forks.advanced.ticks[Math.min(11, forks.advanced.ticks.length - 1)] ?? at.fork.to;
  const left = Math.max(0, Math.min(1, (at.fork.close - state.tick) / (at.fork.close - at.fork.open)));
  const wide = (cam.w - 18) / 2;
  const of = (side: Pill["side"]): Pill => {
    const taken = pick === SONG_OPEN ? null : pick === SONG_GOLD ? SONG_GOLD : SONG_BLUE;
    return {
      side,
      x: side === SONG_BLUE ? 6 : cam.w - 6 - wide,
      w: wide,
      ink: side === SONG_BLUE ? "#5CC4FF" : "#FFE23E",
      lit: taken === null ? (at.open ? 1 : 0.72) : taken === side ? 1 : 0.28,
      left: taken === null && at.open ? left : 1,
      notes: side === SONG_BLUE ? forks.standard : forks.advanced,
    };
  };
  return { pills: [of(SONG_BLUE), of(SONG_GOLD)], from, to: last + 1, lanes: songLanes(song, from) };
}

function pillArt(c: Ctx, p: Pill, from: number, to: number, lanes: number, g: number): void {
  const snap = (v: number) => Math.round(v / g) * g;
  const x = snap(p.x);
  const w = snap(p.w);
  const y = snap(PILL_Y);
  const h = snap(PILL_H);
  const blue = p.side === SONG_BLUE;
  c.save();
  c.globalAlpha = Math.min(1, p.lit + 0.15);
  c.fillStyle = blue ? "#0E1D3C" : "#2E1F08";
  c.fillRect(x + g, y + g, w - 2 * g, h - 2 * g);
  c.fillStyle = wash(c, 0, y, 0, y + h, blue ? [[0, "rgba(58,104,178,0.75)"], [0.5, "rgba(38,70,128,0.6)"], [1, "rgba(52,92,150,0.65)"]] : [[0, "rgba(150,108,30,0.7)"], [0.5, "rgba(92,62,18,0.6)"], [1, "rgba(120,86,26,0.65)"]]);
  c.fillRect(x + g, y + g, w - 2 * g, h - 2 * g);
  c.globalAlpha = p.lit;
  c.fillStyle = inkMix(p.ink, "#FFFFFF", 0.3);
  c.fillRect(x + 2 * g, y, w - 4 * g, g);
  c.fillRect(x, y + 2 * g, g, h - 4 * g);
  c.fillRect(x + w - g, y + 2 * g, g, h - 4 * g);
  for (const [cx, cy] of [[x + g, y + g], [x + w - 2 * g, y + g], [x + g, y + h - 2 * g], [x + w - 2 * g, y + h - 2 * g]] as const) c.fillRect(cx, cy, g, g);
  // Its foot is the time left to choose.
  c.fillRect(x + 2 * g, y + h - g, snap((w - 4 * g) * p.left), g);
  // Its next notes, left to right, in their lanes.
  p.notes.ticks.forEach((tick, i) => {
    if (tick >= to) return;
    const at = x + w * 0.075 + ((tick - from) / Math.max(1, to - from)) * w * 0.82;
    const up = y + h * 0.62 + (p.notes.lanes[i]! / Math.max(1, lanes - 1)) * h * 0.16;
    c.fillStyle = p.ink;
    c.fillRect(snap(at), snap(up), Math.max(g * 3, g * 4), g * 2);
    c.fillStyle = inkMix(p.ink, "#FFFFFF", 0.35);
    c.fillRect(snap(at), snap(up), Math.max(g * 3, g * 4), g);
  });
  c.restore();
}

/* ------------------------------------------------------------------ the finishes */

function lastLane(state: BeatState, want: (judge: number, i: number) => boolean): number {
  for (let i = state.judged.length - 1; i >= 0; i--) if (want(state.judged[i]!, i)) return state.chart.lanes[i]!;
  return -1;
}
const good = (judge: number) => judge === BEAT_JUDGE_PERFECT || judge === BEAT_JUDGE_GOOD || judge === BEAT_JUDGE_OK;
const ease = (v: number) => 1 - (1 - Math.max(0, Math.min(1, v))) ** 3;

/** How lit a lane is at `ms` into a loss: each lane but the last one played well goes out in turn. */
function laneLit(lane: number, lanes: number, keep: number, ms: number): number {
  if (lane === keep) return 1;
  const order = (lane - keep + lanes) % lanes;
  return 1 - ease((ms - 450 - ((order - 1) * 1400) / Math.max(1, lanes - 2)) / 420);
}

/* The finishes' light is drawn smooth, over the pixel stage (`c` is the play area's own canvas, CSS px), as signed. */

/** A line of coloured light: its own colour to the middle, where `neon` is white hot. */
function beam(c: Ctx, ink: string, alpha: number, w: number, path: () => void, bare = false): void {
  if (alpha <= 0.01) return;
  c.strokeStyle = ink;
  for (const [wide, a] of bare || arcadeReducedEffects() ? ([[1.3, 0.95]] as const) : ([[3.6, 0.24], [1, 0.95]] as const)) {
    c.globalAlpha = alpha * a;
    c.lineWidth = w * wide;
    c.beginPath();
    path();
    c.stroke();
  }
  c.globalAlpha = 1;
}

/** Half rings standing on the line. `tall` over 1 draws them as arches. */
function arches(c: Ctx, cam: SignalCam, x: number, colour: string, radii: readonly number[], alpha: number, tall = 1): void {
  c.save();
  c.globalCompositeOperation = "lighter";
  for (const r of radii) {
    if (r <= 2) continue;
    const a = alpha * Math.max(0.12, 1 - (r * tall) / (cam.hit * 0.95));
    beam(c, colour, a, 2, () => c.ellipse(x, cam.hit, r, r * tall, 0, Math.PI, Math.PI * 2));
  }
  c.restore();
}

/** The bright wire up a lane's middle, from the line to `top`. */
function laneWire(c: Ctx, cam: SignalCam, lane: number, lanes: number, colour: string, alpha: number, top: number): void {
  const x = (y: number) => (signalX(cam, lane, lanes, y) + signalX(cam, lane + 1, lanes, y)) / 2;
  c.save();
  c.globalCompositeOperation = "lighter";
  c.lineCap = "round";
  const line = () => {
    c.moveTo(x(cam.hit), cam.hit);
    c.lineTo(x(top), top);
  };
  beam(c, colour, alpha, 3.4, line);
  beam(c, "#FFFFFF", alpha * 0.55, 1, line, true);
  c.restore();
}

const laneRise = (lane: number, ms: number, still: boolean) => (still ? 1 : ease((ms - 120 - lane * 160) / 1100));
const winSettle = (ms: number, still: boolean) => (still ? 1 : ease((ms - 2500) / 600));

/** The win's wide light, in the pixels: the lanes' gold, the cones that climb them, two shafts and the fog on the line. */
function winGlow(c: Ctx, cam: SignalCam, lanes: number, ms: number, still: boolean): void {
  const { w, hit } = cam;
  const settle = winSettle(ms, still);
  const top = hit * 0.02;
  const mid = (lane: number, y: number) => (signalX(cam, lane, lanes, y) + signalX(cam, lane + 1, lanes, y)) / 2;
  for (let lane = 0; lane < lanes; lane++) {
    const rise = laneRise(lane, ms, still);
    if (rise > 0) fillShape(c, slab(cam, lane, lanes, Math.max(top, hit * (1 - rise)), hit, 1), wash(c, 0, 0, 0, hit, [[0, "rgba(214,160,30,0.2)"], [0.55, "rgba(222,170,34,0.26)"], [1, "rgba(255,206,60,0.42)"]]));
  }
  c.save();
  c.globalCompositeOperation = "lighter";
  // Each lane's light climbs in a cone, and goes as the lanes settle.
  if (settle < 1)
    for (let lane = 0; lane < lanes; lane++) {
      const tip = hit * (1 - Math.max(0, Math.min(1, (ms - 260 - lane * 160) / 1260)));
      if (tip >= hit - 8) continue;
      const foot = (w / lanes) * 0.36;
      c.globalAlpha = 1 - settle;
      fillShape(c, [[mid(lane, tip) - 3, tip], [mid(lane, tip) + 3, tip], [mid(lane, hit) + foot, hit], [mid(lane, hit) - foot, hit]], wash(c, 0, tip, 0, hit, [[0, "rgba(255,240,90,0.75)"], [0.5, "rgba(255,226,50,0.5)"], [1, "rgba(255,240,90,0.85)"]]));
    }
  // Two shafts cross over the highway and part again.
  const cross = still ? 0 : Math.sin(Math.PI * Math.max(0, Math.min(1, (ms - 500) / 2300)));
  if (cross > 0) {
    c.globalAlpha = cross * 0.42;
    const swing = Math.sin(ms / 700) * w * 0.08;
    for (const side of [-1, 1]) {
      const topX = w / 2 - side * (w * 0.34 + swing);
      const lowX = w / 2 + side * (w * 0.22 - swing);
      fillShape(c, [[topX - 8, 0], [topX + 8, 0], [lowX + w * 0.13, hit], [lowX - w * 0.13, hit]], wash(c, 0, 0, 0, hit, [[0, "rgba(255,244,190,0.7)"], [0.5, "rgba(255,216,80,0.45)"], [1, "rgba(255,206,50,0.4)"]]));
    }
  }
  c.restore();
}

/** The keys' light through the line: a low yellow fog and a white heart each. Over the keys, in the pixels. */
function winFog(c: Ctx, cam: SignalCam, lanes: number, ms: number, still: boolean): void {
  const { w, hit } = cam;
  const on = (lane: number) => (still ? 1 : ease((ms - lane * 140) / 260));
  const fog = on(lanes - 1);
  c.save();
  c.globalCompositeOperation = "lighter";
  c.fillStyle = wash(c, 0, hit - 74, 0, cam.h, [[0, "rgba(255,220,40,0)"], [0.45, `rgba(255,222,44,${(0.3 * fog).toFixed(3)})`], [0.62, `rgba(255,232,70,${(0.42 * fog).toFixed(3)})`], [1, `rgba(255,220,40,${(0.12 * fog).toFixed(3)})`]]);
  c.fillRect(0, hit - 74, w, cam.h - hit + 74);
  for (let lane = 0; lane < lanes; lane++) {
    const x = ((lane + 0.5) * w) / lanes;
    halo(c, x, hit, (w / lanes) * 0.62, "#FFE23A", 0.62 * on(lane));
    halo(c, x, hit, (w / lanes) * 0.24, "#FFFFF0", 0.85 * on(lane));
  }
  c.restore();
}

/** The win's lines: a wire up every lane, the notes' light riding them, the rings on the line and the arches they open into. */
function winLight(c: Ctx, cam: SignalCam, lanes: number, ms: number, still: boolean): void {
  const { w, hit } = cam;
  const settle = winSettle(ms, still);
  const top = hit * 0.02;
  for (let lane = 0; lane < lanes; lane++) {
    const rise = laneRise(lane, ms, still);
    if (rise <= 0) continue;
    laneWire(c, cam, lane, lanes, "#FFE44A", 0.9, Math.max(top, hit * (1 - rise)));
    // A bar its lane's width with a glint across it.
    if (still || settle >= 1) continue;
    c.save();
    c.globalCompositeOperation = "lighter";
    for (let n = 0; n < 5; n++) {
      const p = (ms - 260 - lane * 190 - n * 520) / 1500;
      if (p <= 0 || p >= 1) continue;
      const y = hit * (1 - p);
      const l = signalX(cam, lane, lanes, y);
      const r = signalX(cam, lane + 1, lanes, y);
      const a = (1 - p * 0.55) * (1 - settle);
      const wide = (r - l) / 2 - 2;
      const x = (l + r) / 2;
      c.globalAlpha = 1;
      halo(c, x, y, wide * 0.7, "#FFE22E", 0.9 * a);
      c.globalAlpha = a;
      fillShape(c, [[x - wide, y - 1.2], [x, y - 2], [x + wide, y - 1.2], [x + wide, y + 1.2], [x, y + 2], [x - wide, y + 1.2]], "#FFFBE0");
      fillShape(c, [[x - 1.6, y], [x, y - wide * 0.62], [x + 1.6, y], [x, y + wide * 0.62]], "#FFF6A8");
    }
    c.restore();
  }
  const ring = still ? 1 : ease((ms - 150) / 500);
  arches(c, cam, w / 2, "#FFCF45", [0.154, 0.21, 0.264].map((k) => k * w * (0.6 + 0.4 * ring) * ring), 0.95);
  // Tall arches open over the whole highway, one after another.
  if (!still && ms < 2900) arches(c, cam, w / 2, "#FFC93E", [0, 1, 2, 3].map((n) => (ms > n * 520 + 200 ? ((ms - n * 520 - 200) / 1900) * w * 0.62 : 0)), 0.75 * (1 - settle), 1.75);
}

function waveform(c: Ctx, cam: SignalCam, colour: string, y: number, ms: number, still: boolean): void {
  const swell = still ? 0 : ease((ms - 420) / 700) * Math.min(1, Math.max(0, (2960 - ms) / 620));
  if (swell <= 0.01) return;
  c.save();
  const pitch = cam.w / 45;
  const wide = pitch * 0.44;
  const bars: [number, number][] = [];
  for (let i = 0; i < 45; i++) {
    const u = (i + 0.5) / 45;
    // A swell across the board with seven beats in it, as signed.
    const hump = (0.2 + 0.8 * Math.sin(Math.PI * u) ** 0.8) * (0.4 + 0.6 * Math.abs(Math.sin(u * Math.PI * 7 + ms / 1400)));
    bars.push([i * pitch + (pitch - wide) / 2, Math.max(2, cam.hit * 0.235 * hump * swell * (0.94 + 0.06 * Math.sin(i * 1.9 + ms / 150)))]);
  }
  const a = Math.min(1, swell * 1.4);
  for (const [grow, ink, k] of [[1.8, colour, 0.34], [0, inkMix(colour, "#FFFFFF", 0.22), 0.95], [-1.1, inkMix(colour, "#0B1030", 0.3), 0.7]] as const) {
    if (grow > 0 && arcadeReducedEffects()) continue;
    c.globalAlpha = a * k;
    c.fillStyle = ink;
    for (const [x, tall] of bars) if (tall + grow > 0) c.fillRect(x - grow, y - tall - grow, wide + 2 * grow, 2 * (tall + grow));
  }
  c.restore();
}

/** The string of a hold let go: it swings, wider and slower, and its light goes out. */
function brokenString(c: Ctx, cam: SignalCam, lane: number, lanes: number, ink: LaneInk, ms: number, still: boolean): void {
  const alive = still ? 0 : Math.min(1, Math.max(0, (3150 - ms) / 750));
  const swing = still ? 0.2 : ease((ms - 350) / 700) * (0.75 + 0.25 * Math.sin(ms / 90)) * (1 - 0.3 * ease((ms - 2000) / 1100));
  const mid = (y: number) => (signalX(cam, lane, lanes, y) + signalX(cam, lane + 1, lanes, y)) / 2;
  const top = cam.hit * 0.12;
  const wide = cam.w / lanes;
  c.save();
  c.globalCompositeOperation = "lighter";
  for (const side of [-1, 1])
    beam(c, inkMix(ink.line, "#FFFFFF", 0.32), alive, 2.4, () => {
      for (let k = 0; k <= 40; k++) {
        const y = top + ((cam.hit * 0.99 - top) * k) / 40;
        const off = 0.08 + Math.sin((k / 40) * Math.PI) * (0.7 + 0.45 * Math.sin((k / 40) * Math.PI * 3 + ms / 260)) * 0.88 * swing;
        const x = mid(y) + side * off * wide;
        if (k) c.lineTo(x, y);
        else c.moveTo(x, y);
      }
    });
  // The spring it hung on, at the foot of its lane.
  const spring = Math.max(0.14, alive) * (still ? 1 : ease((ms - 250) / 400));
  for (let i = 0; i < 6; i++) {
    const y = cam.hit - 5 - i * 11;
    beam(c, ink.line, spring * (1 - i * 0.12), 1.3, () => {
      c.moveTo(mid(y) - wide * 0.32, y);
      c.lineTo(mid(y) + wide * 0.32, y);
    });
  }
  // The snap.
  const flash = still ? 0 : Math.max(0, Math.min(1, (ms - 420) / 120)) * Math.min(1, Math.max(0, (3150 - ms) / 750));
  if (flash > 0) {
    const y = cam.hit * 0.84;
    const x = mid(y);
    const beat = 0.9 + 0.1 * Math.sin(ms / 60);
    halo(c, x, y, cam.w * 0.36, "#D0449C", 0.62 * flash);
    halo(c, x, y, cam.w * 0.13, "#FFB4F0", 0.6 * flash);
    c.globalAlpha = flash;
    for (const [rx, ry] of [[cam.w * 0.26, 1.7], [2.4, cam.hit * 0.14]] as const) fillShape(c, [[x - rx * beat, y], [x, y - ry * beat], [x + rx * beat, y], [x, y + ry * beat]], "#FFFFFF");
    star(c, x, y, cam.w * 0.075 * beat, "#FFFFFF", flash);
  }
  c.restore();
}

/** The lines that run down a lane as it goes out. */
function lastPulse(c: Ctx, cam: SignalCam, lane: number, lanes: number, keep: number, ms: number): void {
  if (lane === keep) return;
  const order = (lane - keep + lanes) % lanes;
  const p = (ms - 380 - ((order - 1) * 1200) / Math.max(1, lanes - 2)) / 1250;
  if (p <= 0) return;
  // It comes to rest on the line and stays there, its lane's last light.
  const y = Math.min(cam.hit - 1, cam.hit * p);
  c.save();
  c.globalCompositeOperation = "lighter";
  const colour = inkOf(lane).line;
  beam(c, inkMix(colour, "#FFFFFF", 0.25), p < 1 ? 0.95 : 0.8, 2.2, () => {
    c.moveTo(signalX(cam, lane, lanes, y) + 2, y);
    c.lineTo(signalX(cam, lane + 1, lanes, y) - 2, y);
  });
  c.restore();
}

/** A loss's light: the lane kept lit, its rings, the lines that put the others out, the wave and the string. */
function lossLight(c: Ctx, cam: SignalCam, lanes: number, keep: number, snapped: number, ms: number, still: boolean): void {
  if (keep >= 0) {
    const up = still ? 1 : ease((ms - 150) / 900);
    const ink = inkOf(keep);
    const x = ((keep + 0.5) * cam.w) / lanes;
    const throb = still ? 0 : (ms % 900) / 900;
    laneWire(c, cam, keep, lanes, inkMix(ink.face, "#FFFFFF", 0.1), 0.9 * up, cam.hit * (1 - 0.43 * up));
    arches(c, cam, x, ink.line === "#F2C93A" ? "#C6A6FF" : ink.line, [0.15, 0.21, 0.27].map((r) => cam.w * (r + 0.02 * throb) * up), 0.9 * up);
  }
  for (let lane = 0; lane < lanes; lane++) lastPulse(c, cam, lane, lanes, keep, still ? 9999 : ms);
  waveform(c, cam, snapped >= 0 ? inkOf(snapped).line : "#46D3F5", cam.hit * (snapped >= 0 ? 0.483 : 0.557), ms, still);
  if (snapped >= 0) brokenString(c, cam, snapped, lanes, inkOf(snapped), ms, still);
}

/* ------------------------------------------------------------------ the frame */

/** Paints the pixels, and hands back the finish's smooth light to lay over them. */
function frame(pass: PixelPass, state: BeatState, cam: SignalCam, end: SignedEnd | null, seen: LaneSeen[]): ((over: Ctx) => void) | null {
  const { c, grid } = pass;
  const g = grid.g;
  const song = state.song!;
  const lanes = songLanes(song, state.tick + 1);
  const ms = end?.ms ?? 0;
  const won = Boolean(end?.won);
  const lost = Boolean(end && !end.won);
  const fever = state.fever ?? 0;
  const goldK = lost ? 0 : won ? 0 : fever > 0 ? Math.min(1, Math.min(fever, SONG_FEVER.ticks - fever + 4) / 14) : 0;
  const keep = lost ? lastLane(state, good) : -1;
  const snapped = lost && end!.cause === "hold" ? lastLane(state, (j, i) => j === BEAT_JUDGE_MISS && state.chart.holds[i]! > 0) : -1;
  const lit = (lane: number): number => {
    if (lost) return laneLit(lane, lanes, keep, state.misses <= 2 ? ms * 0.8 : ms);
    if (won) return 1;
    // A lane goes dark under a miss, and comes back.
    const s = seen[lane];
    if (!s || s.judge !== BEAT_JUDGE_MISS) return 1;
    const age = state.tick - s.tick;
    return age < 0 || age > 48 ? 1 : 0.25 + 0.75 * Math.max(0, (age - 26) / 22);
  };

  pass.still("sky", (p) => {
    backdrop(p, cam, false);
    ditherWash(p, grid, 0.28);
  });
  if (goldK > 0) {
    c.globalAlpha = goldK;
    pass.still("skyG", (p) => {
      backdrop(p, cam, true);
      ditherWash(p, grid, 0.28);
    });
    c.globalAlpha = 1;
  }
  city(pass, cam, state, false, 1 - goldK, 0);
  city(pass, cam, state, true, goldK, 0);
  c.globalCompositeOperation = "lighter";
  c.globalAlpha = 1 - goldK;
  if (goldK < 1) pass.still("spots", (p) => spotlights(p, cam, false));
  c.globalAlpha = goldK;
  if (goldK > 0) pass.still("spotsG", (p) => spotlights(p, cam, true));
  c.globalAlpha = 1;
  c.globalCompositeOperation = "source-over";

  // The floor: every lane lit, kept; a lane going dark is drawn over it.
  const floor = (gold: boolean) => (p: Ctx) => {
    for (let lane = 0; lane < lanes; lane++) laneFloor(p, cam, lane, lanes, inkOf(lane), gold, 1);
    p.globalCompositeOperation = "source-atop";
    ditherWash(p, grid, 0.28);
    p.globalCompositeOperation = "source-over";
    for (let i = 0; i <= lanes; i++) laneLine(p, cam, i, lanes, gold ? GOLD.line : lineInk(i, lanes).line, 1, g);
  };
  if (goldK < 1) pass.still(`floor${lanes}`, floor(false));
  if (goldK > 0) {
    c.globalAlpha = goldK;
    pass.still(`floorG${lanes}`, floor(true));
    c.globalAlpha = 1;
  }
  for (let lane = 0; lane < lanes; lane++) {
    const on = lit(lane);
    if (on >= 0.99) continue;
    c.globalAlpha = 1 - on;
    laneFloor(c, cam, lane, lanes, inkOf(lane), false, 0);
    c.globalAlpha = 1;
  }
  if (lost)
    for (let i = 0; i <= lanes; i++) {
      const near = Math.max(i > 0 ? lit(i - 1) : 0, i < lanes ? lit(i) : 0, i === 0 || i === lanes ? 0.6 : 0);
      laneLine(c, cam, i, lanes, inkMix("#1C2038", lineInk(i, lanes).line, 0.2 + 0.8 * near), 1, g);
    }

  // The light on struck and held lanes.
  const beamInk = (lane: number) => (goldK > 0.5 ? GOLD.line : inkOf(lane).line);
  const struck: number[] = [];
  for (let lane = 0; lane < lanes; lane++) {
    const s = seen[lane];
    const age = s && good(s.judge) ? state.tick - s.tick : 99;
    const held = (state.holding[lane] ?? -1) >= 0;
    struck[lane] = held ? 1 : Math.min(1, Math.max(0, 1.5 - age / 12));
    if (!end && struck[lane]! > 0) laneBeam(c, cam, lane, lanes, beamInk(lane), struck[lane]!);
  }

  if (won) winGlow(c, cam, lanes, ms, end!.still);
  if (lost && keep >= 0) laneBeam(c, cam, keep, lanes, inkOf(keep).line, 0.82 * (end!.still ? 1 : ease((ms - 150) / 900)), 0);

  // The tiles, the far ones first. After the end whatever was still falling slides on past the line.
  const tiles = tilesOf(state, cam);
  if (!end) for (const t of tiles.reverse()) drawTile(c, cam, t, g);
  else if (lost && ms < 900 && !end.still) {
    const fall = beatFallOf(state);
    const slid = (ms * 60) / 1000;
    let shown = 0;
    for (let i = state.judged.length - 1; i >= 0 && shown < lanes; i--) {
      if (state.judged[i] !== BEAT_JUDGE_MISS || state.chart.lanes[i] === keep) continue;
      const y = signalY(cam, Math.min(20, 9 + shown * 5) - slid, fall);
      if (y < cam.h + 40) drawTile(c, cam, { index: i, lane: state.chart.lanes[i]!, lanes, y, tail: y, hold: false, held: false, swipe: state.chart.swipes?.[i] ?? 0, link: null, missed: ms > 260 }, g);
      shown += 1;
    }
  }
  // The line and the keys.
  c.fillStyle = "#080B1C";
  c.fillRect(0, cam.hit, cam.w, cam.h - cam.hit);
  c.fillStyle = lost ? "#8FA3C8" : goldK > 0.5 || won ? "#FFF6D8" : "#F1F4FF";
  c.fillRect(0, cam.hit - g / 2, cam.w, g);
  for (let lane = 0; lane < lanes; lane++) {
    const on = won ? (end!.still ? 1 : ease((ms - lane * 140) / 260)) : lost ? (lane === keep ? 0.75 : 0) : Math.min(1, struck[lane]! * 1.2);
    key(c, cam, lane, lanes, won ? { ...inkOf(lane), face: "#FFF04A" } : inkOf(lane), on, lost || lit(lane) < 0.99 ? (1 - lit(lane)) * (lost ? 0.1 : 0.9) : 0, g, won ? "#FFF26A" : undefined);
    if (lost && on > 0) {
      c.save();
      c.globalCompositeOperation = "lighter";
      halo(c, ((lane + 0.5) * cam.w) / lanes, cam.hit, (cam.w / lanes) * 0.7, inkOf(lane).face, 0.9);
      halo(c, ((lane + 0.5) * cam.w) / lanes, cam.hit, (cam.w / lanes) * 0.24, "#FFFFFF", 0.7);
      c.restore();
    }
    const s = seen[lane];
    if (!end && s && good(s.judge)) strikeBurst(c, cam, lane, lanes, inkOf(lane), (state.tick - s.tick) / 18, g);
    else if (!end && (state.holding[lane] ?? -1) >= 0) strikeBurst(c, cam, lane, lanes, inkOf(lane), 0.35 + 0.15 * (reducedMotion() ? 0 : Math.sin(state.tick / 3)), g);
  }

  if (won) winFog(c, cam, lanes, ms, end!.still);
  if (!end) {
    const choice = pillsOf(state, cam);
    if (choice) for (const p of choice.pills) pillArt(c, p, choice.from, choice.to, choice.lanes, g);
    return null;
  }
  return won ? (over) => winLight(over, cam, lanes, ms, end.still) : (over) => lossLight(over, cam, lanes, keep, snapped, ms, end.still);
}

/** A beatRev 16 round in the box's CSS px. */
export function drawBeatSignal(ctx: Ctx, state: BeatState, size: CanvasSize): void {
  const cam = signalCam(size.width, size.height);
  const ended = state.tick >= SONG_RUN_TICKS;
  const end = signedEnd(ctx, "beat", ended, state.tick, () => beatOutcome(state), BEAT_FINISH_MS);
  const seen = laneSeen(ctx, state);
  noteHud({ label: "COMBO", value: String(state.combo), main: true });
  noteHud({ label: "CHOICES", value: `+${beatSongPoints(state).choices}`, gold: true });
  let light: ((over: Ctx) => void) | null = null;
  pixelStage(ctx, "beat", size.width, size.height, arcadeReducedEffects() ? 0 : 0.5, (pass) => void (light = frame(pass, state, cam, end, seen)));

  if (!end) {
    const lanes = songLanes(state.song!, state.tick + 1);
    seen.forEach((s, lane) => {
      const age = s ? state.tick - s.tick : 99;
      const text = s ? WORDS[s.judge] : undefined;
      if (!text || age < 0 || age >= 26 || lane >= lanes) return;
      word(ctx, cam, lane, lanes, text, Math.min(1, (26 - age) / 9), reducedMotion() ? 0 : Math.min(3, age / 2));
    });
    const choice = pillsOf(state, cam);
    if (choice)
      for (const p of choice.pills) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, p.lit + 0.12);
        ctx.font = `700 16px Archivo, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = p.side === SONG_BLUE ? "#A9D4FF" : "#FFE98E";
        ctx.fillText(p.side === SONG_BLUE ? "Standard" : "Advanced", p.x + p.w / 2, PILL_Y + 19);
        ctx.restore();
      }
    return;
  }
  if (light) {
    ctx.save();
    (light as (over: Ctx) => void)(ctx);
    ctx.restore();
  }
  boxDim(ctx, end, size.width, size.height);
  bankedSign(ctx, end, size.width, size.height);
}
