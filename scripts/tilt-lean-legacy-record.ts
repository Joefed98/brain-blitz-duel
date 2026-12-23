/**
 * Records tilt-lean-check's legacy fixture (scripts/fixtures/tilt-lean-legacy.json.gz): Tilt runs on tiltRev 13 (the
 * stamp rooms dealt before tiltRev 14's lean steering, the Strategy redesign build, 18 Dec 2026) on Normal's proved
 * deal and every level's, each with its server score, flag, final-state digest and checkpoints digest, so the check
 * proves tiltRev 13 replays exactly as before.
 *
 *   bun scripts/tilt-lean-legacy-record.ts        # recorded on main bf811eed, before tiltRev 14
 *
 * Run once; never re-record over it.
 */
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { TILT_DEAL_V13 } from "../src/lib/duel/tiltDealV13.server";
import { TILT_DEAL_LEVELS_V13 } from "../src/lib/duel/tiltDealLevelsV13.server";
import { botLog, encode, randomLog, row, type Row } from "./tilt-rev11-record";

export const TILT_LEAN_LEGACY = "scripts/fixtures/tilt-lean-legacy.json.gz";

if (import.meta.main) {
  const runs: (Row & { deal: string })[] = [];
  const lists: [string, readonly number[]][] = [["normal", TILT_DEAL_V13], ...Object.entries(TILT_DEAL_LEVELS_V13 as Record<string, readonly number[]>)];
  for (const [deal, list] of lists) {
    for (let k = 0; k < 3; k++) {
      const seed = list[k * 3]!;
      runs.push({ deal, ...row(13, seed, `random ${k}`, encode(13, seed, randomLog(13, seed, k + 61))) });
      for (const level of ["weak", "average", "elite"] as const) runs.push({ deal, ...row(13, seed, level, encode(13, seed, botLog(13, seed, level))) });
    }
  }
  writeFileSync(TILT_LEAN_LEGACY, gzipSync(JSON.stringify({ recordedOn: "main bf811eed (tiltRev 13, before tiltRev 14)", runs })));
  console.log(`wrote ${runs.length} runs`);
}
