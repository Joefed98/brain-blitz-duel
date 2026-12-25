# Gemstone (`matchup`): differences left

Compared with `docs/design/signed-dec-2026/matchup/` at 390x844 and 375x667, second pass, 24 Dec 2026.
Sheets: `docs/design/build-sheets-dec-2026/matchup/` (`look-*.jpg`, `finish-*.jpg`, `box-*.jpg` made by
`bun scripts/shots/signed-compare.ts matchup` on a played run). Drawing code: `src/lib/arcade/matchupCut.renderer.ts`,
`src/puzzles/matchupBox.tsx`.

## Left

1. **"×3 CHARGED" stays, small (Joe, 24 Dec: hide it only if the tray's glow alone shows the charge).** It does not: the tray
   lights for refill credit, not for a long cascade. Over 161 solved deals the tray was dark at 3 % (Easy), 7 % (Normal), 16 %
   (Hard) and 24 % (Expert) of charges, and it also lights on 9 to 19 % of ordinary swaps. The signed picture has no words.
   The word is now 18 px (was up to 46), on one line, on the seam between tray and board, off every gem, for its 1.2 s. The
   same goes for the words at ×5, ×8 and ×12. The faint edge glow round the screen is unchanged.
2. **Refill tray on Easy and Normal: three rows (decided by Joe, 24 Dec: stays three).** The signed picture has two. The
   three rows share the signed tray's height, so their gems are smaller. Hard and Expert have the signed two.
3. **Box line without "All 6".** A round can end at 200 with fewer than six chests home, so the line then says
   "2 chests recovered."; at six it is the signed "All 6 chests recovered.". The chest row shows the same.
4. **Win finish replays a last line.** By the time the finish starts the game has already taken the winning line away, so the
   signed swap, cyan beam and fall are drawn over the stored last board, and the board returns to exactly that.
5. **Expert's eighth colour (pearl drop)** and the **desktop arena** are in no signed picture. Drawn in the same style.

## Struck on the polish pass (third pass, 24 Dec; the sheets show they match)

- ~~Board frame flat and square cornered.~~ Rounded, bevelled gold on a dark base, with a faceted stud at each corner.
- ~~Velvet almost black at the foot at 375x667.~~ It is lit as signed: brightest at the upper left, falling away to the right and the foot.
- ~~Gem rims and facet lines soft.~~
- ~~Colour targets small and high over their counts.~~
- ~~Performance box 5 px too high and narrower; crystal faces, jewels, bezels and button flatter than signed.~~
- ~~A faint undimmed strip of velvet under the board behind the box.~~

## Struck on the second pass (the sheets show they match)

- ~~Win finish: the column under the chest does not move.~~
- ~~Win finish: gold arcs later than signed.~~
- ~~Win finish: open chest flatter, its jewels smaller.~~
- ~~Loss finish: tray dims from the first frame.~~
- ~~Loss finish: second light sweep too thin.~~
- ~~Gem facets do not fall in the same places.~~
- ~~Performance box: flatter crystal, jewels with fewer facets.~~
- ~~Board behind the box not dimmed.~~
- ~~Big combo words across the refill tray; a second, red ×n floating over it.~~ The word is small and off the gems; the red
  figure is gone.
- ~~Header timer at 0 after a win.~~ It now holds the time left, as signed (the shared round end, 24 Dec).

Dropped on purpose, because a build note beats the picture: green ticks on matched gems, banners and floating words, and
the strip above the board. The score is in the header, not in the game.

Win and loss: 150 or more is the win (Joe, 24 Dec), by the shared `scoreOutcome` on the game's own score.

Not checked here: a live room, and any phone.
