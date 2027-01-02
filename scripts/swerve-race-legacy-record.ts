/**
 * swerve-race-legacy-record: runs of every Swerve stamp dealt before the race (unstamped lanes, swerveRev 2 to 5), recorded on
 * claude/batch-dec30 at e7e7076d3 before any race code existed: the puzzle, the input log, the server's own score, verdict and
 * extra, and a hash of the replay's final state. swerve-race-legacy-check replays them on today's code (CLAUDE.md rule 2).
 *
 *   bun scripts/swerve-race-legacy-record.ts     writes the fixture (refuses to overwrite)
 *
 * It was run once, before the race. Never run it again over the fixture: today's code would record itself.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { encodeInputEvents, recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { swerveGame2, type SvLevel } from "../src/lib/arcade/swerve2";
import { encodeSwerveRun, replaySwerveRun, type SwerveTap } from "../src/lib/duel/swerve";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { SWERVE_V5_DEAL } from "../src/lib/duel/swerveDealV5.server";
import { SWERVE_V4_DEAL } from "../src/lib/duel/swerveDealV4.server";
import { SWERVE_V3_DEAL } from "../src/lib/duel/swerveDealV3.server";
import { SWERVE_V2_DEAL } from "../src/lib/duel/swerveDealV2.server";
import { stateHash } from "./comebacks-legacy-hash";
import { stableFlipExtra } from "./flip-ladder-legacy-record";
import { serverReplay } from "./replay-server-table";
import { swerve2OracleRun, swerve4OracleRun, swerve5OracleRun } from "./swerve2-oracle";

const FILE = "scripts/fixtures/swerve-race-legacy.json.gz";

function mulberry(seed: number): (n: number) => number {
  let a = seed >>> 0;
  return (n) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) % Math.max(1, n);
  };
}

if (import.meta.main) {
  if (existsSync(FILE))
    throw new Error(`${FILE} exists: it was recorded before the race and is never rebuilt`);
  const error = console.error,
    warn = console.warn;
  console.error = console.warn = () => {};
  const runs: unknown[] = [];
  const keep = (puzzle: any, answer: string, label: string) => {
    const g = gradeAnswer(puzzle, answer, 0) as any;
    runs.push({
      label,
      puzzle,
      answer,
      score: g.score,
      correct: g.isCorrect,
      extra: stateHash(stableFlipExtra(g.extra)),
      hash: stateHash((serverReplay(puzzle, answer) as any).state),
    });
  };
  for (let n = 0; n < 24; n++) {
    const rand = mulberry(900 + n),
      taps: SwerveTap[] = [],
      seed = 1 + rand(2 ** 31 - 2);
    for (let t = 10 + rand(20); t < 3600; t += 8 + rand(50))
      taps.push({ tick: t, dir: rand(2) ? 1 : -1 });
    const raw = (score: number) => encodeSwerveRun({ seed, claimedScore: score, taps });
    keep({ type: "swerve", seed }, raw(replaySwerveRun(seed, raw(0)).score), "lanes");
  }
  const deals = {
    2: SWERVE_V2_DEAL,
    3: SWERVE_V3_DEAL,
    4: SWERVE_V4_DEAL,
    5: SWERVE_V5_DEAL,
  } as const;
  for (const rev of [2, 3, 4, 5] as const)
    for (const level of ["normal", "easy", "hard", "expert"] as const)
      for (let n = 0; n < 8; n++) {
        const rand = mulberry(rev * 1000 + n * 37 + level.length),
          seed = deals[rev][level][(n * 31) % deals[rev][level].length]!;
        const game = swerveGame2(level as SvLevel, rev),
          ranges = game.inputRanges!;
        let events: ArcadeInputEvent[] = [];
        if (n < 3) {
          events =
            rev === 5
              ? swerve5OracleRun(seed, level).events
              : rev === 4
                ? swerve4OracleRun(seed, level).events
                : swerve2OracleRun(seed, level, rev).events;
          if (n) events = events.filter((_, i) => i % (n === 1 ? 9 : 4) !== 2);
        } else
          for (let t = 5; t < game.runTicks; t += 2 + rand(n < 6 ? 30 : 90)) {
            const r = ranges[rand(ranges.length)]!,
              pick = (b: readonly [number, number]) => b[0] + rand(b[1] - b[0] + 1);
            recordInput(
              events,
              { t, k: r.k, a: pick(r.a), b: pick(r.b), c: pick(r.c), d: pick(r.d) },
              ranges,
            );
          }
        const at = new Map(events.map((e) => [e.t, e]));
        let s = game.init(seed);
        while (!game.isOver(s) && s.tick < game.runTicks)
          s = game.step(s, at.get(s.tick + 1) ?? null);
        keep(
          { type: "swerve", seed, swerveRev: rev, ...(level === "normal" ? {} : { level }) },
          `${seed}|${game.score(s)}|${encodeInputEvents(events)}|${s.tick}|`,
          `rev ${rev} ${level} ${n < 3 ? "flown" : "wild"}`,
        );
      }
  console.error = error;
  console.warn = warn;
  writeFileSync(
    FILE,
    gzipSync(JSON.stringify({ recorded: "claude/batch-dec30 e7e7076d3, 31 Dec 2026", runs })),
  );
  console.log(`wrote ${runs.length} runs`, runs.map((r: any) => r.score).join(","));
}
