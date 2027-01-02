/**
 * Wavefront wavRev 19 (22 Dec 2026; docs/gameplay/games/wavefront.md, docs/arcade-standard/wavefront.md "wavRev 19"):
 * break the formations and defeat the mothership.
 *
 *  - Five waves, the gunship after the third, the mothership after the fifth, in 90 s. The ship follows the finger and
 *    fires on its own. Held a second and let go, it fires a heavy blast (through up to three ships, breaking armour and
 *    shields) and pulses: enemy bolts just around the ship turn back for two damage.
 *  - Linked leaders: their ships are shielded from plain bolts, or carry a plate each, or dive together, or fire faster,
 *    until the leader falls. Dives, pincers, barricades and volleys are shown before they come.
 *  - A saucer brings reinforcements into the formation's open columns unless it is shot down first; then it drops the
 *    Spread or the one-hit Shield it was showing. Neither pays points.
 *  - The gunship: two cannons that can be shot off, and a core that opens on a clock. The mothership: escorts and
 *    generators, then weapons, then the core. A part shot off stops attacking.
 *  - The run ends when the mothership falls, a formation reaches the ship's line, the last life goes or the clock runs out.
 *
 * Scoring (sums to 200): the waves 20/25/30/35/40, the gunship 20, the mothership 20 (each the share of its hits dealt)
 * and completion speed 10. A hit on the ship never costs points.
 *
 * Every formation, attack, target and opening is drawn from the seed by its own number (`roll`), never by what has been
 * played, so two players meet the same ones. States are WavState (so the drawn world is wavRev 18's) plus `fleet`.
 */
import type { Level } from "@/lib/levels/levels";

import { stdBandParts, stdLine, stdSpeedInt, stdTotal, type StdBreakdown, type StdSpec } from "./arcadeStandard";
import { ARCADE_INPUT_DRAG, clampInt, inputRange, rngValue, type ArcadeGame, type ArcadeInputEvent, type InputRange } from "./engine";
import { bandCurve, type BandParts } from "./scoreBands";
import { isin, TRIG_ONE } from "./trig";
import { FLEET20_LEVELS, FLEET_BODY_19, FLEET_BODY_20, FLEET_BUILD, FLEET_LEVELS, FLEET_TUNING as T, type FleetBody, type FleetLevel } from "./wavefrontFleetTuning";
import type { WavBolt, WavBoss, WavDiver, WavState } from "./wavefront";

export const WAV_REV_FLEET = 19;
/** 2 Jan 2027, the difficulty pass: wavRev 19's game on levels of its own that build through the run. */
export const WAV_REV_BUILD = 20;
/** The stamp rooms deal, and whether a stamp is the fleet's (19 on). */
export const WAV_REV_DEALT = WAV_REV_BUILD;
export const wavFleet = (rev: number | null | undefined): boolean => rev === WAV_REV_FLEET || rev === WAV_REV_BUILD;
/** The boxes the sim hits and the formation's spacing, by stamp: wavRev 20's are the signed picture's. */
export const fleetBody = (rev: number | null | undefined): FleetBody => (rev === WAV_REV_BUILD ? FLEET_BODY_20 : FLEET_BODY_19);
/** A level's settings at a stage of the run: wavRev 19's never change; wavRev 20's move towards `late`. */
export function fleetLevelAt(level: Level, stage: number, rev: number = WAV_REV_DEALT): FleetLevel {
  if (rev < WAV_REV_BUILD) return FLEET_LEVELS[level];
  const lv = FLEET20_LEVELS[level];
  const out: FleetLevel = { ...lv };
  for (const [k, to] of Object.entries(lv.late ?? {}) as [keyof NonNullable<FleetLevel["late"]>, number][]) out[k] = lv[k] + Math.trunc(((to - lv[k]) * FLEET_BUILD[stage]!) / 100);
  return out;
}
export const FLEET_RUN_TICKS = T.runSeconds * 60;

/** Points (agreed, 20–21 Dec 2026): the five waves, the gunship, the mothership, speed. */
export const FLEET_WAVE_POINTS = [20, 25, 30, 35, 40] as const;
export const FLEET_GUNSHIP_POINTS = 20;
export const FLEET_MOTHERSHIP_POINTS = 20;
export const FLEET_SPEED_POINTS = 10;
const WAVE_TOTAL = 150;

export const FLEET_STD: StdSpec = {
  field: "wavRev",
  rev: WAV_REV_FLEET,
  parts: [
    { key: "core", label: "Waves", max: WAVE_TOTAL, how: "20, 25, 30, 35 and 40 for the five waves, by the share of each you destroy" },
    { key: "gunship", label: "Gunship", max: FLEET_GUNSHIP_POINTS, how: "by the share of it you destroy" },
    { key: "mothership", label: "Mothership", max: FLEET_MOTHERSHIP_POINTS, how: "by the share of it you destroy" },
    { key: "speed", label: "Completion speed", max: FLEET_SPEED_POINTS, how: "for defeating the mothership, less the longer you take" },
  ],
};
/**
 * wavRev 20's points. The ships themselves pay less than they did; the rest is for the play: each leader by how many of the ships
 * it leads still stand when it falls, and each fight from wave three on got through without losing a life.
 */
