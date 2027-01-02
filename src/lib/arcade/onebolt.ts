/**
 * One Bolt (boltRev 1, 27 Dec 2026; docs/arcade-standard/onebolt.md): you are the lightning. Wire every robot in the hall
 * into one line, and they all blow together. Joe's pick from the December pitches (draft PR 1005).
 *
 *  - The bolt never stops. Thumb down and dragged, it turns that way; thumb up, it strikes: dead straight and much faster.
 *  - Its charge always runs down. Each robot tops it up and makes the bolt faster, so it turns wider.
 *  - Only a strike breaks a glass dome; on Hard and Expert half of the dome is steel and turns every bolt away.
 *  - Walls, rubber posts, steel, and glass met without a strike all bounce it and cost charge.
 *  - Nothing blows until the last robot is wired in. Out of charge first, and that bolt is gone and the hall starts again.
 *
 * Every hall runs on its own clock (`ht`), so its patrols and turning steel do the same for everyone, however long the last
 * hall took, and the same again on the next bolt. Integer only (CLAUDE.md rule 1): positions and speeds in 1/256 px,
 * angles in 65536ths of a turn, the charge in 65536ths.
 */
import { stdFinal, stdLine, stdPart, stdSpeed, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { inputRange, rngStep, rngValue, TICKS_PER_SECOND, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { hashInts } from "./cards/cards";
import { ONEBOLT3_LEVELS, ONEBOLT_LEVELS, type OneboltLevel } from "./oneboltLevels";
import type { BandParts } from "./scoreBands";
import { iatan2, icos, isin, isqrt } from "./trig";
import type { Level } from "@/lib/levels/levels";

export { ONEBOLT3_LEVELS, ONEBOLT_LEVELS, type OneboltLevel };

export const BOLT_REV = 1;
/**
 * boltRev 2 (30 Dec 2026, Joe's phone notes: "it is hard to actually draw the lines"): the finger draws the line and the bolt runs
 * along it. A touch or a drag lays points on the hall (OB_INPUT: a and b are the place, world px); the bolt follows them,
 * faster the further it has fallen behind, turns tightly, and waits at the fingertip, its charge still running down. Lifting
 * (OB_LIFT) lets it finish the line and strike on from the end, the way the line was going. Forgiving where a fingertip is
 * blunt: a point close beside a bare robot is laid through it, one on a post is laid round it, one past a wall stops short of
 * it, and a strike that would only just miss leans in. A bounce cuts the line. Halls, charge, domes and the score are rev 1's.
 */
export const BOLT_REV_DRAW = 2;
/** boltRev 3 (2 Jan 2027, the difficulty pass): boltRev 2's play with more halls a round (ONEBOLT3_LEVELS), so the clock is full. */
export const BOLT_REV_LONG = 3;
export const BOLT_REV_DEALT = BOLT_REV_LONG;
/** The level table a stamp plays. */
export const oneboltTable = (rev: number): Readonly<Record<Level, OneboltLevel>> => (rev >= BOLT_REV_LONG ? ONEBOLT3_LEVELS : ONEBOLT_LEVELS);

const P = 256;
/** The world, px. The hall is the floor inside the walls; the row above it is the readout's, and the deck shows for a little below. */
export const OB_W = 390;
export const OB_H = 735;
export const OB_LEFT = 6;
export const OB_RIGHT = 384;
export const OB_TOP = 34;
export const OB_BOTTOM = 714;
/** Radii, px: the bolt, a robot, a dome, a post. */
export const OB_BOLT_R = 6;
export const OB_BOT_R = 20;
export const OB_DOME_R = 27;
export const OB_POST_R = 17;
/** Where every bolt starts, heading up. */
export const OB_START_X = 195;
export const OB_START_Y = 672;
export const OB_UP = 49152;

export const OB_RUN_TICKS = 75 * TICKS_PER_SECOND;
export const OB_CHARGE = 65536;
/** What a robot gives back, what a bounce costs. */
export const OB_GAIN = 32768;
export const OB_BOUNCE = 9200;
/** A strike: 17/10 the speed, for 3/2 the charge. */
export const OB_STRIKE_V = [17, 10] as const;
/** Ticks between two bounces that cost charge (a corner is one mistake, not two). */
const OB_BOUNCE_REST = 8;
/** Ticks before the next bolt after one is lost; ticks between two robots blowing, and the hold after the last. */
export const OB_WAIT = 34;
export const OB_BLOW_EVERY = 4;
export const OB_BLOW_HOLD = 26;

export const OB_INPUT = 1;
/** a: the heading asked for (1024ths of a turn); b: 0 thumb up, 1 dragged that way, 2 down but not dragged yet. */
export const OB_INPUT_RANGES = [inputRange(OB_INPUT, [0, 1023], [0, 2])] as const;

/** boltRev 2: the finger lifted (a and b: where, so a flick too quick for a point of its own still says which way). */
export const OB_LIFT = 2;
export const OB_DRAW_RANGES = [inputRange(OB_INPUT, [0, OB_W], [0, OB_H]), inputRange(OB_LIFT, [0, OB_W], [0, OB_H])] as const;
/** The least gap between two points of a line, and the most points it may lead by. */
export const OB_STEP = 10;
export const OB_WAY = 64;
/** A quick drag's points come far apart: the line between them is laid in steps of at most this (px). */
const OB_FILL = 18;
/** The bolt has reached a point this close (px); its turn is this many times the level's. */
const OB_AT = 9;
const OB_TURN = 3;
/** A point this close to a bare robot's edge is laid through it (px); a strike this close to a robot's line leans in (65536ths), this far (px). */
export const OB_MAGNET = 18;
const OB_LEAN = 1500;
const OB_LEAN_FAR = 280;
/** The line's own direction is read over its last px. */
const OB_NIB = 26;

export interface ObBot {
  /** Home, whole px; `amp` px of patrol to each side of it, its phase and pace (65536ths). */
  x: number;
  y: number;
  amp: number;
  ph: number;
  w: number;
  dome: boolean;
  /** The middle of the dome's steel half (65536ths; -1: all glass) and its turn a tick. */
  steel: number;
  turn: number;
}
export interface ObHall {
  bots: readonly ObBot[];
  posts: readonly { x: number; y: number }[];
}

/** What just happened, for the art and the sound (never read by the rules). */
export const OB_EV = { launch: 1, zap: 2, crack: 3, wall: 4, post: 5, glass: 6, steel: 7, strike: 8, fizzle: 9, wired: 10, blow: 11, hall: 12 } as const;
export interface ObEvent {
  t: number;
  k: number;
  x: number;
  y: number;
  n: number;
}

export interface ObState {
  tick: number;
  seed: number;
  rev: number;
  level: Level;
  lv: OneboltLevel;
  halls: readonly ObHall[];
  total: number;
  /** The hall being played and its own clock. */
  hall: number;
  ht: number;
  /** The bolt: 1/256 px, 65536ths. */
  x: number;
  y: number;
  a: number;
  want: number;
  /** 1 once launched; 1 while the thumb is down; the speed drawn. */
  go: number;
  held: number;
  v: number;
  charge: number;
  /** The robots wired in, by index, in order. */
  wired: number[];
  /** The hall's clock when each was wired: a wired robot stops where it is. */
  wiredAt: number[];
  /** Bolts lost in this hall; bolts left. */
  tries: number;
  spare: number;
  /** Robots in cleared halls; halls cleared with their first bolt; the best try at this hall. */
  blown: number;
  first: number;
  best: number;
  /** Ticks into the blast, and until the next bolt. */
  blast: number;
  wait: number;
  rest: number;
  bounces: number;
  strikes: number;
  /** Domes broken. */
  domes: number;
  /** 0 running, 1 every hall cleared, 2 out of bolts, 3 the buzzer. */
  ended: number;
  endTick: number;
  acted: number;
  hash: number;
  ev: ObEvent[];
  /** boltRev 2: the points still to fly through (px, x then y), the last point laid, the nib trailing it, and the way the line is going. */
  way?: number[];
  fingerX?: number;
  fingerY?: number;
  tipX?: number;
  tipY?: number;
  nibX?: number;
  nibY?: number;
  aim?: number;
  /** The bolt's last places (px, x then y), for the tail. */
  tail: number[];
}

export function oneboltLevelOf(level?: unknown): Level {
  return level === "easy" || level === "hard" || level === "expert" ? level : "normal";
}

/* ================================ The halls ================================ */

/** The room a patrol always leaves beside it, px. */
const OB_CLEAR = 4;
const near = (ax: number, ay: number, bx: number, by: number, d: number) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by) < d * d;

/** Launched straight and left alone, or held straight: does the hall clear itself? Such a hall is never dealt. */
export function oneboltSelfClears(hall: ObHall, level: Level, rev = 1): boolean {
  for (const lift of [true, false]) {
    const s = blank(0, level, [hall], 1, rev);
    oneboltAdvance(s, { t: 1, k: OB_INPUT, a: OB_UP / 64, b: 1, c: 0, d: 0 });
    if (lift) oneboltAdvance(s, { t: 2, k: OB_INPUT, a: 0, b: 0, c: 0, d: 0 });
    while (s.go && !s.wait && !s.ended && !s.blast) oneboltAdvance(s, null);
    if (s.blast) return true;
  }
  return false;
}

/** Every hall of a round, from the seed and the level alone. */
export function oneboltHalls(seed: number, level: Level, rev: number = BOLT_REV): ObHall[] {
  const lv = oneboltTable(rev)[level];
  let rng = hashInts([seed >>> 0, 0x0b01, level.length * 7 + level.charCodeAt(0)]) | 0;
  const draw = (n: number) => {
    rng = rngStep(rng);
    return n <= 1 ? 0 : rngValue(rng) % n;
  };
  const build = (count: number, k: number): ObHall => {
    const bots: ObBot[] = [];
    const posts: { x: number; y: number }[] = [];
    // The first hall teaches: a plain robot on the launch line, then a choice between a close turn and a long diagonal.
    // Easy leaves the diagonal open; Normal puts a dome on it; Hard a post beyond the dome, so the thumb has to come back
    // down; Expert two domes in a line that ends in a corner.
    if (!k) {
      const side = draw(2) ? 1 : -1;
      const ax = OB_START_X + draw(9) - 4;
      const ay = 440 + draw(41);
      const tx = OB_START_X - side * (118 + draw(15));
      const ty = 88 + draw(33);
      const on = (part: number) => ({ x: ax + Math.trunc(((tx - ax) * part) / 100), y: ay + Math.trunc(((ty - ay) * part) / 100) });
      const plain = (x: number, y: number): ObBot => ({ x, y, amp: 0, ph: 0, w: 290, dome: false, steel: -1, turn: 0 });
      // The glass faces the robot on the launch line, so the strike along the diagonal is the way in.
      // Turning steel faces that way 110 ticks in, about when a bolt gets there.
      const domed = (at: { x: number; y: number }): ObBot => {
        const turn = lv.steel ? (draw(2) ? 1 : -1) * lv.steelTurn : 0;
        return { ...plain(at.x, at.y), dome: true, steel: lv.steel ? (iatan2(ty - ay, tx - ax) - turn * 110) & 65535 : -1, turn };
      };
      bots.push(plain(ax, ay), plain(OB_START_X + side * (86 + draw(35)), ay - 50 - draw(51)));
      if (level === "expert") bots.push(domed(on(42)), domed(on(84)));
      else {
        if (level !== "easy") bots.push(domed(on(level === "hard" ? 38 : 50)));
        if (level === "hard") posts.push(on(71));
        bots.push(plain(tx, ty));
      }
    }
    // A place clear of the start, of every other thing (`gap` px apart, less as the tries run on) and of the walls.
    const place = (gap: number, edge: number): { x: number; y: number } | null => {
      for (let q = 0; q < 900; q++) {
        const x = edge + draw(OB_W - 2 * edge + 1);
        const y = 84 + draw(546);
        const d = gap - Math.trunc(q / 34);
        if (near(x, y, OB_START_X, OB_START_Y, 140)) continue;
        if (bots.some((b) => near(b.x, b.y, x, y, d)) || posts.some((p) => near(p.x, p.y, x, y, d))) continue;
        return { x, y };
      }
      return null;
    };
    for (let q = 0; q < Math.min(lv.posts, k); q++) {
      const at = place(104, 70);
      if (at) posts.push(at);
    }
    const domes = k === 0 ? 0 : Math.min(lv.domes, 1 + Math.trunc((k * lv.domes) / lv.halls.length));
    for (let q = bots.length; q < count; q++) {
      const dome = q < domes;
      const at = place(86, dome ? 62 : 44) ?? place(60, 44);
      if (!at) continue;
      const patrol = !dome && k > 0 && draw(100) < lv.patrol;
      const amp = patrol ? Math.min(30, at.x - 36, OB_W - 36 - at.x) : 0;
      // The glass half looks into the hall, so there is always room to strike from.
      const inward = iatan2(360 - at.y, 195 - at.x);
      const steel = dome && lv.steel ? (inward + 32768 + draw(24576) - 12288) & 65535 : -1;
      bots.push({ x: at.x, y: at.y, amp: Math.max(0, amp), ph: draw(65536), w: 290, dome, steel, turn: steel >= 0 ? (draw(2) ? 1 : -1) * lv.steelTurn : 0 });
    }
    // A patrol stops short of anything it could reach, wherever a neighbour's own patrol has got to.
    const size = (b: ObBot) => (b.dome ? OB_DOME_R : OB_BOT_R);
    for (const b of bots) {
      while (
        b.amp > 0 &&
        (bots.some((o) => o !== b && near(Math.max(0, Math.abs(o.x - b.x) - o.amp - b.amp), b.y, 0, o.y, size(o) + size(b) + OB_CLEAR)) ||
          posts.some((o) => near(Math.max(0, Math.abs(o.x - b.x) - b.amp), b.y, 0, o.y, OB_POST_R + size(b) + OB_CLEAR)))
      )
        b.amp--;
    }
    return { bots, posts };
  };
  return lv.halls.map((count, k) => {
    let hall = build(count, k);
    for (let q = 0; q < 20 && oneboltSelfClears(hall, level, rev); q++) hall = build(count, k);
    return hall;
  });
}

/** A robot's place (1/256 px) at a hall's clock. */
export function obBotX(b: ObBot, ht: number): number {
  return b.x * P + (b.amp ? Math.trunc((b.amp * P * isin(b.ph + b.w * ht)) / 16384) : 0);
}
export const obSteelAt = (b: ObBot, ht: number): number => (b.steel < 0 ? -1 : (b.steel + b.turn * ht) & 65535);

/* ================================= The run ================================= */

const hallsKept = new Map<string, ObHall[]>();
function hallsOf(seed: number, level: Level, rev: number): ObHall[] {
  const key = `${rev >= BOLT_REV_LONG ? rev : BOLT_REV}:${level}:${seed >>> 0}`;
  let h = hallsKept.get(key);
  if (!h) {
    if (hallsKept.size > 24) hallsKept.clear();
    h = oneboltHalls(seed, level, rev);
    hallsKept.set(key, h);
  }
  return h;
}

export function oneboltInit(seed: number, level?: Level | null, rev: number = BOLT_REV): ObState {
  const at = oneboltLevelOf(level);
  return blank(seed, at, hallsOf(seed, at, rev), rev);
}

/** The state before the first launch (`table`: the stamp whose levels it plays). */
function blank(seed: number, at: Level, halls: ObHall[], rev: number, table: number = rev): ObState {
  const lv = oneboltTable(table)[at];
  return {
    tick: 0, seed, rev, level: at, lv, halls, total: halls.reduce((n, h) => n + h.bots.length, 0), hall: 0, ht: 0,
    x: OB_START_X * P, y: OB_START_Y * P, a: OB_UP, want: OB_UP, go: 0, held: 0, v: 0, charge: OB_CHARGE, wired: [], wiredAt: [], tries: 0, spare: lv.spare,
    blown: 0, first: 0, best: 0, blast: 0, wait: 0, rest: 0, bounces: 0, strikes: 0, domes: 0, ended: 0, endTick: 0, acted: 0, hash: 7, ev: [], tail: [],
    ...(rev >= BOLT_REV_DRAW ? { way: [], tipX: OB_START_X, tipY: OB_START_Y, nibX: OB_START_X, nibY: OB_START_Y, aim: OB_UP } : {}),
  };
}

export const obHall = (s: Pick<ObState, "halls" | "hall">): ObHall => s.halls[Math.min(s.hall, s.halls.length - 1)]!;
/** Striking: launched, with the thumb up. */
export const obStriking = (s: Pick<ObState, "go" | "held" | "blast" | "wait" | "way">): boolean => s.go === 1 && s.held === 0 && s.blast === 0 && s.wait === 0 && !s.way?.length;

function event(s: ObState, k: number, x: number, y: number, n = 0): void {
  s.ev.push({ t: s.tick, k, x: Math.trunc(x / P), y: Math.trunc(y / P), n });
  if (s.ev.length > 28) s.ev.shift();
}

function newBolt(s: ObState): void {
  s.x = OB_START_X * P;
  s.y = OB_START_Y * P;
  s.a = OB_UP;
  s.want = OB_UP;
  s.go = 0;
  s.held = 0;
  s.v = 0;
  s.charge = OB_CHARGE;
  s.wired = [];
  s.wiredAt = [];
  s.rest = 0;
  s.ht = 0;
  s.tail = [];
  if (s.way) {
    s.way = [];
    s.tipX = s.nibX = OB_START_X;
    s.tipY = s.nibY = OB_START_Y;
    s.aim = OB_UP;
  }
}

/** Turns the bolt off a surface whose outward normal is `n`; false when it was already leaving. */
function bounce(s: ObState, n: number, kind: number): void {
  const into = (s.a - n) & 65535;
  // Heading within a quarter turn of the normal: already on its way out.
  if (into < 16384 || into > 49152) return;
  s.a = (2 * n + 32768 - s.a) & 65535;
  s.want = s.a;
  if (s.way) {
    // The line is cut: it starts again from here.
    s.way = [];
    s.nibX = Math.trunc(s.x / P);
    s.nibY = Math.trunc(s.y / P);
    s.aim = s.a;
  }
  if (!s.rest) {
    s.charge -= OB_BOUNCE;
    s.bounces++;
    event(s, kind, s.x, s.y);
  }
  s.rest = OB_BOUNCE_REST;
}

/** Off a round thing (its centre 1/256 px, the touching distance 1/256 px). */
function offRound(s: ObState, cx: number, cy: number, reach: number, kind: number): void {
  const n = iatan2(s.y - cy, s.x - cx);
  s.x = cx + Math.trunc((reach * icos(n)) / 16384);
  s.y = cy + Math.trunc((reach * isin(n)) / 16384);
  bounce(s, n, kind);
}

const touching = (s: ObState, cx: number, cy: number, reach: number) => {
  const dx = s.x - cx;
  const dy = s.y - cy;
  return dx * dx + dy * dy < reach * reach;
};

/** One tick, on `s` itself (the proof players roll this forward by the thousand; the game steps through `oneboltStep`). */
export function oneboltAdvance(s: ObState, input: ArcadeInputEvent | null): void {
  if (s.ended) return;
  s.tick++;
  s.ht++;
  const hall = obHall(s);
  const n = hall.bots.length;
  if (s.blast) {
    const k = s.blast++;
    if (k % OB_BLOW_EVERY === 0 && k / OB_BLOW_EVERY <= n) {
      const b = hall.bots[s.wired[k / OB_BLOW_EVERY - 1]!]!;
      event(s, OB_EV.blow, obBotX(b, s.wiredAt[k / OB_BLOW_EVERY - 1]!), b.y * P, k / OB_BLOW_EVERY);
    }
    if (k >= n * OB_BLOW_EVERY + OB_BLOW_HOLD) {
      s.blast = 0;
      s.tries = 0;
      s.best = 0;
      if (s.hall + 1 >= s.halls.length) {
        s.hall = s.halls.length;
        s.ended = 1;
        s.endTick = s.tick;
      } else {
        s.hall++;
        newBolt(s);
        event(s, OB_EV.hall, OB_START_X * P, OB_START_Y * P, s.hall);
      }
    }
  } else if (s.wait) {
    s.wait--;
    if (!s.wait) newBolt(s);
  } else {
    if (s.way) {
      if (input && (input.k === OB_INPUT || input.k === OB_LIFT)) lay(s, hall, input.a, input.b);
      if (input && input.k === OB_LIFT) {
        s.held = 0;
        if (!s.way.length) strikeOff(s);
      }
    } else if (input && input.k === OB_INPUT) {
      s.acted = 1;
      if (input.b) {
        if (!s.go) event(s, OB_EV.launch, s.x, s.y);
        s.go = 1;
        s.held = 1;
        if (input.b === 1) s.want = (input.a * 64) & 65535;
      } else if (s.go) {
        if (s.held) {
          s.strikes++;
          event(s, OB_EV.strike, s.x, s.y);
        }
        s.held = 0;
        s.want = s.a;
      }
    }
    if (s.go) fly(s, hall, n);
  }
  if (!s.ended && s.tick >= OB_RUN_TICKS) {
    s.ended = 3;
    s.endTick = s.tick;
  }
}

/** boltRev 2: the line drawn on to where the finger is (px). */
function lay(s: ObState, hall: ObHall, px: number, py: number): void {
  const way = s.way!;
  s.acted = 1;
  if (!s.go) event(s, OB_EV.launch, s.x, s.y);
  s.go = 1;
  if (!s.held) {
    // A new stroke, from wherever the bolt has got to.
    way.length = 0;
    s.tipX = s.nibX = Math.trunc(s.x / P);
    s.tipY = s.nibY = Math.trunc(s.y / P);
    s.aim = s.a;
  }
  const fx = s.fingerX ?? s.tipX!;
  const fy = s.fingerY ?? s.tipY!;
  const from = s.held ? { x: fx, y: fy } : { x: s.tipX!, y: s.tipY! };
  s.held = 1;
  s.fingerX = px;
  s.fingerY = py;
  const parts = Math.max(1, Math.trunc((isqrt((px - from.x) * (px - from.x) + (py - from.y) * (py - from.y)) + OB_FILL - 1) / OB_FILL));
  for (let k = 1; k <= parts; k++) point(s, hall, from.x + Math.trunc(((px - from.x) * k) / parts), from.y + Math.trunc(((py - from.y) * k) / parts));
}
/** One point of the line. */
function point(s: ObState, hall: ObHall, px: number, py: number): void {
  const way = s.way!;
  const edge = OB_BOLT_R + 2;
  let x = Math.max(OB_LEFT + edge, Math.min(OB_RIGHT - edge, px));
  let y = Math.max(OB_TOP + edge, Math.min(OB_BOTTOM - edge, py));
  for (const p of hall.posts) {
    const off = OB_POST_R + OB_BOLT_R + 3;
    const d = isqrt((x - p.x) * (x - p.x) + (y - p.y) * (y - p.y));
    if (d >= off) continue;
    x = d ? p.x + Math.trunc(((x - p.x) * off) / d) : p.x + off;
    y = d ? p.y + Math.trunc(((y - p.y) * off) / d) : p.y;
  }
  for (let i = 0; i < hall.bots.length; i++) {
    const b = hall.bots[i]!;
    if (b.dome || s.wired.includes(i)) continue;
    const bx = Math.trunc(obBotX(b, s.ht) / P);
    const d = isqrt((x - bx) * (x - bx) + (y - b.y) * (y - b.y));
    if (d <= OB_BOT_R - 4 || d > OB_BOT_R + OB_MAGNET) continue;
    x = bx + Math.trunc(((x - bx) * (OB_BOT_R - 4)) / d);
    y = b.y + Math.trunc(((y - b.y) * (OB_BOT_R - 4)) / d);
    break;
  }
  const gx = x - s.tipX!;
  const gy = y - s.tipY!;
  if (gx * gx + gy * gy < OB_STEP * OB_STEP || way.length >= OB_WAY * 2) return;
  way.push(x, y);
  s.tipX = x;
  s.tipY = y;
  // The nib trails the tip, so the line's direction is its last stretch's and not one shaky step's.
  const nx = x - s.nibX!;
  const ny = y - s.nibY!;
  const far = isqrt(nx * nx + ny * ny);
  if (far) s.aim = iatan2(ny, nx) & 65535;
  if (far > OB_NIB) {
    s.nibX = x - Math.trunc((nx * OB_NIB) / far);
    s.nibY = y - Math.trunc((ny * OB_NIB) / far);
  }
}

/** boltRev 2: the way a strike from (x, y) px would go: the line's own, leaning in to a robot it would only just miss. */
export function obAim(s: ObState, x: number, y: number): number {
  const aim = s.aim ?? s.a;
  let least = OB_LEAN;
  let to = aim;
  obHall(s).bots.forEach((b, i) => {
    if (s.wired.includes(i)) return;
    const dx = Math.trunc(obBotX(b, s.ht) / P) - x;
    const dy = b.y - y;
    const d = isqrt(dx * dx + dy * dy);
    if (d > OB_LEAN_FAR || d < OB_BOT_R) return;
    let off = ((iatan2(dy, dx) & 65535) - aim) & 65535;
    if (off > 32768) off -= 65536;
    if (Math.abs(off) >= least) return;
    least = Math.abs(off);
    to = (aim + off) & 65535;
  });
  return to;
}
function strikeOff(s: ObState): void {
  s.a = obAim(s, Math.trunc(s.x / P), Math.trunc(s.y / P));
  s.want = s.a;
  s.strikes++;
  event(s, OB_EV.strike, s.x, s.y);
}

/** boltRev 2: along the line at the bolt's pace, quicker the further behind it is; still at the fingertip. Returns the speed. */
function follow(s: ObState, slow: number): number {
  const way = s.way!;
  while (way.length) {
    const dx = way[0]! * P - s.x;
    const dy = way[1]! * P - s.y;
    const d = isqrt(dx * dx + dy * dy);
    let off = ((iatan2(dy, dx) & 65535) - s.a) & 65535;
    if (off > 32768) off -= 65536;
    // There, or gone by it (a point inside the turning circle would only be circled).
    if (d < OB_AT * P || (d < 30 * P && Math.abs(off) > 16384 && way.length > 2)) {
      way.splice(0, 2);
      continue;
    }
    const turn = s.lv.turn * OB_TURN;
    s.a = (s.a + (off > turn ? turn : off < -turn ? -turn : off)) & 65535;
    s.want = s.a;
    const v = Math.trunc((slow * (100 + Math.min(60, way.length * 3))) / 100);
    // A sharp corner is taken slowly, so the bolt stays on the line.
    return Math.abs(off) > 12000 ? Math.trunc(v / 2) : v;
  }
  return 0;
}

function fly(s: ObState, hall: ObHall, n: number): void {
  const lv = s.lv;
  let strike = s.held === 0;
  let pace = -1;
  if (s.way && (s.way.length || (s.held && !s.rest))) {
    const more = s.way.length > 0;
    pace = follow(s, lv.speed + lv.gain * s.wired.length);
    if (more && !s.way.length && !s.held) strikeOff(s);
    strike = !s.way.length && !s.held;
    if (strike) pace = -1;
  } else if (s.way) {
    // Striking, or thrown back off something it hit.
    if (s.held) pace = lv.speed;
  } else if (!strike) {
    let d = (s.want - s.a) & 65535;
    if (d > 32768) d -= 65536;
    s.a = (s.a + (d > lv.turn ? lv.turn : d < -lv.turn ? -lv.turn : d)) & 65535;
  }
  const slow = lv.speed + lv.gain * s.wired.length;
  s.v = strike ? Math.trunc((slow * OB_STRIKE_V[0]) / OB_STRIKE_V[1]) : pace >= 0 ? pace : slow;
  s.charge -= strike ? Math.trunc((OB_CHARGE * 3) / (lv.keep * 2)) : Math.trunc(OB_CHARGE / lv.keep);
  if (s.rest) s.rest--;
  for (let q = 0; q < 3; q++) {
    s.x += Math.trunc((s.v * icos(s.a)) / 49152);
    s.y += Math.trunc((s.v * isin(s.a)) / 49152);
    if (s.x < (OB_LEFT + OB_BOLT_R) * P) {
      s.x = (OB_LEFT + OB_BOLT_R) * P;
      bounce(s, 0, OB_EV.wall);
    } else if (s.x > (OB_RIGHT - OB_BOLT_R) * P) {
      s.x = (OB_RIGHT - OB_BOLT_R) * P;
      bounce(s, 32768, OB_EV.wall);
    }
    if (s.y < (OB_TOP + OB_BOLT_R) * P) {
      s.y = (OB_TOP + OB_BOLT_R) * P;
      bounce(s, 16384, OB_EV.wall);
    } else if (s.y > (OB_BOTTOM - OB_BOLT_R) * P) {
      s.y = (OB_BOTTOM - OB_BOLT_R) * P;
      bounce(s, 49152, OB_EV.wall);
    }
    for (const p of hall.posts) if (touching(s, p.x * P, p.y * P, (OB_POST_R + OB_BOLT_R) * P)) offRound(s, p.x * P, p.y * P, (OB_POST_R + OB_BOLT_R) * P, OB_EV.post);
    for (let i = 0; i < n; i++) {
      const b = hall.bots[i]!;
      const bx = obBotX(b, s.ht);
      const by = b.y * P;
      const reach = ((b.dome ? OB_DOME_R : OB_BOT_R) + OB_BOLT_R) * P;
      if (!touching(s, bx, by, reach) || s.wired.includes(i)) continue;
      if (b.dome) {
        const steel = obSteelAt(b, s.ht);
        const off = steel < 0 ? 32768 : (iatan2(s.y - by, s.x - bx) - steel) & 65535;
        const onSteel = off < 16384 || off > 49152;
        if (onSteel || !strike) {
          offRound(s, bx, by, reach, onSteel ? OB_EV.steel : OB_EV.glass);
          continue;
        }
      }
      s.wired.push(i);
      s.wiredAt.push(s.ht);
      if (b.dome) s.domes++;
      s.charge = Math.min(OB_CHARGE, s.charge + OB_GAIN);
      s.hash = hashInts([s.hash, s.hall, i, s.tick]);
      event(s, b.dome ? OB_EV.crack : OB_EV.zap, bx, by, s.wired.length);
    }
  }
  if (s.wired.length > s.best) s.best = s.wired.length;
  if (s.wired.length === n) {
    s.blown += n;
    s.best = 0;
    if (!s.tries) s.first++;
    s.blast = 1;
    s.held = 0;
    event(s, OB_EV.wired, s.x, s.y, n);
  } else if (s.charge <= 0) {
    s.charge = 0;
    s.tries++;
    event(s, OB_EV.fizzle, s.x, s.y);
    if (s.spare <= 0) {
      s.ended = 2;
      s.endTick = s.tick;
    } else {
      s.spare--;
      s.wait = OB_WAIT;
    }
  }
}

/** A copy that shares nothing the next tick writes. */
export const oneboltCopy = (s: ObState): ObState => ({ ...s, wired: s.wired.slice(), wiredAt: s.wiredAt.slice(), ev: s.ev.slice(), tail: s.tail, ...(s.way ? { way: s.way.slice() } : {}) });

/** The tail's length, places. */
export const OB_TAIL = 80;

export function oneboltStep(state: ObState, input: ArcadeInputEvent | null): ObState {
  if (state.ended) return state;
  const s = oneboltCopy(state);
  oneboltAdvance(s, input);
  if (s.go && !s.blast && !s.wait) {
    const from = s.tail.length >= OB_TAIL * 2 ? s.tail.slice(2) : s.tail.slice();
    from.push(Math.trunc(s.x / P), Math.trunc(s.y / P));
    s.tail = from;
  }
  return s;
}

/* ================================ The score ================================ */

export const ONEBOLT_STD_SPEC: StdSpec = {
  field: "boltRev",
  rev: BOLT_REV,
  parts: [
    { key: "core", label: "Robots", max: 130, how: "an even share for each robot blown up, and for your best line in the hall you are on" },
    { key: "first", label: "First bolt", max: 40, how: "an even share for each hall cleared with its first bolt" },
    { key: "speed", label: "Speed", max: 30, how: "clear every hall, full inside the level's time" },
  ],
};

/** boltRev 2 scores on the same parts. */
export const ONEBOLT2_STD_SPEC: StdSpec = { ...ONEBOLT_STD_SPEC, rev: BOLT_REV_DRAW };

/** boltRev 3: the same parts again, on its own longer rounds. */
export const ONEBOLT3_STD_SPEC: StdSpec = { ...ONEBOLT_STD_SPEC, rev: BOLT_REV_LONG };

/** Robots that count: every cleared hall's, and the best line in the hall still being played. */
export const oneboltRobots = (s: Pick<ObState, "blown" | "best">): number => s.blown + s.best;

export function oneboltStdParts(s: ObState): StdPart[] | null {
  if (s?.rev !== BOLT_REV && s?.rev !== BOLT_REV_DRAW && s?.rev !== BOLT_REV_LONG) return null;
  const robots = oneboltRobots(s);
  const seconds = Math.trunc(s.endTick / 6) / 10;
  return [
    stdPart(ONEBOLT_STD_SPEC, "core", stdLine(130, robots, s.total), `${robots} of ${s.total}`),
    stdPart(ONEBOLT_STD_SPEC, "first", stdLine(40, s.first, s.halls.length), `${s.first} of ${s.halls.length} halls`),
    stdPart(ONEBOLT_STD_SPEC, "speed", s.ended === 1 ? stdSpeed(30, s.endTick, s.lv.par, OB_RUN_TICKS) : 0, s.ended === 1 ? `cleared in ${seconds} s` : "halls left"),
  ];
}

export function oneboltScore(s: ObState): number {
  return stdFinal(stdSum(oneboltStdParts(s) ?? []), s.acted === 1);
}

export function oneboltBandParts(s: ObState): BandParts {
  const parts = oneboltStdParts(s) ?? [];
  const core = parts[0]?.points ?? 0;
  return { units: oneboltRobots(s), points: core, bonus: stdSum(parts) - core, penalty: 0, finished: s.ended === 1, text: `${oneboltRobots(s)} of ${s.total} robots` };
}

/* ============================== Checkpoints ================================ */

export const OB_CHECKPOINT_INTERVAL = 300;
export const OB_CHECKPOINT_KEYS = ["tick", "hall", "robots", "checksum"] as const;
export interface ObCheckpoint {
  tick: number;
  hall: number;
  robots: number;
  checksum: number;
}
export function oneboltCheckpoint(s: ObState): ObCheckpoint {
  return { tick: s.tick, hall: s.hall, robots: oneboltRobots(s), checksum: hashInts([s.tick, s.hall, s.x, s.y, s.a, s.charge, s.wired.length, s.spare, s.first, s.bounces, s.strikes, s.hash, ...(s.way ? [s.aim!, s.held, ...s.way] : [])]) };
}

const games = new Map<string, ArcadeGame<ObState, ArcadeInputEvent | null>>();
/** The game at a level (one object each, so a stage's memo holds). `draw` is the renderer's own (onebolt.renderer.ts). */
export function oneboltGameFor(level?: unknown, rev: number = BOLT_REV): ArcadeGame<ObState, ArcadeInputEvent | null> {
  const lv = oneboltLevelOf(level);
  const key = `${rev}:${lv}`;
  let g = games.get(key);
  if (!g) {
    g = { key: "onebolt", runTicks: OB_RUN_TICKS, init: (seed) => oneboltInit(seed, lv, rev), step: oneboltStep, isOver: (s) => s.ended !== 0, score: oneboltScore, draw: () => {}, inputRanges: rev >= BOLT_REV_DRAW ? OB_DRAW_RANGES : OB_INPUT_RANGES };
    games.set(key, g);
  }
  return g;
}
export const oneboltGame = oneboltGameFor("normal");
/** The hall's speed right now, 1/256 px a tick (drawing and the scripted players). */
export const obSpeed = (s: Pick<ObState, "lv" | "wired">): number => s.lv.speed + s.lv.gain * s.wired.length;
/** How far the bolt still goes on its charge, px (the scripted players). */
export const obReach = (s: ObState): number => Math.trunc((s.charge * s.lv.keep * obSpeed(s)) / OB_CHARGE / P);
export const obDistance = (dx: number, dy: number): number => isqrt(dx * dx + dy * dy);
