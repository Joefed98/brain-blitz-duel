/**
 * Vertigo (Action, 18 Dec 2026; docs/arcade-standard/vertigo.md; Joe's signed round-3 gallery, #752): the Dart, a small
 * light craft, flies forward by itself down a course hung above the clouds. Steer it across the deck, hop it over gaps
 * and sliding platforms and off crumbling tiles, earn boost cells on the edge strips and spend them, and reach the
 * finish gate without going over the edge. Born on the arcade scoring standard (`vertigoRev` 1).
 *
 * The sim is 2D and track-relative, in course units (VG_U to one of the mockup's units): `s` the distance along the
 * course, `u` across the deck (right positive), `h` the height of a hop. Integer physics only; the course's bends exist
 * only as a sideways drift on turn pieces (outward, `drift` a tick on the Dart and its steering target alike, so a turn
 * must be steered into). The 3D view lays the course out in world space from the same pieces (vertigoView.ts) and
 * never writes to the sim.
 *
 * One input kind (k1) a tick: `a` the steering change (course units; the thumb's slide, relative), `b` 1 to hop, `c` 1
 * to spend a boost cell. The Dart chases its steering target at VG_LAT a tick; a hop lasts VG_AIR ticks; a boost
 * VG_BOOST_TICKS at ×1.5. Riding an edge strip for VG_CELL_TICKS on the ground fills a cell (one a strip, up to three).
 *
 * The deal (the pieces, turns, weak tiles, platform timing, strips and gems) comes from the seed and level, and is
 * proved at the deal: the oracle (vgOracleEvents) takes every gem and reaches the gate, or the course is drawn again.
 * The oracle's finishing tick is the deal's par.
 *
 * Scoring (vertigoRev 1, the arcade standard; 200 in all): Course 120 on a straight line over the distance reached,
 * full at the gate; Gems 40 on the share of the course's gems taken; Pace 40 (a finish only) full at the par, 0 at the
 * plain-speed time (no boost spent). Any played run scores at least 1; no input scores 0.
 *
 * vertigoRev 2 (22 Dec 2026, docs/gameplay/games/vertigo.md): a race to the gate. The course splits and rejoins (a wide,
 * longer bend, or a short narrow route with crumbling tiles or a high bridge only a boosted hop reaches), a fall costs two
 * seconds and returns the Dart to the last checkpoint, the gems only mark the racing line, and the score is the finish
 * (150) and its speed (50). See "The race" below; every trial value is in VG2. Rev 1 plays exactly as before.
 */
import { inputRange, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdLine, stdPart, stdScore, stdSpeedInt, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve, type BandParts } from "./scoreBands";
import { hashInts } from "./cards/cards";

export const VERTIGO_REV = 1;
/** 22 Dec 2026: the race (split routes, recovery, finish and speed). */
export const VERTIGO_REV_RACE = 2;
/** 23 Dec 2026: drag from anywhere on the play area (vertigoDrag.ts). The race's own rules: the sim plays and scores it as rev 2, on courses proved for drag and for tilt. */
export const VERTIGO_REV_DRAG = 3;
/** The rolling race (31 Dec 2026): its own sim, course and drawing (vertigoRoll.ts); nothing in this file plays it. */
export const VERTIGO_REV_ROLL = 4;
/** vertigoRev 5 (2 Jan 2027): the rolling race on levels that really differ, from its own proved deal. */
export const VERTIGO_REV_LEVELS = 5;
export const VERTIGO_REV_DEALT = VERTIGO_REV_LEVELS;
export const VG_RUN_TICKS = 60 * 45;
export const VG_INPUT = 1;

/** One course unit (the mockup's unit) in sim units. */
export const VG_U = 1024;
const u = (n: number) => Math.round(n * VG_U);

/** The Dart's collision box (half width across, half length along) and a gem's radius. */
export const VG_DART_HW = u(0.3);
export const VG_DART_HL = u(0.3);
export const VG_GEM_R = u(0.085);
/** A gem is taken when the Dart's box reaches it across and its height is within VG_GEM_H of the gem's (the drawn hull's half height and the gem's radius). */
export const VG_GEM_H = u(0.2);

/** Steering: the Dart moves toward its target by at most VG_LAT a tick; the target stays within ±VG_TU_MAX. */
export const VG_LAT = 96;
export const VG_TU_MAX = u(2.6);
export const VG_STEER_MAX = u(4);
/** A hop: VG_AIR ticks, VG_HOP_H high at the top. */
export const VG_AIR = 48;
export const VG_HOP_H = u(0.8);
/** A boost: VG_BOOST_TICKS at ×1.5; cells: start with one, up to three, one a strip ridden VG_CELL_TICKS. */
export const VG_BOOST_TICKS = 96;
export const VG_CELLS_MAX = 3;
export const VG_CELLS_START = 1;
export const VG_CELL_TICKS = 36;
/** The edge strip's band (share of the deck's half width, ÷ 100). */
export const VG_STRIP_IN = 62;
export const VG_STRIP_OUT = 96;
/** On a weak tile the Dart has this many ticks before it drops. */
export const VG_WEAK_GRACE = 8;
/** The launch pad: the Dart holds still this long (a "Go"), steering only. */
export const VG_LAUNCH_TICKS = 40;
/** The fall: the run ends this long after the Dart goes over (the sim plays the tumble). */
export const VG_FALL_TICKS = 50;
/** A sliding platform's lead (no deck) at each end of its piece, its half width (÷ 100 of the deck's) and period. */
export const VG_MOVER_LEAD = u(0.15);
export const VG_MOVER_PW = 60;
export const VG_MOVER_PERIOD = 160;
/** The speed rises by a fifth of the base over the course (VG_RAMP: base ÷ 5 at the gate). */
export const VG_RAMP = 5;
/** The gate stands this far into the finish piece. */
export const VG_GATE_IN = u(0.6);

/* ================================ Levels ================================ */

export type VgLevel = "easy" | "normal" | "hard" | "expert";
/** Piece codes the generator draws: C a turning deck, B glass, BC glass in a turn, T tiles, TC tiles in a turn, G a gap, M a sliding platform. */
export type VgCode = "C" | "B" | "BC" | "T" | "TC" | "G" | "M";
export interface VgLevelRules {
  /** Base speed (sim units a tick). */
  v: number;
  /** The deck's and the glass's half width (sim units). */
  hw: number;
  bw: number;
  /** Turn curvature (÷ 1000 a unit; the 3D view's bend) and the drift it makes (sim units a tick). */
  k: number;
  drift: number;
  /** A weak tile's chance (%; +25 after the first two rows), a platform's swing (÷ 100 of the deck's half width). */
  weak: number;
  swing: number;
  /** Deck lengths between pieces (course units ×10). */
  deck: readonly [number, number];
  /** The menu (code, length ×10) and the pieces every course has. */
  menu: readonly (readonly [VgCode, number])[];
  need: readonly (readonly [VgCode, number])[];
}

/** The mockup's LV table (deck and glass widths, curvature, weak tiles, platform swing) with the page's speeds (×1.0, 1.1, 1.2, 1.4). */
export const VG_LEVELS: Readonly<Record<VgLevel, VgLevelRules>> = {
  easy: {
    v: 44, hw: u(1.35), bw: u(0.62), k: 100, drift: 10, weak: 18, swing: 0, deck: [40, 50],
    menu: [["C", 80], ["C", 70], ["G", 11], ["B", 50], ["T", 50], ["C", 80]],
    need: [["G", 11], ["G", 11], ["B", 50], ["T", 50]],
  },
  normal: {
    v: 49, hw: u(1.0), bw: u(0.46), k: 140, drift: 16, weak: 34, swing: 55, deck: [30, 40],
    menu: [["C", 60], ["C", 70], ["G", 15], ["G", 16], ["T", 50], ["T", 60], ["B", 50], ["BC", 50]],
    need: [["BC", 50], ["M", 20], ["T", 50], ["G", 15]],
  },
  hard: {
    v: 53, hw: u(0.85), bw: u(0.4), k: 170, drift: 22, weak: 40, swing: 60, deck: [30, 40],
    menu: [["C", 60], ["BC", 60], ["G", 17], ["T", 60], ["TC", 60]],
    need: [["BC", 60], ["M", 22], ["M", 22], ["TC", 60], ["G", 17]],
  },
  expert: {
    v: 62, hw: u(0.72), bw: u(0.34), k: 200, drift: 30, weak: 46, swing: 62, deck: [30, 30],
    menu: [["TC", 50], ["TC", 60], ["BC", 60], ["G", 19], ["G", 20], ["C", 60]],
    need: [["TC", 60], ["BC", 60], ["M", 25], ["M", 25], ["G", 20]],
  },
};
export const VG_LEVEL_ORDER: readonly VgLevel[] = ["easy", "normal", "hard", "expert"];
export function vgLevelOf(level: unknown): VgLevel {
  return level === "easy" || level === "hard" || level === "expert" ? level : "normal";
}

