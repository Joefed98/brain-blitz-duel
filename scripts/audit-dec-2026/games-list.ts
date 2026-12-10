// Games audit, Dec 2026 (report only): the live games, names, categories and levels, read from main.
// bun scripts/audit-dec-2026/games-list.ts [--json=<path>]
import { PUZZLE_CATALOGUE, PUZZLE_TYPES, RETIRED_TYPES } from "@/lib/duel/catalogue";
import { GAME_LEVELS } from "@/lib/levels/gameLevels";
import { arcadeGroupOf } from "@/lib/duel/arcadeGroups";
import { writeFileSync } from "node:fs";

const live = PUZZLE_TYPES.filter((t) => !RETIRED_TYPES.has(t));
const rows = live.map((t) => {
  const c = PUZZLE_CATALOGUE[t];
  const lv = GAME_LEVELS[t];
  const levels = ["normal", ...(lv ? (["easy", "hard", "expert"] as const).filter((l) => lv.levels[l]) : [])];
  return { type: t, name: c.name, category: c.category, group: c.category === "arcade" ? (arcadeGroupOf(t) ?? null) : null, timeLimitMs: c.timeLimitMs, levels };
});
const json = process.argv.find((a) => a.startsWith("--json="))?.slice(7);
if (json) writeFileSync(json, JSON.stringify(rows, null, 1));
for (const r of rows) console.log([r.type, r.name, r.category, r.group ?? "", r.timeLimitMs, r.levels.join("/")].join("\t"));
console.error(`live ${rows.length}`);
