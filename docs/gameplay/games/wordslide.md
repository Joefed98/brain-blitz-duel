# Slider

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `wordslide` | Puzzles · Word | `puzzleScoreRev=3` `speedPar=1` `wordSlideRev=6` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Word**  
**Agreed** · 21 December 2026 · gameplay decision

## Objective

**Agreed** · Make every horizontal row a valid British English word within 100 seconds. The key decision is which completed words to protect while other rows still need to move. The [limited-lock gallery](https://github.com/Joefed98/brain-blitz-duel/blob/6e0f8b9454ac0a0b2fa64b2839ab62542859aaa9/docs/mockups/puzzle-twists-dec-2026/wordslide/README.md) shows the starting point for the changes.

## Keep

**Agreed** · **Competition** — Give every player the same starting grid, rules and par. Players solve independently.

## Cut

**Agreed** · Remove the separate Undo action, including its button and keyboard shortcuts. Players can already slide back for the same move cost.

**Agreed** · Remove unlimited locking above Easy. Keep individual letter swaps unavailable during ordinary play.

## Change

**Agreed** · **Reversing a move** — Slide back for one move. On Expert, reversing either linked column moves both back together for one move. Repeating a legal last-row swap also costs one move. A reverse column slide uses the rows unlocked now. If the player changed the locks, different letters may move and the earlier layout may not return.

**Agreed** · **Locks** — Only valid words may be locked. A locked row stays fixed, and vertical slides skip it. Locking spends one padlock for the round. Unlocking is allowed and never refunds it. Locking and unlocking do not cost moves. Show the remaining padlocks and disable new locks when none remain.

**Agreed** · **Decision** — A word such as DALLY can appear after one slide. Protecting it may stop a later column shift from completing several rows at once. The player can release it, but the padlock is gone.

**Agreed** · **Last row** — When exactly one row remains unsolved, allow a swap of any two letters within it. All the other rows must read as valid words, whether locked or unlocked. Count each swap as one move. This preserves a way out of difficult endings despite the reduced padlock supply.

## Add

**Agreed** · **Linked columns on Expert** — Mark two pairs with a visible link. Sliding either member moves both in the same direction. Show the connection before the player acts.

## Controls

**Agreed** · **Movement** — Swipe or drag a row sideways or a column vertically. Letters wrap around. Each slide counts as a move. Keep the words, moves and par visible. Highlight valid rows and make their padlocks available.

**Agreed** · **Reset** — Tap Reset once to request it and again to confirm. A confirmed reset restores the starting grid and costs one move. The clock keeps running, earlier moves still count and spent padlocks stay spent.

## Levels

| Status | Difficulty | Grid | Padlocks | Challenge |
|---|---|---|---|---|
| **Agreed** | Easy | 4 × 4 | Unlimited | Learn how rows wrap and columns skip completed locks. |
| **Agreed** | Normal | 5 × 5 | 2 | Choose which words to protect. |
| **Agreed** | Hard | 6 × 6 | 1 | Arrange multiple rows together. |
| **Agreed** | Expert | 7 × 7 | 1 | Manage two linked pairs of columns. |

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Completion | 150 | All rows are valid words. |
| **Agreed** | Speed | 30 | Award only on completion. |
| **Agreed** | Move efficiency | 20 | Full credit at or below the frozen par. |
| **Agreed** | **Total** | **200** | Finish at or below par within the full speed target. |

**Agreed** · At or below the frozen target earns all 20 efficiency points. A better route never lowers the award or changes a played deal.

## At time or failure

**Agreed** · An unfinished board scores up to 130 for verified progress.

## Open details

**Agreed** · Allow **one build session for this game** to find exact par, including precomputed solutions. If the minimum is still unproved, freeze a verified best-known par for the deal. Replay the legal route before accepting it. Label the target “Par”.

**Agreed** · **Replay check** — The [earlier replay rules](https://github.com/Joefed98/brain-blitz-duel/blob/8b4fba8aa63985c8c986169c7b3a31e3671ec3ab/src/lib/duel/wordSlide.ts) count Undo as one move. Preserve this for existing rounds. Use a new gameplay version for rounds without Undo.

**Agreed** · Validate the route under real lock limits, wraparound shifts, linked columns and last-row swaps. Check recovery after spending both padlocks and resetting. The old scramble length alone cannot establish a minimum.

**Agreed** · [Scramble reference](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/duel/wordSlide.ts#L15-L20) · reviewed source.

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Knockout  /  Parallel word grids and row locks.

**Trial** · Strong candidate for Ranked and Knockout, excellent for Score Attack and Weekend Cup, good for Rooms.
