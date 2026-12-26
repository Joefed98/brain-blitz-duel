/**
 * Outpost, outpostRev 2 (22 Dec 2026; docs/gameplay/games/outpost.md Stage 1, docs/arcade-standard/outpost.md
 * "outpostRev 2"): The Crossing. Two roads meet at a junction and run on to the core as one. The sim is outpost.ts's; this
 * file holds what the stamp changes, as data and small rules outpost.ts reads through the deal:
 *
 *  - the map, with its sockets dealt from predetermined sets, and Expert's branch that misses the junction;
 *  - the towers' balance (OP_X): every upgrade path does something of its own all the time, not only in its special;
 *  - the deal: every wave has a theme (a swarm, a rush, an armoured column, a flight, a shield wall), one or two themes
 *    lead a deal, and the strip's three waves show them, so what is coming should choose the towers and the paths;
 *  - calling early: +20 coins as before, and points where the last wave is still really on the road (opOverlap) and
 *    the called wave is then destroyed to the last orb;
 *  - the score: enemies destroyed 120 (weighted by kind over the deal's whole roster), hearts kept 40 (the page’s "Core health"), early waves
 *    defended 40. No coin part; coins are only for building.
 *
 * A deal is only waves: no plan runs when it is dealt. Rooms deal seeds whose stored run the server grades exactly 200
 * (scripts/outpost-crossing-deal.ts). Integer only.
 */
import { stdFinal, stdPart, stdRoundOnce, type StdPart, type StdSpec } from "./arcadeStandard";
import { OP_CROSSING_DATA } from "./outpostCrossing.data";
import type { OpLevel, OpLevelRules, OpOrbDeal } from "./outpost";

/** Kinds of orb (outpost.ts OP_GRUNT…): grunt, runner, armoured, flyer, shielded. */
const G = 0, R = 1, A = 2, F = 3, S = 4;
const U = 1024;
const m = (metres: number) => Math.round(metres * U);

/* ============================== Trial values, for Joe's tuning ============================== */

/** The towers. Pairs are [first path, second path]; `hundredths` multiply. */
export interface OpBalance {
  /** Bolt: a shot's damage, to an armoured orb; Lance's, the same to both. Arc: the jumps a shot makes, their reach, %. */
  bolt: number;
  boltArmour: number;
  lance: number;
  arcJumps: number;
  arcReach: number;
  arcPct: number;
  chain: number;
  chainHits: readonly [plain: number, arc: number];
  lanceChain: number;
  /** Frost: chip damage, pace in hundredths (plain, Glacier); Freeze's reach (hundredths of the range) and ticks. */
  frost: number;
  slow: readonly [plain: number, glacier: number];
  freezeReach: readonly [plain: number, glacier: number];
  freezeTicks: readonly [plain: number, glacier: number];
  /** An orb frozen by Shatter takes this many times the damage, and its armour counts for nothing. */
  shatter: number;
  /** Mortar: a shell's damage and radius; to an armoured orb, hundredths. */
  shell: number;
  splash: number;
  shellArmourPct: number;
  /** Cluster: each shell bursts in this many places along the road, this far apart, each for this much. */
  bursts: number;
  burstStep: number;
  burst: number;
  /** Skyburst reaches flyers: its damage to one, hundredths of a shell's. */
  skyPct: number;
  barrage: number;
  barrageR: readonly [plain: number, cluster: number];
  /** Each special's ticks to fill again (Chain, Freeze, Barrage), and a Shatter Frost's. */
  cooldown: readonly [chain: number, freeze: number, barrage: number];
  shatterCooldown: number;
}
export const OP_X: OpBalance = {
  bolt: 9, boltArmour: 3, lance: 14, arcJumps: 3, arcReach: m(1.25), arcPct: 100, chain: 100, chainHits: [4, 7], lanceChain: 170,
  frost: 3, slow: [55, 45], freezeReach: [140, 190], freezeTicks: [160, 260], shatter: 2,
  shell: 16, splash: m(0.85), shellArmourPct: 50, bursts: 3, burstStep: m(0.95), burst: 14, skyPct: 170,
  barrage: 80, barrageR: [m(1.0), m(1.7)], cooldown: [18 * 60, 20 * 60, 22 * 60], shatterCooldown: 14 * 60,
};

/** A tower's cooldown on this stamp (kind 1 on path 1 is a Shatter Frost). */
export const opCrossingCooldown = (kind: number, path: number): number => (kind === 1 && path === 1 ? OP_X.shatterCooldown : OP_X.cooldown[kind]!);

