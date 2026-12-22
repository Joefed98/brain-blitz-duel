# Ball Tracker

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `balltrack` | Puzzles · Logic | `btRev=11` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Logic**  
**Agreed** · 22 December 2026 · delegated review adopted

## Objective

**Agreed** · Route every marble to its own cup. Predict the paddle state left by the preceding marble.

## Keep

**Agreed** · Keep the returning Logic puzzle. A paddle sends a marble in its current direction and then flips. Linked paddles move together both on selection and passage. A bridge carries independent rails.

## Cut

**Agreed** · Leave the retired Arcade steering, boosts, streaks and gold marbles out. Cut the first-Go bonus. A failed run already costs time and can require extra changes.

## Change

**Agreed** · Lock editing while marbles run. After a miss identify the first wrong cup, restore the chosen starting layout, then let the player edit and retry. Two successive arrivals at the same paddle normally go opposite ways.

## Add

**Agreed** · Show the marble order and changes against par. Count a linked pair as one setting. Rivals see best correct deliveries. At the reveal, step through the first divergence.

## Controls

**Trial** · 60 seconds of planning and trials. Select starting paddles by tap or click, then press Go. Every marble follows the shown order.

## Levels

| Status | Difficulty | What changes |
|---|---|---|
| **Trial** | Easy | Three marbles, three paddles, two cups, par 1 |
| **Trial** | Normal | Five marbles, five paddles, three cups, par 2 |
| **Trial** | Hard | Seven marbles and one linked pair, par 3 |
| **Trial** | Expert | Nine marbles, four cups, two linked pairs and a bridge, par 4 |

## Scoring

**Trial** · 150 for all correct in one run, 30 for time and 20 for minimum switch changes across committed runs. Count settings differing from the last submitted start, initially the deal. Free Undo and Reset during planning cannot erase spent changes.

## At time or failure

**Agreed** · Credit the best single Go’s improvement over the unchanged deal, scaled to the remaining marbles. No Go earns zero. Resolve a committed deterministic run using its Go time when input closes.

## Open details

**Agreed** · Enumerate all starting configurations to prove par, accept every solving setup and compare linked flips on the server and both clients. The older arcade versions retain their own rules.

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Knockout  /  Parallel mechanical prediction.
