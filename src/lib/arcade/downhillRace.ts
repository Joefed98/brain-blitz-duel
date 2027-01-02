/**
 * Downhill's race (downhillRev 5, 31 Dec 2026; docs/build-dec-2026/races-final-dec31.md, drawn in
 * docs/design/mockups-dec-2026/races/downhill/): the skis and the mountain. downhill.ts owns the stamp, the state the app reads and
 * the scoring; what is here is the course dealt from the seed and one tick of a skier with weight.
 *
 * The skis. He runs on two edges. The lean asked for (−64 … 64, the finger) is where the edge is going, never where it is: the
 * edge rolls after it, and a rolled edge bends the skis into an arc that keeps its speed. Ask for much more edge than he has
 * (a jerked finger) and the skis are thrown: they turn quicker, scrape for a while and pay for it. The faster he goes the
 * wider the arc, as the snow holds only so much; the last fifth of the lean scrubs a little speed.
 *
 * The poles and the crouch are one movement, as they are on snow: down (the finger's drag down, ACT 2) and up (its lift, ACT 3).
 * Down while he is slow and running straight drives both poles into the snow, and lifting soon after finishes the drive. It pays in
 * full once the arms have had time to come back, and nothing at all when jabbed. Down and held folds him into the tuck. Down just before
 * a roll's lip soaks the lip up, so he stays low.
 *
 * The gates. His boots go inside the pole. Leaning over it he knocks it flat with his arm and is a little quicker for it; upright, it
 * stops him. Boots outside it miss the gate: two seconds on the clock at once. A fall costs all his speed and a hold.
 *
 * Integer maths only: places in 1/256 px (20 px a metre), speeds in 1/65,536 px a tick, angles in 1/65,536 radian, the edge in
 * 1/4,096. Products stay under 2^53. No floats kept, no wall clock, the engine's PRNG for the deal.
 */
import type { Level } from "@/lib/levels/levels";
import { rngBelow } from "./engine";

/** Pixels a metre, and the course's centre line (downhill.ts DH_START_X: it is not imported, so neither file waits on the other). */
const M = 20;
const MID = 195;
/** One metre a second: in 1/65,536 px a tick. */
export const DR_MS = 21845;
/** One metre a second a second, as a gain a tick. */
const ACC = 364;

/* ================================ Trial values (Joe tunes these) ================================ */

/** The race's clock (ticks: 90 s). Missed gates run it down too. */
export const DR_RUN_TICKS = 90 * 60;
/** A missed gate (ticks: 2 s). */
export const DR_MISS_TICKS = 120;
/** A fall's hold (ticks), growing with each fall: 0.5 s to 1.5 s. */
export const DR_HOLDS = [30, 45, 60, 75, 90] as const;
/** Back on his feet he runs at this (1/65,536 px a tick: 3 m/s), and cannot fall again for this long (ticks). */
export const DR_UP_SPEED = 3 * DR_MS;
export const DR_SAFE_TICKS = 60;
/** The piste: he stays this far (px) each side of the centre line. The nets stand a shoulder further out. */
export const DR_HALF = 432;
/** The skier's half width at the shoulders (px), as drawn. */
export const DR_BODY = 8;
/** How much further a full lean carries his shoulder over the pole (px). */
export const DR_LEAN_REACH = 12;
/** The least edge towards a pole (1/4,096) that takes it on the arm; less, and it stops him. */
export const DR_BLOCK_EDGE = 560;
/** What a pole knocked flat gives (1/65,536 px a tick: 0.55 m/s). */
export const DR_BLOCK_GAIN = 12015;

/** Edge rolled (carved) and thrown (skidded), 1/4,096 a tick. */
export const DR_ROLL = 200;
export const DR_THROW = 512;
/** Asked for this much more edge than he has, he throws the skis (1/4,096). */
export const DR_JERK = 3200;
/** A thrown ski scrapes this long (ticks). */
export const DR_SKID_TICKS = 25;
/** Slower than this (6 m/s) nothing skids. */
const SKID_FROM = 6 * DR_MS;
/** What the snow takes from a scrape, a tick (5.4 m/s²). */
const SKID_LOSS = 1966;
/** Full edge at speed: the lean past this (1/4,096) scrubs, up to SCRUB a tick (2 m/s²) at full. */
const SCRUB_FROM = 3300;
const SCRUB = 728;
/** Tucked, the skis bend this much of the way (1/256). */
export const DR_TUCK_TURN = 115;

/** Drag: standing and tucked. */
const DRAG_UP = 965;
const DRAG_TUCK = 545;

