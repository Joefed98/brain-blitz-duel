/**
 * Builds Word Thief thiefRev 2's letter feeds (src/lib/duel/wordPlay/thiefBank.server.ts, docs/gameplay/games/wordthief.md):
 * drawn as thiefRev 1 draws them (drawThiefFeed), kept only when feedFault finds nothing wrong: the oracle and at least
 * half of the ordinary players (each knowing half of the everyday words, 4 s a move) are graded 200 by the server.
 *
 *   bun scripts/thief-play-bank.ts --part <level> <count> <seed> <out.json>
 *   bun scripts/thief-play-bank.ts --join <out.json>…            (writes the bank file)
 */
import { readFileSync, writeFileSync } from "node:fs";

import { encodeThiefLog, thiefArrivalMs, thiefPool, thiefPoints, type ThiefMove, type WordThiefPuzzleData } from "../src/lib/duel/wordThief";
import { drawThiefFeed, thiefDealProof, thiefMovesFrom, thiefWords } from "../src/lib/duel/wordThief.server";
import { THIEF_PLAY } from "../src/lib/duel/wordPlay/thief";
import { scoreThiefPlay, thiefPuzzle } from "../src/lib/duel/wordPlay/thief.server";
import { saltSeed, seededRng } from "../src/lib/duel/seededRng";
import type { Level } from "../src/lib/levels/levels";

/** An ordinary player: the share of the everyday words they know, and their time for a move. */
export const THIEF_PLAYER = { known: 0.5, moveMs: 4_000 };

const vocabs = new Map<string, ReturnType<typeof thiefWords>>();
function vocabOf(k: number, known: number) {
  const key = `${k}:${known}`;
  if (!vocabs.has(key)) {
    const rng = seededRng(saltSeed(k + 1, "thief-player"));
    vocabs.set(key, thiefWords().filter(() => rng.next() < known));
  }
  return vocabs.get(key)!;
}

/** Player `k`'s run: the best move they know as soon as the letters allow, until the extra points are full. */
export function thiefPlayer(p: WordThiefPuzzleData, k: number, grows = true, who = THIEF_PLAYER): ThiefMove[] {
  const vocab = vocabOf(k, who.known);
  const moves: ThiefMove[] = [];
  const bank: string[] = [];
  const made = new Set<string>();
  let t = 0;
  for (let i = 0; i < p.letters.length; i++) {
    t = Math.max(t, thiefArrivalMs(p, i));
    for (;;) {
      if (t + who.moveMs > p.timeLimitMs || bank.reduce((s, w) => s + thiefPoints(w), 0) >= p.goal + p.bonusSpan) break;
      const best = thiefMovesFrom(p, bank, thiefPool(p, bank, t), vocab, grows).find((c) => c.gain > 0 && !made.has(c.word));
      if (!best) break;
      t += who.moveMs;
      moves.push({ slot: best.slot, word: best.word, ms: t });
      made.add(best.word);
      if (best.slot === null) bank.push(best.word);
      else bank[best.slot] = best.word;
      if (i + 1 < p.letters.length && t >= thiefArrivalMs(p, i + 1)) break;
    }
  }
  return moves;
}

export const thiefScore = (p: WordThiefPuzzleData, moves: readonly ThiefMove[]): number => scoreThiefPlay(p, encodeThiefLog(moves), p.timeLimitMs).s.score;

const PLAYERS = { of: 6, need: 3 };

/** What a feed gets wrong for its level, or null (`oracle` false leaves out the slow proof that every word known also makes 200). */
export function feedFault(level: Level, letters: string, oracle = true): string | null {
  const s = THIEF_PLAY[level];
  if (letters.length !== s.letters) return "wrong length";
  for (const l of "JQXZ") if (letters.includes(l) && !s.rare.includes(l)) return `rare letter ${l}`;
  if (/Q(?!U)/.test(letters)) return "Q without U";
  const p = thiefPuzzle(level, letters);
  if (thiefArrivalMs(p, letters.length - 1) >= s.timeLimitMs) return "letters after the buzzer";
  let good = 0;
  for (let k = 0; k < PLAYERS.of; k++) if (thiefScore(p, thiefPlayer(p, k)) === 200) good++;
  if (good < PLAYERS.need) return "too few players reach 200";
  if (oracle && thiefScore(p, thiefDealProof(p).moves) !== 200) return "the oracle falls short";
  return null;
}

if (import.meta.main) {
  const [mode, ...rest] = process.argv.slice(2);
  if (mode === "--part") {
    const [level, count, seed, out] = rest as [Level, string, string, string];
    const s = THIEF_PLAY[level];
    const rng = seededRng(saltSeed(Number(seed), `thief-bank-${level}`));
    const list: string[] = [];
    const faults: Record<string, number> = {};
    const t0 = performance.now();
    let n = 0;
    while (list.length < Number(count) && performance.now() - t0 < 80_000) {
      n++;
      const letters = drawThiefFeed(rng, { ...s, name: level, freeRejects: 0, fullBySpareMs: 0 });
      const f = feedFault(level, letters);
      if (f) faults[f] = (faults[f] ?? 0) + 1;
      else list.push(letters);
    }
    writeFileSync(out!, JSON.stringify(list));
    console.log(`${level}: ${list.length} of ${n}, ${Math.round((performance.now() - t0) / 1000)} s, ${JSON.stringify(faults)}`);
  } else if (mode === "--join") {
    const banks: Record<string, string[]> = { easy: [], normal: [], hard: [], expert: [] };
    for (const f of rest) {
      const level = /(easy|normal|hard|expert)/.exec(f.split("/").pop()!)![1]!;
      banks[level] = [...new Set([...banks[level]!, ...(JSON.parse(readFileSync(f, "utf8")) as string[])])].slice(0, 200);
    }
    const body = Object.entries(banks).map(([level, list]) => `  ${level}: [\n${list.map((e) => `    ${JSON.stringify(e)},`).join("\n")}\n  ],`).join("\n");
    writeFileSync(
      "src/lib/duel/wordPlay/thiefBank.server.ts",
      `/** Word Thief thiefRev 2's letter feeds by level, in order of arrival: generated by scripts/thief-play-bank.ts, do not edit. */\nimport type { Level } from "@/lib/levels/levels";\n\nexport const THIEF_PLAY_BANK: Readonly<Record<Level, readonly string[]>> = {\n${body}\n};\n`,
    );
    console.log(Object.entries(banks).map(([k, v]) => `${k} ${v.length}`).join(", "));
  }
}
