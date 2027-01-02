/**
 * Roofbound, the lava sprint (flipRev 19): the cave. Six surfaces in a ring, 0 to 5 clockwise from the left foot (0 and 5 the floor, 1 and
 * 4 the walls, 2 and 3 the roof), and on them stretches of crystal and rough rock and seven kinds of danger. Dealt whole from the seed
 * and the level in stretches of different character, so that no cave can be learnt: one of each in an order of its own, then more, never
 * the same twice running and a vault at least every third.
 *
 * One surface is always left open (`open`, as it is dealt), so there is a way through every cave with no charge and no slide. The proved
 * deal (flipDealV19.server.ts) keeps only caves a run has been found home through. The last bit of a seed is the cave in a mirror.
 *
 * Whole numbers only. Laid out in sixteenths of a metre; a place is in 1/65536 m, as the sim has it.
 */
import { rngStep, rngValue } from "./engine";
import { FR_LEVELS, frLevelOf, type FrLevel, type FrTune } from "./flipRaceLevels";
export { FR_LEVEL_NAMES, FR_LEVELS, frLevelOf, type FrLevel } from "./flipRaceLevels";

/** One metre, in the sim's units. */
export const FR_M = 65536;
const S = 16,
  UNIT = FR_M / S;
/** What can be underfoot. From SPIKES on it is a danger. */
export const FR_ROCK = 0,
  FR_ROUGH = 1,
  FR_CRYSTAL = 2,
  FR_SPIKES = 3,
  FR_LAVA = 4,
  FR_WAVE = 5,
  FR_BOULDER = 6,
  FR_SHUT = 7,
  FR_CRACKED = 8,
  FR_BAR = 9;
export const FR_KINDS = ["rock", "rough", "crystal", "spikes", "lava", "wave", "boulder", "shut", "cracked", "bar"] as const;

export interface FrSpan {
  readonly id: number;
  readonly lane: number;
  readonly z0: number;
  readonly z1: number;
  readonly kind: number;
  /** Crystal only: how bright it already is where it begins (of 1000). */
  readonly hot: number;
}
export const FR_PARTS = ["open", "spikes", "low", "vault", "rocks", "flood", "narrow"] as const;
export type FrPartKind = (typeof FR_PARTS)[number] | "home";
export interface FrPart {
  readonly kind: FrPartKind;
  readonly z0: number;
  z1: number;
}
export interface FrCourse {
  readonly seed: number;
  readonly level: FrLevel;
  readonly tune: FrTune;
  /** The way home (1/65536 m). */
  readonly len: number;
  /** The surface he starts on. */
  readonly lane: number;
  readonly spans: readonly FrSpan[];
  readonly parts: readonly FrPart[];
}

export const frMod = (n: number): number => ((n % 6) + 6) % 6;
/** How many surfaces round the ring from one to another: 0 to 3. */
export const frRing = (a: number, b: number): number => {
  const d = Math.abs(a - b) % 6;
  return Math.min(d, 6 - d);
};

const ALL = [0, 1, 2, 3, 4, 5] as const;
const FLOOR = [0, 5] as const;
/** How long a stretch of each kind is (m). */
const SIZE: Record<(typeof FR_PARTS)[number], number> = { open: 120, spikes: 120, low: 110, vault: 130, rocks: 105, flood: 130, narrow: 120 };

