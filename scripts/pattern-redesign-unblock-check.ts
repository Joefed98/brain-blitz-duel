/**
 * pattern-redesign-unblock-check (14 Dec 2026, the Pattern redesign, Gridlock; gallery #720 rounds 3–4):
 *
 *  1. Deals: every level deals unblockRev 5; Easy and Normal the same board unblockRev 4 dealt (only the stamp moves);
 *     Hard a 7×8 lot and Expert a 7×9 lot, the exit on the middle row, the same entry of the tall bank as the 7×7 bank
 *     entry the seed picked, its par the tall board's proved minimum; `pinPrePatternDec14(true)` deals exactly what the
 *     base tree dealt (scripts/fixtures/pattern-redesign-unblock-legacy.json.gz, recorded on f2d73cc2).
 *  2. Older stamps grade exactly as before: every recorded case (kit levels, the line's prefixes, spam, Undo / Reset
 *     answers at every level) regrades to the same score, verdict and stored extra.
 *  3. The tall banks: 120 boards a level, distinct, every car on the lot and none overlapping, the gold car on the exit
 *     row, at most 17 vehicles left outside rows packed with sideways cars (a layout's base-8
 *     number stays exact; puzzleProgress leaves those rows out), each minimum proved by this check's own breadth-first
 *     search (quick depth a sample, CHECKS_FULL=1 every board) and each stored solution solving in exactly that many
 *     moves through the grader's replay; the bank rebuilds byte for byte (`bun scripts/unblock-tall-bank.ts --check`,
 *     CHECKS_FULL=1 only: hours of CPU).
 *  4. The rules on a tall lot: upright cars slide down to the last row (not the last column), the exit is the lot's
 *     own, a square lot plays exactly as the number form, the grader's par line scores the full finish, unfinished
 *     progress counts on a tall board.
 *  5. The look: unblockRev 5 draws the lit lot (data-look="lit", the drawn cars, the gold car's five-stop gold, its
 *     light pool, sheen, glint and hazards, the gate's lamps) on the lot's own shape (a 7×9 lot taller than wide);
 *     unblockRev 4 keeps today's sprites; the reveal takes the puzzle's look and lot.
 *  6. The finishes and sounds: the lit lot's win and loss play with the frame's own (useBoardFinish) and the stage
 *     gives the frame its moves-vs-par figure (usePatternCounter); the CSS finishes end visible with reduced-motion rules;
 *     `unblock.gateOpen` and `unblock.hazard` are manifest slots listed in docs/sound-cues/pattern.md.
 *
 *   bun scripts/pattern-redesign-unblock-check.ts
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Window } from "happy-dom";
import { pinPrePatternDec22 } from "../src/lib/duel/patternDec22";

// These are the stamps before unblockRev 6 (22 Dec 2026), which has gridlock-joint-check.ts.
pinPrePatternDec22(true);

const win = new Window({ url: "http://localhost/", width: 390, height: 700 });
const g = globalThis as Record<string, unknown>;
for (const key of ["window", "document", "navigator", "Node", "Element", "HTMLElement", "SVGElement", "Text", "Event", "CustomEvent", "getComputedStyle", "MutationObserver"]) {
  if (g[key] === undefined) g[key] = key === "window" ? win : (win as unknown as Record<string, unknown>)[key];
}
g["ResizeObserver"] ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const React = await import("react");
const { renderToStaticMarkup } = await import("react-dom/server");
const { generatePuzzle, gradeAnswer } = await import("../src/lib/duel/generate.server");
const { pinPrePatternDec14 } = await import("../src/lib/duel/patternDec14");
const { decodeMoves, encodeMoves, replayUnblock, slideRange, isSolved, applyMove, parseLayout, serialiseLayout, vehicleCells } = await import("../src/lib/duel/unblock");
const { UNBLOCK_TALL_BANK } = await import("../src/lib/duel/unblockTallBank.server");
const { UNBLOCK_LEVEL_BANK } = await import("../src/lib/duel/unblockLevelsBank.server");
const { UNBLOCK_TALL_LEVELS } = await import("../src/lib/levels/pattern/unblock.levels");
const { unblockLot } = await import("../src/lib/duel/types");
const { unblockPuzzle } = await import("../src/puzzles/unblock");
const { UnblockPuzzle } = await import("../src/components/puzzles/UnblockPuzzle");
const { LIT_GOLD_STOPS } = await import("../src/components/puzzles/pattern/unblockLit");
const { SOUND_MANIFEST } = await import("../src/lib/fx/manifest");
const { dealAt, redesignCases, REDESIGN_LEVELS } = await import("./pattern-redesign-unblock-record");
type UnblockPuzzleData = import("../src/lib/duel/types").UnblockPuzzleData;
type UnblockVehicle = import("../src/lib/duel/types").UnblockVehicle;
type RedesignLevel = (typeof REDESIGN_LEVELS)[number];

const FULL = process.env["CHECKS_FULL"] === "1";
const failures: string[] = [];
let passes = 0;
const check = (ok: boolean, message: string) => {
  if (ok) passes++;
  else failures.push(message);
};
const src = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

interface Case { level: RedesignLevel; seed: number; label: string; answer: string; msLeft: number; score: number; isCorrect: boolean; extra: unknown }
const fixture = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/pattern-redesign-unblock-legacy.json.gz", import.meta.url))).toString()) as {
  puzzles: { level: RedesignLevel; seed: number; puzzle: UnblockPuzzleData }[];
  cases: Case[];
};

const pinned = <T,>(fn: () => T): T => {
  const before = pinPrePatternDec14(true);
  try {
    return fn();
  } finally {
    pinPrePatternDec14(before);
  }
};

/* ---------------------------------------------------------------- 1. deals */
{
  check(fixture.puzzles.length === 20 && REDESIGN_LEVELS.every((l) => fixture.puzzles.some((p) => p.level === l)), "the fixture lacks a level");
  for (const { level, seed, puzzle } of fixture.puzzles) {
    check(puzzle.unblockRev === 4, `${level} ${seed}: the fixture's puzzle is unblockRev ${puzzle.unblockRev}, not 4`);
    const old = pinned(() => dealAt(level, seed));
    check(same(old, puzzle), `${level} ${seed}: the pinned deal is not the base tree's`);
    const live = dealAt(level, seed);
    check(live.unblockRev === 5, `${level} ${seed}: the live deal is unblockRev ${live.unblockRev}, not 5`);
    if (level === "easy" || level === "normal") {
      check(same(live, { ...puzzle, unblockRev: 5 }), `${level} ${seed}: unblockRev 5 deals a different board from unblockRev 4`);
      check(live.rows === undefined && live.exitRow === undefined, `${level} ${seed}: a square lot carries rows / exitRow`);
      continue;
    }
    const tall = UNBLOCK_TALL_LEVELS[level];
    const at = UNBLOCK_LEVEL_BANK[level].findIndex((e) => e.split("|")[0] === serialiseLayout(puzzle.vehicles));
    check(at >= 0, `${level} ${seed}: the 7×7 board is not in its level bank`);
    const [layout, min, solution] = UNBLOCK_TALL_BANK[level][at % UNBLOCK_TALL_BANK[level].length]!.split("|");
    check(live.rows === tall.rows && live.exitRow === tall.exit && live.cols === undefined, `${level} ${seed}: the lot is ${live.cols ?? 7}×${live.rows} exit ${live.exitRow}, not 7×${tall.rows} exit ${tall.exit}`);
    check(serialiseLayout(live.vehicles) === layout, `${level} ${seed}: not the tall bank's entry ${at}`);
    check(live.minMoves === Number(min) && live.par === Number(min) && live.solution === solution!.split(";").join(","), `${level} ${seed}: par / minimum / solution not the tall board's`);
    check(live.timeLimitMs === puzzle.timeLimitMs && (live as { levelFullByS?: number }).levelFullByS === (puzzle as { levelFullByS?: number }).levelFullByS, `${level} ${seed}: the clock or the speed line moved`);
    check((live as { level?: string }).level === level, `${level} ${seed}: the level stamp is ${(live as { level?: string }).level}`);
  }
  // Rooms: the same seed deals the same tall board on every call (no per-device randomness).
  const a = dealAt("expert", 99), b = dealAt("expert", 99);
  check(same(a, b) && a.rows === 9, "two deals of one room seed differ");
}

