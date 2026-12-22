/**
 * Records orbit-chase-check's legacy fixture (scripts/fixtures/orbit-chase-legacy.json.gz): Orbit runs on orbitRev 18
 * (the stamp rooms dealt before orbitRev 19 took SET CHECKPOINT away, the Action redesign build, 18 Dec 2026) at every
 * level, on real deals (level-tune's `dealAt`), each graded by the server's own code (`gradeAnswer`), so the check can
 * prove orbitRev 19 left every orbitRev 18 round exactly as it was: the same score, stored extra and final checkpoint.
 *
 *   bun scripts/orbit-chase-legacy-record.ts       # recorded on main bf811eed, before orbitRev 19
 *
 * The players: the skill-band bot at weak, average and elite (scripts/d5-ladder-lib.ts `playDealt`), a seeded random
 * tapper, and SET CHECKPOINT at once then the random taps (its respawn). Run once; never re-record over it.
 */
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { ORBIT_INPUT_CHECKPOINT } from "../src/lib/arcade/orbit";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { puzzleLevel, type Level } from "../src/lib/levels/levels";
import { playDealt } from "./d5-ladder-lib";
import { dealAt } from "./level-tune";
import { encodeEvents, orbitFinalCheckpoint, randomEvents, stableExtra, type OrbitLegacyFixture, type OrbitLegacyRun } from "./orbit-lost-legacy-record";

export const ORBIT_CHASE_LEGACY = "scripts/fixtures/orbit-chase-legacy.json.gz";

if (import.meta.main) {
  const LEVELS: Level[] = ["normal", "easy", "hard", "expert"];
  const puzzles: string[] = [];
  const runs: OrbitLegacyRun[] = [];
  for (const level of LEVELS) {
    for (let n = 0; n < 5; n++) {
      const puzzle = dealAt("orbit", level, n);
      const rev = (puzzle as unknown as { orbitRev?: number }).orbitRev;
      if (rev !== 18) throw new Error(`expected orbitRev 18, got ${rev}`);
      if (puzzleLevel(puzzle) !== level) throw new Error(`expected level ${level}`);
      const p = puzzles.push(JSON.stringify(puzzle)) - 1;
      const add = (kind: string, raw: string) => {
        const g = gradeAnswer(puzzle, raw, 0);
        runs.push({ level, n, kind, p, raw, score: g.score, isCorrect: g.isCorrect, correctCount: g.correctCount ?? null, extra: stableExtra(g.extra), checkpoint: orbitFinalCheckpoint(puzzle, raw) });
      };
      for (const skill of ["weak", "average", "elite"] as const) add(skill, (await playDealt("orbit", puzzle, skill)).raw);
      const rnd = randomEvents((puzzle as unknown as { seed: number }).seed + n);
      add("random", encodeEvents(puzzle, rnd).raw);
      add("checkpoint", encodeEvents(puzzle, [{ t: 3, k: ORBIT_INPUT_CHECKPOINT, a: 0, b: 0, c: 0, d: 0 }, ...rnd.slice(0, 20)]).raw);
      // A checkpoint set later, from the second planet's orbit (as a player would after the first catch).
      add("checkpoint-late", encodeEvents(puzzle, [...rnd.slice(0, 2), { t: rnd[1]!.t + 90, k: ORBIT_INPUT_CHECKPOINT, a: 0, b: 0, c: 0, d: 0 }, ...rnd.slice(2, 24)]).raw);
    }
  }
  const out: OrbitLegacyFixture = { recordedOn: "main bf811eed (orbitRev 18, before orbitRev 19)", puzzles, runs };
  writeFileSync(ORBIT_CHASE_LEGACY, gzipSync(JSON.stringify(out)));
  console.log(`wrote ${runs.length} runs on ${puzzles.length} deals (scores ${runs.map((r) => r.score).join(" ")})`);
}