/** The push: from this many ticks after the last one the arms are back and it pays in full; sooner than DR_ARMS nothing. */
export const DR_ARMS = 28;
export const DR_BEAT = 35;
export const DR_BEAT_LATE = 50;
/** A slow, single push still pays this much of a full one (1/64). */
export const DR_LONE = 38;
/** A full push's speed at a standstill (1.8 m/s), falling to none at DR_PUSH_TOP (9.5 m/s). */
export const DR_PUSH = 39321;
export const DR_PUSH_TOP = 207527;
/** The drive: the press's share over its ticks and the follow-through's on the lift (1/64 each, summing to 64). */
const PRESS = [2, 5, 8, 9, 8, 6, 3, 1] as const;
const FOLLOW = [5, 6, 5, 4, 2] as const;
/** Lifted within this many ticks of going down, the arms follow through; held longer, it was a tuck. */
export const DR_FOLLOW_TICKS = 18;
/** Down this many ticks he is folded: the tuck's drag and turn. */
export const DR_FOLD = 9;

/** Gone down at most this many ticks before the lip, he soaks it up. */
export const DR_LIP_TICKS = 24;
/** His legs reach down for the snow over this many ticks: how much of the drop they take, gone down fresh and just folded (1/256). */
export const DR_REACH = 10;
const REACH_LOW = 330;
const REACH_FOLD = 90;
/** Under this speed (11 m/s) a lip lifts nobody. */
const LIP_FROM = 11 * DR_MS;

/* ================================ Levels ================================ */

/** A level's mountain, as plain data. Lengths in decimetres (0.1 m), slopes in metres down for each 1,000 along. */
export interface DownhillRaceLevel {
  /** The slopes' share (1,000 = as drawn): the level's base speed. */
  steep: number;
  /** The wide gates: how many, the metres between them, across from the middle, and half the gate. */
  wide: readonly [number, number, number, number];
  /** The chute's gates, in the same order. */
  chute: readonly [number, number, number, number];
  /** The slalom's. */
  slalom: readonly [number, number, number, number];
  /** Half of the gates over the rolls and of the way round the trees. */
  rollHalf: number;
  roundHalf: number;
  /** The rolls' lips: how much of the slope each takes and gives back (1/1,000), [least, most]. */
  lip: readonly [number, number];
  /** The village's run in. */
  village: number;
  /** How much of its place a gate may be dealt off (1/100). */
  loose: number;
  /** downhillRev 6: the way round the trees: how many gates, and how far from the middle the near and the far ones stand (on downhillRev 5 two fewer than the chute's, at 105 and 168). */
  round?: readonly [number, number, number];
}

export const DOWNHILL_LEVELS_V5: Readonly<Record<Level, DownhillRaceLevel>> = {
  easy: { steep: 900, wide: [7, 470, 65, 46], chute: [5, 440, 45, 38], slalom: [12, 170, 20, 25], rollHalf: 42, roundHalf: 48, lip: [130, 160], village: 3100, loose: 10 },
  normal: { steep: 1050, wide: [7, 440, 75, 40], chute: [5, 420, 50, 34], slalom: [13, 155, 22, 22], rollHalf: 36, roundHalf: 44, lip: [150, 185], village: 3100, loose: 12 },
  hard: { steep: 1095, wide: [7, 430, 80, 38], chute: [6, 400, 53, 32], slalom: [13, 147, 23, 22], rollHalf: 33, roundHalf: 40, lip: [160, 200], village: 2500, loose: 14 },
  expert: { steep: 1150, wide: [7, 415, 84, 36], chute: [6, 380, 55, 31], slalom: [13, 140, 24, 21], rollHalf: 30, roundHalf: 36, lip: [170, 215], village: 1900, loose: 16 },
};

/**
 * downhillRev 6 (2 Jan 2027): the same skis on mountains that ask for more level by level: longer, with more gates, set closer, wider
 * across and narrower, and on Hard and Expert more of them round the trees. On downhillRev 5 a harder mountain was steeper, which made him
 * faster, and shorter, which took the harder course back again, so every level came out the same.
 */
export const DOWNHILL_LEVELS_V6: Readonly<Record<Level, DownhillRaceLevel>> = {
  easy: { steep: 1040, wide: [7, 480, 62, 48], chute: [5, 450, 46, 41], slalom: [12, 178, 20, 27], rollHalf: 42, roundHalf: 48, lip: [130, 160], village: 3500, loose: 10 },
  normal: { steep: 1060, wide: [10, 498, 68, 41], chute: [5, 437, 47, 39], slalom: [14, 166, 18, 25], rollHalf: 35, roundHalf: 42, lip: [155, 190], village: 2600, loose: 13 },
  hard: { steep: 1070, wide: [11, 495, 70, 39], chute: [5, 435, 48, 38], slalom: [17, 160, 18, 24], rollHalf: 32, roundHalf: 36, lip: [160, 200], village: 2400, loose: 14, round: [6, 95, 180] },
  expert: { steep: 1090, wide: [14, 485, 73, 38], chute: [6, 425, 49, 37], slalom: [17, 159, 18, 24], rollHalf: 30, roundHalf: 33, lip: [170, 215], village: 1700, loose: 16, round: [7, 90, 187] },
};
export const downhillRaceLevel = (level: Level, rev = 5): DownhillRaceLevel => (rev >= 6 ? DOWNHILL_LEVELS_V6 : DOWNHILL_LEVELS_V5)[level];

