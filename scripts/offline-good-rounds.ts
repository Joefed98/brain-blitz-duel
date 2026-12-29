/**
 * Properly played rounds for the offline-score checks (24 Dec 2026; offline-phone-grade-check and offline-practice-check):
 * recorded runs on today's stamps, or fresh deals played by the repo's own player kits.
 */
import { readFileSync, readdirSync } from "node:fs";

import { OFFLINE_SCORED_TYPES, OPEN_DEAL_TYPES } from "../src/config/offlineScoresConfig";
import { puzzleTimeLimitMs } from "../src/lib/duel/catalogue";
import { dealOne } from "../src/lib/duel/generate.server";
import { encodePipesLog, runPipes } from "../src/lib/duel/pipesValve";
import { currentPracticeStamp, stampSignature } from "../src/lib/duel/practiceStamps";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { KIT_PUZZLES, kitAnswer } from "./challenge-kits";
import { pacedLog } from "./pipeline-valve-bank";
import { SKILLS, makeRng } from "./puzzle-fairness/kit";
import { KITS } from "./puzzle-fairness/kits";
import { nightshiftOracleRun } from "./nightshift-oracle";
import { asPhoneSends, sentAnswer } from "./standard-lib";

export interface Round {
  puzzle: PuzzleData;
  answer: string;
  left: number;
}
const recorded = new Map<string, Round[]>();
const collect = (v: unknown, depth = 0): void => {
  if (!v || typeof v !== "object" || depth > 7) return;
  const r = v as { puzzle?: PuzzleData; answer?: unknown; msRemaining?: unknown };
  if (r.puzzle?.type && typeof r.answer === "string" && OFFLINE_SCORED_TYPES.has(r.puzzle.type)) {
    let current = false;
    try {
      current = stampSignature(r.puzzle) === currentPracticeStamp(r.puzzle.type);
    } catch {
      /* an old shape */
    }
    if (current) recorded.set(r.puzzle.type, [...(recorded.get(r.puzzle.type) ?? []), { puzzle: r.puzzle, answer: r.answer, left: typeof r.msRemaining === "number" ? r.msRemaining : 30_000 }]);
  }
  for (const x of Object.values(v)) if (x && typeof x === "object") collect(x, depth + 1);
};
for (const f of readdirSync("scripts/fixtures")) if (/(demos.*|replay-runs)\.json$/.test(f) && !/before/.test(f)) collect(JSON.parse(readFileSync(`scripts/fixtures/${f}`, "utf8")));

async function played(type: PuzzleType, seed: number): Promise<Round[]> {
  const puzzle = dealOne(type, { bankSeed: seed });
  const limit = puzzleTimeLimitMs(puzzle);
  if (puzzle.type === "nightshift") return [{ puzzle, answer: nightshiftOracleRun(puzzle.seed, puzzle.level, puzzle.shiftRev).raw, left: 0 }];
  if (puzzle.type === "pipes") {
    const log = pacedLog(puzzle, puzzle.solution, false);
    const at = runPipes(puzzle, log, limit).filledAt ?? limit;
    const sent = (events: typeof log, until: number) => encodePipesLog(runPipes(puzzle, events, until).sides, events);
    const half = log.slice(0, Math.ceil(log.length / 2));
    return [{ puzzle, answer: sent(log, at), left: Math.max(0, limit - at) }, { puzzle, answer: sent(half, limit), left: 0 }];
  }
  if (KIT_PUZZLES.has(type)) {
    const runs = [await kitAnswer(puzzle, "best", seed), await kitAnswer(puzzle, "careful", seed)];
    return runs.flatMap((r) => (r ? [{ puzzle, answer: r.answer, left: Math.max(0, r.left) }] : []));
  }
  const kit = KITS[type];
  if (!kit) return [];
  return (["near", "average"] as const).flatMap((skill) => {
    const play = kit.play(puzzle, makeRng(seed), SKILLS[skill], limit);
    const steps = asPhoneSends(puzzle, play.steps).filter((s) => s.atMs <= limit);
    return [steps, steps.slice(0, Math.ceil(steps.length / 2))].flatMap((part, half) => {
      const last = part.at(-1);
      return last ? [{ puzzle, answer: play.timed ? last.answer : sentAnswer(puzzle, part), left: half ? 0 : limit - last.atMs }] : [];
    });
  });
}

/** A game's rounds: each recorded one whole and cut short; with none, or for a sealed game or Night Shift (its recorded runs barely score), three deals played by the kits. */
export async function goodRounds(type: PuzzleType): Promise<Round[]> {
  const list: Round[] = [...(recorded.get(type) ?? []).flatMap((r) => [r, { ...r, answer: r.answer.slice(0, Math.floor(r.answer.length * 0.6)), left: 0 }])];
  if (!OPEN_DEAL_TYPES.has(type) || list.length === 0 || type === "nightshift") for (const seed of [11, 22, 33]) list.push(...(await played(type, seed)));
  return list;
}
