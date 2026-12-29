/**
 * The nine Logic games of the agreed-gameplay build, second half (22 Dec 2026): Polypotions, Regions, Loopline, Hanoi,
 * Colour Flood, Crowns, Round Trip, Codebreaker and Ball Tracker, as they dealt and scored on main 73e2e2bc before any
 * rule changed. `recordLegacy` was run there once (scripts/logic-agreed-b-legacy-record.ts); logic-agreed-b-legacy-check
 * grades the same stored puzzles and answers again, and re-deals each puzzle with the game's own pin set.
 */
import { createHash } from "node:crypto";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { encodeTimeline, type TimedDraft } from "../src/lib/duel/standard/timeline";
import { seededRng, type SeededRng } from "../src/lib/duel/seededRng";
import type { DealPin } from "../src/lib/duel/dealEra";
import type { PuzzleData } from "../src/lib/duel/types";

export const LEGACY_TYPES = ["tubes", "fillomino", "fences", "tower", "flood", "queens", "roundtrip", "codebreaker", "balltrack"] as const;
export type LegacyType = (typeof LEGACY_TYPES)[number];
export const LEGACY_LEVELS = ["normal", "easy", "hard", "expert"] as const;
export type LegacyLevel = (typeof LEGACY_LEVELS)[number];
export const LEGACY_SEEDS = [3, 71, 1009, 20261222] as const;
export const LEGACY_FIXTURE = new URL("./fixtures/logic-agreed-b-legacy.json.gz", import.meta.url).pathname;

export interface LegacyAnswer {
  sent: string;
  ms: number;
  received: number | null;
  score: number;
  /** Digest of the whole stored grade. */
  graded: string;
}
export interface LegacyDeal {
  type: LegacyType;
  level: LegacyLevel;
  seed: number;
  puzzle: unknown;
  answers: LegacyAnswer[];
}

const digest = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 20);

export function legacyDeal(type: LegacyType, level: LegacyLevel, seed: number, pins: readonly DealPin[]): PuzzleData {
  return withSeededRandom(seed, () => generatePuzzle(type, { bankSeed: seed, ...(level === "normal" ? {} : { level }) }, pins.length ? { pins } : undefined));
}

export function legacyGrade(puzzle: PuzzleData, a: Pick<LegacyAnswer, "sent" | "ms" | "received">): { score: number; graded: string } {
  const g = gradeAnswer(puzzle, a.sent, a.ms, undefined, a.received ?? undefined);
  return { score: g.score, graded: digest(g) };
}

/** Each growing draft at an even pace, as the phone's timeline sends it. */
function timed(drafts: string[], startMs: number, stepMs: number): string {
  if (!drafts.length) return "";
  const t: TimedDraft[] = drafts.map((draft, i) => ({ t: startMs + i * stepMs, draft }));
  return drafts[drafts.length - 1]! + encodeTimeline(t);
}

function gridDrafts(blank: string[], fills: [number, string][]): string[] {
  const cur = [...blank];
  return fills.map(([i, ch]) => {
    cur[i] = ch;
    return cur.join("");
  });
}

type Any = Record<string, never> & { [k: string]: unknown };

