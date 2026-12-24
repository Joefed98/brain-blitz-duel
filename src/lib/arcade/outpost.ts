/**
 * Outpost (Strategy, 19 Dec 2026; docs/arcade-standard/outpost.md; Joe's signed round-4 gallery, #752): hold the outpost
 * through every wave. Build crystal towers on the sockets beside a glowing road, grow each down one of two upgrade paths,
 * tap a tower whose ring is full to fire its special, and call waves early for coins. Born on the arcade scoring
 * standard (`outpostRev` 1).
 *
 * The sim is 2D on the ground, in integer units (OP_U to a metre; x right, y away from the camera), on the map that
 * scripts/outpost-map-build.ts derives from the mockup's layout (outpostMap.data.ts). Orbs walk their path (a flyer's
 * runs straight over the rock) at an integer pace in sixteenths of a unit; every range test is an integer square
 * distance; there is no random hit. The 2D renderer and the 3D view lay the same world out through the mockup's camera
 * (outpostScene.ts) and never write to the sim.
 *
 * One input kind (k1), at most one a tick: `a` the action (1 build, 2 upgrade, 3 special, 4 send early), `b` the socket,
 * `c` the tower (0 Bolt, 1 Frost, 2 Mortar) or the upgrade path (0 or 1). An action the rules refuse changes nothing.
 *
 *  - Bolt 60: one target, quick; special Chain (12 s) hits the 4 nearest (Arc: 6) for 45, strips shields, ignores armour.
 *    Lance pierces armour (9 a hit on an armoured orb, not 4).
 *  - Frost 75: slows every orb in range to 55 % (not a shielded one) and chips 3 each half second; special Freeze (15 s)
 *    holds every orb within 1.4 × range for 2.2 s. Glacier: 1.7 × range and 3.5 s. Shatter: a frozen orb takes double.
 *  - Mortar 90: a shell every 1.5 s, landing 0.5 s later where its target will be, 22 to every ground orb within 0.65 m
 *    (Cluster: 0.95 m), armour or not; special Barrage (18 s) 40 within 1.0 m (Cluster 1.4) of the in-range orb with the
 *    most others round it. It cannot hit a flyer; Skyburst can.
 *  - Upgrades from wave 2 (the costs are dealt with the waves: OpDeal.costs): Arc / Lance 80, Glacier / Shatter 90,
 *    Cluster / Skyburst 100. A path is permanent.
 *  - Waves start on their own (the first 6 s in); Send early calls the next wave now (+20 coins) once the current wave
 *    is all out. An orb that reaches the core costs a heart (four).
 *
 * The deal (each wave's orbs, their order, gaps and paths) comes from the seed and level and is proved at the deal: the
 * oracle (opOracle) holds every wave with every heart, sending every wave it can early, or the waves are drawn again.
 * The oracle's unspent coins at the end are the deal's coin par.
 *
 * Scoring (outpostRev 1, the arcade standard; 200 in all): Waves held 110 on a straight line over the waves whose every
 * orb was destroyed; Outpost intact 40, less 10 a heart lost; Coins 25 (a held outpost only) full with no more unspent
 * than the par, none at OP_COIN_SPAN over it; Sent early 25 on the share of waves 2 to N called early and then held.
 * Specials score nothing by themselves. Any played run scores at least 1; no input scores 0.
 */
import { inputRange, isqrt, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdLine, stdPart, stdScore, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve, type BandParts } from "./scoreBands";
import { hashInts } from "./cards/cards";
import { OP_MAP_DATA } from "./outpostMap.data";
import {
  crossingMapData, dealCrossing, isCrossingKey, opCrossingCooldown, opCrossingParts, opCrossingScore, opOverlap, OP_X, OP_X_KILLS_MAX, OP_X_LEVELS, OP_X_SEND_COINS, OP_X_WEIGHT, opCrossingTally,
  type OpCrossingKey, type OpCrossingWaves,
} from "./outpostCrossing";

export const OUTPOST_REV = 1;
/** outpostRev 2 (22 Dec 2026, outpostCrossing.ts): The Crossing, upgrade paths that always act, scored early waves. */
export const OUTPOST_REV_CROSSING = 2;
export const OUTPOST_REV_DEALT = OUTPOST_REV_CROSSING;
/** Two minutes at most; a held outpost ends the run as soon as the last orb is gone. */
export const OP_RUN_TICKS = 60 * 120;
export const OP_INPUT = 1;
export const OP_U = 1024;
const m = (metres: number) => Math.round(metres * OP_U);

export const OP_BUILD = 1;
export const OP_UPGRADE = 2;
export const OP_SPECIAL = 3;
export const OP_SEND = 4;

export type OpLevel = "easy" | "normal" | "hard" | "expert";
export const OP_LEVELS: readonly OpLevel[] = ["easy", "normal", "hard", "expert"];
export function opLevelOf(level: unknown): OpLevel {
  return level === "easy" || level === "hard" || level === "expert" ? level : "normal";
}

/* ================================ Towers ================================ */

export const OP_BOLT = 0;
export const OP_FROST = 1;
export const OP_MORTAR = 2;
export const OP_TOWER_KEYS = ["bolt", "frost", "mortar"] as const;
export const OP_TOWER_NAMES = ["Bolt", "Frost", "Mortar"] as const;
export const OP_SPECIAL_NAMES = ["Chain", "Freeze", "Barrage"] as const;
/** The two paths each tower can grow down, in tray order. */
export const OP_PATH_KEYS = [["arc", "lance"], ["glacier", "shatter"], ["cluster", "skyburst"]] as const;
export const OP_PATH_NAMES = [["Arc", "Lance"], ["Glacier", "Shatter"], ["Cluster", "Skyburst"]] as const;
export const OP_PATH_WHAT = [["Chain hits 6", "Pierces armour"], ["Longer Freeze", "Frozen take ×2"], ["Wider splash", "Hits flyers"]] as const;

/** Ranges (the mockup's metres), reload ticks and special cooldown ticks, by tower. */
export const OP_RANGE = [m(2.2), m(1.8), m(2.0)] as const;
export const OP_RELOAD = [30, 30, 90] as const;
export const OP_COOLDOWN = [12 * 60, 15 * 60, 18 * 60] as const;

export const OP_BOLT_DMG = 10;
export const OP_BOLT_ARMOUR_DMG = 3;
export const OP_LANCE_ARMOUR_DMG = 7;
export const OP_FROST_DMG = 3;
/** A slowed orb's pace, in hundredths. */
export const OP_FROST_SLOW = 55;
export const OP_MORTAR_DMG = 22;
export const OP_MORTAR_FLIGHT = 30;
export const OP_MORTAR_SPLASH = [m(0.65), m(1.0)] as const;
export const OP_CHAIN_DMG = 60;
export const OP_CHAIN_REACH = 130; // hundredths of the Bolt's range
export const OP_CHAIN_HITS = [4, 6] as const;
export const OP_FREEZE_REACH = [140, 170] as const; // hundredths of the Frost's range: plain or Shatter, Glacier
export const OP_FREEZE_TICKS = [132, 210] as const;
export const OP_BARRAGE_DMG = 40;
export const OP_BARRAGE_R = [m(1.0), m(1.4)] as const;

/* ================================ Orbs ================================ */

export const OP_GRUNT = 0;
export const OP_RUNNER = 1;
export const OP_ARMOURED = 2;
export const OP_FLYER = 3;
export const OP_SHIELDED = 4;
export const OP_ORB_KEYS = ["g", "r", "a", "f", "s"] as const;
export const OP_ORB_NAMES = ["Grunt", "Runner", "Armoured", "Flyer", "Shielded"] as const;
/** Pace (sixteenths of a unit a tick), health, shield, coins. */
export const OP_ORB_PACE = [140, 224, 112, 128, 144] as const;
export const OP_ORB_HP = [40, 28, 70, 36, 40] as const;
export const OP_ORB_SHIELD = [0, 0, 0, 0, 30] as const;
export const OP_ORB_COINS = [5, 5, 10, 8, 10] as const;
/**
 * Orbs keep this far apart (units, 0.8 m centre to centre, the mockup's spacing). In each lane (one path; a fork's
 * shared stem; a join's shared tail into the core) an orb stops a gap behind the orb ahead, along the road and straight
 * across any bend in the road ahead; a waiting orb leaves its gate only when the gate is clear; a slowed or frozen orb
 * holds the column behind it; no orb passes another. So a pack never overlaps or heaps up (laneCap).
 */
