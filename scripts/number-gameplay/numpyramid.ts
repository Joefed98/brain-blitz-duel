/** Integer Pyramid depthRev 4 (src/lib/duel/pyramidPairs.ts, pyramidPairs.server.ts). */
import { npCells, npIndex } from "../../src/lib/duel/numberPyramid";
import {
  npPairBoard,
  npPairFits,
  npPairFlags,
  npPairValues,
  PYRAMID_PAIR_LEVELS,
  pyramidPairsRight,
  pyramidPairsSolution,
  replayPyramidPairs,
  type NpPairBoard,
  type PyramidPairsPuzzle,
  type Side,
} from "../../src/lib/duel/pyramidPairs";
import { npPairLinkSides, npPairPerson } from "../../src/lib/duel/pyramidPairs.server";
import { evaluateChallenge, PRACTICE_CHALLENGES } from "../../src/lib/duel/practiceChallenges";
import { puzzleTimeLimitMs } from "../../src/lib/duel/registry";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import type { PuzzleData } from "../../src/lib/duel/types";
import { deal, eq, FULL, gradePlay, LEVELS, ok, partsAdd, type Draft } from "./lib";

const paced = (events: readonly string[], endMs: number): Draft[] => events.map((_, i) => ({ answer: events.slice(0, i + 1).join(","), atMs: Math.round(((i + 1) * endMs) / events.length) }));

/** One true filling of a pyramid: its values, and the stones it takes (a linked brick's apart). */
export interface Fill {
  values: number[];
  own: Map<number, number>;
}

/**
 * Every true filling of one pyramid, by trying every bottom row left to right (nothing shared with the deal's solver).
 * An empty brick takes a stone of its own tray, a linked one a stone of its source tray.
 */
export function fillings(board: NpPairBoard, side: Side): Fill[] {
  const rows = board.rows[side];
  const linked = new Set(board.links.map((l) => (side ? l.b : l.a)));
  const trayOf = (cell: number) => board.owner(board.slot(side, cell)) ?? 0;
  const left = [0, 1].map((t) => {
    const m = new Map<number, number>();
    for (const s of board.stones) if ((s.side ?? 0) === t) m.set(s.value, (m.get(s.value) ?? 0) + 1);
    return m;
  });
  const v: number[] = new Array(npCells(rows)).fill(0);
  const out: Fill[] = [];
  const take = (cell: number, value: number): boolean => {
    const g = board.givens[side][cell];
    if (g != null) return g === value;
    const tray = left[trayOf(cell)]!;
    if (!(tray.get(value) ?? 0)) return false;
    tray.set(value, tray.get(value)! - 1);
    return true;
  };
  const give = (cell: number) => {
    if (board.givens[side][cell] != null) return;
    const tray = left[trayOf(cell)]!;
    tray.set(v[cell]!, tray.get(v[cell]!)! + 1);
  };
  const walk = (k: number) => {
    if (k === rows) {
      const own = new Map<number, number>();
      board.givens[side].forEach((g, cell) => { if (g == null && !linked.has(cell)) own.set(v[cell]!, (own.get(v[cell]!) ?? 0) + 1); });
      out.push({ values: [...v], own });
      return;
    }
    const base = npIndex(rows - 1, k);
    const options = board.givens[side][base] != null ? [board.givens[side][base]!] : [...left[trayOf(base)]!.keys()];
    for (const value of options) {
      const set: number[] = [];
      let fine = take(base, value);
      if (fine) {
        v[base] = value;
        set.push(base);
        for (let r = rows - 2, c = k - 1; c >= 0 && fine; r--, c--) {
          const cell = npIndex(r, c);
          const sum = v[npIndex(r + 1, c)]! + v[npIndex(r + 1, c + 1)]!;
          fine = take(cell, sum);
          if (fine) {
            v[cell] = sum;
            set.push(cell);
          }
        }
        if (fine) walk(k + 1);
      }
      for (const cell of set) give(cell);
    }
  };
  walk(0);
  return out;
}

/** The pair's joint answers: two fillings that agree on every link and don't want the same stone twice. */
export function joint(board: NpPairBoard, a: readonly Fill[], b: readonly Fill[]): number {
  let n = 0;
  for (const x of a)
    for (const y of b) {
      if (!board.links.every((l) => x.values[l.a] === y.values[l.b])) continue;
      const need = [new Map<number, number>(), new Map<number, number>()];
      const want = (tray: number, value: number, k: number) => need[tray]!.set(value, (need[tray]!.get(value) ?? 0) + k);
      const common = board.stones[0]!.side === null;
      for (const [value, k] of x.own) want(0, value, k);
      for (const [value, k] of y.own) want(common ? 0 : 1, value, k);
      for (const l of board.links) want(common ? 0 : l.from, x.values[l.a]!, 1);
      if (need.every((m, t) => [...m].every(([value, k]) => board.stones.filter((s) => (s.side ?? 0) === t && s.value === value).length >= k))) n++;
    }
  return n;
}

