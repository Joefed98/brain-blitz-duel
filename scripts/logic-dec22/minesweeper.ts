import assert from "node:assert/strict";

import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import {
  minesBoard, minesGeoFor, minesNeighbours, minesNumbers, minesParts, minesSolve, minesweeperGameFor, MINES_FLAG, MINES_INPUT_TAP, MINES_MODE_FLAG, MINES_MODE_REVEAL, MINES_REV_EASY_ACC,
  MINES_REV_EXPERT_ACC, MINES_REV_HARD_ACC, MINES_REV_NORMAL_ACC, MINES_UNCLEARED_MAX, type MinesState,
} from "../../src/lib/arcade/minesweeper";
import { replayMinesweeperRun } from "../../src/lib/duel/minesweeper";
import type { MinesweeperPuzzleData } from "../../src/lib/duel/types";
import { bot } from "../arcade-skill-bands/bots/minesweeper";
import { Human } from "../arcade-skill-bands/human";
import { encodeOracle } from "../cards-board-oracles";
import type { Dec22Case, Dec22Spec } from "./kit";

const REV = { easy: MINES_REV_EASY_ACC, normal: MINES_REV_NORMAL_ACC, hard: MINES_REV_HARD_ACC, expert: MINES_REV_EXPERT_ACC } as const;
/** The page's table: columns, rows, mines, seconds, opening from and to, full speed by. */
const TABLE = { easy: [8, 12, 9, 90, 25, 40, 22], normal: [10, 16, 16, 90, 20, 60, 37], hard: [10, 16, 26, 90, 12, 24, 49], expert: [10, 16, 40, 105, 6, 12, 69] } as const;

const P = (p: unknown) => p as MinesweeperPuzzleData & { minesRev: number };
/** The solver's own order after the opening: one safe square a step. */
function proof(p: ReturnType<typeof P>) {
  const g = minesGeoFor(p.minesRev);
  const board = minesBoard(p.seed, p.minesRev);
  return { g, board, ...minesSolve(board.mines, board.start, g.count, g) };
}
const tap = (t: number, a: number, b = MINES_MODE_REVEAL): ArcadeInputEvent => ({ t, k: MINES_INPUT_TAP, a, b, c: 0, d: 0 });
/** Taps spread evenly so the last falls on `endTick`. */
const spread = (cells: readonly (readonly [number, number])[], endTick: number) => cells.map(([a, b], i) => tap(Math.max(i + 1, Math.floor((endTick * (i + 1)) / cells.length)), a, b));
const run = (p: ReturnType<typeof P>, events: ArcadeInputEvent[]) => encodeOracle(p.seed, events, "minesweeper", p.minesRev);
const opens = (p: ReturnType<typeof P>): [number, number][] => proof(p).steps.slice(1).map((s) => [s[0]!, MINES_MODE_REVEAL]);

/** A number with a mine, wholly covered but for itself, where flags on safe squares make tapping it open two mines. */
function badChord(p: ReturnType<typeof P>): { number: number; flags: number[] } | null {
  const { g, board } = proof(p);
  const start = minesweeperGameFor(p.minesRev).init(p.seed);
  const nums = minesNumbers(board.mines, g);
  for (let c = 0; c < g.cells; c++) {
    if (start.open[c] !== 1 || nums[c]! < 2) continue;
    const covered = minesNeighbours(c, g).filter((n) => start.open[n] === 0);
    const safe = covered.filter((n) => !board.mines[n]);
    if (safe.length >= nums[c]!) return { number: c, flags: safe.slice(0, nums[c]!) };
  }
  return null;
}

