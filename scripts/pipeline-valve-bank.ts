/**
 * Builds Pipeline's boards for pipesRev 6 (22 Dec 2026, docs/gameplay/games/pipes.md; settings: pipes.levels.ts
 * PIPES_VALVE_LEVELS). A tree of pipes from the source with its level's shape, turned; kept when a person's reasoning
 * alone gives its one layout and the level's full-speed time falls between an early and a late opening of the valve.
 *
 *   bun scripts/pipeline-valve-bank.ts [--measure]     (writes src/lib/duel/pipesValveBank.server.ts)
 */
import { writeFileSync } from "node:fs";
import { PIPES_PACE, PIPES_VALVE_LEVELS, type PipesValveLevel, type PipesValveSettings } from "../src/lib/levels/pattern/pipes.levels";
import { PIPE_BITS, rotateMask } from "../src/lib/duel/logic";
import { deducePipes } from "../src/lib/duel/pipesSolve.server";
import { pipeStep, quarterTurns, runPipes, type PipesEvent } from "../src/lib/duel/pipesValve";
import type { PipesPuzzleData } from "../src/lib/duel/types";

export const VALVE_LEVELS: PipesValveLevel[] = ["easy", "normal", "hard", "expert"];

/** Each pipe's parent and distance from the source in the solved network. */
export function pipeTree(masks: readonly number[], source: number, cols: number, rows: number) {
  const parent = new Map([[source, -1]]), depth = new Map([[source, 0]]);
  for (const cell of parent.keys()) for (const bit of PIPE_BITS) {
    const to = masks[cell]! & bit ? pipeStep(cell, bit, cols, rows) : -1;
    if (to < 0 || parent.has(to)) continue;
    parent.set(to, cell);
    depth.set(to, depth.get(cell)! + 1);
  }
  return { parent, depth };
}

/** The trunk (longest run) and each branch off it: its pipes' greatest height and how deep its end lies. */
export function pipeShape(masks: readonly number[], source: number, cols: number, rows: number) {
  const { parent, depth } = pipeTree(masks, source, cols, rows);
  const far = [...depth].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  const trunk = new Set<number>();
  for (let c = far; c >= 0; c = parent.get(c)!) trunk.add(c);
  const branch = new Map<number, { height: number; end: number }>();
  for (const [cell, d] of depth) {
    if (trunk.has(cell)) continue;
    let root = cell, h = 1;
    while (!trunk.has(parent.get(root)!)) { root = parent.get(root)!; h++; }
    const b = branch.get(root) ?? { height: 0, end: 0 };
    branch.set(root, { height: Math.max(b.height, h), end: Math.max(b.end, d) });
  }
  return { trunk: trunk.size, branches: [...branch.values()], deepest: depth.get(far)! };
}

/** The strong player's round: every turn from the source outwards at PIPES_PACE, the valve opened as early as is safe, or last. */
export function pacedLog(p: PipesPuzzleData, solution: readonly number[], late: boolean, pace: { tileMs: number; extraTurnMs: number; marginMs: number } = PIPES_PACE): PipesEvent[] {
  const cols = p.cols!, rows = p.rows!, layer = p.layerMs!;
  const { depth } = pipeTree(solution, p.source, cols, rows);
  const turns: PipesEvent[] = [];
  let t = 0, open = 0;
  for (const [cell, d] of [...depth].sort((a, b) => a[1] - b[1])) {
    const now = p.tiles[cell]!.sides, want = solution[cell]!;
    if (now === want) continue;
    const n = quarterTurns(now, want), dir = rotateMask(now, 1) === want || n === 2 ? 1 : -1;
    t += pace.tileMs;
    for (let i = 0; i < n; i++) {
      if (i) t += pace.extraTurnMs;
      turns.push({ t, k: "turn", cell, dir });
    }
    open = Math.max(open, t + pace.marginMs - d * layer);
  }
  const at = late ? t + pace.marginMs : Math.max(pace.marginMs, open);
  return [...turns, { t: at, k: "open" as const }].sort((a, b) => a.t - b.t);
}
export const fillTime = (p: PipesPuzzleData, log: readonly PipesEvent[]): number | null => runPipes(p, log, 600_000).filledAt;

