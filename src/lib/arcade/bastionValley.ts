/**
 * Iron Wall, bastionRev 8 (22 Dec 2026, Joe's agreed gameplay of 21 December; docs/gameplay/games/bastion.md, stage 1;
 * docs/arcade-standard/bastion.md "bastionRev 8"): the wall is defended on a small **River Valley** map. Tanks no longer
 * roll down straight lanes: they follow roads that bend (side-on, their tracks showing), cross a single-file stone
 * bridge, climb a hillside and part at a junction. Every older stamp (bastion.ts, bastionTank.ts) plays as before.
 *
 * **What a shell does.** A tank is three stacked target areas, drawn exactly where they collide:
 *   - tracks: the tank stops for good (its cannon still fires);
 *   - turret: its cannon is dead for good (it still drives);
 *   - hull: one point of armour damage. The tank stays a threat until its armour is gone.
 * Knocking out tracks or a turret deals no armour damage, and a second shell on a broken part goes through to the hull,
 * so armour points are only ever armour actually destroyed, once.
 *
 * **What the tanks do.** Scouts (no cannon) race for the wall; mediums and heavies also shell it, and every cannon
 * charges in sight first. A heavy can lead scouts that keep behind it. A tank held up by a stopped one waits
 * VALLEY.divert ticks, then finds another way: from the bridge (or before it) back to the junction and round by the
 * hillside road, anywhere else off the road and round the wreck.
 *
 * **The gun.** Five shells that take time to land (the front-most drawn part under the point is hit). Two seconds to
 * reload, one with a tap in the green zone; a missed tap changes nothing.
 *
 * **The score** (exactly 200): Armour 150, a straight line over the whole force's armour; Base health 50, in proportion
 * to the health left, only for surviving all five waves. At one tick shells land first, then cannons and breaches, then
 * the clock; shells in the air at the buzzer still land.
 *
 * Integer maths on the 60-tick clock, places in 1/256 units, no randomness after the deal. The **trial** numbers for
 * Joe's tuning are VALLEY, VALLEY_KINDS, VALLEY_LEVELS and the map (VALLEY_ROUTES).
 */
import { clampInt, rngBelow, type ArcadeGame, type ArcadeInputEvent, type CanvasSize } from "./engine";
import { stdBandParts, stdLine, stdPart, stdScore, type StdPart, type StdSpec } from "./arcadeStandard";
import type { BandParts } from "./scoreBands";
import {
  bastionLadderLevelOf,
  bastionStdParts,
  bastionStdSpecFor,
  bastionZoneStart,
  BT2_FAST_TICKS,
  BT2_FIRE_COOL,
  BT2_INPUT_AIM,
  BT2_INPUT_FIRE,
  BT2_INPUT_RANGES,
  BT2_INPUT_RELOAD,
  BT2_INPUT_TAP,
  BT2_MAG,
  BT2_RELOAD_TICKS,
  BT2_RUN_TICKS,
  type BastionLadderLevel,
  type BastionTankState,
} from "./bastionTank";

export const BASTION_REV_VALLEY = 8;
/**
 * bastionRev 9 (30 Dec 2026): tanks whose weak spots read. A far tank stands larger, so its tracks, hull and turret are each
 * a target a thumb can pick; and a part knocked out is left glowing open, where every shell after it does two points of
 * armour. A shell sent a moment before the gun is ready goes as soon as it is.
 */
export const BASTION_REV_PARTS = 9;
export const VALLEY_PARTS = {
  /** Armour a shell takes through a part already knocked out. */
  open: 2,
  /** An early shot is kept this many ticks for the gun to be ready. */
  early: 14,
} as const;
/**
 * bastionRev 10 (2 Jan 2027, the difficulty pass): the weak spots are the way to win. Medium and Heavy armour is thicker, a shell on
 * closed armour still takes one point, and a shell through a part already broken takes three, so a tank opened up first falls to
 * half the shells. Its levels are VALLEY_LEVELS_V10. Everything else is bastionRev 9's.
 */
export const BASTION_REV_ARMOUR = 10;
export const VALLEY_V10 = { armour: [1, 9, 18], open: 3, shot: [0, 5, 10], breach: [10, 14, 22] } as const;
export const VALLEY_W = 390;
export const VALLEY_H = 720;
export const VALLEY_WAVES = 5;

/* ----------------------------------------------------------------- trial */

/** Trial numbers that hold at every level. */
export const VALLEY = {
  /** The base's health. */
  health: 100,
  /** Ticks a held-up tank waits before it finds another way. */
  divert: 240,
  /** The least road between two tanks on one road (units). */
  gap: 84,
  /** Off-road: how far aside a tank passes a wreck (units), and how fast it swings out (units a tick). */
  passOff: 74,
  passStep: 2,
  /** Shell flight in ticks: at the wall's line and at the horizon. */
  flightMin: 18,
  flightMax: 30,
  /** Each wave's first tick, and the window its formations roll on in. */
  waveStart: [60, 660, 1290, 1930, 2580],
  waveWindow: 330,
  /** Hull damage by a shell on the hull (and on a part already broken). */
  hullDamage: 1,
} as const;

export const VALLEY_SCOUT = 0;
export const VALLEY_MEDIUM = 1;
export const VALLEY_HEAVY = 2;
export const VALLEY_KIND_NAMES = ["Scout", "Medium", "Heavy"] as const;
/** Trial numbers by type: armour, speed (units ×256 a tick), what a cannon shot and a breach cost the base. Sizes are px at the wall. */
export const VALLEY_KINDS = {
  armour: [1, 3, 6],
  speed: [560, 370, 282],
  shot: [0, 8, 16],
  breach: [20, 25, 40],
  width: [70, 84, 100],
  tracks: [19, 21, 24],
  hull: [19, 22, 26],
  turret: [19, 21, 25],
  turretW: [38, 46, 56],
} as const;

/** A formation: its tanks in order (the first leads), whether the rest take the hillside road at the junction, and its roads. */
export interface ValleyFormation {
  kinds: readonly number[];
  split?: true;
  roads: readonly number[];
}
export interface ValleyLevel {
  /** Every tank's speed, per cent. */
  pace: number;
  /** The green zone, per mille of the needle's sweep (1 ‰ = 2 ms). */
  zoneW: number;
  /** Ticks a cannon charges in sight, from rolling on to its first shot (plus a seeded 0–`spread`), and between shots. */
  charge: number;
  first: number;
  spread: number;
  refire: number;
  /** The five waves' formations. */
  waves: readonly (readonly ValleyFormation[])[];
}