export const OP_ORB_GAP = m(0.8);

/* ================================ Levels ================================ */

export interface OpLevelRules {
  waves: number;
  /** The waves' mix (the mockup's table): per wave, [orb type, count] pairs. */
  mix: readonly (readonly (readonly [number, number])[])[];
  /** Ticks from one wave's start to the next (unless called early), the gap between orbs, and the pace (hundredths). */
  gap: number;
  spacing: number;
  pace: number;
  coins: number;
  /** Orb health (hundredths of OP_ORB_HP) at wave 1, and the rise each later wave (hundredths). */
  hp: number;
  ramp: number;
}

const W = (s: string): (readonly [number, number])[] =>
  s.split(" ").map((q) => [OP_ORB_KEYS.indexOf(q[0] as "g"), Number(q.slice(1))] as const);
export const OP_LEVEL_RULES: Readonly<Record<OpLevel, OpLevelRules>> = {
  easy: { waves: 6, mix: ["g5", "g4 r2", "g6 r3", "r6 g4", "g8 r4", "g10 r5"].map(W), gap: 720, spacing: 40, pace: 100, coins: 150, hp: 100, ramp: 30 },
  normal: { waves: 8, mix: ["g5", "g4 a2", "r5 a2", "a4 g6", "r6 a3", "g8 a4", "a5 r6", "a6 g8"].map(W), gap: 660, spacing: 38, pace: 180, coins: 150, hp: 100, ramp: 30 },
  hard: { waves: 10, mix: ["g6", "g4 f3", "a3 f4", "r6 f5", "a5 g6", "f6 r6", "a6 f5", "r8 f6", "a7 g8", "f8 a6"].map(W), gap: 600, spacing: 36, pace: 180, coins: 170, hp: 100, ramp: 15 },
  expert: {
    waves: 12,
    mix: ["g6 r2", "s2 f4", "s4 a3", "f6 r5", "s5 a4", "r8 f6", "s6 a5", "f8 s5", "a7 r8", "s8 f6", "a8 s6", "f10 s8"].map(W),
    gap: 540, spacing: 34, pace: 160, coins: 190, hp: 100, ramp: 20,
  },
};
/** The first wave starts on its own this far in (the build lead); Send early's coins. */
export const OP_LEAD_TICKS = 360;
export const OP_SEND_COINS = 20;
export const OP_HEARTS = 4;
/** Upgrades open once this wave has started. */
export const OP_UPGRADE_WAVE = 2;
/** The build and upgrade costs (outpostRev 1 deals these with the waves; every deal so far carries these). */
export const OP_COSTS = { tower: [60, 75, 90], path: [80, 90, 100] } as const;

/* ================================ The map ================================ */

export interface OpPath {
  pts: readonly (readonly [number, number])[];
  /** Cumulative length at each point (units), and the whole length. */
  cum: readonly number[];
  len: number;
  flown: boolean;
  gate: number;
}
/** A map: outpostRev 1's by level, or The Crossing with one of its socket sets. */
export type OpMapKey = OpLevel | OpCrossingKey;
export interface OpMap {
  level: OpMapKey;
  paths: readonly OpPath[];
  pads: readonly (readonly [number, number])[];
  gates: readonly (readonly [number, number])[];
  core: readonly [number, number];
}

const maps = new Map<OpMapKey, OpMap>();
export function opMap(level: OpMapKey): OpMap {
  let mp = maps.get(level);
  if (mp) return mp;
  const d = isCrossingKey(level) ? crossingMapData(level) : OP_MAP_DATA[level];
  const paths: OpPath[] = d.paths.map((pts, i) => {
    const cum = [0];
    for (let k = 1; k < pts.length; k++) {
      const dx = pts[k]![0] - pts[k - 1]![0];
      const dy = pts[k]![1] - pts[k - 1]![1];
      cum.push(cum[k - 1]! + isqrt(dx * dx + dy * dy));
    }
    return { pts, cum, len: cum[cum.length - 1]!, flown: d.flown.includes(i), gate: d.pathGate[i]! };
  });
  mp = { level, paths, pads: d.pads, gates: d.gates, core: d.core };
  maps.set(level, mp);
  return mp;
}

/** The point `dist` units along a path (integer). */
export function opPathAt(p: OpPath, dist: number): [number, number] {
  const d = Math.max(0, Math.min(p.len, dist));
  let lo = 0;
  let hi = p.cum.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (p.cum[mid]! <= d) lo = mid;
    else hi = mid;
  }
  const seg = p.cum[hi]! - p.cum[lo]!;
  const a = p.pts[lo]!;
  const b = p.pts[hi]!;
  if (seg <= 0) return [a[0], a[1]];
  const k = d - p.cum[lo]!;
  return [a[0] + Math.trunc(((b[0] - a[0]) * k) / seg), a[1] + Math.trunc(((b[1] - a[1]) * k) / seg)];
}

/* ================================ The deal ================================ */

export interface OpOrbDeal {
  ty: number;
  wave: number;
  path: number;
  /** Ticks after its wave's start that it leaves the gate. */
  at: number;
  hp: number;
  shield: number;
}
export interface OpDeal {
  level: OpLevel;
  rules: OpLevelRules;
  orbs: readonly OpOrbDeal[];
  /** Per wave: [orb type, count] as the wave strip shows it, and the tick after the start its last orb leaves. */
  strip: readonly (readonly (readonly [number, number])[])[];
  waveSpan: readonly number[];
  costs: typeof OP_COSTS;
  /** The oracle's winning log, its plan's name, its unspent coins (the coin par) and the paths it took. */
  proof: readonly ArcadeInputEvent[];
  plan: string;
  par: number;
  paths: readonly string[];
  draws: number;
  /** outpostRev 2 only: The Crossing's map key, themes and weights. */
  x?: OpCrossingWaves;
}
/** The map a deal is played on. */
export const opMapOf = (deal: Pick<OpDeal, "level" | "x">): OpMap => opMap(deal.x?.mapKey ?? deal.level);

function dealWaves(level: OpLevel, draw: (n: number) => number): Pick<OpDeal, "orbs" | "strip" | "waveSpan"> {
  const R = OP_LEVEL_RULES[level];
  const mp = opMap(level);
  const ground = mp.paths.map((p, i) => (p.flown ? -1 : i)).filter((i) => i >= 0);
  const flown = mp.paths.map((p, i) => (p.flown ? i : -1)).filter((i) => i >= 0);
  const orbs: OpOrbDeal[] = [];
  const strip: (readonly [number, number])[][] = [];
  const waveSpan: number[] = [];
  for (let w = 0; w < R.waves; w++) {
    // the mix, one count nudged by one either way from wave 2 on (never below one), then shuffled
    const mix = R.mix[w]!.map(([ty, n]) => [ty, n] as [number, number]);
    if (w > 0) {
      const which = draw(mix.length);
      const nudge = draw(3) - 1;
      mix[which]![1] = Math.max(1, mix[which]![1] + nudge);
    }
    strip.push(mix.map(([ty, n]) => [ty, n] as const));
    const list: number[] = [];
    for (const [ty, n] of mix) for (let i = 0; i < n; i++) list.push(ty);
    for (let i = list.length - 1; i > 0; i--) {
      const j = draw(i + 1);
      [list[i], list[j]] = [list[j]!, list[i]!];
    }
    let at = 0;
    const ramp = R.hp + R.ramp * w;
    list.forEach((ty, i) => {
      if (i > 0) at += R.spacing - 6 + draw(13);
      let path: number;
      if (ty === OP_FLYER && flown.length) path = flown[draw(flown.length)]!;
      else if (ground.length === 1) path = ground[0]!;
      else if (ground.length === 2) path = ground[draw(2)]!;
      else {
        // Expert: gate 0's orbs take the fork's short cut one time in three
        const g = draw(2);
        path = g === 1 ? ground[1]! : draw(3) === 0 ? ground[2]! : ground[0]!;
      }
      orbs.push({ ty, wave: w, path, at, hp: Math.trunc((OP_ORB_HP[ty]! * ramp) / 100), shield: Math.trunc((OP_ORB_SHIELD[ty]! * ramp) / 100) });
    });
    waveSpan.push(at);
  }
  return { orbs, strip, waveSpan };
}