/** Trees of pipes with a level's shape, from one stream of random numbers. */
export function valveGrower(rand: () => number) {
  const pick = <T>(x: readonly T[]): T => x[Math.floor(rand() * x.length)]!;
  const mix = <T>(x: readonly T[]): T[] => { const y = [...x]; for (let i = y.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [y[i], y[j]] = [y[j]!, y[i]!]; } return y; };
  const grow = (s: PipesValveSettings) => {
    const { cols, rows } = s, n = cols * rows, masks = new Array<number>(n).fill(0), source = Math.floor(rand() * n);
    const height = new Map([[source, 0]]);
    const join = (from: number, bit: number, to: number, h: number) => {
      masks[from]! |= bit;
      masks[to]! |= rotateMask(bit, 2);
      height.set(to, h);
    };
    if (s.trunk) {
      const want = s.trunk.min + Math.floor(rand() * (s.trunk.max - s.trunk.min + 1));
      let at = source;
      while (height.size < want) {
        // Towards the square with fewest ways on, most of the time: a long walk that doesn't box itself in.
        const ways = mix(PIPE_BITS).map((bit) => [bit, pipeStep(at, bit, cols, rows)] as const).filter(([, to]) => to >= 0 && !height.has(to));
        if (!ways.length) return null;
        const free = (c: number) => PIPE_BITS.filter((b) => { const to = pipeStep(c, b, cols, rows); return to >= 0 && !height.has(to); }).length;
        const [bit, to] = rand() < 0.6 ? ways.reduce((x, y) => (free(y[1]) < free(x[1]) ? y : x)) : ways[0]!;
        join(at, bit, to, 0);
        at = to;
      }
    }
    while (height.size < n) {
      const ways = [...height].filter(([, h]) => !s.branches || h < s.branches.tallest).flatMap(([c, h]) => PIPE_BITS.flatMap((bit) => { const to = pipeStep(c, bit, cols, rows); return to >= 0 && !height.has(to) ? [[c, bit, to, h + 1] as const] : []; }));
      if (!ways.length) return null;
      join(...pick(ways));
    }
    return { masks, source };
  };
  return { pick, mix, grow };
}

if (import.meta.main) {
  let a = 20261222;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const { pick, mix, grow } = valveGrower(rand);
  const measure = process.argv.includes("--measure");
  const body = VALVE_LEVELS.map((level) => {
    const s = PIPES_VALVE_LEVELS[level], n = s.cols * s.rows, list: string[] = [], early: number[] = [], late: number[] = [];
    let tried = 0;
    while (list.length < s.bank && tried < 400_000) {
      const tree = grow(s);
      if (!tree) continue;
      tried++;
      const { masks, source } = tree, shape = pipeShape(masks, source, s.cols, s.rows);
      if (s.trunk && (shape.trunk < s.trunk.min || shape.trunk > s.trunk.max)) continue;
      if (s.branches && (shape.branches.filter((b) => b.height >= (level === "hard" ? 2 : 1)).length < s.branches.min || new Set(shape.branches.map((b) => b.end)).size < s.branches.ends || shape.branches.some((b) => b.height > s.branches!.tallest))) continue;
      const turnable = masks.flatMap((m, i) => (i !== source && m !== 15 ? [i] : []));
      const want = Math.round(s.scrambled * n);
      if (turnable.length < want) continue;
      const turned = new Set(s.exact ? mix(turnable).slice(0, want) : turnable);
      const tiles = masks.map((m, i) => ({ sides: turned.has(i) ? pick([1, 2, 3].map((t) => rotateMask(m, t)).filter((x) => x !== m)) : m }));
      const p: PipesPuzzleData = { type: "pipes", tiles, source, cols: s.cols, rows: s.rows, layerMs: s.layerMs, drainMs: s.drainMs };
      const e = fillTime(p, pacedLog(p, masks, false)), l = fillTime(p, pacedLog(p, masks, true));
      if (e === null || l === null) throw new Error(`${level}: the paced round never fills`);
      if (!measure && !(e <= s.fullByS * 1000 && l > s.fullByS * 1000 + 2_000 && l < 118_000)) continue;
      const proved = deducePipes(masks, s.cols, s.rows);
      if (!proved || proved.some((m, i) => m !== masks[i])) continue;
      early.push(e / 1000);
      late.push(l / 1000);
      list.push(`${tiles.map((x) => x.sides.toString(16)).join("")}|${masks.map((m) => m.toString(16)).join("")}|${source}`);
    }
    const q = (x: number[]) => { const y = [...x].sort((c, d) => c - d); return [0, 0.1, 0.5, 0.9, 1].map((f) => y[Math.min(y.length - 1, Math.floor(f * y.length))]!.toFixed(1)).join(" "); };
    console.log(`${level}: ${list.length} of ${tried}; early opening fills at ${q(early)}, late at ${q(late)}`);
    if (list.length < s.bank) throw new Error(`${level}: too few`);
    return `  ${level}: [\n${list.map((x) => `    ${JSON.stringify(x)},`).join("\n")}\n  ],`;
  });
  if (!measure) writeFileSync("src/lib/duel/pipesValveBank.server.ts", `/** Pipeline's boards on pipesRev 6, generated by scripts/pipeline-valve-bank.ts: "dealt sides|solved sides|source". */\nexport const PIPES_VALVE_BANK: Record<"easy" | "normal" | "hard" | "expert", readonly string[]> = {\n${body.join("\n")}\n};\n`);
}
