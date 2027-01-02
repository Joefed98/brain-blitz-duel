/**
 * The arcade difficulty table (2 Jan 2027; docs/arcade-difficulty-jan2027.md): a beginner, a good player and a master on
 * real deals of every level of a game, scored by the server. A tool, not a check.
 *
 *   bun scripts/arcade-difficulty.ts orbit racing [--level=normal] [--deals=20] [--from=0] [--json=<path>]
 *
 * --second plays the game's second pair of hands (arcade-difficulty/second/<type>.ts); --before deals the rounds from before
 * the pass (the arcadePreDifficulty era), so old and new can be measured in one tree.
 *
 * Each game and level plays in its own process (three at a time; --jobs=N).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { setDealPin } from "../src/lib/duel/dealEra";
import { levelsOf } from "../src/lib/levels/gameLevels";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import type { PuzzleType } from "../src/lib/duel/types";
import { dealAt, median, quantile, serverScore, STRENGTHS, type Strength } from "./arcade-difficulty/lib";
import { playerFor } from "./arcade-difficulty/players";

export interface Cell {
  game: string;
  level: Level;
  strength: Strength;
  scores: number[];
  /** Races: seconds left at the line for each deal (null: not home). */
  spare?: (number | null)[];
}

const args = process.argv.slice(2);
const opt = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const games = args.filter((a) => !a.startsWith("--")) as PuzzleType[];
const deals = Number(opt("deals") ?? 20);
const from = Number(opt("from") ?? 0);

async function measure(type: PuzzleType): Promise<Cell[]> {
  const player = await playerFor(type, args.includes("--second"));
  if (args.includes("--before")) setDealPin("arcadePreDifficulty", true);
  const cells: Cell[] = [];
  const levels = opt("level")!.split(",") as Level[];
  for (const level of levels)
    for (const strength of STRENGTHS) {
      const cell: Cell = { game: type, level, strength, scores: [] };
      for (let n = from; n < from + deals; n++) {
        const puzzle = dealAt(type, level, n);
        const play = player(puzzle, strength, level);
        cell.scores.push(serverScore(puzzle, play.raw));
        if (play.spare !== undefined) (cell.spare ??= []).push(play.spare);
      }
      cells.push(cell);
    }
  return cells;
}

export function cellLine(c: Cell): string {
  const s = c.spare;
  const home = s?.filter((x): x is number => x !== null) ?? [];
  return `${c.game.padEnd(11)} ${c.level.padEnd(7)} ${c.strength.padEnd(9)} median ${String(median(c.scores)).padStart(5)}  average ${String(Math.round(c.scores.reduce((a, b) => a + b, 0) / c.scores.length)).padStart(3)}  p10 ${String(quantile(c.scores, 0.1)).padStart(3)}  p90 ${String(quantile(c.scores, 0.9)).padStart(3)}  max ${String(Math.max(...c.scores)).padStart(3)}  at 200: ${c.scores.filter((x) => x >= 200).length}/${c.scores.length}${s ? `  home ${home.length}/${s.length}, spare ${home.length ? median(home).toFixed(1) : "-"} s` : ""}`;
}

if (import.meta.main) {
  if (args.includes("--child")) {
    for (const g of games) console.log(JSON.stringify(await measure(g)));
  } else {
    const asked = opt("level")?.split(",") as Level[] | undefined;
    const queue = games.flatMap((g) => LEVELS.filter((l) => levelsOf(g).includes(l) && (!asked || asked.includes(l))).map((l) => [g, l] as const));
    const json = opt("json");
    const save = (cells: Cell[]) => {
      if (!json) return;
      const old = existsSync(json) ? (JSON.parse(readFileSync(json, "utf8")) as Cell[]) : [];
      const done = new Set(cells.map((c) => `${c.game}:${c.level}`));
      const order = (c: Cell) => `${c.game}:${LEVELS.indexOf(c.level)}:${STRENGTHS.indexOf(c.strength)}`;
      const all = [...old.filter((c) => !done.has(`${c.game}:${c.level}`)), ...cells].sort((a, b) => (order(a) < order(b) ? -1 : 1));
      writeFileSync(json, `[\n${all.map((c) => JSON.stringify(c)).join(",\n")}\n]\n`);
    };
    const worker = async () => {
      for (let job = queue.shift(); job; job = queue.shift()) {
        const [g, l] = job;
        const started = performance.now();
        const p = Bun.spawn([process.execPath, import.meta.path, g, "--child", `--level=${l}`, ...args.filter((a) => /^--(deals|from)=|^--(second|before)$/.test(a))], { stdout: "pipe", stderr: "pipe" });
        const [out, err] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text()]);
        if ((await p.exited) !== 0) {
          console.log(`${g} ${l}: FAILED ${err.trim().split("\n").filter((l) => /error|Error/.test(l)).slice(0, 3).join(" | ").slice(0, 400)}`);
          continue;
        }
        const cells = JSON.parse(out.trim().split("\n").at(-1)!) as Cell[];
        save(cells);
        const [good, master] = [cells[1]!.scores, cells[2]!.scores];
        console.log(cells.map(cellLine).join("\n") + `\n  the master beats the good player on ${master.filter((x, i) => x > good[i]!).length} of ${good.length} deals` + `\n  (${((performance.now() - started) / 1000).toFixed(0)} s)`);
      }
    };
    await Promise.all(Array.from({ length: Number(opt("jobs") ?? 3) }, worker));
  }
}
