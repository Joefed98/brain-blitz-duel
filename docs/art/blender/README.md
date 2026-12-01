# Identity art in Blender (S5)

Step 1, the style sheets, for Joe's approval before the full set. Nothing in the app reads these files yet.

- Sheet 1 (27 Nov 2026): `style-sheet/`, rendered by the script as it stood at commit f7955be6.
- Sheet 2 (28 Nov 2026): `style-sheet-2/`, the script as it stands: all seven tiers (matte → brushed → polished →
  live current), the avatar helmet at 70 % of the disc, the player-colour tint passes, both podium options, heavier
  and glossier pins, both collection stars.
- Emblem revision (28 Nov 2026, Joe: Lightning and Top 500 looked alike at 36 px): `emblem-revision/`, Lightning with a
  thicker, brighter current and a cyan glow, Top 500 in its own platinum-white with gold, a crown of five bolts above
  the shield and a dark bolt; sheet `screenshots/identity-blender-nov-2026/lightning-top500.webp` (beside sheet 2).
- `badge-shapes.md` (approved by Joe, 28 Nov 2026): the proposed shape for each of the 54 badges (waiting for Joe's OK; no badge is rendered before it).

Player colours: an avatar's paint is not rendered in 32 colours. Three passes are rendered once per avatar
(`avatar-<id>-tint-base`: the avatar with the helmet in white paint and no gloss; `-tint-gloss`: only the helmet's
clear coat; `-tint-mask`: the helmet's coverage), and the app draws base, then the player colour multiplied inside the
mask, then the gloss screened on top. Finishes and gems are pre-rendered whole.

- `style-sheet/*.webp`, `style-sheet-2/*.webp`: the 768 px masters (transparent), rendered by `scripts/identity-art/identity_art.py`
  (Blender 5.3 as a Python module, Cycles CPU, fixed seed and samples, OpenImageDenoise, a procedural studio, no
  image inputs). Every shape is the approved geometry (docs/art/source/gen.py, docs/art/badges/source/badges2.py,
  docs/art/avatars/source/avatars.py), extruded, bevelled or moulded, with the `--jz-metal-*` stops as materials.
- The avatar helmet is "inflated": a height field raised from its approved outline (`Dome`, `inflate`), so each of
  the 32 avatar outlines becomes a moulded vinyl-toy body, and the visor and ridges sit on its surface.
- Contact sheets: `scripts/identity-art/contact_sheet.py <masters> <out>` writes 2x WebPs at 36, 56, 96 and 168 px and
  dark / light 390 px pages beside today's art (sheet 2's layout); the screenshots are in
  `screenshots/identity-blender-nov-2026/` (`style-sheet-*` sheet 1, `style-sheet-2-*` sheet 2, each page in two halves).

Reproduce:

    python -m venv <dir>/bpyvenv && <dir>/bpyvenv/bin/pip install bpy pillow
    <dir>/bpyvenv/bin/python scripts/identity-art/identity_art.py --out=<dir>/renders --size=768 --samples=96

## Trophies, medals, the podium, awards and Captain Joulz (PR C, 29 Nov 2026)

Joe's approvals of 29 Nov 2026: the medals, Captain Joulz (ready and win), the bronze, silver and gold trophies on
finished plinths (polished dark enamel, a bevelled edge, a fine edge line in the cup's metal; silver's base a deeper steel),
the Championship in Joulz's own language (near-black navy shield with the white-gold bolt, thick polished gold, polished-gold
crown bolts, a soft tight cyan glow and a fine, jagged, branching current close to the cup; no rays or wings), the podium
block per place (gold, silver, bronze), and the awards Fastest Finger (a bolt with speed lines), Perfectionist (a cut
diamond) and Comeback Kid (three rising chevrons). So Close was redrawn twice (a chequered flag, two bars and two arrows
were declined); the two options now are two bolts tip to tip with a spark across the gap and a gauge whose needle stops
short of the top mark.

- `scripts/identity-art/trophy_build.py <out> [piece…] --font=<Archivo 900 ttf> --samples=64 --ss=2 [--scale=1]` renders
  `trophy-<kind>`, `medal-<metal>`, `podium-<place>`, `award-<id>-<option>` and `captain-<pose>` at the shipped sizes (an
  orthographic camera over each approved box, as the emblems: the render drops into the drawing's place and nothing in a
  layout moves; the podium blocks are cropped to their alpha). The geometry is read from `markup.ts` / `gen.py` and the
  approved Captain SVGs, extruded and lit in the studio of the other identity art. `_lightning` (midpoint displacement
  with forks) draws the Championship's current.
- `scripts/identity-art/publish_trophies.py <renders> [--close=bolts|gauge] [--check]` writes
  `public/identity/{trophies,medals,podium,awards,captain}/<name>.webp` (quality 88; podium blocks 640 px wide) and
  `src/design/art/trophyArt.data.ts` (each file's hash, the podium sizes, the total). `--check` rebuilds in memory.
- The app: `src/design/art/trophyArt.ts` and `podiumArt.ts` answer a render's URL (`?v=<hash>`) or null; `Trophy`,
  `MedalArt` and `Captain` draw it in the approved box, else the approved SVG; `PodiumBlock` (the room's podium and the
  leaderboard's top three) draws the place's block with the name and total (or value and time) in its recessed panel, else
  today's flat step; `PodiumAwards` shows each award's medallion. The approved SVGs and `public/art/captain-joulz-*.svg`
  stay in place.
- Shots: `bun scripts/shots/identity-shots.ts --tag=before|after --kind=trophy,medal,podium,award,captain`.
