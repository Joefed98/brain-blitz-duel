/**
 * Five Hands fiveHandsRev 5, the draft (22 Dec 2026, docs/gameplay/games/fivehands.md).
 *
 *  1. The deal: five cards on the diagonal, twenty pairs, 45 different cards; the level's clock; 200 decks a level.
 *  2. Every dealt deck reaches exactly 200: its proof line through generatePuzzle's own puzzle and the server's
 *     gradeSubmission, unflagged, at a human pace.
 *  3. The rules: either card of the pair into any empty square, no order forced; a filled square, a second column or a
 *     column before the grid is full is refused; the card not taken goes on the discards.
 *  4. The score: the table is the same at every level; only complete rows count; no column at the buzzer; the total is
 *     capped at 200 and never multiplied; a claimed score is never kept.
 *  5. Older stamps: rev 1–4 rounds, levels included, replay to the runs recorded on main.
 *  6. The levels and the players: careful play earns less from Easy to Expert, and better play earns more on every level.
 *  7. Several routes: a level's decks reach 200 along quite different lines.
 *  8. The table: the guidance marks squares on Easy alone; the stage takes a card, a square and a column.
 *
 *   bun scripts/fivehands-draft-check.ts
 */
import { stdSpecMax } from "../src/lib/arcade/arcadeStandard";
import { FH_INPUT_PICK, FH_TURNS, fhPicking, fhTotals, type FhState } from "../src/lib/arcade/cards/fiveHands";
import {
  FH_DRAFT_LEVELS, FH_DRAFT_SECONDS, FH_INPUT_DRAFT, FH_REV_DRAFT, FH_SQUARES, FH_STD_SPEC_V5, fhDraftApply, fhGuideSquares, fhPair, fhStartSquare, fiveHandsDraftGame,
} from "../src/lib/arcade/cards/fiveHandsDraft";
import { fhHitPair, fhHitSquare, fhOnTableButton, fhSquareBox, FH_NEXT_Y, FH_TABLE_BOX, FH_WORLD_W } from "../src/lib/arcade/cards/fiveHands.renderer";
import { replayFiveHandsRun } from "../src/lib/duel/cards";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeSubmission } from "../src/lib/duel/grade";
import { setDealPin, withDealOptions } from "../src/lib/duel/dealEra";
import { FH_DRAFT_DECKS } from "../src/lib/duel/fiveHandsDraftDecks.server";
import type { FiveHandsPuzzleData } from "../src/lib/duel/types";
import { FH_DRAFT_PLAYERS, fhDraftEncode, fhDraftPlay, fhDraftProofs, fhDraftSolve } from "./cards/fiveHandsDraftBots";

const failures: string[] = [];
let assertions = 0;
const ok = (cond: boolean, label: string) => {
  assertions++;
  if (!cond) {
    failures.push(label);
    console.log(`FAIL ${label}`);
  }
};
const levelArg = (name: string) => (name === "normal" ? undefined : name) as never;

// The checks below are fiveHandsRev 5's; fiveHandsRev 6 (2 Jan 2027), the same table scored on two parts, is arcade-difficulty-check's and arcade-standard-check's.
setDealPin("arcadePreDifficulty", true);
ok(stdSpecMax(FH_STD_SPEC_V5) === 200, "the parts sum to exactly 200");

/* 1 and 2. */
const seen = new Set<number>();
let proved = 0;
for (const level of FH_DRAFT_LEVELS) {
  const game = fiveHandsDraftGame(level);
  const decks = FH_DRAFT_DECKS[level];
  const proofs = fhDraftProofs(level);
  ok(decks.length >= 200 && proofs.length === decks.length && proofs.every((p, i) => p.seed === decks[i]), `${level}: 200 decks, a proof line for each`);
  ok(game.runTicks === FH_DRAFT_SECONDS[level] * 60, `${level}: a ${FH_DRAFT_SECONDS[level]} s run`);
  const dealt = generatePuzzle("fivehands", { level: levelArg(level), bankSeed: 1 }) as FiveHandsPuzzleData & { level?: string };
  ok(dealt.fiveHandsRev === FH_REV_DRAFT && dealt.timeLimitMs === FH_DRAFT_SECONDS[level] * 1000 + 3000 && (dealt.level ?? "normal") === level, `${level}: rooms deal fiveHandsRev 5 on the level's clock`);
  for (let k = 0; k < decks.length; k++) {
    const seed = decks[k]!;
    seen.add(seed);
    const s = game.init(seed);
    ok(new Set(s.deck).size === 45 && s.grid!.filter((c) => c >= 0).length === 5 && [0, 1, 2, 3, 4].every((i) => s.grid![fhStartSquare(i)] === s.deck[i]), `${level} deck ${k}: five different cards on the diagonal, twenty pairs`);
    const puzzle = { ...dealt, seed };
    const answer = fhDraftEncode(seed, level, proofs[k]!.line);
    const rep = replayFiveHandsRun(seed, answer, FH_REV_DRAFT, level);
    const g = gradeSubmission(puzzle as never, answer, 30_000);
    ok(g.score === 200 && rep.score === 200 && !rep.flagged && rep.finished && rep.total >= 200, `${level} deck ${k}: the proof line scores ${g.score} through gradeSubmission (${rep.total} hand points)`);
    proved++;
  }
  for (let r = 0; r < 24; r++) {
    const p = generatePuzzle("fivehands", { level: levelArg(level), bankSeed: 9_000 + r * 7919 }) as FiveHandsPuzzleData;
    ok(decks.includes(p.seed), `${level} room ${r}: a proved deck`);
  }
}
ok(seen.size === FH_DRAFT_LEVELS.reduce((a, l) => a + FH_DRAFT_DECKS[l].length, 0), "no deck is dealt at two levels or twice");