/* ---------------------------------------------------------------- 2. older stamps grade as before */
{
  check(fixture.cases.length >= 200, `the legacy fixture holds only ${fixture.cases.length} cases`);
  check(fixture.cases.some((c) => /undo|reset/.test(c.label)), "the legacy fixture lacks Undo / Reset answers");
  for (const { level, seed, puzzle } of fixture.puzzles) {
    const rebuilt = redesignCases(level, seed, puzzle).map((c) => c.answer);
    const stored = fixture.cases.filter((c) => c.level === level && c.seed === seed).map((c) => c.answer);
    check(same(rebuilt, stored), `${level} ${seed}: the answers no longer rebuild the same`);
  }
  let diffs = 0;
  for (const c of fixture.cases) {
    const p = fixture.puzzles.find((x) => x.level === c.level && x.seed === c.seed)!.puzzle;
    const g2 = gradeAnswer(p, c.answer, c.msLeft);
    if (g2.score !== c.score || g2.isCorrect !== c.isCorrect || !same(g2.extra ?? null, c.extra)) {
      diffs++;
      if (diffs <= 5) failures.push(`${c.level} ${c.seed} ${c.label}: ${c.score}/${c.isCorrect} became ${g2.score}/${g2.isCorrect}`);
    }
  }
  check(diffs === 0, `${diffs} legacy cases grade differently`);
}

