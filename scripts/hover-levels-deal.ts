/**
 * Builds src/lib/duel/hoverDealV18.server.ts (Hover, hoverRev 18, 2 Jan 2027: the levels made real) and its proof,
 * scripts/fixtures/hover-levels-proof.json.gz: HOVER18_DEAL_SIZE seeds a level, each with its own proved best run in whole seconds.
 * A seed is kept only when
 *  - a race by each of the three computer players (hoverSkim-players.ts; on a throw of the dice no table uses) lands in the level's own
 *    windows below, which move on with the level: that drops the freak courses; what makes a level harder is its own table
 *    (HOVER_SKIM_LEVELS_V18: the length, the gates, the tunnels, the heights and how much is packed in);
 *  - the proof player (sees no further than a phone shows, hands that never slip) reaches the line soon enough, and that run scores
 *    exactly 200, unflagged, through the server replay.
 * Seeds are tried in a fixed stream. Kept results go in a cache, so it can be stopped and gone on with. When the slide along a wall came in
 * (2 Jan 2027, after the deal was built) `--refly` flew the proof again on the seeds whose stored run no longer scored 200, and nothing else.
 *
 *   bun scripts/hover-levels-deal.ts <cache.jsonl> [--jobs=2] [--size=120] [--levels=easy,hard] [--refly]     (about an hour and a half)
 */
import { spawn } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { rngStep, rngValue } from "../src/lib/arcade/engine";
import { HOVER_REV_LEVELS, hoverSkimTicks } from "../src/lib/arcade/hoverSkim";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { HK_PLAYERS, hkFly, hkPlay, hkServer, type HkPlayer } from "./hoverSkim-players";

export const HOVER18_DEAL_SIZE = 120;
const OUT = "src/lib/duel/hoverDealV18.server.ts";
const PROOF = "scripts/fixtures/hover-levels-proof.json.gz";
/** A race's finish (s, flown on past the clock), the share of the course a beginner has flown at 90 s (three races' mean), and the slowest best run. */
const KEEP: Readonly<Record<Level, { beginner: [number, number]; good: [number, number]; master: [number, number]; proof: number }>> = {
  easy: { beginner: [0.74, 1], good: [68, 86], master: [59, 74], proof: 62 },
  normal: { beginner: [0.68, 0.8], good: [77, 95], master: [63, 80], proof: 69 },
  hard: { beginner: [0.6, 0.685], good: [79, 97], master: [69, 84], proof: 77 },
  expert: { beginner: [0.5, 0.63], good: [88, 110], master: [74, 86.5], proof: 85 },
};
const DICE = 11;
interface Found { level: Level; i: number; seed: number; best: number; why: string; acts?: [number, number][] }

export function seedOf(level: Level, i: number): number {
  let rng = 0x18e17 ^ (LEVELS.indexOf(level) * 0x1000193);
  for (let k = 0; k <= i; k++) rng = rngStep(rng);
  return rngValue(rng) & 0x7fffffff;
}
export function tryOne(level: Level, i: number): Found {
  const seed = seedOf(level, i);
  const no = (why: string): Found => ({ level, i, seed, best: 0, why });
  const keep = KEEP[level];
  const fly = (who: HkPlayer, luck: number) => hkFly(seed, level, who, luck, 60, { beyond: true, rev: HOVER_REV_LEVELS });
  const out = (v: number, [lo, hi]: [number, number]) => v < lo || v > hi;
  const b = [DICE, DICE + 1, DICE + 2].reduce((sum, d) => sum + fly(HK_PLAYERS["beginner"]!, d).at90, 0) / 3;
  if (out(b, keep.beginner)) return no(`beginner ${Math.round(100 * b)}%`);
  const g = fly(HK_PLAYERS["good"]!, DICE);
  if (out(g.finish, keep.good)) return no(`good ${g.finish.toFixed(1)}`);
  const m = fly(HK_PLAYERS["master"]!, DICE);
  if (out(m.finish, keep.master)) return no(`master ${m.finish.toFixed(1)}`);
  return prove(level, i);
}
/** The proof player's best run on a seed, and its 200 through the server replay. */
function prove(level: Level, i: number): Found {
  const seed = seedOf(level, i), keep = KEEP[level], P = HK_PLAYERS["proof"]!;
  const no = (why: string): Found => ({ level, i, seed, best: 0, why });
  const fly = (who: HkPlayer, luck: number) => hkFly(seed, level, who, luck, 60, { beyond: true, rev: HOVER_REV_LEVELS });
  let run = fly(P, 1);
  for (const p of [{ ...P, margin: 12, ahead: 84 }, { ...P, beam: 220, ahead: 96 }]) {
    if (run.finish <= keep.proof) break;
    const again = fly(p, 1);
    if (again.finish < run.finish) run = again;
  }
  if (run.finish > keep.proof) return no(`proof ${run.finish.toFixed(1)}`);
  const best = Math.ceil(run.finish);
  if (!holds(level, seed, best, run.events.map((e) => [e.t, e.a]))) return no("server");
  return { level, i, seed, best, why: "", acts: run.events.map((e) => [e.t, e.a]) };
}
/** Whether a run scores exactly 200 through the server, unflagged, finishing in the second it is listed at. */
function holds(level: Level, seed: number, best: number, acts: [number, number][]): boolean {
  // Flown again judged by its own best (the best is in the run's checksums).
  const { result } = hkServer(seed, level, best, hkPlay(seed, level, best, acts, HOVER_REV_LEVELS), HOVER_REV_LEVELS);
  return result.score === 200 && !result.flagged && Math.ceil(hoverSkimTicks(result.state) / 60) === best;
}