export const FLEET20_POINTS = {
  waves: [20, 20, 15, 10, 10],
  gunship: 5,
  mothership: 20,
  /** The leaders of waves one to four, and each of the last wave's two. */
  leaders: [5, 5, 5, 10, 10, 10],
  /** By stage: waves one to three, the gunship, waves four and five, the mothership. */
  clean: [0, 0, 10, 10, 15, 5, 10],
  speed: 5,
} as const;
/** A leader pays all of its points with this many of its ships standing (by the ships it leads), and nothing with one or none. */
export const FLEET20_LED_FULL: Readonly<Record<number, number>> = { 7: 6, 5: 4 };
const WAVE_TOTAL_20 = 75;
const LED_TOTAL_20 = 45;
const CLEAN_TOTAL_20 = 50;
export const FLEET20_STD: StdSpec = {
  field: "wavRev",
  rev: WAV_REV_BUILD,
  parts: [
    { key: "core", label: "Waves", max: WAVE_TOTAL_20, how: "20, 20, 15, 10 and 10 for the five waves, by the share of each you destroy" },
    { key: "gunship", label: "Gunship", max: FLEET20_POINTS.gunship, how: "by the share of it you destroy" },
    { key: "mothership", label: "Mothership", max: FLEET20_POINTS.mothership, how: "by the share of it you destroy" },
    { key: "speed", label: "Completion speed", max: FLEET20_POINTS.speed, how: "for defeating the mothership, less the longer you take" },
    { key: "leaders", label: "Leaders first", max: LED_TOTAL_20, how: "5, 5, 5 and 10 for the leaders of waves 1 to 4, 10 for each of the last two: the more of its ships still standing when it falls, the more it pays" },
    { key: "clean", label: "Clean fights", max: CLEAN_TOTAL_20, how: "for clearing wave 3, the gunship, waves 4 and 5 and the mothership without losing a life in it: 10, 10, 15, 5 and 10" },
  ],
};
export const WAV_V20_BAND_CURVE = bandCurve([0, WAVE_TOTAL_20], [0, WAVE_TOTAL_20]);
/** The core on its straight line: a wave point is a point. */
export const WAV_V19_BAND_CURVE = bandCurve([0, WAVE_TOTAL], [0, WAVE_TOTAL]);

/* ------------------------------------------------ The world ------------------------------------------------ */

const FP = 256;
const W = 390;
export const FLEET_WORLD_H = 800;
export const FLEET_SHIP_Y = 734;
const CELL = 28;
const BOLT_W = 4;
const BOLT_H = 12;
const STEP_PX = 8;
const HUD_H = 44;
const BOSS_Y = 84;
const SAUCER_Y = 62;
const DROP_SPEED = 4;
const DROP_R = 8;
export const FLEET_GUNSHIP_W = 96;
const GUNSHIP_H = 48;
/** Input: `c` on a drag, as wavRev 14: a hold begins, or ends. */
const HOLD = 1;
const LIFT = 2;
export const FLEET_INPUT_RANGES: readonly InputRange[] = [inputRange(ARCADE_INPUT_DRAG, [0, W], [0, 0], [0, LIFT])];

/** What a leader gives its ships. */
export const LEAD_SHIELD = 0;
export const LEAD_ARMOUR = 1;
export const LEAD_DIVE = 2;
export const LEAD_FAST = 3;
/** Telegraphed attacks. */
export const ATK_VOLLEY = 1;
export const ATK_DIVE = 2;
export const ATK_BARRICADE = 3;
export const ATK_PINCER = 4;
/** A boss's parts. */
export const PART_CANNON = 0;
export const PART_GENERATOR = 1;
export const PART_WEAPON = 2;
export const PART_CORE = 3;
export const GIFT_SPREAD = 1;
export const GIFT_SHIELD = 2;

export interface FleetGroup {
  slot: number;
  kind: number;
  members: number[];
}
export interface FleetPart {
  k: number;
  /** Its centre from the boss's left edge, and its width, px. */
  x: number;
  w: number;
  hp: number;
  max: number;
}
export interface FleetWarn {
  k: number;
  /** The tick it was shown, and the tick it comes. */
  from: number;
  at: number;
  /** The formation slots or boss parts it comes from. */
  cells: number[];
  parts: number[];
  /** A barricade's gap, its centre, px. */
  x: number;
}
export interface FleetFields {
  lv: FleetLevel;
  /** wavRev 20: the level, whose settings each stage reads again. */
  level?: Level;
  /** The stage of the run: 0–2 waves one to three, 3 the gunship, 4–5 waves four and five, 6 the mothership. */
  stage: number;
  /** Each slot's place in the formation (px), hits left and whether it is a reinforcement (no points). */
  slots: readonly (readonly [number, number])[];
  hp: number[];
  extra: number[];
  /** 1 while a slot's plate (from a leader of armour) is on. */
  plate: number[];
  groups: FleetGroup[];
  /** Hits dealt and hits there are, by stage. */
  dmg: number[];
  tot: number[];
  /** The tick the stage's fight began. */
  from: number;
  shots: number;
  shotAt: number;
  attacks: number;
  attackAt: number;
  warn: FleetWarn | null;
  /** Ticks the deflecting pulse has left, bolts turned back, and when a life was last lost. */
  pulse: number;
  turned: number;
  hitTick: number;
  /** The saucer: when it comes this wave (0: gone or none), what it carries, how far it has flown. */
  saucerAt: number;
  gift: number;
  flown: number;
  parts: FleetPart[];
  breached: number;
  /** wavRev 20: how many of its linked ships stood when each leader fell (waves one to four, then the last wave's two; −1 while it stands), and the lives lost in each stage. */
  led?: number[];
  lost?: number[];
}

/* ------------------------------------------------ The seed's plan ------------------------------------------------ */

