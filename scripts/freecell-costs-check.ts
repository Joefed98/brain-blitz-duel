/**
 * Free Cell freecellRev 8, one set of costs (22 Dec 2026, docs/gameplay/games/freecell.md).
 *
 *  1. Every dealt deal reaches exactly 200 on every level: its stored solution, par moves long, through generatePuzzle's
 *     own puzzle and the server's gradeSubmission, unflagged, inside the level's full-speed time.
 *  2. The costs: a single card, a group, an Undo and a Reset are one move each at every level, without limit; earlier
 *     moves stay counted; moves home by themselves and refused taps cost nothing.
 *  3. The score: cards home alone for an unfinished run; efficiency and speed for a finish only.
 *  4. Hints are never an input: a log that carries one scores as if it did not, and only Practice shows the button.
 *  5. The storage preview says what the sim allows.
 *  6. Low cards: how deep each level's Aces and Twos lie.
 *  7. Older stamps: revisions 1 to 7, levels included, replay to the runs recorded on main.
 *
 *   bun scripts/freecell-costs-check.ts
 */
import { readFileSync } from "node:fs";
import { stdSpecMax } from "../src/lib/arcade/arcadeStandard";
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  FC_CHECKPOINT_INTERVAL, FC_INPUT_HINT, FC_INPUT_MOVE, FC_INPUT_RESET, FC_INPUT_TAP, FC_INPUT_UNDO, FC_PLAY_LEVELS, FC_REV_COSTS, FC_V8_SPEED_FULL_S, FC_V8_TABLE,
  fcApply, fcCheckpoint, fcHomeCount, fcRunStart, fcStacks, fcStorage, fcV8Bank, fcV8Spec, freecellStdParts, freecellV8Game, type FcPlayLevel, type FcState,
} from "../src/lib/arcade/cards/freecell";
import { FC_BUTTONS, FC_PRACTICE_BUTTONS, fcButtonsOf } from "../src/lib/arcade/cards/freecell.renderer";
import type { FcMove } from "../src/lib/arcade/cards/freecellSolver";
import { setDealPin } from "../src/lib/duel/dealEra";
import { encodeFreecellRun, replayFreecellRun } from "../src/lib/duel/cards";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeSubmission } from "../src/lib/duel/grade";
import type { PuzzleData } from "../src/lib/duel/types";
import { fcOlderStampsSum } from "./cards/freecellOlderStamps";

// This proves freecellRev 8, so deals are pinned to it (2 Jan 2027: rooms deal freecellRev 9, arcade-difficulty-check freecell).
setDealPin("arcadePreDifficulty", true);
const failures: string[] = [];
let assertions = 0;
const ok = (cond: boolean, label: string) => {
  assertions++;
  if (!cond) {
    failures.push(label);
    console.log(`FAIL ${label}`);
  }
};
type Ev = Omit<ArcadeInputEvent, "t">;
const mv = (k: number, a = 0, b = 0, c = 0): Ev => ({ k, a, b, c, d: 0 });
const read = (file: string) => JSON.parse(readFileSync(new URL(`./fixtures/${file}`, import.meta.url), "utf8"));
const levels = read("freecell-solutions-levels.json") as Record<string, string[]>;
const levels6 = read("freecell-solutions-levels-v6.json") as Record<string, string[]>;
const lines: Record<FcPlayLevel, string[]> = { easy: levels.easy!, normal: read("freecell-solutions-v4.json") as string[], hard: levels6.hard!, expert: levels6.expert! };
const lineOf = (level: FcPlayLevel, i: number) => lines[level][i]!.split(",").filter(Boolean).map((m) => m.split(":").map(Number) as unknown as FcMove);

function play(level: FcPlayLevel, seed: number, inputs: readonly Ev[], gap: number, to = Infinity): { raw: string; state: FcState } {
  const game = freecellV8Game(level);
  let state = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  const checkpoints: ReturnType<typeof fcCheckpoint>[] = [];
  let k = 0;
  while (!game.isOver(state) && state.tick < Math.min(to, game.runTicks)) {
    const t = state.tick + 1;
    const input = k < inputs.length && t >= gap * (k + 1) ? recordInput(events, { ...inputs[k++]!, t }, game.inputRanges ?? []) : null;
    state = game.step(state, input);
    if (state.tick % FC_CHECKPOINT_INTERVAL === 0) checkpoints.push(fcCheckpoint(state));
  }
  return { raw: encodeFreecellRun({ seed, claimedScore: game.score(state), events, endTick: state.tick, checkpoints }), state };
}
const levelArg = (level: FcPlayLevel) => (level === "normal" ? undefined : level) as never;

