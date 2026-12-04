# The v5 tiles (stage 12, T1)

Joe approved v5 as the Joulz tile style on 2 Dec 2026 (the brief: `docs/design/game-tile-mockups-v3/README.md` on branch
`claude/game-tile-mockups-v3`, "Approved style"). T1 draws the 51 games in a puzzle category to it and puts the live frame
on every tile; T2 redraws the 32 arcade tiles.

## The art: one light rig

`bun scripts/shots/tile-scenes.ts [types…]` draws each game's tile scene (its own board components and CSS, or its
renderer's painters) and, for the v5 tiles, the rig in `scripts/shots/tile-scenes/v5.ts`:

- **The field:** the category colour, deep, with a soft glow behind the board (`CAT_GLOW`). Minefield, Bonk, Tenfall
  and Pull! keep their own worlds (`OWN_WORLD`), as arcade games do.
- **The poster crop:** each scene scaled and moved so the key pieces sit in the top ~70 %, clear of the name
  (`zoom`, `dx`, `dy`; canvas scenes paint at the zoomed resolution).
- **Depth:** soft contact shadows under every piece.
- **The grade:** a colour-and-contrast lift.
- **The light:** a soft spotlight on the hero and a gentle vignette (`spot`).
- **The hero:** per game where the scene needs it (`hero`): Gridlock's car in deep champagne gold (v5 note 1).

The plan named a Blender script for the rig. The approved v5 renders were lit in the browser over the games' own art,
so T1 keeps that: the same light on the real pieces, rebuilt byte for byte each run, no second art pipeline. The rig's
spot per tile goes to the app (`TILE_V5_SPOTS` in `src/components/app/gameIcons/tileScenes.data.ts`).

## The frame (live markup, never baked in)

- **GameIcon** (`data-tile="v5"`, `polish-layout/theme.css`): no coloured border, the fine light edge (a 1 px inner
  line, a lighter top edge). Below 100 px the art alone, 1.3× about its spot.
- **GameTile's card** (`src/design/components/GameTile.tsx`, `components.css`): the soft dark fade, the stars just
  above the name, the name bottom left in Archivo wdth 125 / 800 capitals at about 9 % of the tile, and the game's
  motif small just after the last word, in the family's bright colour (the art is dark in either theme).
- **Long names** (Joe: shrink to fit, never cut with "..."): one line at full size, then one line down to 80 %,
  then two balanced lines from 92 % down, three only as a last resort (`TILE_NAME_STEPS`); measured before the first
  paint and again on resize and when the fonts arrive. A word joiner keeps the motif with the last word.

## Pictures

- `tiles-v5-dark.webp`, `tiles-v5-light.webp`: every puzzle tile, today's image at 104 px, then the new one in the
  frame at 160 and 104 px (`bun scripts/shots/tile-v5-sheet.ts --before=<dir of today's tiles> --out=docs/design/tiles-v5`).
- `app/`: the Games page at 375×667 and 390×844, dark and light, Shelves (132 px tiles) and All (104 px), the first
  screen and the Logic family (`bun scripts/shots/tiles-v5-shots.ts --out=docs/design/tiles-v5/app`).

## Checks

tile-frame-check (new): the v5 set, GameIcon's frame and small crop, the card's markup and its fit steps.
