/**
 * The level pace (paceRev 1, 2 Jan 2027; src/lib/duel/levelPace.ts, docs/design/difficulty/puzzle-levels-jan-2027.md), on
 * the deals rooms get now, every game of LEVEL_PACE and LEVEL_PACE_SETTINGS at every level:
 *   1. the stamp, the clock and the full-speed second are the table's, and no clock is over 120 s;
 *   2. nothing of it is dealt while a check pins the era before it (level-pace-legacy-check has those deals whole);
 *   3. a game whose boards the pace leaves alone (SAME_BOARDS) deals exactly the board it did, clock fields aside;
 *   4. every deal can reach 200 through the server: a player who makes no mistake and wastes no time does, or the board's
 *      own proved route does (OWN_200 names the check that has it);
 *   5. the "?" help and the level lines name the table's seconds and no others.
 *
 * `bun scripts/level-pace-check.ts [--part=k/n] [--seeds=3] [--games=a,b]`
 */
import { puzzleTimeLimitMs } from "../src/lib/duel/catalogue";
import { setDealPin } from "../src/lib/duel/dealEra";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { PACE_REV } from "../src/lib/duel/levelPace";
import { LEVEL_PACE, LEVEL_PACE_SETTINGS } from "../src/lib/duel/levelPace.data";
import { encodePairFlips } from "../src/lib/duel/pairmatch";
import { decodePushSolution, encodePushMoves, pushShutters, walkPushSolution } from "../src/lib/duel/push";
import type { PuzzleData, PushPuzzleData, PuzzleType } from "../src/lib/duel/types";
import { levelAbout } from "../src/lib/levels/levelAbout";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { speedLevelLine } from "../src/lib/levels/speedLevels";
import { play } from "./difficulty/measure";
import { dealAt } from "./level-tune";
import { NUMBER_PEOPLE } from "./number-human";
import { PL_PEOPLE } from "./pattern-logic-human";
import { PERSON_SKILL } from "./difficulty/people";
import { PEOPLE as WORD_PEOPLE } from "./word-human";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const [part, parts] = (arg("part") ?? "1/1").split("/").map(Number) as [number, number];
const SEEDS = Number(arg("seeds") ?? 3);
const only = arg("games")?.split(",");

let passed = 0;
const fails: string[] = [];
const ok = (cond: unknown, label: string) => {
  if (cond) passed++;
  else {
    fails.push(label);
    console.log(`  FAIL ${label}`);
  }
};

/** Games whose boards the level pace deals as they were: only the clock and the full-speed second change. */
const SAME_BOARDS = new Set<PuzzleType>(["letterwheel", "strikeout", "swapword", "balance", "numpyramid", "checkout", "numline", "numhunt", "spotdiff", "maze", "bomb", "pairmatch", "blockparty", "pipes", "flow", "iceslide", "laser", "trio", "blueprint", "tubes", "safe"]);
/** Proved at 200 by their own checks on the same deals. */
const OWN_200 = new Map<PuzzleType, string>([
  ["flood", "flood-plan-check"],
  ["whack", "whack-agreed-check"],
  ["tendrop", "tendrop-agreed-check"],
  ["clayshoot", "clayshoot-agreed-check"],
  ["wordthief", "wordthief-check"],
  ["strikeout", "strikeout-play-check"],
]);

/** A player without a slip or a pause, in every kit's own terms. */
const PERFECT = { level: "perfect", pace: 0.02, err: 0, reactionMs: 1, reactionSd: 0 };
for (const people of [NUMBER_PEOPLE, PL_PEOPLE, PERSON_SKILL] as unknown as Record<string, unknown>[]) people["master"] = PERFECT;
(WORD_PEOPLE as unknown as Record<string, unknown>)["master"] = { ...WORD_PEOPLE.near, know: [1, 1, 1, 1, 1], knowRare: 1, findS: 0.05, growth: 1, depletion: 0, slip: 0 };

const CLOCK_KEYS = new Set(["paceRev", "levelFullByS", "timeLimitMs", "fullByS", "fullByMs", "speedFullByS", "fillByS"]);
const without = (p: PuzzleData): string =>
  JSON.stringify(Object.fromEntries(Object.entries(p).filter(([k]) => !CLOCK_KEYS.has(k)).map(([k, v]) => [k, k === "play" && v && typeof v === "object" ? { ...(v as object), fullByS: 0, playMs: 0 } : v])));

