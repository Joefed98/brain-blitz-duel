/**
 * Records the Tempo redesign's legacy fixture (scripts/fixtures/beat-redesign-legacy.json.gz): Tempo runs on beatRev 14,
 * the stamp rooms dealt before the Retro redesign's beatRev 15 (the Perfect streak worth 25, 18 Dec 2026), at every
 * level as dealt then, plus Normal runs on beatRev 13 and 12, each graded by the server's own code, so
 * beat-redesign-check proves beatRev 15 left them exactly as they were (score, verdict, stored extra and the final
 * checkpoint of the server's replay).
 *
 * Players: the skill-band bot at weak, average, elite and the flawless level under Joe's human limits
 * (scripts/d5-ladder-lib.ts `playDealt`) and beat-ladder-legacy-record's seeded random tapper. Recorded once on main
 * bf811eed, before any beatRev 15 code; never re-record over it.
 *
 *   bun scripts/beat-redesign-legacy-record.ts
 */
import { existsSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { beatGameFor } from "../src/lib/arcade/beat";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import type { PuzzleData } from "../src/lib/duel/types";
import type { Level } from "../src/lib/levels/levels";
import { playDealt } from "./d5-ladder-lib";
import { dealAt } from "./level-tune";
import { beatFinalCheckpoint, encodeEvents, randomBeatEvents, stableExtra, type BeatLegacyFixture, type BeatLegacyRun } from "./beat-ladder-legacy-record";

export const BEAT_REDESIGN_LEGACY = "scripts/fixtures/beat-redesign-legacy.json.gz";

if (import.meta.main) {
  if (existsSync(BEAT_REDESIGN_LEGACY)) throw new Error(`${BEAT_REDESIGN_LEGACY} exists: never re-record over it`);
  const runs: BeatLegacyRun[] = [];
  const add = (level: Level, n: number, kind: string, puzzle: PuzzleData, raw: string) => {
    const g = gradeAnswer(puzzle, raw, 0);
    const rev = (puzzle as unknown as { beatRev?: number }).beatRev ?? 0;
    runs.push({ level, rev, n, kind, puzzle: JSON.stringify(puzzle), raw, score: g.score, isCorrect: g.isCorrect, extra: stableExtra(g.extra), checkpoint: beatFinalCheckpoint(puzzle, raw) });
  };
  for (const level of ["normal", "easy", "hard", "expert"] as Level[]) {
    for (let n = 0; n < 4; n++) {
      const puzzle = dealAt("beat", level, 7_000 + n);
      const p = puzzle as unknown as { seed: number; beatRev?: number };
      if (p.beatRev !== 14) throw new Error(`expected beatRev 14, got ${p.beatRev}`);
      for (const skill of ["weak", "average", "elite", "perfect"] as const) add(level, n, skill, puzzle, (await playDealt("beat", puzzle, skill)).raw);
      add(level, n, "random", puzzle, encodeEvents(puzzle, randomBeatEvents(p.seed + n, beatGameFor(p.beatRev, level).runTicks)));
    }
  }
  for (const rev of [12, 13]) {
    for (let n = 0; n < 2; n++) {
      const base = dealAt("beat", "normal", 7_100 + n) as unknown as { seed: number };
      const puzzle = { type: "beat", seed: base.seed, beatRev: rev } as unknown as PuzzleData;
      for (const skill of ["average", "elite"] as const) add("normal", n, skill, puzzle, (await playDealt("beat", puzzle, skill)).raw);
      add("normal", n, "random", puzzle, encodeEvents(puzzle, randomBeatEvents(base.seed + rev, beatGameFor(rev).runTicks)));
    }
  }
  const out: BeatLegacyFixture = { recordedOn: "main bf811eed (beatRev 14 at every level, 13 and 12 at Normal; before beatRev 15)", runs };
  writeFileSync(BEAT_REDESIGN_LEGACY, gzipSync(JSON.stringify(out)));
  console.log(`wrote ${runs.length} runs (scores ${runs.map((r) => r.score).join(" ")})`);
}
