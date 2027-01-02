/**
 * Proof that the difficulty pass (2 Jan 2027) left every older round alone: runs played on the stamps rooms dealt before
 * it, recorded on the tree before any change (commit in the fixture), each with a hash of everything the server's grade
 * returns. `arcade-difficulty-check` replays them.
 *
 *   bun scripts/arcade-difficulty/legacy.ts <out.json> [games…]     records (only ever on the tree before the change)
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { gradeAnswer } from "../../src/lib/duel/generate.server";
import type { PuzzleData, PuzzleType } from "../../src/lib/duel/types";
import { LEVELS, type Level } from "../../src/lib/levels/levels";
import { dealAt, type Strength } from "./lib";
import { playerFor } from "./players";

export interface LegacyRun {
  type: PuzzleType;
  level: Level;
  puzzle: PuzzleData;
  raw: string;
  score: number;
  hash: string;
}
export const gradeHash = (puzzle: PuzzleData, raw: string): { score: number; hash: string } => {
  const r = gradeAnswer(puzzle, raw, 0) as any;
  // How long the replay took is the one figure that differs from run to run.
  if (r.extra?.diag) r.extra = { ...r.extra, diag: { ...r.extra.diag, replayMs: 0 } };
  return { score: r.score, hash: createHash("sha256").update(JSON.stringify(r)).digest("hex").slice(0, 16) };
};

if (import.meta.main) {
  const [out, ...types] = process.argv.slice(2);
  const old: LegacyRun[] = existsSync(out!) ? JSON.parse(readFileSync(out!, "utf8")) : [];
  for (const type of types as PuzzleType[]) {
    const player = await playerFor(type);
    for (const level of LEVELS)
      for (const [n, strength] of [[31, "beginner"], [47, "good"]] as [number, Strength][]) {
        const puzzle = dealAt(type, level, n);
        const { raw } = player(puzzle, strength, level);
        old.push({ type, level, puzzle, raw, ...gradeHash(puzzle, raw) });
      }
    writeFileSync(out!, JSON.stringify(old));
    console.log(type, old.filter((r) => r.type === type).map((r) => r.score).join(" "));
  }
  writeFileSync(out!.replace(/\.json$/, ".json.gz"), gzipSync(JSON.stringify(old), { level: 9 }));
}
