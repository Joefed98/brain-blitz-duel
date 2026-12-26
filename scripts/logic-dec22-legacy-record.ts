/**
 * Records the legacy fixtures for the Logic gameplay build (22 Dec 2026, docs/gameplay/README.md "Puzzles · Logic"), one
 * file a game. Run on the commit before that build (73e2e2bc2, in its own worktree with this file copied in): for every
 * level it stores deals rooms made then, each with the plays of the fairness kits (nothing, spam and three skills, with
 * their draft timelines) and their full grades. logic-dec22-legacy-check.ts grades them again and re-deals them pinned.
 *
 *   bun scripts/logic-dec22-legacy-record.ts <game…> --out=<repo>/scripts/fixtures/logic-dec22
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

import { legacyEntries } from "./logic-dec22-legacy-lib";
import type { PuzzleType } from "../src/lib/duel/types";

const out = process.argv.find((a) => a.startsWith("--out="))?.slice(6) ?? "scripts/fixtures/logic-dec22";
mkdirSync(out, { recursive: true });
for (const type of process.argv.slice(2).filter((a) => !a.startsWith("--")) as PuzzleType[]) {
  const entries = legacyEntries(type);
  writeFileSync(`${out}/${type}-legacy.json.gz`, gzipSync(JSON.stringify(entries), { level: 9 }));
  console.log(`${type}: ${entries.length} deals, ${entries.reduce((n, e) => n + e.cases.length, 0)} graded answers`);
}
