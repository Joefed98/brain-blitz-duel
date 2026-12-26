/**
 * Swish's comeback (binRev 10, 18 Dec 2026; Joe's signed gallery, docs/mockups/retired-return-dec-2026/bintoss/ on draft
 * PR 754; docs/arcade-standard/bintoss.md "binRev 10"). Trick shots at a boardwalk booth: ten throws in 60 s, each a
 * set-up dealt from the room seed (the bucket and one to three items on the deck, the same for everyone in a room).
 *
 * The sim is 2D on the deck's plane (x across, z away from the thrower, 1/256 px) with the ball's height carried as one
 * more integer (a fixed loft: every throw leaves the hand at SW_VH0 up, so the drag sets only the throw's direction and
 * pace on the deck). Items are fixed shapes on the deck that a ball touches only within their own height band:
 *
 *  - Books (+5) and crate (+5): plain banks (the crate stands in front of the bucket, blocking a straight throw).
 *  - Rubber pad (+10): bounces hard (the ball leaves faster than it came: restitution above 1).
 *  - Desk fan (+15): pushes the ball sideways while it is in the fan's stream (a fixed integer acceleration in a box);
 *    its post is a small round shape the ball banks off.
 *  - Glass shelf (×2): raised on its stand; doubles the throw's bank points so far (worth at least 10) and cracks after
 *    one bank: a second bank off it in the same throw drops the ball.
 *
 * A basket is the ball's centre coming down through the rim's height within the catch radius; one that touched items
 * first scores their values as bank points (in order: glass doubling what came before it). A ball coming down on the rim
 * bounces out; the bucket's side is a round wall.
 *
 * Called shot: the throw's event carries the call (0 none; 1… one of the set-up's calls: an item, or on Expert a combo
 * of two items in order). A basket that banked off the called item (the combo's items in order) is a called shot.
 *
 * Levels (the deal stamps `level`; SW_LEVELS): Easy one item, no glass, a long aim guide (display), the bucket still;
 * Normal two items with glass; Hard three items, one moving (the shelf slides on a rail or the fan swings), a short
 * guide; Expert the bucket on a rolling cart, combos, and bank points only on a called shot, no guide. Moving things read
 * the round tick (the same for everyone).
 *
 * Scoring (the arcade standard, 200): Baskets 100 (10 each), Bank points 50 (a straight line, full at 120), Called shots
 * 35 (7 each, up to 5), All ten 15. A bank is also a basket, so a feature never costs core. No input scores 0.
 */
import { clampInt, inputRange, TICKS_PER_SECOND, type ArcadeGame, type ArcadeInputEvent, type InputRange } from "./engine";
import { stdEach, stdLine, stdPart, stdScore, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve, type BandParts } from "./scoreBands";
import { hashInts } from "./cards/cards";
import { iatan2, icos, isin, isqrt } from "./trig";
import type { BinTossState } from "./binToss";

export const BINTOSS_REV_COMEBACK = 10;
/** The marker a binRev 10 state carries (folded into the checkpoint last). */
export const SW_MARK = 10;

/**
 * The agreed gameplay (binRev 11, 22 Dec 2026, docs/gameplay/games/bintoss.md): the same booth, items and flight as
 * binRev 10. Each throw pays once, for the route it declared: no bank points, no glass doubling, no all-ten part. The
 * deal stamps which calls each throw offers (`swCalls`, every one proved possible: scripts/sports-gameplay/bintoss.ts).
 */
export const BINTOSS_REV_ROUTE = 11;

/**
 * Natural controls (binRev 12, 23 Dec 2026, docs/gameplay/games/bintoss.md): the player taps the objects in the world to
 * call them and flicks the ball. A throw's event is the flick itself (its direction on the screen and its speed), and
 * the sim turns it into the throw (sw12Throw). The booth, items, flight and scoring are binRev 11's; there is no aim line.
 */
export const BINTOSS_REV_FLICK = 12;

export type SwLevel = "easy" | "normal" | "hard" | "expert";
export const SW_LEVEL_NAMES: readonly SwLevel[] = ["easy", "normal", "hard", "expert"];
export const SW_LEVEL_INDEX: Readonly<Record<SwLevel, number>> = { easy: 0, normal: 1, hard: 2, expert: 3 };

export interface SwLevelSettings {
  /** Items a set-up. */
  items: 1 | 2 | 3;
  /** Glass may be dealt. */
  glass: boolean;
  /** One item moves (Hard, Expert). */
  moving: boolean;
  /** The bucket rides a cart (Expert). */
  cart: boolean;
  /** Combo calls; bank points only on a called shot (Expert). */
  combos: boolean;
  /** The aim guide's length in ticks of flight (display only; 0 none). */
  guide: number;
}

export const SW_LEVELS: Readonly<Record<SwLevel, SwLevelSettings>> = {
  easy: { items: 1, glass: false, moving: false, cart: false, combos: false, guide: 90 },
  normal: { items: 2, glass: true, moving: false, cart: false, combos: false, guide: 30 },
  hard: { items: 3, glass: true, moving: true, cart: false, combos: false, guide: 14 },
  expert: { items: 3, glass: true, moving: true, cart: true, combos: true, guide: 0 },
};

/* ---- binRev 11's Trial values, for Joe's tuning, all here. ---- */

/** What a basket pays: straight in, off something with no call, the called item, the two called in order, a call not met. */
export const SW11_POINTS = { direct: 10, uncalled: 15, single: 20, double: 25, wrong: 10 } as const;
/** The run is full, and ends, here. */
export const SW11_FULL = 200;

export interface Sw11LevelSettings {
  items: 1 | 2 | 3;
  glass: boolean;
  guide: number;
  /** Throw by throw, what it adds: "m" an item moves, "b" the bucket moves, "d" a two-item call is offered. */
  plan: readonly string[];
}

