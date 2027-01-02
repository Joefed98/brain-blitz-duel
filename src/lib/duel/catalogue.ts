/**
 * The light game catalogue (speed fix 1, Nov 2026; docs/audit-nov-2026/performance.md finding 1): every
 * game's id, name, category, clock, reveal length, theme and desktop mode, and the timing and category
 * helpers built on them, with none of the games' code. Menus, lists, room settings, the tie-break and the
 * offline packs read this; a game's Stage, Reveal and IntroExample come from `gameLoader.ts`, which
 * downloads only that game's chunk. The data is generated from the full registry
 * (`bun scripts/game-catalogue.ts`; game-catalogue-check proves they agree), and `registry.ts`
 * re-exports every helper here, so the server and the checks read the same values.
 *
 * Never import `registry.ts` from code the phone loads: it pulls in every game.
 */
import { LEVEL_PACE } from "./levelPace.data";
import { CATALOGUE_DATA } from "./catalogue.data";
import { DESKTOP_MODES, type DesktopModeInfo } from "./desktopModes";
import { RANKED_ROSTER } from "./rankedRoster";
import { REMOVED_GAMES, removedGameName } from "./removedGames";
import { CURLING8_TIME_MS, DOWNHILL5_TIME_MS, FIVEHANDS_TIME_MS, FLIP_TIME_MS, HOMERUN10_TIME_MS, INKBRIDGE_ANCHORS_TIME_MS, MAHJONG_TWO_TIME_MS, REVEAL_MS, ROUND_MS, SWERVE_TIME_MS, VERTIGO4_TIME_MS, type PuzzleCategory, type PuzzleData, type PuzzleType, type StoredPuzzleType } from "./types";
// A plain path: the build reads this file too (offline/swPlugin.ts), where "@/" means nothing.
import { gameTheme, type GameTheme } from "../fx/theme";
import { partyGame } from "../party/catalogue";

/** One game's line as generated from its definition (catalogue.data.ts). */
export interface CatalogueEntry {
  name: string;
  category: PuzzleCategory;
  timeLimitMs: number;
  revealMs?: number;
  arcadeRun?: boolean;
  showTimer?: boolean;
  revealHeading?: string;
  /** The intro's GOAL line (instructions.ts), read by the play header without the whole help copy. */
  goal?: string;
}

/** What the app knows about a game without loading it. */
export interface GameInfo extends CatalogueEntry {
  key: PuzzleType;
  revealMs: number;
  retired: boolean;
  theme: GameTheme;
  /** How the game is presented on a wide screen (desktopModes.ts; presentation only). */
  desktop: DesktopModeInfo;
}

const LONG_REVEAL_TYPES = new Set<PuzzleType>([
  "target",
  "wordsmith",
  "wordhunt",
  "stroop",
  "spotdiff",
  "tilegrid",
]);

/** Always in the room draw. */
export const CORE_CATEGORIES: PuzzleCategory[] = ["logic", "pattern", "speed", "attention", "word"];

/** Only drawn when the host switches them on in the lobby. */
export const OPT_IN_CATEGORIES: PuzzleCategory[] = ["number"];

/** The arcade pool: one round at most, and only when the host toggle is on. */
export const ARCADE_CATEGORY: PuzzleCategory = "arcade";

/**
 * Retired games (Joe's rule, 13 Nov 2026): out of the app entirely. A retired game is never dealt, shown, played or
 * counted anywhere a player could choose, play or earn from it: Practice (no Retired section), rooms, the Daily and its
 * Plus archive, rated play and recorded runs, tournaments, weekly and Practice challenges, offline packs, the shop,
 * Customise, star totals, gems, badges and every count (`isPlayable`). Nothing is deleted: the code, stars, bests,
 * owned items, challenge completions and stored rounds stay, and history (results, match history, replays) still names
 * it, display only. This set is the one switch: removing a game from it restores everything.
 */
