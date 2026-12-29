/** Labyrinth mazeRev 8 (docs/gameplay/games/maze.md): the gates, the linked detours, par and 200 on every deal. */
import { MAZE_GATE_MARGIN_MS, MAZE_PLAY_LEVELS, MAZE_REV_PLAY, MAZE_STEP_MS, mazeFastest, mazeStepsLeft } from "../../src/lib/duel/attentionPlay/labyrinth";
import { mazeOrderSteps } from "../../src/lib/duel/attentionPlay/labyrinth.server";
import { encodeMazeTrail } from "../../src/lib/duel/depth/labyrinth";
import { mazeCorridorNeighbours, mazeRoute } from "../../src/lib/duel/maze";
import { GATE_BEAT_MS, GATE_OPEN_MS, gateNextOpen, gateOpenAt, joinGateTimes, type MazeGate } from "../../src/lib/duel/mazeGates";
import { mazeQuarterOf } from "../../src/lib/duel/mazeKeys.server";
import { puzzleTimeLimitMs } from "../../src/lib/duel/registry";
import type { MazePuzzleData } from "../../src/lib/duel/types";
import { LEVELS, dealAt, dealsPerLevel, extraOf, gradeAnswer, norm, type Fail } from "./lib";

type Maze = MazePuzzleData & { cols: number; rows: number; gates: MazeGate[]; par: number };
const WANT = { easy: [1, 0, 60], normal: [3, 0, 60], hard: [3, 2, 100], expert: [4, 4, 120] } as const;
/** A person: half the ball's pace again on every cell, and this long to react when a gate opens. */
const PERSON = { stepMs: Math.round(MAZE_STEP_MS * 1.5), reactMs: 400 };

/** A route walked at `stepMs` a cell, waiting at shut gates and `reactMs` slow to start again: its answer and finish. */
function walkRoute(p: Maze, route: readonly number[], stepMs: number, reactMs = 0, margin = 0): { answer: string; ms: number } {
  const gates = new Map(p.gates.map((g) => [g.cell, g]));
  const times: number[] = [];
  let t = 0;
  for (const cell of route.slice(1)) {
    t += stepMs;
    const gate = gates.get(cell);
    if (!gate) continue;
    if (!gateOpenAt(gate, t) || !gateOpenAt(gate, t + margin)) t = gateNextOpen(gate, gateOpenAt(gate, t) ? t + margin : t) + reactMs;
    times.push(t);
  }
  return { answer: joinGateTimes(encodeMazeTrail(route, p.cols), times), ms: t };
}

/** The first cell on the way out where there is a choice, and whether a gate stands before or on it. */
function gateBeforeChoice(p: Maze): boolean {
  const gated = new Set(p.gates.map((g) => g.cell));
  let prev = -1;
  let cell = p.start;
  for (;;) {
    if (gated.has(cell)) return true;
    const on = mazeCorridorNeighbours(p.cells, cell, p.cols).filter((c) => c !== prev);
    if (on.length !== 1) return false;
    prev = cell;
    cell = on[0]!;
  }
}

