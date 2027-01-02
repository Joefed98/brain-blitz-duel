/**
 * Records Vertigo rounds on vertigoRev 1, 2 and 3 as they graded before the rolling race (vertigoRev 4), for vertigo-roll-check:
 * run once, on the code before it (2b39e41ba, 31 Dec 2026), and never again over its own file.
 * `bun scripts/vertigo-pre-roll-record.ts` writes scripts/fixtures/vertigo-pre-roll-legacy.json.gz.
 */
import { existsSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { VG_INPUT, VG_LEVEL_ORDER, vertigoGameFor, vgCheckpoint } from "../src/lib/arcade/vertigo";
import { vgRaceRun } from "../src/lib/arcade/vertigoRaceLine";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { encodeVertigoRun } from "../src/lib/duel/vertigo";
import { VERTIGO_V2_DEAL } from "../src/lib/duel/vertigoDealV2.server";
import { VERTIGO_V3_DEAL } from "../src/lib/duel/vertigoDealV3.server";

/** What a grade stores, but for how long the replay took. */
export const vertigoKept = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(vertigoKept) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([k]) => k !== "replayMs").map(([k, q]) => [k, vertigoKept(q)])) : v;

if (import.meta.main) {
  const file = new URL("./fixtures/vertigo-pre-roll-legacy.json.gz", import.meta.url);
  if (existsSync(file)) throw new Error("recorded already: an older stamp's runs are never recorded again");
  const runs: { puzzle: PuzzleData; answer: string; graded: string }[] = [];
  for (const level of VG_LEVEL_ORDER)
    for (const rev of [1, 2, 3])
      for (let i = 0; i < 12; i++) {
        // On the race's courses: its proved run, one with nobody there after 15 seconds; else a hand that does anything.
        const deal = (rev === 3 ? VERTIGO_V3_DEAL : VERTIGO_V2_DEAL)[level], seed = rev === 1 ? 1000 + i * 77 : deal[(i * 17) % deal.length]!, g = vertigoGameFor(level, rev);
        const line = rev > 1 && i < 4 ? new Map(vgRaceRun(seed, level).events.map((e) => [e.t, e])) : null, events: ArcadeInputEvent[] = [], checkpoints: ReturnType<typeof vgCheckpoint>[] = [];
        let s = g.init(seed), r = seed + i;
        while (!g.isOver(s)) {
          const t = s.tick + 1;
          r = (r * 1103515245 + 12345) & 0x7fffffff;
          let e: ArcadeInputEvent | null = null;
          if (line) e = i !== 3 || t < 900 ? line.get(t) ?? null : null;
          else if (r % 5 === 0) e = { t, k: VG_INPUT, a: ((r >> 8) % 193) - 96, b: (r >> 16) % 40 === 0 ? 1 : 0, c: (r >> 20) % 60 === 0 ? 1 : 0, d: 0 };
          if (e) events.push(e);
          s = g.step(s, e);
          if (s.tick % 300 === 0) checkpoints.push(vgCheckpoint(s));
        }
        const answer = encodeVertigoRun({ seed, claimedScore: g.score(s), events, endTick: s.tick, checkpoints } as never);
        const puzzle = { type: "vertigo", seed, vertigoRev: rev, puzzleScoreRev: 3, speedPar: 1, ...(level === "normal" ? {} : { level }) } as unknown as PuzzleData;
        runs.push({ puzzle, answer, graded: JSON.stringify(vertigoKept(gradeAnswer(puzzle, answer, 0))) });
      }
  writeFileSync(file, gzipSync(JSON.stringify({ recorded: "2b39e41ba, 31 Dec 2026", runs }), { level: 9 }));
  console.log(runs.length, "runs recorded");
}