/** A deal's waves before any proof (the `draw`th drawing for the seed; checks measure plans on it). */
export function opUnprovedDeal(seed: number, level: OpLevel, draws = 1): OpDeal {
  let rng = hashInts([seed >>> 0, 0x4f757470, OP_LEVELS.indexOf(level)]) | 0;
  const draw = (n: number) => {
    const r = rngBelow(rng, n);
    rng = r.state;
    return r.value;
  };
  let waves = dealWaves(level, draw);
  for (let k = 1; k < draws; k++) waves = dealWaves(level, draw);
  return { level, rules: OP_LEVEL_RULES[level], ...waves, costs: OP_COSTS, proof: [], plan: "", par: 0, paths: [], draws };
}

const dealCache = new Map<string, OpDeal>();

/** The deal for a seed and level: waves drawn from the seed, proved by the oracle (drawn again until they are). */
export function opDeal(seed: number, level: OpLevel): OpDeal {
  const key = `${seed >>> 0}:${level}`;
  const hit = dealCache.get(key);
  if (hit) return hit;
  let rng = hashInts([seed >>> 0, 0x4f757470, OP_LEVELS.indexOf(level)]) | 0;
  const draw = (n: number) => {
    const r = rngBelow(rng, n);
    rng = r.state;
    return r.value;
  };
  for (let draws = 1; draws <= 24; draws++) {
    const waves = dealWaves(level, draw);
    const base: OpDeal = { level, rules: OP_LEVEL_RULES[level], ...waves, costs: OP_COSTS, proof: [], plan: "", par: 0, paths: [], draws };
    const run = opOracle(base, seed);
    if (run) {
      const deal: OpDeal = { ...base, proof: run.events, plan: run.plan, par: run.coins, paths: run.paths };
      if (dealCache.size > 64) dealCache.clear();
      dealCache.set(key, deal);
      return deal;
    }
  }
  throw new Error("outpost: no provable deal");
}

/** outpostRev 2's deal for a seed and level: The Crossing with one of its socket sets, and its waves. */
export function opCrossingDeal(seed: number, level: OpLevel): OpDeal {
  const key = `2:${seed >>> 0}:${level}`;
  const hit = dealCache.get(key);
  if (hit) return hit;
  let rng = hashInts([seed >>> 0, 0x43726f73, OP_LEVELS.indexOf(level)]) | 0;
  const x = dealCrossing(level, (n) => {
    const r = rngBelow(rng, n);
    rng = r.state;
    return r.value;
  }, OP_ORB_HP, OP_ORB_SHIELD);
  const deal: OpDeal = { level, rules: OP_X_LEVELS[level], orbs: x.orbs, strip: x.strip, waveSpan: x.waveSpan, costs: OP_COSTS, proof: [], plan: "", par: 0, paths: [], draws: 1, x };
  if (dealCache.size > 64) dealCache.clear();
  dealCache.set(key, deal);
  return deal;
}

/* ================================ State ================================ */

export interface OpState {
  tick: number;
  rev: number;
  seed: number;
  lv: number;
  coins: number;
  hearts: number;
  /** Waves started, the tick each started, the next wave's own start tick, and which were called early (bits). */
  wv: number;
  wStart: number[];
  nextAt: number;
  early: number;
  /** Per socket: tower (−1 none), path (−1 none), special cooldown left, reload left, last shot tick, its target. */
  tw: number[];
  br: number[];
  cd: number[];
  rl: number[];
  shot: number[];
  tgt: number[];
  /** The tick each socket was built on and upgraded on (display: the build and upgrade sparkle). */
  built: number[];
  upAt: number[];
  /** Per orb (the deal's order): 0 waiting, 1 out, 2 destroyed, 3 reached the core; distance (sixteenths), health,
   * shield, frozen until (tick), doubled-by-Shatter until (tick), the tick it went. */
  st: number[];
  d: number[];
  hp: number[];
  sh: number[];
  frz: number[];
  fzx: number[];
  gone: number[];
  /** Mortar shells in flight: [land tick, x, y, splash radius, skyburst, socket] each. */
  shells: number[];
  /** The last special fired: [tick, socket, kind, hits, then x, y of each hit (Chain) or the centre (Barrage)]. */
  fx: number[];
  /** Counts for the reveal: specials fired, Chain hits, Freeze holds, upgrades bought, coins spent. */
  specials: number;
  chainHits: number;
  freezeHeld: number;
  upgrades: number;
  spent: number;
  kills: number;
  leaks: number;
  acted: number;
  rejects: number;
  /** 0 running, 1 held (every wave done), 2 fallen (no hearts), 3 the run's limit. */
  ended: number;
  endTick: number;
  std: number;
  /** outpostRev 2 only: the waves called on a real overlap (bits), and Arc's last shots for the drawing: [tick, socket, then up to four orbs or −1] each. */
  over?: number;
  arcs?: number[];
}

export function opLevelAt(s: Pick<OpState, "lv">): OpLevel {
  return OP_LEVELS[s.lv] ?? "normal";
}
export function opDealOf(s: Pick<OpState, "seed" | "lv"> & { rev?: number }): OpDeal {
  return s.rev === OUTPOST_REV_CROSSING ? opCrossingDeal(s.seed, opLevelAt(s)) : opDeal(s.seed, opLevelAt(s));
}
/** The key of the map a state is played on (the drawing's caches go by it). */
export function opMapKeyAt(s: Pick<OpState, "seed" | "lv"> & { rev?: number }): OpMapKey {
  return s.rev === OUTPOST_REV_CROSSING ? opDealOf(s).x!.mapKey : opLevelAt(s);
}

export function initWith(deal: Pick<OpDeal, "orbs" | "rules" | "level" | "x">, seed: number, level: OpLevel): OpState {
  const pads = opMapOf(deal).pads.length;
  const n = deal.orbs.length;
  const fill = (k: number, v: number) => new Array<number>(k).fill(v);
  return {
    tick: 0, rev: deal.x ? OUTPOST_REV_CROSSING : OUTPOST_REV, seed: seed >>> 0, lv: OP_LEVELS.indexOf(level), coins: deal.rules.coins, hearts: OP_HEARTS,
    wv: 0, wStart: [], nextAt: OP_LEAD_TICKS, early: 0,
    tw: fill(pads, -1), br: fill(pads, -1), cd: fill(pads, 0), rl: fill(pads, 0), shot: fill(pads, -999), tgt: fill(pads, -1),
    built: fill(pads, -999), upAt: fill(pads, -999),
    st: fill(n, 0), d: fill(n, 0), hp: deal.orbs.map((o) => o.hp), sh: deal.orbs.map((o) => o.shield), frz: fill(n, 0), fzx: fill(n, 0), gone: fill(n, -1),
    shells: [], fx: [], specials: 0, chainHits: 0, freezeHeld: 0, upgrades: 0, spent: 0, kills: 0, leaks: 0,
    acted: 0, rejects: 0, ended: 0, endTick: 0, std: 1, ...(deal.x ? { over: 0, arcs: [] } : {}),
  };
}

export function opInit(seed: number, level: OpLevel = "normal"): OpState {
  return initWith(opDeal(seed, level), seed, level);
}

/* ================================ Rules ================================ */

