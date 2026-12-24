# Rainbow Bridge (`inkbridge`): differences left

Compared with `docs/design/signed-dec-2026/inkbridge/` at 390x844 and 375x667 on 24 Dec 2026.
Sheets: `docs/design/build-sheets-dec-2026/inkbridge/` (`390-play-finish.jpg`, `375-play-finish.jpg`, `box.jpg`,
`desktop-1280x800.jpg`). Drawing code: `src/lib/arcade/inkRainbow.renderer.ts`, `src/puzzles/inkBridgeBox.tsx`.
New look for `inkRev` 19 only; older rounds keep their own painter.

Most visible first.

1. **Performance box numerals.** Signed: tall serif figures. Build: the app's one font (Archivo), narrowed to the same height
   and width, with the same gold and engraved edge.
2. **Pot width follows the game's own mouth.** Normal matches the signed picture. Easy's mouth is 110 px, so its pot is wider
   and squat; Hard and Expert are narrower (48 and 42 px). The lip is where the coin is caught, so it was not faked.
3. **A fourth button while a coin falls.** "Drop again" is part of the game, so it appears next to Release, in the same round
   navy style, only while a coin is falling. The signed picture shows three buttons.
4. **Birds are 52 px wide, signed 63.** They are drawn exactly to the box the coin hits.
5. **375x667: everything on the course is 18 % smaller** than at 390x844 (rails 9.8 px, signed 11; coin 29.5 px). The
   game's sky is 730 units tall and the slot is 599 px. The round buttons keep 44 px and sit in the course's bottom corners:
   a line cannot be started under them, but a line already being drawn passes through.
6. **Bend preview.** Same faint ribbon and white dashes. Its depth is the game's own bend, so a short or unanchored line shows
   only a dash or two, where the signed picture shows a long line between two anchors.
7. **Win finish, second bow.** Signed: it lands on the free anchor. Build: the same when a free anchor is at least 120 px to
   the side of the pot; otherwise it lands in the clouds across the sky, because a bow to a nearer anchor looked pinched.
8. **Win finish, first bow** runs along the winning coin's own path, so its shape differs in every round.
9. **Loss finish.** Uses the last course on screen. If nothing was drawn, only the dusk, the crouch and the pot's light play.
   With no coin potted the pot stays dark.
10. **Performance box strap.** A little more of the rainbow shows between the anchors and the rings than signed.
11. **Desktop arena.** No signed picture. The level and the ink are in the side panel and the buttons stay in their row below.
    A pot at the very edge of the course loses about 8 px of its outer handle at the arena's edge.

Dropped on purpose, because a build note beats the picture or the brief asks for no words: Easy's dashed guide line, the
"LIVE" and "LINE LIMIT" words, the first-time hint, the "Too close" label (still read out by screen readers), and the
"LEVEL n!" pop-up. A live level's line limit is still a small white notch on the ink bar, and the bar still turns red there.

Finishes and box: played in the real app through the shared round-end sequence, each end reached by a played run
(`scripts/shots/round-ends/inkbridge.ts`), and laid beside the signed pictures in `finish-*.jpg` and `box-*.jpg` by
`bun scripts/shots/signed-compare.ts inkbridge`. The Captain is the app's one shared 2D drawing (`captain2d.renderer.ts`). The box's line is the stored one ("6 of 10 coins";
signed "9 of 10 coins landed in the pot.").

Not checked here: a live room, and any phone.
