/**
 * Minefield on the arcade scoring standard (docs/arcade-standard/minesweeper.md). Changed with Joe's approval, 13 Nov 2026:
 * this entry is for the live stamp; minesRev 1's proofs stay in cards-board-check and minefield-logic-check. Changed with
 * Joe's approval, 15 Nov 2026 (too-hard games: today's becomes Hard): the live (Normal) stamp is minesRev 3, 16 mines,
 * full speed by 29 s; minesRev 2 (20 mines, 37 s) is the Hard level, proved in minefield-logic-check and
 * logic-1-levels-check.
 * 22 Dec 2026 (docs/gameplay/games/minesweeper.md): the live (Normal) stamp is minesRev 9, minesRev 3's board on the
 * accuracy score: the entry's perfect, played and idle runs, spec and help are its own; every minesRev 3 line below stays,
 * read on minesRev 3's own states (its stored rounds still score that way).
 * 2 Jan 2027: the live (Normal) stamp is minesRev 13, the blast (a mine locks the board for 3 s and costs 15, no floor); the
 * minesRev 9 and 3 lines stay, each read on its own states.
 * minesRev 3: Safe squares 150 (a straight line on the safe squares revealed beyond the opening), No mines hit 20 (the same line,
 * only while no mine has been hit), Speed 30 (cleared only: full by 29 s on minesRev 3, 0 at the buzzer); −5 a mine hit. Total 200.
 *
 * perfect(): the oracle (the deal's own logic-solver order, scripts/cards-board-oracles.ts) on room seeds 0–39, each
 * replayed through the server's replayMinesweeperRun and split into parts by minesStdParts (what the reveal reads).
 */
import { minesGeoFor, minesParts, minesSafeFor, minesStdParts, minesweeperGameFor, MINES_CLEAN_MAX, MINES_HIT_COST, MINES_INPUT_TAP, MINES_MODE_FLAG, MINES_REV_NORMAL, MINES_BLAST_COST, MINES_REV_NORMAL_ACC, MINES_REV_NORMAL_BLAST, MINES_SPEED_MAX, MINES_STD_SPEC_BLAST, MINES_UNCLEARED_MAX, MINES_HIDDEN, type MinesState } from "../../src/lib/arcade/minesweeper";

const REV = MINES_REV_NORMAL_BLAST;
const MINES_REV_STD = REV;
const MINES_SAFE = minesSafeFor(REV);
const MINES_SPEED_FULL_TICKS = minesGeoFor(REV).speedFullTicks;
const MINES_STD_SPEC = MINES_STD_SPEC_BLAST;
// minesRev 3 states: the older score's straight line and all-or-nothing clean part.
const minesweeperGame = minesweeperGameFor(MINES_REV_NORMAL);
import { LIVE_BANDS } from "../../src/lib/arcade/liveBands";
import { replayMinesweeperRun } from "../../src/lib/duel/minesweeper";
import { PUZZLE_INSTRUCTIONS } from "../../src/lib/duel/instructions";
import { roomSeed } from "../arcade-skill-bands/games";
import { encodeOracle, minesOracle } from "../cards-board-oracles";
import type { StdEntry, StdRun } from "./entry";

