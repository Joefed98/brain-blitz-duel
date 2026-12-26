/**
 * Builds Colour Flood's two-front boards (floodRev 4, src/lib/duel/agreed/floodBuild.server.ts) into
 * src/lib/duel/agreed/floodBank.data.ts, each with its exact par. Entry i of a level is the first board its seeds give,
 * so it rebuilds byte for byte.
 *
 *   bun scripts/flood-agreed-bank.ts --part=k/n    build every nth entry into .flood-bank/ (kept entries are skipped)
 *   bun scripts/flood-agreed-bank.ts --merge       join the entries into the bank
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { FloodAgreedLevel } from "../src/lib/duel/agreed/flood";
import { buildFlood } from "../src/lib/duel/agreed/floodBuild.server";
import { FLOOD_BLOCKED } from "../src/lib/duel/flood";
import { saltSeed, seededRng } from "../src/lib/duel/seededRng";

const SIZE: Record<FloodAgreedLevel, number> = { easy: 200, normal: 200, hard: 60, expert: 60 };
const OUT = "src/lib/duel/agreed/floodBank.data.ts";
const DIR = ".flood-bank";

function entry(level: FloodAgreedLevel, i: number): string {
  for (let k = 0; ; k++) {
    const b = buildFlood(seededRng(saltSeed(0xf100d, `flood:${level}:${i}:${k}`)), level);
    if (b) return `${b.grid.map((v) => (v === FLOOD_BLOCKED ? "#" : v)).join("")}|${b.route.join(",")}`;
  }
}

const levels = Object.keys(SIZE) as FloodAgreedLevel[];
const file = (level: string, i: number) => `${DIR}/${level}-${i}.txt`;
if (process.argv.includes("--merge")) {
  const body = levels.map((l) => `  ${l}: [\n${Array.from({ length: SIZE[l] }, (_, i) => `    "${readFileSync(file(l, i), "utf8")}",`).join("\n")}\n  ],`).join("\n");
  writeFileSync(OUT, `/** Written by scripts/flood-agreed-bank.ts: "colours row by row (# a stone)|par route" per board. Do not edit. */\nimport type { FloodAgreedLevel } from "./flood";\n\nexport const FLOOD_BANK: Record<FloodAgreedLevel, readonly string[]> = {\n${body}\n};\n`);
  console.log(`wrote ${OUT}`);
} else {
  const [k = 1, n = 1] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number);
  mkdirSync(DIR, { recursive: true });
  const jobs = levels.flatMap((level) => Array.from({ length: SIZE[level] }, (_, i) => ({ level, i })));
  jobs.forEach(({ level, i }, j) => {
    if (j % n === k - 1 && !existsSync(file(level, i))) writeFileSync(file(level, i), entry(level, i));
  });
}