/** A number in [0, n) of the seed's own, by its place in the plan. */
export function roll(seed: number, stage: number, salt: number, i: number, n: number): number {
  const a = Math.imul(seed | 0, 0x9e3779b1) ^ Math.imul(stage * 64 + salt + 1, 0x85ebca6b) ^ Math.imul(i + 1, 0xc2b2ae35);
  return n <= 1 ? 0 : rngValue(rngValue(a | 0) | 0) % n;
}
function shuffled(seed: number, stage: number, salt: number, n: number): number[] {
  const out = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = roll(seed, stage, salt, i, i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
/** The wave (0–4) of a stage, or −1 for a boss. */
export const fleetWaveOf = (stage: number): number => (stage < 3 ? stage : stage === 3 || stage > 5 ? -1 : stage - 1);

interface WavePlan {
  slots: [number, number][];
  codes: number[];
  hp: number[];
  extra: number[];
  groups: FleetGroup[];
  gift: number;
  saucerAt: number;
  width: number;
}
/** A wave's formation, leaders, saucer and reinforcements. */
export function fleetWave(seed: number, stage: number, lv: FleetLevel, body: FleetBody = FLEET_BODY_19): WavePlan {
  const { pitch } = body;
  const wave = fleetWaveOf(stage);
  const forms = body.forms[wave]!;
  const form = forms[roll(seed, stage, 0, 0, forms.length)]!;
  const flip = roll(seed, stage, 0, 1, 2) === 1;
  const cols = form[0]!.length;
  const slots: [number, number][] = [];
  const codes: number[] = [];
  const hp: number[] = [];
  const leaders: number[] = [];
  form.forEach((row, y) => {
    for (let x = 0; x < cols; x++) {
      const ch = row[flip ? cols - 1 - x : x];
      if (ch !== "F" && ch !== "L") continue;
      const i = slots.push([x * pitch, y * pitch]) - 1;
      if (ch === "L") leaders.push(i);
      codes.push(1 + (ch === "L" ? 1 : 0) * 3 + roll(seed, stage, 1, i, 3));
      hp.push(ch === "L" ? lv.leaderHp : 1);
    }
  });
  // Each of the first four waves has its own kind of leader (the first never the shield); the last has two of them.
  const kinds = shuffled(seed, 9, 2, 4);
  if (kinds[0] === LEAD_SHIELD) kinds.push(kinds.shift()!);
  const own = wave < 4 ? [kinds[wave]!] : shuffled(seed, stage, 2, 4);
  const linked = leaders.length > 1 ? T.linkedTwo : T.linkedOne;
  const taken = new Set(leaders);
  const groups = leaders.map((slot, g): FleetGroup => {
    const at = slots[slot]!;
    const far = (i: number) => Math.abs(slots[i]![0] - at[0]) + Math.abs(slots[i]![1] - at[1]);
    const members = slots.map((_, i) => i).filter((i) => !taken.has(i)).sort((a, b) => far(a) - far(b) || a - b).slice(0, linked).sort((a, b) => a - b);
    for (const i of members) taken.add(i);
    return { slot, kind: own[g]!, members };
  });
  const extra = slots.map(() => 0);
  // The saucer's ships: the open cells under the leaders, nearest the front first. Empty until it brings them.
  let gift = 0, saucerAt = 0;
  if (wave > 0) {
    const open = leaders.flatMap((l) => [1, 2, 3].map((d) => [slots[l]![0], slots[l]![1] + d * pitch] as [number, number])).filter(([x, y]) => y < form.length * pitch && !slots.some((s) => s[0] === x && s[1] === y));
    const n = open.length;
    for (let k = 0; k < Math.min(lv.reinforce, n); k++) {
      const i = slots.push(open[(k * 2 + Math.trunc((k * 2) / n)) % n]!) - 1;
      codes.push(0);
      hp.push(1);
      extra.push(1 + roll(seed, stage, 3, i, 3));
    }
    gift = (roll(seed, 9, 4, 0, 2) + wave) % 2 ? GIFT_SPREAD : GIFT_SHIELD;
    saucerAt = T.saucerFrom + roll(seed, stage, 4, 1, T.saucerSpread);
  }
  return { slots, codes, hp, extra, groups, gift, saucerAt, width: (cols - 1) * pitch + CELL };
}
function bossParts(stage: number, lv: FleetLevel, body: FleetBody): FleetPart[] {
  const part = (k: number, x: number, w: number, hp: number): FleetPart => ({ k, x, w, hp, max: hp });
  if (stage === 3) return [part(PART_CANNON, 14, 22, lv.cannonHp), part(PART_CANNON, FLEET_GUNSHIP_W - 14, 22, lv.cannonHp), part(PART_CORE, FLEET_GUNSHIP_W / 2, 28, lv.midCoreHp)];
  const { motherW: w, motherParts: [gen, outer, inner], partWidths: [genW, gunW, coreW] } = body;
  return [
    part(PART_GENERATOR, gen, genW, lv.generatorHp),
    part(PART_GENERATOR, w - gen, genW, lv.generatorHp),
    part(PART_WEAPON, outer, gunW, lv.weaponHp),
    part(PART_WEAPON, inner, gunW, lv.weaponHp),
    part(PART_WEAPON, w - inner, gunW, lv.weaponHp),
    part(PART_WEAPON, w - outer, gunW, lv.weaponHp),
    part(PART_CORE, w / 2, coreW, lv.coreHp),
  ];
}
const sum = (a: readonly number[]) => a.reduce((x, y) => x + y, 0);

/* ------------------------------------------------ Reading a state ------------------------------------------------ */

/** Whether a boss's part can be hit on this tick (a closed one stops the bolt unharmed). */
export function fleetPartOpen(s: WavState, i: number): boolean {
  const f = s.fleet!;
  const p = f.parts[i];
  if (!p || p.hp <= 0 || (s.enter ?? 0) > 0) return false;
  if (f.stage === 3) return p.k === PART_CANNON || (s.tick - f.from) % T.corePeriod < T.coreOpen;
  if (p.k === PART_GENERATOR) return true;
  const first = s.shapes.every((c) => c === 0) && f.parts.every((q) => q.k !== PART_GENERATOR || q.hp <= 0);
  if (p.k === PART_WEAPON) return first;
  return first && f.parts.every((q) => q.k !== PART_WEAPON || q.hp <= 0);
}
/** The leader's gift a slot has now: LEAD_*, or −1. */
export function fleetGift(s: WavState, slot: number): number {
  for (const g of s.fleet!.groups) if ((s.shapes[g.slot] ?? 0) !== 0 && g.members.includes(slot)) return g.kind;
  return -1;
}
export const fleetBossH = (stage: number, rev?: number | null): number => (stage === 3 ? GUNSHIP_H : fleetBody(rev).motherH);
export const fleetBossW = (stage: number, rev?: number | null): number => (stage === 3 ? FLEET_GUNSHIP_W : fleetBody(rev).motherW);
/** Half the width and height of a slot's box: a leader's, a plated ship's, a diver's or a plain one's. */
export function fleetHalf(s: WavState, i: number, diving: boolean): readonly [number, number] {
  const f = s.fleet!;
  const body = fleetBody(s.rev);
  return f.groups.some((g) => g.slot === i) ? body.lead : f.plate[i] ? body.plated : diving ? body.diver : body.plain;
}
export const fleetSaucerX = (s: WavState): number => Math.trunc(s.saucerX / FP);

/* ------------------------------------------------ Play ------------------------------------------------ */

function startStage(s: WavState, stage: number, tick: number): void {
  const f = s.fleet!;
  if (f.level) {
    // wavRev 20: the stage's own settings; bolts already falling keep their speed.
    for (const r of s.reds) r.vy ??= f.lv.boltFp;
    f.lv = fleetLevelAt(f.level, stage, s.rev);
    s.redSpeed = f.lv.boltFp;
  }
  const lv = f.lv;
  const body = fleetBody(s.rev);
  const wave = fleetWaveOf(stage);
  f.stage = stage;
  f.from = tick + T.enterTicks;
  f.shots = 0;
  f.attacks = 0;
  f.warn = null;
  f.saucerAt = 0;
  f.flown = 0;
  s.saucerDir = 0;
  s.saucerX = 0;
  s.divers = [];
  s.waveKills = 0;
  s.enter = T.enterTicks;
  s.dir = roll(s.seed ?? 0, stage, 5, 0, 2) ? 1 : -1;
  if (wave >= 0) {
    const p = fleetWave(s.seed ?? 0, stage, lv, body);
    s.wave = wave + 1;
    s.boss = null;
    s.shapes = p.codes;
    f.slots = p.slots;
    f.hp = p.hp;
    f.extra = p.extra;
    f.groups = p.groups;
    f.plate = p.slots.map((_, i) => (p.groups.some((g) => g.kind === LEAD_ARMOUR && g.members.includes(i)) ? 1 : 0));
    f.gift = p.gift;
    f.saucerAt = p.saucerAt ? f.from + p.saucerAt : 0;
    f.parts = [];
    s.fx = Math.trunc((W - p.width) / 2);
    s.fyTarget = body.top;
  } else {
    const mid = stage === 3;
    f.parts = bossParts(stage, lv, body);
    const w = fleetBossW(stage, s.rev);
    const boss: WavBoss = { x: Math.trunc((W - w) / 2), dir: s.dir, hp: 1, maxHp: 1, fireIn: 0, mid: mid ? 1 : 0, guns: [], at: f.from };
    if (!mid) boss.flagship = 1;
    s.boss = boss;
    const escorts = mid ? [] : body.escorts;
    f.slots = escorts;
    s.shapes = escorts.map((_, i) => 1 + roll(s.seed ?? 0, stage, 1, i, 3));
    f.hp = escorts.map(() => 1);
    f.extra = escorts.map(() => 0);
    f.plate = escorts.map(() => 0);
    f.groups = [];
    boss.maxHp = boss.hp = sum(f.parts.map((x) => x.hp)) + escorts.length;
    s.fx = boss.x + body.escortX;
    s.fyTarget = body.escortY;
    if (!mid) s.bossAt = tick;
  }
  s.fy = s.fyTarget - entryDrop(T.enterTicks);
  s.stepIn = lv.stepTicks;
  f.shotAt = f.from + lv.shotEvery;
  f.attackAt = f.from + Math.trunc(attackGap(s) / 2);
}
const entryDrop = (left: number): number => Math.trunc((420 * left) / T.enterTicks);
function attackGap(s: WavState): number {
  const f = s.fleet!;
  const pct = s.boss ? T.bossAttackPct : f.stage >= 4 ? T.combinePct : 100;
  return Math.trunc((f.lv.attackEvery * pct) / 100);
}

function init(seed: number, level: Level, rev: number): WavState {
  const lv = fleetLevelAt(level, 0, rev);
  const body = fleetBody(rev);
  const tot = [0, 1, 2, 3, 4, 5, 6].map((stage) =>
    fleetWaveOf(stage) < 0
      ? sum(bossParts(stage, lv, body).map((p) => p.hp)) + (stage === 6 ? body.escorts.length : 0)
      : (() => { const p = fleetWave(seed, stage, lv, body); return sum(p.hp.filter((_, i) => !p.extra[i])); })(),
  );
  const s: WavState = {
    rev, band: 1, acted: 0, tick: 0, rng: 0, seed: seed | 0, worldH: FLEET_WORLD_H, x10: 1, r11: 1, std: 1, retro: 1, charge: 1,
    aimX: W / 2, shipX: W / 2, shapes: [], fx: 0, fy: 0, fyTarget: 0, dir: 1, waveBase: 0, stepIn: 0, wave: 1, waveKills: 0, shapesDown: 0,
    saucers: 0, wavesCleared: 0, lives: lv.lives, invuln: 0, fireIn: T.fireEvery, redIn: 0, redBase: 0, redSpeed: lv.boltFp, bolts: [], reds: [],
    saucerX: 0, saucerDir: 0, ended: 0, endedTick: 0, armour: null, armourHits: 0, drop: null, pierce: 0, bursts: [], divers: [], boss: null,
    enter: 0, bossHits: 0, bossKilled: 0, midKilled: 0, chargeAt: 0, heavies: 0, spread: 0, shield: 0, pickups: [], powerups: 0, shieldBlocks: 0,
    lv: { lives: lv.lives } as NonNullable<WavState["lv"]>,
    fleet: {
      lv, ...(rev >= WAV_REV_BUILD ? { level } : {}), stage: 0, slots: [], hp: [], extra: [], plate: [], groups: [], dmg: tot.map(() => 0), tot, from: 0, shots: 0, shotAt: 0, attacks: 0, attackAt: 0,
      warn: null, pulse: 0, turned: 0, hitTick: -1000, saucerAt: 0, gift: 0, flown: 0, parts: [], breached: 0, ...(rev >= WAV_REV_BUILD ? { led: [-1, -1, -1, -1, -1, -1], lost: tot.map(() => 0) } : {}),
    },
  };
  startStage(s, 0, 0);
  return s;
}

function shipHit(s: WavState): void {
  if (s.invuln > 0) return;
  if (s.shield) {
    s.shield = 0;
    s.shieldBlocks = (s.shieldBlocks ?? 0) + 1;
    s.invuln = T.shieldTicks;
    return;
  }
  s.lives -= 1;
  if (s.fleet!.lost) s.fleet!.lost[s.fleet!.stage]! += 1;
  s.invuln = T.protectTicks;
  s.fleet!.hitTick = s.tick;
}

/** A slot takes `damage` (heavy and turned bolts pass a shield); returns whether the bolt did anything to it. */
function hitSlot(s: WavState, i: number, damage: number, strong: boolean, x: number, y: number): void {
  const f = s.fleet!;
  if (!strong && fleetGift(s, i) === LEAD_SHIELD) return;
  let left = damage;
  if (f.plate[i]) {
    f.plate[i] = 0;
    s.armourHits += 1;
    left -= 1;
    if (left <= 0) return;
  }
  const took = Math.min(left, f.hp[i]!);
  f.hp[i]! -= took;
  if (!f.extra[i]) f.dmg[f.stage]! += took;
  if (f.hp[i]! > 0) return;
  const code = s.shapes[i]!;
  s.shapes[i] = 0;
  s.shapesDown += 1;
  s.waveKills += 1;
  s.bursts.push({ x, y, t: s.tick, c: (code - 1) % 3 });
  if (f.led) f.groups.forEach((g, k) => { if (g.slot === i) f.led![fleetWaveOf(f.stage) + k] = g.members.filter((m) => s.shapes[m]).length; });
  // A leader's fall ends what it gave.
  for (const g of f.groups) if (g.slot === i && g.kind === LEAD_ARMOUR) for (const m of g.members) f.plate[m] = 0;
}

function dive(s: WavState, i: number, tx: number, sway: number): void {
  const at = f0(s, i);
  s.divers!.push({ cell: i, t: 0, x: at.x * FP, y: at.y * FP, x0: at.x * FP, y0: at.y * FP, tx: clampInt(tx, CELL, W - CELL) * FP, sway });
}
/** A slot's centre in its formation, px. */
const f0 = (s: WavState, i: number) => ({ x: s.fx + s.fleet!.slots[i]![0] + CELL / 2, y: s.fy + s.fleet!.slots[i]![1] + CELL / 2 });

function step(state: WavState, input: ArcadeInputEvent | null): WavState {
  if (state.ended !== 0) return state;
  const tick = state.tick + 1;
  const f: FleetFields = {
    ...state.fleet!,
    hp: state.fleet!.hp.slice(), plate: state.fleet!.plate.slice(), dmg: state.fleet!.dmg.slice(), parts: state.fleet!.parts.map((p) => ({ ...p })),
    ...(state.fleet!.led ? { led: state.fleet!.led.slice(), lost: state.fleet!.lost!.slice() } : {}),
  };
  const s: WavState = {
    ...state, tick, fleet: f, shapes: state.shapes.slice(), bolts: state.bolts.map((b) => ({ ...b })), reds: state.reds.map((b) => ({ ...b })),
    bursts: state.bursts.filter((b) => tick - b.t < 24), divers: state.divers!.map((d) => ({ ...d })), boss: state.boss ? { ...state.boss } : null,
    pickups: state.pickups!.map((p) => ({ ...p })), ...(input ? { acted: 1 } : {}),
  };
  const lv = f.lv;
  const seed = s.seed ?? 0;
  const body = fleetBody(s.rev);
  const { shipW, shipH, motherEdge } = body;
  const shipMin = shipW / 2 + 1;
  const shipTop = FLEET_SHIP_Y - shipH / 2;

  // The ship, the hold and the blast.
  if (input && input.k === ARCADE_INPUT_DRAG) {
    s.aimX = clampInt(input.a, 0, W);
    if (input.c === HOLD) s.chargeAt = tick;
  }
  s.shipX = clampInt(s.aimX, shipMin, W - shipMin);
  if (s.invuln > 0) s.invuln -= 1;
  if (f.pulse > 0) f.pulse -= 1;
  const muzzle = (FLEET_SHIP_Y - shipH / 2 + 6 - BOLT_H) * FP;
  if (input && input.k === ARCADE_INPUT_DRAG && input.c === LIFT) {
    if (s.chargeAt! > 0 && tick - s.chargeAt! >= T.chargeTicks) {
      s.bolts.push({ x: s.shipX * FP, y: muzzle, p: T.heavyPierce, hv: T.heavyDamage });
      s.heavies = s.heavies! + 1;
      f.pulse = T.deflectTicks;
    }
    s.chargeAt = 0;
  }
  if (s.fireIn > 0) s.fireIn -= 1;
  if (s.fireIn <= 0 && s.bolts.filter((b) => !b.sd && !b.hv && !b.df).length < T.maxBolts) {
    s.bolts.push({ x: s.shipX * FP, y: muzzle });
    if (s.spread! > 0) {
      s.spread = s.spread! - 1;
      s.bolts.push({ x: s.shipX * FP, y: muzzle, v: -2 * FP, sd: 1 }, { x: s.shipX * FP, y: muzzle, v: 2 * FP, sd: 1 });
    }
    s.fireIn = T.fireEvery;
  }

  // The fly-in, then the march.
  const entering = s.enter! > 0;
  if (entering) {
    s.enter = s.enter! - 1;
    s.fy = s.fyTarget! - entryDrop(s.enter);
  }
  const away = new Set(s.divers!.map((d) => d.cell));
  if (!entering && s.boss) {
    if (f.stage === 3 || tick % T.mothershipStep === 0) s.boss.x += s.boss.dir;
    const edge = f.stage === 3 ? 12 : motherEdge;
    if (s.boss.x <= edge || s.boss.x >= W - edge - fleetBossW(f.stage, s.rev)) s.boss.dir = -s.boss.dir;
    s.fx = s.boss.x + body.escortX;
  } else if (!entering && --s.stepIn <= 0) {
    // The formation turns at its outermost ships, those a saucer may still bring among them (they need their room).
    const due = f.saucerAt > 0 || (s.saucerDir !== 0 && f.flown < T.saucerDeployPx);
    let lo = W, hi = 0;
    s.shapes.forEach((code, i) => {
      if (!code && !(due && f.extra[i])) return;
      const [hw] = fleetHalf(s, i, false);
      lo = Math.min(lo, f.slots[i]![0] + CELL / 2 - hw);
      hi = Math.max(hi, f.slots[i]![0] + CELL / 2 + hw);
    });
    const x = s.fx + s.dir * STEP_PX;
    if (x + lo < body.edge || x + hi > W - body.edge) {
      s.fy += lv.dropPx;
      s.dir = -s.dir;
    } else s.fx = x;
    s.stepIn = Math.max(6, lv.stepTicks - Math.trunc((lv.stepTicks * s.waveKills) / (2 * f.slots.length)));
  }

  // The saucer: across the top once a wave, unless the wave falls first; its ships join the formation where it deploys.
  if (f.saucerAt && tick === f.saucerAt) {
    s.saucerDir = roll(seed, f.stage, 4, 2, 2) ? 1 : -1;
    s.saucerX = (s.saucerDir > 0 ? -17 : W + 17) * FP;
    f.saucerAt = 0;
    f.flown = 0;
  }
  if (s.saucerDir) {
    s.saucerX += s.saucerDir * T.saucerSpeedPx * FP;
    f.flown += T.saucerSpeedPx;
    if (f.flown >= T.saucerDeployPx && f.flown - T.saucerSpeedPx < T.saucerDeployPx)
      f.extra.forEach((code, i) => {
        if (!code || s.shapes[i]) return;
        s.shapes[i] = code;
        const x = s.saucerX, y = SAUCER_Y * FP;
        s.divers!.push({ cell: i, t: T.diveTicks, x, y, x0: x, y0: y, tx: x, sway: 0 });
        away.add(i);
      });
    if (f.flown > W + 34) s.saucerDir = s.saucerX = 0;
  }

  // The seed's next attack: shown first, then made by whichever of its ships (or parts) still stand.
  const firing = (i: number) => s.shapes[i] !== 0 && !away.has(i);
  const live = () => s.shapes.map((_, i) => i).filter(firing);
  /** The lowest ship standing in each column. */
  const front = () => {
    const low = new Map<number, number>();
    for (const i of live()) {
      const at = low.get(f.slots[i]![0]);
      if (at === undefined || f.slots[i]![1] > f.slots[at]![1]) low.set(f.slots[i]![0], i);
    }
    return [...low.values()].sort((a, b) => a - b);
  };
  if (!entering && !f.warn && tick >= f.attackAt) {
    const n = f.attacks++;
    const r = (salt: number, of: number) => roll(seed, f.stage, salt, n, of);
    const gapX = 30 + lv.gapPx / 2 + r(12, W - 60 - lv.gapPx + 1);
    const warn: FleetWarn = { k: 0, from: tick, at: tick + lv.warnTicks, cells: [], parts: [], x: gapX };
    const pick = (list: number[], salt: number) => list[r(salt, list.length)]!;
    if (s.boss) {
      const armed = f.parts.map((_, i) => i).filter((i) => f.parts[i]!.hp > 0 && f.parts[i]!.k !== PART_GENERATOR);
      const weapons = armed.filter((i) => f.parts[i]!.k !== PART_CORE);
      const ships = live();
      if (f.stage === 6 && ships.length) {
        warn.k = r(10, 2) && ships.length > 1 ? ATK_PINCER : ATK_DIVE;
        warn.cells = warn.k === ATK_PINCER ? [ships[0]!, ships.at(-1)!] : [pick(ships, 11)];
      } else if (f.stage === 6 && f.parts.some((p) => p.k === PART_GENERATOR && p.hp > 0)) warn.k = 0;
      else {
        const guns = weapons.length ? weapons : armed;
        warn.k = f.stage === 6 && r(10, 3) === 0 ? ATK_BARRICADE : ATK_VOLLEY;
        const first = pick(guns, 11);
        warn.parts = warn.k === ATK_BARRICADE || guns.length < 2 || f.stage === 3 ? (warn.k === ATK_BARRICADE ? guns : [first]) : [first, guns[(guns.indexOf(first) + 2) % guns.length]!];
      }
    } else {
      // Waves one and two bring volleys and dives, the second barricades too; pincers from the third.
      const wave = fleetWaveOf(f.stage);
      const kinds = wave === 0 ? [ATK_VOLLEY, ATK_DIVE] : wave === 1 ? [ATK_BARRICADE, ATK_DIVE, ATK_VOLLEY] : [ATK_PINCER, ATK_BARRICADE, ATK_DIVE, ATK_VOLLEY];
      warn.k = kinds[(roll(seed, f.stage, 10, Math.trunc(n / kinds.length), kinds.length) + n) % kinds.length]!;
      const ships = live();
      const low = front();
      if (warn.k === ATK_VOLLEY) warn.cells = low.length ? [pick(low, 11)] : [];
      else if (warn.k === ATK_BARRICADE) warn.cells = low;
      else if (warn.k === ATK_PINCER) {
        const by = [...low].sort((a, b) => f.slots[a]![0] - f.slots[b]![0]);
        warn.cells = by.length > 1 ? [by[0]!, by.at(-1)!] : by;
      } else if (low.length) {
        const together = f.groups.find((g) => g.kind === LEAD_DIVE && s.shapes[g.slot]);
        const linked = together ? together.members.filter(firing) : [];
        const from = r(11, Math.max(1, linked.length));
        warn.cells = linked.length > 1 ? Array.from({ length: Math.min(T.diveGroup, linked.length) }, (_, k) => linked[(from + k) % linked.length]!) : [pick(low, 11)];
      }
      if (!ships.length) warn.k = 0;
    }
    f.attackAt = tick + attackGap(s) + roll(seed, f.stage, 13, n, 21);
    f.warn = warn.k ? warn : null;
  }
  const red = (x: number, y: number, v = 0, vy = 0) => {
    if (s.reds.length < T.maxReds) s.reds.push({ x: x * FP, y: y * FP, ...(v ? { v } : {}), ...(vy ? { vy } : {}) });
  };
  const partX = (i: number) => s.boss!.x + f.parts[i]!.x;
  if (f.warn && tick >= f.warn.at) {
    const w = f.warn;
    f.warn = null;
    const from = [
      ...w.cells.filter(firing).map((i) => ({ x: f0(s, i).x, y: f0(s, i).y + CELL / 2 })),
      ...(s.boss ? w.parts.filter((i) => f.parts[i]!.hp > 0).map((i) => ({ x: partX(i), y: BOSS_Y + fleetBossH(f.stage, s.rev) })) : []),
    ];
    if (w.k === ATK_VOLLEY) for (const p of from) for (const v of [-T.volleyFanFp, 0, T.volleyFanFp]) red(p.x, p.y, v);
    if (w.k === ATK_BARRICADE && from.length) {
      const y = Math.max(...from.map((p) => p.y));
      for (let x = 13; x < W; x += T.barricadeStep) if (Math.abs(x - w.x) > lv.gapPx / 2) red(x, y, 0, Math.trunc((lv.boltFp * T.barricadePct) / 100));
    }
    if (w.k === ATK_DIVE || w.k === ATK_PINCER)
      w.cells.forEach((i, k) => {
        if (!firing(i)) return;
        const off = w.k === ATK_PINCER ? (k ? 1 : -1) * T.pincerPx : (k - (w.cells.length - 1) / 2) * 64;
        dive(s, i, s.shipX + Math.trunc(off), roll(seed, f.stage, 14, f.attacks * 4 + k, 61) - 30);
        away.add(i);
      });
  }
  // Plain shots, straight down from the front ships.
  if (!entering && !s.boss && tick >= f.shotAt) {
    const low = front();
    const fast = f.groups.find((g) => g.kind === LEAD_FAST && s.shapes[g.slot]);
    const linked = fast ? low.filter((i) => fast.members.includes(i)) : [];
    const pool = linked.length ? linked : low;
    if (pool.length) {
      const at = f0(s, pool[roll(seed, f.stage, 15, f.shots, pool.length)]!);
      red(at.x, at.y + CELL / 2);
    }
    f.shots += 1;
    f.shotAt = tick + Math.trunc((lv.shotEvery * (fast ? T.fastPct : 100)) / 100);
  }

  // Dives: down on the ship, out at the bottom, and home from the top.
  const flying: WavDiver[] = [];
  for (const d of s.divers!) {
    if (!s.shapes[d.cell]) continue;
    d.t += 1;
    if (d.t <= T.diveTicks) {
      const exit = (FLEET_WORLD_H + CELL) * FP;
      d.y = d.y0 + Math.trunc(((exit - d.y0) * d.t) / T.diveTicks);
      d.x = d.x0 + Math.trunc(((d.tx - d.x0) * d.t) / T.diveTicks) + Math.trunc((d.sway * FP * isin(Math.trunc((32768 * d.t) / T.diveTicks))) / TRIG_ONE);
    } else {
      const k = d.t - T.diveTicks;
      const home = f0(s, d.cell);
      const y = d.y0 === SAUCER_Y * FP ? d.y0 : -CELL * FP;
      d.x = d.tx + Math.trunc(((home.x * FP - d.tx) * k) / T.returnTicks);
      d.y = y + Math.trunc(((home.y * FP - y) * k) / T.returnTicks);
      if (k >= T.returnTicks) {
        away.delete(d.cell);
        continue;
      }
    }
    const [hw, hh] = fleetHalf(s, d.cell, true);
    if (Math.abs(d.x - s.shipX * FP) < (shipW / 2 + hw) * FP && Math.abs(d.y - FLEET_SHIP_Y * FP) < (shipH / 2 + hh) * FP) shipHit(s);
    flying.push(d);
  }
  s.divers = flying;

  // The pulse turns enemy bolts back before they can land.
  if (f.pulse > 0) {
    const reach = (shipW / 2 + T.deflectPx) * FP;
    s.reds = s.reds.filter((r) => {
      if (Math.abs(r.x - s.shipX * FP) > reach || r.y + BOLT_H * FP < (shipTop - T.deflectPx) * FP || r.y > (FLEET_SHIP_Y + shipH / 2 + T.deflectPx) * FP) return true;
      s.bolts.push({ x: r.x, y: r.y, df: T.deflectDamage });
      f.turned += 1;
      return false;
    });
  }

  // The ship's bolts.
  const kept: WavBolt[] = [];
  for (const b of s.bolts) {
    b.y -= T.boltSpeedFp;
    if (b.v) b.x += b.v;
    if (b.y + BOLT_H * FP < HUD_H * FP || b.x < 0 || b.x > W * FP) continue;
    const strong = !!(b.hv || b.df);
    const damage = b.hv ?? b.df ?? 1;
    const over = (cx: number, cy: number, [hw, hh]: readonly [number, number]) =>
      Math.abs(b.x - cx) < (hw + BOLT_W / 2) * FP && b.y < cy + hh * FP && b.y + BOLT_H * FP > cy - hh * FP;
    let gone = false;
    for (let i = 0; i < s.shapes.length && !gone; i++) {
      if (!s.shapes[i] || b.a === i + 1) continue;
      const d = away.has(i) ? s.divers.find((q) => q.cell === i) : undefined;
      if (away.has(i) && !d) continue;
      const at = d ? { x: Math.trunc(d.x / FP), y: Math.trunc(d.y / FP) } : f0(s, i);
      if (!over(at.x * FP, at.y * FP, fleetHalf(s, i, !!d))) continue;
      hitSlot(s, i, damage, strong, at.x, at.y);
      b.a = i + 1;
      if (b.p) b.p -= 1;
      gone = !b.p;
    }
    const h = fleetBossH(f.stage, s.rev);
    if (!gone && s.boss && !entering && b.y < (BOSS_Y + h) * FP && b.y + BOLT_H * FP > BOSS_Y * FP) {
      const bx = Math.trunc(b.x / FP) - s.boss.x;
      if (bx > -BOLT_W / 2 && bx < fleetBossW(f.stage, s.rev) + BOLT_W / 2) {
        gone = true;
        const i = f.parts.findIndex((p, k) => Math.abs(bx - p.x) <= p.w / 2 + BOLT_W / 2 && fleetPartOpen(s, k));
        if (i >= 0) {
          const p = f.parts[i]!;
          const took = Math.min(damage, p.hp);
          p.hp -= took;
          f.dmg[f.stage]! += took;
          s.bossHits = s.bossHits! + 1;
          if (p.hp <= 0) s.bursts.push({ x: partX(i), y: BOSS_Y + h - 8, t: tick, c: 3 });
        }
      }
    }
    if (!gone && s.saucerDir && Math.abs(b.x - s.saucerX) <= (17 + BOLT_W / 2) * FP && Math.abs(b.y + 6 * FP - SAUCER_Y * FP) <= 16 * FP) {
      gone = true;
      s.saucers += 1;
      s.bursts.push({ x: fleetSaucerX(s), y: SAUCER_Y, t: tick, c: 3 });
      s.pickups!.push({ x: clampInt(s.saucerX, 40 * FP, (W - 40) * FP), y: SAUCER_Y * FP, k: f.gift, i: s.saucers });
      s.saucerDir = 0;
      s.saucerX = 0;
    }
    if (!gone) kept.push(b);
  }
  s.bolts = kept;

  s.pickups = s.pickups!.filter((p) => {
    p.y += DROP_SPEED * FP;
    if (Math.abs(p.x - s.shipX * FP) < (shipW / 2 + DROP_R) * FP && Math.abs(p.y - FLEET_SHIP_Y * FP) < (shipH / 2 + DROP_R) * FP) {
      if (p.k === GIFT_SPREAD) s.spread = T.spreadVolleys;
      else s.shield = 1;
      s.powerups = s.powerups! + 1;
      return false;
    }
    return p.y <= FLEET_WORLD_H * FP;
  });

  s.reds = s.reds.filter((r) => {
    r.y += r.vy ?? lv.boltFp;
    if (r.v) r.x += r.v;
    if (r.y > FLEET_WORLD_H * FP) return false;
    if (Math.abs(r.x - s.shipX * FP) < (shipW / 2 + BOLT_W / 2) * FP && r.y + BOLT_H * FP >= shipTop * FP && r.y <= (FLEET_SHIP_Y + shipH / 2) * FP) {
      shipHit(s);
      return false;
    }
    return true;
  });

  // A stage falls: a wave with its last ship, a boss with its core (what is left of it goes too).
  if (s.boss) {
    if (f.parts.at(-1)!.hp <= 0) f.dmg[f.stage] = f.tot[f.stage]!;
    s.boss.hp = f.tot[f.stage]! - f.dmg[f.stage]!;
    if (s.boss.hp <= 0) {
      s.bursts.push({ x: s.boss.x + fleetBossW(f.stage, s.rev) / 2, y: BOSS_Y + fleetBossH(f.stage, s.rev) / 2, t: tick, c: 4 });
      if (f.stage === 3) {
        s.midKilled = 1;
        startStage(s, 4, tick);
      } else s.bossKilled = 1;
    }
  } else if (s.shapes.every((c) => c === 0)) {
    s.wavesCleared += 1;
    startStage(s, f.stage + 1, tick);
  }
  // The line: any ship still in the formation reaching it.
  if (!s.boss) s.shapes.forEach((c, i) => {
    if (c && !away.has(i) && s.fy + f.slots[i]![1] + CELL / 2 + fleetHalf(s, i, false)[1] >= shipTop) f.breached = 1;
  });
  if (s.lives <= 0 || f.breached) s.ended = 2;
  else if (s.bossKilled || tick >= FLEET_RUN_TICKS) s.ended = 1;
  if (s.ended) s.endedTick = tick;
  return s;
}

/* ------------------------------------------------ Scoring ------------------------------------------------ */

export function fleetScore(s: WavState): StdBreakdown {
  const f = s.fleet!;
  const pts = s.rev === WAV_REV_BUILD ? FLEET20_POINTS : { waves: FLEET_WAVE_POINTS, gunship: FLEET_GUNSHIP_POINTS, mothership: FLEET_MOTHERSHIP_POINTS, speed: FLEET_SPEED_POINTS };
  const at = (stage: number, max: number) => stdLine(max, f.dmg[stage]!, f.tot[stage]!);
  return {
    core: [0, 1, 2, 4, 5].reduce((n, stage, i) => n + at(stage, pts.waves[i]!), 0),
    features: {
      gunship: at(3, pts.gunship),
      mothership: at(6, pts.mothership),
      speed: s.bossKilled ? stdSpeedInt(pts.speed, s.endedTick, f.lv.parSeconds * 60, FLEET_RUN_TICKS) : 0,
      ...(s.rev === WAV_REV_BUILD
        ? {
            leaders: sum(f.led!.map((left, k) => stdLine(FLEET20_POINTS.leaders[k]!, Math.max(0, left - 1), FLEET20_LED_FULL[k < 4 ? T.linkedOne : T.linkedTwo]! - 1))),
            clean: sum(FLEET20_POINTS.clean.map((points, stage) => ((f.stage > stage || (stage === 6 && s.bossKilled)) && f.lost![stage] === 0 ? points : 0))),
          }
        : {}),
    },
    penalty: 0,
  };
}
export function fleetBandParts(s: WavState): BandParts {
  const score = fleetScore(s);
  return stdBandParts(s.rev === WAV_REV_BUILD ? FLEET20_STD : FLEET_STD, score, score.core, `${s.wavesCleared} of 5 waves cleared`, !!s.bossKilled);
}

const games = new Map<string, ArcadeGame<WavState, ArcadeInputEvent | null>>();
/** The run on a level; `base` gives the drawing and the canvas (the caller's, so this file needs nothing from it). */
export function fleetGameFor(base: ArcadeGame<WavState, ArcadeInputEvent | null>, level: Level, rev: number = WAV_REV_FLEET): ArcadeGame<WavState, ArcadeInputEvent | null> {
  let g = games.get(`${rev}:${level}`);
  if (!g) {
    g = { ...base, runTicks: FLEET_RUN_TICKS, inputRanges: FLEET_INPUT_RANGES, init: (seed) => init(seed, level, rev), step, isOver: (s) => s.ended !== 0, score: (s) => stdTotal(fleetScore(s), !!s.acted) };
    games.set(`${rev}:${level}`, g);
  }
  return g;
}
