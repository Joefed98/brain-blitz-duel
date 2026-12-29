/** Recorded Pull! clayRev 14's rounds once, before clayRev 15 (24 Dec 2026). clayshoot-body-check.ts replays them; never re-record. */
import { existsSync, writeFileSync } from "node:fs";

import { CLAY_LEVELS, legacyRow } from "./clayshoot-rev14-lib";

const file = new URL("./fixtures/clayshoot-rev14-legacy.json", import.meta.url);
if (existsSync(file)) throw new Error("already recorded: clayRev 14's rounds never change");
const rows = CLAY_LEVELS.flatMap((level) => Array.from({ length: 25 }, (_, n) => legacyRow(level, 7000 + n * 6151)));
writeFileSync(file, `${JSON.stringify({ note: "clayRev 14 deals, runs and grades on 48f34aa97 (recorded 24 Dec 2026)", rows })}\n`);
console.log(rows.length, "rounds recorded");
