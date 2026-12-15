/**
 * Game screenshot audit, Dec 2026 (report only): the puzzle sections of docs/game-audit-dec-2026/report.md, from
 * <in>/puzzle-report.json: the ranked list of the ten worst space problems and the table of every frame.
 *
 *   bun scripts/audit-dec-2026/report.ts [--in=.shots/game-audit-dec-2026] [--out=.shots/game-audit-dec-2026/puzzle-sections.md]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { levelsOf } from "../../src/lib/levels/gameLevels";
import { allFlags, FLAG_RULES, gridCell, splitCut, type PuzzleRow } from "./flags";
import { PUZZLE_GAMES } from "./puzzle-capture";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const IN = opt("in") ?? ".shots/game-audit-dec-2026";
const OUT = opt("out") ?? join(IN, "puzzle-sections.md");
const rows = JSON.parse(readFileSync(join(IN, "puzzle-report.json"), "utf8")) as Record<string, PuzzleRow>;
const flags = allFlags(rows);

/** How bad a frame is: each broken rule adds its overshoot as a share of its limit; a scroll or a cut adds 1. */
function severity(key: string): number {
  const r = rows[key]!;
  if (!r.ok) return 0;
  const f = r.figures;
  let s = 0;
  if (f.boardHShare != null && f.boardHShare < FLAG_RULES.boardHeightMin) s += (FLAG_RULES.boardHeightMin - f.boardHShare) / FLAG_RULES.boardHeightMin;
  const cellNow = gridCell(key.split("|")[0]!, f);
  if (cellNow != null && cellNow < FLAG_RULES.cellMin) s += (FLAG_RULES.cellMin - cellNow) / FLAG_RULES.cellMin;
  for (const e of [f.emptyAbove, f.emptyBelow]) if (e != null && e > FLAG_RULES.emptyMax) s += (e - FLAG_RULES.emptyMax) / FLAG_RULES.emptyMax;
  s += f.scrolls.length ? 1 : 0;
  s += splitCut(f.cut).real.length ? 1 : 0;
  const [game, level, size] = key.split("|") as [string, string, string];
  const base = rows[`${game}|normal|${size}`];
  const was = base?.ok ? gridCell(game, base.figures) : null;
  if (level !== "normal" && was && cellNow) s += Math.max(0, 1 - cellNow / was - FLAG_RULES.cellDropMax);
  return s;
}

const fmt = (n: number | null | undefined, unit = "") => (n == null ? "–" : `${n}${unit}`);
const out: string[] = [];

// --- Ranked list: the worst frame of each game, ten games.
const worst = new Map<string, { key: string; s: number }>();
for (const key of Object.keys(rows)) {
  const game = key.split("|")[0]!;
  const s = severity(key);
  if (s > (worst.get(game)?.s ?? 0)) worst.set(game, { key, s });
}
const ranked = [...worst.values()].sort((a, b) => b.s - a.s).slice(0, 10);
out.push("### Ten worst puzzle space problems (one line a game: its worst frame)", "");
out.push("| # | Game | Level · size | Board (share of screen) | Smallest cell | Empty above / below | What is wrong |", "|---|---|---|---|---|---|---|");
ranked.forEach(({ key }, i) => {
  const r = rows[key]!;
  if (!r.ok) return;
  const f = r.figures;
  const [game] = key.split("|") as [string];
  const others = Object.keys(rows).filter((k) => k.startsWith(`${game}|`) && k !== key && flags[k]?.length).length;
  out.push(
    `| ${i + 1} | ${r.name} | ${r.level} · ${r.size} | ${f.board ? `${f.board.w}×${f.board.h}` : "–"} (${fmt(f.boardWShare == null ? null : Math.round(f.boardWShare * 100), "%")} w, ${fmt(f.boardHShare == null ? null : Math.round(f.boardHShare * 100), "%")} h) | ${fmt(gridCell(key.split("|")[0]!, f) == null ? null : Math.round(f.cell!), " px")} | ${fmt(f.emptyAbove, " px")} / ${fmt(f.emptyBelow, " px")} | ${flags[key]!.join("; ")}${others ? ` (+${others} other frames of this game flagged)` : ""} |`,
  );
});
out.push("");

