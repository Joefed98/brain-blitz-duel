/**
 * A winning log for every dealt seed of Return to Sender on senderRev 2 (docs/arcade-standard/sender.md, "Rev 2"): the oracle's own run
 * (sender-oracle.ts), kept in scripts/fixtures/sender-rev2-wins.json so sender-polish-check can replay all 480 in seconds. It carries on
 * where it stopped and never changes a log already there.
 *
 *   bun scripts/sender-rev2-wins.ts [easy normal hard expert]
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

import { SENDER_DEALS } from "../src/lib/duel/senderDeal.server";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { senderOracleRun } from "./sender-oracle";

const FILE = new URL("./fixtures/sender-rev2-wins.json", import.meta.url);
const asked = process.argv.slice(2) as Level[];
for (const level of asked.length ? asked : LEVELS)
  for (const seed of SENDER_DEALS[level]) {
    const wins = (existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : {}) as Partial<Record<Level, Record<string, string>>>;
    if (wins[level]?.[seed]) continue;
    const { answer, result } = senderOracleRun(seed, level, 3, 260, 2);
    const won = result.score === 200 && !result.flagged;
    console.log(level, seed, won ? "200" : `NOT PROVED (${result.score})`);
    if (won) writeFileSync(FILE, `${JSON.stringify({ ...wins, [level]: { ...wins[level], [seed]: answer } }, null, 1)}\n`);
  }
