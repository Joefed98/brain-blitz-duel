/**
 * Measures every live puzzle's four levels with a beginner, a good player and a master (people.ts) on real room deals,
 * graded by the server's own code (2 Jan 2027, docs/design/difficulty/puzzle-levels-jan-2027.md). A tool, not a check.
 *
 *   bun scripts/difficulty/measure.ts <game,game|category|all> [--level=all] [--seeds=40] [--from=0] [--json=file] [--jobs=4] [--free=seconds]
 *
 * Who plays what: the repo's own players wherever they exist (the Word, Number, Pattern and Logic people, the fairness kits,
 * the Speed players, the December games' kits), this folder's players.ts for the rest. Which one is in `PLAYED_BY`.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { setDealPin } from "../../src/lib/duel/dealEra";
import { writeFileSync, readFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ACTIVE_PUZZLE_TYPES, puzzleInfo, puzzleTimeLimitMs } from "../../src/lib/duel/catalogue";
import { gradeAnswer as gradeOnServer } from "../../src/lib/duel/gradeAnswer.server";
import { levelsOf } from "../../src/lib/levels/gameLevels";
import { LEVELS, puzzleLevel, type Level } from "../../src/lib/levels/levels";
import type { PuzzleData, PuzzleType } from "../../src/lib/duel/types";
import { puzzleSpeedLine } from "./speedLine";
import { dealAt } from "../level-tune";
import { gradeSteps, asPhoneSends, lastSent, sentAnswer } from "../standard-lib";
import { hashText, makeRng, type Play, type Skill } from "../puzzle-fairness/kit";
import { KITS } from "../puzzle-fairness/kits";
import { NUMBER_GAMES, NUMBER_PEOPLE, personRun as numberRun } from "../number-human";
import "../number-human-players";
import { PL_GAMES, PL_PEOPLE, personRun as plRun } from "../pattern-logic-human";
import { PEOPLE as WORD_PEOPLE, type WordPerson } from "../word-human";
import { playForageTarget, playLookoutClues, playNucleusTarget, playRoundaboutSlots } from "./word-players";
import { playBonk, playTenfall, playChainD3 } from "../d3-speed-players";
import { playAscend } from "../speed-levels-tune";
import { heldToLimits } from "../d3-ladder-lib";
import { mazeKeysPlay } from "../d3-attention-players";
import { mazeKeysOf } from "../../src/lib/duel/mazeKeys";
import { blowPlayer } from "../blowfirst-players";
import { encodeBlowTaps } from "../../src/lib/duel/blowFirst";
import { cupsKitLog } from "../cups-kits";
import { snapKitLog, trioKitLog } from "../snap-trio-kits";
import { sprintKitLog } from "../sprint-kits";
import { thiefKitLog } from "../wordthief-kits";
import { fragilePlay, fragileServerRun } from "../fragile-player";
import { OWN_PLAYERS } from "./players";
import { atBoardDepth, PEOPLE3, PERSON_SKILL, type Person } from "./people";

export interface Run {
  score: number;
  done: boolean;
  /** Seconds to the finish (the clock when unfinished). */
  s: number;
  /** The finish's speed and bonus points, where the grade says. */
  speed?: number;
  bonus?: number;
}
export interface Cell {
  game: PuzzleType;
  level: Level;
  clockS: number;
  /** Speed is full by this second, where the deal or its rules say so. */
  fullByS: number | null;
  runs: Record<Person, Run[]>;
}

// The beginner joins the repo's people under its own name (script-only tables).
(NUMBER_PEOPLE as any).beginner = PERSON_SKILL.beginner;
(NUMBER_PEOPLE as any).master = PERSON_SKILL.master;
(PL_PEOPLE as any).beginner = PERSON_SKILL.beginner;
(PL_PEOPLE as any).master = PERSON_SKILL.master;
(WORD_PEOPLE as any).beginner = { level: "average", know: [0.95, 0.86, 0.62, 0.36, 0.18], knowRare: 0.02, findS: 7, growth: 1.65, depletion: 1, slip: 0.25, slipS: 3.5 };
(WORD_PEOPLE as any).master = WORD_PEOPLE.near;