export const SW11_LEVELS: Readonly<Record<SwLevel, Sw11LevelSettings>> = {
  // One still item: the route, the call and the long guide.
  easy: { items: 1, glass: false, guide: 90, plan: ["", "", "", "", "", "", "", "", "", ""] },
  // Every core mechanic, one at a time: still set-ups, then a moving item, the moving bucket and the two-item calls.
  normal: { items: 2, glass: true, guide: 30, plan: ["", "", "m", "m", "b", "b", "d", "d", "d", "d"] },
  // Two of the three on every throw.
  hard: { items: 3, glass: true, guide: 14, plan: ["md", "bd", "mb", "md", "bd", "mb", "md", "bd", "mb", "md"] },
  // All three on every throw, no guide.
  expert: { items: 3, glass: true, guide: 0, plan: ["mbd", "mbd", "mbd", "mbd", "mbd", "mbd", "mbd", "mbd", "mbd", "mbd"] },
};

/* ---- binRev 12's Trial values, for Joe's tuning, all here. ---- */

/** A flick at this speed (1/1000 play-area widths a second) lands SW12_PACE × its 3/8 power: 10% faster throws about 4% harder. */
export const SW12_PACE = 42;
/** The slowest and fastest flick that counts (a slower lift throws nothing), and the widest angle off straight up (65536ths). */
export const SW12_SPEED_MIN = 600;
export const SW12_SPEED_MAX = 16000;
export const SW12_DIR_MAX = 14000;

export interface Sw12LevelSettings {
  items: 1 | 2 | 3;
  glass: boolean;
  /** As SW11_LEVELS' plan: what each throw adds. */
  plan: readonly string[];
  /** How exact a flick must be: every call offered is sunk by flicks this far either side (screen degrees ×10, speed %). */
  room: { angle: number; speed: number };
}

export const SW12_LEVELS: Readonly<Record<SwLevel, Sw12LevelSettings>> = {
  easy: { items: 1, glass: false, plan: SW11_LEVELS.easy.plan, room: { angle: 40, speed: 10 } },
  normal: { items: 2, glass: true, plan: SW11_LEVELS.normal.plan, room: { angle: 35, speed: 9 } },
  hard: { items: 3, glass: true, plan: SW11_LEVELS.hard.plan, room: { angle: 30, speed: 8 } },
  expert: { items: 3, glass: true, plan: SW11_LEVELS.expert.plan, room: { angle: 25, speed: 7 } },
};

/** The settings a throw's set-up is dealt with. */
function throwSettings(level: SwLevel, n: number, rev: number): SwLevelSettings {
  if (rev < BINTOSS_REV_ROUTE) return SW_LEVELS[level];
  const L = rev >= BINTOSS_REV_FLICK ? { ...SW12_LEVELS[level], guide: 0 } : SW11_LEVELS[level];
  const adds = L.plan[n] ?? "";
  return { items: L.items, glass: L.glass, moving: adds.includes("m"), cart: adds.includes("b"), combos: adds.includes("d"), guide: L.guide };
}

/** The aim guide's length at a level (display only). */
export function swGuideTicks(rev: number | undefined, level: SwLevel): number {
  if ((rev ?? 0) >= BINTOSS_REV_FLICK) return 0;
  return (rev ?? 0) >= BINTOSS_REV_ROUTE ? SW11_LEVELS[level].guide : SW_LEVELS[level].guide;
}

/* ================================ World ================================= */

export const SW_THROWS = 10;
export const SW_RUN_TICKS = 60 * TICKS_PER_SECOND;
const P = 256;
/** The deck (px): across ±SW_DECK_HALF, from the thrower (z 0) to the rail (SW_RAIL_Z). */
export const SW_DECK_HALF = 180;
export const SW_RAIL_Z = 410;
export const SW_BALL_R = 6;
/** The ball leaves the hand this high (px), at SW_VH0 up (1/256 px a tick), under SW_G (1/256 px a tick²). */
export const SW_H0 = 60;
export const SW_VH0 = 1100;
export const SW_G = 32;
/** The drag's pace on the deck (1/256 px a tick). */
export const SW_V_MAX = 1792;
export const SW_VZ_MIN = 128;
/** The bucket: rim radius and height (px); a basket's centre comes down within SW_CATCH of the bucket's. */
export const SW_RIM_R = 24;
export const SW_RIM_H = 44;
export const SW_CATCH = SW_RIM_R - SW_BALL_R;
/** Ticks the result shows before the next ball is in hand. */
export const SW_SHOW_TICKS = 40;
/** A throw longer than this resolves as a miss. */
export const SW_FLIGHT_MAX = 240;

export const SW_INPUT_THROW = 2;
export const SW_CALL_MAX = 4;
export const SW_INPUT_RANGES: readonly InputRange[] = [
  inputRange(SW_INPUT_THROW, [-SW_V_MAX, SW_V_MAX], [SW_VZ_MIN, SW_V_MAX], [0, SW_CALL_MAX]),
];

/** binRev 12's throw: the flick's direction (65536ths, 0 straight up the screen, right +), its speed, and the call. */
export const SW_INPUT_FLICK = 4;
export const SW12_INPUT_RANGES: readonly InputRange[] = [
  inputRange(SW_INPUT_FLICK, [-SW12_DIR_MAX, SW12_DIR_MAX], [SW12_SPEED_MIN, SW12_SPEED_MAX], [0, SW_CALL_MAX]),
];
/** Ticks from the hand to the rim's height coming down with nothing in the way (swishLayout's SW_RIM_TICKS). */
export const SW12_RIM_TICKS = 72;
/**
 * The booth camera, as the sim needs it: a point at the rim's height z up the deck stands off the ball's column on the
 * screen by its x over (z × SW12_SIGHT_Z/1024 − SW12_SIGHT_0), for each px up. So a flick at a thing throws at that thing.
 */
export const SW12_SIGHT_Z = 346;
export const SW12_SIGHT_0 = 3961;

/** The pace on the deck a flick throws with. */
export function sw12Throw(dir: number, speed: number): { vx: number; vz: number } {
  const a = clampInt(dir, -SW12_DIR_MAX, SW12_DIR_MAX);
  const v = clampInt(speed, SW12_SPEED_MIN, SW12_SPEED_MAX);
  // speed^(3/8) in 1/65536, by three integer square roots.
  const p = isqrt(isqrt(isqrt(v * v * v * 1024) * 2097152) * 524288);
  const vz = clampInt(Math.trunc((p * SW12_PACE) / 65536), SW_VZ_MIN, SW_V_MAX);
  const reach = Math.trunc((vz * SW12_RIM_TICKS * SW12_SIGHT_Z) / 1024) - SW12_SIGHT_0;
  const vx = Math.trunc((Math.max(0, reach) * isin(a & 0xffff)) / (icos(a & 0xffff) * SW12_RIM_TICKS));
  return { vx: clampInt(vx, -SW_V_MAX, SW_V_MAX), vz };
}

