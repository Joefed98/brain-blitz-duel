/**
 * Builds Polypotions' racks with the vial (tubesRev 4, src/lib/duel/agreed/vialsBuild.server.ts) into
 * src/lib/duel/agreed/potionsBank.data.ts. Entry i of a level is the first rack its seeds give, so it rebuilds byte for
 * byte. Hard and Expert take up to a minute an entry.
 *
 *   bun scripts/tubes-agreed-bank.ts --part=k/n    build every nth entry into .potions-bank/ (kept entries are skipped)
 *   bun scripts/tubes-agreed-bank.ts --merge       join the entries into the bank
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { PotionsLevel } from "../src/lib/duel/agreed/potions";
import { buildPotions } from "../src/lib/duel/agreed/vialsBuild.server";
import { saltSeed, seededRng } from "../src/lib/duel/seededRng";

const SIZE: Record<PotionsLevel, number> = { easy: 120, normal: 120, hard: 40, expert: 40 };
const OUT = "src/lib/duel/agreed/potionsBank.data.ts";
const DIR = ".potions-bank";

function entry(level: PotionsLevel, i: number): string {
  for (let k = 0; ; k++) {
    const b = buildPotions(seededRng(saltSeed(0x7b1a1, `potions:${level}:${i}:${k}`)), level);
    if (b) return [b.tubes.map((t) => t.join("")).join("."), b.rules.only?.colour ?? "", b.route.map((m) => m.from.toString(36) + m.to.toString(36)).join("")].join("|");
  }
}

const levels = Object.keys(SIZE) as PotionsLevel[];
const file = (level: string, i: number) => `${DIR}/${level}-${i}.txt`;
if (process.argv.includes("--merge")) {
  const body = levels.map((l) => `  ${l}: [\n${Array.from({ length: SIZE[l] }, (_, i) => `    "${readFileSync(file(l, i), "utf8")}",`).join("\n")}\n  ],`).join("\n");
  writeFileSync(OUT, `/** Written by scripts/tubes-agreed-bank.ts: "flasks bottom first|the second spare's colour|par route, a base-36 from and to a pour". Do not edit. */\nimport type { PotionsLevel } from "./potions";\n\nexport const POTIONS_BANK: Record<PotionsLevel, readonly string[]> = {\n${body}\n};\n`);
  console.log(`wrote ${OUT}`);
} else {
  const [k = 1, n = 1] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number);
  mkdirSync(DIR, { recursive: true });
  const jobs = levels.flatMap((level) => Array.from({ length: SIZE[level] }, (_, i) => ({ level, i })));
  jobs.forEach(({ level, i }, j) => {
    if (j % n === k - 1 && !existsSync(file(level, i))) writeFileSync(file(level, i), entry(level, i));
  });
}