/** The roads (VALLEY_ROUTES). */
export const ROAD_BRIDGE = 0;
export const ROAD_HILL = 1;
export const ROAD_WEST = 2;
export const ROAD_CROSS = 3;

const S = VALLEY_SCOUT;
const M = VALLEY_MEDIUM;
const H = VALLEY_HEAVY;
const f = (kinds: readonly number[], roads: readonly number[], split?: true): ValleyFormation => ({ kinds, roads, ...(split ? { split } : {}) });
const EASY = [ROAD_BRIDGE, ROAD_WEST];
const ANY3 = [ROAD_BRIDGE, ROAD_HILL, ROAD_WEST];
const ANY4 = [ROAD_BRIDGE, ROAD_HILL, ROAD_WEST, ROAD_CROSS];
const BR = [ROAD_BRIDGE];
const SHORT = [ROAD_WEST];
const FLANK = [ROAD_WEST, ROAD_CROSS];

/** Trial numbers by level. */
export const VALLEY_LEVELS: Readonly<Record<BastionLadderLevel, ValleyLevel>> = {
  easy: {
    pace: 74,
    zoneW: 170,
    charge: 210,
    first: 540,
    spread: 120,
    refire: 480,
    waves: [
      [f([S], EASY), f([S], EASY), f([S], EASY)],
      [f([S], EASY), f([M], EASY), f([S], EASY)],
      [f([M], EASY), f([S], EASY), f([S], EASY)],
      [f([M], EASY), f([S], EASY), f([M], EASY)],
      [f([H], BR), f([S], SHORT), f([M], EASY)],
    ],
  },
  normal: {
    pace: 86,
    zoneW: 110,
    charge: 180,
    first: 450,
    spread: 120,
    refire: 420,
    waves: [
      [f([S], ANY3), f([S], ANY3), f([M], ANY3)],
      [f([M, S], ANY3), f([S], SHORT), f([M], ANY3)],
      [f([H, S], BR), f([M], ANY3)],
      [f([M, M], BR, true), f([S], SHORT), f([S], ANY3), f([M], ANY3)],
      [f([H, S, S], BR), f([M, S], [ROAD_HILL, ROAD_WEST]), f([M], ANY3)],
    ],
  },
  hard: {
    pace: 94,
    zoneW: 80,
    charge: 160,
    first: 400,
    spread: 90,
    refire: 380,
    waves: [
      [f([S, S], ANY3), f([M], ANY3), f([S], SHORT)],
      [f([M, S], ANY3), f([M], ANY3), f([S, S], SHORT)],
      [f([H, S, S], BR), f([M], ANY3), f([S], SHORT)],
      [f([H, S], BR, true), f([M, M], [ROAD_HILL]), f([S, S], SHORT)],
      [f([H, S, S], BR), f([H], [ROAD_HILL]), f([M, S], SHORT), f([S], ANY3)],
    ],
  },
  expert: {
    pace: 100,
    zoneW: 60,
    charge: 150,
    first: 380,
    spread: 60,
    refire: 340,
    waves: [
      [f([S, S], ANY4), f([M], ANY4), f([S], FLANK)],
      [f([H, S], BR), f([M], ANY4), f([S, S], FLANK)],
      [f([H, S, S], BR, true), f([M, M], FLANK), f([S], ANY4)],
      [f([H, S, S], BR), f([M, S], [ROAD_HILL]), f([M], FLANK), f([S, S], FLANK)],
      [f([H, S, S], BR), f([H, S], [ROAD_CROSS]), f([M, M], BR, true), f([S, S], SHORT)],
    ],
  },
};

/** bastionRev 10's levels: the same kinds of waves, retuned. */
export const VALLEY_LEVELS_V10: Readonly<Record<BastionLadderLevel, ValleyLevel>> = {
  easy: {
    ...VALLEY_LEVELS.easy,
    pace: 76,
    waves: [
      [f([S], EASY), f([M], EASY), f([S], EASY)],
      [f([M], EASY), f([M], EASY), f([S], EASY)],
      [f([M], EASY), f([M], EASY), f([S], EASY)],
      [f([H], BR), f([S], SHORT), f([M], EASY)],
      [f([H], BR), f([M], SHORT), f([M], EASY)],
    ],
  },
  normal: { ...VALLEY_LEVELS.normal, pace: 78 },
  hard: {
    ...VALLEY_LEVELS.hard,
    pace: 86,
    waves: [...VALLEY_LEVELS.hard.waves.slice(0, 4), [f([H, S, S], BR), f([M], [ROAD_HILL]), f([M, S], SHORT), f([S], ANY3)]],
  },
  expert: {
    ...VALLEY_LEVELS.expert,
    pace: 92,
    waves: [
      [f([S, S], ANY4), f([M], ANY4), f([S], FLANK)],
      [f([H, S], BR), f([M], ANY4), f([S, S], FLANK)],
      [f([H, S, S], BR, true), f([M, M], FLANK), f([S], ANY4)],
      [f([H, S, S], BR), f([M, S], [ROAD_HILL]), f([S], FLANK), f([S, S], FLANK)],
      [f([H, S, S], BR), f([M, S], [ROAD_CROSS]), f([S, S], BR, true), f([S, S], SHORT)],
    ],
  },
};
/** A stamp's settings at a level, and a tank's armour when it rolls on. */
export const valleySet = (level: BastionLadderLevel, rev: number): ValleyLevel => (rev >= BASTION_REV_ARMOUR ? VALLEY_LEVELS_V10 : VALLEY_LEVELS)[level];
export const valleyArmourOf = (kind: number, rev: number): number => (rev >= BASTION_REV_ARMOUR ? VALLEY_V10.armour : VALLEY_KINDS.armour)[kind]!;
/** What a tank's shot, and a tank at the wall, cost the base. */
export const valleyShotCost = (kind: number, rev: number): number => (rev >= BASTION_REV_ARMOUR ? VALLEY_V10 : VALLEY_KINDS).shot[kind]!;
export const valleyBreachCost = (kind: number, rev: number): number => (rev >= BASTION_REV_ARMOUR ? VALLEY_V10 : VALLEY_KINDS).breach[kind]!;
/** Armour a shell takes through a part already broken. */
export const valleyOpenTakes = (rev: number): number => (rev >= BASTION_REV_ARMOUR ? VALLEY_V10.open : rev >= BASTION_REV_PARTS ? VALLEY_PARTS.open : VALLEY.hullDamage);