/* ================================ Items ================================= */

export const SW_BOOKS = 0;
export const SW_CRATE = 1;
export const SW_PAD = 2;
export const SW_GLASS = 3;
export const SW_FAN = 4;

export interface SwItemKind {
  name: string;
  /** Points a bank adds (glass: 0, it doubles). */
  value: number;
  /** Restitution of the bank, 1/256 (above 256 leaves faster). */
  e: number;
  /** Half-length along its face and half-thickness (px); the fan's post is round (radius hw). */
  hw: number;
  hd: number;
  /** The height band the ball touches it in (px, the ball's centre within this band widened by the ball's radius). */
  h0: number;
  h1: number;
}

export const SW_ITEMS: readonly SwItemKind[] = [
  { name: "books", value: 5, e: 180, hw: 18, hd: 12, h0: 0, h1: 88 },
  { name: "crate", value: 5, e: 170, hw: 20, hd: 16, h0: 0, h1: 84 },
  { name: "pad", value: 10, e: 320, hw: 24, hd: 4, h0: 0, h1: 96 },
  // The glass shelf (Joe's review, 18 Dec 2026: a real tilted glass shelf, as the gallery's): a slab SW_GLASS_T × 2 thick
  // whose centre line rises SW_GLASS_RISE over each half-length; h0…h1 is the band the whole slab spans.
  { name: "glass", value: 0, e: 220, hw: 28, hd: 6, h0: 86 - 14 - 4, h1: 86 + 14 + 4 },
  { name: "fan", value: 15, e: 150, hw: 8, hd: 8, h0: 0, h1: 62 },
];
/** The glass shelf's post: a thin post (px radius) under the slab's centre, from the deck to the slab. */
export const SW_LEG_R = 2;
/** The glass shelf's slab: its centre line's height at the middle (px), its rise over each half-length (px, toward +u, the
 * face's own direction) and its half-thickness (px). A ball banks off it only where its centre is within the slab's
 * half-thickness plus its own radius of the slab's centre line at that point along it. */
export const SW_GLASS_MID = 86;
export const SW_GLASS_RISE = 14;
export const SW_GLASS_T = 4;

/** The glass slab's centre-line height (1/256 px) at `u` (1/256 px along its face from its middle, clamped to its ends). */
export function swGlassHeight(u: number): number {
  const hw = SW_ITEMS[SW_GLASS]!.hw * P;
  const uc = u < -hw ? -hw : u > hw ? hw : u;
  return SW_GLASS_MID * P + Math.floor((uc * SW_GLASS_RISE) / SW_ITEMS[SW_GLASS]!.hw);
}
/** Glass doubles the bank points so far, and is worth at least this much. */
export const SW_GLASS_MIN = 10;
/** The fan's stream: a box from the post along the fan's facing (px), the push (1/256 px a tick²), and its top. */
export const SW_FAN_LEN = 130;
export const SW_FAN_HALF = 30;
export const SW_FAN_ACC = 7;
export const SW_FAN_TOP = 200;
/** Moving things: a slide's half-travel (px), a swing's half-angle (65536ths), the cart's half-travel (px). */
export const SW_SLIDE_AMP = 22;
export const SW_SWING_AMP = 3800;
export const SW_CART_AMP = 18;

export interface SwItem {
  kind: number;
  /** Centre on the deck (1/256 px) and the face's angle (65536ths; 0 = the face runs across). Fan: its facing. */
  x: number;
  z: number;
  ang: number;
  /** 0 still, 1 slides along its face, 2 swings (the fan). */
  mv: number;
  per: number;
  ph: number;
}

export interface SwSetup {
  /** The bucket's centre (1/256 px), and the cart's period and phase (per 0: still). */
  bx: number;
  bz: number;
  per: number;
  ph: number;
  items: SwItem[];
  /** The calls this set-up offers, in order: each a list of item indices (two on a combo, in order). */
  calls: number[][];
}

/* ============================= The deal ================================ */

function draw(seed: number, n: number, salt: number, below: number): number {
  return below <= 1 ? 0 : hashInts([seed, n, salt, 0x5157]) % below;
}

/**
 * Where items stand: bank points round the bucket (a direction from its centre, 65536ths, 0 = right, 16384 = away from
 * the thrower) and which kinds may stand there. Each item's face is turned by the mirror rule, so a throw from the hand
 * to its bank point would come off it at the bucket (restitution and the fan aside): the set-up is always a fair read.
 */
const SPOTS: readonly { dir: number; kinds: readonly number[] }[] = [
  { dir: 32768, kinds: [SW_PAD, SW_BOOKS, SW_CRATE] },
  { dir: 0, kinds: [SW_PAD, SW_BOOKS, SW_CRATE] },
  { dir: 16384, kinds: [SW_GLASS, SW_PAD] },
  { dir: 24576, kinds: [SW_GLASS, SW_PAD, SW_BOOKS] },
  { dir: 8192, kinds: [SW_GLASS, SW_PAD, SW_BOOKS] },
  { dir: 40960, kinds: [SW_CRATE, SW_BOOKS, SW_PAD] },
  { dir: 57344, kinds: [SW_CRATE, SW_BOOKS, SW_PAD] },
];
/** A bank point's distance from the bucket's centre (px), by kind (glass stands further back: it is raised). */
const SPOT_D: readonly [number, number][] = [
  [42, 50],
  [44, 52],
  [42, 52],
  [48, 62],
  [0, 0],
];
/** The fan stands off to one side, a little short of the bucket, facing across it. */
const FAN_DX = SW_RIM_R + 50;
const FAN_DZ = -24;

/**
 * Easy's ten items, one a throw: five fans, four pads and one books or crate in a seeded order (125 bank points on
 * offer, so a run that banks every throw reaches the bank part's 120).
 */
