/**
 * Builds Strikeout strikeoutRev 10's bank (src/lib/duel/wordPlay/strikeoutBank.server.ts, docs/gameplay/games/strikeout.md):
 * five different everyday words of seven or eight letters with their starting letters, kept only when setFault finds
 * nothing missing: the level's openings and look-alikes, and a person who only reads the patterns (readStrikes) clears the
 * five within the level's strikes.
 *
 *   bun scripts/strikeout-play-bank.ts --part <level> <count> <seed> <out.json>
 *   bun scripts/strikeout-play-bank.ts --join <out.json>…            (writes the bank file)
 */
import { readFileSync, writeFileSync } from "node:fs";

import { strikeoutAnswerWords } from "../src/lib/duel/strikeout.server";
import { isVowel, replayStrikes, shareRows, STRIKEOUT_PLAY, STRIKEOUT_WORDS, type StrikeAction } from "../src/lib/duel/wordPlay/strikeout";
import { rngBelow, rngShuffle, seededRng } from "../src/lib/duel/wordSeed.server";
import type { Level } from "../src/lib/levels/levels";

export type StrikeoutEntry = [words: string, givens: string];

const ALPHA = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const lists = new Map<number, readonly string[]>();
export const answers = (n: number): readonly string[] => {
  if (!lists.has(n)) lists.set(n, strikeoutAnswerWords(n));
  return lists.get(n)!;
};

/** The everyday words of a word's length and first letter that differ from it in at most three letters. */
const families = new Map<string, number>();
export function familyOf(w: string): number {
  if (!families.has(w)) families.set(w, answers(w.length).filter((o) => o !== w && o[0] === w[0] && [...o].filter((c, i) => c !== w[i]).length <= 3).length);
  return families.get(w)!;
}

/** The everyday words a word could still be: its shown tiles, and none of the letters tried on it that did not show. */
export function candidates(row: string, tried: string): string[] {
  const seen = new Set([...row, ...tried]);
  return answers(row.length).filter((c) => {
    for (let i = 0; i < c.length; i++) if (row[i] === "_" ? seen.has(c[i]!) : c[i] !== row[i]) return false;
    return true;
  });
}

/** Letter → how many of the words hold it. */
function tally(list: readonly string[]): Map<string, number> {
  const n = new Map<string, number>();
  for (const c of list) for (const l of new Set(c)) n.set(l, (n.get(l) ?? 0) + 1);
  return n;
}

/**
 * A person reading the patterns, never the answers: shares the consonant most likely to show somewhere, then keeps taking
 * the likeliest letter of any word, and names a word once only one everyday word fits it.
 */
