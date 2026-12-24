# Gemstone (`matchup`): differences left

Compared with `docs/design/signed-dec-2026/matchup/` at 390x844 and 375x667, second pass, 24 Dec 2026.
Sheets: `docs/design/build-sheets-dec-2026/matchup/` (`look-*.jpg`, `finish-*.jpg`, `box-*.jpg` made by
`bun scripts/shots/signed-compare.ts matchup` on a played run). Drawing code: `src/lib/arcade/matchupCut.renderer.ts`,
`src/puzzles/matchupBox.tsx`.

## Left

1. **"CHARGED ×3" over the tray (Joe's decision).** The shared play-feel layer pops these words and its edge glow over the
   refill tray; the signed pictures have none. It is shared code (`ComboCharge.tsx`) used by other games.
2. **Refill tray on Easy and Normal: three rows (decided by Joe, 24 Dec: stays three).** The signed picture has two. The
   three rows share the signed tray's height, so their gems are smaller. Hard and Expert have the signed two.
3. **Box line without "All 6".** A round can end at 200 with fewer than six chests home, so the line then says
   "2 chests recovered."; at six it is the signed "All 6 chests recovered.". The chest row shows the same.
4. **Win finish replays a last line.** By the time the finish starts the game has already taken the winning line away, so the
   signed swap, cyan beam and fall are drawn over the stored last board, and the board returns to exactly that.
5. **Expert's eighth colour (pearl drop)** and the **desktop arena** are in no signed picture. Drawn in the same style.

## Struck on this pass (the sheets show they match)

- ~~Win finish: the column under the chest does not move.~~
- ~~Win finish: gold arcs later than signed.~~
- ~~Win finish: open chest flatter, its jewels smaller.~~
- ~~Loss finish: tray dims from the first frame.~~
- ~~Loss finish: second light sweep too thin.~~
- ~~Gem facets do not fall in the same places.~~
- ~~Performance box: flatter crystal, jewels with fewer facets.~~
- ~~Board behind the box not dimmed.~~
- ~~Header timer at 0 after a win.~~ It now holds the time left, as signed (the shared round end, 24 Dec).

Dropped on purpose, because a build note beats the picture: green ticks on matched gems, banners and floating words, and
the strip above the board. The score is in the header, not in the game.

Win and loss: 150 or more is the win (Joe, 24 Dec), by the shared `scoreOutcome` on the game's own score.

Not checked here: a live room, and any phone.