/** What an orb is worth in the score, by kind (grunt, runner, armoured, flyer, shielded). */
export const OP_X_WEIGHT = [2, 2, 4, 3, 4] as const;
/** Calling early: the coins; the share of the last wave (by weight, %) and the orbs that must still be on the road. */
export const OP_X_SEND_COINS = 20;
export const OP_X_OVERLAP_PCT = 35;
export const OP_X_OVERLAP_ORBS = 3;
/** Points: each heart, each early wave defended, and how many of those count. */
export const OP_X_KILLS_MAX = 120;
export const OP_X_HEART = 10;
export const OP_X_EARLY = 10;
export const OP_X_EARLY_MAX = 4;

type Theme = "march" | "swarm" | "rush" | "column" | "flight" | "wall" | "siege";
/** Each theme's orbs by weight (they add up to 100), and the gap between them in hundredths of the level's. */
export const OP_X_THEMES: Readonly<Record<Theme, { mix: readonly (readonly [number, number])[]; spacing: number }>> = {
  march: { mix: [[G, 100]], spacing: 100 },
  swarm: { mix: [[G, 75], [R, 25]], spacing: 60 },
  rush: { mix: [[R, 75], [G, 25]], spacing: 80 },
  column: { mix: [[A, 70], [G, 30]], spacing: 100 },
  flight: { mix: [[F, 75], [R, 25]], spacing: 90 },
  wall: { mix: [[S, 70], [G, 30]], spacing: 90 },
  siege: { mix: [[A, 45], [S, 55]], spacing: 100 },
};

export interface OpCrossingRules extends OpLevelRules {
  /** Each wave's weight (OP_X_WEIGHT) in orbs. */
  budget: readonly number[];
  /** The themes a deal can lead with, and the ones its other waves can take. */
  leads: readonly Theme[];
  others: readonly Theme[];
  /** Sockets, and whether a wave comes down one road only (Easy) or both. */
  oneRoad: boolean;
  /** Coins an orb pays, for each point of its weight. */
  pay: number;
}
const rules = (r: Omit<OpCrossingRules, "mix" | "waves">): OpCrossingRules => ({ ...r, mix: [], waves: r.budget.length });
export const OP_X_LEVELS: Readonly<Record<OpLevel, OpCrossingRules>> = {
  easy: rules({ budget: [10, 14, 18, 22, 26, 30], leads: ["swarm", "rush"], others: ["march", "swarm", "rush"], oneRoad: true, pay: 5, gap: 840, spacing: 40, pace: 130, coins: 150, hp: 100, ramp: 60 }),
  normal: rules({ budget: [10, 14, 18, 22, 26, 30, 34, 38], leads: ["swarm", "rush", "column"], others: ["march", "swarm", "rush", "column"], oneRoad: false, pay: 5, gap: 630, spacing: 32, pace: 150, coins: 150, hp: 90, ramp: 92 }),
  hard: rules({ budget: [12, 16, 20, 24, 27, 30, 33, 36, 39, 42], leads: ["swarm", "column", "flight"], others: ["swarm", "rush", "column", "flight"], oneRoad: false, pay: 4, gap: 510, spacing: 30, pace: 160, coins: 210, hp: 70, ramp: 45 }),
  expert: rules({ budget: [12, 16, 20, 23, 26, 29, 32, 35, 38, 40, 42, 44], leads: ["swarm", "column", "flight", "wall"], others: ["swarm", "rush", "column", "flight", "wall", "siege"], oneRoad: false, pay: 4, gap: 400, spacing: 26, pace: 168, coins: 220, hp: 62, ramp: 34 }),
};

/** The tray's words for each path (the sim's paths in order: Arc, Lance; Glacier, Shatter; Cluster, Skyburst). */
export const OP_X_PATH_WHAT = [["Jumps to 3 more", "Pierces armour"], ["Slows, holds more", "Frozen take ×2"], ["Three blasts", "Hits flyers"]] as const;

/** A level's settings in one line each (the level registry mirrors it; outpost-crossing-check). */
export function crossingLevelSettings(level: OpLevel) {
  const { budget, gap, spacing, pace, coins, hp, ramp, pay } = OP_X_LEVELS[level];
  return { waves: budget.length, gates: 2, pads: OP_CROSSING_SETS[level][0]!.length, hp, ramp, pace, gap, spacing, coins, pay };
}

/* ============================== The map ============================== */

