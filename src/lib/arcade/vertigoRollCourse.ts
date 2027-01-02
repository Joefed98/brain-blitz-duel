/**
 * Vertigo's courses on vertigoRev 4 (31 Dec 2026): a whole race drawn once from the round's seed and level. A course is a dozen
 * sections from a dozen kinds, in a dealt order with dealt turns, lengths, gaps and speed strips, no two of a kind side by side;
 * some split into two or three roads at three heights and join again. The seed also carries the course's target time (the best run
 * proved on it, scripts/vertigo-roll-deal.ts): seed = draw × 8192 + target ticks. An odd draw is the even one before it seen in a
 * mirror: every left a right.
 *
 * Every number that reaches the sim is whole. The angles that make split roads meet again use plus, minus, times and divide only
 * (no Math.sin), so every phone and the server lay the same course.
 */
import { rngBelow } from "./engine";
import { hashInts } from "./cards/cards";
import type { VgLevel } from "./vertigo";
import { VG_LEVEL_ORDER } from "./vertigo";

/** The whole course, in progress parts. */
export const VR_ALL = 1_000_000;
const U = 1 << 20;
const ROAD = 0, GAP = 1, SLAB = 2;

export interface VrStrip { a: number; b: number; lo: number; hi: number; under: boolean }
export interface VrNext { to: number; lo: number; off: number }
export interface VrPiece {
  kind: number;
  len: number;
  /** The bend (1/65536 radian a unit, right positive), half width at each end, fall (1/65536 of a unit a unit). */
  k: number;
  hw: number;
  hw2: number;
  down: number;
  kerb: boolean;
  /** The kerb comes in from outside over the first stretch of this piece. */
  flare: boolean;
  strip?: VrStrip;
  walls?: { at: number; door: number }[];
  gate?: boolean;
  sec: number;
  /** 0 the shared road, else the way (1 left, 2 middle, 3 right) and its height (0 low, 1, 2 high). */
  way: number;
  height: number;
  p0: number;
  p1: number;
  nx: VrNext[];
}
export type VrKind = "roll" | "bends" | "back" | "side" | "drop" | "climb" | "wall" | "stones" | "sweep" | "three" | "two" | "home";
export interface VrSection { kind: VrKind; first: number; last: number; turn: number }
export interface VrCourse {
  level: VgLevel;
  base: number;
  pieces: VrPiece[];
  sections: VrSection[];
  /** The target time (ticks): the best run proved on this course. */
  par: number;
  /** The shortest way through (units). */
  units: number;
  draws: number;
}

export interface VrRules {
  /** The level's own speed (hundredths of a unit a second), road half widths (hundredths): the road, the short ways, the slab. */
  base: number;
  /** How long the shared straights are (hundredths of the dealt length), so that every level is a 90 second race. */
  stretch: number;
  wide: number;
  thin: number;
  slab: number;
  /** Bends (thousandths of a radian a unit): kerbed, for side spin, for back spin; and how far round a back spin bend goes (hundredths of a radian). */
  sharp: number;
  side: number;
  back: number;
  /** The half width of a back spin bend. */
  pinch: number;
  round: readonly [number, number];
  /** Gaps (hundredths): a hop, and one that needs speed. */
  gap: readonly [number, number];
  leap: readonly [number, number];
  /** The sections in the middle of every course at this level: one dealt from each list, then the order dealt. */
  need: readonly (readonly VrKind[])[];
  /** vertigoRev 5: how far behind the course's best run a finish still pays all of the speed part (ticks; absent: none). */
  grace?: number;
  /** vertigoRev 5: how sharp the low road of three bends (thousandths of a radian a unit; absent: 90), and whether it always has its second gap. */
  low?: number;
  hops?: boolean;
}
export const VR_LEVELS: Readonly<Record<VgLevel, VrRules>> = {
  easy: {
    stretch: 97, base: 360, wide: 122, thin: 92, slab: 84, sharp: 290, side: 400, back: 1140, pinch: 80, round: [190, 205], gap: [160, 190], leap: [310, 330],
    need: [["bends"], ["back"], ["side", "sweep", "side"], ["climb", "drop"], ["wall"], ["three"], ["two"]],
  },
  normal: {
    stretch: 104, base: 394, wide: 108, thin: 80, slab: 76, sharp: 350, side: 480, back: 1250, pinch: 86, round: [205, 225], gap: [185, 215], leap: [345, 365],
    need: [["bends"], ["back", "stones", "back"], ["side"], ["climb", "drop", "climb"], ["wall"], ["three"], ["two"]],
  },
  hard: {
    stretch: 91, base: 420, wide: 98, thin: 71, slab: 70, sharp: 400, side: 520, back: 1340, pinch: 80, round: [205, 225], gap: [200, 235], leap: [365, 385],
    need: [["bends"], ["back", "stones"], ["side"], ["climb", "drop"], ["wall"], ["three"], ["two"], ["back", "sweep", "drop"]],
  },
  expert: {
    stretch: 138, base: 455, wide: 88, thin: 62, slab: 64, sharp: 450, side: 560, back: 1420, pinch: 74, round: [205, 225], gap: [215, 250], leap: [380, 405],
    need: [["bends"], ["back", "stones"], ["side"], ["climb", "drop"], ["wall"], ["three"], ["two"]],
  },
};

