/**
 * Swerve's proved deal on swerveRev 5 (26 Dec 2026, docs/arcade-standard/swerve.md "swerveRev 5"): writes
 * src/lib/duel/swerveDealV5.server.ts. A candidate is kept for a level only when the oracle (scripts/swerve2-oracle.ts
 * swerve5OracleRun, its inputs SV_ORACLE_GAP ticks apart) scores exactly 200 through the server's grade of the dealt
 * puzzle, never flagged, and the field keeps an escape path for a ship whose gun breaks nothing (scripts/swerve4-escape.ts).
 *
 *   bun scripts/swerve5-deal.ts [--check]                        build (or check, byte for byte) the deal file
 *   bun scripts/swerve5-deal.ts --level=hard --out=<file.json>   one level's kept seeds (to build the levels side by side)
 *   bun scripts/swerve5-deal.ts --from=<dir> [--check]           the file from <dir>/<level>.json files
 *
 * The candidates are the 260 seeds of the earlier deals (SWERVE2_DEAL_CANDIDATES), the same for every level.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { SWERVE_REV_AUTO, type SvLevel } from "../src/lib/arcade/swerve2";
import { SWERVE2_DEAL_CANDIDATES, SWERVE2_DEAL_LEVELS, swerve2ProofRun } from "./swerve2-deal";
import { swerve4Escape } from "./swerve4-escape";

export const SWERVE5_DEAL_FILE = "src/lib/duel/swerveDealV5.server.ts";

export function swerve5Keep(level: SvLevel): number[] {
  return SWERVE2_DEAL_CANDIDATES.filter((seed) => {
    const r = swerve2ProofRun(level, seed, SWERVE_REV_AUTO);
    return r.score === 200 && !r.flagged && swerve4Escape(seed, level, 0, false, SWERVE_REV_AUTO).closedAt === null;
  });
}

export function swerve5DealSource(kept: Record<string, number[]>): string {
  return `/**
 * Swerve's proved deal on swerveRev 5 (the gun that fires by itself and the Lance that pays by the cut, 26 Dec 2026; built by
 * \`bun scripts/swerve5-deal.ts\`, do not edit): for each level, the seeds on which the oracle scores exactly 200 through the
 * server's grade of the dealt puzzle and a ship whose gun breaks nothing still has a way through. Kept of the ${SWERVE2_DEAL_CANDIDATES.length} candidates: ${SWERVE2_DEAL_LEVELS.map((l) => `${l} ${kept[l]!.length}`).join(", ")}.
 */
export const SWERVE_V5_DEAL: Readonly<Record<"normal" | "easy" | "hard" | "expert", readonly number[]>> = {
${SWERVE2_DEAL_LEVELS.map((l) => `  ${l}: [${kept[l]!.join(",")}],`).join("\n")}
};

/** The seed a room deals at a level: one of the level's proved seeds, picked by the room's own seed. */
export function swerveDealSeedV5(level: "normal" | "easy" | "hard" | "expert", roomSeed: number): number {
  const deal = SWERVE_V5_DEAL[level];
  return deal[(roomSeed >>> 0) % deal.length]!;
}
`;
}

if (import.meta.main) {
  const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const one = arg("level");
  if (one) {
    const kept = swerve5Keep(one as SvLevel);
    console.log(`${one}: ${kept.length}/${SWERVE2_DEAL_CANDIDATES.length}`);
    writeFileSync(arg("out")!, JSON.stringify(kept));
    process.exit(0);
  }
  const from = arg("from");
  const kept: Record<string, number[]> = {};
  for (const l of SWERVE2_DEAL_LEVELS) kept[l] = from ? JSON.parse(readFileSync(`${from}/${l}.json`, "utf8")) : swerve5Keep(l);
  const t = swerve5DealSource(kept);
  if (process.argv.includes("--check")) {
    const same = existsSync(SWERVE5_DEAL_FILE) && readFileSync(SWERVE5_DEAL_FILE, "utf8") === t;
    console.log(`${same ? "PASS" : "FAIL"} ${SWERVE5_DEAL_FILE} ${same ? "matches" : "differs from"} a fresh build`);
    if (!same) process.exit(1);
  } else {
    writeFileSync(SWERVE5_DEAL_FILE, t);
    console.log(`wrote ${SWERVE5_DEAL_FILE}`);
  }
}