if (import.meta.main) {
  const cache = process.argv[2]!;
  const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
  const size = Number(arg("size", String(HOVER18_DEAL_SIZE)));
  const JOBS = Number(arg("jobs", "2"));
  const levels = arg("levels", LEVELS.join(",")).split(",") as Level[];
  const read = (): Found[] => (existsSync(cache) ? readFileSync(cache, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l) as Found) : []);
  const job = arg("job", "");
  if (job) {
    const [level, a, b] = job.split(":") as [Level, string, string];
    for (let i = Number(a); i < Number(b); i++) appendFileSync(cache, `${JSON.stringify(tryOne(level, i))}\n`);
    process.exit(0);
  }
  if (process.argv.includes("--refly")) {
    const k = Number(arg("part", "0"));
    if (!process.argv.some((a) => a.startsWith("--part="))) await Promise.all(Array.from({ length: JOBS }, (_, n) => new Promise<void>((ok, fail) => spawn("bun", [import.meta.path, cache, "--refly", `--jobs=${JOBS}`, `--part=${n}`], { stdio: "inherit" }).on("close", (c) => (c === 0 ? ok() : fail(new Error(`refly ${n}: ${c}`)))))));
    else {
      const rows = [...new Map(read().map((f) => [`${f.level}${f.i}`, f])).values()].filter((f) => f.acts && !holds(f.level, f.seed, f.best, f.acts));
      for (const [n, f] of rows.entries()) if (n % JOBS === k) {
        const now = prove(f.level, f.i);
        appendFileSync(cache, `${JSON.stringify(now)}\n`);
        console.log(`${f.level} ${f.seed}: ${f.best} s, now ${now.why || `${now.best} s`}`);
      }
      process.exit(0);
    }
  }
  const CHUNK = 12;
  const kept: Record<string, Found[]> = {};
  for (const level of levels) {
    let next = 0;
    const have = () => [...new Map(read().filter((f) => f.level === level).map((f) => [f.i, f])).values()];
    const enough = () => {
      const h = have().sort((x, y) => x.i - y.i);
      const done = new Set(h.map((f) => f.i));
      let whole = 0;
      while (done.has(whole)) whole++;
      return h.filter((f) => f.i < whole && !f.why).length >= size;
    };
    const worker = async () => {
      while (!enough()) {
        const done = new Set(have().map((f) => f.i));
        while (done.has(next)) next++;
        const a = next;
        next += CHUNK;
        await new Promise<void>((ok, fail) => spawn("bun", [import.meta.path, cache, `--job=${level}:${a}:${a + CHUNK}`], { stdio: ["ignore", "inherit", "inherit"] }).on("close", (c) => (c === 0 ? ok() : fail(new Error(`${level} ${a}: ${c}`)))));
      }
    };
    await Promise.all(Array.from({ length: JOBS }, worker));
    const list = [...new Map(have().map((f) => [f.i, f])).values()].sort((x, y) => x.i - y.i);
    kept[level] = list.filter((f) => !f.why).slice(0, size);
    const bests = kept[level]!.map((f) => f.best).sort((x, y) => x - y);
    console.log(`${level}: ${size} of the first ${kept[level]!.at(-1)!.i + 1} tried, best runs ${bests[0]} to ${bests.at(-1)} s, middle ${bests[size >> 1]}`);
  }
  if (levels.length < LEVELS.length) process.exit(0);
  let text = `/**
 * Hover's deal (hoverRev 18, 2 Jan 2027, the levels made real): ${size} seeds a level, each with its proved best run (whole seconds), kept
 * only when a run that sees no further than a phone shows scores exactly 200 through the server replay, and when the three computer
 * players' races on it fit the level, each level's window later than the last. Built by \`bun scripts/hover-levels-deal.ts\`;
 * hover-levels-check re-proves every seed of every level. Rooms deal the level's list at [room seed % length]. Server-only.
 */
import type { Level } from "@/lib/levels/levels";

/** [seed, best run in seconds]. */
export const HOVER18_DEALS: Readonly<Record<Level, readonly (readonly [number, number])[]>> = {
`;
  for (const level of LEVELS) text += `  ${level}: [\n${kept[level]!.map((f) => `    [${f.seed}, ${f.best}],`).join("\n")}\n  ],\n`;
  text += `};

/** What a room deals at a level: one of its proved courses, picked by the room's own seed, and that course's best run. */
export function hover18Deal(roomSeed: number, level: Level): { seed: number; best: number } {
  const list = HOVER18_DEALS[level];
  const [seed, best] = list[(roomSeed >>> 0) % list.length]!;
  return { seed, best };
}
`;
  writeFileSync(OUT, text);
  writeFileSync(PROOF, gzipSync(JSON.stringify(Object.fromEntries(LEVELS.map((l) => [l, kept[l]!.map((f) => ({ seed: f.seed, best: f.best, acts: f.acts }))]))), { level: 9 }));
}
