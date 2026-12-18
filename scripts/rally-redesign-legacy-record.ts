/**
 * Records the Rally redesign's legacy fixture (scripts/fixtures/rally-redesign-legacy.json.gz): Rally runs on rallyRev
 * 15, the stamp rooms dealt before the Retro redesign's rallyRev 16 (placement scoring, 18 Dec 2026), at every level
 * (Easy, Normal, Hard, Expert as dealt then), plus Normal runs on rallyRev 14, 13 and 12, each graded by the server's
 * own code, so rally-redesign-check proves rallyRev 16 left them exactly as they were (score, verdict, stored extra and
 * final checkpoint).
 *
 * Players: the skill-band bot at weak, average, elite and the flawless level under Joe's human limits
 * (scripts/d5-ladder-lib.ts `playDealt`) and a seeded random finger. Recorded once on main bf811eed, before any
 * rallyRev 16 code; never re-record over it.
 *
 *   bun scripts/rally-redesign-legacy-record.ts
 */
import { existsSync } from "node:fs";
import { ARCADE_INPUT_DRAG } from "../src/lib/arcade/engine";
import { recordLegacy, seededEvents } from "./ladder-legacy-lib";

export const RALLY_REDESIGN_LEGACY = "scripts/fixtures/rally-redesign-legacy.json.gz";

if (import.meta.main) {
  if (existsSync(RALLY_REDESIGN_LEGACY)) throw new Error(`${RALLY_REDESIGN_LEGACY} exists: never re-record over it`);
  const f = await recordLegacy(
    {
      type: "rally",
      dealtRev: 15,
      levels: ["easy", "normal", "hard", "expert"],
      deals: 4,
      older: [[14, 2], [13, 2], [12, 2]],
      random: (seed) => {
        let next = 4;
        return seededEvents(seed, 3600, (rand, t) => {
          if (t < next) return null;
          next = t + 4 + Math.floor(rand() * 37);
          return { k: ARCADE_INPUT_DRAG, a: Math.floor(rand() * 420), b: 0, c: 0, d: 0 };
        });
      },
    },
    RALLY_REDESIGN_LEGACY,
    "main bf811eed (rallyRev 15 at every level, 14, 13, 12; before rallyRev 16)",
  );
  console.log(`wrote ${f.runs.length} runs → ${RALLY_REDESIGN_LEGACY}; scores ${f.runs.map((r) => r.score).join(" ")}`);
}
