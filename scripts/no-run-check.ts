/**
 * no-run-check (25 Dec 2026, Joe): an arcade round sent with no run (no inputs, no checkpoints, no end tick, no claim)
 * is a plain 0 in every game on the arcade engine, never put under review and never worth a point (noRun.ts).
 *
 *  1. every such game, at every level, on two deals: each shape a phone can send with no run in it scores 0, unflagged,
 *     not won, with no finish or race time, in Practice's grade and a room's (during play and on the reveal);
 *  2. it can never score above 0: games whose replay scores, wins or finishes with nobody playing are still a plain 0,
 *     and such a round is never placed ahead of a player who scored, or of another 0;
 *  3. a run is still judged: a claim, an end tick, a fake checkpoint or an input grades the same with the stamp as
 *     without it, flags included;
 *  4. new rounds only: a round dealt before it (no stamp) is graded as it was; the stamp stays off the phone and out of
 *     the signature that keys practice bests and recorded runs.
 *
 *   bun scripts/no-run-check.ts
 */
import type { ArcadeRevealData } from "../src/lib/arcade/reveal";
import { puzzleTimeLimitMs, usesArcadeClock } from "../src/lib/duel/catalogue";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { stampSignature } from "../src/lib/duel/dealSignature";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { placeFactOf, stampPlaceRev } from "../src/lib/duel/placeRule";
import { PUZZLE_REGISTRY } from "../src/lib/duel/registry";
import { gradeRoomAnswer } from "../src/lib/duel/roomGrade.server";
import { rankKeyOf, roundAhead, survivalRank } from "../src/lib/duel/roundRank";
import type { Graded } from "../src/lib/duel/resultShape";
import { mergePuzzle, splitPuzzle } from "../src/lib/duel/secrets";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { gradeFlagReason } from "../src/lib/rated/match";
import { gradeFlagged } from "../src/lib/rated/practiceDeals.server";

let passed = 0;
const failures: string[] = [];
const ok = (cond: boolean, msg: string) => {
  if (cond) return void passed++;
  failures.push(msg);
  if (failures.length <= 40) console.log(`  FAIL ${msg}`);
};
// The replays log an empty log's missing checkpoints; nothing here reads the console.
console.error = () => {};
console.warn = () => {};

/** A grade without the one figure that differs from run to run (how long the replay took). */
const same = (g: Graded) => JSON.stringify(g, (key, value) => (key === "replayMs" ? 0 : value));
const LEVELS = ["easy", "normal", "hard", "expert"] as const;
const GAMES = (Object.keys(PUZZLE_REGISTRY) as PuzzleType[]).filter(usesArcadeClock);
const wasFlagged = new Set<string>();
const idleScored = new Set<string>();
const idleWon = new Set<string>();
const idleFinished = new Set<string>();

