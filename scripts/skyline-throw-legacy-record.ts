/**
 * Records skyline-throw-check's legacy fixture (scripts/fixtures/skyline-throw-legacy.json.gz): High Rise runs on every stamp
 * dealt before skylineRev 16 (no stamp, 2 to 15), each graded by the server's own code, so the check can prove the thrown floor
 * left them exactly as they were: the same score, the same stored extra and the same whole state, tick by tick.
 *
 *   bun scripts/skyline-throw-legacy-record.ts        # recorded on claude/batch-dec30 1976a7c9, before skylineRev 16
 *
 * The players: the skill-band bot at four strengths and a seeded random tapper (misses, so lives are lost). It refuses to
 * write over a recording.
 */
import { createHash } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

import { skylineGameFor } from "../src/lib/arcade/skyline";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { encodeSkylineRun } from "../src/lib/duel/skyline";
import type { PuzzleData } from "../src/lib/duel/types";
import { puzzleLevel } from "../src/lib/levels/levels";
import { bot } from "./arcade-skill-bands/bots/skyline";
import { Human, type SkillLevel } from "./arcade-skill-bands/human";

export const SKYLINE_THROW_LEGACY = new URL("./fixtures/skyline-throw-legacy.json.gz", import.meta.url);
/** Levels came with skylineRev 11 and up. */
export const LEGACY_DEALS: readonly (readonly [number | null, string])[] = [null, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].flatMap((rev) =>
  (rev !== null && rev >= 11 ? ["normal", "easy", "hard", "expert"] : ["normal"]).map((level) => [rev, level] as const),
);
const PLAYERS = ["weak", "average", "elite", "perfect", "random"] as const;

export interface ThrowLegacyRun {
  puzzle: PuzzleData;
  raw: string;
  score: number;
  tick: number;
  /** The stored extra without its timing. */
  extra: string;
  /** Every tick's whole state, hashed. */
  states: string;
}

/** What the server stores for a run, and the run's states replayed tick by tick. */
export function legacyOutcome(puzzle: PuzzleData, raw: string): Omit<ThrowLegacyRun, "puzzle" | "raw"> {
  const error = console.error;
  console.error = () => {};
  const g = gradeAnswer(puzzle, raw, 0);
  console.error = error;
  const extra = { ...((g.extra ?? {}) as Record<string, unknown>) };
  delete extra["diag"];
  const p = puzzle as unknown as { seed: number; skylineRev?: number };
  const game = skylineGameFor(p.skylineRev, puzzleLevel(puzzle));
  const taps = new Set(raw.split("|")[2]!.split(",").map(Number));
  const hash = createHash("sha256");
  let s = game.init(p.seed);
  while (!game.isOver(s) && s.tick < game.runTicks) hash.update(JSON.stringify((s = game.step(s, taps.has(s.tick + 1)))));
  return { score: g.score, tick: s.tick, extra: JSON.stringify(extra), states: hash.digest("hex").slice(0, 24) };
}

if (import.meta.main) {
  if (existsSync(SKYLINE_THROW_LEGACY)) throw new Error("already recorded: never over a recording");
  const runs: ThrowLegacyRun[] = [];
  for (const [rev, level] of LEGACY_DEALS)
    for (const [n, who] of PLAYERS.entries()) {
      const seed = 7_000_003 * (n + 1) + 997 * (rev ?? 1);
      const puzzle = { type: "skyline", seed, ...(rev === null ? {} : { skylineRev: rev }), ...(level === "normal" ? {} : { level }) } as unknown as PuzzleData;
      const game = skylineGameFor(rev ?? undefined, puzzleLevel(puzzle));
      let taps: number[] = [];
      if (who === "random") {
        let h = (seed * 2_654_435_761) >>> 0;
        for (let t = 10; t < 3600; taps.push(t)) t += 20 + ((h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0) % 71);
      } else taps = [...((bot as never as (o: unknown) => { taps?: number[] })({ game, seed, rev, human: new Human("skyline", seed, who as SkillLevel) }).taps ?? [])];
      taps = taps.filter((t) => t <= game.runTicks);
      const play = new Set(taps);
      let s = game.init(seed);
      while (!game.isOver(s) && s.tick < game.runTicks) s = game.step(s, play.has(s.tick + 1));
      const raw = encodeSkylineRun({ seed, claimedScore: game.score(s), inputs: taps, endTick: s.tick, checkpoints: [] });
      runs.push({ puzzle, raw, ...legacyOutcome(puzzle, raw) });
    }
  writeFileSync(SKYLINE_THROW_LEGACY, gzipSync(JSON.stringify({ recorded: "claude/batch-dec30 1976a7c9, before skylineRev 16", runs })));
  console.log(`${runs.length} runs; scores ${runs.map((r) => r.score).join(" ")}`);
}