export function readStrikes(level: Level, words: readonly string[], givens: readonly string[]): { solved: boolean; strikes: number; actions: StrikeAction[] } {
  const s = STRIKEOUT_PLAY[level];
  const rules = { maxStrikes: s.strikes, maxVowels: s.vowels };
  const actions: StrikeAction[] = [];
  const rowsOf = (r: ReturnType<typeof replayStrikes>) => words.map((w, k) => [...w].map((ch, i) => (r.revealed[k]![i] ? ch : "_")).join(""));
  let r = replayStrikes(words, givens, actions, () => true, rules);
  let cand = rowsOf(r).map((row) => candidates(row, ""));
  const chance = (w: number, l: string) => cand[w]!.filter((c) => c.includes(l)).length / Math.max(1, cand[w]!.length);
  const share = ALPHA.filter((l) => !isVowel(l))
    .map((l) => ({ l, hits: shareRows(rowsOf(r), r.tried, l).reduce((sum, w) => sum + chance(w, l), 0) }))
    .sort((a, b) => b.hits - a.hits)[0]!;
  actions.push({ kind: "share", letter: share.l });
  for (let guard = 0; guard < 120; guard++) {
    r = replayStrikes(words, givens, actions, () => true, rules);
    if (r.done || r.over) break;
    const rows = rowsOf(r);
    cand = rows.map((row, w) => (r.solved[w] ? [] : cand[w]!.filter((c) => [...c].every((ch, i) => (row[i] === "_" ? !row.includes(ch) && !r.tried[w]!.includes(ch) : ch === row[i])))));
    let best: { p: number; action: StrikeAction } | null = null;
    for (let w = 0; w < words.length; w++) {
      if (r.solved[w]) continue;
      if (cand[w]!.length === 1) {
        best = { p: 2, action: { kind: "solve", word: w, guess: cand[w]![0]! } };
        break;
      }
      let any = false;
      for (const [l, n] of tally(cand[w]!)) {
        if (rows[w]!.includes(l) || n === cand[w]!.length || (isVowel(l) && r.vowelsUsed[w]! >= s.vowels)) continue;
        any = true;
        const p = n / cand[w]!.length;
        if (!best || p > best.p) best = { p, action: { kind: "guess", word: w, letter: l } };
      }
      // Every word left has the same letters: only naming one tells them apart.
      if (!any && (!best || best.p < 1 / cand[w]!.length)) best = { p: 1 / cand[w]!.length, action: { kind: "solve", word: w, guess: cand[w]!.find((c) => !actions.some((a) => a.kind === "solve" && a.guess === c)) ?? cand[w]![0]! } };
    }
    if (!best) break;
    actions.push(best.action);
  }
  return { solved: r.done, strikes: r.strikes, actions };
}

/** A clean line: each word's likeliest letters that are in it until only it fits, then Solve. No strike, vowels in the allowance. */
export function cleanLine(level: Level, words: readonly string[], givens: readonly string[]): StrikeAction[] {
  const s = STRIKEOUT_PLAY[level];
  const actions: StrikeAction[] = [];
  words.forEach((word, w) => {
    let row = givens[w]!;
    let vowels = 0;
    let cand = candidates(row, "");
    while (cand.length > 1) {
      const next = [...tally(cand)].filter(([l, n]) => word.includes(l) && !row.includes(l) && n < cand.length && (!isVowel(l) || vowels < s.vowels)).sort((a, b) => b[1] - a[1])[0];
      if (!next) break;
      if (isVowel(next[0])) vowels++;
      actions.push({ kind: "guess", word: w, letter: next[0] });
      row = [...word].map((ch, i) => (ch === next[0] ? ch : row[i])).join("");
      cand = candidates(row, "").filter((c) => c === word || cand.includes(c));
    }
    if (row.includes("_")) actions.push({ kind: "solve", word: w, guess: word });
  });
  return actions;
}

export function openingOf(word: string, extra: readonly string[], givens: number): string {
  const shown = new Set([word[0]!]);
  for (const l of extra) {
    if (shown.size >= givens || new Set([...word].filter((ch) => !shown.has(ch))).size <= 3) break;
    shown.add(l);
  }
  return [...word].map((ch) => (shown.has(ch) ? ch : "_")).join("");
}

