# Double Take: differences from the signed pictures

Compared at 390 × 844 and 375 × 667 on Easy, Normal, Hard and Expert, with the win and loss finishes and the box, using
`bun scripts/shots/attention-looks.ts spotdiff`. Most visible first.

1. **The scenes are not painted yet.** Until Codex's files are in `public/attention/spotdiff/` (the spec is in
   `docs/build-dec-2026/assets-needed/attention.md`), each scene is today's code-drawn one. The painted route was tried with
   a stand-in cut from the signed picture (not in the repo): it draws as signed. A scene is painted once its base and all 12
   patches are there; no code changes.
2. **The scenes keep the game's own layout.** The signed harbour has its lighthouse, boat and lantern in other places; the
   changes' places are stored rules, so the painting follows them.
3. **"Next picture" stays**, in gold on the line over the pictures, on the first picture only. The pictures don't show it, but
   the game lets a stuck player move on early (its help says so), and taking it away would change play.
4. **The finishes play over any of the three scenes.** The market's light rises from its front lantern and the camp's from the
   fire; the same two lights look for what was missed.
5. **Every missed difference is lit.** The picture has one; the lamp visits each in turn and rests on the last.
6. **With nine finds** the numbered lamps stand 41 px apart instead of 46, to fit a 375 px screen.
7. **A miss past the allowance** (possible in the game, not in the picture) shows "+1" beside the full row of red dots.
8. **The dots are the picture's own.** The game allows its misses in each picture, so the row starts empty on the second one.
   A round lost by misses on the first picture ends with everything ringed and an empty row; the reveal gives the wrong taps.
9. **The box's words are the stored ones**, and it hangs where the shared layer puts it, a little higher than drawn.

Removed, as the pictures ask: the "Misses" and "Found" chips and the bottom row, the "Picture 1/2" goal line, the panels'
rounded corners and dark edges, the old win flash. No band under the count or the dots. Old rounds with a hidden bonus or a
Done button keep both on the same line; rounds from before the scenes keep their old board.
