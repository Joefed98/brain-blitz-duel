# Shop art build (24 December 2026, second pass 25 December)

> This records the December build. See the [25 December polish](../polish/README.md) for the current frames, file names and comparison sheets.

Forty weak items built again and four new ones, from the art director's sheets on `origin/codex/shop-art-dec24`
(`docs/design/shop-art-dec24/upgrades.png`, `ideas.png`). The sheets are sketches: nothing was traced or pasted. Every
picture here was modelled, lit and rendered in Blender, or, for a game skin, built in the game's own 3D view.

`sheet-1.webp` to `sheet-5.webp`: each item in four columns, today, the concept, the first build and this pass, the last
two as the app draws them at rest (all their lights on, as Reduce Motion and Battery saver show them).
`sheet-fallback.webp`: the items that still fall clearly short of their concept after the second pass, both pictures side
by side. Joe has decided on them: "For the final Blender pass" below.
`sheet-skins-3d.webp`: the five skins from the cosmetics audit, beside their approved 2D pictures.

## The second pass

Joe asked for one more pass to reach the level of the concepts. Every scene was gone through beside its concept picture:

- **Light:** a scene is rendered as raw light and developed (`shop_kit.develop`): bright light spreads as it does in a
  lens, and hot colours burn through to white while neon keeps its hue. `LOOK` beside each list of scenes holds the
  exposure, bloom, saturation and depth of tone an item needs.
