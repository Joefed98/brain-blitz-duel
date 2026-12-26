/**
 * Builds src/lib/duel/hoverDealV16.server.ts (Hover, hoverRev 16, 22 Dec 2026): HOVER_RACE_DEAL_SIZE seeds a level, each
 * kept only when the oracle's log (scripts/hoverRace-oracle.ts, inside a player's limits) scores exactly 200, unflagged,
 * through the server replay at that level. Seeds are tried in a fixed stream, so a rebuild writes the same file.
 *
 *   bun scripts/hoverRace-deal.ts [--check]     (about two minutes on four processes)
 */
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { rngStep, rngValue } from "../src/lib/arcade/engine";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { hoverRaceOracleRun } from "./hoverRace-oracle";

export const HOVER_RACE_DEAL_SIZE = 120;
const OUT = "src/lib/duel/hoverDealV16.server.ts";
const JOBS = 4;
const CHUNK = 16;

function prove(level: Level, from: number): { seed: number; good: boolean }[] {
  let rng = 0x40e16 ^ (LEVELS.indexOf(level) * 0x1000193);
  for (let i = 0; i < from; i++) rng = rngStep(rng);
  return Array.from({ length: CHUNK }, () => {
    rng = rngStep(rng);
    const seed = rngValue(rng) & 0x7fffffff;
    const r = hoverRaceOracleRun(seed, level)?.result;
    return { seed, good: r?.score === 200 && !r.flagged };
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
  for (let at = 0; seeds.length < HOVER_RACE_DEAL_SIZE; at += JOBS * CHUNK) {
    const wave = await Promise.all(Array.from({ length: JOBS }, (_, j) => child(level, at + j * CHUNK)));
    for (const { seed, good } of wave.flat()) {
      if (seeds.length >= HOVER_RACE_DEAL_SIZE) break;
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
  const name = (l: Level) => `HOVER16_DEAL_${l.toUpperCase()}`;
  let text = `/**
 * Hover's deal (hoverRev 16, 22 Dec 2026): ${HOVER_RACE_DEAL_SIZE} seeds a level, each proved by the oracle
 * (scripts/hoverRace-oracle.ts, taps a sixth of a second apart, 6 px spare in every opening, the wide lanes only) to score exactly 200 through the server replay at that
 * level. Built by \`bun scripts/hoverRace-deal.ts\`; hoverRace-check re-proves every seed of every level. Rooms deal the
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
export const HOVER16_DEALS: Readonly<Record<Level, readonly number[]>> = {
${LEVELS.map((l) => `  ${l}: ${name(l)},`).join("\n")}
};

/** The seed a room deals at a level: one of the level's proved seeds, picked by the room's own seed. */
export function hover16DealSeed(roomSeed: number, level: Level): number {
  const list = HOVER16_DEALS[level];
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
