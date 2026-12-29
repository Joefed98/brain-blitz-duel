/**
 * Builds Swapword swapwordRev 9's bank (src/lib/duel/wordPlay/swapwordBank.server.ts, docs/gameplay/games/swapword.md):
 * different everyday crossing words, scrambled in loops of three and four tiles, kept only when boardFault finds nothing
 * wrong: the exact fewest swaps (equal letters interchangeable) is the loops' own, only one arrangement of everyday words
 * keeps the gold tiles, and a reader of the marks works every word out without a guess.
 *
 *   bun scripts/swapword-play-bank.ts --part <level> <count> <seed> <out.json>
 *   bun scripts/swapword-play-bank.ts --join <out.json>…            (writes the bank file)
 */
import { readFileSync, writeFileSync } from "node:fs";

import { answerWords } from "../src/lib/duel/dictionary.server";
import { swapwordHumanSolves, swapwordOneArrangement } from "../src/lib/duel/levels/swapwordProof.server";
import { encodeSwapword, swGeometry } from "../src/lib/duel/swapword";
import { fillLatticeWords, fillWords, minSwaps, swapwordWords, witnessSwaps } from "../src/lib/duel/swapword.server";
import { replaySwaps, SWAPWORD_PLAY } from "../src/lib/duel/wordPlay/swapword";
import { swapwordPlayLattice } from "../src/lib/duel/wordPlay/swapword.server";
import { rngBelow, rngShuffle, seededRng } from "../src/lib/duel/wordSeed.server";
import type { Level } from "../src/lib/levels/levels";

export type SwapwordEntry = [solution: string, start: string, repair: string];

/** The loops `n` tiles split into: as many threes as fit, the rest made up with fours. */
const loops = (n: number): number => Math.floor(n / 3);

/** What a board gets wrong for its level, or null. */
export function boardFault(level: Level, [solution, start, repair]: SwapwordEntry): string | null {
  const s = SWAPWORD_PLAY[level];
  const lattice = swapwordPlayLattice(level);
  const g = swGeometry(lattice);
  if (solution.length !== g.tiles || start.length !== g.tiles) return "wrong tile count";
  if ([...start].sort().join("") !== [...solution].sort().join("")) return "not a scramble of the solution";
  const words = swapwordWords(solution, lattice);
  if (new Set(words).size !== words.length || words.some((w) => !answerWords(w.length).includes(w))) return "its words";
  const wrong = [...start].flatMap((ch, t) => (ch === solution[t] ? [] : [t]));
  if (wrong.length < s.moved[0] || wrong.length > s.moved[1]) return `${wrong.length} tiles out of place`;
  if (wrong.filter((t) => g.tileSlots[t]!.length > 1).length < s.crossings) return "too few crossings out of place";
  if (g.slotTiles.some((tiles) => tiles.every((t) => start[t] === solution[t]))) return "a word starts solved";
  const par = minSwaps(start, solution);
  if (par !== wrong.length - loops(wrong.length)) return `par ${par}, not its loops' ${wrong.length - loops(wrong.length)}`;
  const run = replaySwaps(start, repair.split(",").map((x) => x.split("-").map(Number) as [number, number]), par, solution);
  if (!run.solved || run.swaps !== par || repair.split(",").length !== par) return "the shortest repair";
  if (!swapwordOneArrangement(start, solution, lattice)) return "more than one arrangement of everyday words keeps the gold tiles";
  if (!swapwordHumanSolves(start, solution, lattice)) return "the marks alone don't work it out";
  return null;
}

if (import.meta.main) {
  const [mode, ...rest] = process.argv.slice(2);
  if (mode === "--part") {
    const [level, count, seed, out] = rest as [Level, string, string, string];
    const s = SWAPWORD_PLAY[level];
    const lattice = swapwordPlayLattice(level);
    const tiles = swGeometry(lattice).tiles;
    const rng = seededRng(Number(seed));
    const list: SwapwordEntry[] = [];
    let fills = 0;
    const t0 = performance.now();
    while (list.length < Number(count) && performance.now() - t0 < 80_000) {
      const solution = s.lattice ? fillLatticeWords(rng, lattice) : fillWords(rng);
      if (!solution) continue;
      fills++;
      for (let tries = 0; tries < 40; tries++) {
        const moved = s.moved[0] + rngBelow(rng, s.moved[1] - s.moved[0] + 1);
        const order = rngShuffle(rng, Array.from({ length: tiles }, (_, t) => t)).slice(0, moved);
        const lengths = Array.from({ length: loops(moved) }, (_, k) => 3 + (k < moved % 3 ? 1 : 0));
        const board = [...solution];
        let at = 0;
        for (const len of lengths) {
          const loop = order.slice(at, at + len);
          at += len;
          loop.forEach((t, i) => (board[loop[(i + 1) % len]!] = solution[t]!));
        }
        const start = board.join("");
        // The cheap tests first; the repair only for a board that passes them.
        const wrong = [...start].filter((ch, t) => ch !== solution[t]).length;
        if (wrong !== moved || minSwaps(start, solution) !== wrong - loops(wrong)) continue;
        const e: SwapwordEntry = [solution, start, encodeSwapword(witnessSwaps(start, solution))];
        if (boardFault(level, e) !== null) continue;
        list.push(e);
        break;
      }
    }
    writeFileSync(out!, JSON.stringify(list));
    console.log(`${level}: ${list.length} boards from ${fills} fills, ${Math.round((performance.now() - t0) / 1000)} s`);
  } else if (mode === "--join") {
    const banks: Record<string, SwapwordEntry[]> = { easy: [], normal: [], hard: [], expert: [] };
    for (const f of rest) {
      const bank = banks[/(easy|normal|hard|expert)/.exec(f.split("/").pop()!)![1]!]!;
      for (const e of JSON.parse(readFileSync(f, "utf8")) as SwapwordEntry[]) if (!bank.some((x) => x[0] === e[0])) bank.push(e);
    }
    const body = Object.entries(banks).map(([level, list]) => `  ${level}: [\n${list.slice(0, 300).map((e) => `    ${JSON.stringify(e)},`).join("\n")}\n  ],`).join("\n");
    writeFileSync(
      "src/lib/duel/wordPlay/swapwordBank.server.ts",
      `/**\n * Swapword swapwordRev 9's boards by level: generated by scripts/swapword-play-bank.ts, do not edit. Each is its solved\n * letters, its starting letters (tile order) and one shortest repair; the repair's length is the board's proven par.\n */\nimport type { Level } from "@/lib/levels/levels";\n\nexport type SwapwordBankEntry = [solution: string, start: string, repair: string];\n\nexport const SWAPWORD_PLAY_BANK: Readonly<Record<Level, readonly SwapwordBankEntry[]>> = {\n${body}\n};\n`,
    );
    console.log(Object.entries(banks).map(([k, v]) => `${k} ${v.length}`).join(", "));
  }
}
