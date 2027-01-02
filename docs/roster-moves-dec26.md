# Roster moves (26 Dec 2026)

For the batch after `claude/gameplay-batch-dec22`. Part 1 was written before any code changed.

## 1. The three shelves: what the code had before this change

Joe's shelves: **full** (dealt everywhere), **practice only** (playable in Practice, never dealt in rooms, Ranked, the
Daily or tournaments) and **retired** (not offered to players at all).

| Shelf | Did the code have it? | How it was stored |
|---|---|---|
| Full | Yes | Not stored. A game is full when it is in the catalogue and not in `RETIRED_TYPES`. 108 games. |
| Practice only | **No** | Nothing. `RETIRED_TYPES` used to mean this, and some of its comments still say "practice only", but since 13 Nov 2026 it removes a game from Practice too. `PREVIEW_PUZZLE_TYPES` (an empty list) could not do it either: its games also had to be retired, which hides them from Practice. |
| Retired | Yes | `RETIRED_TYPES` in `src/lib/duel/catalogue.ts`, 23 games. The database keeps a copy with the star total (`public.game_retirement`), set by a migration and synced by the server. |

One more thing was missing: **a way to keep a game out of Ranked alone.** Ranked deals from the same category lists as rooms.

Nothing about a game's shelf is stored in a room, round or result. A room stores the games it was dealt, so moving a game
never touches one.

### What was missing

1. A practice only list, which every deal reads and Practice does not.
2. A list of games Ranked leaves out.

## 2. What was built

| Shelf | Where it is now |
|---|---|
| Full | Playable and on neither list below: 104 games, of which Ranked deals 103. |
| Practice only | New: `PRACTICE_ONLY_TYPES` in `src/lib/duel/catalogue.ts`. 3 games, and since 27 Dec 2026 also the new Who Blows First and Stampede. |
| Dealt, but not in Ranked | New: `RANKED_OUT_TYPES`, next to it. 1 game. |
| Retired | `RETIRED_TYPES`, as before. 24 games. |

To move a game later, add or remove its id in one of those lists. Every deal reads its games from
`dealtTypesInCategory` (`catalogue.ts`) or `pickTypes` (`roomSettings.ts`); Practice, the Games page, stars and bests still read every playable game.

## 3. The moves, and where a player notices

| Game | Shelf | What a player notices |
|---|---|---|
| Slider | Retired | It is gone from Practice, the Games page, rooms, Ranked, the Daily, tournaments and new challenges. A finished round with it still opens, shows its score and replays. |
| Hanoi | Practice only | Still in Practice with its stars, bests, challenges and levels. No room, Ranked match, Daily or tournament deals it. |
| Ringer | Practice only | The same. |
| True Colours | Practice only | The same. It was also dealt under Cards & Board in rooms; that stops too. |
| Rummy Rush | Rooms, not Ranked | Still in rooms, the Daily, tournaments and Practice. Ranked never deals it. |
| Hundred Metres | Unchanged | Nothing. |

**27 Dec 2026:** Past Lives and Return to Sender, two new Action games, start on the practice only shelf (Joe), beside Who Blows
First, Stampede, Fragile, Bring It Down, One Match, Tight Fit, One Bolt and Hit Me, so it holds 13 games: playable in Practice, where their stars, bests and challenges count, and dealt nowhere else.
These two take the star total from 345 to 351 (`20261228110000_new_games_star_total.sql`, shared by all the new games).

What follows from the moves:

- **The room screen's counts.** A room of one category offers fewer games, so its most rounds change for Word (9 to 8),
  Speed (8 to 7) and Cards & Board (8 to 7 with the Joulz final round, 7 to 6 without). Logic goes from 18 games to 17 and Sports from 13 to 12; both still allow 12 rounds.
- **Stars.** The total goes from 324 to 321 and the All-Rounder badge asks for 107 games, not 108, because Slider is gone.
  Practice only games still count.
- **Old challenges and Daily days with Slider.** As with every retired game, a friend challenge holding it takes no new
  attempts and a past Daily holding it leaves the archive. Finished results stay and open.
- **No clock.** 46 puzzles offer it, not 47: Slider leaves that list too. Hanoi keeps it.
- **"The ranked game"** no longer shows beside Normal on the Games pages of the three practice only games and Rummy Rush.
- **Recorded opponents.** A recorded ranked run holding a moved game is no longer offered as an opponent.
- **Game of the day and game of the week** take turns through every playable game, so losing Slider reshuffles the order.
  `WEEK_ROTATION_FROM` is 28 Dec 2026; if this ships after that date, that week's game can change on the day it ships.
