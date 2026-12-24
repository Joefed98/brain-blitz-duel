# Shop art build (24 December 2026)

Forty weak items built again and four new ones, from the art director's sheets on `origin/codex/shop-art-dec24`
(`docs/design/shop-art-dec24/upgrades.png`, `ideas.png`). The sheets are sketches: nothing was traced or pasted. Every
picture here was modelled, lit and rendered in Blender, or, for a game skin, built in the game's own 3D view.

`sheet-1.webp` to `sheet-5.webp`: each item in three columns, today, the concept and the built item as the app draws it
at rest (all its lights on, as Reduce Motion and Battery saver show it).

## Where each thing is

| Kind | Scene | Master | What the app loads |
| --- | --- | --- | --- |
| Card arts | `scripts/identity-art/shop_arts.py`, `shop_scenes.py`, `shop_places.py` | `docs/art/blender/card-arts/` | `public/cosmetics/redrawn/card-art5.*` |
| Name colours | `shop_arts.py` | `docs/art/blender/name-colours/` | `nc5.*` |
| Frames | `shop_frames.py` (Gold, Obsidian), `shop_rails.py` | `docs/art/blender/frames/` | `frame5.*` |
| Celebrations | `shop_objects.py` | `docs/art/blender/celebrations/` | `cel5.*` |
| Pin, plates, tile, card back | `shop_objects.py` | `docs/art/blender/shop-dec24/` | `acc5.*`, `emote6.*`, `tile5.*`, `card-back.twin-currents` |
| Avatar finishes | `avatar_build.py` | none (rendered per avatar) | `public/identity/avatars/<avatar>/carbon.webp`, `neon-*.webp` |
| Game skins | `src/lib/three/games/skins3d.ts` | none (drawn live) | code only, no files |

`shop_kit.py` is the shared kit (cameras, materials, lamps, tubes, cut stones). Blender runs as a Python module; setting
it up is in `docs/three-engine.md`.

## Rendering one again

```bash
<bpy venv>/bin/python scripts/identity-art/card_arts.py card-art.lava
<bpy venv>/bin/python scripts/identity-art/shop_frames.py frame.gold
<bpy venv>/bin/python scripts/identity-art/shop_objects.py cel5.fireworks
```

Each takes `--check` (renders again and compares with the master) and `--samples=N --scale=S --out=<folder>` for a quick
look. Then, in this order:

```bash
bun scripts/cosmetic-redraws.ts
bun scripts/card-frame-windows.ts
bun scripts/shots/shop-stills.ts <ids>
bun scripts/shots/skin-stills.ts --url=<dev server> <ids>
bun scripts/shop-previews.ts
bun scripts/look-previews.ts
bun scripts/shots/shop-art-sheet.ts all --concepts=<folder holding upgrades.png and ideas.png>
```

A changed picture needs a new file name (`card-art5` to `card-art6`): phones keep these files.

## How the light moves

A piece is a base picture and up to five light layers, each the lit render minus the base. The app adds them back, so
base plus layers is exactly the lit render, and only opacity ever changes. The motion of each item is one line in
`scripts/cosmetic-redraws/v3/shop-dec24.ts`. Under Reduce Motion and Battery saver every light is on and still.

## Rules the art keeps

- The name side is held dark in the app's own markup (`HOLD` in `scripts/cosmetic-redraws/v3/showpieces.ts`), whatever
  the art does; `card-art-fit-check` measures it.
- A frame stands wholly inside the card: a match's card is cut off at its own edge, so `shop_frames.fit()` moves the
  corners, rails and crest in until nothing is past it.
- A skin is a look on the piece the game already draws: same size, same place, nothing in a sim.
- Every scene uses a fixed seed.

## The four new items

Event Horizon, Maple Dusk, Firebird and Twin Currents are drawn wherever an item of their kind is, but nothing offers
them: `docs/art/wave-5/catalogue.json` lists them with no price, rarity or source, and the database's catalogue doesn't
hold them. Placing them is an economy change for another session.