/** vertigoRev 5 (2 Jan 2027, the levels made real; docs/arcade-standard/vertigo.md "vertigoRev 5"): the same race. */
export const VR_LEVELS_V5: Readonly<Record<VgLevel, VrRules>> = {
  easy: { ...VR_LEVELS.easy, stretch: 78, grace: 300, low: 130 },
  normal: {
    ...VR_LEVELS.normal, stretch: 95, grace: 240, low: 170, hops: true,
    need: [["bends", "back"], ["wall"], ["wall", "back"], ["three"], ["three", "two"], ["stones"], ["side"]],
  },
  hard: {
    ...VR_LEVELS.hard, base: 430, stretch: 62, grace: 180, low: 200, hops: true,
    need: [["side"], ["back"], ["three"], ["wall"], ["three", "two"], ["stones"], ["wall", "back"], ["three"]],
  },
  expert: {
    base: 455, stretch: 56, wide: 85, thin: 58, slab: 61, sharp: 470, side: 580, back: 1420, pinch: 74, round: [205, 225], gap: [225, 260], leap: [390, 415], grace: 60, low: 230, hops: true,
    need: [["side"], ["back"], ["three"], ["wall"], ["three", "two"], ["stones"], ["three"], ["wall"], ["back", "side"]],
  },
};
/** The level table a stamp's courses are drawn from. */
export const vrRules = (level: VgLevel, rev: number): VrRules => (rev >= 5 ? VR_LEVELS_V5 : VR_LEVELS)[level];

/* ================================ Shapes ================================ */

const PI = 3.141592653589793;
function sin(x: number): number {
  let a = x - 2 * PI * Math.round(x / (2 * PI));
  if (a > PI / 2) a = PI - a;
  else if (a < -PI / 2) a = -PI - a;
  const q = a * a;
  return a * (1 - (q / 6) * (1 - (q / 20) * (1 - (q / 42) * (1 - (q / 72) * (1 - (q / 110) * (1 - q / 156))))));
}
const cos = (x: number) => sin(x + PI / 2);
interface Pose { x: number; y: number; a: number }
/** Along a stretch: x ahead, y to the right, a the heading. */
function go(p: Pose, len: number, k: number): Pose {
  if (Math.abs(k) < 1e-9) return { x: p.x + len * cos(p.a), y: p.y + len * sin(p.a), a: p.a };
  const b = p.a + k * len;
  return { x: p.x + (sin(b) - sin(p.a)) / k, y: p.y + (cos(p.a) - cos(b)) / k, a: b };
}

/** A piece as it is drawn up: lengths and widths in units, bends in radians a unit. */
interface Raw { len: number; k: number; hw: number; hw2: number; down: number; kind: number; kerb: boolean; strip?: VrStrip; walls?: { at: number; door: number }[]; gate?: boolean; fill?: boolean; ramp?: boolean }
interface Way { off: number; height: number; row: Raw[] }
interface Sec { kind: VrKind; head: Raw[]; ways: Way[]; tail: Raw[] }

