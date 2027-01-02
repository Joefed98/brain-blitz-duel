/**
 * The practice challenge catalogue (wave 2, train C, C1b; docs/challenges/catalogue.md is its live copy): 261
 * challenges over the 92 active games, from the draft Joe reviewed on 10 Nov 2026. Data only, shared by the phone (the
 * lists) and the server (the checker, src/lib/challenges/challenges.server.ts). Every number here is proved against the
 * live game by practice-goals-check (scripts/practice-challenge-numbers.ts): a retune that moves one fails it.
 *
 * Levels: only Classic is live in wave 2 (LIVE_CHALLENGE_LEVELS); the Hard and Expert ones wait for wave 3.5's levels.
 * Coins: 17 Classic challenges pay 100 (live now); 13 Hard pay 100 and 9 Expert 250 once their level is live. The
 * other 222 pay nothing and show no reward (every one counts towards the Challenger badges, C2).
 *
 * Kinds (the shapes the first 40 used, kept for them and for every challenge that fits one exactly):
 *   part   an arcade standard part (ARCADE_STANDARD) at its maximum, read from the stored reveal line;
 *   bonus  a standard puzzle's finish with its bonus (extra.parts.efficiency) at the maximum;
 *   speed  the same finish with its speed points (extra.parts.speed) at the maximum (finished by the "full by" time);
 *   score  one run scoring `score` or more;
 *   check  every condition in `all` holds in one graded run (fields of the stored extra, reveal lines and tiles).
 */
import { LEVEL_PACE } from "./levelPace.data";
import type { PuzzleType } from "./types";

export type ChallengeLevel = "classic" | "hard" | "expert";
export type ChallengeStyle =
  | "finish"
  | "clean"
  | "par"
  | "speed"
  | "streak"
  | "combo"
  | "fullset"
  | "target"
  | "maxout"
  | "bigscore"
  | "perfect";
export type CmpOp = "eq" | "gte" | "lte" | "lt" | "gt";

/** One condition on a graded run (score, isCorrect, reactionAvgMs and the stored extra). */
export type ChallengeCond =
  /** A puzzle on the scoring standard that finished (extra.standard 1, extra.parts.kind "finish"). */
  | { c: "finish" }
  /** The stored score. */
  | { c: "score"; op: CmpOp; v: number }
  /** The result's isCorrect. */
  | { c: "correct" }
  /** The result's reactionAvgMs. */
  | { c: "avgMs"; op: CmpOp; v: number }
  /** A number (or boolean, as 1 / 0) in the stored extra at a dotted path, against a number or another path ("@a.b"). */
  | { c: "field"; path: string; op: CmpOp; v: number | string }
  /** The length of an array in the stored extra. */
  | { c: "len"; path: string; op: CmpOp; v: number }
  /** Every entry of an array in the stored extra is true (and there is at least one). */
  | { c: "all"; path: string }
  /** An arcade standard part's points, from its stored reveal line "<label>: … → n of m". */
  | { c: "line"; label: string; op: CmpOp; v: number }
  /** An arcade standard part at its maximum `max` (the stored line's "of m" must be `max`). */
  | { c: "full"; label: string; max: number }
  /** An arcade reveal tile's leading whole number (extra.reveal.tiles). */
  | { c: "tile"; label: string; op: CmpOp; v: number }
  /**
   * From a stamp on: `then` when the stored extra's `path` (a version stamp) is at least `from`, else `before` (the
   * older stamps' rule). Apex's "Two hundred club" (15 Nov 2026): racingRev 4's stored pace10, older stamps' Pace line.
   */
  | { c: "since"; path: string; from: number; then: ChallengeCond; before: ChallengeCond };

export type ChallengeGoal =
  | { kind: "part"; label: string; max: number }
  | { kind: "bonus"; max: number }
  | { kind: "speed"; max: number; withinS: number }
  | { kind: "score"; score: number }
  | { kind: "check"; all: readonly ChallengeCond[]; bar?: number };

export interface PracticeChallenge {
  /** Stable id: `<type>.<name>`; progress is stored under it. */
  id: string;
  type: PuzzleType;
  /** The challenge's name, unique across the catalogue. */
  name: string;
  /** The goal in plain words, one line. */
  text: string;
  level: ChallengeLevel;
  style: ChallengeStyle;
  /** Coins paid once per account on completion (0: none). */
  coins: 0 | 100 | 250;
  /** What completing it earns, in words ("100 coins"), or "" where it pays nothing (Joe, 11 Nov 2026: no reward shown). */
  reward: string;
  goal: ChallengeGoal;
}

/* ---- builders ---- */
type Lv = "C" | "H" | "E";
const LEVEL: Record<Lv, ChallengeLevel> = { C: "classic", H: "hard", E: "expert" };
const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** One challenge: `id` is today's id for the first 40, else `<type>.<slug of the name>`. */
function ch(
  type: PuzzleType,
  name: string,
  text: string,
  lv: Lv,
  style: ChallengeStyle,
  coin: boolean,
  goal: ChallengeGoal,
  id?: string,
): PracticeChallenge {
  const level = LEVEL[lv];
  const coins = (coin ? (level === "expert" ? 250 : 100) : 0) as 0 | 100 | 250;
  const made = { id: id ?? `${type}.${slug(name)}`, type, name, text, level, style, coins, reward: coins ? `${coins} coins` : "", goal };
  // A speed goal is "every speed point", so since the level pace (levelPace.data.ts, 2 Jan 2027) its time is its level's own.
  const own = goal.kind === "speed" ? LEVEL_PACE[type]?.[level === "classic" ? "normal" : level].fullByS : undefined;
  // Matchmaker's speed counts from when the cards turn over: its goal names the clock, Normal's six-second look included.
  const paced = own !== undefined && type === "pairmatch" ? own + 6 : own;
  return paced === undefined || goal.kind !== "speed" ? made : { ...made, text: text.replace(/within \d+ s/, `within ${paced} s`), goal: { ...goal, withinS: paced } };
}

const part = (label: string, max: number): ChallengeGoal => ({ kind: "part", label, max });
const bonus = (max: number): ChallengeGoal => ({ kind: "bonus", max });
const speed = (max: number, withinS: number): ChallengeGoal => ({ kind: "speed", max, withinS });
const score = (n: number): ChallengeGoal => ({ kind: "score", score: n });
const all = (...conds: ChallengeCond[]): ChallengeGoal => ({ kind: "check", all: conds });
/** A check whose progress bar follows condition `bar` (default: the last numeric one). */
const allBar = (bar: number, ...conds: ChallengeCond[]): ChallengeGoal => ({ kind: "check", all: conds, bar });

const FIN: ChallengeCond = { c: "finish" };
const f = (path: string, op: CmpOp, v: number | string): ChallengeCond => ({ c: "field", path, op, v });
/** Swerve: the space race's rule (swerveRev 6), and the rule the rock field's rounds were played under. */
const swerveRace = (then: ChallengeCond, before: ChallengeCond): ChallengeCond => ({ c: "since", path: "swerveRev", from: 6, then, before });
/** Hover: the flight race's rule (hoverRev 16), and the rule older rounds were played under. */
const hoverRace = (then: ChallengeCond, before: ChallengeCond): ChallengeCond => ({ c: "since", path: "hoverRev", from: 16, then, before });
/** Hover: the skimming race's rule (hoverRev 17), and the older rounds' own. */
const hoverSkim = (then: ChallengeCond, race: ChallengeCond, before: ChallengeCond): ChallengeCond => ({ c: "since", path: "hoverRev", from: 17, then, before: hoverRace(race, before) });
/**
 * Spacewalk: the timetable's rule (crossRev 19), and the rule older rounds were played under. A stored result carries no
 * crossRev, so the rule is read from `openBays`, which only the timetable's runs store (at 0 too).
 */
const crossTimetable = (then: ChallengeCond, before: ChallengeCond): ChallengeCond => ({ c: "since", path: "openBays", from: 0, then, before });
/** Roofbound: the lava sprint's rule (flipRev 19), and the rule the gates' rounds were played under. */
const flipRace = (then: ChallengeCond, before: ChallengeCond): ChallengeCond => ({ c: "since", path: "flipRev", from: 19, then, before });
/** Meteor: the loops' rule (snakeRev 18), and the rule older rounds were played under. */
const meteorLoops = (then: ChallengeCond, before: ChallengeCond): ChallengeCond => ({ c: "since", path: "snakeRev", from: 18, then, before });
/** Meteor: the rush's rule (snakeRev 19), and the rule older rounds were played under. */
const meteorRush = (then: ChallengeCond, before: ChallengeCond): ChallengeCond => ({ c: "since", path: "snakeRev", from: 19, then, before });
const sc = (op: CmpOp, v: number): ChallengeCond => ({ c: "score", op, v });
const line = (label: string, op: CmpOp, v: number): ChallengeCond => ({ c: "line", label, op, v });
const full = (label: string, max: number): ChallengeCond => ({ c: "full", label, max });
/** Outpost: the forked valleys' rule (outpostRev 3), and the rule older rounds were played under. */
const outpostValleys = (then: ChallengeCond, before: ChallengeCond): ChallengeCond => ({ c: "since", path: "outpostRev", from: 3, then, before });
const tile = (label: string, op: CmpOp, v: number): ChallengeCond => ({ c: "tile", label, op, v });
const len = (path: string, op: CmpOp, v: number): ChallengeCond => ({ c: "len", path, op, v });
const eff = (n: number) => f("parts.efficiency", "gte", n);
const spd = (n: number) => f("parts.speed", "gte", n);

