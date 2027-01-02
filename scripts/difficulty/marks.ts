/**
 * What is wrong with a level, read from a measurement (measure.ts --json), and the table (2 Jan 2027). A tool, not a check.
 *
 *   bun scripts/difficulty/marks.ts <before.json> [after.json] [--md=file]
 *
 * The standard (Joe, 2 Jan 2027): Easy is for a beginner, Normal and Hard for a good player, Expert for a master. Each level is
 * harder than the one below; the better player clearly scores more; a finish takes roughly the round on its own level.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { GAME_DISPLAY_NAMES } from "../../src/lib/duel/gameNames";
import { puzzleInfo } from "../../src/lib/duel/catalogue";
import { LEVELS, type Level } from "../../src/lib/levels/levels";
import { mean, med, type Cell, type Run } from "./measure";
import { PEOPLE3, type Person } from "./people";

/** Fixed-length rounds: the clock is the run's own length, so a finish says nothing about the clock. */
export const FIXED_LENGTH = new Set(["whack", "clayshoot", "snap", "commonground", "cups", "landing", "fragile", "blowfirst", "truecolours", "onematch", "tightfit", "wordhunt"]);

export const LIMITS = {
  /** A level's own player finishes at least this often: a beginner on Easy, a good player on Normal, a master on Hard and Expert. */
  easyBeginner: 0.8,
  normalGood: 0.8,
  hardGood: [0.3, 0.95] as const,
  expertGood: 0.6,
  master: { easy: 0.95, normal: 0.95, hard: 0.9, expert: 0.75 } as Record<Level, number>,
  /** Mean scores this far apart. */
  gapGoodMaster: 5,
  gapBeginnerGood: 8,
  /** The level's own player takes at least this much of the clock. */
  clockShare: 0.5,
} as const;

export interface Stat { done: number; s: number; score: number; fast: number }
export function stat(runs: readonly Run[], fullByS: number | null): Stat {
  const d = runs.filter((r) => r.done);
  return { done: d.length / Math.max(1, runs.length), s: d.length ? med(d.map((r) => r.s)) : NaN, score: mean(runs.map((r) => r.score)), fast: fullByS === null || !d.length ? NaN : d.filter((r) => r.s <= fullByS).length / runs.length };
}
export interface Mark { game: string; level: Level; what: string; text: string; weight: number }

const pct = (x: number) => `${Math.round(x * 100)}%`;
export function marksOf(c: Cell, below: Cell | undefined): Mark[] {
  const st = Object.fromEntries(PEOPLE3.map((p) => [p, stat(c.runs[p], c.fullByS)])) as Record<Person, Stat>;
  const out: Mark[] = [];
  const add = (what: string, weight: number, text: string) => out.push({ game: c.game, level: c.level, what, text, weight });
  const { beginner: b, good: g, master: m } = st;
  if (c.level === "easy" && b.done < LIMITS.easyBeginner) add("reach", 100 * (LIMITS.easyBeginner - b.done) + 25, `a beginner finishes ${pct(b.done)}`);
  if (c.level === "normal" && g.done < LIMITS.normalGood) add("reach", 100 * (LIMITS.normalGood - g.done) + 20, `a good player finishes ${pct(g.done)}`);
  if (c.level === "hard" && g.done < LIMITS.hardGood[0]) add("reach", 100 * (LIMITS.hardGood[0] - g.done) + 30, `a good player finishes ${pct(g.done)}`);
  if (c.level === "expert" && g.done > LIMITS.expertGood && !FIXED_LENGTH.has(c.game)) add("soft", 40 * (g.done - LIMITS.expertGood) + 5, `a good player finishes ${pct(g.done)}`);
  if (m.done < LIMITS.master[c.level]) add("reach", 100 * (LIMITS.master[c.level] - m.done) + 30, `a master finishes ${pct(m.done)}`);
  const gap = m.score - g.score;
  if (gap < LIMITS.gapGoodMaster) add("same", 8 * (LIMITS.gapGoodMaster - gap), `good ${g.score.toFixed(0)}, master ${m.score.toFixed(0)}`);
  const low = g.score - b.score;
  if (low < LIMITS.gapBeginnerGood) add("same", 4 * (LIMITS.gapBeginnerGood - low), `beginner ${b.score.toFixed(0)}, good ${g.score.toFixed(0)}`);
  if (below) {
    const bg = stat(below.runs.good, null), bm = stat(below.runs.master, null), bb = stat(below.runs.beginner, null);
    // Harder: the three players together lose at least 4 points, or the finish takes a tenth longer, or is rarer.
    const drop = (bg.score - g.score + bm.score - m.score + bb.score - b.score) / 3;
    const slower = Math.max(g.s / bg.s, m.s / bm.s);
    if (drop < 3 && !(slower >= 1.15)) add("step", 20 + 4 * Math.max(0, 3 - drop), `no harder than the level below (${drop >= 0 ? "-" : "+"}${Math.abs(drop).toFixed(0)} points)`);
  }
  if (!FIXED_LENGTH.has(c.game)) {
    const own = c.level === "easy" ? b : c.level === "expert" ? m : g;
    const share = own.s / c.clockS;
    if (own.done >= 0.5 && share < LIMITS.clockShare) add("clock", 60 * (LIMITS.clockShare - share), `its own player takes ${pct(share)} of ${c.clockS} s`);
  }
  if (c.fullByS !== null) {
    if (b.fast >= 0.5) add("par", 15, `even a beginner beats the ${c.fullByS} s par (${pct(b.fast)})`);
    else if (g.fast >= 0.8) add("par", 10, `nearly every good player beats the ${c.fullByS} s par (${pct(g.fast)})`);
    if (m.fast === 0 || (Number.isNaN(m.fast) && m.done > 0)) add("par", 15, `nobody beats the ${c.fullByS} s par`);
  }
  return out;
}

