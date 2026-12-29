/**
 * Builds src/lib/duel/breakerDealV16.server.ts (Breaker, brkRev 16, 22 Dec 2026): BRK16_DEAL_SIZE seeds a level, each
 * kept only when the oracle's log (scripts/breaker16-oracle.ts, inside a player's limits) scores exactly 200, unflagged,
 * through the server replay at that level. Seeds are tried in a fixed stream, so a rebuild writes the same file.
 *
 *   bun scripts/breaker16-deal.ts [--check]     (about two minutes on four processes)
 */
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { rngStep, rngValue } from "../src/lib/arcade/engine";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { breaker16Oracle } from "./breaker16-oracle";

export const BRK16_DEAL_SIZE = 120;
const OUT = "src/lib/duel/breakerDealV16.server.ts";
const JOBS = 4;
const CHUNK = 16;

function prove(level: Level, from: number): { seed: number; good: boolean }[] {
  let rng = 0xb4e16 ^ (LEVELS.indexOf(level) * 0x1000193);
  for (let i = 0; i < from; i++) rng = rngStep(rng);
  return Array.from({ length: CHUNK }, () => {
    rng = rngStep(rng);
    const seed = rngValue(rng) & 0x7fffffff;
    const r = breaker16Oracle(seed, level).result;
    return { seed, good: r.score === 200 && !r.flagged };
  });
}

function child(level: Level, from: number): Promise<ReturnType<typeof prove>> {
  return new Promise((done, fail) => {
    const p = spawn("bun", [import.meta.path, `--level=${level}`, `--from=${from}`], { stdio: ["ignore", "pipe", "inherit"] });
    let out = "";
    p.stdout.on("data", (b: Buffer) => (out += b.toString()));
    p.on("close", (code) => (code === 0 ? done(JSON.parse(out)) : fail(new Error(`${level} from ${from}: exit ${code}`))));
  });
}

async function build(level: Level): Promise<{ seeds: number[]; dropped: number }> {
  const seeds: number[] = [];
  let dropped = 0;
  for (let at = 0; seeds.length < BRK16_DEAL_SIZE; at += JOBS * CHUNK) {
    const wave = await Promise.all(Array.from({ length: JOBS }, (_, j) => child(level, at + j * CHUNK)));
    for (const { seed, good } of wave.flat()) {
      if (seeds.length >= BRK16_DEAL_SIZE) break;
      if (good && !seeds.includes(seed)) seeds.push(seed);
      else dropped += 1;
    }
  }
  return { seeds, dropped };
}

if (import.meta.main) {
  const one = process.argv.find((a) => a.startsWith("--level="))?.slice(8) as Level | undefined;
  if (one) {
    console.log(JSON.stringify(prove(one, Number(process.argv.find((a) => a.startsWith("--from="))?.slice(7)))));
    process.exit(0);
  }
  const name = (l: Level) => `BREAKER16_DEAL_${l.toUpperCase()}`;
  let text = `/**
 * Breaker's deal (brkRev 16, 22 Dec 2026): ${BRK16_DEAL_SIZE} seeds a level, each proved by the oracle
 * (scripts/breaker16-oracle.ts, 0.25 s to react, 0.15 s between taps, the paddle at 600 px a second) to score exactly 200 through the server replay at that
 * level. Built by \`bun scripts/breaker16-deal.ts\`; breaker16-check re-proves every seed of every level. Rooms deal the
 * level's list at [room seed % length]. Server-only.
 */
import type { Level } from "@/lib/levels/levels";
`;
  for (const level of LEVELS) {
    const { seeds, dropped } = await build(level);
    text += `\n/** ${level[0]!.toUpperCase()}${level.slice(1)}: ${seeds.length} seeds (${dropped} dropped). */\nexport const ${name(level)}: readonly number[] = [\n${seeds.map((s) => `  ${s},`).join("\n")}\n];\n`;
    console.log(`${level}: ${seeds.length} seeds (${dropped} dropped)`);
  }
  text += `
export const BREAKER16_DEALS: Readonly<Record<Level, readonly number[]>> = {
${LEVELS.map((l) => `  ${l}: ${name(l)},`).join("\n")}
};

/** The seed a room deals at a level: one of the level's proved seeds, picked by the room's own seed. */
export function breaker16DealSeed(roomSeed: number, level: Level): number {
  const list = BREAKER16_DEALS[level];
  return list[((roomSeed % list.length) + list.length) % list.length]!;
}
`;
  if (process.argv.includes("--check")) {
    if (readFileSync(OUT, "utf8") !== text) {
      console.log(`FAIL ${OUT} is not what the builder writes`);
      process.exit(1);
    }
    console.log(`PASS ${OUT} is up to date`);
  } else {
    writeFileSync(OUT, text);
    console.log(`wrote ${OUT}`);
  }
}