/* ================================ The deal ================================ */

export const DR_HUT = 0, DR_WIDE = 1, DR_ROLLS = 2, DR_PITCH = 3, DR_SLALOM = 4, DR_VILLAGE = 5;
export type DownhillPartKind = 0 | 1 | 2 | 3 | 4 | 5;
/** What the course calls its parts. */
export const DR_PART_NAMES = ["The hut", "The wide gates", "The rolls", "The pitch", "The slalom", "The village"] as const;

export interface DownhillRaceGate {
  x: number;
  y: number;
  /** Half the gate, centre to pole (px). */
  hw: number;
  part: number;
  /** A slalom gate: single poles, not panels. */
  pole?: 1;
  /** On one way of a fork only: 1 the near way, 2 the other. */
  way?: 1 | 2;
  /** It stands beside the next gate, level with it: either will do. */
  twin?: 1;
}
export interface DownhillLip {
  y: number;
  /** How much slope it takes before the lip (1/1,000 of a metre a metre); three quarters of it comes back just after. */
  k: number;
  /** The middle of it across the hill and half its width (px): past that it fades out over DR_LIP_FADE. */
  x: number;
  w: number;
}
export interface DownhillPart {
  kind: DownhillPartKind;
  y0: number;
  y1: number;
}
/** The stand of trees down the pitch, netted: a wedge from its nose, `w` px each side of `x` at its widest. */
export interface DownhillIsland {
  y0: number;
  y1: number;
  x: number;
  w: number;
  /** Which side the chute (way 1) is on: −1 left, 1 right. */
  chute: -1 | 1;
}
export interface DownhillRacePlan {
  gates: readonly DownhillRaceGate[];
  parts: readonly DownhillPart[];
  lips: readonly DownhillLip[];
  island: DownhillIsland;
  /** The slope at its bends (y px, metres down for each 1,000 along), straight between them and without the lips; and every DR_SLOPE_STEP px. */
  bends: readonly { y: number; g: number }[];
  slopes: readonly number[];
  finish: number;
}

/** From the first to the last of a run of swung gates (dm). */
const swingRun = (count: number, gap: number): number => gap * (count - 1) + Math.trunc((gap * 28) / 100);
export const DR_SLOPE_STEP = 30;
export const DR_LIP_FADE = 50;
/** The wedge at each end of the trees (px). */
export const DR_ISLAND_NOSE = 260;
/** A lip's shape: slope taken and given back at places from it (px, 1/256 of `k`). Its two halves weigh the same, so the hill past it is where it was. */
const LIP_SHAPE = [[-160, 0], [0, -256], [80, 192], [320, 0]] as const;
export const DR_LIP_BEFORE = 160;
export const DR_LIP_AFTER = 320;