function deal(seed: number, level: FrLevel): FrCourse {
  const T = FR_LEVELS[level];
  let rng = ((seed >>> 1) ^ 0x3f1a) | 0;
  const below = (n: number): number => {
    rng = rngStep(rng);
    return n <= 1 ? 0 : rngValue(rng) % n;
  };
  const pick = <V>(list: readonly V[]): V => list[below(list.length)]!;
  const chance = (pct: number): boolean => below(100) < pct;
  /** A length from `a` to `b` metres, in sixteenths; `gap` the same, closed up or opened out by the level. */
  const m = (a: number, b: number): number => a * S + below((b - a) * S + 1);
  const gap = (a: number, b: number): number => Math.floor((m(a, b) * T.gap) / 100);
  const raw: { lane: number; z0: number; z1: number; kind: number; hot: number }[] = [];
  const parts: { kind: FrPartKind; z0: number; z1: number }[] = [];
  const put = (lane: number, z0: number, z1: number, kind: number, hot = 0): void => {
    if (z1 > z0) raw.push({ lane: frMod(lane), z0, z1, kind, hot });
  };
  const others = (keep: readonly number[]): number[] => ALL.filter((l) => !keep.includes(l));
  const some = (list: readonly number[], n: number): number[] => {
    const left = [...list],
      out: number[] = [];
    while (out.length < n && left.length) out.push(left.splice(below(left.length), 1)[0]!);
    return out;
  };
  let z = 40 * S,
    open: number = pick(FLOOR);
  const first = open;
  const row = (at: number, deep: number, shut: readonly number[]): void => shut.forEach((l) => put(l, at, at + deep, FR_SPIKES));
  const bar = (l: number, at: number): void => put(l, at, at + 26, FR_BAR);
  const on = (): number => frMod(open + pick([-1, 1]) * (chance(T.twos) ? 2 : 1));

  /** Rows of teeth, with crystal between them. */
  function rows(len: number, a: number, b: number, hot: number): void {
    const end = z + len;
    let vein: { lane: number; z0: number; left: number; cracked: boolean } | null = null;
    while (z < end) {
      const next = on(),
        at = z + gap(a, b),
        taken = vein ? [vein.lane] : [];
      if (!vein && chance(hot)) {
        const lane = pick(others([open]));
        vein = { lane, z0: z + m(2, 5), left: 1 + below(3), cracked: chance(T.cracked) };
      } else if (chance(Math.floor((hot * 7) / 10))) put(pick(others([open, ...taken])), z + m(1, 5), at - S, FR_CRYSTAL);
      if (chance(55)) put(open, z + 4 * S, at - 2 * S, FR_ROUGH); // the lazy way through is the slow way
      const keep = vein?.lane ?? next;
      const shut = some(others([next, keep, frMod(next + pick([1, -1, 3]))]), T.shut);
      if (!shut.includes(open) && open !== next && open !== vein?.lane) shut[0] = open;
      if (vein) {
        vein.left--;
        if (vein.left < 0) {
          put(vein.lane, vein.z0, at, FR_CRYSTAL);
          if (vein.lane !== next && !shut.includes(vein.lane)) shut.push(vein.lane);
          vein = null;
        } else if (vein.cracked && vein.left === 0) put(vein.lane, at, at + 38, FR_CRACKED);
        else if (chance(T.bars)) bar(vein.lane, at + S);
      }
      row(at, m(3, 5), shut);
      open = next;
      z = at + 5 * S;
    }
    if (vein) put(vein.lane, vein.z0, z, FR_CRYSTAL);
  }

  const BUILD: Record<(typeof FR_PARTS)[number], (len: number) => void> = {
    open: (len) => rows(len, 32, 40, 85),
    spikes: (len) => rows(len, 24, 30, 60),
    /** Low bars right round: a few surfaces to slide under, teeth on the rest. */
    low(len) {
      const end = z + len;
      while (z < end) {
        const at = z + gap(26, 33),
          lanes = [open, frMod(open + 3), ...some(others([open, frMod(open + 3)]), 1)];
        if (chance(80)) put(open, z + 3 * S, at + 12 * S, FR_CRYSTAL);
        row(at, 3 * S, others(lanes));
        lanes.forEach((l) => bar(l, at + 11));
        z = at + 4 * S;
        if (!chance(60)) continue;
        const next = frMod(open + pick([-1, 1])),
          at2 = z + gap(24, 30);
        row(at2, 4 * S, [open, frMod(next + 3), frMod(next + 2)]);
        put(next, z + 6 * S, at2 + 8 * S, FR_CRYSTAL);
        open = next;
        z = at2 + 4 * S;
      }
    },
    /** A feeder of crystal, cracked rock across the fast line, and the best crystal in the cave behind it. */
    vault(len) {
      const end = z + len;
      do {
        const feed = chance(50) ? open : frMod(open + pick([-1, 1])),
          way = pick([1, -1]),
          prize = frMod(feed + way * pick([1, 1, 2])),
          round = frMod(feed - way),
          a = z + 4 * S,
          b = a + m(62, 70),
          w = b + m(5, 9);
        put(feed, a, b, FR_CRYSTAL);
        if (chance(60)) bar(feed, a + Math.floor(((b - a) * (42 + below(19))) / 100));
        row(a + Math.floor((b - a) / 2), 4 * S, some(others([feed, frMod(feed + 3), open, round]), 2));
        put(feed, b, b + 5 * S, FR_SPIKES);
        put(frMod(feed + 3), b, b + 5 * S, FR_SPIKES);
        put(prize, b - 14 * S, w, FR_CRYSTAL);
        put(prize, w, w + 38, FR_CRACKED);
        put(prize, w + 38, w + 58 * S, FR_CRYSTAL, 550);
        others([prize, round, feed]).forEach((l) => put(l, w + S, w + 30 * S, FR_ROUGH));
        put(round, w - 2 * S, w + 26 * S, FR_ROUGH);
        [frMod(prize + 1), frMod(prize - 1)].filter((l) => l !== round && l !== feed).forEach((l) => put(l, w + 6 * S, w + 11 * S, FR_SPIKES));
        row(w + 36 * S, 4 * S, some(others([prize, round]), 3));
        open = round;
        z = w + 54 * S;
      } while (z < end);
    },
    /** The two floors go under, then waves climb the walls while the roof drops teeth. */
    flood(len) {
      const high = others(FLOOR),
        a = z + 18 * S,
        b = z + len;
      FLOOR.forEach((l) => put(l, a, b - 3 * S, FR_LAVA));
      if (!high.includes(open)) open = pick([1, 4]);
      put(open, z + 18 * S, z + 42 * S, FR_CRYSTAL);
      let y = z + gap(40, 46);
      while (y < b - 14 * S) {
        const next = pick([frMod(open + 1), frMod(open - 1), frMod(open + 3)].filter((l) => high.includes(l))),
          shut = [open, ...some(high.filter((l) => l !== next && l !== open), chance(35) ? 1 : 0)],
          g = gap(27, 34);
        shut.forEach((l) => put(l, y, y + (l === 1 || l === 4 ? 8 : 4) * S, l === 1 || l === 4 ? FR_WAVE : FR_SPIKES));
        if (chance(80)) put(next, y + 4 * S, y + g, FR_CRYSTAL);
        open = next;
        y += g;
      }
      z = b;
    },
    /** Boulders come out of the roof: dust first, then the rock. */
    rocks(len) {
      const end = z + len;
      while (z < end) {
        const g = gap(24, 30),
          next = on(),
          drop = some(others([next, frMod(next + 3)]), T.shut >= 4 ? 3 : 2);
        if (!drop.includes(open)) drop[0] = open;
        if (chance(50)) put(next, z + 8 * S, z + g + 14 * S, FR_CRYSTAL);
        z += g;
        drop.forEach((l, i) => put(l, z + i * 2 * S, z + i * 2 * S + 58, FR_BOULDER));
        open = next;
        z += 6 * S;
      }
    },
    /** One surface at a time, stepping round the ring. */
    narrow(len) {
      const end = z + len,
        way = pick([1, -1]),
        over = Math.max(13, Math.floor((15 * T.gap) / 100)) * S;
      let at = z + 16 * S;
      put(open, at - 6 * S, at + 24 * S, FR_CRYSTAL);
      others([open]).forEach((l) => put(l, at, at + 26 * S, FR_SHUT));
      at += 26 * S;
      while (at < end) {
        const next = frMod(open + way),
          seg = gap(28, 34);
        others([open, next]).forEach((l) => put(l, at, at + over, FR_SHUT));
        others([next]).forEach((l) => put(l, at + over, at + over + seg, FR_SHUT));
        if (chance(75)) put(next, at + 3 * S, at + over + seg, FR_CRYSTAL);
        if (chance(T.bars)) bar(next, at + over + Math.floor((seg * 55) / 100));
        open = next;
        at += over + seg;
      }
      z = at + 5 * S;
    },
  };
  const add = (kind: (typeof FR_PARTS)[number], share: number): void => {
    parts.push({ kind, z0: z * UNIT, z1: 0 });
    BUILD[kind](Math.floor((SIZE[kind] * S * share) / 100));
    parts.at(-1)!.z1 = z * UNIT;
  };
  // One of each first, in an order of its own (an open stretch to get going, and never straight into the narrows), then dealt.
  const order: (typeof FR_PARTS)[number][] = ["open", ...(some([1, 2, 3, 4, 5, 6], 6).map((i) => FR_PARTS[i]!))];
  const end = T.length * S;
  let last: string = "",
    since = 0;
  for (const kind of order) {
    add(kind, 80);
    since = kind === "vault" ? 0 : since + 1;
    last = kind;
  }
  while (z < end - 150 * S) {
    const kind: (typeof FR_PARTS)[number] = since >= 2 && last !== "vault" ? "vault" : pick(FR_PARTS.filter((k) => k !== last && k !== "vault"));
    add(kind, 90 + below(31));
    since = kind === "vault" ? 0 : since + 1;
    last = kind;
  }
  parts.push({ kind: "home", z0: z * UNIT, z1: end * UNIT });
  const mirror = (seed & 1) === 1,
    side = (l: number): number => (mirror ? 5 - l : l);
  // The last thirty metres are clear: he comes home at a run.
  const spans = raw
    .filter((s) => s.z0 < end - 30 * S)
    .map((s) => ({ ...s, lane: side(s.lane), z1: s.kind >= FR_SPIKES ? Math.min(s.z1, end - 20 * S) : Math.min(s.z1, end) }))
    .sort((a, b) => a.z0 - b.z0 || a.lane - b.lane || a.kind - b.kind)
    .map((s, id) => ({ id, lane: s.lane, z0: s.z0 * UNIT, z1: s.z1 * UNIT, kind: s.kind, hot: s.hot }));
  return { seed, level, tune: T, len: end * UNIT, lane: side(first), spans, parts };
}