const lenOf = (row: readonly Raw[]) => row.reduce((n, r) => n + r.len, 0);
const poseOf = (row: readonly Raw[], from: Pose = { x: 0, y: 0, a: 0 }) => row.reduce((p, r) => go(p, r.len, r.k), from);

export function vrDraw(seed: number, level: VgLevel, draws = 0, rev = 4): { secs: Sec[]; turns: number[] } {
  const R = vrRules(level, rev);
  let st = hashInts([0x56f2, seed >>> 1, VG_LEVEL_ORDER.indexOf(level), draws]) >>> 0;
  const below = (n: number) => { const r = rngBelow(st, n); st = r.state; return r.value; };
  /** A dealt number of hundredths between two, as units. */
  const cu = (lo: number, hi: number) => (lo + below(hi - lo + 1)) / 100;
  const flip = () => (below(2) ? 1 : -1);
  const W = R.wide / 100, N = R.thin / 100, SL = R.slab / 100;
  const road = (len: number, o: Partial<Raw> = {}): Raw => { const hw = o.hw ?? W; return { len, k: 0, hw, hw2: hw, down: 0.03, kind: ROAD, kerb: false, ...o }; };
  const gap = (len: number, drop: number, hw = W): Raw => road(len, { kind: GAP, down: drop / len, hw, hw2: hw });
  const strip = (r: Raw, x: number, half = 0.3): Raw => ({ ...r, strip: { a: 0.3 * U, b: Math.round((r.len - 0.3) * U), lo: Math.round((x - half) * U), hi: Math.round((x + half) * U), under: false } });
  const bend = (k: number, angle: number, o: Partial<Raw> = {}) => road(Math.round((angle / Math.abs(k)) * 100) / 100, { k, ...o });

  /** A jump straight into a bend that only back spin slows the ball enough to make: the leap needs speed, the bend will not take it. */
  const backTurn = (e: number): Raw[] => {
    const k = (R.back * (96 + below(8))) / 100000, turn = cu(R.round[0], R.round[1]), B = R.pinch / 100, n = { hw: B, hw2: B, down: 0 };
    return [gap(cu(R.leap[0], R.leap[1]), 0.28), road(2, { hw2: B, down: 0 }), bend(e * k, turn, n), road(1.3, n), bend(-e * k, turn * (0.92 + below(14) / 100), n), road(1.5, { hw: B, hw2: W, down: 0 })];
  };
  /** A jump into a long sharp bend: side spin hooks round it at full speed. */
  const sideTurn = (e: number): Raw[] => {
    const k = (R.side * (92 + below(15))) / 100000;
    return [gap(cu(R.gap[0] + 30, R.gap[1] + 40), 0.35), road(0.9, { down: 0 }), bend(e * k, cu(110, 135), { down: 0 })];
  };
  const kerbed = (n: number, e0: number): Raw[] => {
    const row: Raw[] = [];
    let e = e0;
    for (let i = 0; i < n; i++) {
      const k = (R.sharp * (86 + below(34))) / 100000;
      row.push(bend(e * k, cu(95, 135), { kerb: true }), road(cu(360, 580), { kerb: true }));
      e = i > 0 && below(5) === 0 ? e : -e;
    }
    return row;
  };
  /** A rounded slab with a wall across its top, or two: a door in each, or the whole underside clear. */
  const slabRow = (e: number, walls: number): Raw[] => {
    const at = cu(690, 780), more = cu(620, 740), end = at + (walls - 1) * more, door = (w: number) => Math.round(w * SL * 0.55 * U);
    return [strip(road(cu(560, 700)), flip() * W * 0.55), {
      ...road(end + 13.5 + below(3), { kind: SLAB, hw: SL, hw2: SL }), walls: Array.from({ length: walls }, (_, i) => ({ at: Math.round((at + i * more) * U), door: door(i % 2 ? -e : e) })),
      strip: { a: Math.round(5.5 * U), b: Math.round((end + 6) * U), lo: Math.round(-0.32 * U), hi: Math.round(0.32 * U), under: true },
    }];
  };
  /** Swings back to the line it split from, however far it has gone. */
  const home = (row: Raw[], o: Partial<Raw>, k = 0.16, most = 0.72): Raw[] => {
    const y = poseOf(row).y;
    return Math.abs(y) < 0.02 ? row : [...row, ...swing(y > 0 ? -1 : 1, Math.abs(y), k, o, most)];
  };
  /** Out to one side and straight again: two equal bends of up to `most` radians, with a straight between if that is not enough: 2(1 − cos a)/k + m sin a. */
  function swing(e: number, out: number, k: number, o: Partial<Raw>, most = 0.95): Raw[] {
    let a = 0.12;
    while (a < most && (2 * (1 - cos(a))) / k < out) a += 0.01;
    const got = (2 * (1 - cos(a))) / k, kk = got >= out ? got / out * k : k, m = got >= out ? 0 : (out - got) / sin(a);
    return [road(a / kk, { ...o, k: e * kk }), ...(m > 0.05 ? [road(m, o)] : []), road(a / kk, { ...o, k: -e * kk })];
  }
  /** Split roads: the same way ahead for all, the same fall, and a kerb between them where they part and where they meet. */
  const join = (ways: Way[], head: Raw[], kind: VrKind): Sec => {
    const n = ways.length, far = Math.max(...ways.map((w) => poseOf(w.row).x)), fall = 0.6;
    for (const w of ways) {
      const more = far - poseOf(w.row).x, at = w.row.findIndex((r) => r.fill);
      w.row[at] = { ...w.row[at]!, len: w.row[at]!.len + more };
      const s0 = w.row[at]!; if (s0.strip) s0.strip = { ...s0.strip, b: Math.round((s0.len - 0.3) * U) };
      const have = w.row.reduce((q, r) => q + r.down * r.len, 0), ramps = w.row.filter((r) => r.ramp), span = lenOf(ramps);
      for (const r of ramps) r.down += (fall - have) / span;
    }
    return { kind, head: [...head, road(5.5, { kerb: true, hw2: n * W }), road(1.6, { kerb: true, hw: n * W, hw2: n * W })], ways, tail: [road(1.2, { kerb: true, hw: n * W, hw2: n * W }), road(6.5, { kerb: true, hw: n * W, hw2: W }), road(cu(150, 300), { kerb: true })] };
  };

  const three = (): Sec => {
    const e = flip(), K = { kerb: true }, thin = { hw: N, hw2: N }, lk = (R.low ?? 90) / 1000;
    const low: Raw[] = [road(2.6, K), gap(cu(R.gap[0] + 20, R.gap[1] + 30), 1.35), road(1.5, { hw: W, hw2: N }), strip(road(cu(560, 720), { ...thin, down: 0.05 }), 0), ...swing(flip(), cu(70, 120), lk, thin)];
    if (below(2) || R.hops) low.push(road(1.6, thin), gap(cu(R.gap[0], R.gap[1]), 0.2, N), road(1.4, thin));
    const lowRow = [...home(low, thin, lk), { ...strip(road(3, thin), 0), fill: true }, road(6.5, { hw: N, hw2: W, ramp: true, kerb: false }), road(2, K)];
    const m = 0.17 + below(5) / 100, mid: Raw[] = [road(1.4, K), ...swing(e, cu(760, 860), 0.27, K, 1), road(1.2, K), road(2.6, { ...K, k: -e * m }), road(5.2, { ...K, k: e * m }), road(2.6, { ...K, k: -e * m }), { ...strip(road(3.5), e * W * 0.42, 0.24), fill: true }];
    const midRow = [...home(mid, K, 0.27, 1), road(3, { ...K, ramp: true })];
    const high: Raw[] = [road(1.4, K), ...swing(-e, cu(1480, 1620), 0.28, { ...K, down: -0.15 }, 1.15), road(cu(200, 320), K), road(3.5, { ...K, k: e * 0.13 }), road(7, { ...K, k: -e * 0.13 }), road(3.5, { ...K, k: e * 0.13 }), { ...road(1, K), fill: true }];
    const highRow = [...home(high, { ...K, ramp: true }, 0.28, 1.15), road(3.4, { ...K, ramp: true })];
    return join([{ off: e < 0 ? -2 * W : 2 * W, height: 1, row: midRow }, { off: 0, height: 0, row: lowRow }, { off: e < 0 ? 2 * W : -2 * W, height: 2, row: highRow }].sort((a, b) => a.off - b.off), [road(3)], "three");
  };
  const two = (): Sec => {
    const e = flip(), K = { kerb: true };
    const cut: Raw[] = [strip(road(cu(500, 600), { ...K, down: 0.06 }), 0, W * 0.6), ...backTurn(e)];
    // The bend is squared up, so that the cut runs on along the line it came in on.
    const a = poseOf(cut).a; if (Math.abs(a) > 0.02) cut.push(road(Math.abs(a) / 0.36, { k: a > 0 ? -0.36 : 0.36, kerb: true }), road(1.5, K));
    const short = [...home(cut, K, 0.2), { ...strip(road(3.6), 0), fill: true }, road(2.4, { ...K, ramp: true })];
    const y = poseOf(cut).y, s = y > 0 ? -1 : 1;
    const long: Raw[] = [road(1.4, K), ...swing(s, cu(1080, 1200), 0.28, { ...K, down: -0.14 }, 1.15), road(3, { ...K, k: -s * 0.15 }), road(6, { ...K, k: s * 0.15 }), road(3, { ...K, k: -s * 0.15 }), { ...road(1, K), fill: true }];
    const longRow = [...home(long, { ...K, ramp: true }, 0.28, 1.15), road(2.4, { ...K, ramp: true })];
    return join([{ off: -s * W, height: 0, row: short }, { off: s * W, height: 1, row: longRow }].sort((p, q) => p.off - q.off), [road(2.5)], "two");
  };

  const one = (kind: VrKind, row: Raw[]): Sec => ({ kind, head: row, ways: [], tail: [] });
  /** Where a strip lies across the road: to one side, dealt, so it is steered for and never just rolled over. */
  const lane = () => flip() * W * 0.55;
  const make: Record<VrKind, () => Sec> = {
    roll: () => { const e = flip(), k = R.sharp / 2200; return one("roll", [road(cu(900, 1050), { kerb: true, down: 0.12 }), bend(e * k, cu(85, 110), { down: 0.09, kerb: true }), road(cu(500, 650), { kerb: true }), bend(-e * k * 1.15, cu(85, 120), { kerb: true }), strip(road(cu(650, 850)), lane())]); },
    bends: () => one("bends", [road(3.6, { kerb: true }), ...kerbed(3 + below(2), flip()), road(3, { kerb: true })]),
    back: () => { const e = flip(); return one("back", [strip(road(cu(520, 640)), lane()), road(1.1), ...backTurn(e), strip(road(cu(560, 700)), lane()), road(2)]); },
    side: () => { const e = flip(); return one("side", [road(cu(480, 620), { down: 0.07 }), ...sideTurn(e), road(cu(480, 560), { kerb: true }), road(1.6), ...sideTurn(below(3) ? -e : e), road(cu(480, 560), { kerb: true })]); },
    drop: () => { const e = flip(); return one("drop", [road(cu(420, 540)), gap(cu(R.gap[0] + 50, R.gap[1] + 60), cu(120, 175)), road(cu(900, 1150), { down: 0.05 }), bend(e * (R.sharp / 1500), cu(60, 85), { kerb: true }), ...(below(2) ? [road(3.2), gap(cu(R.gap[0] + 40, R.gap[1] + 50), cu(100, 140)), road(cu(800, 950))] : [road(3)])]); },
    climb: () => { const e = flip(), K = { kerb: true }; return one("climb", [road(cu(780, 920), { down: -0.16, kerb: true }), road(cu(500, 620), { k: e * 0.14, kerb: true }), road(1.4, { down: -0.12, kerb: true }), strip(road(cu(1300, 1600), { down: 0.24, kerb: true }), -e * W * 0.45, 0.24), ...kerbed(2, -e), road(3, K)]); },
    wall: () => { const e = flip(); return one("wall", below(3) === 0 ? [...slabRow(e, 1), road(4), ...slabRow(-e, 1), road(5)] : [...slabRow(e, 2 + (below(3) ? 0 : 1)), road(6)]); },
    stones: () => {
      const e = flip(), n = 1 + below(2), row: Raw[] = [strip(road(4), lane())];
      for (let i = 0; i < n; i++) row.push(gap(cu(R.gap[0], R.gap[1]), 0.22), i === n - 1 ? strip(road(cu(480, 560)), lane()) : road(cu(320, 390), { k: below(2) ? e * 0.12 : 0 }));
      return one("stones", [...row, ...backTurn(e), strip(road(cu(500, 600)), lane())]);
    },
    sweep: () => { const e = flip(); return one("sweep", [strip(road(cu(480, 600)), lane()), bend(e * (R.sharp / 2300), cu(105, 140), { down: 0.08 }), road(cu(300, 460)), bend(-e * (R.sharp / 2000), cu(95, 130), { down: 0.06 }), road(cu(360, 520))]); },
    three, two,
    home: () => one("home", [road(cu(420, 520), { down: 0.08 }), gap(cu(R.gap[0] + 40, R.gap[1] + 60), cu(80, 110)), strip(road(cu(1000, 1150), { kerb: true }), lane()), road(5, { gate: true, kerb: true })]),
  };
  // The order: dealt, with no kind beside itself.
  const list = R.need.map((q) => q[below(q.length)]!);
  const alike = (a: VrKind, b: VrKind | undefined) => a === b || (b !== undefined && ["three", "two"].includes(a) && ["three", "two"].includes(b));
  for (let tries = 0; tries < 60; tries++) {
    for (let i = list.length - 1; i > 0; i--) { const j = below(i + 1); [list[i], list[j]] = [list[j]!, list[i]!]; }
    if (!list.some((k, i) => alike(k, list[i + 1]))) break;
  }
  const secs = [make.roll(), ...list.map((k) => make[k]()), make.home()];
  for (const s of secs) for (const q of [...(s.ways.length ? [] : s.head), ...s.tail]) if (q.kind === ROAD && !q.k && q.len > 2.5 && q.hw === q.hw2) {
    q.len = Math.round(q.len * R.stretch) / 100;
    if (q.strip) q.strip = { ...q.strip, b: Math.round((q.len - 0.3) * U) };
  }
  // Which way each section turns: whichever keeps the course heading out, dealt when either would.
  const turns: number[] = [];
  let a = 0;
  for (const s of secs) {
    const by = s.ways.length ? 0 : poseOf(s.head).a, t = Math.abs(a + by) > 1.5 && Math.abs(a - by) < Math.abs(a + by) ? -1 : Math.abs(a - by) > 1.5 ? 1 : flip();
    turns.push(t); a += by * t;
  }
  return { secs, turns: seed & 1 ? turns.map((t) => -t) : turns };
}

