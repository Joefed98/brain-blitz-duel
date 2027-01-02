/**
 * Mosaic's wide set of pictures (2 Jan 2027): joins the drawn parts of scripts/mosaic/art.ts into whole pictures and writes the
 * ones deduction alone solves to `src/lib/duel/logicDec22/mosaicWide.data.server.ts`, with the first 16 a level beside them.
 * A picture is kept when it uses every row and column, its clues have one answer that the line solver reaches with at most
 * MOSAIC_TRIALS_MAX trials, and its filled squares are in the level's band (a picture of mostly ink takes the clock to fill).
 *
 * A built picture is the same both ways round, which would let a player copy one half from the other, so from Normal up each is
 * dealt with one thing of its own on one side (an arm, a leaf, a shine: two or three squares together), and its mirror image.
 *
 *   bun scripts/mosaic-pictures.ts [--check] [--show=hard[,Robot]]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { LOGIC_DEC22_LEVELS, type LogicDec22Level } from "../src/lib/duel/logicDec22/live";
import { MOSAIC_PICTURES } from "../src/lib/duel/logicDec22/mosaicPictures.server";
import { MOSAIC_PACE_LEVELS, MOSAIC_TRIALS_MAX } from "../src/lib/duel/logicDec22/mosaicRules";
import { cluesForRect, nonoLogicSolve } from "../src/lib/duel/nonogram";
import { saltSeed, seededRng } from "../src/lib/duel/seededRng";
import { EIGHT, FIVE, NINE, WHOLE, type Subject } from "./mosaic/art";

const OUT = "src/lib/duel/logicDec22/mosaicWide.data.server.ts";
/** Filled squares, fewest and most. */
const INK: Readonly<Record<LogicDec22Level, readonly [number, number]>> = { easy: [8, 21], normal: [24, 46], hard: [30, 49], expert: [48, 72] };
/** The most pictures of one subject (they are spread over all its parts). */
const MOST = 120;
const TOUCHES = 2;
const show = process.argv.find((a) => a.startsWith("--show="))?.slice(7).split(",");

const flip = (rows: readonly string[]) => rows.map((r) => [...r].reverse().join(""));
const whole = (half: string, odd: boolean) => half + [...half].reverse().slice(odd ? 1 : 0).join("");

/** Subjects that can be built a storey taller: a tree, a cake or a tower with its middle part twice, two different ones. */
const STACKS = ["Robot", "Tree", "Birthday cake", "Castle tower", "Lighthouse", "Rocket", "Ice cream", "Jellyfish", "Animal", "Table lamp"];

function joined({ name, parts }: Subject, rows: number, odd: boolean): { name: string; rows: string[] }[] {
  let sofar: { name: string; rows: string[] }[] = [{ name, rows: [] }];
  for (const list of parts)
    sofar = sofar.flatMap((p) => list.map((text) => {
      const at = text.indexOf(":");
      return { name: at < 0 ? p.name : text.slice(0, at), rows: [...p.rows, ...text.slice(at + 1).split("/").map((h) => whole(h, odd))] };
    }));
  return sofar.filter((p) => p.rows.length === rows);
}

function fair(level: LogicDec22Level, rows: readonly string[]): boolean {
  const { cols, rows: height } = MOSAIC_PACE_LEVELS[level];
  if (rows.length !== height || rows.some((r) => r.length !== cols)) throw new Error(`${level}: not ${cols} by ${height}: ${rows.join("/")}`);
  const pattern = [...rows.join("")].map((c) => c === "#");
  const ink = pattern.filter(Boolean).length;
  if (ink < INK[level][0] || ink > INK[level][1]) return false;
  const clues = cluesForRect(pattern, cols, height);
  if ([...clues.rows, ...clues.cols].some((c) => !c.length || c[0] === 0)) return false;
  const solve = nonoLogicSolve(clues.rows, clues.cols, true);
  return solve.solved && solve.probes <= MOSAIC_TRIALS_MAX;
}

