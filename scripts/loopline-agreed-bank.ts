/**
 * Builds Loopline's boards with tagged pairs (fencesRev 2, src/lib/duel/agreed/looplineBuild.ts) into
 * src/lib/duel/agreed/looplineBank.data.ts. Entry i of a level is the first board its seeds give, so it rebuilds byte
 * for byte. About ten minutes on one core, nearly all of it Hard and Expert.
 *
 *   bun scripts/loopline-agreed-bank.ts --part=k/n    build every nth entry into .loopline-bank/ (kept entries are skipped)
 *   … --pace                                        the level pace's Hard and Expert (paceRev 1), into looplinePaceBank.data.ts
 *   bun scripts/loopline-agreed-bank.ts --merge       join the entries into the bank
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { setDealPin } from "../src/lib/duel/dealEra";
import type { LooplineLevel } from "../src/lib/duel/agreed/loopline";
import { buildLoopline } from "../src/lib/duel/agreed/looplineBuild";
import { saltSeed, seededRng } from "../src/lib/duel/seededRng";

/** The level pace's own boards, or (without --pace) the boards of their day. */
const PACE = process.argv.includes("--pace");
setDealPin("preLevelPace", !PACE);

const SIZE: Partial<Record<LooplineLevel, number>> = PACE ? { hard: 120, expert: 100 } : { easy: 150, normal: 150, hard: 120, expert: 80 };
const OUT = PACE ? "src/lib/duel/agreed/looplinePaceBank.data.ts" : "src/lib/duel/agreed/looplineBank.data.ts";
const DIR = PACE ? ".loopline-bank/pace" : ".loopline-bank";

/** "clues ('.' none) | pairs (a=b both or neither, a!b exactly one) | the loop's edges, two base-36 digits each". */
function entry(level: LooplineLevel, i: number): string {
  for (let k = 0; ; k++) {
    const b = buildLoopline(seededRng(saltSeed(0x10091, `loopline:${level}:${i}:${k}`)), level);
    if (b) return [b.clues.map((c) => (c < 0 ? "." : c)).join(""), b.ties!.map((t) => `${t.a}${t.opposite ? "!" : "="}${t.b}`).join(","), b.solution!.map((e) => e.toString(36).padStart(2, "0")).join("")].join("|");
  }
}

const levels = Object.keys(SIZE) as LooplineLevel[];
const file = (level: string, i: number) => `${DIR}/${level}-${i}.txt`;
if (process.argv.includes("--merge")) {
  const body = levels.map((l) => `  ${l}: [\n${Array.from({ length: SIZE[l]! }, (_, i) => `    "${readFileSync(file(l, i), "utf8")}",`).join("\n")}\n  ],`).join("\n");
  writeFileSync(OUT, `/** Written by scripts/loopline-agreed-bank.ts: "clues|pairs|loop" per board. Do not edit. */\nimport type { LooplineLevel } from "./loopline";\n\nexport const ${PACE ? `LOOPLINE_PACE_BANK: Partial<Record<LooplineLevel, readonly string[]>>` : `LOOPLINE_BANK: Record<LooplineLevel, readonly string[]>`} = {\n${body}\n};\n`);
  console.log(`wrote ${OUT}`);
} else {
  const [k = 1, n = 1] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number);
  mkdirSync(DIR, { recursive: true });
  const jobs = levels.flatMap((level) => Array.from({ length: SIZE[level]! }, (_, i) => ({ level, i })));
  jobs.forEach(({ level, i }, j) => {
    if (j % n === k - 1 && !existsSync(file(level, i))) writeFileSync(file(level, i), entry(level, i));
  });
}
