/**
 * Records crazy-golf-v5-check's golfRev 4 legacy runs (scripts/fixtures/minigolf-v4-legacy.json): run on the tree before
 * golfRev 5 (main at bf811eed, in a separate worktree), from the repo root:
 *
 *   bun scripts/minigolf-v4-legacy-record.ts scripts/fixtures/minigolf-v4-legacy.json
 *
 * Forty runs on golfRev 4 deals, ten at each level (Easy, Normal, Hard, Expert), each course drawn the way rooms deal it
 * (pickMinigolfHoles with a seeded draw): four played by the composed witnesses (200), four by the realistic elite
 * (the skill-band bot under HUMAN_LIMITS) and two by seeded putts and chips. Each is stored as the phone sends it
 * (events and checkpoints) with the puzzle and the score the server stored; crazy-golf-v5-check replays each on golfRev 4
 * today and fails unless it scores the same, unflagged, with the recorded checkpoints.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { recordInput, inputAt, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { minigolfCheckpoint, minigolfGameFor, MG_AIM, MG_INPUT_CHIP, MG_INPUT_PUTT, MG_LEVEL_NAMES, type MinigolfState } from "../src/lib/arcade/minigolf";
import { SPORTS_CHECKPOINT_INTERVAL, type SportsCheckpoint } from "../src/lib/arcade/sportsKit";
import { encodeMinigolfRun, replayMinigolfPuzzle } from "../src/lib/duel/minigolf";
import { pickMinigolfHoles } from "../src/lib/duel/sports.server";
import type { MinigolfPuzzleData } from "../src/lib/duel/types";
import { playCourseV3, type WitnessFile } from "./minigolf-holes-bank";
import { botV3 } from "./arcade-skill-bands/bots/minigolfV3";
import { Human, HUMAN_LIMITS } from "./arcade-skill-bands/human";

function rng(seed: number): (n: number) => number {
  let a = seed >>> 0;
  return (n: number) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
}

const witness = JSON.parse(readFileSync(new URL("./fixtures/minigolf-holes-witness.json", import.meta.url), "utf8")) as WitnessFile;
const out: { puzzle: MinigolfPuzzleData; how: string; raw: string; score: number }[] = [];
MG_LEVEL_NAMES.forEach((level, li) => {
  for (let n = 0; n < 10; n++) {
    const r = rng(li * 7919 + n * 104729 + 17);
    const picks = pickMinigolfHoles(level, () => r(2 ** 30));
    const at = MG_LEVEL_NAMES.indexOf(level);
    const puzzle: MinigolfPuzzleData = { type: "minigolf", seed: 1 + r(2 ** 30), golfRev: 4, holes: picks.map((e) => e.id), pars: picks.map((e) => e.pars[at]!), ...(level === "normal" ? {} : { level }) };
    const game = minigolfGameFor(puzzle.pars, 4, { holes: puzzle.holes, level });
    let events: ArcadeInputEvent[];
    const how = n < 4 ? "witness" : n < 8 ? "elite" : "seeded";
    if (how === "witness") events = playCourseV3(puzzle.holes!, puzzle.pars, level, witness).events;
    else if (how === "elite") events = (botV3({ game, seed: puzzle.seed, rev: 4, human: new Human("minigolf", puzzle.seed, "elite", HUMAN_LIMITS), fixes: true }) as { events: ArcadeInputEvent[] }).events;
    else {
      events = [];
      let s = game.init(puzzle.seed);
      let wait = -1;
      while (!game.isOver(s)) {
        const t = s.tick + 1;
        if (s.phase === MG_AIM) {
          if (wait < 0) wait = t + 20 + r(90);
          if (t >= wait) {
            const ang = (r(3600) / 3600) * Math.PI * 2;
            recordInput(events, { t, k: r(3) === 0 ? MG_INPUT_CHIP : MG_INPUT_PUTT, a: Math.round(Math.cos(ang) * 4000), b: Math.round(Math.sin(ang) * 4000) - 1500, c: 100 + r(900), d: 0 }, game.inputRanges);
            wait = -1;
          }
        }
        s = game.step(s, inputAt(events, t));
      }
    }
    // The phone's recording: the same events stepped to the end with checkpoints.
    let s: MinigolfState = game.init(puzzle.seed);
    const checkpoints: SportsCheckpoint[] = [];
    const byTick = new Map(events.map((e) => [e.t, e]));
    while (!game.isOver(s)) {
      s = game.step(s, byTick.get(s.tick + 1) ?? null);
      if (s.tick % SPORTS_CHECKPOINT_INTERVAL === 0) checkpoints.push(minigolfCheckpoint(s));
    }
    const raw = encodeMinigolfRun({ seed: puzzle.seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
    const run = replayMinigolfPuzzle(puzzle, raw);
    if (run.flagged || run.score !== game.score(s)) throw new Error(`${level} run ${n} does not replay on this tree`);
    out.push({ puzzle, how, raw, score: run.score });
  }
});
writeFileSync(process.argv[2]!, JSON.stringify(out) + "\n");
console.log(`recorded ${out.length} golfRev 4 runs: ${MG_LEVEL_NAMES.map((lv) => `${lv} ${out.filter((o) => (o.puzzle.level ?? "normal") === lv).map((o) => o.score).join(" ")}`).join("; ")}`);
