# The in-game header line, third round: two versions for Joe to choose by eye (stage 2a, 30 Nov 2026)

Mock-ups only, no app code. Drawn on the live app (real CSS, Archivo, the charge bar, the approved score bug, the strip's own dots) by
`scripts/shots/header-line-mockups.ts` with `header-mock-lib.ts`. **144 mock-ups** (18 states × 375×667 and 390×844 × dark and light × two
versions), each measured (`report.json`): the header is the version's height, nothing overlaps or is cut, the name is never truncated, the
menu stays 36×44, and nothing in the strip or the labels takes a tap. **No board gets smaller anywhere** (`board-sizes.md`).

Sheets: `sheet-A-*` and `sheet-B-*`, each in two parts (`a`: rooms, practice and the Daily, states 1–12; `b`: Overcharge, final round and timer looks, 13–18),
at both sizes, dark and light. Single shots are in `shots/` (`A-` or `B-` first). Game screens stay dark in the light theme, so the header is the same.

## The new layout

- **The name is a quiet label**, top left: a 14 px motif and 13 px regular text in `--jz-text-3`, one line, "…" if too long. It is 13 px or more everywhere
  and never wraps. "Don't Break the Chain" (146 px) and "Rainbow Bridge" (112 px) fit whole in the 204 px beside the score (states 4 and 6).
- **The race strip** is on the row under the label, 18 px tall. **It is 204 px wide at 375 and 219 px at 390, in every state** (was 157 / 172):
  it runs from the left margin to 8 px short of the widest the score block ever gets (Overcharge's sub-line). I held it at that width, not stretched
  to 237 / 252 when there is no Overcharge, so it never jumps when Overcharge starts. In the final round "FINAL ROUND" (77 px) sits ahead of it and the
  strip is 119 / 134 px (your own dot only, as Joe set). With the Ring or Chip look it stops 8 px short of the timer: 149 / 157 px (ring), 141 / 149 px (chip).
- **16 players** (state 3): dots of 8 px (yours 13 px) spread across the 204 px do not bunch when the racers are at least about 4 % of the track apart; a real
  pack closer than that overlaps, the leader over the others and you always on top.
- Unchanged: the score big and gold on the right with its fine fill line, the charge bar along the bottom, the category stripe (now spanning the label and the
  strip's rows). Overcharge's "Double points · 6s" is still in the score's sub-line (gold, the line glowing) and the strip keeps all its rivals beside it.
- Dropped as before: the player card, difficulty, "Round n of n" and "2/6", the dot and category word.

## Version A: 60 px, the freed space going to a longer strip

The label at y 9, the strip row at y 28–46, the bar at y 54. Nothing else changes: **0 of 166 screens measured change their board.**

## Version B: 50 px, the freed height going to the boards

The label at y 3, the strip row at y 21–39, the bar at y 44; the score's number takes a 24 px line (was 30) so its Overcharge sub-line clears the bar.
**The smallest height that fits cleanly is 50 px** (`scripts/shots/header-height-sweep.ts`, the busiest state, both sizes): at 48 px the Overcharge score block
touches the bar; at 50 it clears it by 0.5 px (tight; **52 px gives 2.5 px of air** and costs 2 px of board). The menu button is 36×44 inside the header (its
bottom 1 px passes the bar's end, which is not tappable). **No board is smaller; the boards gain** (`board-sizes.md`):
arcade worlds on 40 of 72 screens (7 to 10 px taller, up to 6 px wider; the rest are as wide as the screen already or as tall as their design allows) and
puzzles on 31 of 94 screens (up to 10 px taller). Apex at 375×667: 317×591 today and in A, **322×601 in B** (own row: 305×569); at 390×844 it is 390×727
in all three (width-limited). Hover's practice round ends in seconds, so its B row is not measurable. The build would also need the places that hard-code 60
px to follow (see the check-line table), which the mock does not exercise; sizes are CSS-only here.

## Joe's other answers

2. **Long names:** the one-line label replaces the old shot 6 (a two-line 15 px name, which was cut when the icon narrowed it). "Don't Break the Chain" and "Rainbow Bridge" are shown whole.
3. **Practice puzzles:** quiet "Best 132" text (state 9); none before a first best (state 10). Arcade practice keeps the cyan tick (state 7; none before a first best, state 8).
4. **`--jz-cyan`** (`#22E4FF` dark, `#006A7A` light) for the tick: confirmed.
5. **Chip look:** 44 × 8 px, so it reads as a bar (state 18). The ring is 28 px (state 17).

## Check lines this would later change (proposals; nothing is changed here)

| Check and line | Before | After |
|---|---|---|
| `safe-area-screens-check.tsx` 381–384 | each room case names its round text ("Round 2 of 6", "Round 3 of 7", "Final round") | the text goes; `long` stays only as the arcade-or-puzzle flag |
| same, 531–535 (side panel), 551–552 (header) | the context line must end "Round n of N", uncut (#539 proposes "FINAL ROUND" on the final round) | no round text; the label whole on one line, never truncated at 375 or 390; "FINAL ROUND" whole on the final round |
| same, header geometry (the name's `lines` and size rules; 553–555's 8 px gaps) | the name is one line or two for a long name, 13–19 px | one line, 13 px regular, "…" allowed only past the room (no active name needs it at 375); the gaps judge the strip row and the sub-line |
| `theme-check.tsx` 638 | the intro's `.game-frame-dot` colour | unchanged unless the intro header also loses the dot (Lane B's) |
| `score-bug-check.tsx` 93–121 (mine) | context faces "Best n", the place, "Daily n" | a practice tick; practice puzzles "Best n" (quiet); room arcade nothing under the score, room puzzle the place; the Daily nothing |
| **Only if B is chosen:** `presentation-geometry-check.tsx` 283 (CSS regexp `height: 60px`), 305 (`HEADER_AT = inset + 60`) | the header is 60 px; the arena slot starts at inset + 60 | 50 |
| B: `arcade-play-check.ts` 472–476 (`HEADER_ROW_PX = 60`) | the header row is 60 px | 50 |
| B: `safe-area-screens-check.tsx` 557–562 (the arena slot at `top + 60`, the goal line at `header.y + 60`) | 60 | 50 |
| B: `room-practice-parity-check.tsx` 105–175 (the "60px header" text and boxes), `play-control-clearance-check.tsx` 108 (the model's 60) | 60 | 50 |
| B (Lane C's): `feel-combo-check.tsx` 61–62, `feel-edge-check.tsx` 55, `feel-final-check.tsx` 57, `feel-surge-check.tsx` 58 (header `h: 60`, play area at y 60) | 60 | 50 |

## Questions for Joe

1. **A or B?** B gives the boards up to 10 px and costs a header 10 px shorter that is tight in Overcharge; A keeps today's 60 px and a longer strip.
2. If B: **50 px (tight) or 52 px (2.5 px of air)?**
3. Is the strip right at a constant 204 / 219 px, or would you rather it stretched when there is no Overcharge?

The build (my follow-up PR) waits for your choice and for #535 and #539 to be on main; stage 3's PR 2 then feeds the strip.
