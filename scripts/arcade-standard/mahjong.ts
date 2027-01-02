/**
 * Mahjong Solitaire's mahjongRev 7 (26 Dec 2026, "Game changes, Arcade B"; docs/arcade-standard/mahjong.md): Pairs 144
 * (6 for each of the 24) and Speed 56 (a clear only: full by 48 s at Normal, 0 at the 75 s buzzer). `entry` is that
 * stamp's; `earlier` below keeps every proof of the stamps before.
 *
 * Mahjong Solitaire on the arcade scoring standard (mahjongRev 1, Cards & Board, 30 Oct 2026;
 * docs/arcade-standard/mahjong.md): Pairs 150 (a straight line on the 36 pairs), No shuffles 20 (the same line, only
 * while no Shuffle has been used), Speed 30 (cleared only: full by 65 s, 0 at the buzzer); −5 a Shuffle. Total 200.
 *
 * mahjongRev 2 (31 Oct 2026): the same deal and parts with Undo and Reset; rooms deal it. Rev 1 runs replay as before
 * (extra() proves the oracle at 200 on rev 1 too).
 *
 * perfect(): the oracle (the deal's own backwards-build order, scripts/cards-board-oracles.ts) on room seeds 0–39,
 * each replayed through the server's replayMahjongRun and split into parts by mahjongStdParts (what the reveal reads).
 */
import { MAHJONG_BRIDGE_SPEC, mahjongBridgeGame, MAHJONG_CLOCKS, MAHJONG_CLOCKS_SPEC, MAHJONG_REV_CLOCKS, MAHJONG_TWO_PAIRS, MAHJONG_TURTLE_SPEC, mahjongGame, mahjongGameFor, mahjongParts, mahjongStdParts, MAHJONG_CLEAN_MAX, MAHJONG_INPUT_SHUFFLE, MAHJONG_PAIRS, MAHJONG_OC_STD_SPEC, MAHJONG_REV_DEALT, MAHJONG_REV_LEVELS, MAHJONG_REV_OC, MAHJONG_REV_STD, MAHJONG_SHUFFLE_COST, MAHJONG_SPEED_FULL_TICKS, MAHJONG_SPEED_MAX, MAHJONG_STD_SPEC, type MahjongState } from "../../src/lib/arcade/mahjong"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): MAHJONG_OC_STD_SPEC, MAHJONG_REV_LEVELS and MAHJONG_REV_OC
import { LIVE_BANDS } from "../../src/lib/arcade/liveBands";
import { replayMahjongRun } from "../../src/lib/duel/mahjong";
import { withDealOptions } from "../../src/lib/duel/dealEra";
import { PUZZLE_INSTRUCTIONS } from "../../src/lib/duel/instructions";
import { gradeAnswer } from "../../src/lib/duel/gradeAnswer.server";
import { MAHJONG_TWO_DEALS } from "../../src/lib/duel/mahjongTwoDeals.server";
import { proof } from "../arcade-b/mahjong";
import { phoneAnswer, proofRun } from "../sports-gameplay/proof";
import { roomSeed } from "../arcade-skill-bands/games";
import { encodeOracle, mahjongOracle } from "../cards-board-oracles";
import type { StdEntry, StdRun } from "./entry";

const record = (s: MahjongState) => Object.fromEntries((mahjongStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: MahjongState) => Object.fromEntries((mahjongStdParts(s) ?? []).map((p) => [p.key, p.max]));
const SEED = roomSeed(3);
// Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): rooms deal mahjongRev 4, mahjongRev 2's deal, play and parts with one Overcharge window; the entry follows the dealt stamp.
const LIVE = MAHJONG_REV_OC;
const base = mahjongGameFor(LIVE).init(SEED); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)

const TWO_SEED = MAHJONG_TWO_DEALS.normal[3]!;
/** mahjongRev 8 (2 Jan 2027): rev 7's proof on the level's own clock. */
const live: typeof proof = {
  ...proof, rev: MAHJONG_REV_CLOCKS, spec: MAHJONG_CLOCKS_SPEC, game: (level) => mahjongBridgeGame(level, MAHJONG_REV_CLOCKS),
  puzzle: (level, seed) => ({ ...proof.puzzle(level, seed), mahjongRev: MAHJONG_REV_CLOCKS, timeLimitMs: MAHJONG_CLOCKS[level].seconds * 1000 + 3000 }) as ReturnType<typeof proof.puzzle>,
};
const twoGame = mahjongBridgeGame("normal", MAHJONG_REV_CLOCKS);
const twoBase = twoGame.init(TWO_SEED);
const twoScore = (taps: number) => {
  const puzzle = live.puzzle("normal", TWO_SEED);
  return gradeAnswer(puzzle, phoneAnswer(live, "normal", puzzle, live.oracle("normal", TWO_SEED)!.slice(0, taps)).raw, 0).score;
};