/** The sockets a deal can have (numbers into OP_CROSSING_DATA.pads): four sets a level, the same for everyone in a room. */
export const OP_CROSSING_SETS: Readonly<Record<OpLevel, readonly (readonly number[])[]>> = {
  easy: [[0, 1, 2, 5, 6, 7, 9], [0, 1, 3, 4, 6, 8, 10], [1, 2, 3, 4, 5, 7, 9], [0, 3, 5, 6, 7, 8, 9]],
  normal: [[0, 1, 2, 5, 6, 7, 9], [0, 1, 3, 4, 6, 8, 10], [1, 2, 3, 4, 5, 7, 9], [0, 3, 5, 6, 7, 8, 9]],
  hard: [[0, 1, 2, 4, 5, 6, 7, 9], [0, 1, 2, 3, 4, 6, 8, 10], [1, 2, 3, 4, 5, 6, 7, 9], [0, 1, 3, 5, 6, 7, 8, 9]],
  expert: [[0, 1, 2, 4, 5, 6, 7, 9], [0, 1, 2, 3, 4, 6, 7, 9], [1, 2, 3, 4, 5, 6, 7, 9], [0, 1, 3, 4, 5, 6, 9, 10]],
};
export type OpCrossingKey = `crossing-${OpLevel}-${number}`;
export const isCrossingKey = (key: string): key is OpCrossingKey => key.startsWith("crossing-");

/** The Crossing as outpost.ts's map data: Expert has the branch, Hard and Expert the flyers' lines. */
export function crossingMapData(key: OpCrossingKey) {
  const [, level, set] = key.split("-") as [string, OpLevel, string];
  const D = OP_CROSSING_DATA;
  const branch = level === "expert";
  const flies = level === "hard" || level === "expert";
  const ground = [D.west, D.east, ...(branch ? [D.branch] : [])];
  return {
    paths: [...ground, ...(flies ? D.flown : [])],
    pathGate: [0, 1, ...(branch ? [1] : []), ...(flies ? [0, 1] : [])],
    flown: flies ? [ground.length, ground.length + 1] : [],
    pads: OP_CROSSING_SETS[level][Number(set)]!.map((k) => D.pads[k]!),
    gates: D.gates,
    core: D.core,
  };
}

/* ============================== The deal ============================== */

export interface OpCrossingWaves {
  mapKey: OpCrossingKey;
  leads: readonly Theme[];
  themes: readonly Theme[];
  orbs: OpOrbDeal[];
  strip: (readonly [number, number])[][];
  waveSpan: number[];
  /** Each wave's weight in the score, and the deal's. */
  weight: number[];
  roster: number;
}

/** A deal's map and waves from its seeded stream (`draw(n)`: 0 to n − 1). Health is `hp` of the kinds' own (outpost.ts). */
export function dealCrossing(level: OpLevel, draw: (n: number) => number, hp: readonly number[], shield: readonly number[]): OpCrossingWaves {
  const L = OP_X_LEVELS[level];
  const mapKey: OpCrossingKey = `crossing-${level}-${draw(OP_CROSSING_SETS[level].length)}`;
  const branch = level === "expert";
  const flown = branch ? 3 : 2;
  const pick = <T,>(list: readonly T[]) => list[draw(list.length)]!;
  const lead = pick(L.leads);
  const second = pick(L.leads.filter((t) => t !== lead));
  const themes: Theme[] = [];
  const orbs: OpOrbDeal[] = [];
  const strip: (readonly [number, number])[][] = [];
  const waveSpan: number[] = [];
  const weight: number[] = [];
  L.budget.forEach((budget, w) => {
    // Wave 1 is grunts; wave 2 the lead, so the first forecast already shows it; then half the lead, a quarter its second.
    const d = draw(4);
    const theme: Theme = w === 0 ? "march" : w === 1 || d < 2 ? lead : d === 2 ? second : pick(L.others);
    themes.push(theme);
    const T = OP_X_THEMES[theme];
    const count = new Map<number, number>();
    T.mix.forEach(([ty, share], i) => count.set(ty, Math.max(i === 0 ? 2 : 1, Math.trunc((budget * share) / 100 / OP_X_WEIGHT[ty]!))));
    strip.push([...count.entries()]);
    const list = [...count.entries()].flatMap(([ty, n]) => new Array<number>(n).fill(ty));
    for (let i = list.length - 1; i > 0; i--) {
      const j = draw(i + 1);
      [list[i], list[j]] = [list[j]!, list[i]!];
    }
    const road = draw(2);
    const ramp = L.hp + L.ramp * w;
    let at = 0;
    list.forEach((ty, i) => {
      if (i > 0) at += Math.trunc((L.spacing * T.spacing) / 100) - 4 + draw(9);
      const side = L.oneRoad ? road : draw(2);
      const path = ty === F ? flown + side : side === 1 && branch && draw(3) === 0 ? 2 : side;
      orbs.push({ ty, wave: w, path, at, hp: Math.trunc((hp[ty]! * ramp) / 100), shield: Math.trunc((shield[ty]! * ramp) / 100) });
    });
    waveSpan.push(at);
    weight.push(list.reduce((t, ty) => t + OP_X_WEIGHT[ty]!, 0));
  });
  return { mapKey, leads: [lead, second], themes, orbs, strip, waveSpan, weight, roster: weight.reduce((t, w) => t + w, 0) };
}

