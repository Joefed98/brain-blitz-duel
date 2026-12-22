/**
 * Builds Meteor's snakeRev 18 deal: src/lib/duel/snakeDealV18.server.ts, LOOPS_DEAL_SIZE seeds a level, and the runs that
 * prove them (scripts/fixtures/meteor-loops-witness.json.gz). A seed is kept only when meteor-loops-oracle.ts takes it to
 * exactly 200 through the server's grade at that level; seeds are tried in a fixed stream, so a rebuild writes the same
 * files.
 *
 *   bun scripts/meteor-loops-deal.ts            (one process a level, about two minutes)
 *   bun scripts/meteor-loops-deal.ts --check    (replays every stored run and rebuilds the deal file from them)
 */
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { rngStep, rngValue } from "../src/lib/arcade/engine";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { loopsProof, proveLoops, type LoopsWitness } from "./meteor-loops-oracle";

export const LOOPS_DEAL_SIZE = 120;
export const LOOPS_DEAL_FILE = "src/lib/duel/snakeDealV18.server.ts";
export const LOOPS_WITNESS_FILE = "scripts/fixtures/meteor-loops-witness.json.gz";

export interface LoopsWitnessFile { dropped: Record<Level, number>; witnesses: LoopsWitness[] }
export const readLoopsWitnesses = (): LoopsWitnessFile => JSON.parse(gunzipSync(readFileSync(LOOPS_WITNESS_FILE)).toString()) as LoopsWitnessFile;

export function loopsDealSource({ dropped, witnesses }: LoopsWitnessFile): string {
  const seeds = (l: Level) => witnesses.filter((w) => w.level === l).map((w) => w.seed);
  return `/**
 * Meteor's deal (snakeRev 18, 22 Dec 2026; built by \`bun scripts/meteor-loops-deal.ts\`, do not edit): ${LOOPS_DEAL_SIZE} seeds a
 * level, each with a stored run at a person's pace (0.25 s to react, 0.15 s between presses) that scores exactly 200
 * through the server's grade at that level. Rooms deal the level's list at [room seed % length]. Server-only.
 * Seeds tried and left out, no such run found: ${LEVELS.map((l) => `${l} ${dropped[l]}`).join(", ")}.
 */
import type { Level } from "@/lib/levels/levels";

export const SNAKE18_DEALS: Readonly<Record<Level, readonly number[]>> = {
${LEVELS.map((l) => `  ${l}: [${seeds(l).join(",")}],`).join("\n")}
};

/** The seed a room seed deals at a level (Normal when none is asked). */
export function snakeLoopsDealSeed(level: Level | null | undefined, roomSeed: number): number {
  const list = SNAKE18_DEALS[level ?? "normal"];
  const n = list.length;
  return list[((Math.trunc(roomSeed) % n) + n) % n]!;
}
`;
}

function build(level: Level): { dropped: number; witnesses: LoopsWitness[] } {
  let rng = 0x3e7e04 ^ (LEVELS.indexOf(level) * 0x1000193);
  const witnesses: LoopsWitness[] = [];
  let dropped = 0;
  while (witnesses.length < LOOPS_DEAL_SIZE) {
    rng = rngStep(rng);
    const seed = rngValue(rng) & 0x7fffffff;
    if (witnesses.some((w) => w.seed === seed)) continue;
    const w = loopsProof(level, seed);
    if (w) witnesses.push(w);
    else dropped += 1;
  }
  return { dropped, witnesses };
}

if (import.meta.main) {
  const one = process.argv.find((a) => a.startsWith("--level="))?.slice(8) as Level | undefined;
  if (one) {
    process.stdout.write(JSON.stringify(build(one)));
  } else if (process.argv.includes("--check")) {
    const data = readLoopsWitnesses();
    const bad = data.witnesses.filter((w) => { const r = proveLoops(w.level, w.seed, w.events); return r.score !== 200 || r.flagged; });
    const same = readFileSync(LOOPS_DEAL_FILE, "utf8") === loopsDealSource(data);
    console.log(`${data.witnesses.length} runs replayed, ${bad.length} not 200; ${LOOPS_DEAL_FILE} ${same ? "identical" : "DIFFERS"}`);
    process.exit(bad.length || !same ? 1 : 0);
  } else {
    const parts = await Promise.all(LEVELS.map((level) => new Promise<ReturnType<typeof build>>((done, fail) => {
      const p = spawn("bun", [import.meta.path, `--level=${level}`], { stdio: ["ignore", "pipe", "inherit"] });
      let out = "";
      p.stdout.on("data", (b: Buffer) => (out += b.toString()));
      p.on("close", (code) => (code === 0 ? done(JSON.parse(out) as ReturnType<typeof build>) : fail(new Error(`${level}: exit ${code}`))));
    })));
    const data: LoopsWitnessFile = { dropped: Object.fromEntries(LEVELS.map((l, i) => [l, parts[i]!.dropped])) as Record<Level, number>, witnesses: parts.flatMap((p) => p.witnesses) };
    writeFileSync(LOOPS_WITNESS_FILE, gzipSync(JSON.stringify(data)));
    writeFileSync(LOOPS_DEAL_FILE, loopsDealSource(data));
    for (const [i, l] of LEVELS.entries()) {
      const s = parts[i]!.witnesses.map((w) => w.seconds).sort((a, b) => a - b);
      console.log(`${l}: ${s.length} kept, ${parts[i]!.dropped} left out; 200 at ${s[0]} to ${s[s.length - 1]} s, half by ${s[s.length >> 1]} s; tries ${Math.max(...parts[i]!.witnesses.map((w) => w.variant)) + 1}`);
    }
  }
}
