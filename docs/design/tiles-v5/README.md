# The v5 tiles (stage 12, T1)

Joe approved v5 as the Joulz tile style on 2 Dec 2026 (the brief: `docs/design/game-tile-mockups-v3/README.md` on branch
`claude/game-tile-mockups-v3`, "Approved style"). T1 draws the 51 games in a puzzle category to it and puts the live frame
on every tile; T2 redraws the 32 arcade tiles.

## Tiles cut from the real game (24 Dec 2026)

Once a game has its signed look, its tile and poster are a photograph of the game being played, not a hand-made scene.
Three files do it:

- `scripts/shots/tile-scenes/photoSpecs.ts`: how each game's photograph is staged and cut.
- `scripts/shots/tile-photos.ts`: plays the game, stages it and writes the square to
  `scripts/shots/tile-scenes/photos/<type>.webp`. Its header lists the options (`--strip` to choose a tick).
- `scripts/shots/tile-scenes/real.tsx`: the games drawn from their photograph. An entry here replaces that game's
  hand-made scene in the category files; `tile-scenes.ts` exports both kinds the same way.

**A tile is a poster of the game, not a crop of the phone screen (25 Dec 2026, Joe's second pass).** It must show what the
player does (both pictures of Double Take, the goal plan beside the cubes in Blueprint, face-down cards beside found
pairs in Matchmaker), in the game's best colour and light. The tile's clear window is about 3 : 2, so the photograph may be
staged. It is still the real game, its own renderer and its own pieces; nothing is drawn or generated. A spec may choose:

- the moment: `shot` (a recipe in `round-ends/`, or a play of the picture's own in `tilePhotoPlays.ts`) and `at` (the tick);
- the screen: `size`. `WIDE` (1200 x 800) lays a puzzle out large; `SHORT` (640 x 520) has an arcade game draw its whole scene in
  the tile's own shape, and `wide` opens its arena to the full width. The desktop frame and its boards are always off;
- the pieces: `stage` runs in the page with the kit in `tileStage.ts`: `put` moves and scales a real element, `lift` moves part of
  the game's own canvas, `hide` and `hideText` take away counts and buttons;
- a 3D camera: `patch` changes a line of the page's module in that browser only (Puck Rush's camera stands behind the mallet).

**Sharp at the source.** Tiles were soft for four reasons, each fixed where it began: a small square was enlarged (the screen
is now drawn at whatever ratio makes the cut at least 1040 px); the 3D games were photographed in their light tier (now the
full one, antialiased and shadowed); the browser's own reduction to 208 px blurred (now drawn at ten times and averaged, with a light
sharpen: `reduced` in `tile-scenes.ts`); and the tile file was 208 px wide, which a phone at three times density enlarged by half.

**Two sizes (25 Dec 2026, Joe).** `tile-scenes.ts` writes each active game's tile twice from the one photograph:
`public/tiles` (208 px, at most 16 KB) and `public/tiles-416` (416 px, at most 40 KB). GameIcon offers both (`tileSizes`,
a srcset) and the browser takes the larger where the screen is sharp enough. Only the 208 px one is in the offline download;
with no signal, or one slower than 2.5 s, the service worker gives it in the larger one's place (`largeTile`).

To remake one: `bun scripts/shots/tile-photos.ts <type>`, look at `photos/<type>.webp`, then
`bun scripts/shots/tile-scenes.ts <type>` and `TILE_POSTER=1 bun scripts/shots/tile-scenes.ts <type>`. Puzzles are dealt afresh each
time, so take a few and keep the best. The rules for a square: the whole idea of the game sits above the name plate (69 % down,
`PLATE_TOP`) and clear of the star tab (`PLATE_TAB`), nothing readable half under either, no header, clock, move count or button, nothing important cut
at an edge. The rest of this page is the light rig, which the games without a photograph still use whole; a photograph
gets only a slight lift, on a tile and on a poster.

**Frame B, the name on a plate in the category's colour (25 Dec 2026, Joe's choice from Codex's review, PR 962).** The picture keeps
its full colour down to the name: no fade, on the tile or the poster. The name stands on a solid plate over the bottom 31 % and the
stars on a tab at its top right, both the category colour at 30 % over `#090D1A` (`--jz-tile-plate`, `--jz-tile-plate-tint`; the
colour is `motifColour(type)`, from the catalogue and the arcade groups). The stars stay level however many lines the name takes. The
name is Archivo 800 at 105 % width, in its own capitals, 11.2 % of the tile, with the game's motif at the right of the plate. White on
the plate is 8.3 : 1 at least (Retro) in every category, whatever the picture. Sizes were measured from Codex's sheets (pictures only:
the branch holds no source). The same card is drawn on the Games tab, in Home's Jump back in, in Game of the week and Not tried yet;
the game page's poster carries the same plate, tab and motif (`games-poster.css`). Letters and numbers of the page that would stand
half under the plate are left out of the photograph (`blankFoot`); a 3D scene is shot on a taller screen, or its view `raise`d.

## The art: one light rig

`bun scripts/shots/tile-scenes.ts [types…]` draws each game's tile scene (its own board components and CSS, or its
renderer's painters) and, for the v5 tiles, the rig in `scripts/shots/tile-scenes/v5.ts`:

- **The field:** the category colour, deep, with a soft glow behind the board (`CAT_GLOW`). Every arcade game (T2, 4
  Dec 2026) and Bonk, Tenfall and Pull! (`OWN_WORLD`) keep their own world (`ownWorld`, the scene's backgrounds.ts).
- **The poster crop** (Joe's choice C, 4 Dec 2026, from the A / B / C comparison `tiles-v5-compare-*.webp`): a
  window onto each scene (`top`, `bottom` or `zoom`, `cx`, `clipX` in scene px) fills the tile from px 4 down to just
  above the stars (px 63, `CONTENT_END`; a two-line name's stars start at 63.4 on a 104 px tile), starting on a whole row of pieces so nothing is cut along the top edge (only
  Polypotions' glass tubes run off it; their coloured bases end by px 60). The last row of letters or numbers ends by
  px 63; below it plain board or scene runs on and fades softly into the band (`ART_FADE`: solid to px 67, gone by
  102), and `cut` (`cutTop`) ends a scene before its next (or, for Minefield, previous) row of glyphs, so nothing
  readable sits under the stars, name or motif. The scene is clipped to its own width, so a board drawn wider shows no
  part-columns. Canvas scenes paint at the zoomed resolution. Island Link and Lightbender were recomposed for it (two
  rows of islands, each with a double bridge; the beam turning down to its gem). To read a scene's rows,
  `TILE_V5_VARIANT=raw TILE_V5_OUT=<dir> bun scripts/shots/tile-scenes.ts <types…>` draws each one whole.
- **Depth:** soft contact shadows under every piece.
- **The grade:** a colour-and-contrast lift.
- **The light:** a soft spotlight on the art's area and a gentle vignette.
- **The hero:** per game where the scene needs it (`hero`): Gridlock's car in deep champagne gold (v5 note 1).
- **The arcade tiles (T2):** the same rules as the puzzles (C): a whole row at the top, nothing readable (card indices,
  ball numbers, Mahjong's character) under the stars, name or motif; pictures (ships, cars, stones) may sit behind the
  band. A scene drawn from its own top edge starts at `top: 4` (zoom 1), so no strip of background shows above it. The
  v5 notes: Breaker in its own brick rows (its renderer's colours), High Rise warmly lit (a gentler `grade`), Cue Ball
  at a slight angle (`rotate: -5`). GameIcon draws an arcade v5 tile with the shared frame: it keeps its group
  (`data-group`) but no group border or Retro glow.

The plan named a Blender script for the rig. The approved v5 renders were lit in the browser over the games' own art,
so T1 keeps that: the same light on the real pieces, rebuilt byte for byte each run, no second art pipeline. The small
crop's centre goes to the app (`TILE_V5_SPOTS` in `src/components/app/gameIcons/tileScenes.data.ts`): below 100 px the
art alone, 1.3×, its top row 2 px from the tile's top.

## The frame (live markup, never baked in)

- **GameIcon** (`data-tile="v5"`, `polish-layout/theme.css`): no coloured border, the fine light edge (a 1 px inner
  line, a lighter top edge). Below 100 px the art alone, 1.3× about its spot.
- **GameTile's card** (`src/design/components/GameTile.tsx`, `components.css`): frame B, above: the picture in full colour, the
  plate and star tab in the category's colour, the name at the left of the plate and the motif at its right.
- **Long names** (Joe: never clipped, never "...", never under 10 px; if it won't fit, two lines): one line at full
  size, then at 95 %, then two balanced lines at full size and down to 86 %, then a little narrower; never three (`TILE_NAME_STEPS`, the CSS floor
  `max(10px, …)`). A long one-word name breaks where `TILE_NAME_BREAKS` says (Counter-/weight), the hyphen drawn by
  CSS, so the name's text is unchanged. The Games page's game of the day breaks the same words at a soft hyphen
  (`softBreaks`) and steps its title down with the page to 18 px, so it never runs under Play. Measured before the first
  paint and again on resize and when the fonts arrive.

## Pictures

- `tiles-v5-compare-dark.webp`, `-light.webp`: eight tiles three ways, A (902d26e9), B (161625fe) and C, the one Joe
  chose (`bun scripts/shots/tile-v5-compare.ts --a=<dir> --b=<dir> --c=<dir>`).
- `tiles-v5-dark.webp`, `tiles-v5-light.webp`: every puzzle tile, the previous image (B, 161625fe) at 104 px, then C in the
  frame at 160 and 104 px, the names fitted by the card's own rules (the tool prints each name's fit and the band's
  clearance) (`bun scripts/shots/tile-v5-sheet.ts --before=<dir of today's tiles> --out=docs/design/tiles-v5`).
- `tiles-v5-arcade-dark.webp`, `tiles-v5-arcade-light.webp` (T2): every arcade tile, the previous one at 104 px, then
  the v5 one in the frame at 160 and 104 px (`tile-v5-sheet.ts <arcade ids> --before=<dir> --name=tiles-v5-arcade`).
- `app-arcade/`: the Games page at the Retro, Sports and Cards & Board families, the same sizes and views
  (`tiles-v5-shots.ts --out=docs/design/tiles-v5/app-arcade --at=retro,sports,cards`).
- `app/`: the Games page at 375×667 and 390×844, dark and light, Shelves (132 px tiles) and All (104 px), the first
  screen and the Logic family (`bun scripts/shots/tiles-v5-shots.ts --out=docs/design/tiles-v5/app`).

## Checks

tile-frame-check (new): the v5 set, GameIcon's frame and small crop, the card's markup, its fit steps (two lines at
most, never under 10 px), a break point for every long word in a live name, and the game of the day's wrapping.