/** The server's grade, keeping what was graded for the legacy record (level-pace-legacy-record.ts). */
function gradeAnswer(puzzle: PuzzleData, answer: string, msLeft: number) {
  Object.assign(lastSent, { answer, msLeft });
  return gradeOnServer(puzzle, answer, msLeft);
}

const KIT_NAME: Record<Person, "weak" | "good" | "near"> = { beginner: "weak", good: "good", master: "near" };

/** A run of a game whose answer carries its own times: the grade, finished at 150 or more. */
function logRun(puzzle: PuzzleData, answer: string, limitMs: number): Run {
  sent.answer = answer;
  const g = gradeAnswer(puzzle, answer, 0);
  return parted({ score: g.score, done: g.score >= 150, s: endSeconds(g, answer, limitMs) }, g);
}
/** When a logged run ended: the grade's own seconds where it says, else the log's last time. */
function endSeconds(g: any, answer: string, limitMs: number): number {
  const e = g.extra ?? {};
  if (typeof e.goalAt === "number") return e.goalAt / 1000;
  if (typeof e.reachedMs === "number") return e.reachedMs / 1000;
  if (typeof e.raceMs === "number") return e.raceMs / 1000;
  for (const k of ["finishMs", "doneMs", "timeMs", "endMs", "atMs", "solvedMs"]) if (typeof e[k] === "number" && e[k] > 0) return e[k] / 1000;
  void answer;
  return limitMs / 1000;
}

const WORD_OWN = new Set(["wordsmith", "wordhunt", "letterwheel", "wordsearch"]);

/** The last answer `play` sent for a game graded step by step (level-pace-replay-entry stores one a game). */
export const sent = { answer: "" };

/** The grade's own parts on the run's row. */
const parted = (r: Run, graded: any): Run => {
  const p = graded?.extra?.parts;
  return p?.kind === "finish" ? { ...r, speed: p.speed, bonus: p.efficiency } : r;
};