/** The orb's ground point (units) now. */
export function opOrbXY(deal: Pick<OpDeal, "orbs" | "level" | "x">, s: Pick<OpState, "d">, i: number): [number, number] {
  const p = opMapOf(deal).paths[deal.orbs[i]!.path]!;
  return opPathAt(p, s.d[i]! >> 4);
}

/** Distance left to the core (units), for targeting: the nearest to the core first. */
function left(deal: Pick<OpDeal, "orbs" | "level" | "x">, s: OpState, i: number): number {
  return opMapOf(deal).paths[deal.orbs[i]!.path]!.len - (s.d[i]! >> 4);
}

/** Whether the next wave can be called now (Send early). */
export function opCanSend(deal: Pick<OpDeal, "rules" | "waveSpan">, s: OpState): boolean {
  if (s.ended || s.wv < 1 || s.wv >= deal.rules.waves) return false;
  return s.tick >= s.wStart[s.wv - 1]! + deal.waveSpan[s.wv - 1]!;
}

/** Whether a socket's tower can take an upgrade now (a path not yet chosen, wave 2 started). */
export function opCanUpgrade(s: OpState, pad: number): boolean {
  return s.tw[pad]! >= 0 && s.br[pad]! < 0 && s.wv >= OP_UPGRADE_WAVE && !s.ended;
}

/** Whether an orb's armour counts: outpostRev 2's Shatter opens what it has frozen. */
const armoured = (deal: OpDeal, s: OpState, i: number): boolean => deal.orbs[i]!.ty === OP_ARMOURED && !(deal.x && s.tick < s.fzx[i]!);

function damage(s: OpState, i: number, amount: number, pierce: boolean): void {
  if (s.st[i] !== 1 || amount <= 0) return;
  let a = amount;
  // Shatter: an orb held by a Shatter Frost's Freeze takes double
  if (s.tick < s.fzx[i]!) a *= 2;
  if (s.sh[i]! > 0 && !pierce) {
    const take = Math.min(s.sh[i]!, a);
    s.sh[i] = s.sh[i]! - take;
    a -= take;
  }
  s.hp[i] = s.hp[i]! - a;
}

/** Whether an orb is held in ice this tick. */
export function opFrozen(s: Pick<OpState, "tick" | "frz">, i: number): boolean {
  return s.tick < s.frz[i]!;
}
const frozen = opFrozen;

function inRange(dx: number, dy: number, r: number): boolean {
  return dx * dx + dy * dy <= r * r;
}

export function stepWith(deal: OpDeal, state: OpState, input: ArcadeInputEvent | null): OpState {
  const mp = opMapOf(deal);
  const X = deal.x ? OP_X : null;
  const s: OpState = {
    ...state, tick: state.tick + 1, wStart: [...state.wStart], tw: [...state.tw], br: [...state.br], cd: [...state.cd], rl: [...state.rl],
    shot: [...state.shot], tgt: [...state.tgt], built: [...state.built], upAt: [...state.upAt], st: [...state.st], d: [...state.d],
    hp: [...state.hp], sh: [...state.sh], frz: [...state.frz], fzx: [...state.fzx], gone: [...state.gone], shells: [...state.shells], fx: state.fx,
  };
  const N = deal.rules.waves;
  const startWave = (early: boolean) => {
    s.wStart.push(s.tick);
    if (early) s.early |= 1 << s.wv;
    s.wv += 1;
    s.nextAt = s.tick + deal.rules.gap;
  };
  const orbXY = (i: number) => opPathAt(mp.paths[deal.orbs[i]!.path]!, s.d[i]! >> 4);

  // ---- the player's action ----
  if (input && input.k === OP_INPUT) {
    s.acted = 1;
    const pad = input.b;
    let ok = false;
    if (input.a === OP_BUILD && pad >= 0 && pad < s.tw.length && s.tw[pad]! < 0 && input.c >= 0 && input.c <= 2) {
      const cost = deal.costs.tower[input.c]!;
      if (s.coins >= cost) {
        s.coins -= cost;
        s.spent += cost;
        s.tw[pad] = input.c;
        s.cd[pad] = (X ? X.cooldown : OP_COOLDOWN)[input.c]!;
        s.rl[pad] = 0;
        s.built[pad] = s.tick;
        ok = true;
      }
    } else if (input.a === OP_UPGRADE && pad >= 0 && pad < s.tw.length && opCanUpgrade(s, pad) && (input.c === 0 || input.c === 1)) {
      const cost = deal.costs.path[s.tw[pad]!]!;
      if (s.coins >= cost) {
        s.coins -= cost;
        s.spent += cost;
        s.br[pad] = input.c;
        s.upAt[pad] = s.tick;
        s.upgrades += 1;
        ok = true;
      }
    } else if (input.a === OP_SPECIAL && pad >= 0 && pad < s.tw.length && s.tw[pad]! >= 0 && s.cd[pad] === 0 && s.wv > 0) {
      fireSpecial(deal, s, pad, orbXY);
      ok = true;
    } else if (input.a === OP_SEND && opCanSend(deal, s)) {
      if (X) {
        if (opOverlap(deal, s)) s.over = (s.over ?? 0) | (1 << s.wv);
        s.coins += OP_X_SEND_COINS;
      } else s.coins += OP_SEND_COINS;
      startWave(true);
      ok = true;
    }
    if (!ok) s.rejects += 1;
  }

  // ---- waves on their own ----
  if (s.wv < N && s.tick >= s.nextAt) startWave(false);

  // ---- orbs leave their gates (when the gate is clear) ----
  // every orb on the road this tick (an orb only joins here; laneCap skips one that has since gone), so the lane rule
  // looks at those alone and not at every orb of every wave
  const road: number[] = [];
  for (let i = 0; i < deal.orbs.length; i++) if (s.st[i] === 1) road.push(i);
  for (let i = 0; i < deal.orbs.length; i++) {
    if (s.st[i] !== 0) continue;
    const o = deal.orbs[i]!;
    if (o.wave < s.wv && s.tick >= s.wStart[o.wave]! + o.at && laneCap(deal, s, mp, road, i, 0) >= 0) {
      s.st[i] = 1;
      road.push(i);
      s.d[i] = 0;
    }
  }

  // ---- towers fire ----
  for (let p = 0; p < s.tw.length; p++) {
    const t = s.tw[p]!;
    if (t < 0) continue;
    if (s.cd[p]! > 0) s.cd[p] = s.cd[p]! - 1;
    if (s.rl[p]! > 0) {
      s.rl[p] = s.rl[p]! - 1;
      continue;
    }
    const [px, py] = mp.pads[p]!;
    const r = OP_RANGE[t]!;
    if (t === OP_FROST) {
      let any = false;
      for (let i = 0; i < deal.orbs.length; i++) {
        if (s.st[i] !== 1) continue;
        const [x, y] = orbXY(i);
        if (!inRange(x - px, y - py, r)) continue;
        damage(s, i, X ? X.frost : OP_FROST_DMG, false);
        any = true;
      }
      if (any) {
        s.rl[p] = OP_RELOAD[t]!;
        s.shot[p] = s.tick;
      }
      continue;
    }
    // Bolt and Mortar: the orb nearest the core in range (a Mortar's ground orbs only, unless Skyburst)
    let best = -1;
    let bestLeft = 0;
    for (let i = 0; i < deal.orbs.length; i++) {
      if (s.st[i] !== 1) continue;
      if (t === OP_MORTAR && deal.orbs[i]!.ty === OP_FLYER && s.br[p] !== 1) continue;
      const [x, y] = orbXY(i);
      if (!inRange(x - px, y - py, r)) continue;
      const l = left(deal, s, i);
      if (best < 0 || l < bestLeft) {
        best = i;
        bestLeft = l;
      }
    }
    if (best < 0) continue;
    s.rl[p] = OP_RELOAD[t]!;
    s.shot[p] = s.tick;
    s.tgt[p] = best;
    if (t === OP_BOLT && X) boltShot(deal, s, p, best, orbXY);
    else if (t === OP_BOLT) {
      const armour = deal.orbs[best]!.ty === OP_ARMOURED;
      damage(s, best, armour ? (s.br[p] === 1 ? OP_LANCE_ARMOUR_DMG : OP_BOLT_ARMOUR_DMG) : OP_BOLT_DMG, false);
    } else {
      // the shell lands where the target will be after its flight, at its pace now
      const o = deal.orbs[best]!;
      const pace = frozen(s, best) ? 0 : paceOf(deal, s, best, mp);
      if (X) {
        // outpostRev 2: one shell, or Cluster's bursts strung along the road round where the target will be
        const to = (s.d[best]! + pace * OP_MORTAR_FLIGHT) >> 4;
        const n = s.br[p] === 0 ? X.bursts : 1;
        for (let k = 0; k < n; k++) {
          const [x, y] = opPathAt(mp.paths[o.path]!, to + (2 * k - (n - 1)) * (X.burstStep >> 1));
          s.shells.push(s.tick + OP_MORTAR_FLIGHT, x, y, X.splash, s.br[p] === 1 ? 1 : 0, p);
        }
        continue;
      }
      const at = opPathAt(mp.paths[o.path]!, (s.d[best]! + pace * OP_MORTAR_FLIGHT) >> 4);
      s.shells.push(s.tick + OP_MORTAR_FLIGHT, at[0], at[1], OP_MORTAR_SPLASH[s.br[p] === 0 ? 1 : 0]!, s.br[p] === 1 ? 1 : 0, p);
    }
  }

  // ---- shells land ----
  if (s.shells.length) {
    const keep: number[] = [];
    for (let k = 0; k < s.shells.length; k += 6) {
      // outpostRev 2: a shell already in the air at the buzzer lands on the last tick
      if (s.shells[k]! > s.tick && !(X && s.tick >= OP_RUN_TICKS)) {
        keep.push(...s.shells.slice(k, k + 6));
        continue;
      }
      const [, sx, sy, sr, sky, from] = s.shells.slice(k, k + 6) as [number, number, number, number, number, number];
      for (let i = 0; i < deal.orbs.length; i++) {
        if (s.st[i] !== 1) continue;
        if (deal.orbs[i]!.ty === OP_FLYER && !sky) continue;
        const [x, y] = orbXY(i);
        if (!inRange(x - sx, y - sy, sr)) continue;
        if (!X) damage(s, i, OP_MORTAR_DMG, true);
        else {
          let hit = s.br[from] === 0 ? X.burst : X.shell;
          if (deal.orbs[i]!.ty === OP_FLYER) hit = Math.trunc((hit * X.skyPct) / 100);
          else if (armoured(deal, s, i)) hit = Math.trunc((hit * X.shellArmourPct) / 100);
          damage(s, i, hit, false);
        }
      }
    }
    s.shells = keep;
  }

  // ---- orbs move, fall, or reach the core ----
  for (let i = 0; i < deal.orbs.length; i++) {
    if (s.st[i] !== 1) continue;
    if (s.hp[i]! <= 0) {
      s.st[i] = 2;
      s.gone[i] = s.tick;
      s.coins += deal.x ? OP_X_LEVELS[deal.level].pay * OP_X_WEIGHT[deal.orbs[i]!.ty]! : OP_ORB_COINS[deal.orbs[i]!.ty]!;
      s.kills += 1;
      continue;
    }
    if (frozen(s, i)) continue;
    // never closer than OP_ORB_GAP to an orb ahead in a lane it shares (laneCap): it stops at the exact gap
    const want = s.d[i]! + paceOf(deal, s, i, mp);
    const dNow = s.d[i]! >> 4;
    const cap = laneCap(deal, s, mp, road, i, dNow);
    const to = Math.max(s.d[i]!, Math.min(want, cap * 16));
    // the step is taken only if, where it lands, no orb ahead in a lane stands within the gap straight across
    if (to > s.d[i]! && laneCap(deal, s, mp, road, i, dNow, to >> 4) >= to >> 4) s.d[i] = to;
    if (s.d[i]! >> 4 >= mp.paths[deal.orbs[i]!.path]!.len) {
      s.st[i] = 3;
      s.gone[i] = s.tick;
      s.leaks += 1;
      s.hearts = Math.max(0, s.hearts - 1);
    }
  }

  // ---- the end ----
  if (s.hearts <= 0) return { ...s, ended: 2, endTick: s.tick };
  if (s.wv >= N && s.st.every((v) => v >= 2)) return { ...s, ended: 1, endTick: s.tick };
  if (s.tick >= OP_RUN_TICKS) return { ...s, ended: 3, endTick: s.tick };
  return s;
}