/* ---------------------------------------------------------------- 3. the tall banks */
/** This check's own breadth-first search: the fewest moves from `start` to the exit on a C×R lot (exit row E). */
function bfsMinimum(start: UnblockVehicle[], C: number, R: number, E: number): number {
  const lot = { cols: C, rows: R, exit: E };
  const key = (vs: UnblockVehicle[]) => vs.map((v) => (v.axis === "h" ? v.col : v.row)).join(",");
  const seen = new Set([key(start)]);
  let frontier = [start];
  for (let d = 0; frontier.length; d++) {
    const next: UnblockVehicle[][] = [];
    for (const vs of frontier) {
      if (isSolved(vs, lot)) return d;
      for (const v of vs) {
        const { min, max } = slideRange(vs, v.id, lot);
        for (let to = min; to <= max; to++) {
          const n = applyMove(vs, { id: v.id, to }, lot);
          if (!n) continue;
          const k = key(n);
          if (seen.has(k)) continue;
          seen.add(k);
          next.push(n);
        }
      }
    }
    frontier = next;
  }
  return -1;
}
{
  for (const level of ["hard", "expert"] as const) {
    const s = UNBLOCK_TALL_LEVELS[level];
    const lot = { cols: s.cols, rows: s.rows, exit: s.exit };
    const bank = UNBLOCK_TALL_BANK[level];
    check(bank.length === 120, `${level}: the tall bank holds ${bank.length} boards, not 120`);
    check(new Set(bank.map((e) => e.split("|")[0])).size === bank.length, `${level}: the tall bank repeats a layout`);
    const step = FULL ? 1 : 10;
    bank.forEach((entry, i) => {
      const [layout, min, solution] = entry.split("|");
      const vs = parseLayout(layout!);
      const cars = vs.length - 1;
      check(serialiseLayout(vs) === layout, `${level} #${i}: the layout doesn't read back`);
      check(cars >= s.cars[0] && cars <= s.cars[1], `${level} #${i}: ${cars} cars`);
      const packedRows = new Set<number>();
      for (let r = 0; r < s.rows; r++) {
        const inRow = vs.filter((v) => v.axis === "h" && v.row === r);
        if (inRow.reduce((n, v) => n + v.len, 0) === s.cols) packedRows.add(r);
      }
      const moving = vs.filter((v) => !(v.axis === "h" && packedRows.has(v.row)));
      check(moving.length <= 17, `${level} #${i}: ${moving.length} vehicles can move, more than a layout number holds`);
      const gold = vs[0]!;
      check(gold.id === 0 && gold.axis === "h" && gold.len === 2 && gold.row === s.exit, `${level} #${i}: the gold car is not on the exit row`);
      const cells = new Set<number>();
      let overlap = false;
      for (const v of vs) {
        const inside = v.axis === "h" ? v.col >= 0 && v.col + v.len <= s.cols && v.row < s.rows : v.row >= 0 && v.row + v.len <= s.rows && v.col < s.cols;
        check(inside, `${level} #${i}: vehicle ${v.id} is off the lot`);
        for (const c of vehicleCells(v, lot)) {
          if (cells.has(c)) overlap = true;
          cells.add(c);
        }
      }
      check(!overlap, `${level} #${i}: vehicles overlap`);
      check(!vs.some((v) => v.axis === "h" && v.id !== 0 && v.row === s.exit), `${level} #${i}: a sideways car on the exit row`);
      const m = Number(min);
      check(m >= s.minMoves[0] && m <= s.minMoves[1], `${level} #${i}: minimum ${m} outside ${s.minMoves.join("–")}`);
      const line = decodeMoves(solution!.split(";").join(","));
      const r = replayUnblock(vs, line, lot);
      check(r.solved && r.moves === m && line.length === m, `${level} #${i}: the stored solution doesn't solve in ${m} (${r.solved}, ${r.moves})`);
      if (i % step === 0) check(bfsMinimum(vs, s.cols, s.rows, s.exit) === m, `${level} #${i}: the breadth-first minimum isn't the stored ${m}`);
    });
  }
  if (FULL) {
    const run = Bun.spawnSync(["bun", "scripts/unblock-tall-bank.ts", "--check"], { cwd: new URL("..", import.meta.url).pathname });
    check(run.exitCode === 0, `the tall bank doesn't rebuild byte for byte: ${run.stdout.toString().trim()}`);
  }
}

