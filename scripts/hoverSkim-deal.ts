/**
 * Builds src/lib/duel/hoverDealV17.server.ts (Hover, hoverRev 17, 31 Dec 2026) and its proof, scripts/fixtures/hoverSkim-proof.json.gz:
 * HOVER17_DEAL_SIZE seeds a level, each with its own proved best run in whole seconds. A seed is kept only when
 *  - the proof player (hoverSkim-players.ts: sees no further than a phone shows, hands that never slip) reaches the line, and that run
 *    scores exactly 200, unflagged, through the server replay with that best;
 *  - over three tries each (tries the spread table doesn't use), the master's middle finish is 65 to 80 s, the good player's 75 to 94 s
 *    and the beginner never finishes, having flown at least 65% of it by the 90 s: an uneven course is dropped. One run is luck as much
 *    as skill, so these are wider than the ranges the spread table has to meet over many courses (hoverSkim-table.ts).
 * Seeds are tried in a fixed stream, so a rebuild writes the same file. Kept results go in a cache, so it can be stopped and gone on with.
 *
 *   bun scripts/hoverSkim-deal.ts <cache.jsonl> [--jobs=3] [--size=120]     (about an hour)
 */
import { spawn } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { rngStep, rngValue } from "../src/lib/arcade/engine";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { HK_PLAYERS, hkFly, hkPlay, hkServer, type HkPlayer } from "./hoverSkim-players";

export const HOVER17_DEAL_SIZE = 120;
const OUT = "src/lib/duel/hoverDealV17.server.ts";
const PROOF = "scripts/fixtures/hoverSkim-proof.json.gz";
interface Found { level: Level; i: number; seed: number; best: number; why: string; acts?: [number, number][] }

const mid = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1]!;
export function seedOf(level: Level, i: number): number {
  let rng = 0x40e17 ^ (LEVELS.indexOf(level) * 0x1000193);
  for (let k = 0; k <= i; k++) rng = rngStep(rng);
  return rngValue(rng) & 0x7fffffff;
}
export function tryOne(level: Level, i: number): Found {
  const seed = seedOf(level, i);
  const no = (why: string): Found => ({ level, i, seed, best: 0, why });
  const LUCK = [11, 12, 13];
  const times = (id: string) => LUCK.map((l) => hkFly(seed, level, HK_PLAYERS[id]!, l, 60, { beyond: true }));
  /** The middle of three finishes; as soon as two fall the same side of the range, it is settled. */
  const middle = (id: string, lo: number, hi: number): string => {
    const t: number[] = [];
    for (const l of LUCK) {
      t.push(hkFly(seed, level, HK_PLAYERS[id]!, l, 60, { beyond: true }).finish);
      if (t.filter((v) => v < lo).length > 1 || t.filter((v) => v > hi).length > 1) return `${id} ${t.map((v) => v.toFixed(1)).join(" ")}`;
    }
    return "";
  };
  const good = middle("good", 75, 94);
  if (good) return no(good);
  const b = times("beginner");
  if (b.filter((f) => f.finish > 90).length < 3 || mid(b.map((f) => f.at90)) < 0.65) return no(`beginner ${mid(b.map((f) => f.finish)).toFixed(1)}`);
  const master = middle("master", 65, 80);
  if (master) return no(master);
  const P = HK_PLAYERS["proof"]!;
  const tries: HkPlayer[] = [P, { ...P, beam: 220, ahead: 96 }, { ...P, margin: 12, ahead: 84 }];
  const run = tries.map((p) => hkFly(seed, level, p, 1, 60)).sort((x, y) => x.finish - y.finish)[0]!;
  if (run.finish > 67) return no(`proof ${run.finish.toFixed(1)}`);
  const best = Math.ceil(run.finish);
  // Flown again judged by its own best (the best is in the run's checksums).
  const { result } = hkServer(seed, level, best, hkPlay(seed, level, best, run.events.map((e) => [e.t, e.a] as const)));
  if (result.score !== 200 || result.flagged) return no(`server ${result.score}${result.flagged ? " flagged" : ""}`);
  return { level, i, seed, best, why: "", acts: run.events.map((e) => [e.t, e.a]) };
}

if (import.meta.main) {
  const cache = process.argv[2]!;
  const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
  const size = Number(arg("size", String(HOVER17_DEAL_SIZE)));
  const JOBS = Number(arg("jobs", "3"));
  const read = (): Found[] => (existsSync(cache) ? readFileSync(cache, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l) as Found) : []);
  const job = arg("job", "");
  if (job) {
    const [level, a, b] = job.split(":") as [Level, string, string];
    for (let i = Number(a); i < Number(b); i++) appendFileSync(cache, `${JSON.stringify(tryOne(level, i))}\n`);
    process.exit(0);
  }
  const CHUNK = 6;
  const kept: Record<string, Found[]> = {};
  for (const level of LEVELS) {
    let next = 0;
    const have = () => read().filter((f) => f.level === level);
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
    const all = new Map(have().map((f) => [f.i, f]));
    const list = [...all.values()].sort((x, y) => x.i - y.i);
    kept[level] = list.filter((f) => !f.why).slice(0, size);
    console.log(`${level}: ${size} of the first ${kept[level]!.at(-1)!.i + 1} tried`);
  }
  let text = `/**
 * Hover's deal (hoverRev 17, 31 Dec 2026): ${size} seeds a level, each with its proved best run (whole seconds), kept only when a run
 * that sees no further than a phone shows scores exactly 200 through the server replay, and when it isn't uneven for the computer players
 * of three strengths. Built by \`bun scripts/hoverSkim-deal.ts\`; hoverSkim-check re-proves every seed of every level. Rooms
 * deal the level's list at [room seed % length]. Server-only.
 */
import type { Level } from "@/lib/levels/levels";

/** [seed, best run in seconds]. */
export const HOVER17_DEALS: Readonly<Record<Level, readonly (readonly [number, number])[]>> = {
`;
  for (const level of LEVELS) text += `  ${level}: [\n${kept[level]!.map((f) => `    [${f.seed}, ${f.best}],`).join("\n")}\n  ],\n`;
  text += `};

/** What a room deals at a level: one of its proved courses, picked by the room's own seed, and that course's best run. */
export function hover17Deal(roomSeed: number, level: Level): { seed: number; best: number } {
  const list = HOVER17_DEALS[level];
  const [seed, best] = list[(roomSeed >>> 0) % list.length]!;
  return { seed, best };
}
`;
  writeFileSync(OUT, text);
  writeFileSync(PROOF, gzipSync(JSON.stringify(Object.fromEntries(LEVELS.map((l) => [l, kept[l]!.map((f) => ({ seed: f.seed, best: f.best, acts: f.acts }))]))), { level: 9 }));
}
