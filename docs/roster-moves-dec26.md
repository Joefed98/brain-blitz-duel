# Roster moves and room dealing (26 Dec 2026)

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
3. A rule about which games follow each other. Rooms only avoided the same *category* twice running, and could not even do
   that in a room with one category.

## 2. What was built

| Shelf | Where it is now |
|---|---|
| Full | Playable and on neither list below: 104 games, of which Ranked deals 103. |
| Practice only | New: `PRACTICE_ONLY_TYPES` in `src/lib/duel/catalogue.ts`. 3 games. |
| Dealt, but not in Ranked | New: `RANKED_OUT_TYPES`, next to it. 1 game. |
| Retired | `RETIRED_TYPES`, as before. 24 games. |

To move a game later, add or remove its id in one of those lists. Every deal reads its games from
`src/lib/duel/dealPool.ts`; Practice, the Games page, stars and bests still read every playable game.

## 3. The moves, and where a player notices

| Game | Shelf | What a player notices |
|---|---|---|
| Slider | Retired | It is gone from Practice, the Games page, rooms, Ranked, the Daily, tournaments and new challenges. A finished round with it still opens, shows its score and replays. |
| Hanoi | Practice only | Still in Practice with its stars, bests, challenges and levels. No room, Ranked match, Daily or tournament deals it. |
| Ringer | Practice only | The same. |
| True Colours | Practice only | The same. It was also dealt under Cards & Board in rooms; that stops too. |
| Rummy Rush | Rooms, not Ranked | Still in rooms, the Daily, tournaments and Practice. Ranked never deals it. |
| Hundred Metres | Unchanged | Nothing. |

What follows from the moves:

- **The room screen's counts.** A room of one category offers fewer games, so its most rounds change for Word (9 to 8),
  Speed (8 to 7) and Cards & Board (7 to 6). Logic goes from 18 games to 17 and Sports from 13 to 12; both still allow 12 rounds.
- **Stars.** The total goes from 324 to 321 and the All-Rounder badge asks for 107 games, not 108, because Slider is gone.
  Practice only games still count.
- **Old challenges and Daily days with Slider.** As with every retired game, a friend challenge holding it takes no new
  attempts and a past Daily holding it leaves the archive. Finished results stay and open.
- **"The ranked game"** no longer shows beside Normal on the Games pages of the three practice only games and Rummy Rush.
- **Recorded opponents.** A recorded ranked run holding a moved game is no longer offered as an opponent.
- **Game of the day and game of the week** take turns through every playable game, so losing Slider reshuffles the order.
  `WEEK_ROTATION_FROM` is 28 Dec 2026; if this ships after that date, that week's game can change on the day it ships.
- A practice only game can still be the game of the day or week, a King of the Hill game, or a one-game challenge sent from
  a Practice result. Those come from Practice, not from a deal.

## 4. The kind rule

A room never deals two games of the same kind back to back. It covers rooms, Ranked, tournaments, the Daily and multi-game
friend challenges, because they all choose games in the same two places.

How it works: the games are drawn from the room seed as before. If two neighbours share a kind, they are drawn again from a
seed made from the room's, so the same seed always gives the same room. If the rule clashes with "don't repeat a game from
the last room", the kind rule wins. The order of the categories does not change.

It does not look at the last game of one room and the first game of the next.

### The kinds, for Joe to correct

A game's kind is what it asks the player to do. To move a game, change its line in `src/lib/duel/gameKinds.ts` and here
(`roster-moves-check` compares the two). Practice only and retired games have no kind.