- A practice only game can still be the game of the day or week, a King of the Hill game, or a one-game challenge sent from
  a Practice result. Those come from Practice, not from a deal.

### 27 Dec 2026: One Bolt and Hit Me

| Game | Shelf | What a player notices |
|---|---|---|
| One Bolt | Practice only | New in Practice, with its stars, bests, challenges and levels. No room, Ranked match, Daily or tournament deals it. |
| Hit Me | Practice only | The same. |

Joe's decision for the 27 December batch: both ids are in `PRACTICE_ONLY_TYPES`. Neither has ever been dealt. Room deals are what they were
without them; the star total goes up by 6 (345 with the six games merged before them) because practice only games count.

## 4. Dealing is otherwise what the batch does

How a room is dealt has not changed: only the lists of games it draws from. No era, stamp, rule, generator or grader changed,
and a room stores the games and puzzles it was dealt, so stored rounds open, replay and score as they did. One exception, as
with any retirement: a Daily or Score Attack room whose saving was cut off half-way is dealt again before anyone can play it.

(A rule that two games of the same kind never follow each other was built here first and taken out: Joe, 26 Dec 2026.)

Compared with the batch at cf27a71e9, on 76,446 deals: every set of room picks at 3, 6, 9 and 12 rounds, one pick and the
presets at every count, each with the Joulz final round on, off and unset, rooms saved before room settings, two years of each
Daily, friend challenges, every ranked format and tournament duels, with recent rooms counted.

| Compared | Same |
|---|---|
| This branch with its three lists emptied, against the batch | 76,446 of 76,446 |
| This branch as it is, against the batch with only these games taken off its own list | 76,346 of 76,446 |

The 100 that differ are ranked best of 7 on Cards & Board alone, a choice that is off today: Ranked has five games there, so
this branch plays six rounds with one game twice, where the batch would play five. Look at it before that choice is opened.

`roster-moves-check` keeps the shelves: 21,272 deals never hold a practice only or retired game, and 10,500 ranked matches never
hold Rummy Rush.

## 5. Every check line changed

Old lines start with `-` and new ones with `+`. No assertion was removed and no limit loosened. Comments that only name the counts are included.

