# The v5 tiles (stage 12, T1)

Joe approved v5 as the Joulz tile style on 2 Dec 2026 (the brief: `docs/design/game-tile-mockups-v3/README.md` on branch
`claude/game-tile-mockups-v3`, "Approved style"). T1 draws the 51 games in a puzzle category to it and puts the live frame
on every tile; T2 redraws the 32 arcade tiles.

## The art: one light rig

`bun scripts/shots/tile-scenes.ts [types…]` draws each game's tile scene (its own board components and CSS, or its
renderer's painters) and, for the v5 tiles, the rig in `scripts/shots/tile-scenes/v5.ts`:

- **The field:** the category colour, deep, with a soft glow behind the board (`CAT_GLOW`). Bonk, Tenfall and Pull!
  keep their own worlds (`OWN_WORLD`), as arcade games do.
- **The poster crop** (Joe's review, 4 Dec 2026): a window onto each scene (`top`, `bottom` or `zoom`, `cx`, `clipX`
  in scene px) fills the art's area, tile px 4 to 60, starting on a whole row of pieces so nothing is cut along the
  top edge; the scene fades out by px 60 (`CONTENT_END`), so the band below (stars, name, motif) sits on the field
  alone, with no pieces, letters or numbers under it. Each window ends where the next row would start inside the fade.
  The scene is clipped to its own width, so a board drawn wider shows no part-columns. Canvas scenes paint at the
  zoomed resolution. Island Link and Lightbender were recomposed for it (two rows of islands, each with a double
  bridge; the beam turning down to its gem).
- **Depth:** soft contact shadows under every piece.
- **The grade:** a colour-and-contrast lift.
- **The light:** a soft spotlight on the art's area and a gentle vignette.
- **The hero:** per game where the scene needs it (`hero`): Gridlock's car in deep champagne gold (v5 note 1).

The plan named a Blender script for the rig. The approved v5 renders were lit in the browser over the games' own art,
so T1 keeps that: the same light on the real pieces, rebuilt byte for byte each run, no second art pipeline. The small
crop's centre goes to the app (`TILE_V5_SPOTS` in `src/components/app/gameIcons/tileScenes.data.ts`): below 100 px the
art alone, 1.3×, its top row 2 px from the tile's top.

## The frame (live markup, never baked in)

- **GameIcon** (`data-tile="v5"`, `polish-layout/theme.css`): no coloured border, the fine light edge (a 1 px inner
  line, a lighter top edge). Below 100 px the art alone, 1.3× about its spot.
- **GameTile's card** (`src/design/components/GameTile.tsx`, `components.css`): the soft dark fade, the stars just
  above the name, the name bottom left in Archivo wdth 125 / 800 capitals at about 9 % of the tile, and the game's
  motif small just after the last word, in the family's bright colour (the art is dark in either theme).
- **Long names** (Joe: never clipped, never "...", never under 10 px; if it won't fit, two lines): one line at full
  size, then one line down to 80 %, then two balanced lines from 92 % down, then two lines a little narrower on
  Archivo's width axis (only Don't Break the Chain at 104 px needs it); never three (`TILE_NAME_STEPS`, the CSS floor
  `max(10px, …)`). A long one-word name breaks where `TILE_NAME_BREAKS` says (Counter-/weight), the hyphen drawn by
  CSS, so the name's text is unchanged. The Games page's game of the day breaks the same words at a soft hyphen
  (`softBreaks`) and steps its title down with the page to 18 px, so it never runs under Play. Measured before the first
  paint and again on resize and when the fonts arrive. A word joiner keeps the motif with the last word.

## Pictures

- `tiles-v5-dark.webp`, `tiles-v5-light.webp`: every puzzle tile, today's image at 104 px, then the new one in the
  frame at 160 and 104 px, the names fitted by the card's own rules (the tool prints each name's fit and the band's
  clearance) (`bun scripts/shots/tile-v5-sheet.ts --before=<dir of today's tiles> --out=docs/design/tiles-v5`).
- `app/`: the Games page at 375×667 and 390×844, dark and light, Shelves (132 px tiles) and All (104 px), the first
  screen and the Logic family (`bun scripts/shots/tiles-v5-shots.ts --out=docs/design/tiles-v5/app`).

## Checks

tile-frame-check (new): the v5 set, GameIcon's frame and small crop, the card's markup, its fit steps (two lines at
most, never under 10 px), a break point for every long word in a live name, and the game of the day's wrapping.