/* ------------------------------------------------------------------- map */

/** The view: the horizon's and the wall's screen y, and the perspective's constant (scale = K / (K + z)). */
export const VALLEY_HORIZON_Y = 130;
export const VALLEY_WALL_Y = 600;
export const VALLEY_K = 400;
const VP_X = VALLEY_W / 2;
const FP = 256;

/** A road's corner: units left (−) or right of the gun, units out from the wall, and units of height. */
export type ValleyNode = readonly [x: number, z: number, h: number];
/**
 * River Valley's roads, each from the far edge to the wall. The bridge road and the hillside road share their first
 * stretch and part at the junction (node 1); the bridge is the bridge road's stretch from node 2 to node 3; the hillside
 * road climbs; the west road is the short way in; the crossing road (Expert) cuts across the bridge road near the wall.
 */
export const VALLEY_ROUTES: readonly (readonly ValleyNode[])[] = [
  [
    [-250, 940, 0],
    [-90, 700, 0],
    [-70, 580, 0],
    [-60, 440, 0],
    [90, 320, 0],
    [60, 160, 0],
    [40, 0, 0],
  ],
  [
    [-250, 940, 0],
    [-90, 700, 0],
    [330, 590, 24],
    [290, 440, 60],
    [150, 300, 34],
    [150, 140, 0],
    [130, 0, 0],
  ],
  [
    [-520, 800, 0],
    [-300, 610, 0],
    [-230, 430, 0],
    [-130, 260, 0],
    [-125, 0, 0],
  ],
  [
    [620, 860, 0],
    [430, 520, 10],
    [250, 380, 0],
    [-40, 240, 0],
    [-60, 0, 0],
  ],
];
export const VALLEY_ROAD_NAMES = ["Bridge road", "Hillside road", "West road", "Crossing road"] as const;
/** The junction's node on the bridge and hillside roads, and the bridge's first and last node. */
export const VALLEY_JUNCTION = 1;
export const VALLEY_BRIDGE = [2, 3] as const;
/** The river's banks across the map (x, near z, far z), drawn only. */
export const VALLEY_RIVER: readonly (readonly [number, number, number])[] = [
  [-900, 500, 600],
  [-420, 480, 570],
  [-160, 455, 555],
  [-60, 460, 560],
  [120, 480, 570],
  [330, 500, 575],
  [900, 470, 560],
];

/** Whole-number square root (floor). */
function isqrt(n: number): number {
  let r = 0;
  while ((r + 1) * (r + 1) <= n) r += 1;
  return r;
}
/** Each road's distance at every node (units). */
export const VALLEY_AT: readonly (readonly number[])[] = VALLEY_ROUTES.map((nodes) => {
  const at = [0];
  for (let i = 1; i < nodes.length; i++) {
    const [ax, az] = nodes[i - 1]!;
    const [bx, bz] = nodes[i]!;
    at.push(at[i - 1]! + Math.max(1, isqrt((bx - ax) * (bx - ax) + (bz - az) * (bz - az))));
  }
  return at;
});
/** Each road's length (units), the junction's place, and the bridge's stretch. */
export const VALLEY_LENGTH: readonly number[] = VALLEY_AT.map((at) => at[at.length - 1]!);
export const VALLEY_JUNCTION_AT = VALLEY_AT[ROAD_BRIDGE]![VALLEY_JUNCTION]!;
export const VALLEY_BRIDGE_AT = [VALLEY_AT[ROAD_BRIDGE]![VALLEY_BRIDGE[0]]!, VALLEY_AT[ROAD_BRIDGE]![VALLEY_BRIDGE[1]]!] as const;

/** How side-on a road's stretch is, 0 (straight at the gun) … 256 (straight across). */
const SIDE: readonly (readonly number[])[] = VALLEY_ROUTES.map((nodes) =>
  nodes.slice(1).map((b, i) => {
    const a = nodes[i]!;
    const dx = Math.abs(b[0] - a[0]);
    const dz = Math.abs(b[1] - a[1]);
    return Math.floor((256 * dx) / Math.max(1, dx + dz));
  }),
);
/** The bend: a tank turns from one stretch's heading to the next over this much road each side of a corner. */
const TURN = 26;

export interface ValleyPlace {
  /** Units ×256. */
  x: number;
  z: number;
  h: number;
  /** 0 front-on … 256 side-on, and which way it drives across (−1 left, 1 right). */
  side: number;
  dir: -1 | 1;
}

/** Where `d` (units ×256 along a road) is. Before the road's start it runs on straight back. */
export function valleyPlace(road: number, d: number, off = 0): ValleyPlace {
  const nodes = VALLEY_ROUTES[road]!;
  const at = VALLEY_AT[road]!;
  let i = 0;
  while (i < nodes.length - 2 && d >= at[i + 1]! * FP) i += 1;
  const a = nodes[i]!;
  const b = nodes[i + 1]!;
  const len = (at[i + 1]! - at[i]!) * FP;
  const k = d - at[i]! * FP;
  const mix = (p: number, q: number) => p * FP + Math.floor(((q - p) * FP * k) / len);
  const sides = SIDE[road]!;
  let side = sides[i]!;
  // Turning: half way at the corner itself.
  const into = Math.floor(k / FP);
  const left = Math.floor((len - k) / FP);
  if (i > 0 && into < TURN && into >= 0) side = Math.floor((side * (TURN + into) + sides[i - 1]! * (TURN - into)) / (2 * TURN));
  else if (i < sides.length - 1 && left < TURN && left >= 0) side = Math.floor((side * (TURN + left) + sides[i + 1]! * (TURN - left)) / (2 * TURN));
  return { x: mix(a[0], b[0]) + off * FP, z: Math.max(0, mix(a[1], b[1])), h: Math.max(0, mix(a[2], b[2])), side, dir: b[0] < a[0] ? -1 : 1 };
}

