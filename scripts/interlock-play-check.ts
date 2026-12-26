/**
 * interlock-play-check: Interlock tileGridRev 6 (docs/gameplay/games/tilegrid.md, src/lib/duel/wordPlay/interlock.ts).
 *
 *  1. Every board of every level holds its rules (scripts/interlock-play-bank.ts boardFault): everyday words, the level's
 *     required crossings, linked; built at a skilled pace it grades 200.
 *  2. Other constructions finish too: a one-cross board turned on its side, and crosswords a search finds for Normal boards
 *     that are not the generator's.
 *  3. The crossings: a word one way only, or another letter where Hard names one, does not fill a cross.
 *  4. The score: 5 off a Done that really failed, free moves, no long-word points; unfinished, the best connected group of
 *     real words at 80 % tiles and 20 % crossings, nothing for a tile in a run that is no word.
 *  5. The deal and what the phone is told.
 */
import { answerWords, isWord } from "../src/lib/duel/dictionary.server";
import { mergePuzzle, splitPuzzle } from "../src/lib/duel/secrets";
import { encodeTileGrid, tileGridRuns, tileGridSize } from "../src/lib/duel/tileGrid";
import type { TileGridPuzzleData } from "../src/lib/duel/types";
import { encodeInterlock, INTERLOCK_PLAY, INTERLOCK_PLAY_INSTRUCTIONS, judgeInterlock } from "../src/lib/duel/wordPlay/interlock";
import { checkInterlockWord, interlockPuzzle } from "../src/lib/duel/wordPlay/interlock.server";
import { INTERLOCK_PLAY_BANK } from "../src/lib/duel/wordPlay/interlockBank.server";
import { boardFault, flipped } from "./interlock-play-bank";
import { checker, gradeAt, playDeal, PLAY_LEVELS } from "./word-play-lib";

const { ok, done } = checker("interlock-play-check");
/** A skilled pace: finding each word, then each tile down. */
const PACE = { wordMs: 3_000, tileMs: 1_400 };
const text = (p: TileGridPuzzleData, cells: readonly string[]) => encodeTileGrid([...cells], tileGridSize(p));

/** Crosswords of three everyday words for a Normal board, searched from its tray and crosses alone. */
function otherGrids(p: TileGridPuzzleData, want: number): string[][] {
  const size = tileGridSize(p);
  const out: string[][] = [];
  const pool = new Map<string, number>();
  for (const l of p.tray) pool.set(l, (pool.get(l) ?? 0) + 1);
  const fits = (w: string) => [...new Set(w)].every((l) => [...w].filter((c) => c === l).length <= (pool.get(l) ?? 0));
  const words = [4, 5, 6, 7].flatMap((n) => answerWords(n)).filter(fits);
  const byLength = new Map<number, string[]>();
  for (const w of words) byLength.set(w.length, [...(byLength.get(w.length) ?? []), w]);
  const [a, b] = p.crossings!.map((c) => c.cell) as [number, number];
  const across = Math.floor(a / size) === Math.floor(b / size);
  const step = across ? 1 : size;
  const line = (c: number) => (across ? c % size : Math.floor(c / size));
  const side = (c: number) => (across ? Math.floor(c / size) : c % size);
  // The word through both crosses, then one through each the other way.
  for (const w of words) {
    for (let at = 0; at + w.length <= size && out.length < want; at++) {
      if (at > Math.min(line(a), line(b)) || at + w.length - 1 < Math.max(line(a), line(b))) continue;
      const start = a - (line(a) - at) * step;
      const la = w[line(a) - at]!;
      const lb = w[line(b) - at]!;
      for (const x of words) {
        if (x === w || !x.includes(la)) continue;
        for (const y of byLength.get(17 - w.length - x.length) ?? []) {
          if (y === w || y === x || !y.includes(lb)) continue;
          const i = side(a) - x.indexOf(la);
          const j = side(b) - y.indexOf(lb);
          if (i < 0 || j < 0 || i + x.length > size || j + y.length > size) continue;
          if ([...w, ...x.replace(la, ""), ...y.replace(lb, "")].sort().join("") !== [...p.tray].sort().join("")) continue;
          const cells = Array.from({ length: size * size }, () => "");
          const cross = across ? size : 1;
          [...w].forEach((ch, k) => (cells[start + k * step] = ch));
          [...x].forEach((ch, k) => (cells[a + (i + k - side(a)) * cross] = ch));
          [...y].forEach((ch, k) => (cells[b + (j + k - side(b)) * cross] = ch));
          if (text(p, cells) !== text(p, p.solution!) && judgeInterlock(p, cells, isWord).finished) out.push(cells);
          if (out.length >= want) return out;
        }
      }
    }
  }
  return out;
}