export function play(puzzle: PuzzleData, person: Person, n: number): Run {
  const type = puzzle.type as string;
  const level = puzzleLevel(puzzle);
  const limit = puzzleTimeLimitMs(puzzle);
  const skill: Skill = atBoardDepth(PERSON_SKILL[person], puzzle, level);
  const salt = `${level}:${n}`;
  const rng = makeRng(hashText(`difficulty:${type}:${salt}:${person}`));
  const p = puzzle as any;
  const graded = (pl: Play): Run => {
    sent.answer = pl.steps.at(-1)?.answer ?? "";
    const r = gradeSteps(puzzle, asPhoneSends(puzzle, pl.steps), pl.timed);
    // Bonk and Pull! call a run correct only when it is perfect; here, as everywhere, 150 is the finish.
    const done = type === "whack" || type === "clayshoot" ? r.score >= 150 : r.isCorrect;
    return parted({ score: r.score, done, s: r.seconds }, r.graded);
  };
  if (OWN_PLAYERS[type]) {
    const pl = OWN_PLAYERS[type]!(p, rng, skill, limit);
    sent.answer = pl.steps.at(-1)?.answer ?? "";
    const r = gradeSteps(puzzle, pl.steps, pl.timed);
    return parted({ score: r.score, done: r.isCorrect, s: r.seconds }, r.graded);
  }
  if (WORD_OWN.has(type)) {
    const who = (WORD_PEOPLE as any)[person] as WordPerson;
    const steps = type === "wordsmith" ? playNucleusTarget(p, who, rng, limit) : type === "wordhunt" ? playForageTarget(p, who, rng, limit) : type === "letterwheel" ? playRoundaboutSlots(p, who, rng, limit) : playLookoutClues(p, skill, rng, limit);
    // Forage and Lookout go on past the finish: the whole run is graded, at the buzzer or at its last move.
    if (type === "wordhunt" || type === "wordsearch") {
      const inTime = steps.filter((x) => x.atMs <= limit);
      const at = inTime.at(-1)?.atMs ?? limit;
      const g = gradeAnswer(puzzle, sentAnswer(puzzle, inTime), limit - at);
      const done = g.score >= 150;
      // The first move that finishes it (a finish never comes undone, so halving finds it).
      let lo = 0;
      let hi = inTime.length - 1;
      while (done && lo < hi) {
        const mid = (lo + hi) >> 1;
        if (gradeOnServer(puzzle, sentAnswer(puzzle, inTime.slice(0, mid + 1)), 0).score >= 150) hi = mid;
        else lo = mid + 1;
      }
      return parted({ score: g.score, done, s: (done ? inTime[lo]!.atMs : limit) / 1000 }, g);
    }
    const r = gradeSteps(puzzle, steps);
    return parted({ score: r.score, done: r.isCorrect, s: r.seconds }, r.graded);
  }
  if ((NUMBER_GAMES as readonly string[]).includes(type)) {
    const r = numberRun(puzzle, person as any, salt);
    return { score: r.score, done: r.isCorrect, s: r.seconds };
  }
  if (type === "minesweeper") {
    const r = plRun(puzzle, (person === "beginner" ? "average" : person === "good" ? "good" : "near") as any, salt);
    return { score: r.score, done: r.isCorrect, s: r.seconds };
  }
  if ((PL_GAMES as readonly string[]).includes(type)) {
    const r = plRun(puzzle, person as any, salt, (own) => atBoardDepth(own, puzzle, level));
    return { score: r.score, done: r.isCorrect, s: r.seconds };
  }
  switch (type) {
    case "blowfirst":
      return logRun(puzzle, encodeBlowTaps(blowPlayer(p, person === "master" ? "great" : person, n + 1)), limit);
    case "cups":
      return logRun(puzzle, cupsKitLog(p, KIT_NAME[person], n + 1, true), limit);
    case "snap":
      return logRun(puzzle, snapKitLog(p, KIT_NAME[person], n + 1, true), limit);
    case "trio":
      return logRun(puzzle, trioKitLog(p, KIT_NAME[person], n + 1), limit);
    case "sprint":
      return logRun(puzzle, sprintKitLog(p, KIT_NAME[person], n + 1), limit);
    case "wordthief":
      return logRun(puzzle, thiefKitLog(p, KIT_NAME[person], n + 1), limit);
    case "fragile": {
      const run = fragilePlay(p.seed, level, person === "master" ? "great" : person, undefined, p.fragileRev);
      return logRun(puzzle, fragileServerRun(p.seed, level, run, p.fragileRev).raw, limit);
    }
    case "whack": {
      // A gopher that stays up longer than Normal's 0.9 s is misjudged less often.
      const err = skill.err * Math.min(1, 54 / ((p.bonkLevel?.lifeStart as number | undefined) ?? 54));
      return graded(playBonk(puzzle, rng, person === "master" ? { ...skill, pace: 0.7, err } : { ...skill, err }));
    }
    case "tendrop":
      return graded(playTenfall(puzzle, rng, skill, person === "master" ? 3 : person === "good" ? 1 : 0));
    case "chain":
      return graded(playChainD3(puzzle, rng, skill, person === "master" ? "elite" : "kit"));
    case "numhunt":
      return graded(playAscend(p, rng, skill, limit));
    case "maze":
      if (mazeKeysOf(p).length) return graded(person === "master" ? heldToLimits(mazeKeysPlay(p, rng, skill)) : mazeKeysPlay(p, rng, skill));
  }
  const kit = KITS[puzzle.type];
  if (!kit) throw new Error(`${type}: nobody plays it`);
  const pl = kit.play(puzzle, rng, skill, limit);
  return graded(person === "master" && !pl.timed ? heldToLimits(pl) : pl);
}

export function measureCell(game: PuzzleType, level: Level, seeds: number, from = 0, errors: string[] = [], freeS = 0): Cell {
  const runs: Record<Person, Run[]> = { beginner: [], good: [], master: [] };
  let clockS = 0;
  let fullByS: number | null = null;
  for (let n = from; n < from + seeds; n++) {
    const puzzle = dealAt(game, level, n);
    clockS = puzzleTimeLimitMs(puzzle) / 1000;
    fullByS = puzzleSpeedLine(puzzle);
    // `--free`: the same deals with the clock out of the way, for the time a finish takes by itself (a tuning aid).
    if (freeS > 0) (puzzle as { timeLimitMs?: number }).timeLimitMs = freeS * 1000;
    for (const person of PEOPLE3) {
      try {
        runs[person].push(play(structuredClone(puzzle), person, n));
      } catch (e) {
        errors.push(`${game} ${level} ${person} deal ${n}: ${(e as Error).message?.slice(0, 200)}`);
      }
    }
  }
  return { game, level, clockS, fullByS, runs };
}