/* ============================== Calling early ============================== */

interface Deal {
  orbs: readonly OpOrbDeal[];
  rules: OpLevelRules;
  x?: OpCrossingWaves;
}
interface Run {
  st: readonly number[];
  wv: number;
}

/**
 * Whether a wave called now would overlap the attack under way: the orbs of earlier waves on the road (out of their gates,
 * not destroyed, not at the core) weigh at least OP_X_OVERLAP_PCT % of the last wave and are at least OP_X_OVERLAP_ORBS.
 */
export function opOverlap(deal: Deal, s: Run): boolean {
  if (!deal.x || s.wv < 1) return false;
  let weight = 0;
  let orbs = 0;
  deal.orbs.forEach((o, i) => {
    if (o.wave >= s.wv || s.st[i] !== 1) return;
    weight += OP_X_WEIGHT[o.ty]!;
    orbs += 1;
  });
  return orbs >= OP_X_OVERLAP_ORBS && 100 * weight >= OP_X_OVERLAP_PCT * deal.x.weight[s.wv - 1]!;
}

/** Whether calling the next wave now could still pay: a real overlap, and fewer than four such waves called and not lost. */
export function opEarlyScores(deal: Deal, s: Run & { over?: number }): boolean {
  if (!deal.x || !opOverlap(deal, s)) return false;
  const lost = new Set(deal.orbs.filter((_, i) => s.st[i] === 3).map((o) => o.wave));
  let alive = 0;
  for (let w = 0; w < deal.rules.waves; w++) if ((s.over ?? 0) & (1 << w) && !lost.has(w)) alive += 1;
  return alive < OP_X_EARLY_MAX;
}

/* ============================== The score ============================== */

export const OP_X_STD: StdSpec = {
  field: "outpostRev",
  rev: 2,
  parts: [
    { key: "core", label: "Enemies destroyed", max: OP_X_KILLS_MAX, how: "an even share of every enemy the waves bring; armoured and shielded ones count double, flyers one and a half" },
    { key: "health", label: "Hearts kept", max: OP_X_HEART * 4, how: "10 for each heart you still have" },
    { key: "early", label: "Early waves defended", max: OP_X_EARLY * OP_X_EARLY_MAX, how: `10 for each wave called while at least ${OP_X_OVERLAP_PCT} % of the last one was still on the road, once you destroy all of it; four count` },
  ],
};

export interface OpCrossingTally {
  /** The weight destroyed, of the roster's. */
  kills: number;
  roster: number;
  /** Waves every orb of which was destroyed; and those of them that were called on a real overlap. */
  held: number;
  early: number;
  total: number;
}
export function opCrossingTally(deal: Deal, s: Run & { over?: number }): OpCrossingTally {
  const N = deal.rules.waves;
  const whole = new Array<boolean>(N).fill(true);
  let kills = 0;
  deal.orbs.forEach((o, i) => {
    if (s.st[i] === 2) kills += OP_X_WEIGHT[o.ty]!;
    else whole[o.wave] = false;
  });
  const early = whole.filter((ok, w) => ok && (s.over ?? 0) & (1 << w)).length;
  return { kills, roster: deal.x!.roster, held: whole.filter(Boolean).length, early, total: N };
}

export function opCrossingParts(deal: Deal, s: Run & { over?: number; hearts: number }): StdPart[] {
  const t = opCrossingTally(deal, s);
  const hearts = Math.max(0, Math.min(4, s.hearts));
  const count = Math.min(OP_X_EARLY_MAX, t.early);
  const r = stdRoundOnce([
    { max: OP_X_KILLS_MAX, got: t.kills, of: t.roster },
    { max: OP_X_HEART * 4, got: hearts, of: 4 },
    { max: OP_X_EARLY * OP_X_EARLY_MAX, got: count, of: OP_X_EARLY_MAX },
  ]);
  return [
    stdPart(OP_X_STD, "core", r.points[0]!, `${Math.trunc((100 * t.kills) / t.roster)} % of them`),
    stdPart(OP_X_STD, "health", r.points[1]!, hearts === 4 ? "all four hearts" : `${hearts} of 4 hearts`),
    stdPart(OP_X_STD, "early", r.points[2]!, `${t.early} of ${OP_X_EARLY_MAX} waves`),
  ];
}
export const opCrossingScore = (parts: readonly StdPart[], acted: boolean): number => stdFinal(parts.reduce((t, p) => t + p.points, 0), acted);