export const RETIRED_TYPES = new Set<PuzzleType>([
  "rooftop",
  // Swerve came back to rooms on 18 Dec 2026 (swerveRev 2, the rock field); its unstamped five-lane rounds replay as before.
  "dual",
  "steady",
  "hotfloor",
  "dig",
  // Bastion came back to rooms on 1 Nov 2026 as the tank-defence shooter (bastionRev 2); its unstamped rounds replay as before.
  // Tuning C (Oct 2026): practice only.
  "junction",
  // Scoring report batch 2 (20 Oct 2026): practice only, on its current stamps (wordfallRev 3).
  "wordfall",
  // Joe's decision (27 Oct 2026): Scrumper is practice only; stored rounds replay and grade as before.
  "snip",
  // Joe's decision (1 Nov 2026): Full House is practice only; stored rounds replay and grade as before.
  "pokersquares",
  // Joe's decision (2 Nov 2026): Muggins is practice only at launch (its medians don't rise with skill); stored rounds
  // replay and grade as before.
  "muggins",
  // Joe's decision (3 Nov 2026, the Cards & Board batch): Golf Solitaire is practice only; its practice bests and
  // stored rounds replay and grade as before.
  "golfsol",
  // Joe's decision (13 Nov 2026): nine more, out of the app with the rest.
  "stroop",
  "tiles",
  // Turntable came back on 18 Dec 2026 (comebacks build 2) as the gear train (ringsRev 5); its rounds on ringsRev ≤ 4
  // replay and grade as before.
  "lightsout",
  "stopwatch",
  "slice",
  // Ringer came back to rooms on 18 Dec 2026 (alleyRollRev 3, the comeback); revs 1 and 2 replay as before.
  // Swish came back the same day (binRev 10, the comeback); binRev 1 to 9 replay as before.
  // Flightpath came back the same day (bullRev 10, archery); bullRev 1 to 9 replay as before.
  // Consolidated redesign. Keep engines, assets and stored runs available for replay.
  "symscan",
  "countup",
  "equation",
  "measure",
  "codeword",
  // Home Run came back on 18 Dec 2026 (comebacks build 2) on homerunRev 7; its rounds on homerunRev ≤ 6 replay and
  // score as before.
  // Top Bins came back on 18 Dec 2026 (comebacks build 2) on freekickRev 8; its rounds on freekickRev ≤ 7 replay and
  // score as before.
  // Ball Tracker came back on 18 Dec 2026 (comebacks build 2) as a Logic puzzle (btRev 11); its arcade rounds (btRev
  // ≤ 10) replay and grade as before.
  "pyramid",
  // Joe's decision (22 Dec 2026, docs/gameplay/games/reaction.md; made 24 Dec): Flash is out of all new play now Hundred Metres
  // and True Colours are in. Its stored rounds replay and grade as before.
  "reaction",
  // Joe's decision (26 Dec 2026, docs/roster-moves-dec26.md): Slider. Its stored rounds replay and grade as before.
  "wordslide",
  // Joe's decision (31 Dec 2026, docs/roster-moves-dec26.md section 8): Rummy Rush and nine arcade games, one retirement. Their code,
  // art, sounds and docs stay for any that returns after a rework; their stored rounds replay and grade as before.
  "rummy",
  "touchdown",
  "swallow",
  "bintoss",
  "freekick",
  "homerun",
  "alleyroll",
  "stampede",
  "bringdown",
  "reactor",
]);

/**
 * Practice only (Joe, 26 Dec 2026, and Fragile and Bring It Down for now, 27 Dec; docs/roster-moves-dec26.md): playable in Practice, where its stars, bests, challenges and
 * packs count as any game's, but never dealt in new rooms, Ranked, the Daily, tournaments or multi-game friend challenges.
 * Deals read it through `dealtTypesInCategory`. A game here is never in RETIRED_TYPES, and its stored rounds are untouched. (Older
 * comments in RETIRED_TYPES that say "practice only" mean retired.) Tight Fit starts here (Joe, 27 Dec 2026); One Match did
 * too, and is dealt everywhere since 1 Jan 2027, and so are Hit Me, Past Lives, Return to Sender and Flail since 2 Jan (ROOM_GAMES_JAN2).
 * All-Rounder starts here (2 Jan 2027, until Joe has played it).
 */
