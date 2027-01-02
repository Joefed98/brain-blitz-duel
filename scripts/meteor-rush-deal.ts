/**
 * Builds Meteor's snakeRev 19 deal: src/lib/duel/snakeDealV19.server.ts, RUSH_DEAL_SIZE seeds a level, and the runs that
 * prove them (scripts/fixtures/meteor-rush-witness.json.gz). A seed is kept only when meteor-rush-oracle.ts takes it to
 * exactly 200 through the server's grade at that level, and only when a comet nobody steers has RUSH_CLEAR_START clear
 * ticks before it hits anything; seeds are tried in fixed streams, so a rebuild writes the same files.
 *
 *   bun scripts/meteor-rush-deal.ts            (sixteen parts, four at a time, about eight minutes)
 *   bun scripts/meteor-rush-deal.ts --check    (replays every stored run and rebuilds the deal file from them)
 */
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { rngStep, rngValue } from "../src/lib/arcade/engine";
import { meteorRushFor, type SnakeRushState } from "../src/lib/arcade/meteorRush";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { proveRush, rushProof, type RushWitness } from "./meteor-rush-oracle";

export const RUSH_DEAL_SIZE = 240;
/** A run never opens on a rock in the face: two seconds to look before the first turn has to be made. */
export const RUSH_CLEAR_START = 120;
export const RUSH_DEAL_FILE = "src/lib/duel/snakeDealV19.server.ts";
export const RUSH_WITNESS_FILE = "scripts/fixtures/meteor-rush-witness.json.gz";
const PARTS = 4;
const AT_ONCE = 4;

/** The tick a comet nobody steers first hits something, or `until` when it has not by then. */
export function rushHandsOff(level: Level, seed: number, until: number): number {
  const game = meteorRushFor(level);
  let s = game.init(seed) as SnakeRushState;
  while (s.tick < until && !s.dead && !s.graceUsed) s = game.step(s, null) as SnakeRushState;
  return s.tick;
}

export interface RushWitnessFile { dropped: Record<Level, number>; witnesses: RushWitness[] }
export const readRushWitnesses = (): RushWitnessFile => JSON.parse(gunzipSync(readFileSync(RUSH_WITNESS_FILE)).toString()) as RushWitnessFile;

export function rushDealSource({ dropped, witnesses }: RushWitnessFile): string {
  const seeds = (l: Level) => witnesses.filter((w) => w.level === l).map((w) => w.seed);
  return `/**
 * Meteor's deal (snakeRev 19, 31 Dec 2026; built by \`bun scripts/meteor-rush-deal.ts\`, do not edit): ${RUSH_DEAL_SIZE} seeds a
 * level, each with a stored run at a person's pace (0.25 s to react, 0.15 s between presses) that scores exactly 200
 * through the server's grade at that level. Rooms deal the level's list at [room seed % length]. Server-only.
 * A comet nobody steers has at least ${RUSH_CLEAR_START / 60} s before it hits anything. Seeds tried and left out: ${LEVELS.map((l) => `${l} ${dropped[l]}`).join(", ")}.
 */
import type { Level } from "@/lib/levels/levels";

export const SNAKE19_DEALS: Readonly<Record<Level, readonly number[]>> = {
${LEVELS.map((l) => `  ${l}: [${seeds(l).join(",")}],`).join("\n")}
};

/** The seed a room seed deals at a level (Normal when none is asked). */
export function snakeRushDealSeed(level: Level | null | undefined, roomSeed: number): number {
  const list = SNAKE19_DEALS[level ?? "normal"];
  const n = list.length;
  return list[((Math.trunc(roomSeed) % n) + n) % n]!;
}
`;
}

type Part = { dropped: number; witnesses: RushWitness[] };
function build(level: Level, part: number): Part {
  let rng = 0x19a57e ^ ((LEVELS.indexOf(level) * PARTS + part + 1) * 0x1000193);
  const witnesses: RushWitness[] = [];
  let dropped = 0;
  while (witnesses.length < RUSH_DEAL_SIZE / PARTS) {
    rng = rngStep(rng);
    // Each part keeps to its own seeds, so two parts never find the same one.
    const seed = ((rngValue(rng) & 0x1fffffff) * PARTS + part) & 0x7fffffff;
    if (witnesses.some((w) => w.seed === seed)) continue;
    const w = rushHandsOff(level, seed, RUSH_CLEAR_START) >= RUSH_CLEAR_START ? rushProof(level, seed) : null;
    if (w) witnesses.push(w);
    else dropped += 1;
  }
  return { dropped, witnesses };
}

if (import.meta.main) {
  const one = process.argv.find((a) => a.startsWith("--part="))?.slice(7).split(":");
  if (one) {
    process.stdout.write(JSON.stringify(build(one[0] as Level, Number(one[1]))));
  } else if (process.argv.includes("--check")) {
    const data = readRushWitnesses();
    const bad = data.witnesses.filter((w) => { const r = proveRush(w.level, w.seed, w.events); return r.score !== 200 || r.flagged; });
    const same = readFileSync(RUSH_DEAL_FILE, "utf8") === rushDealSource(data);
    console.log(`${data.witnesses.length} runs replayed, ${bad.length} not 200; ${RUSH_DEAL_FILE} ${same ? "identical" : "DIFFERS"}`);
    process.exit(bad.length || !same ? 1 : 0);
  } else {
    const jobs = LEVELS.flatMap((level) => Array.from({ length: PARTS }, (_, part) => ({ level, part })));
    const parts: Part[] = new Array(jobs.length);
    let next = 0;
    const work = async () => {
      while (next < jobs.length) {
        const i = next++;
        const { level, part } = jobs[i]!;
        parts[i] = await new Promise<Part>((done, fail) => {
          const p = spawn("bun", [import.meta.path, `--part=${level}:${part}`], { stdio: ["ignore", "pipe", "inherit"] });
          let out = "";
          p.stdout.on("data", (b: Buffer) => (out += b.toString()));
          p.on("close", (code) => (code === 0 ? done(JSON.parse(out) as Part) : fail(new Error(`${level} ${part}: exit ${code}`))));
        });
        console.log(`${level} part ${part + 1} of ${PARTS}: ${parts[i]!.witnesses.length} kept, ${parts[i]!.dropped} left out`);
      }
    };
    await Promise.all(Array.from({ length: AT_ONCE }, work));
    const of = (l: Level) => parts.filter((_, i) => jobs[i]!.level === l);
    const data: RushWitnessFile = {
      dropped: Object.fromEntries(LEVELS.map((l) => [l, of(l).reduce((n, p) => n + p.dropped, 0)])) as Record<Level, number>,
      witnesses: LEVELS.flatMap((l) => of(l).flatMap((p) => p.witnesses)),
    };
    writeFileSync(RUSH_WITNESS_FILE, gzipSync(JSON.stringify(data)));
    writeFileSync(RUSH_DEAL_FILE, rushDealSource(data));
    for (const l of LEVELS) {
      const s = data.witnesses.filter((w) => w.level === l).map((w) => w.seconds).sort((a, b) => a - b);
      console.log(`${l}: ${s.length} kept, ${data.dropped[l]} left out; 200 at ${s[0]} to ${s[s.length - 1]} s, half by ${s[s.length >> 1]} s`);
    }
  }
}