/** Eight metres a cell: what stands on each surface in each of them, dangers and ground apart. */
const CELL = 8 * FR_M;
type Cells = (readonly FrSpan[])[][];
const held: { course: FrCourse; danger: Cells; ground: Cells }[] = [];
function index(course: FrCourse): (typeof held)[number] {
  const cells = (danger: boolean): Cells => {
    const out: FrSpan[][][] = ALL.map(() => []);
    for (const s of course.spans)
      if (s.kind >= FR_SPIKES === danger) for (let i = Math.floor(s.z0 / CELL); i <= Math.floor((s.z1 - 1) / CELL); i++) (out[s.lane]![i] ??= []).push(s);
    return out;
  };
  return { course, danger: cells(true), ground: cells(false) };
}
function entry(seed: number, level: FrLevel): (typeof held)[number] {
  const at = held.findIndex((h) => h.course.seed === seed && h.course.level === level);
  if (at === 0) return held[0]!;
  const e = at > 0 ? held.splice(at, 1)[0]! : index(deal(seed, level));
  held.unshift(e);
  if (held.length > 4) held.pop();
  return e;
}
/** The cave for a seed and a level: the same on the phone and the server. The last few are kept. */
export const frCourse = (seed: number, level: unknown): FrCourse => entry(seed, frLevelOf(level)).course;