for (const level of PLAY_LEVELS) {
  const s = INTERLOCK_PLAY[level];
  const L = s.timeLimitMs;
  const bank = INTERLOCK_PLAY_BANK[level];
  ok(bank.length >= 200 && new Set(bank.map((e) => e[0])).size === bank.length, `${level}: ${bank.length} different boards`);
  const ms = PACE.wordMs * s.lengths.length + PACE.tileMs * s.tiles;
  bank.forEach((e, i) => {
    const tag = `${level} board ${i}`;
    const fault = boardFault(level, e);
    ok(fault === null, `${tag}: ${fault}`);
    const p = interlockPuzzle(level, e, () => 0);
    const g = gradeAt(p, text(p, p.solution!), ms, L);
    ok(g.isCorrect && g.score === 200, `${tag}: built in ${ms / 1000} s grades ${g.score}`);
    if (s.crossings === 1) {
      const turned = gradeAt(p, text(p, flipped(p.solution!, s.size)), ms, L);
      ok(turned.isCorrect && turned.score === 200, `${tag}: turned on its side grades ${turned.score}`);
    }
  });

  /* 3 and 4, on the level's first boards. */
  for (const e of bank.slice(0, 8)) {
    const p = interlockPuzzle(level, e, () => 0);
    const sol = p.solution!;
    const grid = text(p, sol);
    const size = s.size;
    const at = (answer: string, used = 0) => gradeAt(p, answer, used, L);
    // A full board with a tile moved out of place: a Done that fails.
    const far = sol.findIndex((l, i) => !l && [i - size, i + size, i % size ? i - 1 : -1, i % size < size - 1 ? i + 1 : -1].every((c) => !sol[c]));
    const runs = tileGridRuns(sol, size);
    const end = runs[0]!.cells[runs[0]!.cells.length - 1]!;
    const broken = [...sol];
    const hole = far < 0 ? sol.findIndex((l) => !l) : far;
    broken[hole] = broken[end]!;
    broken[end] = "";
    const bad = text(p, broken);
    for (const [n, want] of [[0, 200], [1, 195], [2, 190], [4, 180], [6, 180]] as const) ok(at(encodeInterlock(grid, Array.from({ length: n }, () => bad))).score === want, `${level}: ${n} failed Dones: ${want}`);
    ok(at(`${grid}|${grid}|${text(p, sol.map((l, i) => (i === end ? "" : l)))}`).score === 200, `${level}: a Done that was right, or a board not full, is no miss`);
    ok(at(grid, L).score === 170 && at(grid, (s.fullByMs + L) / 2).score === 185, `${level}: speed falls evenly to 0`);
    ok(at(text(p, sol.map(() => ""))).score === 0 && at(grid.replace(/[A-Z]/, "Q").replace(/[A-Z]/, "Q")).score === 0, `${level}: an empty board, or letters not in the tray, earn nothing`);
    // Each word on its own: its tiles, and no crossing (one needs a word both ways).
    for (const r of runs) {
      const alone = sol.map((l, i) => (r.cells.includes(i) ? l : ""));
      const v = judgeInterlock(p, alone, isWord);
      ok(v.filled === 0 && at(text(p, alone)).score === Math.round((130 * 0.8 * r.cells.length) / s.tiles), `${level}: ${r.word} alone earns its tiles and fills no cross`);
    }
    if (s.letter) {
      const other = { ...p, crossings: [{ cell: p.crossings![0]!.cell, letter: sol[p.crossings![0]!.cell] === "Z" ? "A" : "Z" }] };
      ok(!judgeInterlock(other, sol, isWord).finished && judgeInterlock(p, sol, isWord).finished, `${level}: the cross needs its own letter`);
    } else ok(p.crossings!.every((c) => c.letter === undefined), `${level}: no letter named`);
    const shifted = { ...p, crossings: [...p.crossings!.slice(1), { cell: hole }] };
    ok(!judgeInterlock(shifted, sol, isWord).finished, `${level}: a cross off the crossword is not filled`);
  }

  for (const seed of [1, 22, 333, 4444]) {
    const d = playDeal("tilegrid", level, seed);
    ok(d.tileGridRev === 6 && JSON.stringify(d) === JSON.stringify(playDeal("tilegrid", level, seed)), `${level} seed ${seed}: tileGridRev 6, the same for everyone`);
    const { pub, priv } = splitPuzzle(d);
    const open = pub as TileGridPuzzleData;
    ok(!open.solution && open.crossings?.length === s.crossings && Bun.deepEquals(mergePuzzle(pub, priv as Record<string, unknown>), d), `${level} seed ${seed}: the solution stays on the server, the crosses are shown`);
    ok(d.tray.join("") !== d.solution!.filter(Boolean).join(""), `${level} seed ${seed}: the tray is shuffled`);
  }
}

