# Apex (racing): the Sports redesign build (Dec 2026)

Built to the signed gallery #715 (`claude/sports-gallery-dec-2026`: README's Apex sections, the round 1/2/3 Apex pictures,
`docs/mockups/sports-gallery/src/apexScene.js` and `apexPage.js`). The sheet is `racing-sheet.png` (each moment's
signed 390×844 mockup on the left, the build in the app on the right, then the win and loss sequences as strips).

## The stamp

**No new stamp.** The gallery changes no rule, generation, physics, timing or scoring for Apex, so racingRev 5 stays the
dealt stamp and every older stamp is untouched (no sim file changed). Everything below is display or input mapping, and
the checks prove it leaves replays identical. No legacy fixture was needed (none of the sim is touched).

## What was built

- **The 3D view** (`src/lib/three/games/racing3d.ts`, three-free layout `racing3dLayout.ts`, registered in
  `src/lib/three/gate.ts`): the gallery's chase camera (round 2: a little higher, the road ahead filling the lower
  third) behind the gallery's car (ported from `apexScene.js`), on a circuit built from the sim's own track: each
  segment's curvature and display elevation integrated into a centre line, with the road, the kerb band and the tyre
  walls as ribbons at exactly the sim's lanes (each level's own widths). Kerbs round the corners and an apron
  elsewhere, gravel on corners' outsides, grass, catch-fence posts, the 150 / 100 / 50 boards and the red-ringed
  advisory sign (`racingCornerAdvice`'s speed) behind the outside wall, the braking strip across the road level with
  the 50 board (Easy and Normal, as the 2D aids), the start gantry with its lights (the 2D countdown on top), lit
  grandstands on the start straight and at hairpins, a treeline and hills ring, the sunset sky dome, fog and a low sun
  with shadows. Ghost cars in rooms with name tags. Drawn on racingRev 5 only, on devices whose 3D switch is on
  (`THREE_ENGINE_GAMES` stays empty, as every 3D game so far); the 2D renderer stays the fallback.
- **The circuit crosses itself.** The sim's curvature laid out flat does not close, and two of the three circuits cross
  themselves (a loop's exit over the start straight, lap 2 over lap 1). Near the car only its own stretch is drawn
  (another part is hidden while any of it is within 70 m of the car), and the grass beyond each wall stops where another
  part's ground starts or before a hairpin's centre, so no other road, wall or grass ever stands across or over the
  car's road. (Found by the sheet: on Ridge Loop the exit of the first right-hander passed 2.4 m above the start
  straight and hid the car.)
- **Slide** (display only): the rear steps out with the sim's own slide measure and tyre smoke comes off the rear
  wheels at the limit; dust off the tarmac.
- **Sector chip** for 2.5 s after each sector line: on lap 2's flying sectors "SECTOR 2 −0.34" against the same sector
  on lap 1, green when faster, red when slower; elsewhere (nothing to compare with yet) the sector's own time in a plain
  chip.
- **Easy only: the faint racing line** (out-in-out, 1 m wide, 38 % opacity); never on Normal, Hard or Expert.
- **Win** (after the sim has ended, display only): under the chequered flag the car slides past the line, the drone
  camera orbits from behind round to its side as it stops, "CHEQUERED!", the FINISH chip and the LAP chip (lap 2 minus
  lap 1), then the RUN BANKED pill ("m:ss.s · n of 8 clean"; the score is not repeated).
- **Loss (time out)**: "TIME", the car rolls off to the run-off by the barrier and stops, the red rain light under the
  rear wing blinks with a red glow on the car and the gravel, the camera stops following and settles close behind,
  then RUN BANKED ("n lap(s) · d,ddd m").
- **The finish plays through the end hold.** The stage holds the answer for `racing3dHoldMs` (win 4 s, loss at most
  3.4 s) while the 3D view is up, and keeps drawing through that hold (an over arena used to park after 2 s, which
  froze the drone and never showed RUN BANKED: `arenaFrame(loop, keepMs)` in `src/lib/battery.ts`, asked for only by
  a stage whose 3D view is drawing).
- **World fills to the controls, full width**: the stage's `view3dFill` lays the 3D canvas and its HUD canvas over the
  play screen from the world's slot to the screen's foot, full width; the 2D world box, its canvas, the pointer mapping
  and the joystick are unchanged.
- **Controls**: the one-thumb joystick stays the default. Tilt (lean to steer, full lock at 35°, throttle automatic,
  hold anywhere to brake, a slim lean arc and "TILT n° LEFT/RIGHT" chip) and two-thumb hold zones (left half steers
  left, right half steers right, both brake, none coasts; the held zone lights gold, "BOTH = BRAKE") each show a
  one-time hint low on the screen on their first race. Both send the joystick's own event (`RACING_INPUT_STICK`, steer
  `a` / pedal `b` in steps of 5), so the sim, the input log and the server replay are unchanged. The choice is a
  "Steering: Stick / Tilt / Thumbs" row in the game's menu (`GameMenu`, phones only; Tilt is offered where the phone
  has a tilt sensor, and asks for motion permission on iOS), stored per device (`duelz-apex-steer:v1`).

