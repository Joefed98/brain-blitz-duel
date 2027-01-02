/**
 * Records scripts/fixtures/downhill-steps-legacy.json.gz: the race as first built (downhillRev 5), on the tree BEFORE its levels were made
 * real steps (downhillRev 6, 2 Jan 2027): at every level six proved best runs, two runs of each computer player and four scripted
 * thumbs on dealt mountains, with what the server's grade gave. Written once; never re-record it (downhill-steps-legacy-check replays it).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { downhillGameFor } from "../src/lib/arcade/downhill";
import { downhillRaceDeal } from "../src/lib/arcade/downhillRace";
import { decodeInputEvents, recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { DOWNHILL5_DEAL } from "../src/lib/duel/downhillDealV5.server";
import { DOWNHILL5_TIME_MS } from "../src/lib/duel/downhill";
import { PLAYERS, playRun, rand } from "./downhill-race-players";
import { answerOf } from "./downhill-race-deal";
import { legacyOutcome, type LegacyRun } from "./downhill-race-legacy-lib";
import { LEVELS } from "./sports-gameplay/proof";

const OUT = new URL("./fixtures/downhill-steps-legacy.json.gz", import.meta.url).pathname;
if (existsSync(OUT)) throw new Error("the fixture is frozen: it was recorded before the change");
const best = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/downhill-v5-best.json.gz", import.meta.url))).toString()) as Record<string, Record<string, string>>;

const runs: LegacyRun[] = [];
for (const level of LEVELS) {
  const keep = (i: number, label: string, make: (seed: number) => readonly ArcadeInputEvent[]) => {
    const [seed, ...parAt] = DOWNHILL5_DEAL[level][i]! as [number, ...number[]];
    const puzzle: any = { type: "downhill", seed, downhillRev: 5, ...(level === "normal" ? {} : { level }), parAt, timeLimitMs: DOWNHILL5_TIME_MS }, answer = answerOf(level, seed, parAt, make(seed), 5);
    runs.push({ rev: 5, level, label, puzzle, answer, ...legacyOutcome(puzzle, answer) });
  };
  for (let i = 0; i < 6; i++) keep(i * 11, "proved", (seed) => decodeInputEvents(best[level]![seed]!));
  for (const [w, who] of (["master", "good", "beginner"] as const).entries()) for (let i = 0; i < 2; i++) keep(3 + w * 13 + i * 29, who, (seed) => playRun(downhillRaceDeal(seed, level), PLAYERS[who], i + 1).events);
  for (let i = 0; i < 4; i++)
    keep(5 + i * 17, "scripted", () => {
      const r = rand(i * 7919 + level.length * 31), ranges = downhillGameFor(level, 5).inputRanges!, gap = i % 2 ? 90 : 14, events: ArcadeInputEvent[] = [];
      for (let t = 1 + Math.floor(r() * gap); t < 5400; t += 1 + Math.floor(r() * gap)) {
        const act = r() < 0.25, [lo, hi] = ranges[act ? 1 : 0]!.a, mid = act ? lo + (hi - lo) * r() : (r() + r() + r() - 1.5) * hi * 1.3;
        recordInput(events, { t, k: ranges[act ? 1 : 0]!.k, a: Math.max(lo, Math.min(hi, Math.round(mid))), b: 0, c: 0, d: 0 }, ranges);
      }
      return events;
    });
  console.log(`${level}: ${runs.filter((x) => x.level === level).map((x) => `${x.label} ${x.score}`).join(", ")}`);
}
writeFileSync(OUT, gzipSync(JSON.stringify({ recorded: "claude/difficulty-arcade-jan2 e70973bcc, before downhillRev 6 (2 Jan 2027)", runs }), { level: 9 }));
console.log(`${runs.length} runs written`);
