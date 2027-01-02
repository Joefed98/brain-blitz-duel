/**
 * The arcade difficulty table as markdown (docs/arcade-difficulty-jan2027.md), from the figures scripts/arcade-difficulty.ts
 * saved: every game at every level, the median of its deals for each player, the cells outside what a level should give in
 * bold, the games worst first.
 *
 *   bun scripts/arcade-difficulty-table.ts <figures.json> [--after=<figures.json>]
 */
import { readFileSync } from "node:fs";
import { GAME_DISPLAY_NAMES } from "../src/lib/duel/gameNames";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { median, STRENGTHS, type Strength } from "./arcade-difficulty/lib";
import type { Cell } from "./arcade-difficulty";

/** What each level should give (Joe, 2 Jan 2027: Normal's figures are his; harder levels take most from the weakest). */
export const WANT: Record<Level, Record<Strength, readonly [number, number]>> = {
  easy: { beginner: [80, 130], good: [145, 182], master: [188, 200] },
  normal: { beginner: [60, 100], good: [130, 165], master: [185, 200] },
  hard: { beginner: [30, 85], good: [100, 150], master: [175, 200] },
  expert: { beginner: [10, 65], good: [70, 130], master: [160, 200] },
};
/** A race: an unfinished run pays by distance, so "most of the way" is more than a beginner's 60 to 100 elsewhere. */
export const WANT_RACE: typeof WANT = {
  easy: { beginner: [95, 150], good: [150, 182], master: [185, 200] },
  normal: { beginner: [80, 130], good: [145, 172], master: [185, 200] },
  hard: { beginner: [60, 120], good: [115, 165], master: [175, 200] },
  expert: { beginner: [45, 110], good: [90, 155], master: [165, 200] },
};
export const RACES = new Set(["racing", "orbit", "ricochet", "slipstream", "hover", "vertigo", "downhill", "swerve"]);
/** "Roughly": a median this far outside is still right. */
const SLACK = 4;
/** The clock a race should leave (seconds): a master, a good player. */
const SPARE = { master: [13, 22], good: [-5, 12] } as const;

export interface Row { game: string; level: Level; cells: Record<Strength, { score: number; bad: number; spare?: string }>; notes: string[] }
export function rows(cells: readonly Cell[]): Row[] {
  const out: Row[] = [];
  for (const game of new Set(cells.map((c) => c.game)))
    for (const level of LEVELS) {
      const mine = cells.filter((c) => c.game === game && c.level === level);
      if (!mine.length) continue;
      const race = RACES.has(game);
      const row = { game, level, cells: {}, notes: [] } as unknown as Row;
      for (const s of STRENGTHS) {
        const c = mine.find((x) => x.strength === s)!;
        const score = Math.round(median(c.scores));
        const [lo, hi] = (race ? WANT_RACE : WANT)[level][s];
        let bad = score < lo - SLACK ? lo - score : score > hi + SLACK ? score - hi : 0;
        let spare: string | undefined;
        if (c.spare) {
          const home = c.spare.filter((x): x is number => x !== null);
          const mid = home.length ? median(home) : null;
          spare = home.length ? `${home.length * 2 >= c.spare.length ? `${mid!.toFixed(0)} s` : `${home.length} of ${c.spare.length} home`}` : "not home";
          if (s === "master" && (home.length < c.spare.length * 0.8 || mid! < SPARE.master[0] || mid! > SPARE.master[1])) bad = Math.max(bad, 20);
          if (s === "good" && mid !== null && home.length * 2 >= c.spare.length && mid > SPARE.good[1]) bad = Math.max(bad, 15);
          if (s === "beginner" && home.length * 2 > c.spare.length && level !== "easy") bad = Math.max(bad, 15);
        }
        row.cells[s] = { score, bad, ...(spare ? { spare } : {}) };
      }
      const good = mine.find((x) => x.strength === "good")!;
      const full = good.scores.filter((x) => x >= 200).length;
      if (full > good.scores.length * 0.1) row.notes.push(`a good player is at 200 on ${full} of ${good.scores.length}`);
      if (row.cells.master.score - row.cells.good.score < 20) row.notes.push("good and master too close");
      if (row.cells.good.score - row.cells.beginner.score < 25) row.notes.push("beginner and good too close");
      const before = out.at(-1);
      if (before?.game === game && before.cells.good.score - row.cells.good.score < 5) row.notes.push("no harder than the level before for a good player");
      out.push(row);
    }
  return out;
}
export const badness = (list: readonly Row[]): number => list.reduce((a, r) => a + STRENGTHS.reduce((b, s) => b + r.cells[s].bad, 0) + 12 * r.notes.length, 0) / Math.max(1, list.length);

const cell = (c: Row["cells"][Strength]) => `${c.bad ? `**${c.score}**` : c.score}${c.spare ? ` (${c.spare})` : ""}`;
const name = (g: string) => (GAME_DISPLAY_NAMES as Record<string, string>)[g] ?? g;

if (import.meta.main) {
  const load = (f: string) => rows(JSON.parse(readFileSync(f, "utf8")) as Cell[]);
  const before = load(process.argv[2]!);
  const afterFile = process.argv.find((a) => a.startsWith("--after="))?.slice(8);
  const after = afterFile ? load(afterFile) : null;
  const games = [...new Set(before.map((r) => r.game))].map((g) => ({ g, bad: badness(before.filter((r) => r.game === g)) })).sort((a, b) => b.bad - a.bad);
  if (process.argv.includes("--compact")) {
    console.log("| # | Game | Easy | Normal | Hard | Expert |\n|---|---|---|---|---|---|");
    const list = after ?? before;
    const order = after ? [...new Set(after.map((r) => r.game))].map((g) => ({ g, bad: badness(after.filter((r) => r.game === g)) })).sort((a, b) => b.bad - a.bad) : games;
    order.forEach(({ g }, i) => console.log(`| ${i + 1} | ${name(g)} | ${LEVELS.map((l) => list.find((r) => r.game === g && r.level === l)).map((r) => (r ? STRENGTHS.map((s) => cell(r.cells[s])).join(" / ") : "")).join(" | ")} |`));
    process.exit(0);
  }
  if (after) console.log("| Game | Level | Beginner | Good | Master | Beginner now | Good now | Master now | Still to watch |\n|---|---|---|---|---|---|---|---|---|");
  else console.log("| # | Game | Level | Beginner | Good | Master | What is wrong |\n|---|---|---|---|---|---|---|");
  games.forEach(({ g }, i) => {
    before.filter((r) => r.game === g).forEach((r, k) => {
      const tri = STRENGTHS.map((s) => cell(r.cells[s])).join(" | ");
      if (!after) return console.log(`| ${k ? "" : i + 1} | ${k ? "" : name(g)} | ${r.level} | ${tri} | ${r.notes.join("; ")} |`);
      const now = after.find((x) => x.game === g && x.level === r.level) ?? r;
      console.log(`| ${k ? "" : name(g)} | ${r.level} | ${tri} | ${STRENGTHS.map((s) => cell(now.cells[s])).join(" | ")} | ${now.notes.join("; ")} |`);
    });
  });
}