## Proofs (three-racing-check, new; run 10 times: 10 of 10 passed, slowest 13.4 s)

- circuit: 254,016 road, kerb and wall vertices on 3 circuits × 4 levels × 2 laps lie on the sim's lanes (worst
  0.005 mm).
- ground: 69,600 outfield edges (both sides, every node, 3 circuits × 4 levels) stay outside every other part of the
  circuit's walls (closest 0.6 m beyond one; checked by brute force against every centre-line node) and none of 69,587
  quads folds over its road. The old fixed 90 m outfield put 787 of 6,762 sampled edges (Normal) inside another part's
  walls.
- crossings: at all 7,740 car positions (3 circuits, both laps) no other part of the circuit is drawn within 70 m of
  the car (another part's road ran within the car's walls at 358 of them; parts were hidden at 1,624).
- bounds: the car's drawn outline spans exactly the sim's ±1.21 m at every yaw up to 0.087 rad (front wheels turned up
  to 0.12 rad stay inside; worst 0.00 mm); road edges, kerbs and walls within 2 px of the sim's lanes through the chase
  camera at 375×615 and 390×792 (7,200 camera poses, worst 0.000 px); the car's widest drawn points within 2 px of its
  collision edges on every pose (worst 0.000 px).
- observe only: 16 recorded runs (12 finished, 4 timed out; every circuit at every level) replay with the 3D view
  drawing 28,338 frames (the race and 4 s of each finish): no state changed, and every score, final tick, checkpoint,
  flag and state equals `replayRacingRun`'s; both finishes were drawn.
- racing line: drawn on Easy only.
- schemes: 4,958 tilt and two-thumb payloads are all the stick's event (k 7, steps of 5) inside `RACING_INPUT_RANGES`
  (`checkInputEvents` repairs none); a 471-event tilt and two-thumb log replays on the server exactly as the sim ran it
  (score 1, tick 5730).
- switch and loading: `THREE_ENGINE_GAMES` empty; the view (with three.js) is a dynamic import from gate.ts; the 7
  light modules never import three.js; the stage asks for the view on racingRev 5 only and the view supports it only.

## Checks run locally (this branch, Dec 18 2026)

| Check | Result |
| --- | --- |
| `bunx tsc --noEmit -p .` | pass |
| three-racing-check (new) | pass; repeat-check 10 of 10 |
| three-tilt-check | 1 fail until the PENDING JOE commit (its exact list of registered views gains `racing`; see check-lines.md); pass after it |
| racing-check | pass |
| racing-render-check | pass |
| racing-levels-check | pass |
| apex-overhaul-check | pass |
| arcade-play-check racing (`--url` the dev server) | pass |
| arcade-device-bottom-check racing | pass |
| bottom-clearance-check racing | pass |
| arcade-standard-check | pass |
| arcade-self-replay-check | pass (370 entries; run before the last view-only edits, no sim changed since) |
| arcade-fx-check | pass (run before the last view-only edits) |
| design-lint-check | pass |
| no-side-effect-imports-check | pass |
| ci-shards-check | pass |
| battery-check | pass (`src/lib/battery.ts` gained the optional `keepMs`) |
| reveal-score-check | pass (32.6 s, final tree) |
| replay-check | 19 of 14,856 fail, all "no stored run on the revision rooms stamp today" for 19 other games (none Apex); the identical 19 fail on main bf811eed, so not from this build |

## Decisions taken without Joe

