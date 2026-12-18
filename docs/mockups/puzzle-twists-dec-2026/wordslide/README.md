# Slider · Limited row locks

**Verdict: OK.** Padlocks become something to spend, so locking a row the moment it reads a word can be the wrong move. On the pictured board DALLY lights up after one slide; today you lock it for free, here it costs one of two padlocks and freezes the row every par slide needs. It bites less on Normal, where the fewest-slides line often needs no padlock; it does more on Hard and Expert.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`wordSlideRev 6`, levels `wordSlideRev 7`):
- Five brass-ringed cryptex drums of letter tiles. Swipe a row sideways or a column up and down, with wrap-around.
- A row that reads a word turns gold, and the padlock beside it lights up. Locking is free and can be undone. A locked row never slides, and columns roll past it.
- **Joe's final-row swap (kept):** once every row but one reads a word, two tiles in the last row can be swapped (a move, like any slide).
- Moves, par and Words above the board; Undo and Reset below. Par is the proven fewest slides.

**The upgrade** keeps all of that, drawn the same way.
- **New:** a brass padlock tray over the drums with the padlocks still to spend ("2 padlocks left"). A spent padlock goes dark with a red bar across it.
- The padlocks beside the rows stay where they are today. With the tray empty, an unlocked row's padlock stays dim.

## The rule

- Each level gives a set number of padlocks for the round. Locking a row spends one.
- Opening a locked row is still allowed (the row slides again), but **the padlock is not given back**.
- Every other rule is today's: only a row that reads a word can lock, and a column rolls past locked rows.
- **The final-row swap is kept.** Today it opens when four rows are *locked*. With fewer padlocks than rows, it opens when every row but one *reads a word*, locked or not. The server checks those rows are words, as today.
- **Expert only, linked columns:** two marked pairs of columns are joined by a brass bar. Rolling one rolls its partner the same way.

**Cut:** nothing. There is no points-only extra today: par moves already counts real slides.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667](375x667/0-today.png) | [390x844](390x844/0-today.png) |
| 1 | The twist: padlocks are scarce. On Normal two padlocks wait in the brass tray for the whole round, and a padlock that shuts is spent, even if the row opens again. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: seven slides in, no row reads a word yet and both padlocks are still in the tray. One roll of the last column down makes all five words at once. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: column 3 down makes DALLY, and today’s free padlock shuts on it. Here that spends one of two on a word the answer drops, and columns 0, 3 and 4 must now skip row 4. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: eight slides, on par, and both padlocks never left the tray. The drums click shut as today, and the board’s edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the average line. DALLY was held, then let go, but its padlock stayed spent; the last one shut on FILMS, another word the answer drops, and the clock ran out. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the solution, solved on par with both padlocks unspent. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**How the example was made:**
- Drawn on the live intro example (5 × 5, par 8; words WOMBS, CAROL, SHAVE, HALED, FITLY), played with real swipes and padlock taps.
- The par line (r4−, c0−, c3+, c3+, r2−, r1−, r0−, c4+) was found by a two-way search over free slides. It is 8, the stored par, and spends no padlock.
- DALLY after c3+ and FILMS later were found by listing every row word one slide away along that line.
- With DALLY locked, a search found **no finish within six more slides** (a seven-slide search ran out of memory, so "no finish within par" is not proved).
- The padlock count is not proved to matter on this board; a built deal would be picked so that it does (see Solver).

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | 4 × 4, padlocks unlimited, as today. The tray shows "∞". |
| Normal | 5 × 5 with two padlocks. **New:** choosing which words deserve one. |
| Hard | 6 × 6 with one padlock. **New:** most rows must be made together, not one at a time. |
| Expert | 7 × 7 with one padlock, plus **linked columns**: two pairs of columns roll together, so a roll that fixes one column can break its partner. |

## Scoring (new stamp `wordSlideRev 8`, puzzle standard)

- **Today** (`wordSlideRev` 3 and later): 150 + speed up to 35 (full by 33 s) + par moves 15.
- **Proposed:** 150 + speed up to 30 + **par moves 20** on the replay's move count against the stored par. Undo and Reset count as moves, as today; locks stay free (they cost padlocks, not moves).
- **Unfinished:** today's solver-distance credit (`wordSlideRev 5`), at most 130.
- **Older stamps:** `wordSlideRev` 0 to 7 replay as today. The replay ignores a lock token past the padlock count on `wordSlideRev 8` only.

## Solver and proof

- `wordSlideDistance` (`src/lib/duel/wordSlideDistance.server.ts`) proves today's par over free slides. It knows nothing of locks.
- **New:** a lock-aware search over (grid, locked rows, padlocks left), with a lock as a free step allowed only on a word row (`checkWordSlideRow`), and Expert's column pairs in the move list.
- A deal is kept only if the lock-aware par is reached within the level's padlocks, and on Hard and Expert only if a line with **more** padlocks would be shorter (so the limit really matters).
- The server replay (`replayWordSlide`) counts padlocks spent; a lock past the limit is ignored. The phone greys the padlocks the same way.

## Multiplayer

- **Seed and moves only:** the seed deals the grid; the answer is today's token log (slides, `L` locks, `S` swaps).
- **Rival progress at a glance:** words made (n of 5) and padlocks left.
- **The first 20 seconds:** short rows already near a word give words early, as today.

## Decisions for Joe

1. **Is a padlock spent for good once it shuts?** Recommended: yes. If opening a row gave it back, the cap would only limit how many rows are held at once, and the DALLY trap would cost nothing.
2. **Final-row swap with few padlocks.** Recommended: open it when every row but one *reads a word*, locked or not, so it still works with two padlocks.
3. **Easy keeps unlimited padlocks.** Recommended: yes, as your brief says, so Easy stays today's game.