/** The whole mountain, from the seed and the level alone. The hut opens it and the village ends it; the four parts between come in a dealt order, each mirrored or not and every gate dealt off its place. */
export function downhillRaceDeal(seed: number, levelName: Level, rev = 5): DownhillRacePlan & { rng: number } {
  const lv = downhillRaceLevel(levelName, rev);
  let rng = (seed ^ 0x5d5e) | 0;
  const below = (n: number): number => {
    const r = rngBelow(rng, n);
    rng = r.state;
    return r.value;
  };
  const between = (lo: number, hi: number) => lo + below(hi - lo + 1);
  /** `v` dealt up to the level's looseness either side. */
  const about = (v: number) => {
    const by = Math.trunc((v * lv.loose) / 100);
    return v + between(-by, by);
  };
  const px = (dm: number) => dm * 2;

  const order: DownhillPartKind[] = [DR_WIDE, DR_ROLLS, DR_PITCH, DR_SLALOM];
  for (let i = 3; i > 0; i--) {
    const j = below(i + 1);
    const t = order[i]!;
    order[i] = order[j]!;
    order[j] = t;
  }
  const gates: DownhillRaceGate[] = [];
  const parts: DownhillPart[] = [];
  const lips: DownhillLip[] = [];
  const bends: [number, number][] = [];
  let island: DownhillIsland = { y0: 0, y1: 0, x: 0, w: 0, chute: -1 };
  let y = 0;
  /** A part `len` dm long with these slopes (share of its length in 1/100, slope). */
  const part = (kind: DownhillPartKind, len: number, slopes: readonly (readonly [number, number])[], set: (i: number, top: number, bottom: number) => void) => {
    const y1 = y + px(len);
    for (const [at, g] of slopes) bends.push([y + Math.trunc((px(len) * at) / 100), Math.trunc((g * lv.steep) / 1000)]);
    set(parts.length, y, y1);
    parts.push({ kind, y0: y, y1 });
    y = y1;
  };
  /** Gates swung from side to side of `mid` (dm), the middle wandering a little. One gap is long, so the beat breaks somewhere. The run is the same length whatever is dealt. */
  const swing = (i: number, top: number, from: number, [count, gap, across, half]: readonly [number, number, number, number], mid: number, more: Partial<DownhillRaceGate>, wander: number): void => {
    let side = below(2) ? 1 : -1;
    const long = 1 + below(count - 1);
    const at = [0];
    for (let n = 1; n < count; n++) at.push(at[n - 1]! + Math.trunc((about(gap) * (n === long ? 128 : 100)) / 100));
    for (let n = 0; n < count; n++) {
      const m = mid + (wander ? between(-wander, wander) : 0);
      gates.push({ x: MID + px(m + side * about(across)), y: top + px(from + Math.trunc((at[n]! * swingRun(count, gap)) / at[count - 1]!)), hw: px(half), part: i, ...more });
      side = -side;
    }
  };

  part(DR_HUT, 760, [[0, 55], [30, 85], [100, 180]], (i, top) => gates.push({ x: MID, y: top + px(620), hw: px(50), part: i }));
  for (const kind of order) {
    const flip = below(2) ? 1 : -1;
    if (kind === DR_WIDE) {
      const len = 400 + swingRun(lv.wide[0], lv.wide[1]) + 300;
      part(kind, len, [[0, 200], [50, 230], [100, 200]], (i, top) => swing(i, top, 400, lv.wide, 0, {}, 25));
    } else if (kind === DR_ROLLS) {
      part(kind, 2300, [[0, 170], [40, 200], [100, 215]], (i, top) => {
        const at = [between(280, 340), between(1040, 1140), between(1760, 1840)];
        for (const [n, a] of at.entries()) {
          const over: DownhillRaceGate = { x: MID + px(flip * ((n % 2 ? 1 : -1) * between(25, 50) - 25)), y: top + px(a), hw: px(lv.rollHalf), part: i, way: 1 };
          const round: DownhillRaceGate = { x: MID + px(flip * between(140, 165)), y: top + px(a), hw: px(lv.roundHalf), part: i, way: 2 };
          gates.push({ ...over, twin: 1 }, round);
        }
        for (const a of [between(600, 700), between(1330, 1430), between(2020, 2090)]) lips.push({ y: top + px(a), k: Math.trunc((between(lv.lip[0], lv.lip[1]) * lv.steep) / 1000), x: MID + px(flip * -25), w: px(95) });
      });
    } else if (kind === DR_PITCH) {
      const last = 420 + swingRun(lv.chute[0], lv.chute[1]);
      const len = last + 330;
      part(kind, len, [[0, 230], [18, 350], [78, 350], [100, 220]], (i, top, bottom) => {
        const first = gates.length;
        const mid = 75;
        // The chute: swung gates down the narrow side; the way round: fewer, wider and further.
        swing(i, top, 420, lv.chute, -flip * mid, { way: 1 }, 0);
        const [rounds, near, far] = lv.round ?? [lv.chute[0] - 2, 105, 168];
        for (let n = 0; n < rounds; n++) gates.push({ x: MID + px(flip * (n % 2 ? between(far - 8, far + 7) : between(near - 10, near + 10))), y: top + px(500 + Math.trunc(((last - 500) * n) / (rounds - 1)) + between(-20, 20)), hw: px(lv.roundHalf), part: i, way: 2 });
        // The chute's inner poles stand clear of the trees' net.
        const trees = MID + px(flip * 26), clear = px(17) + 8;
        for (const g of gates.slice(first)) if (g.way === 1 && (g.x - trees) * -flip < g.hw + clear) g.x = trees - flip * (g.hw + clear);
        const mine = gates.splice(first).sort((a, b) => a.y - b.y || a.x - b.x);
        gates.push(...mine);
        island = { y0: top + px(230), y1: bottom - px(230), x: trees, w: px(17), chute: flip > 0 ? -1 : 1 };
      });
    } else {
      const len = 260 + swingRun(lv.slalom[0], lv.slalom[1]) + 220;
      part(kind, len, [[0, 195], [100, 190]], (i, top) => swing(i, top, 260, lv.slalom, 0, { pole: 1 }, 6));
    }
  }
  part(DR_VILLAGE, lv.village, [[0, 175], [60, 150], [100, 100]], (i, top) => {
    const side = below(2) ? 1 : -1;
    const n = 3;
    for (let k = 0; k < n; k++) gates.push({ x: MID + px((k % 2 ? -side : side) * between(30, 60)), y: top + px(Math.trunc((lv.village * (17 + k * 24)) / 100) + between(-60, 60)), hw: px(50), part: i });
    lips.push({ y: top + px(Math.trunc((lv.village * 74) / 100) + between(-30, 40)), k: Math.trunc((between(lv.lip[0], lv.lip[1]) * lv.steep) / 1150), x: MID, w: px(170) });
  });
  const slopes: number[] = [];
  let b = 0;
  for (let at = 0; at <= y + 2 * DR_SLOPE_STEP; at += DR_SLOPE_STEP) {
    while (b < bends.length - 2 && at >= bends[b + 1]![0]) b++;
    const [ya, ga] = bends[b]!, [yb, gb] = bends[b + 1]!;
    slopes.push(at >= yb ? gb : ga + Math.trunc(((gb - ga) * (at - ya)) / Math.max(1, yb - ya)));
  }
  return { gates, parts, lips, island, bends: bends.map(([at, g]) => ({ y: at, g })), slopes, finish: y, rng };
}

