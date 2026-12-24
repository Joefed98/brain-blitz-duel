/**
 * Grappler swingRev 21 and Moon Climb ricoRev 9 as they were before the bigger Captain (swingRev 22 and ricoRev 10,
 * 24 Dec 2026): stored logs, and what the server made of each. Recorded once at commit 0a3ce153f, before either stamp was
 * written (`--record` in that tree; it never overwrites a file), and replayed by action-hero-check.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";

import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { moonRaceInit } from "../src/lib/arcade/moonRace";
import { swingRaceInit } from "../src/lib/arcade/swingRace";
import { MOON_V9_DEAL } from "../src/lib/duel/moonDealV9.server";
import { SWING_V21_DEAL } from "../src/lib/duel/swingDealV21.server";
import { ACTION_LEVELS, type ActionLevel } from "./action-gameplay-lib";
import { moonRacePlan } from "./moon-race-oracle";
import { moonRaceProof } from "./moon-race-deal";
import { swingRacePlan } from "./swing-race-oracle";
import { swingRaceProof } from "./swing-race-deal";

export const HERO_LEGACY = "scripts/fixtures/action-hero-legacy.json.gz";
export interface HeroRun {
  game: "swing" | "ricochet";
  level: ActionLevel;
  seed: number;
  events: number[][];
  score: number;
  flagged: boolean;
  /** The state the run ends in, and every state on the way. */
  hash: string;
}
export interface HeroLegacy {
  runs: HeroRun[];
  /** What a hundred seeds' courses and towers at each level are. */
  worlds: Record<string, string>;
}
const sha = (v: unknown): string => createHash("sha1").update(JSON.stringify(v)).digest("hex").slice(0, 16);
export const heroEvents = (e: readonly number[][]): ArcadeInputEvent[] => e.map(([t, k, a, b, c, d]) => ({ t, k, a, b, c, d }) as ArcadeInputEvent);
export function heroRun(game: HeroRun["game"], level: ActionLevel, seed: number, events: number[][]): HeroRun {
  const r = (game === "swing" ? swingRaceProof : moonRaceProof)(seed, level, heroEvents(events));
  // Not how long the replay took, nor the reveal's words.
  const { diag, reveal: _, ...extra } = r.extra as { diag?: { replayMs?: number }; reveal?: unknown };
  return { game, level, seed, events, score: r.score, flagged: r.flagged, hash: sha([r.state, extra, { ...diag, replayMs: 0 }, r.raw]) };
}
export function heroWorlds(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const level of ACTION_LEVELS) {
    out[`swing:${level}`] = sha(Array.from({ length: 100 }, (_, i) => swingRaceInit(i * 7919 + 5, level)));
    out[`ricochet:${level}`] = sha(Array.from({ length: 100 }, (_, i) => moonRaceInit(i * 7919 + 5, level)));
  }
  return out;
}
/** The planned log, the same with a press in five lost, the same three ticks late half way up, and a phone nobody touched. */
const spoilt = (events: readonly ArcadeInputEvent[]): number[][][] => {
  const rows = events.map((e) => [e.t, e.k, e.a, e.b, e.c, e.d]);
  const mid = rows.length >> 1;
  return [rows, rows.filter((_, i) => i % 10 < 8), rows.map((e, i) => (i < mid ? e : [e[0]! + 3, ...e.slice(1)])), []];
};
export function recordHeroLegacy(): HeroLegacy {
  const runs: HeroRun[] = [];
  for (const level of ACTION_LEVELS) {
    for (const seed of SWING_V21_DEAL[level].slice(0, 6)) for (const e of spoilt(swingRacePlan(swingRaceInit(seed, level)).events)) runs.push(heroRun("swing", level, seed, e));
    for (const seed of MOON_V9_DEAL[level].slice(0, 6)) for (const e of spoilt(moonRacePlan(seed, level, 40).events)) runs.push(heroRun("ricochet", level, seed, e));
  }
  return { runs, worlds: heroWorlds() };
}
export const readHeroLegacy = (): HeroLegacy => JSON.parse(gunzipSync(readFileSync(HERO_LEGACY)).toString()) as HeroLegacy;
if (import.meta.main && process.argv.includes("--record")) {
  if (existsSync(HERO_LEGACY)) throw new Error(`${HERO_LEGACY} is recorded: never again`);
  const all = recordHeroLegacy();
  writeFileSync(HERO_LEGACY, gzipSync(JSON.stringify(all)));
  console.log(`${all.runs.length} runs recorded`);
}