export const PRACTICE_ONLY_TYPES = new Set<PuzzleType>(["tower", "truecolours", "blowfirst", "fragile", "tightfit", "onebolt", "allrounder"]);

/**
 * Off Practice only on 2 Jan 2027 (Joe; docs/roster-moves-dec26.md section 11): dealt as any live game in its category. A room
 * saved before that deals without them, as it did (dealEra.ts `roomPreJan2Games`, roomSettings.ts `GAMES_TOKEN`). Not on
 * Ranked's roster (rankedRoster.ts).
 */
export const ROOM_GAMES_JAN2: ReadonlySet<PuzzleType> = new Set<PuzzleType>(["hitme", "pastlives", "sender", "flail"]);

/** Kept out of Ranked whatever the roster says (Joe, 26 Dec 2026). A game not on the roster (rankedRoster.ts) needs no line here. */
export const RANKED_OUT_TYPES = new Set<PuzzleType>([]);

/**
 * Retired on 31 Dec 2026 (Joe): what was dealt before that day plays on. A friend challenge holding one of these stays open to
 * the end of its week (asyncRoom.server.ts retiredClosed), and a ranked match already dealt with one is still rated
 * (rated/match.ts). Nothing new is dealt with them, so this only ever reaches what was open when they left.
 */
export const PLAY_ON_TYPES: ReadonlySet<PuzzleType> = new Set<PuzzleType>([
  "rummy", "touchdown", "swallow", "bintoss", "freekick", "homerun", "alleyroll", "stampede", "bringdown", "reactor",
]);

/**
 * The Daily archive keeps every past day until it ages out of its 30 days, a replay already started included (Joe, 1 Jan 2027).
 * These are the retired games a day inside those 30 days can hold: the ten above, Flash and Slider. Every older retirement's days
 * have aged out. A game retired later joins this list with its retirement.
 */
export const ARCHIVE_OPEN_TYPES: ReadonlySet<PuzzleType> = new Set<PuzzleType>([...PLAY_ON_TYPES, "reaction", "wordslide"]);
const ROSTER: ReadonlySet<PuzzleType> = new Set(RANKED_ROSTER);

/** Slack added to every arcade phase beyond its run; never shown to players. */
export const ARCADE_PHASE_SLACK_MS = 3000;

/** A game's reveal length, as the registry resolves it. */
export function resolvedRevealMs(type: PuzzleType, own: number | undefined): number {
  return own ?? (LONG_REVEAL_TYPES.has(type) ? 8_000 : REVEAL_MS);
}

export const PUZZLE_CATALOGUE = Object.fromEntries<GameInfo>(
  Object.entries(CATALOGUE_DATA).map(([type, entry]) => [
    type,
    {
      ...entry,
      key: type as PuzzleType,
      revealMs: resolvedRevealMs(type as PuzzleType, entry.revealMs),
      retired: RETIRED_TYPES.has(type as PuzzleType),
      theme: gameTheme(type as PuzzleType, entry.category),
      desktop: DESKTOP_MODES[type as PuzzleType],
    },
  ]),
) as Record<PuzzleType, GameInfo>;

export const PUZZLE_TYPES = Object.keys(PUZZLE_CATALOGUE) as PuzzleType[];

const REMOVED_INFO = new Map<string, GameInfo>();