/* ================================ The course ================================ */

export const VG_START = 0;
export const VG_DECK = 1;
export const VG_GLASS = 2;
export const VG_TILES = 3;
export const VG_GAP = 4;
export const VG_MOVER = 5;
export const VG_FINISH = 6;

export interface VgPiece {
  kind: number;
  s1: number;
  s2: number;
  hw: number;
  /** −1 left, 1 right, 0 straight; the drift a tick (outward) on a turn. */
  turn: number;
  drift: number;
  /** An edge boost strip's side (−1, 1) or 0. */
  strip: number;
  /** Tiles: each row's weak columns (bits 0..2) and its sound column; the row length. */
  rows: readonly number[];
  safe: readonly number[];
  rowLen: number;
  /** A sliding platform: its swing (sim units) and phase (ticks). */
  swing: number;
  phase: number;
  /* vertigoRev 2 only (absent on rev 1). */
  /** The pieces after this one: one, or at a fork the route left of `u` 0 and the route right of it. */
  nx?: readonly number[];
  /** The route it belongs to (index + 1 in `routes`; none: the shared course), and its place in the shared course's frame. */
  route?: number;
  /** An apron's middle (it is wider on the wide route's side). */
  cx?: number;
  /** A high bridge's start: its floor above the take-off's. */
  fl?: number;
  /** The edge strip's own number (its bit in `paid`); a checkpoint. */
  sid?: number;
  cp?: true;
}

/** A route between a split and its rejoin (vertigoRev 2). */
export interface VgRoute {
  /** Which split; "wide" (longer, safe), "narrow" (crumbling tiles) or "high" (the bridge a boosted hop reaches). */
  split: number;
  kind: "wide" | "narrow" | "high";
  /** The side it leaves on (−1 left, 1 right), its middle at the split in the shared course's frame, its half width. */
  side: number;
  c: number;
  hw: number;
  s1: number;
  s2: number;
  /** Its road's length (÷ 100 of the direct one): the distance `s` is the same fraction of every route, so progress compares. */
  long: number;
}

export interface VgGem {
  s: number;
  u: number;
  /** The gem's height (0 on the deck). */
  h: number;
  /** The piece it belongs to. */
  piece: number;
  /** vertigoRev 2: its route (index + 1; none: the shared course). */
  route?: number;
}

export interface VgCourse {
  level: VgLevel;
  rules: VgLevelRules;
  pieces: readonly VgPiece[];
  gems: readonly VgGem[];
  /** Where the Dart starts and the gate. */
  s0: number;
  gate: number;
  /** The plain-speed time to the gate (no boost; ticks, launch included). */
  plain: number;
  /** vertigoRev 2 and the routes of its splits (absent on rev 1). */
  rev?: number;
  routes?: readonly VgRoute[];
}

export interface VgDeal extends VgCourse {
  /** The oracle's run (an input log) and its finishing tick: Pace is full at or under it. */
  proof: readonly ArcadeInputEvent[];
  par: number;
  /** How many courses were drawn before one was proved (the check reads it). */
  draws: number;
}

export const VG_TILE_COLS = 3;
export const VG_TILE_ROW = u(0.8);

/** The speed (sim units a tick) at a distance, before a boost. */
export function vgSpeedAt(c: Pick<VgCourse, "rules" | "s0" | "gate">, s: number): number {
  const vb = c.rules.v;
  const span = Math.max(1, c.gate - c.s0);
  const d = Math.min(Math.max(s - c.s0, 0), span);
  return vb + Math.floor((vb * d) / (VG_RAMP * span));
}

function plainTicks(c: Pick<VgCourse, "rules" | "s0" | "gate">): number {
  let s = c.s0;
  let t = VG_LAUNCH_TICKS;
  while (s < c.gate) {
    t++;
    s += vgSpeedAt(c, s);
  }
  return t;
}

/** A tile column's centre (sim units) on a piece. */
export function vgColCentre(p: Pick<VgPiece, "hw">, col: number): number {
  return -p.hw + Math.floor((2 * p.hw * (2 * col + 1)) / (2 * VG_TILE_COLS));
}

/** The tile column a lateral position stands on (−1 off the deck). */
export function vgColAt(p: Pick<VgPiece, "hw">, x: number): number {
  if (x < -p.hw || x > p.hw) return -1;
  return Math.min(VG_TILE_COLS - 1, Math.floor(((x + p.hw) * VG_TILE_COLS) / (2 * p.hw)));
}

export function vgRowAt(p: Pick<VgPiece, "s1" | "rowLen" | "rows">, s: number): number {
  return Math.max(0, Math.min(p.rows.length - 1, Math.floor((s - p.s1) / Math.max(1, p.rowLen))));
}

/** A sliding platform's centre at a tick (a triangle wave). */
export function vgMoverX(p: Pick<VgPiece, "swing" | "phase">, tick: number): number {
  if (!p.swing) return 0;
  const P = VG_MOVER_PERIOD;
  const q = (((tick + p.phase) % P) + P) % P;
  return Math.trunc((p.swing * (P - 4 * Math.abs(q - P / 2))) / P);
}

