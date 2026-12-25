# Matchmaker · Earned peeks

**Verdict: OK.** Good memory now earns something you spend: a peek at one row. When and where to spend it is a real choice (a peek on a row you just turned is legal and wasted), though a small one; it is better than the gold-pair race and the streak, which only paid points.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`pairRev 5`):
- Thirty cards in five columns with the pink lattice backs; the board shows face up for its first 3 s.
- Pills under the board: Misses, Streak and Gold (the gold pair's 30 s window).
- Gold pair 15 (matched in the first 30 s after the preview) and streak up to 5.

**The upgrade** keeps the board, the backs, the faces, the 3 s preview and the Misses pill.
- **Gone:** the Streak and Gold pills, and the gold star on the gold pair's cards.
- **New:** a Peek pill beside Misses in the same row, with two eye slots that light gold as peeks are earned.
- **New:** a peeked row is outlined gold and shows today's own card faces for 1 s.

## The rule

- Today's 3 s preview stays.
- A **clean match** (a match with no miss since your last match, or since the start) earns one peek.
- You hold **at most two**. A clean match with two held earns nothing.
- To peek: tap the Peek pill, then a row. The row turns face up for 1 s, then back. A peek is not a turn and never costs a miss.
- Every other rule is today's.

**Cut:** the gold pair (15) and the match streak (up to 5). Both paid points for things the player already does.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667](375x667/0-today.png) | [390x844](390x844/0-today.png) |
| 1 | The twist: today’s 3 s preview stays. A clean match (no miss since your last one) earns a peek: tap Peek, then a row, and it turns face up for 1 s. Hold two at most. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: two clean matches have filled the hand, so spend one now on the bottom row, untouched since the preview. Held, the next clean match would earn nothing. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: after two misses along the top row, a peek on that same row. Legal, but it shows four cards turned over seconds ago. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: all fifteen pairs, two peeks spent where nothing had been turned. The cards show their faces as today, and the board’s edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the average line. Peeks spent on rows already known, misses piled up in the bottom half, and the clock ran out with five pairs left. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): every pair found, with the peeks used and the memory misses counted. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**How the example was made:**
- Drawn on today's live intro example (the 30-card deal), played with real presses (`source/live/games/pairmatch.ts`).
- The peeked rows show today's own card faces, captured from the same deal during today's 3 s preview, so every face is the real card under it (bottom row: red square, pink circle, yellow circle, green triangle, yellow triangle).
- The peek counts follow the rule from the presses shown. Nothing here needs proving: the board has one layout.

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | 8 pairs. A peek shows the whole board for 1 s; no row to choose. |
| Normal | 15 pairs, hold two, a row of your choice (as pictured). |
| Hard | 18 pairs, **hold one**: a second clean match is wasted unless the first peek is spent, so timing matters on every match. |
| Expert | 21 pairs, hold one, and a peek is earned only by a **memory match** (the second card is one you had turned before), not a lucky first look. |

## Scoring (new stamp `pairRev 6`, puzzle standard)

- **Today:** finish 150 + speed up to 30 (full by 60 s, plus the 3 s preview) + gold pair 15 + streak up to 5.
- **Proposed:** finish 150 + speed up to 30 (unchanged) + **clean memory 20**, −2 per memory miss: a miss on a card whose partner had already been seen (today's `pairMemoryMisses`, already used on Hard and Expert). Peeks score nothing themselves; they only save misses.
- **Unfinished:** 8 a pair (less the misses past today's free ones) + up to 9 early (at most 130), as today without the gold pair and streak.
- **Older stamps:** `pairRev` 1 to 5 replay as today, gold pair and streak included.

## Solver and proof

No solver: the board has one layout. The server replays the flip log as today (`decodePairFlips`, `replayPairs`, `pairDepthReplay`):
- a peek is a new token in the flip list (the row), legal only when the replay has a peek in hand;
- clean matches, peeks held and memory misses (`pairMemoryMisses`) are all counted from the log.
- **The 200 proof:** a flawless memory run (the driver's solve) has no memory miss and reaches 150 + 30 + 20 through the server replay on every dealt deal.

## Multiplayer

- **Seed and moves only:** the seed deals the cards; the answer is today's flip list with peek tokens.
- **Rival progress at a glance:** pairs left, as today.
- **The first 20 seconds:** the 3 s preview, then the first clean matches earn the first peeks.

## Decisions for Joe

1. **Peek size.** A row (pictured) or a column? **Recommend a row on Normal** (five cards, easy to scan); a column of six on Hard.
2. **Hand size.** Hold two (pictured) or one? **Recommend two on Normal, one on Hard and Expert** (as in Levels).
3. **Clean match.** Any match with no miss since the last one (pictured), or only a memory match? **Recommend the simple rule on Easy to Hard** and the memory match on Expert.
