/**
 * Island Link with reefs (bridgesRev 2): the boards and their proof. A board is kept only when it has exactly one answer,
 * more than one without its reefs (above Easy), a few bridges that can be placed before a reef matters, and a person-style
 * solver finishes it inside the full-speed time. Server only.
 */
import { bridgePairs, reefPlanks, reefTable } from "../bridges";
import { bridgesDeductions, bridgesGuessShare, bridgesRandomShare, BRIDGES_GUESS_SHARE_MAX, BRIDGES_RANDOM_SHARE_MAX, grow, solveBridges } from "../bridges.server";
import { personEntrySeconds, PERSON_TRIAL_S, solveLikePerson } from "../logicHuman.server";
import { randInt, random, shuffled } from "../random";
import { seededRng } from "../seededRng";
import type { BridgesIsland, BridgesPuzzleData, BridgesReef } from "../types";
import BANK from "./bridgesBank.server.json";
import PACE_BANK from "./bridgesPaceBank.server.json";
import PACE2_BANK from "./bridgesPace2Bank.server.json";
import { levelPace2Live, levelPaceLive } from "../levelPace";
import { BRIDGES_REV_REEFS, PARTIAL_REEF, REEF_LEVELS, REEF_PACE2_LEVELS, REEF_PACE_LEVELS } from "./bridgesRules";
import type { LogicDec22Context } from "./deal.server";
import type { LogicDec22Level } from "./live";

/** A bank entry: islands as [square, number], reefs as [across, line, from, to, planks] and the bridges of each pair. */
export interface ReefEntry {
  a: [number, number][];
  r: [number, number, number, number, number][];
  s: string;
}
const REEF_BANK = BANK as unknown as Record<LogicDec22Level, ReefEntry[]>;
/** The level pace's own boards (scripts/logic-dec22-bank.ts bridgesPace); a level without any keeps the bank above. */
const PACE: Partial<Record<LogicDec22Level, ReefEntry[]>> = PACE_BANK as unknown as Partial<Record<LogicDec22Level, ReefEntry[]>>;
/** The second lap's (bridgesPace2): Easy. */
const PACE2: Partial<Record<LogicDec22Level, ReefEntry[]>> = PACE2_BANK as unknown as Partial<Record<LogicDec22Level, ReefEntry[]>>;
const bankOf = (level: LogicDec22Level) => (levelPace2Live() && PACE2[level]?.length ? PACE2[level]! : levelPaceLive() && PACE[level]?.length ? PACE[level]! : REEF_BANK[level]);
const levels = () => (levelPace2Live() ? REEF_PACE2_LEVELS : levelPaceLive() ? REEF_PACE_LEVELS : REEF_LEVELS);

export function reefPuzzle(level: LogicDec22Level, e: ReefEntry): BridgesPuzzleData {
  const set = levels()[level];
  return {
    type: "bridges",
    bridgesRev: BRIDGES_REV_REEFS,
    size: set.size,
    islands: e.a.map(([cell, n]) => ({ cell, n })),
    ...(e.r.length ? { reefs: e.r.map(([across, line, from, to, need]) => ({ across: across === 1, line, from, to, need })) } : {}),
    solution: [...e.s].map(Number),
    timeLimitMs: set.timeLimitMs,
    fullByS: set.fullByS,
  };
}

export function dealReefs(base: Record<string, unknown>, context: LogicDec22Context): Record<string, unknown> {
  const { islands: _i, solution: _s, grade: _g, timeLimitMs: _t, ...stamps } = base;
  const pool = bankOf(context.level);
  return { ...stamps, ...reefPuzzle(context.level, pool[context.pick(pool.length)]!) };
}

/** Pairs the numbers alone already prove to carry a bridge. */
export function openingBridges(size: number, islands: readonly BridgesIsland[]): number {
  const { pairs, propagate } = bridgesDeductions(size, islands);
  const dom = pairs.map(() => 7);
  return propagate(dom) ? dom.filter((d) => !(d & 1)).length : 0;
}