```diff
# scripts/category-pool-check.ts
-const POOL: Record<string, number> = { word: 9, number: 6, speed: 8, attention: 7, pattern: 12, logic: 18, arcade: ACTIVE_ARCADE_GAMES.length };
+// 26 Dec 2026 (Joe): Slider is retired, so Word loses one (9 → 8) and the active games are 107 (docs/roster-moves-dec26.md).
+const POOL: Record<string, number> = { word: 8, number: 6, speed: 8, attention: 7, pattern: 12, logic: 18, arcade: ACTIVE_ARCADE_GAMES.length };
+expect("wordslide", "word", true);
-if (ACTIVE_PUZZLE_TYPES.length !== 108) fail(`${ACTIVE_PUZZLE_TYPES.length} active games, want 108`);
+if (ACTIVE_PUZZLE_TYPES.length !== 107) fail(`${ACTIVE_PUZZLE_TYPES.length} active games, want 107`);
# scripts/challenge-check.ts
+import { dealtTypesInCategory } from "../src/lib/duel/catalogue";
-  const speed = typesInCategory("speed").length;
+  const speed = dealtTypesInCategory("speed").length;
-      const pool = cats.reduce((n, c) => n + typesInCategory(c).length, 0);
+      const pool = cats.reduce((n, c) => n + dealtTypesInCategory(c).length, 0);
# scripts/daily-tournaments-play-check.ts
-const { isPlayable, PUZZLE_TYPES, puzzleTimeLimitMs } = await import("../src/lib/duel/catalogue");
+const { isDealt, isPlayable, PUZZLE_TYPES, puzzleTimeLimitMs } = await import("../src/lib/duel/catalogue");
-  const live = PUZZLE_TYPES.filter((t: string) => isPlayable(t)).length;
+  const live = PUZZLE_TYPES.filter((t: string) => isDealt(t as never)).length;
-  check(seen.puzzle.size + seen.arcade.size === live, `every live game can come up (${seen.puzzle.size} puzzles and ${seen.arcade.size} arcade of ${live})`);
+  check(seen.puzzle.size + seen.arcade.size === live, `every dealt game can come up (${seen.puzzle.size} puzzles and ${seen.arcade.size} arcade of ${live})`);
# scripts/first-paint-check.ts
-  "wordslide",
-const ROOM_GAMES: PuzzleType[] = ["wordsmith", "target", "flow", "sudoku", "codeword", "symscan"];
+const ROOM_GAMES: PuzzleType[] = ["wordsmith", "target", "flow", "sudoku", "codeword", "symscan", "wordslide"];
# scripts/no-clock-grade-check.ts
- *  1. The list: 47 puzzles, each live, none of them an arcade game, none of the ones the signed plan leaves out.
+ *  1. The list: 46 puzzles, each live, none of them an arcade game, none of the ones the signed plan leaves out.
-ok(NO_CLOCK_TYPES.length === 47 && new Set(NO_CLOCK_TYPES).size === 47, `47 puzzles offer no clock (${NO_CLOCK_TYPES.length})`);
+ok(NO_CLOCK_TYPES.length === 46 && new Set(NO_CLOCK_TYPES).size === 46, `46 puzzles offer no clock (${NO_CLOCK_TYPES.length})`);
-console.log("PASS: all 47 puzzles are solved with no clock at every level, as late as 23 hours in.");
+console.log("PASS: all 46 puzzles are solved with no clock at every level, as late as 23 hours in.");
# scripts/phone-gap-check.ts
-  "wordslide",
# scripts/practice-goals-check.ts
-check(PRACTICE_CHALLENGES.filter(challengeLive).length === 256 && PRACTICE_CHALLENGES.filter(challengeLive).every((c) => c.level === "classic"), "the 256 Classic ones on live games are live; Hard and Expert wait");
+check(PRACTICE_CHALLENGES.filter(challengeLive).length === 254 && PRACTICE_CHALLENGES.filter(challengeLive).every((c) => c.level === "classic"), "the 254 Classic ones on live games are live; Hard and Expert wait");
# scripts/practice-progress-check.ts
-    check(rules.STAR_TOTAL_MAX === 324 && ACTIVE_PUZZLE_TYPES.length * rules.STARS_PER_GAME === rules.STAR_TOTAL_MAX, `324 stars: ${ACTIVE_PUZZLE_TYPES.length} games × 3 levels`);
+    check(rules.STAR_TOTAL_MAX === 321 && ACTIVE_PUZZLE_TYPES.length * rules.STARS_PER_GAME === rules.STAR_TOTAL_MAX, `321 stars: ${ACTIVE_PUZZLE_TYPES.length} games × 3 levels`);
# scripts/puzzle-finish-check.ts
-ok(allPuzzleTypes.length === 60, `60 active puzzle-category games (${allPuzzleTypes.length})`);
+ok(allPuzzleTypes.length === 59, `59 active puzzle-category games (${allPuzzleTypes.length})`);
# scripts/puzzle-frame-check.ts
-const GAMES = ["sudoku", "tents", "kakuro", "numpyramid", "target", "wordsearch", "strikeout", "wordslide", "swapword", "wordhunt", "maze", "flow", "nonogram", "unblock", "numhunt"];
+const GAMES = ["sudoku", "tents", "kakuro", "numpyramid", "target", "wordsearch", "strikeout", "swapword", "wordhunt", "maze", "flow", "nonogram", "unblock", "numhunt"];
# scripts/puzzle-surface-check.tsx
-assert.equal(active.length, 55);
+assert.equal(active.length, 54);
-assert.equal(phases, 440);
+// Slider retired, 26 Dec 2026: 54 puzzles × 8 = 432.
+assert.equal(phases, 432);
# scripts/retirement-check.ts
- * retirement-check (13 Nov 2026, Joe's rule): retired games are out of the app. Every one of the 23 in RETIRED_TYPES
+ * retirement-check (13 Nov 2026, Joe's rule): retired games are out of the app. Every one of the 24 in RETIRED_TYPES
- *  1. The switch: 23 retired games (including both groups of nine, and Flash); isPlayable says no to each and yes to the 108
+ *  1. The switch: 24 retired games (including both groups of nine, Flash and Slider); isPlayable says no to each and yes to the 107
- *  3. Counting: the star total is every live game × 3 (324), a retired game's star never counts, and every gem
+ *  3. Counting: the star total is every live game × 3 (321), a retired game's star never counts, and every gem
- *  5. The database (local PostgreSQL 16, every migration): the mirror holds the 23 and 324; the star total and the badge
+ *  5. The database (local PostgreSQL 16, every migration): the mirror holds the 24 and 321; the star total and the badge
+// Slider, retired on Joe's decision of 26 Dec 2026 (docs/roster-moves-dec26.md).
+const SLIDER = ["wordslide"];
-check(retired.length === 23 && [...NINE, ...EARLIER, ...REDESIGN, ...FLASH].every((t) => RETIRED_TYPES.has(t as never) !== BACK.includes(t)), `23 retired games: both groups of nine less the comebacks, and Flash (${retired.length})`);
+check(retired.length === 24 && [...NINE, ...EARLIER, ...REDESIGN, ...FLASH, ...SLIDER].every((t) => RETIRED_TYPES.has(t as never) !== BACK.includes(t)), `24 retired games: both groups of nine less the comebacks, Flash and Slider (${retired.length})`);
-check(ACTIVE_PUZZLE_TYPES.length === 108 && PUZZLE_TYPES.length === ACTIVE_PUZZLE_TYPES.length + retired.length, `108 live games (${ACTIVE_PUZZLE_TYPES.length})`);
+check(ACTIVE_PUZZLE_TYPES.length === 107 && PUZZLE_TYPES.length === ACTIVE_PUZZLE_TYPES.length + retired.length, `107 live games (${ACTIVE_PUZZLE_TYPES.length})`);
-// The star total (108 live games × 3): the last migration sets it with the list (20261224150000_flash_retired.sql).
-const FINAL_STARS = 324;
+// The star total (107 live games × 3): the last migration sets it with the list (20261226115900_slider_retired.sql).
+const FINAL_STARS = 321;
-const migration = readFileSync("supabase/migrations/20261224150000_flash_retired.sql", "utf8");
+const migration = readFileSync("supabase/migrations/20261226115900_slider_retired.sql", "utf8");
-    check(q("SELECT array_length(retired, 1) || ':' || star_total FROM public.game_retirement;") === `23:${FINAL_STARS}`, `the mirror holds 23 games and ${FINAL_STARS} stars`);
+    check(q("SELECT array_length(retired, 1) || ':' || star_total FROM public.game_retirement;") === `24:${FINAL_STARS}`, `the mirror holds 24 games and ${FINAL_STARS} stars`);
# scripts/screens/word.ts
-    { name: "word: game page, Slider Expert", mode: "practice", plain: true, search: { page: "wordslide" }, sizes: ALL_SIZES, waitMs: 900, go: pickLevel("expert") }, // Added with Joe's approval, 22 Nov 2026
+    { name: "word: retired Slider link, Games list", mode: "practice", plain: true, search: { page: "wordslide" }, sizes: ALL_SIZES, waitMs: 900, go: (page) => retiredGameLanding(page, "wordslide") }, // Added with Joe's approval, 22 Nov 2026
# scripts/standard-live-check.ts
-const DEFAULT_GAMES: PuzzleType[] = ["flood", "tower", "unblock", "pipes", "target", "wordslide", "wordsearch", "maze", "chain", ...NEW_GRID_GAMES];
+const DEFAULT_GAMES: PuzzleType[] = ["flood", "tower", "unblock", "pipes", "target", "wordsearch", "maze", "chain", ...NEW_GRID_GAMES];
```