const record = (s: MinesState) => Object.fromEntries((minesStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: MinesState) => Object.fromEntries((minesStdParts(s) ?? []).map((p) => [p.key, p.max]));
const SEED = roomSeed(3);
const base = minesweeperGame.init(SEED);
const firstHidden = base.open.findIndex((v) => v === MINES_HIDDEN);

export const entry: StdEntry = {
  type: "minesweeper",
  field: "minesRev",
  rev: MINES_REV_STD,
  parts: MINES_STD_SPEC.parts,
  spec: MINES_STD_SPEC,
  liveSpec: true,
  perfect(): StdRun[] {
    return Array.from({ length: 40 }, (_, n) => {
      const seed = roomSeed(n);
      const r = replayMinesweeperRun(seed, encodeOracle(seed, minesOracle(seed, 1, 1, REV), "minesweeper", REV), MINES_REV_STD);
      return { label: `the logic oracle on room seed ${n}, replayed`, score: r.score, parts: record(r.state), partMaxes: maxes(r.state) };
    });
  },
  played(): StdRun[] {
    const flag = replayMinesweeperRun(SEED, encodeOracle(SEED, [{ t: 30, k: MINES_INPUT_TAP, a: firstHidden, b: MINES_MODE_FLAG, c: 0, d: 0 }], "minesweeper", REV), MINES_REV_STD);
    return [{ label: "one flag placed and nothing revealed", score: flag.score, want: 1 }];
  },
  idle(): StdRun[] {
    return [{ label: "no input for the whole 90 s (room seed 3)", score: replayMinesweeperRun(SEED, encodeOracle(SEED, [], "minesweeper", REV), MINES_REV_STD).score }];
  },
  // The core's straight line on the squares revealed beyond the opening (room seed 3's opening): a state with one mine
  // hit, so No mines hit pays nothing, and no clear tick, so Speed pays nothing.
  core: {
    fullAt: MINES_SAFE - base.opening,
    at: (v: number): MinesState => ({ ...base, acted: 1, hits: 1, revealed: base.opening + v }),
    parts: minesStdParts,
  },
  extra(ok) {
    // No mines hit is the core's line scaled to 20, only with no hit; a hit costs 5 off the total.
    const of = MINES_SAFE - base.opening;
    for (const v of [0, 1, Math.floor(of / 2), of - 1, of]) {
      const clean = minesParts({ ...base, acted: 1, revealed: base.opening + v });
      ok(clean.clean === Math.floor((MINES_CLEAN_MAX * v) / of), `minesweeper: no mines hit at ${v} of ${of} pays ${Math.floor((MINES_CLEAN_MAX * v) / of)} (${clean.clean})`);
      const hit = minesParts({ ...base, acted: 1, revealed: base.opening + v, hits: 2 });
      ok(hit.clean === 0 && hit.penalty === 2 * MINES_HIT_COST && hit.total === hit.core - 2 * MINES_HIT_COST, `minesweeper: two mines hit cost ${2 * MINES_HIT_COST} and the clean part (${v})`);
    }
    // minesRev 9: a clear pays 150 and 20 less 5 a mine hit, nothing else off; an uncleared board never passes 130.
    const live = minesweeperGameFor(MINES_REV_NORMAL_ACC).init(SEED);
    for (const hits of [0, 1, 3, 4, 9]) {
      const p = minesParts({ ...live, acted: 1, revealed: MINES_SAFE, clearedTick: 60, hits });
      ok(p.core === 150 && p.clean === Math.max(0, MINES_CLEAN_MAX - MINES_HIT_COST * hits) && p.speed === MINES_SPEED_MAX && p.penalty === 0, `minesweeper: a clear with ${hits} mines hit loses only accuracy (${p.total})`);
      const open = minesParts({ ...live, acted: 1, revealed: MINES_SAFE - 1, hits, early: (of - 1) * minesweeperGameFor(MINES_REV_NORMAL_ACC).runTicks });
      ok(open.clean === 0 && open.speed === 0 && open.core <= MINES_UNCLEARED_MAX && open.total === open.core - MINES_HIT_COST * hits, `minesweeper: uncleared with ${hits} mines hit stays under ${MINES_UNCLEARED_MAX} (${open.total})`);
    }
    // minesRev 13 (2 Jan 2027): 15 a mine with no floor, cleared or not.
    const blast = minesweeperGameFor(REV).init(SEED);
    for (const hits of [0, 1, 2, 4, 9, 16]) {
      const p = minesParts({ ...blast, acted: 1, revealed: MINES_SAFE, clearedTick: 60, hits });
      ok(p.total === 200 - MINES_BLAST_COST * hits, `minesweeper: a clear at full speed with ${hits} mines hit is 200 less ${MINES_BLAST_COST} each (${p.total})`);
      const open = minesParts({ ...blast, acted: 1, revealed: MINES_SAFE - 1, hits, early: 0 });
      ok(open.core <= MINES_UNCLEARED_MAX && open.total === open.core - MINES_BLAST_COST * hits, `minesweeper: uncleared with ${hits} mines hit loses ${MINES_BLAST_COST} each (${open.total})`);
    }
    // Speed only on a cleared board: full by the full-by time, 0 at the buzzer, a straight line between.
    const cleared = (tick: number) => minesParts({ ...base, acted: 1, revealed: MINES_SAFE, clearedTick: tick }).speed;
    // Changed with Joe's approval, 15 Nov 2026 (too-hard games: today's becomes Hard): the speed and help lines read
    // the live stamp's own full-by time (29 s on minesRev 3; 37 s on minesRev 2, now Hard).
    ok(cleared(MINES_SPEED_FULL_TICKS) === MINES_SPEED_MAX && cleared(60) === MINES_SPEED_MAX && cleared(minesweeperGame.runTicks) === 0, `minesweeper: speed full by ${minesGeoFor(REV).speedFullTicks / 60} s, 0 at the buzzer`);
    ok(minesParts({ ...base, acted: 1, revealed: MINES_SAFE - 1, clearedTick: 0 }).speed === 0, "minesweeper: no speed without a clear");
    // The help names every part, its maximum and "Total 200."
    const help = PUZZLE_INSTRUCTIONS.minesweeper.score;
    ok(help.includes("Total 200.") && MINES_STD_SPEC.parts.every((p) => help.includes(p.label) && help.includes(String(p.max))) && help.includes(`${minesGeoFor(REV).speedFullTicks / 60} s`), `minesweeper: the help states every part and "Total 200.": ${help}`);
    ok((LIVE_BANDS.minesweeper as { std?: unknown }).std === MINES_STD_SPEC, "minesweeper: LIVE_BANDS carries the spec");
  },
};
