/** Pipeline (pipesRev 7): works outwards from the valve, a wrong dry pipe at a time; the water opens by itself at 35 s. The fairness kit never opens the valve and is out of date. */
import { rotateMask } from "../../../src/lib/duel/logic";
import { encodePipesLog, quarterTurns, runPipes, type PipesEvent } from "../../../src/lib/duel/pipesValve";
import { puzzleTimeLimitMs } from "../../../src/lib/duel/registry";
import { pipeTree } from "../../pipeline-valve-bank";
import type { Players, Who } from "../lib";

/** `tile` ms to read and turn a pipe; `slip` chance of setting it wrong first; the valve opened once `ready` of the wrong pipes are mended (2: never by hand). */
const plumber = (tile: number, slip: number, ready: number): Who => (p, rng) => {
  const limit = puzzleTimeLimitMs(p), { depth } = pipeTree(p.solution, p.source, p.cols, p.rows);
  const order = [...depth].sort((a: any, b: any) => a[1] - b[1]).map(([c]: any) => c as number);
  const first = order.filter((c) => p.tiles[c].sides !== p.solution[c]).length, log: PipesEvent[] = [];
  let opened = false;
  for (let t = tile; t < limit; ) {
    const run = runPipes(p, log, t); if (run.filledAt !== null) break;
    const wrong = order.filter((c) => run.sides[c] !== p.solution[c]);
    if (!opened && 1 - wrong.length / first >= ready) { log.push({ t, k: "open" }); opened = true; t += 300; continue; }
    const cell = wrong.find((c) => !run.wet.has(c)); if (cell === undefined) { t += 250; continue; }
    const now = run.sides[cell]!, n = quarterTurns(now, p.solution[cell]), dir = (rotateMask(now, 1) === p.solution[cell] || n === 2 ? 1 : -1) as 1 | -1;
    const turns = rng.next() < slip ? n + 1 : n; // one turn too many: it is found and mended on a later look
    for (let i = 0; i < turns; i++) log.push({ t: Math.round(t + i * 260), k: "turn", cell, dir });
    t += tile * (0.7 + 0.6 * rng.next()) + (turns - 1) * 260;
  }
  const done = runPipes(p, log, limit);
  return { answer: encodePipesLog(done.sides, log), msLeft: done.filledAt === null ? 0 : limit - done.filledAt, facts: { solved: +(done.filledAt !== null), seconds: (done.filledAt ?? limit) / 1000, spills: done.spills } };
};
const random: Who = (p, rng) => {
  const log: PipesEvent[] = []; for (let t = 400; t < puzzleTimeLimitMs(p); t += 350) log.push({ t, k: "turn", cell: rng.int(0, p.tiles.length - 1), dir: 1 });
  return { answer: encodePipesLog(runPipes(p, log, puzzleTimeLimitMs(p)).sides, log), msLeft: 0 };
};
export default {
  beginner: plumber(2600, 0.2, 2), good: plumber(1400, 0.06, 0.7), master: plumber(800, 0.01, 0.45),
  rules: { "open the valve at once, then mend from it outwards": plumber(1400, 0.06, 0), "never touch the valve, mend outwards": plumber(1400, 0.06, 2), "turn any pipe": random },
  about: "A plumber working outwards from the valve. Beginner 2.6 s a pipe, 20 slips in 100, never opens the valve. Good 1.4 s, 6 slips, opens it with 7 pipes in 10 mended. Master 0.8 s, 1 slip, opens it a little before half way. It always knows which way a pipe should face.",
} satisfies Players;
