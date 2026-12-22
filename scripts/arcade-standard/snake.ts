/**
 * The arcade scoring standard (29 Oct 2026, docs/arcade-standard/snake.md): Meteor (`snake`), snakeRev 12 since 1 Nov 2026
 * (snakeRev 11's parts, the core counting a gold star as 2 stars and full at 28).
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): the entry moved to the dealt
 * stamp, snakeRev 13 (the edges wrap, the core full at 36 core stars), then snakeRev 14 (rocks in three sizes; the same
 * parts), then snakeRev 15 (stage 3, 16 Nov 2026: the first crash forgiven; the same parts).
 *
 * snakeRev 18 (22 Dec 2026, the bright tail and its loops) is `entry` below: stars 140, gold stars 40, enclosed stars 20.
 *
 * perfect(): a true perfect run would eat each of the 7 gold stars on the first tick it can be eaten, which the board
 * cannot be planned (each appears on its own square, wherever the meteor is), so the run's final state is built the way the sim
 * reaches it: a real snakeRev 12 world (room seed 0), a played run (`acted`) that survived the clock with the core's full
 * count of stars, every gold star eaten with its whole life left (goldLeft = 7 × its life, what eating each on its first
 * tick adds), the combo, lane-ride and warp counters at their caps. It is scored by the sim's own scoring function
 * (snakeStdGame.score) and broken into parts by snakeStdParts, the function the reveal and grading read.
 */
import { roomSeed } from "../arcade-skill-bands/games";
import {
  snakeGameFor,
  snakeStdParts,
  SNAKE_REV_OVERCHARGE, // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
  SNAKE_RUN_TICKS,
  SNAKE_STD_CAPS,
  SNAKE_STD_CORE_MAX,
  SNAKE_V13_CORE_STARS,
  SNAKE_STD_LANE_POINTS,
  SNAKE_STD_WARP_POINTS,
  type SnakeState,
} from "../../src/lib/arcade/snake";
import { isSnakeLoops, snakeLoopsFor, snakeLoopsParts, SNAKE_LOOPS_STD_SPEC, SNAKE_REV_LOOPS, type SnakeLoopsState } from "../../src/lib/arcade/snakeLoops";
import { LOOP_ENCLOSE_POINTS, LOOP_GOLDS_FULL, LOOP_STARS_FULL } from "../../src/lib/arcade/snakeLoopsTuning";
import { LEVELS } from "../../src/lib/levels/levels";
import { readLoopsWitnesses } from "../meteor-loops-deal";
import { proveLoops } from "../meteor-loops-oracle";
import type { StdEntry, StdRun } from "./entry";

/** The entry as it stood on snakeRev 17; kept for the rounds stored on snakeRev 11 to 17. */
export const earlier: StdEntry = {
  type: "snake",
  field: "snakeRev",
  rev: SNAKE_REV_OVERCHARGE, // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
  parts: [
    { key: "core", label: `Stars eaten, a gold star counting 2 (straight line, full at ${SNAKE_V13_CORE_STARS})`, max: SNAKE_STD_CORE_MAX },
    { key: "gold", label: "Gold stars (7 dealt, full at 60 % of their whole worth, falling to 0 as it fades)", max: SNAKE_STD_CAPS.gold }, // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
    { key: "combo", label: "Combos (2 a star from the third in a row, each within 3 s, full at 10)", max: SNAKE_STD_CAPS.combo }, // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
    { key: "lane", label: "Lane rides (2 a ride of 10 squares in a row along a lane, full at 5)", max: SNAKE_STD_CAPS.lane }, // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16)
    { key: "warp", label: "Warp stars (+2 a star within 2 s of a wormhole trip)", max: SNAKE_STD_CAPS.warp },
  ],
  perfect(): StdRun[] {
    const game = snakeGameFor(SNAKE_REV_OVERCHARGE); // Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
    const start = game.init(roomSeed(0)) as SnakeState;
    const life = start.goldLife!;
    const golds = start.golds!.length;
    const final: SnakeState = {
      ...start,
      acted: 1,
      tick: SNAKE_RUN_TICKS,
      endedTick: SNAKE_RUN_TICKS,
      eaten: SNAKE_V13_CORE_STARS,
      goldsEaten: golds,
      goldLeft: golds * life,
      comboPts: SNAKE_STD_CAPS.combo,
      laneRides: SNAKE_STD_CAPS.lane / SNAKE_STD_LANE_POINTS,
      warpPts: SNAKE_STD_CAPS.warp,
      warpsUsed: SNAKE_STD_CAPS.warp / SNAKE_STD_WARP_POINTS,
    };
    const score = game.score(final);
    return [{ label: "a built final state, the sim's score", score, parts: { ...snakeStdParts(final) } }];
  },
};