/** Perspective scale ×256 at depth `z` (units ×256): 256 at the wall. */
export function valleyScale(z: number): number {
  return Math.floor((65536 * VALLEY_K) / (VALLEY_K * FP + Math.max(0, z)));
}
/** A tank's size ×256 at perspective scale `s`: a far tank keeps over half its size, so its parts read on a phone. */
export function valleySize(s: number, large = false): number {
  // bastionRev 9: a far tank keeps two thirds.
  if (large) return 156 + Math.floor((s * 100) / 256);
  return 116 + Math.floor((s * 140) / 256);
}
/** A ground point on the screen (whole px). */
export function valleyPoint(x: number, z: number, h = 0): { x: number; y: number; s: number } {
  const s = valleyScale(z);
  return {
    x: VP_X + Math.floor((x * s) / 65536),
    y: VALLEY_HORIZON_Y + Math.floor(((VALLEY_WALL_Y - VALLEY_HORIZON_Y) * s) / 256) - Math.floor((h * s) / 65536),
    s,
  };
}

export type ValleyRect = readonly [x0: number, y0: number, x1: number, y1: number];
export interface ValleyRects {
  cx: number;
  ground: number;
  size: number;
  side: number;
  dir: -1 | 1;
  z: number;
  tracks: ValleyRect;
  hull: ValleyRect;
  turret: ValleyRect;
}

/**
 * A tank's three target areas, exactly as drawn: tracks along the ground, the hull on them, the turret on top. Side-on it
 * is half as long again and shows half as much more track.
 */
export function valleyRects(kind: number, road: number, d: number, off = 0, large = false): ValleyRects {
  const p = valleyPlace(road, d, off);
  const g = valleyPoint(p.x, p.z, p.h);
  const size = valleySize(g.s, large);
  const px = (v: number) => Math.floor((v * size) / 256);
  const w = px(Math.floor((VALLEY_KINDS.width[kind]! * (512 + p.side)) / 512));
  const tr = px(Math.floor((VALLEY_KINDS.tracks[kind]! * (512 + p.side)) / 512));
  const hu = px(VALLEY_KINDS.hull[kind]!);
  const tu = px(VALLEY_KINDS.turret[kind]!);
  const tw = px(VALLEY_KINDS.turretW[kind]!);
  const x0 = g.x - Math.floor(w / 2);
  const t0 = g.x - Math.floor(tw / 2);
  const y1 = g.y - tr;
  const y2 = y1 - hu;
  return { cx: g.x, ground: g.y, size, side: p.side, dir: p.dir, z: p.z, tracks: [x0, y1, x0 + w, g.y], hull: [x0, y2, x0 + w, y1], turret: [t0, y2 - tu, t0 + tw, y2] };
}

/** Shell flight in ticks for a shot at screen y. */
export function valleyFlight(y: number): number {
  const span = VALLEY_WALL_Y - VALLEY_HORIZON_Y;
  return VALLEY.flightMin + Math.floor(((VALLEY.flightMax - VALLEY.flightMin) * clampInt(VALLEY_WALL_Y - y, 0, span)) / span);
}

/* ------------------------------------------------------------------ plan */

export interface ValleyPlanTank {
  wave: number;
  kind: number;
  /** The road it takes from the junction on (its own road from the start for the west and crossing roads). */
  road: number;
  spawn: number;
  /** Units ×256 of road at its spawn: 0, or behind its leader. */
  d0: number;
  /** The tank it keeps behind (its place in the plan), or −1. */
  lead: number;
  /** Ticks from its spawn to its first shot (0: no cannon). */
  first: number;
}

/** The whole attack, from the seed and the level alone. Cached; never mutated. */
export function valleyPlan(seed: number, level: BastionLadderLevel, rev: number = BASTION_REV_VALLEY): readonly ValleyPlanTank[] {
  const key = `${seed | 0}:${level}${rev >= BASTION_REV_ARMOUR ? ":10" : ""}`;
  const hit = plans.get(key);
  if (hit) return hit;
  const set = valleySet(level, rev);
  let rng = (seed ^ 0x71ad_52c9) | 0;
  const draw = (bound: number) => {
    const r = rngBelow(rng, bound);
    rng = r.state;
    return r.value;
  };
  const out: ValleyPlanTank[] = [];
  let last = -1;
  set.waves.forEach((shape, wave) => {
    const forms = shape.slice();
    for (let i = forms.length - 1; i > 0; i--) {
      const j = draw(i + 1);
      [forms[i], forms[j]] = [forms[j]!, forms[i]!];
    }
    const step = Math.floor(VALLEY.waveWindow / forms.length);
    forms.forEach((form, n) => {
      // Another road than the formation before, where it has the choice.
      const roads = form.roads.filter((r) => r !== last);
      const road = roads.length ? roads[draw(roads.length)]! : form.roads[0]!;
      last = road;
      const spawn = VALLEY.waveStart[wave]! + n * step + draw(Math.max(1, Math.floor(step / 3)));
      const lead = out.length;
      form.kinds.forEach((kind, k) => {
        out.push({
          wave,
          kind,
          road: form.split && k > 0 ? ROAD_HILL : road,
          spawn,
          d0: -k * VALLEY.gap * FP,
          lead: k === 0 ? -1 : lead + k - 1,
          first: VALLEY_KINDS.shot[kind]! > 0 ? set.first + draw(set.spread + 1) : 0,
        });
      });
    });
  });
  if (plans.size > 64) plans.clear();
  plans.set(key, out);
  return out;
}
const plans = new Map<string, readonly ValleyPlanTank[]>();

/** A level's whole armour, and how many tanks it sends. */
export function valleyArmour(level: BastionLadderLevel, rev: number = BASTION_REV_VALLEY): number {
  return valleySet(level, rev).waves.reduce((a, w) => a + w.reduce((b, form) => b + form.kinds.reduce((c, k) => c + valleyArmourOf(k, rev), 0), 0), 0);
}
export function valleyTankCount(level: BastionLadderLevel, rev: number = BASTION_REV_VALLEY): number {
  return valleySet(level, rev).waves.reduce((a, w) => a + w.reduce((b, form) => b + form.kinds.length, 0), 0);
}

/* ----------------------------------------------------------------- state */