export const entry: StdEntry = {
  type: "mahjong",
  field: "mahjongRev",
  rev: MAHJONG_REV_CLOCKS,
  before: 7,
  parts: MAHJONG_CLOCKS_SPEC.parts,
  spec: MAHJONG_CLOCKS_SPEC,
  liveSpec: true,
  perfect: (): StdRun[] =>
    MAHJONG_TWO_DEALS.normal.slice(0, 40).map((seed) => {
      const r = proofRun(live, "normal", seed);
      return { label: `the clearing order on dealt seed ${seed}, through the server's grade`, score: r.flagged || !r.legal ? -1 : r.score, parts: record(r.state), partMaxes: maxes(r.state) };
    }),
  played: (): StdRun[] => [
    { label: "one tile selected and nothing taken away", score: twoScore(1), want: 1 },
    { label: "one pair taken away", score: twoScore(2), want: 6 },
  ],
  idle: (): StdRun[] => [{ label: `no input for the whole 90 s (dealt seed ${TWO_SEED})`, score: twoScore(0) }],
  core: { fullAt: MAHJONG_TWO_PAIRS, at: (v: number): MahjongState => ({ ...twoBase, acted: 1, pairs: v }), parts: mahjongStdParts },
  extra(ok) {
    const speed = (tick: number) => mahjongParts({ ...twoBase, acted: 1, pairs: MAHJONG_TWO_PAIRS, clearedTick: tick }).speed;
    ok(speed(MAHJONG_CLOCKS.normal.speedFullS * 60) === 56 && speed(MAHJONG_CLOCKS.normal.seconds * 60) === 0, "mahjong rev 8: speed full by 48 s, 0 at the 90 s buzzer");
    ok(mahjongParts({ ...twoBase, acted: 1, pairs: MAHJONG_TWO_PAIRS - 1 }).speed === 0, "mahjong rev 8: no speed without a clear");
    const help = PUZZLE_INSTRUCTIONS.mahjong.score;
    ok(help.includes("Total 200.") && MAHJONG_CLOCKS_SPEC.parts.every((p) => help.includes(p.label) && help.includes(String(p.max))) && help.includes("48 s") && !help.includes("shuffles"), `mahjong rev 8: the help states every part and "Total 200.": ${help}`);
  },
};