/** Reefs for a level over a built board, their planks counted from the answer; null when the board has no fitting place. */
function layReefs(name: LogicDec22Level, islands: readonly BridgesIsland[], solution: readonly number[]): BridgesReef[] | null {
  const level = levels()[name];
  const { size } = level;
  const pairs = bridgePairs(islands, size);
  const across = random() < 0.5;
  const lines = shuffled([...Array(size - 1).keys()]);
  const table = (reef: BridgesReef) => reefTable(pairs, islands, size, [reef])[0]!;
  const counted = (reef: Omit<BridgesReef, "need">): BridgesReef => ({ ...reef, need: reefPlanks([table({ ...reef, need: 0 })], solution)[0]! });
  const reefs: BridgesReef[] = [];
  for (let k = 0; k < level.full; k++) {
    const way = level.parallel || random() < 0.5 ? across : !across;
    const line = lines.find((l) => {
      const reef = counted({ across: way, line: l, from: 0, to: size - 1 });
      // A choice at every reef: at least three pairs could cross it, and at least three planks do.
      return table(reef).length >= 3 && reef.need >= 3 && !reefs.some((r) => r.across === way && Math.abs(r.line - l) < 1);
    });
    if (line === undefined) return null;
    lines.splice(lines.indexOf(line), 1);
    reefs.push(counted({ across: way, line, from: 0, to: size - 1 }));
  }
  if (level.parallel && !table(reefs[0]!).some((i) => table(reefs[1]!).includes(i))) return null;
  for (let k = 0; k < level.partial; k++) {
    const way = random() < 0.5;
    const span = randInt(PARTIAL_REEF[0], PARTIAL_REEF[1]);
    const from = randInt(0, size - span);
    const reef = counted({ across: way, line: randInt(0, size - 2), from, to: from + span - 1 });
    if (reefs.some((r) => r.across === way && r.line === reef.line)) return null;
    // Some pair crosses the same line past the reef's end, so the player must see which bridges it counts.
    const whole = table({ ...reef, from: 0, to: size - 1 });
    if (table(reef).length < 2 || reef.need < 1 || whole.length === table(reef).length) return null;
    reefs.push(reef);
  }
  return reefs;
}

/** One try at a level's board under the caller's seeded randomness. */
export function tryReefs(name: LogicDec22Level): ReefEntry | null {
  const level = levels()[name];
  const { size } = level;
  const built = grow(seededRng(randInt(1, 2_000_000_000)), size, randInt(level.islands[0], level.islands[1]));
  if (!built || built.islands.some((isl) => isl.n < 1 || isl.n > 8)) return null;
  if (bridgesGuessShare(built.pairs, built.solution) > BRIDGES_GUESS_SHARE_MAX || bridgesRandomShare(built.solution) > BRIDGES_RANDOM_SHARE_MAX) return null;
  const plain = solveBridges(size, built.islands, 2).count;
  if (level.full + level.partial ? plain < 2 : plain !== 1) return null;
  if (openingBridges(size, built.islands) < level.openings) return null;
  let reefs: BridgesReef[] = [];
  if (level.full + level.partial) {
    let found: BridgesReef[] | null = null;
    for (let k = 0; k < 12 && !found; k++) {
      const laid = layReefs(name, built.islands, built.solution);
      if (laid && solveBridges(size, built.islands, 2, laid).count === 1) found = laid;
    }
    if (!found) return null;
    reefs = found;
  }
  const entry: ReefEntry = {
    a: built.islands.map((i) => [i.cell, i.n]),
    r: reefs.map((r) => [r.across ? 1 : 0, r.line, r.from, r.to, r.need]),
    s: built.solution.join(""),
  };
  const p = reefPuzzle(name, entry);
  const person = solveLikePerson(p);
  if (!person.solved || person.eliminations < level.person[0] || person.eliminations > level.person[1]) return null;
  if (personEntrySeconds(p) + person.eliminations * PERSON_TRIAL_S > level.fullByS) return null;
  return entry;
}
