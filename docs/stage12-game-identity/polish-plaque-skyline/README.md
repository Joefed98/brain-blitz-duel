# Polish: the finish plaque bigger and brighter, Iron Wall's skyline readable (stage 12, 5 Dec 2026)

Joe's polish-week notes, taken early: F5's plaque "could be bigger and brighter to meet the art direction", and N3's
Iron Wall skyline "barely shows at phone size". Display only: no stamps, no sim, score, grade, deal or stored-result
change, nothing on Iron Wall's road.

Stacked on N3 (#644, whose skyline this changes) with F6 (#635) merged in (it changes the same plaque file); both are
approved and with the captain, and their commits drop out of this PR's diff once they land.

## The plaque (`src/lib/arcade/finishPlaque.renderer.ts`, every Action, Strategy, Cards & Board and Sports game that uses it)

- **Bigger**: drawn 1.15× about its centre (`FINISH_PLAQUE_SCALE`), never wider than the world less 20 px;
  `finishPlaqueHeight` reports the larger height, so games that keep the plate clear of their controls keep it clear.
- **Brighter, glow and shine**: a soft halo of its accent round the plate; a lifted navy plate (lighter at the top) with
  a faint gloss band; a polished frame (hot gold along the top, deep gold along the bottom, 3 px, glow 28); the landed
  headline in a gold gradient with more glow; the light sweep twice as bright; 12 sparks, a little larger (8 before).
- Unchanged: timings (`FINISH_PLAQUE_MS`), the count-ups, chips and pips, reduced motion (the finished plaque, still),
  reduced effects (no blur or halo, 4 sparks), and the rule that the game's own moment plays first.

## Iron Wall's skyline (`src/lib/arcade/bastionTank.renderer.ts`)

- The masonry in its own stone (`BT_MASONRY`: lighter and warmer than the ridges, a sunlit face and a shaded side per
  setting), so the forts and wall stand off the peaks.
- The forts larger (34, 28 and 40 px tall, was 22, 18, 26), seated 3 px into the field, towers lit on the left and shaded
  on the right, lit tops, three arrow slits a tower; the second fort moved right of the road's clear band (it was inside
  it, so it was never drawn).
- The distant wall 10 px tall (was 7) with 4 px merlons, a lit top course and a shaded foot.
- The dunes nearer, larger, lifted off the field and shaded by one soft fall of light (sunlit windward to shaded lee, no
  hard ridge line), still each wholly off the road at its own depth (`roadHalfAt(y) + 14`) and the vanishing point's
  40 px band clear; no dune's end within 12 px of the world's sides and the third fort moved in from the right edge, so
  the scene past the world on a computer meets it with no step (bastion-overhaul-check's side seams; a dune's ridge line
  landing on the edge first read as one, 31.5 against the 30 limit, now 16.5).

## Pictures

`sheets/`: the plaque mid-count and landed (Tilt and Gemstone) and Iron Wall's play screen and skyline, before and
after, at 390 × 844 and 375 × 667 (`python3 -I scripts/audit/polish-plaque-sheets.py`, plaque frames cut from
`scripts/audit/finish-audit.ts` videos; before is acd9a09f7, N3 with F6 merged in). Iron Wall ends on its own WALL HELD
card, the plaque's model, not on the plaque. Moon Climb's recorded run timed out in the recorder, so it isn't shown.
