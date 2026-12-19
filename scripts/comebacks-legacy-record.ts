/**
 * Records scripts/fixtures/comebacks-legacy.json.gz from main (bf811eed, 18 Dec 2026) before the comebacks build
 * (Ringer, Swish, Flightpath and Swerve return on new stamps; docs/mockups/retired-return-dec-2026/ on draft PR 754).
 * Every stamp each of the four games has ever dealt, played by the skill-band bots where the game has them and by a
 * seeded fuzzer that sends events across each game's whole input range (Ringer's events also carry a spin field `d`,
 * which no older stamp may read), each with the score, end tick and a hash of the whole final state that main's server
 * replay gives. comebacks-legacy-check replays every one on today's tree and fails on any difference. Never re-record
 * over it.
 *
 *   bun scripts/comebacks-legacy-record.ts [<root of a main checkout>]
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { execSync } from "node:child_process";
import { gzipSync } from "node:zlib";

const root = resolve(process.argv[2] ?? ".");
const imp = (p: string) => import(`${root}/${p}`) as Promise<any>;

const { Human, ALL_LEVELS } = await imp("scripts/arcade-skill-bands/human.ts");
const ar = await imp("src/lib/arcade/alleyroll.ts");
const arRun = await imp("src/lib/duel/alleyroll.ts");
const arBot = (await imp("scripts/arcade-skill-bands/bots/alleyroll.ts")).bot;
const bt = await imp("src/lib/arcade/binToss.ts");
const btRun = await imp("src/lib/duel/binToss.ts");
const btBot = (await imp("scripts/arcade-skill-bands/bots/bintoss.ts")).bot;
const be = await imp("src/lib/arcade/bullseye.ts");
const beRun = await imp("src/lib/duel/bullseye.ts");
const beBot = (await imp("scripts/arcade-skill-bands/bots/bullseye.ts")).bot;
const sw = await imp("src/lib/arcade/swerve.ts");
const swRun = await imp("src/lib/duel/swerve.ts");
const { stateHash } = await import("./comebacks-legacy-hash");

type Run = { type: string; rev: number | null; seed: number; label: string; raw: string; score: number; tick: number; hash: string; winds?: number[] };
const runs: Run[] = [];

/** A seeded fuzzer (mulberry32), so a re-run of this script writes the same logs. */
function rand(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const between = (r: () => number, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));

/** `n` events at rising ticks, each payload anywhere in the kind's range (and a little past it, which the server clamps). */
function fuzzEvents(seed: number, runTicks: number, kind: number, ranges: { a: number[]; b: number[]; c: number[]; d?: number[] }, n: number, gap: [number, number]) {
  const r = rand(seed);
  const events: any[] = [];
  let t = between(r, 1, 60);
  for (let i = 0; i < n && t < runTicks; i++) {
    const pick = (b?: number[]) => (b ? between(r, b[0]! - 20, b[1]! + 20) : 0);
    events.push({ t, k: kind, a: pick(ranges.a), b: pick(ranges.b), c: pick(ranges.c), d: pick(ranges.d ?? [-8, 8]) });
    t += between(r, gap[0], gap[1]);
  }
  return events;
}

const SEEDS = [1, 2, 77, 4242, 10001, 123456789, 987654321, 2026121];

// Ringer / Alley Roll: alleyRollRev 1 and 2.
for (const rev of [1, 2]) {
  const game = ar.alleyRollGameFor(rev);
  for (const [n, seed] of SEEDS.slice(0, 5).entries()) {
    const push = (label: string, events: any[]) => {
      const raw = arRun.encodeAlleyRollRun({ seed, claimedScore: 0, events, endTick: 0, checkpoints: [] });
      const r = arRun.replayAlleyRollRun(seed, raw, rev);
      runs.push({ type: "alleyroll", rev, seed, label, raw, score: r.score, tick: r.state.tick, hash: stateHash(r.state) });
    };
    for (const level of ALL_LEVELS) push(`${level} bot`, arBot({ game, seed, rev, human: new Human("alleyroll", seed, level), fixes: true }).events ?? []);
    const range = game.inputRanges[0];
    for (let f = 0; f < 3; f++) push(`fuzz ${f}`, fuzzEvents(seed * 7 + f + n, game.runTicks, ar.AR_INPUT_ROLL, range, 14, [20, 260]));
  }
}