/* ---------------------------------------------------------------- 3b. the added rows are in play (Joe, 14 Dec 2026) */
// No row of a tall board is parked filler (filled across by sideways cars, which can never move), and every board's
// stored shortest solution moves a car on each row the tall lot adds above the 7×7 board's (Hard row 0, Expert rows 0
// and 1): a car whose bays, before or after the slide, lie on that row. The builder also proves every shortest solution
// does (scripts/unblock-tall-bank.ts `everyShortestUses`).
{
  for (const level of ["hard", "expert"] as const) {
    const s = UNBLOCK_TALL_LEVELS[level];
    const lot = { cols: s.cols, rows: s.rows, exit: s.exit };
    const added = Array.from({ length: s.exit - 2 }, (_, r) => r);
    check(added.length === (level === "hard" ? 1 : 2), `${level}: ${added.length} added rows`);
    let parked = 0, untouched = 0;
    UNBLOCK_TALL_BANK[level].forEach((entry, i) => {
      const [layout, , solution] = entry.split("|");
      let vs = parseLayout(layout!);
      check(vs.length <= 17, `${level} #${i}: ${vs.length} vehicles, more than a layout number holds`);
      for (let r = 0; r < s.rows; r++) {
        if (vs.filter((v) => v.axis === "h" && v.row === r).reduce((n, v) => n + v.len, 0) === s.cols) {
          parked++;
          if (parked <= 5) failures.push(`${level} #${i}: row ${r} is parked full of sideways cars`);
        }
      }
      const touched = new Set<number>();
      for (const move of decodeMoves(solution!.split(";").join(","))) {
        const v = vs.find((x) => x.id === move.id)!;
        const from = v.axis === "h" ? v.col : v.row;
        for (const r of added) {
          if (v.axis === "h" ? v.row === r : (from <= r && r < from + v.len) || (move.to <= r && r < move.to + v.len)) touched.add(r);
        }
        const next = applyMove(vs, move, lot);
        if (!next) break;
        vs = next;
      }
      const missed = added.filter((r) => !touched.has(r));
      if (missed.length) {
        untouched++;
        if (untouched <= 5) failures.push(`${level} #${i}: the stored solution moves no car on row ${missed.join(", ")}`);
      }
    });
    check(parked === 0, `${level}: ${parked} parked rows`);
    check(untouched === 0, `${level}: ${untouched} boards whose solution leaves an added row alone`);
  }
}