export interface ValleyTank {
  /** Its place in the plan. */
  i: number;
  kind: number;
  road: number;
  /** Units ×256 along its road, and its own speed. */
  d: number;
  v: number;
  hp: number;
  /** 1 while its tracks run and while its cannon works. */
  tracks: number;
  gun: number;
  /** The tick of its next shot. */
  fireAt: number;
  /** Ticks held up by a stopped tank. */
  wait: number;
  /** 0 on its way, 1 backing up to the junction, 2 off the road round a wreck. */
  way: number;
  /** Units aside (passing). */
  off: number;
  /** 1 once it has taken another way (display). */
  turned: number;
  flash: number;
  /** bastionRev 9: drawn (and hit) at the larger size. */
  large?: 1;
}
export interface ValleyShell {
  x: number;
  y: number;
  from: number;
  at: number;
}
/** A landing or a shot at the wall (display, the last second's). */
export interface ValleyMark {
  x: number;
  y: number;
  t: number;
  /** 0 miss, 1 hull hit, 2 tracks cut, 3 turret out, 4 destroyed, 5 a cannon fired on the wall, 6 a breach, 7 through an open part (bastionRev 9). */
  r: number;
  kind: number;
}

export interface ValleyState {
  tick: number;
  seed: number;
  rev: number;
  lvl: BastionLadderLevel;
  acted: number;
  aimX: number;
  aimY: number;
  aiming: number;
  mag: number;
  cool: number;
  /** The reload's start tick (−1: none), its end, its tap (0 none, 1 in the green zone, 2 missed) and its zone. */
  reloadAt: number;
  reloadEnd: number;
  reloadTap: number;
  zone: number;
  reloads: number;
  fast: number;
  shots: number;
  hits: number;
  /** Shots tried with no shell ready (display). */
  dry: number;
  health: number;
  /** The tick the base was last hurt (0: never). */
  hurtAt: number;
  destroyedHp: number;
  kills: number;
  breached: number;
  /** Tracks cut and turrets knocked out. */
  cut: number;
  silenced: number;
  /** Tanks that took another way. */
  diverted: number;
  /** The tanks (their places in the plan) that reached the wall. */
  through: number[];
  nextSpawn: number;
  tanks: ValleyTank[];
  shells: ValleyShell[];
  marks: ValleyMark[];
  /** 0 running, 1 the clock (all five waves survived), 2 the base fell, 3 every tank destroyed or gone. */
  ended: number;
  endedTick: number;
  /** bastionRev 9: a shot asked for before the gun was ready, its tick and point. */
  early?: { t: number; x: number; y: number } | null;
}

export function isValley(state: unknown): state is ValleyState {
  const rev = (state as { rev?: unknown } | null)?.rev;
  return rev === BASTION_REV_VALLEY || rev === BASTION_REV_PARTS || rev === BASTION_REV_ARMOUR;
}

export function valleyInit(seed: number, level?: unknown, rev: number = BASTION_REV_VALLEY): ValleyState {
  return {
    tick: 0,
    seed: seed | 0,
    rev,
    lvl: bastionLadderLevelOf(level),
    acted: 0,
    aimX: VP_X,
    aimY: 400,
    aiming: 0,
    mag: BT2_MAG,
    cool: 0,
    reloadAt: -1,
    reloadEnd: 0,
    reloadTap: 0,
    zone: 0,
    reloads: 0,
    fast: 0,
    shots: 0,
    hits: 0,
    dry: 0,
    health: VALLEY.health,
    hurtAt: 0,
    destroyedHp: 0,
    kills: 0,
    breached: 0,
    cut: 0,
    silenced: 0,
    diverted: 0,
    through: [],
    nextSpawn: 0,
    tanks: [],
    shells: [],
    marks: [],
    ended: 0,
    endedTick: 0,
  };
}

/** The wave on screen (0-based). */
export function valleyWave(state: Pick<ValleyState, "tick">): number {
  let w = 0;
  VALLEY.waveStart.forEach((at, i) => {
    if (state.tick >= at) w = i;
  });
  return w;
}
/** The reload needle (per mille of its sweep), or −1. */
export function valleyNeedle(state: Pick<ValleyState, "tick" | "reloadAt">): number {
  return state.reloadAt < 0 ? -1 : clampInt(Math.floor(((state.tick - state.reloadAt) * 1000) / BT2_RELOAD_TICKS), 0, 1000);
}
/** How charged a tank's cannon is, 0 … 256 (0: not charging or no cannon). */
export function valleyCharge(state: Pick<ValleyState, "tick" | "lvl" | "rev">, t: Pick<ValleyTank, "gun" | "fireAt">): number {
  if (!t.gun) return 0;
  const full = valleySet(state.lvl, state.rev).charge;
  return clampInt(Math.floor(((full - (t.fireAt - state.tick)) * 256) / full), 0, 256);
}
/** A tank's three areas now. */
export function valleyTankRects(t: Pick<ValleyTank, "kind" | "road" | "d" | "off" | "large">): ValleyRects {
  return valleyRects(t.kind, t.road, t.d, t.off, t.large === 1);
}

const inside = (r: ValleyRect, x: number, y: number) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];

/** What a shell landing at a point would strike: the front-most tank there and its part. */
export function valleyStruck(state: Pick<ValleyState, "tanks">, x: number, y: number): { tank: ValleyTank; part: "tracks" | "hull" | "turret" } | null {
  let best: { tank: ValleyTank; part: "tracks" | "hull" | "turret" } | null = null;
  let bestZ = 0;
  for (const tank of state.tanks) {
    const r = valleyTankRects(tank);
    // The nearest to the wall is drawn in front; at one depth the earlier in the plan.
    if (best && (r.z > bestZ || (r.z === bestZ && tank.i > best.tank.i))) continue;
    const part = inside(r.turret, x, y) ? "turret" : inside(r.hull, x, y) ? "hull" : inside(r.tracks, x, y) ? "tracks" : null;
    if (part) [best, bestZ] = [{ tank, part }, r.z];
  }
  return best;
}

/** bastionRev 9: is this part knocked out (a scout's turret never held a cannon)? */
export function valleyOpen(t: Pick<ValleyTank, "tracks" | "gun" | "kind">, part: "tracks" | "hull" | "turret"): boolean {
  return part === "tracks" ? t.tracks === 0 : part === "turret" && t.gun === 0 && VALLEY_KINDS.shot[t.kind]! > 0;
}