/* ================================ The course ================================ */

const q16 = (x: number) => Math.round(x * 65536);
const qu = (x: number) => Math.round(x * U);

function build(seed: number, level: VgLevel, draws: number, rev: number): { c: VrCourse; clear: boolean } {
  const { secs, turns } = vrDraw(seed, level, draws, rev), R = vrRules(level, rev);
  const pieces: VrPiece[] = [], sections: VrSection[] = [], units = secs.map((s) => lenOf(s.head) + lenOf(s.tail) + (s.ways.length ? Math.min(...s.ways.map((w) => lenOf(w.row))) : 0));
  const all = units.reduce((a, b) => a + b, 0);
  let open: { i: number; off: number }[] = [], done = 0, at: Pose = { x: 0, y: 0, a: 0 };
  // Where every stretch lies, to keep the course off itself.
  const spots: { x: number; y: number; n: number; o: number }[] = [];
  let run = 0;
  const lay = (row: readonly Raw[], t: number, sec: number, way: number, height: number, from: number, to: number, pose: Pose, link: { i: number; off: number }[]) => {
    const total = lenOf(row);
    let went = 0, prev = link, p = pose;
    row.forEach((r, j) => {
      const i = pieces.length, sp = r.strip, flat = sp && t < 0 ? { ...sp, lo: -sp.hi, hi: -sp.lo } : sp, before = prev.length ? pieces[prev[0]!.i]! : null;
      const half = Math.max(r.hw, r.hw2);
      pieces.push({
        kind: r.kind, len: qu(r.len), k: q16(r.k * t), hw: qu(r.hw), hw2: qu(r.hw2), down: q16(r.down), kerb: r.kerb, flare: r.kerb && (!before || !before.kerb || (j === 0 && way > 0)),
        ...(flat ? { strip: flat } : {}), ...(r.walls ? { walls: r.walls.map((w) => ({ at: w.at, door: w.door * t })) } : {}), ...(r.gate ? { gate: true } : {}),
        sec, way, height, p0: Math.round(((from + ((to - from) * went) / total) / all) * VR_ALL), p1: Math.round(((from + ((to - from) * (went + r.len)) / total) / all) * VR_ALL), nx: [],
      });
      for (const o of prev) pieces[o.i]!.nx.push({ to: i, lo: -(1 << 30), off: o.off });
      prev = [{ i, off: 0 }];
      went += r.len;
      const steps = Math.max(1, Math.ceil(r.len));
      for (let q = 1; q <= steps; q++) { const g = go(p, (r.len * q) / steps, r.k * t); spots.push({ x: g.x, y: g.y, n: run + went - r.len + (r.len * q) / steps, o: half }); }
      p = go(p, r.len, r.k * t);
    });
    return { end: prev, pose: p };
  };
  secs.forEach((s, i) => {
    const t = turns[i]!, first = pieces.length, h = lenOf(s.head), tl = lenOf(s.tail), mid = units[i]! - h - tl;
    let r = lay(s.head, t, i, 0, 0, done, done + h, at, open);
    run += h;
    if (s.ways.length) {
      const ways = t < 0 ? [...s.ways].reverse() : s.ways, fork = r.end[0]!.i, from = r.pose, ends: { i: number; off: number }[] = [];
      const wide = pieces[fork]!.hw2 / U, W = wide / ways.length;
      let last = from;
      ways.forEach((w, j) => {
        const off = w.off * t, start = { x: from.x - sin(from.a) * off, y: from.y + cos(from.a) * off, a: from.a };
        const q = lay(w.row, t, i, ways.length === 2 ? 1 + j * 2 : 1 + j, w.height, done + h, done + h + mid, start, [{ i: fork, off: qu(off) }]);
        pieces[fork]!.nx[j]!.lo = j === 0 ? -(1 << 30) : qu(-wide + 2 * W * j);
        ends.push({ i: q.end[0]!.i, off: -qu(off) });
        last = { x: q.pose.x + sin(q.pose.a) * off, y: q.pose.y - cos(q.pose.a) * off, a: q.pose.a };
      });
      run += mid;
      r = lay(s.tail, t, i, 0, 0, done + h + mid, done + units[i]!, last, ends);
      run += tl;
    }
    open = r.end; at = r.pose; done += units[i]!;
    sections.push({ kind: s.kind, first, last: pieces.length - 1, turn: t });
  });
  // No stretch passes over or under another part of the course.
  let clear = true;
  for (let i = 0; i < spots.length && clear; i += 2) for (let j = i + 1; j < spots.length; j++) {
    const a = spots[i]!, b = spots[j]!;
    if (Math.abs(b.n - a.n) < 26) continue;
    const dx = a.x - b.x, dy = a.y - b.y, room = a.o + b.o + 6.5;
    if (dx * dx + dy * dy < room * room) { clear = false; break; }
  }
  return { c: { level, base: Math.round((R.base * U) / 6000), pieces, sections, par: 0, units: Math.round(all), draws }, clear };
}

const kept = new Map<string, VrCourse>();
export const VR_PAR_SPAN = 8192;
/** The course for a seed and level: drawn again until no part of it lies over another. */
export function vrCourse(seed: number, level: VgLevel, rev = 4): VrCourse {
  const key = `${rev}:${level}:${seed}`;
  let c = kept.get(key);
  if (c) return c;
  const draw = Math.floor(seed / VR_PAR_SPAN), told = seed % VR_PAR_SPAN;
  for (let n = 0; n < 40; n++) { const b = build(draw, level, n, rev); c = b.c; if (b.clear) break; }
  c!.par = told >= 2400 && told < 5400 ? told : Math.min(5300, Math.round((c!.units * 6000 * 60) / (vrRules(level, rev).base * 100 * 60) / 1.42 * 60));
  if (kept.size > 24) kept.delete(kept.keys().next().value!);
  kept.set(key, c!);
  return c!;
}