/** The catalogue line a deleted game's id (removedGames.ts) reads as: its name, its clock, nothing to play. */
function removedInfo(type: string): GameInfo {
  let info = REMOVED_INFO.get(type);
  // A TV party game (party/catalogue.ts) is never in the catalogue either: it is played only in a room, round a TV.
  const party = info ? null : partyGame(type);
  if (party) {
    info = {
      key: type as PuzzleType,
      name: party.name,
      category: "arcade",
      timeLimitMs: party.seconds * 1000,
      showTimer: false,
      retired: true,
      revealMs: REVEAL_MS,
      goal: party.line,
      theme: gameTheme(undefined, "arcade"),
      desktop: { mode: "wide", why: "a TV party game: each phone is a controller" },
    };
    REMOVED_INFO.set(type, info);
  }
  if (!info) {
    const known = (REMOVED_GAMES as Record<string, { name: string; accent: PuzzleCategory; timeLimitMs: number } | undefined>)[type];
    const category = known?.accent ?? "pattern";
    info = {
      key: type as PuzzleType,
      name: known?.name ?? type,
      category,
      timeLimitMs: known?.timeLimitMs ?? ROUND_MS,
      showTimer: false,
      retired: true,
      revealMs: REVEAL_MS,
      theme: gameTheme(undefined, category),
      desktop: { mode: "wide", why: "deleted game: name and stored score only" },
    };
    REMOVED_INFO.set(type, info);
  }
  return info;
}

/**
 * A type's catalogue line. A deleted game's id, still held by stored rounds, gets a
 * read-only stand-in with its name and clock.
 */
export function puzzleInfo(type: StoredPuzzleType): GameInfo {
  return PUZZLE_CATALOGUE[type as PuzzleType] ?? removedInfo(type);
}

/**
 * The registry's names for the catalogue, so app code reads as it did before the split (and the checks that read
 * it as text still find it): `puzzleDef(type)` / `PUZZLE_REGISTRY[type]` here give the catalogue line, never a game's
 * code; the full registry (server only) has the same names with the whole definition.
 */
export const puzzleDef = puzzleInfo;
export const PUZZLE_REGISTRY = PUZZLE_CATALOGUE;

/** A game's GOAL line as the intro shows it ("" for a deleted game). */
export function puzzleGoal(type: StoredPuzzleType): string {
  return PUZZLE_CATALOGUE[type as PuzzleType]?.goal ?? partyGame(type)?.line ?? "";
}

/** A live type's name, or the name a deleted game had (stored history rows still carry its id). */
export function puzzleName(type: StoredPuzzleType): string {
  return PUZZLE_CATALOGUE[type as PuzzleType]?.name ?? partyGame(type)?.name ?? removedGameName(type) ?? type;
}

/** True for a type the app can still play, reveal and replay; false for deleted ids in stored rounds. */
export function isLiveType(type: unknown): type is PuzzleType {
  return typeof type === "string" && Object.prototype.hasOwnProperty.call(PUZZLE_CATALOGUE, type);
}

/** True for a retired game: out of the app, Practice included (practice only games are PRACTICE_ONLY_TYPES). */
export function isRetired(type: PuzzleType): boolean {
  // Read from the set itself (the one switch), so nothing can disagree with it.
  return RETIRED_TYPES.has(type);
}

/**
 * True for a game a player can choose, play or earn from: a live id that isn't retired. Every surface that offers,
 * deals, grades for progress or counts a game asks this (RETIRED_TYPES is its one switch).
 */
export function isPlayable(type: unknown): type is PuzzleType {
  return isLiveType(type) && !isRetired(type);
}

/** True for a playable game that new rounds are dealt from: not retired and not practice only. */
export function isDealt(type: PuzzleType): boolean {
  return isPlayable(type) && !PRACTICE_ONLY_TYPES.has(type);
}

/** True for a game Ranked deals: dealt, on the roster (rankedRoster.ts) and not in RANKED_OUT_TYPES. */
export function isRanked(type: PuzzleType): boolean {
  return ROSTER.has(type) && isDealt(type) && !RANKED_OUT_TYPES.has(type);
}