export const earlier: StdEntry = {
  type: "mahjong",
  field: "mahjongRev",
  rev: LIVE, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
  before: MAHJONG_REV_LEVELS, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): mahjongRev 3 is the stamp before (the levels' deal; Normal played rev 2)
  parts: MAHJONG_OC_STD_SPEC.parts, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
  spec: MAHJONG_OC_STD_SPEC, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
  liveSpec: true,
  perfect(): StdRun[] {
    return Array.from({ length: 40 }, (_, n) => {
      const seed = roomSeed(n);
      const r = replayMahjongRun(seed, encodeOracle(seed, mahjongOracle(seed), "mahjong", LIVE), LIVE); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
      return { label: `the build-order oracle on room seed ${n}, replayed`, score: r.score, parts: record(r.state), partMaxes: maxes(r.state) };
    });
  },
  played(): StdRun[] {
    // One tap on a free tile (a selection) and nothing taken away.
    const tap = replayMahjongRun(SEED, encodeOracle(SEED, [{ ...mahjongOracle(SEED, 30)[0]! }], "mahjong", LIVE), LIVE); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
    // A Shuffle and nothing else: −5 from nothing, still 1 for playing.
    const shuffle = replayMahjongRun(SEED, encodeOracle(SEED, [{ t: 20, k: MAHJONG_INPUT_SHUFFLE, a: 0, b: 0, c: 0, d: 0 }], "mahjong", LIVE), LIVE); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
    return [
      { label: "one tile selected and nothing taken away", score: tap.score, want: 1 },
      { label: "one Shuffle and nothing taken away", score: shuffle.score, want: 1 },
    ];
  },
  idle(): StdRun[] {
    return [{ label: "no input for the whole 2 minutes (room seed 3)", score: replayMahjongRun(SEED, encodeOracle(SEED, [], "mahjong", LIVE), LIVE).score }]; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
  },
  // The core's straight line on pairs: a state with one Shuffle, so No shuffles pays nothing, and no clear tick.
  core: {
    fullAt: MAHJONG_PAIRS,
    at: (v: number): MahjongState => ({ ...base, acted: 1, shuffles: 1, pairs: v }),
    parts: mahjongStdParts,
  },
  extra(ok) {
    for (const v of [0, 1, 18, 35, 36]) {
      const clean = mahjongParts({ ...base, acted: 1, pairs: v });
      ok(clean.clean === Math.floor((MAHJONG_CLEAN_MAX * v) / MAHJONG_PAIRS), `mahjong: no shuffles at ${v} pairs pays ${Math.floor((MAHJONG_CLEAN_MAX * v) / MAHJONG_PAIRS)} (${clean.clean})`);
      const shuffled = mahjongParts({ ...base, acted: 1, pairs: v, shuffles: 3 });
      ok(shuffled.clean === 0 && shuffled.penalty === 3 * MAHJONG_SHUFFLE_COST && shuffled.total === shuffled.core - 3 * MAHJONG_SHUFFLE_COST, `mahjong: three Shuffles cost ${3 * MAHJONG_SHUFFLE_COST} and the no-shuffle part (${v})`);
    }
    const cleared = (tick: number) => mahjongParts({ ...base, acted: 1, pairs: MAHJONG_PAIRS, clearedTick: tick }).speed;
    ok(cleared(MAHJONG_SPEED_FULL_TICKS) === MAHJONG_SPEED_MAX && cleared(60) === MAHJONG_SPEED_MAX && cleared(mahjongGame.runTicks) === 0, "mahjong: speed full by 65 s, 0 at the buzzer");
    ok(mahjongParts({ ...base, acted: 1, pairs: MAHJONG_PAIRS - 1 }).speed === 0, "mahjong: no speed without a clear");
    for (let n = 0; n < 10; n++) {
      const seed = roomSeed(n);
      const r1 = replayMahjongRun(seed, encodeOracle(seed, mahjongOracle(seed), "mahjong", MAHJONG_REV_STD), MAHJONG_REV_STD);
      ok(r1.score === 200 && mahjongStdParts(r1.state)?.length === 3, `mahjong: rev 1's oracle still scores 200 in parts on room seed ${n} (${r1.score})`);
    }
    ok(mahjongGame.init(SEED).face.join() === base.face.join(), "mahjong: rev 2 deals rev 1's stack");
    // mahjongRev 6 (22 Dec 2026, docs/gameplay/games/mahjong.md): rooms deal keystones and bridges; the parts above are the stamps before, whose help the pin keeps.
    const help6 = withDealOptions({ pins: ["arcadePreB"] }, () => PUZZLE_INSTRUCTIONS.mahjong.score);
    ok(help6.includes("Total 200.") && MAHJONG_BRIDGE_SPEC.parts.every((p) => help6.includes(p.label) && help6.includes(String(p.max))) && help6.includes("65 s") && !help6.includes("shuffles"), `mahjong rev 6: the help states every part and "Total 200.": ${help6}`);
    const help = withDealOptions({ pins: ["mahjongPreBridges"] }, () => PUZZLE_INSTRUCTIONS.mahjong.score);
    ok(help.includes("Total 200.") && MAHJONG_STD_SPEC.parts.every((p) => help.includes(p.label) && help.includes(String(p.max))) && help.includes("65 s"), `mahjong: the help states every part and "Total 200.": ${help}`);
    ok((LIVE_BANDS.mahjong as { std?: unknown }).std === MAHJONG_CLOCKS_SPEC && JSON.stringify(MAHJONG_TURTLE_SPEC.parts) === JSON.stringify(MAHJONG_OC_STD_SPEC.parts) && JSON.stringify(MAHJONG_OC_STD_SPEC.parts) === JSON.stringify(MAHJONG_STD_SPEC.parts), "mahjong: LIVE_BANDS carries rev 8's spec (Turtle keeps rev 4 and rev 2 parts)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
  },
};