/** No orb ahead in any lane (units; any path is far shorter). */
const OP_NO_CAP = 1 << 26;

/**
 * Where two paths of one kind run as one lane (units): the length of road they share from their gate (a fork's
 * stem, or the whole path; -1 if they start at different gates) and the length they share into the core (a join's
 * tail; -1 if they end apart). Paths are drawn from shared road pieces, so a shared stretch has identical points.
 */
interface OpLanes {
  pre: number[][];
  suf: number[][];
}
const laneCache = new Map<OpMapKey, OpLanes>();
function opLanes(mp: OpMap): OpLanes {
  let L = laneCache.get(mp.level);
  if (L) return L;
  const n = mp.paths.length;
  const same = (p: readonly number[], q: readonly number[]) => p[0] === q[0] && p[1] === q[1];
  const pre = Array.from({ length: n }, () => Array<number>(n).fill(-1));
  const suf = Array.from({ length: n }, () => Array<number>(n).fill(-1));
  for (let a = 0; a < n; a++)
    for (let b = 0; b < n; b++) {
      const A = mp.paths[a]!;
      const B = mp.paths[b]!;
      if (A.flown !== B.flown) continue;
      if (same(A.pts[0]!, B.pts[0]!)) {
        let k = 0;
        while (k + 1 < A.pts.length && k + 1 < B.pts.length && same(A.pts[k + 1]!, B.pts[k + 1]!)) k++;
        pre[a]![b] = A.cum[k]!;
      }
      const ea = A.pts.length - 1;
      const eb = B.pts.length - 1;
      if (same(A.pts[ea]!, B.pts[eb]!)) {
        let k = 0;
        while (k + 1 <= Math.min(ea, eb) && same(A.pts[ea - k - 1]!, B.pts[eb - k - 1]!)) k++;
        suf[a]![b] = A.len - A.cum[ea - k]!;
      }
    }
  L = { pre, suf };
  laneCache.set(mp.level, L);
  return L;
}

/**
 * Where an orb stands and the eight points over the next two gaps of its road, kept from the last time laneCap asked for
 * the same path and distance (a pure function of the two: opPathAt's own points, only not worked out again for every orb
 * behind, twice a tick). An orb's slot is [x, y] times nine; the eight ahead are filled when first needed.
 */
const LANE_POINTS = 9;
const laneAt: { path: OpPath | null; d: number; ahead: boolean; xy: Int32Array }[] = [];
function lanePoints(i: number, path: OpPath, d: number, ahead: boolean): Int32Array {
  const e = (laneAt[i] ??= { path: null, d: -1, ahead: false, xy: new Int32Array(LANE_POINTS * 2) });
  if (e.path !== path || e.d !== d) {
    const p = opPathAt(path, d);
    e.xy[0] = p[0];
    e.xy[1] = p[1];
    e.path = path;
    e.d = d;
    e.ahead = false;
  }
  if (ahead && !e.ahead) {
    for (let k = 1; k < LANE_POINTS; k++) {
      const p = opPathAt(path, d + ((k * OP_ORB_GAP) >> 2));
      e.xy[k * 2] = p[0];
      e.xy[k * 2 + 1] = p[1];
    }
    e.ahead = true;
  }
  return e.xy;
}