/* ---------------------------------------------------------------- 4. the rules on a tall lot */
{
  const lot = { cols: 7, rows: 9, exit: 4 };
  const vs: UnblockVehicle[] = [
    { id: 0, axis: "h", len: 2, row: 4, col: 0 },
    { id: 1, axis: "v", len: 2, row: 3, col: 4 },
  ];
  check(slideRange(vs, 1, lot).max === 7, `an upright car on a 9-row lot stops at row ${slideRange(vs, 1, lot).max}, not 7`);
  check(slideRange(vs, 1, 7).max === 5, "the number form no longer means a 7×7 lot");
  check(slideRange(vs, 0, lot).max === 2, "the gold car slides past the car in its row");
  const solved = applyMove(applyMove(vs, { id: 1, to: 6 }, lot)!, { id: 0, to: 5 }, lot)!;
  check(isSolved(solved, lot) && !isSolved(solved, { cols: 7, rows: 9, exit: 2 }), "the exit isn't the lot's own row");
  check(same(unblockLot({}), { cols: 7, rows: 7, exit: 2 }) && same(unblockLot({ cols: 6 }), { cols: 6, rows: 6, exit: 2 }), "a square lot's shape changed");
  // A square lot as an object plays exactly as its number (every older deal).
  for (const { puzzle } of fixture.puzzles.slice(0, 8)) {
    const n = puzzle.cols ?? 7;
    const line = decodeMoves(puzzle.solution ?? "");
    check(same(replayUnblock(puzzle.vehicles, line, n), replayUnblock(puzzle.vehicles, line, { cols: n, rows: n, exit: 2 })), "a square lot as an object replays differently");
  }
  // The grader on the tall boards: the par line is a full finish; half of it is unfinished credit above nothing.
  for (const level of ["hard", "expert"] as const) {
    for (const seed of [8100, 8151]) {
      const p = dealAt(level, seed);
      const line = decodeMoves(p.solution ?? "");
      const full = gradeAnswer(p, encodeMoves(line), 40_000);
      check(full.isCorrect && (full.extra as { moves?: number }).moves === p.par, `${level} ${seed}: the par line isn't a solve at par`);
      const half = gradeAnswer(p, encodeMoves(line.slice(0, Math.ceil(line.length / 2))), 0);
      const none = gradeAnswer(p, "", 0);
      check(!half.isCorrect && half.score > none.score, `${level} ${seed}: half the par line scores ${half.score}, nothing ${none.score}`);
    }
  }
}