export function allMarks(cells: readonly Cell[]): Mark[] {
  const by = new Map(cells.map((c) => [`${c.game}:${c.level}`, c]));
  return cells.flatMap((c) => {
    const i = LEVELS.indexOf(c.level);
    return marksOf(c, i > 0 ? by.get(`${c.game}:${LEVELS[i - 1]}`) : undefined);
  });
}

const WHAT = { reach: "R", same: "=", step: "L", clock: "C", par: "P", soft: "S" } as Record<string, string>;
function cellText(r: readonly Run[]): string {
  const s = stat(r, null);
  return `${pct(s.done)} · ${Number.isNaN(s.s) ? "–" : `${s.s.toFixed(0)} s`} · **${s.score.toFixed(0)}**`;
}
export function table(cells: readonly Cell[]): string {
  const marks = allMarks(cells);
  const rows = ["| Puzzle | Level | Clock / par | Beginner | Good | Master | Wrong |", "|---|---|---|---|---|---|---|"];
  for (const c of cells) {
    const mine = marks.filter((m) => m.game === c.game && m.level === c.level);
    rows.push(`| ${c.level === "easy" ? GAME_DISPLAY_NAMES[c.game] : ""} | ${c.level} | ${c.clockS} s / ${c.fullByS === null ? "–" : `${+c.fullByS.toFixed(1)} s`} | ${PEOPLE3.map((p) => cellText(c.runs[p])).join(" | ")} | ${mine.map((m) => `${WHAT[m.what]} ${m.text}`).join("; ")} |`);
  }
  return rows.join("\n");
}
export function worst(cells: readonly Cell[]): { game: string; weight: number; marks: Mark[] }[] {
  const by = new Map<string, Mark[]>();
  for (const m of allMarks(cells)) by.set(m.game, [...(by.get(m.game) ?? []), m]);
  return [...by].map(([game, marks]) => ({ game, marks, weight: marks.reduce((a, m) => a + m.weight, 0) })).sort((a, b) => b.weight - a.weight);
}

/** One row a game: each level's clock, then beginner / good / master as finish rate and mean score. */
export function compact(cells: readonly Cell[]): string {
  const rows = ["| Puzzle | Easy | Normal | Hard | Expert |", "|---|---|---|---|---|"];
  for (const game of new Set(cells.map((c) => c.game))) {
    const at = LEVELS.map((l) => cells.find((c) => c.game === game && c.level === l));
    rows.push(`| ${GAME_DISPLAY_NAMES[game]} | ${at.map((c) => (c ? `${c.clockS} s: ${PEOPLE3.map((p) => { const s = stat(c.runs[p], null); return `${Math.round(s.done * 100)}% ${s.score.toFixed(0)}`; }).join(" · ")}` : "–")).join(" | ")} |`);
  }
  return rows.join("\n");
}

if (import.meta.main) {
  const files = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const md = process.argv.find((a) => a.startsWith("--md="))?.slice(5);
  const sets = files.map((f) => (JSON.parse(readFileSync(f, "utf8")) as { cells: Cell[] }).cells);
  const last = sets.at(-1)!;
  if (md) writeFileSync(md, `${table(last)}\n`);
  for (const set of sets) {
    const marks = allMarks(set);
    console.log(`${set.length} cells, ${marks.length} marks on ${new Set(marks.map((m) => `${m.game}${m.level}`)).size} cells: ${Object.entries(WHAT).map(([k]) => `${k} ${marks.filter((m) => m.what === k).length}`).join(", ")}`);
  }
  if (process.argv.includes("--compact")) console.log(compact(last));
  for (const w of worst(last)) console.log(`${String(Math.round(w.weight)).padStart(4)} ${GAME_DISPLAY_NAMES[w.game as Cell["game"]]} (${puzzleInfo(w.game as Cell["game"]).category}): ${w.marks.sort((a, b) => b.weight - a.weight).slice(0, 6).map((m) => `${m.level === "expert" ? "Expert" : m.level === "easy" ? "Easy" : m.level === "hard" ? "Hard" : "Normal"}: ${m.text}`).join("; ")}`);
}