/** The picture with two or three squares together turned over on one side, `n` ways that still solve by deduction. */
function touched(level: LogicDec22Level, rows: readonly string[], n: number): string[][] {
  const { cols, rows: height } = MOSAIC_PACE_LEVELS[level];
  const rng = seededRng(saltSeed(0x3d05a1c, `mosaic:${level}:${rows.join("/")}`));
  const grid = rows.join("");
  const out = new Map<string, string[]>();
  const side = Math.floor(cols / 2);
  for (let k = 0; k < 60 && out.size < n; k++) {
    const long = 2 + rng.below(2);
    const upright = rng.below(2) === 1;
    const col = rng.below(upright ? side : side - long + 1);
    const row = 1 + rng.below(upright ? height - long - 1 : height - 2);
    if (row < 1) continue;
    const cells = Array.from({ length: long }, (_, i) => (upright ? (row + i) * cols + col : row * cols + col + i));
    const on = grid[cells[0]!] === "#";
    if (cells.some((c) => (grid[c] === "#") !== on)) continue;
    const inked = (c: number, dc: number) => (c % cols) + dc >= 0 && (c % cols) + dc < cols && grid[c + dc] === "#";
    const near = (c: number) => Number(inked(c, 1)) + Number(inked(c, -1)) + Number(grid[c + cols] === "#") + Number(grid[c - cols] === "#");
    // An added piece touches the picture at one end; a shine has ink on every side of it.
    if (on ? cells.some((c) => near(c) < 3) : cells.filter((c) => near(c) > 0).length !== 1) continue;
    const next = [...grid];
    for (const c of cells) next[c] = on ? "." : "#";
    const made = Array.from({ length: height }, (_, r) => next.slice(r * cols, (r + 1) * cols).join(""));
    if (fair(level, made)) out.set(made.join("/"), made);
  }
  return [...out.values()];
}

/** Each picture as base-36 of a row's bits, two characters a row. */
const pack = (rows: readonly string[]) => rows.map((r) => parseInt(r.replace(/#/g, "1").replace(/\./g, "0"), 2).toString(36).padStart(2, "0")).join("");

const body = LOGIC_DEC22_LEVELS.map((level) => {
  const { cols, rows: height } = MOSAIC_PACE_LEVELS[level];
  const found = new Map<string, string[]>();
  const seen = new Set<string>();
  const dropped: string[] = [];
  const add = (name: string, rows: readonly string[]) => {
    for (const r of [rows, flip(rows)]) {
      const key = pack(r);
      if (seen.has(key)) continue;
      seen.add(key);
      found.set(name, [...(found.get(name) ?? []), key]);
    }
  };
  for (const p of MOSAIC_PICTURES[level]) if (p.rows.length === height) add(p.name, p.rows);
  for (const line of WHOLE[level].trim().split("\n")) {
    const [name = "", art = ""] = line.split(" ");
    const rows = art.split("/");
    if (rows.length !== height) continue;
    if (fair(level, rows)) add(name.replace(/-/g, " "), rows);
    else dropped.push(name);
  }
  for (const subject of level === "easy" ? FIVE : level === "normal" ? EIGHT : NINE) {
    const odd = cols % 2 === 1;
    const [top, middle, foot] = subject.parts;
    const tall = cols === 9 && STACKS.includes(subject.name) ? joined({ name: subject.name, parts: [top!, middle!, middle!, foot!] }, height, odd).filter((p) => p.rows.length === height) : [];
    const all = [...joined(subject, height, odd), ...tall].filter((p) => fair(level, p.rows));
    const step = Math.max(1, all.length / MOST);
    for (let i = 0; i < all.length; i += step) {
      const { name, rows } = all[Math.floor(i)]!;
      if (level === "easy") add(name, rows);
      else for (const own of touched(level, rows, level === "hard" ? TOUCHES + 3 : TOUCHES)) add(name, own);
    }
  }
  const total = [...found.values()].reduce((n, l) => n + l.length, 0);
  console.log(`${level}: ${total} pictures of ${found.size} subjects (${[...found].filter(([, l]) => l.length > 4).map(([n, l]) => `${n} ${l.length}`).join(", ")})${dropped.length ? `; not solvable by deduction: ${dropped.join(", ")}` : ""}`);
  if (show?.[0] === level) for (const [name, list] of found) if (!show[1] || show[1] === name) for (const k of show[1] ? list.slice(0, 12) : [list.at(-1)!]) console.log(`${name}\n${(k.match(/../g) ?? []).map((c) => parseInt(c, 36).toString(2).padStart(cols, "0").replace(/0/g, "·").replace(/1/g, "█")).join("\n")}`);
  return `  ${level}: {\n${[...found].map(([n, l]) => `    ${JSON.stringify(n)}: "${l.join(" ")}",`).join("\n")}\n  },`;
}).join("\n");

const text = `/**\n * Mosaic's wide set of pictures, written by scripts/mosaic-pictures.ts from scripts/mosaic/art.ts; do not edit. By level and\n * subject, each picture two characters a row (the row's bits in base 36). Server only: the names and shapes are the answers.\n */\nimport type { LogicDec22Level } from "./live";\n\nexport const MOSAIC_WIDE: Readonly<Record<LogicDec22Level, Readonly<Record<string, string>>>> = {\n${body}\n};\n`;
if (process.argv.includes("--check")) {
  if (readFileSync(OUT, "utf8") !== text) {
    console.log(`FAIL mosaic-pictures: ${OUT} differs from a rebuild`);
    process.exit(1);
  }
  console.log("mosaic-pictures: the file matches a rebuild");
} else if (!show) {
  writeFileSync(OUT, text);
  console.log(`wrote ${OUT}`);
}