/** Build one course from a draw stream (no proof). */
function buildCourse(level: VgLevel, draw: (n: number) => number): VgCourse {
  const rules = VG_LEVELS[level];
  // The segments: every course's own pieces, then menu draws until the plain time is about 30 s.
  const segs: [VgCode, number][] = rules.need.map(([c, l]) => [c, l]);
  const lenOf = (list: readonly [VgCode, number][]) => list.reduce((a, [, l]) => a + l, 0) + list.length * ((rules.deck[0] + rules.deck[1]) >> 1);
  const want = Math.floor((1750 * rules.v * 11) / (10 * VG_U) * 10); // course units ×10
  while (lenOf(segs) + 50 + 40 < want) {
    const m = rules.menu[draw(rules.menu.length)]!;
    segs.push([m[0], m[1]]);
  }
  // Shuffle (seeded), keeping a gap or platform off the very first segment.
  for (let i = segs.length - 1; i > 0; i--) {
    const j = draw(i + 1);
    [segs[i], segs[j]] = [segs[j]!, segs[i]!];
  }
  for (let i = 0; i < segs.length; i++) {
    if (segs[0]![0] !== "G" && segs[0]![0] !== "M") break;
    segs.push(segs.shift()!);
  }
  // Strips: three edge strips on decks, early, in the middle and late (sides alternate from the right).
  const nSeg = segs.length;
  const stripAfter = new Set([0, Math.floor(nSeg / 2), Math.floor((nSeg * 4) / 5)]);
  const pieces: VgPiece[] = [];
  let s = 0;
  let nStrip = 0;
  const add = (kind: number, len10: number, hw: number, turn: number, strip = 0): VgPiece => {
    const len = Math.round((len10 * VG_U) / 10);
    const p: VgPiece = {
      kind, s1: s, s2: s + len, hw, turn, drift: turn ? rules.drift : 0, strip, rows: [], safe: [], rowLen: 0, swing: 0, phase: 0,
    };
    pieces.push(p);
    s += len;
    return p;
  };
  const dir = () => (draw(2) ? 1 : -1);
  add(VG_START, 50, Math.floor((rules.hw * 3) / 2), 0);
  add(VG_DECK, 40, rules.hw, 0);
  segs.forEach(([code, len10], i) => {
    if (code === "C") add(VG_DECK, len10, rules.hw, dir());
    else if (code === "B") add(VG_GLASS, len10, rules.bw, 0);
    else if (code === "BC") add(VG_GLASS, len10, rules.bw, dir());
    else if (code === "G") add(VG_GAP, len10, rules.hw, 0);
    else if (code === "M") {
      const p = add(VG_MOVER, len10, rules.hw, 0);
      p.swing = Math.floor((rules.hw * rules.swing) / 100);
      p.phase = draw(VG_MOVER_PERIOD);
    } else {
      const p = add(VG_TILES, len10, rules.hw, code === "TC" ? dir() : 0);
      const n = Math.max(2, Math.round(len10 / 8));
      const rows: number[] = [];
      const safe: number[] = [];
      let sc = 1;
      for (let r = 0; r < n; r++) {
        if (r > 0 && draw(2)) sc = Math.max(0, Math.min(VG_TILE_COLS - 1, sc + (draw(2) ? 1 : -1)));
        let bits = 0;
        for (let c = 0; c < VG_TILE_COLS; c++) if (c !== sc && draw(100) < rules.weak + (r > 1 ? 25 : 0)) bits |= 1 << c;
        rows.push(bits);
        safe.push(sc);
      }
      p.rows = rows;
      p.safe = safe;
      p.rowLen = Math.floor((p.s2 - p.s1) / n);
    }
    const strip = stripAfter.has(i) ? (nStrip++ % 2 ? -1 : 1) : 0;
    const d10 = strip ? 50 : rules.deck[0] + draw(rules.deck[1] - rules.deck[0] + 1);
    add(VG_DECK, d10, rules.hw, 0, strip);
  });
  const fin = add(VG_FINISH, 120, u(2.1), 0);
  // Gems: an arc over every gap and platform, the inside line of every turn (on tiles, the sound column), two on each strip.
  const gems: VgGem[] = [];
  pieces.forEach((p, i) => {
    const len = p.s2 - p.s1;
    const mid = p.s1 + (len >> 1);
    if (p.kind === VG_GAP || p.kind === VG_MOVER) {
      // The arc: the top one at 0.72, the side ones at the height a hop centred on the piece passes them (plain speed).
      const D = VG_AIR * vgSpeedAt({ rules, s0: u(2), gate: pieces[pieces.length - 1]!.s1 + VG_GATE_IN }, p.s1 - VG_AIR * rules.v);
      const side = Math.max(1, Math.floor(VG_AIR / 2 - (VG_AIR * 45 * len) / (100 * D)));
      for (const o of [-45, 0, 45]) gems.push({ s: mid + Math.trunc((len * o) / 100), u: 0, h: o ? vgHopH(side) : u(0.72), piece: i });
    }
    if (p.turn) {
      for (const f of [32, 50, 68]) {
        let gs = p.s1 + Math.trunc((len * f) / 100);
        let gu = Math.trunc((p.turn * p.hw * 55) / 100);
        if (p.kind === VG_TILES) {
          // On tiles: the middle of its row's sound tile.
          const r = vgRowAt(p, gs);
          gs = p.s1 + r * p.rowLen + (p.rowLen >> 1);
          gu = vgColCentre(p, p.safe[r]!);
        }
        gems.push({ s: gs, u: gu, h: 0, piece: i });
      }
    }
    if (p.strip) for (const f of [35, 70]) gems.push({ s: p.s1 + Math.trunc((len * f) / 100), u: Math.trunc((p.strip * p.hw * 80) / 100), h: 0, piece: i });
  });
  gems.sort((a, b) => a.s - b.s);
  const base = { rules, s0: u(2), gate: fin.s1 + VG_GATE_IN };
  return { level, rules, pieces, gems, s0: base.s0, gate: base.gate, plain: plainTicks(base) };
}

/* ================================ The state ================================ */

export const VG_LAUNCH = 0;
export const VG_RUN = 1;
export const VG_FALL = 2;
/** vertigoRev 2: back on the last checkpoint, held until the recovery's two seconds are up. */
export const VG_BACK = 3;

export interface VgState {
  tick: number;
  rev: number;
  seed: number;
  lv: number;
  phase: number;
  /** Distance, across, steering target (sim units); the hop's tick (0 on the deck) and height. */
  s: number;
  u: number;
  tu: number;
  air: number;
  h: number;
  /** The piece under the Dart (index). */
  pi: number;
  /** Boost ticks left, cells, the strip being ridden (piece index, −1 none), its ticks and the strips paid (bits). */
  boost: number;
  cells: number;
  sp: number;
  prog: number;
  paid: number;
  /** Ticks on a weak tile. */
  weakT: number;
  /** The next gem to pass, gems taken, and which (bits, 30 a word). */
  gi: number;
  gems: number;
  got: number[];
  /** Where it went over (distance) and when; the side it went (−1, 1; 0 a dropped tile or a gap). */
  fs: number;
  fallTick: number;
  fallSide: number;
  hops: number;
  boosts: number;
  /** The last gem's and cell's ticks (the juice words). */
  gemTick: number;
  cellTick: number;
  acted: number;
  rejects: number;
  /** 0 running, 1 through the gate (a win), 2 over the edge, 3 the run's limit. */
  ended: number;
  endTick: number;
  std: number;
  /* vertigoRev 2 only (absent on rev 1). */
  /** The route the Dart is on (index + 1, 0 the shared course) and the hop's floor (− a high bridge's height until it lands). */
  route?: number;
  hb?: number;
  /** The furthest distance reached; the last checkpoint (a piece); falls taken. */
  best?: number;
  cp?: number;
  falls?: number;
}

/* ================================ The deal ================================ */

const dealCache = new Map<string, VgDeal>();

/** The deal for a seed and level: a course drawn from the seed, proved by the oracle (drawn again until it is). */
export function vgDeal(seed: number, level: VgLevel, rev: number = VERTIGO_REV): VgDeal {
  const key = rev >= VERTIGO_REV_RACE ? `${seed >>> 0}:${level}:race` : `${seed >>> 0}:${level}`;
  const hit = dealCache.get(key);
  if (hit) return hit;
  if (rev >= VERTIGO_REV_RACE) {
    const race = raceDeal(seed, level);
    if (dealCache.size > 64) dealCache.clear();
    dealCache.set(key, race);
    return race;
  }
  let rng = hashInts([seed >>> 0, 0x56657274, VG_LEVEL_ORDER.indexOf(level)]) | 0;
  const draw = (n: number) => {
    const r = rngBelow(rng, n);
    rng = r.state;
    return r.value;
  };
  for (let draws = 1; draws <= 40; draws++) {
    const course = buildCourse(level, draw);
    const run = runOracle(course, seed, level);
    if (run.ok) {
      const deal: VgDeal = { ...course, proof: run.events, par: run.endTick, draws };
      if (dealCache.size > 64) dealCache.clear();
      dealCache.set(key, deal);
      return deal;
    }
  }
  throw new Error("vertigo: no provable course");
}

export function vgLevelAt(s: Pick<VgState, "lv">): VgLevel {
  return VG_LEVEL_ORDER[s.lv] ?? "normal";
}

export function vgDealOf(s: Pick<VgState, "seed" | "lv"> & { rev?: number }): VgDeal {
  return vgDeal(s.seed, vgLevelAt(s), s.rev);
}

function initWith(c: VgCourse, seed: number, level: VgLevel): VgState {
  return {
    tick: 0, rev: VERTIGO_REV, seed: seed >>> 0, lv: VG_LEVEL_ORDER.indexOf(level), phase: VG_LAUNCH,
    s: c.s0, u: 0, tu: 0, air: 0, h: 0, pi: 0, boost: 0, cells: VG_CELLS_START, sp: -1, prog: 0, paid: 0, weakT: 0,
    gi: 0, gems: 0, got: [], fs: 0, fallTick: 0, fallSide: 0, hops: 0, boosts: 0, gemTick: -999, cellTick: -999,
    acted: 0, rejects: 0, ended: 0, endTick: 0, std: 1,
  };
}

