/**
 * Builds Lightbender's boards for laserRev 5 (22 Dec 2026, docs/gameplay/games/laser.md). Pieces are strewn along a real
 * beam, gems laid on its path and walls and bombs off it; the board is kept when the exact solver (laserGlassSolve
 * .server.ts) proves its fewest mirrors and every fewest-mirror layout does what the level asks (LASER_GLASS_LEVELS).
 *
 *   bun scripts/laser-glass-bank.ts --level=normal --seed=1 --ms=60000 --raw=<file>
 *   bun scripts/laser-glass-bank.ts --merge=<dir>
 */
import { appendFileSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { LASER_GLASS_LEVELS, type LaserGlassLevel } from "../src/lib/levels/pattern/laser.levels";
import { isGlass, isSplitter, laserStep, sideOf, traceBeam } from "../src/lib/duel/laser";
import { solveLaserGlass, type LaserGlassBoard } from "../src/lib/duel/laserGlassSolve.server";
import { LASER_CELLS, LASER_COLS, LASER_GEMS, type BeamDir, type MirrorPlacement } from "../src/lib/duel/types";

const BANK_FILE = "src/lib/duel/laserGlassBank.server.ts";
export const GLASS_LEVELS: LaserGlassLevel[] = ["easy", "normal", "hard", "expert"];

export const fire = (b: LaserGlassBoard, layout: MirrorPlacement[]) => traceBeam(b.source, b.dir, layout, b.blocks, b.bombs, b.gems, [], b.directionalGems ?? []);

/** The headings the beam enters `cell` with, read off a trace's branches. */
export function entries(paths: number[][], cell: number): number[] {
  const steps = new Set<number>();
  for (const p of paths) p.forEach((c, i) => { if (c === cell && i > 0) steps.add(c - p[i - 1]!); });
  return [...steps];
}

/** What a fewest-mirror layout does at the glass: its straight line left alone hits a bomb; it is met from a second side. */
export function glassFacts(b: LaserGlassBoard, layout: MirrorPlacement[]): { steer: boolean; back: boolean; wrongSide: boolean; direct: boolean } {
  const at = layout.find((p) => isGlass(p.kind));
  if (!at) return { steer: false, back: false, wrongSide: false, direct: false };
  const t = fire(b, layout);
  const first = t.paths.find((p) => p.indexOf(at.cell) > 0)!;
  const step = at.cell - first[first.indexOf(at.cell) - 1]!;
  const dir = (Object.entries({ R: 1, L: -1, D: LASER_COLS, U: -LASER_COLS }) as [BeamDir, number][]).find(([, d]) => d === step)![0];
  let steer = false;
  for (let c = laserStep(at.cell, dir); c !== null && !b.blocks.includes(c); c = laserStep(c, dir)) if (b.bombs.includes(c)) { steer = true; break; }
  const side = t.paths.find((p) => p[0] === at.cell && p.length > 1);
  // The copy lights a gem before any mirror turns it.
  let direct = false;
  if (side) for (const c of side.slice(1)) {
    if (b.gems.includes(c)) { direct = true; break; }
    if (layout.some((p) => p.cell === c)) break;
  }
  const other = layout.map((p) => (p === at ? { cell: p.cell, kind: p.kind === "GL" ? "GR" as const : "GL" as const } : p));
  return { steer, back: entries(t.paths, at.cell).length > 1, wrongSide: !fire(b, other).litAll, direct };
}

const DIRS: BeamDir[] = ["U", "D", "L", "R"];
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type GlassBoard = LaserGlassBoard & { par: number; solution: MirrorPlacement[] };

function attempt(level: LaserGlassLevel, rand: () => number, tally: Record<string, number>): GlassBoard | null {
  const s = LASER_GLASS_LEVELS[level];
  const no = (why: string) => { tally[why] = (tally[why] ?? 0) + 1; return null; };
  const int = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1));
  const mix = <T>(a: T[]): T[] => { for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j]!, a[i]!]; } return a; };
  const side = int(0, 3), along = int(1, 8);
  const source = [along, 90 + along, along * 10, along * 10 + 9][side]!;
  const dir = (["D", "U", "R", "L"] as BeamDir[])[side]!;
  const K = int(...s.mirrors);
  // Pieces dropped on squares the beam really crosses, one at a time.
  let layout: MirrorPlacement[] = [];
  const bare = { source, dir, gems: [], bombs: [], blocks: [], directionalGems: [] } as LaserGlassBoard;
  const order = mix([...Array(K).fill("m"), ...(s.glass ? ["g"] : [])] as string[]);
  if (s.back) order.splice(order.indexOf("g"), 1), order.splice(int(0, 1), 0, "g");
  for (const kind of order) {
    const t = fire(bare, layout);
    const pathCells = t.paths.flat();
    const on = [...new Set(pathCells)].filter((c) => c !== source && !layout.some((p) => p.cell === c));
    // Mostly near the end of the path, so earlier bends stay met.
    const tail = on.slice(-9);
    const cell = (tail.length && rand() < 0.75 ? tail : on)[int(0, (tail.length ? tail : on).length - 1)] ?? on[int(0, on.length - 1)];
    if (cell === undefined) return no("no room");
    layout = [...layout, { cell, kind: kind === "g" ? (rand() < 0.5 ? "GL" : "GR") : rand() < 0.5 ? "/" : "\\" }];
  }
  let t = fire(bare, layout);
  // Expert: the last mirror goes where it sends the beam back through the glass.
  if (s.back) {
    const g = layout.find((p) => isGlass(p.kind))!;
    if (entries(t.paths, g.cell).length < 2) {
      const base = layout.slice(0, -1), on = [...new Set(t.paths.flat())].filter((c) => c !== source && !base.some((p) => p.cell === c));
      const fits = on.flatMap((cell) => (["/", "\\"] as const).map((kind) => [...base, { cell, kind }])).filter((l) => entries(fire(bare, l).paths, g.cell).length > 1);
      if (isGlass(layout.at(-1)!.kind) || !fits.length) return no("no way back");
      layout = fits[int(0, fits.length - 1)]!;
      t = fire(bare, layout);
    }
  }
  const used = (l: MirrorPlacement[], paths: number[][]) => l.every((p) => paths.some((x) => x.includes(p.cell)));
  if (!used(layout, t.paths)) return no("unused piece");
  const glass = layout.find((p) => isGlass(p.kind));
  if (s.back && entries(t.paths, glass!.cell).length < 2) return no("no way back");
  // Gems on the ends of the lines first, then along them.
  const pieces = new Set(layout.map((p) => p.cell));
  const free = [...new Set(t.cells)].filter((c) => c !== source && !pieces.has(c));
  const plain = new Set(fire(bare, []).cells);
  const good = free.filter((c) => !plain.has(c));
  const legs: number[][] = [];
  for (const p of t.paths) { let leg: number[] = []; for (const c of p) { if (pieces.has(c)) { if (leg.length) legs.push(leg); leg = []; } else if (good.includes(c)) leg.push(c); } if (leg.length) legs.push(leg); }
  const ends = mix(legs.slice()).map((l) => l[int(Math.floor(l.length / 2), l.length - 1)]!);
  // Expert: the lines leaving the glass on the beam's second visit hold the one-way gems, so that visit is needed.
  const again: number[] = [];
  if (s.back) {
    const steps = entries(t.paths, glass!.cell);
    for (const step of steps.slice(1)) for (const turn of [0, 1]) {
      const d = DIRS.find((x) => ({ R: 1, L: -1, D: 10, U: -10 })[x] === step)!;
      const go = turn ? sideOf(d, glass!.kind as "GL" | "GR") : d;
      const line: number[] = [];
      for (let c = laserStep(glass!.cell, go); c !== null && !pieces.has(c); c = laserStep(c, go)) if (good.includes(c)) line.push(c);
      if (line.length) again.push(line[int(0, line.length - 1)]!);
    }
  }
  const gems = [...new Set([...again, ...ends, ...mix(good.slice())])].slice(0, LASER_GEMS);
  if (gems.length < LASER_GEMS) return no("few squares");
  // Two gems lit from one side only.
  const directionalGems = gems.slice(0, 2).map((cell) => ({ cell, from: DIRS.find((d) => ({ R: 1, L: -1, D: 10, U: -10 })[d] === entries(t.paths, cell)[0])! }));
  const path = new Set(t.cells);
  // Where the glass's straight line would run without the pieces after it.
  let steerCells: number[] = [];
  if (s.steer) {
    const first = t.paths.find((p) => p.indexOf(glass!.cell) > 0)!;
    const step = glass!.cell - first[first.indexOf(glass!.cell) - 1]!;
    const d = DIRS.find((x) => ({ R: 1, L: -1, D: 10, U: -10 })[x] === step)!;
    for (let c = laserStep(glass!.cell, d); c !== null; c = laserStep(c, d)) if (!path.has(c)) steerCells.push(c);
    if (!steerCells.length) return no("no line to steer");
  }
  // Bombs where a likely wrong beam runs: beside the path, on lines through its pieces.
  const near = mix(Array.from({ length: LASER_CELLS }, (_, c) => c).filter((c) => !path.has(c) && c !== source && [...pieces].some((p) => p % 10 === c % 10 || Math.floor(p / 10) === Math.floor(c / 10))));
  const bombs = [...new Set([...mix(steerCells).slice(0, 1), ...near])].slice(0, int(...s.bombs));
  // Walls past the ends of the beam's lines and scattered.
  const shut = new Set(bombs);
  if (s.steer) steerCells.forEach((c) => shut.add(c));
  const blocks = mix(Array.from({ length: LASER_CELLS }, (_, c) => c).filter((c) => !path.has(c) && c !== source && !shut.has(c))).slice(0, s.back ? 14 : int(...s.walls));
  const board: LaserGlassBoard = { source, dir, gems: mix(gems), bombs, blocks, directionalGems };
  if (!fire(board, layout).litAll) return no("not lit");
  if (fire(board, []).gemsLit.length) return no("lit bare");
  // Expert: walls go where the layouts that skip the second visit run, until only layouts that make it are left.
  for (let turn = 0, swaps = 0; s.back; turn++) {
    const now = solveLaserGlass(board, true, K, 150_000, 60);
    const bad = (now.par ?? K) < K ? now.layouts : now.layouts.filter((l) => !glassFacts(board, l).back);
    if (!now.complete && !bad.length) return no("too long");
    if (!bad.length) break;
    // A layout wholly on the same squares: a gem moved onto one of its pieces' squares, or a gem made one-way, stops it.
    const own = bad.find((l) => fire(board, l).cells.every((c) => path.has(c)));
    if (own) {
      if (++swaps > 8) return no("same squares");
      const mine = fire(board, own), stored = fire(board, layout);
      const oneWay = board.gems.find((g) => !board.directionalGems!.some((x) => x.cell === g) && entries(stored.paths, g).some((e) => !entries(mine.paths, g).includes(e)));
      const to = own.map((p) => p.cell).filter((c) => good.includes(c) && !board.gems.includes(c));
      if (oneWay !== undefined && board.directionalGems!.length < 4) {
        const step = entries(stored.paths, oneWay).find((e) => !entries(mine.paths, oneWay).includes(e))!;
        board.directionalGems!.push({ cell: oneWay, from: DIRS.find((d) => ({ R: 1, L: -1, D: 10, U: -10 })[d] === step)! });
      } else if (to.length) {
        const drop = mix(board.gems.filter((g) => !board.directionalGems!.some((x) => x.cell === g)))[0];
        if (drop === undefined) return no("gems full");
        board.gems = [...board.gems.filter((g) => g !== drop), to[int(0, to.length - 1)]!];
      } else return no("same squares");
      if (!fire(board, layout).litAll || fire(board, []).gemsLit.length) return no("not lit");
      continue;
    }
    if (board.blocks.length >= s.walls[1]) return no("walls full");
    const count = new Map<number, number>();
    for (const l of bad) for (const c of new Set(fire(board, l).cells)) if (!path.has(c)) count.set(c, (count.get(c) ?? 0) + 1);
    const best = [...count].sort((a, b) => b[1] - a[1])[0];
    if (!best) return no("no wall helps");
    board.blocks.push(best[0]);
  }
  const r = solveLaserGlass(board, s.glass, K, 400_000);
  if (!r.complete) return no("too long");
  if (r.par === null || r.par < s.mirrors[0]) return no("too few");
  if (s.glass && r.layouts.some((l) => !l.some((p) => isSplitter(p.kind)))) return no("glass spare");
  const facts = r.layouts.map((l) => glassFacts(board, l));
  if (s.steer && facts.some((f) => !f.steer)) return no("not steered");
  if (s.back && facts.some((f) => !f.back)) { const n = facts.filter((f) => f.back).length; return no(n === 0 ? "none back" : n * 2 >= facts.length ? "half back" : "some back"); }
  if (level === "normal" && facts.some((f) => !f.wrongSide || !f.direct)) return no("side unclear");
  return { ...board, par: r.par, solution: r.layouts[0]! };
}