/**
 * The furthest (units) orb `j` may stand along its path if it stood at `dj`: OP_ORB_GAP behind every orb of its kind
 * ahead of it in a lane they share. On one path that is the orb ahead on it. Where paths share their first stretch (a
 * fork's stem), orbs on either keep the gap by distance from the gate while `j` is on the stem, until the orb ahead
 * is a full gap past the split. Where paths share their last stretch into the core (a join), orbs keep it by distance
 * still to go once the orb ahead is within a gap of the join or past it, so whichever reaches the join first goes
 * first and the other waits a gap behind. The orb furthest along a lane is never held by one behind it, so no two
 * orbs can wait on each other.
 */
function laneCap(deal: OpDeal, s: OpState, mp: OpMap, road: readonly number[], j: number, dj: number, at: number = dj): number {
  const pj = deal.orbs[j]!.path;
  const Pj = mp.paths[pj]!;
  const L = opLanes(mp);
  const rj = Pj.len - dj;
  const [xj, yj] = opPathAt(Pj, at);
  let lim = OP_NO_CAP;
  for (const i of road) {
    if (i === j || s.st[i] !== 1) continue;
    const pi = deal.orbs[i]!.path;
    const di = s.d[i]! >> 4;
    let cap = OP_NO_CAP;
    if (pi === pj) {
      if (di > dj || (di === dj && i < j)) cap = di - OP_ORB_GAP;
    } else {
      const pre = L.pre[pj]![pi]!;
      if (pre >= 0 && dj <= pre && (di > dj || (di === dj && i < j)) && di < pre + 2 * OP_ORB_GAP) cap = di - OP_ORB_GAP;
      const suf = L.suf[pj]![pi]!;
      if (suf >= 0) {
        const ri = mp.paths[pi]!.len - di;
        if ((ri < rj || (ri === rj && i < j)) && ri < suf + 2 * OP_ORB_GAP) cap = Math.min(cap, Pj.len - ri - OP_ORB_GAP);
      }
    }
    if (cap === OP_NO_CAP) continue;
    // an orb ahead in the lane: the gap along the road, and straight across any bend in it, where it stands and over
    // the next two gaps of its road (so an orb rounding a sharp corner ahead never swings back within the gap)
    const Pi = mp.paths[pi]!;
    let pts = lanePoints(i, Pi, di, false);
    if (!inRange(pts[0]! - xj, pts[1]! - yj, 3 * OP_ORB_GAP)) {
      lim = Math.min(lim, cap);
      continue;
    }
    pts = lanePoints(i, Pi, di, true);
    for (let k = 0; k < LANE_POINTS; k++) {
      if (inRange(pts[k * 2]! - xj, pts[k * 2 + 1]! - yj, OP_ORB_GAP - 1)) {
        cap = Math.min(cap, at - 1);
        break;
      }
    }
    lim = Math.min(lim, cap);
  }
  return lim;
}

/** An orb's pace this tick (sixteenths): the level's pace, slowed in any Frost's range unless it still has a shield. */
function paceOf(deal: OpDeal, s: OpState, i: number, mp: OpMap): number {
  const o = deal.orbs[i]!;
  let pace = Math.trunc((OP_ORB_PACE[o.ty]! * deal.rules.pace) / 100);
  if (s.sh[i]! > 0) return pace;
  let slow = 100;
  const [x, y] = opPathAt(mp.paths[o.path]!, s.d[i]! >> 4);
  for (let p = 0; p < s.tw.length; p++) {
    if (s.tw[p] !== OP_FROST) continue;
    const [px, py] = mp.pads[p]!;
    if (inRange(x - px, y - py, OP_RANGE[OP_FROST])) {
      if (deal.x) {
        // outpostRev 2: the slowest of the Frosts that reach it (Glacier holds harder)
        slow = Math.min(slow, OP_X.slow[s.br[p] === 0 ? 1 : 0]);
        continue;
      }
      pace = Math.trunc((pace * OP_FROST_SLOW) / 100);
      break;
    }
  }
  return Math.trunc((pace * slow) / 100);
}

/** outpostRev 2's Bolt shot: Lance the same through armour; Arc jumping on to the nearest orbs not yet hit. */
function boltShot(deal: OpDeal, s: OpState, pad: number, target: number, orbXY: (i: number) => [number, number]): void {
  const hit = (i: number, pct: number) => {
    const full = s.br[pad] === 1 ? OP_X.lance : armoured(deal, s, i) ? OP_X.boltArmour : OP_X.bolt;
    damage(s, i, Math.max(1, Math.trunc((full * pct) / 100)), false);
  };
  hit(target, 100);
  if (s.br[pad] !== 0) return;
  const done = [target];
  while (done.length <= OP_X.arcJumps) {
    const [x, y] = orbXY(done[done.length - 1]!);
    let next = -1;
    let near = OP_X.arcReach * OP_X.arcReach + 1;
    for (let i = 0; i < deal.orbs.length; i++) {
      if (s.st[i] !== 1 || done.includes(i)) continue;
      const [a, b] = orbXY(i);
      const d2 = (a - x) * (a - x) + (b - y) * (b - y);
      if (d2 < near) {
        near = d2;
        next = i;
      }
    }
    if (next < 0) break;
    hit(next, OP_X.arcPct);
    done.push(next);
  }
  if (done.length > 1) s.arcs = [...(s.arcs ?? []).slice(-24), s.tick, pad, done[0]!, done[1]!, done[2] ?? -1, done[3] ?? -1];
}

function fireSpecial(deal: OpDeal, s: OpState, pad: number, orbXY: (i: number) => [number, number]): void {
  const mp = opMapOf(deal);
  const X = deal.x ? OP_X : null;
  const t = s.tw[pad]!;
  const [px, py] = mp.pads[pad]!;
  s.cd[pad] = X ? opCrossingCooldown(t, s.br[pad]!) : OP_COOLDOWN[t]!;
  s.specials += 1;
  const fx: number[] = [s.tick, pad, t, 0];
  if (t === OP_BOLT) {
    const reach = Math.trunc((OP_RANGE[OP_BOLT] * OP_CHAIN_REACH) / 100);
    const near: [number, number][] = [];
    for (let i = 0; i < deal.orbs.length; i++) {
      if (s.st[i] !== 1) continue;
      const [x, y] = orbXY(i);
      const dx = x - px;
      const dy = y - py;
      if (inRange(dx, dy, reach)) near.push([dx * dx + dy * dy, i]);
    }
    near.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const hits = near.slice(0, (X ? X.chainHits : OP_CHAIN_HITS)[s.br[pad] === 0 ? 1 : 0]);
    for (const [, i] of hits) {
      s.sh[i] = 0;
      damage(s, i, X ? (s.br[pad] === 1 ? X.lanceChain : X.chain) : OP_CHAIN_DMG, true);
      const [x, y] = orbXY(i);
      fx.push(x, y);
    }
    fx[3] = hits.length;
    s.chainHits += hits.length;
  } else if (t === OP_FROST) {
    const glacier = s.br[pad] === 0;
    const reach = Math.trunc((OP_RANGE[OP_FROST] * (X ? X.freezeReach : OP_FREEZE_REACH)[glacier ? 1 : 0]) / 100);
    const until = s.tick + (X ? X.freezeTicks : OP_FREEZE_TICKS)[glacier ? 1 : 0];
    let n = 0;
    for (let i = 0; i < deal.orbs.length; i++) {
      if (s.st[i] !== 1) continue;
      const [x, y] = orbXY(i);
      if (!inRange(x - px, y - py, reach)) continue;
      s.frz[i] = Math.max(s.frz[i]!, until);
      if (s.br[pad] === 1) s.fzx[i] = Math.max(s.fzx[i]!, until);
      n += 1;
    }
    fx[3] = n;
    s.freezeHeld += n;
  } else {
    const sky = s.br[pad] === 1;
    const R = (X ? X.barrageR : OP_BARRAGE_R)[s.br[pad] === 0 ? 1 : 0];
    const range = OP_RANGE[OP_MORTAR];
    let best = -1;
    let bestN = -1;
    const live: number[] = [];
    for (let i = 0; i < deal.orbs.length; i++) if (s.st[i] === 1 && (sky || deal.orbs[i]!.ty !== OP_FLYER)) live.push(i);
    const xy = live.map(orbXY);
    live.forEach((i, a) => {
      const [x, y] = xy[a]!;
      if (!inRange(x - px, y - py, range)) return;
      let n = 0;
      for (let b = 0; b < live.length; b++) if (inRange(xy[b]![0] - x, xy[b]![1] - y, R)) n += 1;
      if (n > bestN) {
        bestN = n;
        best = a;
      }
    });
    if (best >= 0) {
      const [cx, cy] = xy[best]!;
      let n = 0;
      live.forEach((i, b) => {
        if (inRange(xy[b]![0] - cx, xy[b]![1] - cy, R)) {
          if (!X) damage(s, i, OP_BARRAGE_DMG, true);
          else damage(s, i, deal.orbs[i]!.ty === OP_FLYER ? Math.trunc((X.barrage * X.skyPct) / 100) : armoured(deal, s, i) ? Math.trunc((X.barrage * X.shellArmourPct) / 100) : X.barrage, true);
          n += 1;
        }
      });
      fx.push(cx, cy);
      fx[3] = n;
    }
  }
  s.fx = fx;
}