/* 3. The rules. */
{
  const game = fiveHandsDraftGame("normal");
  const s = game.init(FH_DRAFT_DECKS.normal[0]!);
  const pair = fhPair(s.deck, 0)!;
  for (let sq = 0; sq < FH_SQUARES; sq++) {
    for (const card of [0, 1]) {
      const n = fhDraftApply(s, card, sq);
      const start = sq % 6 === 0;
      ok(start ? n === null : n !== null && n.grid![sq] === pair[card] && n.thrown!.join() === String(pair[1 - card]) && n.turn === 1, `card ${card} into square ${sq}: ${start ? "refused, a start card lies there" : "placed, the other card on the discards"}`);
    }
  }
  const ev = (k: number, a: number, b = 0) => ({ t: 0, k, a, b, c: 0, d: 0 });
  let n = game.step(s, ev(FH_INPUT_PICK, 2));
  ok(n.rejects === 1 && n.pick === -1, "a column can't be named before the grid is full");
  const line = fhDraftProofs("normal")[0]!.line;
  for (const [a, b] of line) n = game.step(n, ev(FH_INPUT_DRAFT, a, b));
  ok(n.turn === FH_TURNS && fhPicking(n) && n.ended === 0 && n.thrown!.length === 20, "twenty cards fill the grid; the column is still to name");
  ok(game.step(n, ev(FH_INPUT_DRAFT, 0, 1)).rejects === n.rejects + 1, "nothing more can be placed");
  n = game.step(n, ev(FH_INPUT_PICK, 3));
  ok(n.ended === 1 && n.pick === 3, "naming the column ends the run");
}

/* 4. The score. */
{
  const level = "expert";
  const { seed, line } = fhDraftProofs(level)[3]!;
  for (const cut of [4, 9, 14, 18, 20]) {
    const r = replayFiveHandsRun(seed, fhDraftEncode(seed, level, line.slice(0, cut), 24, 200), FH_REV_DRAFT, level);
    const grid = r.state.grid!;
    const want = [0, 1, 2, 3, 4].filter((row) => grid.slice(row * 5, row * 5 + 5).every((c) => c >= 0)).reduce((a, row) => a + fhTotals([grid.slice(row * 5, row * 5 + 5)], 3).total, 0);
    if (cut < 20) ok(r.state.ended === 2 && r.column === -1 && r.score === Math.max(1, Math.min(200, want)), `${cut} cards placed at the buzzer: the complete rows alone, ${want} (${r.score}), whatever the phone claimed`);
  }
  const full = fhDraftProofs(level).slice(0, 40).map((p) => replayFiveHandsRun(p.seed, fhDraftEncode(p.seed, level, p.line), FH_REV_DRAFT, level));
  ok(full.every((r) => r.score === Math.min(200, r.total)), "the score is the hand points themselves, capped at 200");
  for (const l of FH_DRAFT_LEVELS) for (let k = 0; k < 30; k++) {
    const sd = FH_DRAFT_DECKS[l][k]!;
    const run = fhDraftPlay(sd, l, FH_DRAFT_PLAYERS.average, k + 1);
    const r = replayFiveHandsRun(sd, fhDraftEncode(sd, l, run.line), FH_REV_DRAFT, l);
    ok(!r.flagged && r.score === Math.max(1, Math.min(200, run.total)), `${l} deck ${k}: ${run.total} hand points score ${r.score}`);
  }
  // The same final grid is worth the same at every level.
  const same = FH_DRAFT_LEVELS.map((l) => replayFiveHandsRun(seed, fhDraftEncode(seed, l, line), FH_REV_DRAFT, l).total);
  ok(new Set(same).size === 1, `one hands table at every level (${same.join(", ")})`);
}

/* 5. The older stamps: an FNV sum over random runs on every one, recorded on main at 73e2e2bc2. */
{
  const { fhOlderStampsSum } = await import("./cards/fiveHandsOlderStamps");
  const got = fhOlderStampsSum();
  const RECORDED = "8558af38";
  ok(got === RECORDED, `fiveHandsRev 1 to 4 and their levels play and score exactly as on main (${got}, recorded ${RECORDED})`);
  const old = withDealOptions({ pins: ["fivehandsPreDraft"] }, () => generatePuzzle("fivehands", { bankSeed: 1 }) as FiveHandsPuzzleData);
  ok(old.fiveHandsRev === 4, "the fivehandsPreDraft pin deals fiveHandsRev 4");
}

