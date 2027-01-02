# The Storm

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `storm` | Arcade · Joulz | `puzzleScoreRev=3` `speedPar=1` `stormRev=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).

> **Changed 2 Jan 2027** (the difficulty pass, `stormRev` 4): four hits a storm on Easy, three on Normal and Hard, two on Expert. Each storm
> starts calmer and builds. Survived 80, Gold cells 90, and Untouched is 30 for being in at the end of the last storm, less 6 for each hit. **Trial.** Where it differs from
> the record below, this is what rooms deal. [The page](../../arcade-standard/storm.md) has the proofs.

**Arcade · Joulz**  
**Agreed** · 21 December 2026 · gameplay decision

## Objective

**Changed, 26 Dec 2026 (stormRev 3, three storms; for Joe's play test)** · The 90 seconds are three storms of 30, each led by its own kind of threat and fiercer than the last. Hits are counted for each storm (3 on Easy, 2 on Normal and Hard, 1 on Expert). Struck out, a player waits only for the next storm: everyone comes back together at 0:30 and 1:00 with full hits. Survived pays 90 (30 a storm), gold 90 (3 for each of 30 cells, most of them where a strike is about to land) and Untouched 20. Places go by the score, then the longer time survived. The figures and the placing below are stormRev 2's.

**Agreed** · Survive the same storm as everyone else. Last player standing wins. Use survival time for placement and keep the personal score out of 200. This is the first agreed Joulz game.

## Keep

**Agreed** · **Timing.** Five stages of 18 seconds each, 90 seconds in total. Increase pressure through shorter gaps, faster threats and tighter combinations. The final 18 seconds combine familiar hazards into the hardest readable sequence.

**Agreed** · **Threats.** Keep lightning strikes, electrified rows and columns, expanding shockwaves, closing rings with safe pockets, sweeping walls with openings and moving electrical projectiles. Warn before every hazard. Show the safe lanes, pockets and gaps clearly.

**Agreed** · **Fairness.** Use identical seeded hazards, speeds, warnings and gold-cell opportunities for every competitor. Never aim a threat at an individual or let a rival remove a cell. Check that combinations leave a reachable way through.

## Cut

**Agreed** · Remove close-call points and extra power-ups. Keep dodge feedback.

## Change

**Agreed** · Surviving all 90 seconds beats any elimination. If everyone is eliminated, the longest verified survival time wins.

**Agreed** · When players survive equally long, including multiple full survivors, compare individual scores. Equal survival time and equal score mean a draw. Use simulation time for survival, independent of packet arrival.

**Trial** · For example, a player who survives 90 seconds with 140 points beats one eliminated at 89 seconds with 170. If two players survive the full storm, gold collected and the untouched bonus decide their order.

## Add

**Agreed** · **Risk.** Keep 20 gold cells. A player can leave a safer line to collect one. Keep the sound and visual feedback for a genuine last-moment dodge, at most once per threat. Remove all close-call points. No extra power-ups.

**Agreed** · Show visible rival sparks that cannot collide. Make the player’s spark unmistakable. Fade rivals near it so warnings remain clear. Eliminated sparks burst and disappear. Show a live remaining-player count and let eliminated players spectate. On TV, make it easy to follow a field of 16 narrowing to the final two and the winner.

## Controls

**Agreed** · Drag anywhere to move the spark relative to the finger. Keep the spark visible away from the thumb. Use the arrow keys on desktop. Retain the movement speed cap and server replay of inputs.

## Levels

| Status | Difficulty | Hit that eliminates | Challenge |
|---|---|---|---|
| **Agreed** | Easy | Fourth | Longer warnings and forgiving openings |
| **Agreed** | Normal | Third | All threat types and introductory combinations |
| **Agreed** | Hard | Third | Faster sequences and overlapping threats |
| **Agreed** | Expert | Second | Tighter movement and complex combinations |

## Scoring

| Status | Component | Rule | Maximum |
|---|---|---|---|
| **Agreed** | Survival | Proportional to verified time alive, full after 90 seconds | 140 |
| **Agreed** | Gold cells | 2 per cell, up to 20 cells | 40 |
| **Agreed** | Untouched | Complete all 90 seconds without taking a hit | 20 |

**Agreed** · **Maximum 200** — Survive untouched and collect all 20 cells. The earlier 100 survival and 40 close-call points become 140 survival. Gold and untouched awards stay unchanged. A hit rules out 200 but does not prevent winning. Individual performance still counts in score-based events under their existing rules.

## At time or failure

**Agreed** · **Hits.** Keep brief protection after contact, currently **Trial** 1.3 seconds in the development version. A player reaching the hit limit is eliminated and retains earned points. Survivors can continue to 90 seconds even after their last rival falls.

## Open details

**Trial** · **Why change the score?** In the [development report](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/docs/arcade-standard/storm.md), the Elite bot on 12 Normal deals had a median of 71 and survived 0 of 12 while seeking close calls. Avoiding that tactic raised its median to 144 with 7 of 12 survivals. These are previous bot results. Test the revised score and difficulty with players.

**Agreed** · **Still to test** — Verify that 200 remains reachable on every deal, that Easy is approachable and that the final stage is demanding without impossible overlaps. Check phone readability with 16 sparks, the visibility of the last two survivors, spectating, simultaneous eliminations, and contacts or pickups exactly at expiry. Test whether gold remains worth pursuing when survival decides placement.

## Mode fit

**Trial** · **Ranked tiebreak** · Priority  /  **Best fit** · Last-player-standing Room finale  /  Same storm, survival time decides.

**Trial** · Exceptional for Room finales and Knockout. Priority candidate for Ranked tiebreaks. Excellent for Weekend Cup and strong for Score Attack. No regular Ranked roster place is assumed.