The lines that are not plain counts:

- `challenge-check` and `daily-tournaments-play-check` count the games that can be *dealt* where they counted the *playable*
  ones, which are no longer the same number.
- The five sample lists that opened Slider from Practice (`first-paint`, `phone-gap`, `puzzle-frame`, `standard-live` and the
  word screens read by `theme-check` and `no-wrap-check`): approved by Joe as written, 26 Dec 2026.

New: `scripts/roster-moves-check.ts`, the shelves.

## 6. Waiting for Joe's yes (not changed)

Two more check lines name Slider, and each check fails until its line changes. As with earlier retired games, Slider is already
out of the button lists the first one reads, and its sound files stay for stored rounds.

```diff
# scripts/desktop-buttons-check.tsx
-  wordsearch: ["Done"], wordslide: ["Undo", "Reset"], wordsmith: ["Enter", "Clear"],
+  wordsearch: ["Done"], wordsmith: ["Enter", "Clear"],
# scripts/sound-review-fixes-check.ts
-/** Retired after their new sounds were made (Dec 2026): Operator, Brimful, Eagle Eye and Cryptogrid keep their files. */
-const RETIRED_WITH_SOUNDS = new Set(["equation", "measure", "symscan", "codeword"]);
+/** Retired after their new sounds were made (Dec 2026): Operator, Brimful, Eagle Eye, Cryptogrid and Slider keep their files. */
+const RETIRED_WITH_SOUNDS = new Set(["equation", "measure", "symscan", "codeword", "wordslide"]);
```

And one fixture. `joulz-finale-check` holds digests of what older-style rooms, the Daily, Ranked and tournaments dealt before the Joulz final
round. Its header says to record them again when a game is retired, because the games to draw from are then different. With this
branch's three lists emptied it still gives the six recorded digests exactly. With the moves it gives these, so the check fails on six
lines until the fixture (`scripts/fixtures/joulz-finale-old-deals.json`) is recorded again:

```diff
-  "rooms": "bec264a84b81da7dc1d94b0389ba4a884a6f3517f7379c08c8b185f025d2d705"
+  "rooms": "53bd818ff7125c77030ac269add3e8b5777fc1e37a85279aebe8a3d69e8a88d5"
-  "legacy": "9c715391409945edaeeda2124dd82c8dbd3fc9459182f8c8a0f358f764208953"
+  "legacy": "73a9efe4d3b5fe7ba4c9d631af49439ec9ed3e3880c07f2361af13d87ea27b2f"
-  "daily": "b9c161c794ea8dd80edd9ef933c2d7f5e308096a21b1713da88de6f4b7331591"
+  "daily": "15ee09879a877ac6c18a4d03f7c1368a454b62364852e0d74f43e723a817a95b"
-  "ranked": "d4cc96180393e9c492103aec9babcaee889bd0cd9e8ddfc0bfb1a1f2042f7751"
+  "ranked": "e62b0f2ba2fb6b76c5f138cfbb58fd9def02464eda110235bfe27f2ac3d61bda"
-  "tournaments": "d0f7fff446d134bc366a71bb380509091e5cdfce0f30e86318480298b75d003a"
+  "tournaments": "ec4d543212ec6f0c218c503086b8844c0dcc5bdffe84d3833f9086ff8befaf47"
-  "ratingCategories": "74832b8c9b719dab812954ff28c5353e5b54db2e9f436b80d6fd39579f6b49f5"
+  "ratingCategories": "851935461d95b220512b71f2442cacc45f339176d17ec7151be504bf7cb498b4"
```

## 4. Fragile and Bring It Down (27 Dec 2026)

Two new games join the practice only shelf (Joe, 27 Dec 2026): their ids are in `PRACTICE_ONLY_TYPES`, so that list holds five games.
They are in Practice with their stars, bests, challenges and levels, and no room, Ranked match, Daily or tournament deals them. The
playable games go from 107 to 109 and the star total from 321 to 327. Nothing a room offers changes: its lists and its most rounds
are as in part 3. To deal one of them everywhere later, take its id out of the list.

## 7. New games that start on the practice only shelf (27 Dec 2026)

**One Match** and **Tight Fit** (`docs/arcade-standard/onematch.md`, `tightfit.md`) join `PRACTICE_ONLY_TYPES` as they arrive (Joe,
27 Dec 2026). Players find them in Practice and on the Games page, with stars, bests, challenges and levels; no room, Ranked
match, Daily, tournament or friend challenge of several games deals them, so no deal changes. Each adds three stars: 333 to 339.
To deal one later, take its id out of the list.

## 7. Swallow the Sun and Flail on the practice only shelf (27 Dec 2026)