function land(s: ValleyState, shell: ValleyShell): void {
  const on = valleyStruck(s, shell.x, shell.y);
  const mark = (r: number, kind: number) => s.marks.push({ x: shell.x, y: shell.y, t: s.tick, r, kind });
  if (!on) return void mark(0, -1);
  const t = on.tank;
  t.flash = 8;
  s.hits += 1;
  if (on.part === "tracks" && t.tracks) {
    t.tracks = 0;
    s.cut += 1;
    return void mark(2, t.kind);
  }
  if (on.part === "turret" && t.gun) {
    t.gun = 0;
    s.silenced += 1;
    return void mark(3, t.kind);
  }
  // The hull, or a part already broken (a scout's turret has no cannon): armour, never more than is left.
  // (bastionRev 9: a part knocked out is open, and a shell through it takes double.)
  const open = s.rev >= BASTION_REV_PARTS && valleyOpen(t, on.part);
  const took = Math.min(open ? valleyOpenTakes(s.rev) : VALLEY.hullDamage, t.hp);
  t.hp -= took;
  s.destroyedHp += took;
  if (t.hp > 0) return void mark(open ? 7 : 1, t.kind);
  s.kills += 1;
  s.tanks = s.tanks.filter((x) => x !== t);
  mark(4, t.kind);
}

/** Do two tanks share the road where the rear one is? (The bridge and hillside roads are one up to the junction.) */
function sameRoad(rear: ValleyTank, front: ValleyTank): boolean {
  if (rear.road === front.road) return true;
  return rear.road <= ROAD_HILL && front.road <= ROAD_HILL && front.d <= VALLEY_JUNCTION_AT * FP;
}

function drive(s: ValleyState): void {
  const plan = valleyPlan(s.seed, s.lvl, s.rev);
  const gap = VALLEY.gap * FP;
  // Front first, so each tank sees where the one ahead now is.
  const order = s.tanks.slice().sort((a, b) => b.d - a.d || a.i - b.i);
  const byPlan = new Map(order.map((t) => [t.i, t]));
  const junction = VALLEY_JUNCTION_AT * FP;
  const bridgeEnd = VALLEY_BRIDGE_AT[1] * FP;
  order.forEach((t, n) => {
    if (t.flash > 0) t.flash -= 1;
    if (!t.tracks) return;
    if (t.way === 1) {
      t.d -= t.v;
      if (t.d <= junction) {
        t.d = junction;
        t.road = ROAD_HILL;
        t.way = 0;
      }
      return;
    }
    const leader = byPlan.get(plan[t.i]!.lead);
    // Behind its leader a tank keeps the leader's pace.
    const v = leader && leader.tracks && leader.way === 0 && sameRoad(t, leader) && leader.d > t.d && leader.d - t.d < 2 * gap ? Math.min(t.v, leader.v) : t.v;
    let to = t.d + v;
    let held: ValleyTank | null = null;
    for (let k = n - 1; k >= 0; k--) {
      const a = order[k]!;
      if (a.way === 1 || !sameRoad(t, a) || a.d < t.d) continue;
      // Off the road, round what has stopped.
      if (t.way === 2 && (!a.tracks || a.wait > 0)) continue;
      if (to > a.d - gap) {
        to = Math.max(t.d, a.d - gap);
        if (!a.tracks || a.wait > 0) held = a;
      }
      break;
    }
    t.d = to;
    if (t.way === 2) {
      const beside = order.some((a) => a !== t && !a.tracks && sameRoad(a.d < t.d ? a : t, a.d < t.d ? t : a) && Math.abs(a.d - t.d) < gap + (gap >> 1));
      t.off = beside ? Math.min(VALLEY.passOff, t.off + VALLEY.passStep) : Math.max(0, t.off - VALLEY.passStep);
      if (!beside && t.off === 0) t.way = 0;
      return;
    }
    if (!held) {
      t.wait = 0;
      return;
    }
    t.wait += 1;
    if (t.wait < VALLEY.divert) return;
    // Another way: the whole held-up column turns at once.
    const viaHill = t.road === ROAD_BRIDGE && t.d < bridgeEnd && held.d >= junction && !order.slice(0, n).some((a) => !a.tracks && a.d <= junction && a.d > t.d && sameRoad(t, a));
    for (const c of order) {
      if (c !== t && (c.wait === 0 || !c.tracks || c.d > t.d || !sameRoad(c, t) || c.road !== t.road)) continue;
      c.wait = 0;
      c.turned = 1;
      s.diverted += 1;
      if (!viaHill) c.way = 2;
      else if (c.d <= junction) c.road = ROAD_HILL;
      else c.way = 1;
    }
  });
}

export function valleyStep(prev: ValleyState, input: ArcadeInputEvent | null): ValleyState {
  if (prev.ended !== 0) return prev;
  const tick = prev.tick + 1;
  const s: ValleyState = { ...prev, tick, tanks: prev.tanks.map((t) => ({ ...t })), shells: prev.shells.slice(), marks: prev.marks.filter((m) => tick - m.t < 60) };
  const set = valleySet(s.lvl, s.rev);
  if (s.cool > 0) s.cool -= 1;
  if (s.reloadAt >= 0 && tick >= s.reloadEnd) {
    s.reloadAt = -1;
    s.mag = BT2_MAG;
  }
  if (input) gun(s, input, set);
  if (s.early) {
    // An early shot goes the moment the gun is ready.
    if (tick - s.early.t > VALLEY_PARTS.early) s.early = null;
    else if (s.mag > 0 && s.cool === 0 && s.reloadAt < 0) {
      const { x, y } = s.early;
      s.early = null;
      shoot(s, x, y);
    }
  }

  const plan = valleyPlan(s.seed, s.lvl, s.rev);
  while (s.nextSpawn < plan.length && plan[s.nextSpawn]!.spawn <= tick) {
    const p = plan[s.nextSpawn]!;
    const v = Math.floor((VALLEY_KINDS.speed[p.kind]! * set.pace) / 100);
    s.tanks.push({ i: s.nextSpawn, kind: p.kind, road: p.road, d: p.d0, v, hp: valleyArmourOf(p.kind, s.rev), tracks: 1, gun: p.first > 0 ? 1 : 0, fireAt: p.first > 0 ? tick + p.first : 0, wait: 0, way: 0, off: 0, turned: 0, flash: 0, ...(s.rev >= BASTION_REV_PARTS ? { large: 1 as const } : {}) });
    s.nextSpawn += 1;
  }
  drive(s);
  landings(s, tick);

  // Then the cannons and the breaches.
  const kept: ValleyTank[] = [];
  for (const t of s.tanks) {
    if (t.gun && tick >= t.fireAt) {
      const r = valleyTankRects(t);
      s.health -= valleyShotCost(t.kind, s.rev);
      s.hurtAt = tick;
      s.marks.push({ x: r.cx, y: r.turret[1], t: tick, r: 5, kind: t.kind });
      t.fireAt = tick + set.refire;
    }
    if (t.d >= VALLEY_LENGTH[t.road]! * FP) {
      s.health -= valleyBreachCost(t.kind, s.rev);
      s.hurtAt = tick;
      s.breached += 1;
      s.through = [...s.through, t.i];
      s.marks.push({ x: valleyTankRects(t).cx, y: VALLEY_WALL_Y, t: tick, r: 6, kind: t.kind });
    } else kept.push(t);
  }
  s.tanks = kept;
  if (s.health < 0) s.health = 0;

  if (s.health === 0) s.ended = 2;
  else if (tick >= BT2_RUN_TICKS) {
    // Shells in the air still land, on tanks that drive on; the base is safe.
    for (let k = tick + 1; s.shells.length; k++) {
      drive(s);
      landings(s, k);
    }
    s.ended = 1;
  } else if (s.nextSpawn >= plan.length && s.tanks.length === 0) s.ended = 3;
  if (s.ended) s.endedTick = tick;
  return s;
}

