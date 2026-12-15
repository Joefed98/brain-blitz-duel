/**
 * Games audit, Dec 2026 (report only; not a check): for each live game and level, the words a player reads about the
 * level beside what the deal really holds.
 *   - the game page's "N seconds" (gameSeconds) and its lever words (leverWords);
 *   - the level's one line on the intro / page (levelAbout, speedLevelLine, levelNote, the card games' level text);
 *   - the "?" help's "Levels:" line (PUZZLE_INSTRUCTIONS, help-only);
 *   - the real deals' clocks (puzzleTimeLimitMs of 4 seeded deals at that level, level-tune.ts's dealAt), less the arcade
 *     clock's 3 s of slack, as the page counts it.
 * Prints JSON: one row per game and level, and every "N seconds" said for a level that no deal at that level has.
 *   bun scripts/audit-dec-2026/games-level-texts.ts [--out=<json>] [games…]
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { writeFileSync } from "node:fs";

import { PUZZLE_CATALOGUE, PUZZLE_TYPES, RETIRED_TYPES, usesArcadeClock } from "../../src/lib/duel/catalogue";
import { puzzleTimeLimitMs } from "../../src/lib/duel/registry";
import { PUZZLE_INSTRUCTIONS } from "../../src/lib/duel/instructions";
import type { PuzzleType } from "../../src/lib/duel/types";
import { levelsOf } from "../../src/lib/levels/gameLevels";
import { levelAbout } from "../../src/lib/levels/levelAbout";
import { levelNote } from "../../src/lib/levels/levelNotes";
import { speedLevelLine } from "../../src/lib/levels/speedLevels";
import { CARD_LEVEL_TEXT } from "../../src/lib/levels/cardLevelText.data";
import { leverWords } from "../../src/lib/levels/leverPicture";
import { puzzleLevel, type Level } from "../../src/lib/levels/levels";
import { gameSeconds } from "../../src/components/games/gameMeta";
import { dealAt } from "../level-tune";

const args = process.argv.slice(2);
const out = args.find((a) => a.startsWith("--out="))?.slice(6);
const named = args.filter((a) => !a.startsWith("--")) as PuzzleType[];
const games = named.length ? named : PUZZLE_TYPES.filter((t) => !RETIRED_TYPES.has(t));
const NAME: Record<string, string> = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };

/** The part of a "Levels:" line about one level: from its name to the next level's name. */
function partFor(line: string, level: Level): string {
  const names = ["Easy", "Normal", "Hard", "Expert"];
  const at = line.search(new RegExp(`\\b${NAME[level]}\\b`));
  if (at < 0) return "";
  const rest = line.slice(at + NAME[level]!.length);
  const next = rest.search(new RegExp(`\\b(${names.filter((n) => n !== NAME[level]).join("|")})\\b`));
  return (NAME[level] + (next < 0 ? rest : rest.slice(0, next))).trim();
}

const secondsIn = (text: string): number[] =>
  [...text.matchAll(/(\d+(?:\.\d+)?)\s*(?:s\b|seconds?\b|-second)/g)].map((m) => Number(m[1]));

const rows: any[] = [];
for (const type of games) {
  const help = (PUZZLE_INSTRUCTIONS[type]?.how ?? []).filter((l: any) => /^Levels?:?$/i.test(l.action ?? "") || /^Levels?:/.test(l.detail ?? ""));
  const helpLine = help.map((l: any) => l.detail).join(" ");
  for (const level of levelsOf(type)) {
    const clocks = new Set<number>();
    const dealt = new Set<string>();
    let error = "";
    for (let n = 0; n < 4; n++) {
      try {
        const p = dealAt(type, level, n);
        dealt.add(puzzleLevel(p));
        clocks.add(Math.round((puzzleTimeLimitMs(p) - (usesArcadeClock(type) ? 3000 : 0)) / 1000));
      } catch (e) {
        error = String((e as Error).message).slice(0, 160);
      }
    }
    const cards = level !== "normal" ? (CARD_LEVEL_TEXT as any)[type]?.[level]?.how?.join(" ") ?? "" : "";
    const line = levelAbout(type, level) || speedLevelLine(type, level) || "";
    const note = levelNote(type, level) ?? "";
    const helpPart = level === "normal" ? "" : partFor(helpLine, level);
    const page = gameSeconds(type, level);
    const said: { where: string; seconds: number }[] = [
      { where: "game page", seconds: page },
      ...secondsIn(line).map((s) => ({ where: "level line (intro and page)", seconds: s })),
      ...secondsIn(note).map((s) => ({ where: "level note (intro HOW)", seconds: s })),
      ...secondsIn(cards).map((s) => ({ where: "card level text (intro HOW)", seconds: s })),
      ...secondsIn(helpPart).map((s) => ({ where: "help Levels line", seconds: s })),
    ];
    const wrong = said.filter((s) => clocks.size && !clocks.has(s.seconds) && !clocks.has(s.seconds + 3) && s.seconds > 9);
    rows.push({
      type, name: PUZZLE_CATALOGUE[type].name, level, dealtLevels: [...dealt], clocks: [...clocks], pageSeconds: page,
      lever: leverWords(type, level), line, note, cards, help: helpPart, wrong, error,
    });
    if (wrong.length || error || (dealt.size && !dealt.has(level)))
      console.log(`${type} ${level}: clocks ${[...clocks].join("/")} dealt ${[...dealt].join("/")} ${wrong.map((w) => `${w.where} says ${w.seconds}`).join("; ")} ${error}`);
  }
}
if (out) writeFileSync(out, JSON.stringify(rows, null, 1));
console.log(`rows ${rows.length}`);
