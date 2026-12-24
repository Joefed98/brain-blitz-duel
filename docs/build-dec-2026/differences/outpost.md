# Outpost (`outpost`): differences left

Compared with `docs/design/signed-dec-2026/outpost/` at 390x844 and 375x667 on 24 Dec 2026.
Sheets: `docs/design/build-sheets-dec-2026/outpost/` (`390-play-finish.jpg`, `375-play-finish.jpg`, `box.jpg`,
`desktop-1280x800.jpg`). Drawing code: `src/lib/arcade/outpostValley.renderer.ts`, `outpostArmy.ts`, `outpostSolid.ts`,
`src/puzzles/outpostTray.tsx`, `src/puzzles/outpostBox.tsx`. New look for `outpostRev` 2 only; older rounds keep their field.

Most visible first.

1. **The map is the game's, not the picture's.** Signed: two roads join at one bridge, part round a green and meet at a core in
   the middle of the foot. Build: the dealt Crossing map: roads enter from the left and right, each over its own bridge, join,
   and end at a core in the lower right. Moving a road moves every raider and every socket's reach, which needs a new stamp.
2. **The army is modelled in code.** The signed look has no model source on any branch, so raiders, towers and core are small
   solids shaded in code. They are plainer and more faceted than the painted 3D ones; colours, silhouettes and light match.
3. **Raiders sit closer together** on Hard and Expert than in the picture, because the waves deal more of them.
4. **Waves coming.** Signed: four pills, one raider kind in each. Build: up to three pills, one a wave, with the wave's two
   main kinds in each. When no wave is left the strip becomes the row of gold bars from the signed finishes.
5. **Win finish, white flash.** The signed win has a white flash from the Frost tower at about 2.0 s. Not built: no enemy is
   left to fire at, and its purpose is not clear from the pictures.
6. **Upgrade prices.** The Arc / Lance bubble shows no price, as signed; it is dimmed when there are too few coins. The
   price is still read out by screen readers.
7. **Send early** no longer says what it gives (+coins), as signed.
8. **Coin.** A star on the coin (the game's own coin), signed a diamond.
9. **Performance box.** The figures are the app's one font cut like a stencil and narrowed; the signed ones are a true stencil
   face. The brass corners are drawn, so they carry less wear than the painted ones.
10. **Performance box names.** Signed "Core health" and "Early waves held" show the stored parts "Hearts kept" and "Early waves
    defended". The four lamps show the early waves held on a win and are dark on a loss, as signed.
11. **375x667.** The field keeps the same width and is 23 % shorter, so roads are flatter and towers 4 % smaller.
12. **Desktop.** No signed picture. The grass, river and roads run on to both sides.

Finishes and box: played in the real app through the shared round-end sequence, each end reached by a played run
(`scripts/shots/round-ends/outpost.ts`), and laid beside the signed pictures in `finish-*.jpg` and `box-*.jpg` by
`bun scripts/shots/signed-compare.ts outpost`. The box's line is the stored part's words with its name filled in ("11 % of enemies destroyed"; signed "Core lost. 4 early
waves held.").

Not checked here: a live room, and any phone.