/** What a set lacks for its level, or null. */
export function setFault(level: Level, [w, g]: StrikeoutEntry): string | null {
  const s = STRIKEOUT_PLAY[level];
  const words = w.split(" ");
  const givens = g.split(" ");
  if (words.length !== STRIKEOUT_WORDS || new Set(words).size !== STRIKEOUT_WORDS) return "five different words";
  for (const [k, word] of words.entries()) {
    const open = givens[k]!;
    if (!answers(word.length)?.includes(word)) return `${word} is not an everyday answer`;
    if (open.length !== word.length || [...open].some((ch, i) => ch !== "_" && ch !== word[i])) return `${word}: its opening ${open}`;
    const shown = new Set(open.replace(/_/g, ""));
    if (open[0] !== word[0] || [...word].some((ch, i) => shown.has(ch) && open[i] === "_")) return `${word}: the first letter and every copy of a given show`;
    const hidden = new Set([...word].filter((ch) => !shown.has(ch))).size;
    if (hidden < 3) return `${word}: only ${hidden} letters to find`;
    if (shown.size !== s.givens[word.length === 7 ? 0 : 1] && !(shown.size < s.givens[word.length === 7 ? 0 : 1] && hidden === 3)) return `${word}: ${shown.size} givens`;
    if (familyOf(word) < s.family) return `${word}: too few look-alikes`;
  }
  const openings = new Map<string, number>();
  words.forEach((x) => openings.set(`${x.length}${x[0]}`, (openings.get(`${x.length}${x[0]}`) ?? 0) + 1));
  if (Math.max(...openings.values()) < s.overlap) return "no two words open alike";
  if (s.overlap === 0 && Math.max(...openings.values()) > 1 && level !== "expert") return "two words open alike";
  if (s.common && !ALPHA.some((l) => !isVowel(l) && words.filter((x, k) => x.includes(l) && !givens[k]!.includes(l)).length >= s.common)) return "no consonant hides in enough words";
  if (!readStrikes(level, words, givens).solved) return "reading the patterns runs out of strikes";
  return null;
}

if (import.meta.main) {
  const [mode, ...rest] = process.argv.slice(2);
  if (mode === "--part") {
    const [level, count, seed, out] = rest as [Level, string, string, string];
    const rng = seededRng(Number(seed));
    const s = STRIKEOUT_PLAY[level];
    const list: StrikeoutEntry[] = [];
    let tried = 0;
    const t0 = performance.now();
    while (list.length < Number(count) && performance.now() - t0 < 60_000) {
      const words: string[] = [];
      while (words.length < STRIKEOUT_WORDS) {
        const pool = answers(rngBelow(rng, 2) ? 7 : 8);
        let pick = pool[rngBelow(rng, pool.length)]!;
        if (s.overlap && words.length === 1) {
          const same = answers(words[0]!.length).filter((x) => x[0] === words[0]![0] && x !== words[0]);
          pick = same[rngBelow(rng, same.length)] ?? pick;
        }
        if (!words.includes(pick) && familyOf(pick) >= s.family) words.push(pick);
      }
      const mixed = rngShuffle(rng, words);
      const givens = mixed.map((w) => openingOf(w, rngShuffle(rng, [...new Set(w.slice(1))].filter((ch) => !isVowel(ch))), s.givens[w.length === 7 ? 0 : 1]));
      tried++;
      const e: StrikeoutEntry = [mixed.join(" "), givens.join(" ")];
      if (setFault(level, e) === null) list.push(e);
    }
    writeFileSync(out!, JSON.stringify(list));
    console.log(`${level}: ${list.length} of ${tried} sets, ${Math.round((performance.now() - t0) / 1000)} s`);
  } else if (mode === "--join") {
    const banks: Record<string, StrikeoutEntry[]> = { easy: [], normal: [], hard: [], expert: [] };
    for (const f of rest) banks[/(easy|normal|hard|expert)/.exec(f.split("/").pop()!)![1]!]!.push(...(JSON.parse(readFileSync(f, "utf8")) as StrikeoutEntry[]));
    const body = Object.entries(banks).map(([level, list]) => `  ${level}: [\n${list.map((e) => `    ${JSON.stringify(e)},`).join("\n")}\n  ],`).join("\n");
    writeFileSync(
      "src/lib/duel/wordPlay/strikeoutBank.server.ts",
      `/**\n * Strikeout strikeoutRev 10's sets by level: generated by scripts/strikeout-play-bank.ts, do not edit. Each is its five words\n * and their openings.\n */\nimport type { Level } from "@/lib/levels/levels";\n\nexport type StrikeoutBankEntry = [words: string, givens: string];\n\nexport const STRIKEOUT_PLAY_BANK: Readonly<Record<Level, readonly StrikeoutBankEntry[]>> = {\n${body}\n};\n`,
    );
    console.log(Object.entries(banks).map(([k, v]) => `${k} ${v.length}`).join(", "));
  }
}