/** Every type still in rotation. */
export const ACTIVE_PUZZLE_TYPES = PUZZLE_TYPES.filter((t) => !isRetired(t));

export const RETIRED_PUZZLE_TYPES = PUZZLE_TYPES.filter((t) => isRetired(t));

/**
 * New games that rooms do not deal yet, listed on their own in practice (not
 * under Retired; none today: Pinball was the last, dealt since 14 Oct 2026). They
 * must also be in RETIRED_PUZZLE_TYPES, which is what keeps them out of room draws.
 */
export const PREVIEW_PUZZLE_TYPES: PuzzleType[] = [];

export function puzzleCategories(): PuzzleCategory[] {
  return Array.from(new Set(ACTIVE_PUZZLE_TYPES.map((t) => PUZZLE_CATALOGUE[t].category)));
}

/** Non-retired types in a category, practice only games included: what every list reads (a deal: dealtTypesInCategory). */
export function typesInCategory(category: PuzzleCategory): PuzzleType[] {
  return ACTIVE_PUZZLE_TYPES.filter((t) => PUZZLE_CATALOGUE[t].category === category);
}

/** The games of a category new rounds are dealt from: what every draw reads, in the same order. */
export function dealtTypesInCategory(category: PuzzleCategory): PuzzleType[] {
  return typesInCategory(category).filter(isDealt);
}

/** Includes retired types; for practice listings only. */
export function allTypesInCategory(category: PuzzleCategory): PuzzleType[] {
  return PUZZLE_TYPES.filter((t) => PUZZLE_CATALOGUE[t].category === category);
}

/** Pool sizes per category, retired types excluded. */
export function categoryPoolSizes(): Record<PuzzleCategory, number> {
  const out = {} as Record<PuzzleCategory, number>;
  for (const category of [...CORE_CATEGORIES, ...OPT_IN_CATEGORIES]) {
    out[category] = typesInCategory(category).length;
  }
  return out;
}

/** The clock length for a puzzle type (30s unless the type says otherwise). */
export function typeTimeLimitMs(type: PuzzleType): number {
  return puzzleInfo(type).timeLimitMs ?? ROUND_MS;
}

/**
 * The clock every live deal of these games carries (its own `timeLimitMs`, which always wins over the type's
 * default), where it differs from the definition's. The definition's value stays as it is, since it is the clock
 * older stored puzzles without their own fall back to; screens that describe a game before it is dealt (the Games
 * page) read `shownTimeLimitMs` so they show the clock players actually get. Bug and sound fixes, 15 Nov 2026
 * (review docs/design/game-reviews/); clock-display-check deals each game and fails if this map drifts.
 */
