/**
 * Games audit, Dec 2026 (report only): the players games-figures.ts and games-breakdown.ts share (see games-figures.ts).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync } from "node:fs";
import { gradeAnswer } from "../../src/lib/duel/generate.server";
import { puzzleTimeLimitMs } from "../../src/lib/duel/registry";
import { usesArcadeClock } from "../../src/lib/duel/catalogue";
import type { PuzzleData, PuzzleType } from "../../src/lib/duel/types";
import { LIVE_BANDS } from "../../src/lib/arcade/liveBands";
import { appendClientCounters, arcadeCounters } from "../../src/lib/arcade/diagnostics";
import { GAME_BY_TYPE } from "../arcade-skill-bands/games";
import { Human, HUMAN_LIMITS as ARCADE_LIMITS, type SkillLevel } from "../arcade-skill-bands/human";
import type { SkillBot } from "../arcade-skill-bands/bot";
import { UNITS } from "../arcade-skill-bands/units";
import { KITS } from "../puzzle-fairness/kits";
import { SKILLS, hashText, makeRng, type Skill } from "../puzzle-fairness/kit";
import { asPhoneSends, gradeSteps } from "../standard-lib";
import { playAscend, playChain } from "../speed-levels-tune";

export const FLAWLESS: Skill = { level: "near", pace: 0.3, err: 0, reactionMs: 120, reactionSd: 5 };
export type Who = "average" | "strong" | "perfect";

export interface Run { score: number; finished: boolean; phone?: number; error?: string; extra?: unknown }


export function playPuzzle(puzzle: PuzzleData, who: Who, n: number): Run {
  const skill = who === "average" ? SKILLS.average : who === "strong" ? SKILLS.near : FLAWLESS;
  const limit = puzzleTimeLimitMs(puzzle);
  const rng = makeRng(hashText(`games-audit:${puzzle.type}:${n}:${who}`));
  const play =
    puzzle.type === "numhunt" ? playAscend(puzzle as any, rng, skill, limit)
      : puzzle.type === "chain" ? playChain(puzzle as any, rng, skill)
        : KITS[puzzle.type]!.play(puzzle, rng, skill, limit);
  const run = gradeSteps(puzzle, asPhoneSends(puzzle, play.steps), play.timed);
  return { score: run.score, finished: run.isCorrect, extra: run.graded.extra };
}

const bots = new Map<string, SkillBot>();
export async function playArcade(type: PuzzleType, puzzle: PuzzleData, who: Who): Promise<Run> {
  const spec = GAME_BY_TYPE.get(type)!;
  if (!bots.has(type)) bots.set(type, ((await import(new URL(`../arcade-skill-bands/bots/${type}.ts`, import.meta.url).href)) as { bot: SkillBot }).bot);
  const bot = bots.get(type)!;
  const field = (LIVE_BANDS as any)[type]?.field;
  const loose = puzzle as unknown as Record<string, unknown>;
  const seed = Number(loose["seed"] ?? 0);
  const rev = field && typeof loose[field] === "number" ? (loose[field] as number) : null;
  const game = spec.gameForPuzzle ? spec.gameForPuzzle(puzzle) : spec.gameFor(rev, seed);
  const lv: SkillLevel = who === "average" ? "average" : who === "strong" ? "elite" : "perfect";
  const out = bot({ game, seed, rev, human: new Human(type, seed, lv, who === "strong" ? ARCADE_LIMITS : null), fixes: true });
  let state = game.init(seed);
  const events = out.events ?? [];
  const taps = out.taps ?? [];
  const byTick = new Map(events.map((e) => [e.t, e]));
  const tapSet = new Set(taps);
  const checkpoints: unknown[] = [];
  while (!game.isOver(state) && state.tick < game.runTicks) {
    const t = state.tick + 1;
    state = game.step(state, spec.taps ? tapSet.has(t) : (byTick.get(t) ?? null));
    if (state.tick % (spec.checkpointEvery ?? 300) === 0) checkpoints.push(spec.checkpoint(state));
  }
  const claimed = game.score(state);
  const body = { seed, claimedScore: claimed, events, inputs: taps, taps: [], endTick: state.tick, checkpoints };
  const raw = appendClientCounters(spec.encode(body, rev, seed), arcadeCounters(type, state, claimed));
  const graded = gradeAnswer(puzzle, raw, 0);
  const finished = UNITS[type]?.(state).finished ?? graded.isCorrect;
  return { score: graded.score, finished, phone: claimed, extra: graded.extra };
}


/** One run by `who`, graded by the server's code: the arcade bot when the game has one, else the kit. */
export async function gradeRun(puzzle: PuzzleData, who: Who, n: number): Promise<Run> {
  const type = puzzle.type as PuzzleType;
  const arcade = usesArcadeClock(type) && GAME_BY_TYPE.has(type) && existsSync(new URL(`../arcade-skill-bands/bots/${type}.ts`, import.meta.url));
  return arcade ? playArcade(type, puzzle, who) : playPuzzle(puzzle, who, n);
}