/* 2. Normal boards built another way. */
let different = 0;
const boards = INTERLOCK_PLAY_BANK.normal.slice(0, 40).map((e) => interlockPuzzle("normal", e, () => 0));
for (const p of boards) {
  const found = otherGrids(p, 3);
  if (found.length) different++;
  for (const g of found) ok(gradeAt(p, text(p, g), 0, 100_000).score === 200, `another construction grades 200: ${tileGridRuns(g).map((r) => r.word).join()}`);
}
ok(different >= 5, `${different} of ${boards.length} Normal boards searched have another everyday construction`);
console.log(`normal: ${different} of ${boards.length} boards searched have another construction`);

/* The page's example: an A shared by CAT and MAP counts, one sitting only in CAT does not. Then a tile in a bad run. */
{
  const base = interlockPuzzle("easy", INTERLOCK_PLAY_BANK.easy[0]!, () => 0);
  const p: TileGridPuzzleData = { ...base, tray: [..."CATMP"], tiles: 5, crossings: [{ cell: 7 }] };
  const put = (o: Record<number, string>) => Array.from({ length: 36 }, (_, i) => o[i] ?? "");
  const v = judgeInterlock(p, put({ 6: "C", 7: "A", 8: "T", 1: "M", 13: "P" }), isWord);
  ok(v.finished && v.filled === 1 && v.share === 1, "CAT and MAP share the A: a finish");
  const one = judgeInterlock(p, put({ 6: "C", 7: "A", 8: "T" }), isWord);
  ok(one.filled === 0 && Math.abs(one.share - 0.8 * 0.6) < 1e-9, "the A only in CAT fills nothing");
  const spoiled = judgeInterlock(p, put({ 6: "C", 7: "A", 8: "T", 13: "P" }), isWord);
  ok(spoiled.group.length === 2 && !spoiled.group.includes(7) && !spoiled.group.includes(13) && !spoiled.finished, "a tile in a run that is no word earns nothing; the rest of its real word still does");
}
const eight = playDeal("tilegrid", "hard", 1);
ok(checkInterlockWord(eight, "absolute").valid && !checkInterlockWord(eight, "at").valid && !checkInterlockWord({ ...eight, size: 7 }, "absolute").valid, "an eight-letter word counts on an 8 by 8 board");
ok(!/long|big word/i.test(JSON.stringify(INTERLOCK_PLAY_INSTRUCTIONS)), "no long-word points in the help");
done();