/* 1. */
let proved = 0;
for (const level of FC_PLAY_LEVELS) {
  const bank = fcV8Bank(level);
  ok(stdSpecMax(fcV8Spec(level)) === 200, `${level}: the parts sum to exactly 200`);
  ok(bank.length === lines[level].length && bank.length >= 100, `${level}: a stored solution for each of ${bank.length} deals`);
  for (let i = 0; i < 6; i++) {
    const p = generatePuzzle("freecell", { level: levelArg(level) }) as PuzzleData & { freecellRev?: number; seed: number; level?: string };
    ok(p.freecellRev === FC_REV_COSTS && (p.level ?? "normal") === level && p.seed >= 0 && p.seed < bank.length, `${level}: rooms deal freecellRev 8 from the level's bank`);
  }
  for (let i = 0; i < bank.length; i++) {
    const line = lineOf(level, i);
    const gap = Math.floor((FC_V8_SPEED_FULL_S[level] * 60) / (line.length + 1));
    const { raw, state } = play(level, i, line.map((m) => mv(FC_INPUT_MOVE, m[0], m[1], m[2])), gap);
    const puzzle = { type: "freecell", seed: i, freecellRev: FC_REV_COSTS, ...(level === "normal" ? {} : { level }) } as unknown as PuzzleData;
    const g = gradeSubmission(puzzle, raw, state.tick * 17);
    const x = g.extra as { flagged?: boolean; moves?: number; par?: number };
    ok(g.score === 200 && !x.flagged && x.moves === bank[i]![1] && x.par === x.moves, `${level} deal ${i}: its par line scores 200 through the grade (${g.score}, ${x.moves} moves, par ${x.par})`);
    if (g.score === 200) proved++;
  }
}
console.log(`  ${proved} deals to 200 through gradeSubmission`);

/* 2 and 3. */
for (const level of FC_PLAY_LEVELS) {
  const line = lineOf(level, 0);
  const first = mv(FC_INPUT_MOVE, line[0]![0], line[0]![1], line[0]![2]);
  const undo = mv(FC_INPUT_UNDO);
  const reset = mv(FC_INPUT_RESET);
  const game = freecellV8Game(level);
  const start = game.init(0);
  const after = play(level, 0, [first], 5, 20).state;
  ok(after.moves === 1, `${level}: a move costs one`);
  const undone = play(level, 0, [first, undo], 5, 20).state;
  ok(undone.moves === 2 && undone.undos === 1 && JSON.stringify(undone.cols) === JSON.stringify(start.cols), `${level}: an Undo puts the cards back and costs one, the move still counted`);
  const many = play(level, 0, Array.from({ length: 12 }, () => [first, undo]).flat(), 5, 200).state;
  ok(many.moves === 24 && many.undos === 12, `${level}: Undo has no limit and each costs one`);
  const r = play(level, 0, [first, mv(FC_INPUT_MOVE, line[1]![0], line[1]![1], line[1]![2]), reset], 5, 30).state;
  ok(r.moves === 3 && r.resets === 1 && JSON.stringify(r.cols) === JSON.stringify(start.cols), `${level}: Reset deals the cards back, costs one and keeps the earlier moves`);
  const idle = play(level, 0, [undo, reset, mv(FC_INPUT_MOVE, 0, 0, 0)], 5, 30).state;
  ok(idle.moves === 0 && idle.rejects >= 1, `${level}: an Undo or Reset with nothing to take back, and a refused move, cost nothing`);
  // The whole line after a wasted move: the finish pays for the three extra moves.
  const g = play(level, 0, [first, undo, reset, ...line.map((m) => mv(FC_INPUT_MOVE, m[0], m[1], m[2]))], 20).state;
  const parts = freecellStdParts(g)!;
  ok(g.ended === 1 && g.moves === line.length + 2 && parts[0]!.points === 130 && parts[1]!.points === Math.floor((50 * (3 * g.par - 2 * g.moves)) / g.par), `${level}: two moves over par take their share of efficiency (${parts[1]!.points})`);
  // Stopped half way: cards alone.
  const half = play(level, 0, line.slice(0, Math.floor(line.length * 0.8)).map((m) => mv(FC_INPUT_MOVE, m[0], m[1], m[2])), 20).state;
  const hp = freecellStdParts(half)!;
  ok(half.ended === 2 && hp[1]!.points === 0 && hp[2]!.points === 0 && hp[0]!.points === Math.floor((130 * fcHomeCount(half)) / (4 * FC_V8_TABLE[level].topRank)), `${level}: an unfinished deal earns its cards home alone (${hp[0]!.points})`);
  ok(game.score(start) === 0 && game.score(play(level, 0, [mv(FC_INPUT_MOVE, 0, 0, 0)], 5).state) >= 1, `${level}: no input scores 0, a played run at least 1`);
  // Automatic moves home and groups: every state along every tenth line.
  let auto = 0;
  let group = 0;
  for (let i = 0; i < fcV8Bank(level).length; i += 10) {
    let s = game.init(i);
    for (const m of lineOf(level, i)) {
      const n = fcApply(s, m[0], m[1], m[2])!;
      const moved = m[0] < 8 && m[2] < 8 ? s.cols[m[0]]!.length - m[1] : 1;
      if (moved > 1) group++;
      if (fcHomeCount(n) - fcHomeCount(s) > (m[2] === 12 ? 1 : 0)) auto++;
      ok(n.moves === s.moves + 1, `${level} deal ${i}: ${moved} card(s) and the cards that follow home are one move`);
      s = n;
    }
  }
  ok(auto > 0 && (group > 0 || level === "expert"), `${level}: the lines move groups (${group}) and send cards home by themselves (${auto})`);
}