export function vgInit(seed: number, level: VgLevel = "normal", rev: number = VERTIGO_REV): VgState {
  const s = initWith(vgDeal(seed, level, rev), seed, level);
  return rev >= VERTIGO_REV_RACE ? { ...s, rev: VERTIGO_REV_RACE, route: 0, hb: 0, best: s.s, cp: 0, falls: 0 } : s;
}

/** The hop's height after `t` of VG_AIR ticks. */
export function vgHopH(t: number): number {
  if (t <= 0 || t >= VG_AIR) return 0;
  return Math.trunc((4 * VG_HOP_H * t * (VG_AIR - t)) / (VG_AIR * VG_AIR));
}

export function vgGot(s: Pick<VgState, "got">, i: number): boolean {
  return (((s.got[(i / 30) | 0] ?? 0) >> (i % 30)) & 1) === 1;
}

/** Whether the deck holds the Dart here (on the deck: the piece, its tiles or its platform). */
function support(c: VgCourse, p: VgPiece, s: number, x: number, tick: number): { ok: boolean; weak: boolean; carry: number } {
  if (p.kind === VG_GAP) return { ok: false, weak: false, carry: 0 };
  if (p.kind === VG_MOVER) {
    if (s < p.s1 + VG_MOVER_LEAD || s >= p.s2 - VG_MOVER_LEAD) return { ok: false, weak: false, carry: 0 };
    const m = vgMoverX(p, tick);
    const pw = Math.floor((c.rules.hw * VG_MOVER_PW) / 100);
    return { ok: Math.abs(x - m) <= pw, weak: false, carry: m - vgMoverX(p, tick - 1) };
  }
  if (x < -p.hw || x > p.hw) return { ok: false, weak: false, carry: 0 };
  if (p.kind === VG_TILES) {
    const col = vgColAt(p, x);
    const weak = ((p.rows[vgRowAt(p, s)]! >> col) & 1) === 1;
    return { ok: true, weak, carry: 0 };
  }
  return { ok: true, weak: false, carry: 0 };
}

/** Whether the sim takes a hop or a boost now. */
export function vgCanHop(s: VgState): boolean {
  return !s.ended && s.phase === VG_RUN && s.air === 0;
}
export function vgCanBoost(s: VgState): boolean {
  return !s.ended && s.phase === VG_RUN && s.boost === 0 && s.cells > 0;
}

function stepWith(c: VgCourse, state: VgState, input: ArcadeInputEvent | null): VgState {
  if (state.ended) return state;
  let s: VgState = { ...state, tick: state.tick + 1 };
  if (s.phase === VG_FALL) {
    // The tumble: on along the course, sideways off the edge, down.
    const k = s.tick - s.fallTick;
    s.s += vgSpeedAt(c, s.s) >> 1;
    s.u += s.fallSide * 12;
    s.h -= 6 * k;
    if (k >= VG_FALL_TICKS) s = { ...s, ended: 2, endTick: s.tick };
    return s;
  }
  if (input && input.k === VG_INPUT) {
    s.acted = 1;
    if (input.a) s.tu = Math.max(-VG_TU_MAX, Math.min(VG_TU_MAX, s.tu + input.a));
    if (input.b) {
      if (vgCanHop(s)) {
        s.air = 1;
        s.hops++;
      } else s.rejects++;
    }
    if (input.c) {
      if (vgCanBoost(s)) {
        s.boost = VG_BOOST_TICKS;
        s.cells--;
        s.boosts++;
      } else s.rejects++;
    }
  }
  if (s.phase === VG_LAUNCH) {
    s.u += Math.max(-VG_LAT, Math.min(VG_LAT, s.tu - s.u));
    if (s.tick >= VG_LAUNCH_TICKS) s.phase = VG_RUN;
    return s;
  }
  // Forward.
  const prevS = s.s;
  let v = vgSpeedAt(c, s.s);
  if (s.boost > 0) {
    v = Math.floor((v * 3) / 2);
    s.boost--;
  }
  s.s += v;
  while (s.pi < c.pieces.length - 1 && c.pieces[s.pi]!.s2 <= s.s) s.pi++;
  const p = c.pieces[s.pi]!;
  // A turn's drift (outward), then steering.
  if (p.turn) {
    s.tu = Math.max(-VG_TU_MAX, Math.min(VG_TU_MAX, s.tu - p.turn * p.drift));
    s.u -= p.turn * p.drift;
  }
  s.u += Math.max(-VG_LAT, Math.min(VG_LAT, s.tu - s.u));
  // The hop.
  if (s.air > 0) {
    s.air++;
    if (s.air >= VG_AIR) s.air = 0;
  }
  s.h = vgHopH(s.air);
  // The deck.
  if (s.air === 0) {
    const sup = support(c, p, s.s, s.u, s.tick);
    if (sup.ok && sup.carry) {
      s.u += sup.carry;
      s.tu = Math.max(-VG_TU_MAX, Math.min(VG_TU_MAX, s.tu + sup.carry));
    }
    s.weakT = sup.ok && sup.weak ? s.weakT + 1 : 0;
    if (!sup.ok || s.weakT > VG_WEAK_GRACE) {
      const side = p.kind === VG_GAP || p.kind === VG_MOVER || sup.ok ? 0 : s.u < 0 ? -1 : 1;
      return { ...s, phase: VG_FALL, fs: s.s, fallTick: s.tick, fallSide: side, boost: 0 };
    }
    // An edge strip.
    if (p.strip) {
      if (s.sp !== s.pi) s = { ...s, sp: s.pi, prog: 0 };
      const side = Math.trunc((p.strip * s.u * 100) / p.hw);
      if (side >= VG_STRIP_IN && side <= VG_STRIP_OUT) {
        s.prog++;
        const bit = 1 << (s.pi % 30);
        if (s.prog >= VG_CELL_TICKS && !(s.paid & bit)) {
          s.paid |= bit;
          s.cellTick = s.tick;
          if (s.cells < VG_CELLS_MAX) s.cells++;
        }
      }
    }
  } else s.weakT = 0;
  // Gems the Dart passes.
  while (s.gi < c.gems.length && c.gems[s.gi]!.s <= s.s) {
    const g = c.gems[s.gi]!;
    if (g.s > prevS && Math.abs(s.u - g.u) <= VG_DART_HW + VG_GEM_R && Math.abs(s.h - g.h) <= VG_GEM_H) {
      const got = s.got.slice();
      const w = (s.gi / 30) | 0;
      while (got.length <= w) got.push(0);
      got[w] = got[w]! | (1 << (s.gi % 30));
      s = { ...s, got, gems: s.gems + 1, gemTick: s.tick };
    }
    s.gi++;
  }
  if (s.s >= c.gate) return { ...s, ended: 1, endTick: s.tick };
  if (s.tick >= VG_RUN_TICKS) return { ...s, ended: 3, endTick: s.tick, fs: s.s };
  return s;
}

export function vgStep(state: VgState, input: ArcadeInputEvent | null): VgState {
  if (state.ended) return state;
  if (state.rev >= VERTIGO_REV_RACE) return stepRace(vgDealOf(state), state, input);
  return stepWith(vgDealOf(state), state, input);
}

/* ================================ The race (vertigoRev 2) ================================ */

/**
 * vertigoRev 2's trial values (docs/gameplay/games/vertigo.md; Joe's tuning is here). Lengths in course units ×10, widths
 * and heights in sim units, times in ticks. The levels keep VG_LEVELS' speeds, widths, turns, tiles and platforms.
 */
