# Apex (racing): the Sports redesign build (Dec 2026)

Built to the signed gallery #715 (`claude/sports-gallery-dec-2026`: README's Apex sections, the round 1/2/3 Apex pictures,
`docs/mockups/sports-gallery/src/apexScene.js` and `apexPage.js`). The sheet is `racing-sheet.png` (each moment's
signed 390×844 mockup on the left, the build in the app on the right, then the win and loss sequences as strips) and
`racing-sheet-375x667.png` (the same at 375×667).

**Joe's review of #763 (18 Dec 2026), fixed here:** the win's beige wedge in the sky (the stands' roof-light bars seen
end-on, stacked into a pale slab, and the roof's pale underside: the bars and their blooms are now flat and face the
road, the underside dark olive, and the stand at the line whose end faced the drone is gone); the loss stops in a gravel
trap; the braking strip's glow, the tyre smoke and the grandstand lights brought up to the mockup's strength; the 3D
circuit closed so it never crosses itself or shows the low ground (display only, approved); the three-tilt-check line
approved (`check-lines.md`).

## The stamp

**No new stamp.** The gallery changes no rule, generation, physics, timing or scoring for Apex, so racingRev 5 stays the
dealt stamp and every older stamp is untouched (no sim file changed). Everything below is display or input mapping, and
the checks prove it leaves replays identical. No legacy fixture was needed (none of the sim is touched).

## What was built