/* 6. The levels and the players. */
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const KITS = ["random", "weak", "average", "good"] as const;
const table: Record<string, number> = {};
for (const l of FH_DRAFT_LEVELS) {
  for (const kit of KITS) table[`${l}/${kit}`] = mean(FH_DRAFT_DECKS[l].map((seed) => Math.min(200, fhDraftPlay(seed, l, FH_DRAFT_PLAYERS[kit], 77).total)));
  table[`${l}/great`] = mean(FH_DRAFT_DECKS[l].slice(0, 100).map((seed) => Math.min(200, fhDraftPlay(seed, l, FH_DRAFT_PLAYERS.great).total)));
  console.log(`${l.padEnd(7)}${[...KITS, "great"].map((k) => `${k} ${table[`${l}/${k}`]!.toFixed(0)}`).join(" · ")}`);
}
for (const kit of ["weak", "average", "good", "great"]) {
  const row = FH_DRAFT_LEVELS.map((l) => table[`${l}/${kit}`]!);
  ok(row.every((v, i) => i === 0 || v < row[i - 1]!), `${kit}: Easy to Expert pays less for the same play (${row.map((v) => v.toFixed(0)).join(" > ")})`);
}
for (const l of FH_DRAFT_LEVELS) {
  const row = KITS.map((k) => table[`${l}/${k}`]!);
  ok(row.every((v, i) => i === 0 || v > row[i - 1]!), `${l}: better play pays more (${row.map((v) => v.toFixed(0)).join(" < ")})`);
}

/* 7. Several routes. */
for (const l of FH_DRAFT_LEVELS) {
  let least = FH_TURNS;
  for (let k = 0; k < 12; k++) {
    const { seed, line } = fhDraftProofs(l)[k]!;
    const other = fhDraftSolve(fiveHandsDraftGame(l).init(seed).deck, seed + 101, 200, 120_000);
    ok(other !== null, `${l} deck ${k}: a second search reaches 200 too`);
    if (other) least = Math.min(least, other.filter((t, i) => t[0] !== line[i]![0] || t[1] !== line[i]![1]).length);
  }
  ok(least >= 10, `${l}: two routes to 200 differ on at least half their turns (fewest ${least})`);
}

/* 8. The table. */
for (const l of FH_DRAFT_LEVELS) {
  let s: FhState = fiveHandsDraftGame(l).init(FH_DRAFT_DECKS[l][5]!);
  let marked = 0;
  for (const [card, sq] of fhDraftProofs(l)[5]!.line) {
    const guide = [...fhGuideSquares(s, 0), ...fhGuideSquares(s, 1)];
    ok(guide.every((g) => s.grid![g]! < 0), `${l}: guidance marks empty squares only`);
    marked += guide.length;
    s = fhDraftApply(s, card, sq)!;
  }
  ok(l === "easy" ? marked > 0 : marked === 0, `${l}: ${l === "easy" ? "guidance marks squares" : "no guidance"}`);
}
for (let sq = 0; sq < FH_SQUARES; sq++) {
  const b = fhSquareBox(sq);
  ok(fhHitSquare(b.x + b.w / 2, b.y + b.h / 2) === sq && b.x >= 0 && b.x + b.w <= FH_WORLD_W && b.w >= 44 && b.h >= 44, `square ${sq}: on the table, at least 44 across, a tap in its middle lands on it`);
}
ok(fhHitPair(160, FH_NEXT_Y + 40) === 0 && fhHitPair(250, FH_NEXT_Y + 40) === 1 && fhHitPair(60, FH_NEXT_Y + 40) === -1 && fhHitPair(FH_TABLE_BOX.x + 40, FH_TABLE_BOX.y + 20) === -1, "a tap on either card takes it; the next pair and the Hands button don't");
ok(fhOnTableButton(FH_TABLE_BOX.x + 40, FH_TABLE_BOX.y + 20) && FH_TABLE_BOX.h >= 44, "the Hands button takes a tap");
{
  const { mount, React } = await import("./new-games-dom");
  const { fiveHandsPuzzle } = await import("../src/puzzles/fiveHands");
  const puzzle = fiveHandsPuzzle.generate();
  let m = await mount(React.createElement(fiveHandsPuzzle.Stage, { puzzle, phaseStartedAt: Date.now(), now: Date.now(), locked: false, onSubmit: () => undefined } as never));
  ok(m.container.querySelector("canvas") !== null, "the stage mounts its canvas");
  await m.unmount();
  const { seed, line } = fhDraftProofs("normal")[0]!;
  const answer = fhDraftEncode(seed, "normal", line);
  m = await mount(React.createElement(fiveHandsPuzzle.Reveal, { puzzle: { ...puzzle, seed }, myAnswer: answer, myCorrect: true, myReactionAvgMs: null, timeLimitMs: 93_000 } as never));
  const text = m.container.textContent ?? "";
  ok(text.includes("hand points") && !/1\.4|of 112/.test(text), "the reveal gives the hand points, with no multiplier");
  await m.unmount();
}

if (failures.length) {
  console.log(`\nFAIL fivehands-draft-check: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log(`fivehands-draft-check: all passed (${assertions} assertions; ${proved} decks proved to 200)`);
