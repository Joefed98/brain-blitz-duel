/**
 * Builds the round intro's icon score row data (lane B, PR 3, 29 Nov 2026): for every active game, the parts of its score
 * ("Finish 150", "Speed 30", …) read from the game's own "?" help text (PUZZLE_INSTRUCTIONS[type].score, which the scoring
 * code's own numbers generate: scoreList / stdHelp / puzzleScoreList), so an amount here can never be remembered wrong.
 * The reading itself is src/components/moments/scoreRowParse.ts. Writes src/components/moments/scoreRowParts.data.ts (kept
 * in git; hand edits go in OVERRIDES below); score-row-check proves the file is exactly what this builds, that every active
 * game has an entry, and that every amount and the total match the game's live help and its real round maximum.
 *
 *   bun scripts/score-row-build.ts [--write] [--print]
 */
import { writeFileSync } from "node:fs";

import { ACTIVE_PUZZLE_TYPES } from "../src/lib/duel/registry";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { roundMaxFor } from "../src/lib/duel/roundMax";
import { parseScoreParts, type RowEntry, type RowPart } from "../src/components/moments/scoreRowParse";

export const DATA_FILE = "src/components/moments/scoreRowParts.data.ts";

/** Hand edits: a different chip name or icon for a part, by "type:label". */
const OVERRIDES: Record<string, Partial<Pick<RowPart, "short" | "kind">>> = {
  // Vertigo (Dec 2026): Pace is its speed part (the parser reads only "Speed" as one).
  "vertigo:Pace": { kind: "speed" },
  // Shorter chip names (19 Dec 2026, Joe: "shorten the score-part labels so the chips fit on one line"; each is the label's own
  // first word, the chip only), so each game's four chips fit a 230 px row (moments-intro-check).
  "alleyroll:Called cups": { short: "Called" },
  "alleyroll:Bank shots": { short: "Bank" },
  "pinball:Called ramps": { short: "Called" },
  // rallyRev 18 (2 Jan 2027): four parts again, the label's own first word on the chip.
  "rally:Gold returns": { short: "Gold" },
  "rally:Blue returns": { short: "Blue" },
  "burst:Clear speed": { short: "Clear" },
  "burst:Lives kept": { short: "Lives" },
  "circuit:Sparks retained": { short: "Sparks" },
  "chargebank:Clutch banks": { short: "Clutch" },
  "stampede:Clean passes": { short: "Clean" },
  "stampede:Men picked up": { short: "Men" },
  "reactor:Electricity generated": { short: "Electricity" },
  "reactor:Systems maintained": { short: "Systems" },
  "divide:Gold beacons": { short: "Gold" },
  "divide:Lives left": { short: "Lives" },
  "divide:Clean captures": { short: "Clean" },
  "divide:Deep capture chains": { short: "Deep" },
  "storm:Gold cells": { short: "Gold" },
  "storm:Close calls": { short: "Close" },
  "homerun:Hits and walks": { short: "Hits" },
  // The signed Swerve box's own short names (src/puzzles/boxes/swerveBox.tsx), so its four chips fit one line.
  "swerve:Lance breaks": { short: "Lance" },
  "swerve:Near misses": { short: "Near miss" },
  // All-Rounder (2 Jan 2027): five events of 40; the row shows four chips and counts the fifth.
  "allrounder:Long jump": { short: "Long" },
  "allrounder:High jump": { short: "High" },
};

export function buildRow(type: string): RowEntry {
  const mine = Object.fromEntries(Object.entries(OVERRIDES).filter(([k]) => k.startsWith(`${type}:`)).map(([k, v]) => [k.slice(type.length + 1), v]));
  return parseScoreParts(PUZZLE_INSTRUCTIONS[type as keyof typeof PUZZLE_INSTRUCTIONS]?.score, roundMaxFor(type as never), mine);
}

export function buildData(): string {
  const body = [...ACTIVE_PUZZLE_TYPES]
    .sort()
    .map((t) => `  ${JSON.stringify(t)}: ${JSON.stringify(buildRow(t))},`)
    .join("\n");
  return `/**
 * The round intro's icon score row: each active game's score parts, read from its "?" help by scripts/score-row-build.ts
 * (do not edit by hand: change OVERRIDES in the script and rebuild; score-row-check fails on any difference).
 */
import type { RowEntry } from "./scoreRowParse";

export const SCORE_ROW: Record<string, RowEntry> = {
${body}
};
`;
}

if (import.meta.main) {
  const data = buildData();
  if (process.argv.includes("--write")) {
    writeFileSync(DATA_FILE, data);
    console.log(`wrote ${DATA_FILE}`);
  }
  if (process.argv.includes("--print")) {
    for (const t of [...ACTIVE_PUZZLE_TYPES].sort()) {
      const e = buildRow(t);
      console.log(t.padEnd(14), String(e.total), e.parts.map((p) => `${p.kind}:${p.short} ${p.amount}`).join(" | "), e.more ? `(+${e.more})` : "");
    }
  }
}