/** The danger standing on a surface at a place, if there is one. */
export function frDanger(seed: number, level: FrLevel, lane: number, z: number): FrSpan | null {
  for (const s of entry(seed, level).danger[lane]![Math.floor(z / CELL)] ?? []) if (z >= s.z0 && z < s.z1) return s;
  return null;
}
/** The ground underfoot: crystal over rough over bare rock (null). */
export function frGround(seed: number, level: FrLevel, lane: number, z: number): FrSpan | null {
  let best: FrSpan | null = null;
  for (const s of entry(seed, level).ground[lane]![Math.floor(z / CELL)] ?? []) if (z >= s.z0 && z < s.z1 && (!best || s.kind > best.kind || (s.kind === best.kind && s.hot > best.hot))) best = s;
  return best;
}
/** The next danger on a surface from a place on, no further than `far`; `skip` are rocks already broken. */
export function frAhead(seed: number, level: FrLevel, lane: number, z: number, far: number, skip: readonly number[] = []): FrSpan | null {
  let best: FrSpan | null = null;
  const cells = entry(seed, level).danger[lane]!;
  for (let i = Math.floor(z / CELL); i <= Math.floor((z + far) / CELL); i++) {
    for (const s of cells[i] ?? []) if (s.z1 > z && s.z0 <= z + far && (!best || s.z0 < best.z0) && !skip.includes(s.id)) best = s;
    if (best) return best;
  }
  return best;
}
