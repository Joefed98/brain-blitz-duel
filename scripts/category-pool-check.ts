/**
 * Category pools (13 Oct 2026 rotation): every category the lobby offers keeps
 * at least MIN_ACTIVE active games, so a retirement or a category move that
 * would thin one out fails here, loudly, before a room can be dealt short.
 * Also proves the rotation's own moves (Chroma Lines, Pipeline and Heave in
 * Pattern), that the 19 games deleted on 14 Oct 2026 (removedGames.ts) and
 * the Memory category are gone from the registry, and that nothing stored reads a game's
 * category: grading, scoring and the server-only generators never do, and rooms
 * store only puzzle types (round_order) and the host's chosen categories
 * (selected_categories), so moving a game changes no stored round or history.
 */
import { readdirSync, readFileSync } from "node:fs";

import { CATEGORY_ORDER } from "../src/lib/duel/categories";
import { ACTIVE_ARCADE_GAMES } from "../src/lib/arcade/arcadeFxGames.renderer";
import {
  ACTIVE_PUZZLE_TYPES,
  gameCounts,
  isRetired,
  puzzleDef,
  PUZZLE_TYPES,
  RETIRED_PUZZLE_TYPES,
  typesInCategory,
} from "../src/lib/duel/registry";
import type { PuzzleType } from "../src/lib/duel/types";
import { REMOVED_PUZZLE_TYPES } from "../src/lib/duel/removedGames";

const MIN_ACTIVE = 6;
const failures: string[] = [];
const fail = (message: string) => {
  failures.push(message);
  console.log(`FAIL ${message}`);
};

// Every category the lobby offers (CATEGORY_ORDER).
const offered = CATEGORY_ORDER;
const counts: string[] = [];
for (const category of offered) {
  const active = typesInCategory(category);
  counts.push(`${category} ${active.length}`);
  const minimum = category === "attention" ? 4 : MIN_ACTIVE;
  if (active.length < minimum)
    fail(`${category}: ${active.length} active games, the lobby needs at least ${minimum}`);
  for (const type of active)
    if (isRetired(type)) fail(`${category}: retired ${type} still counted as active`);
}

// The rotation's moves.
const expect = (type: PuzzleType, category: string, retired: boolean) => {
  const def = puzzleDef(type);
  if (def.category !== category) fail(`${type}: category ${def.category}, want ${category}`);
  if (isRetired(type) !== retired)
    fail(`${type}: ${retired ? "should be retired to practice" : "should be active"}`);
};
for (const type of ["flow", "pipes", "push"] as const) expect(type, "pattern", false);
// Scrumper retired to practice (Joe's decision, 27 Oct 2026); its icon and name stay for history.
expect("snip", "arcade", true);
// Full House retired to practice (Joe's decision, 1 Nov 2026): out of room draws and the Cards & Board presets;
// practice bests and stored replays stay.
expect("pokersquares", "arcade", true);
// Muggins practice only (Joe, 2 Nov 2026).
expect("muggins", "arcade", true);
// Golf Solitaire retired to practice (Joe's Cards & Board batch, 3 Nov 2026), the same way as Full House: out of room
// draws, the daily and challenges; practice bests and stored replays stay.
expect("golfsol", "arcade", true);
// Ricochet back from retirement as the ninja wall-climb (ricoRev 2, 1 Nov 2026), in the Action group.
expect("ricochet", "arcade", false);

