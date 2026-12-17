/**
 * Records the Word redesign's legacy fixture (scripts/fixtures/word-redesign-legacy.json.gz) on the commit BEFORE the
 * redesign (the base, f2d73cc2): for Strikeout, Nucleus, Forage and Lookout at every level, on fixed seeds, the deal as
 * it was and the grade of several answers built from the deal's own server data (a strong one, a partial one, an empty
 * one, one with mistakes). word-redesign-check replays every grade on today's code and proves the deals, pinned to the
 * era before the redesign (pinPreWordRedesign), are exactly these.
 *
 *   bun scripts/word-redesign-record.ts <out.json.gz>     (run in a checkout of the base commit)
 *
 * Kept generic on purpose: it imports nothing the redesign added, so it runs on the base as it is.
 */
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { withSeededRandom } from "../src/lib/duel/random";
import type { PuzzleData } from "../src/lib/duel/types";

export const REDESIGN_TYPES = ["strikeout", "wordsmith", "wordhunt", "wordsearch"] as const;
export const REDESIGN_LEVELS = ["normal", "easy", "hard", "expert"] as const;
export const REDESIGN_SEEDS = [11, 2024, 31337, 900001];

type AnyPuzzle = PuzzleData & Record<string, unknown>;

/** Answers built from a deal's own server data (deterministic). */
export function legacyAnswers(p: AnyPuzzle): string[] {
  if (p.type === "strikeout") {
    const words = (p["words"] as string[] | undefined) ?? [];
    const solveAll = words.map((w, i) => `${i}${w}`).join(",");
    const guesses = words.slice(0, 2).flatMap((w, i) => [...new Set(w)].filter((c) => !"AEIOU".includes(c)).map((c) => `${i}${c}`)).join(",");
    const wrong = words.map((_, i) => `${i}Q,${i}Z,${i}XXXXX`).join(",");
    return [solveAll, guesses, wrong, ""];
  }
  if (p.type === "wordsmith") {
    const words = ((p["words"] as { word: string }[] | undefined) ?? []).map((w) => w.word);
    return [words.slice(0, 40).join(","), [...words].reverse().slice(0, 12).join(","), `${words.slice(0, 3).join(",")},NOTAWORD,${words[0] ?? ""}`, ""];
  }
  if (p.type === "wordhunt") {
    const words = (p["words"] as { word: string; path: number[] }[] | undefined) ?? [];
    const enc = (list: typeof words) => list.map((w) => `${w.word}:${w.path.join("-")}`).join(",");
    return [enc(words.slice(0, 60)), `${enc(words.slice(0, 8))},!0-1-2-3,!5-4-3-2`, enc([...words].reverse().slice(0, 5)), ""];
  }
  if (p.type === "wordsearch") {
    const placements = (p["placements"] as { cells: number[] }[] | undefined) ?? [];
    const bonus = p["bonus"] as { cells: number[] } | undefined;
    const sel = (list: number[][]) => list.map((c) => c.join("-")).join(",");
    return [sel([...placements.map((x) => x.cells), ...(bonus ? [bonus.cells] : [])]), sel(placements.slice(0, 3).map((x) => [...x.cells].reverse())), sel([[0, 1, 2], ...placements.slice(0, 1).map((x) => x.cells)]), ""];
  }
  return [""];
}

export function dealFor(type: string, level: string, seed: number): AnyPuzzle {
  return withSeededRandom(seed, () => generatePuzzle(type as never, level === "normal" ? {} : ({ level } as never))) as AnyPuzzle;
}

if (import.meta.main) {
  const out = process.argv[2];
  if (!out) throw new Error("usage: bun scripts/word-redesign-record.ts <out.json.gz>");
  const cases: { type: string; level: string; seed: number; puzzle: AnyPuzzle; grades: { answer: string; ms: number; score: number; isCorrect: boolean; extra: unknown }[] }[] = [];
  for (const type of REDESIGN_TYPES)
    for (const level of REDESIGN_LEVELS)
      for (const seed of REDESIGN_SEEDS) {
        const puzzle = dealFor(type, level, seed);
        const grades = legacyAnswers(puzzle).flatMap((answer) =>
          [0, 30_000].map((ms) => {
            const g = gradeAnswer(puzzle, answer, ms);
            return { answer, ms, score: g.score, isCorrect: g.isCorrect, extra: g.extra ?? null };
          }),
        );
        cases.push({ type, level, seed, puzzle, grades });
      }
  writeFileSync(out, gzipSync(JSON.stringify({ recordedOn: "f2d73cc2", cases })));
  console.log(`wrote ${cases.length} deals, ${cases.reduce((n, c) => n + c.grades.length, 0)} grades to ${out}`);
}
