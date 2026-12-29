/**
 * Builds Pipeline's boards for pipesRev 7 (26 Dec 2026, puzzlesB.ts; settings: pipes.levels.ts PIPES_AUTO_LEVELS), where
 * the water opens by itself at 35 s. A tree of pipes with its level's shape, turned; kept when a person's reasoning alone
 * gives its one layout and three rounds on it come out right: the paced player who opens by hand fills every pipe with no
 * spill inside the full-speed time, opening before the water would; the same player who waits for the water fills it
 * with no spill too, but too late for full speed; and a slower person who waits still fills it before the buzzer.
 *
 *   bun scripts/pipeline-auto-bank.ts [--measure] [level]     (writes src/lib/duel/puzzlesB/pipesBank.server.ts)
 */
import { writeFileSync } from "node:fs";
import { PIPES_AUTO, PIPES_AUTO_LEVELS, PIPES_PACE, type PipesValveLevel } from "../src/lib/levels/pattern/pipes.levels";
import { rotateMask } from "../src/lib/duel/logic";
import { deducePipes } from "../src/lib/duel/pipesSolve.server";
import { quarterTurns, runPipes, type PipesEvent } from "../src/lib/duel/pipesValve";
import { autoBoard } from "../src/lib/duel/puzzlesB/pipes.server";
import type { PipesPuzzleData } from "../src/lib/duel/types";
import { pacedLog, pipeShape, pipeTree, VALVE_LEVELS, valveGrower } from "./pipeline-valve-bank";

const waiting = (log: readonly PipesEvent[]) => log.filter((e) => e.k !== "open");

/** The paced player who opens the valve by hand, as early as is safe. */
export const openedLog = (p: PipesPuzzleData, solution: readonly number[]): PipesEvent[] => pacedLog(p, solution, false);
/** The same player, who never touches the valve. */
export const waitedLog = (p: PipesPuzzleData, solution: readonly number[]): PipesEvent[] => waiting(pacedLog(p, solution, false));

/**
 * A person at `tileMs` a pipe who never touches the valve: each time the wrong dry pipe nearest the source, or nothing
 * while the only wrong ones are wet. `lastFirst` leaves the first wrong pipe until the end, to keep the water out.
 */
export function slowLog(p: PipesPuzzleData, solution: readonly number[], tileMs: number, lastFirst = false): PipesEvent[] {
  const { depth } = pipeTree(solution, p.source, p.cols!, p.rows!);
  const order = [...depth].sort((a, b) => a[1] - b[1]).map(([cell]) => cell);
  const log: PipesEvent[] = [], held = lastFirst ? order.find((c) => p.tiles[c]!.sides !== solution[c]) : undefined;
  for (let t = tileMs; t < p.timeLimitMs!; ) {
    const run = runPipes(p, log, t);
    if (run.filledAt !== null) break;
    const wrong = order.filter((c) => run.sides[c] !== solution[c]);
    if (!wrong.length) break;
    const cell = wrong.find((c) => !run.wet.has(c) && (c !== held || wrong.length === 1));
    if (cell === undefined) { t += 250; continue; }
    const now = run.sides[cell]!, n = quarterTurns(now, solution[cell]!), dir = rotateMask(now, 1) === solution[cell] || n === 2 ? 1 : -1;
    for (let i = 0; i < n; i++) log.push({ t: t + i * PIPES_PACE.extraTurnMs, k: "turn", cell, dir });
    t += tileMs + (n - 1) * PIPES_PACE.extraTurnMs;
  }
  return log;
}