1. Car drawn at the sim's collision half width (1.21 m to the rear tyres' outer faces); the road is the sim's width
   (narrower than the mockup's 6.5 m). Body yaw capped at 0.087 rad and the front wheels at 0.12 rad in the race so the
   drawn car stays inside its collision width (the finish, after the sim ends, turns them further).
2. Boards and the advisory sign stand behind the wall on the corner's outside; boards and the braking strip follow the
   2D aids (aids ≥ 1: Easy and Normal); the sign is always drawn (the sim's own advice).
3. Kerbs only round corners, a grey apron elsewhere; gravel on corners' outsides.
4. The sector gap compares lap 2's sector with the same sector on lap 1 of this run (the client has no stored best per
   sector); lap 2's sectors 2 and 3 show the gap (lap 1's sector 1 was a standing start, so lap 2's sector 1 shows
   its own time; the last sector ends at the flag, where the FINISH and LAP chips take over); other sectors show the
   sector's own time in a plain chip.
5. FINISH chip without the mockup's "· P1" (practice and rooms have no position at the finish line); LAP chip = lap 2
   minus lap 1.
6. RUN BANKED lines: win "m:ss.s · n of 8 clean", loss "n lap(s) · d,ddd m"; the score is never repeated.
7. End hold: win 4 s; loss's stop compressed to at most 2.4 s (gallery 4.4 s at 9 m/s²) so RUN BANKED shows inside the
   round's 3.5 s margin after the run's last tick.
8. The over arena keeps drawing through the end hold only when a 3D view is drawing (other games keep parking after
   2 s).
9. Steering choice lives in the game menu (the existing per-game settings sheet) as Stick / Tilt / Thumbs, phones
   only; desktop keeps the stick. Tilt full lock 35°; thumbs steer 40 at the middle up to 100 at the screen's edge.
10. The one-time hint shows through the lights and the first 6.5 s of the first race with that scheme (by the sim's
    tick), on the 3D HUD; the 2D fallback shows it in the page for 12 s.
11. Start gantry 20 m up the road from the grid (the 2D renderer's gantry ahead of the car); a grandstand on the right
    after the line so the win's drone has the crowd behind the slide; a tree ring and hills ring for the horizon.
12. Other parts of the circuit are hidden within 70 m of the car, and the grass stops at another part's ground (the
    circuit does not close; see above). The mockup's own circuit was an invented closed loop, not the sim's track.
13. The view supports racingRev 5 only; older stamps draw in 2D.
14. Review shots: a dev-only fast-forward (`__DUELZ_3D_SKIP__`) and frame grab (`__DUELZ_3D_GRAB__`) in the view, so
    the shot tool can skip drawing on the way to a moment and retake a screenshot that shows an older WebGL frame
    (software GL). Production builds drop both.

## Every visible difference (build vs signed mockup, 390×844; 375×667 noted)

