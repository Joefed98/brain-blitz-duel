/**
 * The arcade scoring standard (29 Oct 2026, docs/arcade-standard/snake.md): Meteor (`snake`), snakeRev 12 since 1 Nov 2026
 * (snakeRev 11's parts, the core counting a gold star as 2 stars and full at 28).
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): the entry moved to the dealt
 * stamp, snakeRev 13 (the edges wrap, the core full at 36 core stars), then snakeRev 14 (rocks in three sizes; the same
 * parts), then snakeRev 15 (stage 3, 16 Nov 2026: the first crash forgiven; the same parts).
 *
 * snakeRev 18 (22 Dec 2026, the bright tail and its loops: stars 140, gold stars 40, enclosed stars 20) had `entry` until
 * snakeRev 19 (31 Dec 2026, the rush: stars 150, gold stars 50), which has it below; meteor-loops-check keeps proving 18.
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
import { isMeteorRush, METEOR_RUSH_STD_SPEC, meteorRushFor, meteorRushParts, SNAKE_REV_RUSH, type SnakeRushState } from "../../src/lib/arcade/meteorRush";
import { METEOR_RUSH_LEVELS, RUSH_GOLD_MAX, RUSH_WORTH_MAX, RUSH_WORTH_MIN } from "../../src/lib/arcade/meteorRushTuning";
import { snakeLoopsParts, SNAKE_REV_LOOPS } from "../../src/lib/arcade/snakeLoops";
import { LEVELS } from "../../src/lib/levels/levels";
import { readRushWitnesses } from "../meteor-rush-deal";
import { proveRush } from "../meteor-rush-oracle";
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

const start = (seed: number) => meteorRushFor("normal").init(seed) as SnakeRushState;
const live = meteorRushFor("normal");
const NORMAL = METEOR_RUSH_LEVELS.normal;
/** A run that lasted the clock with these worths taken. */
const ended = (worth: number, goldWorth = 0): SnakeRushState => {
  const s = start(1);
  return { ...s, acted: 1, tick: SNAKE_RUN_TICKS, eaten: Math.ceil(worth / RUSH_WORTH_MAX), ru: { ...s.ru, worth, goldWorth } };
};

export const entry: StdEntry = {
  type: "snake",
  field: "snakeRev",
  rev: SNAKE_REV_RUSH,
  parts: METEOR_RUSH_STD_SPEC.parts,
  spec: METEOR_RUSH_STD_SPEC,
  liveSpec: true,
  // Real runs: a proved deal at each level, its stored run through the server's grade (meteor-rush-deal-check has all 960).
  perfect: () =>
    LEVELS.map((level) => {
      const w = readRushWitnesses().witnesses.find((x) => x.level === level)!;
      const game = meteorRushFor(level);
      let s = game.init(w.seed);
      const at = new Map(w.events.map((e) => [e.t, e]));
      while (!game.isOver(s)) s = game.step(s, at.get(s.tick + 1) ?? null);
      const parts = meteorRushParts(s)!;
      return {
        label: `${level} deal ${w.seed}'s stored run through the server replay`,
        score: proveRush(level, w.seed, w.events).score,
        parts: Object.fromEntries(parts.map((p) => [p.key, p.points])),
        partMaxes: Object.fromEntries(parts.map((p) => [p.key, p.max])),
      };
    }),
  played: () => [{ label: "one turn and no star", score: live.score(ended(0)), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: live.score(live.init(12)) }],
  core: { fullAt: NORMAL.starsFull / RUSH_WORTH_MIN, at: (n) => ended(n * RUSH_WORTH_MIN), parts: meteorRushParts },
  older: () =>
    !isMeteorRush(snakeGameFor(SNAKE_REV_LOOPS).init(1)) && meteorRushParts(snakeGameFor(SNAKE_REV_LOOPS).init(1)) === null && snakeLoopsParts(snakeGameFor(SNAKE_REV_LOOPS).init(1)) !== null &&
    snakeLoopsParts(snakeGameFor(SNAKE_REV_OVERCHARGE).init(1)) === null,
  extra(ok) {
    ok(live.score(ended(NORMAL.starsFull, NORMAL.goldFull)) === 200, "snake: 12,000 of star worth and 3,000 of gold worth are 200");
    ok(live.score(ended(NORMAL.starsFull * 2, NORMAL.goldFull * 2)) === 200, "snake: more of each pays no more");
    ok(live.score(ended(RUSH_WORTH_MAX)) === 5 && live.score(ended(RUSH_WORTH_MIN)) === 1 && live.score(ended(0, RUSH_GOLD_MAX)) === 13, "snake: a fresh star 5, an old one 1, a fresh gold star 13");
    const s = ended(4000, 900);
    ok(live.score({ ...s, warpsUsed: 9, ru: { ...s.ru, skims: 40 } }) === live.score(s), "snake: wormholes and skims pay nothing of their own: they save time");
  },
};
