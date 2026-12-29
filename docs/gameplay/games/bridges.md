# Island Link

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `bridges` | Puzzles · Logic | `bridgesRev=1` `notesRev=1` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Logic**  
**Agreed** · 21 December 2026 · gameplay decision

## Objective

**Agreed** · Connect every numbered island in a single network. Match each island’s required number of bridges and meet every reef’s exact plank total. A double bridge can satisfy two islands while using capacity needed elsewhere. Joe’s revised Hard and Expert layouts below take precedence over the [reef gallery](https://github.com/Joefed98/brain-blitz-duel/blob/6e0f8b9454ac0a0b2fa64b2839ab62542859aaa9/docs/mockups/puzzle-twists-dec-2026/bridges/README.md).

## Keep

**Agreed** · **Network** — Keep the [existing bridge rules](https://github.com/Joefed98/brain-blitz-duel/blob/8b4fba8aa63985c8c986169c7b3a31e3671ec3ab/src/lib/duel/bridges.ts). Connect to the nearest island in the same row or column. No diagonal bridges, passing through islands or crossing other bridges. A pair can carry one or two bridges. Each bridge counts towards both islands. Meeting every number still requires a connected network to win.

**Agreed** · **Feedback** — Keep the numbered brass islands, blue water and wooden bridges. Count down the connections left on each island. A finished island turns green and shows its own number, with no tick; one with too many turns coral. Cars travel across the completed network on a win.

## Cut

**Agreed** · Keep all core connection rules. On Hard, replace the gallery’s perpendicular reef layout with two parallel reefs. Only parallel reefs allow a straight bridge to cross both.

## Change

**Agreed** · **Reef totals** — A line of red and white buoys runs between rows or columns. A single bridge uses one plank on each reef it crosses. A double uses two on each. A partial reef counts only bridges through its marked span. A bridge that misses a reef uses none of its capacity.

**Agreed** · **Placement** — Refuse any change that would exceed even one affected reef’s total. Briefly shake the affected reef, leave the bridge and counters unchanged and charge no accuracy points. Building the wrong combination within capacity is possible and must be corrected. Recalculate all affected counts on removal, Undo or Reset.

**Agreed** · **Finish** — Every island number and every reef total must be exact at the same time, with all islands connected. A reef total is a required number of planks, not simply a maximum.

## Add

**Agreed** · **Counters** — Show used and required planks on each reef. Highlight built crossings where bridges meet the buoy line. Keep the counters legible without exposing the solution.

**Agreed** · **Competition and reveal** — Give every competitor the same puzzle, solved independently. Show rivals’ completed island counts without revealing locations. Reveal the correct network and each reef’s plank allocation after play. Give players straightforward opening connections before the reef choices become critical.

**Agreed** · **Example** — A reef requires four planks. Two doubles in the middle and on the right fill the reef but strand a left island whose only possible connection must cross it. Reserve one plank for the left island, one for the middle and two for the right. On Hard, a long double crossing both parallel reefs would add two to each total.

## Controls

**Agreed** · Drag towards a neighbouring island to build a single bridge. Repeat for a double and again to remove it. Tapping or clicking a bridge also cycles its state. Keep Undo and Reset. Retain existing level clocks.

## Levels

| Status | Difficulty | Grid | Challenge |
|---|---|---|---|
| **Agreed** | Easy | 6 × 6 | Traditional play without reefs. |
| **Agreed** | Normal | 7 × 7 | One full-width reef. Decide where singles and doubles must go. |
| **Agreed** | Hard | 8 × 8 | Two parallel reefs. A long bridge can consume capacity on both at once. |
| **Agreed** | Expert | 8 × 8 | Two full reefs and a third partial reef. Work out which connections affect each total. |

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Completion | 150 | All islands connected, with every number and reef total satisfied. |
| **Agreed** | Speed | 30 | Reward an earlier finish. Full speed within **Trial** 45 seconds on Easy and Normal, 51 on Hard and 83 on Expert. |
| **Agreed** | Accuracy | 20 | Deduct 5 for each distinct incorrect bridge built, down to zero. A refused placement costs time only. |
| **Agreed** | **Total** | **200** | Solve within the full speed target with no incorrect bridges built. |

## At time or failure

**Agreed** · Use the island pair and plank number to identify distinct errors. If a single is required, adding the second plank costs 5. Removing it does not refund the penalty, and rebuilding the same wrong plank does not charge it twice. Preserve this history through Undo and Reset. At expiry, use the existing share of correct bridges less wrong ones for up to 120 plus up to 10 for early progress. Cap at 130.

## Open details

**Agreed** · **Generation and validation** — Use bridgesRev 2. Preserve bridgesRev 1 scoring and replays. Check the bridge timeline on the server. Every deal must have one solution. Above Easy, removing the reefs must leave at least two solutions so the reef clues genuinely matter. Verify that players can solve by deduction. Test long bridges across two reefs, partial reef endpoints, refusal without a penalty and recovery after an incorrect allocation. Prove a human-feasible 200 on every deal.

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Knockout  /  Parallel bridge networks.

**Trial** · Strong Ranked candidate, very good for Rooms, excellent for Knockout and Score Attack. Ranked selection remains open.
