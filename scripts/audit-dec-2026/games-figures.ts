/**
 * Games audit, Dec 2026 (report only; not a check). For each live game and each level it offers: deal real puzzles
 * (level-tune.ts's dealAt: the room path, seeded), play them with the existing players and grade them with the
 * server's own code (gradeAnswer / gradeSteps), recording:
 *   - errors thrown while dealing, playing or grading (section 1's server half);
 *   - arcade runs whose phone-side sim score differs from the server replay's stored score;
 *   - the average and strong players' medians, the finish share, played runs scoring 0, and the perfect run's score
 *     (section 3).
 * Players (from the existing tools, unchanged):
 *   - arcade games: the skill-band bots (scripts/arcade-skill-bands/bots): "average" = Average, "strong" = Elite held
 *     to the human limits (human.ts HUMAN_LIMITS, Joe's tuning measure), "perfect" = the Perfect level, no limits;
 *   - puzzles and the engine games: the puzzle-fairness kits (Ascend and Chain: speed-levels-tune's level-aware
 *     players): "average" = kit Average, "strong" = kit Near-perfect, "perfect" = a flawless kit player (no slips,
 *     quickest pace) defined here.
 *   bun scripts/audit-dec-2026/games-figures.ts <game…> [--seeds=8] [--perfect-seeds=3] [--levels=normal,…] [--out=<dir>]
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";

import { gradeAnswer } from "../../src/lib/duel/generate.server";
import { puzzleTimeLimitMs } from "../../src/lib/duel/registry";
import { usesArcadeClock } from "../../src/lib/duel/catalogue";
import type { PuzzleData, PuzzleType } from "../../src/lib/duel/types";
import { levelsOf } from "../../src/lib/levels/gameLevels";
import { puzzleLevel, type Level } from "../../src/lib/levels/levels";
import { LIVE_BANDS } from "../../src/lib/arcade/liveBands";
import { appendClientCounters, arcadeCounters } from "../../src/lib/arcade/diagnostics";
import { GAME_BY_TYPE } from "../arcade-skill-bands/games";
import { Human, HUMAN_LIMITS as ARCADE_LIMITS, type SkillLevel } from "../arcade-skill-bands/human";
import type { SkillBot } from "../arcade-skill-bands/bot";
import { UNITS } from "../arcade-skill-bands/units";
import { KITS } from "../puzzle-fairness/kits";
import { SKILLS, hashText, makeRng, type Skill } from "../puzzle-fairness/kit";
import { asPhoneSends, gradeSteps } from "../standard-lib";
import { dealAt } from "../level-tune";
import { playAscend, playChain } from "../speed-levels-tune";

const args = process.argv.slice(2);
const opt = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const SEEDS = Number(opt("seeds") ?? 8);
/** The perfect player is a search bot in several arcade games (tens of seconds a run): fewer samples. */
const PERFECT_SEEDS = Number(opt("perfect-seeds") ?? 3);
const ONLY = opt("levels")?.split(",") as Level[] | undefined;
const OUT = opt("out") ?? "/tmp/games-figures";
const games = args.filter((a) => !a.startsWith("--")) as PuzzleType[];

const FLAWLESS: Skill = { level: "near", pace: 0.3, err: 0, reactionMs: 120, reactionSd: 5 };
type Who = "average" | "strong" | "perfect";

interface Run { score: number; finished: boolean; phone?: number; error?: string }
interface Cell { game: string; level: Level; dealt: Level; who: Who; runs: Run[]; ms: number }

const med = (xs: number[]) => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor((s.length - 1) / 2)]!;
};

function playPuzzle(puzzle: PuzzleData, who: Who, n: number): Run {
  const skill = who === "average" ? SKILLS.average : who === "strong" ? SKILLS.near : FLAWLESS;
  const limit = puzzleTimeLimitMs(puzzle);
  const rng = makeRng(hashText(`games-audit:${puzzle.type}:${n}:${who}`));
  const play =
    puzzle.type === "numhunt" ? playAscend(puzzle as any, rng, skill, limit)
      : puzzle.type === "chain" ? playChain(puzzle as any, rng, skill)
        : KITS[puzzle.type]!.play(puzzle, rng, skill, limit);
  const run = gradeSteps(puzzle, asPhoneSends(puzzle, play.steps), play.timed);
  return { score: run.score, finished: run.isCorrect };
}

