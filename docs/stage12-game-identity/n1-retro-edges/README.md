# Stage 12 N1: the Retro games' world past the board, and Tempo's note (5 Dec 2026)

From Joe's game notes (plan question 14, recommendation taken: "each game's own world continued past the fixed world,
quiet and still, as the Action games do; never a flat fill or a black strip"). Display and sound only: no stamps, no
change to any sim, score, grade or stored result.

## The edges

The ten Retro games' play screens filled the space round the world (below it, beside it on narrower phones, above a
centred one) with things made for the purpose: flat gradients, an invented pixel floor (Breaker), rows of lamps (Rally,
Pinball), drifting notes (Tempo), colour-stepping stars (Meteor), reactions (Fission), drones (Spacewalk). Now each game's
own static backdrop carries on past the board (`src/lib/arcade/worldContinued.renderer.ts`): the backdrop painter the
world itself uses, painted into an offscreen layer once and reflected at each of the world's edges, so the row just
outside an edge is the row just inside it (no seam, no step) and the scenery runs on as far as the screen goes.

| Game | Past the board |
|---|---|
| Hover | Its night sky (gradient, star dust, nebula, stars) at the gate colour the sky shows; repainted when the nebula changes colour (every 7 gates, the slot's sceneKey) |
| Breaker | Its navy night with stars and the wall light (the invented floor grid gone) |
| Rally | Its floor: the checker, glow, court surface and grid, without the court's lines and brackets (the lamps gone) |
| Tempo | Its stage: the synthwave sky, lanes, rails, floor grid and glass floor at the lane count shown; repainted when the lanes change (the notes gone) |
| Meteor | Its deep space with nebulae and stars round the centred board (the black margin and colour-stepping stars gone) |
| Spacewalk | Already continued its space and start deck (polish plan C1.11); its drifting drones removed |
| Wavefront | Already continued its sky (polish plan C1.4), unchanged |
| Fission | Its sky continued under the floor, starting from the ground's own dark teal so the floor stays a soft edge (the reactions gone) |
| Pinball | The table's surround (black under its deep purple glow) painted on in the same coordinates (the lamps gone) |
| Blockzone | Its cabinet: navy, stars and the synthwave floor |

Everything round the boards is still: painted once per size and per scene step, never per frame. `ARENA_FILL_MOVING` is
Roofbound alone; all ten are in `ARENA_FILL_SIDES`, so arcade-fill-check now also judges their sides.

## Tempo's note

`beat.note8bit.mp3` (slot `beat.note`, volume 0.8) re-levelled by `scripts/sound-audit-nov-2026/fix.py` on the longest
effects' target (`TARGET_OVERRIDE`): −25.7 → −16.6 LUFS (`measure.py`), true peak −1.3 dBFS, 140 ms, manifest unchanged
(`docs/audit-nov-2026/audio-fixes.md`, last section).

## Pictures

`sheets/`: the ten play screens before and after at 375×667, 390×844 and the iPhone 11 home-screen app (414×896), each
pair with its lower part shown again larger (`python3 -I scripts/audit/n1-edges-sheets.py`; the 390 and app frames from
`arcade-fill-check --shots`, the 375 ones from `scripts/shots/capture.ts --phases=play`, before taken in a worktree of
main at 550677539).

## A note on Pinball

arcade-fill-check fails Pinball at the iPhone 11 home-screen size on main as well (550677539, before this change): "border
line along the world's right edge, 7px inside". The line and the columns it is compared with all sit inside the world
(the table's plunger-lane wall), so no fill can change it; it is reported, not fixed here.