export const VG2 = {
  /** The direct line's plain time, launch left out: the course is drawn to about this long. */
  plain: 1600,
  /** Splits a course; the chance (%) that one of them offers the high bridge in place of the narrow route. */
  splits: { easy: 2, normal: 2, hard: 2, expert: 3 },
  high: { easy: 40, normal: 50, hard: 60, expert: 70 },
  /** The aprons before a split and after its rejoin, and the routes between them. */
  apron: 45,
  route: { easy: 160, normal: 180, hard: 180, expert: 180 },
  /** The wide route's road is this long (÷ 100 of the direct one). */
  wideLong: { easy: 120, normal: 120, hard: 120, expert: 125 },
  /** The short routes' half width. */
  narrow: { easy: u(0.8), normal: u(0.65), hard: u(0.58), expert: u(0.52) },
  /** The high bridge's height, and its gap in ticks of plain flight there (a plain hop covers 42 at that height, a boosted one 63). */
  highUp: u(0.35),
  highGap: { easy: 46, normal: 47, hard: 48, expert: 49 },
  /** An edge strip's deck: long enough to land on, cross to the edge and fill a cell with a boost burning. */
  strip: { easy: 50, normal: 50, hard: 55, expert: 70 },
  /** A fall: this long from going over to flying again, the first VG_FALL_TICKS of it the tumble. */
  recover: 120,
  /** A checkpoint puts the Dart this far into its piece. A fall ends the boost burning; cells stay, a strip pays once. */
  cpIn: u(0.4),
  /** Speed is full at the target: the direct line with this many boosts spent, and this much slack; none at the buzzer. */
  targetBoosts: 4,
  targetSlack: 60,
} as const;

/** Whether a piece is laid on the shared course. */
const shared = (p: VgPiece) => !p.route;

function raceCourse(level: VgLevel, draw: (n: number) => number): VgCourse {
  const rules = VG_LEVELS[level];
  const nSplit = VG2.splits[level];
  const segs: [VgCode, number][] = rules.need.map(([c, l]) => [c, l]);
  const deckMid = (rules.deck[0] + rules.deck[1]) >> 1;
  const splitLen = 2 * VG2.apron + VG2.route[level] + deckMid;
  const want = Math.floor((((VG2.plain * rules.v * 11) / 10) * 10) / VG_U);
  const lenOf = () => segs.reduce((a, [, l]) => a + l + deckMid, 0) + nSplit * splitLen;
  while (lenOf() + 50 + 40 < want) {
    const m = rules.menu[draw(rules.menu.length)]!;
    segs.push([m[0], m[1]]);
  }
  for (let i = segs.length - 1; i > 0; i--) {
    const j = draw(i + 1);
    [segs[i], segs[j]] = [segs[j]!, segs[i]!];
  }
  for (let i = 0; i < segs.length; i++) {
    if (segs[0]![0] !== "G" && segs[0]![0] !== "M") break;
    segs.push(segs.shift()!);
  }
  const nSeg = segs.length;
  // The three strips come early enough for every cell to be spent before the gate.
  const stripAfter = new Set([0, Math.floor(nSeg / 3), Math.floor((nSeg * 2) / 3)]);
  // The splits stand evenly through the course; at most one offers the high bridge.
  const splitAfter = new Map<number, number>();
  for (let k = 0; k < nSplit; k++) splitAfter.set(Math.max(1, Math.floor((nSeg * (k + 1)) / (nSplit + 1))), k);
  const highAt = draw(100) < VG2.high[level] ? draw(nSplit) : -1;
  const pieces: VgPiece[] = [];
  const routes: VgRoute[] = [];
  let s = 0;
  let nStrip = 0;
  let open: number[] = [];
  const add = (kind: number, len: number, hw: number, turn: number, more: Partial<VgPiece> = {}): VgPiece => {
    const p: VgPiece = {
      kind, s1: s, s2: s + len, hw, turn, drift: turn ? rules.drift : 0, strip: 0, rows: [], safe: [], rowLen: 0, swing: 0, phase: 0, ...more,
    };
    const at = pieces.length;
    for (const i of open) pieces[i]!.nx = [...(pieces[i]!.nx ?? []), at];
    pieces.push(p);
    open = [at];
    s += len;
    return p;
  };
  const L = (len10: number) => Math.round((len10 * VG_U) / 10);
  const dir = () => (draw(2) ? 1 : -1);
  const tiles = (p: VgPiece, len10: number) => {
    const n = Math.max(2, Math.round(len10 / 8));
    const rows: number[] = [];
    const safe: number[] = [];
    let sc = 1;
    for (let r = 0; r < n; r++) {
      if (r > 0 && draw(2)) sc = Math.max(0, Math.min(VG_TILE_COLS - 1, sc + (draw(2) ? 1 : -1)));
      let bits = 0;
      for (let c = 0; c < VG_TILE_COLS; c++) if (c !== sc && draw(100) < rules.weak + (r > 1 ? 25 : 0)) bits |= 1 << c;
      rows.push(bits);
      safe.push(sc);
    }
    p.rows = rows;
    p.safe = safe;
    p.rowLen = Math.floor((p.s2 - p.s1) / n);
  };
  const split = (k: number) => {
    const side = dir();
    const hwN = VG2.narrow[level];
    const kind = k === highAt ? "high" : "narrow";
    const apron = { cx: side * (rules.hw - hwN), cp: true as const };
    add(VG_DECK, L(VG2.apron), rules.hw + hwN, 0, apron);
    const fork = open;
    const s1 = s;
    const s2 = s1 + L(VG2.route[level]);
    const wide = routes.push({ split: k, kind: "wide", side, c: side * rules.hw, hw: rules.hw, s1, s2, long: VG2.wideLong[level] });
    const short = routes.push({ split: k, kind, side: -side, c: -side * hwN, hw: hwN, s1, s2, long: 100 });
    const lay = {
      wide: () => {
        const q = Math.floor((s2 - s1) / 4);
        add(VG_DECK, q, rules.hw, side, { route: wide });
        add(VG_DECK, 2 * q, rules.hw, -side, { route: wide });
        add(VG_DECK, s2 - s, rules.hw, side, { route: wide });
      },
      short: () => {
        if (kind === "high") {
          // The gap: too far for a plain hop at the speed the Dart flies here, in reach of a boosted one.
          const v = rules.v + Math.floor((rules.v * Math.min(s, L(want))) / (VG_RAMP * L(want)));
          add(VG_GAP, VG2.highGap[level] * v, hwN, 0, { route: short });
          add(VG_DECK, L(50), hwN, 0, { route: short, fl: VG2.highUp });
          add(VG_GLASS, L(40), hwN, 0, { route: short });
          add(VG_DECK, s2 - s, hwN, 0, { route: short });
        } else {
          const t10 = level === "easy" ? 40 : 48;
          add(VG_DECK, L(30), hwN, 0, { route: short });
          tiles(add(VG_TILES, L(t10), hwN, 0, { route: short }), t10);
          add(VG_GLASS, L(24), hwN, 0, { route: short });
          tiles(add(VG_TILES, L(t10), hwN, 0, { route: short }), t10);
          add(VG_DECK, s2 - s, hwN, 0, { route: short });
        }
      },
    };
    // The route left of the middle is laid first, so a fork's `nx` reads [left, right].
    const ends: number[] = [];
    for (const which of side < 0 ? (["wide", "short"] as const) : (["short", "wide"] as const)) {
      s = s1;
      open = fork;
      lay[which]();
      ends.push(...open);
    }
    open = ends;
    s = s2;
    add(VG_DECK, L(VG2.apron), rules.hw + hwN, 0, apron);
    add(VG_DECK, L(deckMid), rules.hw, 0, { cp: true });
  };
  add(VG_START, L(50), Math.floor((rules.hw * 3) / 2), 0, { cp: true });
  add(VG_DECK, L(40), rules.hw, 0);
  segs.forEach(([code, len10], i) => {
    if (code === "C") add(VG_DECK, L(len10), rules.hw, dir());
    else if (code === "B") add(VG_GLASS, L(len10), rules.bw, 0);
    else if (code === "BC") add(VG_GLASS, L(len10), rules.bw, dir());
    else if (code === "G") add(VG_GAP, L(len10), rules.hw, 0);
    else if (code === "M") add(VG_MOVER, L(len10), rules.hw, 0, { swing: Math.floor((rules.hw * rules.swing) / 100), phase: draw(VG_MOVER_PERIOD) });
    else tiles(add(VG_TILES, L(len10), rules.hw, code === "TC" ? dir() : 0), len10);
    const strip = stripAfter.has(i) ? (nStrip % 2 ? -1 : 1) : 0;
    add(VG_DECK, L(strip ? VG2.strip[level] : rules.deck[0] + draw(rules.deck[1] - rules.deck[0] + 1)), rules.hw, 0, { cp: true, strip, ...(strip ? { sid: nStrip++ } : {}) });
    const k = splitAfter.get(i);
    if (k !== undefined) split(k);
  });
  const fin = add(VG_FINISH, L(120), u(2.1), 0);
  const base = { rules, s0: u(2), gate: fin.s1 + VG_GATE_IN };
  // The guides: an arc over every gap and platform (the boosted hop's over a high bridge's), a turn's inside line, the sound tiles, the strips.
  const gems: VgGem[] = [];
  pieces.forEach((p, i) => {
    const len = p.s2 - p.s1;
    const of = p.route ? { route: p.route } : {};
    if (p.kind === VG_GAP || p.kind === VG_MOVER) {
      const hw = p.route ? VG2.highUp : 0;
      for (const o of [10, 50, 90]) gems.push({ s: p.s1 + Math.trunc((len * o) / 100), u: 0, h: o === 50 ? u(0.72) : Math.max(hw, u(0.35)) + u(0.08), piece: i, ...of });
    } else if (p.kind === VG_TILES) {
      p.rows.forEach((_, r) => {
        if (r % 2 === 0 || r === p.rows.length - 1) gems.push({ s: p.s1 + r * p.rowLen + (p.rowLen >> 1), u: vgColCentre(p, p.safe[r]!), h: 0, piece: i, ...of });
      });
    } else if (p.turn) {
      for (const f of [32, 50, 68]) gems.push({ s: p.s1 + Math.trunc((len * f) / 100), u: Math.trunc((p.turn * p.hw * 55) / 100), h: 0, piece: i, ...of });
    }
    if (p.strip) for (const f of [35, 70]) gems.push({ s: p.s1 + Math.trunc((len * f) / 100), u: Math.trunc((p.strip * p.hw * 80) / 100), h: 0, piece: i });
  });
  gems.sort((a, b) => a.s - b.s || a.piece - b.piece);
  return { level, rules, pieces, gems, s0: base.s0, gate: base.gate, plain: plainTicks(base), rev: VERTIGO_REV_RACE, routes };
}

