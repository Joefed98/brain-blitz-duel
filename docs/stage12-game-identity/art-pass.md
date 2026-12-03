# Part 2: the art pass, before the beta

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

### The pieces

| Piece | Today on main | The art pass |
|---|---|---|
| **Card arts** | 14 rendered and on; 9 rendered and off; 9 flat (inventory 28 Nov) | Stage 6's 3b (the 7 tier arts) and 3c (the other 14), each a whole scene with depth, the subject's weight on the right two-fifths; **Diamond Plate** (steel tread plate under a raking light, no glints), **Frost** (frosted glass with an etched fern of ice, a cool rim light, no snowflake sparkle) and **Aurora** (one green-to-teal curtain over a dark ridge, no rainbow bands) redrawn; 3d's portrait crops of the 11 kept |
| **Frames** | Bronze, silver, obsidian rendered; the rest flat or off | S5 PR D: all 16, Championship, the 7 season frames, Founding Supporter; each prestige frame its own crafted object (Founding a crest and plaque, Top 500 a coronet, Season 1 its gem and numeral) |
| **Avatars × finishes** | 32 avatars rendered (helmet tint passes for the 32 player colours) | Each finish (chrome, carbon, holographic as a calm thin-film, neon glow as lit edges, …) is a material, so each avatar × finish is a whole render: 224, plus the 10 gem swatches as cut stones |
| **Badges** | 54 enamel pins in the four shapes, enamel by rarity | Stage 6's rule: one dark navy enamel, the metal (by rarity) sets the rim and the raised icon; re-rendered in the locked studio |
| **Tier emblems** | 8 rendered (S5 B, Joe's revision) | A consistency pass only; the season emblem follows |
| **Trophies, medals, podium** | Rendered (S5 C) | One-light consistency; the podium scene for stage 8's winner reveal |
| **Captain Joulz** | Two app poses rendered; celebrations on an older 3D Captain | One rigged model posed from `CAPTAIN_POSES`: ready, win, the run cycle (Roofbound), dance and victory, so every Captain in the app is the same figure |
| **Nameplates** | Flat strip with a veil | The strip as a lit plate under the card art, the veil kept |
| **The rest (PR E)** | 18 emotes, 7 celebrations, 5 tile styles, the accessory, the special edition; 78 shop and 27 look pictures are flat stills | Rendered in the studio; the pictures re-shot from the renders |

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
- **Time**: about 20 s a piece at 64 samples on a 4-core runner; the 224 avatar renders about 75 minutes, the rest under
  an hour a group. Renders run in a session, never in CI (CI runs the hash checks only).

## The order

1. **A1 the studio, locked** (everything after it uses it).
2. **A2 Captain Joulz's rig** (the podium, celebrations and Roofbound's run cycle depend on it).
3. **A3 frames and the nameplate strip** (the most visible: every player row).
4. **A4 pins.**
5. **A5 tier card arts**, then **A6 the other card arts** with the three redraws, then **A7 portrait versions**.
6. **A8 avatars × finishes.**
7. **A9 podium, trophies and emblems** in one light.
8. **A10 everything else**, then the shop and look pictures re-shot last, since they show the finished items.