**1 Race (boards, sign, braking strip)**
1. The mockup's moment is lap 2 on a sweeping left-hander; the build's is lap 1 approaching the first corner (the
   circuit is the sim's, so the bends are where the dealt track puts them).
2. Road narrower (the sim's width) and darker purple-grey; the mockup's is wider and lighter.
3. The mockup's braking strip is a wide amber-orange band glowing across the road; the build's is a red-tinted strip,
   thinner and less luminous at distance.
4. Boards and the 210 sign are small in the distance in the build (the corner is still ~150 m away); the mockup shows
   no boards in this frame.
5. Mockup's kerb on the right is a continuous red/white band with a gravel trap beside it; the build's kerbs only
   appear in corner zones, with a grey apron on straights.
6. Tree line: the build's is denser and taller near the road; the mockup's is a single even row with hills behind.
7. Car sits slightly higher in the mockup (its rear wing at ~y 610 of 844; build ~y 650) and is drawn a touch larger.
8. Header score shows the live run score (94) in the build; the mockup's shows 0.
9. Sector chip absent in the build's frame (no sector line crossed in the last 2.5 s); the mockup always shows it.
10. Timer and lap differ (0:09.2 LAP 1/2 vs 1:04.4 LAP 2/2): different moments in the race.
11. 375×667: as the mockup, the joystick ring overlaps the car's rear; the build's car is a little higher and smaller.

**2 Sector gap chip (lap 2)**
12. The build's chip reads "SECTOR 2 +0.00" (the oracle drives both laps identically) in green; a real driver shows a
    signed gap, green faster and red slower. The mockup reads "−0.34".
13. Chip font and pill are the same family; the build's pill is a little narrower.

**3 Slide (rear out, tyre smoke)**
14. The build's smoke is sparse white puffs; the mockup's is a dense grey-white plume spreading behind both rear wheels.
15. The build's yaw at the limit is smaller (capped at 0.087 rad by the bounds rule); the mockup's car is turned more.
16. A tall single tree stands at the left edge in the build's frame (the chunk's random tree); the mockup has none so
    close.
17. The build's sector chip shows lap 1's plain "SECTOR 1 10.13" chip in some frames; the mockup's is the green gap.

**4 Easy: the faint racing line**
18. The build's line is pale cyan, straight down a straight in this frame; the mockup's is the same colour, curving
    out-in-out through the bend.
19. The build's line is wider where it meets the car (perspective of a 1 m band close to the camera); the mockup's is a
    thin line.

**5 Win (CHEQUERED!, drone orbit)**
20. The mockup's final frame is the car side-on in front of the main stand, nose to the right; the build's orbit ends
    side-on from the front-left with the stand's end and the gantry behind.
21. FINISH chip: the build reads "FINISH 1:12.0" (no "· P1"); the mockup "FINISH 1:31.8 · P1".
22. LAP chip: the build "LAP −2.52" (lap 2 minus lap 1, green); the mockup "LAP −1.07".
23. The build's grandstand roof is a flat pale wedge and its back wall is dark; the mockup's stand is taller, with
    brighter seats and a visible floodlit roof edge.
24. Tyre smoke during the slide is lighter in the build; the mockup has a heavy white cloud at the rear.
25. The build's CHEQUERED! word sits over the stand at mid-height; the mockup's over the barrier band.
26. RUN BANKED: the build's pill shows "1:12.0 · 8 of 8 clean"; the mockup's win frame (round 2) shows no pill (the
    strip's last frame shows "RUN BANKED" with the score beside it, which the brief replaced by no repeated score).

**6 Loss (run-off, rain light)**
27. The mockup's car stops by the barrier on gravel with a grandstand and catch-fence posts at the left; the build's
    stops on grass by the tyre wall (the sim's run-off on that part of the track is grass), boards and the 210 sign
    beyond.
28. The build's red glow is a softer orange-red pool; the mockup's is a brighter red ellipse on gravel.
29. "TIME" sits higher in the build and in the mockup's style; the mockup's frame has no TIME word (it has faded).
30. RUN BANKED: same pill and wording style ("1 lap · 3,519 m" vs "1 lap · 1,412 m").
31. Camera: the build's settled view is slightly higher and further back than the mockup's.

**7 Controls: joystick (default)**
32. The mockup's frame carries an explanatory card ("JOYSTICK · DEFAULT" and two lines) that is gallery annotation, not app UI; the
    build has none.
33. Ring and knob match in size and colour; the build's knob sits at the top while throttling (the stick's real
    position).

**8 Controls: tilt + first-race hint**
34. Hint wording matches ("FIRST RACE Lean the phone to steer · hold anywhere to brake"); the build's pill is a little
    wider and sits over the car's rear (as the mockup).
35. The build's arc chip reads "TILT LEVEL" at rest; the mockup's "TILT 14° RIGHT" (a leaned phone).
36. The mockup's frame has tyre smoke behind the car; the build's (straight-line, no slide) has none.

**9 Controls: two-thumb zones**
37. The mockup's frame carries an explanatory card (gallery annotation); the build shows the first race's hint instead
    ("FIRST RACE Hold left or right to steer · both to brake").
38. Held-zone gold, the arrows and "BOTH = BRAKE" match; the build's divider line is slightly brighter.

**10 Win sequence (strip)**
39. The mockup's strip starts under the gantry before the line with the chequered beam overhead; the build's first
    frame is already past the line (the flag frame is 0.3 s after the sim ends).
40. The mockup's orbit ends in front of the car; the build's ends at its front-left side.

**11 Loss sequence (strip)**
41. The mockup's roll ends on gravel with a stand on the left; the build's on grass with trees (the place the car runs
    out of time decides the scenery).
42. The build's camera settles in 2.4 s (the round's margin); the mockup's roll is slower (4.4 s).

**Everywhere**
43. Circuit layout: the mockup's is an invented closed loop with long sweeping bends; the build's is the sim's dealt
    track, tighter and with crossings hidden near the car.
44. Distant scenery: the mockup shows more purple hills; the build's horizon is mostly a tree ring with hills behind.
45. The header's game glyph and score are the app's (gold score of the live run); the mockup shows 0 in most frames.

## What remains

- The circuit is the sim's open track: where another part is hidden near the car, the far side of the road can show
  the low ground plane for a moment (no other road there to meet). A closed 3D layout would need a different mapping
  of the sim's curvature (display only, a new decision for Joe).
- Braking strip glow, smoke density and the grandstand's lighting are below the mockup's.
- The win orbit ends at the car's side, not in front.
- Device testing (tilt permission on iOS, frame rate on a mid-range phone) is Joe's.
