# Game motifs (stage 12, PR 1)

One solid silhouette for each of the **108 active games** (main's catalogue less `RETIRED_TYPES`): set B, the style Joe chose
from the motif mock-ups (branch `claude/game-icon-mockups`). The plan is `docs/stage12-game-identity/` on branch
`claude/trusting-turing-fbuu3a` ("Motif" in its README, row 1 of its plan.md).

- **Drawing:** filled shapes on a 24 px grid, no outline, no letters or digits (the name always sits beside it), read at
  16 px, drawn inside 1–23 px. **Fills only**: every part is a `<path d>` in absolute coordinates (no stroke, no
  transform), optionally even-odd for holes, so a canvas can draw it with `Path2D`. Lines are capsules, rotated shapes
  are computed points. Eleven of the twelve mock-ups are kept (their stroked parts redrawn as fills); Mixed Signals'
  is dropped (retired 13 Nov 2026).
- **Source:** `motifs.py` (helpers and one entry per game) writes `svg/<type>.svg`; `bun scripts/game-motifs-build.ts`
  turns them into `src/design/game-motifs/motifs.data.ts` (`--check` proves it is current).
  ```
  python3 -I docs/design/game-motifs/motifs.py
  bun scripts/game-motifs-build.ts
  ```
- **Colour:** the family's: a puzzle's category or an arcade game's group (`src/lib/gameFrame/motif.ts`), as
  `--jz-motif-<family>` (`src/design/tokens.css`). On dark it is the family colour itself; on light pages a deeper ink of
  the same hue, 3.4 : 1 or more on `#F3F4F8` and white (Word `#367DFF`, Number `#1B9552`, Speed `#E05900`, Attention
  `#F700B3`, Pattern `#A959FF`, Logic `#1F937F`, Retro `#08909F`, Action `#FF2929`, Sports `#349532`, Cards `#FF1A67`,
  Strategy `#7E6EFF`); game screens stay dark, so they keep the bright colour in every theme.
- **Drawn by** `GameMotif` (`@/design/components`): `type`, `size` 12–24, decorative, nothing for a game without one.
- **Where:** the score bug (the header's 14 px slot, drawn 16 with a −1 px margin), the round title (1em before the
  category), the intro (in the category dot's place, 14 px), the answer reveal's header (18 px before the name), standings
  (the round winner's game line, 12 px), round results (leading the round's chips, 16 px, both the table and the
  two-player screen), the game page (14 px before its tag), the Daily strip (the Daily results' round list, 14 px before each game's
  name) and Home's featured game (16 px before its name). None grows a box. game-motifs-check proves each.
  The share card keeps each game's tile picture (stage 8's #577 redrew them; Joe, 4 Dec 2026).
- **On tiles (T1):** Joe's note of 4 Dec 2026: not the top-right corner; in the bottom name row, a small logo just to the
  right of the name in the family colour, smaller than the plan's chip. The name keeps its size; a long name ends in an
  ellipsis and the motif stays. Mock-up: `tile-mockup/` (`bun docs/design/game-motifs/tile-mockup/shots.ts`).
- **Contact sheet:** `bun docs/design/game-motifs/sheet.ts` (`sheet-dark.png`, `sheet-light.png`).
- **Redrawn on review (4 Dec 2026):** Joe's rule, each motif reads as its game at a glance and none looks like another at
  16 px. Tilt, Cue Ball, Home Run, Roofbound, Double Take, Matchmaker, Thirteen, Mahjong Solitaire, Strikeout, Top Bins,
  Rally, Gridlock, Tessellate, Shikaku, Box Six and Cryptogrid were redrawn; `bun docs/design/game-motifs/before-after.ts`
  draws them beside their first drawings (`before-after-dark.png`, `before-after-light.png`). game-motifs-check now also
  holds every pair's 16 px coverage under 75 % shared (Double Take and Matchmaker shared 88 % before).
- **Redrawn for the signed looks (24 Dec 2026):** the games whose new look left their old drawing behind: Counterweight
  (weights hanging from a beam), Checkout (the dartboard), Ballpark (an upright rule and its slider), Ascend (coins rising),
  Three Cups (upturned tumblers over the ball), Ball Tracker (a forked run and its buckets), Safe Cracker (a combination
  lock), Hover (the saucer at a gate), Touchdown (the saucer over its pad), Gold Rush (the drill rig), Outpost (a crystal over
  its fort), Tilt (the tray, its walls, marble and hole), Vertigo (the banded ball over the path's slabs) and Ringer (the
  wheel of cups and the ball). Every other motif was held beside its game's new tile and kept.
