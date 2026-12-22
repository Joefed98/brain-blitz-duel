/**
 * Builds Chroma Lines' boards for flowRev 5 (22 Dec 2026, docs/gameplay/games/flow.md): the proved one-solution boards
 * with their bridges and one-ways laid so that a short, legal line of one colour can strand another colour at the only
 * way into its arrow or its bridge lane. Rules per level: FLOW_LANE_LEVELS (src/lib/levels/pattern/flow.levels.ts).
 * Easy keeps its plain boards.
 *
 *   bun scripts/flow-lanes-bank.ts --level=normal --from=0 --step=1 --count=10 --raw=<file>
 *   bun scripts/flow-lanes-bank.ts --merge=<dir>
 */
import { appendFileSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { FLOW_LANE_LEVELS, type FlowLaneLevel } from "../src/lib/levels/pattern/flow.levels";
import { flowDirStep, flowGrid, flowLaneAt, type FlowSquares } from "../src/lib/duel/flow";
import { FLOW_BANK } from "../src/lib/duel/flowBank.server";
import { FLOW_HARD_BANK } from "../src/lib/duel/flowHardBank.server";
import { FLOW_EXPERT_BANK } from "../src/lib/duel/flowExpertBank.server";
import { addFlowSquares, flowGraph } from "../src/lib/duel/flowSquares.server";
import type { FlowPuzzleData } from "../src/lib/duel/types";

export const LANE_BANK_FILE = "src/lib/duel/flowLaneBank.server.ts";
const LEVELS: FlowLaneLevel[] = ["normal", "hard", "expert"];

/**
 * Who can strand whom: `[a, b]` when the shortest line that joins pair `a` on the open board takes the only way into a
 * one-way or a bridge lane that pair `b` must use, is shorter than `a`'s own solved line, and leaves `b` with no way
 * to join at all.
 */
export function flowStrands(p: FlowPuzzleData): [number, number][] {
  const grid = flowGrid(p);
  const squares: FlowSquares = { bridges: p.bridges ?? [], oneways: p.oneways ?? [] };
  const g = flowGraph(grid, squares);
  const walls = new Set(p.walls ?? []);
  const dots = new Map(p.pairs.flatMap((x, i) => [[x.a, i], [x.b, i]] as [number, number][]));
  /** Fewest steps from pair i's start to every node, `shut` closed. */
  const walk = (i: number, shut: ReadonlySet<number>, back = false) => {
    const { a, b } = back ? { a: p.pairs[i]!.b, b: p.pairs[i]!.a } : p.pairs[i]!;
    const dist = new Map([[a, 0]]);
    const queue = [a];
    for (let q = 0; q < queue.length; q++) {
      const n = queue[q]!;
      if (n === b) continue;
      for (const m of g.nb[n]!) {
        if (dist.has(m) || shut.has(m) || walls.has(m) || (dots.has(m) && dots.get(m) !== i) || !(back ? g.stepOk(m, n) : g.stepOk(n, m))) continue;
        dist.set(m, dist.get(n)! + 1);
        queue.push(m);
      }
    }
    return dist;
  };
  // The squares a solved line enters a one-way or a bridge from.
  const gates: { square: number; owner: number }[] = [];
  p.solution!.forEach((path, owner) => {
    const fwd = path[0] === p.pairs[owner]!.a ? path : [...path].reverse();
    fwd.forEach((cell, i) => {
      const o = squares.oneways.find((x) => x.cell === cell);
      if (o) gates.push({ square: cell - flowDirStep(o.dir, grid.cols), owner });
      if (squares.bridges.includes(cell) && flowLaneAt(fwd, i)) gates.push({ square: fwd[i - 1]!, owner }, { square: fwd[i + 1]!, owner });
    });
  });
  const out: [number, number][] = [];
  p.pairs.forEach((pair, i) => {
    const there = walk(i, new Set());
    const short = there.get(pair.b);
    if (short === undefined || short >= p.solution![i]!.length - 1) return;
    const back = walk(i, new Set(), true);
    for (const { square, owner } of gates) {
      if (owner === i || out.some(([a, b]) => a === i && b === owner) || (there.get(square) ?? 1e9) + (back.get(square) ?? 1e9) !== short) continue;
      // One such shortest line, through the gate's square.
      const line = new Set([square]);
      for (const [from, dist, ok] of [[square, there, (m: number, n: number) => g.stepOk(m, n)], [square, back, (m: number, n: number) => g.stepOk(n, m)]] as const) {
        let n = from;
        while (dist.get(n)! > 0) {
          n = g.nb[n]!.find((m) => dist.get(m) === dist.get(n)! - 1 && ok(m, n))!;
          line.add(n);
        }
      }
      if (!walk(owner, line).has(p.pairs[owner]!.b)) out.push([i, owner]);
    }
  });
  return out;
}

export function lanesOk(level: FlowLaneLevel, p: FlowPuzzleData): boolean {
  const s = FLOW_LANE_LEVELS[level];
  if ((p.bridges?.length ?? 0) !== s.bridges || (p.oneways?.length ?? 0) !== s.oneways) return false;
  const strands = flowStrands(p);
  if (new Set(strands.map(([, b]) => b)).size < s.stranded) return false;
  return !s.chained || strands.some(([, b]) => strands.some(([a]) => a === b));
}

const write = (p: FlowPuzzleData) =>
  [p.pairs.map((x) => `${x.colour}:${x.a}-${x.b}`).join(","), (p.walls ?? []).join(","), (p.bridges ?? []).join(","), (p.oneways ?? []).map((o) => `${o.cell}${o.dir}`).join(","), p.solution!.map((x) => x.join(".")).join(",")].join("|");

export function buildLanes(level: FlowLaneLevel, index: number): string | null {
  const bank = { normal: FLOW_BANK, hard: FLOW_HARD_BANK, expert: FLOW_EXPERT_BANK }[level] as unknown as FlowPuzzleData[];
  const board = bank[index % bank.length]!;
  const p = addFlowSquares(board, Math.imul(Math.floor(index / bank.length) + 1, 0x9e3779b1), 12);
  return lanesOk(level, p) ? write(p) : null;
}

if (import.meta.main) {
  const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const merge = arg("merge");
  if (merge) {
    const body = LEVELS.map((level) => {
      const rows = new Map<number, string>();
      let reach = Infinity;
      for (const f of readdirSync(merge).filter((x) => x.startsWith(`${level}-`))) {
        const lines = readFileSync(`${merge}/${f}`, "utf8").split("\n").filter(Boolean).map((x) => [Number(x.slice(0, x.indexOf(" "))), x.slice(x.indexOf(" ") + 1)] as const);
        for (const [i, x] of lines) rows.set(i, x);
        reach = Math.min(reach, Math.max(...lines.map(([i]) => i)));
      }
      const want = FLOW_LANE_LEVELS[level].bank;
      const list = [...rows].filter(([i]) => i <= reach).sort((a, b) => a[0] - b[0]).slice(0, want).map(([, x]) => x);
      if (list.length !== want || new Set(list).size !== want) throw new Error(`${level}: ${list.length} entries, or a repeat`);
      return `  ${level}: [\n${list.map((x) => `    ${JSON.stringify(x)},`).join("\n")}\n  ],`;
    });
    writeFileSync(LANE_BANK_FILE, `/**\n * Chroma Lines' boards on flowRev 5, generated by scripts/flow-lanes-bank.ts:\n * "colour:start-end,…|walls|bridges|one-ways|solution lines". Every board has exactly one solution.\n */\nexport const FLOW_LANE_BANK: Record<"normal" | "hard" | "expert", readonly string[]> = {\n${body.join("\n")}\n};\n`);
    console.log(`wrote ${LANE_BANK_FILE}`);
  } else {
    const level = arg("level") as FlowLaneLevel;
    const from = Number(arg("from") ?? 0), count = Number(arg("count") ?? 5), step = Number(arg("step") ?? 1), raw = arg("raw");
    for (let i = from; i < from + count * step; i += step) {
      const e = buildLanes(level, i);
      if (e) raw ? appendFileSync(raw, `${i} ${e}\n`) : console.log(i, e);
    }
  }
}
