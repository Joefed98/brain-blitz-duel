// Writes boards.json: the four real Crowns boards the mockups and today's screen draw, from the first half's own
// generator (queens.server.ts), so every board shown is unique and solvable by a person. Mockups only; nothing dealt.
//
//   bun docs/mockups/crowns-gallery/src/make-boards.ts
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { generateQueens } from "../../../../src/lib/duel/queens.server";

const SEEDS = { easy: 5, normal: 11, hard: 3, expert: 7 } as const;
const out: Record<string, unknown> = {};
for (const [level, seed] of Object.entries(SEEDS)) {
  const p = generateQueens(seed, level as keyof typeof SEEDS);
  out[level] = { size: p.size, perLine: p.perLine, regions: p.regions, solution: p.solution, timeLimitMs: p.timeLimitMs, seed };
}
writeFileSync(join(import.meta.dir, "boards.json"), JSON.stringify(out) + "\n");
console.log(Object.entries(out).map(([k, v]) => `${k}: ${(v as { size: number }).size}×${(v as { size: number }).size}`).join(", "));
