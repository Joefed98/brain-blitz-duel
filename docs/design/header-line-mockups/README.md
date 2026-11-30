# The in-game header line: mock-ups for Joe's approval (stage 2a, 30 Nov 2026)

Mock-ups only: no app code changes. They are drawn on the live app (real CSS, Archivo, the charge bar, the approved score bug and the race
strip's own dots) by `scripts/shots/header-line-mockups.ts` and `header-mock-lib.ts`. **Joe's rules: the header is 60 px in every state, and no
board gets smaller.** All 72 mock-ups were measured (`report.json`): the header is 60 px, no world moves, nothing overlaps or is cut, the
menu button stays 36×44, and the strip and labels take no taps.

Open the sheets: `sheet-a-*` (rooms, practice, Daily: states 1–12) and `sheet-b-*` (Overcharge, final round, timer looks: states 13–18), at
375×667 and 390×844, dark and light. Single shots are in `shots/`. Game screens stay dark in the light theme (the light theme reaches only the
navigation), so the header is the same in both; only the timer bar's track and the page behind the sheet differ.

## What the header shows

- **Keep:** the game name with its small motif icon (the game's tile today; stage 12's per-game motif replaces it), the category stripe (the thin
  colour line at the left), the score (the gold number with its fine fill line toward 200), the five-colour charge bar, and the race strip (rooms
  only, in the header line, 18 px tall: **157 px at 375, 172 px at 390**).
- **Only when they apply:** during Overcharge, "Double points · 6s" in gold in the score's sub-line, the fill line glowing, nothing beside the
  number and no pill; in the final round, #539's gold FINAL ROUND label (in the strip's row) and its fine gold line under the header.
- **Dropped:** the player card (mine and the 1v1 opponent's), difficulty, "Round n of n" and "2/6" (the round title says it), the category dot
  and word, and "Practice" / "Daily" wording. Nothing in the header changes height: the old context line's 16 px is now the strip's row.
- **Practice only:** no strip; a small cyan tick on the score's fill line marks your best on that game (no tick if there is none yet).

## Joe's four answers, in the mock-ups

1. **Strip widths, re-measured with "2/6" gone** (the strip needs about 120 px to show rivals):

   | State | Strip at 375 / 390 | Rivals |
   |---|---|---|
   | Room arcade round (1–4), Overcharge (13) | 157 / 172 px | all of them (2, 6 and 16 players drawn; at 16 the dots shrink to 7 px) |
   | Final round (14, 15, 16): "FINAL ROUND" ahead of the strip | 72 / 87 px | none: your own dot only (below the 120 px rule, and it keeps the final round's suspense); a score game shows your dot placed by your own score |
   | Ring look, smaller (17) | 149 / 157 px | all of them |
   | Chip look, quieter (18) | 141 / 149 px | all of them |

   Rivals do fit during Overcharge: the line on the left is unchanged, the sub-line is on the right (state 13). They do not fit in the final round
   beside the FINAL ROUND label; that is the one place the rule drops them.
2. **Puzzles** show the name, the timer and the room place ("2nd": your standing going into the round; nothing under it). A puzzle room's strip
   could not show rivals' progress: the server learns of a puzzle only when it is submitted (`submitted_round`), a puzzle's progress is private
   (drafts stay on the phone) and sharing it would show how far someone is through a puzzle, so stage 3 could feed only "finished" pings, which
   the finished strip already shows. So the place stays (states 5, 6). A long name takes two 14 px lines beside the icon, never cut (state 6:
   "Don't Break the Chain"; in a room arcade round "Rainbow Bridge" shrinks to 13–14 px on one line, state 4).
3. **Ring and Chip, quieter** (states 17, 18; the header stays 60 px): the ring is **28 px** (was 48) with a 2.3 px stroke, the chip a **44×14 px**
   pill (was 72×30); both keep the five colours. They sit in the centre column, so the strip stops 8 px short of them (widths above). The bar,
   the default, needs none of this.
4. **The best tick uses `--jz-cyan`** (`src/design/tokens.css`: `#22E4FF` on dark, `#006A7A` on light). I could not read stage 4's dashed best mark (it
   is not on main), so please confirm it is the same token.

## Practice puzzles (no live score): how to show the best

State 9 (A): the fine line alone with the cyan tick, consistent with the arcade games. State 10 (B): "Best 132" in quiet text where the score would be.
**I recommend B**: with no number or fill beside it, a bare tick reads as a stray line. A first-time player sees nothing in either.

## Board sizes

`board-sizes.md` (and `board-sizes.json`) is stage 3's 72-screen table. **The strip on its own row shrinks 43 of 72 screens; the mock-up changes
0 of 72.** No board gets bigger than today (the header stays 60 px). Leaving the own row gives back about 12 px across and 21 px down on the 43
screens it shrank: Apex at 375×667 is 317×591 today, 305×569 with the own row, **317×591 in the mock-up** (+12×+22 back).

## Check lines this would later change (proposals for Joe; nothing is changed here)

| Check and line | Before | After |
|---|---|---|
| `safe-area-screens-check.tsx` 381–384 (the cases' `long:`) | each room case names its round text: "Round 2 of 6", "Round 3 of 7", "Final round" | the text goes; `long` stays only as the arcade-or-puzzle flag it also is |
| same, 531–535 (the panel) | the side panel's context must end "Round n of N" (Lane B's #539 proposes "FINAL ROUND" on the final round) | no round text at all; "FINAL ROUND" whole on the final round |
| same, 551–552 (the header) | the header context must end "Round n of N", uncut | no context text; the name beside its icon uncut; on the final round "FINAL ROUND" whole; the strip within its 157 / 172 px and 8 px clear of the score block |
| same, 553–555 (the 8 px gaps) | the left half stays 8 px from the timer | the same rule, now judging the strip's row too (it ends at x 173 at 375 with the bar timer) |
| `theme-check.tsx` 638 (the intro's `.game-frame-dot`) | the dot's colour is checked in the intro header | unchanged unless the intro header (Lane B's) also loses the dot |
| `score-bug-check.tsx` 93–121 (mine, for my own code) | the context faces: "Best n", the place, "Daily n" | a practice tick instead of "Best n"; a room arcade round shows nothing under the score, a room puzzle the place; the Daily nothing |

## Questions for Joe

1. Practice puzzles: A (tick on the fine line) or B (quiet "Best 132")? I recommend B.
2. Is `--jz-cyan` the token stage 4's best mark uses?
3. The ring at 28 px and the chip at 44×14 px: right weight, or smaller still?

After approval: stage 3's PR 2 (the strip in the header) and my Overcharge header code follow, once #535 and #539 have merged; the strip's own
22 px row (from #534) goes in my PR.