/** How much of lip `l` is under a skier at `x` (px): 0 … 256. */
export function downhillLipShare(l: DownhillLip, x: number): number {
  const out = (x < l.x ? l.x - x : x - l.x) - l.w;
  return out <= 0 ? 256 : out >= DR_LIP_FADE ? 0 : Math.trunc((256 * (DR_LIP_FADE - out)) / DR_LIP_FADE);
}
/** What a lip does to the slope `d` px past it (1/1,000), at its middle. */
export function downhillLipSlope(l: DownhillLip, d: number): number {
  if (d <= -DR_LIP_BEFORE || d >= DR_LIP_AFTER) return 0;
  for (let i = 1; i < LIP_SHAPE.length; i++) {
    const [b, vb] = LIP_SHAPE[i]!;
    if (d <= b) {
      const [a, va] = LIP_SHAPE[i - 1]!;
      return Math.trunc((l.k * (va + Math.trunc(((vb - va) * (d - a)) / (b - a)))) / 256);
    }
  }
  return 0;
}
/** The slope under the skis (metres down for each 1,000 along) at a place (px). */
export function downhillRaceSlope(p: Pick<DownhillRacePlan, "slopes" | "lips">, x: number, y: number): number {
  const last = p.slopes.length - 1;
  const i = Math.max(0, Math.min(last - 1, Math.trunc(y / DR_SLOPE_STEP)));
  const a = p.slopes[i]!;
  let g = a + Math.trunc(((p.slopes[i + 1]! - a) * (y - i * DR_SLOPE_STEP)) / DR_SLOPE_STEP);
  for (const l of p.lips) {
    const d = y - l.y;
    if (d > -DR_LIP_BEFORE && d < DR_LIP_AFTER) g += Math.trunc((downhillLipSlope(l, d) * downhillLipShare(l, x)) / 256);
  }
  return g;
}
/** Half the trees' width at `y` (px), 0 past either end. */
export function downhillIslandAt(is: DownhillIsland, y: number): number {
  if (y <= is.y0 || y >= is.y1) return 0;
  return Math.trunc((is.w * Math.min(DR_ISLAND_NOSE, y - is.y0, is.y1 - y)) / DR_ISLAND_NOSE);
}

/* ================================ The skier ================================ */

/** What happened on a tick (bits; display and the players read them). */
export const DR_EV = { gate: 1, miss: 2, block: 4, fall: 8, push: 16, jab: 32, skid: 64, off: 128, land: 256, net: 512, split: 1024, up: 2048, clip: 4096 } as const;

