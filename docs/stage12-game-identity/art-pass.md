# Part 2: the art pass, before the beta

**Slim scope (Joe, 3 Dec 2026):** only what isn't yet rendered in Blender, plus the withdrawn cosmetics brought back
through Blender (`docs/economy/withdrawn.md`: 28 of the 72 are still withdrawn), in four PRs, A1–A4 in `plan.md`.
The direction below stands; the pieces and the order are the slim ones.

Every piece of identity art at one level: classy, clean, elegant, orderly, beautiful, magnificent. Premium, never
cheap. This builds on what is already on main (S5's Blender identity art: the 32 avatars, the 10 gems, the 54 badges,
the tier emblems, trophies, medals, podium blocks, awards and Captain Joulz's two poses, `scripts/identity-art/`,
`public/identity/`) and the cosmetics art direction of 15 Nov 2026 (`docs/design/cosmetics-redraws/ART-DIRECTION.md`),
and takes in stage 6's art PRs (3a pins, 3b tier arts, 3c the other 14 arts, 3d portrait versions) and S5's PR D
(frames, the nameplate strip) and PR E (everything still flat).

## The direction

**One sentence:** objects from a jeweller's and a watchmaker's bench, lit in one studio, sitting on Joulz's navy-black.

1. **One studio for everything.** One rig (a large soft key from the top left, a cool rim from the right, a warm low
   fill, a dark navy world), one camera rule (orthographic over the exact box the app draws, so a render drops into the
   drawing's place and no layout moves), one material library. Nothing is lit differently from its neighbour on a screen.
2. **Real materials, few of them.** Champagne gold (`--jz-metal-*` stops), white gold, steel (brushed and polished),
   bronze, black nickel, platinum; one dark navy enamel; black lacquer; cut glass and gems with real refraction;
   emissive light only where something is a light. Roughness and bump carry wear and engraving; never a flat colour,
   never a plastic sheen.
3. **Modelled from something real.** A pin is a die-struck pin (raised metal, recessed enamel, a polished rim); a frame
   is cast or machined (bevels, engraving, inlay, a contact shadow); a trophy has a plinth. No lone blobs or arbitrary
   shapes.
4. **Calm at rest.** No sparkles, glints, glitter, lens flares, confetti, rainbow bands or star bursts. Light comes from
   the material's own reflections. Motion only on prestige items, slow (a drift of light across metal), stopped under
   Reduce Motion and the battery saver.
5. **Order.** Centred, symmetric where the object is, consistent margins inside each box; the same weight of contact
   shadow everywhere; one accent a piece (the frame's metal on a card, stage 6's rule).
6. **Read at every size.** Each piece is judged at its smallest use (36 px for a pin or emblem, the 40 px nameplate strip,
   a 56 px avatar) before its largest; a piece that blurs small gets a simplified small master, never a blurred large one.
7. **Rarity is unmistakable.** Everyday (one material done well, quiet), Special (two materials, a scene), Prestige (an
   event: precious materials, its own motif, slow motion). Each step reads at the strip's size.
8. **Names always read.** Nothing bright or busy under a name; the card's name side darkened gently; the strip's veil.

### The pieces (slim scope)

Not yet rendered, or withdrawn and still out (checked against `src/config/cosmeticRedraws.ts`, the withdrawal and the
two restore migrations, 3 Dec 2026):

| PR | Pieces | Count |
|---|---|---|
| A1 | The studio, locked; **Captain Joulz on one rig** (ready and win as approved, the run cycle for Roofbound, dance and victory); on it the celebrations: Spotlight, Shockwave, Circuit Overload (withdrawn) and Confetti Pop, Fireworks, Gold Rush, Power Surge (flat), restyled without confetti or sparkle; the special edition, Neon Captain Joulz | 1 rig, 7 celebrations, 1 special edition |
| A2 | **Frames**: Plain, Gold, Diamond, Neon Circuit (live, flat); Founding, Top 500, Championship and the seven Season 1 frames (withdrawn); Founding Supporter (new); the nameplate strip | 15 frames |
| A3 | **Card arts**: Diamond Plate, Frost, Joulz Navy, Neon Skyline, Royal, Static, Top 500 (withdrawn; Top 500 in its platinum-white and gold); Circuit, Sunset, Neon City, Gold Circuit, Aurora, Neon Wave, Grid Runner, Neon Pulse, Neon Circuit (flat). **Name colours**: Electric Orange, Neon Cyan, Neon Pink, Neon Red (withdrawn) as material textures, Chrome's method | 16 card arts, 4 name colours |
| A4 | **Emotes**: Banter, Holo Stickers, Live Wire (12, flat) and Spark, Zap, Retro Arcade (6 emotes; the 3 packs withdrawn); **tile styles**: Brushed Gold, Blueprint, Obsidian Glass, Neon Dots, Neon Grid (flat); the Neon Bolt accessory (withdrawn); the 10 gem swatches as cut stones; the 78 shop and 27 look pictures re-shot from the renders; then **one restore migration** for every withdrawn item Joe approved | 18 emotes, 5 tile styles, 1 accessory, 10 swatches, 105 pictures |

Directions for the three named redraws: **Diamond Plate** steel tread plate under a raking light, no glints; **Frost**
frosted glass with an etched fern of ice and a cool rim light, no snowflake sparkle; **Aurora** one green-to-teal curtain
over a dark ridge, no rainbow bands.

**Already rendered, so not in stage 12:** the 32 avatars and the four finishes (restored 18 Nov), the 54 pins, the
eight tier emblems, trophies, medals, podium blocks and awards, Captain's two app poses (re-matched on the rig only),
the 14 card arts and the Bronze, Silver and Obsidian frames already rendered and live, the three card backs. Stage 6's
own art PRs (the pins' navy-enamel re-render, the portrait crops) stay in stage 6.

## How to render: Blender headless, in one batch

The Orbit-planets and identity-art method, made one pipeline:

- **Blender as a Python module** (`bpy` 5.3 from PyPI in a venv outside the repo), Cycles CPU, fixed seeds and samples,
  OpenImageDenoise; procedural materials and approved geometry only (no image inputs but the approved SVGs and the
  Archivo static instance), so every render is reproducible.
- **One manifest, one runner.** `scripts/identity-art/render-manifest.json` lists every piece (id, builder, box, size,
  samples, approval state); `render_all.py --only=<group> [--check]` renders a group, `--check` rebuilds in memory and
  compares hashes (the `--check` every bank and art script in the repo has). Builders stay one per kind (`badge_build.py`,
  `trophy_build.py`, `avatar_build.py`, new `frame_build.py`, `card_arts.py`, `captain_rig.py`), all importing one
  `studio.py` (the rig and materials), so a light change is one edit.
- **Publish** writes `public/identity/<group>/<id>.webp` (quality 88, at the shipped size and 2×) and a `*.data.ts` of
  hashes the app reads; the app falls back to today's drawing when a render is missing. Out of the offline download
  where today's are.
- **Approval** from contact sheets (`contact_sheet.py`: 36 / 56 / 96 / 168 px, dark and light pages, beside today's), one
  group at a time; nothing is published unapproved.
- **Time**: about 20 s a piece at 64 samples on a 4-core runner, so each group renders in under an hour. Renders run
  in a session, never in CI (CI runs the hash checks only).

## The order

1. **A1** the studio and Captain Joulz's rig (N3's Roofbound run and the celebrations depend on it).
2. **A2** frames and the nameplate strip (every player row shows them).
3. **A3** card arts and name colours.
4. **A4** the rest, the re-shot pictures, then the restore migration (the only full-suite PR of the four).

Each group is approved by Joe from its contact sheet before it is published; a withdrawn item stays off until the
restore migration brings it back.
