/**
 * pipes-undo-check: Pipeline's Undo and Reset (the Pattern redesign, presentation only, no stamp) turn tiles back with
 * ordinary logged turns, so the server grades them as it grades any turn.
 *   1. `pipesTurnsBack` turns any tile back from any orientation in the fewest turns (one anticlockwise turn for three
 *      quarters on pipesRev 5, clockwise taps on older stamps).
 *   2. On live deals at every level: a played log, then Undo's turns back, rebuilds the board before the turn; Reset's
 *      turns rebuild the deal; the log with them grades through `gradeAnswer` exactly as the same turns typed by hand,
 *      counting every turn back as a turn (never fewer than the log's length).
 *   3. A solve after an Undo and a Reset still grades correct.
 */
import { Window } from "happy-dom";

const win = new Window({ url: "http://localhost/", width: 390, height: 700 });
const g = globalThis as Record<string, unknown>;
for (const key of ["window", "document", "navigator", "Node", "Element", "HTMLElement", "SVGElement", "Text", "Event", "CustomEvent", "PointerEvent", "MouseEvent", "getComputedStyle", "MutationObserver"]) {
  if (g[key] === undefined) g[key] = key === "window" ? win : (win as unknown as Record<string, unknown>)[key];
}

const { generatePuzzle, gradeAnswer } = await import("../src/lib/duel/generate.server");
const { withSeededRandom } = await import("../src/lib/duel/random");
const { encodePipesTurnAnswer, pipesAfterTurns } = await import("../src/lib/duel/depth4/pipesTaps");
const { rotateMask, tileOpenings } = await import("../src/lib/duel/logic");
const { pipesTurnsBack } = await import("../src/puzzles/pipes");
import type { PipesTurn } from "../src/lib/duel/depth4/pipesTaps";
import type { PuzzleData } from "../src/lib/duel/types";
import { pinPrePatternDec22 } from "../src/lib/duel/patternDec22";

// pipesRev 6 (22 Dec 2026) lets the water in by hand; this check pins the stamps before it (pipeline-valve-check proves the new one).
pinPrePatternDec22(true);

type Pipes = Extract<PuzzleData, { type: "pipes" }>;
const failures: string[] = [];
let passes = 0;
const check = (ok: boolean, message: string) => {
  if (ok) passes++;
  else if (failures.length < 30) failures.push(message);
};

/* 1. Turning back. */
for (let mask = 0; mask < 16; mask++) {
  for (let t = 0; t < 4; t++) {
    const now = rotateMask(mask, t);
    for (const twoWay of [true, false]) {
      const back = pipesTurnsBack(5, now, mask, twoWay);
      const after = back.reduce((m, b) => rotateMask(m, b.turn), now);
      check(after === mask, `back: ${now} → ${mask} (twoWay ${twoWay}) ends at ${after}`);
      let fewest = 0;
      for (let k = 0; k < 4; k++) if (rotateMask(now, k) === mask) { fewest = k; break; }
      const want = fewest === 0 ? 0 : twoWay && fewest === 3 ? 1 : fewest;
      check(back.length === want, `back: ${now} → ${mask} (twoWay ${twoWay}) takes ${back.length} turns, fewest ${want}`);
      check(twoWay || back.every((b) => b.turn === 1), `back: an older stamp turns back anticlockwise`);
    }
  }
}

/* 2–3. Live deals. */
const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
};
const sameSides = (a: { sides: number }[], b: { sides: number }[]) => a.every((x, i) => (x.sides & 15) === (b[i]!.sides & 15));

for (const level of [undefined, "easy", "hard", "expert"] as const) {
  for (const seed of [41, 5_011, 90_210]) {
    const p = withSeededRandom(seed, () => generatePuzzle("pipes", { bankSeed: seed, ...(level ? { level: level as never } : {}) })) as Pipes;
    const tag = `${level ?? "normal"} ${seed}`;
    const twoWay = (p.pipesRev ?? 0) >= 5;
    const deal = p.tiles.map((t) => ({ sides: tileOpenings(t) }));
    const r = rng(seed);
    const log: PipesTurn[] = [];
    const undoStack: PipesTurn[] = [];
    for (let i = 0; i < 24; i++) {
      const cell = Math.floor(r() * p.tiles.length);
      const turn: 1 | 3 = twoWay && r() < 0.4 ? 3 : 1;
      log.push({ cell, turn });
      undoStack.push({ cell, turn });
      if (i % 5 === 4) {
        // Undo, as the stage does: the last own turn, turned back.
        const before = pipesAfterTurns(p.tiles, log.slice(0, -1));
        const last = undoStack.pop()!;
        const now = pipesAfterTurns(p.tiles, log);
        const back = last.turn === 1 ? (twoWay ? [{ cell: last.cell, turn: 3 as const }] : [1, 2, 3].map(() => ({ cell: last.cell, turn: 1 as const }))) : [{ cell: last.cell, turn: 1 as const }];
        log.push(...back);
        check(sameSides(pipesAfterTurns(p.tiles, log), before), `${tag}: Undo didn't rebuild the board before the turn`);
        check(sameSides(now, pipesAfterTurns(p.tiles, log.slice(0, -back.length))), `${tag}: bookkeeping`);
      }
    }
    const played = pipesAfterTurns(p.tiles, log);
    const reset = played.flatMap((t, cell) => pipesTurnsBack(cell, t.sides, deal[cell]!.sides, twoWay));
    const withReset = [...log, ...reset];
    check(sameSides(pipesAfterTurns(p.tiles, withReset), deal), `${tag}: Reset didn't rebuild the deal`);
    const limit = p.timeLimitMs ?? 120_000;
    const g1 = gradeAnswer(p, encodePipesTurnAnswer(pipesAfterTurns(p.tiles, withReset), withReset), limit / 2);
    const g1Turns = (g1.extra as { turns?: number } | undefined)?.turns;
    check(g1Turns === undefined || g1Turns >= withReset.length, `${tag}: Undo's and Reset's turns aren't counted (${g1Turns} of ${withReset.length})`);
    check(!g1.isCorrect, `${tag}: the deal grades as solved`);
    // A solve after Undo and Reset.
    const solve = (p.solution ?? []).flatMap((want, cell) => pipesTurnsBack(cell, deal[cell]!.sides, want & 15, twoWay));
    const full = [...withReset, ...solve];
    const gs = gradeAnswer(p, encodePipesTurnAnswer(pipesAfterTurns(p.tiles, full), full), limit / 2);
    check(gs.isCorrect, `${tag}: a solve after Undo and Reset grades ${gs.isCorrect}`);
    const turns = (gs.extra as { turns?: number } | undefined)?.turns;
    check(turns === undefined || turns >= full.length, `${tag}: the grader counted ${turns} of ${full.length} turns`);
    const direct = gradeAnswer(p, encodePipesTurnAnswer(pipesAfterTurns(p.tiles, solve), solve), limit / 2);
    check(direct.isCorrect && direct.score >= gs.score, `${tag}: turning back scored more (${gs.score}) than solving straight (${direct.score})`);
  }
}

if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`pipes-undo-check: ${failures.length} failures, ${passes} passed`);
  process.exit(1);
}
console.log(`PASS pipes-undo-check: ${passes} checks — Undo and Reset turn back with ordinary logged turns, graded as any turn`);
