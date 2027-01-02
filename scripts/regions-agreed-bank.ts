/**
 * Builds Regions' boards with equality links (fillominoRev 4, src/lib/duel/agreed/regionsBuild.ts) into
 * src/lib/duel/agreed/regionsBank.data.ts. Entry i of a level is the first board its seeds give, so it rebuilds byte for
 * byte. Easy takes a few seconds an entry, Expert about a minute.
 *
 *   bun scripts/regions-agreed-bank.ts --part=k/n    build every nth entry into .regions-bank/ (kept entries are skipped)
 *   … --pace                                        the level pace's Hard and Expert (paceRev 1), into regionsPaceBank.data.ts
 *   bun scripts/regions-agreed-bank.ts --merge       join the entries into the bank
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { setDealPin } from "../src/lib/duel/dealEra";
import type { RegionsLevel } from "../src/lib/duel/agreed/regions";
import { buildRegionsBoard } from "../src/lib/duel/agreed/regionsBuild";
import { saltSeed, seededRng } from "../src/lib/duel/seededRng";

/** The level pace's own boards, or (without --pace) the boards of their day. */
const PACE = process.argv.includes("--pace");

export const REGIONS_BANK_SIZE: Partial<Record<RegionsLevel, number>> = PACE ? { hard: 40, expert: 40 } : { easy: 60, normal: 60, hard: 60, expert: 30 };
const OUT = PACE ? "src/lib/duel/agreed/regionsPaceBank.data.ts" : "src/lib/duel/agreed/regionsBank.data.ts";
const DIR = PACE ? ".regions-bank/pace" : ".regions-bank";
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);

export function regionsEntry(level: RegionsLevel, i: number): string {
  for (let k = 0; ; k++) {
    const b = buildRegionsBoard(seededRng(saltSeed(0x2e610, `regions:${level}:${i}:${k}`)), level);
    // solution digits | cells given (as the solution's digit or 0) | links
    if (b) return `${b.solution!.join("")}|${b.givens.join("")}|${b.links!.map((l) => l.join(".")).join(",")}`;
  }
}

if (import.meta.main) {
  setDealPin("preLevelPace", !PACE);
  const jobs = (Object.keys(REGIONS_BANK_SIZE) as RegionsLevel[]).filter((l) => !only || l === only).flatMap((level) => Array.from({ length: REGIONS_BANK_SIZE[level]! }, (_, i) => ({ level, i })));
  const file = (level: string, i: number) => `${DIR}/${level}-${i}.txt`;
  if (process.argv.includes("--merge")) {
    const levels = Object.keys(REGIONS_BANK_SIZE) as RegionsLevel[];
    const body = levels.map((l) => `  ${l}: [\n${Array.from({ length: REGIONS_BANK_SIZE[l]! }, (_, i) => `    "${readFileSync(file(l, i), "utf8")}",`).join("\n")}\n  ],`).join("\n");
    writeFileSync(OUT, `/** Written by scripts/regions-agreed-bank.ts: "solution|numbers shown|links" per board. Do not edit. */\nimport type { RegionsLevel } from "./regions";\n\nexport const ${PACE ? `REGIONS_PACE_BANK: Partial<Record<RegionsLevel, readonly string[]>>` : `REGIONS_BANK: Record<RegionsLevel, readonly string[]>`} = {\n${body}\n};\n`);
    console.log(`wrote ${OUT}`);
  } else {
    const [k = 1, n = 1] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number);
    mkdirSync(DIR, { recursive: true });
    for (const [j, { level, i }] of jobs.entries()) if (j % n === k - 1 && !existsSync(file(level, i))) writeFileSync(file(level, i), regionsEntry(level, i));
  }
}