- **Subjects:** bigger and nearer on the card, several modelled again from nothing (Lava's volcano, Neon Pulse, Static,
  Event Horizon, Charge's generator, the Season 1 Surge and Firebird frames, the Neon Bolt).
- **In the app:** the shade behind the name now clears by three quarters of the way across, so the subject is seen at
  full strength, and lights that ran in turns now stay lit while a swell passes through them (the `wave` motion).
- **Game skins:** changed in the game's own 3D view (`src/lib/three/games/skins3d.ts`), then photographed again.

## For the final Blender pass

Joe's decision, 25 December 2026: the three fallback frames stay as they are in the app today, and the concept pictures
are not used (a sample name and avatar are baked into them, so they can't be worn). What a last pass has to put right:

| Item | In the app now | What falls short |
| --- | --- | --- |
| Season 1 Surge (`frame.s1-surge`) | Today's frame | The foam reads as a row of beads, not broken water. The water is paler and flatter than the concept's deep, wet blue: it needs thickness, darker troughs and light coming through the crests. |
| Championship (`frame.championship`) | Today's frame; its switch is off | The cup is small and plain. The ribbon is flat: no folds, no cloth. The red has no depth, so the frame reads as one tone. |
| Firebird (`frame.firebird`) | Built, offered nowhere | The bird holds up. The corners are plain beside the concept's curling plumes, and the feathers lack its fine gold edges. |

**Four card arts to rebuild** (Joe's decision, 25 December 2026, after the shine pass). They stay as our own moving art:
**an item that moves in the app never ships as a still picture**, so no concept picture stands in for them. Their colour
and shine are done (`../shine/README.md`); what is left is modelling. Keep their light layers moving, and the name at
4.5:1.

| Item | What it still lacks beside its concept |
| --- | --- |
| Charge (`card-art.tier.charge`) | The place. The concept is a ruined stone temple on a cliff, with great curved arms round the orb, bridges, ledges and falls of light, and storm cloud behind. Ours is one tower seen close, with a stair and plain spires: no cliff, little broken masonry, no far distance. The orb is smaller and sits partly behind its own lightning. |
| Lava (`card-art.lava`) | The whole mountain. The concept shows a volcano from foot to crater, with ridged slopes, one river winding down through dark rock, foothills and smoke lit red from below. Ours is close on the crater: several straight rivers of much the same width, slopes almost lost in black, and no foreground. |
| Maple Dusk (`card-art.maple-dusk`) | The setting. The concept has a huge clear red sun, a pagoda small on a sheer cliff, a dark maple leaning over it, and layers of hills and mist. Ours is mostly the pagoda, close and front on. It hides much of the sun, there is no cliff or trunk, and the far hills don't show. |
| Frost (`card-art.frost`) | A finer crystal. The concept's snowflake has long, sharp, feathered arms of clear faceted ice, a bright heart, and shards breaking away over an icy peak. Ours has thick, even bars, so it reads as a cut-out. It needs thinner tapering arms, uneven side branches, light through the ice and loose shards. |

The closest calls among the items that are done, worth another look in the same pass:

| Item | What is still behind its concept |
| --- | --- |
| Diamond (`frame.diamond`) | The centre stone is smaller than the concept's. A deeper crest takes a line of text from the player (`DEPTH`), so the gain has to come from cut and light, not size. |
| Racing Stripes (`game-skin.apex.racing-stripes`) | The plainest skin. The game's car is an open-wheeler, not the concept's road car, and the track's dusk light tints the blue. It is the game's own drawing, so its work is in `src/lib/three/games/skins3d.ts`, not in Blender. |

## The five looks from the cosmetics audit

`docs/audit-dec24/cosmetics.md` (PR 927, branch `claude/cosmetics-in-looks-dec24`) put five skins into the 3D views that
had no 3D picture to copy, and asked for them to be looked at here. Seen close up all five were flat, so all five are
built again in `skins3d.ts` and photographed from the game for the shop. `sheet-skins-3d.webp` shows the approved 2D
picture, PR 927's version and this one.

| Skin | What was flat | Now |
| --- | --- | --- |
| Galaxy | A plain purple ball with dots | A folded nebula in pink, violet and blue with stars; the black is a night sky with a gold number and edge |
| Neon 8-ball | A dull teal number | The number and its ring are lit tubes, and the ball throws light on the cloth |
| Neon ball set | Pastel edges, dull numbers | Each ball in its own strong colour; a stripe's band is lit from edge to edge |
| Molten Gold | One orange-yellow | Poured metal with bright veins, pale trim, glints and a warm pool of light |
| Neon paint | Brown and maroon in the dusk | Black lacquer, every edge a pink tube, a cyan stripe down the middle |

Same balls and car, same size and place; no sim reads any of it. On a phone without a full 3D tier the balls keep their
painted maps and the cars their colours and tubes, without the glow worked out on the surface.

**When PR 927 and this branch meet:** both pass the player's look to the 3D views. For these five ids keep this branch's
drawing: `wornPoolKind`, `wornPoolTexture`, `wornPoolRim` and `wearCarPaint` in PR 927's `skins3dWorn.ts` drop out. Its
other skins stay.

Each picture grew because it is now a photograph of the game: the five shop pictures 11 to 44 KB in total, the five
look pictures 16 to 69 KB.

## The Neon Bolt

The pin was drawn above the avatar's circle, and a ringed avatar is cut to its circle, so only its tip showed. It now has
two seats (`avatarMarkup`'s `seat`): above the head on the large player card, as before, and inside the circle, low on the
right and clear of the face, on every smaller drawing (the new player cards, the mini cards, chips, discs, strips, the
home tile and the shared card picture).

## Where each thing is

| Kind | Scene | Master | What the app loads |
| --- | --- | --- | --- |
| Card arts | `scripts/identity-art/shop_arts.py`, `shop_scenes.py`, `shop_places.py` | `docs/art/blender/card-arts/` | `public/cosmetics/redrawn/card-art7.*` |
| Name colours | `shop_arts.py` | `docs/art/blender/name-colours/` | `nc7.*` |
| Frames | `shop_frames.py` (Gold, Obsidian), `shop_rails.py` | `docs/art/blender/frames/` | `frame7.*` |
| Celebrations | `shop_objects.py` | `docs/art/blender/celebrations/` | `cel7.*` |
| Pin, plates, tile, card back | `shop_objects.py` | `docs/art/blender/shop-dec24/` | `acc7.*`, `emote7.*`, `tile7.*`, `card-back7.twin-currents` |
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
look; `shop_frames.py --publish` writes the app's frame files again from the masters. Then, in this order:

```bash
bun scripts/cosmetic-redraws.ts
bun scripts/card-frame-windows.ts
bun scripts/shots/shop-stills.ts <ids>
bun scripts/shots/skin-stills.ts --url=<dev server> <ids>
bun scripts/shop-previews.ts
bun scripts/look-previews.ts
bun scripts/shots/shop-art-fallback.ts --concepts=<the same folder>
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
- A frame keeps its rails on the card's edge. A match's card is cut off at that edge, so `shop_frames.fit()` brings the
  corners and crests in until nothing is lost there (Bronze's corner plates and Surge's spray run past it on purpose).
- A crest never costs the player a line: `DEPTH` holds how far each may hang into the card, so the title and number
  still fit (`miniLayers` in `src/design/identity/card/rules.ts`).
- A skin is a look on the piece the game already draws: same size, same place, nothing in a sim.
- Every scene uses a fixed seed.

## The four new items

Event Horizon, Maple Dusk, Firebird and Twin Currents are drawn wherever an item of their kind is, but nothing offers
them: `docs/art/wave-5/catalogue.json` lists them with no price, rarity or source, and the database's catalogue doesn't
hold them. Placing them is an economy change for another session.

## What each item weighs

Today is the item it replaces; every picture is a WebP under 80 KB. Season 1 Surge is on the fallback list, so the app
keeps today's frame (this pass's own would be 124 KB). Championship is drawn only if its switch goes on. A player loads only the looks on screen, and phones
keep them.

| Item | Today | First build | This pass | Change from today |
| --- | ---: | ---: | ---: | ---: |
| `card-art.grid` | 30.9 KB | 124.5 KB | 124.2 KB | +93.3 KB |
| `card-art.circuit` | 45.4 KB | 86.6 KB | 91.6 KB | +46.1 KB |
| `card-art.dots` | 112.9 KB | 60.7 KB | 76.4 KB | -36.6 KB |
| `card-art.tier.charge` | 18.8 KB | 42.9 KB | 69.2 KB | +50.4 KB |
| `card-art.tier.surge` | 30.0 KB | 60.4 KB | 91.9 KB | +61.9 KB |
| `card-art.emerald` | 40.2 KB | 36.1 KB | 56.0 KB | +15.8 KB |
| `card-art.lava` | 39.3 KB | 35.8 KB | 62.9 KB | +23.6 KB |
| `card-art.neon-city` | 24.4 KB | 62.0 KB | 90.0 KB | +65.6 KB |
| `card-art.frost` | 50.3 KB | 68.0 KB | 86.5 KB | +36.2 KB |
| `card-art.static` | 131.8 KB | 49.9 KB | 57.2 KB | -74.7 KB |
| `card-art.neon-pulse` | 42.9 KB | 23.3 KB | 51.2 KB | +8.3 KB |
| `card-art.event-horizon` | 0.0 KB | 88.2 KB | 95.0 KB | +95.0 KB |
| `card-art.maple-dusk` | 0.0 KB | 40.5 KB | 43.3 KB | +43.3 KB |
| `frame.bronze` | 23.4 KB | 55.2 KB | 53.1 KB | +29.6 KB |
| `frame.silver` | 24.3 KB | 48.5 KB | 58.4 KB | +34.1 KB |
| `frame.gold` | 34.9 KB | 49.4 KB | 62.7 KB | +27.8 KB |
| `frame.obsidian` | 22.3 KB | 81.2 KB | 82.6 KB | +60.3 KB |
| `frame.diamond` | 35.7 KB | 97.0 KB | 95.2 KB | +59.5 KB |
| `frame.neon-circuit` | 40.5 KB | 108.5 KB | 96.2 KB | +55.6 KB |
| `frame.s1-surge` | 44.8 KB | 85.1 KB | 44.8 KB | +0.0 KB |
| `frame.championship` | 49.6 KB | 81.7 KB | 77.2 KB | +27.5 KB |
| `frame.firebird` | 0.0 KB | 93.0 KB | 143.0 KB | +143.0 KB |
| `name-colour.chrome` | 0.8 KB | 0.9 KB | 0.9 KB | +0.1 KB |
| `name-colour.sapphire` | 1.3 KB | 5.1 KB | 4.7 KB | +3.4 KB |
| `name-colour.amethyst` | 1.1 KB | 4.7 KB | 4.1 KB | +3.0 KB |
| `name-colour.neon-red` | 1.7 KB | 0.7 KB | 0.7 KB | -1.0 KB |
| `name-colour.electric-orange` | 2.8 KB | 0.9 KB | 0.9 KB | -1.9 KB |
| `celebration.spotlight` | 11.1 KB | 42.4 KB | 80.7 KB | +69.6 KB |
| `celebration.fireworks` | 35.8 KB | 86.4 KB | 81.8 KB | +46.1 KB |
| `celebration.shockwave` | 20.7 KB | 61.4 KB | 65.5 KB | +44.8 KB |
| `celebration.circuit` | 22.5 KB | 56.5 KB | 61.9 KB | +39.4 KB |
| `avatar-accessory.neon-bolt` | 3.6 KB | 3.9 KB | 6.2 KB | +2.6 KB |
| `reaction.captains-calls` | 10.6 KB | 21.7 KB | 22.1 KB | +11.5 KB |
| `tile-style.circuit-trace` | 10.5 KB | 10.6 KB | 12.5 KB | +2.0 KB |
| `card-back.twin-currents` | 0.0 KB | 42.7 KB | 45.7 KB | +45.7 KB |
| `avatar-finish.carbon (per avatar)` | 10.1 KB | 13.8 KB | 13.3 KB | +3.2 KB |
| `avatar-finish.neon-glow (per avatar)` | 23.6 KB | 31.2 KB | 46.4 KB | +22.8 KB |
| Total, items above except avatars | 965 KB | 1817 KB | 2096 KB | +1131 KB |
| Carbon and Neon Glow, every avatar | 1133 KB | 1505 KB | 1904 KB | +771 KB |
