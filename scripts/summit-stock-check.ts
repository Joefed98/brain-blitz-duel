/** bun scripts/summit-stock-check.ts — revision 7 bank, replay and visible play. */
import assert from "node:assert/strict";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { setDealPin } from "../src/lib/duel/dealEra";
import prior from "./fixtures/summit-before-stock-v7.json";
import {
  TP_CHECKPOINT_INTERVAL,
  TP_INPUT_TAP,
  TP_STOCK_PILE,
  tpCheckpoint,
  tpFree,
  tpV4Deals,
  tripeaksGameAt,
  tripeaksStdParts,
} from "../src/lib/arcade/cards/tripeaks";
import { encodeTripeaksRun, replayTripeaksRun } from "../src/lib/duel/cards";
import { tripeaksParSolution } from "./cards/solutions";
import { visibleTap } from "./cards/summitVisible";
// This check is tripeaksRev 7's; tripeaksRev 8 (the park, 22 Dec 2026) has summit-park-check.
setDealPin("tripeaksPrePark", true);

const counts = { easy: 96, normal: 300, hard: 124, expert: 69 };
type Level = keyof typeof counts;
function play(level: Level, seed: number, gap: number, line?: number[]) {
  const game = tripeaksGameAt(7, level);
  let s = game.init(seed);
  const events = [],
    checkpoints = [];
  while (!game.isOver(s) && s.tick < game.runTicks) {
    const t = s.tick + 1;
    let event = null;
    if (t % gap === 0) {
      const a = line
        ? line[events.length]
        : visibleTap(
            s.top,
            s.cleared.map((gone, i) => (gone ? -1 : tpFree(s, i) ? s.tab[i]! : null)),
          );
      assert(a !== undefined);
      if (a !== TP_STOCK_PILE || s.stockPos < s.stock.length) {
        event = { t, k: TP_INPUT_TAP, a, b: 0, c: 0, d: 0 };
        events.push(event);
      }
    }
    s = game.step(s, event);
    if (s.tick % TP_CHECKPOINT_INTERVAL === 0) checkpoints.push(tpCheckpoint(s));
  }
  const raw = encodeTripeaksRun({
    seed,
    events,
    checkpoints,
    endTick: s.tick,
    claimedScore: game.score(s),
  });
  const r = replayTripeaksRun(seed, raw, 7, level === "normal" ? null : level);
  assert(!r.flagged && r.desyncTick === null && r.score === game.score(s) && r.state.rejects === 0);
  const stock = tripeaksStdParts(r.state)!.find((p) => p.key === "par")!.points;
  if (s.stockPos === s.stock.length) assert.equal(stock, 0);
  return { raw, stock, score: r.score, clear: r.finished, timeout: s.ended === 2, run: r.bestRun };
}

for (const level of Object.keys(counts) as Level[]) {
  const generate = () =>
    withSeededRandom(13, () => generatePuzzle("tripeaks", { level, bankSeed: 0 }));
  const puzzle = generate();
  assert(puzzle.type === "tripeaks" && puzzle.tripeaksRev === 7);
  const pin = setDealPin("tripeaksPreStock", true);
  try {
    const old = generate();
    assert(old.type === "tripeaks" && old.tripeaksRev === 6);
    for (const f of prior.filter((p) => p.level === level)) {
      const previous = replayTripeaksRun(f.seed, f.raw, 6, old.level);
      assert(!previous.flagged && previous.desyncTick === null);
      assert.equal(gradeAnswer({ ...old, seed: f.seed }, f.raw, 0).score, f.score);
      if (level === "expert" || level === "hard") {
        const now = play(level, f.seed, 24, f.taps);
        assert(now.clear && now.stock === 0 && now.score === f.score - f.stock);
        console.log(level, f.seed, f.score, "→", now.score);
      }
    }
  } finally {
    setDealPin("tripeaksPreStock", pin);
  }
  const bank = level === "normal" ? Array.from({ length: 300 }, (_, i) => i) : tpV4Deals(level);
  assert.equal(bank.length, counts[level]);
  const unique = new Set<string>();
  for (const [seed, index] of bank.entries()) {
    const s = tripeaksGameAt(7, level).init(seed);
    const old = tripeaksGameAt(6, level).init(seed);
    unique.add(JSON.stringify([s.tab, s.stock]));
    // Check every integer step independently of the server witnesses at par.
    const cap = s.stock.length - s.stockPos;
    assert.equal(cap, { easy: 23, normal: 23, hard: 18, expert: 14 }[level]);
    const par = s.stockPar!;
    assert(par < cap);
    for (let turns = 0; turns <= cap; turns++) {
      const end = { ...s, ended: 1 as const, turns, stockPos: s.stockPos + turns };
      const points = tripeaksStdParts(end)!.find((p) => p.key === "par")!.points;
      assert.equal(points, turns <= par ? 25 : Math.floor((25 * (cap - turns)) / (cap - par)));
    }
    if (old.stockPar === 23) {
      assert(level === "normal" && prior.some((f) => f.level === level && f.seed === seed));
      assert.notDeepEqual(s.tab, old.tab);
      assert.deepEqual(s.oc, old.oc);
    } else assert.deepEqual(s, { ...old, rev: 7 });
    const win = play(level, seed, 24, tripeaksParSolution(index, 7));
    assert(win.clear && win.stock === 25 && win.run >= 10);
    assert.equal(gradeAnswer({ ...puzzle, seed }, win.raw, 0).score, 200);
  }
  assert.equal(unique.size, counts[level]);
  console.log(level, bank.length, "graded at 200");
  for (const gap of [24, 42, 60]) {
    const runs = bank.map((_, seed) => play(level, seed, gap));
    const scores = runs.map((r) => r.score).sort((a, b) => a - b);
    console.log(
      level,
      gap,
      JSON.stringify({
        mean: +(scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2),
        quantiles: [0, 0.1, 0.5, 0.9, 1].map((q) => scores[Math.floor(q * (scores.length - 1))]),
        clears: runs.filter((r) => r.clear).length,
        timeouts: runs.filter((r) => r.timeout).length,
        run10: runs.filter((r) => r.run >= 10).length,
        perfect: runs.filter((r) => r.score === 200).length,
      }),
    );
  }
}