export function opStep(state: OpState, input: ArcadeInputEvent | null): OpState {
  if (state.ended) return state;
  return stepWith(opDealOf(state), state, input);
}

/* ================================ Scoring ================================ */

export const OP_WAVES_MAX = 110;
export const OP_INTACT_MAX = 40;
export const OP_COINS_MAX = 25;
export const OP_EARLY_MAX = 25;
/** Coins unspent past the par at which the Coins part reaches 0. */
export const OP_COIN_SPAN = 150;

export const OP_STD_SPEC: StdSpec = {
  field: "outpostRev",
  rev: OUTPOST_REV,
  parts: [
    { key: "core", label: "Waves held", max: OP_WAVES_MAX, item: "wave", how: "a straight line over the waves whose every orb you destroyed" },
    { key: "intact", label: "Outpost intact", max: OP_INTACT_MAX, item: "heart", how: "40 less 10 for each heart lost (four hearts)" },
    { key: "coins", label: "Coins", max: OP_COINS_MAX, how: "a held outpost only: full with no more coins unspent than the par, none at 150 over it" },
    { key: "early", label: "Sent early", max: OP_EARLY_MAX, item: "wave", how: "the share of waves 2 onward you called early and then held" },
  ],
};

/** Waves whose every orb was destroyed, and which of those were called early. */
export function opHeld(deal: Pick<OpDeal, "orbs" | "rules">, s: Pick<OpState, "st" | "early">): { held: number; earlyHeld: number } {
  const N = deal.rules.waves;
  const ok = new Array<boolean>(N).fill(true);
  const done = new Array<boolean>(N).fill(true);
  deal.orbs.forEach((o, i) => {
    if (s.st[i] !== 2) ok[o.wave] = false;
    if (s.st[i]! < 2) done[o.wave] = false;
  });
  let held = 0;
  let earlyHeld = 0;
  for (let w = 0; w < N; w++) {
    if (!ok[w] || !done[w]) continue;
    held += 1;
    if (s.early & (1 << w)) earlyHeld += 1;
  }
  return { held, earlyHeld };
}

export function outpostStdParts(state: OpState): StdPart[] | null {
  if (!state || !state.std) return null;
  const deal = opDealOf(state);
  if (deal.x) return opCrossingParts(deal, state);
  const N = deal.rules.waves;
  const { held, earlyHeld } = opHeld(deal, state);
  const lost = OP_HEARTS - state.hearts;
  const won = state.ended === 1;
  const over = Math.max(0, state.coins - deal.par);
  const coins = won ? stdLine(OP_COINS_MAX, OP_COIN_SPAN - Math.min(OP_COIN_SPAN, over), OP_COIN_SPAN) : 0;
  return [
    stdPart(OP_STD_SPEC, "core", stdLine(OP_WAVES_MAX, held, N), `${held} of ${N} waves`),
    stdPart(OP_STD_SPEC, "intact", OP_INTACT_MAX - 10 * lost, lost === 0 ? "all four hearts" : `${lost} ${lost === 1 ? "heart" : "hearts"} lost`),
    stdPart(OP_STD_SPEC, "coins", coins, won ? `${state.coins} unspent, par ${deal.par}` : "outpost not held"),
    stdPart(OP_STD_SPEC, "early", stdLine(OP_EARLY_MAX, earlyHeld, N - 1), `${earlyHeld} of ${N - 1} waves`),
  ];
}

export function outpostScore(state: OpState): number {
  if (state.rev === OUTPOST_REV_CROSSING) return opCrossingScore(outpostStdParts(state) ?? [], Boolean(state.acted));
  return stdScore(outpostStdParts(state) ?? [], Boolean(state.acted));
}

export const OP_BAND_CURVE = bandCurve([0, 1], [0, OP_WAVES_MAX]);
/** outpostRev 2's core: the enemies destroyed, on a straight line. */
export const OP_X_BAND_CURVE = bandCurve([0, 1], [0, OP_X_KILLS_MAX]);

export function outpostBandParts(state: OpState): BandParts {
  const parts = outpostStdParts(state) ?? [];
  const core = parts[0]?.points ?? 0;
  const deal = opDealOf(state);
  if (deal.x) {
    const t = opCrossingTally(deal, state);
    return { units: core, points: core, bonus: stdSum(parts) - core, penalty: 0, finished: state.ended === 1, text: `${t.held} of ${t.total} waves` };
  }
  const { held } = opHeld(deal, state);
  return { units: held, points: core, bonus: stdSum(parts) - core, penalty: 0, finished: state.ended === 1, text: `${held} of ${deal.rules.waves} waves` };
}

/* ============================== Checkpoints ============================== */

export const OP_CHECKPOINT_INTERVAL = 300;
export const OP_CHECKPOINT_KEYS = ["tick", "coins", "ended", "checksum"] as const;
export interface OpCheckpoint {
  tick: number;
  coins: number;
  ended: number;
  checksum: number;
}

export function opCheckpoint(s: OpState): OpCheckpoint {
  const flat = [s.tick, s.lv, s.coins, s.hearts, s.wv, s.nextAt, s.early, s.kills, s.leaks, s.ended, ...s.tw, ...s.br, ...s.cd, ...s.rl, ...s.st, ...s.d, ...s.hp, ...s.sh, ...s.frz, ...s.fzx];
  if (s.rev === OUTPOST_REV_CROSSING) flat.push(2000, s.over ?? 0);
  return { tick: s.tick, coins: s.coins, ended: s.ended, checksum: hashInts(flat) };
}

const INPUT_RANGES = [inputRange(OP_INPUT, [1, 4], [0, 9], [0, 2])];

const games = new Map<string, ArcadeGame<OpState, ArcadeInputEvent | null>>();
/** The game at a level (Normal unless the stored puzzle says otherwise) and stamp (1 unless the puzzle's says 2). */
export function outpostGameFor(level?: unknown, rev?: number | null): ArcadeGame<OpState, ArcadeInputEvent | null> {
  const lv = opLevelOf(level);
  const crossing = rev === OUTPOST_REV_CROSSING;
  const key = crossing ? `2:${lv}` : lv;
  let g = games.get(key);
  if (!g) {
    g = {
      key: "outpost",
      runTicks: OP_RUN_TICKS,
      init: crossing ? (seed) => initWith(opCrossingDeal(seed, lv), seed, lv) : (seed) => opInit(seed, lv),
      step: opStep,
      isOver: (s) => s.ended !== 0,
      score: outpostScore,
      draw: () => {},
      inputRanges: INPUT_RANGES,
    };
    games.set(key, g);
  }
  return g;
}
export const outpostGame = outpostGameFor("normal");

/* ================================ The oracle ================================ */

/**
 * A build plan: towers to build in order (socket, tower), each tower's path and the wave from which to buy it.
 * The oracle buys the next item whenever it can afford it, fires a special when its area holds `packAt` orbs or more,
 * and calls every wave early as soon as it may.
 */
