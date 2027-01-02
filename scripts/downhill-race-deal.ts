/**
 * Downhill's proved deal on the race (downhillRev 6, 2 Jan 2027; docs/arcade-standard/downhill.md). On each candidate seed the best run search
 * (downhill-race-players.ts) finds a clean run; its clock at the end of each part, with half a second to spare, is the par dealt with the seed;
 * and its input log is graded by the server's own replay, which has to give 200. A mountain whose best run is out of its level's band is dropped,
 * so no room is dealt one much quicker or slower than another; so is one with a gate it would pay to miss (downhill-race/shortcuts.ts).
 *
 *   bun scripts/downhill-race-deal.ts --search=hard --from=0 --to=20 --out=<file>   # search candidates into a scratch file (one JSON line each)
 *   bun scripts/downhill-race-deal.ts --measure <file…>                             # what missing a gate saves on each, added to its line
 *   bun scripts/downhill-race-deal.ts --write <file…>                               # the deal and its best runs, from the scratch files
 *
 * downhill-race-check replays every dealt seed's best run (scripts/fixtures/downhill-v6-best.json.gz) through the server's grade.
 * (downhillRev 5's deal and runs, downhillDealV5.server.ts and downhill-v5-best.json.gz, were written by this script on 31 Dec 2026 and are never rebuilt.)
 */
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { downhillCheckpoint, downhillGameFor, DH_CHECKPOINT_INTERVAL, DH_CHECKPOINT_KEYS } from "../src/lib/arcade/downhill";
import { downhillRaceDeal } from "../src/lib/arcade/downhillRace";
import { decodeInputEvents, encodeInputEvents, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { replayDownhillRun } from "../src/lib/duel/downhill";
import type { Level } from "../src/lib/levels/levels";
import { bestRun } from "./downhill-race-players";
import { trailOf } from "./downhill-race/proof";
import { worstSaving } from "./downhill-race/shortcuts";
import { candidateSeeds } from "./sports-gameplay/proof";

/** Half a second: how much slower than the best run found still takes all the time points. */
export const PAR_SPARE = 30;
/** The best run's time a dealt mountain keeps to (ticks). */
export const BAND: Readonly<Record<Level, readonly [number, number]>> = { easy: [3960, 4260], normal: [4180, 4500], hard: [4360, 4680], expert: [4660, 5060] };
/** The most a gate missed on purpose may save before its two seconds (ticks: 1.8 s), so it never pays. */
export const MISS_SAVES = 108;
/** Mountains a level. */
export const DEALS = 60;
const LEVELS = ["easy", "normal", "hard", "expert"] as const satisfies readonly Level[];

interface Row { level: Level; seed: number; time: number; parAt: number[]; events: string; score: number; saves?: number }
const inBand = (r: Row) => r.score === 200 && r.time >= BAND[r.level][0] && r.time <= BAND[r.level][1];

/** The best run's splits, stretched to the par. */
export const parOf = (splits: readonly number[], time: number): number[] => splits.map((s, i) => (i === splits.length - 1 ? time + PAR_SPARE : Math.round((s * (time + PAR_SPARE)) / time)));

/** The best run as the phone would send it. */
export function answerOf(level: Level, seed: number, parAt: readonly number[], events: readonly ArcadeInputEvent[], rev: 5 | 6 = 6): string {
  const game = downhillGameFor(level, rev, parAt), at = new Map(events.map((e) => [e.t, e])), cps: string[] = [];
  let s = game.init(seed), t = 0;
  while (!game.isOver(s) && t < game.runTicks) {
    t += 1;
    s = game.step(s, at.get(t) ?? null);
    if (t % DH_CHECKPOINT_INTERVAL === 0) {
      const c = downhillCheckpoint(s) as unknown as Record<string, number>;
      cps.push(DH_CHECKPOINT_KEYS.map((k) => c[k] ?? 0).join(":"));
    }
  }
  return `${seed}|${game.score(s)}|${encodeInputEvents([...events])}|${t}|${cps.join(",")}`;
}

function search(level: Level, from: number, to: number, out: string): void {
  for (const seed of candidateSeeds(to).slice(from)) {
    const run = bestRun(downhillRaceDeal(seed, level, 6), { beam: 260 });
    if (!run?.home) {
      appendFileSync(out, `${JSON.stringify({ level, seed, time: 0, parAt: [], events: "", score: 0 })}\n`);
      continue;
    }
    const parAt = parOf(run.splits, run.time), r = replayDownhillRun(seed, answerOf(level, seed, parAt, run.events), level, 6, parAt);
    const row: Row = { level, seed, time: run.time, parAt, events: encodeInputEvents(run.events), score: r.flagged ? -1 : r.score };
    if (inBand(row)) row.saves = Math.round(worstSaving(level, seed, trailOf(level, seed, parAt, run.events), 5).s);
    appendFileSync(out, `${JSON.stringify(row)}\n`);
  }
}

function measure(files: readonly string[]): void {
  for (const file of files) {
    const rows = readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Row);
    for (const r of rows) if (inBand(r) && r.saves === undefined) r.saves = Math.round(worstSaving(r.level, r.seed, trailOf(r.level, r.seed, r.parAt, decodeInputEvents(r.events)), 5).s);
    writeFileSync(file, rows.map((r) => `${JSON.stringify(r)}\n`).join(""));
  }
}