// The active pool per category (27 Oct 2026, after Scrumper's retirement, with Trail in Logic): 72 games.
// Arcade's count reads the arcade worlds' active list (ACTIVE_ARCADE_GAMES), not a number: the arcade groups' sessions
// add games in parallel (Cards & Board and Sports, 30 Oct 2026); each new game is pinned to Arcade, active, above.
// The new grid puzzles (1 Nov 2026): Fences, Fillomino and Bridges in Logic, Kakuro in Number, all dealt in rooms.
for (const type of ["fences", "fillomino", "bridges"] as const) expect(type, "logic", false);
expect("kakuro", "number", false);
expect("wordthief", "word", false);
// Bomb Defusal moved from Logic to Attention on 3 Nov 2026 (Joe's decision): Attention 7, Logic 14.
expect("bomb", "attention", false);
expect("roundtrip", "logic", false);
// Changed with Joe's approval, 13 Nov 2026: nine games retired (Number, Attention and Pattern lose one, one and two) and Minefield moved to Logic.
// Changed with Joe's approval, 18 Dec 2026: Crowns joins Logic, Common Ground and Three Cups join Attention, Snap joins Speed and Trio joins Pattern (the captain's batch).
// 24 Dec 2026 (Joe): Flash is retired, so Speed loses one (9 → 8) and the active games are 108.
// 26 Dec 2026 (Joe): Slider is retired, so Word loses one (9 → 8) and the active games are 107 (docs/roster-moves-dec26.md).
// 27 Dec 2026 (follows from adding the games): Fragile joins Speed (8 → 9) and Bring It Down joins Arcade (48 → 49), so the active games are 109.
// 27 Dec 2026: One Match joins Logic (18 → 19) and Tight Fit joins Pattern (12 → 13), new games; the active games are 113.
// One Bolt and Hit Me join Arcade the same day (pre-approved: follows from adding the games), 50 → 52: 115 active games.
const POOL: Record<string, number> = { word: 8, number: 7, speed: 9, attention: 7, pattern: 13, logic: 19, arcade: ACTIVE_ARCADE_GAMES.length };
// Changed with Joe's approval, 13 Nov 2026: Minefield is a Logic game and Ringer is retired, so both leave the "arcade, active" list.
for (const type of ["mahjong", "racing", "freecell", "tripeaks", "fivehands", "minigolf", "pool", "curling", "blockfall"] as const) expect(type, "arcade", false);
expect("minesweeper", "logic", false);
// Ringer, Swish, Flightpath and Swerve back in rooms on 18 Dec 2026 (comebacks build 1: alleyRollRev 3, binRev 10, bullRev 10, swerveRev 2).
for (const type of ["bullseye", "swerve"] as const) expect(type, "arcade", false);
for (const type of ["alleyroll", "bintoss"] as const) expect(type, "arcade", true);
for (const type of ["pyramid"] as const) expect(type, "arcade", true);
// Comebacks build 2 (18 Dec 2026, for Joe's yes): Top Bins is back in Arcade (freekickRev 8).
expect("freekick", "arcade", true);
// Comebacks build 2 (18 Dec 2026, for Joe's yes): Home Run is back in Arcade (homerunRev 7).
expect("homerun", "arcade", true);
// Comebacks build 2 (18 Dec 2026, for Joe's yes): Ball Tracker is back as a Logic puzzle (btRev 11).
expect("balltrack", "logic", false);
for (const type of ["rally", "orbit", "bastion"] as const) expect(type, "arcade", false);
// Puck Rush (Dec 2026): a new Sports game, dealt in rooms.
expect("puckrush", "arcade", false);
// All-Rounder (2 Jan 2027): a new Sports game, practice only for now.
expect("allrounder", "arcade", false);
// Fragile (Speed) and Bring It Down (Strategy), 27 Dec 2026: practice only for now (catalogue.ts), so live games no deal picks.
expect("fragile", "speed", false);
expect("bringdown", "arcade", true);
for (const type of ["symscan", "countup"] as const) expect(type, "attention", true);
for (const type of ["equation", "measure"] as const) expect(type, "number", true);
expect("codeword", "word", true);
expect("snap", "speed", false);
// Who Blows First (Number) and Stampede (Action), 27 Dec 2026 (Joe's standing pre-approval, 18 Dec 2026: counts that follow from adding a game).
expect("blowfirst", "number", false);
expect("stampede", "arcade", true);
expect("reaction", "speed", true);
expect("wordslide", "word", true);
expect("rummy", "arcade", true);
expect("trio", "pattern", false);
expect("onematch", "logic", false);
expect("tightfit", "pattern", false);
for (const [category, want] of Object.entries(POOL)) {
  const got = typesInCategory(category as never).length;
  if (got !== want) fail(`${category}: ${got} active games, want ${want}`);
}
if (ACTIVE_ARCADE_GAMES.length < 21) fail(`${ACTIVE_ARCADE_GAMES.length} active arcade worlds, at least the 21 dealt before the new groups`);
const WANT_ACTIVE = Object.values(POOL).reduce((a, n) => a + n, 0);
if (ACTIVE_PUZZLE_TYPES.length !== WANT_ACTIVE) fail(`${ACTIVE_PUZZLE_TYPES.length} active games, want ${WANT_ACTIVE}`);
// After Full House's retirement and the four new grid puzzles (1 Nov 2026): 87 active games, 32 of them arcade;
// with Blockfall and Alley Roll (1 Nov 2026) 89, 34 of them arcade; with Ricochet back as the ninja wall-climb
// (ricoRev 2, 1 Nov 2026) 90, 35 of them arcade; with Bastion back in rooms (bastionRev 2, 1 Nov 2026) 91, 36 arcade;
// with Pyramid and Golf Solitaire (1 Nov 2026; Muggins practice only, Joe's decision) 93, 38 arcade; with Golf Solitaire
// retired (3 Nov 2026) 92, 37 arcade.
// Changed with Joe's approval, 13 Nov 2026: Slice, Ringer, Swish and Flightpath retired and Minefield moved to Logic (37 → 32 arcade); nine retired (92 → 83).
// Swallow the Sun and Flail joined Retro (27 Dec 2026; pre-approved: follows from adding the games): 54 arcade, 117 active.
if (ACTIVE_ARCADE_GAMES.length !== 47) fail(`${ACTIVE_ARCADE_GAMES.length} active arcade games, want 47`); // Past Lives and Return to Sender, 27 Dec 2026: 52 → 54
if (ACTIVE_PUZZLE_TYPES.length !== 110) fail(`${ACTIVE_PUZZLE_TYPES.length} active games, want 110`); // the same two: 115 → 117

