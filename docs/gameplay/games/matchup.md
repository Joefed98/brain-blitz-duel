# Gemstone

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `matchup` | Arcade · Strategy | `matchupRev=15` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Arcade · Strategy**  
**Agreed** · 21 December 2026 · gameplay decision

## Objective

**Agreed** · Plan the next drop and earn powerful gems by making shapes deliberately. Keep the satisfaction of a large combination while making the consequences of a swap easier to anticipate.

## Keep

**Agreed** · **Objectives** — Collect the displayed colours, break ice and bring treasure chests to the bottom. Clear a gem in a frozen cell once to crack the ice and again to break it. A swap involving ice needs to form a line. Clear beneath a chest to lower it, or swap it with a neighbouring gem when the gem makes a valid match. Chests cannot be matched or destroyed by a blast. Keep the current sequence of up to six chests, one at a time.

**Agreed** · **Competition** — Each player starts with the same board, goals and fixed refill order per column. Swaps determine how quickly each queue advances. Keep independent play and server replay.

## Cut

**Agreed** · Remove universal Overcharge, separate points for big lines and ice, and cascade multipliers. Keep the tactical benefit of clearing obstacles.

**Agreed** · Automatic cascades cannot create new special gems. Existing special gems can still set each other off.

**Agreed** · Leave sideways gravity out of the agreed game. Keep vertical refills predictable throughout the round.

## Change

**Agreed** · **Stage 1** — Include every individual player-made special in the shape table, the visible refill preview, stones and chest decisions. Show exactly which previewed gems earned refill credit after each swap.

**Agreed** · **Stage 2** — Enable the five special-pair effects below once players can predict individual effects. Define the result of an unlisted pair before enabling combinations.

**Agreed** · Only a shape made directly by the player’s swap creates a special. The larger combined shape earns the Jackpot. This supersedes the earlier gallery proposal to remove all specials.

| Status | Shape made directly | Special | Effect |
|---|---|---|---|
| **Agreed** | Four in a straight line | Bomb | Clear a 3 × 3 area. |
| **Agreed** | Five in a straight line | Cross | Clear its row and column. |
| **Agreed** | T shape | Star | Clear both diagonals. |
| **Agreed** | L shape | Star | Clear both diagonals. |
| **Agreed** | L or T with a line of at least five in the same shape | Jackpot | Clear every gem of its colour plus its row and column. |

## Add

**Agreed** · **Visible refills** — Show a read-only preview above every column. The bottom preview gem falls first into the deepest available gap. Keep incoming stones visible on the harder levels. Stones block their cell and cannot form matches. Clear a line directly beside one horizontally or vertically to break it.

**Agreed** · **Example** — Three adjacent columns have blue gems next in their queues. Clear a horizontal line that leaves one gap in each column. The three blues drop into the top row together, form a natural match and count towards the refill award. They cannot create a special during that cascade.

**Agreed** · **Special combinations** — Deliberately swap two adjacent special gems to combine them. A player can use a Bomb immediately to free a chest or manoeuvre a Cross alongside it for a larger clear.

| Status | Swapped pair | Effect |
|---|---|---|
| **Agreed** | Bomb + Bomb | Clear a 5 × 5 area. |
| **Agreed** | Bomb + Cross | Clear three rows and three columns. |
| **Agreed** | Cross + Star | Clear the row, column and both diagonals. |
| **Agreed** | Star + Star | Clear multiple parallel diagonals. |
| **Agreed** | Jackpot + Bomb | Turn gems of the Jackpot colour into Bombs, then detonate them. |

## Controls

**Agreed** · **Board and timing** — 90 seconds on a 7 × 8 board. Drag a gem to its neighbour or select two neighbours in turn by tap or click. Match three or more of the same colour in a row or column. Gems fall down into gaps. Allow cascades to settle before the next swap.

## Levels

| Status | Level | Colours | Preview per column | Starting ice | Hint and challenge |
|---|---|---:|---:|---:|---|
| **Agreed** | Easy | 5 | 3 | 5 cells | Hint after 3 seconds. |
| **Agreed** | Normal | 6 | 3 | 10 cells | Hint after 5 seconds. |
| **Agreed** | Hard | 7 | 2 | 18 cells | No hints. Stones on the board and in queues. |
| **Trial** | Expert | 8 | 2 | 14 cells (18 before 2 January 2027) | No hints. More stones. |

## Scoring

| Status | Component | Maximum | What counts |
|---|---|---:|---|
| **Trial** | Colour objectives | 60 | Meet the displayed colour targets. |
| **Trial** | Treasure chests | 50 | Bring chests to the bottom row. |
| **Trial** | Gems cleared | 50 | Count cleared gems, including those cleared by specials. |
| **Trial** | Visible refill cascades | 40 | Count incoming gems visible before the swap that fall in and form a natural match during that swap’s cascade. A blast alone does not qualify. |
| **Agreed** | **Total** | **200** | Meet all four recalibrated targets. |

**Trial** · These are `matchupRev 17`'s maximums (2 January 2027, the difficulty pass). `matchupRev 16` kept the agreed 65, 65, 40 and 30.

## At time or failure

**Agreed** · Credit the last legal committed cascade once. The final swap boundary and the order of simultaneous clears remain open.

## Open details

**Trial** · **Tuning** — Full marks on Easy, Normal, Hard and Expert take 5, 5, 4 and 4 colour goals, two chests on every level, 280, 220, 185 and 165 cleared gems, and 38, 20, 10 and 8 refill gems (`matchupRev 17`; 260, 240, 200 and 180, and 32, 24, 12 and 8 on `matchupRev 16`). Check the impact of Jackpot + Bomb when Stage 2 is built and test deliberate queue reading against rapid swaps on identical deals. Verify that every level has a human-feasible route to 200 without Overcharge and that the preview remains readable on small phones.

**Agreed** · Settle unlisted special pairs, the number of diagonals for two Stars, effect origins, overlapping clears, handling of stones caught in explosions and simultaneous shapes. Test how to count each eligible gem once. Define the last legal swap and how its cascade finishes at expiry. Issue a new gameplay stamp and preserve historical scoring and replays.

**Agreed** · **Gravity decision** — Astra preferred marked swaps that pull gems sideways or down, letting a player route a chest around a blocker. Its alternative was a visible refill queue. The [gravity mockup](https://github.com/Joefed98/brain-blitz-duel/blob/bca5e099f0f91dd889b113686616082e7288203a/docs/mockups/signature-2-dec-2026/matchup/frames/gravity-try.webp) showed one row falling left. The [18 December gallery notes](https://github.com/Joefed98/brain-blitz-duel/blob/bca5e099f0f91dd889b113686616082e7288203a/docs/mockups/signature-2-dec-2026/matchup/design.md) record that a second queue at the side had little room on a phone and that arrows obscured the gems. The revised design keeps the top preview and downward gravity. A legal sideways chest swap still lets a player change its column.

**Trial** · If players still cannot explain refill credit, test 70 for gems cleared in place of 40 for clears plus 30 for refills. Check whether rapid swapping dominates.

**Agreed** · The old gameplay layer without specials is superseded. Retain the signed art and layout.

## Mode fit

**Trial** · **Ranked** · Very strong  /  **Best fit** · Score Attack  /  Parallel boards. Possible visible stones sent to a rival’s queue.

**Trial** · Very strong Ranked candidate and excellent for Rooms, Weekend Cup and Knockout. Exceptional Score Attack potential. A future interactive option could send a visible stone into a rival’s queue. That attack is a separate proposal.