/** The skier's body: every number the race is decided on, all integers. */
export interface SkiBody {
  /** Across and down the hill, 1/256 px. */
  x: number;
  y: number;
  /** Speed along the skis, 1/65,536 px a tick. */
  v: number;
  /** Where the skis point, 1/65,536 radian off the fall line (+ right). */
  th: number;
  /** The edge he is on, 1/4,096 (+ right), and the one asked for. */
  edge: number;
  ask: number;
  /** 1 while the skis are being thrown across, and the scrape's ticks left. */
  thrown: number;
  skid: number;
  /** Ticks he has been down (0 standing), and since he last went down. */
  down: number;
  since: number;
  /** The push being driven: its worth (0 … 64), its tick, and the follow-through's tick (0 none). */
  worth: number;
  press: number;
  follow: number;
  /** Ticks off the snow (0 on it), his height over it (1/256 px) and his fall (1/65,536 px a tick, down). */
  air: number;
  h: number;
  w: number;
  /** 1 if he soaked the last lip up. */
  low: number;
  /** 1 if he took it folded. */
  fold: number;
  /** A fall's ticks left, the ticks he cannot fall for, and the falls so far. */
  hold: number;
  safe: number;
  falls: number;
  /** The next gate, and the last one crossed (−1 none). */
  next: number;
  gate: number;
  lip: number;
  /** The way down the pitch: 0 not yet, 1 the chute, 2 round the trees. */
  way: number;
  /** The side of the last pole or net met. */
  side: number;
  /** Counts: gates taken, missed, poles knocked flat, pushes that paid in full and in part, jabs, skids, lips soaked up. */
  taken: number;
  missed: number;
  blocks: number;
  full: number;
  part: number;
  jabs: number;
  skids: number;
  lows: number;
  /** Where on the gate's line he last crossed (px off its middle). */
  off: number;
  onNet: number;
}
export function skiStart(): SkiBody {
  return { x: MID * 256, y: 0, v: 0, th: 0, edge: 0, ask: 0, thrown: 0, skid: 0, down: 0, since: 999, worth: 0, press: 0, follow: 0, air: 0, h: 0, w: 0, low: 0, fold: 0, hold: 0, safe: 0, falls: 0, next: 0, gate: -1, lip: 0, way: 0, side: 0, taken: 0, missed: 0, blocks: 0, full: 0, part: 0, jabs: 0, skids: 0, lows: 0, off: 0, onNet: 0 };
}

const abs = (v: number) => (v < 0 ? -v : v);
const Q = 65536;
/** Sine and cosine of an angle within ±1.4 radians, 1/65,536 (integer series). */
export function skiSin(th: number): number {
  const s2 = Math.trunc((th * th) / Q);
  const t3 = Math.trunc((th * s2) / Q);
  const t5 = Math.trunc((t3 * s2) / Q);
  const t7 = Math.trunc((t5 * s2) / Q);
  return th - Math.trunc(t3 / 6) + Math.trunc(t5 / 120) - Math.trunc(t7 / 5040);
}
export function skiCos(th: number): number {
  const t2 = Math.trunc((th * th) / Q);
  const t4 = Math.trunc((t2 * t2) / Q);
  const t6 = Math.trunc((t4 * t2) / Q);
  const t8 = Math.trunc((t6 * t2) / Q);
  return Q - Math.trunc(t2 / 2) + Math.trunc(t4 / 24) - Math.trunc(t6 / 720) + Math.trunc(t8 / 40320);
}
/** The furthest the skis turn off the fall line (1.25 radians). */
const TH_MAX = 81920;
/** The speed the snow's grip takes over from the ski's own bend at (14 m/s). */
const GRIP_FROM = 14 * DR_MS;

/** Slower than this (1.2 m/s) with the poles idle he shuffles. */
const SHUFFLE = 26214;

/** What a push that comes `since` ticks after the last one is worth (0 … 64). */
export function skiPushWorth(since: number): number {
  if (since < DR_ARMS) return 0;
  if (since < DR_BEAT) return Math.trunc((64 * (since - DR_ARMS + 1)) / (DR_BEAT - DR_ARMS + 1));
  if (since <= DR_BEAT_LATE) return 64;
  return Math.max(DR_LONE, 64 - (since - DR_BEAT_LATE));
}