const bots = new Map<string, SkillBot>();
async function playArcade(type: PuzzleType, puzzle: PuzzleData, who: Who): Promise<Run> {
  const spec = GAME_BY_TYPE.get(type)!;
  if (!bots.has(type)) bots.set(type, ((await import(new URL(`../arcade-skill-bands/bots/${type}.ts`, import.meta.url).href)) as { bot: SkillBot }).bot);
  const bot = bots.get(type)!;
  const field = (LIVE_BANDS as any)[type]?.field;
  const loose = puzzle as unknown as Record<string, unknown>;
  const seed = Number(loose["seed"] ?? 0);
  const rev = field && typeof loose[field] === "number" ? (loose[field] as number) : null;
  const game = spec.gameForPuzzle ? spec.gameForPuzzle(puzzle) : spec.gameFor(rev, seed);
  const lv: SkillLevel = who === "average" ? "average" : who === "strong" ? "elite" : "perfect";
  const out = bot({ game, seed, rev, human: new Human(type, seed, lv, who === "strong" ? ARCADE_LIMITS : null), fixes: true });
  let state = game.init(seed);
  const events = out.events ?? [];
  const taps = out.taps ?? [];
  const byTick = new Map(events.map((e) => [e.t, e]));
  const tapSet = new Set(taps);
  const checkpoints: unknown[] = [];
  while (!game.isOver(state) && state.tick < game.runTicks) {
    const t = state.tick + 1;
    state = game.step(state, spec.taps ? tapSet.has(t) : (byTick.get(t) ?? null));
    if (state.tick % (spec.checkpointEvery ?? 300) === 0) checkpoints.push(spec.checkpoint(state));
  }
  const claimed = game.score(state);
  const body = { seed, claimedScore: claimed, events, inputs: taps, taps: [], endTick: state.tick, checkpoints };
  const raw = appendClientCounters(spec.encode(body, rev, seed), arcadeCounters(type, state, claimed));
  const graded = gradeAnswer(puzzle, raw, 0);
  const finished = UNITS[type]?.(state).finished ?? graded.isCorrect;
  return { score: graded.score, finished, phone: claimed };
}

mkdirSync(OUT, { recursive: true });
for (const type of games) {
  const arcade = usesArcadeClock(type) && GAME_BY_TYPE.has(type) && existsSync(new URL(`../arcade-skill-bands/bots/${type}.ts`, import.meta.url));
  const tool = arcade ? "skill-band bots" : KITS[type] || type === "numhunt" || type === "chain" ? "puzzle-fairness kit" : null;
  const cells: Cell[] = [];
  const dealErrors: { level: Level; n: number; error: string }[] = [];
  for (const level of levelsOf(type).filter((l) => !ONLY || ONLY.includes(l))) {
    const puzzles: (PuzzleData | null)[] = [];
    let dealt: Level = level;
    for (let n = 0; n < SEEDS; n++) {
      try {
        const p = dealAt(type, level, n);
        dealt = puzzleLevel(p);
        puzzles.push(p);
      } catch (e) {
        dealErrors.push({ level, n, error: String((e as Error).message ?? e).slice(0, 200) });
        puzzles.push(null);
      }
    }
    if (!tool) continue;
    for (const who of ["average", "strong", "perfect"] as Who[]) {
      const t0 = Date.now();
      const runs: Run[] = [];
      for (let n = 0; n < (who === "perfect" ? Math.min(SEEDS, PERFECT_SEEDS) : SEEDS); n++) {
        const p = puzzles[n];
        if (!p) continue;
        try {
          runs.push(arcade ? await playArcade(type, p, who) : playPuzzle(p, who, n));
        } catch (e) {
          runs.push({ score: NaN, finished: false, error: String((e as Error).message ?? e).slice(0, 200) });
        }
      }
      cells.push({ game: type, level, dealt, who, runs, ms: Date.now() - t0 });
      const ok = runs.filter((r) => !r.error);
      const mism = ok.filter((r) => r.phone != null && r.phone !== r.score).length;
      console.log(`${type.padEnd(12)} ${level.padEnd(6)} ${who.padEnd(7)} median ${String(med(ok.map((r) => r.score))).padStart(4)} finish ${ok.filter((r) => r.finished).length}/${ok.length} zero ${ok.filter((r) => r.score === 0).length} errors ${runs.length - ok.length}${mism ? ` MISMATCH ${mism}` : ""} (${Date.now() - t0} ms)${dealt !== level ? ` dealt ${dealt}` : ""}`);
    }
  }
  writeFileSync(`${OUT}/${type}.json`, JSON.stringify({ type, tool, seeds: SEEDS, dealErrors, cells }, null, 0));
}