/* 4. */
for (const level of FC_PLAY_LEVELS) {
  const game = freecellV8Game(level);
  const seed = 3;
  const line = lineOf(level, seed).map((m) => mv(FC_INPUT_MOVE, m[0], m[1], m[2]));
  const clean = play(level, seed, line, 20);
  ok(!(game.inputRanges ?? []).some((r) => (r as { k: number }).k === FC_INPUT_HINT), `${level}: a hint is not an input`);
  ok(game.step(game.init(seed), { ...mv(FC_INPUT_HINT), t: 1 }).hints === undefined, `${level}: a hint in the log counts nothing`);
  ok(replayFreecellRun(seed, clean.raw, FC_REV_COSTS, levelArg(level)).score === 200, `${level}: deal ${seed}'s line replays to 200`);
  ok(fcButtonsOf(game.init(0)) === FC_BUTTONS && fcButtonsOf(game.init(0), true) === FC_PRACTICE_BUTTONS, `${level}: the Hint button is Practice's alone`);
}

/* 5. */
let runs = 0;
for (const level of FC_PLAY_LEVELS) {
  for (let i = 0; i < 40; i++) {
    let s = freecellV8Game(level).init(i);
    for (const m of lineOf(level, i)) {
      for (const [from, col] of s.cols.entries()) for (let k = fcRunStart(col); k < col.length - 1; k++) {
        const need = fcStorage(s, col.length - k)!;
        for (const [to, dest] of s.cols.entries()) {
          if (to === from || !dest.length) continue;
          if (!fcStacks(col[k]!, dest[dest.length - 1]!)) continue;
          runs++;
          ok((fcApply(s, from, k, to) !== null) === (need.need <= need.free), `${level} deal ${i}: the preview (${need.need} needed, ${need.free} free) agrees with the move`);
        }
      }
      s = fcApply(s, m[0], m[1], m[2])!;
    }
  }
}
ok(runs > 100, `the preview was compared on ${runs} runs of cards`);
ok(fcStorage(freecellV8Game("normal").init(0), 1) === null, "a single card needs no preview");

/* 6. */
const depth = FC_PLAY_LEVELS.map((level) => {
  let sum = 0;
  let n = 0;
  for (let i = 0; i < fcV8Bank(level).length; i++) for (const col of freecellV8Game(level).init(i).cols) col.forEach((card, k) => {
    if (card % 13 > 1) return;
    sum += col.length - 1 - k;
    n++;
  });
  return sum / n;
});
const pars = FC_PLAY_LEVELS.map((level) => fcV8Bank(level).reduce((a, [, p]) => a + p, 0) / fcV8Bank(level).length);
console.log(`  cards above an Ace or Two, mean: ${FC_PLAY_LEVELS.map((l, i) => `${l} ${depth[i]!.toFixed(2)}`).join(", ")}; mean par ${FC_PLAY_LEVELS.map((l, i) => `${l} ${pars[i]!.toFixed(1)}`).join(", ")}`);
ok(depth.every((d) => d > 0.5), "every level buries its low cards");
ok(depth[0]! < depth[1]! && depth[0]! < depth[2]! && depth[0]! < depth[3]!, "Easy's Aces and Twos lie nearest the front");

/* 7. */
ok(fcOlderStampsSum() === "1d6067d8", "freecellRev 1 to 7 replay and score as they did on main");
ok((withDealOptions({ pins: ["freecellPreCosts"] }, () => generatePuzzle("freecell", {})) as { freecellRev?: number }).freecellRev === 7, "the pin freecellPreCosts deals freecellRev 7");

console.log(failures.length ? `FAIL freecell-costs-check: ${failures.length} of ${assertions}` : `PASS freecell-costs-check: ${assertions} assertions`);
process.exit(failures.length ? 1 : 0);