export const writeGlass = (b: GlassBoard) =>
  [`${b.source}${b.dir}`, b.gems.join(","), b.directionalGems!.map((g) => `${g.cell}${g.from}`).join(","), b.bombs.join(","), b.blocks.join(","), b.solution.map((p) => `${p.cell}:${p.kind}`).join(",")].join("|");

if (import.meta.main) {
  const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const merge = arg("merge");
  if (merge) {
    const body = GLASS_LEVELS.map((level) => {
      const files = readdirSync(merge).filter((f) => f.startsWith(`${level}-`)).sort().map((f) => readFileSync(`${merge}/${f}`, "utf8").split("\n").filter(Boolean));
      const all: string[] = [];
      for (let i = 0; i < Math.max(...files.map((f) => f.length)); i++) for (const f of files) if (f[i]) all.push(f[i]!);
      const list = [...new Set(all)].slice(0, LASER_GLASS_LEVELS[level].bank);
      if (list.length !== LASER_GLASS_LEVELS[level].bank) throw new Error(`${level}: ${list.length} boards`);
      return `  ${level}: [\n${list.map((x) => `    ${JSON.stringify(x)},`).join("\n")}\n  ],`;
    });
    writeFileSync(BANK_FILE, `/**\n * Lightbender's boards on laserRev 5, generated by scripts/laser-glass-bank.ts:\n * "source|gems|one-way gems|bombs|walls|a fewest-mirror layout". The layout's mirrors are the proved par.\n */\nexport const LASER_GLASS_BANK: Record<"easy" | "normal" | "hard" | "expert", readonly string[]> = {\n${body.join("\n")}\n};\n`);
    console.log(`wrote ${BANK_FILE}`);
  } else {
    const level = arg("level") as LaserGlassLevel, seed = Number(arg("seed") ?? 1), ms = Number(arg("ms") ?? 20_000), raw = arg("raw");
    const rand = rng(Math.imul(seed, 0x9e3779b1) ^ (GLASS_LEVELS.indexOf(level) + 1) * 7919);
    const tally: Record<string, number> = {};
    const stop = Date.now() + ms;
    let n = 0;
    while (Date.now() < stop) {
      const b = attempt(level, rand, tally);
      if (!b) continue;
      n++;
      if (raw) appendFileSync(raw, `${writeGlass(b)}\n`);
      tally[`par ${b.par}`] = (tally[`par ${b.par}`] ?? 0) + 1;
    }
    console.log(level, n, JSON.stringify(tally));
  }
}
