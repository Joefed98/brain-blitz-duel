/**
 * Builds Home Run's deal for homerunRev 8, src/lib/duel/homerunDealV8.server.ts (22 Dec 2026, the agreed gameplay
 * decisions): HR8_DEAL_SIZE seeds for each of the four levels, every one proved by the flawless batter
 * (scripts/homerun-v8-oracle.ts) to score exactly 200 at that level through the server's own encode + replay path in both
 * batting styles, all Power and all Contact. Seeds come from homerun-deal.ts's fixed hash, salted by level.
 *
 *   bun scripts/homerun-v8-deal.ts           # rebuild the file
 *   bun scripts/homerun-v8-deal.ts --check   # prove the file is what this script builds, without writing
 */
import { readFileSync, writeFileSync } from "node:fs";
import { homerunCheckpoint, homerunGameFor } from "../src/lib/arcade/homerun";
import { HOMERUN_REV_8, HR_LEVELS, type HrLevel } from "../src/lib/arcade/homerunInnings";
import { encodeHomerunRun, replayHomerunRun } from "../src/lib/duel/homerun";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { HR_STYLES, oracleRunV8 } from "./homerun-v8-oracle";
import { hashSeed } from "./homerun-deal";

export const HR8_DEAL_SIZE = 120;
const SALT: Record<HrLevel, number> = { easy: 900_000, normal: 950_000, hard: 1_000_000, expert: 1_050_000 };

/** A log as the phone sends it, its checkpoints claimed. */
export function rawV8(seed: number, events: ArcadeInputEvent[], level: HrLevel): string {
  const game = homerunGameFor(HOMERUN_REV_8, level);
  const at = new Map(events.map((e) => [e.t, e]));
  const checkpoints = [];
  let s = game.init(seed);
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % 60 === 0) checkpoints.push(homerunCheckpoint(s));
  }
  return encodeHomerunRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
}

/** A log's stored score at a level through the server's replay; -1 if flagged. */
export function storedScoreV8(seed: number, events: ArcadeInputEvent[], level: HrLevel): number {
  const res = replayHomerunRun(seed, rawV8(seed, events, level), HOMERUN_REV_8, level);
  return res.flagged ? -1 : res.score;
}

export function buildDealV8(level: HrLevel): { seeds: number[]; dropped: number } {
  const seeds: number[] = [];
  let dropped = 0;
  for (let n = 0; seeds.length < HR8_DEAL_SIZE; n++) {
    const seed = hashSeed(SALT[level] + n);
    if (HR_STYLES.every((style) => storedScoreV8(seed, oracleRunV8(seed, level, style).events, level) === 200)) seeds.push(seed);
    else dropped++;
  }
  return { seeds, dropped };
}

export function dealFileV8(): { file: string; note: string } {
  const built = HR_LEVELS.map((l) => ({ l, ...buildDealV8(l) }));
  const file = `/**
 * Home Run's deal for homerunRev 8 (22 Dec 2026, the agreed gameplay decisions): ${HR8_DEAL_SIZE} seeds a level, each
 * proved by the flawless batter (scripts/homerun-v8-oracle.ts) to score exactly 200 at that level through the server
 * replay with Power alone and with Contact alone. Built by \`bun scripts/homerun-v8-deal.ts\` (dropped: ${built.map((b) => `${b.l} ${b.dropped}`).join(", ")});
 * homerun-v8-check re-proves them. Rooms deal HOMERUN_DEAL_V8[level][room seed % length].
 */
import type { HrLevel } from "@/lib/arcade/homerunInnings";

export const HOMERUN_DEAL_V8: Readonly<Record<HrLevel, readonly number[]>> = {
${built.map((b) => `  ${b.l}: [${b.seeds.join(", ")}],`).join("\n")}
};

/** The deal for room seed \`n\` at a level (Normal unless given). */
export function homerunDealSeedV8(n: number, level: HrLevel = "normal"): number {
  const list = HOMERUN_DEAL_V8[level];
  return list[((n % list.length) + list.length) % list.length]!;
}
`;
  return { file, note: built.map((b) => `${b.l} ${b.seeds.length} (${b.dropped} dropped)`).join(", ") };
}

if (import.meta.main) {
  const path = "src/lib/duel/homerunDealV8.server.ts";
  const { file, note } = dealFileV8();
  if (process.argv.includes("--check")) {
    if (readFileSync(path, "utf8") !== file) {
      console.log(`FAIL ${path} is not what homerun-v8-deal.ts builds`);
      process.exit(1);
    }
    console.log(`PASS ${path} rebuilt byte for byte`);
  } else {
    writeFileSync(path, file);
    console.log(`wrote ${path}: ${note}`);
  }
}
