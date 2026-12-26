/**
 * Builds Touchdown's touchdownRev 2 deal: TD2_DEAL_SIZE seeds a level, each proved by the oracle
 * (scripts/touchdown2-oracle.ts) to score exactly 200 through the server replay at that level, and to land every pad
 * after a crash on the first approach. Written to src/lib/duel/touchdownDealV2.server.ts. Candidates come from a fixed
 * stream, so a rebuild writes the same file. Four processes share each level (about four minutes). The pilots the
 * search picked go to scripts/fixtures/touchdown2-pilots.json, so touchdown2-check re-flies every run without searching.
 *
 *   bun scripts/touchdown2-deal.ts           # write the file
 *   bun scripts/touchdown2-deal.ts --check   # fail if the file differs from a rebuild
 */
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { rngStep, rngValue } from "../src/lib/arcade/engine";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { touchdown2OracleRun, touchdown2RecoveryRun } from "./touchdown2-oracle";

export const TD2_DEAL_SIZE = 120;
const OUT = "src/lib/duel/touchdownDealV2.server.ts";
const JOBS = 4;
const PILOTS_OUT = "scripts/fixtures/touchdown2-pilots.json";
interface Built {
  seeds: number[];
  pilots: number[][];
  dropped: number;
}

/** Seeds tried at a time by one process. */
const CHUNK = 16;

/** The pilots of each of the stream's seeds from `from` on that is proved, null for one that is not. */
function prove(level: Level, from: number): { seed: number; pilots: number[] | null }[] {
  let rng = 0x70d2 ^ (LEVELS.indexOf(level) * 0x1000193);
  for (let i = 0; i < from; i++) rng = rngStep(rng);
  return Array.from({ length: CHUNK }, () => {
    rng = rngStep(rng);
    const seed = rngValue(rng) & 0x7fffffff;
    const o = touchdown2OracleRun(seed, level);
    const good = o.result.score === 200 && !o.result.flagged && o.result.landedAll && touchdown2RecoveryRun(seed, level, o).landedAll;
    return { seed, pilots: good ? o.pilots : null };
  });
}

const one = process.argv.find((a) => a.startsWith("--level="))?.slice(8) as Level | undefined;
if (one) {
  console.log(JSON.stringify(prove(one, Number(process.argv.find((a) => a.startsWith("--from="))?.slice(7)))));
  process.exit(0);
}

function child(level: Level, from: number): Promise<ReturnType<typeof prove>> {
  return new Promise((done, fail) => {
    const p = spawn("bun", [import.meta.path, `--level=${level}`, `--from=${from}`], { stdio: ["ignore", "pipe", "inherit"] });
    let out = "";
    p.stdout.on("data", (b: Buffer) => (out += b.toString()));
    p.on("close", (code) => (code === 0 ? done(JSON.parse(out)) : fail(new Error(`${level} from ${from}: exit ${code}`))));
  });
}

/** A level's list: the first TD2_DEAL_SIZE proved seeds of its stream, whatever order the processes finish in. */
async function build(level: Level): Promise<Built> {
  const seeds: number[] = [];
  const pilots: number[][] = [];
  let dropped = 0;
  for (let at = 0; seeds.length < TD2_DEAL_SIZE; at += JOBS * CHUNK) {
    const wave = await Promise.all(Array.from({ length: JOBS }, (_, j) => child(level, at + j * CHUNK)));
    for (const { seed, pilots: p } of wave.flat()) {
      if (seeds.length >= TD2_DEAL_SIZE) break;
      if (p && !seeds.includes(seed)) {
        seeds.push(seed);
        pilots.push(p);
      } else dropped += 1;
    }
  }
  return { seeds, pilots, dropped };
}

const built: Built[] = [];
for (const level of LEVELS) built.push(await build(level));
const name = (l: Level) => `TOUCHDOWN2_DEAL_${l.toUpperCase()}`;
let text = `/**
 * Touchdown's deal (touchdownRev 2, 22 Dec 2026): ${TD2_DEAL_SIZE} seeds a level, each proved by the oracle
 * (scripts/touchdown2-oracle.ts) to score exactly 200 through the server replay at that level, and to land every pad
 * after a crash on the first approach. Built by \`bun scripts/touchdown2-deal.ts\`; touchdown2-check re-proves every
 * seed of every level. Rooms deal the level's list at [room seed % length]. Server-only.
 */
import type { Level } from "@/lib/levels/levels";
`;
LEVELS.forEach((level, i) => {
  const { seeds, dropped } = built[i]!;
  text += `\n/** ${level[0]!.toUpperCase()}${level.slice(1)}: ${seeds.length} seeds (${dropped} dropped). */\nexport const ${name(level)}: readonly number[] = [\n${seeds.map((s) => `  ${s},`).join("\n")}\n];\n`;
});
text += `
export const TOUCHDOWN2_DEALS: Readonly<Record<Level, readonly number[]>> = {
${LEVELS.map((l) => `  ${l}: ${name(l)},`).join("\n")}
};

/** The seed a room deals at a level: one of the level's proved seeds, picked by the room's own seed. */
export function touchdown2DealSeed(roomSeed: number, level: Level): number {
  const list = TOUCHDOWN2_DEALS[level];
  return list[(roomSeed >>> 0) % list.length]!;
}
`;
const pilotText = `{\n${LEVELS.map((l, i) => `  "${l}": ${JSON.stringify(built[i]!.pilots)}`).join(",\n")}\n}\n`;
if (process.argv.includes("--check")) {
  if (readFileSync(OUT, "utf8") !== text || readFileSync(PILOTS_OUT, "utf8") !== pilotText) {
    console.log(`FAIL: ${OUT} differs from a rebuild`);
    process.exit(1);
  }
  console.log(`PASS: ${OUT} is what the oracle builds`);
} else {
  writeFileSync(OUT, text);
  writeFileSync(PILOTS_OUT, pilotText);
  console.log(`wrote ${OUT}: ${LEVELS.map((l, i) => `${l} ${built[i]!.seeds.length} (${built[i]!.dropped} dropped)`).join(", ")}`);
}