function write(files: readonly string[]): void {
  const rows = files.flatMap((f) => readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Row)), order = candidateSeeds(400);
  const kept: Record<string, Row[]> = {}, notes: string[] = [];
  for (const level of LEVELS) {
    const all = rows.filter((r) => r.level === level).sort((a, b) => order.indexOf(a.seed) - order.indexOf(b.seed));
    const ok = all.filter((r) => inBand(r) && r.saves !== undefined && r.saves <= MISS_SAVES).slice(0, DEALS);
    kept[level] = ok;
    notes.push(`${level} ${ok.length} of ${all.length} tried`);
  }
  const lists = LEVELS.map((level) => `  ${level}: [\n${kept[level]!.map((r) => `    [${[r.seed, ...r.parAt].join(", ")}],`).join("\n")}\n  ],`).join("\n");
  writeFileSync(new URL("../src/lib/duel/downhillDealV6.server.ts", import.meta.url), `/**
 * Downhill's proved deal on downhillRev 6 (the race with its levels made steps, 2 Jan 2027; built by \`bun scripts/downhill-race-deal.ts\`, do not edit): for each level, the
 * seeds whose best run scores exactly 200 through the server's replay, each with par at the end of the mountain's six parts (ticks; the last
 * is the finish). Kept: ${notes.join(", ")}. The best runs themselves are in scripts/fixtures/downhill-v6-best.json.gz.
 */
export const DOWNHILL6_DEAL: Readonly<Record<"easy" | "normal" | "hard" | "expert", readonly (readonly number[])[]>> = {
${lists}
};

/** The mountain a room deals at a level, [seed, par at the end of each part…]: one of the level's proved seeds, picked by the room's own seed. */
export function downhill6DealRow(level: "easy" | "normal" | "hard" | "expert", roomSeed: number): readonly number[] {
  const deal = DOWNHILL6_DEAL[level];
  return deal[(roomSeed >>> 0) % deal.length]!;
}
`);
  const best = Object.fromEntries(LEVELS.map((level) => [level, Object.fromEntries(kept[level]!.map((r) => [r.seed, r.events]))]));
  writeFileSync(new URL("./fixtures/downhill-v6-best.json.gz", import.meta.url), gzipSync(JSON.stringify(best), { level: 9 }));
  console.log(notes.join("\n"));
}

if (import.meta.main) {
  const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  if (process.argv.includes("--measure")) measure(process.argv.slice(process.argv.indexOf("--measure") + 1));
  else if (process.argv.includes("--write")) write(process.argv.slice(process.argv.indexOf("--write") + 1));
  else search(arg("search") as Level, Number(arg("from") ?? 0), Number(arg("to") ?? 1), arg("out")!);
}