/** The race's deal. Its Speed target is worked out from the course (the check proves it on every dealt seed), so no phone runs an oracle. */
function raceDeal(seed: number, level: VgLevel): VgDeal {
  let rng = hashInts([seed >>> 0, 0x52616365, VG_LEVEL_ORDER.indexOf(level)]) | 0;
  const course = raceCourse(level, (n) => {
    const r = rngBelow(rng, n);
    rng = r.state;
    return r.value;
  });
  // A boost at ×1.5 saves half its length.
  return { ...course, proof: [], par: course.plain - VG2.targetBoosts * (VG_BOOST_TICKS >> 1) + VG2.targetSlack, draws: 1 };
}

/** The pieces after one (two at a split), and whether the one before it is a gap or a platform, on either stamp. */
export function vgNext(c: Pick<VgCourse, "pieces">, i: number): readonly number[] {
  return c.pieces[i]!.nx ?? (i + 1 < c.pieces.length ? [i + 1] : []);
}
export function vgAfterGap(c: Pick<VgCourse, "pieces" | "rev">, i: number): boolean {
  const p = c.rev ? c.pieces.find((q) => q.nx?.includes(i)) : c.pieces[i - 1];
  return !!p && (p.kind === VG_GAP || p.kind === VG_MOVER);
}

/** The route a state is on (none on the shared course, and on rev 1). */
export function vgRouteOf(c: Pick<VgCourse, "routes">, s: Pick<VgState, "route">): VgRoute | null {
  return s.route ? (c.routes?.[s.route - 1] ?? null) : null;
}

function raceFall(s: VgState, side: number): VgState {
  return { ...s, phase: VG_FALL, fs: s.s, fallTick: s.tick, fallSide: side, boost: 0, falls: (s.falls ?? 0) + 1, sp: -1, prog: 0, weakT: 0 };
}

const clampTu = (tu: number) => Math.max(-VG_TU_MAX, Math.min(VG_TU_MAX, tu));

function stepRace(c: VgCourse, state: VgState, input: ArcadeInputEvent | null): VgState {
  let s: VgState = { ...state, tick: state.tick + 1 };
  const timeUp = (x: VgState): VgState => (x.tick >= VG_RUN_TICKS ? { ...x, ended: 3, endTick: x.tick } : x);
  const asked = input && input.k === VG_INPUT ? input : null;
  if (asked) s.acted = 1;
  if (s.phase === VG_FALL) {
    const k = s.tick - s.fallTick;
    if (k < VG_FALL_TICKS) {
      s.s += vgSpeedAt(c, s.s) >> 1;
      s.u += s.fallSide * 12;
      s.h -= 6 * k;
      return timeUp(s);
    }
    // Back on the last checkpoint, held until the two seconds are up (counted once, from going over).
    const p = c.pieces[s.cp!]!;
    // Never further on than where it went over.
    const at = shared(p) && s.cp ? Math.min(p.s1 + VG2.cpIn, Math.max(p.s1, s.fs)) : c.s0;
    s = { ...s, phase: VG_BACK, s: at, u: 0, tu: 0, air: 0, h: 0, hb: 0, pi: s.cp!, route: 0, gi: 0 };
  }
  if (s.phase === VG_LAUNCH || s.phase === VG_BACK) {
    // Steering only.
    if (asked?.a) s.tu = clampTu(s.tu + asked.a);
    if (asked && (asked.b || asked.c)) s.rejects++;
    s.u += Math.max(-VG_LAT, Math.min(VG_LAT, s.tu - s.u));
    while (s.gi < c.gems.length && c.gems[s.gi]!.s <= s.s) s.gi++;
    if (s.phase === VG_LAUNCH ? s.tick >= VG_LAUNCH_TICKS : s.tick - s.fallTick >= VG2.recover) s.phase = VG_RUN;
    return timeUp(s);
  }
  if (asked) {
    if (asked.a) s.tu = clampTu(s.tu + asked.a);
    if (asked.b) {
      if (vgCanHop(s)) {
        s.air = 1;
        s.hops++;
      } else s.rejects++;
    }
    if (asked.c) {
      if (vgCanBoost(s)) {
        s.boost = VG_BOOST_TICKS;
        s.cells--;
        s.boosts++;
      } else s.rejects++;
    }
  }
  // Forward: a longer road covers the same share of the course more slowly.
  let v = vgSpeedAt(c, s.s);
  if (s.boost > 0) {
    v = Math.floor((v * 3) / 2);
    s.boost--;
  }
  const on = vgRouteOf(c, s);
  if (on) v = Math.floor((v * 100) / on.long);
  s.s += v;
  if (s.air > 0) {
    s.air++;
    s.h = vgHopH(s.air) + s.hb!;
  }
  // The next piece; at a fork, the route on the Dart's side of the middle, whose own middle is then `u` 0.
  while (c.pieces[s.pi]!.nx && c.pieces[s.pi]!.s2 <= s.s) {
    const nx = c.pieces[s.pi]!.nx!;
    const to = nx.length > 1 && s.u >= 0 ? nx[1]! : nx[0]!;
    const from = vgRouteOf(c, s)?.c ?? 0;
    const p = c.pieces[to]!;
    s.pi = to;
    s.route = p.route ?? 0;
    const shift = from - (vgRouteOf(c, s)?.c ?? 0);
    s.u += shift;
    s.tu = clampTu(s.tu + shift);
    if (p.fl) {
      // A high bridge: the Dart must arrive above it, or it flies into its end.
      s.hb = -p.fl;
      s.h = vgHopH(s.air) + s.hb;
      if (s.h < 0 || s.air === 0) return timeUp(raceFall(s, 0));
    }
  }
  const p = c.pieces[s.pi]!;
  if (p.turn) {
    s.tu = clampTu(s.tu - p.turn * p.drift);
    s.u -= p.turn * p.drift;
  }
  s.u += Math.max(-VG_LAT, Math.min(VG_LAT, s.tu - s.u));
  if (s.air >= VG_AIR || (s.hb! < 0 && s.air > VG_AIR >> 1 && s.h <= 0)) {
    s.air = 0;
    s.h = 0;
    s.hb = 0;
  }
  if (s.s > s.best!) s.best = Math.min(s.s, c.gate);
  // The gate: reached on the buzzer's own tick, or in the air, is a finish.
  if (s.s >= c.gate) return { ...s, ended: 1, endTick: s.tick };
  if (s.air === 0) {
    const sup = support(c, p, s.s, s.u - (p.cx ?? 0), s.tick);
    if (sup.ok && sup.carry) {
      s.u += sup.carry;
      s.tu = clampTu(s.tu + sup.carry);
    }
    s.weakT = sup.ok && sup.weak ? s.weakT + 1 : 0;
    if (!sup.ok || s.weakT > VG_WEAK_GRACE) {
      const side = p.kind === VG_GAP || p.kind === VG_MOVER || sup.ok ? 0 : s.u < (p.cx ?? 0) ? -1 : 1;
      return timeUp(raceFall(s, side));
    }
    if (p.cp) s.cp = s.pi;
    if (p.strip) {
      if (s.sp !== s.pi) s = { ...s, sp: s.pi, prog: 0 };
      const side = Math.trunc((p.strip * s.u * 100) / p.hw);
      if (side >= VG_STRIP_IN && side <= VG_STRIP_OUT) {
        s.prog++;
        const bit = 1 << p.sid!;
        if (s.prog >= VG_CELL_TICKS && !(s.paid & bit)) {
          s.paid |= bit;
          s.cellTick = s.tick;
          if (s.cells < VG_CELLS_MAX) s.cells++;
        }
      }
    }
  } else s.weakT = 0;
  while (s.gi < c.gems.length && c.gems[s.gi]!.s <= s.s) s.gi++;
  return timeUp(s);
}

