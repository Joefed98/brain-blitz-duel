/**
 * Builds Nucleus wordsmithRev 8's rings (src/lib/duel/wordPlay/nucleusBank.server.ts, docs/gameplay/games/wordsmith.md):
 * the letters of an everyday word with one of them at the centre, and par, the fewest outer uses found to the target with
 * everyday words and no every-tile word. Kept only when ringFault finds nothing wrong, which includes players who each see
 * half of its everyday words, never the every-tile word, and whom the server grades 200.
 *
 *   bun scripts/nucleus-play-bank.ts --part <level> <count> <seed> <out.json>
 *   bun scripts/nucleus-play-bank.ts --join <out.json>…            (writes the bank file)
 */
import { readFileSync, writeFileSync } from "node:fs";

import { answerWords, commonWords } from "../src/lib/duel/dictionary.server";
import type { WordsmithPuzzleData } from "../src/lib/duel/types";
import { NUCLEUS_PLAY, NUCLEUS_PLAY_PAR_ROOM, nucleusPrice, runNucleus } from "../src/lib/duel/wordPlay/nucleus";
import { nucleusPuzzle, nucleusWords } from "../src/lib/duel/wordPlay/nucleus.server";
import { isPluralForm } from "../src/lib/duel/wordsmith.server";
import { rngBelow, rngShuffle, seededRng } from "../src/lib/duel/wordSeed.server";
import type { Level } from "../src/lib/levels/levels";
import { gradeAt } from "./word-play-lib";

export type NucleusEntry = [ring: string, usesPar: number];

const FAMILIAR = new Set([3, 4, 5, 6, 7].flatMap((n) => answerWords(n)));
const VOWELS = "AEIOU";
/** A skilled player's pace: seeing a word, then tapping each letter and Enter. */
export const NUCLEUS_PACE = { wordMs: 5_000, letterMs: 350 };

/** The ring's everyday answer words, never one that uses every tile. */
export const familiarIn = (letters: readonly string[], minLength: number): string[] => nucleusWords(letters, minLength).filter((w) => FAMILIAR.has(w) && w.length < letters.length);

/** The cheapest way found to the target from `words`: greedy by worth for each use, over a few shuffles, trimmed. */
export function cheapest(p: WordsmithPuzzleData, words: readonly string[], seed: number, tries = 24): string[] | null {
  const rng = seededRng(seed);
  let best: { words: string[]; uses: number } | null = null;
  for (let k = 0; k < tries; k++) {
    const noise = new Map(words.map((w) => [w, k === 0 ? 0 : rng() * 0.5]));
    const played: string[] = [];
    let run = runNucleus(p, played);
    while (!run.reached) {
      const left = p.target! - run.value;
      let pick: { word: string; rate: number } | null = null;
      for (const w of words) {
        if (played.includes(w)) continue;
        const price = nucleusPrice(p, run.state, w);
        if (price.uses === null) continue;
        // The last word only has to reach the target: worth past it is no use.
        const rate = Math.min(price.value, left) / Math.max(1, price.uses) + noise.get(w)!;
        if (!pick || rate > pick.rate) pick = { word: w, rate };
      }
      if (!pick) break;
      played.push(pick.word);
      run = runNucleus(p, played);
    }
    if (run.reached && (!best || run.uses < best.uses)) best = { words: played, uses: run.uses };
  }
  return best?.words ?? null;
}

/** The runs of players who each see half of the everyday words: grades and times. */
export function nucleusPlayers(p: WordsmithPuzzleData, level: Level, count: number, seed = 1): { score: number; ms: number; uses: number }[] {
  const all = familiarIn(p.letters, NUCLEUS_PLAY[level].minLength);
  return Array.from({ length: count }, (_, k) => {
    const seen = rngShuffle(seededRng(seed * 100 + k), [...all]).slice(0, Math.ceil(all.length / 2));
    const words = cheapest(p, seen, k + 1, 8);
    if (!words) return { score: 0, ms: 0, uses: 0 };
    const ms = words.reduce((sum, w) => sum + NUCLEUS_PACE.wordMs + NUCLEUS_PACE.letterMs * (w.length + 1), 0);
    return { score: gradeAt(p, words.join(","), ms, NUCLEUS_PLAY[level].timeLimitMs).score, ms, uses: runNucleus(p, words).uses };
  });
}

export function parOf(level: Level, ring: string, target = NUCLEUS_PLAY[level].target): number | null {
  const p = nucleusPuzzle(level, [ring, 0], target);
  const words = cheapest(p, familiarIn(p.letters, NUCLEUS_PLAY[level].minLength), 1);
  return words ? Math.round(runNucleus(p, words).uses * NUCLEUS_PLAY_PAR_ROOM) : null;
}

/** Players (of 6) who must reach 200. */
const PLAYERS = { of: 6, need: 4 };