export function checkMaze(fail: Fail): string {
  let deals = 0;
  const notes: string[] = [];
  for (const level of LEVELS) {
    const row = MAZE_PLAY_LEVELS[level];
    const [gateCount, keyCount, clock] = WANT[level];
    let slowest = 0;
    let linked = 0;
    const N = level === "expert" ? dealsPerLevel(25, 400) : dealsPerLevel(60, 1000);
    for (let i = 0; i < N; i++) {
      const seed = 5_003 + i * 29;
      const p = dealAt("maze", level, seed) as Maze;
      const tag = `maze ${level} seed ${seed}`;
      deals++;
      const keys = p.keys ?? [];
      const limit = puzzleTimeLimitMs(p);
      if (p.mazeRev !== MAZE_REV_PLAY || p.stars || p.play?.stepMs !== MAZE_STEP_MS) { fail(`${tag}: mazeRev ${p.mazeRev}, play ${norm(p.play)}`); continue; }
      if (p.gates.length !== gateCount || keys.length !== keyCount || limit !== clock * 1000) fail(`${tag}: ${p.gates.length} gates, ${keys.length} keys, ${limit} ms`);

      // No wait is ever forced: with every gate walled up, each key and the exit can still be reached.
      const shut = new Set(p.gates.map((g) => g.cell));
      const seen = new Set([p.start]);
      for (const c of seen) for (const n of mazeCorridorNeighbours(p.cells, c, p.cols)) if (!shut.has(n)) seen.add(n);
      if (![p.exit, ...keys].every((c) => seen.has(c))) fail(`${tag}: a gate has no way round`);
      if (gateBeforeChoice(p)) fail(`${tag}: a gate stands before the first junction`);
      if (level === "normal" && Math.abs(p.gates[1]!.offsetMs - p.gates[0]!.offsetMs) !== GATE_BEAT_MS / 2) fail(`${tag}: neighbouring gates don't alternate`);
      if (level === "expert") {
        if (new Set(keys.map((k) => mazeQuarterOf(k, p.cols, p.rows))).size !== 4) fail(`${tag}: two keys share a quarter`);
        const orders = mazeOrderSteps(p, keys, p.cols);
        if (orders[1]! > orders[0]! * (1 + row.rivalOrderShare!)) fail(`${tag}: one key order is plainly best`);
      }
      if (level === "easy") {
        // Obvious: the way round leaves the corridor within three cells of the gate.
        const route = mazeRoute(p.cells, p.start, p.exit, p.cols);
        const at = route.indexOf(p.gates[0]!.cell);
        const fork = [1, 2, 3].some((d) => mazeCorridorNeighbours(p.cells, route[at - d]!, p.cols).length > 2);
        if (at < 0 || !fork) fail(`${tag}: the bypass isn't by the gate`);
      }

      // Par: the search's own route, walked, takes exactly its time and steps, and the server gives it everything.
      const fast = mazeFastest(p, MAZE_STEP_MS, MAZE_GATE_MARGIN_MS)!;
      if (fast.steps !== p.par) fail(`${tag}: par ${p.par} is not the search's ${fast.steps}`);
      const run = walkRoute(p, fast.route, MAZE_STEP_MS, 0, MAZE_GATE_MARGIN_MS);
      if (run.ms !== fast.finishMs || fast.route.length - 1 !== fast.steps) fail(`${tag}: the par route walks in ${run.ms} ms, not ${fast.finishMs}`);
      const best = gradeAnswer(p, run.answer, limit - run.ms);
      if (best.score !== 200 || extraOf(best)["steps"] !== p.par) fail(`${tag}: the par route scores ${best.score} ${norm(best.extra)}`);
      if (row.linkedMs) {
        if (fast.steps <= fast.shortestSteps || fast.shortestFinishMs - fast.finishMs < row.linkedMs) fail(`${tag}: no detour beats the shortest corridor`);
        else linked++;
      }
      // A person walks the shortest way and waits at each gate: slower, fewer steps, still everything.
      const shortestWay = mazeFastest({ ...p, gates: [] }, MAZE_STEP_MS)!.route;
      const person = walkRoute(p, shortestWay, PERSON.stepMs, PERSON.reactMs, MAZE_GATE_MARGIN_MS);
      slowest = Math.max(slowest, person.ms);
      const slow = gradeAnswer(p, person.answer, limit - person.ms);
      if (slow.score !== 200) fail(`${tag}: a person's walk (${person.ms} ms) scores ${slow.score}`);

      if (i >= 10) continue;
      // The gate's edges: in on the opening tick and the last open one, not the one before or after.
      const g = p.gates.find((x) => shortestWay.includes(x.cell))!;
      const upTo = shortestWay.slice(0, shortestWay.indexOf(g.cell) + 1);
      const others = walkRoute(p, upTo.slice(0, -1), MAZE_STEP_MS);
      const before = others.answer.includes("@") ? others.answer.split("@")[1]!.split(",").map(Number) : [];
      const opens = gateNextOpen(g, others.ms + GATE_BEAT_MS + GATE_OPEN_MS + 1);
      const openAt = opens - (gateOpenAt(g, opens - 1) ? (((opens + g.offsetMs) % GATE_BEAT_MS) + GATE_BEAT_MS) % GATE_BEAT_MS : 0);
      const reach = (at: number) => extraOf(gradeAnswer(p, joinGateTimes(encodeMazeTrail(upTo, p.cols), [...before, at]), 0))["steps"];
      const inside = upTo.length - 1;
      if (reach(openAt) !== inside || reach(openAt + GATE_OPEN_MS - 1) !== inside) fail(`${tag}: an open gate stops the ball`);
      if (reach(openAt - 1) !== inside - 1 || reach(openAt + GATE_OPEN_MS) !== inside - 1) fail(`${tag}: a shut gate lets the ball in`);
      // Faster than the ball walks: the trail is cut at the clock.
      const early = gradeAnswer(p, joinGateTimes(encodeMazeTrail(fast.route, p.cols), run.answer.split("@")[1]?.split(",").map((t) => Math.floor(Number(t) / 2)) ?? []), limit - 2_000);
      if (early.isCorrect) fail(`${tag}: a finish faster than the ball walks counts`);

      // Unfinished: standing still, and walking back and forth, add nothing; half the way is half the points.
      if (gradeAnswer(p, "t", 0).score !== 0 || gradeAnswer(p, "", 0).score !== 0) fail(`${tag}: an untouched run scores`);
      const there = shortestWay.slice(0, 3);
      const once = gradeAnswer(p, encodeMazeTrail(there, p.cols), 0).score;
      const again = gradeAnswer(p, encodeMazeTrail([...there, there[1]!, there[2]!, there[1]!, there[2]!], p.cols), 0).score;
      if (once !== again) fail(`${tag}: walking back and forth moves the score from ${once} to ${again}`);
      const half = walkRoute(p, shortestWay.slice(0, Math.floor(shortestWay.length / 2)), MAZE_STEP_MS);
      const whole = mazeStepsLeft(p, p.start, new Set());
      const halfScore = gradeAnswer(p, half.answer, 0);
      if (halfScore.isCorrect || Math.abs(halfScore.score - 65) > 3 || whole !== shortestWay.length - 1) fail(`${tag}: half way scores ${halfScore.score}`);
      // Extra steps cost only the step points: twenty of them, back and forth.
      const back = Array.from({ length: 10 }, () => [there[1]!, there[0]!]).flat();
      if (fast.route[1] === there[1]) {
        const wander = walkRoute(p, [there[0]!, ...back, ...fast.route.slice(1)], MAZE_STEP_MS, 0, MAZE_GATE_MARGIN_MS);
        const over = gradeAnswer(p, wander.answer, limit - wander.ms);
        if (!over.isCorrect || extraOf(over)["steps"] !== p.par + 20 || over.score >= 200 || over.score < 180) fail(`${tag}: twenty steps over par score ${over.score} ${norm(over.extra)}`);
      }
    }
    notes.push(`${level} ${linked ? `${linked} linked, ` : ""}a person ${(slowest / 1000).toFixed(1)} s of ${row.fullByS} s`);
  }
  return `maze: ${deals} deals reach 200 (${notes.join("; ")})`;
}
