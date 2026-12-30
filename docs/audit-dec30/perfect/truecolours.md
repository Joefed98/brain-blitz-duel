# True Colours · #24 · Speed · Practice only

## Before editing

The interesting decision is when to stop looking for a match and eliminate both the pictures and their colours. Keep that. The deck often rewards recognising the same picture twice. Of 500 Normal decks, 366 repeat at least one card even allowing for reordering. Easy repeats in 370. I saw nine cards running under one rule. Expert leaves an answer disc unused in 100 decks, has no inverted picture in 58, and can never put a word next to an inverted object. The generator uses `else if`. All 40,000 cards still have a unique answer.

On the 390 × 844 Practice page, Play to Go took 3,938 / 4,100 / 4,983 ms. Then the board shows a card back and refuses every grab for 1,700 ms. A miss locks the next useful grab for 800 ms. Opening frame has 6 hit targets including Menu, 2 words, 0 numbers, 0.84% text. Arenas measure 375 × 615, 390 × 792 and 554 × 760 at 1280 × 800. The five physical keys work in order but activating a focused disc through a keyboard click has no handler. A miss marks the answer by colour alone without saying why, and its empty progress slot looks unplayed. The table rebuilds the log and artwork on every animation frame just to move a bar.

The server gives 186.54 vs 198.00 on identical Normal deals, a gap of 11.46. Good takes 950 ms on a match, 1,420 on elimination and misses card 7. Great takes 590 and 890 without a miss. Clean 610/660 and 350/420 both reach 200. Quicker than 700 ms on **every** elimination is already a demanding ceiling for a person. Keep that trial until there are player timings. Seeds 41030–41529 per level. These are scripted comparisons, not observed players.

## Plan

Deal a new revision with distinct cards, both decisions early, bounded runs and every disc in use. Give Hard and Expert reliable inversion practice, including a word beside an inverted object on Expert. Open the first card immediately with a brief turn, preserving the existing first deadline as a grace period. Let skilled players move on early. Show the rule after a miss, handle keyboard activation and move just the time bar while a card is steady. Pair the two rules in the intro, retain the signed object artwork and check the ending with live input and server replay.

## What changed

**Rebuilt the dealer.** The two decisions are still the game. I kept the familiar fixed discs and the signed glass artwork. The server now orders ten matches and ten exclusions, includes both by card three, then builds each clue around a chosen answer. No consecutive answer repeats. The most and least used discs differ by at most two. A deterministic enumeration backs up the shuffle so a deck cannot run out of choices. Two opponents with the same seed see the same ordered cards and positions. Only the server grades.

**New skill** · Learn the fixed row and grab the first answer as soon as the card turns. That saves up to 1.25 s against the round clock without asking a new player to give up reading time. A late or wrong answer loses one card. For the next 600 ms the tray tells you whether both features matched or both were missing. The red and green rings show what you chose and what to look for. A slash keeps a miss distinct from a card still to come, including through the finish.

| Level | Change to the deal | Time per card | Full speed by | 200 via server |
|---|---|---:|---:|---:|
| Easy | Opens on a match, then introduces elimination | 3 s | 900 ms | 500 / 500 |
| Normal | Both decisions early, no run above three | 2.4 s | 700 ms | 500 / 500 |
| Hard | Three clearly oriented upside-down decoys | 2 s | 800 ms | 500 / 500 |
| Expert | Seven discs, three decoys, five word cards, one pairing | 1.6 s | 700 ms | 500 / 500 |

Hard allows 100 ms more for full speed than Normal because each card has a third clue and the row has a sixth object. Its deadline is still shorter. A non-match with one ignored clue would leave at least two answers on Hard and at least three on Expert. Inverted pictures therefore appear only on match cards. Fast players can use that implication. On Expert a decoy can sit beside a word. Its ink matters exactly as a picture's colour would.

**After** · No repeats or unused discs in 2,000 decks. All 40,000 cards have one answer, no run exceeds three and every Hard and Expert deck includes inversion. On every level the 300 ms profile earns 200 on every seed. The first permitted grab succeeds at 450 ms and fails at 449 ms. The first deadline remains 3,900 ms on Normal. Reaction statistics and the reveal count from the visible face even if the player answers before the bar moves. The speed calculation alone grants the first orientation period.

| Normal measurement | Before | After |
|---|---:|---:|
| Play to Go, interleaved median | 6,680 ms | 4,491 ms |
| Earliest valid grab from Go | 1,700 ms | 450 ms |
| Play to first legal move | 8,380 ms | 4,941 ms |
| Longest forced wait, including the opening | 1,700 ms | 800 ms |
| Next legal grab after a hit / miss | 450 / 800 ms | 450 / 800 ms |
| Opening targets, including Menu | 6 | 6 |
| Opening words / numbers / area | 2 / 0 / 0.84% | 2 / 0 / 0.84% |
| Good / great | 186.54 / 198.00 | 186.77 / 198.00 |
| Gap out of 200 | 11.46 | 11.23 |

The initial separate Play-to-Go samples were 3,938 / 4,100 / 4,983 ms before and 4,668 / 7,099 / 9,172 after during a build. The [interleaved repeat](README.md) above gave 6,680 / 7,570 / 4,601 before and 6,223 / 4,101 / 4,491 after. Machine load dominates that variance. The defensible improvement is the **1,250 ms** removed by the first turn. Shared countdown code is unchanged.