/** One tick. Changes `q` and returns what happened (DR_EV). `act`: 0 nothing, 2 down, 3 up. */
export function skiTick(p: DownhillRacePlan, q: SkiBody, act: number): number {
  let ev = 0;
  q.since += 1;
  /* ---- the crouch and the poles */
  if (act === 2 && !q.down) {
    q.down = 1;
    if (!q.air && !q.hold && q.v < DR_PUSH_TOP) {
      const worth = skiPushWorth(q.since);
      if (worth) {
        q.worth = worth;
        q.press = 1;
        q.follow = 0;
        ev |= DR_EV.push;
        if (worth === 64) q.full += 1;
        else q.part += 1;
      } else {
        // The arms were not back: the drive that was under way is lost too.
        q.worth = 0;
        q.press = 0;
        q.follow = 0;
        q.jabs += 1;
        ev |= DR_EV.jab;
      }
    }
    q.since = 0;
  } else if (act === 3 && q.down) {
    if (q.worth && q.since <= DR_FOLLOW_TICKS) q.follow = 1;
    q.down = 0;
  } else if (q.down) q.down += 1;

  if (q.hold > 0) {
    q.hold -= 1;
    if (q.hold === 0) {
      q.v = DR_UP_SPEED;
      q.safe = DR_SAFE_TICKS;
      ev |= DR_EV.up;
    }
    return ev;
  }
  if (q.safe > 0) q.safe -= 1;

  const xp = Math.trunc(q.x / 256), yp = Math.trunc(q.y / 256);
  const slope = downhillRaceSlope(p, xp, yp);
  const tucked = q.down >= DR_FOLD;
  const cos0 = skiCos(q.th);
  const u = Math.trunc(q.v / 64);
  const drag = Math.trunc((u * u * (tucked ? DRAG_TUCK : DRAG_UP)) / 67108864);

  /* ---- the edge goes where it is asked: rolled, or thrown */
  const gap = q.ask - q.edge;
  if (q.air || q.v < SKID_FROM) q.thrown = 0;
  else if (abs(gap) > DR_JERK && !q.thrown) {
    q.thrown = 1;
    if (!q.skid) {
      q.skids += 1;
      ev |= DR_EV.skid;
    }
  } else if (abs(gap) < 400) q.thrown = 0;
  const rate = q.thrown ? DR_THROW : DR_ROLL;
  q.edge += abs(gap) <= rate ? gap : gap > 0 ? rate : -rate;
  if (q.thrown) q.skid = DR_SKID_TICKS;

  if (q.air) {
    /* ---- off the snow: he falls as anything falls, and the skis bite nothing */
    q.v += Math.trunc((3571 * slope * 35) / 100000) - Math.trunc((drag * 9) / 10);
    q.w += 3571;
    const along = Math.trunc((q.v * cos0) / Q);
    // Over the lip his legs reach down after the snow as it falls away.
    if (q.air <= DR_REACH) q.w += Math.trunc((Math.trunc((along * p.lips[q.lip - 1]!.k) / 1000) * (q.low ? REACH_LOW : q.fold ? REACH_FOLD : 0)) / (256 * DR_REACH));
    q.air += 1;
    q.h += Math.trunc((Math.trunc((along * slope) / 1000) - q.w) / 256);
    if (q.h <= 0 && q.air <= DR_REACH) {
      // Still going over it: the snow holds him up until it drops away.
      q.h = 0;
      q.w = Math.min(q.w, Math.trunc((along * slope) / 1000));
    } else if (q.h <= 0) {
      const hard = Math.max(0, q.w - Math.trunc((along * slope) / 1000));
      q.air = 0;
      q.h = 0;
      q.w = 0;
      ev |= DR_EV.land;
      // Landing takes what his legs do not: up to a ninth of his speed, and nothing to speak of when he stayed low.
      q.v -= Math.trunc((q.v * Math.min(110, Math.trunc((hard * 18) / DR_MS))) / 1000);
    }
  } else {
    /* ---- the arc */
    let turn = q.v < GRIP_FROM ? Math.trunc((q.v * q.edge) / 1064960) : Math.trunc((q.edge * 87381) / Math.max(1, q.v));
    if (tucked) turn = Math.trunc((turn * DR_TUCK_TURN) / 256);
    let loss = 0;
    if (q.skid > 0) {
      q.skid -= 1;
      turn = Math.trunc((turn * 207) / 128);
      loss = q.v >= 12 * DR_MS ? SKID_LOSS : Math.trunc((SKID_LOSS * q.v) / (12 * DR_MS));
    } else if (q.v > GRIP_FROM && abs(q.edge) > SCRUB_FROM) loss = Math.trunc((SCRUB * (abs(q.edge) - SCRUB_FROM)) / (4096 - SCRUB_FROM));
    // Flat skis come round to the fall line; an edge holds them off it.
    const home = Math.trunc((q.th * (8 - Math.trunc((abs(q.edge) * 6) / 4096))) / 1024);
    q.th = Math.max(-TH_MAX, Math.min(TH_MAX, q.th + turn - home));
    /* ---- the drive */
    if (q.press) {
      q.v += Math.trunc((Math.trunc((DR_PUSH * q.worth * PRESS[q.press - 1]!) / 4096) * Math.max(0, DR_PUSH_TOP - q.v)) / DR_PUSH_TOP);
      q.press = q.press >= PRESS.length ? 0 : q.press + 1;
      q.th = Math.trunc((q.th * 250) / 256);
    }
    if (q.follow) {
      q.v += Math.trunc((Math.trunc((DR_PUSH * q.worth * FOLLOW[q.follow - 1]!) / 4096) * Math.max(0, DR_PUSH_TOP - q.v)) / DR_PUSH_TOP);
      q.follow = q.follow >= FOLLOW.length ? 0 : q.follow + 1;
      if (!q.follow) q.worth = 0;
    }
    q.v += Math.trunc((3571 * Math.trunc((slope * cos0) / Q)) / 1000) - 125 - drag - loss;
    // Stopped on the flat he shuffles.
    if (q.v < SHUFFLE && q.since > 72) q.v += 291;
  }
  if (q.v < 0) q.v = 0;

  const x0 = q.x, y0 = q.y;
  q.y += Math.trunc((Math.trunc(q.v / 256) * skiCos(q.th)) / Q);
  q.x += Math.trunc((Math.trunc(q.v / 256) * skiSin(q.th)) / Q);

  /* ---- the nets */
  let net = 0;
  const lo = (MID - DR_HALF) * 256, hi = (MID + DR_HALF) * 256;
  if (q.x < lo) (q.x = lo), (net = -1);
  else if (q.x > hi) (q.x = hi), (net = 1);
  else {
    const half = downhillIslandAt(p.island, Math.trunc(q.y / 256));
    if (half) {
      const d = q.x - p.island.x * 256, keep = (half + DR_BODY) * 256;
      if (abs(d) < keep) {
        const s = abs(x0 - p.island.x * 256) > 256 ? (x0 < p.island.x * 256 ? -1 : 1) : d < 0 ? -1 : 1;
        q.x = p.island.x * 256 + s * keep;
        net = -s;
      }
    }
  }
  if (net) {
    // It turns him along itself and drags.
    if (net * q.th > 0) q.th = Math.trunc((q.th * 200) / 256);
    q.v = Math.max(0, q.v - 9 * ACC);
    q.side = net;
    if (!q.onNet) ev |= DR_EV.net;
  }
  q.onNet = net;
  if (!q.way && q.y >= p.island.y0 * 256) q.way = (q.x < p.island.x * 256 ? -1 : 1) === p.island.chute ? 1 : 2;

  /* ---- a lip */
  const lip = p.lips[q.lip];
  if (lip && q.y >= lip.y * 256) {
    q.lip += 1;
    const share = downhillLipShare(lip, Math.trunc(q.x / 256));
    if (!q.air && q.v > LIP_FROM && share > 96) {
      const along = Math.trunc((q.v * skiCos(q.th)) / Q);
      q.low = q.down && q.since <= DR_LIP_TICKS ? 1 : 0;
      if (q.low) q.lows += 1;
      q.fold = q.down ? 1 : 0;
      // He goes where the lip points him.
      q.air = 1;
      q.h = 1;
      q.w = Math.trunc((along * downhillRaceSlope(p, Math.trunc(q.x / 256), lip.y)) / 1000);
      ev |= DR_EV.off;
    }
  }

  /* ---- the gates */
  for (;;) {
    let i = q.next;
    let g = p.gates[i];
    // A gate on the way not taken is not his.
    while (g && g.way && !g.twin && q.way && g.way !== q.way) g = p.gates[++i];
    q.next = i;
    if (!g || q.y < g.y * 256) break;
    const cross = x0 + (q.y === y0 ? 0 : Math.trunc(((q.x - x0) * (g.y * 256 - y0)) / (q.y - y0)));
    q.next = i + 1;
    if (g.twin) {
      const other = p.gates[i + 1]!;
      q.next = i + 2;
      if (abs(cross - other.x * 256) < abs(cross - g.x * 256)) (g = other), (i += 1);
    }
    q.gate = i;
    const o = cross - g.x * 256, out = abs(o), side = o < 0 ? -1 : 1;
    q.off = Math.trunc(o / 256);
    if (out > g.hw * 256) {
      q.missed += 1;
      ev |= DR_EV.miss;
      if (out < (g.hw + DR_BODY) * 256) ev |= DR_EV.clip;
      q.side = side;
      continue;
    }
    // His shoulder's reach towards the pole: his own half width, and more the further he leans over it.
    const toward = q.edge * side;
    const reach = DR_BODY * 256 + (toward > 0 ? Math.trunc((toward * DR_LEAN_REACH * 256) / 4096) : 0);
    if (out > g.hw * 256 - reach) {
      q.side = side;
      if (toward >= DR_BLOCK_EDGE || q.air || q.safe) {
        q.blocks += 1;
        ev |= DR_EV.block;
        if (toward >= DR_BLOCK_EDGE && !q.air && !q.skid) q.v += DR_BLOCK_GAIN;
      } else {
        // Upright into the pole: down he goes. The gate still counts, he is through it.
        q.taken += 1;
        q.hold = DR_HOLDS[Math.min(DR_HOLDS.length - 1, q.falls)]!;
        q.falls += 1;
        q.v = 0;
        q.th = 0;
        q.edge = 0;
        q.thrown = 0;
        q.skid = 0;
        q.press = 0;
        q.follow = 0;
        q.worth = 0;
        return ev | DR_EV.fall;
      }
    }
    q.taken += 1;
    ev |= DR_EV.gate;
  }
  return ev;
}