const live = snakeLoopsFor("normal");
const start = (seed: number) => live.init(seed) as SnakeLoopsState;
const ended = (eaten: number, golds = 0, enclosed = 0): SnakeLoopsState => {
  const s = start(1);
  return { ...s, acted: 1, tick: SNAKE_RUN_TICKS, eaten, goldsEaten: golds, lp: { ...s.lp, enclosed } };
};

export const entry: StdEntry = {
  type: "snake",
  field: "snakeRev",
  rev: SNAKE_REV_LOOPS,
  parts: SNAKE_LOOPS_STD_SPEC.parts,
  spec: SNAKE_LOOPS_STD_SPEC,
  liveSpec: true,
  // Real runs: a proved deal at each level, its stored run through the server's grade (meteor-loops-deal-check has all 480).
  perfect: () =>
    LEVELS.map((level) => {
      const w = readLoopsWitnesses().witnesses.find((x) => x.level === level)!;
      let s = snakeLoopsFor(level).init(w.seed);
      const at = new Map(w.events.map((e) => [e.t, e]));
      while (!snakeLoopsFor(level).isOver(s)) s = snakeLoopsFor(level).step(s, at.get(s.tick + 1) ?? null);
      const parts = snakeLoopsParts(s)!;
      return {
        label: `${level} deal ${w.seed}'s stored run through the server replay`,
        score: proveLoops(level, w.seed, w.events).score,
        parts: Object.fromEntries(parts.map((p) => [p.key, p.points])),
        partMaxes: Object.fromEntries(parts.map((p) => [p.key, p.max])),
      };
    }),
  played: () => [{ label: "one turn and no star", score: live.score(ended(0)), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: live.score(live.init(12)) }],
  core: { fullAt: LOOP_STARS_FULL, at: ended, parts: snakeLoopsParts },
  older: () => !isSnakeLoops(snakeGameFor(SNAKE_REV_OVERCHARGE).init(1)) && snakeLoopsParts(snakeGameFor(SNAKE_REV_OVERCHARGE).init(1)) === null,
  extra(ok) {
    ok(live.score(ended(LOOP_STARS_FULL, LOOP_GOLDS_FULL, LOOP_ENCLOSE_POINTS)) === 200, "snake: 35 stars, 8 gold and 20 circled are 200");
    ok(live.score(ended(LOOP_STARS_FULL + 30, LOOP_GOLDS_FULL + 5, LOOP_ENCLOSE_POINTS + 40)) === 200, "snake: more of each pays no more");
    ok(live.score(ended(1)) === 4 && live.score(ended(1, 1)) === 9 && live.score(ended(1, 1, 2)) === 11, "snake: a star 4, a gold star 5, a circled star 1 more");
    const s = ended(10, 2, 3);
    ok(live.score({ ...s, warpsUsed: 9, lp: { ...s.lp, wraps: 9, empties: 9, captures: 5 } }) === live.score(s), "snake: wormholes, edges, empty loops and loops themselves pay nothing of their own");
  },
};