function landings(s: ValleyState, tick: number): void {
  if (!s.shells.some((sh) => sh.at <= tick)) return;
  const due = s.shells.filter((sh) => sh.at <= tick);
  s.shells = s.shells.filter((sh) => sh.at > tick);
  for (const sh of due) land(s, sh);
}

function startReload(s: ValleyState): void {
  s.reloadAt = s.tick;
  s.reloadEnd = s.tick + BT2_RELOAD_TICKS;
  s.reloadTap = 0;
  s.zone = bastionZoneStart(s.seed, s.reloads);
  s.reloads += 1;
}

function shoot(s: ValleyState, x: number, y: number): void {
  s.shells.push({ x, y, from: s.tick, at: s.tick + valleyFlight(y) });
  s.mag -= 1;
  s.cool = BT2_FIRE_COOL;
  s.shots += 1;
  if (s.mag === 0) startReload(s);
}

function gun(s: ValleyState, input: ArcadeInputEvent, set: ValleyLevel): void {
  s.acted += 1;
  if (input.k === BT2_INPUT_AIM || input.k === BT2_INPUT_FIRE) {
    s.aimX = clampInt(input.a, 0, VALLEY_W);
    s.aimY = clampInt(input.b, 0, VALLEY_H);
    s.aiming = input.k === BT2_INPUT_AIM ? clampInt(input.c, 0, 1) : 0;
  }
  if (input.k === BT2_INPUT_FIRE) {
    if (s.mag > 0 && s.cool === 0 && s.reloadAt < 0) {
      shoot(s, s.aimX, s.aimY);
    } else if (s.rev >= BASTION_REV_PARTS) s.early = { t: s.tick, x: s.aimX, y: s.aimY };
    else s.dry += 1;
  } else if (input.k === BT2_INPUT_RELOAD) {
    if (s.reloadAt < 0 && s.mag < BT2_MAG) startReload(s);
  } else if (input.k === BT2_INPUT_TAP && s.reloadAt >= 0 && s.reloadTap === 0) {
    const needle = valleyNeedle(s);
    if (needle >= s.zone && needle <= s.zone + set.zoneW) {
      s.reloadTap = 1;
      s.fast += 1;
      s.reloadEnd = Math.max(s.tick + 1, s.reloadAt + BT2_FAST_TICKS);
    } else s.reloadTap = 2;
  }
}

/* --------------------------------------------------------------- scoring */

export const VALLEY_ARMOUR_MAX = 150;
export const VALLEY_BASE_MAX = 50;
function specV8(level: BastionLadderLevel): StdSpec {
  return {
    field: "bastionRev",
    rev: BASTION_REV_VALLEY,
    parts: [
      { key: "core", label: "Armour", max: VALLEY_ARMOUR_MAX, of: valleyArmour(level), how: "a share for every point of tank armour destroyed" },
      { key: "base", label: "Base health", max: VALLEY_BASE_MAX, of: VALLEY.health, item: "health", how: "the share of the base’s health left, only if it stands through all five waves" },
    ],
  };
}
export const BASTION_STD_SPEC_V8: Readonly<Record<BastionLadderLevel, StdSpec>> = { easy: specV8("easy"), normal: specV8("normal"), hard: specV8("hard"), expert: specV8("expert") };

/** bastionRev 9: the same parts under its own stamp. */
export const BASTION_STD_SPEC_V9: Readonly<Record<BastionLadderLevel, StdSpec>> = {
  easy: { ...BASTION_STD_SPEC_V8.easy, rev: BASTION_REV_PARTS },
  normal: { ...BASTION_STD_SPEC_V8.normal, rev: BASTION_REV_PARTS },
  hard: { ...BASTION_STD_SPEC_V8.hard, rev: BASTION_REV_PARTS },
  expert: { ...BASTION_STD_SPEC_V8.expert, rev: BASTION_REV_PARTS },
};
/** bastionRev 10: the same parts over its own armour. */
const specV10 = (level: BastionLadderLevel): StdSpec => ({ ...BASTION_STD_SPEC_V8[level], rev: BASTION_REV_ARMOUR, parts: BASTION_STD_SPEC_V8[level].parts.map((p) => (p.key === "core" ? { ...p, of: valleyArmour(level, BASTION_REV_ARMOUR) } : p)) });
export const BASTION_STD_SPEC_V10: Readonly<Record<BastionLadderLevel, StdSpec>> = { easy: specV10("easy"), normal: specV10("normal"), hard: specV10("hard"), expert: specV10("expert") };
const partsSpec = (state: Pick<ValleyState, "rev" | "lvl">): StdSpec => (state.rev >= BASTION_REV_ARMOUR ? BASTION_STD_SPEC_V10 : BASTION_STD_SPEC_V8)[state.lvl];