const OWN_DEALT_CLOCK_MS: Partial<Record<PuzzleType, number>> = {
  // Minefield's minesRev 13 (the blast, 2 Jan 2027) deals Normal on a 70 s run.
  minesweeper: 73_000,
  // "Game changes, Puzzles A" (26 Dec 2026, puzzlesA.ts): each game's shorter Normal clock.
  numhunt: 45_000,
  cups: 74_000,
  numpyramid: 70_000,
  numline: 70_000,
  wordsearch: 90_000,
  gravity: 120_000,
  spotdiff: 60_000,
  // Matchmaker's play (pairPlay, 22 Dec 2026) deals Normal on a 96 s clock.
  pairmatch: 96_000,
  // Box Six as Killer Sudoku (sudokuRev 2, the Logic redesign, 14 Dec 2026) deals every level on a 120 s clock.
  sudoku: 120_000,
  // Spacewalk's crossRev 19 (the timetable, 26 Dec 2026) deals every level on a 75 s run (crossRev 18: 90 s, stored with it).
  cross: 78_000,
  // Flightpath's live deal is a 60 s run and Ball Tracker's a 60 s round (24 Dec 2026, clock-display-check).
  bullseye: 63_000,
  balltrack: 60_000,
  // Pipeline's pipesRev 7 and Heave's pushRev 6 (26 Dec 2026, puzzlesB.ts), Normal's clocks.
  pipes: 75_000,
  push: 90_000,
  // Codebreaker with two free rows (codebreakerRev 3) and Trail on its smaller grid (trailRev 2), both 26 Dec 2026.
  codebreaker: 75_000,
  trail: 75_000,
  // Curl Champ's curlRev 8 (four stones, 26 Dec 2026) deals every level on the player's own 70 s.
  curling: CURLING8_TIME_MS,
  // Mahjong's mahjongRev 7 (two bridges, 26 Dec 2026) deals every level on a 75 s run.
  mahjong: MAHJONG_TWO_TIME_MS,
  // Downhill's downhillRev 5 (the race, 31 Dec 2026) deals every level on a 90 s run.
  downhill: DOWNHILL5_TIME_MS,
  // Home Run's homerunRev 10 (three innings, 26 Dec 2026) deals every level on an 80 s run.
  // retired 31 Dec 2026, kept for its return: homerun: HOMERUN10_TIME_MS,
  // Rainbow Bridge's inkRev 20 (six anchor puzzles, 26 Dec 2026) and inkRev 22 (the pluck, 1 Jan 2027) deal every level on a 75 s run.
  inkbridge: INKBRIDGE_ANCHORS_TIME_MS,
  // Vertigo's vertigoRev 4 (the rolling race, 31 Dec 2026) deals every level on a 90 s run.
  vertigo: VERTIGO4_TIME_MS,
};

/** What is dealt: the level pace's Normal clock for every puzzle on it (levelPace.data.ts, 2 Jan 2027), else the list above. */
export const DEALT_CLOCK_MS: Partial<Record<PuzzleType, number>> = Object.fromEntries(
  Object.entries({ ...OWN_DEALT_CLOCK_MS, ...Object.fromEntries(Object.entries(LEVEL_PACE).map(([type, p]) => [type, p.normal.timeS * 1000])) }).filter(
    ([type, ms]) => ms !== typeTimeLimitMs(type as PuzzleType),
  ),
);

/** The clock a game is described with before it is dealt: today's dealt clock, else the definition's. */
export function shownTimeLimitMs(type: PuzzleType): number {
  return DEALT_CLOCK_MS[type] ?? typeTimeLimitMs(type);
}

/** Games whose clock grew with a new stamp: what a stored puzzle with no clock of its own was played on. */
const STORED_CLOCK_MS: Partial<Record<PuzzleType, number>> = {
  // Before the draft (fiveHandsRev 5, 22 Dec 2026), whose every deal carries its clock.
  fivehands: FIVEHANDS_TIME_MS,
  // Before the lava sprint (flipRev 19, 1 Jan 2027), whose every deal carries its clock.
  flip: FLIP_TIME_MS,
  // Before the race (swerveRev 6, 31 Dec 2026), whose every deal carries its clock.
  swerve: SWERVE_TIME_MS,
};

/**
 * The clock length for a specific puzzle. A puzzle may carry its own limit —
 * Tower's five-disc variant does — which always wins over the type's default.
 */
export function puzzleTimeLimitMs(puzzle: PuzzleData | undefined): number {
  if (!puzzle) return ROUND_MS;
  const own = (puzzle as { timeLimitMs?: number }).timeLimitMs;
  if (typeof own === "number" && own > 0) return own;
  // Hover before the flight race (hoverRev 16, 22 Dec 2026) stored no clock of its own: those rounds keep their 63 s.
  if (puzzle.type === "hover") return 63_000;
  // The Divide before divideRev 3 (75 s, 1 Jan 2027) ran 60 s: those stored rounds keep their 63 s.
  if (puzzle.type === "divide" && puzzle.divideRev < 3) return 63_000;
  return STORED_CLOCK_MS[puzzle.type] ?? typeTimeLimitMs(puzzle.type);
}