/** What a ring gets wrong for its level, or null. */
export function ringFault(level: Level, [ring, usesPar]: NucleusEntry, target = NUCLEUS_PLAY[level].target): string | null {
  const s = NUCLEUS_PLAY[level];
  if (!s.sizes.includes(ring.length)) return "wrong size";
  const letters = [...ring];
  const outer = letters.filter((_, i) => i !== 4);
  if (s.vowels && new Set(letters.filter((l) => VOWELS.includes(l))).size < s.vowels) return "too few vowels";
  const words = familiarIn(letters, s.minLength);
  if (words.length < 14) return "too few everyday words";
  const wanted = (l: string) => words.filter((w) => [...w].filter((c) => c === l).length > (l === letters[4] ? 1 : 0)).length / words.length;
  const once = [...new Set(outer)].filter((l) => outer.filter((o) => o === l).length === 1);
  if (s.consonants && once.filter((l) => !VOWELS.includes(l) && wanted(l) >= s.share).length < s.consonants) return "no contested consonants";
  if (s.vowel && !once.some((l) => VOWELS.includes(l) && wanted(l) >= s.share)) return "no contested vowel";
  const p = nucleusPuzzle(level, [ring, usesPar], target);
  if (!p.source) return "no everyday every-tile word";
  // Free words never finish on their own, so every finish spends something.
  const free = nucleusWords(letters, s.minLength).filter((w) => w.length >= letters.length);
  if (free.reduce((sum, w) => sum + nucleusPrice(p, runNucleus(p, []).state, w).value, 0) >= target) return "free words reach the target";
  if (usesPar !== parOf(level, ring, target)) return "its par";
  const runs = nucleusPlayers(p, level, PLAYERS.of);
  if (runs.filter((r) => r.score === 200).length < PLAYERS.need) return "too few players reach 200";
  return null;
}

if (import.meta.main) {
  const [mode, ...rest] = process.argv.slice(2);
  if (mode === "--part") {
    const [level, count, seed, out] = rest as [Level, string, string, string];
    const s = NUCLEUS_PLAY[level];
    const rng = seededRng(Number(seed) * 7919);
    const sources = commonWords().filter((w) => s.sizes.includes(w.length) && !isPluralForm(w) && [...new Set(w)].every((l) => w.split(l).length <= 3)).map((w) => w.toUpperCase());
    const list: NucleusEntry[] = [];
    const used = new Set<string>();
    const faults: Record<string, number> = {};
    const t0 = performance.now();
    let n = 0;
    while (list.length < Number(count) && performance.now() - t0 < 60_000) {
      const source = sources[rngBelow(rng, sources.length)]!;
      if (used.has(source)) continue;
      used.add(source);
      n++;
      const tiles = rngShuffle(rng, [...source]);
      const centres = rngShuffle(rng, [...new Set(tiles)]).slice(0, 3);
      for (const c of centres) {
        const outer = [...tiles];
        outer.splice(outer.indexOf(c), 1);
        const ring = [...outer.slice(0, 4), c, ...outer.slice(4)].join("");
        // The cheap rules first; par last.
        let f = ringFault(level, [ring, -1]);
        if (f === "its par") {
          const par = parOf(level, ring);
          f = par === null ? "the target is out of reach" : ringFault(level, [ring, par]);
          if (f === null) list.push([ring, par!]);
        }
        if (f === null) break;
        faults[f] = (faults[f] ?? 0) + 1;
      }
    }
    writeFileSync(out!, JSON.stringify(list));
    console.log(`${level}: ${list.length} of ${n}, ${Math.round((performance.now() - t0) / 1000)} s, ${JSON.stringify(faults)}`);
  } else if (mode === "--join") {
    const banks: Record<string, NucleusEntry[]> = { easy: [], normal: [], hard: [], expert: [] };
    const key = (e: NucleusEntry) => [...e[0]].sort().join("");
    for (const f of rest) {
      const bank = banks[/(easy|normal|hard|expert)/.exec(f.split("/").pop()!)![1]!]!;
      for (const e of JSON.parse(readFileSync(f, "utf8")) as NucleusEntry[]) if (!bank.some((x) => key(x) === key(e))) bank.push(e);
    }
    for (const level of Object.keys(banks)) banks[level] = banks[level]!.slice(0, 210);
    const body = Object.entries(banks).map(([level, list]) => `  ${level}: [\n${list.map((e) => `    ${JSON.stringify(e)},`).join("\n")}\n  ],`).join("\n");
    writeFileSync(
      "src/lib/duel/wordPlay/nucleusBank.server.ts",
      `/**\n * Nucleus wordsmithRev 8's rings by level: generated by scripts/nucleus-play-bank.ts, do not edit. Each is its letters\n * (the fifth is the centre) and par for the outer letters used.\n */\nimport type { Level } from "@/lib/levels/levels";\n\nexport type NucleusBankEntry = [ring: string, usesPar: number];\n\nexport const NUCLEUS_PLAY_BANK: Readonly<Record<Level, readonly NucleusBankEntry[]>> = {\n${body}\n};\n`,
    );
    console.log(Object.entries(banks).map(([k, v]) => `${k} ${v.length}`).join(", "));
  }
}
