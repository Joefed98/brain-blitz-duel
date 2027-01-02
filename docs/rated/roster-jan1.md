# The Ranked roster (1 January 2027)

Joe's choice. **Ranked deals these games and no others.** Every other game stays as it was in rooms, the Daily, tournaments and
Practice. The list has fifty places: 49 are filled, and the 25th puzzle place is held for Word Thief, which is not in yet.

**The one list is `RANKED_ROSTER` in `src/lib/duel/rankedRoster.ts`.** This page explains it; the code reads only the list.

## To add or remove a game

1. Put its id on its category's line in `RANKED_ROSTER` (ids: `src/lib/duel/gameNames.ts`), or take it off.
2. Add its name to `JOES` in `scripts/roster-moves-check.ts` and a row below.
3. Run `bun scripts/roster-moves-check.ts`.

A game must be dealt to be in Ranked: one in `RETIRED_TYPES` or `PRACTICE_ONLY_TYPES` is not. `RANKED_OUT_TYPES` (`catalogue.ts`) still
works: a game in it is out of Ranked whatever the roster says, so one can be rested without losing its place. Code asks `isRanked(type)`, never the list.

## The games, and how each is played live later

**Nothing live is built here. In Ranked every game is played side by side until its live mode exists.** The last column is for the
live server work that follows (`docs/live/`).

- **Live race:** both on one course at the same time.
- **Live versus:** both on one board, against each other.
- **Attack:** each on their own board, and what one does well lands on the other.
- **Side by side only:** both play the same deal apart, as now, and the scores are compared.

### Puzzles: 24, and one place held

| Game | Id | Category | Live later |
|---|---|---|---|
| Roundabout | `letterwheel` | Word | Side by side only |
| Strikeout | `strikeout` | Word | Side by side only |
| Swapword | `swapword` | Word | Side by side only |
| *Word Thief, when it joins* | `wordthief` | Word | Live versus |
| Exact | `target` | Number | Side by side only |
| Counterweight | `balance` | Number | Side by side only |
| Ballpark | `numline` | Number | Side by side only |
| Ascend | `numhunt` | Speed | Side by side only |
| Bonk | `whack` | Speed | Side by side only |
| Labyrinth | `maze` | Attention | Side by side only |
| Matchmaker | `pairmatch` | Attention | Side by side only |
| Common Ground | `commonground` | Attention | Live versus |
| Pipeline | `pipes` | Pattern | Side by side only |
| Tessellate | `blockparty` | Pattern | Side by side only |
| Trio | `trio` | Pattern | Live versus |
| Gridlock | `unblock` | Pattern | Side by side only |
| Crowns | `queens` | Logic | Side by side only |
| One Match | `onematch` | Logic | Side by side only |
| Shikaku | `shikaku` | Logic | Side by side only |
| Colour Flood | `flood` | Logic | Side by side only |
| Safe Cracker | `safe` | Logic | Side by side only |
| Box Six | `sudoku` | Logic | Side by side only |
| Mosaic | `nonogram` | Logic | Side by side only |
| Minefield | `minesweeper` | Logic | Side by side only |
| Regions | `fillomino` | Logic | Side by side only |

### Arcade: 25

| Game | Id | Category | Live later |
|---|---|---|---|
| Hover | `hover` | Retro | Live race |
| Breaker | `breaker` | Retro | Side by side only |
| Rally | `rally` | Retro | Live versus |
| Blockzone | `blockfall` | Retro | Attack |
| Pinball | `pinball` | Retro | Side by side only |
| Meteor | `snake` | Retro | Side by side only |
| Wavefront | `wavefront` | Retro | Side by side only |
| Cue Ball | `pool` | Sports | Live versus |
| Curl Champ | `curling` | Sports | Live versus |
| Downhill | `downhill` | Sports | Live race |
| Slipstream | `slipstream` | Sports | Live race |
| Puck Rush | `puckrush` | Sports | Live versus |
| Apex | `racing` | Sports | Live race |
| Free Cell | `freecell` | Cards & Board | Side by side only |
| Summit | `tripeaks` | Cards & Board | Side by side only |
| Grappler | `swing` | Action | Live race |
| Moon Climb | `ricochet` | Action | Live race |
| Orbit | `orbit` | Action | Live race |
| Vertigo | `vertigo` | Action | Live race |
| Swerve | `swerve` | Action | Live race |
| The Storm | `storm` | Joulz (rated under Action) | Attack |
| The Divide | `divide` | Joulz (rated under Action) | Live versus |
| Gemstone | `matchup` | Strategy | Side by side only |
| Coral Pop | `bubble` | Strategy | Side by side only |
| Circuit Duel | `circuit` | Strategy | Live versus |