export const spec: Dec22Spec = {
  type: "minesweeper",
  stamp: (level) => ({ minesRev: REV[level], minesHoldRev: 1 }),
  secret: [],
  seeds: 250,
  prove(puzzle, level) {
    const p = P(puzzle);
    const { g, board, solved, steps } = proof(p);
    assert.deepEqual([g.cols, g.rows, g.count, g.runTicks / 60, g.openMin, g.openMax, g.speedFullTicks / 60], [...TABLE[level]]);
    assert.equal(board.mines.filter(Boolean).length, g.count);
    assert.ok(solved, "cleared by logic from the exact opening");
    const start = minesweeperGameFor(p.minesRev).init(p.seed);
    const opening = start.open.flatMap((v, c) => (v ? [c] : []));
    assert.deepEqual([...steps[0]!].sort((a, b) => a - b), opening, "the proof starts from the squares the player is given");
    assert.ok(opening.length >= g.openMin && opening.length <= g.openMax && opening.every((c) => !board.mines[c]));
    assert.ok(g.speedFullTicks / (steps.length - 1) >= 20, "a third of a second or more a tap for the clean route");
  },
  perfect(puzzle) {
    const p = P(puzzle);
    return [{ answer: run(p, spread(opens(p), minesGeoFor(p.minesRev).speedFullTicks)), atMs: 0 }];
  },
  cases(puzzle) {
    const p = P(puzzle);
    const { g, board } = proof(p);
    const mines = board.mines.flatMap((m, c) => (m ? [c] : []));
    const all = opens(p);
    const cleared = (hits: number, end = g.speedFullTicks): string => run(p, spread([...mines.slice(0, hits).map((m) => [m, MINES_MODE_REVEAL] as [number, number]), ...all], end));
    const step = (answer: string) => [{ answer, atMs: 0 }];
    const out: Dec22Case[] = [];
    for (const [hits, score] of [[1, 195], [2, 190], [4, 180], [6, 180]] as const) out.push({ name: `cleared at full speed with ${hits} mines hit scores ${score}`, steps: step(cleared(hits)), score, finished: true });
    out.push({ name: "halfway from full speed to the buzzer pays half the speed", steps: step(cleared(0, (g.speedFullTicks + g.runTicks) / 2)), score: (s) => s >= 184 && s <= 186, finished: true });
    const flagged = [...mines.map((m) => [m, MINES_MODE_FLAG] as [number, number]), ...all];
    out.push({ name: "flagging every mine first is worth nothing extra", steps: step(run(p, spread(flagged, g.speedFullTicks))), score: 200, finished: true });
    // Unfinished: the share of 120 beyond the opening, up to 10 for early, less 5 a hit, by the page's sum.
    const half = all.slice(0, all.length >> 1);
    for (const hits of [0, 3]) {
      const events = spread([...mines.slice(0, hits).map((m) => [m, MINES_MODE_REVEAL] as [number, number]), ...half], g.runTicks / 2);
      const s = replayMinesweeperRun(p.seed, run(p, events), p.minesRev).state as MinesState;
      const of = g.cells - g.count - s.opening;
      const got = s.revealed - s.opening;
      out.push({ name: `half the taps by half time with ${hits} hits is the share, a little for early, less the hits`, steps: step(run(p, events)), score: (v) => {
        const share = Math.floor((120 * got) / of) - 5 * hits;
        return v >= Math.max(1, share + Math.floor((5 * got) / of)) && v <= Math.max(1, share + 10);
      }, finished: false });
    }
    out.push({ name: "one hit and nothing opened scores no more than a point (the free opening pays nothing)", steps: step(run(p, [tap(30, mines[0]!)])), score: 1, finished: false });
    out.push({ name: "all but the last tap stays under a clear", steps: step(run(p, spread(all.slice(0, -1), 600))), score: (s) => s > 0 && s <= MINES_UNCLEARED_MAX, finished: false });
    return out;
  },
  extra(banks, check) {
    check("a wrong flag makes a tapped number hit more than one mine in one action, and each counts once", () => {
      let seen = 0;
      for (const p of [...banks.hard, ...banks.expert].map(P)) {
        const bad = badChord(p);
        if (!bad) continue;
        const events = [...bad.flags.map((f, i) => tap(30 + i * 20, f, MINES_MODE_FLAG)), tap(400, bad.number)];
        const r = replayMinesweeperRun(p.seed, run(p, events), p.minesRev);
        const around = minesNeighbours(bad.number, minesGeoFor(p.minesRev)).filter((n) => minesBoard(p.seed, p.minesRev).mines[n]);
        assert.equal(r.hits, around.length);
        assert.ok(r.hits >= 2 && r.chords === 1);
        for (const f of bad.flags) assert.equal((r.state as MinesState).open[f], MINES_FLAG, "a flag protects its square");
        seen++;
      }
      assert.ok(seen >= 20, `seen on ${seen} boards`);
    });
    check("opening more, opening sooner and hitting fewer mines never score less", () => {
      const base = minesweeperGameFor(REV.hard).init(P(banks.hard[0]).seed);
      const g = minesGeoFor(REV.hard);
      const of = g.cells - g.count - base.opening;
      let before = -1;
      for (let got = 0; got <= of; got++)
        for (const at of [g.runTicks, 1]) {
          const s = { ...base, acted: 1, revealed: base.opening + got, early: got * (g.runTicks - at), clearedTick: got === of ? g.runTicks : 0 };
          const { total } = minesParts(s);
          assert.ok(at !== g.runTicks || total >= before - 10);
          if (at === g.runTicks) before = total;
          assert.ok(got === of ? total >= 150 : total <= MINES_UNCLEARED_MAX);
          assert.ok(minesParts({ ...s, hits: 1 }).total < total);
        }
    });
    check("simulated strong players, reading only what the screen shows, reach 200 at every level", () => {
      for (const level of ["easy", "normal", "hard", "expert"] as const) {
        const scores = banks[level].slice(0, 40).map(P).map((p) => {
          const events = bot({ game: minesweeperGameFor(p.minesRev), seed: p.seed, rev: p.minesRev, human: new Human("minesweeper", p.seed, "elite") }).events ?? [];
          return replayMinesweeperRun(p.seed, run(p, events), p.minesRev).score;
        });
        console.log(`  minesweeper ${level}: the elite bot reaches 200 on ${scores.filter((s) => s === 200).length} of 40`);
        assert.ok(scores.includes(200), level);
      }
    });
  },
};
