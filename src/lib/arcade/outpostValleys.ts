/**
 * Outpost on outpostRev 3 (2 January 2027): six waves through a valley whose roads fork and rejoin, a shop of four or five
 * towers, one twist, a pause before each wave, and one drawbridge. Whole numbers only, 60 ticks a second: places in 1/256
 * px on a field of 360 x 470 (outpostValleysMap.ts), health and damage in hundredths, money in whole coins (a purse keeps
 * the thousandths). The older stamps are in outpost.ts and outpostCrossing.ts and share nothing with this file.
 *
 * Everything a round holds comes from its seed and level (`vyDeal`). The phone sends builds, upgrades, sales, Go and the
 * bridge with the tick each applied on; the server replays them here.
 */
import { stdFinal, stdLine, stdPart, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";
import { inputRange, isqrt, rngStep, rngValue, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { vyAt, vyMap, VY_U, VY_VALLEYS, type VyLine, type VyMap } from "./outpostValleysMap";
import { bandCurve } from "./scoreBands";

export const OUTPOST_REV_VALLEYS = 3;
export const VY_TPS = 60;
export const VY_RUN_TICKS = 120 * VY_TPS;
export const VY_WAVES = 6;
export const VY_INPUT = 1;
export const VY_BUILD = 1, VY_UPGRADE = 2, VY_SELL = 3, VY_GO = 4, VY_BRIDGE = 5;
export type VyLevel = "easy" | "normal" | "hard" | "expert";
export const VY_LEVELS: readonly VyLevel[] = ["easy", "normal", "hard", "expert"];

/* ================================ Towers ================================ */

export const BOLT = 0, LANCE = 1, MORTAR = 2, ARC = 3, FLAME = 4, FROST = 5, TAR = 6, RADAR = 7;
export interface VyTower {
  key: string;
  name: string;
  cost: number;
  /** px; ticks between shots (0: never fires); hundredths of health a hit (Flame: a second). */
  range: number;
  every: number;
  dmg: number;
  air: boolean;
  /** The card's words: what it does, and what it goes with. */
  what: string;
  pair: string;
  paths: readonly [VyPath, VyPath];
}
export interface VyPath {
  name: string;
  cost: readonly [number, number];
  buys: readonly [string, string];
}
const path = (name: string, a: number, b: number, one: string, two: string): VyPath => ({ name, cost: [a, b], buys: [one, two] });
export const VY_TOWERS: readonly VyTower[] = [
  { key: "bolt", name: "Bolt", cost: 50, range: 84, every: 10, dmg: 580, air: true, what: "Fast shots, ground and air", pair: "Weak on armour",
    paths: [path("Piercing", 35, 45, "Shots go through armour", "Damage +50%"), path("Triple", 35, 45, "Fires 50% faster", "50% faster again")] },
  { key: "lance", name: "Lance", cost: 80, range: 128, every: 90, dmg: 6200, air: true, what: "One huge shot, breaks armour", pair: "Wasted on crowds",
    paths: [path("Skewer", 45, 60, "Shot hits all in its line", "Damage +50%"), path("Heavy", 45, 60, "Damage +80%", "Damage +80% again")] },
  { key: "mortar", name: "Mortar", cost: 75, range: 112, every: 102, dmg: 3600, air: false, what: "Blasts a whole group", pair: "Cannot hit flyers",
    paths: [path("Cluster", 40, 55, "Blast 50% wider", "Damage +60%"), path("Skyburst", 40, 55, "Hits flyers too, damage +30%", "Fires 50% faster")] },
  { key: "arc", name: "Arc", cost: 75, range: 78, every: 60, dmg: 1800, air: true, what: "Jumps from one to the next", pair: "Double on chilled",
    paths: [path("Long arc", 40, 55, "Jumps to 4 more, reaches further", "Damage +60%"), path("Overload", 40, 55, "Stops each one for half a second", "Damage +60%")] },
  { key: "flame", name: "Flame", cost: 60, range: 54, every: 15, dmg: 1500, air: false, what: "Sets fire, armour is no help", pair: "Double on tar",
    paths: [path("Blue flame", 35, 50, "Burns 60% hotter", "60% hotter again"), path("Wildfire", 35, 50, "Fire spreads to those beside", "Burns 60% hotter")] },
  { key: "frost", name: "Frost", cost: 45, range: 74, every: 30, dmg: 300, air: true, what: "Chills, slows all in reach", pair: "Arc hits chilled double",
    paths: [path("Glacier", 30, 40, "Slows by 55%, reaches further", "Slows by two thirds"), path("Shatter", 30, 40, "Chilled take 40% more from all", "Chilled take 80% more")] },
  { key: "tar", name: "Tar", cost: 45, range: 92, every: 156, dmg: 0, air: false, what: "Tar on the road, slows", pair: "Flame burns tar double",
    paths: [path("Deep tar", 25, 40, "Wider, and slows by half", "Lasts twice as long"), path("Acid", 25, 40, "Melts armour off in the tar", "Tar also hurts: 14 a second")] },
  { key: "radar", name: "Radar", cost: 40, range: 104, every: 0, dmg: 0, air: false, what: "Towers near fire 50% faster", pair: "Does not shoot",
    paths: [path("Fire control", 35, 40, "Towers near fire 90% faster", "Towers near fire 130% faster"), path("Salvage", 25, 30, "Kills in reach pay double", "Kills in reach pay three times")] },
];

/* ================================ Raiders ================================ */

export const FOOT = 0, BIKE = 1, TANK = 2, HELI = 3, SHIELD = 4, MEDIC = 5;
export interface VyFoe {
  key: string;
  name: string;
  hp: number;
  /** px a second; flat armour (hundredths); pay (tenths of a coin); share of the score (tenths); hearts of 50 it costs. */
  speed: number;
  armour: number;
  pay: number;
  weight: number;
  hurts: number;
  hint: string;
  /** Troops and bikes turn off to the ford when the bridge is up; the rest wait for it. */
  light: boolean;
}
export const VY_FOES: readonly VyFoe[] = [
  { key: "foot", name: "Troops", hp: 3100, speed: 66, armour: 0, pay: 22, weight: 7, hurts: 1, hint: "Crowd: blast it", light: true },
  { key: "bike", name: "Bikes", hp: 2600, speed: 118, armour: 0, pay: 30, weight: 10, hurts: 1, hint: "Fast: slow them", light: true },
  { key: "tank", name: "Tanks", hp: 13400, speed: 66, armour: 900, pay: 90, weight: 30, hurts: 3, hint: "Armour: pierce it", light: false },
  { key: "heli", name: "Flyers", hp: 4600, speed: 57, armour: 0, pay: 60, weight: 20, hurts: 2, hint: "Fly over it all", light: false },
  { key: "shield", name: "Shields", hp: 9200, speed: 66, armour: 0, pay: 80, weight: 30, hurts: 2, hint: "Halve hits nearby", light: false },
  { key: "medic", name: "Medics", hp: 7600, speed: 66, armour: 0, pay: 80, weight: 30, hurts: 2, hint: "Heal the others", light: false },
];
const BESIDE2 = (40 * VY_U) ** 2;

/* ================================ Levels ================================ */

export interface VyRules {
  shop: number;
  coins: number;
  wage: number;
  /** Percent of a raider's pay. */
  pay: number;
  /** Ticks. */
  first: number;
  pause: number;
  hold: number;
  /** Percent: health, its growth a wave, speed. */
  hp: number;
  ramp: number;
  pace: number;
  /** Each wave's size in tenths of weight. */
  budget: readonly number[];
  /** Ticks over which a wave comes in. */
  window: number;
  kinds: readonly number[];
  /** Percent of waves that bring a second kind, and a third. */
  second: number;
  third: number;
  /** Coins left for the full part. */
  keep: number;
}
export const VY_BASE = 100;
export const VY_SPOTS = 6;
export const VY_RULES: Readonly<Record<VyLevel, VyRules>> = {
  easy: { shop: 4, coins: 150, wage: 55, pay: 80, first: 810, pause: 540, hold: 480, hp: 70, ramp: 20, pace: 122, budget: [70, 90, 110, 130, 140, 160], window: 204, kinds: [FOOT, BIKE, TANK], second: 30, third: 0, keep: 130 },
  normal: { shop: 5, coins: 140, wage: 55, pay: 70, first: 750, pause: 510, hold: 450, hp: 76, ramp: 20, pace: 124, budget: [90, 130, 150, 180, 200, 220], window: 190, kinds: [FOOT, BIKE, TANK, HELI], second: 50, third: 0, keep: 130 },
  hard: { shop: 5, coins: 130, wage: 50, pay: 55, first: 720, pause: 480, hold: 435, hp: 80, ramp: 21, pace: 125, budget: [100, 150, 170, 200, 230, 260], window: 210, kinds: [FOOT, BIKE, TANK, HELI, SHIELD], second: 75, third: 0, keep: 120 },
  expert: { shop: 5, coins: 130, wage: 50, pay: 50, first: 690, pause: 450, hold: 420, hp: 88, ramp: 22, pace: 126, budget: [110, 160, 190, 220, 260, 290], window: 220, kinds: [FOOT, BIKE, TANK, HELI, SHIELD, MEDIC], second: 100, third: 50, keep: 110 },
};

/** A level as plain numbers, for the level registry (gameLevels.ts mirrors it; outpost-valleys-check). */
export function vyLevelSettings(level: VyLevel): Record<string, number> {
  const r = VY_RULES[level];
  return { waves: r.budget.length, spots: VY_SPOTS, shop: r.shop, kinds: r.kinds.length, coins: r.coins, wage: r.wage, pay: r.pay, first: r.first, pause: r.pause, hold: r.hold, hp: r.hp, ramp: r.ramp, pace: r.pace, keep: r.keep };
}

/* ================================ Twists ================================ */

export const T_SAVINGS = 0, T_MOVERS = 1, T_RAIN = 2, T_SALE = 3, T_WINCH = 4, T_WIND = 5, T_GUARD = 6, T_BOUNTY = 7, T_CLEAR = 8, T_STEEL = 9;
export const VY_TWISTS: readonly { name: string; say: string }[] = [
  { name: "Savings", say: "Coins you have not spent grow by a quarter after each wave." },
  { name: "Movers", say: "Sell any tower, any time, for all you paid." },
  { name: "Rain", say: "Arc jumps to two more. Flame burns a third weaker." },
  { name: "Sale", say: "{T} costs 40% less all round." },
  { name: "Strong winch", say: "The bridge can stay up half as long again." },
  { name: "Tailwind", say: "Enemies move 10% faster and pay half as much again." },
  { name: "Old guard", say: "A {T} is already standing. It is yours." },
  { name: "Bounty", say: "{F} pay three times as much." },
  { name: "Clear skies", say: "High ground sees twice as much further." },
  { name: "Steel is short", say: "Each new tower costs 8 more than the last. Upgrades cost a third less." },
];

/* ================================ The deal ================================ */

export interface VySpot {
  x: number;
  y: number;
  high: boolean;
}
export interface VyUnit {
  k: number;
  /** Ticks after the wave sets off; how far to the side of the road it walks (1/256 px). */
  at: number;
  lane: number;
}
export interface VyWave {
  /** [kind, how many], the lead first. */
  mix: readonly (readonly [number, number])[];
  units: readonly VyUnit[];
}
export interface VyDeal {
  seed: number;
  level: VyLevel;
  rules: VyRules;
  map: VyMap;
  spots: readonly VySpot[];
  /** Each kind's way through the valley (Flyers: which air line). */
  way: readonly number[];
  shop: readonly number[];
  waves: readonly VyWave[];
  twist: { id: number; name: string; say: string; tower: number; foe: number; spot: number };
  /** Every raider's weight together. */
  weight: number;
}

class Dice {
  s: number;
  constructor(seed: number) {
    this.s = seed | 0;
  }
  below(n: number): number {
    this.s = rngStep(this.s);
    return n <= 1 ? 0 : rngValue(this.s) % n;
  }
  pick<T>(l: readonly T[]): T {
    return l[this.below(l.length)]!;
  }
  mix<T>(l: readonly T[]): T[] {
    const a = l.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = this.below(i + 1), t = a[i]!;
      a[i] = a[j]!;
      a[j] = t;
    }
    return a;
  }
}

const isHelper = (k: number) => k === SHIELD || k === MEDIC;
function dealShop(r: Dice, n: number, kinds: readonly number[]): number[] {
  for (;;) {
    const s = r.mix([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, n);
    const has = (l: readonly number[]) => s.filter((k) => l.includes(k)).length;
    // Something for crowds on the ground, something for armour, something for flyers, and one or two helpers.
    if (!has([MORTAR, ARC, FLAME]) || !has([LANCE, FLAME]) || (kinds.includes(HELI) && !has([BOLT, LANCE, ARC]))) continue;
    const help = has([FROST, TAR, RADAR]);
    if (!help || help > 2) continue;
    if (s.includes(TAR) && !s.includes(FLAME) && !s.includes(MORTAR)) continue;
    return s.sort((a, b) => a - b);
  }
}
function dealWays(r: Dice, map: VyMap): number[] {
  // Troops and bikes part company most rounds. Two of troops, bikes and tanks at least come by the bridge.
  for (;;) {
    const foot = r.below(2), bike = r.below(100) < 75 ? 1 - foot : foot, tank = r.below(2);
    const over = [foot, bike, tank].filter((w) => map.ways[w]!.gate >= 0).length;
    // Helpers walk with the troops: they are nothing without them.
    if (over >= 2) return [foot, bike, tank, r.below(2), foot, foot];
  }
}
function dealWaves(r: Dice, L: VyRules, way: readonly number[]): VyWave[] {
  const waves: VyWave[] = [], leads: number[] = [];
  let last = -1;
  for (let w = 0; w < VY_WAVES; w++) {
    const early = (k: number) => (w === 0 && k !== FOOT && k !== BIKE) || (w < 2 && isHelper(k));
    const may = L.kinds.filter((k) => k !== last && !early(k) && !(w === VY_WAVES - 1 && k === MEDIC));
    const fresh = may.filter((k) => !leads.includes(k));
    const lead = r.pick(fresh.length ? fresh : may);
    leads.push(lead);
    last = lead;
    const mix: [number, number][] = [];
    let pts = L.budget[w]!;
    const count = (k: number, p: number) => Math.max(1, Math.trunc((p + (VY_FOES[k]!.weight >> 1)) / VY_FOES[k]!.weight));
    const others = L.kinds.filter((k) => k !== lead && !early(k) && !(isHelper(k) && way[lead] !== way[k]));
    // The second kind comes by the other way where one does, so a wave asks for both.
    const far = others.filter((k) => k !== HELI && way[k] !== way[lead]);
    const seconds: number[] = [];
    if (isHelper(lead)) seconds.push(way[TANK] === way[lead] && r.below(3) === 0 ? TANK : FOOT);
    else if (w > 0 && others.length && r.below(100) < L.second) seconds.push(far.length && lead !== HELI && r.below(100) < 70 ? r.pick(far) : r.pick(others));
    if (seconds.length && w > 1 && r.below(100) < L.third) {
      const more = L.kinds.filter((k) => k !== lead && k !== seconds[0] && !early(k));
      if (more.length) seconds.push(r.pick(more));
    }
    const share = isHelper(lead) ? 55 : 38;
    seconds.forEach((k, i) => {
      const n = count(k, Math.trunc((L.budget[w]! * (i ? 22 : share)) / 100));
      mix.push([k, n]);
      pts -= n * VY_FOES[k]!.weight;
    });
    mix.unshift([lead, count(lead, Math.max(0, pts))]);
    let list: number[] = [];
    for (const [k, n] of mix) for (let i = 0; i < n; i++) list.push(k);
    list = r.mix(list);
    // A helper walks among the others, never first.
    if (isHelper(list[0]!)) {
      const j = list.findIndex((k) => !isHelper(k));
      if (j > 0) [list[0], list[j]] = [list[j]!, list[0]!];
    }
    const gap = Math.min(37, Math.trunc(L.window / Math.max(1, list.length - 1)));
    waves.push({ mix, units: list.map((k, i) => ({ k, at: i * gap, lane: [0, -7, 7, -3, 3][r.below(5)]! * VY_U })) });
  }
  return waves;
}
const deals = new Map<string, VyDeal>();
export function vyDeal(seed: number, level: VyLevel): VyDeal {
  const key = `${level}:${seed}`;
  const hit = deals.get(key);
  if (hit) return hit;
  const L = VY_RULES[level], r = new Dice(hashInts([seed >>> 0, 0x56616c6c, VY_LEVELS.indexOf(level)]));
  const map = vyMap(r.below(VY_VALLEYS), r.below(2) === 1);
  const chosen = map.take.flatMap((g) => r.mix(Array.from({ length: g.to - g.from }, (_, i) => g.from + i)).slice(0, g.n));
  const hills = r.mix(chosen).slice(0, 2 + r.below(2));
  const spots = chosen.map((i) => ({ ...map.sites[i]!, high: hills.includes(i) })).sort((a, b) => a.y - b.y || a.x - b.x);
  const way = dealWays(r, map), shop = dealShop(r, L.shop, L.kinds), waves = dealWaves(r, L, way);
  let id = r.below(VY_TWISTS.length);
  while (id === T_RAIN && !(shop.includes(ARC) && shop.includes(FLAME))) id = r.below(VY_TWISTS.length);
  const tower = id === T_SALE ? r.pick(shop.filter((k) => VY_TOWERS[k]!.cost >= 50)) : id === T_GUARD ? r.pick([BOLT, LANCE, MORTAR, ARC, FROST]) : -1;
  const spot = id === T_GUARD ? r.below(spots.length) : -1;
  const foe = id === T_BOUNTY ? r.pick([...new Set(waves.slice(0, VY_WAVES - 1).map((w) => w.mix[0]![0]))]) : -1;
  const T = VY_TWISTS[id]!;
  const say = T.say.replace("{T}", tower >= 0 ? VY_TOWERS[tower]!.name : "").replace("{F}", foe >= 0 ? VY_FOES[foe]!.name : "");
  const deal: VyDeal = { seed, level, rules: L, map, spots, way, shop, waves, twist: { id, name: T.name, say, tower, foe, spot }, weight: waves.reduce((n, w) => n + w.units.reduce((m, u) => m + VY_FOES[u.k]!.weight, 0), 0) };
  if (deals.size > 400) deals.clear();
  deals.set(key, deal);
  return deal;
}

/* ================================ The state ================================ */

/** A raider on the field. `up` 1: on the way round by the ford. Times are ticks left. */
export interface VyRaider {
  id: number;
  k: number;
  up: number;
  d: number;
  v: number;
  x: number;
  y: number;
  hp: number;
  max: number;
  lane: number;
  chill: number;
  slow: number;
  brittle: number;
  burn: number;
  hot: number;
  wild: number;
  stun: number;
  calm: number;
  tar: number;
  tarSlow: number;
  acid: number;
  held: number;
  cover: number;
  heal: number;
}
export interface VyGun {
  k: number;
  path: number;
  tier: number;
  /** Ticks to the next shot, in hundredths (a radar speeds it). */
  cool: number;
  /** Coins paid, and paid in this pause. */
  paid: number;
  fresh: number;
  gift: number;
  /** Where it last aimed. */
  ax: number;
  ay: number;
}
export interface VyShell {
  tar: number;
  x: number;
  y: number;
  /** Ticks to land, of. */
  t: number;
  of: number;
  from: number;
  r: number;
  dmg: number;
  air: number;
  slow: number;
  stays: number;
  acid: number;
}
export interface VyPool {
  x: number;
  y: number;
  r: number;
  life: number;
  slow: number;
  acid: number;
  dmg: number;
}
export const PLAN = 0, FIGHT = 1;
/** What the drawing and the sounds are told: [tick, kind, a, b, c, d, e]. The sim never reads it and it is in no checkpoint. */
export type VyNote = readonly [number, number, number, number, number, number, number];
export const N_BOLT = 0, N_LANCE = 1, N_THUMP = 2, N_BOOM = 3, N_SPLAT = 4, N_ARC = 5, N_FLAME = 6, N_FROST = 7, N_FELL = 8, N_LEAK = 9, N_BUILD = 10, N_UP = 11, N_SELL = 12, N_RAISE = 13, N_DROP = 14, N_MARCH = 15, N_CLEAR = 16, N_HIT = 17, N_TURN = 18, N_TIP = 19;
const NOTE_LIFE = 48;

export interface VyState {
  rev: 3;
  seed: number;
  lv: VyLevel;
  tick: number;
  phase: number;
  /** Plan: ticks left of the pause. */
  left: number;
  wave: number;
  coins: number;
  purse: number;
  hp: number;
  guns: (VyGun | null)[];
  foes: VyRaider[];
  shells: VyShell[];
  pools: VyPool[];
  due: number;
  fight: number;
  /** The bridge: 1 up; ticks of hold left; how far the deck has lifted (0 to 24). */
  up: number;
  winch: number;
  lift: number;
  /** Weight stopped; ticks sent early on waves held clean; the early ticks of the wave on now; health as it set off. */
  stopped: number;
  saved: number;
  early: number;
  mark: number;
  leaked: number;
  built: number;
  acts: number;
  rejects: number;
  nextId: number;
  raises: number;
  ups: number;
  /** Each wave done: early ticks, health lost. */
  out: (readonly [number, number])[];
  /** 0 on, 1 held to the end, 2 the base fell, 3 time. */
  ended: number;
  endTick: number;
  notes: VyNote[];
}

/** What a tower does now, with its upgrades, its ground and any radar near it. */
export interface VyStats {
  range: number;
  r2: number;
  every: number;
  /** Percent of its own rate. */
  rate: number;
  dmg: number;
  air: boolean;
  pierce: boolean;
  skewer: boolean;
  blast: number;
  jumps: number;
  reach: number;
  stun: number;
  slow: number;
  brittle: number;
  stays: number;
  acid: boolean;
  wild: boolean;
  boost: number;
  salvage: number;
}
export const vyHigh = (deal: VyDeal): number => (deal.twist.id === T_CLEAR ? 150 : 125);
export function vyStats(deal: VyDeal, high: boolean, k: number, p: number, tier: number): VyStats {
  const T = VY_TOWERS[k]!, a = p === 0 ? tier : 0, b = p === 1 ? tier : 0;
  const s: VyStats = { range: T.range * VY_U, r2: 0, every: T.every, rate: 100, dmg: T.dmg, air: T.air, pierce: k === LANCE, skewer: false, blast: 0, jumps: 0, reach: 0, stun: 0, slow: 0, brittle: 0, stays: 0, acid: false, wild: false, boost: 0, salvage: 0 };
  const pct = (v: number, q: number) => Math.trunc((v * q) / 100);
  if (k === BOLT) {
    if (a) s.pierce = true;
    if (a > 1) s.dmg = pct(s.dmg, 150);
    if (b) s.rate = b > 1 ? 225 : 150;
  } else if (k === LANCE) {
    if (a) s.skewer = true;
    if (a > 1) s.dmg = pct(s.dmg, 150);
    if (b) s.dmg = pct(s.dmg, b > 1 ? 324 : 180);
  } else if (k === MORTAR) {
    s.blast = (a ? 50 : 33) * VY_U;
    if (a > 1) s.dmg = pct(s.dmg, 160);
    if (b) {
      s.air = true;
      s.dmg = pct(s.dmg, 130);
    }
    if (b > 1) s.rate = 150;
  } else if (k === ARC) {
    s.jumps = a ? 7 : 3;
    s.reach = (a ? 62 : 44) * VY_U;
    if (b) s.stun = 30;
    if (tier > 1) s.dmg = pct(s.dmg, 160);
    if (deal.twist.id === T_RAIN) s.jumps += 2;
  } else if (k === FLAME) {
    if (a) s.dmg = pct(s.dmg, a > 1 ? 256 : 160);
    if (b) s.wild = true;
    if (b > 1) s.dmg = pct(s.dmg, 160);
    if (deal.twist.id === T_RAIN) s.dmg = pct(s.dmg, 67);
  } else if (k === FROST) {
    s.slow = a > 1 ? 67 : a ? 55 : 40;
    if (a) s.range = pct(s.range, 120);
    if (b) s.brittle = b > 1 ? 80 : 40;
  } else if (k === TAR) {
    s.slow = a ? 50 : 30;
    s.blast = (a ? 42 : 30) * VY_U;
    s.stays = a > 1 ? 360 : 180;
    s.acid = b > 0;
    if (b > 1) s.dmg = 1400;
  } else {
    s.boost = a > 1 ? 130 : a ? 90 : 50;
    s.salvage = b > 1 ? 2 : b ? 1 : 0;
  }
  if (high) s.range = pct(s.range, vyHigh(deal));
  s.r2 = s.range * s.range;
  return s;
}
/** Every tower's numbers as they stand, radars counted. */
export function vyFit(deal: VyDeal, guns: readonly (VyGun | null)[]): (VyStats | null)[] {
  const all = guns.map((g, i) => (g ? vyStats(deal, deal.spots[i]!.high, g.k, g.path, g.tier) : null));
  all.forEach((s, i) => {
    if (!s || !s.every) return;
    let b = 0;
    all.forEach((q, j) => {
      if (!q || !q.boost || j === i) return;
      const dx = deal.spots[i]!.x - deal.spots[j]!.x, dy = deal.spots[i]!.y - deal.spots[j]!.y;
      if (dx * dx + dy * dy <= q.r2 && q.boost > b) b = q.boost;
    });
    if (b) s.rate = Math.trunc((s.rate * (100 + b)) / 100);
  });
  return all;
}

const fits = new WeakMap<object, (VyStats | null)[]>();
const fitOf = (deal: VyDeal, s: VyState): (VyStats | null)[] => {
  let f = fits.get(s.guns);
  if (!f) {
    f = vyFit(deal, s.guns);
    fits.set(s.guns, f);
  }
  return f;
};
/** The towers' numbers in a state (display and players). */
export const vyStatsOf = (s: VyState): (VyStats | null)[] => vyFit(vyDealOf(s), s.guns);

export const vyDealOf = (s: Pick<VyState, "seed" | "lv">): VyDeal => vyDeal(s.seed, s.lv);
export const vyHold = (deal: VyDeal): number => Math.trunc((deal.rules.hold * (deal.twist.id === T_WINCH ? 3 : 2)) / 2);

export function vyStart(deal: VyDeal): VyState {
  const s: VyState = {
    rev: 3, seed: deal.seed, lv: deal.level, tick: 0, phase: PLAN, left: deal.rules.first, wave: 0, coins: deal.rules.coins, purse: 0, hp: VY_BASE, guns: deal.spots.map(() => null), foes: [], shells: [], pools: [],
    due: 0, fight: 0, up: 0, winch: vyHold(deal), lift: 0, stopped: 0, saved: 0, early: 0, mark: VY_BASE, leaked: 0, built: 0, acts: 0, rejects: 0, nextId: 1, raises: 0, ups: 0, out: [], ended: 0, endTick: 0, notes: [],
  };
  if (deal.twist.id === T_GUARD) s.guns[deal.twist.spot] = { k: deal.twist.tower, path: -1, tier: 0, cool: 0, paid: 0, fresh: 0, gift: 1, ax: deal.spots[deal.twist.spot]!.x, ay: deal.spots[deal.twist.spot]!.y + 40 * VY_U };
  return s;
}
export function vyCopy(s: VyState): VyState {
  return { ...s, guns: s.guns.map((g) => g && { ...g }), foes: s.foes.map((f) => ({ ...f })), shells: s.shells.map((q) => ({ ...q })), pools: s.pools.map((q) => ({ ...q })), out: s.out.slice(), notes: s.notes.slice() };
}

/* ================================ Money and acts ================================ */

export const vyPrice = (deal: VyDeal, s: Pick<VyState, "built">, k: number): number =>
  Math.trunc((VY_TOWERS[k]!.cost * (deal.twist.id === T_SALE && deal.twist.tower === k ? 60 : 100) + 50) / 100) + (deal.twist.id === T_STEEL ? 8 * s.built : 0);
export function vyUpPrice(deal: VyDeal, g: Pick<VyGun, "k" | "tier">, p: number): number {
  const sale = (deal.twist.id === T_SALE && deal.twist.tower === g.k ? 60 : 100) * (deal.twist.id === T_STEEL ? 67 : 100);
  return Math.trunc((VY_TOWERS[g.k]!.paths[p]!.cost[g.tier]! * sale + 5000) / 10000);
}
/** What a tower sells for: everything in the pause it was bought in, 60% after it. */
export const vyWorth = (deal: VyDeal, g: VyGun): number => (deal.twist.id === T_MOVERS ? g.paid : g.fresh + Math.trunc(((g.paid - g.fresh) * 60) / 100));
/** The coins Go pays now: one for every second left. */
export const vyGoPays = (s: VyState): number => (s.phase === PLAN ? Math.trunc((s.left + VY_TPS - 1) / VY_TPS) : 0);
export const vyCanRaise = (s: VyState): boolean => s.phase === FIGHT && !s.up && s.winch > VY_LIFT + 8;

/** Hundredths of health a raider loses when the bridge goes up under it (more each wave, as raiders do), and the ticks of hold each raise takes. */
export const VY_TIP = 3000, VY_LIFT = 60;

let quiet = false;
/** Runs `f` with no notes for the drawing kept (the players' own look-ahead). */
export function vyQuietly<T>(f: () => T): T {
  const was = quiet;
  quiet = true;
  try {
    return f();
  } finally {
    quiet = was;
  }
}
const note = (s: VyState, kind: number, a = 0, b = 0, c = 0, d = 0, e = 0): void => {
  if (!quiet) s.notes.push([s.tick, kind, a, b, c, d, e]);
};

function march(deal: VyDeal, s: VyState): void {
  s.phase = FIGHT;
  s.fight = 0;
  s.due = 0;
  s.winch = vyHold(deal);
  s.up = 0;
  s.mark = s.hp;
  for (const g of s.guns) if (g) g.fresh = 0;
  note(s, N_MARCH, s.wave);
}
/** One touch. False where it is not allowed (nothing changes). */
export function vyAct(deal: VyDeal, s: VyState, a: number, b: number, c: number): boolean {
  if (s.ended) return false;
  if (a === VY_BUILD) {
    if (b >= s.guns.length || s.guns[b] || !deal.shop.includes(c)) return false;
    const p = vyPrice(deal, s, c);
    if (s.coins < p) return false;
    s.coins -= p;
    s.built += 1;
    s.guns = s.guns.slice();
    s.guns[b] = { k: c, path: -1, tier: 0, cool: 0, paid: p, fresh: s.phase === PLAN ? p : 0, gift: 0, ax: deal.spots[b]!.x, ay: deal.spots[b]!.y + 40 * VY_U };
    note(s, N_BUILD, b, c);
    return true;
  }
  if (a === VY_UPGRADE) {
    const g = s.guns[b];
    if (!g || g.tier > 1 || c > 1 || (g.path >= 0 && g.path !== c)) return false;
    const p = vyUpPrice(deal, g, c);
    if (s.coins < p) return false;
    s.coins -= p;
    s.ups += 1;
    s.guns = s.guns.slice();
    s.guns[b] = { ...g, path: c, tier: g.tier + 1, paid: g.paid + p, fresh: s.phase === PLAN ? g.fresh + p : g.fresh };
    note(s, N_UP, b, c, g.tier + 1);
    return true;
  }
  if (a === VY_SELL) {
    const g = s.guns[b];
    if (!g) return false;
    const v = vyWorth(deal, g);
    if (!g.gift && g.fresh === g.paid) s.built -= 1;
    s.coins += v;
    s.guns = s.guns.slice();
    s.guns[b] = null;
    note(s, N_SELL, b, v);
    return true;
  }
  if (a === VY_GO) {
    if (s.phase !== PLAN) return false;
    s.coins += vyGoPays(s);
    s.early = s.left;
    march(deal, s);
    return true;
  }
  if (a === VY_BRIDGE) {
    if (s.phase !== FIGHT || (c ? !vyCanRaise(s) : !s.up)) return false;
    s.up = c ? 1 : 0;
    note(s, c ? N_RAISE : N_DROP);
    if (!c) return true;
    s.raises += 1;
    s.winch -= VY_LIFT;
    // Whoever is on it goes in the river: hurt, and back to the bank they came from.
    for (const f of s.foes) {
      if (f.k === HELI || f.up) continue;
      const w = deal.map.ways[deal.way[f.k]!]!;
      if (w.gate < 0 || f.d <= w.gate || f.d >= w.over) continue;
      note(s, N_TIP, f.k, f.x, f.y, f.id);
      f.d = w.gate - VY_U;
      hurt(deal, s, f, Math.trunc((VY_TIP * (100 + deal.rules.ramp * s.wave)) / 100), true, true);
      place(deal, f);
    }
    if (s.foes.some((f) => f.hp <= 0)) s.foes = s.foes.filter((f) => f.hp > 0);
    return true;
  }
  return false;
}

/* ================================ A tick ================================ */

const spot = { x: 0, y: 0 };
const lineOf = (deal: VyDeal, f: Pick<VyRaider, "k" | "up">): VyLine => {
  if (f.k === HELI) return deal.map.air[deal.way[HELI]!]!;
  const w = deal.map.ways[deal.way[f.k]!]!;
  return f.up ? w.up! : w.down;
};
export const vyLineOf = lineOf;
/** How far short of a road's end the base is reached (px to 1/256). */
const DOOR = 30 * VY_U, AIR_DOOR = 10 * VY_U;
const endOf = (deal: VyDeal, f: VyRaider): number => lineOf(deal, f).len - (f.k === HELI ? AIR_DOOR : DOOR);

function place(deal: VyDeal, f: VyRaider): void {
  vyAt(lineOf(deal, f), f.d, f.lane, spot);
  f.x = spot.x;
  f.y = spot.y;
}
function enter(deal: VyDeal, s: VyState, u: VyUnit): void {
  const F = VY_FOES[u.k]!, L = deal.rules;
  const hp = Math.trunc((Math.trunc((F.hp * L.hp * deal.map.net.even) / 10000) * (100 + L.ramp * s.wave)) / 100);
  const v = Math.trunc((Math.trunc((F.speed * VY_U * L.pace) / 100) * (deal.twist.id === T_WIND ? 110 : 100) * (u.k === HELI ? 100 : deal.map.net.pace)) / (10000 * VY_TPS));
  const f: VyRaider = { id: s.nextId++, k: u.k, up: 0, d: 0, v, x: 0, y: 0, hp, max: hp, lane: u.lane, chill: 0, slow: 0, brittle: 0, burn: 0, hot: 0, wild: 0, stun: 0, calm: 0, tar: 0, tarSlow: 0, acid: 0, held: 0, cover: 0, heal: 0 };
  place(deal, f);
  s.foes.push(f);
}
function fell(deal: VyDeal, s: VyState, f: VyRaider): void {
  const F = VY_FOES[f.k]!, L = deal.rules;
  s.stopped += F.weight;
  let coins = 0;
  if (s.wave < VY_WAVES - 1) {
    // The last wave pays nothing, so the coins left are coins held back.
    let pay = F.pay * L.pay;
    if (deal.twist.id === T_WIND) pay = Math.trunc((pay * 150) / 100);
    if (deal.twist.id === T_BOUNTY && deal.twist.foe === f.k) pay *= 3;
    let extra = 0;
    fitOf(deal, s).forEach((q, i) => {
      if (!q || !q.salvage) return;
      const dx = deal.spots[i]!.x - f.x, dy = deal.spots[i]!.y - f.y;
      if (dx * dx + dy * dy <= q.r2) extra = Math.max(extra, q.salvage);
    });
    s.purse += pay * (1 + extra);
    coins = Math.trunc(s.purse / 1000);
    s.purse -= coins * 1000;
    s.coins += coins;
  }
  note(s, N_FELL, f.k, f.x, f.y, coins, f.id);
}
/** Takes `d` hundredths off a raider (`burn`: fire and acid, which armour and shields do nothing about). */
function hurt(deal: VyDeal, s: VyState, f: VyRaider, d: number, pierce: boolean, burn: boolean): void {
  if (f.hp <= 0) return;
  let hit = d;
  const armour = VY_FOES[f.k]!.armour;
  if (!burn && armour && !pierce && f.acid <= 0) hit = Math.max(Math.trunc(hit / 10), hit - Math.trunc((armour * (200 + deal.rules.ramp * s.wave)) / 200));
  if (f.cover && !burn) hit >>= 1;
  if (f.brittle > 0 && f.chill > 0) hit = Math.trunc((hit * (100 + f.brittle)) / 100);
  f.hp -= hit;
  if (!burn) note(s, N_HIT, f.id, f.x, f.y, f.cover);
  if (f.hp <= 0) fell(deal, s, f);
}
const near2 = (a: { x: number; y: number }, b: { x: number; y: number }): number => (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y);
/** Ticks to the base at its own pace. */
const toGo = (deal: VyDeal, f: VyRaider): number => Math.trunc((lineOf(deal, f).len - f.d) / f.v);

/** Percent of its pace a raider keeps in the ford's water. */
export const VY_WADE = 40;
const QUEUE = 8 * VY_U;
function walk(deal: VyDeal, s: VyState): void {
  // The one nearest the base first; at the bridge, in the order they came up to it.
  s.foes.sort((a, b) => toGo(deal, a) - toGo(deal, b) || a.id - b.id);
  const order: [number, VyRaider][] = [];
  if (s.up) {
    for (const f of s.foes) {
      if (f.k === HELI || f.up) continue;
      const w = deal.map.ways[deal.way[f.k]!]!;
      if (w.gate >= 0 && f.d <= w.gate) order.push([w.gate - f.d, f]);
    }
    order.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id);
  }
  let ahead = 0;
  const room = new Map<VyRaider, number>();
  for (const [gap, f] of order) {
    const w = deal.map.ways[deal.way[f.k]!]!;
    // One that will turn off for the ford takes no place in the queue.
    if (VY_FOES[f.k]!.light && w.up && f.d < w.turn) continue;
    const stand = w.gate - (ahead >> 1) * QUEUE;
    room.set(f, stand);
    if (gap <= 46 * VY_U + (ahead >> 1) * QUEUE) ahead += 1;
  }
  for (const f of s.foes) {
    if (f.hp <= 0) continue;
    if (f.burn > 0) {
      f.burn -= 1;
      hurt(deal, s, f, Math.trunc((f.hot * (f.tar > 0 ? 2 : 1)) / VY_TPS), false, true);
      if (f.hp <= 0) continue;
    }
    if (f.heal && f.hp < f.max) f.hp = Math.min(f.max, f.hp + f.heal);
    let slow = 0;
    if (f.chill > 0) {
      f.chill -= 1;
      slow = f.slow;
    }
    if (f.tar > 0) {
      f.tar -= 1;
      slow = Math.max(slow, f.tarSlow);
    }
    if (f.acid > 0) f.acid -= 1;
    if (f.calm > 0) f.calm -= 1;
    let go = Math.trunc((f.v * (100 - slow)) / 100);
    if (f.stun > 0) {
      f.stun -= 1;
      go = 0;
    }
    f.held = 0;
    if (f.k !== HELI) {
      const w = deal.map.ways[deal.way[f.k]!]!, water = f.up ? w.wadeUp : w.wadeDown;
      if (f.d > water[0] && f.d < water[1]) go = Math.trunc((go * VY_WADE) / 100);
    }
    if (f.k !== HELI && !f.up) {
      const w = deal.map.ways[deal.way[f.k]!]!;
      if (s.up && w.up && VY_FOES[f.k]!.light && f.d <= w.turn && f.d + go > w.turn) {
        f.up = 1;
        note(s, N_TURN, f.k, f.x, f.y, f.id);
      } else {
        const stand = room.get(f);
        if (stand !== undefined && f.d + go > stand) {
          go = Math.max(0, stand - f.d);
          if (!go) f.held = 1;
        }
      }
    }
    f.d += go;
    place(deal, f);
    if (f.d >= endOf(deal, f)) {
      f.hp = 0;
      const h = VY_FOES[f.k]!.hurts;
      s.hp = Math.max(0, s.hp - h);
      s.leaked += 1;
      note(s, N_LEAK, f.k, f.x, f.y, h, f.id);
    }
  }
}

const SHELL_TICKS = 33, TAR_TICKS = 27;
function shoot(deal: VyDeal, s: VyState, g: VyGun, q: VyStats, i: number): void {
  if (g.cool > 0) {
    g.cool -= q.rate;
    if (g.cool > 0) return;
  }
  const p = deal.spots[i]!;
  const list: VyRaider[] = [];
  for (const f of s.foes) if (f.hp > 0 && (q.air || f.k !== HELI) && f.y > -4 * VY_U && near2(f, p) <= q.r2) list.push(f);
  if (!list.length) {
    g.cool = 0;
    return;
  }
  let m = list[0]!;
  if (g.k === LANCE) {
    for (const f of list) if (f.hp > m.hp) m = f;
  } else if (g.k === MORTAR || g.k === TAR) {
    const b2 = q.blast * q.blast;
    let best = -1;
    for (const f of list) {
      let n = 0;
      for (const o of s.foes) if (o.hp > 0 && (o.k !== HELI || q.air) && near2(o, f) < b2) n += Math.min(o.hp, g.k === TAR ? 3000 : q.dmg);
      if (g.k === TAR && f.tar > 0) n = Math.trunc((n * 3) / 10);
      if (n > best) {
        best = n;
        m = f;
      }
    }
  } else if (g.k === FLAME) {
    let best = -1;
    for (const f of list) {
      const n = (f.burn > 36 ? 0 : 2000) + (f.tar > 0 ? 1000 : 0) + Math.trunc(60000 / (60 + toGo(deal, f)));
      if (n > best) {
        best = n;
        m = f;
      }
    }
  } else {
    let best = toGo(deal, m);
    for (const f of list) {
      const t = toGo(deal, f);
      if (t < best) {
        best = t;
        m = f;
      }
    }
  }
  g.ax = m.x;
  g.ay = m.y;
  g.cool += q.every * 100;
  if (g.cool < 0) g.cool = q.every * 100;
  const dx = m.x - p.x, dy = m.y - p.y, far = Math.max(1, isqrt(dx * dx + dy * dy));
  if (g.k === BOLT) {
    note(s, N_BOLT, i, m.x, m.y, m.k === HELI ? 1 : 0);
    hurt(deal, s, m, q.dmg, q.pierce, false);
  } else if (g.k === LANCE) {
    if (q.skewer) {
      const end = Math.trunc((q.range * 115) / 100), wide = 13 * VY_U;
      for (const f of s.foes) {
        if (f.hp <= 0) continue;
        const ax = f.x - p.x, ay = f.y - p.y, on = Math.trunc((ax * dx + ay * dy) / far), off = Math.trunc((ax * dy - ay * dx) / far);
        if (on > 0 && on < end && off < wide && off > -wide) hurt(deal, s, f, q.dmg, true, false);
      }
      note(s, N_LANCE, i, p.x + Math.trunc((dx * end) / far), p.y + Math.trunc((dy * end) / far), 1);
    } else {
      note(s, N_LANCE, i, m.x, m.y, 0, m.k === HELI ? 1 : 0);
      hurt(deal, s, m, q.dmg, true, false);
    }
  } else if (g.k === MORTAR || g.k === TAR) {
    // Aimed a little short of where a fast one will be.
    const T = g.k === TAR ? TAR_TICKS : SHELL_TICKS, still = m.held || m.stun > 0;
    const go = still ? 0 : Math.trunc((m.v * (100 - (m.chill > 0 ? m.slow : 0)) * T * 7) / 1000);
    vyAt(lineOf(deal, m), Math.min(lineOf(deal, m).len, m.d + go), m.lane, spot);
    s.shells.push({ tar: g.k === TAR ? 1 : 0, x: spot.x, y: spot.y, t: T, of: T, from: i, r: q.blast, dmg: q.dmg, air: q.air ? 1 : 0, slow: q.slow, stays: q.stays, acid: q.acid ? 1 : 0 });
    note(s, N_THUMP, i, g.k === TAR ? 1 : 0);
  } else if (g.k === ARC) {
    let at = m, d = q.dmg;
    const hit = [m];
    let fx = p.x, fy = p.y;
    for (let n = 0; n <= q.jumps; n++) {
      const cold = at.chill > 0;
      note(s, N_ARC, n ? -1 : i, fx, fy, at.x, at.y);
      fx = at.x;
      fy = at.y;
      hurt(deal, s, at, cold ? d * 2 : d, false, false);
      if (q.stun && at.calm <= 0) {
        at.stun = q.stun;
        at.calm = 120;
      }
      let next: VyRaider | null = null, near = q.reach * q.reach;
      for (const f of s.foes) {
        if (f.hp <= 0 || hit.includes(f)) continue;
        const e = near2(f, at);
        if (e < near) {
          near = e;
          next = f;
        }
      }
      if (!next) break;
      hit.push(next);
      at = next;
      d = Math.trunc((d * 9) / 10);
    }
  } else if (g.k === FLAME) {
    for (const f of list) {
      const ax = f.x - p.x, ay = f.y - p.y, l = Math.max(1, isqrt(ax * ax + ay * ay));
      // Everyone in a cone about the aim.
      if ((ax * dx + ay * dy) * 5 <= 4 * l * far) continue;
      f.hot = f.burn > 0 ? Math.max(f.hot, q.dmg) : q.dmg;
      f.burn = 120;
      if (q.wild) f.wild = 1;
    }
    note(s, N_FLAME, i, m.x, m.y, g.path === 0 ? 1 : 0);
  } else if (g.k === FROST) {
    for (const f of list) {
      f.slow = f.chill > 0 ? Math.max(q.slow, f.slow) : q.slow;
      f.brittle = f.chill > 0 ? Math.max(f.brittle, q.brittle) : q.brittle;
      f.chill = 42;
      hurt(deal, s, f, q.dmg, false, false);
    }
    note(s, N_FROST, i);
  }
}

/** One tick on the state itself (the players' look-ahead; `vyStep` works on a copy). */
export function vyAdvance(deal: VyDeal, s: VyState, ev: ArcadeInputEvent | null): void {
  if (s.ended) return;
  s.tick += 1;
  if (s.notes.length && s.notes[0]![0] < s.tick - NOTE_LIFE) s.notes = s.notes.filter((n) => n[0] >= s.tick - NOTE_LIFE);
  if (ev && ev.k === VY_INPUT) {
    if (vyAct(deal, s, ev.a, ev.b, ev.c)) s.acts += 1;
    else s.rejects += 1;
  }
  if (s.tick >= VY_RUN_TICKS) return end(s, 3);
  if (s.up && s.lift < 24) s.lift += 3;
  else if (!s.up && s.lift > 0) s.lift -= 3;
  if (s.phase === PLAN) {
    s.early = 0;
    s.left -= 1;
    if (s.left <= 0) march(deal, s);
    return;
  }
  const wave = deal.waves[s.wave]!;
  s.fight += 1;
  while (s.due < wave.units.length && wave.units[s.due]!.at <= s.fight) enter(deal, s, wave.units[s.due++]!);
  if (s.up) {
    s.winch -= 1;
    if (s.winch <= 0) {
      s.up = 0;
      note(s, N_DROP);
    }
  }
  // Who walks beside a shield or a medic.
  if (s.fight % 6 === 0) {
    const sh = s.foes.filter((f) => f.k === SHIELD), md = s.foes.filter((f) => f.k === MEDIC);
    const mend = Math.trunc((1300 * (100 + deal.rules.ramp * s.wave)) / (100 * VY_TPS));
    for (const f of s.foes) {
      const walks = f.k !== HELI;
      f.cover = walks && sh.some((q) => q !== f && near2(q, f) < BESIDE2) ? 1 : 0;
      f.heal = walks && md.some((q) => q !== f && near2(q, f) < BESIDE2) ? mend : 0;
    }
  }
  if (s.pools.length) {
    for (const p of s.pools) {
      p.life -= 1;
      for (const f of s.foes) {
        if (f.k === HELI || f.hp <= 0 || near2(p, f) >= p.r * p.r) continue;
        f.tar = 72;
        f.tarSlow = p.slow;
        if (p.acid) f.acid = 72;
        if (p.dmg) hurt(deal, s, f, Math.trunc(p.dmg / VY_TPS), false, true);
      }
    }
    s.pools = s.pools.filter((p) => p.life > 0);
  }
  walk(deal, s);
  if (s.shells.length) {
    let landed = false;
    for (const q of s.shells) {
      q.t -= 1;
      if (q.t > 0) continue;
      landed = true;
      if (q.tar) s.pools.push({ x: q.x, y: q.y, r: q.r, life: q.stays, slow: q.slow, acid: q.acid, dmg: q.dmg });
      else {
        const r2 = (q.r + 5 * VY_U) * (q.r + 5 * VY_U);
        for (const f of s.foes) if (f.hp > 0 && (f.k !== HELI || q.air) && near2(f, q) < r2) hurt(deal, s, f, q.dmg, false, false);
      }
      note(s, q.tar ? N_SPLAT : N_BOOM, q.x, q.y, q.r);
    }
    if (landed) s.shells = s.shells.filter((q) => q.t > 0);
  }
  const stats = fitOf(deal, s);
  for (let i = 0; i < s.guns.length; i++) {
    const g = s.guns[i];
    if (g && stats[i]!.every) shoot(deal, s, g, stats[i]!, i);
  }
  if (s.fight % 16 === 0)
    for (const a of s.foes)
      if (a.wild && a.burn > 0 && a.hp > 0)
        for (const b of s.foes)
          if (b !== a && b.k !== HELI && b.hp > 0 && b.burn <= 0 && near2(a, b) < (26 * VY_U) ** 2) {
            b.burn = 120;
            b.hot = Math.trunc((a.hot * 8) / 10);
            b.wild = 1;
          }
  if (s.foes.some((f) => f.hp <= 0)) s.foes = s.foes.filter((f) => f.hp > 0);
  if (s.hp <= 0) return end(s, 2);
  if (s.due < wave.units.length || s.foes.length) return;
  // The wave is over.
  const lost = s.mark - s.hp;
  if (!lost) s.saved += s.early;
  s.out.push([s.early, lost]);
  note(s, N_CLEAR, s.wave, lost, s.early);
  s.early = 0;
  s.shells = [];
  s.pools = [];
  s.up = 0;
  if (s.wave === VY_WAVES - 1) return end(s, 1);
  s.coins += deal.rules.wage;
  s.wave += 1;
  s.phase = PLAN;
  s.left = deal.rules.pause;
  if (deal.twist.id === T_SAVINGS) s.coins += Math.trunc(s.coins / 4);
}
function end(s: VyState, how: number): void {
  s.ended = how;
  s.endTick = s.tick;
}
export function vyStep(state: VyState, ev: ArcadeInputEvent | null): VyState {
  if (state.ended) return state;
  const s = vyCopy(state);
  vyAdvance(vyDealOf(s), s, ev);
  return s;
}

/* ================================ The score ================================ */

/** The base's health on a straight line: its points for the share kept. */
export const VY_BAND_CURVE = bandCurve([0, 1], [0, 100]);
export const VY_STD: StdSpec = {
  field: "outpostRev",
  rev: OUTPOST_REV_VALLEYS,
  parts: [
    { key: "core", label: "Base health", max: 100, how: "health the base has left", of: VY_BASE },
    { key: "stopped", label: "Enemies stopped", max: 60, how: "every enemy, big ones count more" },
    { key: "coins", label: "Coins left", max: 20, how: "coins unspent when the last wave is held" },
    { key: "early", label: "Sent early", max: 20, how: "waves you start early and hold without a scratch" },
  ],
};
/** Ticks sent early for the full part: half of every pause after the first. */
export const vyEarlyFull = (L: VyRules): number => Math.trunc(((VY_WAVES - 1) * L.pause) / 2);
export function vyPoints(s: VyState): { base: number; stopped: number; coins: number; early: number } {
  const deal = vyDealOf(s), L = deal.rules;
  return {
    // Health pays for the waves seen off so far, so a round left early is never paid for a base nobody had yet attacked. At the
    // buzzer with the base standing it pays in full.
    base: stdLine(100, s.hp * (s.ended === 3 ? VY_WAVES : s.out.length), VY_BASE * VY_WAVES),
    stopped: stdLine(60, s.stopped, deal.weight),
    coins: s.ended === 1 ? stdLine(20, s.coins, L.keep) : 0,
    early: stdLine(20, s.saved, vyEarlyFull(L)),
  };
}
export function vyParts(s: VyState): StdPart[] {
  const deal = vyDealOf(s), p = vyPoints(s), L = deal.rules;
  return [
    stdPart(VY_STD, "core", p.base, `${s.hp} of ${VY_BASE}`),
    stdPart(VY_STD, "stopped", p.stopped, `${Math.trunc((100 * s.stopped) / Math.max(1, deal.weight))}%`),
    stdPart(VY_STD, "coins", p.coins, `${s.coins} of ${L.keep}`),
    stdPart(VY_STD, "early", p.early, `${Math.trunc(s.saved / VY_TPS)} s of ${Math.trunc(vyEarlyFull(L) / VY_TPS)}`),
  ];
}
/** A run with no accepted touch scores 0. */
export const vyScore = (s: VyState): number => stdFinal(stdSum(vyParts(s)), s.acts > 0);

/* ================================ Checkpoints and the game ================================ */

export interface VyCheckpoint {
  tick: number;
  coins: number;
  ended: number;
  checksum: number;
}
export function vyCheckpoint(s: VyState): VyCheckpoint {
  const flat = [3, s.tick, s.phase, s.left, s.wave, s.coins, s.purse, s.hp, s.due, s.fight, s.up, s.winch, s.lift, s.stopped, s.saved, s.early, s.leaked, s.built, s.acts, s.rejects, s.ended];
  for (const g of s.guns) if (g) flat.push(g.k, g.path, g.tier, g.cool, g.paid, g.fresh); else flat.push(-1);
  for (const f of s.foes) flat.push(f.id, f.k, f.up, f.d, f.hp, f.chill, f.slow, f.brittle, f.burn, f.hot, f.stun, f.tar, f.tarSlow, f.acid, f.held, f.cover, f.heal);
  for (const q of s.shells) flat.push(q.x, q.y, q.t, q.from);
  for (const q of s.pools) flat.push(q.x, q.y, q.life);
  return { tick: s.tick, coins: s.coins, ended: s.ended, checksum: hashInts(flat) };
}
const RANGES = [inputRange(VY_INPUT, [1, 5], [0, 9], [0, 7])];
const games = new Map<VyLevel, ArcadeGame<VyState, ArcadeInputEvent | null>>();
export function vyGameFor(level: VyLevel): ArcadeGame<VyState, ArcadeInputEvent | null> {
  let g = games.get(level);
  if (!g) {
    g = { key: "outpost", runTicks: VY_RUN_TICKS, init: (seed) => vyStart(vyDeal(seed, level)), step: vyStep, isOver: (s) => s.ended !== 0, score: vyScore, draw: () => {}, inputRanges: RANGES };
    games.set(level, g);
  }
  return g;
}