### For the live work

- The server rules for two players on one field exist, switched off, for Rally, Puck Rush, Blockzone, Cue Ball and Curl Champ
  (`docs/live/state-dec30.md`). None exist for the other live versus games, The Storm, or any of the live races (the race code there is Hundred Metres, which is not on
  the roster).
- **Two earlier answers to settle first.** `docs/live/decisions-dec30.md` number 8 keeps Cue Ball and Curl Champ out of *ranked* live, and
  number 6 is friendly matches only for the first month. This page lists both games as live versus. Joe decides which stands when
  their turn comes.

## What a smaller roster changes

**How a match picks its games.** Still three games from three different categories. The categories now hold from 2 to 9 games, so they
are drawn by how many games they hold, not evenly. An even draw would deal Free Cell in about 30 of every 100 All arcade matches and
Grappler in 9. Now:

| Choice | Games | A game's chance of being in a best of 3 |
|---|---|---|
| Mixed | 46 | 6 to 7 in 100 |
| All puzzles | 24 | 9 in 100 (Logic) to 16 in 100 (Speed) |
| All arcade | 25 | 11 to 16 in 100 |

Rooms, the Daily and tournaments draw exactly as before. Mixed leaves Number out, as it always has, so Exact, Counterweight and Ballpark
come up only in All puzzles.

**One-category matches** are all switched off today. If they are opened, one with too few games for the match is not offered: in a best of 3
that is Speed and Cards & Board (two games each). It opens by itself once the roster has enough.

**Ratings.** A player has a rating for Puzzles, Arcade and each of the 11 categories; there is none for a single game. Every category keeps
at least two games, so every rating can still move. Nothing earned is changed or hidden.

**A match already dealt** keeps its games, is played to the end and is rated as dealt. The roster is read only when a match is dealt.

**Recorded opponents.** A recorded run is offered only if every game in it is on the roster. Runs are kept 14 days, so for about the
first two weeks there are fewer to offer, and a player who finds nobody live can wait the full minute more often. A room's run is its first three
games that are in Ranked, so rooms give fewer runs from now on too.

**Mastery.** A game that left keeps its stars, average, scores and place, on the player's own list and their friends'. Its page no longer says
"Play Ranked" or asks for a score it can't give; it says "Not in Ranked right now. What you earned stays yours." Proven and Master are
not asked for there. Master wins part-way to three are kept, and count again if the game comes back on the same version.

**Not changed:** seasons (they close on the Joulz Rating, not on games), King of the Hill (any playable game with Expert), game of the day
and week, the weekly challenges (every ranked one can still be done), best moments and match history.

## One Match

It was practice only. It is now dealt like any game: in rooms, the Daily, tournaments and friend challenges of several games, as well as
Ranked. Logic goes from 17 dealt games to 18. Its rules, scoring and stamp (`oneMatchRev` 2) are unchanged. Its pictures and sounds
are still fetched the first time it is opened, not with the app's download.

## The games that left Ranked: 55

Nucleus, Interlock, Double Take, Forage, Chroma Lines, Skid, Heave, Lightbender, Polypotions, Bomb Defusal, Topsy-Turvy, Don't Break the Chain,
Turntable, High Rise, Swish, Flightpath, Mahjong Solitaire, Home Run, Top Bins, Five Hands, Crazy Golf, Touchdown, The Reactor, Outpost, Tempo, Spacewalk,
Tents and Trees, Lamplighter, Iron Wall, Roofbound, Rainbow Bridge, Fission, Tilt, Ball Tracker, Lookout, Word Thief (its place is held), Tenfall, Pull!, Gold
Rush, Integer Pyramid, Trail, Checkout, Loopline, Island Link, Kakuro, Three Cups, Snap, Night Shift, Hundred Metres, Charge & Bank, Round Trip, Landing Lights,
Codebreaker, Blueprint, Untangle. Rummy Rush was already out.

Check: `roster-moves-check`.