Swallow the Sun and Flail (Retro) are new games that go live as practice only: both ids are in `PRACTICE_ONLY_TYPES` from their first
day. They are in Practice with stars, bests, challenges and levels, and no room, Ranked match, Daily or tournament deals them, so
every deal draws from the same games as before they were added. With them the shelf holds 13 games. Two playable games more take the star total from
345 to 351 (`supabase/migrations/20261228110000_new_games_star_total.sql`, the batch's one file for all the new games). To deal one later, take its id off the list.

```diff
# scripts/roster-moves-check.ts
+ok(["swallow", "flail"].every((t) => PRACTICE_ONLY_TYPES.has(t as PuzzleType) && !isRanked(t as PuzzleType)), "Swallow the Sun and Flail are practice only");
```

## 8. Ten games retired (31 Dec 2026)

Joe, 31 Dec 2026, one retirement. Some may return after a rework, so nothing is deleted.

| Game | Id | Where it was |
|---|---|---|
| Rummy Rush | `rummy` | Cards & Board; rooms, not Ranked |
| Touchdown | `touchdown` | Retro; dealt everywhere |
| Swallow the Sun | `swallow` | Retro; practice only |
| Swish | `bintoss` | Sports; dealt everywhere |
| Top Bins | `freekick` | Sports; dealt everywhere |
| Home Run | `homerun` | Sports; dealt everywhere |
| Ringer | `alleyroll` | Sports; practice only |
| Stampede | `stampede` | Action; practice only |
| Bring It Down | `bringdown` | Strategy; practice only |
| The Reactor | `reactor` | Joulz (dealt under Action); dealt everywhere |

No stamp changed. `RANKED_OUT_TYPES` is empty now, because a retired game is out of Ranked already.

- **What was already dealt plays on** (`PLAY_ON_TYPES`, `catalogue.ts`). A room, a Daily, a Score Attack, an Arena duel or a cup match
  keeps every round and scores it as before, even when the games retire part way through. A friend challenge stays open to the end
  of its week, for a friend part way through and for one who hasn't opened the link (Slider's and Flash's closed at once). A ranked
  match already dealt is still rated. Nothing new can hold one. `retired-mid-play-check` proves it for all ten.
- **Stars, bests and challenges** stay stored but hidden, and no longer count. The star total goes from 357 to 327, the All-Rounder
  badge asks for 109 games, not 119, and 255 Practice challenges are live, not 278. Unlocked gems and badges stay.
- **What is left in each pick** (games a room deals; most rounds with the Joulz final round / without): Retro 12 to 11 (12 / 11),
  Sports 12 to 9 (10 / 9), Cards & Board 6 to 5 (6 / 5), Action 13 to 12 (10 / 9), Strategy 6 (6 / 5). The Joulz final round draws
  from four games, not five. Every Score Attack keeps its five different games.
- **The Daily archive** keeps every past day until it ages out of its 30 days, a replay already started included (Joe, 1 Jan 2027;
  `ARCHIVE_OPEN_TYPES`, which also covers Flash and Slider).
- **Shop and pass.** Comet and Retro Leather (Top Bins) leave the shop's shelves. The pass still gives the Top Bins skin Neon football
  at premium level 16, as it gives Full House's at level 12. The Sports Day bundle still holds both Top Bins skins.
- **Recorded opponents.** A recorded ranked run holding one is no longer offered.
- **King of the Hill, game of the day and game of the week** leave them out, and the week's order reshuffles.

### To bring one back

1. Take its id out of `RETIRED_TYPES` and `PLAY_ON_TYPES` (`catalogue.ts`) and `RETIRED_ARCADE_GAMES` (`arcadeFxGames.renderer.ts`),
   and put it in `PRACTICE_ONLY_TYPES` if it returns to Practice alone.
2. Uncomment its lines: search `src/` for "retired 31 Dec 2026". Add it back to `OPEN_DEAL_TYPES` (`offlineScoresConfig.ts`).
3. Take it out of `retired` in `docs/design/game-motifs/motifs.py`, run that and `scripts/game-motifs-build.ts`, and move its picture
   from `docs/design/game-motifs/tiles-416-retired/` to `public/tiles-416/` (its hash and spot go in `tileScenes.data.ts`; the spot
   was `[0.5, 0.08]` for all ten).
4. `bun scripts/score-row-build.ts --write`, a new migration for the retired list and star total, and the counts in the checks.

## 9. The Ranked roster, and One Match dealt (1 January 2027)

Ranked deals only `RANKED_ROSTER` now (`docs/rated/roster-jan1.md`), and One Match is off the practice only shelf. Section 8 is the ten
retirements of 31 Dec 2026, on their own branch. `RANKED_OUT_TYPES` stays and works as in section 1.

### The check lines that follow the roster (approved by Joe, 1 Jan 2027)

```diff
# scripts/roster-moves-check.ts
-ok(["onematch", "tightfit"].every((t) => PRACTICE_ONLY_TYPES.has(t as PuzzleType)), "One Match and Tight Fit, new on 27 Dec 2026, start practice only");
+ok(PRACTICE_ONLY_TYPES.has("tightfit"), "Tight Fit, new on 27 Dec 2026, starts practice only");
+ok(isDealt("onematch") && isRanked("onematch"), "One Match is dealt everywhere, Ranked included (Joe, 1 Jan 2027)");
-ok(isRanked("sprint"), "Hundred Metres is dealt everywhere");
+ok(isDealt("sprint") && !isRanked("sprint"), "Hundred Metres is dealt everywhere but Ranked");
# scripts/ranked-fairness-check.ts (the two runs are now on roster games)
-check(first === (i === 0 ? "tilegrid" : "maze"), `seen: a player who has met one run's boards is given the other run (${first})`);
+check(first === (i === 0 ? "pairmatch" : "maze"), `seen: a player who has met one run's boards is given the other run (${first})`);
```

The rest of the roster part of `roster-moves-check` is new lines only. Scripted matches used as recorded opponents now play roster games in
`rated-phones.ts` (Pinball for Nucleus), `ranked-fairness-check` and `rated-server-check`; `rated-honest-log-check` still covers every dealt
arcade game, not only the ranked ones.

### Three fixtures waiting for Joe's yes (not re-recorded)

With One Match put back on the practice only shelf, every value below but `ranked` is the recorded one exactly, so rooms, the Daily and
tournaments draw as before and only the new game moves them. `ranked` follows the roster. Record them once, after the ten retirements are merged too:
the values will differ from these, since those change the same lists.

```diff
# scripts/fixtures/joulz-finale-old-deals.json (joulz-finale-check)
-  "rooms": "53bd818ff7125c77030ac269add3e8b5777fc1e37a85279aebe8a3d69e8a88d5"
+  "rooms": "9017f678a291456c381feead852b7413171b106d267d9e09d1134b415e4c0ef8"
-  "legacy": "73a9efe4d3b5fe7ba4c9d631af49439ec9ed3e3880c07f2361af13d87ea27b2f"
+  "legacy": "f41af82499315e9c14fca6c12fea0de8e66128d7ee1ba0362e460d26a1213246"
-  "daily": "15ee09879a877ac6c18a4d03f7c1368a454b62364852e0d74f43e723a817a95b"
+  "daily": "2ed6a5f319b3e5b2bc25fa0c0057d381f90c13b0e7a73a2a8827e25880c46061"
-  "ranked": "e62b0f2ba2fb6b76c5f138cfbb58fd9def02464eda110235bfe27f2ac3d61bda"
+  "ranked": "383fb2ac4709b4293c36dc30bfca06dd79b302f3d8721f5cdc923ca5c6845976"
-  "tournaments": "ec4d543212ec6f0c218c503086b8844c0dcc5bdffe84d3833f9086ff8befaf47"
+  "tournaments": "90322fc6c73c09022a41c881049b066016d6acbcdad508dac30d7284c037ed47"
-  "ratingCategories": "22280fc80b43813da4a50fd3167962e915b48c8854705dcd8baeccdfdd2e151c"
+  "ratingCategories": "3fa3d7003fb6f79efd46a102592e2d4995720bbf1db5a9049b72d6372f2c8901"
# scripts/fixtures/room-settings-legacy.json (room-settings-check)
-  "digest": "1c2936398f67ad4ce33e117354be2fb8cd1618c8bc95426c4c4ff6d4e9076c63"
+  "digest": "5dc64ff98b6b7b94079823ea75b6823d9d9c4f00a317a384a02722c41e6d9057"
# scripts/fixtures/deal-identity.json.gz, "rooms" (deal-identity-check part 4): the 16 whole rooms, by seed
-  "11": "07b69b19bcc450df3b671ed5"
+  "11": "34ba9e4558020815bdee42b4"
-  "12": "39dc7c98d759ddb982a3c50d"
+  "12": "4973cf2d35136a35d2a5e13f"
-  "13": "9b3be58796eb48e2591f68b2"
+  "13": "a318b856794f9cd0e6c18ea9"
-  "14": "699fb93c4e7a9ef65046f176"
+  "14": "cb35ad213a7618b49024f8be"
-  "15": "f4329b4b41c1f6226a4a247d"
+  "15": "f4d2f2a0037398ab5267de50"
-  "16": "8fff463176a61f67e8213cb8"
+  "16": "eecc8e5c662a3ccf0d8c8d14"
-  "17": "bd231921af3e301be93c6cea"
+  "17": "f319d4e029d3829c545b50d4"
-  "18": "1f1cda1814902b803f615209"
+  "18": "d07185e606648d61a9d74694"
-  "19": "60d45c29914261d1b922fb35"
+  "19": "29e08ea9f4e6a6c9cde609b7"
-  "20": "557ca33ea68849c73601f00e"
+  "20": "347b1d4cb22c629f97d56b8a"
-  "21": "db75a7863c2f5e4d7ca4a910"
+  "21": "b17866dc07f623fb094cee1f"
-  "22": "a68d042237390d5004b59499"
+  "22": "d8e7e3bdbe6b3baa03186111"
-  "23": "25ab3515c0bee5c29715ab7c"
+  "23": "3710fdb4a92db1b31825c656"
-  "24": "332ac24501b5f4ad9fa064c1"
+  "24": "6896e312c00e2091951189d2"
-  "25": "af03b85468c72f47b9609dca"
+  "25": "81d39c07dda333f39782db87"
-  "26": "6bb8cfd561ed477e4e6e2810"
+  "26": "114933ca3776a22ba337265a"
```

## 10. All-Rounder joins Practice (2 January 2027)

| Game | Where | Why |
|---|---|---|
| All-Rounder | Practice only | New on 2 January 2027. Waits for Joe to play it on a phone. |

The live games go from 109 to 110, the arcade games from 46 to 47 and the star total from 327 to 330
(`supabase/migrations/20270102100000_allrounder_star_total.sql`). To deal it in rooms: take `allrounder` out of `PRACTICE_ONLY_TYPES`
(`src/lib/duel/catalogue.ts`), which also changes what stored room seeds would deal, so the room fixtures need Joe's yes then.

## 11. Rooms deal Hit Me, Past Lives, Return to Sender and Flail (2 January 2027)

Joe: "let rooms deal them, as any other live game in their categories." `hitme` (Cards & Board), `pastlives` and `sender` (Action) and `flail`
(Retro) are off `PRACTICE_ONLY_TYPES`. Like One Match before them they are dealt everywhere a live game is: rooms, the Daily, friend
challenges and tournaments. Ranked is its own list (`RANKED_ROSTER`) and is unchanged. Still practice only: Hanoi, True Colours, Who Blows
First, Fragile, Tight Fit, One Bolt and All-Rounder.

**Rooms made before deal exactly as before.** A room's settings are stored with `games:2` from now on. A room without it (and every older
plain category list) is read and dealt with the new era `roomPreJan2Games` (`DEAL_PINS`, dealEra.ts) pinned, which leaves the four
(`ROOM_GAMES_JAN2`) out of every list its deal draws from (`dealtNow.ts`, `inRoomsEra` in roomSettings.ts). That covers a room waiting in its
lobby or between rounds when this goes live; a room already started has its order stored and is never dealt again. A host who saves the
settings, or starts another room, is on the new list.

`room-games-jan2-check` proves it against the old shelves. The same file with `--dump=<file>` was run on the commit before (18fdbb37b) and on
this one: 83,815 lines (every stored form of an old room over 200 seeds, and 300 seeds of every match Ranked can make) with the same digest,
`9c14870eeffd...`.

### The check lines that follow (approved in the brief, 2 Jan 2027)

```diff
# scripts/roster-moves-check.ts
-ok(["onebolt", "hitme"].every((t) => PRACTICE_ONLY_TYPES.has(t as PuzzleType)), "One Bolt and Hit Me are practice only (27 Dec 2026)");
-ok(["pastlives", "sender"].every((t) => PRACTICE_ONLY_TYPES.has(t as PuzzleType)), "Past Lives and Return to Sender are practice only"); // Joe, 27 Dec 2026
-// Joined the shelf when they were added (Joe, 27 Dec 2026).
-ok(PRACTICE_ONLY_TYPES.has("flail") && !isRanked("flail"), "Flail is practice only");
+ok(PRACTICE_ONLY_TYPES.has("onebolt"), "One Bolt is practice only (27 Dec 2026)");
+ok((["hitme", "pastlives", "sender", "flail"] as const).every((t) => isDealt(t) && !isRanked(t)), "Hit Me, Past Lives, Return to Sender and Flail are dealt everywhere but Ranked (Joe, 2 Jan 2027)");
# scripts/hitme-check.ts
-// Practice only (Joe, 27 Dec 2026).
-ok(isPlayable("hitme") && !isDealt("hitme") && !isRanked("hitme"), "Hit Me is in Practice, and never dealt in rooms, the Daily, tournaments or Ranked");
+// Dealt since 2 Jan 2027 (Joe); never in Ranked.
+ok(isPlayable("hitme") && isDealt("hitme") && !isRanked("hitme"), "Hit Me is dealt everywhere but Ranked");
# scripts/flail-check.ts
-ok(isPlayable("flail") && !isDealt("flail") && !isRanked("flail"), "Flail is in Practice, and never dealt in rooms, the Daily, tournaments or Ranked");
+ok(isPlayable("flail") && isDealt("flail") && !isRanked("flail"), "Flail is dealt everywhere but Ranked");
# scripts/room-settings-check.tsx (Action's list, and the older rooms' digest dealt as their start deals it; its fixture holds)
-... "vertigo", "swerve", "divide"]) && same(pickTypes("strategy") ...
+... "vertigo", "swerve", "divide", "pastlives", "sender"]) && same(pickTypes("strategy") ...
-    legacyDigest.update(`${pickRoundOrder({ categories, seed }).join()}|${categoryOrderFor(categories, seed).join()};`);
+    legacyDigest.update(inRoomsEra(readRoomSettings(stored).settings, () => `${pickRoundOrder({ categories, seed }).join()}|${categoryOrderFor(categories, seed).join()};`));
# scripts/joulz-finale-check.ts (on the games of that day, so its fixture holds)
-for (const [what, digest] of Object.entries(oldDeals())) check(...)
+for (const [what, digest] of Object.entries(withDealOptions({ pins: ["roomPreJan2Games"] }, oldDeals))) check(...)
# scripts/deal-identity-check.ts
-    ok(names.size === 245, `245 era switches (${names.size})`);
+    ok(names.size === 246, `246 era switches (${names.size})`);
# scripts/deal-identity-lib.ts: "roomPreJan2Games" joins POST_RECORDING_PINS and the pins roomDigests sets, as each new era does
```

No fixture was re-recorded and no limit changed.