/* ================================ Scoring ================================ */

export const VG_COURSE_MAX = 120;
export const VG_GEMS_MAX = 40;
export const VG_PACE_MAX = 40;

export const VG_STD_SPEC: StdSpec = {
  field: "vertigoRev",
  rev: VERTIGO_REV,
  parts: [
    { key: "core", label: "Course", max: VG_COURSE_MAX, how: "a straight line over the distance reached, all of it at the finish gate" },
    { key: "gems", label: "Gems", max: VG_GEMS_MAX, item: "gem", how: "the share of the course's gems taken" },
    { key: "pace", label: "Pace", max: VG_PACE_MAX, how: "a finish only: all of it at the par (boost cells earned and spent), none at the plain-speed time" },
  ],
};

/** vertigoRev 2: a finish and how fast it was. */
export const VG2_FINISH = 150;
export const VG2_SPEED = 50;
export const VG_STD_SPEC_RACE: StdSpec = {
  field: "vertigoRev",
  rev: VERTIGO_REV_RACE,
  parts: [
    { key: "core", label: "Course", max: VG2_FINISH, how: "a straight line over the furthest point reached, 150 at the gate and never more than 149 short of it" },
    { key: "pace", label: "Speed", max: VG2_SPEED, how: "a finish only: all of it at the course’s target time, none at the 45-second buzzer" },
  ],
};
/** vertigoRev 3: the race's own two parts. */
export const VG_STD_SPEC_DRAG: StdSpec = { ...VG_STD_SPEC_RACE, rev: VERTIGO_REV_DRAG };
export const vgStdSpec = (rev?: number | null): StdSpec => ((rev ?? 1) >= VERTIGO_REV_DRAG ? VG_STD_SPEC_DRAG : (rev ?? 1) >= VERTIGO_REV_RACE ? VG_STD_SPEC_RACE : VG_STD_SPEC);

/** The share of the course reached, in `of` parts (the race strip's progress). */
export function vgCourseShare(s: VgState, of: number): number {
  const c = vgDealOf(s);
  return Math.floor((Math.max(0, Math.min(vgReached(s, c), c.gate - c.s0)) * of) / (c.gate - c.s0));
}

/** The distance reached (sim units from the start), and the whole course's. */
export function vgReached(s: VgState, c: Pick<VgCourse, "s0" | "gate">): number {
  if (s.rev >= VERTIGO_REV_RACE) return Math.max(0, Math.min(s.best ?? 0, c.gate) - c.s0);
  const at = s.ended === 1 ? c.gate : s.phase === VG_FALL || s.ended ? s.fs || s.s : s.s;
  return Math.max(0, Math.min(at, c.gate) - c.s0);
}

export function vertigoStdParts(state: VgState): StdPart[] | null {
  if (!state || !state.std) return null;
  const c = vgDealOf(state);
  const total = c.gate - c.s0;
  const reached = vgReached(state, c);
  const won = state.ended === 1;
  const pace = won ? stdSpeedInt(VG_PACE_MAX, state.endTick, c.par, c.plain) : 0;
  const pct = Math.floor((reached * 100) / total);
  if (state.rev >= VERTIGO_REV_RACE) {
    const secs = (t: number) => (Math.floor((t * 100) / 60) / 100).toFixed(2);
    return [
      stdPart(VG_STD_SPEC_RACE, "core", stdLine(VG2_FINISH, won ? total : Math.min(reached, total - 1), total), won ? "through the gate" : `${pct}% of the course`),
      stdPart(VG_STD_SPEC_RACE, "pace", won ? stdSpeedInt(VG2_SPEED, state.endTick, c.par, VG_RUN_TICKS) : 0, won ? `${secs(state.endTick)} s, target ${secs(c.par)} s` : "no finish"),
    ];
  }
  return [
    stdPart(VG_STD_SPEC, "core", stdLine(VG_COURSE_MAX, reached, total), won ? "through the gate" : `${pct}% of the course`),
    stdPart(VG_STD_SPEC, "gems", stdLine(VG_GEMS_MAX, state.gems, c.gems.length), `${state.gems} of ${c.gems.length} gems`),
    stdPart(VG_STD_SPEC, "pace", pace, won ? `${((state.endTick / 60) | 0)} s, par ${((c.par / 60) | 0)} s` : "no finish"),
  ];
}

export function vertigoScore(state: VgState): number {
  return stdScore(vertigoStdParts(state) ?? [], Boolean(state.acted));
}

export const VG_BAND_CURVE = bandCurve([0, 1], [0, VG_COURSE_MAX]);
/** vertigoRev 2: the share of the course (0–1), up to the finish. */
export const VG_RACE_CURVE = bandCurve([0, 1], [0, VG2_FINISH]);

export function vertigoBandParts(state: VgState): BandParts {
  const parts = vertigoStdParts(state) ?? [];
  const core = parts[0]?.points ?? 0;
  const c = vgDealOf(state);
  const pct = Math.floor((vgReached(state, c) * 100) / (c.gate - c.s0));
  return { units: pct, points: core, bonus: stdSum(parts) - core, penalty: 0, finished: state.ended === 1, text: `${pct}% of the course` };
}

/* ============================== Checkpoints ============================== */

export const VG_CHECKPOINT_INTERVAL = 300;
export const VG_CHECKPOINT_KEYS = ["tick", "gems", "ended", "checksum"] as const;
export interface VgCheckpoint {
  tick: number;
  gems: number;
  ended: number;
  checksum: number;
}

export function vgCheckpoint(s: VgState): VgCheckpoint {
  const flat = [s.tick, s.phase, s.s, s.s >> 16, s.u, s.tu, s.air, s.pi, s.boost, s.cells, s.prog, s.paid, s.weakT, s.gems, s.hops, s.ended, s.lv];
  if (s.rev >= VERTIGO_REV_RACE) flat.push(s.route!, s.hb!, s.best!, s.cp!, s.falls!);
  return { tick: s.tick, gems: s.gems, ended: s.ended, checksum: hashInts(flat) };
}

const INPUT_RANGES = [inputRange(VG_INPUT, [-VG_STEER_MAX, VG_STEER_MAX], [0, 1], [0, 1])];

