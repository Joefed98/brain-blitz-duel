# The in-game header: the design record (stage 2a, Joe's choice of 30 Nov 2026)

**Chosen: version B at 52 px, with a constant strip width.** The name and its motif are a quiet label at the top left, the race strip is on the row
under it, the score is on the right, the five-colour charge bar runs along the bottom. Joe chose 52 px over 50: it gives "Double points · 6s" 2.5 px
of air above the bar on every phone for 2 px of board. The mock-ups below are drawn on the live app by `scripts/shots/header-line-mockups.ts` with
`header-mock-lib.ts` (`--layout=B --height=52`); this folder is docs only, no app code.

## The header, as chosen

| Part | Spec |
|---|---|
| Height | **52 px** in every state; the charge bar's 4 px sits at y 46 |
| Name and motif | top left, one line: a 14 px motif and 13 px regular text in `--jz-text-3`, "…" if too long, never wrapped, never below 13 px. "Don't Break the Chain" (146 px) and "Rainbow Bridge" (112 px) fit whole |
| Race strip | rooms only, 18 px tall on the row under the label, **204 px wide at 375 and 219 px at 390 in every state**, so it never jumps when Overcharge starts |
| Score | big and gold on the right with its fine fill line toward 200, as approved; nothing under a live score; menu button 36×44 |
| Overcharge | "Double points · 6s" in gold in the score's sub-line, the fill line glowing, nothing beside the number, no pill; 2.5 px above the bar (measured, 375 and 390) |
| Final round | "FINAL ROUND" (77 px) ahead of the strip, whose width is then 119 / 134 px (your own dot only, a score game's dot placed by your own score), plus the fine gold line under the header |
| Timer looks | the bar is the default. Ring 28 px; Chip 44 × 8 px. They sit in the centre, so the strip stops 8 px short of them: 149 / 157 px (ring), 141 / 149 px (chip) |
| Practice | no strip. Arcade: a cyan tick on the score's fill line at your best (`--jz-cyan`, `#22E4FF` dark, `#006A7A` light; none before a first best). Puzzles: quiet "Best 132" in `--jz-text-3` (none before a first best) |
| Rooms, puzzles | name, timer and the room place ("2nd"); no strip (a puzzle's progress is private, so nothing could be fed) |
| The Daily | arcade: the score; puzzle: nothing on the right |
| Dropped | the player card, difficulty, "Round n of n" and "2/6", the category dot and word, "Practice" / "Daily" wording |
| Kept | the category stripe (a 3 px line spanning the label and the strip's rows) |

All 72 mock-ups (18 states × 2 sizes × dark and light) were measured (`report.json`): the header is 52 px, nothing overlaps or is cut, the name is never
truncated, the menu is 36×44, and nothing in the strip or the labels takes a tap. The states: room arcade rounds with 6, 2 and 16 players and a long name,
room puzzles (also a long name), practice arcade and puzzle with and without a best, the Daily (arcade, puzzle), Overcharge, the final round (course and
score games), final round with Overcharge, and the Ring and Chip looks.

## Files

`sheet-a-*` (rooms, practice, the Daily: states 1–12) and `sheet-b-*` (Overcharge, final round, timer looks: 13–18), at 375×667 and 390×844, dark and
light; single shots in `shots/` (`B-<state>-<size>-<theme>.webp`). All images are WebP (quality 80, about 1.5 MB in all). Game screens stay dark in the light theme, so the header is the same in both.
`board-sizes.md` / `.json` is the board table at 52 px. `considered/board-sizes-A-and-B50.md` keeps version A (60 px) and version B at 50 px as a table only (their images were dropped to keep the repo small; the tool regenerates them: `--layout=A` or `--layout=B --height=50`).

## Board sizes at 52 px

`board-sizes.md`: stage 3's method over the 36 arcade games and the 47 puzzles at both sizes. **No board is smaller anywhere.** The strip on its own
row (#534 as built) shrinks 43 of 72 arcade screens; at 52 px **40 of the 70 measured arcade screens gain** (7 to 8 px taller, up to 5 px wider; the rest
are already as wide as the screen or as tall as their design allows) and **31 of 94 puzzle screens gain** (up to 8 px). Apex at 375×667: 317×591 today,
305×569 with the own row, **321×599 at 52 px**; at 390×844 it is 390×727 in all three. Hover's practice round ends before it can be measured at 52 px.
The sizes are CSS-only in the mock; the build moves the places that hard-code 60 px (below).

## The build, and the check lines it changes (proposals for Joe until the build PR)

The build PR (the label, the strip in the header line, the 52 px header, the strip's own 22 px row removed) starts once #535 and #539 are on main;
stage 3's PR 2 then feeds the strip its racers. Every line below changes as shown, in that PR, and is shown before and after there for Joe.

| Check and line | Before | After |
|---|---|---|
| `safe-area-screens-check.tsx` 381–384 | each room case names its round text ("Round 2 of 6", "Round 3 of 7", "Final round") | the text goes; `long` stays as the arcade-or-puzzle flag |
| same, 531–535 and 551–552 | the context line must end "Round n of N", uncut (#539 proposes "FINAL ROUND" on the final round) | no round text; the label whole on one line; "FINAL ROUND" whole on the final round |
| same, the name's lines and size rules; 553–555 | the name is one line or two, 13–19 px; 8 px gaps left half to timer | one line, 13 px regular, never truncated at 375 / 390; the gaps judge the strip row and the sub-line |
| same, 557–562 | the arena slot at `top + 60`, the goal line at `header.y + 60` | 52 |
| `presentation-geometry-check.tsx` 283, 305 | the CSS regexp `height: 60px`; `HEADER_AT = inset + 60` | 52 |
| `arcade-play-check.ts` 472–476 | `HEADER_ROW_PX = 60` | 52 |
| `room-practice-parity-check.tsx` 105–175, `play-control-clearance-check.tsx` 108 | the "60px header" boxes and text | 52 |
| `theme-check.tsx` 638 | the intro's `.game-frame-dot` colour | unchanged unless the intro header also loses the dot (Lane B's) |
| `score-bug-check.tsx` 93–121 (mine, for my own code) | "Best n", the place, "Daily n" | the practice tick; practice puzzles quiet "Best n"; room puzzle the place; nothing else under the score |
| **Lane C's, only these lines:** `feel-combo-check.tsx` 61–62, `feel-edge-check.tsx` 55–56, `feel-final-check.tsx` 57–59, `feel-surge-check.tsx` 58 | stand-in boxes under a 60 px header: header `h: 60`, stage / arena at `y: 60` (arena `h: 551` / `607` / `591`) | header `h: 52`, stage / arena at `y: 52`, heights 8 px taller; nothing else in lane C's files changes, and the build PR says which lines it touched |
