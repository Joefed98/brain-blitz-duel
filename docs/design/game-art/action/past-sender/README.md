# Past Lives' and Return to Sender's pictures (`public/action/pastlives/`, `public/action/sender/`)

The signed mockups' own scenes (PR 986, `docs/design/new-games-dec26/stage-2/source/`), rendered in pieces for the 2D canvas. No
outside data: every shape, texture and colour comes from the scripts here. The Captain is the app's own
(`docs/design/captain/`), drawn live.

Their colours are their own (Joe, 27 Dec 2026), so neither looks like another game: Past Lives a navy deck with cyan ghosts and warm
cells, Return to Sender an emerald and yellow nebula with brass hulls, and no green or yellow ship to lose in it.

In a scratch folder outside the repo:

1. `python sheets.py <plates folder> <sheet…>` (a Python holding `bpy` 5) renders the sheets (`lib.py` and `parts.py` hold the materials and the
   pieces): `past_floor`, `past_kit`, `past_box`, `sender_kit`, `sender_ground`, `sender_box`.
2. `node pack.cjs <plates folder> [name…]` writes the app's webp files. `paint.js` paints what the sheets have none of, the emerald
   and yellow nebula (`A.emerald`) and the fireballs, and `pack.cjs` lays the mockup's bloom over the sky and the deck.
3. `bun scripts/action-art.ts` writes their versions into `src/lib/arcade/actionArt.data.ts`.

Everything is seeded: the same inputs give the same pictures.
