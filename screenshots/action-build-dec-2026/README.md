# Action and Strategy redesign build, 18 Dec 2026: sheets beside the signed mockups

**Round 2 (19 Dec 2026, Joe's second review of #762; Tilt passed):** the Orbit and Iron Wall sheets are re-shot (both
sizes); the Tilt sheets are round 1's. Orbit: a closer, steeper chase camera, so the planets draw larger and the course
climbs the screen, and the rocket 1.2× (display only; the sim's radii are unchanged). Iron Wall: the tanks redrawn larger
on bastionRev 7 (never dealt before, so redrawn in place: 1.4× at the wall, 2.15× at the mockup's lead-tank depth), and
the mockup's brick wall to the bottom of the screen with the gun mounted there and SHELLS / RELOAD as two pills, in play
and in the finish; the town either side of the road stays (Joe likes it). The check-line list is applied
(`CHECK-LINES.md`).

Round 1's review pass after Joe's review of #762 (Orbit warm space and spread planets; Iron Wall dusty sunset, smoke and bigger
far tanks; Tilt orange wood, the gallery-sized disc and the "Into the pit" loss pill; RUN BANKED as the mockup's card in
all three). Each sheet puts the signed mockup phones (Action gallery #712, Strategy gallery #714) beside the build at
the same size, **390 × 844** (`sheet-390-*`) and **375 × 667** (`sheet-375-*`), on the dev server with the 3D view at
its full tier (`__DUELZ_3D_FULL__`, SwiftShader). Build frames are played from the practice round's intro example with a
skill-band bot's input log on a virtual clock (`scripts/shots/three-orbit-shots.ts`, `three-bastion-shots.ts`,
`three-tilt-lean-shots.ts`, with `--end --endms=…` for the finish and `--log=` for Tilt's recorded fall); the sheets are
made with `scripts/shots/beside-sheet.ts`. The raw frames are not committed. The mockups are a different moment of a
different course, so course, wave and score differ by design; the lists are every difference in look and layout.

Sheets per size: `orbit-play`, `orbit-win`, `orbit-loss`, `iron-wall-play`, `iron-wall-win`, `tilt-play`, `tilt-win`,
`tilt-loss`. There is no Iron Wall loss sheet: no bot in the shot tool loses a run (the weak bot clears all five waves
at 155), so the loss finish (the heavy's shell cracking the parapet, the shake and red edge, the card's "Wall breached"
line) is built from the gallery brush and checked in code (`iron-wall-view-check`), not shot.

## Changed in this pass

- **Orbit:** warm space (the sun's glow and a warm haze, not plain purple), a cracked lava world in the dealt course's
  planets (emissive cracks), the next five planets spread across the screen instead of a small cluster in the centre.
- **Iron Wall:** the play view uses the gallery's dusty sunset with smoke plumes from the first wave (it used to follow the
  wave from a blue-grey day sky). Far tanks are drawn and collide bigger on a new stamp, **bastionRev 7** (pin
  `bastionPreBig`; round 1's size `s + floor((256 − s)·s / 384)` at depth s, redrawn in round 2 as
  `floor(358·s·(512 − s) / 65536)`; all 600 seeds reach 200, 48 of 48 rev 6 runs replay exactly, 0 art points outside
  the collision bounds, `bastion-big-check`).
- **Tilt:** the table is the gallery's orange wood (the 3D table and, with its own lift, the 2D fallback); the leaned
  disc grows to the gallery's width (on 375 × 667 into the bleed, below); the red "Into the pit" pill under the disc at
  a fall, and "Into the pit in maze n" as the run's line when time runs out after a fall in the current maze.
- **All three:** RUN BANKED is the mockup's card (eyebrow, title, each part, the score), counted up and finished before
  the arena loop parks at 2 s (`runBankedCard.renderer.ts`).
- **375 × 667:** the world box is narrower than the phone there, so the 3D canvas now runs to the screen's sides and the
  camera widens to match (the box draws as before); at the finish the side strips copy the 2D layer's edge columns, so the
  dim and the gallery backdrop carry on to the edges (`docs/three-engine.md`, "The bleed past a narrow world box").

## Orbit (`sheet-*-orbit-play`, `-orbit-win`, `-orbit-loss`)

1. Header: the mockup is the room header (Orbit, "Round 3 of 6", Score, avatar); the build is shot in practice (the
   app's own header). Same for all three games.
1a. At 375 × 667 (all three games): the 3D world runs to the screen's sides, but the HUD chips, the fuel bar (Orbit),
   the pad (Tilt) and the card stay inside the world box, which is narrower than the phone there; the mockup's span the
   phone's width.
2. Course direction (round 2): the build's camera now sits closer and steeper, so the planets are larger and the course
   climbs the screen from the held planet to the top fifth; the mockup's climbs to a big sun near the top, where the
   build's sun is a glow on the horizon (off to the side early in the run) until the last planets.
3. Sky (round 2): the build's top fifth is warm haze early on (it was the top third); the mockup's sun fills it.
3a. Sizes (round 2): the held planet and rocket are still smaller than the mockup's (the rocket is drawn within 2 px of
   its 10 px hit circle; the mockup's is about twice that). Matching them would change the sim's radii, a new orbitRev
   stamp; this pass changes the look only.
4. Stardust: four-point gold stars in the mockup; small motes on the 3D course in the build.
5. Current orbit: a thin gold ring in both; the build's is a larger perspective ellipse with an inner gold ring.
6. Callouts: the build shows PERFECT ORBIT and CATCH in play (not in the mockup's frames).
7. Lava world: the mockup's is a smooth red-orange planet; the build's is dark crust with glowing cracks.
8. The world's bottom: a thin band of plain space shows under the fuel bar in the build (the play screen's own edge).
9. Win: the mockup's moment is SLINGSHOT beside the sun, its payoff a gold ring round the sun with CORONA; the build's
   0.7 s frame has the rocket's gold trail sweeping into the sun with no ring. The card sits a little higher.
10. Card rows: the mockup lists Planets reached (18/18), Stardust, Sun bonus; the build lists the server's standard parts
    in points (Planets, Speed, Stardust, Slingshots, Asteroid fields, Perfect orbits). The card's score is the phone's own
    sim total (the reveal still shows only the stored score).
11. Loss: the mockup's moment is OUT OF FUEL with the rocket tumbling; the build draws the gallery's loss brush (OUT OF
    FUEL, the dry tumble, the red EMPTY bar) for every loss, so a run that ends on time with fuel left (the weak bot's, on
    the sheet) still shows OUT OF FUEL there; the card's eyebrow gives the real reason ("out of fuel" or "time up").

## Iron Wall (`sheet-*-iron-wall-play`, `-iron-wall-win`)

1. Ground: the mockup is open desert road; the build is the town to the horizon either side of the road (Joe keeps it).
   Both have the brick wall close in front with a pillar either side (round 2). At 375 × 667 the build's pillars stand
   at the world box's edges, with the 3D town beside them in the strips past the box; the mockup's are at the phone's.
2. Tanks (round 2): at the mockup's lead-tank depth the build's medium hull is 77 px wide (the mockup's 95; the four-lane
   road leaves no room for more near the wall); the sheet's frames are a different moment (tick 1500's tanks are far,
   the mockup's lead tank is close). The build keeps the S / M / H badges over far tanks.
3. Controls (round 2): SHELLS and RELOAD are two pills on the wall either side of the gun's mount, as the mockup. The
   build's SHELLS label is champagne gold (the mockup's slate), its cartridges are drawn 15 × 18 (the mockup's are a
   little taller), and the reload bar is full green when ready (the mockup's is a dark bar with its green zone); during a
   reload "Tap while the needle is in the green" shows on a dark chip above the pills (not in the mockup).
   The pills are drawn in the world box, so at 390 × 844 they sit about 60 px above the phone's bottom with the brick
   wall carrying on below them; the mockup's sit at the phone's bottom. The wall line is a little lower on the build's
   screen (the sim's wall, 600 of 720).
3b. The gun (round 2): mounted at the bottom in a dark dome with a gold rim, as the mockup; the build's barrel lays on
   the crosshair (the mockup's stands straight up) and its muzzle flash is the game's four-point star.
4. The thumb: the mockup draws a ghost thumb circle and a line to the crosshair; the build does not.
5. The reload window: the build lights the screen's edge gold while the green window is open (not in the mockup).
6. Win: WAVE 5 CLEARED, the smoke, the dim and the card as the gallery; the build hides the WAVE / DRONES / BASE chips and
   the panel through the finish (the mockup keeps them).
7. Words: the mockup's moment reads WAVE CLEAR and its card's eyebrow "Iron Wall · wave 5 cleared"; the build's read
   WAVE 5 CLEARED and "Iron Wall · every wave cleared" ("base held" when time runs out, "wall breached" on a loss).
8. Card rows: the mockup lists Armour destroyed (63/63, a count), Weak spots, Base intact; the build lists the standard
   parts in points (Armour, Weak spots, Fast reloads, Drones, Base intact).
9. The finish's lower screen (round 2): the brick wall and the gun run to the bottom, as the mockup; under RUN BANKED the
   scene below the world box dims with the world (the gun's dome below the box is a shade darker than above it).
10. At 375 × 667 a thin vertical line can show at the world box's right edge through the finish (the gallery brush's own
    edge), and the strips beside the box show the 3D town until the dim starts.

## Tilt (`sheet-*-tilt-play`, `-tilt-win`, `-tilt-loss`)

1. Table: the same orange wood; the build's has a darker vignette at the edges and finer plank lines.
2. Disc: as wide as the mockup's; its centre sits about 50 px lower at 390 × 844.
3. Pad: the build's pad is smaller and about 40 px higher (`TILT_PAD_CY`), with the same rim and ticks.
4. Chips: the same three; the build's par chip reads "Over par" once the par time has gone.
5. Loss: in the mockup a pit ends the run; in tiltRev 14 (as every Tilt stamp) a fall costs time and the clean run and
   the marble starts again, so the build shows the pill at the fall and the run's loss is time up (the card's line
   "Into the pit in maze n" when the last fall was in the current maze).
6. The falling marble is drawn shrinking where it fell, not sunk in the pit as the mockup draws it.
7. Win: the gold ring from the last cup and the card as the mockup; the build's card is the strategy card (one line of
   parts beside the score), and the "Drag here to lean the disc" hint shows faintly under it.
