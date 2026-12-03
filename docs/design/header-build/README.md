# The header build (stage 2a, 30 Nov 2026)

The live round's header, version B at 52 px (Joe's choice, design record `docs/design/header-line-mockups/`), in the real app.

## What the header is now

- **52 px in every state** (it was 60). Only the live round's header (`data-header-layout="label"`); the intro's header (lane B's) is untouched.
- **Top left, one quiet label:** a short slim line in the category colour (2 × 14 px, `--category-accent`, 4 px before the motif), the game's motif (14 px) and the name (13 px regular, `--jz-text-3`, one line, an ellipsis if too long). The line is the **only category colour in the header**: the tall left-edge stripe is gone, and so is the category dot (the live header never drew it; the Cabinet panel on a computer and the intro keep theirs).
- **Under the label, the round line (18 px, inside the 52):** in a room's arcade round the race strip at one width in every state (204 px at 375, 219 px at 390, so it never jumps when Overcharge starts); "FINAL ROUND" ahead of it in the final round with only your own dot; nothing in practice, the Daily or a room puzzle (its final round: the tag alone).
- **Right:** the score big and gold with its fine fill line; nothing under a live score. Overcharge: "Double points · 6s" in gold in the sub-line, the line glowing, no pill. Practice arcade: a cyan tick (`--jz-cyan`) at your best on the line (none before a first best); practice puzzles: "Best 132" in quiet text; a room puzzle: the room place ("2nd"); the Daily arcade: the score only; the Daily puzzle: nothing. The menu is 36 × 44.
- **Timer:** the bar along the bottom (default); the ring 28 px and the chip 44 × 8 px in the header.
- Dropped from the header: the player card, the difficulty mark, "Round n of N" / "2/6", the category dot and word, "Practice" / "Daily" wording.

## Where it lives

`src/components/frame/FrameLabel.tsx`, `HeaderLine.tsx`, `header-line.css`, `src/lib/gameFrame/motif.ts` (stage 12 fills `MOTIFS`; until then the game's tile picture), `raceStripFeed.ts` (the store stage 3's PR 2 feeds the strip through), `RaceStrip.tsx` (`final` shows your own dot alone), `ScoreBug.tsx` / `score-bug.css` (the faces, the cyan tick, the Overcharge sub-line), `PhoneShell.tsx` (the header's markup), `ArenaGamePanel.tsx` (an optional `strip` row for a computer's panel).

## Shots

`shots/` holds the 25 states at 375×667 and 390×844, dark and light (100 WebP, 0.9 MB), `<state>-<size>-<theme>.webp`, drawn through the room harness with the app's real CSS and components (the strip fed through `setRaceStripFeed`, Overcharge through the real `overchargeFrame`). `shots/measurements.json` has every box measured on the same page. Game screens keep their dark tokens in the light theme (`tokens.css` `:root[data-theme="light"]:has(.game-screen)`), so puzzle states look the same in both; the arcade ones differ only where the game's own art moves.

| # | State | # | State |
|---|---|---|---|
| 01 | Room arcade, 6 players (Apex) | 14 | Final round (Apex): your own dot |
| 02 | Room arcade, 2 players (Breaker) | 15 | Final round, a score game (Breaker) |
| 03 | Room arcade, 16 players (Apex) | 16 | Final round with Overcharge (Apex) |
| 04 | Room arcade, long name (Rainbow Bridge) | 17 | Ring timer, 28 px |
| 05 | Room puzzle (Box Six) | 18 | Chip timer, 44 × 8 px |
| 06 | Room puzzle, long name (Don't Break the Chain) | 19–24 | One game from each family: Word (Nucleus), Number (Operator), Speed (Ascend), Attention (Eagle Eye), Pattern (Pipeline), Logic (Box Six) |
| 07 | Practice arcade, with a best (Apex) | 25 | Room puzzle, two players (the opponent line) |
| 08 | Practice arcade, no best yet | | |
| 09 | Practice puzzle, with a best (Box Six) | | |
| 10 | Practice puzzle, no best yet | | |
| 11 | The Daily, arcade (the harness has no Daily arcade run: this is the same face, a score and no best) | | |
| 12 | The Daily, puzzle (nothing in the score slot) | | |
| 13 | Overcharge (Breaker) | | |

What the measurements show in all 100 draws: header 52 px; the category line 2 × 14 px at x = 16, nothing else coloured by category, no tall stripe, no dot; the menu 36 × 44; the strip 204 / 219 px wide where it is drawn (shorter only beside the ring or the chip, or behind "FINAL ROUND"); the line clear of the score and of the bar; Overcharge's sub-line 2.5 px above the bar; no name cut at either size. State 25 (a one-on-one room) keeps the opponent's name and score in the place line, as before; a very long opponent name ends in an ellipsis there.

## Boards: none smaller

`board-sizes.md` / `.json` (`bun scripts/shots/header-build-boards.ts`): every board measured on this branch against today's. 70 are larger by 4–8 px, the rest the same, none smaller (the three cells that read smaller are measurement wobble that `main` shows too; the table explains it). Apex at 375×667: 317 × 591 today, 321 × 599 now.

## Check lines this changes: proposals for Joe

See `check-proposals.md` (the same text is in the PR). Lane C's four `feel-*-check` lines pass unchanged: they use fixed boxes standing in for a 60 px header, not the real header.
