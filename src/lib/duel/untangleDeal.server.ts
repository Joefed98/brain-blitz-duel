/**
 * Untangle's deal decider (untangleRev 2, 22 Dec 2026), server only: Easy live, Normal, Hard and Expert from the proved
 * bank (scripts/untangle-bank.ts), picked by the deal's seed, so a room's board follows from its seed. The stamp before
 * is generated live, exactly as it was.
 */
import { levelPaceLive } from "./levelPace";
import { prePatternDec22Pinned } from "./patternDec22";
import { UNTANGLE_REV_LEGAL, UNTANGLE_U, untangleShape, type UntanglePuzzleData } from "./untangle";
import { UNTANGLE_BANK } from "./untangleBank.server";
import { generateUntangle } from "./untangle.server";
import { UNTANGLE_PACE_BANK } from "./untanglePaceBank.server";
import { UNTANGLE_PACE_LEVELS, untangleLevelOf, type UntangleLevelName } from "./untangleLevels";

export type UntangleBankLevel = Exclude<UntangleLevelName, "easy">;
/** Boards in each level's bank. */
export const UNTANGLE_BANK_SIZE: Readonly<Record<UntangleBankLevel, number>> = { normal: 400, hard: 300, expert: 200 };

function mix(value: number): number {
  let h = value >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

/** The level pace's boards (2 Jan 2027: UNTANGLE_PACE_LEVELS), Normal and Hard; Easy is live and Expert keeps its bank. */
export const UNTANGLE_PACE_BANK_SIZE = { normal: 300, hard: 220 } as const;

/** The generator seed of a level's bank entry. */
export function untangleBankSeed(level: UntangleBankLevel, index: number): number {
  return mix(Math.imul(index + 1, 0x9e3779b1) ^ { normal: 0x11, hard: 0x22, expert: 0x33 }[level]) & 0x7fff_ffff;
}

/** A board as one line: beads, threads, pins, start count, the par beads in order and their spots. */
export function packUntangle(p: UntanglePuzzleData): string {
  return [p.dots, p.edges, p.pins, [p.start], p.order!, p.order!.map((k) => p.home![k]!)].map((part) => (part as unknown[]).flat().join(".")).join("|");
}

export function unpackUntangle(text: string, name: UntangleLevelName): UntanglePuzzleData {
  const level = levelPaceLive() ? UNTANGLE_PACE_LEVELS[name] : untangleLevelOf(name);
  const [dotsFlat, edgesFlat, pins, start, order, spotsFlat] = text.split("|").map((part) => (part ? part.split(".").map(Number) : [])) as [number[], number[], number[], number[], number[], number[]];
  const pairs = (flat: number[]) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i]!, flat[2 * i + 1]!]);
  const dots = pairs(dotsFlat);
  const home = dots.map((q) => q.slice());
  pairs(spotsFlat).forEach((q, i) => (home[order[i]!] = q));
  return { type: "untangle", ...untangleShape(level), untangleRev: UNTANGLE_REV_LEGAL, par: order.length, dots, edges: pairs(edgesFlat), pins, start: start[0]!, home, order, ...(name !== "normal" ? { level: name } : {}) };
}

export function dealUntangle(seed: number, levelName?: UntangleLevelName | null): UntanglePuzzleData {
  const name = untangleLevelOf(levelName).name;
  if (prePatternDec22Pinned() || name === "easy") return generateUntangle(seed, name);
  const bank = levelPaceLive() && name !== "expert" ? UNTANGLE_PACE_BANK[name] : UNTANGLE_BANK[name];
  const h = mix(seed);
  return turnUntangle(unpackUntangle(bank[h % bank.length]!, name), mix(h ^ 0x5bd1e995) & 7);
}

/** One of the board's eight turns and mirror images: every distance, crossing and proof is the same, so 8 boards an entry. */
export function turnUntangle(p: UntanglePuzzleData, sym: number): UntanglePuzzleData {
  const turn = (q: readonly number[]): number[] => {
    const x = sym & 1 ? UNTANGLE_U - q[0]! : q[0]!;
    const y = sym & 2 ? UNTANGLE_U - q[1]! : q[1]!;
    return sym & 4 ? [y, x] : [x, y];
  };
  return { ...p, dots: p.dots.map(turn), home: p.home!.map(turn) };
}