export function puzzleRevealMs(puzzle: PuzzleData | undefined): number {
  if (!puzzle) return REVEAL_MS;
  return puzzleInfo(puzzle.type).revealMs ?? REVEAL_MS;
}

/**
 * A room's reveal phase (Joe, 5 Dec 2026: neither view should feel quick). The room reveal opens on "Your run" and
 * slides to "Room" (the race lanes) 3 s after the score lands (ROOM_SLIDE_AFTER_LAND_MS); Room then has at least 5 s.
 * The score lands at 1.0–2.0 s on the arcade reveal (2.02 s at 200) and at 0.55 s on the puzzle reveal, so: arcade
 * 10.5 s, every other game 9 s. Rooms only (rated and tournament match rooms are rooms): practice has no countdown,
 * and the Daily, friend challenges and async rooms keep puzzleRevealMs.
 */
export const ROOM_REVEAL_ARCADE_MS = 10_500;
export const ROOM_REVEAL_PUZZLE_MS = 9_000;

/** How long a room's reveal phase lasts for this puzzle. */
export function roomRevealMs(puzzle: PuzzleData | undefined): number {
  if (!puzzle) return ROOM_REVEAL_PUZZLE_MS;
  return puzzleInfo(puzzle.type).category === "arcade" ? ROOM_REVEAL_ARCADE_MS : ROOM_REVEAL_PUZZLE_MS;
}

/** Preparation time before a puzzle's clock starts (0 for every type today; no definition sets prepMs). */
export function puzzlePrepMs(puzzle: PuzzleData | undefined): number {
  if (!puzzle) return 0;
  return 0;
}

/**
 * How long a puzzle's clock can stand still while the round goes on (its own `pauseMs`: Curl Champ's red throws, curlRev
 * 6). The round lasts that much longer than its clock; the clock itself, its limit and its grading are unchanged.
 */
export function puzzlePauseMs(puzzle: PuzzleData | undefined): number {
  const own = (puzzle as { pauseMs?: number } | undefined)?.pauseMs;
  return typeof own === "number" && own > 0 ? own : 0;
}

/** How long the puzzle phase lasts for this puzzle (no definition sets durationMs). */
export function puzzleDurationMs(puzzle: PuzzleData | undefined): number {
  if (!puzzle) return ROUND_MS;
  return puzzlePrepMs(puzzle) + puzzleTimeLimitMs(puzzle) + puzzlePauseMs(puzzle);
}

/** Arcade-category games plus any other type built on the arcade engine. */
export function usesArcadeClock(type: PuzzleType): boolean {
  const info = puzzleInfo(type);
  return info.category === "arcade" || info.arcadeRun === true;
}

/** For arcade rounds, the run length the clock shows; null for everything else. */
export function puzzleRunMs(puzzle: PuzzleData | undefined): number | null {
  if (!puzzle) return null;
  const info = puzzleInfo(puzzle.type);
  if (!usesArcadeClock(puzzle.type)) return null;
  // A run dealt its own clock (Minefield's Expert level, 120 s) carries it; every other run is the definition's.
  return puzzleTimeLimitMs(puzzle) - ARCADE_PHASE_SLACK_MS;
}

export function puzzleShowsTimer(puzzle: PuzzleData | undefined): boolean {
  if (!puzzle) return true;
  return puzzleInfo(puzzle.type).showTimer !== false;
}

/** Live game counts for marketing lines: non-retired core/opt-in types vs arcade types. */
export function gameCounts(): { puzzle: number; arcade: number } {
  const puzzle = [...CORE_CATEGORIES, ...OPT_IN_CATEGORIES].reduce((n, c) => n + typesInCategory(c).length, 0);
  return { puzzle, arcade: typesInCategory(ARCADE_CATEGORY).length };
}