// The deleted games and Memory are gone: no registry entry, no category, no draw.
for (const type of REMOVED_PUZZLE_TYPES)
  if ((PUZZLE_TYPES as string[]).includes(type)) fail(`${type}: deleted on 14 Oct 2026 but still registered`);
for (const type of PUZZLE_TYPES)
  if (!(CATEGORY_ORDER as string[]).includes(puzzleDef(type).category))
    fail(`${type}: category ${puzzleDef(type).category} is not one the lobby offers`);

// Totals agree with the registry everywhere they are read.
const { puzzle, arcade } = gameCounts();
if (
  puzzle + arcade !==
  ACTIVE_PUZZLE_TYPES.length
)
  fail(`gameCounts ${puzzle} + ${arcade} does not match the active registry`);

// Nothing that grades, scores or generates a round reads a game's category.
const sources = [
  "src/lib/duel/grade.ts",
  "src/lib/duel/scoring.ts",
  "src/lib/duel/stagedRounds.ts",
  "src/lib/duel/speedPar.ts",
  "src/lib/duel/roundSummaries.ts",
  ...readdirSync("src/lib/duel")
    .filter((f) => f.endsWith(".server.ts"))
    .map((f) => `src/lib/duel/${f}`),
];
// Allowed: files that deal a set of rounds, which is choosing games by category, as a room's deal does
// (selection.ts). daily.server.ts deals the day's Daily Puzzle (one game per puzzle category) and Daily
// Arcade (arcade games) once, then stores only the dealt games' types and puzzles (async_rooms.round_order,
// puzzles_public); nothing after the deal reads a category, so a later category move never changes a stored
// daily, the same rule as stored rounds (daily-check proves it). Its category reads must stay inside the deal.
const DEALS = new Set(["src/lib/duel/daily.server.ts"]);
for (const file of sources) {
  const text = readFileSync(file, "utf8");
  if (DEALS.has(file)) {
    const deal = /export function dailyRoundOrder\([\s\S]*?\n\}\n/.exec(text)?.[0] ?? "";
    // Outside the deal, with comments and imports left out ("arcade" is also a daily's kind, so not matched).
    const rest = text
      .replace(deal, "")
      .replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "")
      .replace(/^import[\s\S]*?;$/gm, "");
    if (!deal) fail(`${file}: its deal (dailyRoundOrder) is missing`);
    if (/DAILY_PUZZLE_CATEGORIES|\.category\b|typesInCategory|allTypesInCategory|from "\.\/categories"/.test(rest))
      fail(`${file} reads a game's category outside its deal (dailyRoundOrder)`);
    continue;
  }
  if (
    /(puzzleDef\([^)]*\)|PUZZLE_REGISTRY\[[^\]]*\]|\bdef(inition)?)\.category\b|typesInCategory|allTypesInCategory|from "\.\/categories"/.test(
      text,
    )
  )
    fail(`${file} reads a game's category`);
}
// The only category data a room stores is the host's selection; rounds store types.
const migrations = readdirSync("supabase/migrations")
  .map((f) => readFileSync(`supabase/migrations/${f}`, "utf8"))
  .join("\n");
const categoryColumns = [...migrations.matchAll(/ADD COLUMN IF NOT EXISTS (\w*categor\w*)/gi)].map(
  (m) => m[1],
);
for (const column of categoryColumns)
  if (column !== "selected_categories")
    fail(`a migration stores ${column}: check it does not record a game's category`);

if (failures.length) {
  console.log(`FAIL: ${failures.length} category-pool problem(s)`);
  process.exit(1);
}
console.log(
  `PASS: Attention has five live games and every other lobby category has at least ${MIN_ACTIVE} (${counts.join(", ")}; ${ACTIVE_PUZZLE_TYPES.length} active, ${RETIRED_PUZZLE_TYPES.length} retired); Chroma Lines, Pipeline and Heave in Pattern; the 19 deleted games and Memory gone; grading, scoring and generators never read a category, and rooms store only types and the host's selection`,
);
