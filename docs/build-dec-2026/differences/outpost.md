# Outpost (`outpost`): differences left

Compared with `docs/design/signed-dec-2026/outpost/` at 390x844 and 375x667, second pass, 24 Dec 2026.
Sheets: `docs/design/build-sheets-dec-2026/outpost/` (`look-*.jpg`, `finish-*.jpg`, `box-*.jpg` made by
`bun scripts/shots/signed-compare.ts outpost` on a played run). Drawing code: `src/lib/arcade/outpostValley.renderer.ts`,
`outpostArmy.ts`, `outpostSolid.ts`, `src/puzzles/outpostTray.tsx`, `src/puzzles/outpostBox.tsx`. New look for
`outpostRev` 2 only; older rounds keep their field.

## Left, already decided

1. **The map is the game's, not the picture's** (Joe, 24 Dec: keep the dealt map, drawn in the signed style). Signed: two
   roads join at one bridge and meet at a core in the middle of the foot. Build: roads enter from the left and right, each
   over its own bridge, and end at a core in the lower right.

## Left, for painted or modelled art (optional)

2. **Raiders and towers are a little plainer than signed.** They are small solids shaded in code. The mockup branch does hold
   Blender models and sprites for Outpost, but they are an earlier, smoother toy style, further from the signed camouflage
   army than the code ones, so they were not used. See `../assets-needed/strategy.md`.

## Left, because the game sets it

3. **Raiders sit closer together** on Hard and Expert, because the waves deal more of them.
4. **The core is 110 px wide, signed 130.** Any wider and it would cover a tower socket on the dealt map.
5. **375x667:** the field keeps its width and is 23 % shorter, so roads are flatter and towers 4 % smaller.
6. **Desktop:** no signed picture. The grass, river and roads run on to both sides.

## Struck on this pass (the sheets show they match)

- ~~Waves coming: up to three pills with two kinds each.~~ Four pills, one raider kind in each.
- ~~Win finish: no white shot from the Frost tower.~~ Added at 2.0 s when the round has a Frost tower.
- ~~Finish beats earlier or later than the signed clip.~~
- ~~Coin carries a star, signed a diamond.~~
- ~~Performance box: figures, dial and corners plainer than signed.~~ The radio is drawn again to the signed measurements.
- ~~Performance box line.~~ "All 4 hearts intact." or "Core lost. 4 early waves held.", from the stored figures.
- ~~Core plainer than signed.~~ Built again to the signed measurements: crates with gold bands and louvres, dish, aerials,
  gold-edged bowl, faceted crystal, hull and hearts; the lifted crystal in the win and the dark, cracked dome in the loss.
- ~~Wave strip dimmer than signed; tray figures white, tower buttons round, barrels facing left.~~
- ~~Grass and paving flatter than signed; field behind the box not dimmed.~~

On purpose: the Arc / Lance bubble shows no price and Send early no longer says what it gives, both as signed; both are still
read out by screen readers.

Not checked here: a live room, and any phone.