/* ---------------------------------------------------------------- 5. the look */
{
  const p5 = dealAt("expert", 8100);
  const p4 = fixture.puzzles.find((x) => x.level === "expert")!.puzzle;
  const stage = (puzzle: UnblockPuzzleData) => renderToStaticMarkup(React.createElement(UnblockPuzzle, { puzzle, phaseStartedAt: 0, now: 0, locked: false, onSubmit: () => {} }));
  const h5 = stage(p5);
  check(/data-look="lit"/.test(h5) && /data-unblock-rows="9"/.test(h5), "unblockRev 5's stage doesn't draw the lit 7×9 lot");
  check((h5.match(/data-unblock-lit-car=/g) ?? []).length === p5.vehicles.length, "not every car is drawn on the lit lot");
  check(!h5.includes("/pattern-art/unblock/"), "the lit lot still draws a sprite");
  for (const [o, col] of LIT_GOLD_STOPS) check(h5.includes(`offset="${o}"`) && h5.includes(col), `the gold car lacks its ${col} stop`);
  check(LIT_GOLD_STOPS.length >= 5, "the gold car's metal has fewer than five stops");
  for (const part of ["unblock-lit-pool", "unblock-lit-sheen", "unblock-lit-glint", "unblock-lit-hazard", "unblock-lit-gatelamp", "unblock-lit-lane"])
    check(h5.includes(part), `the lit lot lacks ${part}`);
  const ratio = h5.match(/aspect-ratio:(\d+) \/ (\d+)/);
  check(!!ratio && Number(ratio[2]) > Number(ratio[1]), "the 7×9 lot isn't drawn taller than wide");
  const h4 = stage(p4);
  check(!/data-look="lit"/.test(h4) && h4.includes("/pattern-art/unblock/gold-2h.webp"), "unblockRev 4 lost today's sprites");
  const rv = (puzzle: UnblockPuzzleData) =>
    renderToStaticMarkup(React.createElement(unblockPuzzle.Reveal, { timeLimitMs: 75_000, puzzle, myAnswer: "", myCorrect: false, myMsRemaining: 0, myExtra: {} } as never));
  const r5 = rv(p5);
  check(/data-look="lit"/.test(r5) && /data-unblock-rows="9"/.test(r5) && !r5.includes("/pattern-art/unblock/"), "unblockRev 5's reveal isn't the lit tall lot");
  check(!/data-look="lit"/.test(rv(p4)), "unblockRev 4's reveal took the lit look");
}

/* ---------------------------------------------------------------- 6. finishes, figure, sounds */
{
  const code = src("src/components/puzzles/UnblockPuzzle.tsx");
  // Changed 24 Dec 2026 (Joe's standing rule): since 15 Dec the frame calls the lot's finish (useBoardFinish), where the lot watched for data-board-finished.
  check(/useBoardFinish\(!free && lit \? \{ win: finishLot, loss: finishLot \} : \{\}\)/.test(code) && /setFinish\(ctx\.kind\)/.test(code), "the lit lot's finishes don't follow the frame's own (useBoardFinish)");
  check(/const finishLot = \(ctx: BoardFinishContext\) => \{[^}]*lightPatternBoard\(board, ctx\)/.test(code), "the lot's finish loses the frame's light (the board must still light for a win and dim for a loss)");
  check(/usePatternCounter\(/.test(code) && /label: "Moves", of: par, unit: "par"/.test(code), "the stage doesn't give the frame its moves-vs-par figure");
  check(/gameFx\("win"/.test(code), "no win burst on the lot");
  const css = src("src/polish-pattern/unblock.css");
  const reduced = css.slice(css.lastIndexOf("@media (prefers-reduced-motion: reduce)"));
  for (const sel of ["unblock-lit-sheen", "unblock-lit-glint", "unblock-lit-hazard", "unblock-lit-lane", "data-in-row"]) check(reduced.includes(sel), `no reduced-motion rule for ${sel}`);
  check(/@keyframes unblock-lit-hazard \{[^}]*\}[^@]*75%, 100% \{ opacity: 1; \}/.test(css) || /75%, 100% \{ opacity: 1; \}/.test(css), "the hazards don't end lit");
  const docs = src("docs/sound-cues/pattern.md");
  for (const slot of ["unblock.gateOpen", "unblock.hazard"]) {
    check(slot in SOUND_MANIFEST, `${slot} isn't a manifest slot`);
    check(docs.includes(`\`${slot}\``), `${slot} isn't in docs/sound-cues/pattern.md`);
    check(code.includes(`soundCue("${slot}")`), `the stage never plays ${slot}`);
  }
}

if (failures.length) {
  console.log(`pattern-redesign-unblock-check: FAIL (${failures.length} failures, ${passes} passes)`);
  for (const f of failures.slice(0, 40)) console.log(`  - ${f}`);
  process.exit(1);
}
console.log(`pattern-redesign-unblock-check: ${passes} checks passed`);