- **The 3D view** (`src/lib/three/games/racing3d.ts`, three-free layout `racing3dLayout.ts`, registered in
  `src/lib/three/gate.ts`): the gallery's chase camera (round 2: a little higher, the road ahead filling the lower
  third) behind the gallery's car (ported from `apexScene.js`), on a circuit built from the sim's own track: each
  each segment's curvature and display elevation, laid out as a closed lap (below), with the road, the kerb band and the
  tyre walls as ribbons at exactly the sim's lanes (each level's own widths). Kerbs round the corners and an apron
  elsewhere, gravel on corners' outsides, grass, catch-fence posts, the 150 / 100 / 50 boards and the red-ringed
  advisory sign (`racingCornerAdvice`'s speed) behind the outside wall, the braking strip across the road level with
  the 50 board (Easy and Normal, as the 2D aids), the start gantry with its lights (the 2D countdown on top), lit
  grandstands on the start straight and at hairpins, a treeline and hills ring, the sunset sky dome, fog and a low sun
  with shadows. Ghost cars in rooms with name tags. Drawn on racingRev 5 only, on devices whose 3D switch is on
  (`THREE_ENGINE_GAMES` stays empty, as every 3D game so far); the 2D renderer stays the fallback.
- **The closed lap** (Joe, review of #763: display only). The sim's curvature laid out flat does not close (Sunset Park
  turns 188° a lap, Harbour Run −56°, Ridge Loop 137°) and crossed itself, so the old build hid other parts near the
  car and stopped the grass short, which showed the low ground. Now each track a racingRev 5 deal races on (3 circuits,
  Expert's tighter hairpins on two of them: 5 tracks) has a closed layout in `src/lib/three/games/racing3dCircuits.data.ts`,
  written by `scripts/racing-3d-circuits.ts`: every segment keeps its length, an elastic relaxation from a circle pulls
  each segment's turn to the sim's (weighted 4 in corners, hairpins and chicanes, 1 in sweepers, 0.15 on straights) while
  keeping the lap closed and any two parts more than 40 segments apart at least twice the widest tyre wall's back apart
  plus 3 m. The corners keep the sim's turn within 2.9° (each segment within 0.86 curvature units), sweepers within
  9.6°; the straights take the bend that closes the lap. The car's `s` and `x` are drawn exactly as before against that
  centre line. The near-car hiding and the grass stop are gone: the ground reaches half way to the next part (the whole
  infield, up to 700 m, and 150 m outside the lap) with a curtain hanging from its edge, and the rest of the lap beyond
  the near chunks is a far layer (three meshes a 48-segment piece).
- **Slide** (display only): the rear steps out with the sim's own slide measure and tyre smoke comes off the rear
  wheels at the limit (about 110 soft puffs a second from each wheel at full slide, 1.6 s each, sized in the drawing
  buffer's pixels: the gallery's dense plume); dust off the tarmac.
- **Braking strip**: amber into red across the road, laid once along its 12 m (its texture used to clamp to one colour),
  with an added amber glow over it running 3 segments past each end; built by the chunk it starts in (one that straddled
  two chunks used to be skipped).
- **Grandstands**: the crowd lit brighter, a floodlight bar every 6 m under the roof's front edge with a warm bloom.
- **Sector chip** for 2.5 s after each sector line: on lap 2's flying sectors "SECTOR 2 −0.34" against the same sector
  on lap 1, green when faster, red when slower; elsewhere (nothing to compare with yet) the sector's own time in a plain
  chip.
- **Easy only: the faint racing line** (out-in-out, 1 m wide, 38 % opacity); never on Normal, Hard or Expert.
- **Win** (after the sim has ended, display only): under the chequered flag the car slides past the line, the drone
  camera orbits from behind round to its side as it stops, "CHEQUERED!", the FINISH chip and the LAP chip (lap 2 minus
  lap 1), then the RUN BANKED pill ("m:ss.s · n of 8 clean"; the score is not repeated).
- **Loss (time out)**: "TIME", the car rolls off to the run-off by the barrier and stops in a gravel trap (drawn from
  where it leaves the road to 12 m past where it stops, kerb to wall, fading in as it leaves: `lossTrap`), the red rain
  light under the rear wing blinks with a red glow on the car and the gravel, the camera stops following and settles close behind,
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

## Proofs (three-racing-check; after the review fixes run 10 times: 10 of 10 passed, slowest 17.7 s)

- circuit: 254,016 road, kerb and wall vertices on 3 circuits × 4 levels × 2 laps lie on the sim's lanes from the
  closed centre line (worst 0.004 mm).
- ground: 81,144 ground edges (both sides, every node, 3 circuits × 4 levels; 18 % at their cap, the rest half way to
  the next part; none left without ground) stay outside every other part of the circuit's walls (closest 1.9 m beyond
  one; brute force against every other part's centre-line node round the lap) and none of 81,120 quads folds over its
  road.
- closed lap (new, Joe's review): every circuit at every level is laid out closed (worst closing error 0), and of
  9,357,660 pairs of segments more than 40 apart round the lap none comes within the other's tyre walls (closest 2.94 m
  clear of them); corners keep the sim's turn within 2.87° (each segment within 0.86 curvature units), sweepers within
  9.56°. Before: another part's road ran within the car's walls at 358 of 7,740 car positions, hidden near the car.
- far layer (new): at 1,127 car positions no far piece stands under a near chunk, and at most 74 lap nodes (the near
  window's two ends, 180 m behind and 710 m ahead) are drawn by neither.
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
| `bunx tsc --noEmit -p .` | pass (review round) |
| three-racing-check | pass (review round, with the new closed-lap and far-layer parts); repeat-check 10 of 10 |
| three-tilt-check | pass (the `racing` line approved by Joe in the review of #763) |
| `bun scripts/racing-3d-circuits.ts --check` (tool) | pass: every dealt track (5) has a closed 3D layout |
| racing-check | pass (review round) |
| arcade-play-check racing (`--url` the dev server) | pass (review round) |
| bottom-clearance-check racing | pass (review round) |
| design-lint-check | pass (review round) |
| no-side-effect-imports-check | pass (review round) |
| racing-render-check, racing-levels-check, apex-overhaul-check, arcade-device-bottom-check racing, arcade-standard-check, arcade-self-replay-check (370 entries), arcade-fx-check, ci-shards-check, battery-check, reveal-score-check | pass in the first build round; not re-run in the review round (no sim, stage, layout of the play screen or check name changed since) |
| replay-check | first round: 19 of 14,856 fail, all "no stored run on the revision rooms stamp today" for 19 other games (none Apex); the identical 19 fail on main bf811eed, so not from this build; not re-run |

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
    after the line so the win's drone has the crowd behind the slide; a tree ring and hills ring for the horizon. The
    46 m stand that stood right at the line on the right (its end faced the drone) is gone (review of #763).
12. The closed lap (Joe approved closing it, review of #763): a relaxation from a circle, not a hand-drawn layout, so it
    keeps the sim's corners (within 2.9°) and bends the straights; parts more than 40 segments apart keep twice the
    widest wall's back plus 3 m apart (26.2 m on the plain circuits, 17.2 m on Expert's tighter hairpins, raced only
    with Expert's walls). Stored in 1/256ths of a curvature unit and closed exactly at load. A track with no entry (no
    dealt one: three-racing-check and `racing-3d-circuits.ts --check` prove every one has it) falls back to the flat
    layout.
13. The view supports racingRev 5 only; older stamps draw in 2D.
14. Review shots: a dev-only fast-forward (`__DUELZ_3D_SKIP__`) and frame grab (`__DUELZ_3D_GRAB__`) in the view, so
    the shot tool can skip drawing on the way to a moment and retake a screenshot that shows an older WebGL frame
    (software GL). Production builds drop both.
15. The loss's gravel trap is drawn where the car rolls off (from where it leaves the road to 12 m past its stop,
    kerb to wall, ends tapered), fading in over 0.5 s as it leaves the road: the place the run times out decides where
    it is, so it cannot be built ahead with the circuit.
16. The braking strip's glow is an added amber layer over the road only (never past the road's edge, so nothing is
    drawn over the kerb or run-off that does not collide); the strip's own colours run amber into red along it.
17. Tyre smoke by time, not by frame (about 110 puffs a second from each rear wheel at full slide), a soft puff with no
    hot centre, 1.6 s each; the win's slide smoke raised to 0.8 of full.
18. The grandstands' lights: a flat bar every 6 m under the roof's front edge with a flat warm bloom (both seen only
    from the road's side), the crowd's light raised (emissive 0.6, warm); the roof's underside dark olive (the mockup's
    stands read olive from below).
19. Sheets at both sizes: `racing-sheet.png` (390×844) and `racing-sheet-375x667.png`.

## Every visible difference (build vs signed mockup; 390×844 in racing-sheet.png, 375×667 in racing-sheet-375x667.png)

The practice deal is random, so the circuit and the moment differ from the mockup's; each sheet's own shots are listed
against its mockups. Unless noted, the 375×667 sheet shows the same differences.

**1 Race (boards, sign, braking strip)**
1. The mockup's moment is lap 2 on a sweeping left-hander; the build's is lap 1 approaching the first corner (the
   bends are where the dealt track puts them, on its closed layout).
2. Road narrower (the sim's width) and darker purple-grey; the mockup's is wider and lighter.
3. Braking strip: both an amber-to-red glowing band across the road; the build's is a little shorter on screen (12 m of
   a narrower road, further ahead in this frame) and its chevrons are fainter.
4. Boards and the advisory sign are small in the distance in the build (the corner is still ~150 m away); the mockup
   shows no boards in this frame.
5. Mockup's kerb on the right is a continuous red/white band with a gravel trap beside it; the build's kerbs only
   appear in corner zones, with a grey apron on straights.
6. Tree line: the build's is denser and taller near the road; the mockup's is a single even row with hills behind.
7. The build's frame has the lit grandstand across the end of the straight (the start straight's stand); the mockup's
   has none in this frame.
8. Car sits slightly higher in the mockup and is drawn a touch larger.
9. Header score shows the live run score in the build; the mockup's shows 0.
10. Sector chip absent in the build's frame (no sector line crossed in the last 2.5 s); the mockup always shows it.
11. Timer and lap differ (LAP 1/2 early in the run vs 1:04.4 LAP 2/2): different moments in the race.
12. 375×667: as the mockup, the joystick ring overlaps the car's rear; the build's car is a little higher and smaller.

**2 Sector gap chip (lap 2)**
13. The build's chip reads "SECTOR 2 +0.00" (the oracle drives both laps identically) in green; a real driver shows a
    signed gap, green faster and red slower. The mockup reads "−0.34".
14. Chip font and pill are the same family; the build's pill is a little narrower.

**3 Slide (rear out, tyre smoke)**
15. Smoke: both a dense grey-white plume from the rear wheels; the build's frame catches the slide's start, so its plume
    is shorter here (the win frames show it full).
16. The build's yaw at the limit is smaller (capped at 0.087 rad by the bounds rule); the mockup's car is turned more.
17. Tall trees stand close at the left in the build's frame (the chunk's own trees); the mockup's are further back.

**4 Easy: the faint racing line**
18. The build's line is pale cyan, straight down a straight in this frame; the mockup's is the same colour, curving
    out-in-out through the bend.
19. The build's line is wider where it meets the car (perspective of a 1 m band close to the camera); the mockup's is a
    thin line.

**5 Win (CHEQUERED!, drone orbit)**
20. The mockup's final frame is the car side-on in front of the main stand, nose to the right; the build's orbit ends
    at the car's front-left with the stand behind it and the roof's olive underside overhead at the top left (the
    mockup's stand roof shows the same way at the top right of its strip).
21. FINISH chip: the build reads "FINISH m:ss.s" (no "· P1"); the mockup "FINISH 1:31.8 · P1".
22. LAP chip: the build's is lap 2 minus lap 1 (green when faster); the mockup "LAP −1.07".
23. The build's smoke cloud is whiter and spreads further behind the car than the mockup's.
24. The build's CHEQUERED! word sits over the stand at mid-height; the mockup's over the barrier band.
25. RUN BANKED: the build's pill shows "m:ss.s · n of 8 clean"; the mockup's win frame (round 2) shows no pill (the
    strip's last frame shows "RUN BANKED" with the score beside it, which the brief replaced by no repeated score).

**6 Loss (run-off, rain light)**
26. Both cars stop in a gravel trap by the barrier with the red rain-light glow on the gravel; the mockup has a
    grandstand and catch-fence posts at the left, the build trees (the place the run times out decides the scenery).
27. The build's red glow is a little softer and wider; the mockup's a tighter ellipse.
28. "TIME" sits higher in the build; the mockup's last frame has no TIME word (it has faded).
29. RUN BANKED: same pill and wording style ("1 lap · d,ddd m").
30. Camera: the build's settled view is slightly higher and further back than the mockup's.

**7 Controls: joystick (default)**
31. The mockup's frame carries an explanatory card ("JOYSTICK · DEFAULT" and two lines) that is gallery annotation, not
    app UI; the build has none.
32. Ring and knob match in size and colour; the build's knob sits at the top while throttling (the stick's real
    position).

**8 Controls: tilt + first-race hint**
33. Hint wording matches ("FIRST RACE Lean the phone to steer · hold anywhere to brake"); the build's pill is a little
    wider and sits over the car's rear (as the mockup).
34. The build's arc chip reads "TILT LEVEL" at rest; the mockup's "TILT 14° RIGHT" (a leaned phone).
35. The mockup's frame has tyre smoke behind the car; the build's (on the grid, no slide) has none.
36. The build's frame (on the grid) shows the end of the stand after the line at the top right, its roof's olive
    underside; the mockup's (mid-race) has no stand.

**9 Controls: two-thumb zones**
37. The mockup's frame carries an explanatory card (gallery annotation); the build shows the first race's hint instead
    ("FIRST RACE Hold left or right to steer · both to brake").
38. Held-zone gold, the arrows and "BOTH = BRAKE" match; the build's divider line is slightly brighter.

**10 Win sequence (strip)**
39. The mockup's strip starts under the gantry before the line with the chequered beam overhead; the build's first
    frame is already past the line (the flag frame is 0.3 s after the sim ends).
40. The mockup's orbit ends in front of the car; the build's ends at its front-left side.

**11 Loss sequence (strip)**
41. The mockup's roll ends on gravel with a stand on the left; the build's on its gravel trap with trees.
42. The build's camera settles in 2.4 s (the round's margin); the mockup's roll is slower (4.4 s).
43. The build's gravel trap fades in as the car leaves the road; the mockup's gravel is there all along.

**Everywhere**
44. Circuit layout: the mockup's is an invented loop with long sweeping bends; the build's is the sim's dealt track laid
    out closed (the sim's corners, its straights gently bent), tighter.
45. Distant scenery: the mockup shows more purple hills; the build's horizon is mostly a tree ring with hills behind,
    with the rest of the circuit now visible across the infield.
46. The header's game glyph and score are the app's (gold score of the live run); the mockup shows 0 in most frames.

## What remains

- The win orbit ends at the car's front-left side, not in front.
- The straights bend (up to about 1.8° a segment on Sunset Park) to close the lap: a driver sees gentle bends the sim
  does not steer for (the car's place on the road is exact; the road shape is display).
- Device testing (tilt permission on iOS, frame rate on a mid-range phone with the far layer) is Joe's.