/** Answers for a puzzle: solved, solved with mistakes on the way, part done, wrong, junk. */
function answersFor(p: PuzzleData, r: SeededRng): string[] {
  const q = p as unknown as Any;
  const out: string[] = ["", "junk,!!"];
  const prefixes = (tokens: string[], sep: string) => tokens.map((_, i) => tokens.slice(0, i + 1).join(sep));
  switch (p.type) {
    case "queens":
    case "fences": {
      const n = p.type === "queens" ? p.size * p.size : 2 * p.size * (p.size + 1);
      const sol = q.solution as number[];
      const blank = new Array<string>(n).fill("0");
      const right = sol.map((c) => [c, "1"] as [number, string]);
      const wrongs = Array.from({ length: 3 }, () => r.below(n)).filter((c) => !sol.includes(c));
      const wander: [number, string][] = wrongs.flatMap((c) => [[c, "1"], [c, "x"]] as [number, string][]);
      out.push(timed(gridDrafts(blank, right), 500, 900));
      out.push(timed(gridDrafts(blank, [...wander, ...right]), 700, 1500));
      out.push(gridDrafts(blank, right).pop()!);
      out.push(timed(gridDrafts(blank, right.slice(0, Math.ceil(sol.length / 2))), 400, 2000));
      out.push(timed(gridDrafts(blank, [...right.slice(0, 3), ...wrongs.map((c) => [c, "1"] as [number, string])]), 400, 2000));
      break;
    }
    case "fillomino": {
      const sol = q.solution as number[];
      const blank = p.givens.map(String);
      const open = p.givens.flatMap((g, i) => (g ? [] : [i]));
      const right = open.map((c) => [c, String(sol[c])] as [number, string]);
      const wrong = open.slice(0, 3).map((c) => [c, String((sol[c]! % 5) + 1)] as [number, string]);
      out.push(timed(gridDrafts(blank, right), 500, 700));
      out.push(timed(gridDrafts(blank, [...wrong, ...right]), 500, 900));
      out.push(gridDrafts(blank, right).pop()!);
      out.push(timed(gridDrafts(blank, right.slice(0, right.length >> 1)), 500, 900));
      out.push(timed(gridDrafts(blank, [...right.slice(3, 9), ...wrong]), 500, 900));
      break;
    }
    case "tower":
    case "tubes": {
      const sol = (q.solution as string).split(",");
      const back = sol[0]!.split(">").reverse().join(">");
      const undo = p.type === "tubes" ? [sol[0]!, "u", ...sol] : [sol[0]!, back, ...sol];
      out.push(timed(prefixes(sol, ","), 500, 800), timed(prefixes(undo, ","), 500, 1200), sol.join(","));
      out.push(timed(prefixes(sol.slice(0, sol.length >> 1), ","), 500, 1100));
      const n = p.type === "tubes" ? p.tubes.length : 4;
      out.push(timed(prefixes(Array.from({ length: 24 }, () => `${r.below(n)}>${r.below(n)}`), ","), 300, 900));
      if (p.type === "tubes") out.push(timed(prefixes([...sol.slice(0, 5), "r", "u", ...sol.slice(0, 4)], ","), 300, 900));
      break;
    }
    case "flood": {
      const sol = (q.solution as number[]).map(String);
      const c = (q.colours as number | undefined) ?? 5;
      out.push(timed(prefixes(sol, ","), 500, 1500), sol.join(","), timed(prefixes(sol.slice(0, 5), ","), 500, 2500));
      out.push(timed(prefixes(Array.from({ length: 12 }, () => String(r.below(c))), ","), 500, 2500));
      out.push(timed(prefixes([sol[0]!, sol[1]!, "-1", sol[1]!, ...sol.slice(2)], ","), 500, 1700));
      break;
    }
    case "roundtrip": {
      const sol = q.solution as number[];
      const log = (order: number[], gap: number) => `rt1:${order.map((t, i) => `${t}@${600 + i * gap}`).join(",")}`;
      const loop = [...sol, sol[0]!];
      out.push(log(loop, 1200), log([...loop].reverse(), 4200), log(sol.slice(0, sol.length >> 1), 1500), log(sol, 2000));
      const shuffled = [...sol];
      [shuffled[1], shuffled[4]] = [shuffled[4]!, shuffled[1]!];
      out.push(log([...shuffled, shuffled[0]!], 1700));
      out.push(`rt1:${sol[0]}@500,${sol[2]}@900,u@1400,${sol.slice(1).map((t, i) => `${t}@${2000 + i * 900}`).join(",")},${sol[0]}@40000`);
      break;
    }
    case "codebreaker": {
      const code = q.code as number[];
      const guess = () => Array.from({ length: p.pegs }, () => r.below(p.colours)).join("");
      const log = (g: string[], gap: number) => `cb1:${g.map((x, i) => `${x}@${3000 + i * gap}`).join(",")}`;
      for (const n of [0, 2, p.par - 1, p.tries - 1]) out.push(log([...Array.from({ length: n }, guess), code.join("")], 9000));
      out.push(log(Array.from({ length: 4 }, guess), 11000), log(Array.from({ length: p.tries + 1 }, guess), 5000));
      break;
    }
    case "balltrack": {
      const start = q.start as number[];
      const sol = q.solution as number[];
      const n = start.length;
      const links: Record<number, number> = p.level === "hard" ? { 5: 3 } : p.level === "expert" ? { 5: 3, 7: 1 } : {};
      const taps = start.flatMap((s, i) => (s !== sol[i] && links[i] === undefined ? [i] : []));
      const line = (gap: number, first: string[]) => [...first, ...taps.map((i) => `t${i}`), "g"].map((x, i) => `${x}.${800 + i * gap}`).join(",");
      out.push(line(900, []), line(3000, ["t0", "u"]), line(5000, ["g", "t0", "g", "t0"]), "g.2000");
      out.push(Array.from({ length: 14 }, (_, i) => `${["t" + r.below(n), "t" + r.below(n), "u", "g", "r"][r.below(5)]}.${700 + i * 2900}`).join(","));
      break;
    }
  }
  return out;
}

export function recordLegacy(): LegacyDeal[] {
  const out: LegacyDeal[] = [];
  for (const type of LEGACY_TYPES)
    for (const level of LEGACY_LEVELS)
      for (const seed of LEGACY_SEEDS) {
        const puzzle = legacyDeal(type, level, seed, []);
        const limit = (puzzle as { timeLimitMs?: number }).timeLimitMs ?? 90_000;
        const answers = answersFor(puzzle, seededRng(seed + type.length)).flatMap((sent, i) =>
          ([[Math.round(limit * 0.7), null], [Math.round(limit * (0.1 + 0.05 * i)), Math.round(limit * 0.1)]] as [number, number | null][]).map(([ms, received]) => {
            const a = { sent, ms, received };
            return { ...a, ...legacyGrade(puzzle, a) };
          }),
        );
        out.push({ type, level, seed, puzzle, answers });
      }
  return out;
}
