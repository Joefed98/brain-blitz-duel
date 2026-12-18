# Action and Strategy redesign build, 18 Dec 2026: sheets beside the signed mockups

Each sheet puts the signed mockup phone (Action gallery #712, Strategy gallery #714) beside the build at 390 × 844, on
the dev server with the 3D view at its full tier (`__DUELZ_3D_FULL__`, SwiftShader), the 2D fallback beside it. The
build frames are played from the practice round's intro example with a skill-band bot's input log on a virtual clock
(`scripts/shots/three-orbit-shots.ts`, `three-bastion-shots.ts`, `three-tilt-lean-shots.ts`); the sheets are made with
`scripts/shots/beside-sheet.ts` (the raw frames are not committed: the shot tools write them again to `orbit/`, `iron-wall/` and `tilt/` here). The signature-mechanics pictures are in `signature/` (`docs/mockups/signature-dec-2026/`). The mockups are at a different moment of a different course (the gallery's own scene),
so the course, wave and score differ by design; the lists below are every difference in look and layout.

## Orbit (`sheet-orbit-play.webp`, `sheet-orbit-finish.webp`; mockup round 3 "in orbit", finishes round 4)

1. Course direction: the mockup's course runs up and to the right towards a big sun at mid-height; the build's runs
   where the dealt course goes (up and left here), the sun small and far until the last planets.
2. The current orbit: a solid gold ellipse in the mockup; the build draws the current orbit as a dashed line in the
   planet's own colour and the next as cyan dashes (the mockup's next orbit is cyan dashes too).
3. Empty sky: the build's chase camera leaves the top third of the world empty early in the course (the mockup's sun
   and planets fill it).
4. Stardust: the mockup's motes are large four-point gold stars; the build's are small dots on the 3D course.
5. HUD chips: the mockup has PLANETS and SLING on the first row and DUST under them; the build has all three on one row.
6. Fuel: the mockup's pill reads "Full"; the build's reads the seconds of thrust left ("2.3 s") as today.
7. The PERFECT ORBIT callout is drawn mid-screen in the build (not in the mockup frame).
8. Planet look: the mockup's current planet is a cracked lava world; the build uses today's planet maps on lit
   spheres (the dealt course's own planets).
9. The round header (mockup: room header with the score ring and "Round 3 of 6") is the app's own practice header in the
   build.
10. Win finish (`sheet-orbit-finish.webp`): the sling round the sun, CORONA and the dim then RUN BANKED, held 2.6 s, as
    the gallery. Differences: the mockup's moment shows SLINGSHOT and its payoff a gold ring round the sun; the build's
    payoff frame shows the gold flight line into the sun instead of the ring. The mockup's RUN BANKED is a card listing
    Planets reached, Stardust, Sun bonus and the score; the build's is the words alone over the dimmed scene (the score
    is in the header, and the reveal that follows lists the parts).
11. The loss (OUT OF FUEL, the dry tumble) is built the same way; it is not on the sheet because the shot's bot reaches
    the sun.

## Iron Wall (`sheet-iron-wall-play.webp`, `sheet-iron-wall-finish.webp`; mockup round 5 Normal aim, finishes round 4)

1. Sky and town: the build's setting follows the wave (wave 1 here: dusk, grey mountains, a pale town); the mockup shows
   wave 3's sunset desert with smoke columns. Later waves in the build are the sunset setting (see the finish frames).
2. Tank labels: the build keeps today's S / M / H letter badges over the tanks; the mockup has none.
3. Tanks: smaller and further up the road in the build at the same moment (the sim's lanes and depths); the mockup's
   lead tank is larger and nearer.
4. The gun: the mockup shows the player's tank on the wall with its barrel swung towards the crosshair; the build shows
   today's straight barrel early in the run and the tank on the wall later (as in the finish frames).
5. The thumb: the mockup draws a ghost thumb circle and a dotted line to the crosshair; the build does not.
6. Shells: gold cartridges in the mockup, today's orange bars in the build; the reload bar is the same.
7. The world ends at the wall in both; the panel below is the same height.
8. The round header differs as Orbit's (practice header in the build).
9. Win finish (`sheet-iron-wall-finish.webp`): the last heavy burning, WAVE 5 CLEARED, the smoke, the dim and RUN BANKED
   within the 1.8 s hold, as the gallery. Differences: the build hides the WAVE / DRONES / BASE chips and the SHELLS /
   RELOAD panel through the finish (the mockup keeps them); a WEAK SPOT ×2 callout from the last shot shows in the first
   frame; RUN BANKED is the words alone, not the mockup's card of Armour, Weak spots, Drones, Base intact and the score.
10. The loss (the heavy's shell cracking the parapet, the shake and red edge) is built from the same gallery brush; not
    on the sheet because the shot's bot holds the wall.

## Tilt (`sheet-tilt-play.webp`, `sheet-tilt-finish.webp`; mockup round 4 play, win, loss)

1. Table: light honey wood in the mockup; the build keeps today's dark walnut table (tiltRev 13's scene).
2. Disc position: the mockup's disc is higher (centre at about 47 % of the world) and nearly full width; the build's
   is centred at half height and slightly smaller.
3. Camera: the mockup leans the camera further (a flatter oval); the build's leaned table uses 21° (`TILT_LEAN_CAMERA_DEG`)
   so every wall and pit stays readable while the table tips 6.5°.
4. Pad: the mockup's pad is smaller and lower, with a gold rim and tick marks; the build's has the ticks and rim and sits
   about 40 px higher (`TILT_PAD_CY` 726 of 820).
5. HUD chips: the same three chips; the build's par counts down in seconds as the mockup's.
6. The 2D fallback draws the same layout flat (no lean shown on the disc; the pad still shows the lean).
7. Loss: the mockup's loss ends the run in a pit with "Into the pit"; the build's falls keep the run going (a fall costs
   time and the clean run, as every Tilt stamp), so "Into the pit" is a callout at each fall and the run's loss is "Time up".
8. Win: the gold ring swells from the last cup with sparks, then "Under par" (or "Cleared"), the dim and RUN BANKED, as
   the mockup; the build's marble is drawn sunk in the cup rather than glowing on its rim.