function easyKinds(seed: number): number[] {
  const out = [SW_FAN, SW_FAN, SW_FAN, SW_FAN, SW_FAN, SW_PAD, SW_PAD, SW_PAD, SW_PAD, draw(seed, 0, 99, 2) ? SW_CRATE : SW_BOOKS];
  for (let i = out.length - 1; i > 0; i--) {
    const j = draw(seed, i, 98, i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** The kinds a level deals, in a seeded pick (Easy: no glass; the fan and pad most often). */
function pickKinds(seed: number, n: number, L: SwLevelSettings): number[] {
  if (L.items === 1) return [easyKinds(seed)[n] ?? SW_FAN];
  const pool = [SW_PAD, SW_FAN, SW_BOOKS, SW_CRATE, ...(L.glass ? [SW_GLASS, SW_GLASS] : [])];
  const out: number[] = [];
  for (let k = 0; out.length < L.items && k < 40; k++) {
    const kind = pool[draw(seed, n, 10 + k, pool.length)]!;
    if (out.includes(kind)) continue;
    out.push(kind);
  }
  return out;
}

/**
 * binRev 11: every call a set-up could offer, in a fixed order: each item, then each two in each order. A throw's
 * stamped number picks from them (bit k: call k is offered).
 */
export function sw11Candidates(items: number, combos: boolean): number[][] {
  const out: number[][] = Array.from({ length: items }, (_, i) => [i]);
  if (combos) for (let a = 0; a < items; a++) for (let b = 0; b < items; b++) if (a !== b) out.push([a, b]);
  return out;
}

/** The set-up for throw n (0-based) of a seed at a level (binRev 11: with the calls its stamped `mask` offers). */
export function swSetup(seed: number, n: number, level: SwLevel, rev: number = BINTOSS_REV_COMEBACK, mask?: number): SwSetup {
  const L = throwSettings(level, n, rev);
  const bx = (draw(seed, n, 2, 41) - 20) * P;
  const bz = (240 + draw(seed, n, 3, 51)) * P;
  const kinds = pickKinds(seed, n, L);
  const used = new Set<number>();
  const items: SwItem[] = [];
  const fanSide = draw(seed, n, 4, 2) === 0 ? 1 : -1;
  for (const [i, kind] of kinds.entries()) {
    if (kind === SW_FAN) {
      // Facing across the bucket, away from its own side.
      items.push({ kind, x: bx + fanSide * FAN_DX * P, z: bz + FAN_DZ * P, ang: fanSide > 0 ? 32768 : 0, mv: 0, per: 0, ph: 0 });
      continue;
    }
    const free = SPOTS.map((_, k) => k).filter((k) => {
      const sp = SPOTS[k]!;
      if (used.has(k) || !sp.kinds.includes(kind)) return false;
      // Keep the fan's side clear.
      const side = Math.sign(icos(sp.dir));
      return !(kinds.includes(SW_FAN) && side === fanSide);
    });
    const k = free.length ? free[draw(seed, n, 20 + i, free.length)]! : -1;
    if (k < 0) continue;
    used.add(k);
    const [d0, d1] = SPOT_D[kind]!;
    const d = d0 + draw(seed, n, 30 + i, d1 - d0 + 1);
    const dir = (SPOTS[k]!.dir + (draw(seed, n, 40 + i, 2049) - 1024)) & 0xffff;
    const px = bx + Math.floor((d * P * icos(dir)) / 16384);
    const pz = bz + Math.floor((d * P * isin(dir)) / 16384);
    items.push({ kind, x: px, z: pz, ang: mirrorFace(px, pz, bx, bz), mv: 0, per: 0, ph: 0 });
  }
  if (L.moving) {
    // One thing moves: the glass slides, else the fan swings, else the pad slides.
    const pick = [SW_GLASS, SW_FAN, SW_PAD, SW_BOOKS].map((kind) => items.findIndex((it) => it.kind === kind)).find((i) => i >= 0);
    if (pick !== undefined) {
      const it = items[pick]!;
      items[pick] = { ...it, mv: it.kind === SW_FAN ? 2 : 1, per: 150 + draw(seed, n, 50, 91), ph: draw(seed, n, 51, 65536) };
    }
  }
  const calls: number[][] = items.map((_, i) => [i]);
  if (L.combos && items.length >= 2) {
    // One combo: the first two items in a seeded order (the fan first when there is one, as it pushes on the way).
    const a = draw(seed, n, 60, items.length);
    let b = draw(seed, n, 61, items.length - 1);
    if (b >= a) b++;
    const fan = items.findIndex((it) => it.kind === SW_FAN);
    const pair = fan >= 0 && (a === fan || b === fan) ? [fan, a === fan ? b : a] : [a, b];
    calls.push(pair);
  }
  if (rev >= BINTOSS_REV_ROUTE && mask !== undefined) {
    const offered = sw11Candidates(items.length, L.combos).filter((_, k) => (mask >> k) & 1);
    calls.splice(0, calls.length, ...offered);
  }
  return {
    bx,
    bz,
    per: L.cart ? 180 + draw(seed, n, 70, 121) : 0,
    ph: L.cart ? draw(seed, n, 71, 65536) : 0,
    items,
    calls: calls.slice(0, SW_CALL_MAX),
  };
}

/** The face angle that turns a throw from the hand (0, 0) at (px, pz) toward (bx, bz): its normal bisects the two paths. */
function mirrorFace(px: number, pz: number, bx: number, bz: number): number {
  const li = isqrt(px * px + pz * pz) || 1;
  const ox = bx - px;
  const oz = bz - pz;
  const lo = isqrt(ox * ox + oz * oz) || 1;
  const nx = Math.floor((ox * 16384) / lo) - Math.floor((px * 16384) / li);
  const nz = Math.floor((oz * 16384) / lo) - Math.floor((pz * 16384) / li);
  return (iatan2(nz, nx) + 16384) & 0xffff;
}

/** The bucket's centre at a round tick (1/256 px). */
export function swBucketAt(s: SwSetup, tick: number): { x: number; z: number } {
  if (!s.per) return { x: s.bx, z: s.bz };
  const a = (s.ph + Math.floor((tick * 65536) / s.per)) & 0xffff;
  return { x: s.bx + Math.floor((SW_CART_AMP * P * isin(a)) / 16384), z: s.bz };
}

/** An item's centre and angle at a round tick. */
export function swItemAt(it: SwItem, tick: number): { x: number; z: number; ang: number } {
  if (!it.mv) return { x: it.x, z: it.z, ang: it.ang };
  const a = (it.ph + Math.floor((tick * 65536) / it.per)) & 0xffff;
  const s = isin(a);
  if (it.mv === 2) return { x: it.x, z: it.z, ang: (it.ang + Math.floor((SW_SWING_AMP * s) / 16384)) & 0xffff };
  const off = Math.floor((SW_SLIDE_AMP * P * s) / 16384);
  return { x: it.x + Math.floor((off * icos(it.ang)) / 16384), z: it.z + Math.floor((off * isin(it.ang)) / 16384), ang: it.ang };
}

/* ============================== Flight ================================= */

/** The flight state of one ball (all 1/256 px). */
export interface SwBall {
  x: number;
  z: number;
  h: number;
  vx: number;
  vz: number;
  vh: number;
  /** Items in contact last tick (bit per item; bit 7 the fan's stream). */
  contact: number;
  /** Items banked off, in order (each once; the fan when its stream first takes the ball). */
  order: number[];
  /** Glass banks this throw. */
  glass: number;
}

export const SW_OUT_FLYING = 0;
export const SW_OUT_IN = 1;
export const SW_OUT_MISS = 2;
export const SW_OUT_RIM = 3;
export const SW_OUT_CRACK = 4;

const fl = (v: number, d: number) => Math.floor(v / d);

/** One tick of a ball's flight against a set-up at round tick `tick`. Returns the outcome (SW_OUT_*), and mutates `b`. */
export function swFlyTick(b: SwBall, s: SwSetup, tick: number, dropped: { v: number }): number {
  const R = SW_BALL_R * P;
  const prevH = b.h;
  b.vh -= SW_G;
  b.h += b.vh;
  // The fan's stream.
  for (const [i, it] of s.items.entries()) {
    if (it.kind !== SW_FAN) continue;
    const p = swItemAt(it, tick);
    const c = icos(p.ang);
    const sn = isin(p.ang);
    const dx = b.x - p.x;
    const dz = b.z - p.z;
    const u = fl(dx * c + dz * sn, 16384);
    const w = fl(-dx * sn + dz * c, 16384);
    const inside = u >= 0 && u <= SW_FAN_LEN * P && Math.abs(w) <= SW_FAN_HALF * P && b.h <= SW_FAN_TOP * P;
    if (inside) {
      b.vx += fl(SW_FAN_ACC * c, 16384);
      b.vz += fl(SW_FAN_ACC * sn, 16384);
      if (!b.order.includes(i)) b.order.push(i);
    }
    void i;
  }
  b.x += b.vx;
  b.z += b.vz;
  // Items.
  let contact = 0;
  for (const [i, it] of s.items.entries()) {
    const k = SW_ITEMS[it.kind]!;
    if (it.kind === SW_GLASS && b.h - R < (SW_GLASS_MID - SW_GLASS_T) * P) {
      // The shelf's post (a thin post under the slab's middle): it stops a ball but is no bank.
      const p = swItemAt(it, tick);
      const leg = circleHit(b, p.x, p.z, SW_LEG_R * P, R);
      if (leg) bounce(b, leg.nx, leg.nz, leg.depth, 150);
    }
    if (b.h + R < k.h0 * P || b.h - R > k.h1 * P) continue;
    const p = swItemAt(it, tick);
    if (it.kind === SW_GLASS) {
      // The tilted slab: only within its thickness (and the ball's radius) of its centre line where the ball is along it.
      const u = fl((b.x - p.x) * icos(p.ang) + (b.z - p.z) * isin(p.ang), 16384);
      if (Math.abs(b.h - swGlassHeight(u)) > SW_GLASS_T * P + R) continue;
    }
    const hit = it.kind === SW_FAN ? circleHit(b, p.x, p.z, k.hw * P, R) : rectHit(b, p.x, p.z, p.ang, k.hw * P, k.hd * P, R);
    if (!hit) continue;
    contact |= 1 << i;
    const fresh = !(b.contact & (1 << i));
    bounce(b, hit.nx, hit.nz, hit.depth, k.e);
    if (!fresh) continue;
    if (it.kind === SW_GLASS) {
      b.glass++;
      if (b.glass >= 2) {
        // Cracked: the ball drops.
        b.vx = 0;
        b.vz = 0;
        dropped.v = 1;
        b.contact = contact;
        return SW_OUT_FLYING;
      }
    }
    if (!b.order.includes(i)) b.order.push(i);
  }
  b.contact = contact;
  // The bucket.
  const bk = swBucketAt(s, tick);
  const dx = b.x - bk.x;
  const dz = b.z - bk.z;
  const d = isqrt(dx * dx + dz * dz);
  const rim = SW_RIM_H * P;
  if (prevH >= rim && b.h < rim) {
    if (d <= SW_CATCH * P) return SW_OUT_IN;
    if (d <= (SW_RIM_R + SW_BALL_R) * P) {
      // Down on the rim: out it bounces.
      const nx = d > 0 ? fl(dx * 16384, d) : 16384;
      const nz = d > 0 ? fl(dz * 16384, d) : 0;
      bounce(b, nx, nz, (SW_RIM_R + SW_BALL_R) * P - d, 150);
      b.vx += fl(nx * 96, 16384);
      b.vz += fl(nz * 96, 16384);
      return SW_OUT_RIM;
    }
  } else if (b.h < rim && d < (SW_RIM_R + SW_BALL_R) * P) {
    const nx = d > 0 ? fl(dx * 16384, d) : 16384;
    const nz = d > 0 ? fl(dz * 16384, d) : 0;
    bounce(b, nx, nz, (SW_RIM_R + SW_BALL_R) * P - d, 150);
  }
  if (b.h <= R) return SW_OUT_MISS;
  if (Math.abs(b.x) > SW_DECK_HALF * P || b.z > SW_RAIL_Z * P || b.z < -40 * P) return SW_OUT_MISS;
  return SW_OUT_FLYING;
}

function bounce(b: SwBall, nx: number, nz: number, depth: number, e: number): void {
  b.x += fl(nx * depth, 16384);
  b.z += fl(nz * depth, 16384);
  const vn = fl(b.vx * nx + b.vz * nz, 16384);
  if (vn >= 0) return;
  const imp = fl((P + e) * vn, P);
  b.vx -= fl(imp * nx, 16384);
  b.vz -= fl(imp * nz, 16384);
}

function circleHit(b: SwBall, cx: number, cz: number, r: number, R: number): { nx: number; nz: number; depth: number } | null {
  const dx = b.x - cx;
  const dz = b.z - cz;
  const want = r + R;
  if (Math.abs(dx) >= want || Math.abs(dz) >= want) return null;
  const d = isqrt(dx * dx + dz * dz);
  if (d >= want) return null;
  if (d === 0) return { nx: 0, nz: -16384, depth: want };
  return { nx: fl(dx * 16384, d), nz: fl(dz * 16384, d), depth: want - d };
}

function rectHit(b: SwBall, cx: number, cz: number, ang: number, hw: number, hd: number, R: number): { nx: number; nz: number; depth: number } | null {
  const dx = b.x - cx;
  const dz = b.z - cz;
  if (Math.abs(dx) > hw + hd + R || Math.abs(dz) > hw + hd + R) return null;
  const c = icos(ang);
  const s = isin(ang);
  const u = fl(dx * c + dz * s, 16384);
  const w = fl(-dx * s + dz * c, 16384);
  const cu = clampInt(u, -hw, hw);
  const cw = clampInt(w, -hd, hd);
  const du = u - cu;
  const dw = w - cw;
  let nu: number;
  let nw: number;
  let depth: number;
  if (du === 0 && dw === 0) {
    const pu = hw - Math.abs(u);
    const pw = hd - Math.abs(w);
    if (pw <= pu) {
      nu = 0;
      nw = w < 0 ? -16384 : 16384;
      depth = pw + R;
    } else {
      nu = u < 0 ? -16384 : 16384;
      nw = 0;
      depth = pu + R;
    }
  } else {
    const d2 = du * du + dw * dw;
    if (d2 >= R * R) return null;
    const d = isqrt(d2);
    if (d === 0) return null;
    nu = fl(du * 16384, d);
    nw = fl(dw * 16384, d);
    depth = R - d;
  }
  return { nx: fl(nu * c - nw * s, 16384), nz: fl(nu * s + nw * c, 16384), depth };
}

/** A throw's bank points from the items it banked off, in order (glass doubling what came before it, at least 10). */
export function swBankPoints(s: Pick<SwSetup, "items">, order: readonly number[]): number {
  let total = 0;
  for (const i of order) {
    const it = s.items[i];
    if (!it) continue;
    if (it.kind === SW_GLASS) total = Math.max(SW_GLASS_MIN, total * 2);
    else total += SW_ITEMS[it.kind]!.value;
  }
  return total;
}

/** Whether a throw's banks meet its call (the call's items appear in the order, in the call's order). */
export function swCallMet(s: Pick<SwSetup, "calls">, call: number, order: readonly number[]): boolean {
  const want = call > 0 ? s.calls[call - 1] : undefined;
  if (!want) return false;
  let at = 0;
  for (const i of order) if (i === want[at]) at++;
  return at >= want.length;
}

/* =============================== State ================================== */

export interface SwThrow {
  /** 1 a basket. */
  in: number;
  /** Bank points this throw scores (Expert: only on a called shot). */
  bank: number;
  /** 1 a called shot (in, the call met). */
  called: number;
  call: number;
  order: number[];
  /** How it ended (SW_OUT_*), for the renderer and the finish words. */
  out: number;
  /** 1 if the glass cracked under it. */
  crack: number;
  /** 1 if it came down on the rim (display: "Rimmed out"). */
  rim: number;
}

export type SwState = BinTossState & {
  sw: number;
  level: number;
  setups: SwSetup[];
  h: number;
  vh: number;
  call: number;
  ball: SwBall | null;
  throws: SwThrow[];
  /** The tick the ball left the hand (flight) or the throw resolved (show). */
  phaseTick: number;
  dropped: number;
  ended: number;
};

export const SW_READY = 0;
export const SW_FLY = 1;
export const SW_SHOW = 2;
export const SW_DONE = 3;

export function swInit(seed: number, level: SwLevel = "normal", rev: number = BINTOSS_REV_COMEBACK, calls?: readonly number[]): SwState {
  const setups: SwSetup[] = [];
  for (let n = 0; n < SW_THROWS; n++) setups.push(swSetup(seed >>> 0, n, level, rev, calls?.[n]));
  return {
    tick: 0,
    rng: seed >>> 0,
    throwIndex: 0,
    resolved: 0,
    baskets: 0,
    winds: new Array(SW_THROWS).fill(0),
    slides: [],
    results: [],
    phase: SW_READY,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    windV: 0,
    windPos: 0,
    readyTick: 0,
    wobbleTick: -1000,
    endedTick: 0,
    rev,
    acted: 0,
    sw: SW_MARK,
    level: SW_LEVEL_INDEX[level],
    setups,
    h: SW_H0 * P,
    vh: 0,
    call: 0,
    ball: null,
    throws: [],
    phaseTick: 0,
    dropped: 0,
    ended: 0,
  };
}

/** A fresh ball leaving the hand with the drag's pace on the deck (clamped as the server clamps). */
export function swLaunch(vx: number, vz: number): SwBall {
  return {
    x: 0,
    z: 0,
    h: SW_H0 * P,
    vx: clampInt(vx, -SW_V_MAX, SW_V_MAX),
    vz: clampInt(vz, SW_VZ_MIN, SW_V_MAX),
    vh: SW_VH0,
    contact: 0,
    order: [],
    glass: 0,
  };
}

function resolveThrow(s: SwState, out: number): SwState {
  const setup = s.setups[s.throwIndex]!;
  const b = s.ball!;
  const isIn = out === SW_OUT_IN ? 1 : 0;
  const met = isIn === 1 && swCallMet(setup, s.call, b.order);
  const expert = s.level === SW_LEVEL_INDEX.expert;
  const bank = (s.rev ?? 0) < BINTOSS_REV_ROUTE && isIn && (!expert || met) ? swBankPoints(setup, b.order) : 0;
  const t: SwThrow = { in: isIn, bank, called: met ? 1 : 0, call: s.call, order: [...b.order], out, crack: s.dropped, rim: s.wobbleTick >= s.phaseTick ? 1 : 0 };
  return {
    ...s,
    phase: SW_SHOW,
    phaseTick: s.tick,
    throws: [...s.throws, t],
    results: [...s.results, isIn],
    baskets: s.baskets + isIn,
    resolved: s.resolved + 1,
    wobbleTick: out === SW_OUT_RIM || isIn ? s.tick : s.wobbleTick,
  };
}

/** binRev 11: the rest of a ball's flight, with everything moving on as it would have. */
function landThrown(s: SwState): SwState {
  const b: SwBall = { ...s.ball!, order: [...s.ball!.order] };
  const dropped = { v: s.dropped };
  let out = SW_OUT_FLYING;
  let rimTick = s.wobbleTick;
  for (let t = s.tick + 1; out === SW_OUT_FLYING; t++) {
    out = swFlyTick(b, s.setups[s.throwIndex]!, t, dropped);
    if (out === SW_OUT_RIM) {
      rimTick = s.tick;
      out = SW_OUT_FLYING;
    }
    if (out === SW_OUT_FLYING && t - s.phaseTick >= SW_FLIGHT_MAX) out = SW_OUT_MISS;
  }
  return resolveThrow({ ...s, ball: b, x: b.x, y: b.z, vx: b.vx, vy: b.vz, h: b.h, vh: b.vh, dropped: dropped.v, wobbleTick: rimTick }, out);
}

export function swStep(state: SwState, input: ArcadeInputEvent | null): SwState {
  if (state.ended) return state;
  let s: SwState = { ...state, tick: state.tick + 1 };
  if (input && input.k === ((s.rev ?? 0) >= BINTOSS_REV_FLICK ? SW_INPUT_FLICK : SW_INPUT_THROW)) {
    s.acted = 1;
    if (s.phase === SW_READY && s.throwIndex < SW_THROWS) {
      const flick = input.k === SW_INPUT_FLICK ? sw12Throw(input.a, input.b) : { vx: input.a, vz: input.b };
      const ball = swLaunch(flick.vx, flick.vz);
      const call = clampInt(input.c, 0, SW_CALL_MAX);
      s = { ...s, phase: SW_FLY, phaseTick: s.tick, ball, call: call <= s.setups[s.throwIndex]!.calls.length ? call : 0, dropped: 0 };
    }
  }
  if (s.phase === SW_FLY && s.ball) {
    const b: SwBall = { ...s.ball, order: [...s.ball.order] };
    const dropped = { v: s.dropped };
    let out = swFlyTick(b, s.setups[s.throwIndex]!, s.tick, dropped);
    // Down on the rim: it flies on (out, as a rule); the tick is kept for the bucket's ring and the finish's words.
    const rimmed = out === SW_OUT_RIM;
    if (rimmed) out = SW_OUT_FLYING;
    if (out === SW_OUT_FLYING && s.tick - s.phaseTick >= SW_FLIGHT_MAX) out = SW_OUT_MISS;
    s = { ...s, ball: b, x: b.x, y: b.z, vx: b.vx, vy: b.vz, h: b.h, vh: b.vh, dropped: dropped.v, wobbleTick: rimmed ? s.tick : s.wobbleTick };
    if (out !== SW_OUT_FLYING) s = resolveThrow(s, dropped.v && out === SW_OUT_MISS ? SW_OUT_MISS : out);
  } else if (s.phase === SW_SHOW && s.tick - s.phaseTick >= SW_SHOW_TICKS) {
    if (s.throwIndex + 1 >= SW_THROWS || ((s.rev ?? 0) >= BINTOSS_REV_ROUTE && sw11Points(s) >= SW11_FULL)) return { ...s, throwIndex: SW_THROWS, phase: SW_DONE, ended: 1, endedTick: s.tick };
    s = { ...s, throwIndex: s.throwIndex + 1, phase: SW_READY, readyTick: s.tick, ball: null, x: 0, y: 0, vx: 0, vy: 0, h: SW_H0 * P, vh: 0, call: 0, dropped: 0 };
  }
  // binRev 11: a ball already thrown when the clock runs out is played out and counts.
  if (!s.ended && s.tick >= SW_RUN_TICKS && (s.rev ?? 0) >= BINTOSS_REV_ROUTE && s.phase === SW_FLY && s.ball) s = landThrown(s);
  if (!s.ended && s.tick >= SW_RUN_TICKS) s = { ...s, phase: SW_DONE, ended: 2, endedTick: s.tick };
  return s;
}

/* =============================== Scoring ================================= */

export const SW_BASKET = 10;
export const SW_CORE_MAX = 100;
export const SW_BANK_MAX = 50;
export const SW_BANK_FULL = 120;
export const SW_CALLED_EACH = 7;
export const SW_CALLED_MAX = 35;
export const SW_FINISH = 15;

export const SW_STD_SPEC: StdSpec = {
  field: "binRev",
  rev: BINTOSS_REV_COMEBACK,
  parts: [
    { key: "core", label: "Baskets", max: SW_CORE_MAX, of: SW_THROWS, item: "basket", how: `${SW_BASKET} for each throw in the bucket` },
    { key: "bank", label: "Bank points", max: SW_BANK_MAX, of: SW_BANK_FULL, item: "bank point", how: `the values of the items you bank off on the way into the bucket, all of it at ${SW_BANK_FULL}` },
    { key: "called", label: "Called shots", max: SW_CALLED_MAX, of: SW_CALLED_MAX / SW_CALLED_EACH, item: "called shot", how: `${SW_CALLED_EACH} for each Call you sink off the item you called` },
    { key: "finish", label: "All ten", max: SW_FINISH, of: 1, item: "run", how: "all ten throws in the bucket" },
  ],
};

export const SW11_STD_SPEC: StdSpec = {
  field: "binRev",
  rev: BINTOSS_REV_ROUTE,
  parts: [
    {
      key: "core",
      label: "Baskets",
      max: SW11_FULL,
      of: SW11_FULL,
      item: "basket point",
      how: `${SW11_POINTS.direct} straight in, ${SW11_POINTS.uncalled} off an object with no call, ${SW11_POINTS.single} off the object you called, ${SW11_POINTS.double} off the two you called in order; a call you miss still pays ${SW11_POINTS.wrong} for the basket`,
    },
  ],
};
/** binRev 12 pays exactly as binRev 11 does. */
export const SW12_STD_SPEC: StdSpec = { ...SW11_STD_SPEC, rev: BINTOSS_REV_FLICK };
export const SW11_BAND_CURVE = bandCurve([0, SW11_FULL], [0, SW11_FULL]);

/** What throw n's basket pays on binRev 11 (0 for a miss). */
export function sw11ThrowPoints(s: Pick<SwState, "throws" | "setups">, n: number): number {
  const t = s.throws[n];
  if (!t?.in) return 0;
  if (t.called) return (s.setups[n]!.calls[t.call - 1]?.length ?? 1) > 1 ? SW11_POINTS.double : SW11_POINTS.single;
  if (t.call > 0) return SW11_POINTS.wrong;
  return t.order.length ? SW11_POINTS.uncalled : SW11_POINTS.direct;
}
export function sw11Points(s: Pick<SwState, "throws" | "setups">): number {
  let total = 0;
  for (let n = 0; n < s.throws.length; n++) total += sw11ThrowPoints(s, n);
  return total;
}
/** Two-item calls sunk (binRev 11). */
export function sw11Doubles(s: Pick<SwState, "throws" | "setups">): number {
  return s.throws.filter((t, n) => t.called && (s.setups[n]!.calls[t.call - 1]?.length ?? 1) > 1).length;
}

export const SW_BAND_CURVE = bandCurve([0, SW_THROWS], [0, SW_CORE_MAX]);

export function swTotals(s: Pick<SwState, "throws">): { baskets: number; bank: number; called: number; throws: number } {
  let baskets = 0;
  let bank = 0;
  let called = 0;
  for (const t of s.throws) {
    baskets += t.in;
    bank += t.bank;
    called += t.called;
  }
  return { baskets, bank, called, throws: s.throws.length };
}

export function swStdParts(state: SwState): StdPart[] {
  const t = swTotals(state);
  if ((state.rev ?? 0) >= BINTOSS_REV_ROUTE) return [stdPart((state.rev ?? 0) >= BINTOSS_REV_FLICK ? SW12_STD_SPEC : SW11_STD_SPEC, "core", stdLine(SW11_FULL, sw11Points(state), SW11_FULL), `${t.baskets} in, ${t.called} called`)];
  const all = t.throws >= SW_THROWS && t.baskets >= SW_THROWS;
  return [
    stdPart(SW_STD_SPEC, "core", stdEach(t.baskets, SW_BASKET, SW_CORE_MAX), `${t.baskets} / ${SW_THROWS} baskets`),
    stdPart(SW_STD_SPEC, "bank", stdLine(SW_BANK_MAX, t.bank, SW_BANK_FULL), `${t.bank} bank points`),
    stdPart(SW_STD_SPEC, "called", stdEach(t.called, SW_CALLED_EACH, SW_CALLED_MAX), `${t.called} called`),
    stdPart(SW_STD_SPEC, "finish", all ? SW_FINISH : 0, all ? "all ten in" : `${t.baskets} of ${SW_THROWS} in`),
  ];
}

export function swScore(state: SwState): number {
  return stdScore(swStdParts(state), Boolean(state.acted));
}

export function swBandParts(state: SwState): BandParts {
  const parts = swStdParts(state);
  const core = parts[0]!.points;
  const t = swTotals(state);
  if ((state.rev ?? 0) >= BINTOSS_REV_ROUTE) return { units: sw11Points(state), points: core, bonus: 0, penalty: 0, finished: core >= SW11_FULL, text: parts[0]!.detail };
  return { units: t.baskets, points: core, bonus: stdSum(parts) - core, penalty: 0, finished: t.baskets >= SW_THROWS, text: parts[0]!.detail };
}

/** The ints binTossCheckpoint folds in for a binRev 10 state (after every older one's). */
export function swCheckpointInts(s: SwState): number[] {
  const t = swTotals(s);
  return [s.sw, s.level, s.h, s.vh, s.call, s.ball?.contact ?? 0, t.bank, t.called];
}

export function swLevelOf(level: string | null | undefined): SwLevel {
  return level === "easy" || level === "hard" || level === "expert" ? level : "normal";
}

const games = new Map<string, ArcadeGame<BinTossState, ArcadeInputEvent | null>>();

/** Swish's game at a level (the deal's; rounds without one are Normal), on binRev 10 or 11 (11 with its stamped calls). */
export function swishGame(level: SwLevel = "normal", rev: number = BINTOSS_REV_COMEBACK, calls?: readonly number[]): ArcadeGame<BinTossState, ArcadeInputEvent | null> {
  const key = `${level} ${rev} ${calls?.join(",") ?? ""}`;
  let g = games.get(key);
  if (!g) {
    g = {
      key: "bintoss",
      runTicks: SW_RUN_TICKS,
      init: (seed: number) => swInit(seed, level, rev, calls),
      step: (s, input) => swStep(s as SwState, input),
      isOver: (s) => (s as SwState).ended !== 0,
      score: (s) => swScore(s as SwState),
      draw: () => {},
      inputRanges: rev >= BINTOSS_REV_FLICK ? SW12_INPUT_RANGES : SW_INPUT_RANGES,
    };
    if (games.size > 64) games.clear();
    games.set(key, g);
  }
  return g;
}

/** The flight a throw would take from now if nothing changed (display only: the aim guide). */
export function swGuide(s: SwState, vx: number, vz: number, ticks: number): { x: number; z: number; h: number }[] {
  const setup = s.setups[Math.min(s.throwIndex, SW_THROWS - 1)]!;
  const b = swLaunch(vx, vz);
  const out: { x: number; z: number; h: number }[] = [];
  const dropped = { v: 0 };
  for (let t = 1; t <= ticks; t++) {
    const o = swFlyTick(b, setup, s.tick + t, dropped);
    out.push({ x: b.x, z: b.z, h: b.h });
    if (o === SW_OUT_IN || o === SW_OUT_MISS) break;
  }
  return out;
}
