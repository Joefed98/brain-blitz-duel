/**
 * Builds Hanoi's Expert bank for the scattered start (towerRev 2, src/lib/duel/towerScatter.ts): twelve rings on four
 * posts, nothing on gold at the start, the exact fewest moves in Expert's band, from the full search over all 4^12
 * spreads (scripts/tower-scatter-lib.ts). Each entry: the posts of rings 1…12 in the gold post's frame (gold 0, plain
 * posts 1–3), the fewest moves, and one shortest route (a letter a move: from × 4 + to, a–p). Deterministic: a fixed
 * seed draws the spreads; the first BANK_SIZE distinct ones in the band are kept, in draw order.
 *
 *   bun scripts/tower-scatter-bank.ts           rebuild and write src/lib/duel/towerScatterBank.server.ts
 *   bun scripts/tower-scatter-bank.ts --check   rebuild in memory; fail unless it matches the file byte for byte
 */
import { readFileSync, writeFileSync } from "node:fs";

import { TOWER_SCATTER_LEVELS } from "../src/lib/duel/towerScatter";
import { fullScatterTable, seededRng } from "./tower-scatter-lib";

const OUT = "src/lib/duel/towerScatterBank.server.ts";
const BANK_SIZE = 300;
const SEED = 20261214;

export function buildScatterBank(table: Uint8Array, expert = TOWER_SCATTER_LEVELS.find((l) => l.level === "expert")!, keep: (code: number) => boolean = () => true): string[] {
  const n = expert.discs;
  const rnd = seededRng(SEED);
  const seen = new Set<number>();
  const out: string[] = [];
  while (out.length < BANK_SIZE) {
    let code = 0;
    const digits: number[] = [];
    for (let d = 0; d < n; d++) digits.push(1 + Math.floor(rnd() * 3));
    for (let d = n - 1; d >= 0; d--) code = code * 4 + digits[d]!;
    if (seen.has(code)) continue;
    seen.add(code);
    const min = table[code]!;
    if (min < expert.minMoves[0] || min > expert.minMoves[1]) continue;
    if (!keep(code)) continue;
    // One shortest route: from each spread the first move (from, then to, in order) that steps one nearer.
    let at = code;
    let route = "";
    while (table[at]! > 0) {
      let stepped = false;
      const top = [0, 0, 0, 0];
      let c = at;
      for (let d = 1; d <= n; d++) {
        const p = c & 3;
        if (!top[p]) top[p] = d;
        c >>>= 2;
      }
      for (let from = 0; from < 4 && !stepped; from++) {
        const disc = top[from]!;
        if (!disc) continue;
        for (let to = 0; to < 4 && !stepped; to++) {
          if (to === from || (top[to] && top[to]! < disc)) continue;
          const next = at + (to - from) * 2 ** (2 * (disc - 1));
          if (table[next] === table[at]! - 1) {
            route += String.fromCharCode(97 + from * 4 + to);
            at = next;
            stepped = true;
          }
        }
      }
      if (!stepped) throw new Error("no downhill move");
    }
    out.push(`${digits.join("")}:${min}:${route}`);
  }
  return out;
}

export function scatterBankSource(entries: string[]): string {
  return [
    "/**",
    " * Hanoi's Expert bank for the scattered start (towerRev 2, towerScatter.ts), built by scripts/tower-scatter-bank.ts",
    " * from the full search over all 4^12 spreads: each entry is the posts of rings 1…12 in the gold post's frame (gold 0,",
    " * plain posts 1–3), the exact fewest moves, and one shortest route (a letter a move: from × 4 + to, a–p). Do not edit.",
    " */",
    "export const TOWER_SCATTER_EXPERT: readonly string[] = [",
    ...entries.map((e) => `  "${e}",`),
    "];",
    "",
  ].join("\n");
}

if (import.meta.main) {
  const check = process.argv.includes("--check");
  const t0 = performance.now();
  const table = fullScatterTable(12);
  const source = scatterBankSource(buildScatterBank(table));
  if (check) {
    const now = readFileSync(OUT, "utf8");
    if (now !== source) {
      console.error(`FAIL: ${OUT} differs from a fresh build`);
      process.exit(1);
    }
    console.log(`PASS: ${OUT} rebuilt byte for byte (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
  } else {
    writeFileSync(OUT, source);
    console.log(`wrote ${OUT} (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
  }
}