// --- Counts.
const flagged = Object.entries(flags).filter(([, f]) => f.length);
out.push(`Flagged frames: ${flagged.length} of ${Object.keys(rows).length}. By rule:`, "");
const byRule = (test: (f: string) => boolean) => flagged.filter(([, f]) => f.some(test)).length;
out.push(
  `- board under ${Math.round(FLAG_RULES.boardHeightMin * 100)} % of the screen's height: ${byRule((f) => /% of height/.test(f))}`,
  `- smallest cell under ${FLAG_RULES.cellMin} px: ${byRule((f) => /^cell \d+px/.test(f))}`,
  `- cell size down more than ${Math.round(FLAG_RULES.cellDropMax * 100)} % from Normal: ${byRule((f) => /smaller than Normal/.test(f))}`,
  `- more than ${FLAG_RULES.emptyMax} px empty above or below the board: ${byRule((f) => /empty (above|below)/.test(f))}`,
  `- scrolls: ${byRule((f) => /^scrolls/.test(f))}; something drawn past the screen's edge: ${byRule((f) => /^cut/.test(f))}; goal text overflowing its box (not visibly clipped; not counted as cut off): ${byRule((f) => /goal text/.test(f))}`,
  `- capture failed or level not confirmed: ${byRule((f) => /capture failed|level not confirmed/.test(f))}`,
  "",
);

// --- Table of every frame, game by game.
out.push("### Every puzzle frame", "");
out.push(
  "Board = the board's box (src/lib/boardBox.ts); shares are of the screen's width and height. Cell = the smallest cell of the largest group of six or more same-sized squarish elements in the arena (– where the board has none, e.g. a canvas). Empty = vertical screen space above / below the board that no visible content covers; Near = the gap to the nearest content. Flags: see the rules above.",
  "",
  "| Category | Game | Level | Size | Board w×h | Width share | Height share | Cell px (count) | Empty above / below | Near above / below | Scroll | Cut | Flags |",
  "|---|---|---|---|---|---|---|---|---|---|---|---|---|",
);
for (const game of PUZZLE_GAMES) {
  for (const level of levelsOf(game)) {
    for (const size of ["390x844", "375x667"]) {
      const key = `${game}|${level}|${size}`;
      const r = rows[key];
      if (!r) {
        out.push(`| – | ${game} | ${level} | ${size} | not captured | | | | | | | | |`);
        continue;
      }
      if (!r.ok) {
        out.push(`| ${r.category} | ${r.name} | ${level} | ${size} | ERROR ${r.error.slice(0, 60)} | | | | | | | | capture failed |`);
        continue;
      }
      const f = r.figures;
      out.push(
        `| ${r.category} | ${r.name} | ${level} | ${size} | ${f.board ? `${f.board.w}×${f.board.h}` : "–"} | ${fmt(f.boardWShare == null ? null : Math.round(f.boardWShare * 100), "%")} | ${fmt(f.boardHShare == null ? null : Math.round(f.boardHShare * 100), "%")} | ${gridCell(key.split("|")[0]!, f) == null ? (f.cell == null ? `– (${f.cellKind})` : "– (not a grid)") : `${Math.round(f.cell!)} (${f.cellN})`} | ${fmt(f.emptyAbove)} / ${fmt(f.emptyBelow)} | ${fmt(f.nearAbove)} / ${fmt(f.nearBelow)} | ${f.scrolls.length ? f.scrolls[0] : ""} | ${splitCut(f.cut).real[0] ?? ""} | ${flags[key]!.join("; ")} |`,
      );
    }
  }
}
out.push("");
writeFileSync(OUT, out.join("\n"));
console.log(`wrote ${OUT}: ${Object.keys(rows).length} frames, ${flagged.length} flagged`);