| Kind | Games |
|---|---|
| Find words in a grid | Forage, Lookout |
| Make words from loose letters | Roundabout, Nucleus, Word Thief |
| Fit words into a crossword | Swapword, Interlock |
| Guess hidden words | Strikeout |
| Make an exact total | Counterweight, Exact, Tenfall |
| Fill a number grid | Kakuro, Integer Pyramid, Box Six |
| Estimate | Ballpark |
| Tap things in order | Don’t Break the Chain, Ascend |
| Tap only the right one, fast | Snap, Bonk |
| Spot the match or difference | Common Ground, Double Take, Trio |
| Clear matching pairs | Mahjong Solitaire, Matchmaker |
| Follow with your eyes | Three Cups |
| Keep several things going | Landing Lights, The Reactor |
| Work out the order of steps | Bomb Defusal |
| Guide a ball through a course | Labyrinth, Tilt, Vertigo |
| Crack a code | Codebreaker, Safe Cracker |
| Place pieces by rule | Lamplighter, Crowns, Tents and Trees |
| Mark squares from number clues | Minefield, Mosaic |
| Divide a grid into areas | Regions, Shikaku |
| Draw lines on a grid | Island Link, Loopline, Chroma Lines, Round Trip, Trail |
| Spread a colour | Colour Flood |
| Sort by pouring | Polypotions |
| Set it up, then let it run | Ball Tracker, Rainbow Bridge, Lightbender |
| Slide things in few moves | Topsy-Turvy, Skid, Heave, Gridlock |
| Turn pieces into line | Circuit Duel, Pipeline, Turntable |
| Fit or build a shape | Tessellate, Blueprint |
| Untangle lines | Untangle |
| Patience | Free Cell, Summit |
| Build card hands | Five Hands, Rummy Rush |
| Aim and shoot | Iron Wall, Swish, Coral Pop, Flightpath, Checkout, Pull!, Top Bins, Puck Rush |
| Line up a shot and judge its power | Curl Champ, Crazy Golf, Cue Ball |
| Race to the line | Downhill, Apex, Slipstream, Hundred Metres |
| Time the tap or swing | Tempo, Charge & Bank, Home Run, High Rise |
| Keep a ball in play | Breaker, Pinball, Rally |
| Move and shoot | Fission, Swerve, Wavefront |
| Pick a safe way past danger | Spacewalk, Night Shift, The Storm |
| Fly or leap through a course | Roofbound, Hover, Orbit, Moon Climb, Grappler |
| Pilot a gentle landing | Touchdown |
| Loop round with your trail | The Divide, Meteor |
| Dig and carry home | Gold Rush |
| Clear blocks in lines | Blockzone, Gemstone |
| Build defences | Outpost |

The choices most worth a look:

- **Pool, golf and curling are apart from aiming.** Sports has six aiming games out of twelve. With those three added it
  would have nine, and a 12-round Sports room could not keep them apart.
- **Common Ground, Double Take and Trio** are one kind (look and spot), though Common Ground is a race and Double Take is not.
- **The five one-touch action games** (Roofbound, Hover, Orbit, Moon Climb, Grappler) are one kind, though they feel different.
- **Slipstream** is with the races, not with the dodging games.
- **Charge & Bank** is with the timing games, not with the shooting ones.

## 5. Proof that older rooms deal the same

A room stores the games and puzzles it was dealt, so no stored room is dealt again. One exception: a Daily or Score Attack room
whose saving was cut off half-way is dealt again before anyone can play it. That already happened with new content.

The era before the moves is `preRosterMoves` in `DEAL_PINS`, passed through `DealOptions`. In it Slider and the practice
only games are dealt, Rummy Rush is in Ranked, and there is no kind rule.

Before any code changed, `scripts/roster-moves-record.ts` recorded 21,638 deals on commit 580bb7eef: every set of room picks,
every round count for one pick and for the presets, rooms saved before room settings, two years of each Daily, friend
challenges and every ranked format, with recent rooms counted. `bun scripts/roster-moves-check.ts` deals them again in that
era and all 21,638 are the same. As a second proof, 200 whole older rooms (games, stamps and the content of every puzzle)
were dealt on that commit and on this branch in the old era, and all 200 match. The check also proves the shelves and that no live deal puts two of a kind together.

No game's rules, stamps, generator or grader changed, so stored rounds replay and score as they did.

## 6. For later

- If Ranked ever opens Cards & Board alone at best of 7, it has only five games, so games would repeat. That choice is off today.
- Format rooms (knockout and the vetoes) are off. When a veto removes a game, the two either side could be the same kind, so
  look at that before turning them on.

