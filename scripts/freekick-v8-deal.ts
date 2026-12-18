/**
 * Builds Top Bins' freekickRev 8 deal (comebacks build 2, 18 Dec 2026), src/lib/duel/freekickDealV8.server.ts: 60
 * seeds for each level, every one proved by the exact oracle (scripts/freekick-v8-oracle.ts) to score exactly 200 at
 * that level through the server's own encode + replay path. Seeds come from freekick-deal.ts's fixed hash, salted by
 * level and by this stamp; a seed the oracle cannot take to 200 is dropped.
 *
 *   bun scripts/freekick-v8-deal.ts           # rebuild the file (~12 min)
 *   bun scripts/freekick-v8-deal.ts --check   # prove the file is what this script builds, without writing
 */
import { readFileSync, writeFileSync } from "node:fs";
import { freekickCheckpoint, freekickGameFor, type FreekickState } from "../src/lib/arcade/freekick";
import { FK8_LEVELS, FREEKICK_REV_8, type Fk8Level } from "../src/lib/arcade/freekickV8";
import { encodeFreekickRun, replayFreekickRun } from "../src/lib/duel/freekick";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { fk8OracleRun } from "./freekick-v8-oracle";
import { hashSeed } from "./freekick-deal";

export const FK8_DEAL_SIZE = 60;
const SALT: Record<Fk8Level, number> = { easy: 850_000, normal: 800_000, hard: 900_000, expert: 950_000 };

/** A log's stored score at a level through the server's replay (the phone's checkpoints claimed); −1 if flagged. */
export function storedScoreFk8(seed: number, events: ArcadeInputEvent[], level: Fk8Level): number {
  const game = freekickGameFor(FREEKICK_REV_8, level);
  const at = new Map(events.map((e) => [e.t, e]));
  const checkpoints = [];
  let s: FreekickState = game.init(seed);
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % 60 === 0) checkpoints.push(freekickCheckpoint(s));
  }
  const raw = encodeFreekickRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
  const res = replayFreekickRun(seed, raw, FREEKICK_REV_8, level);
  return res.flagged ? -1 : res.score;
}

export function buildDealV8(level: Fk8Level, size = FK8_DEAL_SIZE): { seeds: number[]; dropped: number } {
  const seeds: number[] = [];
  let dropped = 0;
  for (let n = 0; seeds.length < size; n++) {
    const seed = hashSeed(SALT[level] + n);
    if (storedScoreFk8(seed, fk8OracleRun(seed, level).events, level) === 200) seeds.push(seed);
    else dropped++;
  }
  return { seeds, dropped };
}

if (import.meta.main) {
  const built = FK8_LEVELS.map((l) => ({ l, ...buildDealV8(l) }));
  const file = `/**
 * Top Bins' freekickRev 8 deal (comebacks build 2, 18 Dec 2026): ${FK8_DEAL_SIZE} seeds a level, each proved by the exact
 * oracle (scripts/freekick-v8-oracle.ts) to score exactly 200 at that level through the server replay. Built by
 * \`bun scripts/freekick-v8-deal.ts\` (dropped: ${built.map((b) => `${b.l} ${b.dropped}`).join(", ")}); freekick-v8-check re-proves them.
 * Rooms deal FREEKICK_DEAL_V8[level][room seed % length].
 */
import type { Fk8Level } from "@/lib/arcade/freekickV8";

export const FREEKICK_DEAL_V8: Readonly<Record<Fk8Level, readonly number[]>> = {
${built.map((b) => `  ${b.l}: [${b.seeds.join(", ")}],`).join("\n")}
};

/** The deal for room seed \`n\` at a level (Normal unless given). */
export function freekickDealSeedV8(n: number, level: Fk8Level = "normal"): number {
  const list = FREEKICK_DEAL_V8[level];
  return list[((n % list.length) + list.length) % list.length]!;
}
`;
  const path = "src/lib/duel/freekickDealV8.server.ts";
  if (process.argv.includes("--check")) {
    if (readFileSync(path, "utf8") !== file) {
      console.log(`FAIL ${path} is not what freekick-v8-deal.ts builds`);
      process.exit(1);
    }
    console.log(`PASS ${path} rebuilt byte for byte`);
  } else {
    writeFileSync(path, file);
    console.log(`wrote ${path}: ${built.map((b) => `${b.l} ${b.seeds.length} (${b.dropped} dropped)`).join(", ")}`);
  }
}
