/**
 * Word galleries, round 2 (mockups only): Forage boards one row taller for Hard and Expert. Takes the real Expert deal
 * (6 × 6, seed 41) and adds a row (6 wide × 7 tall) or a row and a column (7 × 7), choosing the new letters with a
 * seeded hill climb so that every tile is in at least one real word of the level's shortest length (7 at Expert) on
 * the real everyday word list, then lists the board's words with one path each. A design tool, not the deal.
 *
 *   bun docs/mockups/word-galleries/tools/forage-rows.ts
 */
import { writeFileSync } from "node:fs";
import { commonWords, isCommonPrefix } from "../../../../src/lib/duel/dictionary.server";
import { readFileSync } from "node:fs";
(globalThis as unknown as { window: object }).window = {};
new Function("window", readFileSync(new URL("../assets/boards.js", import.meta.url), "utf8"))((globalThis as unknown as { window: object }).window);

const B = (globalThis as unknown as { window: { BOARDS: { wordhunt: Record<string, { grid: string[]; golden: number; minLength?: number }> } } }).window.BOARDS.wordhunt;
const dict = new Set(commonWords());
const WEIGHTED = "EEEEEEEEEEEETTTTTTTTTAAAAAAAAOOOOOOOOIIIIIIINNNNNNNSSSSSSSHHHHHHRRRRRRDDDDLLLLCCCUUUMMWWFFGGYYPPBBV";
let seed = 41;
const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

function solve(grid: string[], cols: number, rows: number, min: number, golden: number) {
  const found = new Map<string, number[]>();
  const nb = (c: number) => {
    const r = Math.floor(c / cols), q = c % cols, out: number[] = [];
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const nr = r + dr, nc = q + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) out.push(nr * cols + nc);
    }
    return out;
  };
  const walk = (cell: number, prefix: string, path: number[]) => {
    const next = prefix + grid[cell]!.toLowerCase();
    if (!isCommonPrefix(next)) return;
    const trail = [...path, cell];
    if (next.length >= min && dict.has(next)) {
      const had = found.get(next);
      if (!had || (!had.includes(golden) && trail.includes(golden))) found.set(next, trail);
    }
    for (const n of nb(cell)) if (!trail.includes(n)) walk(n, next, trail);
  };
  for (let c = 0; c < grid.length; c++) walk(c, "", []);
  return [...found.entries()].map(([w, path]) => ({ word: w.toUpperCase(), path }));
}
const cover = (words: { path: number[] }[], n: number) => { const s = new Set<number>(); for (const w of words) for (const i of w.path) s.add(i); return s.size === n ? n : s.size; };

function grow(base: string[], baseCols: number, cols: number, rows: number, min: number, goldenBase: number) {
  const grid: string[] = [];
  const fresh: number[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (r < 6 && c < baseCols) grid.push(base[r * baseCols + c]!);
    else { fresh.push(grid.length); grid.push(WEIGHTED[Math.floor(rand() * WEIGHTED.length)]!); }
  }
  const golden = Math.floor(goldenBase / baseCols) * cols + (goldenBase % baseCols);
  const score = (g: string[]) => { const w = solve(g, cols, rows, min, golden); return { w, s: cover(w, g.length) * 1000 + w.length }; };
  let best = score(grid);
  for (let it = 0; it < 500 && best.s < grid.length * 1000 + 40; it++) {
    const g = [...grid];
    // the new cells, and any old cell no word reaches yet (so every tile can be proved usable)
    const reached = new Set(best.w.flatMap((w) => w.path));
    const pool = [...fresh, ...grid.map((_, i) => i).filter((i) => !reached.has(i) && i !== golden)];
    const k = pool[Math.floor(rand() * pool.length)]!;
    g[k] = WEIGHTED[Math.floor(rand() * WEIGHTED.length)]!;
    const s = score(g);
    if (s.s >= best.s) { best = s; grid.splice(0, grid.length, ...g); }
  }
  const lit = cover(best.w, grid.length);
  console.log(`${cols}×${rows} min ${min}: ${best.w.length} words, ${lit}/${grid.length} tiles in a word`, grid.join(""));
  return { grid, cols, rows, golden, minLength: min, words: best.w.sort((a, b) => b.word.length - a.word.length || a.word.localeCompare(b.word)), everyTile: lit === grid.length };
}

const ex = B.expert!;
const out = {
  tall: grow(ex.grid, 6, 6, 7, 7, ex.golden),
  square: grow(ex.grid, 6, 7, 7, 7, ex.golden),
  base: { coverage: cover(solve(ex.grid, 6, 6, 7, ex.golden), 36) },
};
console.log("today's 6×6 Expert board: tiles in a 7+ word", out.base.coverage, "/ 36");
writeFileSync(new URL("../assets/r2/forage-boards.js", import.meta.url), "/* Forage boards one row taller (round 2 mock), written by tools/forage-rows.ts. */\nwindow.FORAGE_R2 = " + JSON.stringify(out) + ";\n");