## 7. Every check line changed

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
+import { dealtTypesInCategory } from "../src/lib/duel/dealPool";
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
# scripts/deal-identity-check.ts
-    ok(names.size === 219, `219 era switches (${names.size})`); // Changed under Joe's rule of 24 Dec 2026 (was 106; 215 before swingPreHero, ricoPreHero and clayPreBody; 218 before orbitPreCraft)
+    ok(names.size === 220, `220 era switches (${names.size})`); // Changed under Joe's rule of 24 Dec 2026 (was 106; 215 before swingPreHero, ricoPreHero and clayPreBody; 218 before orbitPreCraft; 219 before preRosterMoves)
# scripts/practice-goals-check.ts
-check(PRACTICE_CHALLENGES.filter(challengeLive).length === 256 && PRACTICE_CHALLENGES.filter(challengeLive).every((c) => c.level === "classic"), "the 256 Classic ones on live games are live; Hard and Expert wait");
+check(PRACTICE_CHALLENGES.filter(challengeLive).length === 254 && PRACTICE_CHALLENGES.filter(challengeLive).every((c) => c.level === "classic"), "the 254 Classic ones on live games are live; Hard and Expert wait");
# scripts/practice-progress-check.ts
-    check(rules.STAR_TOTAL_MAX === 324 && ACTIVE_PUZZLE_TYPES.length * rules.STARS_PER_GAME === rules.STAR_TOTAL_MAX, `324 stars: ${ACTIVE_PUZZLE_TYPES.length} games × 3 levels`);
+    check(rules.STAR_TOTAL_MAX === 321 && ACTIVE_PUZZLE_TYPES.length * rules.STARS_PER_GAME === rules.STAR_TOTAL_MAX, `321 stars: ${ACTIVE_PUZZLE_TYPES.length} games × 3 levels`);
# scripts/puzzle-finish-check.ts
-ok(allPuzzleTypes.length === 60, `60 active puzzle-category games (${allPuzzleTypes.length})`);
+ok(allPuzzleTypes.length === 59, `59 active puzzle-category games (${allPuzzleTypes.length})`);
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
+// The star total (107 live games × 3): the last migration sets it with the list (20261226120000_slider_retired.sql).
+const FINAL_STARS = 321;
-const migration = readFileSync("supabase/migrations/20261224150000_flash_retired.sql", "utf8");
+const migration = readFileSync("supabase/migrations/20261226120000_slider_retired.sql", "utf8");
-    check(q("SELECT array_length(retired, 1) || ':' || star_total FROM public.game_retirement;") === `23:${FINAL_STARS}`, `the mirror holds 23 games and ${FINAL_STARS} stars`);
+    check(q("SELECT array_length(retired, 1) || ':' || star_total FROM public.game_retirement;") === `24:${FINAL_STARS}`, `the mirror holds 24 games and ${FINAL_STARS} stars`);
# scripts/deal-identity-lib.ts (two long lists: "preRosterMoves" is added at the start of each)
-export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", …
+export const POST_RECORDING_PINS: readonly DealPin[] = ["preRosterMoves", "minesPreLogic", …
-  return withPostRecordingPins(() => roomDigestsNow(seeds), ["preGameReviewNov15", …
+  return withPostRecordingPins(() => roomDigestsNow(seeds), ["preRosterMoves", "preGameReviewNov15", …
```

The lines that are not plain counts:

- `challenge-check` and `daily-tournaments-play-check` count the games that can be *dealt* where they counted the *playable*
  ones, which are no longer the same number.
- `deal-identity` pins the new era with the others newer than its recording, as each new era has done.

New: `scripts/roster-moves-check.ts` with its record `scripts/fixtures/roster-moves-deals.json`. It passed 10 runs out of 10.

## 8. Check lines that need Joe's yes (not changed)

These browser checks open Slider from Practice as one of their sample games, and it is no longer there. They fail on Slider
until the lines change. They are not counts, so they are left as they were. Every other game in the lists stays.

```diff
# scripts/phone-gap-check.ts
-  "wordslide",
# scripts/puzzle-frame-check.ts
-const GAMES = ["sudoku", "tents", "kakuro", "numpyramid", "target", "wordsearch", "strikeout", "wordslide", "swapword", "wordhunt", "maze", "flow", "nonogram", "unblock", "numhunt"];
+const GAMES = ["sudoku", "tents", "kakuro", "numpyramid", "target", "wordsearch", "strikeout", "swapword", "wordhunt", "maze", "flow", "nonogram", "unblock", "numhunt"];
# scripts/first-paint-check.ts (Slider moves from the Practice list to the room list, as Cryptogrid did)
-  "wordslide",
-const ROOM_GAMES: PuzzleType[] = ["wordsmith", "target", "flow", "sudoku", "codeword", "symscan"];
+const ROOM_GAMES: PuzzleType[] = ["wordsmith", "target", "flow", "sudoku", "codeword", "symscan", "wordslide"];
# scripts/standard-live-check.ts
-const DEFAULT_GAMES: PuzzleType[] = ["flood", "tower", "unblock", "pipes", "target", "wordslide", "wordsearch", "maze", "chain", ...NEW_GRID_GAMES];
+const DEFAULT_GAMES: PuzzleType[] = ["flood", "tower", "unblock", "pipes", "target", "wordsearch", "maze", "chain", ...NEW_GRID_GAMES];
# scripts/screens/word.ts (read by theme-check and no-wrap-check: the old link lands on the Games list, as Cryptogrid's does)
-    { name: "word: game page, Slider Expert", mode: "practice", plain: true, search: { page: "wordslide" }, sizes: ALL_SIZES, waitMs: 900, go: pickLevel("expert") },
+    { name: "word: retired Slider link, Games list", mode: "practice", plain: true, search: { page: "wordslide" }, sizes: ALL_SIZES, waitMs: 900, go: (page) => retiredGameLanding(page, "wordslide") },
```
