# Vertigo on the arcade scoring standard

**Vertigo** (`vertigo`, `vertigoRev` 1, Dec 2026; Action) flies the Dart, a small light craft, down a course hung
above the clouds, built to Joe's signed round-3 mockup (#752: `docs/mockups/new-games-dec-2026/vertigo.html`,
`games/vertigo.md`, the Blender scene in `src/3d/vertigo.py`). Born on the standard: there is no older stamp. Sim
`src/lib/arcade/vertigo.ts`, course layout and chase camera `src/lib/arcade/vertigoView.ts`, 2D art (the fallback and
the overlay) `vertigo.renderer.ts`, 3D view `src/lib/three/games/vertigo3d.ts` (models `scripts/three-art/vertigo.py`),
stage `src/puzzles/vertigo.tsx`, replay `replayVertigoRun(seed, raw, rev, level)`, check `scripts/vertigo-check.ts`,
oracle `scripts/vertigo-oracle.ts`.

## Rules (vertigoRev 1)

- A 45 s run (48 s round clock), or until the Dart goes through the finish gate (a win) or over the edge (a loss). The
  sim is 2D and track-relative: `s` along the course, `u` across the deck, `h` a hop's height, in course units
  (`VG_U` = 1024 sim units to one of the mockup's units). The course's bends exist in the sim only as a sideways drift
  on turn pieces (outward, on the Dart and its steering target alike), so a turn must be steered into; the 3D view and
  the 2D art lay the same pieces out in the world (vertigoView.ts) and never write to the sim.
- **One input kind** (k1) a tick: `a` the steering change (±4 units; the thumb's slide, relative), `b` 1 to hop, `c` 1
  to spend a boost cell. The Dart chases its steering target at `VG_LAT` (96) a tick, held within ±2.6 units.
  A 40-tick launch only steers; a hop lasts 48 ticks (0.8 units high) and is taken only on the deck; a boost lasts 96
  ticks at ×1.5 and needs a cell. The speed rises a fifth over the course (`VG_RAMP`).
- **Pieces**: decks (some turning), glass (narrower, some turning), tiles (three columns in rows of 0.8 units; weak
  tiles hold `VG_WEAK_GRACE` ticks, then drop), gaps (must be hopped), sliding platforms (ride the platform, 60 % of
  the deck's half width, or hop it), the start pad and the finish deck with the gate 0.6 units in.
- **Boost cells**: riding an edge strip (amber, 62–96 % of the half width) on the ground for 36 ticks fills a cell, one
  a strip, up to three; the run starts with one.
- **Gems** (40 points on the share taken): an arc over every gap and platform (the sides at the height a centred hop
  passes them), three on the inside line of every turn (on tiles, the sound tile of that row), two on each strip.
- **The deal** (`vgDeal`, from the room seed and the level): the course's pieces (every level's own set plus menu
  draws to about 30 s at plain speed, shuffled), turns, weak tiles, platform timing, strips and gems. The course is
  drawn again (up to 40 times; 1.1 draws on average) until the oracle takes every gem and reaches the gate under the
  plain-speed time, so every deal at every level can reach 200. The oracle's finishing tick is the deal's par.
- **Controls**: drag in the strip at the bottom to steer (the Dart moves as far as the thumb slides), tap it to hop,
  swipe up to boost. Computer: ← → or A D steer, Space or ↑ hop, Shift or W boost.

## Levels (gameLevels.ts mirrors VG_LEVELS; vertigo-check proves they agree)

| Level | Speed (units/s) | Deck half width | Glass half width | Curvature | Drift | Weak tiles | Platform swing | Every course has |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Easy | 2.58 | 1.35 | 0.62 | 0.10 | 10 | 18 % | — | two gaps, glass, tiles |
| Normal | 2.87 | 1.00 | 0.46 | 0.14 | 16 | 34 % | 55 % | glass in a turn, a platform, tiles, a gap |
| Hard | 3.11 | 0.85 | 0.40 | 0.17 | 22 | 40 % | 60 % | glass in a turn, two platforms, tiles in a turn, a gap |
| Expert | 3.63 | 0.72 | 0.34 | 0.20 | 30 | 46 % | 62 % | tiles and glass in turns, two platforms, the longest gap |

Widths, curvature, weak tiles and swing are the mockup's LV table; the speeds follow the design page's ×1.0 / 1.1 /
1.2 / 1.4 rather than the mockup's LV speeds. Weak tiles are 25 points likelier after a tile run's first two rows.

## Parts (200 in all)

| Part | Max | How it pays |
| --- | ---: | --- |
| Course (core) | 120 | `stdLine(120, reached, course)`: the distance reached, all of it at the gate |
| Gems | 40 | `stdLine(40, gems, course's gems)` |
| Pace | 40 | a finish only: `stdSpeedInt(40, endTick, par, plain)`, all of it at the par, none at the plain-speed time |

No input scores 0; any played run at least 1. The oracle scores exactly 200 through the server replay at every level
(vertigo-check: 80 seeds a level, 400 at full depth).

## The stop rule

A lazy line, holding the centre and hopping every gap and platform on time (with its boosts at the end, or spent at
once), never reaches 200 on any dealt course at any level and its median stays under 100 (vertigo-check), so the
player must read each course's turns, tiles and platforms.