/* eslint-disable max-len */
export const CATALOGUE: readonly PracticeChallenge[] = [
  /* ================================================================ Logic */
  // Blackout (lightsout): 150 + speed 30 (20 s) + par 20.
  ch("lightsout", "Lights out, on par", "Turn every light off in par presses.", "C", "par", false, bonus(20), "lightsout.par"),
  ch("lightsout", "Blink", "Turn every light off within 20 s.", "C", "speed", false, speed(30, 20), "lightsout.speed"),
  ch("lightsout", "Power cut", "Clear an Expert board in par presses.", "E", "par", true, bonus(20)),
  // Box Six (sudoku): 150 + speed 40 (45 s) + clean grid 10.
  ch("sudoku", "Ink, not pencil", "Fill the grid without a single wrong digit.", "C", "clean", false, bonus(10), "sudoku.clean"),
  ch("sudoku", "Six by six by speed", "Solve it within 45 s.", "C", "speed", false, speed(40, 45), "sudoku.speed"),
  ch("sudoku", "Box clever", "Score 200 on a Hard grid: no mistakes, within 44 s.", "H", "perfect", true, score(200)),
  // Hanoi (tower): 150 + speed 30 (45 s) + par 20 (towerRev 3).
  ch("tower", "Monk’s patience", "Move the tower in the fewest possible moves.", "C", "par", false, bonus(20), "tower.par"),
  ch("tower", "Tower sprint", "Move the tower within 45 s.", "C", "speed", false, speed(30, 45), "tower.speed"),
  // Polypotions (tubes): 150 + speed 30 (45 s) + par 20 (tubesRev 4).
  ch("tubes", "Measured pour", "Sort every flask in par pours.", "C", "par", false, bonus(20)),
  ch("tubes", "Potion master", "Sort a Hard set within 40 s.", "H", "speed", false, speed(30, 40)),
  // Safe Cracker (safe): 150 + speed 40 (30 s) + first try 10.
  ch("safe", "First turn", "Open the safe on your first try.", "C", "clean", false, all(FIN, f("openedOn", "eq", 1)), "safe.clean"),
  ch("safe", "Light fingers", "Open the safe within 30 s.", "C", "speed", false, speed(40, 30), "safe.speed"),
  ch("safe", "Safe hands", "Open an Expert safe on your first try.", "E", "clean", true, all(FIN, f("openedOn", "eq", 1))),
  // Mosaic (nonogram): 150 + speed 40 (60 s) + clean picture 10.
  ch("nonogram", "Steady brush", "Finish the picture with no wrong cells.", "C", "clean", false, all(FIN, f("mistakes", "eq", 0))),
  ch("nonogram", "Quick sketch", "Finish the picture within 60 s.", "C", "speed", false, speed(40, 60)),
  // Colour Flood (flood): 150 + speed 15 (20 s) + par 35 (floodRev 5, 2 Jan 2027; before: speed 30 in 30 s, par 20).
  // Ball Tracker (balltrack, btRev 12): finish 150 + speed 30 (30 s) + changes 20; First Go has no bonus but stays a challenge.
  ch("balltrack", "First Go", "Get every marble home on your first Go.", "C", "clean", false, all(FIN, f("solvedAt", "eq", 1))),
  ch("balltrack", "Fewest switches", "Get every marble home in par changes.", "C", "par", true, all(FIN, f("changes", "lte", "@par"))),
  ch("balltrack", "Marble rush", "Get every marble home within 30 s.", "C", "speed", false, speed(30, 30)),
  ch("flood", "High tide", "Flood the board in par moves.", "C", "par", false, bonus(35), "flood.par"),
  ch("flood", "Flash flood", "Flood the board within 20 s.", "C", "speed", false, speed(15, 20), "flood.speed"),
  ch("flood", "Flood warning", "Flood a Hard board in par moves.", "H", "par", false, bonus(35)),
  // Tents and Trees (tents): 150 + speed 40 (45 s) + clean camp 10.
  ch("tents", "Happy campers", "Pitch every tent with none in the wrong place.", "C", "clean", false, all(FIN, f("mistakes", "eq", 0))),
  ch("tents", "Glamping", "Score 200 on a Hard camp.", "H", "perfect", true, score(200)),
  // Shikaku (shikaku): 150 + speed 40 (45 s) + clean cuts 10.
  ch("shikaku", "Clean cuts", "Cut the grid with no wrong rectangles.", "C", "clean", false, all(FIN, f("mistakes", "eq", 0))),
  ch("shikaku", "Sharp knife", "Cut the grid within 45 s.", "C", "speed", false, speed(40, 45)),
  // Lamplighter (lightup): 150 + speed 40 (45 s) + clean board 10.
  ch("lightup", "No dark corners", "Light every square.", "C", "finish", false, all(FIN)),
  ch("lightup", "Bright spark", "Score 190 or more.", "C", "bigscore", false, score(190)),
  ch("lightup", "Lighthouse keeper", "Light an Expert board with no wrong lamps.", "E", "clean", false, all(FIN, f("mistakes", "eq", 0))),
  // Trail (trail): 150 + speed 40 (40 s on trailRev 2, 26 Dec 2026) + clean path 10.
  ch("trail", "No backtracking", "Draw the whole path without undoing a step.", "C", "clean", false, all(FIN, f("cleanPath", "eq", 1))),
  ch("trail", "Trailblazer", "Finish the path within 40 s.", "C", "speed", false, speed(40, 40)),
  // Loopline (fences): 150 + speed 30 (45 s) + clean loop 20 (fencesRev 2).
  ch("fences", "Closed loop", "Close the loop.", "C", "finish", false, all(FIN)),
  ch("fences", "Clean loop", "Close the loop with no wrong edges.", "C", "clean", false, all(FIN, f("mistakes", "eq", 0))),
  ch("fences", "Loop the loop", "Score 200 on a Hard loop.", "H", "perfect", true, score(200)),
  // Regions (fillomino): 150 + speed 30 (45 s) + clean fill 20 (fillominoRev 4).
  ch("fillomino", "Right sizes", "Fill the grid with no wrong numbers.", "C", "clean", false, all(FIN, f("mistakes", "eq", 0))),
  ch("fillomino", "Quick fill", "Fill the grid within 45 s.", "C", "speed", false, speed(30, 45)),
  // Island Link (bridges): 150 + speed 40 (45 s) + clean build 10.
  ch("bridges", "Bridge builder", "Link every island.", "C", "finish", false, all(FIN)),
  ch("bridges", "Chartered engineer", "Link a Hard chain with no wrong bridges.", "H", "clean", false, all(FIN, f("mistakes", "eq", 0))),
  ch("bridges", "Iron bridge", "Link an Expert chain within 83 s.", "E", "speed", true, speed(40, 83)),

  // Crowns (24 Dec 2026): 150 + speed 30 (40 s) + a clean board 20.
  ch("queens", "Heir apparent", "Place every crown without a clash.", "C", "clean", false, all(FIN, f("mistakes", "eq", 0))),
  ch("queens", "Swift coronation", "Place every crown within 40 s.", "C", "speed", false, speed(30, 40)),
  ch("queens", "Crowning glory", "Place every crown on Hard without a clash.", "H", "clean", true, all(FIN, f("mistakes", "eq", 0))),

  /* ================================================================ Pattern */
  // Gridlock (unblock): 150 + speed 30 (40 s) + moves 20 (par).
  ch("unblock", "Clear road", "Bring every glowing car home in par moves.", "C", "par", false, bonus(20), "unblock.par"),
  ch("unblock", "Rush hour", "Bring every glowing car home within 40 s.", "C", "speed", false, speed(30, 40), "unblock.speed"),
  ch("unblock", "Green wave", "Score 200 on an Expert jam.", "E", "perfect", true, score(200)),
  // Tessellate (blockparty): 150 + speed 30 (40 s) + clean fit 20 (blockRev 5, 22 Dec 2026: 5 less for each drop that
  // makes a clash; moving a piece and a refused drop are free).
  ch("blockparty", "No second thoughts", "Fill the board without a clashing drop.", "C", "clean", false, bonus(20)),
  ch("blockparty", "Snap fit", "Fill the board within 40 s.", "C", "speed", false, speed(30, 40)),
  // Skid (iceslide): 150 + speed 30 (30 s) + slides 20 (par).
  ch("iceslide", "Ice cool", "Reach the exit in par slides.", "C", "par", false, all(FIN, f("slides", "lte", "@parSlides"))),
  ch("iceslide", "Black ice", "Score 200 on a Hard rink.", "H", "perfect", false, score(200)),
  // Topsy-Turvy (gravity): 150 + speed 30 (40 s, gravityRev 9) + tilts 20 (par).
  ch("gravity", "Right way up", "Send every marble home in par tilts.", "C", "par", false, bonus(20)),
  ch("gravity", "Head rush", "Send every marble home within 40 s.", "C", "speed", false, speed(30, 40)),
  // Gradient (tiles): 150 + speed 35 (30 s) + swaps 15 (par).
  ch("tiles", "Smooth blend", "Rebuild the gradient in par swaps.", "C", "par", false, bonus(15), "tiles.par"),
  ch("tiles", "Colour rush", "Rebuild the gradient within 30 s.", "C", "speed", false, speed(35, 30), "tiles.speed"),
  ch("tiles", "Spectrum", "Rebuild an Expert gradient in par swaps.", "E", "par", false, bonus(15)),
  // Turntable (rings, ringsRev 5, the gear train; comebacks build 2, 18 Dec 2026; ringsRev 6): 150 + speed 30 (25 s) + turns 20 (par). The two
  // older challenges keep their names and ids with the gear train's words and parts.
  ch("rings", "Full circle", "Line every jewel up on its mark.", "C", "finish", false, all(FIN)),
  ch("rings", "Spin doctor", "Line every jewel up in par turns.", "C", "par", false, bonus(20)),
  ch("rings", "Smooth operation", "Line every jewel up within 25 s.", "C", "speed", false, speed(30, 25), "rings.quick-hands"),
  // Lightbender (laser): 150 + speed 30 (30 s) + mirrors 20 on laserRev 5.
  ch("laser", "One shot", "Light all six gems with your first shot.", "C", "clean", false, all(FIN, f("fires", "eq", 1))),
  ch("laser", "Hall of mirrors", "Light all six on the first shot with par mirrors.", "C", "par", false, all(FIN, eff(20), f("fires", "eq", 1))),
  // 15 s → 30 s (16 Nov 2026): laserRev 4 gives full speed by 30 s on Normal (patternRules.ts LASER_REV4_FULL_BY_S). Changed with Joe's approval, 16 Nov 2026 (Normal eased on new stamp).
  ch("laser", "Speed of light", "Light all six within 30 s.", "C", "speed", true, speed(30, 30)),
  // Chroma Lines (flow): 150 + speed 30 (30 s) + unbroken lines 20 on flowRev 5.
  ch("flow", "No redraws", "Join every pair without redrawing a line.", "C", "clean", false, all(FIN, f("redraws", "eq", 0))),
  // 20 s → 30 s (16 Nov 2026): flowRev 3 gives full speed by 30 s on Normal (patternRules.ts FLOW_REV3_FULL_BY_S). Changed with Joe's approval, 16 Nov 2026 (Normal eased on new stamp).
  ch("flow", "Paint stripper", "Join every pair within 30 s.", "C", "speed", false, speed(30, 30)),
  ch("flow", "Spaghetti junction", "Fill a Hard board.", "H", "finish", false, all(FIN)),
  // Pipeline (pipes): 150 + speed 30 (52 s) + turns 20 (par) (pipesRev 6, 22 Dec 2026: the released water).
  ch("pipes", "No leaks", "Connect every pipe.", "C", "finish", false, all(FIN)),
  ch("pipes", "Plumber’s par", "Connect every pipe in par turns.", "C", "par", false, bonus(20)),
  ch("pipes", "Mains pressure", "Fill a Hard network within 56 s.", "H", "speed", false, speed(30, 56)),
  // Heave (push): 150 + speed 25 (45 s) + gold crate 10 + pushes 15 (par).
  ch("push", "Gold standard", "Score 200 in the warehouse.", "C", "perfect", false, score(200)),
  ch("push", "Heavy lifting", "Finish in par moves.", "C", "par", false, all(FIN, eff(20))),
  ch("push", "Crate expectations", "Place every crate within 45 s.", "C", "speed", false, speed(30, 45)),

  /* ================================================================ Speed */
  // Flash (reaction): reactions 186 + steady hand 15, capped at 200.
  ch("reaction", "Clean start", "Catch every flash with no false starts.", "C", "clean", false, all(f("falseStarts", "eq", 0), f("misses", "eq", 0), f("taps", "gte", 1))),
  ch("reaction", "Quarter second", "Average under 250 ms.", "C", "speed", false, all({ c: "avgMs", op: "lt", v: 250 })),
  ch("reaction", "Steady hand", "Catch all, no false starts, slowest within 50 ms of fastest.", "C", "maxout", false, all(f("depth.steady", "gte", 15))),
  ch("reaction", "Greased lightning", "Average under 180 ms with no false starts on Hard.", "H", "speed", true, all({ c: "avgMs", op: "lt", v: 180 }, f("falseStarts", "eq", 0), f("misses", "eq", 0))),
  // Bang On (stopwatch): closeness 150 + dead centre and zone streak up to 50.
  ch("stopwatch", "In the zone", "Stop all ten watches in the gold zone.", "C", "fullset", false, all({ c: "all", path: "depth.zone" }, len("depth.zone", "eq", 10))),
  ch("stopwatch", "Bang on", "Hit dead centre five times.", "C", "target", false, all(f("depth.centreHits", "gte", 5))),
  ch("stopwatch", "Ten in a row", "Stop all ten in the zone without a break.", "H", "streak", false, all(f("depth.bestStreak", "gte", 10))),
  // Ascend (numhunt, ascendRev 3): 150 + speed 30 (30 s) + accuracy 20.
  ch("numhunt", "No slips", "Tap all 24 without a wrong tap.", "C", "clean", false, all(FIN, f("wrongTaps", "eq", 0))),
  ch("numhunt", "In the flow", "Tap all 24 in one unbroken run of right taps.", "C", "streak", false, all(FIN, f("bestRun", "gte", 24))),
  ch("numhunt", "Stairway", "Tap all 24 within 30 s.", "C", "speed", false, speed(30, 30)),
  // Don't Break the Chain (chain): 150 + speed 30 (33 s) + accuracy 20.
  ch("chain", "Unbroken", "Tap all 40 charms.", "C", "finish", false, all(FIN)),
  ch("chain", "Chain reaction", "Tap all 40 within 33 s.", "C", "speed", false, speed(30, 33)),
  ch("chain", "Iron links", "Tap all 48 on Hard.", "H", "finish", false, all(FIN)),
  // Bonk (whack): hits 180 + quick hits 20 (whackRev 8).
  ch("whack", "Hedgehog friendly", "Bonk 30 or more without a wrong hat or a hedgehog.", "C", "clean", false, all(f("hits", "gte", 30), f("wrong", "eq", 0), f("bombs", "eq", 0))),
  ch("whack", "Diamond geezer", "Bonk every gopher that wears the hat under Now.", "C", "fullset", false, all(f("hits", "gte", "@totalTargets"), f("totalTargets", "gte", 1))),
  ch("whack", "Combo king", "Bonk 60 or more without one mistake.", "C", "combo", true, all(f("hits", "gte", 60), f("wrong", "eq", 0), f("bombs", "eq", 0), f("empty", "eq", 0))),
  // Pull! (clayshoot): clays 110 + quick hits 40 + doubles 14 + streak 36. clayRev 10 (the Speed overhaul, 15 Nov 2026): a
  // quick hit is full within 0.4 s (was a quarter second). clayRev 14 (22 Dec 2026): no streak or double points, so Dead
  // eye asks for every clay with nothing wasted, and Double trouble for every pair and triple.
  ch("clayshoot", "Bird lover", "Hit 15 clays without hitting a bird.", "C", "clean", false, all(f("hits", "gte", 15), f("birdHits", "eq", 0))),
  ch("clayshoot", "Double trouble", "Hit every clay of every pair and triple.", "C", "fullset", false, all(f("depth.doublesHit", "gte", "@depth.doublesTotal"), f("depth.doublesTotal", "gte", 1))),
  ch("clayshoot", "Dead eye", "Hit all 25 clays without a wasted shot or a bird.", "C", "streak", true, all(f("hits", "gte", 25), f("birdHits", "eq", 0), f("emptyShots", "eq", 0))),

  // Hundred Metres (24 Dec 2026): 150 + speed 30 (11 s) + clean 20.
  ch("sprint", "Clean pair of heels", "Clear all ten hurdles.", "C", "fullset", false, all(FIN, f("cleared", "gte", 10))),
  ch("sprint", "On your toes", "Cross the line without a stumble.", "C", "clean", false, all(FIN, f("stumbles", "eq", 0))),
  ch("sprint", "Photo finish", "Cross the line within 11 s.", "C", "speed", true, all(FIN, f("raceMs", "lte", 11000))),
  // Snap (24 Dec 2026): 150 + speed 30 (0.45 s on average) + clean taps 20.
  ch("snap", "Eyes peeled", "Catch every match.", "C", "fullset", false, all(FIN, f("caught", "gte", "@total"))),
  ch("snap", "Look before you leap", "Finish without a wrong tap.", "C", "clean", false, all(FIN, f("wrong", "eq", 0))),
  ch("snap", "Hair trigger", "Catch every match and average under 450 ms.", "C", "speed", true, all(FIN, f("caught", "gte", "@total"), { c: "avgMs", op: "lt", v: 450 })),

  /* ================================================================ Attention */
  // Mixed Signals (stroop): finish 150 + speed 15 + streak 20 + gold words 15.
  ch("stroop", "Sorted", "Sort all 52 words.", "C", "finish", false, all({ c: "correct" }, f("depth.standard", "eq", 1))),
  ch("stroop", "All that glitters", "Sort every gold word.", "C", "fullset", false, all(f("depth.golds", "gte", "@depth.goldWords"), f("depth.goldWords", "gte", 1))),
  ch("stroop", "Colour blind", "Sort all 52 words right in a row.", "C", "streak", false, all(f("depth.streak", "gte", 20))),
  // Eagle Eye (symscan): 150 + speed 10 (20 s) + clean grids 40.
  ch("symscan", "Sharp eyes", "Finish all three grids clean.", "C", "clean", false, all(FIN, f("cleanGrids", "gte", 3))),
  ch("symscan", "Bird of prey", "Score 200 on Hard.", "H", "perfect", true, score(200)),
  // Double Take (spotdiff, spotRev 6 since 22 Dec 2026): 150 + speed 30 (40 s) + accuracy 20. "Seventh sense" asked for the
  // hidden seventh difference, which spotRev 6 no longer deals.
  ch("spotdiff", "Seventh sense", "Find seven differences.", "C", "fullset", false, all(f("found", "gte", 7))),
  ch("spotdiff", "No guesswork", "Find them all without a wrong tap.", "C", "clean", false, all(FIN, f("wrongTaps", "eq", 0))),
  ch("spotdiff", "Spot on", "Find them all within 40 s.", "C", "speed", false, speed(30, 40)),
  // Tally (countup): 150 + speed 50 (30 s).
  ch("countup", "Head count", "Get all four trays right.", "C", "finish", false, all(FIN, f("exactTrays", "gte", 4))),
  ch("countup", "Quick count", "Get all four right within 30 s.", "C", "speed", false, speed(50, 30)),
  // Labyrinth (maze): 150 + speed 30 (32 s) + moves 20 (par).
  ch("maze", "Shortest way out", "Reach the flag in no more steps than the fastest way out.", "C", "par", false, all(FIN, f("steps", "lte", "@parSteps"))),
  ch("maze", "Minotaur", "Score 200 on a Hard maze.", "H", "perfect", true, score(200)),
  // Matchmaker (pairmatch, pairRev 6 since 22 Dec 2026): 150 + speed 30 (50 s after the 6 s look) + memory 20.
  ch("pairmatch", "Golden couple", "Finish with at most two memory mistakes.", "C", "target", false, all(FIN, f("parts.efficiency", "gte", 16))),
  ch("pairmatch", "Total recall", "Finish without a memory mistake.", "C", "clean", false, all(FIN, f("parts.efficiency", "gte", 20))),
  ch("pairmatch", "Speed dating", "Find all 15 pairs within 38 s, the look included.", "C", "speed", false, speed(30, 38)),
  // Bomb Defusal (bomb): defuse 150 + speed 30 (30 s) + 20 less 5 a failed attempt (bombVersion 4).
  ch("bomb", "Cool head", "Defuse the bomb.", "C", "finish", false, all(FIN)),
  ch("bomb", "Snip snip", "Defuse it within 30 s.", "C", "speed", false, speed(30, 30)),
  ch("bomb", "Bomb squad", "Defuse an Expert bomb.", "E", "finish", true, all(FIN)),

  // Common Ground (24 Dec 2026): 150 + speed 30 (36 s) + accuracy 20.
  ch("commonground", "Spitting image", "Clear all 22 pairs without a wrong tap.", "C", "clean", false, all(FIN, f("wrong", "eq", 0))),
  ch("commonground", "Snap judgement", "Clear all 22 pairs within 36 s.", "C", "speed", false, all(FIN, spd(30))),
  // Trio (24 Dec 2026): 150 + speed 30 (40 s) + extra trios 20.
  ch("trio", "No odd one out", "Find ten trios without a wrong pick.", "C", "clean", false, all(FIN, f("wrong", "eq", 0))),
  ch("trio", "Treble time", "Find ten trios within 40 s.", "C", "speed", false, all(FIN, f("goalAt", "lte", 40000))),
  ch("trio", "Extra, extra", "Find 16 trios.", "C", "maxout", false, all(f("found", "gte", 16))),
  // True Colours (24 Dec 2026): 150 + speed 30 (0.7 s a card) + accuracy 20.
  ch("truecolours", "Colour perfect", "Get all 20 cards right.", "C", "fullset", false, all(FIN, f("right", "gte", 20))),
  ch("truecolours", "Quick on the uptake", "Finish, averaging under 700 ms a card.", "C", "speed", false, all(FIN, { c: "avgMs", op: "lt", v: 700 })),
  ch("truecolours", "True to type", "Get all 20 cards right on Hard.", "H", "clean", true, all(FIN, f("right", "gte", 20))),
  // Fragile (27 Dec 2026): banked 140, all up at once 40, unbroken 20.
  ch("fragile", "Full house of glass", "Send every globe through the ring.", "C", "finish", false, all(f("won", "eq", 1), f("banked", "gte", "@globes"))),
  ch("fragile", "Handle with care", "Bank every globe without breaking one.", "C", "clean", false, all(f("banked", "gte", "@globes"), f("broken", "eq", 0))),
  ch("fragile", "Juggling act", "Bank five juggled globes on Hard.", "H", "maxout", false, part("Juggled", 40)),
  // Landing Lights (24 Dec 2026): landings 120, survive 50, clean 30.
  ch("landing", "Cleared to land", "Land 20 planes.", "C", "target", false, all(f("landed", "gte", 20))),
  ch("landing", "Eyes on the radar", "Keep every plane apart to the end, with no close calls.", "C", "clean", false, all(f("survived", "eq", 1), f("close", "eq", 0), f("landed", "gte", 1))),
  ch("landing", "Running on fumes", "Land every low-fuel plane.", "C", "fullset", false, all(f("survived", "eq", 1), f("diverted", "eq", 0), f("fuelLanded", "gte", 1))),
  // One Match (27 Dec 2026): blown 120, clean sweeps 40, match left 40 (full with half of every match left).
  ch("onematch", "Not one left standing", "Clear all five boards.", "C", "fullset", false, all(f("sweeps", "gte", 5))),
  ch("onematch", "Matches to spare", "Clear all five boards with half of every match left.", "C", "speed", false, all({ c: "full", label: "Match left", max: 40 })),
  ch("onematch", "Playing with fire", "Clear all five boards on Expert.", "E", "maxout", false, all(f("sweeps", "gte", 5))),
  // Tight Fit (27 Dec 2026): walls 120, no wasted turns 60, speed 20.
  ch("tightfit", "Straight through the wall", "Fit through every wall.", "C", "clean", false, all(f("passed", "gte", "@wallCount"), f("wallCount", "gte", 1))),
  ch("tightfit", "Neat fit", "Fit ten walls in the fewest turns.", "C", "par", false, all(f("neat", "gte", 10))),
  ch("tightfit", "Light at the end", "Reach the end of the tunnel on Expert.", "E", "finish", false, all(f("won", "eq", 1))),

  /* ================================================================ Word */
  // Nucleus (wordsmith), wordsmithRev 8: 150 at the target + speed 30 (50 s) + letters used 20 (par).
  ch("wordsmith", "Short and sweet", "Score 150 or more with six words or fewer.", "C", "maxout", false, all(sc("gte", 150), len("words", "lte", 6))),
  ch("wordsmith", "Critical mass", "Reach the target and score 150 or more.", "C", "target", false, score(150)),
  ch("wordsmith", "Nuclear", "Score 180 or more.", "C", "bigscore", false, score(180)),
  // Forage (wordhunt), wordHuntRev 7: 150 at the target + speed 30 (45 s) + coverage 20 (27 tiles).
  ch("wordhunt", "Gold digger", "Find a word through the gold tile.", "C", "target", false, all(len("goldWords", "gte", 1))),
  ch("wordhunt", "Long haul", "Find three words of six letters or more.", "C", "target", false, all(f("longWords", "gte", 3))),
  ch("wordhunt", "Full basket", "Find 15 words.", "C", "target", false, all(len("words", "gte", 15))),
  // Changed with Joe's approval, 16 Nov 2026 (level challenge thresholds): 170 → 160.
  ch("wordhunt", "Forager supreme", "Score 160 or more on Hard.", "H", "bigscore", true, score(160)),
  // Interlock (tilegrid), tileGridRev 6: 150 + speed 30 (50 s) + accuracy 20 (5 off a failed Done).
  ch("tilegrid", "Locked in", "Place all 15 tiles.", "C", "finish", false, all(FIN)),
  ch("tilegrid", "One Done", "Finish without a Done that fails.", "C", "clean", false, bonus(20)),
  // Slider (wordslide), wordSlideRev 8: 150 + speed 30 (33 s) + moves 20 (par).
  ch("wordslide", "Slick", "Make all five words in par moves.", "C", "par", false, bonus(20), "wordslide.par"),
  ch("wordslide", "Slide rule", "Make all five words within 33 s.", "C", "speed", false, speed(30, 33), "wordslide.speed"),
  // Lookout (wordsearch): wordSearchRev 9: 150 + speed 30 (40 s) + message 20.
  ch("wordsearch", "Between the lines", "Find every word and read the message with no wrong Check.", "C", "fullset", false, bonus(20)),
  ch("wordsearch", "Eagle-eyed", "Find all six within 40 s.", "C", "speed", false, speed(30, 40)),
  // Changed with Joe's approval, 16 Nov 2026 (level challenge thresholds): 200 → 195.
  ch("wordsearch", "Crow’s nest", "Score 195 or more on Hard.", "H", "bigscore", true, score(195)),
  // Roundabout (letterwheel), wheelRev 7: 150 + speed 30 (55 s) + accuracy 20 (the bonus jar and its two challenges are gone).
  ch("letterwheel", "Double figures", "Fill 10 crossword words.", "C", "target", false, all(f("slots", "gte", 10))),
  ch("letterwheel", "Straight talker", "Fill the crossword without entering a word that isn’t real.", "C", "clean", false, all(FIN, f("misses", "eq", 0))),
  ch("letterwheel", "Dizzy", "Fill the crossword within 55 s.", "C", "speed", false, speed(30, 55)),
  // Strikeout (strikeout): strikeoutRev 10: 150 + speed 30 (45 s) + accuracy 20 (2 off a strike).
  ch("strikeout", "Five for five", "Solve all five words.", "C", "finish", false, all(FIN)),
  ch("strikeout", "Strike light", "Solve all five with two strikes or fewer.", "C", "clean", false, all(FIN, f("strikes", "lte", 2))),
  ch("strikeout", "Clean slate", "Solve all five without a single strike.", "C", "maxout", false, all(FIN, f("strikes", "eq", 0))),
  // Cryptogrid (codeword): 150 + speed 40 (60 s) + clean crack 10.
  ch("codeword", "Clean crack", "Crack it without a wrong letter.", "C", "clean", false, bonus(10), "codeword.clean"),
  ch("codeword", "Codebreaker", "Crack it within 60 s.", "C", "speed", false, speed(40, 60), "codeword.speed"),
  ch("codeword", "Enigma", "Crack an Expert grid without a wrong letter.", "E", "clean", true, all(FIN, f("wrongEntered", "eq", 0))),
  // Swapword (swapwordRev 9): 150 + speed 30 (60 s) + swaps 20 (par).
  ch("swapword", "Swap shop", "Finish in par swaps.", "C", "par", false, bonus(20), "swapword.par"),
  ch("swapword", "Quick swap", "Finish within 60 s.", "C", "speed", false, speed(30, 60), "swapword.speed"),

  // Word Thief (24 Dec 2026): 150 + speed 30 (55 s) + extra points 20.
  ch("wordthief", "Daylight robbery", "Reach the goal within 55 s.", "C", "speed", false, all(FIN, f("reachedMs", "lte", 55000))),
  ch("wordthief", "Clean getaway", "Reach the goal without a refused word.", "C", "clean", false, all(FIN, f("rejects", "eq", 0))),
  ch("wordthief", "Inside job", "Grow words four times.", "C", "combo", false, all(f("grows", "gte", 4))),

  /* ================================================================ Number */
  // Exact (target): 150 + speed 35 (30 s) + elegance 15.
  ch("target", "Bang on target", "Make the target exactly.", "C", "finish", false, all(FIN)),
  ch("target", "Elegant", "Make it with the fewest numbers possible.", "C", "par", false, all(FIN, f("tilesUsed", "lte", "@minTiles"))),
  ch("target", "Countdown", "Make it within 30 s.", "C", "speed", false, speed(35, 30)),
  // Operator (equation): 150 + speed 40 (60 s) + first try 10.
  ch("equation", "First time right", "Get all four equations right first time.", "C", "clean", false, all(FIN, f("cleanEquations", "gte", 4))),
  ch("equation", "Smooth operator", "Fill a Hard set within 60 s.", "H", "speed", false, speed(40, 60)),
  // Counterweight (balance, balanceRev 6): 150 + speed 30 (60 s) + hangs 20 (par).
  ch("balance", "Perfectly balanced", "Balance all four scales in par hangs.", "C", "par", false, all(FIN, f("hangsUsed", "lte", "@parHangs"))),
  ch("balance", "Heavyweight", "Balance all four within 60 s.", "C", "speed", false, speed(35, 60)),
  // Integer Pyramid (numpyramid, depthRev 5): 150 + speed 30 (45 s) + clean Checks 20.
  ch("numpyramid", "Solid base", "Build the two pyramids with no failed Check.", "C", "clean", false, all(FIN, f("cleanPyramids", "gte", 2))),
  // Changed with Joe's approval, 16 Nov 2026 (gentler Normal).
  ch("numpyramid", "Pharaoh", "Score 180 on Expert.", "E", "perfect", true, score(180)),
  // Brimful (measure): 150 + speed 35 (60 s) + pours 15 (par).
  ch("measure", "Fill her up", "Measure all four targets.", "C", "finish", false, all(FIN)),
  ch("measure", "Not a drop spilt", "Measure all four in par pours.", "C", "par", false, all(FIN, f("pours", "lte", "@parPours"))),
  ch("measure", "Quick pint", "Measure all four within 60 s.", "C", "speed", false, speed(35, 60)),
  // Checkout (checkout, checkoutRev 5): 150 + speed 30 (60 s) + fewest darts 15 + no busts 5.
  ch("checkout", "Game shot", "Check out all five targets.", "C", "finish", false, all(FIN)),
  ch("checkout", "Fewest darts", "Check out all five in the fewest darts.", "C", "par", false, all(FIN, f("darts", "lte", "@fewestDarts"))),
  ch("checkout", "Big fish", "Finish the round with a target checked out on the inner bull.", "C", "maxout", false, all(FIN, f("bigFinishes", "gte", "@bigBoards"), f("bigBoards", "gte", 1))),
  // Ballpark (numline, ballparkRev 3): accuracy 150 + speed 30 (45 s) + 20 for the share inside the full-credit band.
  // Who Blows First (blowfirst, blowRev 1, 27 Dec 2026): 150 + nerve 50 (30 for late cuts, 20 for calls named right, 5 off a slip).
  ch("blowfirst", "Not one lamp", "Clear the rack without losing a lamp.", "C", "clean", false, all(FIN, f("wrong", "eq", 0), f("blasts", "eq", 0), f("miscalled", "eq", 0))),
  ch("blowfirst", "Hold your nerve", "Clear the rack with 20 cuts on the last beat.", "C", "target", false, all(FIN, f("last", "gte", 20))),
  ch("blowfirst", "Ice cold", "Score 190 on a Hard rack.", "H", "maxout", false, score(190)),
  ch("numline", "In the ballpark", "Mark all 15 with no number wildly off.", "C", "clean", false, all(FIN, f("wild", "eq", 0))),
  ch("numline", "Bullseye", "Get eight marks close enough to score in full.", "C", "target", false, all(f("withinFull", "gte", 8))),
  ch("numline", "Fifteen bulls", "Get all 15 marks close enough to score in full.", "C", "maxout", true, all(f("withinFull", "gte", 15))),
  // Tenfall (tendrop): 150 + speed 30 (70 s) + fewest tiles 20.
  ch("tendrop", "Ten out of ten", "Hit all ten targets.", "C", "finish", false, all(f("cleared", "gte", 10))),
  ch("tendrop", "No overshoot", "Hit all ten without going over.", "C", "clean", false, all(f("cleared", "gte", 10), f("resets", "eq", 0))),
  ch("tendrop", "Nothing wasted", "Hit all ten targets for the full 200.", "C", "maxout", false, all(f("cleared", "gte", 10), sc("gte", 200)), "tendrop.gold-tens"),
  // Kakuro (kakuro): 150 + speed 40 (60 s) + clean grid 10.
  ch("kakuro", "Sum total", "Fill the grid without breaking a rule.", "C", "clean", false, all(FIN, f("mistakes", "eq", 0))),
  ch("kakuro", "Mental arithmetic", "Fill a Hard grid.", "H", "finish", false, all(FIN)),
  ch("kakuro", "Human calculator", "Fill the grid within 60 s.", "C", "speed", false, speed(40, 60)),
  // Three Cups (cups, cupsRev 3): 150 + speed 30 (quick picks) + clean picks 20.
  ch("cups", "Shell game", "Finish a run of Three Cups.", "C", "finish", false, all(FIN)),
  ch("cups", "Never fooled", "Pick the right cup in every heat.", "C", "clean", false, all(FIN, f("wrong", "eq", 0), f("missed", "eq", 0))),
  // Codebreaker (codebreaker): 150 + speed 30 + tries 20 (full at par). Its name clashes with Cryptogrid's
  // "Codebreaker" challenge above (codeword.speed); that title is left as it is (Joe, 18 Dec 2026), noted in the PR.
  ch("codebreaker", "Lock picked", "Crack the code.", "C", "finish", false, all(FIN)),
  ch("codebreaker", "Elementary", "Crack the code in 5 tries or fewer.", "C", "clean", false, all(FIN, f("crackedOn", "lte", 5)), "codebreaker.by-the-book"),
  // Blueprint (blueprint): 150 + speed 30 + cubes 20 (full at par).
  ch("blueprint", "Drafted", "Match all the shadows.", "C", "finish", false, all(FIN)),
  ch("blueprint", "Not a cube spare", "Match the shadows with par cubes.", "C", "clean", false, all(FIN, f("cubes", "lte", "@par"))),
  // Untangle (untangle): 150 + speed 30 + moves 20 (full at par).
  ch("untangle", "Loose ends", "Uncross every thread.", "C", "finish", false, all(FIN)),
  ch("untangle", "Straight through", "Untangle it in par moves.", "C", "clean", false, all(FIN, f("moves", "lte", "@par"))),

  // Round Trip (24 Dec 2026): 150 + length 25 (the best loop) + speed 25 (30 s).
  ch("roundtrip", "No place like home", "Join every town and get back to Start.", "C", "finish", false, all(FIN)),
  ch("roundtrip", "Travelling salesman", "Close the shortest loop there is.", "C", "par", false, all(FIN, eff(25))),
  ch("roundtrip", "Express tour", "Close the loop within 30 s.", "C", "speed", false, all(FIN, spd(25))),

  /* ================================================================ Action */
  // Iron Wall (bastion), bastionRev 8 (22 Dec 2026): armour 150 + base health 50; the counts below score nothing.
  ch("bastion", "Guns silent", "Knock out five turrets.", "C", "target", false, all(f("silenced", "gte", 5)), "bastion.drones"),
  ch("bastion", "Hold the wall", "Keep the base untouched.", "C", "clean", false, part("Base health", 50), "bastion.base"),
  ch("bastion", "Quick hands", "Make ten fast reloads.", "C", "maxout", false, all(f("fast", "gte", 10))),
  ch("bastion", "Stopped cold", "Cut the tracks of six tanks.", "C", "target", true, all(f("cut", "gte", 6)), "bastion.weak-at-the-knees"),
  // Roofbound (flip; the lava sprint, flipRev 19, 1 Jan 2027: distance 150 + time 50). Rounds on an older stamp keep the rule they were played under (the gates: crashes and gold landings).
  ch("flip", "Through the needle", "Get home without a stumble.", "C", "clean", false, all(flipRace(f("hits", "eq", 0), f("saves", "eq", 0)), flipRace(f("finished", "eq", 1), f("saves", "eq", 0))), "flip.double-or-nothing"),
  ch("flip", "Rock breaker", "Smash six rocks.", "C", "fullset", false, all(flipRace(f("smashes", "gte", 6), f("sweets", "gte", 20))), "flip.sweet-spot"),
  ch("flip", "Cave runner", "Get home on Hard with no more than one stumble.", "H", "clean", true, all(flipRace(f("hits", "lte", 1), f("saves", "lte", 2)), flipRace(f("finished", "eq", 1), f("saves", "lte", 2))), "flip.flow-rider"),
  // Grappler (swing; the race, swingRev 21, 22 Dec 2026, and through the forest, swingRev 24, 2 Jan 2027): the whole course, falls, and runs of eight clean catches.
  ch("swing", "Dry feet", "Cross the line without a fall.", "C", "clean", false, all(f("permille", "gte", 1000), f("restarts", "eq", 0)), "swing.gatecrasher"),
  ch("swing", "Vine time", "Catch 24 new vines in a row without a fall.", "C", "streak", false, all(f("streakBlocks", "gte", 3))),
  ch("swing", "King of the swingers", "Cross the line on Expert.", "E", "maxout", false, all(f("permille", "gte", 1000))),
  // Moon Climb (ricochet; the 90 second race, ricoRev 12, 2 Jan 2027): Normal's summit is 525 m, Hard's 490 m.
  ch("ricochet", "Moonlit summit", "Climb to the summit, 525 m up.", "C", "fullset", false, all(f("metres", "gte", 525)), "ricochet.scroll-keeper"),
  ch("ricochet", "Lantern lift", "Ride three sky lanterns.", "C", "fullset", false, all(f("rides", "gte", 3))),
  ch("ricochet", "Moonwalker", "Climb to the summit on Hard.", "H", "maxout", false, all(f("metres", "gte", 490))),
  // High Rise (skyline; the thrown floor, skylineRev 16, 1 Jan 2027): every deal's proved run is at 50 floors or more on Normal and
  // 42 on Expert; `perfects` counts its level floors (flush, balanced or paired) and `pairs` the pairs that settled.
  ch("skyline", "Topping out", "Build 40 floors.", "C", "target", false, all(f("blocks", "gte", 40)), "skyline.gold"),
  ch("skyline", "Spirit level", "Lay 30 level floors.", "C", "target", false, all(f("perfects", "gte", 30)), "skyline.perfects"),
  ch("skyline", "Steady crane", "Balance six pairs.", "C", "target", false, all(f("pairs", "gte", 6)), "skyline.steady-crane"),
  ch("skyline", "Skyscraper", "Build 40 floors on Expert.", "E", "maxout", true, all(f("blocks", "gte", 40))),
  // Slice (slice): food 120 + combos 40 + golden fruit 20 + bread tickets 10 + dodges 10.
  ch("slice", "Mild", "Score 100 without cutting a chilli.", "C", "clean", false, all(sc("gte", 100), f("bombsHit", "eq", 0))),
  ch("slice", "Golden delicious", "Slice every golden fruit.", "C", "fullset", false, all(f("goldenSliced", "gte", "@goldenDealt"), f("goldenDealt", "gte", 1))),
  ch("slice", "Combo chef", "Slice 110 foods in combos.", "C", "combo", false, all(tile("Combo foods", "gte", 110))),
  // Orbit (orbit; orbitRev 20, the race to the sun): the sun 150 + speed 50; slingshots and black holes only save time.
  ch("orbit", "Sun seeker", "Reach the sun.", "C", "finish", false, all(f("finished", "eq", 1))),
  ch("orbit", "Slingshot", "Pull all four slingshots.", "C", "fullset", false, all(f("slings", "gte", "@slingsTotal"), f("slingsTotal", "gte", 4))),
  ch("orbit", "Stargazer", "Fly into two black holes on Hard.", "H", "fullset", false, all(f("jumps", "gte", 2))),

  // The Storm (stormRev 4, 2 Jan 2027): survived 80 over three storms, gold cells 90, untouched 30 less 6 a hit.
  ch("storm", "Weathered", "Outlast all three storms.", "C", "finish", false, all(f("outlasted", "eq", 1))),
  ch("storm", "Silver lining", "Collect all 30 gold cells.", "C", "fullset", false, all(f("cells", "gte", 30))),
  ch("storm", "Dry as a bone", "Outlast all three storms without a single hit.", "C", "clean", true, all(f("outlasted", "eq", 1), f("hits", "eq", 0))),
  // Charge & Bank (24 Dec 2026): energy secured 200.
  ch("chargebank", "Living dangerously", "Bank after the third warning light three times.", "C", "target", false, all(f("clutches", "gte", 3))),
  ch("chargebank", "Safe deposit", "Bank the whole target without losing a charge to a surge.", "C", "clean", false, all(f("banked", "gte", "@target"), f("target", "gte", 1), f("wipes", "eq", 0))),
  ch("chargebank", "Money in the bank", "Bank the whole target on Hard.", "H", "maxout", false, all(f("banked", "gte", "@target"), f("target", "gte", 1))),
  // Night Shift (24 Dec 2026): gold and escapes 90, speed 60, unseen 50.
  ch("nightshift", "In and out", "Escape all three floors with the gold.", "C", "finish", false, all(f("floors", "gte", 3), f("bars", "gte", 3))),
  ch("nightshift", "Clocking off", "Escape all three floors within the target time.", "C", "speed", false, all(f("floors", "gte", 3), f("finishSeconds", "lte", "@parSeconds"))),
  ch("nightshift", "Not a soul", "Escape all three floors without being spotted.", "C", "clean", true, all(f("unseenFloors", "gte", 3), f("seen", "eq", 0))),
  // Vertigo (24 Dec 2026): course 150, speed 50.
  ch("vertigo", "Head for heights", "Reach the gate without a fall.", "C", "clean", false, all(f("finished", "eq", 1), f("falls", "eq", 0))),
  ch("vertigo", "Rolling start", "Reach the gate by the target time.", "C", "speed", false, part("Speed", 50)),
  ch("vertigo", "Tightrope", "Reach the gate on Expert without a fall.", "E", "clean", true, all(f("finished", "eq", 1), f("falls", "eq", 0))),
  // The Divide (divideRev 3, 1 Jan 2027): cuts 110, cages 30, gold beacons 30, time 20, lives left 10.
  ch("divide", "Land grab", "Win without losing a life.", "C", "clean", false, all(f("won", "eq", 1), f("cuts", "eq", 0))),
  ch("divide", "Beacon hill", "Take all three gold beacons.", "C", "fullset", false, all(f("beacons", "gte", 3))),
  ch("divide", "Divide and conquer", "Win on Expert.", "E", "finish", false, all(f("won", "eq", 1))),
  // One Bolt (27 Dec 2026): robots 130, first bolt 40, speed 30.
  ch("onebolt", "Short circuit", "Blow up every hall.", "C", "finish", false, all(f("cleared", "eq", 1))),
  ch("onebolt", "First strike", "Clear 4 halls with their first bolt.", "C", "clean", false, all(f("first", "gte", 4))),
  ch("onebolt", "Live wire", "Blow up every hall on Expert.", "E", "finish", false, all(f("cleared", "eq", 1))),
  // All-Rounder (2 Jan 2027): sprint, long jump, high jump, hammer and pole vault, 40 each.
  ch("allrounder", "Full card", "Make a mark in all five events.", "C", "finish", false, all(f("finished", "eq", 1), f("marked", "gte", 5))),
  ch("allrounder", "Sky high", "Take every point in the pole vault.", "C", "maxout", false, part("Pole vault", 40)),
  ch("allrounder", "Three golds", "Take every point in three events on Hard.", "H", "maxout", false, all(f("full", "gte", 3))),
  // The Reactor (24 Dec 2026): electricity 100, systems 60, emergencies 25, no meltdown 15.
  ch("reactor", "Cool running", "Reach the buzzer without a meltdown.", "C", "finish", false, all(f("finished", "eq", 1), f("meltdown", "lt", 1))),
  ch("reactor", "All quiet", "Clear every alarm first try.", "C", "clean", false, all(f("cleanAlarms", "gte", "@alarms"), f("alarms", "gte", 1))),
  ch("reactor", "Steady state", "Hold all four systems in range for 48 s each.", "C", "maxout", false, part("Systems maintained", 60)),

  /* ================================================================ Retro */
  // Tempo (beat, beatRev 16): shared notes 150 + five choices up to 10 each.
  ch("beat", "Fever pitch", "Start four fevers.", "C", "fullset", false, all(f("fevers", "gte", 4))),
  ch("beat", "Golden ear", "Choose Advanced all five times.", "C", "maxout", false, all(f("advanced", "gte", 5)), "beat.gold"),
  ch("beat", "Encore", "Score 185 or more.", "C", "bigscore", true, score(185), "beat.score180"), // Changed with Joe's approval, 26 Nov 2026 (question 2: Tempo's Encore 180 → 185, D5's beatRev 13)
  // Blockzone (blockfall): one part, the rows cleared, 200 (blockfallRev 6, 22 Dec 2026): the last two read the run's own
  // numbers, since the Low stack and Multi-line clears parts they read went with it.
  ch("blockfall", "Thirty rows", "Clear 30 rows.", "C", "target", false, all(f("lines", "gte", 30)), "blockfall.thirty-lines"),
  ch("blockfall", "Low rider", "Clear 10 rows and finish within the bottom four rows.", "C", "clean", false, all(f("height", "lte", 4), f("lines", "gte", 10)), "blockfall.low"),
  ch("blockfall", "Multi-tasker", "Clear four rows at once twice.", "C", "combo", false, all(f("quads", "gte", 2)), "blockfall.multi"),
  // Breaker (breaker; brkRev 18, 2 Jan 2027): bricks 85 + charged hits 55 + clear 35 + speed 25.
  ch("breaker", "Twenty-four carat", "Break every gold brick.", "C", "fullset", false, all(f("goldBroken", "gte", "@goldDealt"), f("goldDealt", "gte", 1))),
  ch("breaker", "No drops", "Break 55 bricks without losing a life.", "C", "clean", false, all(f("bricks", "gte", 55), f("losses", "eq", 0))), // Changed with Joe's approval, 27 Nov 2026 (question B2: counts the bricks themselves on brkRev 13)
  ch("breaker", "Wall breaker", "Clear the whole wall on Hard.", "H", "finish", false, all(f("cleared", "eq", 1))),
  // Fission (burst, burstRev 18): waves 150 + clear speed 30 + accuracy 20.
  ch("burst", "Golden touch", "Set off five fusions.", "C", "fullset", false, all(f("fusions", "gte", 5))),
  ch("burst", "Sharpshooter", "Earn all 20 accuracy points.", "C", "clean", false, all(f("accuracyPts", "gte", 20))),
  ch("burst", "Meltdown", "Clear all five waves.", "C", "finish", false, all(f("done", "eq", 1))),
  // Spacewalk (cross; the timetable, crossRev 19, 26 Dec 2026: five deliveries, each to a bay that opens and shuts).
  // Express delivery: 20 of crossRev 18's 30 points for completion speed on the rounds before.
  ch("cross", "Unscathed", "Make four deliveries without a hit.", "C", "clean", false, all(f("crossings", "gte", 4), f("livesLost", "eq", 0))),
  ch("cross", "Express delivery", "Dock at four open bays.", "C", "target", false, all(crossTimetable(f("openBays", "gte", 4), f("speed", "gte", 20)))),
  ch("cross", "Keep moving", "Make all five deliveries within 55 s.", "C", "speed", true, all(f("crossings", "gte", 5), f("endedSeconds", "lte", 55))),
  // Hover (hover; hoverRev 17, the skimming race: distance 150 + speed 50). Rounds on an older stamp keep the rule they were played under.
  ch("hover", "Tight squeeze", "Cross the line with two crashes at most.", "C", "clean", false, all(hoverSkim(f("finished", "eq", 1), f("narrows", "gte", 4), f("tightGates", "gte", 5)), hoverSkim(f("crashes", "lte", 2), f("narrows", "gte", 4), f("tightGates", "gte", 5)))),
  ch("hover", "Chain gang", "Chain ten skips and rolls in a row.", "C", "streak", false, all(hoverSkim(f("bestChain", "gte", 10), f("bestRun", "gte", 10), f("starChains", "gte", 5)))),
  ch("hover", "All the way", "Cross the finish line.", "C", "finish", true, all(hoverRace(f("finished", "eq", 1), f("gates", "gte", "@totalGates")), hoverRace(f("finished", "eq", 1), f("totalGates", "gte", 1)))),
  // Stampede (stampede; stampedeRev 1, 27 Dec 2026): gates 100 + walls 50 + clean passes 30 + men picked up 20.
  ch("stampede", "Over the top", "Get over all three walls.", "C", "finish", false, part("Walls", 50)),
  ch("stampede", "All present", "Pass every saw and mob without losing a man.", "C", "clean", false, part("Clean passes", 30)),
  ch("stampede", "Strength in numbers", "Score 175 on Hard.", "H", "maxout", false, score(175)),
  // Swerve (swerve; swerveRev 6, 31 Dec 2026, the space race: course 150 + time 50). Rounds on an older stamp keep the rule they were played under.
  ch("swerve", "Close shave", "Fly close past 50 rocks in one race.", "C", "maxout", false, all(swerveRace(f("passes", "gte", 50), full("Near misses", 50)))),
  ch("swerve", "Over and through", "Finish with five flips that paid.", "C", "fullset", false, all(swerveRace(f("flips", "gte", 5), f("lanceBreaks", "gte", 20)), swerveRace(f("finished", "eq", 1), f("lanceBreaks", "gte", 20))), "swerve.lance-through"),
  ch("swerve", "Clean through", "Finish the course on Hard without a hit.", "H", "clean", true, all(swerveRace(f("crashes", "eq", 0), full("Untouched", 20)), swerveRace(f("finished", "eq", 1), full("Untouched", 20)))),
  // Pinball (pinball, pinRev 11 and 12): general table 40 + letters 25 + drop targets 20 + skill shots 15 + called ramps 30 + combinations 30 + multiball 15 + jackpots 25.
  ch("pinball", "Multiball madness", "Start multiball.", "C", "target", false, part("Multiball", 25), "pinball.multiball"),
  ch("pinball", "Spell it out", "Spell J-O-U-L-Z in one game.", "C", "maxout", false, part("Letters", 20), "pinball.joulz"),
  ch("pinball", "Jackpot", "Hit three jackpots.", "C", "fullset", true, all(f("jackpots", "gte", 3))), // Changed with Joe's approval, 27 Nov 2026 (question B2: counts the jackpots themselves on pinRev 9)
  // Rally (rally, rallyRev 18): finishes 130 + gold returns 30 + setups 20 + blue returns 20.
  ch("rally", "Pink pong", "Strike pink pads five times.", "C", "target", false, all(f("targetHits", "gte", 5))), // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
  ch("rally", "Target practice", "Score four narrow finishes.", "C", "fullset", false, all(f("difficults", "gte", 4))),
  // rallyRev 17 (22 Dec 2026): the run ends at 200, so the goal is inside what a full run needs.
  ch("rally", "Rally king", "Return 15 gold balls on Hard.", "H", "target", false, all(f("goldHits", "gte", 15))),
  // Meteor (snake; snakeRev 19, the rush: stars 150 + gold stars 50). Rounds on an older stamp keep the rule they were
  // played under.
  ch("snake", "Star eater", "Eat 30 stars.", "C", "target", false, all(meteorRush(f("pellets", "gte", 30), meteorLoops(f("pellets", "gte", 35), f("meteorParts.core", "gte", 120))))),
  ch("snake", "Comet tail", "Score 165 or more.", "C", "bigscore", false, score(165)), // Changed with Joe's approval, 26 Nov 2026 (question 4: 150 got easier on snakeRev 16)
  ch("snake", "Golden comet", "Eat six gold stars.", "C", "fullset", false, all(meteorRush(f("goldStars", "gte", 6), meteorLoops(f("goldStars", "gte", 8), f("goldStars", "gte", "@goldStarsDealt"))), meteorRush(f("goldStars", "gte", 6), meteorLoops(f("goldStars", "gte", 8), f("goldStarsDealt", "gte", 7))))),
  // Wavefront (wavefront, wavRev 20): waves 75, leaders first 45, clean fights 50, gunship 5, mothership 20, completion speed 5. Older rounds started with three lives.
  ch("wavefront", "Boss fight", "Destroy the mothership.", "C", "finish", false, all(f("bossKilled", "gte", 1))),
  ch("wavefront", "Saucer spotter", "Shoot down three saucers.", "C", "fullset", false, all(f("saucers", "gte", 3))),
  ch("wavefront", "Not a scratch", "Destroy the mothership without losing a life.", "H", "clean", true, all(f("bossKilled", "gte", 1), { c: "since", path: "wavRev", from: 20, then: f("livesLost", "lte", 0), before: f("lives", "gte", 3) })),

  // Circuit Duel (24 Dec 2026): fresh wire 150, best streak 30, sparks retained 20.
  ch("circuit", "Fully wired", "Light 120 fresh tiles.", "C", "target", false, all(f("fresh", "gte", 120))),
  ch("circuit", "No shorts", "Reach the buzzer without a burn-out.", "C", "clean", false, all(f("burns", "eq", 0), f("dead", "lt", 1), f("fresh", "gte", 1))),
  ch("circuit", "Current affairs", "Light 60 fresh tiles in a row.", "C", "streak", false, all(f("best", "gte", 60))),
  // Gold Rush (24 Dec 2026): banked 200.
  ch("goldrush", "One and done", "Bank 200 in one trip.", "C", "maxout", false, all(f("banked", "gte", 200), f("trips", "eq", 1))),
  ch("goldrush", "Finders keepers", "Bank 100 without losing a gem.", "C", "clean", false, all(f("banked", "gte", 100), f("lost", "eq", 0))),
  ch("goldrush", "Deep pockets", "Dig 50 rows down.", "C", "target", false, all(f("deepest", "gte", 50))),
  // Touchdown (24 Dec 2026): landings 100, precision 60, efficiency 20, speed 20.
  ch("touchdown", "Small steps", "Land on all five pads.", "C", "finish", false, all(f("landedAll", "eq", 1))),
  ch("touchdown", "Feather touch", "Make three perfect landings.", "C", "target", false, all(f("perfects", "gte", 3))),
  ch("touchdown", "The right stuff", "Make five perfect landings on Hard.", "H", "maxout", true, all(f("perfects", "gte", 5))),
  // Past Lives (27 Dec 2026): cells 150, shields 20, speed 30.
  ch("pastlives", "Nine lives", "Live nine lives.", "C", "target", false, all(f("livesDone", "gte", 9))),
  ch("pastlives", "Keep your distance", "Live every life without touching a ghost.", "C", "clean", false, all(f("finished", "eq", 1), f("shields", "gte", "@shieldsDealt"))),
  ch("pastlives", "Standing room only", "Live all 10 lives on Hard.", "H", "finish", true, all(f("finished", "eq", 1))),
  // Return to Sender (27 Dec 2026): ships 130, to sender 50, city 20.
  ch("sender", "Wrong address", "Sink six ships with their own missiles.", "C", "target", false, all(f("returned", "gte", 6))),
  ch("sender", "City limits", "Clear every wave with all three domes up.", "C", "clean", false, all(f("cleared", "eq", 1), f("domes", "gte", 3))),
  ch("sender", "Sunk by sender", "Clear every wave on Hard.", "H", "finish", true, all(f("cleared", "eq", 1))),
  // Swallow the Sun (27 Dec 2026): worlds 80, skims 40, the sun 50, speed 30.
  ch("swallow", "Star supper", "Eat the sun.", "C", "finish", false, all(f("sun", "eq", 1))),
  ch("swallow", "Thin slices", "Skim and eat six worlds bigger than you.", "C", "target", false, all(f("skims", "gte", 6))),
  ch("swallow", "Whole in one piece", "Eat the sun on Hard and never be torn.", "H", "clean", false, all(f("sun", "eq", 1), f("bumps", "eq", 0))),
  // Flail (27 Dec 2026; flailRev 3, 1 Jan 2027: a throw, out and home, is what a swing was; the same stored number): wrecked 30, big cuts 40, few throws 50, speed 60, shields 20.
  ch("flail", "Wrecking ball", "Clear all six waves.", "C", "finish", false, all(f("cleared", "eq", 1))),
  ch("flail", "Bowled over", "Wreck six ships in one throw.", "C", "target", false, all(f("bestSwing", "gte", 6))),
  ch("flail", "Shields up", "Clear Hard with three shields left.", "H", "clean", false, all(f("cleared", "eq", 1), f("shields", "gte", 3))),

  /* ================================================================ Sports */
  // Ringer (alleyroll; the comeback, alleyRollRev 3, 18 Dec 2026): ring points 120 + called cups 40 + bank shots 20 +
  // hot streak 20. New names (the rev 2 challenges named the gold cup and the pocket hits, which rev 3 has not).
  // alleyRollRev 4 (22 Dec 2026) has one part (ring points), so each reads the stored count: the same feat on both stamps.
  ch("alleyroll", "Off the cushion", "Score four bank shots off the back cushion.", "C", "fullset", false, all(f("banks", "gte", 4))),
  ch("alleyroll", "Hot hand", "Land six balls in a row on 6 points or better.", "C", "streak", false, all(f("streak", "gte", 5))),
  ch("alleyroll", "Called it", "Land in the gold cup five times on Hard.", "H", "fullset", false, all(f("called", "gte", 5))),
  // Swish (bintoss; binRev 11, 22 Dec 2026): one part, so its goals read the run's stored counts (a run ends at 200, so
  // eight in is the most a run of two-item calls holds).
  // binRev 9's hoops and far buckets are gone: the two kept ids (bintoss.hoops, bintoss.finish) carry the comeback's
  // challenges in their places, so a player's stored completions stay on the same two slots.
  ch("bintoss", "Trick shots", "Sink five called shots.", "C", "fullset", false, all(f("called", "gte", 5)), "bintoss.hoops"),
  ch("bintoss", "Nothing but bucket", "Sink eight throws.", "C", "clean", false, all(f("baskets", "gte", 8)), "bintoss.finish"),
  ch("bintoss", "Bank manager", "Sink three double calls on Hard.", "H", "maxout", true, all(f("doubles", "gte", 3))),
  // Flightpath (bullseye; bullRev 13, 2 Jan 2027): arrow total 140 + inner tens 60. The three kept ids carry the live
  // stamp's challenges in their places, so a player's stored completions stay on the same three slots.
  ch("bullseye", "Calm hands", "Score 100 ring points.", "C", "fullset", false, all(f("total", "gte", 100)), "bullseye.on-a-roll"),
  ch("bullseye", "Dead centre", "Put ten arrows in the X.", "C", "maxout", false, all(f("xs", "gte", 10)), "bullseye.dead"),
  ch("bullseye", "Read the wind", "Put six arrows in the X on Hard.", "H", "fullset", true, all(f("xs", "gte", 6)), "bullseye.one-hundred-and-twelve"),
  // Crazy Golf (minigolf): holes 120 + par 40 + under par 20 + speed 20 (53 s).
  // golfRev 6 (22 Dec 2026): birdies and time no longer score, so those goals read the counts stored with the run.
  ch("minigolf", "Birdie", "Hole one under par.", "C", "par", false, all({ c: "since", path: "golfRev", from: 6, then: f("birdies", "gte", 1), before: line("Under par", "gte", 4) })),
  ch("minigolf", "Par for the course", "Hole all five in par or better.", "C", "par", false, all({ c: "since", path: "golfRev", from: 8, then: full("Par", 120), before: { c: "since", path: "golfRev", from: 6, then: full("Par", 80), before: full("Par", 40) } })),
  ch("minigolf", "Quick round", "Hole all five within 53 s.", "C", "speed", false, all({ c: "since", path: "golfRev", from: 6, then: f("holed", "gte", 5), before: full("Speed", 20) }, { c: "since", path: "golfRev", from: 6, then: f("finishS", "lte", 53), before: full("Speed", 20) })),
  // golfRev 3 (15 Nov 2026): Hard's par is the best route, so its under-par bonus is for holing in par.
  ch("minigolf", "Under, under", "Hole all five in par or better on Hard.", "H", "par", true, all({ c: "since", path: "golfRev", from: 8, then: full("Par", 120), before: { c: "since", path: "golfRev", from: 6, then: full("Par", 80), before: full("Under par", 20) } })),
  // Cue Ball (pool): your balls 140 + black 10 + pots in a row 30 + speed 20 (69 s).
  // poolRev 8 (22 Dec 2026): the black pays 30 and pots in a row no longer score, so Run out reads the stored count.
  ch("pool", "Behind the eight", "Pot the black.", "C", "finish", false, all({ c: "since", path: "poolRev", from: 8, then: full("Black", 30), before: full("Black", 10) }), "pool.black"),
  ch("pool", "Clean break", "Pot the black without a foul.", "C", "clean", false, all({ c: "since", path: "poolRev", from: 8, then: full("Black", 30), before: full("Black", 10) }, f("fouls", "eq", 0))),
  ch("pool", "Run out", "Pot a ball straight after another, six times.", "C", "streak", false, all({ c: "since", path: "poolRev", from: 8, then: f("follows", "gte", 6), before: full("Pots in a row", 30) }), "pool.streak"),
  // Curl Champ (curling; curlRev 10, 2 Jan 2027): stones 140 + final house 60 (curlRev 8, 26 Dec 2026: four stones, not eight). The three kept ids carry the live stamp's
  // challenges in their places, so a player's stored completions stay on the same three slots.
  ch("curling", "Shot stone", "Finish holding shot.", "C", "target", false, all(f("holding", "eq", 1)), "curling.shot-stone"),
  ch("curling", "House party", "Finish with three stones nearer than every red.", "C", "maxout", false, part("Final house", 60), "curling.house-clearance"),
  ch("curling", "Red ring circus", "Stop all four stones in the red ring.", "C", "fullset", true, all({ c: "since", path: "curlRev", from: 8, then: f("inFourFoot", "eq", 4), before: f("inFourFoot", "eq", 8) }), "curling.red-ring-circus"),
  // Home Run (homerun, homerunRev 7 since 18 Dec 2026, comebacks build 2): runs 100 + home runs 30 + gap hits 30 + good
  // eye 20 + perfect contact 20. "Perfect ten" (rev 5's perfect streak, gone on rev 7) became "Gap finder".
  // homerunRev 8 (22 Dec 2026): those three no longer score, so the same goals read the counts stored with the run; an
  // older stamp's run reads its parts as before.
  ch("homerun", "Good eye", "Leave five balls outside the zone alone.", "C", "target", false, all({ c: "since", path: "homerunRev", from: 8, then: f("taken", "gte", 5), before: full("Good eye", 20) })),
  ch("homerun", "Out of the park", "Hit three home runs.", "C", "fullset", false, all({ c: "since", path: "homerunRev", from: 8, then: f("homers", "gte", 3), before: full("Home runs", 30) }), "homerun.homers"),
  ch("homerun", "Gap finder", "Land five hits in the lit gaps.", "C", "target", true, all({ c: "since", path: "homerunRev", from: 8, then: f("gapHits", "gte", 5), before: full("Gap hits", 30) })),
  // Top Bins (freekick, freekickRev 8 since 18 Dec 2026, comebacks build 2): goals 100 + top bins 40 + under the wall 20 +
  // pass and strike 25 + five in a row 15. "Skill shooter" (rev 5's skill shots, gone on rev 8) became "Pass master".
  // freekickRev 9 (22 Dec 2026, the agreed gameplay): goals 160 + top corners 40; the run and the passes are plain counts.
  ch("freekick", "Five alive", "Score five in a row.", "C", "streak", false, all(f("bestRun", "gte", 5))),
  ch("freekick", "Pass master", "Score five goals off the short pass.", "C", "target", false, all(f("passGoals", "gte", 5))),
  ch("freekick", "Top bins", "Score four top bins.", "C", "fullset", true, part("Top corners", 40)),
  // Apex (racing): racingRev 6 the race 150 + finish time 50; before it pace 160 + clean sectors 40.
  // D6 (23 Nov 2026): racingRev 5's clean sectors are 10 each (full at 4), racingRev 4's 5 each; four clean either way.
  // racingRev 6 (22 Dec 2026): clean sectors no longer score, so the goal reads the count stored with the run.
  ch("racing", "Clean half", "Drive four sectors clean.", "C", "clean", false, all({ c: "since", path: "racingRev", from: 6, then: f("clean", "gte", 4), before: { c: "since", path: "racingRev", from: 5, then: line("Clean sectors", "gte", 40), before: line("Clean sectors", "gte", 20) } })),
  // racingRev 4 (the Sports overhaul, 15 Nov 2026): the stored average speed itself on the three circuits, each with its
  // own pace range; older stamps keep the Pace line (110 there is 200 km/h).
  ch("racing", "Two hundred club", "Average 200 km/h.", "C", "speed", false, all({ c: "since", path: "racingRev", from: 4, then: f("pace10", "gte", 2000), before: line("Pace", "gte", 110) })),
  ch("racing", "Grand slam", "Drive all eight sectors clean on Expert.", "E", "clean", false, all({ c: "since", path: "racingRev", from: 5, then: f("clean", "gte", 8), before: full("Clean sectors", 40) })),

  // Downhill (24 Dec 2026): course 150, time 50; downhillRev 4 (26 Dec 2026): course 100, clean gates 60, time 40; downhillRev 5 (31 Dec 2026):
  // course 150, time 50 against the proved best run, so the goal is 30 of them.
  ch("downhill", "Between the poles", "Reach the finish without missing a gate.", "C", "clean", false, all(f("finished", "eq", 1), f("missed", "eq", 0))),
  ch("downhill", "Racing line", "Finish fast: 30 time points or more.", "C", "speed", false, all({ c: "since", path: "downhillRev", from: 5, then: line("Time", "gte", 30), before: { c: "since", path: "downhillRev", from: 4, then: full("Time", 40), before: full("Time", 50) } })),
  ch("downhill", "Black run", "Reach the finish on Expert.", "E", "finish", true, all(f("finished", "eq", 1))),
  // Slipstream (24 Dec 2026): race 150, finish time 50.
  ch("slipstream", "Off the front", "Finish ahead of all five rivals.", "C", "finish", false, all(f("finished", "eq", 1), f("beaten", "gte", "@rivals"))),
  ch("slipstream", "Catapult", "Make three slingshots.", "C", "target", false, all(f("slingshots", "gte", 3))),
  ch("slipstream", "Gold medal", "Finish ahead of every rival on Hard.", "H", "finish", false, all(f("finished", "eq", 1), f("beaten", "gte", "@rivals"))),
  // Puck Rush (24 Dec 2026; puckRev 4): goals 140, first shots 20, speed 40.
  ch("puckrush", "Double hat-trick", "Score six goals.", "C", "target", false, all(f("goals", "gte", 6))),
  ch("puckrush", "Clinical", "Reach the target and score with every shot.", "C", "clean", false, all(f("finished", "eq", 1), f("goals", "gte", "@shots"))),
  ch("puckrush", "Power play", "Reach the target within 30 s.", "C", "speed", false, all(f("finished", "eq", 1), f("endedSeconds", "lte", 30))),

  /* ================================================================ Cards and Board */
  // Five Hands (fivehands): rows plus the picked column, × 1.4, capped at 200.
  ch("fivehands", "Handsome", "Score 150 or more.", "C", "bigscore", false, score(150)),
  ch("fivehands", "Pick of the bunch", "Pick the best bonus column on the table.", "C", "par", false, all(f("column", "gte", 0), f("columnPoints", "gte", "@bestColumnPoints"))),
  // Changed with Joe's approval, 16 Nov 2026 (level challenge thresholds): 170 → 160.
  ch("fivehands", "High roller", "Score 160 or more on Hard.", "H", "bigscore", true, score(160)),
  // Free Cell (freecell): cards 105 + par moves 50 + speed 45 (28 s).
  ch("freecell", "All home", "Get all 36 cards home.", "C", "finish", false, part("Cards", 105)),
  ch("freecell", "By the book", "Finish within an eighth over par.", "C", "par", false, part("Par moves", 50)),
  ch("freecell", "Card sharp", "Finish within 28 s.", "C", "speed", true, part("Speed", 45)),
  // Mahjong Solitaire (mahjong): pairs 150 + no shuffles 20 + speed 30 (65 s).
  // Renamed 22 Dec 2026 (mahjongRev 6 has no Shuffle); it keeps the id its stored progress is under.
  ch("mahjong", "Clean sweep", "Clear every pair before time runs out.", "C", "clean", false, all(full("Pairs", 150), full("No shuffles", 20)), "mahjong.no-shuffle"),
  // Changed with Joe's approval, 16 Nov 2026 (level challenge thresholds): the text matches Hard's speed rule (65 s → 25 s).
  ch("mahjong", "Tile rush", "Clear a Hard stack within 75 s.", "H", "speed", false, part("Speed", 30)),
  // Minefield (minesweeper): safe squares 150 + no mines hit 20 + speed 30 (37 s on minesRev 3, today's Normal, as on
  // minesRev 2, now Hard; 50 s on rev 1). Joe, 16 Nov 2026: Normal keeps 37 s so it stays a clear step below Hard.
  // 29 s on minesRev 13 (2 Jan 2027).
  ch("minesweeper", "Light feet", "Clear the board without hitting a mine.", "C", "clean", false, all(full("Safe squares", 150), { c: "since", path: "minesRev", from: 8, then: full("Accuracy", 20), before: full("No mines hit", 20) })),
  ch("minesweeper", "Sweep", "Clear the board within 29 s.", "C", "speed", false, part("Speed", 30)),
  ch("minesweeper", "Bomb disposal", "Clear an Expert field.", "E", "finish", true, part("Safe squares", 150)),
  // Thirteen (pyramid): pyramid cards 140 + cleared 15 + speed 25 (22 s since pyramidRev 4, D6; 20 s before) + pyramid pairs 20.
  ch("pyramid", "Lucky thirteen", "Clear the pyramid.", "C", "finish", false, part("Cleared", 15)),
  ch("pyramid", "Paired up", "Make ten pairs from two pyramid cards.", "C", "combo", false, part("Pyramid pairs", 20)),
  ch("pyramid", "Unlucky for some", "Clear the pyramid within 22 s.", "C", "speed", false, part("Speed", 25)),
  // Summit (tripeaks): cards 105 + peak tops 30 + longest run 10 + clear 10 + stock par 20 + speed 25 (20 s).
  ch("tripeaks", "Peak bagger", "Clear all three peak tops.", "C", "fullset", false, part("Peak tops", 30)),
  ch("tripeaks", "Up and down", "Make a run of six cards.", "C", "streak", false, part("Longest run", 10)),
  ch("tripeaks", "Base camp", "Clear it within 8 over stock par.", "C", "par", false, part("Stock par", 20)),
  ch("tripeaks", "Summit sprint", "Clear a Hard deal within 31 s.", "H", "speed", true, part("Speed", 25)),

  // Rummy Rush (24 Dec 2026): combined cards 140, turn par 60.
  ch("rummy", "Down and out", "Go out with all seven cards combined.", "C", "finish", false, all(f("out", "eq", 1), f("melded", "gte", 7))),
  ch("rummy", "Beat the deal", "Go out within the deal’s par in turns.", "C", "par", false, all(f("out", "eq", 1), f("turns", "lte", "@par"))),
  ch("rummy", "Melding mind", "Go out within par on Hard.", "H", "par", false, all(f("out", "eq", 1), f("turns", "lte", "@par"))),
  // Hit Me (27 Dec 2026): ships 90, twenty-ones 90, unhurt 20.
  ch("hitme", "Hold the table", "Deal with every ship and keep all 3 lives.", "C", "clean", false, all(f("cleared", "eq", 1), f("lives", "gte", 3))),
  ch("hitme", "Card counter", "Shoot down 30 ships with hands of 21.", "C", "maxout", false, all(f("part_goals", "gte", 110))),
  ch("hitme", "Last card standing", "Deal with every ship on Expert.", "E", "finish", false, all(f("cleared", "eq", 1))),

  /* ================================================================ Strategy */
  // Ball Tracker (balltrack) left for Logic as a puzzle (btRev 11, comebacks build 2, 18 Dec 2026): its three arcade
  // challenges (Combo breaker, Golden marbles, Lost no marbles) went with the marble run; its Logic three are below.
  // Coral Pop (bubble): bubbles 120 + treasure 60 + shots 20 (bubbleRev 16, 22 Dec 2026; the same on bubbleRev 17, 2 Jan 2027).
  ch("bubble", "Reef raider", "Clear the whole reef.", "C", "finish", false, all(full("Bubbles cleared", 120)), "bubble.clear"),
  ch("bubble", "Treasure chest", "Drop all six chests.", "C", "fullset", false, all(full("Treasure", 60)), "bubble.chests"),
  ch("bubble", "Every shot counts", "Clear the reef in 20 shots on Hard.", "H", "maxout", false, all(full("Shots", 20))),
  // Rainbow Bridge (inkbridge): coins potted 60 + ink saved 54 + plucks 55 + speed 31 (inkRev 22, 1 Jan 2027).
  ch("inkbridge", "Pot of gold", "Pot all six coins.", "C", "finish", false, all(full("Coins potted", 60))),
  ch("inkbridge", "Ink saver", "Pot every coin within its ink target.", "C", "par", false, all(full("Ink saved", 54))),
  ch("inkbridge", "Quick draw", "Pot all six coins on Hard with 37 seconds left.", "H", "maxout", false, all(full("Speed", 31))),
  // Gemstone (matchup): goals 60 + treasure 50 + gems 50 + refills 40 (matchupRev 17, 2 Jan 2027).
  ch("matchup", "Forward planner", "Earn every refill point.", "C", "maxout", false, all(full("Refills", 40))),
  ch("matchup", "Goal getter", "Meet five colour goals.", "C", "fullset", false, all(full("Colour goals", 60))),
  ch("matchup", "Treasure hunter", "Bring two treasure chests down on Expert.", "E", "fullset", false, all(full("Treasure", 50))),
  // Tilt (tilt): mazes 130 + par times 70 (tiltRev 16, 2 Jan 2027). A clean run and speed no longer score, so those two
  // challenges read the run's own falls and finish time.
  ch("tilt", "No falls", "Finish all three mazes without a marble falling.", "C", "clean", false, all(full("Mazes", 130), f("falls", "eq", 0))),
  ch("tilt", "Par four", "Beat par time in all three mazes.", "C", "par", false, all(full("Par times", 70))),
  ch("tilt", "Marble madness", "Finish all four Hard mazes within 58 s.", "H", "speed", true, all(full("Mazes", 130), f("endedSeconds", "lte", 58))),
  // Outpost (24 Dec 2026): enemies destroyed 120, hearts kept 40, early waves defended 40.
  // Bring It Down (27 Dec 2026): towers 110, one charge 50, homes safe 20, speed 20.
  ch("bringdown", "Falling into place", "Bring down every tower.", "C", "finish", false, all(f("won", "eq", 1))),
  ch("bringdown", "Demolition expert", "Take all five blocks with one charge each.", "C", "maxout", false, all(f("oneCharge", "gte", 5))),
  ch("bringdown", "Good neighbours", "Bring down every tower on Hard and hit no homes.", "H", "clean", false, all(f("won", "eq", 1), f("homesHit", "eq", 0))),
  ch("outpost", "Not on my watch", "Hold the outpost through every wave.", "C", "finish", false, all(f("finished", "eq", 1), f("held", "gte", "@waves"))),
  // outpostRev 3 (2 Jan 2027, the forked valleys): waves started early and the base's health, for the hearts and the early waves
  // of outpostRev 2, which runs played before it are still read by.
  ch("outpost", "Bring it on", "Take all 20 points for starting waves early.", "C", "maxout", false, all(outpostValleys(full("Sent early", 20), full("Early waves defended", 40)))),
  ch("outpost", "All heart", "Hold every wave with all 100 health left.", "C", "clean", false, all(f("finished", "eq", 1), outpostValleys(f("health", "gte", 100), f("hearts", "gte", 4)))),
];
/* eslint-enable max-len */

/** Levels whose challenges can be completed now (wave 2: Classic only; Hard and Expert wait for wave 3.5). */
export const LIVE_CHALLENGE_LEVELS: readonly ChallengeLevel[] = ["classic"];
