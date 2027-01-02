/**
 * Builds Colour Flood's two-front boards (floodRev 4, src/lib/duel/agreed/floodBuild.server.ts) into
 * src/lib/duel/agreed/floodBank.data.ts, each with its exact par. Entry i of a level is the first board its seeds give,
 * so it rebuilds byte for byte.
 *
 *   bun scripts/flood-agreed-bank.ts --part=k/n    build every nth entry into .flood-bank/ (kept entries are skipped)
 *   bun scripts/flood-agreed-bank.ts --merge       join the entries into the bank
 *   --plan                                         the same for floodRev 5's boards (floodPlanBank.data.ts), where greed goes wrong
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import type { FloodAgreedLevel } from "../src/lib/duel/agreed/flood";
import { buildFlood, buildFloodPlan, floodPaintOf } from "../src/lib/duel/agreed/floodBuild.server";
import { FLOOD_BLOCKED } from "../src/lib/duel/flood";
import { saltSeed, seededRng } from "../src/lib/duel/seededRng";

const PLAN = process.argv.includes("--plan");
const SIZE: Record<FloodAgreedLevel, number> = PLAN ? { easy: 200, normal: 200, hard: 120, expert: 120 } : { easy: 200, normal: 200, hard: 60, expert: 60 };
const OUT = PLAN ? "src/lib/duel/agreed/floodPlanBank.data.ts" : "src/lib/duel/agreed/floodBank.data.ts";
const DIR = PLAN ? ".flood-plan-bank" : ".flood-bank";

const textOf = (grid: readonly number[]) => grid.map((v) => (v === FLOOD_BLOCKED ? "#" : v)).join("");
const paintOf = (level: FloodAgreedLevel, i: number, k: number) => textOf(floodPaintOf(seededRng(saltSeed(0xf1005, `flood-plan:${level}:${i}:${k}`)), level));

function entry(level: FloodAgreedLevel, i: number): string {
  // A board already in the folder under looser limits: start at its try (the ones before it failed those).
  const had = PLAN && existsSync(file(level, i)) ? readFileSync(file(level, i), "utf8").split("|")[0]! : null;
  let k = 0;
  if (had) while (paintOf(level, i, k) !== had) k++;
  for (; ; k++) {
    const b = PLAN ? buildFloodPlan(seededRng(saltSeed(0xf1005, `flood-plan:${level}:${i}:${k}`)), level) : buildFlood(seededRng(saltSeed(0xf100d, `flood:${level}:${i}:${k}`)), level);
    if (b) return `${textOf(b.grid)}|${b.route.join(",")}`;
  }
}

const levels = Object.keys(SIZE) as FloodAgreedLevel[];
const file = (level: string, i: number) => `${DIR}/${level}-${i}.txt`;
if (process.argv.includes("--merge")) {
  const body = levels.map((l) => `  ${l}: [\n${Array.from({ length: SIZE[l] }, (_, i) => `    "${readFileSync(file(l, i), "utf8")}",`).join("\n")}\n  ],`).join("\n");
  writeFileSync(OUT, `/** Written by scripts/flood-agreed-bank.ts: "colours row by row (# a stone)|par route" per board. Do not edit. */\nimport type { FloodAgreedLevel } from "./flood";\n\nexport const ${PLAN ? "FLOOD_PLAN_BANK" : "FLOOD_BANK"}: Record<FloodAgreedLevel, readonly string[]> = {\n${body}\n};\n`);
  console.log(`wrote ${OUT}`);
} else {
  const [k = 1, n = 1] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number);
  mkdirSync(DIR, { recursive: true });
  const jobs = levels.flatMap((level) => Array.from({ length: SIZE[level] }, (_, i) => ({ level, i })));
  const only = process.argv.find((a) => a.startsWith("--level="))?.slice(8);
  /** `--again=<ms>`: entries written before that time are made again from their own try on (after the limits tighten). */
  const again = Number(process.argv.find((a) => a.startsWith("--again="))?.slice(8) ?? 0);
  jobs.forEach(({ level, i }, j) => {
    if (j % n !== k - 1 || (only && level !== only) || (existsSync(file(level, i)) && statSync(file(level, i)).mtimeMs >= again)) return;
    writeFileSync(file(level, i), entry(level, i));
  });
}