export const med = (xs: readonly number[]) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) / 2)]! : NaN);
export const mean = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);

export function cellLine(c: Cell): string {
  const one = (p: Person) => {
    const r = c.runs[p];
    const done = r.filter((x) => x.done);
    return `${String(Math.round((done.length / Math.max(1, r.length)) * 100)).padStart(3)}% ${done.length ? med(done.map((x) => x.s)).toFixed(0).padStart(3) : " --"}s ${mean(r.map((x) => x.score)).toFixed(0).padStart(3)}`;
  };
  return `${c.game.padEnd(12)} ${c.level.padEnd(7)} ${String(c.clockS).padStart(4)}s /${String(c.fullByS ?? "-").padStart(4)} | ${PEOPLE3.map(one).join(" | ")}`;
}

export const LIVE_PUZZLES = ACTIVE_PUZZLE_TYPES.filter((t) => puzzleInfo(t).category !== "arcade");

if (import.meta.main) {
  const say = console.error;
  console.error = (...a: unknown[]) => (typeof a[0] === "string" && /desync/.test(a[0]) ? undefined : say(...a));
  const args = process.argv.slice(2);
  const opt = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const asked = args.find((a) => !a.startsWith("--")) ?? "all";
  const games = asked === "all" ? LIVE_PUZZLES : LIVE_PUZZLES.filter((t) => asked.split(",").some((a) => a === t || a === puzzleInfo(t).category));
  const levels = (opt("level")?.split(",") ?? LEVELS) as Level[];
  const seeds = Number(opt("seeds") ?? 40);
  const from = Number(opt("from") ?? 0);
  const jobs = Number(opt("jobs") ?? 1);
  const json = opt("json");
  // `--before`: the deals of the era before the level pace (the same seeds), for the "before" half of a table.
  const before = args.includes("--before");
  if (before) setDealPin("preLevelPace", true);
  if (process.argv.includes("--lap1")) setDealPin("preLevelPace2", true);
  const free = Number(opt("free") ?? 0);
  let cells: Cell[] = [];
  const errors: string[] = [];
  const todo = games.flatMap((g) => levels.filter((l) => levelsOf(g).includes(l)).map((l) => [g, l] as const));
  if (jobs > 1) {
    // One worker process a job, each taking the next cell as it finishes one.
    const dir = mkdtempSync(join(tmpdir(), "difficulty-"));
    const queue = [...todo];
    await Promise.all(
      Array.from({ length: jobs }, async () => {
        for (let next = queue.shift(); next; next = queue.shift()) {
          const file = join(dir, `${next[0]}-${next[1]}.json`);
          const proc = Bun.spawn(["bun", import.meta.path, next[0], `--level=${next[1]}`, `--seeds=${seeds}`, `--from=${from}`, `--free=${free}`, ...(before ? ["--before"] : []), `--json=${file}`], { stdout: "ignore", stderr: "pipe" });
          const err = await new Response(proc.stderr).text();
          if ((await proc.exited) !== 0) errors.push(`${next.join(" ")}: ${err.slice(0, 300)}`);
          else {
            const got = JSON.parse(readFileSync(file, "utf8")) as { cells: Cell[]; errors: string[] };
            cells.push(...got.cells);
            errors.push(...got.errors);
          }
        }
      }),
    );
    cells = todo.map(([g, l]) => cells.find((c) => c.game === g && c.level === l)).filter((c): c is Cell => !!c);
  } else for (const [g, l] of todo) cells.push(measureCell(g, l, seeds, from, errors, free));
  for (const c of cells) console.log(cellLine(c));
  const seen = new Set<string>();
  for (const e of errors) {
    const k = e.replace(/deal \d+/, "");
    if (!seen.has(k)) console.log(`ERROR ${e}`);
    seen.add(k);
  }
  if (json) writeFileSync(json, JSON.stringify({ seeds, from, cells, errors }));
}
