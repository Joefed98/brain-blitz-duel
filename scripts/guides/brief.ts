/**
 * What a game's guide is written from, on one page: its recorded clips, its score's parts, its own rules and what its own
 * text says. A tool.   bun scripts/guides/brief.ts <type ...>
 */
import { existsSync, readFileSync } from "node:fs";

import { SCORE_ROW } from "../../src/components/moments/scoreRowParts.data";
import { dealtSignature } from "../../src/lib/duel/dealSignature";
import { gameDisplayName } from "../../src/lib/duel/gameNames";
import { INTRO_SHORT, PUZZLE_INSTRUCTIONS } from "../../src/lib/duel/instructions";
import type { PuzzleType } from "../../src/lib/duel/types";
import { fixturePath, type StagedFixture } from "../staged-demos/lib";

for (const type of process.argv.slice(2) as PuzzleType[]) {
  console.log(`\n## ${type} (${gameDisplayName(type)})  ${dealtSignature(type)}`);
  for (const [name, path] of [["demo", fixturePath(type)], ["own", `scripts/fixtures/guides/${type}.json`]] as const) {
    if (!existsSync(path)) continue;
    const { log, notes } = JSON.parse(readFileSync(path, "utf8")) as StagedFixture & { notes?: Record<string, unknown> };
    console.log(`${name}: region ${log.w}x${log.h}${log.crop ? `, crop ${JSON.stringify(log.crop)}` : ""}${log.runs ? `, runs end on ticks ${log.runs.map((r) => r.split("|")[3]).join(", ")}` : ""}`);
    for (const c of log.clips) {
      const down = c.touches.filter((t) => t[0] === 0);
      console.log(`  "${c.caption}" ${c.ms} ms${log.runs ? `, run ${c.run ?? 0} ticks ${c.from}-${(c.from ?? 0) + Math.round((c.ms * 60) / 1000)}` : c.on ? ", goes on from the last" : ""}; presses ${down.map((t) => `${Math.round(t[1])}@${Math.round(t[2] * log.w)},${Math.round(t[3] * log.h)}`).slice(0, 8).join(" ")}${down.length > 8 ? ` and ${down.length - 8} more` : ""}${c.second ? "; a second thumb" : ""}`);
    }
    if (notes) console.log(`  boxes: ${Object.entries(notes).filter(([, v]) => Array.isArray(v)).map(([k, v]) => `${k} ${JSON.stringify(v).slice(0, 40)}`).join("; ")}`);
  }
  console.log(`score row: ${SCORE_ROW[type]?.parts.map((p) => `${p.label} ${p.amount}${(p as { kind?: string }).kind ? ` (${(p as { kind?: string }).kind})` : ""}`).join(" | ")}${SCORE_ROW[type]?.more ? " AND MORE" : ""}`);
  console.log(`short: ${JSON.stringify(INTRO_SHORT[type])}`);
  const rules = PUZZLE_INSTRUCTIONS[type] as unknown as { goal: string; how: { action: string; detail: string }[] } & Record<string, unknown>;
  console.log(`goal: ${rules.goal}\n${rules.how.map((h) => `  - ${h.action} ${h.detail}`).join("\n")}`);
  for (const [k, v] of Object.entries(rules)) if (k !== "goal" && k !== "how") console.log(`${k}: ${typeof v === "string" ? v : JSON.stringify(v)}`);
}
