# Shikaku · Connected rectangle pairs

**Verdict: OK.** A chain turns a rectangle that fits its number into a wrong one if it can't reach its partner. In the pictured grid the 3 fits upward as well as downward today; chained to the 1, only the downward 3 can work. It reads at a glance and adds no arithmetic, but it is a gentle twist: on many deals the chain only confirms what the numbers already force.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`depthRev 3`):
- A 10 × 11 grid of cream squares with numbers. Drag corner to corner to lay a coloured card; each card holds one number and covers that many squares.
- Cards carry the Logic diamond pip; "Covered n/110" above the board; Undo and Reset below.
- Clean cuts 10: −2.5 per wrong rectangle drawn and removed.

**The upgrade** keeps all of that.
- **New:** a brass chain runs between two chained numbers, with a brass ring round each. It lights gold once the two cards share an edge, and red when a laid card can no longer reach its partner.

## The rule

- Two or three pairs of numbers per grid are chained. The two cards of a chained pair must **share an edge**; touching at a corner does not count.
- Every other rule is today's: one number per card, its area equal to the number, every square covered.
- The board still takes any card that fits its number, as today. The chain only shows red; the card stays until the player takes it back.

**Cut:** nothing. Clean cuts counts real wrong rectangles; it grows to fill the new split.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667](375x667/0-today.png) | [390x844](390x844/0-today.png) |
| 1 | The twist: brass chains join a few pairs of numbers, and the two rectangles of a chained pair must share an edge. Here the 3 is chained to the 1, and the 5 to the 4. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: the 3 runs down its column until it meets the 1, and the 1 fills the square below. The chain lights gold: the two rectangles share an edge. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: the 3 drawn upward. Today the board takes it, a perfect 3 with one number. Chained, it can never touch the 1, and it steals two squares the 8 needs. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: every square covered, one number to a rectangle, and both chains joined. The cards turn gold as today, and the board’s edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the average line. With the 3 drawn upward the 8 had no room left and the 3 never met the 1; the clock ran out with squares bare. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the solution, with both chains drawn where the rectangles meet. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**How the example was made:**
- Drawn on the live intro example (10 × 11, 19 numbers), with real drags.
- Both chains were taken from its solution: the 3 and the 1 meet in their column, and the 5 and the 4 sit side by side at the foot.
- The example already has one answer with today's rules (the generator proves that), so here the chains help rather than decide. **Not proved:** that a chained deal needs its chains.

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | 10 × 7, one chain between two numbers that are near each other. |
| Normal | 10 × 11, two chains, each needed to pick between two shapes that fit. |
| Hard | 10 × 13, three chains, one between numbers several squares apart, so a card must stretch to reach. |
| Expert | 10 × 15, three chains plus **one "apart" chain** (a broken chain): those two cards must **not** touch. |

## Scoring (new stamp `shikakuRev 1`, new key; puzzle standard)

- **Today** (`depthRev 3`): 150 + speed up to 40 (full by 45 s) + clean cuts 10, −2.5 per wrong rectangle drawn and removed.
- **Proposed:** 150 + speed up to 30 + **clean cuts 20**, −5 per wrong rectangle ever drawn (a chained card that misses its partner counts as wrong when removed, as any other).
- **Unfinished:** up to 120 by the share of squares under solution cards, + up to 10 early (at most 130), as today.
- **Older stamps:** `depthRev` 1 to 3 and the legacy deal replay as today. A new key is proposed because `depthRev` is the depth pass's stamp, not Shikaku's own.

## Solver and proof

- `countShikakuSolutions` (`src/lib/duel/shikaku.ts`) gets the chains as a constraint: a branch is cut when a chained card is laid and its partner can no longer touch it.
- A grid is kept only if it has **one answer with the chains** and, on Normal and above, **two or more without them**, so each chain decides something.
- `buildShikaku` (`shikaku.server.ts`) chooses chain pairs from the partition: two cards that share an edge, where at least one of them has a second shape that fits its number but misses the partner. The existing `adjacent` test there already says when two cards touch.

## Multiplayer

- **Seed and moves only:** the seed deals the grid and its chains; the answer is today's card list.
- **Rival progress at a glance:** squares covered (n of 110) and chains joined (n of 2).
- **The first 20 seconds:** the long thin numbers at the edges (the 11, the 5s) go down at once, as today.

## Decisions for Joe

1. **Show a chain red as soon as it can't join, or only at the end?** Recommended: at once, as drawn. It is a rule the player can see, like a card that doesn't fit.
2. **Expert's "apart" chain.** Recommended: yes, as the one new thing on Expert; leave it out if one chain style is plainer.
3. **New stamp key `shikakuRev`.** Recommended: yes, as for `tentsRev`, `lampRev` and `trailRev`.