const games = new Map<string, ArcadeGame<VgState, ArcadeInputEvent | null>>();
/** The game at a level (Normal unless the stored puzzle says otherwise) on the round's stamp (none: 1). */
export function vertigoGameFor(level?: unknown, rev?: number | null): ArcadeGame<VgState, ArcadeInputEvent | null> {
  const lv = vgLevelOf(level);
  const race = (rev ?? 1) >= VERTIGO_REV_RACE;
  const key = race ? `${lv}:race` : lv;
  let g = games.get(key);
  if (!g) {
    g = {
      key: "vertigo",
      runTicks: VG_RUN_TICKS,
      init: (seed) => vgInit(seed, lv, race ? VERTIGO_REV_RACE : VERTIGO_REV),
      step: vgStep,
      isOver: (s) => s.ended !== 0,
      score: vertigoScore,
      draw: () => {},
      inputRanges: INPUT_RANGES,
    };
    games.set(key, g);
  }
  return g;
}
export const vertigoGame = vertigoGameFor("normal");

/* ================================ The oracle ================================ */

/** A piece's own line, a distance along it: a turn's inside line, a strip's band, a tile field's sound column. */
function pieceLine(c: VgCourse, p: VgPiece, s: number): number {
  if (p.kind === VG_GAP || p.kind === VG_MOVER) return 0;
  if (p.kind === VG_TILES) return vgColCentre(p, p.safe[vgRowAt(p, s + 5 * c.rules.v)]!);
  if (p.strip) return Math.trunc((p.strip * p.hw * 80) / 100);
  if (p.turn) return Math.trunc((p.turn * p.hw * 55) / 100);
  return 0;
}

/** Where the oracle steers for, a distance along: its piece's line, or the next piece's when that one is close and asks. */
export function vgLine(c: VgCourse, s: number): number {
  let i = 0;
  while (i < c.pieces.length - 1 && c.pieces[i]!.s2 <= s) i++;
  const p = c.pieces[i]!;
  const here = pieceLine(c, p, s);
  const next = c.pieces[i + 1];
  if (!next || p.kind === VG_GAP || p.kind === VG_MOVER) return here;
  const lead = next.s1 - s;
  const v = c.rules.v;
  // Off a tile field only at its very end (its last row's sound column holds until then); a hop takes off from it.
  if (p.kind === VG_TILES) return next.kind === VG_GAP || next.kind === VG_MOVER || lead >= 3 * v ? here : pieceLine(c, next, next.s1);
  if (next.kind === VG_GAP || next.kind === VG_MOVER) return lead < 10 * v ? 0 : here;
  const there = pieceLine(c, next, next.s1);
  if (lead < 14 * v && (next.kind === VG_TILES || Math.abs(here) > Math.trunc((next.hw * 6) / 10))) return there;
  return here;
}

function hazardAhead(c: VgCourse, s: number): number {
  for (let i = 0; i < c.pieces.length; i++) {
    const p = c.pieces[i]!;
    if ((p.kind === VG_GAP || p.kind === VG_MOVER) && p.s1 > s) return i;
  }
  return -1;
}

/** The oracle's steering for a state (an input with only `a` set, or null). */
function oracleSteer(c: VgCourse, s: VgState, t: number): ArcadeInputEvent | null {
  // In the air over (or about to cross) a gap or platform: its gems' line, the middle.
  const p = c.pieces[s.pi]!;
  const nx = c.pieces[s.pi + 1];
  const hazard = p.kind === VG_GAP || p.kind === VG_MOVER || (nx !== undefined && (nx.kind === VG_GAP || nx.kind === VG_MOVER));
  const want = s.air > 0 && hazard ? 0 : vgLine(c, s.s + 2 * c.rules.v);
  const a = Math.max(-VG_STEER_MAX, Math.min(VG_STEER_MAX, want - s.tu));
  return Math.abs(a) >= 8 ? { t, k: VG_INPUT, a, b: 0, c: 0, d: 0 } : null;
}

/** Whether a boost spent now stays clear of every tile field and unpaid strip and of a hop already planned, and ends before the gate. */
function boostClear(c: VgCourse, s: VgState, planned: ReadonlyMap<number, number>): boolean {
  const reach = s.s + Math.floor((vgSpeedAt(c, s.s) * 3 * (VG_BOOST_TICKS + VG_AIR)) / 2);
  if (reach >= c.gate) return false;
  for (let i = s.pi; i < c.pieces.length; i++) {
    const p = c.pieces[i]!;
    if (p.s1 > reach) break;
    if (p.kind === VG_TILES || ((p.kind === VG_GAP || p.kind === VG_MOVER) && p.s1 > s.s && planned.has(i))) return false;
    if (p.strip && !(s.paid & (1 << (i % 30)))) return false;
  }
  return true;
}

/** Run a state on under the oracle's steering only (no hops, no boosts), hopping at `hopAt`; until `until` or the end. */
function rollout(c: VgCourse, s0: VgState, hopAt: number, untilS: number): VgState {
  let s = s0;
  let guard = 0;
  while (!s.ended && s.phase !== VG_FALL && (s.s < untilS || s.air > 0) && guard++ < 600) {
    const t = s.tick + 1;
    let ev = oracleSteer(c, s, t);
    if (t === hopAt) ev = { t, k: VG_INPUT, a: ev?.a ?? 0, b: 1, c: 0, d: 0 };
    s = stepWith(c, s, ev);
  }
  return s;
}

/** The hop tick for a hazard: of the take-offs that clear it and take its gems, the middle one. */
function planHop(c: VgCourse, s: VgState, hz: number): number {
  const p = c.pieces[hz]!;
  const want = hz; // gems on this piece
  const gemsOn = c.gems.filter((g) => g.piece === want).length;
  const okTicks: number[] = [];
  const clearTicks: number[] = [];
  // March forward tick by tick (no hop), and from each try a hop.
  let base = s;
  for (let k = 0; k < 200 && base.s < p.s1 && !base.ended && base.phase !== VG_FALL; k++) {
    const t = base.tick + 1;
    const after = rollout(c, base, t, p.s2 + 2 * c.rules.v);
    if (!after.ended && after.phase !== VG_FALL) {
      const taken = c.gems.reduce((n, g, i) => n + (g.piece === want && vgGot(after, i) ? 1 : 0), 0);
      clearTicks.push(t);
      if (taken === gemsOn) okTicks.push(t);
    }
    base = stepWith(c, base, oracleSteer(c, base, t));
  }
  const pick = okTicks.length ? okTicks : clearTicks;
  if (!pick.length) return -1;
  return pick[pick.length >> 1]!;
}

function runOracle(c: VgCourse, seed: number, level: VgLevel): { ok: boolean; events: ArcadeInputEvent[]; endTick: number } {
  let s = initWith(c, seed, level);
  const events: ArcadeInputEvent[] = [];
  const hopPlan = new Map<number, number>();
  while (!s.ended && s.tick < VG_RUN_TICKS) {
    const t = s.tick + 1;
    let ev = oracleSteer(c, s, t);
    if (s.phase === VG_RUN && s.air === 0) {
      const hz = hazardAhead(c, s.s);
      if (hz >= 0) {
        const lead = c.pieces[hz]!.s1 - s.s;
        if (!hopPlan.has(hz) && lead < Math.floor((13 * VG_AIR * vgSpeedAt(c, s.s)) / 10)) hopPlan.set(hz, planHop(c, s, hz));
        if (hopPlan.get(hz) === t) ev = { t, k: VG_INPUT, a: ev?.a ?? 0, b: 1, c: 0, d: 0 };
      }
      if (!ev?.b && vgCanBoost(s) && boostClear(c, s, hopPlan)) ev = { t, k: VG_INPUT, a: ev?.a ?? 0, b: 0, c: 1, d: 0 };
    }
    if (ev) events.push(ev);
    s = stepWith(c, s, ev);
  }
  const ok = s.ended === 1 && s.gems === c.gems.length && s.endTick < c.plain;
  return { ok, events, endTick: s.endTick };
}

/** The oracle's whole run for a deal (an input log; the deal's proof). */
export function vgOracleEvents(seed: number, level: VgLevel): ArcadeInputEvent[] {
  return vgDeal(seed, level).proof.slice();
}
