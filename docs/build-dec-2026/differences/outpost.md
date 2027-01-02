# Outpost (`outpost`): differences left

Compared with `docs/design/signed-dec-2026/outpost/` at 390x844 and 375x667, second pass, 24 Dec 2026.
Sheets: `docs/design/build-sheets-dec-2026/outpost/` (`look-*.jpg`, `finish-*.jpg`, `box-*.jpg` made by
`bun scripts/shots/signed-compare.ts outpost` on a played run). Drawing code: `src/lib/arcade/outpostValley.renderer.ts`,
`outpostPaint.ts` (painted army), `outpostArmy.ts` and `outpostSolid.ts` (the code shapes behind it), `src/puzzles/outpostTray.tsx`, `src/puzzles/outpostBox.tsx`. New look for
`outpostRev` 2 only; older rounds keep their field.

## Left, already decided

1. **The map is the game's, not the picture's** (Joe, 24 Dec: keep the dealt map, drawn in the signed style). Signed: two
   roads join at one bridge and meet at a core in the middle of the foot. Build: roads enter from the left and right, each
   over its own bridge, and end at a core in the lower right.

## Left, for painted art (optional)

2. **The painted army shows each piece from one side only.** Fourteen of Codex's fifteen pictures (`public/outpost/army/`)
   are in the game (`src/lib/arcade/outpostPaint.ts`). Bikes, cars, helicopters and the Bolt's guns are turned on the
   ground to face any way; soldiers, carriers, the Frost and the Mortar only face left or right, so a Frost's pipe does not
   follow its target (its beam leaves from the crystals, as signed).
   - **No picture:** a shield carrier once its shield has broken. It goes back to its code-shaded model, at the same size.
   - **Not used:** `core.webp`. It is another building: no rounded hull, no gold rim round the bowl, a crystal painted in
     that could not lift in the win or go dark in the loss. The code core is closer to the signed one.
   - **On the field the towers' painted bases are cut away**, because their ring is painted full and the game's ring fills
     as the special charges. The tray shows them whole.

## Left, because the game sets it

3. **Raiders sit closer together** on Hard and Expert, because the waves deal more of them.
4. **The core is 110 px wide, signed 130.** Any wider and it would cover a tower socket on the dealt map.
5. **375x667:** the field keeps its width and is 23 % shorter, so roads are flatter and towers 4 % smaller.
6. **Desktop:** no signed picture. The grass, river and roads run on to both sides.

## Struck on the polish pass (third pass, 24 Dec; the sheets show they match)

- ~~Grass darker and flatter, its flecks too faint.~~ Smaller, limier patches and pale flecks.
- ~~River bluer, without foam at its banks.~~
- ~~Road kerbs in a heavy dark verge; drawn joints between the slabs.~~ Softer verge, cream and taupe kerb stones, slabs told apart by tone only.
- ~~Tray too high, its towers cropped by their buttons.~~ 5 px lower, the least that keeps every button out of the bottom 16 px, and each tower stands whole.
- ~~Send early grey while it cannot be used, and lit in the finish.~~ It rests in the signed muted gold in both.
- ~~A bright strip of grass under the tray behind the box.~~ It takes the box's dusk with the field.
- ~~Performance box 6 % too big at 375x667 and 6 px too high at both sizes; corners, dial, side grilles, strap edge and button heavier than signed.~~

## Struck on the second pass (the sheets show they match)

- ~~Waves coming: up to three pills with two kinds each.~~ Four pills, one raider kind in each.
- ~~Win finish: no white shot from the Frost tower.~~ Added at 2.0 s when the round has a Frost tower.
- ~~Finish beats earlier or later than the signed clip.~~
- ~~Coin carries a star, signed a diamond.~~
- ~~Performance box: figures, dial and corners plainer than signed.~~ The radio is drawn again to the signed measurements.
- ~~Performance box line.~~ "All 4 hearts intact." or "Core lost. 4 early waves held.", from the stored figures.
- ~~Core plainer than signed.~~ Built again to the signed measurements: crates with gold bands and louvres, dish, aerials,
  gold-edged bowl, faceted crystal, hull and hearts; the lifted crystal in the win and the dark, cracked dome in the loss.
- ~~Raiders and towers plainer than signed.~~ Painted, on the field, in the wave strip and in the tray. Until a picture has
  loaded, and for good if it fails, the code shape stands there.
- ~~The towers dimmed in the finish.~~ They stay lit, as signed.
- ~~Wave strip dimmer than signed; tray figures white, tower buttons round, barrels facing left.~~
- ~~Grass and paving flatter than signed; field behind the box not dimmed.~~
- ~~Header timer at 0 after a win.~~ It now holds the time left, as signed (the shared round end, 24 Dec).

On purpose: the Arc / Lance bubble shows no price and Send early no longer says what it gives, both as signed; both are still
read out by screen readers.

Not checked here: a live room, and any phone.

## outpostRev 3 (2 Jan 2027), against the prototype Joe passed and the signed look

Sheets: `docs/design/build-sheets-dec-2026/outpost/valleys-375.jpg` and `valleys-390.jpg` (top row the prototype, bottom row the real
game, played by touch in practice). Different deals, so the valleys and shops differ by design.

1. **Header**: the app's own (timer ring with the game's mark, name, score), not the prototype's wave count and heart. The wave, its
   six pips and what is coming sit on one strip over the top of the field; the base's health is the bar and number under the base.
2. **The map**: valleys that fork and rejoin with a bridge and a ford, for the prototype's two roads and two bridges. One coloured
   line with arrows for each kind, dashed for the way round, for the prototype's red chevrons.
3. **The field fills the screen** behind the strip and the tray, as the signed game's does; the prototype had a navy tray below it.
4. **Building spots** show a hammer, as the signed sockets do, for the prototype's plus.
5. **Tower cards** have one or two words below the name, in one line, for the prototype's two lines; the full line is in the words above.
6. **The Go button** is the signed tray's gold and the bridge's its orange; same words, same draining bar.
7. **The finish** is the signed one (the roads light gold and the crystal rises; fallen, the crystal snaps and the field darkens),
   then the signed radio box. The prototype had a plain card with the made-up players' scores.
8. **The home tile, poster and motif** are the signed ones, which show the older map with the same towers, army, river and bridge.
