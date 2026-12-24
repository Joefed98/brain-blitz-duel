# Gemstone (`matchup`): differences left

Compared with `docs/design/signed-dec-2026/matchup/` at 390x844 and 375x667 on 24 Dec 2026.
Sheets: `docs/design/build-sheets-dec-2026/matchup/` (`390-play-finish.jpg`, `375-play-finish.jpg`, `box.jpg`,
`desktop-1280x800.jpg`). Drawing code: `src/lib/arcade/matchupCut.renderer.ts`, `src/puzzles/matchupBox.tsx`.

Most visible first.

1. **Refill tray on Easy and Normal: three rows, the signed picture and the note say two.** The game shows (and pays
   refill points on) three previews on those levels, so hiding a row would change play. The three rows share the signed
   tray's height, so their gems are smaller (about 22 px instead of 34 px at 390 wide). Hard and Expert match. Needs
   Joe's word: keep three rows, or draw two and leave the third unseen.
2. **Combo words over the tray.** The shared play-feel layer still pops its "CHARGED ×3" words and edge glow over this
   board; the signed pictures have none. It is shared code, so it was left alone.
3. **Win finish, column under the chest.** Signed: the chest starts one row up at frame 1 and the board drops as it
   leaves. Build: the chest settles into the bottom row over the stored last board (the finish begins once the game has
   already removed it), so the pieces above do not move.
4. **Win finish, timing of the gold arcs.** Signed strip has the first arc at 45 %; the build's chest opens at 45 % and
   its arcs run at about 55 to 85 %. The end picture is the same.
5. **Win finish, open chest.** Vector-drawn: its jewels are smaller and its rim is flatter than the signed render.
6. **Loss finish, refill tray.** Dims from the first frame; signed keeps it bright for the first frame (about 0.2 s).
7. **Loss finish, second light sweep.** Signed sweep at 62 % is four rows deep; the build's is two to three rows deep.
8. **Gem facets.** Same shapes, colours and light; small facet lines inside each gem do not fall in the same places.
9. **Performance box facets.** Crystal frame drawn as vectors: the same outline and colours, flatter shading inside
   each facet, and the small jewels have fewer facets.
10. **Expert's eighth colour (pearl drop)** is not in any signed picture; it is drawn in the same style.
11. **Desktop arena.** No signed picture. The goals and chests are in the side panel, as before, and the frame ends at the
    foot of the screen.

Dropped on purpose, because a build note beats the picture: green ticks on matched gems, banners and floating words, and
the strip above the board. The score is now in the header, not in the game.

Finishes and box: played in the real app through the shared round-end sequence, each end reached by a played run
(`scripts/shots/round-ends/matchup.ts`), and laid beside the signed pictures in `finish-*.jpg` and `box-*.jpg` by
`bun scripts/shots/signed-compare.ts matchup`. Win and loss: 150 or more is the win (Joe, 24 Dec), by the shared `scoreOutcome` on the game's own score.

Seen in the real app: a Normal round can score 200 with two of the six chests home, so the win can end with grey chests in the
row; the signed picture has all six. The box's line is the stored one ("280 of 240 gems"; signed "All 6 chests recovered."),
and the board behind the box is not dimmed (signed: slightly).

Not checked here: a live room, and any phone.