interface OpPlan {
  name: string;
  /** In order: build (socket, tower) or upgrade (socket; the tower's path from `path`). */
  items: readonly (readonly ["b" | "u", number, number])[];
  /** Per tower kind, the path it takes (0 or 1). */
  path: readonly [number, number, number];
  /** Fire a special when its area holds this many orbs (99: never). */
  packAt: number;
  /** Call waves early (the oracle always does; the checks' lazier players may not). */
  early: boolean;
}

/** How much of the ground paths lies within `r` of a socket (units of path), for the plans' socket order. */
function cover(level: OpLevel, pad: number, r: number, flyers: boolean): number {
  const mp = opMap(level);
  const [px, py] = mp.pads[pad]!;
  let n = 0;
  mp.paths.forEach((p) => {
    if (p.flown && !flyers) return;
    for (let dd = 0; dd < p.len; dd += 64) {
      const [x, y] = opPathAt(p, dd);
      if (inRange(x - px, y - py, r)) n += 64;
    }
  });
  return n;
}

/** The tower mixes the plans try (b Bolt, f Frost, m Mortar), each on the sockets that see the most road for it. */
export const OP_PLAN_MIXES = ["bfmbfmbbmb", "bbfmbmfbbm", "fbmbbmbfbm", "bmfbmbbfmb", "mbfbbmfbmb"] as const;

/** A plan from a mix: towers on their best free sockets, an upgrade after the 3rd, 5th and 7th build, the rest at the end. */
export function opPlanFor(level: OpLevel, mix: string, path: readonly [number, number, number], packAt: number, early = true, upgrades = true, buildsFirst = false): OpPlan {
  const mp = opMap(level);
  const n = mp.pads.length;
  const rank = (t: number) =>
    Array.from({ length: n }, (_, i) => i).sort((a, b) => cover(level, b, OP_RANGE[t]!, t !== OP_MORTAR) - cover(level, a, OP_RANGE[t]!, t !== OP_MORTAR) || a - b);
  const ranks = [rank(0), rank(1), rank(2)];
  const used = new Set<number>();
  const builds: [number, number][] = [];
  for (const ch of mix.slice(0, n)) {
    const t = "bfm".indexOf(ch);
    const pad = ranks[t]!.find((p) => !used.has(p));
    if (pad === undefined) continue;
    used.add(pad);
    builds.push([pad, t]);
  }
  const items: ["b" | "u", number, number][] = [];
  let up = 0;
  builds.forEach(([pad, t], k) => {
    items.push(["b", pad, t]);
    if (upgrades && !buildsFirst && (k === 2 || k === 4 || k === 6)) {
      const [upad, ut] = builds[up]!;
      items.push(["u", upad, ut]);
      up += 1;
    }
  });
  if (upgrades) for (; up < builds.length; up++) items.push(["u", builds[up]![0], builds[up]![1]]);
  return { name: `${mix}${buildsFirst ? "+" : ""}/${path.join("")}/${packAt}`, items, path, packAt, early };
}

const planCache = new Map<OpLevel, OpPlan[]>();
/** The level's plans: every mix with every path pairing, specials on packs of 3 then 2. */
export function opPlans(level: OpLevel): OpPlan[] {
  const hit = planCache.get(level);
  if (hit) return hit;
  const plans: OpPlan[] = [];
  for (const mix of OP_PLAN_MIXES)
    for (let combo = 0; combo < 8; combo++)
      for (const first of [false, true]) plans.push(opPlanFor(level, mix, [combo & 1, (combo >> 1) & 1, (combo >> 2) & 1], 3, true, true, first));
  planCache.set(level, plans);
  return plans;
}

/** Plays one plan through the sim; the events it sent and the end state. */
export function opPlayPlan(deal: Pick<OpDeal, "level" | "rules" | "orbs" | "waveSpan" | "costs">, seed: number, plan: OpPlan): { events: ArcadeInputEvent[]; state: OpState } {
  const level = deal.level;
  const mp = opMap(level);
  const d = deal as OpDeal;
  let s = initWith(deal, seed, level);
  const events: ArcadeInputEvent[] = [];
  let ii = 0;
  while (!s.ended) {
    let ev: ArcadeInputEvent | null = null;
    const t = s.tick + 1;
    // 1) the next build or upgrade, when affordable (an upgrade waits for wave 2)
    if (ii < plan.items.length) {
      const [what, pad, kind] = plan.items[ii]!;
      if (what === "b" && s.coins >= deal.costs.tower[kind]!) ev = { t, k: OP_INPUT, a: OP_BUILD, b: pad, c: kind, d: 0 };
      if (what === "u" && opCanUpgrade(s, pad) && s.coins >= deal.costs.path[kind]!) ev = { t, k: OP_INPUT, a: OP_UPGRADE, b: pad, c: plan.path[kind]!, d: 0 };
      if (ev) ii += 1;
    }
    // 2) a special on a pack
    if (!ev && plan.packAt < 99) {
      for (let p = 0; p < s.tw.length && !ev; p++) {
        if (s.tw[p]! < 0 || s.cd[p] !== 0 || s.wv === 0) continue;
        const kind = s.tw[p]!;
        const [px, py] = mp.pads[p]!;
        const reach = kind === OP_BOLT ? Math.trunc((OP_RANGE[0] * OP_CHAIN_REACH) / 100) : kind === OP_FROST ? Math.trunc((OP_RANGE[1] * OP_FREEZE_REACH[s.br[p] === 0 ? 1 : 0]) / 100) : OP_RANGE[2];
        let n = 0;
        for (let i = 0; i < deal.orbs.length; i++) {
          if (s.st[i] !== 1) continue;
          if (kind === OP_MORTAR && deal.orbs[i]!.ty === OP_FLYER && s.br[p] !== 1) continue;
          const [x, y] = opOrbXY(deal, s, i);
          if (inRange(x - px, y - py, reach)) n += 1;
        }
        if (n >= plan.packAt) ev = { t, k: OP_INPUT, a: OP_SPECIAL, b: p, c: 0, d: 0 };
      }
    }
    // 3) call the next wave early
    if (!ev && plan.early && opCanSend(deal, s)) ev = { t, k: OP_INPUT, a: OP_SEND, b: 0, c: 0, d: 0 };
    if (ev) events.push(ev);
    s = stepWith(d, s, ev);
  }
  return { events, state: s };
}

/** Whether an end state is a perfect run on its deal, before the coin par exists: held, all hearts, all early. */
export function opPerfect(deal: Pick<OpDeal, "orbs" | "rules">, s: OpState): boolean {
  if (s.ended !== 1 || s.hearts !== OP_HEARTS) return false;
  const { held, earlyHeld } = opHeld(deal, s);
  return held === deal.rules.waves && earlyHeld === deal.rules.waves - 1;
}

/**
 * The oracle: the level's plans in an order turned by the seed (so different deals prefer different upgrade paths), the
 * first that holds every wave with every heart and every wave called early wins. Null when none does.
 */
export function opOracle(deal: OpDeal, seed: number): { events: ArcadeInputEvent[]; plan: string; coins: number; paths: string[] } | null {
  const plans = opPlans(deal.level);
  const turn = hashInts([seed >>> 0, 0x706c616e]) % plans.length;
  for (let k = 0; k < plans.length; k++) {
    const plan = plans[(turn + k) % plans.length]!;
    const run = opPlayPlan(deal, seed, plan);
    if (!opPerfect(deal, run.state)) continue;
    const paths: string[] = [];
    run.state.br.forEach((b, p) => {
      if (b >= 0) paths.push(OP_PATH_KEYS[run.state.tw[p]!]![b]!);
    });
    return { events: run.events, plan: plan.name, coins: run.state.coins, paths: [...new Set(paths)].sort() };
  }
  return null;
}

/** The deal's proved run (the oracle's log). */
export function opOracleEvents(seed: number, level: OpLevel): readonly ArcadeInputEvent[] {
  return opDeal(seed, level).proof;
}