for (const type of GAMES) {
  for (const level of LEVELS) {
    for (const bankSeed of level === "normal" ? [101, 20261225] : [101]) {
      const deal = () => generatePuzzle(type, { unblockRow: null, bankSeed, level });
      const tag = `${type} ${level} ${bankSeed}`;
      // As it is stored and read back: split for the phone, merged for the grade.
      const dealt = deal();
      const { pub, priv } = splitPuzzle(dealt);
      const puzzle = mergePuzzle(pub, priv);
      const { noRunZero, ...rest } = puzzle as PuzzleData & { noRunZero?: number };
      const older = rest as PuzzleData;
      ok(noRunZero === 1, `${tag}: a new deal carries the rule`);
      ok(!("noRunZero" in pub), `${tag}: the stamp isn't sent to the phone`);
      ok(stampSignature(puzzle) === stampSignature(older) && stampSignature(pub) === stampSignature(older), `${tag}: the signature is unchanged`);

      const seed = Number((puzzle as { seed?: number }).seed) || 7;
      const place = stampPlaceRev(puzzle);
      const limit = puzzleTimeLimitMs(puzzle);
      const nowMs = 1_800_000_000_000;
      for (const raw of ["", `${seed}|0||0|`, `${seed + 1}|0||0|`, `${seed}|0||0|~score=0;tick=0`]) {
        const what = `${tag}: ${JSON.stringify(raw)}`;
        const grades: [string, Graded][] = [["practice", gradeAnswer(puzzle, raw, limit)]];
        for (const [phase, ago] of [["puzzle", 2_000], ["reveal", 1_000]] as const)
          grades.push([`room, ${phase}`, gradeRoomAnswer(place, { phase, phaseStartedAt: new Date(nowMs - ago).toISOString(), nowMs }, raw, limit).graded]);
        for (const [where, g] of grades) {
          const reveal = g.extra?.["reveal"] as ArcadeRevealData | undefined;
          ok(g.score === 0, `${what} (${where}) scores 0, not ${g.score}`);
          ok(g.extra?.["flagged"] === false && gradeFlagReason(g.extra) === null, `${what} (${where}) is not under review`);
          ok(!g.isCorrect && !g.correctCount && reveal?.outcome !== "finish", `${what} (${where}) is not a win or a finish`);
          ok(gradeFlagged(g.extra), `${what} (${where}) is never a recorded opponent's run`);
        }
        // Placed with a player who scored 1, and with one who played and scored 0.
        const extra = grades[1]![1].extra;
        const fact = placeFactOf(extra);
        ok(fact !== undefined && !fact.at, `${what}: no finish, race time or survival is stored to place it`);
        for (const score of [1, 0]) {
          for (const place of [fact, undefined]) {
            const mine = rankKeyOf({ slot: 1, roundScore: 0, roundSurvived: survivalRank({ score: 0, extra }), roundFact: place });
            const them = { score, survived: mine.survived === undefined ? undefined : score, place: place && { ...place, at: place.by === "survival" ? score : null } };
            const ahead = roundAhead([mine, them]);
            ok(score ? ahead(mine, them) < 0 && ahead(them, mine) > 0 : ahead(mine, them) === 0, `${what}: placed behind a player on 1, level with one on 0 (${score})`);
          }
        }
      }

      // The same deal with no stamp: the round as it was graded before.
      const before = gradeAnswer(older, "", limit);
      if (before.extra?.["flagged"] === true) wasFlagged.add(type);
      if (before.score > 0) idleScored.add(type);
      if (before.isCorrect) idleWon.add(type);
      if ((before.extra?.["reveal"] as ArcadeRevealData | undefined)?.outcome === "finish") idleFinished.add(type);
      ok(before.extra?.["noRun"] === undefined, `${tag}: an older round doesn't read the rule`);

      // Anything with a run in it: the same grade with and without the stamp.
      if (level === "normal" && bankSeed === 101)
        for (const raw of [`${seed}|5||0|`, `${seed}|0||600|`, `${seed}|0||0|60:1`, `${seed}|0|60:1:0:0:0:0|600|`])
          ok(same(gradeAnswer(puzzle, raw, limit)) === same(gradeAnswer(older, raw, limit)), `${tag}: ${JSON.stringify(raw)} is judged as before`);
    }
  }
}
for (const raw of ["5|0||600|", "5|5||0|", "5|0||0|60:1"]) {
  const puzzle = generatePuzzle("breaker", { unblockRow: null, bankSeed: 101 });
  ok(gradeAnswer(puzzle, raw, 0).extra?.["flagged"] === true, `breaker: ${JSON.stringify(raw)} is still flagged`);
}

// The cases that make the rule worth proving are really in the set.
ok(GAMES.length > 50, `every arcade-engine game is covered (${GAMES.length})`);
ok(wasFlagged.size > 40, `older rounds of ${wasFlagged.size} games still flag an empty answer`);
ok(idleScored.size > 0, "some games' replays score with nobody playing");
// Curl Champ since 2 Jan 2027: Slipstream's longer race (slipstreamRev 4) no longer reaches the finish with nobody playing.
ok(idleWon.has("tilt") && idleFinished.has("curling"), "some games' replays win or finish with nobody playing");

// A puzzle is no arcade round, and an older era deals without the stamp.
ok(!("noRunZero" in generatePuzzle("sudoku", { unblockRow: null, bankSeed: 101 })), "a puzzle carries no stamp");
ok(!("noRunZero" in withDealOptions({ pins: ["preStandard"] }, () => generatePuzzle("breaker", { unblockRow: null, bankSeed: 101 }))), "with an older era pinned a game deals without it");

if (failures.length) {
  console.log(`FAIL: no-run-check: ${failures.length} of ${failures.length + passed} assertions failed`);
  process.exit(1);
}
console.log(
  `PASS: no-run-check: ${passed} assertions over ${GAMES.length} games. No run sent is a plain 0, never under review; older rounds of ` +
    `${wasFlagged.size} games still flag one. Played by nobody, ${idleScored.size} score, ${idleWon.size} win and ${idleFinished.size} finish on their own: all 0 now.`,
);
process.exit(0);