/** The best a player who knows the answer gets: each pair turned one after the other. */
function pairRun(p: Extract<PuzzleData, { type: "pairmatch" }>, leftMs: number): number {
  const at = new Map<string, number[]>();
  p.cards.forEach((c, i) => at.set(String(c), [...(at.get(String(c)) ?? []), i]));
  return gradeAnswer(p, encodePairFlips([...at.values()].flat()), leftMs).score;
}

/** Heave by the route the board was proved with (the player now and then misplays a board with two shutters). */
function pushRun(p: PushPuzzleData, leftMs: number): number {
  const steps = walkPushSolution(p.walls, p.pusher, p.crates, decodePushSolution(p.solution!), pushShutters(p));
  return gradeAnswer(p, encodePushMoves(steps as never), leftMs).score;
}

const games = [...new Set([...(Object.keys(LEVEL_PACE) as PuzzleType[]), ...LEVEL_PACE_SETTINGS])].filter((t, i) => (only ? only.includes(t) : i % parts === part - 1));
for (const type of games) {
  const pace = LEVEL_PACE[type];
  for (const level of LEVELS) {
    let best = 0;
    for (let seed = 0; seed < SEEDS; seed++) {
      const at = `${type} ${level} deal ${seed}`;
      const p = dealAt(type, level, 900 + seed) as PuzzleData & { paceRev?: number; levelFullByS?: number };
      ok(p.paceRev === PACE_REV, `${at}: stamped paceRev ${PACE_REV}`);
      const limit = puzzleTimeLimitMs(p);
      if (pace) {
        ok(limit === pace[level].timeS * 1000 && p.levelFullByS === pace[level].fullByS, `${at}: ${pace[level].timeS} s, full speed by ${pace[level].fullByS} (dealt ${limit / 1000}, ${p.levelFullByS})`);
        ok(limit <= 120_000 && pace[level].fullByS < pace[level].timeS, `${at}: no clock over 120 s, and full speed inside it`);
      }
      setDealPin("preLevelPace", true);
      const old = dealAt(type, level, 900 + seed) as PuzzleData & { paceRev?: number; levelFullByS?: number };
      setDealPin("preLevelPace", false);
      ok(old.paceRev === undefined, `${at}: no stamp in the era before it`);
      if (SAME_BOARDS.has(type)) ok(without(old) === without(p), `${at}: the board is the one it was`);
      if (OWN_200.has(type)) continue;
      let score = type === "pairmatch" ? pairRun(p as never, limit - (pace![level].fullByS - 1) * 1000) : 0;
      // A player's own luck (a guess, a falling letter) can cost a point, so a deal gets a few players.
      for (let salt = 0; salt < 60 && score < 200; salt++) score = Math.max(score, play(structuredClone(p), "master", salt).score);
      if (type === "push" && score < 200) score = pushRun(p as never, limit - (pace![level].fullByS - 1) * 1000);
      ok(score === 200, `${at}: reaches 200 through the server (best ${score})`);
      best = Math.max(best, score);
    }
    console.log(`  ${type} ${level}: ${OWN_200.get(type) ?? best}`);
  }

  // The words: a clock a level line names must be the table's.
  if (pace) {
    const said = PUZZLE_INSTRUCTIONS[type];
    const clock = said.how.find((h) => h.action === "The clock:")?.detail ?? "";
    ok(LEVELS.every((l) => clock.includes(String(pace[l].timeS))), `${type}: the help names every level's clock (${clock})`);
    for (const level of ["easy", "hard", "expert"] as const) {
      const line = levelAbout(type, level as Level) || speedLevelLine(type, level) || "";
      const named = [...line.matchAll(/\b(?:in|with|and|,) (\d+) (?:seconds|s)\b/g)].map((m) => Number(m[1]));
      ok(named.every((n) => n === pace[level].timeS), `${type} ${level}: its line names no other clock ("${line}")`);
    }
  }
}

console.log(`${fails.length ? "FAIL " : ""}level-pace-check${parts > 1 ? ` part ${part}/${parts}` : ""}: ${passed} passed, ${fails.length} failed`);
process.exit(fails.length ? 1 : 0);