The measured gap is 0.23 smaller. The only speed allowance added is on the opening turn. Keep it for the player who is learning the row. Fast, flawless 610/660 and 350/420 profiles both reach 200. A slower elimination still costs speed on each later card. These remain provisional timings pending human results, especially for distinguishing the seven colours. Keep the game in Practice.

**Round length** · On Normal, ten 950 ms matches and ten 1,420 ms eliminations with one wrong tap on card seven take 29.05 s from Go, including the first turn, eighteen ordinary transitions and one loss lock. The clean great run takes 19.80 s. Each was 1.25 s longer before. Even with no reactions faster than the quick thresholds a clean run is 23 / 19 / 21 / 19 seconds on Easy through Expert, comfortably inside the minute.

**Presentation** · A steady face now repaints the fill of one SVG bar. The clock still drives the flip, deadline and reveal. The new desktop tray spans the 554 px column at 1280 × 800, up from 456 px of design width, with the clues at their previous scale. Number keys run left to right. The compact and tall boards keep the full 375 × 615 and 390 × 792. The tile and poster show a valid yellow lamp match and the same five discs. The still shows both decisions, the demo plays two examples of each and a deliberate error, and the reveal distinguishes lost cards from those the clock never reached.

**Feedback** · The live stages already call separate right, wrong, timeout, win and loss cues when their counts advance. Keep one call per outcome and use the same marks with sound off. I checked the code paths and rendered states. Loudness, vibration and low-end hardware performance still need device review.

**Continuity** · `trueColoursRev` 3 only. The original log format, stored corpus and versions 1 and 2 remain in force for older deals. [Profile](../../../scripts/audit/perfect/truecolours.ts) regraded 10,000 synthetic revision 2 runs from the original tree with identical serialised verdicts. The existing revision 1 fixtures also pass. The staged intro is a fresh recording for revision 3 (digest `97bdbbed5defe4b5`), replacing the live example for revision 2 (`029132733fbd4e6c`). No run was recorded over a prior stamp.

## Browser and checks

- **Pass** · The local Practice stage submitted twenty touch choices in a stepped Chromium run at 390 × 844, including taps 4 px from the edge of a button. The server returned 195 for nineteen right, one wrong. The lock named the rule above the card. On Expert at 1280 × 800, mouse, number keys and Enter on a focused disc reached the server together. Four intentional misses gave sixteen right and 87 points. The answer grid showed each wrong choice crossed through beside the solution, including the word cards. No clipped text in the desktop reveal. The first losing box incorrectly labelled 87 points as “Correct”. It now says “Progress”.
- **Pass** · `staged-demos-check truecolours` (34 assertions), `staged-demos-watch truecolours` (reviewed all five clips, 14.1 s), `bottom-clearance-check truecolours` (four browser sizes, intro, live board and reveal). The development recorder timed out loading. The real-time driver missed a flip under load. The repeat used the local production recorder and stepped Chromium clock. The wall-clock opening measurements are separate.
- **Pass** · `truecolours-check`, `truecolours-200-check`, `truecolours-agreed-check`, `repeat-check truecolours-agreed-check` (10/10), `difficulty-check`, `practice-bests-check`, `speed-levels-check`, `round-end-check`, `game-catalogue-check`, `game-guide-check`, `intro-score-text-check`, `design-lint-check`. The first repeat failed the next-card lock assertion. Separating the visible face from the timed window fixed the implementation. The assertion is unchanged.
- **Pass** · `tile-scenes-check`, `game-page-poster-check`, `reveal-palette-check`. Re-exported the two tile sizes and the poster from the same signed photograph. Tool output for this game's keys only. No other tile or palette changed.
- **Pass after a fix** · On a fresh 375 × 667 Expert run the right column and the count of late cards extended past the reveal. The puzzle now fits its 340 px drawing to the available width, and leaves out zero error counts. Replayed the same taps. All twenty cards, both labels and the full key fit in the screenshot. The text probe reported no clipping. No play area or shared frame changed.
- **Pass on the puzzle reveal** · `no-wrap-check "answer reveal (puzzle)"` at 414 × 896, 375 × 667 and 1440 × 900. The untargeted run is marked failed because I stopped it when I saw it would draw the unrelated app screens too.
- **Pass** · `theme-check "answer reveal (puzzle)"` in both themes, `round-max-check`, `no-clock-grade-check`. Theme and no-wrap are supplementary checks of the common puzzle screen. The game-specific runs above use actual True Colours logs.
- **Timeout** · `deal-identity-check` exceeded the runner's 300 s. Rerunning the existing four parts separately. Part 1 passed all 47 comparisons.

## Authorised stamp and count lines

`scripts/truecolours-agreed-check.ts`

```diff
-    ok(p.trueColoursRev === 2 && (p.level ?? "normal") === level, `${name}: a trueColoursRev 2 deal at its level`);
+    ok(p.trueColoursRev === 3 && (p.level ?? "normal") === level, `${name}: a trueColoursRev 3 deal at its level`);
```

`src/lib/duel/practiceStamps.data.ts`

```diff
-  "truecolours": "puzzleScoreRev=3 speedPar=1 trueColoursRev=2",
+  "truecolours": "puzzleScoreRev=3 speedPar=1 trueColoursRev=3",
```