const solidBase = PRACTICE_CHALLENGES.find((c) => c.id === "numpyramid.solid-base")!;

export function numpyramidSection(): void {
  for (const level of LEVELS) {
    const spec = PYRAMID_PAIR_LEVELS[level];
    const seeds = FULL ? 200 : 24;
    let reach = 0;
    let repeated = 0;
    let bothWide = 0;
    for (let n = 0; n < seeds; n++) {
      const p = deal<PyramidPairsPuzzle>("numpyramid", level, n);
      const q = p as unknown as PuzzleData;
      const at = `Integer Pyramid ${level} ${n}`;
      eq([p.depthRev, p.pairs.length, p.pyramids.map((b) => b.rows), puzzleTimeLimitMs(q), p.speedFullByS], [4, 2, [...spec.rows, ...spec.rows], spec.clockS * 1000, spec.fullByS], `${at}: stamp, pairs, rows, clocks`);
      const { pub } = splitPuzzle(q) as unknown as { pub: PyramidPairsPuzzle };
      ok(pub.solutions === undefined && pub.pairs.every((x) => Object.keys(x).every((k) => k === "links" || k === "common")), `${at}: the phone never gets the solutions`);
      let stones = 0;
      p.pairs.forEach((pair, i) => {
        const board = npPairBoard(p, i);
        const where = `${at} pair ${i + 1}`;
        const [a, b] = [p.solutions![i * 2]!, p.solutions![i * 2 + 1]!];
        stones += board.empty.length;
        ok(pair.links.length === spec.links && (pair.common === true) === (spec.common === true) && pair.links.every((l) => a[l.a] === b[l.b] && board.givens[0][l.a] == null && board.givens[1][l.b] == null && board.slot(0, l.a) === board.slot(1, l.b)), `${where}: its links are one empty brick, the same number in both`);
        eq([board.empty.length, board.stones.length], [spec.empty[0] + spec.empty[1] + spec.links, spec.empty[0] + spec.empty[1] + spec.links + spec.decoys[0] + spec.decoys[1]], `${where}: bricks to fill, a linked one once, and decoys`);
        if (new Set(board.stones.map((s) => `${s.side}:${s.value}`)).size < board.stones.length) repeated++;
        const fills = [fillings(board, 0), fillings(board, 1)] as const;
        eq(joint(board, fills[0], fills[1]), 1, `${where}: one joint answer`);
        ok(level === "easy" || fills.some((f) => f.length > 1), `${where}: a pyramid alone has more than one true filling (${fills[0].length} and ${fills[1].length})`);
        if (fills.every((f) => f.length > 1)) bothWide++;
        const person = npPairPerson(board);
        ok(person.solved, `${where}: a person finishes it without a guess`);
        const sides = npPairLinkSides(board, person);
        if (level === "easy") ok(npPairPerson(board, 0).solved && !npPairPerson(board, 1).solved, `${where}: A settles the link, B needs it`);
        if (spec.links === 2) eq([...new Set(sides)].length, 2, `${where}: each pyramid settles a link the other needs`);
      });
      const events = [0, 1].flatMap((i) => pyramidPairsSolution(p, i));
      const done = replayPyramidPairs(p, events.join(","));
      eq([done.passed, done.failed, pyramidPairsRight(p, done)], [2, [0, 0], { right: stones, total: stones }], `${at}: the solution passes both Checks`);
      const best = gradePlay(q, paced(events, spec.fullByS * 1000));
      if (best.score === 200) reach++;
      ok((spec.fullByS * 1000) / events.length >= 2000, `${at}: ${Math.round((spec.fullByS * 1000) / events.length)} ms an action is a human pace`);
      if (n >= 8) continue;
      if (level === "normal") ok(evaluateChallenge(solidBase, { score: best.score, isCorrect: true, reactionAvgMs: null, extra: best.extra } as never).met, `${at}: no failed Check meets Solid base`);

      // A failed Check costs 5 once, however many sums it breaks; pressing it again without a change costs nothing.
      const board = npPairBoard(p, 0);
      const first = pyramidPairsSolution(p, 0);
      const value = (e: string) => board.stones[Number(e.split(":")[0])]!.value;
      const slot = (e: string) => Number(e.split(":")[1]);
      const swaps = first.slice(0, -1).flatMap((x, i) => first.slice(i + 1, -1).flatMap((y) => (value(x) !== value(y) && npPairFits(board, Number(x.split(":")[0]), slot(y)) && npPairFits(board, Number(y.split(":")[0]), slot(x)) ? [[x, y] as const] : [])));
      const swap = swaps[0]!;
      const slip = `${swap[0].split(":")[0]}:${slot(swap[1])}`;
      const mend = swap[0];
      const oops = [...first.slice(0, -1), slip];
      const bad = replayPyramidPairs(p, [...oops, "c", "c", "c"].join(","));
      eq([bad.passed, bad.failed], [0, [1, 0]], `${at}: a wrong pair fails its Check once, unchanged Checks don't count again`);
      ok(([0, 1] as const).some((s) => npPairFlags(board, bad.stones[0]!, bad.checked[0]!, s).length > 0), `${at}: the failed Check marks broken sums`);
      eq(([0, 1] as const).flatMap((s) => npPairFlags(board, replayPyramidPairs(p, oops.join(",")).stones[0]!, null, s)), [], `${at}: nothing is marked before a Check`);
      const mended = replayPyramidPairs(p, [...oops, "c", mend].join(","));
      eq(([0, 1] as const).flatMap((s) => npPairFlags(board, mended.stones[0]!, mended.checked[0]!, s)), [], `${at}: a mark goes when its stones move`);
      const once = gradePlay(q, paced([...oops, "c", mend, "c", ...pyramidPairsSolution(p, 1)], spec.fullByS * 1000));
      ok(once.score === 195 && partsAdd(once), `${at}: one failed Check takes 5 (${once.score})`);
      const free = gradePlay(q, paced([...oops, mend, "u", "u", "c", ...pyramidPairsSolution(p, 1)], spec.fullByS * 1000));
      eq(free.score, 200, `${at}: moving stones about and undoing it is free`);
      // Five different wrong pairs, turn about (the numbers the last Check turned down can't be checked again).
      const other = swaps.find((s) => s[0] !== swap[0] && s[0] !== swap[1] && s[1] !== swap[0] && s[1] !== swap[1]) ?? swaps[1]!;
      const turns = [swap, other].map((s) => ({ slip: `${s[0].split(":")[0]}:${slot(s[1])}`, mend: s[0] }));
      const five = gradePlay(q, paced([...first.slice(0, -1), ...Array.from({ length: 5 }, (_, k) => [turns[k % 2]!.slip, "c", turns[k % 2]!.mend]).flat(), "c", ...pyramidPairsSolution(p, 1)], spec.fullByS * 1000));
      eq(five.score, 180, `${at}: five failed Checks take the whole 20 and no more`);

      // A linked stone: one tray, spent once, shown in both, cleared once from either.
      for (const l of board.links) {
        const s = board.slot(0, l.a);
        const e = first.find((x) => slot(x) === s && x !== "c")!;
        const one = replayPyramidPairs(p, e).stones[0]!;
        eq([npPairValues(board, one, 0)[l.a], npPairValues(board, one, 1)[l.b], Object.keys(one).length], [value(e), value(e), 1], `${at}: a linked stone stands in both, spent once`);
        eq(npPairValues(board, replayPyramidPairs(p, `${e},${e.split(":")[0]}`).stones[0]!, 1)[l.b], null, `${at}: clearing it clears both`);
        if (!spec.common) {
          const stray = board.stones.findIndex((x) => x.side !== l.from);
          eq(replayPyramidPairs(p, `${stray}:${s}`).stones[0], {}, `${at}: only its source tray fills it`);
        }
        // Unfinished: it counts once.
        eq(gradePlay(q, [{ answer: e, atMs: 5000 }], false).score, Math.round(130 / stones), `${at}: a linked stone counts once unfinished`);
      }
      const wrongSlip = gradePlay(q, [{ answer: oops.join(","), atMs: 5000 }], false);
      const rightNow = pyramidPairsRight(p, replayPyramidPairs(p, oops.join(","))).right;
      eq(wrongSlip.score, Math.round((130 * rightNow) / stones), `${at}: only right stones count unfinished`);
      eq(gradePlay(q, [{ answer: "", atMs: 0 }], false).score, 0, `${at}: an untouched round`);
      ok(gradePlay(q, paced(events.slice(0, -1), 1000), false).score <= 130, `${at}: both pairs filled but the last not checked stays under the cap`);
      eq(replayPyramidPairs(p, "c,99:0,0:99,x,u,-1").passed, 0, `${at}: a forged log changes nothing`);
    }
    ok(reach === seeds, `Integer Pyramid ${level}: 200 on every deal (${reach} of ${seeds})`);
    ok(repeated > 0, `Integer Pyramid ${level}: some trays repeat a number (${repeated})`);
    console.log(`  numpyramid ${level}: 200 on ${reach}/${seeds}, ${repeated} pairs with a repeated stone, both pyramids open alone on ${bothWide} of ${seeds * 2} pairs`);
  }
}
