/**
 * swerve-sight-legacy-record: swerveRev 6 (the space race as first built) recorded on claude/batch-dec30 at 18fdbb37b, before any
 * swerveRev 7 code existed: proved runs, the three computer players and wild thumbs on dealt courses at every level, each with the
 * puzzle, the input log, the server's own score, verdict and extra, and a hash of the replay's final state.
 * swerve-sight-legacy-check replays them on today's code (CLAUDE.md rule 2).
 *
 *   bun scripts/swerve-sight-legacy-record.ts     writes the fixture (refuses to overwrite)
 *
 * It was run once, before swerveRev 7. Never run it again over the fixture: today's code would record itself.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { spawn } from "node:child_process";
import type { SvrLevel } from "../src/lib/arcade/swerveRaceLevels";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { SWERVE_V6_DEAL } from "../src/lib/duel/swerveDealV6.server";
import { stateHash } from "./comebacks-legacy-hash";
import { stableFlipExtra } from "./flip-ladder-legacy-record";
import { serverReplay } from "./replay-server-table";
import { raceAnswer } from "./swerve-race/log";
import { fly, type Ev } from "./swerve-race/pilot";
import { PLAYERS } from "./swerve-race/players";
import { proofRun } from "./swerve-race/proofs";

const FILE = "scripts/fixtures/swerve-sight-legacy.json.gz",
  LEVELS = ["normal", "easy", "hard", "expert"] as const;

function mulberry(seed: number): (n: number) => number {
  let a = seed >>> 0;
  return (n) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) % Math.max(1, n);
  };
}
function record(level: SvrLevel): unknown[] {
  const runs: unknown[] = [],
    deal = SWERVE_V6_DEAL[level];
  const keep = (i: number, events: Ev[], label: string): void => {
    const [seed, best] = deal[i % deal.length]!,
      puzzle = {
        type: "swerve",
        seed,
        swerveRev: 6,
        best,
        timeLimitMs: 93_000,
        ...(level === "normal" ? {} : { level }),
      } as any,
      answer = raceAnswer(seed, level, best, events, 6),
      g = gradeAnswer(puzzle, answer, 0) as any;
    runs.push({
      label: `${level} ${label}`,
      puzzle,
      answer,
      score: g.score,
      correct: g.isCorrect,
      extra: stateHash(stableFlipExtra(g.extra)),
      hash: stateHash((serverReplay(puzzle, answer) as any).state),
    });
  };
  for (let n = 0; n < 12; n++) keep(n * 10, proofRun(level, deal[n * 10]![0], 6), "proved");
  (["master", "good", "beginner"] as const).forEach((who, w) => {
    for (let n = 0; n < 4; n++) {
      const i = 3 + w * 17 + n * 23;
      keep(i, fly(deal[i % deal.length]![0], level, PLAYERS[who], n + 1, {}, 6).events, who);
    }
  });
  for (let n = 0; n < 6; n++) {
    const rand = mulberry(6000 + n * 41 + level.length),
      events: Ev[] = [];
    let count = 0;
    for (let t = 4 + rand(9); t < 5400; t += 2 + rand(n < 3 ? 24 : 80)) {
      const act = rand(4) ? 0 : 1 + rand(4);
      if (act) count = (count + 1) & 3;
      events.push({
        t,
        k: 1,
        a: rand(65) - 32,
        b: rand(65) - 32,
        c: (rand(4) ? 1 : 0) | (act << 1) | (count << 4),
        d: 0,
      });
    }
    keep(7 + n * 19, events, "wild");
  }
  return runs;
}

if (import.meta.main) {
  const error = console.error,
    warn = console.warn;
  if (process.argv[2] === "--worker") {
    console.error = console.warn = () => {};
    const got = record(process.argv[3] as SvrLevel);
    console.error = error;
    console.warn = warn;
    await Bun.write(Bun.stdout, JSON.stringify(got));
    process.exit(0);
  }
  if (existsSync(FILE))
    throw new Error(`${FILE} exists: it was recorded before swerveRev 7 and is never rebuilt`);
  const runs = (
    await Promise.all(
      LEVELS.map(
        (level) =>
          new Promise<unknown[]>((ok, no) => {
            const p = spawn(process.execPath, [import.meta.path, "--worker", level], {
              stdio: ["ignore", "pipe", "inherit"],
            });
            let text = "";
            p.stdout.on("data", (d) => (text += d));
            p.on("close", (c) =>
              c ? no(new Error(`${level}: ${c}`)) : ok(JSON.parse(text) as unknown[]),
            );
          }),
      ),
    )
  ).flat();
  writeFileSync(
    FILE,
    gzipSync(JSON.stringify({ recorded: "claude/batch-dec30 18fdbb37b, 2 Jan 2027", runs })),
  );
  console.log(`wrote ${runs.length} runs`, runs.map((r: any) => r.score).join(","));
}