export function valleySurvived(state: Pick<ValleyState, "ended">): boolean {
  return state.ended === 1 || state.ended === 3;
}
export function valleyParts(state: ValleyState): StdPart[] {
  const spec = partsSpec(state);
  const all = valleyArmour(state.lvl, state.rev);
  return [
    stdPart(spec, "core", stdLine(VALLEY_ARMOUR_MAX, state.destroyedHp, all), `${state.destroyedHp} of ${all} armour · ${state.kills} of ${valleyTankCount(state.lvl, state.rev)} tanks`),
    stdPart(spec, "base", valleySurvived(state) ? stdLine(VALLEY_BASE_MAX, state.health, VALLEY.health) : 0, state.ended === 2 ? "the base fell" : `${state.health} of ${VALLEY.health} health`),
  ];
}
export function valleyScore(state: ValleyState): number {
  return stdScore(valleyParts(state), state.acted > 0);
}
/** Every stamp's spec and parts: bastionRev 8's here, the older ones' from bastionTank.ts. */
export function bastionSpecFor(rev?: number | null, level?: unknown): StdSpec {
  return (rev ?? 0) >= BASTION_REV_VALLEY ? ((rev ?? 0) >= BASTION_REV_ARMOUR ? BASTION_STD_SPEC_V10 : (rev ?? 0) >= BASTION_REV_PARTS ? BASTION_STD_SPEC_V9 : BASTION_STD_SPEC_V8)[bastionLadderLevelOf(level)] : bastionStdSpecFor(rev, level);
}
export function bastionParts(state: ValleyState | BastionTankState): StdPart[] | null {
  return isValley(state) ? valleyParts(state) : bastionStdParts(state);
}
export function valleyBandParts(state: ValleyState): BandParts {
  const parts = valleyParts(state);
  return stdBandParts(partsSpec(state), { core: parts[0]!.points, features: { base: parts[1]!.points }, penalty: 0 }, state.destroyedHp, `${state.kills} tanks · ${state.destroyedHp} armour`, state.ended !== 2);
}

/* ------------------------------------------------------------ checkpoint */

export const VALLEY_CHECKPOINT_INTERVAL = 300;
export const VALLEY_CHECKPOINT_KEYS = ["tick", "mag", "reloadAt", "health", "destroyedHp", "fast", "tanks", "shells", "acted", "checksum"] as const;
export type ValleyCheckpoint = Record<(typeof VALLEY_CHECKPOINT_KEYS)[number], number>;
export function valleyCheckpoint(s: ValleyState): ValleyCheckpoint {
  const snap = { tick: s.tick, mag: s.mag, reloadAt: s.reloadAt, health: s.health, destroyedHp: s.destroyedHp, fast: s.fast, tanks: s.tanks.length, shells: s.shells.length, acted: s.acted };
  let checksum = 0x811c9dc5;
  const more = [
    s.rev,
    ["easy", "normal", "hard", "expert"].indexOf(s.lvl),
    s.aimX,
    s.aimY,
    s.cool,
    s.reloadEnd,
    s.reloadTap,
    s.shots,
    s.cut,
    s.silenced,
    s.breached,
    s.diverted,
    s.nextSpawn,
    ...s.tanks.flatMap((t) => [t.i, t.road, t.d, t.hp, t.tracks, t.gun, t.fireAt, t.wait, t.way, t.off]),
    ...s.shells.flatMap((x) => [x.x, x.y, x.at]),
  ];
  for (const value of [...Object.values(snap), ...more]) {
    checksum ^= value | 0;
    checksum = Math.imul(checksum, 0x01000193) >>> 0;
  }
  return { ...snap, checksum };
}

/* -------------------------------------------------------------- the game */

/** A plain fallback picture: the three areas of every tank (the play screen draws bastionValley.renderer.ts). */
function drawPlain(ctx: CanvasRenderingContext2D, state: ValleyState, size: CanvasSize): void {
  ctx.fillStyle = "#1b2a1f";
  ctx.fillRect(0, 0, size.width, size.height);
  for (const t of state.tanks.slice().sort((a, b) => valleyTankRects(b).z - valleyTankRects(a).z)) {
    const r = valleyTankRects(t);
    for (const [rect, colour] of [[r.tracks, "#333"], [r.hull, "#777"], [r.turret, "#999"]] as const) {
      ctx.fillStyle = colour;
      ctx.fillRect(rect[0], rect[1], rect[2] - rect[0], rect[3] - rect[1]);
    }
  }
}

const valleyGame = (level: BastionLadderLevel, rev: number = BASTION_REV_VALLEY): ArcadeGame<ValleyState, ArcadeInputEvent | null> => ({
  key: "bastion",
  runTicks: BT2_RUN_TICKS,
  init: (seed: number) => valleyInit(seed, level, rev),
  step: valleyStep,
  isOver: (s) => s.ended !== 0,
  score: valleyScore,
  draw: drawPlain,
  inputRanges: BT2_INPUT_RANGES,
});
/** bastionRev 8's game at each level. */
export const bastionValleyGames: Readonly<Record<BastionLadderLevel, ArcadeGame<ValleyState, ArcadeInputEvent | null>>> = {
  easy: valleyGame("easy"),
  normal: valleyGame("normal"),
  hard: valleyGame("hard"),
  expert: valleyGame("expert"),
};
/** bastionRev 9's, the same way. */
export const bastionPartsGames: typeof bastionValleyGames = {
  easy: valleyGame("easy", BASTION_REV_PARTS),
  normal: valleyGame("normal", BASTION_REV_PARTS),
  hard: valleyGame("hard", BASTION_REV_PARTS),
  expert: valleyGame("expert", BASTION_REV_PARTS),
};
/** bastionRev 10's. */
export const bastionArmourGames: typeof bastionValleyGames = {
  easy: valleyGame("easy", BASTION_REV_ARMOUR),
  normal: valleyGame("normal", BASTION_REV_ARMOUR),
  hard: valleyGame("hard", BASTION_REV_ARMOUR),
  expert: valleyGame("expert", BASTION_REV_ARMOUR),
};
export const bastionValleyGamesOf = (rev?: number | null): typeof bastionValleyGames => ((rev ?? 0) >= BASTION_REV_ARMOUR ? bastionArmourGames : (rev ?? 0) >= BASTION_REV_PARTS ? bastionPartsGames : bastionValleyGames);
export function bastionValleyGameFor(level?: unknown, rev?: number | null): ArcadeGame<ValleyState, ArcadeInputEvent | null> {
  return bastionValleyGamesOf(rev)[bastionLadderLevelOf(level)];
}