// Swish / Bin Toss: binRev 1 (no stamp) to 9.
for (const rev of [null, 2, 3, 4, 5, 6, 7, 8, 9]) {
  const game = bt.binTossGameFor(rev);
  for (const [n, seed] of SEEDS.slice(0, 4).entries()) {
    const push = (label: string, events: any[]) => {
      const raw = btRun.encodeBinTossRun({ seed, claimedScore: 0, events, endTick: 0, checkpoints: [] });
      const r = btRun.replayBinTossRun(seed, raw, rev);
      runs.push({ type: "bintoss", rev, seed, label, raw, score: r.score, tick: r.state.tick, hash: stateHash(r.state) });
    };
    for (const level of ["weak", "good", "elite", "perfect"]) push(`${level} bot`, btBot({ game, seed, rev, human: new Human("bintoss", seed, level), fixes: true }).events ?? []);
    const range = bt.BINTOSS_INPUT_RANGES[0];
    for (let f = 0; f < 2; f++) push(`fuzz ${f}`, fuzzEvents(seed * 11 + f + n, bt.BINTOSS_RUN_TICKS, bt.BINTOSS_INPUT_FLICK, range, 16, [30, 300]));
  }
}

// Flightpath / Bullseye: bullRev 1 (no stamp) to 9, on the seed's stored winds.
for (const rev of [null, 2, 3, 4, 5, 6, 7, 8, 9]) {
  const game = be.bullseyeGameFor(rev);
  for (const [n, seed] of SEEDS.slice(0, 4).entries()) {
    const winds = be.bullseyeWinds(seed);
    const push = (label: string, events: any[]) => {
      const raw = beRun.encodeBullseyeRun({ seed, claimedScore: 0, events, endTick: 0, checkpoints: [] });
      const r = beRun.replayBullseyeRun(seed, raw, winds, rev);
      runs.push({ type: "bullseye", rev, seed, label, raw, score: r.score, tick: r.state.tick, hash: stateHash(r.state), winds });
    };
    for (const level of ["weak", "good", "elite", "perfect"]) {
      let events: any[] = [];
      try {
        events = beBot({ game, seed, rev, winds, human: new Human("bullseye", seed, level), fixes: true }).events ?? [];
      } catch {
        events = [];
      }
      push(`${level} bot`, events);
    }
    const range = be.BULLSEYE_INPUT_RANGES[0];
    for (let f = 0; f < 2; f++) push(`fuzz ${f}`, fuzzEvents(seed * 13 + f + n, be.BULLSEYE_RUN_TICKS, be.BULLSEYE_INPUT_SHOT, range, 14, [30, 260]));
  }
}

// Swerve: one rule set (no stamp); lane-change taps.
for (const [n, seed] of SEEDS.entries()) {
  for (let f = 0; f < 3; f++) {
    const r = rand(seed * 17 + f + n);
    const taps: any[] = [];
    let t = between(r, 5, 40);
    while (t < sw.SWERVE_RUN_TICKS && taps.length < 400) {
      taps.push({ tick: t, dir: r() < 0.5 ? -1 : 1 });
      t += between(r, 4, f === 0 ? 30 : 90);
    }
    const raw = swRun.encodeSwerveRun({ seed, claimedScore: 0, taps, endTick: 0, checkpoints: [] });
    const res = swRun.replaySwerveRun(seed, raw);
    runs.push({ type: "swerve", rev: null, seed, label: `fuzz ${f}`, raw, score: res.score, tick: res.state.tick, hash: stateHash(res.state) });
  }
  const raw = swRun.encodeSwerveRun({ seed, claimedScore: 0, taps: [], endTick: 0, checkpoints: [] });
  const res = swRun.replaySwerveRun(seed, raw);
  runs.push({ type: "swerve", rev: null, seed, label: "no input", raw, score: res.score, tick: res.state.tick, hash: stateHash(res.state) });
}

const head = execSync("git rev-parse --short HEAD", { cwd: root, encoding: "utf8" }).trim();
const out = new URL("./fixtures/comebacks-legacy.json.gz", import.meta.url);
writeFileSync(out, gzipSync(JSON.stringify({ recorded: `main ${head}, before the comebacks build (18 Dec 2026)`, runs }) + "\n"));
const by = (t: string) => runs.filter((r) => r.type === t);
console.log(`recorded ${runs.length} runs: ${["alleyroll", "bintoss", "bullseye", "swerve"].map((t) => `${t} ${by(t).length} (scores ${Math.min(...by(t).map((r) => r.score))}–${Math.max(...by(t).map((r) => r.score))})`).join(", ")}`);