if (import.meta.main) {
  const measure = process.argv.includes("--measure");
  const only = process.argv.slice(2).find((x) => (VALVE_LEVELS as string[]).includes(x));
  const body = VALVE_LEVELS.filter((l) => !only || l === only).map((level: PipesValveLevel) => {
    let a = 20261226 + VALVE_LEVELS.indexOf(level);
    const rand = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const { pick, mix, grow } = valveGrower(rand);
    const s = PIPES_AUTO_LEVELS[level], n = s.cols * s.rows, list: string[] = [];
    const seen: Record<"open" | "hand" | "wait" | "slow" | "spills" | "pipes" | "deep", number[]> = { open: [], hand: [], wait: [], slow: [], spills: [], pipes: [], deep: [] };
    const no: Record<string, number> = {};
    const skip = (why: string) => void (no[why] = (no[why] ?? 0) + 1);
    let tried = 0;
    const until = Date.now() + 60_000;
    while (list.length < s.bank && Date.now() < until) {
      const tree = grow(s);
      if (!tree) continue;
      tried++;
      const { masks, source } = tree, shape = pipeShape(masks, source, s.cols, s.rows);
      if (s.trunk && (shape.trunk < s.trunk.min || shape.trunk > s.trunk.max)) { skip("trunk"); continue; }
      if (s.branches && (shape.branches.filter((b) => b.height >= (level === "hard" ? 2 : 1)).length < s.branches.min || new Set(shape.branches.map((b) => b.end)).size < s.branches.ends || shape.branches.some((b) => b.height > s.branches!.tallest))) { skip("branches"); continue; }
      const turnable = masks.flatMap((m, i) => (i !== source && m !== 15 ? [i] : []));
      const want = Math.round(s.scrambled * n);
      if (turnable.length < want) { skip("crosses"); continue; }
      const turned = new Set(s.exact ? mix(turnable).slice(0, want) : turnable);
      const tiles = masks.map((m, i) => (turned.has(i) ? pick([1, 2, 3].map((t) => rotateMask(m, t)).filter((x) => x !== m)) : m));
      const entry = `${tiles.map((x) => x.toString(16)).join("")}|${masks.map((m) => m.toString(16)).join("")}|${source}`;
      const p: PipesPuzzleData = { type: "pipes", ...autoBoard(entry, level) };
      const hand = openedLog(p, masks), open = hand.find((e) => e.k === "open")!.t, byHand = runPipes(p, hand, Infinity), waited = runPipes(p, waitedLog(p, masks), Infinity);
      const full = s.fullByS * 1000;
      if (!measure) {
        if (open > PIPES_AUTO.openMs - 3_000) { skip("opens too late"); continue; }
        if (byHand.filledAt === null || byHand.spills || byHand.filledAt > full) { skip("by hand"); continue; }
        if (waited.filledAt === null || waited.spills || waited.filledAt < full + 1_000) { skip("waiting"); continue; }
      }
      const slow = runPipes(p, slowLog(p, masks, s.slowMs), Infinity);
      if (!measure && slow.filledAt === null) { skip("slow"); continue; }
      const proved = deducePipes(masks, s.cols, s.rows);
      if (!proved || proved.some((m, i) => m !== masks[i])) { skip("two layouts"); continue; }
      seen.open.push(open); seen.hand.push(byHand.filledAt ?? 999_000); seen.wait.push(waited.filledAt ?? 999_000); seen.slow.push(slow.filledAt ?? 999_000); seen.spills.push(slow.spills * 1000);
      seen.pipes.push(turned.size * 1000); seen.deep.push(shape.deepest * 1000);
      list.push(entry);
    }
    const q = (x: number[]) => { const y = [...x].sort((c, d) => c - d); return [0, 0.1, 0.5, 0.9, 1].map((f) => (y[Math.min(y.length - 1, Math.floor(f * y.length))]! / 1000).toFixed(1)).join(" "); };
    console.log(`${level}: ${list.length} of ${tried}${JSON.stringify(no)}`);
    for (const [k, v] of Object.entries(seen)) console.log(`  ${k.padEnd(7)} ${q(v)}`);
    if (list.length < s.bank) throw new Error(`${level}: too few`);
    return `  ${level}: [\n${list.map((x) => `    ${JSON.stringify(x)},`).join("\n")}\n  ],`;
  });
  if (!measure && !only) writeFileSync("src/lib/duel/puzzlesB/pipesBank.server.ts", `/** Pipeline's boards on pipesRev 7, generated by scripts/pipeline-auto-bank.ts: "dealt sides|solved sides|source". */\nexport const PIPES_AUTO_BANK: Record<"easy" | "normal" | "hard" | "expert", readonly string[]> = {\n${body.join("\n")}\n};\n`);
}
