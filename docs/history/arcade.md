# History: Arcade games

> Moved word for word out of `CLAUDE.md` on 17 Dec 2026 (main a099c357). Arcade sims, art, scoring standard batches, stamps, bands, expansions, tunings, overhauls (Retro, Action, Strategy, Cards & Board, Sports), levels, Overcharge, the 3D engine; plus the old Pinball and Junction notes from the Rules section.
> Dates and wording are the originals; nothing here has been updated since. Current rules live in `CLAUDE.md`.

- Tuning E taller worlds (High Rise skylineRev 4, Meteor snakeRev 5, Scrumper snipRev 5, Hover hoverRev 5): the world height rides in the state and stages, reveals and effects size from the stored revision (`<game>WorldHFor`, `revealWorldH`, `fxSpecAt`).
- Tuning F (14 Oct 2026): Breaker brkRev 5 (2.5 s Fireball), Rally rallyRev 5 (second bumper from 45 s), Tempo beatRev 5 (a tenth fewer notes), Meteor snakeRev 6 (more rocks), Orbit orbitRev 7 (swept black holes: every hole ahead, the rocket's whole body; `orbitRev3StartFor(rev)` picks a bank course's start); Hover's faint arena border lights (`level` on the shared border lights; barriers unchanged) are display only.
- **Meteor's border** (16 Oct 2026, display only; `drawBorder` in `src/lib/arcade/snake.renderer.ts`): the board's 1 px
  frame is drawn over the scanlines in whole device pixels (`retroScreen`'s `overlay`), and every 4 s gives a 0.6 s inner
  glow pulse and steps through #4BFF7A, #3DFFE0, #FF4FD8, #FFB43A (`meteorBorderLook`); colour and glow only, never size, the
  glow inside the board only, square corners, no sound. Reduced motion and reduced effects hold #4BFF7A with no pulse. No
  snakeRev change; the intro demo plays on (no touch target moved).
- Taller worlds batch 1 (16 Oct 2026, the Tuning E pattern): Breaker brkRev 6 and Rally rallyRev 6 (390×730 courts), Wavefront wavRev 6 (390×730, bolts 10 px a tick), Fission burstRev 4 (390×650, every bounce and ceiling height scaled by `burstGeometry`); knots refitted; arcade-tuning-g1-check (~2 s) replays 88 pre-change runs on every older revision and 32 on the new stamps; the four intro demos stay stopped until re-recorded on the tall revision.
- Taller worlds batch 2 (16 Oct 2026, the same pattern): Tempo beatRev 6, Slice sliceRev 6, Coral Pop bubbleRev 5 (390×730), Mixed Signals clashRev 5 (390×650, with a gentler unfinished credit) and Pull! clayRev 6 (360×680 sky); arcade-tuning-g2-check (~3 s) replays 116 pre-change runs on every older revision and 40 on the new stamps; the five intro demos stay stopped until re-recorded on the tall revision.
- Taller worlds batch 3 (16 Oct 2026, the same pattern): Grappler swingRev 9 (390×730 cavern, the lava 110 px lower, stars re-proved, rooms deal the 298 bank courses re-proved on it, `swingBankV9.server.ts`), Orbit orbitRev 8 (rev 7 play in a 390×650 view, the extra height ahead) and Ball Tracker btRev 4 (12 rows, 700×1300, its own proved bank `ballTrackBankTall.server.ts`); arcade-tuning-g3-check (~15 s) replays 72 pre-change runs on every older revision and 24 on the new stamps; the three intro demos stay stopped until re-recorded on the tall revision.
- **Arcade play screen** (15 Oct 2026, display only; `data-arcade-play` in `src/polish-layout/bottom.css`): the live
  round of the 22 arcade games and the five engine games on the arcade stage (Letterfall, Tenfall, Bonk, Pull!, Mixed
  Signals) has one 52 px header (a 44 px row, 4 px from the top or just under a notch) with the timer centred, score or
  PRACTICE left, "?" and sound right. In a room (16 Oct 2026) the round and game (`RoundLabel`) sit between the score and
  the timer, 8 px from each, in place of the round pips, stepping down "Round 2 of 6 · Gemstone" → "Round 2 of 6" over the
  name → "2/6 · Gemstone" → "2/6" over the name ellipsised (phones get the last; "Final round" on the last round). Every arena sits in `ArcadeArenaSlot` (the five engine games use the same box):
  edge to edge, down to 8 px above its controls or 16 px above the visible bottom, the world at the largest uniform
  scale that fits, top-anchored. The lowest control row ends exactly 16 px above the bottom, inset or not. Every gap is
  `--screen-edge` #070709; there are no per-game arena fills. Why: the largest undistorted world on every phone, the
  same world and inputs everywhere, no seams. `docs/arena-sizes-oct-2026.md` lists every box and world size.
  "The bottom" is the physical bottom of the screen: an iOS home-screen app is laid out short by the top inset (WebKit bug
  254868), so the play screen adds the measured shortfall (`--standalone-short`, PhoneShell) to its height, and so does the
  page's root (`html:has([data-arcade-play])`, body being 100 % of it): html and body are locked `overflow: hidden`, and at
  100 % of the short viewport they cut tall worlds and the lowest controls 48 px above the screen's bottom (fix-up, 15 Oct
  2026). Every clipping box ends at the screen's bottom; nothing clips above the 16 px strip. Tilt's world is
  centred in its box; Orbit's SET CHECKPOINT is 44 px tall and narrower, in the world's reserved top-right corner on orbitRev 12 since 27 Oct 2026. arcade-device-bottom-check (headless Chromium,
  in eight parts since 2 Nov 2026 (six from 17 Oct 2026, when a half with the Meteor passes ran past run-checks' 300 s on CI; seven from 31 Oct 2026, when with the Cards & Board and Sports games a third of the layout passes reached the check's 270 s watchdog; eight when Pyramid and Golf Solitaire took a quarter there again): its games' layout passes in fifths, `@1/8` and `@2/8` on `play1`/`play2`, `@3/8` on `play10`, `@4/8` on `play19` and `@5/8` on `play20`, and its three Meteor edge passes one each on `play7`–`play9` as `@6/8`–`@8/8`) reproduces the iPhone 11 and 14 home-screen app and Safari geometry (`scripts/device-emulation.ts`:
  the short layout viewport, the full screen, the insets, `navigator.standalone`, which the app keys on, and `display-mode:
  standalone` answered in-page since Chromium cannot emulate it) and fails if any clipping ancestor, html and body included,
  cuts the box, the world, a scene canvas or a control, and (16 Oct 2026, bottom-flash fix-up) fails unless the iPhone 11 home-screen
  pass holds still for 3 s after a dispatched resize: root, body and shell heights, `--standalone-short` and the scene canvas size
  unchanged, no root style rewrite, no scene redraw (PhoneShell measures the shortfall once per screen size, orientation and inset,
  with the growth taken off, so it can't feed back), and (16 Oct 2026, Meteor bottom-flash fix) plays Meteor for 5 s at DPR 2 on that setup with a scripted rock landing and shower, failing unless the arena's bottom device rows show exactly what its canvas painted every frame (Meteor's canvas is whole CSS pixels inside its box, never rounded past it, and its retro screen fills it edge to edge), and (16 Oct 2026, Meteor border fix) judges the canvas's bottom 48 device rows with the clock running: no row may change across the board's width between frames outside the border's own pulse or the success layer's edge effects (the flash that remained was the board's bottom border under the drifting scanlines, darkened 28 % one phase in three; the border is now drawn over them, `retroScreen`'s overlay), the border must step colour and glow, and with prefers-reduced-motion or reduced effects it must hold #4BFF7A with no pulse; arcade-play-check and bottom-clearance-check measure every arcade play screen as an
  iPhone 11 home-screen app once more the same way. Run them after any arcade play-screen layout change.
- **Arena scenes** (15 Oct 2026, display only; `src/lib/arcade/arenaScene.renderer.ts`): ten games (Gemstone, Tilt, Bonk,
  Tenfall, Flightpath, Swish, Pull!, Roofbound, Rainbow Bridge, Jaywalk; `ARENA_SCENE_GAMES`) paint their own scenery
  behind the world out to the arena box's edges on the play screen (ArcadeArenaSlot `scene`, one canvas painted per
  integer canvas size, never per frame, `pointer-events: none`, so a tap or drag in it records no input); the world, its place
  and its tap mapping are unchanged, and the gap is black elsewhere.
- **Screen fill-ins** (17 Oct 2026, display only; `src/lib/arcade/arenaFills.renderer.ts`): every active arcade game paints
  a light, soft backdrop round its world (darker than the play area, starting from the world edge's own colour) out to the
  screen's bottom (behind the controls, the 16 px strip and the home bar) and, where listed, its sides: ArcadeArenaSlot portals
  the scene canvas into `[data-arcade-play]` under the column (the header row stays black but for Gemstone's velvet). Seven
  games add a slow `ambient` layer (Pinball's and Rally's retro lamps, lit only by `arenaLight` from their sound observers;
  Tempo's notes, Meteor's stars, Jaywalk's walkers, Roofbound's lava, Fission's reactions), still under reduced motion or
  reduced effects. Pinball, Meteor, Scrumper, Gemstone and (item 28) Bonk are centred on the play screen only (`playCentre`). No frame round
  any world (the play area's accent ring is off on the play screen; real walls in Breaker, Rally, Fission and Gemstone's board
  are soft shades; Meteor keeps its border). Rally's HUD shows "GOLD n · PADS n" on rallyRev 3+. Pull!'s scene starts in its world's bottom grass
  and Bonk's meadow has soft tufts, faded flowers and small stones on a faint band of soil (static). arcade-fill-check
  (headless Chromium, ~10 s a game; the 22 active arcade games plus Pull! and Bonk, in thirds on `play11`–`play13`) fails
  on a black strip, a border line or seam at 414×896 (home-screen app) and 390×844, or a moving fill under reduced motion. Run it after changing a fill or a world's edge art.
- `src/lib/arcade/liveBands.ts` — each arcade band game's dealt stamp and curve; the "?" help's numbers (top, a good
  run) come from it, so a new stamp updates the help here (arcade-help-bands-check fails until it does).
- `src/lib/arcade/` — the deterministic engine (`engine.ts`) and one sim per arcade game
  (`<game>.ts`), with art in `*.renderer.ts` (never imported by the sim or server).
  Seeds and revision stamps come from `src/lib/duel/arcade.server.ts`.
- **Scoring targets** (18 Oct 2026, `docs/scoring-targets.md`): about 100 average, 120 good, 135 great, 140–150 near-perfect.
  Every arcade band game's new revision keeps its play and lifts its curve through `BAND_TARGET_MAP` (`band: 2` states,
  `bandCurveOf`), Wavefront on its own gentler curve, Swish with a 21 px spinner; Nucleus, Forage and Bonk score on new
  curves; the help's good run is 120 points. scoring-targets-check (~5 s) proves it; older checks compare the dealt stamp
  through `playRevOf` (`scripts/scoring-targets-revs.ts`); `bun scripts/arcade-skill-bands.ts --rev=now` measures today's revisions.
- **Score bands** (19 Oct 2026, `docs/scoring-targets.md`, replacing the targets above, which proved lenient): perfect 150
  only, near perfect 130–149, great 110–129, good 90–109, decent 80–89, average 60–79, smoothly down to 0. Puzzles deal
  `puzzleScoreRev 2` (`puzzleScoreRev2.ts`: the rev-1 grade turned into a result, 0–99 unfinished progress, 100–200 a
  finish by time left and efficiency, then each game's knots in `puzzleBands.data.ts`, fitted by
  `bun scripts/puzzle-bands-fit.ts --write`; help text from `puzzleBandsText.ts`); arcade band games deal a new
  revision on `band: 3` (`bandCurveOf` → `bandStrict`, each game's strict curve in `strictBands.data.ts`, fitted by
  `scripts/arcade-bands-fit.ts` from `arcade-skill-bands.ts --json` runs); engine games map their totals in the sim
  (`tenRev` 2, `clashRev` 6, `whackRev` 2, `clayRev` 7, `wordfallRev` 3). The help's good run is 100 points.
  scoring-bands-check (~12 s) proves it on `scripts/fixtures/scoring-bands-runs.json.gz` (`bun scripts/scoring-bands-record.ts`).
  Checks written for the rev-1 shape pin new puzzles to it (`pinDealtPuzzleScoreRev(1)`, or `pinRev1Shape` for the
  fairness kits). The six stages that only locked in themselves (Gridlock, Tessellate, Exact, Double Take, Forage,
  Nucleus) now send drafts, so a reveal that arrives first never submits ""; Safe Cracker's rev-2 draft carries the
  dials left standing (`tries;dddd`, never a try).
- **The Joulz hero** (23 Oct 2026, display only; `src/lib/arcade/hero.renderer.ts`): Grappler, Jaywalk and Roofbound draw
  the hero (gold cape, gold-outlined black limbs, chest bolt, gold gloves and boots, masked head) on their old stick
  figures' joints (`drawHero`, Jaywalk `drawWalkerHero`, Roofbound `drawRunnerHero`); their game icons (Practice, Play,
  Profile, the share and challenge cards) draw it too, as vectors at the icon's real pixel size, each paint on a fresh
  pose (`detailScale` judges the eye slits and bolt by the icon's real px). The old stick figures are gone.
- **Per-game round maximum** (25 Oct 2026, the 200-point foundation; `docs/scoring-200.md`; no game's scoring changed):
  `src/lib/duel/roundMax.ts` (`ROUND_MAX`, 150 for every game today; `SCORE_CEILING` 200; `roundMaxFor`) is what the
  perfect moment and `shared.perfect`, the signature beat's no-finish threshold, the arcade reveal chart's axis, the intro
  and "?" help texts (`{max}`), Perfectionist / So Close / Fastest Finger, the round result's bars and the onboarding read.
  An expansion raises its own line to 200 plus its stamped scoring. Practice bests moved to `duelz-practice-best:v3:` and room
  arcade bests (`arcadeBest.ts`) to `duelz-arcade-room-best:v2:` (fresh once; old records kept, never read). round-max-check (~1 s) proves it.
- **Skill bands with an elite level** (26 Oct 2026, measurement only; `docs/arcade-bands-elite.md`): the arcade
  skill-band tool has seven levels (`ALL_LEVELS`: weak, average, good, great, near, elite = a top-1 % human, perfect =
  no error, used only for each seed's ceiling), paired seeds (`--from=10000` for fresh ones) and the report
  `scripts/arcade-bands-elite.ts`. The bots' Oct 2026 competence fixes are gated on `BotCtx.fixes` (set only by the
  band tool; `--bots=v1` and every check play the old bots). Parked branches' copies are patches in
  `scripts/arcade-skill-bands/parked/`.
- **The x200 expansions under the arcade rule** (26 Oct 2026; `docs/expansions/x200-*.md`): Wavefront `wavRev 10`,
  Tilt `tiltRev 8`, Jaywalk `crossRev 9`, Rainbow Bridge `inkRev 10` and Orbit `orbitRev 12` score to 200 (the parked
  E1/E7/E8 work, finished; their parked stamps 9/7/8/9/11 were never dealt and have no code path). The rule: every run
  deals the same count of scoring items and feature chances (the seed picks only where and when), an oracle player plays
  every tuning (0–59) and fresh (10000–10199) seed to 200 through the server replay (each game's own check), features
  pay on a rising scale (full value only at elite play) and nothing spawns from how a player plays
  (arcade-room-identity-check replays idle, random, weak and elite logs over `scripts/room-identity/<type>.ts`). Tilt
  deals from an oracle-proved bank (`tiltBank.server.ts`). Checks: wavefront-expand-check, tilt-expand-check,
  cross-x200-check, ink-x200-check, orbit-expand-check. **The five intro demos need re-recording** on the new stamps.
- **Expansion E9: Rally, Fission and Flightpath to 200** (26 Oct 2026, `docs/expansions/e9.md`; Rally `rallyRev 10`,
  Fission `burstRev 8`, Flightpath `bullRev 8`; supersedes #154's Rally, #155's Fission and the parked Flightpath branch).
  The arcade rule agreed with Joe: every feature appears at seeded moments and places from the room seed, fixed at init and
  the same for every player, never from how a run has gone; every run holds enough chances for 200; features pay a modest
  fixed amount on top of the base. Rally: a 420 × 784 court, today's two pink pads (each move to its half's next spot on a
  seeded list), spin shots (aim only, no points), six gold bonus targets (`RALLY_V10_*`: seeded tick and place in the upper
  half, 4 s, any ball, +6; HUD "TARGET n/6"), blue returns 1 unit each. Fission: the higher arena, power-ups (DOUBLE, FREEZE)
  falling on a seeded schedule (atoms drop nothing), six golden atoms at seeded moments and spots (4 s), the fast-wave bonus
  and the clean-wave bonus (a shot is one tap, a double beam's two beams one shot; a beam that hits nothing breaks the wave;
  HUD "CLEAN hit/fired"); lives never take more than three quarters of the atoms hit. Flightpath: the parked rev-7 range
  (boards at five distances, the bull streak) plus a dead-centre ring at a quarter of the bull's radius (`BULLSEYE_V8_DEAD_*`).
  Tuning: `bun scripts/expansion-e9-bands.ts` (paired old/new on room seeds 0–59 and 10000–10199, weak to flawless, per-feature
  payouts, `--off`, `--random`) and `scripts/expansion-e9-ceiling.ts` (perfect-play ceilings with the oracles in
  `expansion-e9-oracles.ts`), with the skill-band tool's fixed bots (`fixes`) and its weak, elite and flawless
  levels. expansion-e9-check (~5 s) proves old stamps replay as on main
  (`scripts/fixtures/expansion-e9-legacy.json.gz`, `bun scripts/expansion-e9-legacy.ts <main checkout>`), identical
  features for every player whatever they do, the rules, and Flightpath's ceiling on all 260 seeds; review frames
  `bun scripts/shots/e9-shots.ts` (`screenshots/expansion-e9-oct-2026/`). The three intro demos stay stopped until recorded on
  the new stamps.
- **The ten 200-point arcade games re-measured** (26 Oct 2026, `docs/arcade-200-remeasure.md`): on Joe's simplified bar
  (brilliant > great > good, no played run at 0, an ordinary player's score steady; no number targets, 200 need not be
  reachable on every seed) nine pass unchanged; Coral Pop deals `bubbleRev 9` (bubbleRev 8's play exactly; base units
  the larger of the reef's net shrink and a quarter of the bubbles burst or dropped, `BUB_V9_CREDIT_PER`), so a reef
  grown past its start no longer scores 0; every level's median unchanged.
- **Phone notes, eight arcade games** (27 Oct 2026, `docs/phone-notes-oct-2026/`; Joe's iPhone 11 tests): Breaker
  `brkRev 10` (gold bricks break after any 4 hits, a second double-ball brick in rows 8–11, a refitted curve; power-up
  bricks show their effect, no "+10" pops on any revision), Rally `rallyRev 11` (spin curves the ball for about 2/3 s,
  gold targets 5 s; the ball warms white → orange → red), Tempo `beatRev 10` (wider windows, a lighter chart, easiest
  from the fifth lane; `music_beat` preloaded during the intro and looped from its main groove, seconds 8–56, from
  tick 0 and louder, `prepareBeatTrack`), Meteor `snakeRev 10` (gold stars 5 s, a third wormhole pair, a second
  vertical lane, five seeded 2×2 rocks, a played run never 0; the comet art on every revision), High Rise
  `skylineRev 8` (rev 7's play on a gentler curve; the crane bell on a perfect drop, the gust every 10 floors), Coral
  Pop `bubbleRev 10` (the mine clears two rings; creatures drawn at 82 %), Slice `sliceRev 10` (onion and golden fruit
  1.2× bigger; the onion #CFEDE6), Swish `binRev 8` (the +9 far bucket's mouth 60 %, a close miss 1 unit; a clearer
  ball and a waving wind flag with the strength). Each new stamp draws its predecessor's seeded stream first, so older
  stamps replay as before (each game's own check); the eight intro demos stay stopped until re-recorded.
- **Joe's phone notes on six arcade games** (27 Oct 2026, `docs/arcade-phone-notes-oct-2026.md`): Roofbound `flipRev 9` and
  Tilt `tiltRev 9` keep flipRev 8's and tiltRev 8's play exactly on lifted curves (`FLIP_V9_*`, `TILT_V9_*`; states add
  `lift: 1`, outside the checksum; every run scores at least its rev-8 score; `playRevOf` maps 9 → 8 for older checks;
  their intro demos play only when recorded on 9). Display only: Hover's city gone for deep space with more stars, its
  gold stars drawn 1.2× (8.4 px on a 7 px pickup); Jaywalk a dark evening palette (darker road, dusk wash, lamp pools on
  the verges); Orbit black space (no nebula), no rings round moons (a soft halo to the assist's reach), no field guide
  line or belt track line, the planets' orbit paths kept, its 450 × 782 view drawn 862 tall (`orbitDrawHFor`: 80 rows above the
  camera's frame; the world reaches the bottom) with SET CHECKPOINT in `ORBIT_XP_ZONE`, a reserved top-right corner of those
  rows clipped out of everything in play (`clipOutZone`; `ArcadeCanvasStage` `overlay` can take `send`; earlier revisions keep
  the row; play-control-clearance-check and room-practice-parity-check prove the corner, `scripts/orbit-zone-lib.ts`);
  Roofbound's far city replaced by the cave's depths (stalactites, cold crystals, mist, pale spores); Tilt's camera fixed
  on the disc's centre, scaled to fit the width (`tiltFixedZoom`), and fainter ice; Ball Tracker's reveal, leaderboard
  and final moment count btRev 7's 36 marbles, and the readout under the board counts the seconds to the next
  switch-up ("20 to switch up"). arcade-phone-notes-check (~1 min).
- **Grappler's assault course** (27 Oct 2026, `swingRev 14`, `docs/grappler-assault-oct-2026.md`): a new course on its
  own rules (gated on the state's `assault`; every earlier revision plays and scores as before): 36 sections
  (`SWING_V14_SECTIONS`), each a start ledge, one or two hooks and a landing ledge, two of them squeezes (roof and floor
  close to a gap, a hook before it and one behind); only the section's hooks can be grabbed and nothing past the
  landing ledge is drawn; a miss (lava, squeeze rock) or the dragon's catch restarts the section from its start ledge
  (the clock runs on, the attempt's pickups go back); the dragon 40 % slower; 4 gates on the flight line, 4 gems on
  harder lines, 4 stars on a reeled-in swing; a par per section, "SECTION x / y" in the HUD. Built and proved from any
  seed in the sim (no bank; `generateSwing` deals any seed, `pinSwingPreAssault` deals swingRev 13's bank course for
  the checks written for it). Score: sections on `SWING_V14_BAND_CURVE` (120) + 10 for the course + up to 34 for pars
  + 3 a gate, gem or star. Bots: `scripts/arcade-skill-bands/bots/swingAssault.ts`. swing-assault-check (~1 min;
  `scripts/fixtures/swing-assault-legacy.json` recorded on main, `swing-assault-runs.json`, `--record`); shots
  `bun scripts/shots/swing-assault-shots.ts`. **The intro demo needs recording on swingRev 14.**
- **Grappler's swinging course** (29 Oct 2026, `swingRev 15`, `docs/arcade-standard/swing.md`; Joe: rev 14 was all
  ledges and hooks): mostly the old swinging game again (about 80 % of the course's length), hook to hook with fewer,
  wider-spaced hooks (each grab a choice), with four short ledge runs of rev 14's sections (3, 2, 2 and 3; two
  squeezes) mixed in; gated on the state's `rework` (rev-15 states also carry `assault`, so rev 14's sections,
  restarts, banked pickups, effects and reveal counts carry on; every earlier revision plays and scores as before).
  27 blocks (`SWING_V15_BLOCKS`): swinging stretches of 3–5 hooks (grab the stretch's hooks or the next stretch's
  first, which clears it) and the ledge runs; a miss puts the hero back hanging from the last hook of the stretch held
  (a ledge section: its start ledge; pickups bank at each new hook); the dragon only over the last quarter (`chaseFrom`); 5 gates on the natural line between hooks (3.5 px
  a tick), 5 gems on harder lines, 5 stars on a reeled-in swing, a par per stretch. Built and proved from any seed in
  the sim (`initV15`; `swingReworkPlan(seed)` is the course's witness: its planned route and each pickup's line).
  Score: 140 × the share of the course (straight line, `SWING_V15_BAND_CURVE` on per mille) + 30 for pars + 2 a gate,
  gem or star (30) = 200; nothing for clearing; any input scores 1 or more. Bots:
  `scripts/arcade-skill-bands/bots/swingRework.ts` (look-ahead through `swingBotKit`, perception only).
  swing-rework-check (~3 min; `scripts/fixtures/swing-rework-legacy.json` recorded on main, `swing-rework-runs.json`,
  `--record`); `pinSwingPreRework` deals swingRev 14 for the checks written for it; shots
  `bun scripts/shots/swing-rework-shots.ts`. A build takes ~60–130 ms here, 260–550 ms at a 4× CPU throttle in Chromium,
  so RoundIntro builds the course while the intro is up (`prepareSwingCourse`; rooms and practice) and the round's own
  init is a cache hit (an async round's seed only arrives at its start, so it builds then).
  `bun scripts/swing-rework-bands.ts` measures the bands on any courses. **The intro demo needs recording on swingRev 15.**
- **Joe's phone-test notes** (27 Oct 2026, `docs/phone-notes-oct-2026/`): Fission `burstRev 9` (power-ups carried by
  seeded atoms and dropped as they split, never from the top; the golden atom bounces; BURST back as the third carried
  power-up; a wave-clear time bonus, up to 5 a wave, in place of the clean-wave and fast-wave bonuses; fission-carry-check),
  Wavefront `wavRev 11` (Spread and Shield carried by two seeded ships a wave, the saucer drops the purple laser, no
  hit-streak multiplier, the mothership only after wave 5 is destroyed, a lifted curve; ships silver, grey and black
  chrome on every revision; wavefront-phone-check), Rainbow Bridge `inkRev 11` (no wind zones, 2 silver coins a level,
  pickups further from the easy line and each other, the bonus curve rescaled; ink-v11-check), Gemstone `matchupRev 10`
  (90 s, ice laid once at the start and never refreshed, swaps into and out of ice when they make a line of three, the
  curve refitted; the gem counter gone and the treasure shiny bronze on every revision; gemstone-rev10-check), Pinball
  `pinRev 5` (pinRev 4 for 90 s on a stretched curve; on pinRev 4 and 5 the original vivid pinks, greens and cyans on a
  rich purple table, smoked square-mouthed ramp tubes and a LOCK label; pinball-90-check) and Flightpath (display only, no stamp:
  a landed dart stays on its own board for 700 ms before the next board shows, so it is drawn in the ring it scored;
  rings 1–2 light pinks and 8–9 light golds, a black dart, a waving wind flag with the strength; flightpath-hit-check).
  Gemstone and Pinball follow Tempo's precedent: the definition's clock is 93 s, older 60 s rounds end at 60 s. The
  Fission, Wavefront, Rainbow Bridge and Gemstone intro demos stay stopped until recorded on the new stamps. Review
  shots: `bun scripts/shots/phone-notes-page.ts --url=<origin> --tag=before|after` (`screenshots/phone-notes-oct-2026/`).
- **Joe's iPhone 11 notes, eight arcade games** (28 Oct 2026, `docs/arcade-notes-oct28.md`; look and sound only, no
  stamps): Hover's gap stars alone drawn 1.2× (chain stars at their pickup size); no combo text above Breaker's
  paddle; Tempo's note an 8-bit pulse (`beat.note8bit.mp3`) up a major pentatonic scale by lane and its track louder
  (`BEAT_TRACK_BOOST`); Meteor's comet from Joe's mockup (white-gold head, round fading segments, no eyes; the tail's
  colours change every 5 stars, `COMET_TAILS`); a few Wavefront ships in maroon, navy or dark red (`wavHullTint`);
  Orbit planets' glow full, slight or none (`orbitGlowStrength`); Swish's ball a white baseball with no glow;
  Gemstone's bed `music_matchup2.mp3`. Both sounds come from `bun scripts/chiptune-sounds.ts`
  (`docs/sound-cues/batch5-chiptune.md`). Shots: `bun scripts/shots/arcade-notes-oct28-shots.ts`.
- **Arcade scoring standard, batch A** (29 Oct 2026, `docs/arcade-standard/`): Slice `sliceRev 11`, Breaker
  `brkRev 11`, Tilt `tiltRev 10`, Fission `burstRev 10`, Gemstone `matchupRev 11`, Meteor `snakeRev 11` and Hover
  `hoverRev 10` score in fixed parts that sum to exactly 200: a core on a straight line (no curve, knots or rising scale)
  plus fixed-amount features; speed only on a completed run; any played run scores at least 1. Gameplay changes on the
  new stamps only: Tilt a 4th maze (a smaller, tighter disc, the blue marble alone, carved from the seed in the sim),
  Fission's golden atom takes a life and the run is five fixed waves (87 atoms), Gemstone 4 treasures that swap with a
  gem making a line of three, four goal levels and exactly 10 ice cells, Meteor's combo window 3 s and warp window 2 s
  (core full at 27 stars, the near-flawless median). Slice, Breaker, Meteor and Hover keep the previous stamp's play
  (`LIFT_REVS` in `scripts/scoring-targets-revs.ts`). Each game has `scripts/arcade-standard/<type>.ts` (stamp, parts
  with maximums, a perfect run through the real scoring path) and its own `<game>-standard-check` (older stamps replay
  as on main 73f6bb7, the parts' rules); arcade-standard-check proves every game's parts sum to 200 and a perfect run
  scores 200 with every part at its maximum. The seven intro demos stay stopped until recorded on the new stamps.
- **Arcade scoring standard, batch B** (29 Oct 2026, `docs/arcade-standard/`):
  High Rise `skylineRev` 9, Swish `binRev` 9, Flightpath `bullRev` 9, Pinball `pinRev` 6, Rally `rallyRev` 12 (the spin
  reversed: a left swipe leaves left and curves back right), Coral Pop `bubbleRev` 11 (the mine pops the 4 nearest
  bubbles) and Tempo `beatRev` 11 score on one shape (`src/lib/arcade/arcadeStandard.ts`): a core measure on a straight
  line (`stdLine`, full at the near-perfect skill-band median where there is no fixed maximum) plus fixed features,
  maximums summing to exactly 200, no input 0, anyone who plays at least 1. Each sim exports `<GAME>_STD_SPEC` and
  `<game>StdParts`, listed in `src/lib/arcade/standard/index.ts`; the reveal draws one line per part, the help is
  `liveStdHelp` (LIVE_BANDS `std`), and `arcade-standard-check` proves every game's 200 (`scripts/arcade-standard/<type>.ts`);
  each game's `<game>-standard-check` replays the older stamp's runs unchanged. Flightpath's core is full at 112 (Joe's
  130 is above every seed's ceiling) and Tempo's 1,000 is per mille: decisions for Joe in the doc. The seven intro demos
  stay stopped until recorded on the new stamps.
- **Arcade scoring standard, batch C** (29 Oct 2026, `docs/arcade-standard/`): Jaywalk `crossRev 10`, Wavefront `wavRev 12`, Roofbound `flipRev 10`, Rainbow Bridge `inkRev 12`,
  Orbit `orbitRev 13` and Ball Tracker `btRev 8` score on one shape (`src/lib/arcade/arcadeStandard.ts`): the core on a
  straight line (`stdLine`, full at a fixed figure or the Near-perfect median), each feature a fixed share of its own
  maximum, speed only on a completed run (`stdSpeed`), the parts' maximums summing to exactly 200, any played run at least 1
  (`stdTotal`, `stdFinal`), no rising scales. Each game exports `<GAME>_STD` and a straight `*_V<n>_BAND_CURVE` (LIVE_BANDS). Play is
  unchanged on all but Jaywalk (states add `std: 1`; `LIFT_REVS` / `STD_REVS` in `scripts/scoring-targets-revs.ts` map each
  to the revision whose play it keeps); Jaywalk's crossings get busier (the first at half crossRev 9's traffic, full by the
  fourth, up to 15/12 later, each crossing still proved passable; `scripts/cross-std-density.ts`). Orbit's orbitRev 12
  display and bank rules apply to 13 through `orbitXpRev`. Ball Tracker btRev 8 deals 299 of the 300 bank courses (`BT_V8_DEAL` in `ballTrackDealV8.server.ts`, course 56 left out), every one proved to reach 200 by the boosted oracle through the server replay (balltrack-deal-check, all at full depth, 24 at quick, in halves on shards a and b). arcade-standard-check (one entry per game in
  `scripts/arcade-standard/`) proves 200 in parts, perfect runs at 200 through the server replay, a played run ≥ 1 and the
  help's wording. **The Jaywalk, Wavefront, Roofbound and Orbit intro demos stay stopped until recorded on the new stamps**
  (Ball Tracker's and Rainbow Bridge's older demos still play: their HUDs show no score).
- **The arcade scoring standard** (29 Oct 2026, `docs/arcade-standard/README.md`, one page per game in that folder): core on
  a straight line, features fixed amounts, parts summing to exactly 200, at least 1 for any played run, each game on a new
  stamp one above its live one. ONE helper, `src/lib/arcade/arcadeStandard.ts` (`STD_MAX`, `StdSpec`, `stdLine`, `stdEach`,
  `stdSpeed`, `stdFinal`, parts lists and breakdowns); ONE check, `arcade-standard-check`, with an entry per game in
  `scripts/arcade-standard/<type>.ts` (shape in `entry.ts`) and `STANDARD_ROSTER` listing the 21 games of batches A–C,
  Grappler's swingRev 15 and the two Cards & Board games (a game dealt on its standard stamp must have an entry). Don't add a second helper, check or docs
  location for a new game: add its entry, its page and its roster line.
- **Cards & Board: Minesweeper (shown as Minefield since 31 Oct 2026) and Mahjong Solitaire** (30 Oct 2026; `docs/arcade-standard/minesweeper.md`, `mahjong.md`):
  two arcade games born on the arcade scoring standard (`minesRev` 1, `mahjongRev` 1), dealt in rooms from the start
  (the Cards & Board group in `arcadeGroups.ts`; their tiles take the group's `--group-cards` border). Each deals its whole board in the sim from the room seed and the deal is its own
  proof: Minesweeper (`src/lib/arcade/minesweeper.ts`, 10 × 16, 25 mines, 90 s) places the mines try after try until the
  logic solver (`minesSolve`, no guessing) clears the board from a 20–60-square opening revealed for you; Mahjong
  (`mahjong.ts`, 72 tiles in four layers, 120 s) builds the stack backwards, and Shuffle (−5) re-deals the faces left by
  the same build (packed onto the lowest places when the places left can't clear). Scores: core 150 on a straight line
  (safe squares beyond the opening / pairs), No mines hit / No shuffles 20 on the same line, Speed 30 on a clear (full by
  50 s / 65 s, the near-perfect medians); −5 a mine hit / a Shuffle. Art in `minesweeper.renderer.ts` and
  `mahjong.renderer.ts` (faces and characters drawn in code), world "cards" in the shared success layer; the stages are
  ArcadeCanvasStage with a Reveal / Flag switch (long press flags) and a Shuffle button. Oracles
  `scripts/cards-board-oracles.ts`, bots `scripts/arcade-skill-bands/bots/{minesweeper,mahjong}.ts`, measurements
  `bun scripts/cards-board-bands.ts`. cards-board-check (~2 s) proves the deals, every tuning and fresh seed's oracle at
  200 through the server replay, the rules and a deal digest; the band-era checks skip them (`born: true` in LIVE_BANDS, read through
  `liveBornOnStandard`). Intro stills only (no demos recorded).
- **The Sports group** (30 Oct 2026; `docs/arcade-standard/homerun.md`, `freekick.md`, `racing.md`): three new arcade
  games born on the arcade scoring standard at stamp 1, each dealt from a proved deal (`<game>Deal.server.ts`: 300 seeds
  the game's oracle, `scripts/<game>-oracle.ts`, took to exactly 200 through the server replay; `scripts/<game>-deal.ts
  [--check]` rebuilds it; `sports.server.ts` deals them). **Home Run Derby** (`homerun`, `homerunRev` 1, 60 s): ten
  seeded pitches seen from the hitter's eye in a night ballpark; a swipe swings from the tick the finger starts moving
  (12 px), its start height the contact point and its angle the direction; distance 130 (full at 450 ft a pitch), home
  runs 50, signs beyond the fence 20. **Free Kick** (`freekick`, `freekickRev` 1, 75 s): ten seeded kicks (spot, wall,
  keeper, wind); a stroke drawn through the ball aims, curls and powers the shot; goals 130 (10 + up to 3 placement),
  targets 40, curled round the wall 20, five in a row 10. **Racing** (`racing`, `racingRev` 1, 90 s): two laps of a seeded
  circuit from a chase camera at sunset, a one-thumb joystick; distance 140, clean sectors 30 (4 a lap), finish 10, speed
  20 (par 80.8 s); other players in a room show as ghost cars (`raceGhosts.ts`: the room's broadcast channel, display
  only, no collisions or points). The Sports group in `src/lib/duel/arcadeGroups.ts` (tiles take `--group-sports`);
  born on the standard through `born: true` in LIVE_BANDS; the count checks read the registries. Checks: homerun-check, freekick-check,
  racing-check (each `CHECKS_FULL=1` proves all 300 deal seeds), arcade-standard-check's three entries; bands
  `bun scripts/<game>-bands.ts`. No intro demos yet (the intros show their stills). Shared effects
  `sportsFx.renderer.ts`.
- **Cards & Board: FreeCell, TriPeaks, Poker Squares** (30 Oct 2026; `freecell`, `tripeaks`, `pokersquares`; Arcade
  category, born on the arcade scoring standard at `freecellRev` / `tripeaksRev` / `pokerSquaresRev` 1;
  `docs/arcade-standard/freecell.md`, `tripeaks.md`, `pokersquares.md`). Sims in `src/lib/arcade/cards/` (`cards.ts` the
  shared card model; one sim each; integer moves on the engine's 60-tick clock, nothing random after the deal), art in
  `cards.renderer.ts` (the shared deck, backs and blue felt, cached per size) and one `<game>.renderer.ts` each (layout,
  hit tests, HUD chips, the success layer in the new `cards` arcade world), replay plumbing in `src/lib/duel/cards.ts`.
  FreeCell (120 s) and TriPeaks (60 s) deal a bank index: `freecellDeals.data.ts` (300 deals, each solved by
  `scripts/cards/freecellSolver.ts`, par its shortest line) and `tripeaksDeals.data.ts` (300 deals proved to clear with
  a run of ten), built by `scripts/freecell-bank.ts` / `tripeaks-bank.ts` (`--check` rebuilds byte for byte); the proved
  lines are `scripts/fixtures/*-solutions.json`, never shipped. Poker Squares (60 s) builds its target grid from any
  seed in the sim (a seeded hill climb; every line a pair or better, the total at least the core's full 68) and
  shuffles it into the dealing order; its core is full at 68 hand points, the near-perfect median. Speed
  "full by" times are the near-perfect bots' median finish (`bun scripts/cards-bands.ts`): FreeCell 66 s, TriPeaks 27 s.
  cards-check (~8 s) replays every bank deal's line (and 200 Poker Squares targets) to 200 through the server replay.
  Small cards draw a large index (rank and suit side by side across the top strip). Their pink Cards & Board border
  comes from the group map (`arcadeGroups.ts`, `--group-cards`); they share the `cards` arcade world with Minesweeper and
  Mahjong. LIVE_BANDS marks them `born` (no score-band history; the band-era checks pass them by through
  `liveBornOnStandard`), and the count checks read the registries.
- **The Sports group** (30 Oct 2026; `docs/arcade-standard/minigolf.md`, `pool.md`, `curling.md`): three new arcade
  games on the arcade standard from their first stamp, `golfRev` 1, `poolRev` 1 and `curlRev` 1, 120 s each. One kit,
  `src/lib/arcade/sportsKit.ts` (integer ball physics: segments, circles, equal-mass collisions, friction; the run's wire
  format; `replaySportsRun`, the one server replay). Each deals from a bank of seeds its oracle played to exactly 200
  through the server replay (`scripts/<game>-oracle.ts`, `scripts/<game>-bank.ts`, `src/lib/duel/<game>Bank.server.ts`,
  witnesses in `scripts/fixtures/<game>-witness.json`; `src/lib/duel/sports.server.ts` deals): Minigolf's five holes
  (a ramp lane, dogleg, S-bend, two-route island, switchback finale; pars 3–5 = best route + 1, stored in the puzzle), Speed Pool's layouts (cleared
  without a miss or a foul), Curling's sheets (every opponent stone out, eight stones on the button). Effects
  `sportsFx.renderer.ts`; checks minigolf-check, pool-check, curling-check and arcade-standard-check's entries. Their tiles take the Sports
  group's border (`arcadeGroups.ts`, `--group-sports`); LIVE_BANDS marks them `born`. Intro demos are stills until recorded.
- **Sports tuning: Crazy Golf, Cue Ball, Curl Champ** (31 Oct 2026; display names only for `minigolf`, `pool`,
  `curling`; each on a new stamp, the parts and their 200 unchanged, rev 1 dealing, replaying and scoring as before on
  its own bank). **Crazy Golf** `golfRev` 2 (`MINIGOLF_REV_CLASSIC` 1): 20 % more power (`MG_MAX_V_V2`), obstacles on
  every hole (`TEMPLATES_V2`, `mgRollTickV2`): an upright windmill whose sail feet sweep the doorway (64-tick cycle,
  phase seeded, on the round clock), tunnels (hole 4 two to different exits), sand, a dome hill, banked curves and a
  castle gate; ramps drawn as raised slopes on both revisions; witnesses carry waits (`Putt.w`) so the proof times
  the sails; a stroke limit of par + 3 a hole (`mgStrokeLimit`; golfRev 1 keeps six); bank `minigolfBankV2.server.ts` (60 of
  60, re-proved under par + 3), full by 53 s. **Cue Ball** `poolRev` 2 (`POOL_REV_V1` 1):
  the shot's `c` is power alone and `d` the spin dot anywhere in the safe circle (`poolSpinClamp`); the cue drawn behind
  the ball, turned by a drag anywhere (finer further out), a segmented green → red meter, a large spin ball, balls
  rolling into the pocket and dropping (`downAt`, display only); bank `poolBankV2.server.ts` (60 of 60), full by 58 s.
  **Curl Champ** `curlRev` 2: the throw's `d` is the start along the hog line (±100 cm), strokes carry a side
  (`b`: left bends left, right bends right, either carries); a 390 × 540 world (`CURL_VIEW_V2`) so 375-wide phones
  have no side bars; a larger Stone chip (every revision); bank `curlingBankV2.server.ts` (80 kept of 86 proved, 34 of
  120 dropped); no speed part. `ArcadeCanvasStage`'s `PointerPayload` takes an optional `d` (0 for every other game).
  Each game's check replays rev-1 runs recorded before the change; the self-replay list pins the old entries to rev 1
  and appends the rev-2 ones.
- **Small tuning batch** (31 Oct 2026): Minesweeper is shown as **Minefield** (`gameNames.ts`; id and stamps unchanged).
  Mahjong `mahjongRev 2` (`MAHJONG_REV_DEALT`; `docs/arcade-standard/mahjong.md`): rev 1's deal and score plus Undo
  (free, unlimited: the board before the last pair or Shuffle; a Shuffle undone still counts) and Reset (the original
  deal; Shuffles used still count), small buttons beside Shuffle and kind-10 presses `a` 1 / 2 in the move log; the clock
  runs on; rev 1 runs replay as before (cards-board-check, self-replay entry `mahjong/undo`). The game header's name
  (`FrameName` in `GameFrame.tsx`, play header and intro) is measured before the first paint and shrunk to fit its half
  of the header, 19px down to 13px, then two 15px lines, an ellipsis only past that; the capture tool's report records
  it (`frameName`), and `bun scripts/shots/header-sheet.ts --in=<capture dir>` draws the header contact sheet.
- **Cards tuning and Five Hands** (31 Oct 2026; `docs/arcade-standard/freecell.md`, `tripeaks.md`, `pokersquares.md`,
  `fivehands.md`): display names Free Cell, Summit and Full House (ids `freecell`, `tripeaks`, `pokersquares` unchanged;
  `gameNames.ts`). Free Cell `freecellRev 2`: Undo and Reset (input kinds 3 and 4, small buttons in the HUD row either
  side of HOME; undo unlimited, each undo or reset a move for par, the clock running; reset undoable) and a toast for a
  move refused for want of free cells ("Need a free cell to move 2 cards", `fcNoteText`); rev 1 replays on
  `freecellGameV1`. Full House `pokerSquaresRev 2`: the core full at 73 hand points, the elite median (rev 1: 68, near-
  perfect); the elite bot now plans ahead with rollouts. Summit is unchanged (60 s). **Five Hands** (`fivehands`,
  `fiveHandsRev 1`, 60 s; sim `src/lib/arcade/cards/fiveHands.ts`): five dealt cards, then 20 turns of your card (tap a
  row; rows fill evenly, filled rows greyed out) and a discard face up on the overlapping discard rows; the rows score
  as poker hands (`psHand`); hand points 160 (full at 23, the elite median) + made hands 40 (8 a row). Every deck is
  dealt with a witness arrangement reaching 200 (`fhBuildDeal`). cards-check proves rev 1 unchanged on 48 runs recorded on
  main (`scripts/fixtures/cards-rev1-legacy.json`, `scripts/cards-legacy-record.ts`), the rev-2 rules, and 460 Five
  Hands seeds at 200 through the server replay. Intro stills only.
- **Sports tuning: Home Run, Top Bins, Apex** (31 Oct 2026; `docs/arcade-standard/homerun.md`, `freekick.md`,
  `racing.md`, each with a rev-2 section): the display names are Home Run, Top Bins and Apex (ids unchanged). Each deals
  rev 2 from its own proved deal (`<game>DealV2.server.ts`, `bun scripts/<game>-deal.ts --rev=2`: 300 seeds the oracle
  took to exactly 200 through the server replay); the rev-1 deal files are unchanged and rev-1 runs replay as before
  (`scripts/fixtures/homerun-rev1-legacy.json`, `freekick-rev1-legacy.json`, `racing-v1-legacy.json.gz`, proved by each
  game's check). `<GAME>_REV_STD` stays 1; `<GAME>_REV_2` is the new stamp. Parts unchanged (200 each). **Home Run**
  `homerunRev 2`: finer aim (spray 9/16 of the swipe, fair to ±80°; the phone starts the swing after 18 px), the pitch
  type hidden until a radar board shows type and speed after the pitch, EARLY / PERFECT / LATE and a bat-vs-ball height
  marker after each swing; the camera behind the batter's shoulder with the whole batter and a full swing (display, all
  revisions). **Top Bins** `freekickRev 2`: no wind (the chip shows the distance), seeded spots 18–32 yd and up to 35°
  either side, the wall (3–5) and keeper set to each spot; the keeper's hands-down → raise → dive, no foam line, the
  crowd's goal reaction (display). **Apex** `racingRev 2`: F1 start lights (one a second from tick 30, out at tick 330,
  no movement before; the race clock, reveal time and speed part from lights out; run 5,730 ticks, `RACING_TIME_MS` 99 s,
  rev-1 runs still end at 90 s), a softer stick (±10 dead zone, expo, front wheels at most 8 a tick; 64 px thumb throw on
  the phone), the car's side and steered front wheel shown as it yaws (display, all revisions). All three fill the play
  screen at 414×896 and 375×667 (worlds and scenes carried to the box). Shots `screenshots/sports-tuning-oct-2026/`.
- **Joe's quick fixes** (1 Nov 2026; display, sound and room draw only, no stamps): Orbit's SET CHECKPOINT (orbitRev 12–13)
  sits over the scene, which is drawn behind and around it (no clip out of `ORBIT_XP_ZONE`; the rocket still never enters it,
  play-control-clearance-check); Tempo's hits play only their lane's note (`arcadeFeedback` `combo: false`, no generic combo
  sound each hit; the PERFECT visual stays); Pinball's J-O-U-L-Z (pinRev 4+) shows its usual banner in gold and flashes the
  world's border gold three times, 0.15 s on / 0.15 s off, with the sting `pinball.joulz` (the library's streak flourish;
  pinball-joulz-check); one app-wide home bed (`holdHomeBed` / `useHomeBed`) carries on unbroken across Play, Practice,
  Tournaments, Profile and settings, gives way to the lobby's own `lobby_loop` (follow-up, same day: the lobby crossfades
  it out over 400 ms and leaving the lobby crossfades back) and to a game's music, and resumes where it was (home-music-check,
  docs/sound-cues/music.md); the arcade answer reveal's breakdown is one line until tapped ("142 · core 110 + features
  32" on the standard, `revealSummary`; reveal-fold-check, room-16-check); Full House retired to practice.
- **Tuning: Cue Ball, Free Cell, Five Hands** (1 Nov 2026; each on a new stamp, older stamps replaying and scoring as
  before on `scripts/fixtures/tuning-nov1-legacy.json`, recorded on main by `scripts/tuning-nov1-legacy-record.ts`).
  **Cue Ball** `poolRev 3` (`docs/arcade-standard/pool.md`): poolRev 2's input and parts with a 25 % harder top speed
  (`POOL_MAX_V_V3`, `poolShotVelocity(…, rev)`), 1.75× the follow, draw and side (`POOL_V3_FOLLOW_MAX` 91,
  `POOL_V3_SIDE_MAX` 77, `PoolSpin.strong`) and one more foul, a shot whose cue ball touches no ball (−10, as the
  others); its own proved bank (`poolBankV3.server.ts`, `bun scripts/pool-bank.ts --rev=3`, witnesses
  `scripts/fixtures/pool-witness-v3.json`); the aim turns from a drag's first pixel (the 6 px wait is gone), is sent at
  the input's full ±4096 reach on every revision, and the aim preview's follow/draw bend scales with the stamp; frame
  strip `bun scripts/shots/pool-aim-strip.ts` (`screenshots/cue-ball-aim-nov-2026/`). **Free Cell** `freecellRev 3`
  (`freecell.md`): rev 2's play and 120 s, the core full at 54 units (`FC_CORE_UNITS_V3`, the near-perfect median at
  60 s; `bun scripts/cards-bands.ts freecell --at=60`) instead of all 52 home; the safe auto-move home (every revision)
  flies home on rev 3 (`fly` / `flyTick`, display only, outside the checksum; `fcFlights`). **Five Hands**
  `fiveHandsRev 2` (`fivehands.md`): the steep hand table (`FH_HANDS_V2`: pair 5, two pair 10, trips 20, straight 25,
  flush 35, full house 50, quads 60, straight flush 75), one part, hand points to 200 full at 49 (`FH_CORE_FULL_V2`, near-perfect median 163; per-deck scoring tried and dropped),
  the deck rev 1's shuffle with its witness climbed on the new table (`fhDeal(seed, 2)`). cards-check, pool-check,
  arcade-standard-check and the self-replay entries `pool/v3`, `freecell/v3`, `fivehands/v2` prove it.
- **The prepared shot: Curl Champ, Home Run, Top Bins** (1 Nov 2026; each on a new stamp, the parts and their 200
  unchanged, older stamps replaying and scoring as before from fixtures recorded on main; `docs/arcade-standard/curling.md`,
  `homerun.md`, `freekick.md`, each with a rev-3 section; Joe scored 20–50). **Curl Champ** `curlRev 3`: a weight meter
  with a gold HOUSE zone (the weights that stop an unswept stone in the house for this start, target and turn on an empty
  sheet) and a mark, filled live by the swipe; a faint aim line (the first third of the path at the mark's weight, stepped
  on a copy of the sheet, display only); a gentler weight line (14–19.5 cm a tick); the core's stone line reaches 0 at
  320 cm (`CORE_EDGE_V3`); bank `curlingBankV3.server.ts` (66 proved); desktop − / + and Enter. **Home Run**
  `homerunRev 3`: Contact or Power before each pitch (input kind 2, `HOMERUN_INPUT_MODE`, locked on the release tick;
  buttons over the field's bottom, in the arena overlay and lifted
  12 px clear of the home bar, hidden from the release until the pitch is decided, under a view 60 rows taller than the world
  so the batter and plate sit clear above them (`homerunViewHFor`, display only), C/1 and P/2 on desktop): Contact a wider window and shorter hits, Power a narrower window,
  longer hits and the signs; the pitcher's tell in the last 0.4 s (arm slot, coloured hand, a grip bubble; display only);
  each pitch type its own perfect tick (fastball earlier and tightest); core full at 460 ft a pitch; deal
  `homerunDealV3.server.ts`. **Top Bins** `freekickRev 3`: tap to aim (kind 2), drag to curl with a preview (kind 3),
  hold the power bar (kind 4) and release in the gold (kind 5; a triangle sweep on ticks since the hold, 96 a cycle);
  off the zone the ball rises over the bar or comes in low and slow by how far off; a 90 s run (93 s clock; older runs
  still 75 s); core full at 1,100; deal `freekickDealV3.server.ts`; desktop arrows aim, A/D curl, Space the meter.
  Self-replay: `homerun/v3`, `freekick/v3`, `curling/v3` appended (the curlRev 2 entry pinned to 2). Intro demos: stills.
  Shots `screenshots/sports-prepare-nov-2026/`.
- **Bastion, the tank-defence shooter** (1 Nov 2026, `bastionRev 2`; `docs/arcade-standard/bastion.md`): back in rooms
  under its old id in the Action group, a new game on a new stamp (unstamped rounds are the original shapes turret,
  `src/lib/arcade/bastion.ts`, untouched, and replay exactly as before: bastion-check replays 40 runs recorded on main
  9486004, `scripts/fixtures/bastion-legacy.json`). Sim `src/lib/arcade/bastionTank.ts` (60 s, five seeded waves of 30
  tanks, 63 hit points, the last two bigger and faster; every tank changes speed once; Scout 1 / Medium 2 / Heavy 4,
  weak spots double while exposed, 60 of every 90 ticks; shells land 18–30 ticks after the shot; 5 shells, 2 s reload,
  a swipe reloads early, a tap in the needle's 60 ms green zone halves it, outside jams 0.5 s; three base hits end the
  run), art `bastionTank.renderer.ts` (Joe's mockups: Wave and Base pills, the bottom panel with SHELLS, RELOAD and the
  hint; drawn on the sim's own rectangles), stage `TankStage` in
  `src/puzzles/bastion.tsx` (the crosshair 60 px above the thumb, lift fires; on a computer the mouse aims through
  ArcadeCanvasStage's new `hover`, click fires, R reloads, Space taps). Score: Armour 140 (straight line of 63 HP), Weak
  spots 30, Fast reloads 20, Base intact 10. Oracle `scripts/bastion-oracle.ts` (200 on every seed tried), bots
  `scripts/arcade-skill-bands/bots/bastion.ts`; bastion-check (~10 s). No intro demo yet (the still shows; an original
  demo stays stopped).
- **Iron Wall and Wavefront's ships** (3 Nov 2026; `docs/arcade-standard/bastion.md` "bastionRev 3: Iron Wall"):
  Bastion is shown as **Iron Wall** (`gameNames.ts`; id `bastion` unchanged; "Bastion" dropped as a trademark risk). Rooms deal `bastionRev 3` (`BASTION_REV_IRON`, `bastionIronGame`, `bastionTankGameFor(rev)`;
  `replayBastionTankRun(seed, raw, rev)`): rev 2's plan with waves 4–5 eased (pace 80 / 104 %, were 100 / 134;
  `BT3_WAVE_PACE`), a 90 ms green zone (`BT3_ZONE_W` 45 ‰), and three drones a run on a fixed seeded path from their own
  stream of the seed (`bastionDrones`: one in each of three windows, straight across the sky at 4 px a tick, a 24 × 10
  rectangle drawn exactly, `paintDrone`; a shell on it downs it; never touching the base; a cleared field waits for the
  last one); parts Armour 110, Weak spots 30, Fast reloads 20, Drones 10 each to 30, Base intact 10
  (`BASTION_STD_SPEC_V3`; rev 2 keeps its four parts and checksum). Display on every revision: the crosshair 100 px
  above the thumb (was 60), lane-edge and skyline scenery all outside the road (`BT_SCENERY`), a Drones pill, sky flak,
  a new tile (a tank's glowing weak spot through the crosshair). Sounds `bastion.drone` (loop, arcade-effects.md),
  `bastion.droneDown`, `music_bastion` (Wavefront's bed until recorded). bastion-check section 9 proves rev 2 on runs
  recorded on main (`scripts/fixtures/bastion-rev2-legacy.json`), the rev-3 rules and the oracle at 200 on 260 seeds;
  self-replay `bastion/v3` appended. Wavefront's enemy ships, boss and UFO (display only, every revision, no stamp: the
  hit boxes are unchanged) follow Joe's A + B mockups: gunmetal hulls, magenta neon edges (`WAV_NEON`), orange furnace
  seams (`WAV_FURNACE`), side cannons and fire exhaust with a blue-hot core (`drawExhaust`, burning inside each cell's top
  fifth); kind 0 the Dart, 1 the Raptor, 2 the Bulwark, the boss a Leviathan with a glowing weak core; wavefront-ships-check
  proves every hull and the UFO on its hit box. Both tiles re-exported.
- **Strategy group** (1 Nov 2026; presentation and room setup only, no stamps): the arcade's Action group split in
  two: Action keeps Slice, Roofbound and Grappler; Strategy (`strategy`, `--group-strategy` #8E80FF, a blue-leaning
  violet) takes Tilt, Gemstone, High Rise, Coral Pop, Rainbow Bridge and Ball Tracker (`arcadeGroups.ts`). Practice's
  Arcade chips are the 4-column grid (All games, Retro, Sports, Action; Cards & Board and Strategy over two), the
  room settings sheet has eleven chips and Mixed / Arcade only take all five groups (each its own share). Settings
  are stored as the picks, `rounds:N`, then `groups:2`; a settings room saved before the split (no `groups:2`) reads
  its Action as Action and Strategy (`storedPicks`), so it keeps its games. room-settings-check, practice-switch-check.
- **Blockfall and Alley Roll** (1 Nov 2026; `docs/arcade-standard/blockfall.md`, `alleyroll.md`; working names): two new
  arcade games born on the arcade scoring standard at stamp 1, dealt in rooms. **Blockfall** (`blockfall`, Retro, 60 s;
  sim `src/lib/arcade/blockfall.ts`): a 10 × 20 well, pieces of four squares in the seven shapes from seeded bags of
  seven, next three, hold once a piece, a ghost, gravity faster every 15 s, a top-out ends the run early; drag / tap /
  flick or the HOLD, TURN, DROP pads under the well; lines 140 (full at 33, the elite median) + multi-line clears 40
  (4 / 8 / 12) + a low stack 20; rooms deal a seed from its proved deal (`blockfallDeal.server.ts`, built by
  `bun scripts/blockfall-deal.ts`, the oracle `scripts/blockfall-oracle.ts` on the shared planner
  `scripts/blockfall/planner.ts`). Our own look and name. **Alley Roll** (`alleyroll`,
  Sports, nine balls or 60 s; sim `src/lib/arcade/alleyroll.ts`): a sloping lane, a ramp and a board of 10–50 rings
  with two 100 pockets; slide to line up, swipe up (speed = power, angle = direction); integer physics with no wind and
  no seed (every room the same lane); ring points 150 (full at 540, the elite median) + pockets 30 + hot streak 20.
  Bands `bun scripts/new-arcade-bands.ts [blockfall alleyroll]`; checks blockfall-check, alleyroll-check and
  arcade-standard-check's entries. Library sounds only (`docs/sound-cues/blockfall-alleyroll.md` lists the slots that
  deserve recordings). Intro demos are on the later list (stills).
- **Ricochet, the ninja wall-climb** (1 Nov 2026, `ricoRev` 2; `docs/arcade-standard/ricochet.md`): back from retirement in
  the Action group under its own id. The ninja is the Joulz hero (`drawHero`) in ninja gear on a 26 × 52 px body box
  that matches the drawing. Sim `src/lib/arcade/ricochetNinja.ts` (two temple walls, tap to leap, a second tap
  in the air the leap's one double jump, cling slides, moss and ice, katanas and shurikens knock 3 m down with a 1 s
  stun, no game over; coins, gold lanterns, scrolls), art `ricochetNinja.renderer.ts`, fill
  `ricochetNinjaScene.renderer.ts`, plumbing `encodeNinjaRun` / `replayNinjaRun` in `src/lib/duel/ricochet.ts`; the stage
  and reveal dispatch on the stamp, so unstamped rounds keep the old shaft, its sim and its 150 exactly. The tower is
  dealt in the sim with a witness route proved through the real step (every item, no hit, 241 m+), so a perfect run is
  200 on every tower. Height 130 (full at 241 m, the near-perfect median) + coins 30 + lanterns 20 + scrolls 20.
  Bands `bun scripts/ninja-bands.ts`, bot `scripts/arcade-skill-bands/bots/ricochet.ts`. No intro demo yet.
- **Arcade tuning: Orbit, Meteor, Grappler, Gemstone** (1 Nov 2026; `docs/arcade-standard/orbit.md`, `snake.md`,
  `swing.md`, `matchup.md`, each with a new section; screenshots `screenshots/arcade-tuning-nov-2026/`). **Orbit**
  `orbitRev 14` (`ORBIT_REV_FUEL`, gated on the state's `fuel`): a fuel tank of 160 ticks of free flight (bottom-right
  meter, `drawFuelMeter`), refilled on any catch; empty ends the run (or the checkpoint respawns) in place of the
  off-screen deaths, after a 0.6 s sputter (display only: smoke, the rocket dropping away, the meter flashing red; the
  stage holds the submit that long, `ArcadeCanvasStage` `endHoldMs`); any planet the rocket reaches catches it
  (`orbitCaptureAny`, above the screen too; jumped planets count for core); the camera leads the flight (display); dealt
  from a new proved zigzag bank of 96 courses (every step 60–220 px sideways, softened on 2 Nov 2026 to bring the middle
  skill levels back; `orbitFuelBank.server.ts`, `scripts/orbit-fuel-bank.ts [--check]`); parts unchanged; `pinOrbitPreFuel(true)` deals
  rev 13; orbit-fuel-check. **Meteor** `snakeRev 12` (`gold2`): a gold star counts 2 core stars, core full at 28 (was
  27); snake-rev12-check. **Grappler** `swingRev 16` (`SWING_REV_DARK`, the state's `dark`): 90 s (5,400 ticks; the
  definition's clock 93 s, older rounds end at 60 s), a 42-block course (six ledge runs, three squeezes), the dragon over
  the last quarter; ledge runs go dark past the next ledge (`swingDarkFrom` / `swingHookLit`: dark hooks can't be
  grabbed, the renderer veils them, landing lights the next part; display only, the whole world dims ~30 % under a soft
  vignette while on a ledge section, `swingLedgeDim`, fading over 20 ticks, the HUD and edge warnings over it); `pinSwingPreDark(true)` deals rev 15;
  swing-dark-check. **Gemstone** `matchupRev 12` (`MATCHUP_REV_SIX`, the state's `six`): six colour goals shown at
  once under the board (seeded sizes 20–60, `matchupV12GoalNeed`), six treasures; core 108 full at 360 gems, treasure
  36, goals 36, ice 10, big lines 10; gemstone-rev12-check. Older stamps replay and score as before (each check's
  legacy fixture recorded on main). The four intro demos stay stopped until recorded on the new stamps.
- **Pyramid, Golf Solitaire and Muggins** (1 Nov 2026; `docs/arcade-standard/pyramid.md`, `golfsol.md`, `muggins.md`):
  three Cards & Board games born on the arcade standard at stamp 1 (`pyramidRev`, `golfSolRev`, `mugginsRev`), each
  with Undo (kind 3, unlimited, restores the score parts) and Reset (kind 4, undoable), the clock running on; the group
  deals seven room games (Muggins practice only, Joe's decision of 2 Nov 2026). **Pyramid** (`pyramid`, 90 s; `src/lib/arcade/cards/pyramid.ts`): pairs to 13, Kings
  alone, the waste pairs, **one pass** through the stock; core 120 on the 28 cards, cleared 10, speed 50 (full by 20 s,
  clears only), pyramid pairs 20 (2 each, up to 10); `pyBuildDeal` builds each deal from the seed (2–4 Kings, every other pyramid card
  in pyramid pairs, so the face-down stock never decides a clear) with a witness proved through the sim, keeping only
  deals no quick player with no plan clears (`pyGreedyClears` modes 0, 1, 3); `scripts/cards/pyramidSolver.ts`
  re-proves samples. **Golf Solitaire** (`golfsol`, 75 s; `golfSol.ts`): one up or down, no wrapping; core 140 on 35,
  all cleared 20, speed 20 (full by 15 s), runs of **four** 20; a bank of 300 deals a strong human line clears
  (`scripts/cards/golfSolHuman.ts`, never seeing the stock) and the solver proves with five runs of four
  (`golfSolDeals.data.ts`, `bun scripts/golfsol-bank.ts [--check]`, ~6 s, lines in
  `scripts/fixtures/golfsol-solutions.json`). **Muggins** (`muggins`, 90 s; `muggins.ts`, art `muggins.renderer.ts` on
  green baize): solo dominoes, ends adding to 5/10/15/20 score; core 150 full at 55 points, hand cleared 20, speed 20
  (full by 19 s), big plays 10; the pile's next tile is face up in the Draw button (`mgNextTile`, the same for everyone);
  **a draw is final** (Undo stops at the latest draw, Reset goes back only to just after it); the player picks the end
  (a tap on either lit end lays the tile there; each shows what it would score; Play takes the higher); `mgBuildDeal` keeps a shuffle only with a witness reaching 200. Pyramid's and Muggins' deals are cached
  per seed and built while RoundIntro is up. Shared thumb-row buttons `cards/cardButtons.renderer.ts`.
  cards-solitaire-check (~6 s) proves 460 seeds each (all 300 Golf deals) at 200 through the server replay, the rules,
  undo, reset and the final draw; bands `bun scripts/cards-bands.ts pyramid golfsol muggins --from=10000` (each page has
  before → after). Sounds reuse the card and tile recordings (`docs/sound-cues/cards-solitaire.md` lists the slots
  wanting their own, a domino clack first). Intro
  stills only.
- **Grappler and Rainbow Bridge batch** (3 Nov 2026; `docs/arcade-standard/swing.md` "swingRev 17",
  `inkbridge.md` "inkRev 13"). **Grappler** `swingRev 17` (`SWING_REV_SLIDE`, the state's `slide`): no gems or stars;
  sliding hooks on seeded level rails (integer triangle wave on the round tick, period 120 or 180, 0 / 4 / 6 / 8 per
  quarter of the course, never a stretch's first hook), a hook stops where it is grabbed, the live position read by the
  grab rule, `swingHookLit` and the renderer (the dark rule holds); each slider phased at home on the course's planned
  grab tick and proved in the build (restart hangs at 8 phases, the route replayed identically); a clean-swing streak
  (a new hook within 150 ticks of the last grab or landing; a miss, catch or stall resets it; HUD "STREAK ×n"); parts
  course 110 (straight line, full at 700 ‰) + pars 40 (over 45 stretches) + gates 10 + streak 40 (2 per 8 in a row);
  rooms deal from a proved deal as Apex's (`SWING_SLIDE_DEAL`, `swingSlideDeal.server.ts`, `bun scripts/swing-slide-deal.ts [--check]`: 120 courses whose oracle, the flawless-level bot, replays to exactly 200, 114 of the first 234 candidates dropped; witnesses `scripts/fixtures/swing-slide-deal-witness.json.gz`); `pinSwingPreSlide(true)` deals rev 16; swing-slide-check. **Rainbow Bridge** `inkRev 13` (`INK_REV_CLOVER`): no ink
  stars, silver coins or wind; 2 clovers a run on the proved bonus line farthest off the easy route; more birds (seeded,
  every level still proved drawable); ink par a level (the proved line's ink + 10 %, HUD "Ink n / par p"); failed drops
  no longer end the run; 25 % more ink a level; parts levels 120 + ink par 30 + trick shots 20 + clovers 10 + speed 20;
  `pinInkPreClover(true)` deals rev 12; ink-v13-check. Both intro demos stay stopped until recorded on the new stamps.
- **Ringer** (3 Nov 2026, `alleyRollRev` 2; `docs/arcade-standard/alleyroll.md`): Alley Roll redesigned and shown as
  Ringer (id `alleyroll`, Sports). A funfair alley (striped awning, bulbs, a polished lane between gold rails); a stepped
  tower of raised cups (10 ring, 20–50, each higher and further back; a ball scores where it comes down through a rim,
  interpolated, never rounded to a tick), two 100 pockets and a gold cup (150) gliding along the top on a path from the
  room seed (`arInitV2`, `arGoldX256`). One swipe, no aiming arrow: its start sets the release, its angle the direction,
  its speed the power (`src/lib/arcade/alleyrollSwipe.ts`, which the bots use too). Parts: Ring points 140 (full at 550,
  the near-perfect median), Gold cup 30 (10 a hit), Roll streak 20 (4 a ball of 30+ after 30+), Pocket hits 10 (5 each).
  Medians weak → flawless 60 / 91 / 119 / 139 / 180 / 190 / 200 (rev 1: 41 / 52 / 66 / 119 / 177 / 200 / 200). Rev 1's
  rounds replay, score and draw their own board as before (alleyroll-check). Sound slots `alleyroll.roll`, `.rolling`,
  `.ramp`, `.ring`, `.pocket`, `.goldCup`, `.gutter`, `.streak`, `music_alleyroll` (library sounds until files;
  `.fifty` and `.rail` removed). Haptics: pocket, gold cup, buzzer. ringer-check (~2 s). Intro still only.
- **Apex's cornering** (3 Nov 2026, `racingRev 3`; `docs/arcade-standard/racing.md` "racingRev 3"): the step-1
  measurement found the steering by design (full lock gives the same heading at every speed; the curve's push grows with
  speed² and a 6× slide past grip makes each corner's limit a cliff: hairpins 110–130 km/h, corners 200–260, chicanes
  210–230). Advisory corner speed signs (red-ringed, before the 150/100/50 boards; `racingCornerAdvice` /
  `racingCornerLimit`, the limit from the centre at full lock rounded down to 10 km/h; drawn on racingRev 3 only); softer
  gravel (to 65 % of the speed it left the tarmac at, `RACING_V3_OFF_KEEP`, throttle twice as strong until that speed is
  regained; `offFrom` / `rec` in the rev-3 checksum); the score is Pace 160 (average speed on a straight line, 0 at 152,
  full at 221.5 km/h) + clean sectors 40, dealt from `racingDealV3.server.ts` (the oracle at 200 on every entry). Display,
  every revision: the car one shape turned up to ~5° into the turn (no flank), the joystick a faint ring and 12 px knob drawn
  no higher than just below the car (`racingStickDrawAt`; the thumb mapping unchanged). racing-check 13–16
  (`scripts/fixtures/racing-v2-legacy.json.gz`), shots `bun scripts/shots/apex-cornering-shots.ts`.
- **Sports batch: Home Run and Cue Ball** (3 Nov 2026; `docs/arcade-standard/homerun.md` and `pool.md`, each with a new
  section; older stamps replay and score as before on `scripts/fixtures/sports-nov3-legacy.json`, recorded on main
  6326101 by `scripts/sports-nov3-legacy-record.ts`). **Home Run** `homerunRev 4` ("pick your spot", its own plan
  `homerunPlanV4` and parts `HOMERUN_STD_SPEC_V4`): before each pitch a tap sets a spot on the field or stands (input
  kind 3, locked at the release), then one tap swings (kind 4) as a faint ring closes on the ball; perfect timing sends
  it to the spot, early pulls it left, late pushes it right and short; fastballs, bending curveballs and floating
  changeups, no tell, no Contact / Power; five fixed signs (fence ±2 ticks, scoreboard ±1, upper deck exact), one lit
  as the bonus sign each pitch; six fielders that shift between pitches catch a ball landing in their circles (no
  distance; `homerun.catch` and the crowd groan); the perfect streak (the exact tick) in the HUD. Distance 120 (full at
  300 ft a pitch) + home runs 40 + bonus signs 20 + perfect streak 20; deal `homerunDealV4.server.ts` (300 seeds, the
  oracle at 200); Space or a click swings on a computer. No buttons over the field, so room-practice-parity-check's
  homerunRev 3 exception is gone. **Cue Ball** `poolRev 4`: the seed's set (`poolSetFor`), spots or stripes, the same
  for everyone (the sim's ids kept, the art swaps them, `poolShownId`), a YOU'RE STRIPES banner and the HUD's named
  rack; 90 s (`poolRunTicksFor`, the definition's clock 93 s); the core full at 5 of your 7, speed full by 69 s; bank
  `poolBankV3.server.ts` (the 60 poolRev 3 layouts re-proved at 200 in 90 s on both sets, `pool-bank.ts --rev=4`).
  Shots `bun scripts/shots/sports-batch-shots.ts` (`screenshots/sports-batch-nov-2026/`). Intro demos: stills.
- **Moon Climb and Blockzone** (3 Nov 2026; `docs/arcade-standard/ricochet.md`, `blockfall.md`, each with a new top
  section; display names for `ricochet` and `blockfall`, ids unchanged). **Moon Climb** `ricoRev 3` (`MOON_REV`; its own
  step, deal and parts in `ricochetNinja.ts` after rev 2's, which is untouched): no coins or gold lanterns; six seeded
  paper sky lanterns float up the shaft (touched in a leap, ridden up 105 ticks, a tap's side, `a` −1 / 1, picks the wall
  to leap off towards; `MODE_RIDE`), slim mid-ledges (18 px) a leap clings to and hops back from, a Flow streak (clean
  landings; a slide of 16 px before the take-off or a hit ends it; "Flow ×N" in the HUD), three rare scrolls on
  double-jump lines; height 125 (full at 245 m) + flow 30 (3 per 7 in a row) + rides 30 + scrolls 15; every tower's
  witness proved to 200 (`moonBuildDeal`); bots `bots/ricochet.ts` (`moonBot`), `bun scripts/ninja-bands.ts --rev=3`.
  **Blockzone** `blockfallRev 2` (`BLOCKFALL_REV_ZONE`): 90 s, no hold and no pads, gestures only (drag, tap, drag down
  = soft drop `BF_INPUT_SOFT`, flick = hard drop), lock delay 30 ticks with up to 10 resets while resting, a gentler
  six-step gravity, a bigger well (34 px squares, `bfLayout`), bevelled blocks and a glowing well (both revisions);
  lines 95 (full at 51) + pieces 65 + multi-line clears 24 + low stack 16; its own proved deal
  (`blockfallDealV2.server.ts`, `bun scripts/blockfall-deal.ts --rev=2`). moon-blockzone-check (~25 s; older stamps
  replay from `scripts/fixtures/moon-blockzone-legacy.json`, recorded on main by `scripts/moon-blockzone-legacy-record.ts`).
  Sound slots in `docs/sound-cues/moon-climb-blockzone.md` (library sounds until Joe's files). Intro demos: stills.
- **Arcade batch: Orbit, Jaywalk, Tilt, Roofbound** (3 Nov 2026; `docs/arcade-standard/orbit.md`, `cross.md`,
  `tilt.md`, `flip.md`, each with a new section; screenshots `screenshots/arcade-batch-nov-2026/`). **Orbit** (display only,
  no stamp): on orbitRev 14 the view holds still in orbit and in flight and pans once after a catch or respawn (24-tick
  smoothstep, longer for far pans, at most 22 px a tick), following only inside a 56 px edge band so the rocket never
  passes the 14 px margin (`orbitStillCamera` / `advanceStill` in `orbitCamera.ts`; the orbitRev 14 look-ahead is gone;
  orbitRev 3–13 keep their camera); stardust (orbitRev 12+) is a twinkling five-speck cluster inside its 4 px pickup with a
  glow and a 650 ms sparkle trail when taken (none under reduced effects or motion). **Jaywalk** `crossRev 11`
  (`CROSS_REV_FLOW`, state `flow`): crossRev 10's courses without coins; core 150 (rows + 2 a crossing, full at 76), the
  no-stop streak 40 (10 for each no-stop crossing after a no-stop crossing, up to 4; a stop is standing on the start kerb
  or island over 30 ticks, the kerb pause excepted; a hit breaks it), close calls 10 unchanged, −15 a hit. **Tilt**
  `tiltRev 11` (`TILT_REV_PAR`, state `parClean`): tiltRev 10's mazes without gold stars; core 140 (35 a maze, up to 20
  of it for progress), par 24 (6 a maze inside its par, `tiltParT`, fixed from the maze), clean run 12 (3 a maze finished
  before the first fall), speed 24 (full by 60 s). **Roofbound** `flipRev 11` (`FLIP_REV_FLOW`, state `flow`): flipRev 8's
  course; no stars dealt (the trails drawn faint, never taken); core 100 clean time (half seconds less 40 a saved crash,
  full at 120), perfect landings 60 (7.5 a sweet spot), double flips 20 (full at 8), flow streak 20 (the longest run of
  clean jumps, full at 50); the sweet landing shows a molten neon-orange "PERFECT" pop (`molten` on the shared pop,
  600 ms, every revision with sweet spots, `flip.sweetLanding`'s sound). Checks: cross-rev11-check, tilt-rev11-check,
  flip-rev11-check (legacy fixtures recorded on main 63261010), orbit-camera-check's still-camera section. The three
  intro demos stay stopped until recorded on the new stamps.
- **Sports batch: Curl Champ's power bar, Top Bins' drawn shot** (3 Nov 2026; each on a new stamp, older stamps replaying
  and scoring as before from fixtures recorded on main 6326101; self-replay `freekick/v4`, `curling/v4` appended).
  **Curl Champ** `curlRev 4` (`docs/arcade-standard/curling.md` "curlRev 4"): tap or drag the power bar (right) to set
  the weight (its marker stays), then Throw (the same kind-1 throw; no swipe); In / Out / Throw over the sheet's bottom,
  lifted clear of the home bar; desktop − / + and Enter. Every end starts with three red stones seeded 35–110 cm from the
  button (`curlingOpponentsV4`), and a stone scores its closeness only when it comes to rest nearer the button than every
  red in the house (`curlCounts`). Parts: Stones 150 (15 on the button to 0 at 1.2 m, `CORE_EDGE_V4`; full at 95,
  `CURL_V4_CORE_FULL`), Takeouts 20, Red ring 20, Holding shot 10. Bank `curlingBankV4.server.ts` (66 of 140 proved,
  witnesses `curling-witness-v4.json`, `bun scripts/curling-bank.ts --rev=4`); curlRev 1–3 replay as before
  (`curling-v3-legacy.json`). **Top Bins** `freekickRev 4` (`freekick.md` "freekickRev 4"): one stroke drawn out from the
  ball sets the shot: where it ends is the target (carried on along the chord if it ends short of the goal), how it bends
  the curl (a quarter-chord bow = ±100; a left bow bends the ball right); the phone sends one SHOT (kind 6; rev 4 has no
  AIM or CURL), redrawable until the power bar, the line kept faintly until the strike; then rev 3's meter. The gold
  corner hoop shrinks kick by kick to 70 % (`fkHoopRFor`, judged and drawn alike); the whistle plays once, before the
  first kick (every revision, sound only). Parts: Goals 120 (full at 750 units), Targets 40, Round the wall 10, Curl bonus
  20 (2 a goal bent ≥ 70, `FK_V4_BENT`), Five in a row 10. Deal `freekickDealV4.server.ts` (`bun scripts/freekick-deal.ts
  --rev=4`, 300 seeds the oracle takes to 200); revs 1–3 replay unchanged (`freekick-rev3-legacy.json`, 112 runs).
  Desktop: drag to draw, arrows and A/D nudge, Space holds the bar. Shots `screenshots/sports-batch-nov-2026/`. **Both
  intro demos need recording on the new stamps** (stills until then).
- **The Cards & Board batch** (3 Nov 2026; `docs/arcade-standard/fivehands.md`, `freecell.md`, `tripeaks.md`, README's
  last section; older stamps replay and score as before on `scripts/fixtures/cards-nov3-legacy.json`, recorded on main by
  `scripts/cards-nov3-legacy-record.ts`). **Five Hands** `fiveHandsRev 3`: flat hand values (`FH_HANDS_V3`: pair 15, two
  pair 20, three of a kind 25, straight 30, flush 35, full house 40, four of a kind 45, straight flush 50) and a bonus
  column: once the rows are complete the player taps one column (`FH_INPUT_PICK`, kind 2; the run ends on the pick; the
  buzzer first counts none; columns are fixed by the deck since rows fill evenly), and the score is the rows' points plus
  the column's, × 1.4 (`fhScoreV3`, floor of × 7 ÷ 5; full at 143), capped at 200 (at least 1 for a played run), the seed's first shuffle dealt as it is: the standard's
  **one named exception** to 200 on every deal (`NOT_200_ON_EVERY_DEAL` in arcade-standard-check; its perfect runs are
  each deck's exact best rows plus best column, `scripts/cards/fiveHandsBest.ts`, scoring min(200, ⌊points × 1.4⌋); the flawless run
  reaches 200 on 165 of 200 fresh seeds). **Free Cell** `freecellRev 4`: 40 cards (Ace to 10, eight columns of five) from its own solved bank
  (`freecellDealsV4.data.ts`, `bun scripts/freecell-bank.ts --rev=4 [--check]`), cards 60 (full at 50 units), par 50 (0
  at 1.5 × par), speed 90 (full by 32 s). **Summit** `tripeaksRev 2`: a stock par per bank deal (the fewest stock turns on
  a clear with a run of ten; `tripeaksStockPar.data.ts`, `bun scripts/tripeaks-stock-par.ts`, ~25 min on one core, in
  parts with `--from/--to/--part` then `--merge`; `--check` re-proves all), shown as STOCK PAR turned/par in the HUD;
  cards 80, peak tops 30, longest run 10, clear 10, stock par 20, speed 50 (full by 20 s). **Golf Solitaire** retired to
  practice (`RETIRED_TYPES`, `RETIRED_ARCADE_GAMES`); **Pyramid** shown as **Thirteen** (`gameNames.ts`, id `pyramid`).
  cards-check, arcade-standard-check, category-pool-check, practice-switch-check, room-settings-check (legacy digest
  re-recorded: the arcade pool changed). Intro stills only.
- **Retro arcade polish** (3 Nov 2026, Joe's audit; display, sound and room grouping only, no stamps;
  `docs/retro-polish-nov-2026.md`): *one Retro HUD* (`retroHud` in `src/lib/arcade/retro.renderer.ts`: the pixel font, the
  main count top left at 14 px, one or two counts top right at 10 px, at most two rows, sizes stepping down to fit, no
  "1UP" and no "·" chains; `retroReadout` is gone) on Hover, Breaker, Rally, Tempo, Meteor, Fission ("WAVE 2 OF 5" over
  the lives, "ATOMS LEFT n"), Wavefront ("WAVE 1 OF 5"), Blockzone (MULTI-CLEARS), Pinball and Spacewalk. Look only:
  Hover's craft fills more of its disc and its HUD is two rows; Pinball's table labels larger and brighter; Blockzone's
  seven pieces in seven of our own neon hues (`BF_COLOURS`, not the familiar falling-block mapping), a brighter ghost and
  Next; Rally a court surface with an edge glow and pads twice as deep (their 44 px scoring span unchanged); Tempo's
  fever bar the HUD strip's whole second row; Meteor's stars larger and brighter, wormholes larger, a fuller comet;
  Wavefront's hulls drawn 2 px past each side of their cell (`WAV_HULL_BLEED`, the bounds rule's limit); Fission's
  arrows slim translucent cyan (the same 76 px row). Blockzone's hard-drop spam scores 11 (pieces part 11 against a
  weak bot's 44, `bun scripts/blockzone-spam-measure.ts`), so no stamp. **Jaywalk is shown as Spacewalk** (id `cross`):
  re-themed in pixel art (`src/lib/arcade/spacewalk.renderer.ts`: ships, cargo freighters, comets on plasma lanes,
  drifting debris, station decks, a docking platform, a pixel astronaut inside crossPlayerR), every revision, the sim and
  hit boxes untouched; its effects take the Retro world; sounds from the library (`cross.traffic` → `bastion.drone.mp3`,
  `cross.pastBikes` → `orbit.shootingStar.mp3`, `cross.pastRoadworks` → `hover.slipPast.mp3`; the three road
  recordings deleted). **Orbit moved from Retro to Action** (`arcadeGroups.ts`; a saved room's picks are unchanged, as
  with High Rise): its HUD is Action's pills (`drawHudTextPillRow`, `src/lib/arcade/hudPill.renderer.ts`, two rows clear of
  SET CHECKPOINT's corner), the fuel meter further in and higher on a framed backing (`ORBIT_FUEL_METER`), and the
  orbitRev 14 still camera frames a planet that would sit cut off under the HUD or the top edge fully in view, or fully
  out of it (`clearTopEdge` in `orbitCamera.ts`, display only). Not done (each needs a new stamp, bands and a re-proved
  200): Wavefront's larger hit cells and wider formations, Fission's larger atoms.
- **Sports arcade polish** (3 Nov 2026; look and input mapping only, no stamps; `docs/polish-batches/sports-arcade-nov-2026.md`):
  the Sports pill chip (`sportsHud.renderer.ts`, Swish and Flightpath's HUD); Swish a seaside boardwalk at dusk
  (`boardwalk.renderer.ts`) in a taller 430 × 792 view (`binTossViewFor` / `binTossFrame`, binRev 7+); Flightpath inside a
  darts stall (`dartStall.renderer.ts`) with the range zoomed 1.15 in a 390 × 800 box (`flightpathPan`, bullRev 8+); Home
  Run's view a warp of the sim's world (`hvPt`, the outfield ~2× as tall, the batter at 0.59) with taps sent through its
  inverse (`homerunV4ViewToWorld`) and the call in a bottom banner (homerunRev 4); Top Bins zoomed 1.4 about the horizon
  (`freekickViewToWorld` for the stroke, freekickRev 4; the bots never see it); Apex's horizon at row 185 with the camera
  raised; Curl Champ's `CURL_VIEW_V4` (390 × 640, `CURL_TURN_ROW_TOP` derived from it); Cue Ball's and Crazy Golf's balls
  1.5 px over their hitboxes (the bounds rule's room), stripes with a white band and spots with a white spot; Crazy Golf's
  fixed per-hole camera in a 390 × 720 view (`minigolfCamera`); Ringer's GOLD CUP 150 label and larger cup numbers.
- **Cards & Board and Strategy polish** (3–4 Nov 2026, `docs/cards-strategy-polish-nov-2026.md`, Joe's audit; shots
  `screenshots/cards-strategy-nov-2026/`, `bun scripts/shots/cards-strategy-shots.ts`, court sheet
  `bun scripts/shots/court-cards-sheet.ts`). HUDs are pill chips (`src/lib/arcade/hudPill.renderer.ts`: `drawHudPill`,
  `drawHudPillRow`; the card games' felt keeps `drawChip`). Display only, no stamps: court cards are one shared set of
  double-ended portraits (`drawCourtPortrait` in cards.renderer.ts; four tiles re-exported); Free Cell's free cells and
  home piles share one outlined top row over larger 48 × 76 cards; Five Hands' discards one row, "No hand", "TAP"
  column targets; Mahjong's world 356 wide and blocked tiles dimmed; Minefield's world 380 wide; Summit "Run 0 (best
  2)"; Thirteen's rules line and "13 / TAP TWO" gone ("One pass" in How to play); Ball Tracker's turnable tubes raised
  gold and a pill strip above the arena (`btDrawHud`, `ABOVE_PX` 36); Gemstone (matchupRev 12) "Score" on 0–200
  (`matchupStdScore`), labelled panel, `SIX_ZOOM` 1.055 with taps through `matchupCellAtShown`; Coral Pop pills.
  **Tilt `tiltRev 12`** (`TILT_REV_BIG`): tiltRev 11 with bigger marbles (41 % of a cell, 45 % in maze 4), keys and cups,
  walnut and brass, "Over par" only past par (`tiltOverParT`), dealt from `tiltDealV12.server.ts` (347 of 389 bank
  seeds at 200; `bun scripts/tilt-deal.ts [--check [--full]]`), tilt-rev12-check. **Rainbow Bridge `inkRev 14`**
  (`INK_REV_BIG`): inkRev 13 with coin radius 10, clovers 12, birds 10 px (`ballR` / `cloverR` on each level,
  `withSizes`), dealt from `inkBigDeal.server.ts` (100 seeds at 200; `bun scripts/ink-big-deal.ts [--check]`),
  `pinInkPreBig(true)` deals 13, Drop again only mid-drop, ink-v14-check. Self-replay `tilt/big`, `ink/big` appended.
  Both intro demos stay stopped until recorded on the new stamps.
- **Action arcade polish** (3 Nov 2026, Joe's audit; `docs/arcade-standard/slice.md` "sliceRev 12", `flip.md` "flipRev
  12", `bastion.md` "The view", `swing.md` "The jungle canopy"). *One Action HUD*: Slice, Roofbound, Grappler, Moon Climb,
  Iron Wall and High Rise draw their readouts as the same dark pill chips, label and value, at most two rows, the main
  count top left, at most one "·" a chip (`src/lib/arcade/actionHud.renderer.ts`, `drawActionHud`; the pixel arcade font
  is Retro's). *Grappler* (display only, swingRev 17): a prehistoric jungle canopy (`swingJungle.renderer.ts`): vine grab
  points with a glow (swinging vines for the sliding hooks), tree platforms, trunk-and-rock squeezes, a river for the
  lava, the canopy's deep shade for the dark runs, a pterodactyl for the dragon, a layered backdrop, the hero filling its
  10 px radius on a thicker vine; help, intro still and tile reworded; sounds `swing.vineCreak` / `splash` /
  `pterodactyl` / `pteroCatch` on library files and a silent `swing.jungle` bed (`docs/sound-cues/action-polish-nov-2026.md`
  lists the slots wanting recordings). *Slice* `sliceRev 12` (`SLICE_REV_FOOD`): bread, watermelon, orange, apple and a
  golden apple drawn on bigger hit circles (30/26/23/25/18 px), a bright red 24 px chilli; the core from 480 ‰ of the
  food, the combo from 40 to 110 foods; the deal re-draws a seed with fewer than 5 chillies (`sliceFoodSeedOk`), so every
  dealt seed reaches 200; slice-food-check. *Roofbound* `flipRev 12` (`FLIP_REV_DEAL`): flipRev 11's game exactly, dealt only
  on the 256 courses whose witness scores 200 (`flipDeal.server.ts`, `bun scripts/flip-deal.ts [--check]`; `DEAL_REVS` maps
  12 to 11's play); flip-deal-check; display on flipRev 11/12: the cave drawn 5/4 as tall (collision is along x), taller
  spikes, a warm light round the runner (its body already fills the 24 × 28 box). *Iron Wall* (display and input mapping
  only, every tank revision): less sky (the horizon 60 px higher, `bastionView.ts`: the field drawn at depth scale s^P, far
  tanks 1.27×), the stage sending the view's exact inverse; no standing hint line; iron-wall-view-check. *Moon Climb*: the
  hero bolder inside its 26 × 52 box (stick 4.6, head 8, a brighter backing). *High Rise*: a larger NEXT panel (the block
  1.6×). Shots `bun scripts/shots/action-polish-shots.ts --url=<origin> [--tag=before|after] [--sizes=…]`
  (`screenshots/action-polish-nov-2026/`). The Slice intro demo needs recording on sliceRev 12 (a flipRev 11 demo plays on 12).
- **Card games' share fix** (7 Nov 2026, Code audit 5 issues 6 and 22; `docs/arcade-standard/pyramid.md`,
  `tripeaks.md`, `freecell.md`, each a new top section): about half of each speed part moved onto the cards, so a run
  that misses the clear keeps most of what it earned: Thirteen `pyramidRev 2` (cards 140, cleared 15, speed 25,
  pyramid pairs 20), Summit `tripeaksRev 3` (cards 105, peak tops 30, longest run 10, clear 10, stock par 20, speed 25),
  Free Cell `freecellRev 5` (cards 105 full at all 40 home, par 50, speed 45); the poorest clear never below the best
  non-clear. Speed and par lines on the new stamps use `stdSpeedInt` (integer floor(max × (v − z) ÷ (f − z)));
  `stdSpeed` is unchanged for older stamps. `pinCardsPreShare(true)` (arcade.server.ts) deals the older stamps.
  cards-nov7-check (~3 s; legacy `scripts/fixtures/cards-nov7-legacy.json`, `scripts/cards-nov7-legacy-record.ts`;
  every bank line and witness at 200 through the server replay); self-replay `freecell/v5`, `tripeaks/v3`, `pyramid/v2`.
- **Scoring audit fixes, arcade** (Nov 2026; `docs/audit-nov-2026/scoring.md` issues 2, 5, 7 and 8; each game's page in
  `docs/arcade-standard/` has a new section): five score-only stamps, each the previous stamp's play exactly (states add a
  flag outside the checksum; `AUDIT_REVS` in `scripts/scoring-targets-revs.ts` maps each to its play). Spacewalk `crossRev 12`,
  Wavefront `wavRev 13`, Fission `burstRev 11`: the life that ends the run is not charged, and mistakes together never take
  more than half the core (`stdLivesCharged`, `stdCappedPenalty` in `arcadeStandard.ts`). Fission also charges wasted beams
  (a beam or BURST shot reaching the ceiling without a hit; `whiffs`) beyond one for each atom popped (at least 20 free),
  2 each, so firing non-stop from one spot no longer scores like aiming. High Rise `skylineRev 10`: perfect drops counted up
  to 61 (`SKYLINE_STD_SPEC_V10`), never a share, so another floor never lowers the score. Slice `sliceRev 13`: food and combo
  on straight lines from 0 (`SLICE_V13_BAND_CURVE`). scoring-audit-arcade-check (~10 s) replays 176 runs recorded on main
  (`scripts/fixtures/scoring-audit-arcade-legacy.json.gz`, `bun scripts/scoring-audit-arcade-legacy-record.ts <main
  checkout>`), proves the same play and never a lower score on the new stamps, the rules, fire-spam below an average
  player, and breakdowns that add up. Intro demos recorded on the old stamps still play (the same play).
- **Captain Joulz drawn larger in Grappler and Roofbound** (8 Nov 2026; display only, no stamps; hit boxes, sims,
  timings, seeds and scoring unchanged): `HeroPose.growW` / `growH` / `growFeet` (`heroGrow`, `drawGrown` in
  `hero.renderer.ts`) spread the game's joints before retargeting, so the art grows undistorted. Grappler
  (`GRAPPLER_HERO_GROW` 1.2 across × 1.12 tall, from the soles, cave and jungle figures): jungle ±8.25 px across (was ±7)
  in its 10 px circle, 15.25 up (was 12.25), 12.75 down (unchanged, so feet on ledges and over the river sit as before).
  Roofbound flipRev 2+ (`ROOFBOUND_HERO_GROW` 1.15 × 1.25, from the soles): ±13.75 across (was ±12) inside the 32 × 36 box's
  ±16 collision edge, 24.25 up (was 17), 17 down; its clip (flipArt `runnerFrame`) opens 7 px above and below
  (`ROOFBOUND_HERO_HEADROOM_PX`; collision is along x, the clip across is unchanged); flipRev 1 and the game icons are
  unchanged. Shots `bun scripts/shots/hero-size-shots.ts [--root=<main checkout> --tag=before]`
  (`screenshots/hero-size-nov-2026/`, 390×844, crops with the hit box outlined).
- **The Action overhaul, stage 1** (15 Nov 2026, phase 2 step 4; `docs/design/game-reviews/action.md`, gallery
  `docs/design/pages-review/action/GALLERY.md`, sounds for Joe `docs/sound-cues/action-elevenlabs.md`, which the cue sheet
  skips; slots nothing fires yet are in `docs/sound-cues/action-overhaul-stage2.md`; screens `scripts/screens/action.ts`).
  Every game is edge to edge (its fill continues its own scenery beside and below the fixed world, repainted by
  `sceneKey` only when the setting's step changes) and its setting evolves through the round (display only, from the sim,
  the same for everyone). Three new stamps for grace (no run ends on the first slip at Normal):
  - *Roofbound* `flipRev 13` (`FLIP_REV_GRACE`): a crash with no save respawns on the spot, every crash costs 10 s of clean
    time; clean time full at 55 s, perfect landings at 5 of 8 (`FLIP_V13`); deal `flipDealV13.server.ts`
    (`bun scripts/flip-deal.ts --rev=13`), `pinFlipPreGrace(true)` deals 12; basalt, lava rivers, heat rising (`flipCaveHeat`);
    no "Bonuses" reveal tile. "Sweet spot" challenge now five sweet spots. flip-overhaul-check.
  - *High Rise* `skylineRev 11`: 3 lives (`SKYLINE_V11_LIVES`, a miss costs one, 30 ticks of ignored taps after), a wide
    block after 5 trims in a row (`SKYLINE_V11_TRIM_RUN`); rev 10's parts; dusk to night by floors (`skylineNightStep`),
    concept A's city, a plaza, the LIVES chip. skyline-overhaul-check.
  - *Orbit* `orbitRev 15` (`ORBIT_REV_GRACE`): a crash or empty tank with no checkpoint respawns at the planet left after
    `ORBIT_GRACE_HOLD_TICKS` (180); the same 96-course bank re-proved; `pinOrbitPreGrace(true)` deals 14; shaded turning
    planets (`orbitPlanets.renderer.ts`), the sun's warmth up the course, two rows of big pills, SET CHECKPOINT held 450 ms
    (`CheckpointHoldButton`), the capture chain counting `orbitSlips`. Bands `bun scripts/orbit-grace-bands.ts`.
    orbit-overhaul-check.
  - Display only, no stamp: *Grappler* (the jungle deepening by `swingJungleDepth`, moving river, 12 px grab loops, a
    1.35× held vine, HUD 1.3×; one stretch count, 51 a course; swing-overhaul-check), *Moon Climb* (a moonrise by height,
    `moonNight`, slate walls, sharper blades, RIDES n/6 and SCROLLS n/3 in the HUD, a hits line on the reveal from the
    stored Hits stat; ricochet-overhaul-check), *Iron Wall* (clear, dusty desert, battle smoke by wave in
    `bastionLook.ts`, S/M/H badges and outlines on far tanks past `BT_FAR_MARK_Z`, a one-time reload-swipe tip, a navy and
    gold panel; bastion-overhaul-check). Intros are `ArtStill`s from each renderer on its live stamp. The materials pass
  (Joe, 15 Nov 2026: real light on materials, no glare over panels or numbers, never flat) is drawn in code and cached per
  size, except Orbit's planets (stage 2): nine surface maps baked in Blender by `scripts/orbit-planets-blender.py`
  (procedural materials, fixed seeds, `--check` rebuilds byte for byte; Blender as a Python module from a venv outside the
  project), 363 KB in `public/orbit/planets/` (`orbitPlanetMaps.data.ts`), projected and lit by `orbitPlanets.renderer.ts`
  inside each collision circle, icy worlds taking only a cold cast (`orbitIceCast`). **Re-run the Blender script after
  changing a material.** `pinSkylinePreLives(true)` deals skylineRev 10 (deal pin `skylinePreLives`).
- **The Action overhaul, stage 2** (15 Nov 2026; display, sound and reveal only except two stamps; each game's page in
  `docs/arcade-standard/` has a stage-2 section, gallery "Stage 2" subsections). Two bigger-hero stamps with re-proved
  deals: *Grappler* `swingRev 18` (`SWING_REV_BIG`, a 14 px body set only inside `withBody`, `SWING_BIG_DEAL` from
  `bun scripts/swing-slide-deal.ts --rev=18`, `pinSwingPreBig(true)` deals 17, hero `GRAPPLER_V18_SCALE` 1.4×) and *Moon
  Climb* `ricoRev 4` (`MOON_BIG_REV`, a 34 × 68 body, `ninjaBodyFor`, towers proved in the sim, `pinRicoPreBig(true)` deals
  3); art-check holds each new figure in its own entry (Joe's approval), the old stamps exactly as main. Every game's effects
  from Joe's list are drawn by its own renderer from the sim (flipFx.ts, swingEffects.renderer.ts, orbitEffects.renderer.ts,
  bastionLook.ts, skyline.renderer.ts, ricochetNinja.renderer.ts); the six Action games draw no edge glow
  (`ACTION_EDGELESS_GAMES` in success.renderer.ts, `arcadeFxEdgeless`; a spec's optional `moment` hook draws the
  replacement); High Rise, Iron Wall, Roofbound and Grappler hold their submit briefly for the end card. The arcade reveal
  draws a game's `PuzzleDefinition.RunPicture` (`GameRunPicture`) in place of the stat tiles: each Action game's run replayed
  from the stored log through the real sim (`replaySwingRun` / `replayOrbitRun` take a no-op `observe`) and drawn as one
  picture with big numbers.
- **The Action overhaul, stage 3: Orbit's bigger planets** (15 Nov 2026; `docs/arcade-standard/orbit.md` "orbitRev 16"):
  `orbitRev 16` (`ORBIT_REV_BIG`, `initBigFrom`, the state's `big` outside the checksum) is orbitRev 15's play exactly on
  the same fuel bank; each body (`r`, collided with by nothing: a catch is the orbit ring) is 140 % where its own path
  leaves the rocket 13 px (`orbitBigPlanets`, `orbitPathClearance`), never smaller, the sun 140 %. All 96 witnesses
  re-proved at 200 (`bun scripts/orbit-fuel-bank.ts --rev=16`); orbitRev 12–15 replay exactly
  (`scripts/fixtures/orbit-big-legacy.json`, recorded on 329286de by `scripts/orbit-big-record.ts`). `pinOrbitPreBig(true)`
  deals 15 (deal pin `orbitPreBig`); `SPHERE_MAX_PX` 224. A finished run on orbitRev 12+ holds its submit
  `ORBIT_SUN_HOLD_MS` (1.5 s) for the sun moment (`orbitEndHoldMs`). Orbit's own Reveal on orbitRev 12+ is the run
  picture. Intro demos for the six Action games: `scripts/fixtures/action-demos.json` (`action-demos-record.ts`, proved by
  action-demos-check, saved by `bun scripts/action-demos-save.ts [--dry]` from `DEMOS_URL` / `INTRO_DEMO_KEY` against a dev
  server, never from a session), stop rules `ACTION_DEMO_REVS` in introDemo.functions.ts.
- **The Action overhaul, stage 3: levels** (15–16 Nov 2026; each game's `docs/arcade-standard/<game>.md` "Levels", with
  its levers, measured tables and Expert seeds for Joe; the levels framework `docs/design/difficulty/README.md`). All six
  Action games offer Easy, Normal, Hard and Expert (`GAME_LEVELS`), max 120 s and grace at every level, 200 proved at
  every level. Normal is today's game for five of them (the deal stamps `level` only off Normal; the sims read it into a
  state field folded into the checksum only when present). **Iron Wall** is Joe's approved exception (too-hard games:
  today's becomes Expert): rooms, rated and the Daily deal `bastionRev 4` Normal; Easy / Normal / Hard are rev 4
  (`BT4_LEVELS`: slower waves, wider green zone, longer and bigger weak spots, 5 / 4 / 3 base hits, fewer heavies, slower
  and bigger drones), Expert deals `bastionRev 3` stamped `level: "expert"`; `pinBastionPreLevels(true)` deals rev 3;
  bastion-levels-check. **Roofbound** (`FLIP_LEVEL_RULES`: speed, moving spikes from none / 8 s / 5 s, sweet spots,
  perfect landings full at 5 / 7 / 9, 5 / 20 / 25 s a crash; per-level proved deals `flipLevelDeals.server.ts`,
  `bun scripts/flip-level-deal.ts`; the course is built during the intro, `prepareFlipCourse`) and **High Rise**
  (`SKYLINE_LEVEL_RULES`: slide, 5 / 3 / 2 px, wind from 30 / 15 / 10, 3 lives at every level, Hard and Expert from 16 Nov 2026; oracle `scripts/skyline-oracle.ts`,
  Skyscraper possible): flip-levels-check, skyline-levels-check, bands `bun scripts/flip-skyline-levels-bands.ts`.
  **Grappler** (`SWING_LEVELS`, `withLevel`: reach, sliding vines, stall limit, pterodactyl, dark runs; per-level proved
  deals `swingLevelDeal.server.ts`, `bun scripts/swing-slide-deal.ts --rev=18 --level=…`) and **Moon Climb**
  (`MOON_LEVELS`: blades, shurikens, ice, lanterns, knock-down, full height 200 / 245 / 260 m; towers proved in the sim):
  swing-levels-check, ricochet-levels-check, bands `bun scripts/action-levels-bands.ts`. **Orbit** (`ORBIT_LEVEL_RULES`:
  tank 240 / 140 / 120, Easy's armed auto checkpoints, Expert respawn only; per-level proved banks
  `orbitFuelBank{Easy,Hard,Expert}.server.ts`, `bun scripts/orbit-fuel-bank.ts --level=…`): orbit-levels-check, bands
  `bun scripts/orbit-level-bands.ts`. Human limits in the tuning are each game's own bot constraint (documented per
  game), measured with main's `scripts/level-tune.ts` (checkpoints every 300 ticks), not #444's.
- **Orbit's slips on screen** (stage 12 N2, 3 Dec 2026; display only, every revision, no stamp;
  `docs/arcade-standard/orbit.md` "What a slip shows"): belts are drawn at the camera's x as well as its y (the expansion's
  view drew them without it since 22 Nov 2026, so the rocket crashed on a belt drawn elsewhere); grace's hold names the
  slip from `src/lib/arcade/orbitSlips.ts` (OUT OF FUEL, OUT OF REACH for orbitRev 17's lost flight, AT THE CROSSING for a
  tap at a figure-eight's crossing, else CRASHED), a lost flight's rocket drifts on and fades for half a second, and every
  figure-eight's crossing is marked faintly. orbitSlips observes the art game's step and never writes to a state.
  orbit-crash-check (~15 s); diagnosis tools `scripts/orbit-crash-causes.ts`, `scripts/orbit-crash-frames.ts`.
- **Cards & Board overhaul, stage 1** (15 Nov 2026, phase 2 step 4; `docs/design/pages-review/cards-board/GALLERY.md`;
  display, input mapping, sound and haptics only, no stamps): Free Cell, Summit, Five Hands and Thirteen draw real
  cards and Mahjong real tiles, Blender renders (`scripts/cards-board-art/`: `textures.ts` paints the faces,
  `render.py` renders them with the pip `bpy` module, `pack.py` writes `public/cards-board/*.webp`; **re-run all three
  after changing `cardFace.renderer.ts` or Mahjong's faces**), drawn by `src/lib/arcade/cards/realArt.renderer.ts`
  (`drawRealCard`, `drawRealFelt`, `drawRealTile`; the flat faces until the images load and in node). On the live stage
  cards slide and flip (`CardMotion` / `CardLayer`, held by each game's view; reveals and replays draw still; reduced
  motion places at once). Reset asks first (`confirmBoxes`, Mahjong's footer question); Free Cell's Undo and Reset are
  labelled buttons under the columns; Five Hands' POINTS is the score; a light `cardFeel()` touch on pick up, place and
  match (haptics-check counts it). The arcade reveal draws `CardsRevealPicture` for the five (final table, three key
  numbers, a run summary). The shared `drawCard` (Full House and the retired games) is unchanged.
  cards-board-overhaul-check (~1 s); skins-default-check pins the four redesigned card games to
  `scripts/fixtures/skins-default-frames-cards.json`; sound slots for Joe's recordings in
  `docs/sound-cues/cards-board-elevenlabs.md`. Stages 2 (effects, with the kit) and 3 (levels and hints) follow.
- **Cards & Board overhaul, stage 2** (15 Nov 2026; the effects, `docs/design/pages-review/cards-board/GALLERY.md`
  "Stage 2"; display and sound only, no stamps): each game's renderer starts its effects from what changed in the sim's
  state (`src/lib/arcade/cards/cardsFx.renderer.ts`: `FxTimeline` on the wall clock, held by the live stage's view, so
  reveals, replays and stills draw none; nothing starts under reduced motion). Mahjong's stage now holds a view
  (`mahjongNewView`, `mahjongArtGameFor(rev, view)`, one game object per revision and view); `mahjongBlockers` (mahjong.ts)
  names the tiles keeping a place blocked. 24 new sound slots (`overCue` in gameSounds.ts: a slot's own file once set,
  the sound that played there before until then; listed in `docs/sound-cues/cards-board-elevenlabs.md`); Free Cell's
  home chime climbs a major scale per rank (`fcHomeRate`). Clips: `bun scripts/shots/cards-board-fx-clips.ts` (the
  flawless lines through the real renderers on a virtual clock; `CardMotion.clock`). cards-board-overhaul-check section 9.
- **Cards & Board overhaul, stage 3** (16 Nov 2026; the levels, `docs/design/pages-review/cards-board/GALLERY.md`
  "Stage 3", each game's page in `docs/arcade-standard/` "Levels"): Easy, Hard and Expert for Free Cell, Mahjong, Summit,
  Five Hands and Thirteen in `GAME_LEVELS`; Normal is today's game exactly (a Normal deal carries no `level` and never
  reaches the level code). Each sim holds its rules (`FC_LEVEL_RULES`, `MAHJONG_LEVEL_RULES`, `TP_LEVEL_RULES`,
  `FH_LEVEL_RULES`, `PY_LEVEL_RULES`) and a level game (`<game>LevelGame`, `<game>GameAt(rev, level)`, read by the stage,
  the replay `replay<Game>Run(seed, raw, rev, level)`, grade.ts, the reveals and the replay steppers). Deals: Free Cell's
  level banks (`freecellDealsLevels.data.ts`, `bun scripts/freecell-level-bank.ts`), Summit's Easy subset (`TP_EASY_DEALS`)
  and Expert bank (`tripeaksExpert.data.ts`, `bun scripts/tripeaks-expert-bank.ts`), Mahjong's 56/88 layouts
  (`mahjongLayoutOf`: a board's layout is told by its length) and Thirteen's level deals (`pyBuildLevelDeal`), all built or
  proved. Hints: an input the sim counts (free on Easy, 5 points on Hard, one on Expert; none on Normal), the move shown
  display only (`fcHintMove`, `mahjongHintPair`, `tpHintMove`, `fhHintRow`, `pyHintMove`; the solvers moved into
  `src/lib/arcade/cards/`), Easy's glow by itself after 8 s idle. Five Hands' levels carry their own `timeLimitMs`
  (`puzzleRunMs` honours it). The intro and "?" help take the level (`PuzzleInstructions` / `PuzzleHelp` `level`, words in
  `src/lib/levels/cardLevelText.data.ts` from `bun scripts/cards-level-text.ts`; Normal lines that state today's numbers
  carry `normalOnly`); a level's intro shows the still, not Normal's demo. Sounds `cards.hint`, `cards.hintIdle`,
  `cards.deadEnd` (silent until set). Tuning: `bun scripts/cards-levels-tune.ts` (each part's average per level); the
  Summit and Thirteen bots model the missing glow as longer search (`NO_GLOW_SCAN`). Intro demos:
  `scripts/fixtures/cards-demos.json` (elite runs on each example deal, `bun scripts/cards-demos-record.ts`), saved by
  `scripts/cards-demos-save.ts` (DEMOS_URL, INTRO_DEMO_KEY), played only on today's stamps (`cardsDemoRules.ts`).
  cards-levels-check (~50 s) and cards-demos-check (~2 s). Second pass (16 Nov 2026, Joe): Summit's Hard and Expert deal
  from the no-wrap bank (Hard its easier deals, `TP_HARD_NOWRAP_DEALS`; Expert its 100 hardest by stock par), Five Hands'
  Hard and Expert stricter hand tables (`FH_TABLE_HARD` / `FH_TABLE_EXPERT`, a pair 10; the intro still takes the level,
  `IntroExample`'s `level` prop), Thirteen's Hard filter adds a three-removal look and Expert deals exactly three Kings
  with a four-removal filter. Measured two ways: the skill-band bots and a player held to human limits
  (`scripts/cards-human-limits.ts`, 0.25 s to react and 0.15 s to move, visible cards only; `cards-levels-tune.ts
  --bots=human`, best tenth reported); cards-levels-order-check (one game a part, `--part=k/5`, ~2–25 s each) fails unless
  every level is clearly below the one before.
- **The Strategy overhaul, stage 1: look and game changes** (phase 2 step 4, 15 Nov 2026;
  `docs/design/game-reviews/strategy.md`, concepts in PR #426; gallery `docs/design/pages-review/strategy/GALLERY.md`).
  **Coral Pop** `bubbleRev 12` (`BUB_REV_FAST`, `docs/arcade-standard/bubble.md`): an 86-bubble reef (9 rows) and the
  fast shot: the release's `c` (0–2, from the drag's length, `bubFastLevel`) runs the shot's flight `c + 1` times a tick,
  the same path only sooner; only bubbleRev 12's input range carries `c` (`bubbleInputRangesFor`); `pinBubblePreFast`.
  **Rainbow Bridge** `inkRev 15` (`INK_REV_HILLS`, `docs/arcade-standard/inkbridge.md`): the pot and hill placed level by
  level (`inkV15PotPlan`: lower, higher, further, closer), 14 px birds and no extra birds, from its own proved deal
  (`inkHillsDeal.server.ts`, `bun scripts/ink-big-deal.ts --rev=15 [--check]`); the sky turns to sunset over the ten
  levels (`inkSunset`, display); `pinInkPreHills`. Display only on every revision: Tilt's disc fills the width on
  tiltRev 12 (`tiltFixedZoom(R, big)`) on a darker shaded table whose edge colour the scene continues
  (`WALNUT_TABLE_EDGE`), champagne-gold walls; Gemstone's treasure is a bronze-banded chest with a fall trail and a
  "↓ n" chip (`drawTreasureTrail`); Ball Tracker's marbles drawn 27 px (`MARBLE_DRAW_R`) and bigger cup symbols; Coral
  Pop's candy-glass depth; a rendered cast-iron pot of gold. **No words over the boards**: `ArcadeFxSpec.textBand` /
  `textX` put every pop and banner in a strip off the board (`STRATEGY_TEXT_BAND`, `TILT_X_TEXT_Y`); Coral Pop's own
  BANK / COMBO / TREASURE beside the gun. Light success haptics (marble in Tilt's cup, a Gemstone cascade through
  `matchupCascadeFeel`, Coral Pop's reef cleared, a coin in the pot, a Ball Tracker marble home). Intro stills are real
  frames (`FrameStill`, `public/intro/<type>.webp` from `bun scripts/shots/strategy-stills.ts [--check]`, ~20–43 KB
  each; **re-run it after changing one of these games' look**). Sounds for Joe to record:
  `docs/sound-cues/strategy-elevenlabs.md`. strategy-overhaul-check (~1 min); screens `scripts/screens/strategy.ts`;
  shots `bun scripts/shots/strategy-shots.ts --url=<origin> [--reveal]`. Effects (PR #422) and difficulty levels come in
  stages 2 and 3.
- **The Strategy overhaul, stage 2: rendered materials, effects, reveals** (15 Nov 2026; display only, no stamps;
  gallery `docs/design/pages-review/strategy/GALLERY.md`). Cycles renders (`docs/design/cosmetics-redraws/blender/
  strategy_art.py`, bpy 5.3) in `public/strategy/` (25 WebPs, ~170 KB; hashes in `strategyArt.data.ts` from
  `bun scripts/strategy-art-data.ts [--check]`; **re-run it after re-rendering**): Gemstone's gems, Coral Pop's bubbles,
  Tilt's and Ball Tracker's marbles, Tilt's walnut disc and its lacquer reflection, Captain Joulz by Rainbow Bridge's pot
  (`inkbridge-captain-ready` / `-win`, cheering `INK_CAPTAIN_CHEER_TICKS` after a pot), and the reveal's coin and chest.
  `strategyImage(name)` (`src/lib/arcade/strategyArt.ts`) answers null until loaded and always in Bun, so the code art is
  drawn there and every pixel digest is unchanged; caches key on `strategyArtVersion()`; RoundIntro preloads a game's
  images. Effects (renderers, display only): Tilt's filled cup ringed in its colour, Coral Pop's shot trail, Rainbow
  Bridge's pot coin burst, Ball Tracker's red wrong cup and the cups' pulse before they move. Reveals:
  `StrategyRunSummary` under the score in ArcadeReveal (the stored reveal's axis and tiles; Tilt's times and Gemstone's
  goals from the player's own run replayed on the phone, loaded on demand), styles `polish-layout/strategy-reveal.css`.
  Tiles and intro stills redrawn with the renders (`tile-scenes` waits for them). strategy-overhaul-check sections 5c–5f.
  *Follow-up (Joe, 15 Nov 2026)*: gems re-cut (alternate light and dark facets, softbox glints), bubbles re-lit (a big
  window of light and a rim light), Tilt's walnut face painted calm (numpy, not Cycles), Ball Tracker's oak board and
  walnut grooves (tileable textures `bt-board` / `bt-walnut`, pattern fills in its board layer, keyed on the art
  version), Captain Joulz 70 px (`INK_CAPTAIN_H`, beside the pot, left of it near the right edge). Every agreed effect
  is drawn by its renderer in the #422 kit's variant (`src/lib/arcade/strategyFx.ts`: `strategyFx(kind)` →
  full / lite / reduced, `fxAmount`, `fxMemory` per canvas; pure helpers `tiltPitLip` in `tiltLip.ts` and
  `bubbleNearLine`, shared by renderers and sound observers): Tilt's rim dial, knock nudge, pit-lip wobble and maze
  spin-away; Gemstone's goal sparks and two-step ice crack; Coral Pop's stick squash, reef rumble and flashing warning
  line; Rainbow Bridge's coin wobble, birds flapping away and a miss falling away; Ball Tracker's carry arc, booster
  flash and combo beside the cups. Their 13 sound slots are in the manifest (`url: null`, silent until recorded; the
  ice crack falls back to today's crackle), on the cue sheet through `docs/sound-cues/strategy-elevenlabs.md`'s
  "Wired in stage 2" table. Ball Tracker says "Wrong cup" everywhere (a stored "Wrong tray" is shown the same).
  Effect clips: `bun scripts/shots/strategy-fx-clips.ts` (frames from the real renderer round each moment), joined by
  `python3 -I scripts/shots/strategy-gallery.py <shots dir> <fx dir>`.
- **The Strategy overhaul, stage 3: levels and intro demos** (16 Nov 2026; on #432's framework, `GAME_LEVELS` blocks
  mirroring each sim's own level table; rated play and the Daily stay Normal; Normal is each game's live stamp exactly).
  **Tilt** (`TILT_LEVELS`, `tiltDealLevels.server.ts`): Easy 3 smaller mazes, few pits, no ice; Hard and Expert tighter par
  and more pits and ice; tilt-levels-check. **Gemstone** `matchupRev 13` (`MATCHUP_REV_ICE2`): two-hit ice (2 whole, 1
  cracked, 0 broken; `iceCracked` / `iceBroken`) and `MATCHUP_V13_LEVELS` (Easy 5 colours, small goals, 5 ice, hint at
  3 s; Hard 14 ice, hint at 8 s; Expert 7 colours with a cyan heart, 18 ice, no hint); `pinMatchupPreIce2(true)` deals 12;
  gemstone-levels-check. **Coral Pop** (`BUB_LEVELS` on bubbleRev 12): colours 4 / 5 / 5 / 6 (an orange seahorse drawn
  in code), reef, shots between descents and the aim trail's reach; bubble-levels-check. **Rainbow Bridge**
  (`INK_LEVEL_SETS` on inkRev 15): ink, birds, live levels, par margin, swaying birds on Expert and the pot's width,
  each level from its own proved deal (`inkHillsDeal{Easy,Hard,Expert}.server.ts`); ink-levels-check. **Ball Tracker**
  (btRev 8): marbles, release, cup moves, gold and boosters per level from proved lists
  (`ballTrackDeal{Easy,Hard,Expert}.server.ts`); balltrack-levels-check. Each level reaches 200 through the server
  replay. Intro demos: `scripts/fixtures/strategy-demos.json` (the Elite bot on each game's intro example deal,
  `bun scripts/strategy-demos-record.ts [games…]`), strategy-demos-check (each run scores what the server's replay says,
  the deal is the example deal), `scripts/strategy-demos-save.ts` (`DEMOS_URL`, `INTRO_DEMO_KEY`, `DEMOS_GAMES`,
  `DEMOS_DRY` / `--dry`; refuses a deal that differs from the fixture; exits 0 / 1 / 2; never prints the key), and a
  version rule in `getIntroDemoFn`: a Strategy demo dealt at another level than Normal never plays. Frames:
  `bun scripts/shots/strategy-level-frames.ts`.
  Final pass (16 Nov 2026): Easy made easier (the average bot stars on about a third to a half of runs) on Coral Pop (3
  colours, core full at 50), Rainbow Bridge (a quarter of the birds, a 110 px pot, a clover on the easy line,
  `tricksFullAt` / `cloversFullAt`, speed full with 10 s left) and Ball Tracker (16 marbles every 3.2 s, the course's
  `combo` full at 10); Gemstone's cyan heart (`gem-heart`) and Coral Pop's orange bubble (`bubble-orange`) are rendered
  (`strategy_art.py gem7 bubble6`); each game's "?" help has a help-only "Levels:" line (strategy-overhaul-check).
  Tilt's Normal (elite ~144 under human limits) is noted for Joe's scoring review in docs/arcade-standard/tilt.md.
- **The Retro overhaul** (phase 2 step 4, 15 Nov 2026, `docs/design/retro-overhaul.md`; stage 1 of 3: look and game
  changes, then the effects kit, then levels): Tempo `beatRev 12` (a missed note scores 0, not −2; beatRev 11's play),
  Rally `rallyRev 13` (two blue-ball lives, a missed ball serving again after 1.5 s; spin shots 2 each up to 10, core
  130), Fission `burstRev 12` (wave clears run out at three times the quick time; burstRev 11's play) and `burstRev 13`
  (bigger atoms, `burstRadius`), Pinball `pinRev 7` (one J-O-U-L-Z set fills its part), Meteor `snakeRev 13` (the edges
  wrap, core full at 36) and `snakeRev 14` (rocks in three sizes, `snakeRockShape`), Breaker `brkRev 12` (a 9-row
  clearable wall), Wavefront `wavRev 14` (hold and lift for a charged shot). **No Retro text below 11 px**, labels and
  pops included (`retroText`, polishA1's pops and the success layer's Retro pops floor at `RETRO_HUD_MIN_PX`;
  retro-overhaul-check renders every game's run in Node, `scripts/retro-render-lib.ts`, and fails on a smaller draw).
  Looks: lit pixel materials (balls, paddles, enamel bricks with one icon a power, glass atoms and domes, lacquered
  blocks), Hover's pixel nebula, Tempo's lane buttons, Rally's two-tone dithered court, Meteor's glowing tail,
  Spacewalk's nebula, lit ships and bigger astronaut; intro stills are real frames (`ArtStill`, which may take an
  autopilot). In-world effects go through `retroFx.renderer.ts` (an event log per canvas, aged by sim ticks) and
  `retroMoments.ts` (near-misses read from positions, shared by the renderer and the sound observer). Checks written for
  the stamps before pin `preRetro` (`pinPreRetro`); `RETRO_REVS` in `scripts/scoring-targets-revs.ts` maps the score-only
  stamps to their play; `ARCADE_STANDARD` entries may carry `specFor(rev)` (Rally's rev-12 rounds keep their three part
  names). retro-overhaul-check proves it; `scripts/screens/retro.ts` draws the ten Retro game pages;
  `bun scripts/shots/retro-frames.ts` draws the gallery's frames; Joe's sound list is
  `docs/sound-cues/retro-elevenlabs.md`. **Stage 2** (15 Nov 2026; display, sound and the reveal only, no stamps): the
  text floor is on screen (`src/lib/arcade/retroScale.ts`: no Retro text under 11 px on a 390 × 844 phone, each world's
  floor in its own pixels, `withRetroTextFloor`; retro-overhaul-check measures it at that phone's scale); every Retro
  game's in-world effects go through `retroFx.renderer.ts` and `retroMoments.ts` (near-misses shared with the sound
  observers), 32 new sound slots silent or on their old stand-in until Joe's files (arcade.md / arcade-effects.md,
  retro-elevenlabs.md); the answer reveal shows `RetroRunSummary` (key numbers, the run's timeline, the final board for
  Breaker, Meteor and Blockzone), worked out by replaying the stored run on the phone after the first paint
  (`src/lib/replay/retroSummary.ts`; retro-summary-check); the demo rules accept the new stamps (`SAME_PLAY_DEMO_REVS`
  rally, beat, blockfall); the reveals are `retro: reveal, <game>` screens in theme-check and no-wrap-check (the room
  harness's `arcadeRun`), drawn for review by `bun scripts/shots/retro-reveal-shots.ts`.
- **The Retro overhaul, stage 3: levels, payoffs, demos** (16 Nov 2026, `docs/design/retro-overhaul.md` "Stage 3: the
  levels"): every Retro game has Easy, Hard and Expert as plain data in `src/lib/arcade/retroLevels.ts` (listed in
  `GAME_LEVELS`; Normal is the dealt stamp, no `lv`, so rated play and the Daily are unchanged), carried on the run's state
  (`lv`, set at init by `withRetroLevel` or the game's own `…For(level)`); **every place that builds a Retro game from a
  stored puzzle passes `puzzleLevel(puzzle)`** (stage, `replay…Run(seed, raw, rev, level)`, grade.ts, steppers.ts, the
  bots' `RETRO_LEVEL_GAMES` in games.ts). New Normal stamps: Hover `hoverRev 11` (starts shielded), Meteor `snakeRev 15`
  (the first crash forgiven), Spacewalk `crossRev 13` (lighter traffic), Wavefront `wavRev 15` (hit boxes 3 px larger,
  `WAV_V15_HIT_PAD`; dealt only from `WAV_DEAL`, seeds with a witness at 200 through the server replay at every level,
`bun scripts/wavefront-big-deal.ts [--check]`, wavefront-deal-check), Pinball `pinRev 8` (outlane saves counted; pinRev
7's play), each pinned off by `preRetro`. Round-end
  payoffs on the presentation clock (`retroEndAge`, `retroPayoffBanner`, the stage holds the submit `RETRO_PAYOFF_MS`).
  Fission's one-thumb option (`src/lib/arcade/fissionThumb.ts`, Settings → Game controls) and Tempo's D F J K keys are input
  mapping only. Intro demos: `scripts/retro-demos.json` (bot runs on each game's intro example deal and dealt stamp,
  `bun scripts/retro-demos-record.ts`), retro-demos-check, and `scripts/retro-demos-save.ts` (DEMOS_URL, INTRO_DEMO_KEY,
  DEMOS_GAMES, DEMOS_DRY; through saveIntroDemoFn from a page of a dev server; never run against the live database by a
  session). Measure levels with `bun scripts/level-tune.ts <game> --level=all`. Shots `bun scripts/shots/retro-stage3-frames.ts`.
- **Home Run and Top Bins overhaul** (phase 2 step 4, 15 Nov 2026; `docs/arcade-standard/homerun.md` "homerunRev 5",
  `freekick.md` "freekickRev 5", gallery `docs/design/pages-review/home-run-top-bins/`): **Home Run** `homerunRev 5`
  (`src/lib/arcade/homerunInnings.ts`, its state `inn` on HomerunState): one innings, 117 s, three outs; read the pitch
  (a fixed count outside the zone), swing or take, Contact or Power (kind 2), swipe to aim (kind 5), runners and runs;
  runs 100 + home runs 40 + perfect streak 40 + good eye 20. **Top Bins** `freekickRev 5`: wind (the target solved in
  still air, `fkCalm`), three strikes from the stroke's shape (`freekickStroke.ts`, the SHOT's `d`: curler, driven,
  dipping), the keeper's lean, a jumping wall on some kicks (`fkV5WallLift`); goals 120 + targets 40 + skill shots 30 +
  five in a row 10. Both have four levels (`HR_LEVEL_SETTINGS`, `FK_LEVEL_SETTINGS`; the stored `level` field, absent for
  Normal, the difficulty framework's form; `generateHomerun(level)` / `generateFreekick(level)`), each dealt from its own
  proved deal (`homerunDealV5.server.ts`, `freekickDealV5.server.ts`, `bun scripts/homerun-innings-deal.ts` /
  `freekick-layered-deal.ts [--check]`); bands `bun scripts/homerun-innings-bands.ts` / `freekick-layered-bands.ts`.
  Captain Joulz bats (the batter in his kit) and kicks (`sportsCaptain.renderer.ts`). Reveals: each draws its own run
  picture (the field with every batted ball, the goal frame with the ten kicks) through ArcadeReveal's `summaryVisual`
  (`hasArcadeSummary`, `src/lib/duel/arcadeSummary.ts`). Sound slots wait for `docs/sound-cues/home-run-top-bins-elevenlabs.md`.
  Effects (stage 2, on #422's kit): in-game moments stay in the renderers and sound observers (the kit's rule for canvas
  games); the DOM pieces use the kit: Contact / Power presses `tap`, the reveals' marks land in turn (`useLandInTurn` in
  `SportsRevealParts.tsx`, the kit's `drop`, silent) and their stats count up (`FxCountUp`, silent); sports-overhaul-fx-check. Intro demos: bot runs on each game's intro example deal (dealt stamp, Normal) in
  `scripts/fixtures/home-run-top-bins-demos.json` (`bun scripts/home-run-top-bins-demos-record.ts`), saved by the manual
  "Save intro demos" workflow after the final merge (`scripts/home-run-top-bins-demos-save.ts`: DEMOS_URL,
  INTRO_DEMO_KEY, DEMOS_GAMES, DEMOS_DRY / --dry; the intro example deal, so the Save demo function takes it; exits 0 /
  1 / 2); only rev-5 Normal demos play (`sportsDemoRules.ts`); home-run-top-bins-demos-check.
  Levels (16 Nov 2026, Joe: a clear step up, Normal comfortable, Expert humanly possible to score well on, measured on
  the elite bot under human limits, `HUMAN_LIMITS` in `scripts/arcade-skill-bands/human.ts`, `level-tune.ts
  --human-limits`): Top Bins deals **freekickRev 6** (`FK_V6_EASE`: Easy and Normal count the hoop 1.35× and the open
  side from 0.6 m; `FK_LEVEL_SETTINGS_V6` / `fkLevelSettings(rev, level)`: Hard and Expert a quicker keeper and more
  wind; `FK_V6_CORE_FULL`: Goals full at 1,200 / 1,250 units on Hard / Expert; its own proved deal
  `freekickDealV6.server.ts`, `freekick-layered-deal.ts --rev=6`; rev 5 untouched); Home Run's Hard and Expert retuned in
  place on rev 5 (never dealt outside the branch; faster pitches, `ballOff` balls nearer the edge; Easy and Normal
  unchanged). Expert proof `bun scripts/home-run-top-bins-expert-proof.ts`.
  Checks: homerun-innings-check, freekick-layered-check; frames `bun scripts/shots/homerun-innings-frames.ts`,
  `freekick-layered-frames.ts`. Rev 1–4 of both replay and score exactly as before.
- **Apex's levels** (stage 3, 16 Nov 2026, `docs/arcade-standard/racing.md` "Levels"; no stamp: Normal is racingRev 4
  byte for byte): Easy, Hard and Expert in `GAME_LEVELS.racing`, stamped on the deal as `racingLevel` (gravel keep, kerb,
  wall, Expert's tighter hairpins, a per-level par pace and spread, display aids) and carried in the sim's state (`lv`,
  in the checksum); the replay reads the stored copy (`replayRacingRun(seed, raw, rev, racingLevel)`). Each level deals
  from its own proved deal (`racingDealV4Easy/Hard/Expert.server.ts`, `bun scripts/racing-deal.ts --rev=4 --level=…`).
  Level lines for the intro and help: `src/lib/levels/levelNotes.ts`. racing-levels-check (~3 s);
  `bun scripts/racing-levels-bands.ts` measures the bots per level.
- **Curl Champ's levels** (stage 3, 16 Nov 2026, `docs/arcade-standard/curling.md` "Levels"; no stamp: Normal is curlRev 4
  byte for byte, a Normal deal carries no `level`): Easy 2 reds 60–130 cm with the whole aim path, Hard 4 reds 30–90 cm,
  Expert 5 reds 20–70 cm with no HOUSE zone or aim line, all 120 s; Easy's Stones part full at 60. Each level deals from
  its own proved bank (`curlingLevelBanks.server.ts`, witnesses `scripts/fixtures/curling-witness-levels.json`, 30 a
  level at 200 through the server replay). curling-levels-check (~10 s).
- **The Retro and Action ladders (D5)** (23–27 Nov 2026, `docs/polish-plan-final/prompts/d5-retro-action.md`; each game's
  `docs/arcade-standard/<game>.md` "Levels (D5, 23 Nov 2026)" has its table): Easy, Hard and Expert for the ten Retro and
  six Action games, one lever each (Iron Wall tanks a wave and a fourth lane from Hard; Tempo lanes 3 / 4–5 / 5 / 6;
  Blockzone gravity; Wavefront bolts a volley; Fission atoms; Hover gaps and shields; Spacewalk traffic; Meteor rocks;
  Rally paddle; Breaker rows, paddle and lives; Pinball flipper length; High Rise block width; Moon Climb blades and
  knock-down; Roofbound running speed; Orbit belts, tank and checkpoints; Grappler the pterodactyl from the first vine),
  each level's settings in the sim's table (frozen under its stamp) and mirrored in `retroLevels.ts` / `gameLevels.ts`.
  Normal plays as before on refitted scoring lines (Joe's rule of 23 Nov 2026; Tempo's Normal now deals only charts two
  thumbs can play); rated play and the Daily deal Normal. Stamps: `skylineRev` 12, `ricoRev` 5 (the 30 × 60 ninja),
  `burstRev` 14 (atoms 35 / 24 / 15 / 9), `wavRev` 16 (the wider formation), `orbitRev` 17 (the lost flight), `bastionRev`
  5, `beatRev` 13, `blockfallRev` 3 (levels only; Normal stays blockfallRev 2), `hoverRev` 12, `crossRev` 14 (levels only;
  Normal stays crossRev 13), `snakeRev` 16, `rallyRev` 14, `swingRev` 19, `brkRev` 13, `pinRev` 9 and `flipRev` 14 (levels
  only; Normal stays flipRev 13); each with its era pin at the end of `DEAL_PINS` (Spacewalk's levels need none)
  (`ricoPreMid`, `burstPreSmall`, `wavPreWide`, `skylinePreCount`, `orbitPreLost`, `swingPreLadder`, `bastionPreLadder`,
  `beatPreLanes`, `blockfallPreLevels`, `hoverPreFit`, `snakePreLadder`, `rallyPreLadder`, `breakerPreLadder`,
  `pinballPreLadder`, `flipPreLadder`). **Every level, Normal included, deals only seeds on which a player held to the
  human limits (`HUMAN_LIMITS`: 0.25 s to react, 0.15 s to move) scores 200 through the server replay**, so every deal is
  completable: per-level proved deal files (`src/lib/duel/*Deal*.server.ts`, `*LevelDeals.server.ts`, Orbit's
  `ORBIT_LADDER_BANKS`), each built by its script with `--check`; Moon Climb's towers are proved in the sim. Older stamps
  replay and score exactly as before (`scripts/fixtures/d5-levels-legacy.json.gz`, all sixteen games at every level,
  replayed by retro-levels-check, plus each game's own legacy fixture). Ladder figures (the average player and the
  realistic elite under the limits, 96 deals a level): `scripts/fixtures/d5-ladder-<game>.json.gz` by `bun
  scripts/d5-ladder-record.ts <game> --deals=96`, measured with `scripts/d5-ladder.ts` / `d5-ladder-lib.ts`. **Since 27
  Nov 2026 sessions don't decide difficulty** (Joe tunes the levels himself after playtests): the figures are reported,
  never targets; the ladder checks re-play a sample of them and prove the deals, nothing more. Lever pictures:
  `src/lib/levels/pictures/retro-action.tsx` (`LEVER_PICTURES`, one SVG per game drawn from its level's own settings,
  tokens only) for P2's level slot; each game's "?" help has a help-only "Levels:" line saying what Easy, Hard and
  Expert change (`instructions.ts`, written after P2's #471; High Rise's and Roofbound's read their sims' tables). Checks: `<game>-ladder-check` for all sixteen (shared helpers `scripts/ladder-check-lib.ts`)
  and retro-levels-check. Moon Climb's widest poses reach past its hit box on every revision (an art issue for A3).
- **Overcharge in the game header** (Joe, 4 Dec 2026; display only, no stamp): during the 8 s window "Double points · 6s"
  stands centred in the space the race strip leaves (the round line's slot, under the name), at the score's size
  (`--jz-size-heading`, Archivo 800, fitted down to the slot on one line) in gold (`--jz-gold-ink`) (`HeaderLine`,
  `.game-frame-line-oc`), no longer in the score's sub-line (the computer's panel keeps its sub-line; the score's line still glows). In a room's arcade round
  the race strip keeps its width but is hidden for the whole window, its dots held where they were (`useOverchargeHold` in
  `RaceStrip.tsx`, on the header and the panel alike); when it ends the strip comes back and the dots glide to their new places
  over `RACE_RETURN_MS` (600 ms), with reduced motion in place. Practice and the Daily (no strip): the text in the same centred place. The
  header stays 52 px. header-overcharge-check (~2 s, happy-dom); shots `bun scripts/shots/oc-header-shots.ts`
  (`screenshots/overcharge-header-dec-2026/`).
- **Overcharge, O1** (stage 12, 3 Dec 2026; each game's `docs/arcade-standard/<game>.md` top section): Meteor `snakeRev 17`,
  Blockzone `blockfallRev 4`, Hover `hoverRev 13`, Fission `burstRev 15` and Wavefront `wavRev 17` are the stamp before's
  game exactly at every level, on the same deals, with one seeded 8 s window a run (`ocWindow`, 25 %–65 % of the run) in
  which the core's units count twice under the core's own cap; built by the one wrapper `withOvercharge(game, units)` in
  `src/lib/arcade/overcharge.ts` (states add `oc` and `ocExtra`, folded into the checksum last). The gold edge, pill,
  sounds and haptics come from the shared feel layer, now for every game whose state has a window (`src/lib/fx/arcade.ts`).
  Pins `snakePreOvercharge`, `blockfallPreOvercharge`, `hoverPreOvercharge`, `burstPreOvercharge`, `wavPreOvercharge` deal
  the stamps before. No score-band tuning. overcharge-o1-check (~11 s).
- **Overcharge, O2** (stage 12, 4 Dec 2026; each game's `docs/arcade-standard/<game>.md` top section): Pinball `pinRev 10`,
  Rally `rallyRev 15`, Tempo `beatRev 14` and Spacewalk `crossRev 15` (crossRev 13's Normal, 14's levels) are the stamp
  before's game exactly at every level, on the same deals, with one seeded 8 s window a run in which the core's units count
  twice under the core's own cap (table points, gold-ball hits, judged notes' quarters, rows and crossings), on O1's
  `withOvercharge` (`src/lib/arcade/overcharge.ts`) and its feel layer for every game with a window. Pins
  `pinballPreOvercharge`, `rallyPreOvercharge`, `beatPreOvercharge`, `crossPreOvercharge` deal the stamps before. No
  score-band tuning. overcharge-o2-check.
- **Overcharge, O3** (stage 12, 4 Dec 2026; each game's `docs/arcade-standard/<game>.md` top section): Moon Climb
  `ricoRev 6`, Iron Wall `bastionRev 6`, Orbit `orbitRev 18`, Coral Pop `bubbleRev 13` and Ball Tracker `btRev 10` are the
  stamp before's game exactly at every level, on the same deals and courses, with one seeded 8 s window a run in which the
  core's units count twice under the core's own cap (metres, hit points, planets reached in sixteenths, bubbles popped or
  dropped, marbles home), on O1's `withOvercharge` (Orbit's window rides its start, `orbitStartForPuzzle`, from the
  puzzle's seed, and its shared step counts the extra). Pins `ricoPreOvercharge`, `bastionPreOvercharge`,
  `orbitPreOvercharge`, `bubblePreOvercharge`, `balltrackPreOvercharge` deal the stamps before. No score-band tuning.
  overcharge-o3-check.
- **Overcharge, O4** (stage 12, 4 Dec 2026; `docs/arcade-standard/mahjong.md`, `tripeaks.md`, `pyramid.md` top sections,
  `docs/stage12/overcharge-pull-bonk.md`): Mahjong `mahjongRev 4` (mahjongRev 2's play at Normal, 3's at a level), Summit
  `tripeaksRev 5`, Thirteen `pyramidRev 5`, Pull! `clayRev 12` and Bonk `whackRev 6` are the stamp before's game exactly at
  every level, with one seeded 8 s window a run in which the core's units count twice under its own cap (pairs, peak
  cards, pyramid cards, clay points, right hits). Games with Undo or Reset count the most units held (`ocHigh`,
  `withOverchargeHigh` in overcharge.ts), so a unit undone and taken again counts once. Pull! and Bonk are stamped inside
  D3's layer (`dealD3Speed`) and store the extra in `extra.depth.ocExtra` for the reveal's rows. Pins
  `mahjongPreOvercharge`, `tripeaksPreOvercharge`, `pyramidPreOvercharge`, `clayPreOvercharge`, `whackPreOvercharge`. No
  score-band tuning. overcharge-o4-check.
- **The 3D engine** (14 Dec 2026, Joe's agreement; display only, no stamps; `docs/three-engine.md`): one shared way to draw
  arcade games in 3D. Blender makes the models (`scripts/three-art/<game>.py` on `common.py`, bpy from PyPI in a venv
  outside the repo; `--check` rebuilds byte for byte) into `public/3d/<game>/<game>.glb` (KHR_mesh_quantization, WebP
  textures, no decoder) and `src/lib/three/games/<game>3d.data.ts` (URL with hash, bytes, each prop's bounds); three.js
  (`three` 0.187.0, the one approved bun.lock change) draws them through `src/lib/three/` (host, lighting presets,
  loader, camera rigs, `projection.ts`'s project / unproject both ways). The arcade stage's `view3d` prop
  (`useArenaThreeView`) lays the 3D canvas under its 2D one and keeps its sim loop, input log and pointer mapping
  unchanged; the 2D renderer draws instead under reduced motion, Battery saver, the low-end step-down, no WebGL, a
  lost context or a throw. Software GL (headless Chromium) draws the light tier (Lambert, 0.7 ratio). **Off by
  default**: `THREE_ENGINE_GAMES` (`src/config/threeConfig.ts`, empty), or on one device localStorage `duelz-3d:v1` =
  `tilt`, or for one visit the link flag `?3d=tilt` (development builds only; production only for
  `THREE_URL_FLAG_GAMES`, empty; Joe's phone test is `bash scripts/phone-test-3d.sh`, the laptop's dev server over
  Wi-Fi from WSL, steps in the doc). three.js loads only with a game's own 3D chunk (`THREE_VIEWS` in `gate.ts`, a dynamic import; RoundIntro
  preloads it): **never import `three` outside `src/lib/three/`**, and keep the light modules (gate, view, projection,
  rig, layouts, the stage hook) free of it (three-tilt-check). Pilot: Tilt on tiltRev 13 (`tilt3d.ts`, placement in the
  three-free `tilt3dLayout.ts`; walls and gates 2.6–3.4 world px by maze, `wallWidthFor`, for the bounds rule; Joe's
  look rounds of 14 Dec 2026: a 35° camera (Joe's pick), the board tipping up to 12°,
  taller walls and gates with real shadows, a raised brass rim, black pits with a lit brass lip, bright gold keys with a
  dark edge raised to face the camera, a lit walnut
  table with the board's shadow filling the bands, glass marbles, recessed cups, the 2D walnut image, antialiasing on
  the full tier). Checks: three-tilt-check (~10 s: projection, bounds ≤ 2 CSS px at 375 / 390 through the 35°
  camera at every tip, the marble, key and cup at least the 2D size, the .glb's bounds, 60 recorded
  runs observed with no state change and the server's scores) and three-tilt-browser-check (headless Chromium, ~4 min:
  the same run ends on the identical state 3D on and off, identical tap payloads, nothing loaded with the switch off,
  the four fallbacks); `arcade-perf.ts --3d` (`--3d-full` for the full tier) measures it. **Pictures are always of the
  full tier at a fixed sim tick**: `bun scripts/shots/three-tilt-shots.ts` (Playwright's virtual clock, one recorded
  input log, 2D beside 3D) → `screenshots/three-engine-dec-2026/`.

## Rummy Rush, the second half (18 Dec 2026)

- **Rummy Rush** (`rummy`, `rummyRev` 1, Cards & Board) registered: catalogue, arcade group, desktop mode, mood, motif,
  identity, moment name, game guide, tile and poster, levels (Easy 120 s / Normal 90 / Hard 75 / Expert 60 stock only),
  sounds on library recordings (seven `rummy.*` slots want Joe's files), the arcade standard's entry and roster line.
  Built to the signed gallery (`docs/mockups/rummyrush-gallery/` on the Cards & Board table): tagged meld spreads, the
  RUMMY! and buzzer finishes on the felt before RUN BANKED, and a reveal that draws the run from the stored turn log
  (`extra.turnLog`, display only). rummy-check proves every bank deal at every level reaches 200 through
  `generatePuzzle` and `gradeSubmission` (713). Page: `docs/arcade-standard/rummy.md`.
- Joe's fixes after the sign-off (18 Dec 2026; never dealt live, so no new stamp): every bank deal opens with a meld on
  the table (the bank rebuilt from 4200 candidates; 752 lines proved at 200), the buzzer's leftovers ringed as strongly as
  the gallery's, and the table fills the play space edge to edge (fillSlot, `rummyGeom(h)` growing the cards with the
  slot's height). Puzzle seeds above a level's deal count are mixed before picking a deal. Approved count lines:
  category-pool-check (29 arcade, 75 active), round-max-check (RAISED + `rummy`), practice-switch-check (Cards & Board
  + Rummy Rush); deal-identity fixture: Rummy Rush's 116 deals added, every other entry unchanged.
- **Night Shift registered** (18 Dec 2026; `docs/arcade-standard/nightshift.md` "The second half"): the first half's
  `shiftRev 1` game (PR 710) joins the Action group in rooms with the signed gallery's look (PR 723): a scrolling
  follow camera over floors six tiles across, the finishes in the world and a RUN BANKED card; four levels from
  `NS_LEVELS`; library sounds until recorded. No rule, deal or score changed.
- **Comebacks build 2: Home Run returns** (18 Dec 2026, Joe's signed-off gallery in draft #754, round 2;
  `docs/arcade-standard/homerun.md` top section): homerunRev 7, the grown ball (11 px, zone called at its edge), a shift
  per batter with lit gaps, the lens, timing ring, tunnels, arm slot and climbing centre fielder by level; five parts
  summing to 200 (Runs 100, Home runs 30, Gap hits 30, Good eye 20, Perfect contact 20), a proved 120-seed deal per
  level, the `homerunPreV7` pin for checks of the earlier stamps, older stamps replaying exactly. Out of
  `RETIRED_TYPES` and `RETIRED_ARCADE_GAMES`, back in Sports; a 390 × 656 view (`ARCADE_PLAY_VIEWS`); the stored rev-5
  intro demo stops. Checks: homerun-v7-check (new); homerun-check, homerun-innings-check, d6-sports-levels-check and
  home-run-top-bins-demos-check pinned.
- **Comebacks build 2: Top Bins returns** (18 Dec 2026, Joe's signed-off gallery in draft #754, round 2;
  `docs/arcade-standard/freekick.md` top section): freekickRev 8, ten free kicks drawn from the ball or played off a
  short pass, five parts summing to 200 (Goals 100, Top bins 40, Under the wall 20, Pass and strike 25, Five in a row
  15), a proved 60-seed deal per level, the `freekickPreV8` pin for checks of the earlier stamps, older stamps replaying
  exactly (comebacks2-legacy-check). Out of `RETIRED_TYPES` and `RETIRED_ARCADE_GAMES`, back in Sports; a 390 × 682 world
  (`ARCADE_PLAY_VIEWS`); the stored rev-6 intro demo stops. Checks: freekick-v8-check (new); the rev 1–7 checks pinned.
- **Comebacks build 2, round 2: Top Bins and Home Run in 3D** (18 Dec 2026, Joe's review of #767): both get the signed
  gallery's 3D view on `src/lib/three`, with the 2D renderer as the fallback and as the overlay (HUD, chips, finish).
  - Top Bins (`freekick3d.ts`, laid out by `freekick3dLayout.ts`): the gallery's stadium, modelled wall, keeper (with a
    dive once a kick settles) and runner, a lit gold hoop that sparkles on top bins, and the ball at the sim's size plus
    1.8 px. The camera is the sim's own.
  - Home Run (`homerun3d.ts`, laid out by `homerun3dLayout.ts`): the night park with light towers and the Joulz Park
    board, the navy #7 batter, a camera following the hit and fireworks on a home-run win.
  - Both stages fill the slot (`portraitFill`). Home Run's 2D view now draws at the slot's height with the top of the
    park cut.
  - Rules and stamps are unchanged. The capture driver's Top Bins solve is now a real 200 (it scored 135, and the
    reveal's map now keeps each goal inside the mouth).
  - Checks: three-sports-check (new: the bounds rule and observe-only for both views); three-tilt-check's view list.

## Landing Lights (Attention, new, 18 Dec 2026)

**Landing Lights** (`landing`) is a new Attention game on the arcade play screen, built to the signed round-3 mockup in
#752 (`docs/mockups/new-games-dec-2026/games/landing.md`). Born on **`landingRev` 1**, on the arcade scoring standard
(Landings 120, Survive 50, Clean 30; `docs/arcade-standard/landing.md`). Sim `src/lib/arcade/landing.ts` (60 ticks, 1/256 px
integers, the line's end 42 px above the thumb, low-fuel planes from Normal), deal and planner
`src/lib/arcade/landingDeal.ts` (server only, every dealt schedule proved to 200), round `src/lib/duel/landing.ts`,
stage, reveal and intro `src/puzzles/landing.tsx`, art `src/lib/arcade/landing.renderer.ts`. Checks: landing-check,
landing-200-check, its arcade-standard-check entry and the `landing/v1` self-replay entry. Sheets
`bun scripts/shots/landing-sheets.ts --mock=<#752 checkout>` (`screenshots/new-games-build-dec-2026/landing/`).

## The Divide (Joulz, 19 Dec 2026)

- **The Divide** (`divide`, **`divideRev` 1**, born on the arcade standard: Land 100, Beacons 40, Clean 25, Chain 20,
  Speed 15) is built to the signed round-4 mockup (gallery #752, `games/divide.md`; Joe signed round 4 on 19 Dec 2026).
  You steer a spark off your land and claim what the wire encloses; sparks cut the wire. 3 lives, 60 s, the back-to-back
  chain (5 % floor, ×2 / ×3, 6 s), three beacons and four levels.
- **The deal.** 120 proved seeds a level (`divideDeal.server.ts`).
- **Its own checks.** divide-check, plus four self-replay entries at the end of the list.
- **The look.** The 2D renderer by default. The 3D view (`src/lib/three/games/divide3d.ts`) sits behind the per-game
  switch, off by default.
- **Group and theme.** Action, effects world `"space"` and the borrowed `music_bastion` until Joe sets the Joulz group.
- Rules, bots and the Hard chain-farming findings are in `docs/arcade-standard/divide.md`.

## One Match and Tight Fit (new, 27 Dec 2026)

Two games Joe chose from the idea rounds (PR 1003, PR 986), both on the arcade engine and born on the arcade standard.
One Match (`onematch`, Logic, `oneMatchRev` 1): five boards, one match each, one bomb that clears each board. Tight Fit (`tightfit`,
Pattern, `tightFitRev` 1): turn a crystal to the hole in each wall. Rules, parts and levels: `docs/arcade-standard/onematch.md` and
`tightfit.md`. Both draw canvas 2D over Blender pictures (`scripts/new-games-art.ts`). Names not searched yet.

Before either was ever dealt live, on Joe's word and still on revision 1: both are Practice only (`docs/roster-moves-dec26.md`,
section 7). One Match's Expert deals only boards where a slow fuse decides the answer, from a proved bank
(`src/lib/duel/onematchBank.server.ts`). Tight Fit gained pairs of walls with one par, one waiting swipe while a turn plays, and the
parts Walls 120, No wasted turns 60, Speed 20. Each game has a setting of its own: One Match dark wood and ember, Tight Fit a jade
crystal cave. The cave's arches, walls and standing crystal are painted once into fixed bitmaps: drawn from live canvases they
cost 28.7 ms a frame on the desktop layout, and 16.9 ms now.

## From the Rules section

**Pinball** (`pinball`, working title, 13 Oct 2026) is a Retro arcade game, **dealt in rooms since 14 Oct 2026**
like any active arcade game (its `PINBALL_IN_ROOMS` switch, always on, was removed on 7 Nov 2026). Its rules are
`pinRev 1`; `scripts/pinball-check.ts` (~11 s) replays stored rev-1 runs, long runs and fast shots (no tunnelling).

**Junction** (`junction`) is retired to practice since Tuning C (12 Oct 2026): rooms deal the 21
active arcade games (`ACTIVE_ARCADE_GAMES` in `arcadeFxGames.renderer.ts`); Junction keeps its world,
effects and band curve for practice and stored rounds.

## From the Rules section: old rule 2's score-bands sentence, replaced in CLAUDE.md on 17 Dec 2026

Arcade scoring follows the Oct 2026 score bands (`docs/arcade-score-bands-oct-2026.md`): change a curve only with a new band revision, re-measure with `scripts/arcade-skill-bands.ts`, and keep `arcade-score-bands-check` green.

## Downhill (Sports, Dec 2026): `downhillRev` 1

**Downhill** (`downhill`) is a Sports arcade game: a seeded slalom of 24 gates and 10 gold flags down a mountain piste,
steered by a lean (slide, keys or tilt), with a pole push on the beat (swipe down as the rings meet) and a tuck (hold
still) for speed. Its stamp is `downhillRev` 1, dealt from the second half's PR (Dec 2026); the first half's rules were
never dealt, so the push, the tuck, the 0.05 m poles and the solid gate panels are part of rev 1. It scores on the
arcade standard (Gates 130, Gold flags 30, Speed 40 = 200; `docs/arcade-standard/downhill.md`), at Easy, Normal, Hard
and Expert; every dealt seed (120 a level, `src/lib/duel/downhillDeal.server.ts`) is proved to reach exactly 200
through `replayDownhillRun` (downhill-check at full depth). The play view is a 3D chase camera on the shared engine
(`src/lib/three/games/downhill3d*.ts`, three-downhill-check) with the 2D chase view as the fallback.

## Slipstream (Sports, Dec 2026): `slipstreamRev` 1

**Slipstream** (`slipstream`) is a Sports arcade game: three laps of a banked 250 m velodrome against five scripted
rivals, riding in their slipstreams to save energy. Its first half (13 Dec 2026) was the sim, the deal and the 2D chase
view, unregistered; the second half (18 Dec 2026) added the gestures of Joe's signed gallery (#725 round 3): Sprint A
(hold the lower half), the swoop (swipe up in a bend to climb the banking, down at its exit for a burst) and the cover
(a sideways swipe to an attacking rival's side inside his window puts you on his wheel), every control a gesture logged
on its tick (kind 10 ride, kind 11 swipes). Its stamp is `slipstreamRev` 1, first dealt from the second half's PR; the
first half's rules were never dealt, so the swoop, the cover and the new level figures are part of rev 1. It scores on
the arcade standard (Rivals beaten 100, Slipstream 40, Slingshots 30, Speed 30 = 200; `docs/arcade-standard/slipstream.md`)
at Easy, Normal, Hard and Expert; every dealt seed (`src/lib/duel/slipstreamDeal.server.ts`) is proved to reach exactly
200 through `replaySlipstreamRun` (slipstream-check at full depth). The play view is a 3D chase camera on the shared
engine (`src/lib/three/games/slipstream3d*.ts`, three-slipstream-check) with the 2D chase view as the fallback.

## The Retro redesign: Rally rallyRev 16 and Tempo beatRev 15 (18 Dec 2026)

From Joe's gallery #711 (signed 14 Dec 2026) and the scoring agreed on 13 Dec 2026. **Rally `rallyRev 16`**: placement
scoring (a far corner 3, a pink pad 2, anywhere else 1, a gold target 5 more but never on the first return; Points 150 +
Best streak 50), the ball radius 12, 100 proved seeds a level with witnesses at 200 (`rallyRedesignDeals.server.ts`), the
3D neon table on the shared engine (`rally3d.ts`, camera `rallyCourt.ts`) with the 2D court as the fallback; pin
`rallyPreRedesign`. **Tempo `beatRev 15`**: the Perfect streak worth 25 and Accuracy 120 (beatRev 14's play tick for
tick), the 3D note highway (`beat3d.ts`, camera `beatHighway.ts`) with the 2D highway as the fallback; pin
`beatPreRedesign`. Legacy fixtures recorded on main: `scripts/fixtures/rally-redesign-legacy.json.gz`,
`scripts/fixtures/beat-redesign-legacy.json.gz`. Details: `docs/arcade-standard/rally.md` "rallyRev 16",
`docs/arcade-standard/beat.md` "beatRev 15"; checks rally-tempo-redesign-check and three-rally-check. 3D is built and
off by default (`THREE_ENGINE_GAMES` stays empty). Every difference from the signed mockup and every decision taken:
`docs/design/rally-tempo-redesign.md`; the thirteen check files that pin today's stamps were changed with Joe's
approval (review of #761, 18 Dec 2026): `docs/design/rally-tempo-redesign-check-proposals.md` (and `.patch`).
`scripts/fixtures/replay-runs.json` gained one rallyRev 16 run (the Normal deal witness) and one beatRev 15 run (the
perfect bot, Normal), both 200, appended. The same review took the `GOLD n/6` chip off Rally's HUD (only POINTS and
STREAK, what scores), gave Rally's 3D view lit corner zones and glowing gold targets (display only), and the Rally
reveal three key numbers (Corners and pads, Gold targets, Best streak).

## Puck Rush (18 Dec 2026, `puckRev` 1)

**Puck Rush** (`puckrush`, Sports) is a new arcade game built to the signed round-3 mockup (#752,
`docs/mockups/new-games-dec-2026/games/puckrush.md`): air hockey against a keeper bot that reads the puck's current line.
Born on the arcade standard as `puckRev` 1 (`docs/arcade-standard/puckrush.md`: Goals 120, Beat the read 40, Speed 25,
Accuracy 15; four levels with targets 8 / 10 / 10 / 12). Spin comes in three fixed steps each way (`PR_SPIN_STEPS`); the stop
rule: the keeper reads the line, never the finger, so no bank or curl always scores (puckrush-check measures it). The
sim is 2D and integer; the 3D view (`puckrush3d.ts`, `public/3d/puckrush/puckrush.glb` from
`scripts/three-art/puckrush.py`) only observes it and stays behind the per-game switch (three-puckrush-check: the bounds
rule at 375 and 390 through the camera, observe-only, loading). Every dealt deal reaches 200 through the server replay at
every level (the oracle, 80 seeds a level). Adding it raised the live star total from 222 to 225 (Diamond follows it;
`supabase/migrations/20261218090000_puckrush_star_total.sql` seeds the mirror the server also syncs on start).

## Vertigo (18 Dec 2026, `vertigoRev` 1)

**Vertigo** (`vertigo`, Action) is a new arcade game built to the signed round-3 mockup (#752,
`docs/mockups/new-games-dec-2026/games/vertigo.md`): the Dart flies itself down a floating course (decks, glass bridges,
weak tiles, sliding platforms, edge boost strips, gaps) to a gold gate; the player steers in the bottom strip, taps to
hop and swipes up to boost. Born on the arcade standard as `vertigoRev` 1 (`docs/arcade-standard/vertigo.md`: Course 120,
Gems 40, Pace 40; four levels whose speeds follow the design page, ×1.0 / 1.1 / 1.2 / 1.4, not the mockup's LV table).
Every course is drawn again until the deal's own proved run reaches the gate with every gem under the plain pace, so
every dealt deal reaches 200 through the server replay at every level; the stop rule: a lazy centre-line run never does
(vertigo-check). The sim is 2D and integer (distance and across); the layout and chase camera (`vertigoView.ts`) and the
3D view (`vertigo3d.ts`, `public/3d/vertigo/vertigo.glb` from `scripts/three-art/vertigo.py`) only observe it, and 3D
stays behind the per-game switch (three-vertigo-check: the bounds rule through the camera; the Dart's bank is capped at
`VG_BANK_MAX` 0.2 and its heading follows the course's own (`vgHeading`) so its tips stay within 2 px). The reveal is
option B: the course unrolled into three columns with the player's line, hops, boosts and gems (`VertigoSummary`).
Adding it raises the live star total by 3 (`supabase/migrations/20261218100000_vertigo_star_total.sql`, written against
main's 222, so 225; with Puck Rush also merged the total is 228 and one of the two migrations needs its numbers moved on).

## The Action and Strategy redesign build (18 Dec 2026, branch `claude/vibrant-darwin-05lisz`)

From the signed Action gallery (#712) and Strategy gallery (#714). Stamps dealt: **`orbitRev` 19** (`ORBIT_REV_CHASE`:
orbitRev 18 with no SET CHECKPOINT at any level; deal pin `orbitPreChase`; `docs/arcade-standard/orbit.md`).
Display only: Orbit's 3D chase view (`src/lib/three/games/orbit3d.ts`, three-orbit-check) and its gallery finishes.
Legacy fixture recorded on main before the stamp: `scripts/fixtures/orbit-chase-legacy.json.gz` (orbit-chase-check).
Tilt **`tiltRev` 14** (`TILT_REV_LEAN`): the pad leans the disc on two axes, every marble 45 % of a cell, the par
measured (stricter than 13's: `TILT_L_PAR_PCT`), deal `TILT_DEAL_LEAN` (`scripts/tilt-lean-deal.ts`), deal pin
`tiltPreLean`; `docs/arcade-standard/tilt.md` "tiltRev 14". Legacy fixture recorded on main before the stamp:
`scripts/fixtures/tilt-lean-legacy.json.gz` (tilt-lean-check). Display only: Iron Wall's first-person 3D view
(`src/lib/three/games/bastion3d.ts`) and the leaned 3D table (`tilt3d.ts`).

Joe's review of #762 (18 Dec 2026): Iron Wall **`bastionRev` 7** (`BASTION_REV_BIG`): bastionRev 6 with every tank's
size on `bastionSize256` (far tanks up to 1.57× larger, drawn and in collision; lane, depth and ground unchanged), the
same proved seeds (all 600 to 200 on rev 7), deal pin `bastionPreBig`; `docs/arcade-standard/bastion.md` "bastionRev 7".
Legacy fixture recorded on main before the stamp: `scripts/fixtures/bastion-big-legacy.json.gz` (bastion-big-check).
Display only: Iron Wall's 3D play view in the gallery's sunset (iron3.sky and ranges, desert ground and haze), Orbit's
warm space (sun corona and warmth, lava worlds, only the next five planets shown), Tilt's warm wood (table 3.2×, disc
2.08× in linear light, tiltRev 14 only), the gallery's "Into the pit" pill, and RUN BANKED as the galleries' card
(`src/lib/arcade/runBankedCard.renderer.ts`: each part and the score, counted up by 55 % of its time and then held) in
all three; the card starts at 1.3 s of Orbit's hold, 1.0 s of Iron Wall's and 1.4 s of Tilt's, and counts up before the arena loop parks at 2 s (`runBankedSpan`, `PARK_AFTER_MS`). The 2D fallback's Tilt table
takes a 6.8× lift (its walnut starts darker than the 3D table). On a phone narrower than a world's aspect (375 × 667) the
3D canvas runs on to the play screen's sides (`ArcadeCanvasStage` `bleedThree`, never with a desktop layout or a turned
arena) and the host widens the frustum by the same amount (`src/lib/three/host.ts` `render`), so the world box draws
exactly as before; once the run is over two side strips copy the 2D layer's edge columns (the finish dim, a gallery backdrop), and Tilt's leaned disc grows into the bleed
to the gallery's width (`tiltFitZoom`'s `grow`). `src/lib/arcade/standard/bastion.ts` names bastionRev 7's spec.

Joe's review round 2 of #762 (19 Dec 2026; Tilt passed): Iron Wall's **`bastionRev` 7** size was redrawn before it was
ever dealt (`bastionSize256(s) = ⌊358·s·(512 − s) / 65536⌋`: 1.4× at the wall, 2.15× at the mockup's lead-tank depth,
2.3× from 600 units; round 1's `s + ⌊(256 − s)·s / 384⌋` was never dealt, so no stored round has it); the same proved
seeds all reach 200 on it, rev 6 and older replay exactly (bastion-big-check). Display only: bastionRev 7's brick wall to
the bottom with the gun mounted there and SHELLS / RELOAD as two pills, in play and in the finish (the finish brush's
`near` option), the scenery beyond the world box dimmed with the finish (`ThreeView.finishShade`); Orbit's chase camera
closer and steeper (planets larger, the course up the screen) and its rocket model 1.2× (sim radii unchanged). The
check-line changes the build needed (stamp renames, the deal pins `orbitPreChase`, `tiltPreLean`, `bastionPreBig`) were
applied with Joe's approval (`screenshots/action-build-dec-2026/CHECK-LINES.md`).

## Comebacks build 1 (18 Dec 2026)

- **Ringer** (`alleyRollRev` 3; `docs/arcade-standard/alleyroll.md`): back from retirement to its signed gallery
  (draft PR 754, round 2): the turning ring of six cups with the called cup (×2), two speed lanes, spin from the swipe's
  curve, banks to the 100 pockets; Hard reversals, Expert's second ring, pin and dead panel. A proved deal at every
  level (260 of 260 seeds reach 200 through the server's grade); revs 1 and 2 replay exactly (`comebacks-legacy-check`,
  recorded on main bf811eed before any change). Out of `RETIRED_TYPES`; the catalogue mirror reseeded
  (`20261218090000_comebacks_build_1.sql`). 3D view behind the switch.
- **Swish** (`binRev` 10; `docs/arcade-standard/bintoss.md`): back from retirement to its signed gallery as trick shots
  on the pier: ten set-ups of items to bank off (books, crate, pad, fan, glass ×2), Call to call a bank, moving items on
  Hard, the cart and combo calls on Expert. A proved deal at every level (Easy 260, Normal 258, Hard 260, Expert 260 of
  260 seeds reach 200 through the server's grade); binRev 1 to 9 replay exactly (`comebacks-legacy-check`). Out of
  `RETIRED_TYPES` (same migration). 3D view behind the switch.
- **Flightpath** (`bullRev` 10; `docs/arcade-standard/bullseye.md`): back from retirement to its signed gallery as
  archery on a lit timber deck: twelve arrows in four ends, pull down to draw, hold still to steady the breath, the wind
  on the flags, hoops to thread, a sliding boss from Normal's last end, Expert's gusts, bob and far end. The richer far
  trees (the design page's fix). A proved deal at every level (260 of 260 seeds reach 200 through the server's grade);
  bullRev 1 to 9 replay exactly (`comebacks-legacy-check`). Out of `RETIRED_TYPES` (same migration). 3D view behind the
  switch.
- **Swerve** (`swerveRev` 2; `docs/arcade-standard/swerve.md`): back from retirement to its signed gallery as a flight
  through a rock field in 3D: drag to steer, Fire to break teal rocks (big ones split), fly through their shards, dodge
  iron, near misses charge the Lance that clears a line; Easy's lock-on, Hard's turning clusters and iron canyons,
  Expert's drift and debris storm. Born on the standard (shards 100, near misses 40, Lance breaks 30, untouched 30). A
  proved deal at every level (260 of 260 seeds reach 200 through the server's grade); unstamped five-lane rounds replay
  exactly (`comebacks-legacy-check`). Out of `RETIRED_TYPES` (same migration); round maximum 150 → 200 on the new
  stamp. 3D view behind the switch.
- **Review of PR 765** (18 Dec 2026, before any of the four stamps was dealt): Ringer's marquee bulbs round the sign
  and arcade lamps down the lane (both views); Swish's glass is a real tilted shelf on one post (the sim's slab, so
  `binRev` 10's deal was proved again: Normal 258 of 260), the books drawn as a stack on a stool, the fan with its
  blades, cage and wind; Flightpath's hoop drawn on a dark ring with a halo whenever it stands, and the arrow in flight
  drawn large with its speed; Swerve's rocks with mottled skins and glowing veins, dark iron, engine glow and the ship
  breaking up on a loss (and the 3D rock's depth squash moved to world axes, so its outline is the sim's circle at any
  turn). The header's live score now shows for Swish, Flightpath and Swerve (`LIVE_SCORE_GAMES`). The four comeback stages hold
  the submit for `ACTION_HOLD` (`endHoldMs`, display only) so the in-world win or loss (gold or red edge and its words)
  plays out before the reveal; until then the reveal replaced the world within a frame. Swerve's break-up runs on a
  display clock past the breach (`svLossTicks`), since the sim stops stepping once the round is over. The sheets in
  `docs/mockups/comebacks-build-1/` were re-shot from real app runs (`scripts/shots/comebacks-frames.ts`).
- **swerveRev 3** (19 Dec 2026, Joe's review of PR 765 round 2; Ringer, Swish and Flightpath passed): the busy field.
  Smaller rocks (big 16, small 9, iron 13 to 17, walls 20) and 7 to 10 decoys a wave, at most one in four iron, so the
  view holds twenty to thirty rocks like the gallery's belt; rev 2's waves, rules and parts. Proved deal
  `swerveDealV3.server.ts` (260 of 260 at every level); rev 2 (never dealt) keeps its field, deal and replay.

## Gold Rush (Retro, Dec 2026): `goldrushRev` 1

**Gold Rush** (`goldrush`) is a Retro arcade game built to the signed round-3 mockup (#752): dig through three seeded
caves for gems under falling rocks and beetles, by a lamp that runs down, with Prop × 2 and TNT × 1 a depth, and climb
out with the pack. Its stamp is `goldrushRev` 1, the first it was dealt on. It scores on the arcade standard (Gems out
120, Escape 40, Lives 25, Depth 15 = 200; `docs/arcade-standard/goldrush.md`) at Easy, Normal, Hard and Expert; every
dealt seed (120 a level, `src/lib/duel/goldrushDeal.server.ts`) is proved to reach exactly 200 through
`replayGoldrushRun` (goldrush-check). Input: kind 10, `a` 0 … 8 (release, four directions, prop, TNT, exit, hatch).

Look pass after Joe's review of #771 (19 Dec 2026, display only, no sim change): the world is 390 × 610 (the arena box
of a 390 × 844 screen) so the live cave runs to the controls; warm lamp-lit soil and a wider lamp; scenery gold ore in
about one dirt cell in six (`goldrushOreSpot`, scores nothing; goldrush-check holds it in dealt dirt, inside its cell);
the gems drawn over the light with a halo; LOOSE, BOOM and OUT tags; the finishes as the mockup's slim pill. Narrower
boxes (375 × 667, home-screen apps) show the same world narrower with the cave's rock walls beside it.

## The Sports redesigns (gallery #715, Dec 2026)

- **Curl Champ** `curlRev 5` (18 Dec 2026, `docs/arcade-standard/curling.md` "curlRev 5", build notes
  `docs/sports-build-dec-2026/curling.md`): the red team throws seeded reds between your stones (its path shown for 1 s
  first), sweeping is taps on the ice (input kind 3; side brushing gone), parts Stones 150 + Takeouts 50 (Red ring and
  Holding shot cut); new banks `curlingBankV5.server.ts` and `curlingLevelBanksV5.server.ts`, every witness 200 through
  the server's replay at every level; curlRev 1–4 replay exactly (`scripts/fixtures/curling-v4-legacy.json`, recorded on
  main bf811eed). 3D view `src/lib/three/games/curling3d.ts` (off by default), 2D fallback with the same HUD.
- **Crazy Golf** `golfRev 5` (18 Dec 2026, `docs/arcade-standard/minigolf.md` "golfRev 5", build notes
  `docs/sports-build-dec-2026/minigolf.md`): par is the realistic elite's median score on each hole (never below the
  proven route, at most 6), landing surfaces for chips (absorb, spring, deflect; the spring's high hop is the shortcut
  over the low walls), the redundant obstacles cut (`V5_CUTS`), parts Holes 120 + Par 40 + Under par 20 + Speed 20 on
  `MG_V5_FIGURES`; new bank `minigolfHolesBankV5.server.ts` (358 holes), every dealt course 200 through the server's
  replay at every level; golfRev 1–4 replay exactly (`scripts/fixtures/minigolf-v4-legacy.json`, recorded on main
  bf811eed); era pin `minigolfPreSig`. 3D view `src/lib/three/games/minigolf3d.ts` (off by default, `?3d=minigolf`),
  2D fallback with the same signed HUD, map button and finishes.
- **Cue Ball** `poolRev 6` (18 Dec 2026, `docs/arcade-standard/pool.md` "poolRev 6", build notes
  `docs/sports-build-dec-2026/pool.md`): fouls cost less (Easy 3, Normal 5, Hard 8, Expert 10; was 5 / 10 / 10 / 15),
  position zones (the signature: the settled table names a zone for a straight-in shot on your next ball; a clean pot
  that leaves the cue ball resting in it counts, on the server's replay), Speed cut and its 20 given to Position: parts
  Your balls 140 + Black 10 + Pots in a row 30 + Position 20; bank `poolBankV6.server.ts` (all 60 poolRev 3 layouts,
  re-proved at a person's pace), every dealt deal 200 through the server's replay at every level and set; poolRev 1–5
  replay exactly (`scripts/fixtures/pool-v5-legacy.json`, recorded on main bf811eed); era pin `poolPreZones`. 3D view
  `src/lib/three/games/pool3d.ts` (table tilted 30°, balls drawn 15 % bigger within 2 px of the sim's; off by default,
  `?3d=pool`), 2D fallback `poolV6.renderer.ts` with the same HUD, aim line to a ghost ball, foul chip, slow-motion
  last-shot replay and loss dimming.
- **Cue Ball** `poolRev 7` (19 Dec 2026, Joe's round-2 review of #764: "the balls are bigger";
  `docs/arcade-standard/pool.md` "poolRev 7", build notes `docs/sports-build-dec-2026/pool.md` "poolRev 7"): poolRev 6
  with the gallery's ball, the sim's ball radius 2234 units (8.7266 px, was 2048 = 8 px; the mockup's 3.4 cm on its
  1.27 m cloth over the 326 px cloth); contacts, cushions and the cue ball's return use it, everything else is poolRev
  6's. Bank `poolBankV7.server.ts` (59 of poolRev 6's 60 layouts re-proved; 1668979796 has no clear opening at the
  bigger ball), every dealt deal 200 through the server's replay at every level and set; poolRev 1–6 replay exactly
  (`scripts/fixtures/pool-v6-legacy.json`, recorded at 056e7ab49); era pin `poolPreBigBall`; check `pool-v7-check`. The
  3D view draws each revision's ball 15 % bigger, within 2 px of it (three-pool-check on both revisions).

## Touchdown (Retro, Dec 2026): `touchdownRev` 1

**Touchdown** (`touchdown`) is a Retro arcade game built to the signed round-3 mockup (#752): land a small craft on a
run of pads (4 to 6 by level) in 75 s against gravity, a drifting wind and gusts, with THRUST along the nose, a
fixed-rate lean towards a springy slider and one tank a pad. Its stamp is `touchdownRev` 1, the first it was dealt on.
It scores on the arcade standard (Pads landed 120, Softness 30, Centre 30, Fuel 20 = 200;
`docs/arcade-standard/touchdown.md`) at Easy, Normal, Hard and Expert; every dealt seed (120 a level,
`src/lib/duel/touchdownDeal.server.ts`) is proved to reach exactly 200 through `replayTouchdownRun` (touchdown-check).
Input: kind 10, `a` the slider's step 0 … 8, `b` the thrust bit.

## The Reactor (19 Dec 2026)

- **The Reactor** (`reactor`, Action, **`reactorRev 1`**): a new arcade game built to round 4 option A of the
  new-games mockups (signed 19 Dec 2026). Three to six systems by level (Heat, Power, Pressure; + Turbine and grid demand
  on Normal; + Reserve tank and Refill on Hard; + Backup generator and its timed Start on Expert), hold keys on the
  conduits, timed alarm sequences, Overdrive ×2 in power's gold stripe, a meltdown at the top of heat. Parts Output 100
  + Systems 60 (equal shares) + Alarms 25 + No meltdown 15 = 200; every dealt deal is a witness-proved one. Page
  `docs/arcade-standard/reactor.md`; checks reactor-check, arcade-standard-check, arcade-self-replay-check
  (`reactor/<level>`, appended last); bots `scripts/reactor-bots.ts` (Expert below Hard at every skill). No star-total
  migration on its branch (the merge captain sets one).

## Outpost (19 Dec 2026, `outpostRev` 1)

**Outpost** (`outpost`, Strategy) is a new arcade game built to the signed round-4 mockup (#752,
`docs/mockups/new-games-dec-2026/games/outpost.md`, signed 19 Dec 2026): a tower defence on a lit violet-rock diorama.
Crystal towers (Bolt, Frost, Mortar) on sockets beside the road, each with a special fired by a tap on a full cooldown
ring (Chain, Freeze, Barrage) and two upgrade paths opened by a 0.3 s hold (Arc / Lance, Glacier / Shatter, Cluster /
Skyburst); waves shown three ahead in the strip, Send early for coins, four hearts. A new id: no retired tower-defence id
reused. Born on the arcade standard as `outpostRev` 1 (`docs/arcade-standard/outpost.md`: Waves held 110, Outpost intact
40, Coins 25, Sent early 25; four levels, Hard with a second portal and flyers, Expert with the fork and shielded orbs).
Each deal's waves are drawn again until one of the oracle's 80 build plans holds every wave with four hearts and every
wave from the second called early, so every dealt deal reaches 200 through the server replay at every level; the 200 runs
use all six upgrade paths at every level, and a run that never taps a special reaches 200 on Easy but not on the Hard
or Expert deals sampled (the design page's plan). Joe's review (19 Dec 2026) asked for the mockup's 0.8 m orb spacing (no overlap, no heap,
even under Frost; no passing), which slows a column to its slowest orb, so the paces and health rises were retuned in
place (outpostRev 1 never dealt): Normal pace 180 %, rise 30 %; Hard 180 %, 15 %; Expert 160 %, 20 %; Easy as it was.
The same review brought in the round-4 atmosphere (glowing lightning in the rock, boulders and crystal spires, the
inset rounded card with its violet / gold / red border) and the lavender tube road, in both views. The
sim is integer (1,024 units a metre); the camera and maps (`outpostScene.ts`, `outpostMap.data.ts` from the mockup's
layout), the models shared by both renderers (`outpostModel.ts`, generated in code, no .glb) and the 3D view
(`outpost3d.ts`, behind the per-game switch) only observe it (three-outpost-check: projection, bounds, 48 px tap circles,
observe only). No star-total migration here: the merge captain sets one total for the whole batch (75 live games, 225
stars on main's count).

**React "Maximum update depth exceeded" in 3D play (Home Run, Top Bins; 20 Dec 2026).** The arcade stage's effect that finds
the rotor's host (`setLiveScoreHost`, `ArcadeCanvasStage.tsx`) has no dependency list (the rotor can appear after the first
render) and called its setter on every render, even with the same element. When the fiber still carries a stale lane React
cannot skip that update early, so each commit's passive effects scheduled one; with 3D on the commits are steady enough
that 50 in a row reached React's dev warning (3 of 3 full-tier Home Run runs, and Top Bins sometimes). With 3D off the same
effect still scheduled 579 updates in a minute but a flush without one kept resetting the count. The effect now sets only
on a change (as the 3D fill-host effect above it already did): 358 → 4 passive updates from the stage in the same run, no
warning on Home Run or Top Bins. Display only: no sim, scoring, stamp or stored data touched.

## Cards & Board gameplay build (22 Dec 2026, from `docs/gameplay/`)

- **Rummy Rush `rummyRev` 2**: Combined cards 140 (20 each) and Turn par 60 (out only, 5 less a turn over); no speed or
  going-out part. Either pile and the groups shown at every level, no draw recommended, Easy alone opening with a triple.
  Its own 200 deals a level, par set by careful play that never sees the stock (`scripts/rummy-panel.ts`). Pin
  `rummyPrePar` deals rummyRev 1 for its older checks. Check: rummy-par-check. Page: `docs/arcade-standard/rummy.md`.
- **Five Hands `fiveHandsRev` 5**: the draft. One of two cards a turn into any empty square of a grid with five cards on its
  diagonal, the next pair shown, the discards kept; complete rows plus one column, capped at 200, no multiplier, one hands
  table at every level, 120/90/75/60 s. 200 proved decks a level (`scripts/fivehands-draft-decks.ts`), sorted by what
  careful play makes of them; every one reaches 200, so the standard's named exception now covers the older stamps only.
  Practice's reveal offers "Same deal again", graded and never counted (`practiceSameDeal.ts`). The archived intro demo
  (fiveHandsRev 4) no longer shows: the intro has its still until one is recorded. Pin `fivehandsPreDraft`. Check:
  fivehands-draft-check. Page: `docs/arcade-standard/fivehands.md`.
- **Free Cell `freecellRev` 8**: one set of costs at every level (a move, a group, an Undo and a Reset are one move each, no
  limits; moves home by themselves and refused taps free). Cards home 130, Efficiency 50 (full through par, 0 at 1.5 × par)
  and Speed 20, the last two for a finish only. Hints are drawn in Practice alone and are no longer an input; a press on a run
  previews the free cells it needs. Same deals as rev 7. Pin `freecellPreCosts`. Check: freecell-costs-check. Page:
  `docs/arcade-standard/freecell.md`.
- **Summit `tripeaksRev` 8**: one card a game can be parked and played back; covered cards and the next stock card can be read.
  Cards 140, Longest run 30, Stock par 30 (a clear only, 3 off a draw over); no speed, Overcharge, undo or hints. Each level has
  its own 200 deals, the par the proved fewest draws with a run of ten in the same line. Pin `tripeaksPrePark`. Check:
  summit-park-check. Page: `docs/arcade-standard/tripeaks.md`.
- **Mahjong Solitaire `mahjongRev` 6**: bridges hold down two or three tiles each until their keystone pair is taken; holding the
  second tile of a pair previews what it would free. Pairs 160, Speed 40; no Shuffle, no Overcharge, hints on Easy alone, Undo and
  Reset free. Each level has its own 200 deals. Pin `mahjongPreBridges`. Check: `mahjong-bridges-check`.

## The Joulz games' agreed gameplay (22 Dec 2026)

Built from the signed pages in `docs/gameplay/games/`, gameplay only (the look is redrawn later on its own branch). Each
game's older stamp replays and scores as before, proved on runs recorded before any change
(`scripts/fixtures/<type>-rev1-runs.json`, frozen; `scripts/joulz-rev1-lib.ts`). None of these games had Overcharge.

- **The Storm, `stormRev` 2** (`docs/arcade-standard/storm.md`): survival 140, gold cells 40, untouched 20; no points for a
  close call (still shown and heard). A round places on verified survival, then score, then a draw
  (`src/lib/duel/roundRank.ts`). The other players' sparks, an "N left" count, and Follow for a struck-down player.
- **Charge & Bank, `bankRev` 2** (`docs/arcade-standard/chargebank.md`): CHARGE pressed in time with a closing ring, every
  warning three lights with chevrons that say real or false from the first, the last surge always real and on the buzzer,
  one scoring measure (energy secured) against the deal's own target. The live packet gained `rk`, points at risk, for the TV.
- **Circuit Duel, `circuitRev` 2** (`docs/arcade-standard/circuit.md`): Overdrive earns nothing itself; Fresh wire 150, Best
  streak 30, Sparks retained 20. The run is circuitRev 1's, move for move.
- **The Divide, `divideRev` 2** (`docs/arcade-standard/divide.md`): a capture joins the chain only when it goes three cells
  clear of your land, corners included, and claims 34; a shallow one leaves the chain and its timer alone. The two rings of starting land became a
  thin rail and the open field grew from 480 to 680 cells.
- **The Reactor, `reactorRev` 2** (`docs/arcade-standard/reactor.md`): Peak Demand, three ten-second periods (15 s, 32 s and 50 s to
  the buzzer, each announced five seconds before). Output doubles only then, with power in the gold stripe and every system in
  range; the all-round stripe bonus is gone. Dealt from 120 seeds a level proved by a two-thumb player.

## The Strategy gameplay build (22 Dec 2026, branch `claude/arcade-strategy-gameplay`)

The agreed gameplay changes for "Arcade · Strategy" (`docs/gameplay/README.md`). Gameplay only: anything new is drawn
plainly, for the later look build. Each game deals proved seeds or courses built by its own `scripts/*-deal.ts` on
`scripts/strategy-deal-lib.ts`, and rounds its score once with `stdRoundOnce` (`src/lib/arcade/arcadeStandard.ts`).

- **Gemstone `matchupRev` 16** (Stage 1: planned refills; pin `matchupPreRefill`): a 7 × 8 board with the next gems shown
  above it, chests, two-hit ice, stones at Hard and Expert, specials only from the swap's own shape. Goals 65, treasure 65,
  gems 40, refills 30. Overcharge removed. `docs/arcade-standard/matchup.md`, gemstone-queue-check.
- **Coral Pop `bubbleRev` 16** (Stage 1: coral roots; pin `bubblePreRoots`): three sections that hang from coral roots, a
  cut root drops all it alone held, linked sections at Hard and Expert, the loaded and next bubbles swap, and rings show
  what a shot would clear. Bubbles 120, treasure 60, shots 20. Overcharge, special bubbles, bank-shot and combo points
  removed. `docs/arcade-standard/bubble.md`, coral-roots-check.
- **Rainbow Bridge `inkRev` 19** (Stage 1: flexible ink; pin `inkPreFlex`): one rule for the bounce (how far the coin lands
  from a held point of the ink), anchors, a dashed preview of the bend, 60 proved courses a level and their mirrors. Coins
  120, ink 50, speed 30. Bouncing clouds, clovers and trick shots removed. `docs/arcade-standard/inkbridge.md`,
  ink-flex-check.
- **Tilt `tiltRev` 15** (pressure plates; pin `tiltPrePlates`): at Hard and Expert one marble rests in a shallow dish to
  open a gate for the other, and the gate locks open once it is through; new Hard and Expert mazes with precision,
  coordination and cooperation layouts. Easy and Normal keep tiltRev 14's mazes. Mazes 170, par times 30; the clean run and
  speed points removed. `docs/arcade-standard/tilt.md`, tilt-plates-check.
- **Outpost `outpostRev` 2** (Stage 1: The Crossing; pin `outpostPreCrossing`): one map of two roads that meet, four socket
  sets a level, themed waves, six upgrade paths that always act (Arc jumps, Lance pierces, Glacier holds more for longer,
  Shatter doubles damage, Cluster three blasts, Skyburst hits flyers), and early waves that score only on a real overlap.
  Enemies 120, hearts kept 40, early waves 40; the coins part removed. Timing the specials still scores no better than firing
  at once. `docs/arcade-standard/outpost.md`, outpost-crossing-check.

## The gameplay record: Arcade · Retro (22 Dec 2026)

The rules Joe agreed in `docs/gameplay/` built one game at a time, gameplay only; the look comes later.

- **Gold Rush** `goldrushRev` 2: one cave under a surface depot, 90 s, only banked value scores (Banked 200); TNT with a
  3 s fuse, falling rocks and gems, damage and emergency recovery. A new sim (`goldrush2.ts`) beside revision 1's, which
  replays unchanged; era pin `goldrushPreDepot`. 480 dealt caves, 200 proved on each. `docs/arcade-standard/goldrush.md`.
  **`goldrushRev` 3** (23 Dec 2026, the deep dig, Joe's yes): caves 60, 80, 90 and 100 rows deep, about half the finds, worth 2,
  6, 15 and 30 and kept apart, four layers of ground that dig in 12, 18, 28 and 40 ticks; the depth shown as "43 of 80", as
  four kinds of earth and on a side gauge; the hero a spiral-drill digger. No fuel. The same sim on its own numbers; era pin
  `goldrushPreDeep`; 480 dealt caves, 200 proved on each. Played by flicks (Joe, 22 and 23 Dec 2026; mapping only,
  `goldrushSwipe.ts`), with the four-way pad as a choice in Settings; 200 proved on all 480 at a swipe's pace too.
- **Touchdown** `touchdownRev` 2: five pads on one tank at every level, no steadying, landings graded on centring, lean,
  sideways and fall speed, a crash returns to the approach (Landings 100, Precision 60, Efficiency 20, Speed 20). Gated in
  revision 1's sim, which replays unchanged; era pin `touchdownPreOneTank`. 480 dealt courses, 200 and a recovery proved
  on each. `docs/arcade-standard/touchdown.md`.
- **Blockzone** `blockfallRev` 6: connected groups fall together after a clear and can clear again, Hold is back, Hard and
  Expert start with blocks in the well, and one part pays the rows (3, 7, 12 or 18; a cascade row 4, the extras up to 15).
  No Overcharge, no points for pieces placed or a low stack. Gated in the same sim; era pin `blockfallPreCascade`. 480
  dealt seeds, 200 proved on each within the human limits. `docs/arcade-standard/blockfall.md`.
- **Breaker** `brkRev` 16: a settled paddle sends the ball back charged (through three standard bricks, or double on a
  tougher one), powers are caught and stored, a lost last ball costs a life and the store; bricks take 1 to 4 hits (Bricks
  180, Wall cleared 10, Speed 10). No Fireball, no Overcharge. Its own init and step at the end of `breaker.ts`; era pin
  `breakerPreCharge`; 480 dealt walls, 200 proved on each. `docs/arcade-standard/breaker.md`.
- **Hover** `hoverRev` 16: a flight race over a fixed course: lights and a flying start, barriers that ask for rising,
  falling or level flight, forks, currents, one stored boost, shields and stalls (Distance 150, Speed 50). No stars, no
  Overcharge, no contact that ends a run. Its own sim `hoverRace.ts`; era pin `hoverPreRace`; 480 dealt courses, 200 proved
  on each. `docs/arcade-standard/hover.md`.

## The gameplay build, Retro second half (22 Dec 2026)

Six Retro games rebuilt from `docs/gameplay/games/`, each on its next stamp, older stamps untouched. Each game's page in
`docs/arcade-standard/` has the rules, parts, Trial numbers and proof: Spacewalk `crossRev 18` (the cargo run; pin
`crossPreCargo`), Wavefront `wavRev 19` (linked leaders; `wavPreFleet`), Rally `rallyRev 17` (setups and finishes;
`rallyPreAttack`), Fission `burstRev 18` (splits and fusions; `burstPreFusion`), Tempo `beatRev 16` (tracks and choices;
`beatPreSong`), Pinball `pinRev 11` (the calls; `pinballPreCalls`). None has Overcharge. Trial numbers are in one
`…Tuning.ts` file a game. Intro demos recorded on older stamps are refused until re-recorded.
- **The agreed gameplay, Arcade · Sports** (22 Dec 2026, `docs/gameplay/README.md`, one page a game): each game on its next
  stamp, gameplay only (the look comes later). Shared tools: one era pin `sportsPreGameplay` (`dealEra.ts`) deals every
  Sports game on the stamp before; `scripts/sports-gameplay/<type>.ts` (each game's proof), `sports-gameplay-deal.ts` (proved
  deals), `sports-gameplay-check`, and `sports-gameplay-legacy-check` (604 runs recorded on main 73e2e2bc before the build).
  - Ringer `alleyRollRev` 4: the balls' values summed to 200, no dead panels, reversals and pulsing lanes from Normal
    (`docs/arcade-standard/alleyroll.md`).
  - Swish `binRev` 11: each basket pays once for its route (10 / 15 / 20 / 25), only calls proved possible are offered,
    Normal brings in moving items, the moving bucket and two-item calls one at a time (`docs/arcade-standard/bintoss.md`).
  - Flightpath `bullRev` 11: rings × 1.5 and 2 an X, no hoops or calm ends, overholding widens the sway, a recap after each
    set, wind, gusts and the moving boss brought in a set at a time on Normal (`docs/arcade-standard/bullseye.md`).
  - Curl Champ `curlRev` 6: two reds at the start and three thrown at every level, the clock stopped during red throws, the
    best six deliveries plus the final house (`docs/arcade-standard/curling.md`).
  - Downhill `downhillRev` 2: a race on the adjusted time, a second for a missed gate, splits and a personal best, linked
    gates from Normal, no gold flags (`docs/arcade-standard/downhill.md`).
  - Top Bins `freekickRev` 9: 16 a goal and 10 for each of the first four into either top corner, a keeper who reads every
    shot that reached the goal, wind, a late jumper and a closing defender from Normal (`docs/arcade-standard/freekick.md`).

**The agreed gameplay decisions: six Sports games (22 Dec 2026).** `docs/gameplay/games/<type>.md`, gameplay only (the
look follows on its own branch). Every older stamp replays and scores as before: sports-six-legacy-check regrades 208 runs
recorded on main before the first change. None of the six had the shared Overcharge.

- **Home Run homerunRev 8**: runs 150 (15 each) and hits or walks 50 (5 each) are the whole score; Normal brings in every
  pitch, the shifts, the low arm slot and the wall catch; the innings also ends once both parts are full; Practice can play
  a pitch again. Own proved deal (`homerunDealV8.server.ts`: Power alone and Contact alone both reach 200 on all 480
  seeds). Pin `homerunPreV8`.
- **Crazy Golf golfRev 6**: 24 a hole and 16 for its target (4 less a stroke over); no speed, shortcut or hazard points. The
  ground pulls the same at every level; Hard and Expert tighten the landing pads instead. A new proved hole bank, and a Normal
  course holds every surface, obstacle and shortcut. Pin `minigolfPreAgreed`.
- **Cue Ball poolRev 8**: your balls 140 (Easy five at 28), the black 30 and Position 30, 6 for each clean pot that leaves
  any clear next pot; no zones, pots in a row or speed. Fouls 5 / 10 / 10 / 15; tighter tables and a shorter aim line by
  level. A shot already played at the buzzer counts. Own proved banks, 60 a level (`poolBankV8.server.ts`). Pin
  `poolPreAgreed`.
- **Puck Rush puckRev 2**: goals 150, accuracy 30 (shots scored, weighted by progress), speed 20; nothing for beating the
  read. Each serve carries its own obstacles, so Normal teaches the pillar and the sliding bar apart before Hard and
  Expert combine them. A rebound is ringed from the tick it can be shot. A shot on its way at the buzzer counts. Pin
  `puckrushPreAgreed`.
- **Apex racingRev 6**: the race 150 (0 to 149 by course progress, 150 at the flag) and the finish time 50; no pace or clean
  sector points. One push-to-pass a race on the pit straight, two seconds, ended by braking; a shorter, narrower lane on each
  circuit (Park cut, Dockside lane, Mountain tunnel); Hard and Expert's walls moved out so the lane can be driven. The seeds
  are racingRev 5's. Pin `racingPreAgreed`.
- **Slipstream slipstreamRev 2**: the race 150 (0 to 149 by distance, 150 at the line) and the finish time 50, full for
  crossing before the fastest rival; nothing for rivals beaten, drafting or technique. Hard and Expert start with Normal's
  energy, which moved almost nothing (the pack refills the tank within 5 s); drafting still decides the race. The final sprint
  estimate is on the energy bar. Same seeds, proved again. Pin `slipstreamPreAgreed`.

## Arcade · Action, the agreed gameplay changes (22 Dec 2026)

Built from `docs/gameplay/games/<type>.md`, gameplay only (the look is a later batch). Before any sim changed, 180 runs of
the nine games on their live stamps were recorded on main 73e2e2bc (`scripts/fixtures/action-gameplay-legacy.json.gz`);
`action-gameplay-legacy-check` replays them, state by state and through the server, and is never re-recorded.

- **Swerve, swerveRev 4** (`docs/arcade-standard/swerve.md`): the Lance's own press, orange rocks that explode, an iron
  rock crossing in front of the Lance columns from Normal, the final storm from 45 s, targets of 150 shards, 30 near
  misses and 24 Lance breaks (were 60, 20 and 10). Deal pin `swervePreLance`.
- **Vertigo, vertigoRev 2** (`docs/arcade-standard/vertigo.md`): a race to the gate. The course splits and rejoins (a wide
  longer road; a short narrow one with crumbling tiles, or a high bridge only a boosted hop reaches), a fall costs two
  seconds and returns the Dart to the last checkpoint, gems only mark the line, and the score is 150 for the gate and 50
  for speed. Placing uses the replay's own finish tick (`raceTime.ts`, shared by the later races), and the room's strip goes
  on progress with no ghost (`courseProgress.ts`). Deal pin `vertigoPreRace`.
- **Night Shift, shiftRev 2** (`docs/arcade-standard/nightshift.md`): the bank heist. A gold bar on a pedestal in place of the
  battery; taking it unlocks the exit, moves the shutters and, 0.8 s later, turns on security lights that were shown
  beforehand. Sentries, cameras, automatic doors and conveyors join the patrols; being spotted also resets the floor's
  triggered security. The score's shape and the clocks are rev 1's (bars 30, escapes 60, speed 60, unseen 45, perfect
  heist 5). Every floor is proved to have an unseen way out from any moment its gold can be taken. Deal pin
  `shiftPreHeist`.
- **High Rise, skylineRev 15** (`docs/arcade-standard/skyline.md`): the planned pairs. A narrow floor with steel supports on one
  side is always followed by a wide one; landing it flush to the far edge lets the steel cover the bare roof, so the wide
  floor keeps the tower's width. Five points a floor, 200 at 40 floors, where the run ends. Streak points, gold blocks,
  rescue floors and Overcharge are gone. The practice challenges follow: "Gold top" becomes "Topping out" (all 40
  floors) and "Skyscraper" is all 40 on Expert. Deal pin `skylinePrePairs`.
- **Iron Wall, bastionRev 8** (`docs/arcade-standard/bastion.md`): stage 1, River Valley. Shells on the tracks stop a tank, on the
  turret silence it, on the hull destroy it; roads bend, climb, cross a bridge and part at a junction, and a column held up
  by a stopped tank finds another way after 4 s. The base has 100 health. Armour 150, base health 50 (only if the base
  stands). Drones, jams, weak spots and Overcharge are gone. Drawn in 2D for now; the other three battlefields are stage 2.
  Deal pin `bastionPreValley`.
- **Moon Climb, ricoRev 9** (`docs/arcade-standard/ricochet.md`): a race to a summit (150 to 210 m by level). A crouch
  builds while he slides and stops at full; quick leap or full crouch is the choice at every wall. Vines are climbed by
  holding, sky lanterns stay in place and kick either way, a hit costs height and a second, nobody is out. Climb 150,
  Speed 50. Scrolls, Flow, paid rides and Overcharge are gone. The practice challenges follow: "Scroll keeper" becomes
  "Moonlit summit", "Lantern lift" is three rides, "Moonwalker" the summit on Hard. Deal pin `ricoPreRace`.
- **Roofbound, flipRev 16** (`docs/arcade-standard/flip.md`): forty gates at one steady speed. The surface he jumps from sets
  the crossing (stone, quick crystal, long rough rock, crumbling rock that breaks); twelve gates have a harder gold landing
  beside a safe wall; a crash costs the gate and carries him on. Clean gates 160, Gold landings 40. Perfect landings, double
  flips and the paid streak are gone. The practice challenges follow: "Double or nothing" becomes "Through the needle" (no
  crash), "Sweet spot" becomes "Gold rush" (ten gold landings), "Flow rider" becomes "Cave runner" (two crashes at most on
  Hard). Deal pin `flipPreCave`.
- **Orbit, orbitRev 20** (`docs/arcade-standard/orbit.md`): a race to the sun over 40 planets. The charge builds while the
  rocket circles and is the launch: soon and slow, or late, fast and far enough to pass a planet. A catch near the middle
  turns and charges faster. Checkpoints are set by themselves every five planets; a crash or a missed flight goes back to
  the last one after a short hold. Course 150, Speed 50. Stardust, fuel, first-lap bonuses, the checkpoint button, paid
  slingshots and Overcharge are gone. The practice challenge "Stargazer" becomes two black holes on Hard. Deal pin
  `orbitPreRace`.
- **Grappler, swingRev 21** (`docs/arcade-standard/swing.md`): a race through one jungle, on fewer and unevenly spaced
  vines. Seven kinds of challenge, among them a safe low vine or a longer, faster flight past it. The speed carries through
  every catch; a fall or the pterodactyl goes back to the last vine held or the platform section's start. One steady camera,
  no jumps. Course 150, Speed 50. Speed gates, dark runs, stalling vines, pars and the paid streak are gone. The practice
  challenges follow: "Gatecrasher" becomes "Dry feet" (no fall), "Vine time" 24 vines in a row, "King of the swingers" the
  line on Expert. Deal pin `swingPreRace`.

## Meteor's bright tail and loops (22 Dec 2026)

- **Meteor** `snakeRev` 18, the last game of the gameplay record's Retro round: the last 30 squares of the tail are bright and
  may be crossed; a loop takes every star inside it, pays 1 more each and comes off the tail; the older tail, rocks and a
  used-up recovery end the run. Edges, wormholes, captures and empty crossings restart the bright part. Stars 140, Gold
  stars 40, Enclosed stars 20. No lanes, streaks, warp points or Overcharge. Its own sim `snakeLoops.ts`, trial numbers in
  `snakeLoopsTuning.ts`; era pin `snakePreLoops`; 480 dealt seeds, 200 proved on each. `docs/arcade-standard/snake.md`.

**Pinball's taller table (`pinRev 12`, 22 Dec 2026).** pinRev 11's rules, parts and physics on a 390 × 776 table that fills the
play box of a 390 × 844 phone, with more open table between the slingshots and the drops and the eight objectives lit on the
table itself (`docs/arcade-standard/pinball.md`; pin `pinballPreTall`; positions in `pinballTallTuning.ts`; proved by
`pinball12-check`). The intro demo needs a pinRev 12 recording.

**Vertigo: drag from anywhere and the ball (`vertigoRev 3`, 23 Dec 2026).** The bottom strip goes: a thumb anywhere on the play
area steers at the strip's old rate, a tap hops, and a quick flick up (26 px in 150 ms) boosts, by the same thumb without
lifting or by a second one (`src/lib/arcade/vertigoDrag.ts`, numbers `VG_DRAG`). The sim, input format and scoring are rev 2's;
tilt is untouched. Rooms deal only courses with 200 proved by drag and at tilt's pace (`vertigoDealV3.server.ts`: 258 / 259 /
253 / 219; pin `vertigoPreDrag`). On every stamp the hero is now a rolling, hopping ball (`vertigoBall.ts`, display only).
Checked by `vertigo-drag-check`.

**Pinball's plunger (`pinRev 13`, 23 Dec 2026).** Pull down and let go replaces the timed launch meter; how far it is pulled is the
power, the half of the table the thumb lands on names the ramp (its half glows and its lamp lights, no words), and nothing launches by
itself (`docs/arcade-standard/pinball.md`; pin `pinballPrePlunger`; Trial numbers in `pinballPlungerTuning.ts`; proved by
`pinball13-check`). The intro demo needs a pinRev 13 recording.

## Natural controls, four Sports games (23 Dec 2026)

Joe's rule for every arcade game: the control is the action your hand would naturally make, input is felt on the same tick,
things have weight, and you see the cause of everything. One era pin, `sportsPreControls`, deals the stamps before. Shared
tools: `scripts/sports-controls/<type>.ts` (each game's proof), `sports-controls-check`, `sports-gameplay-deal.ts <type>
--set=controls` (proved deals), `sports-2-controls-legacy-check` (224 runs recorded on the gameplay batch 3d55db2c before the
build), and `scripts/shots/sports-controls-clip.ts` (films a stage played by real touches).

- **Downhill `downhillRev` 3**: a mountain 1,700 m long and 700 m high whose slope sets the speed, 40 to 60 gates on a 30 m
  piste, a 120 s clock and 2 points a second over 25 s; a missed gate adds 2 s (at 1 s a shortcut sometimes paid); a small
  lean keeps the tuck, and tilt steers while a finger pushes or tucks (`docs/arcade-standard/downhill.md`).
- **Swish `binRev` 12**: tap the objects in the world to call them, flick the ball to throw it; no aim line or Call switch.
  The log keeps the flick itself, softened in the sim, and every throw was dealt again so each call offered can be flicked
  with a margin that narrows by level (`docs/arcade-standard/bintoss.md`).
- **Top Bins `freekickRev` 10**: flick through the ball; where it is struck lifts or bends it. Real flight, a wall that jumps and a
  keeper whose drawn body is what saves, a number 10 who runs up and strikes, and a low camera behind the ball
  (`docs/arcade-standard/freekick.md`).
- **Curl Champ `curlRev` 7**: one flowing delivery. The push up the ice sets the power and a hook the curl, the hero slides out and
  lets go at the hog line, and strokes across the ice brush. The same inputs give curlRev 6's results
  (`docs/arcade-standard/curling.md`).
- **Two final cameras** (view only, no stamp): Downhill's tips down so the snow line sits in the top quarter and the slope fills
  the middle; Curl Champ's is raised while aiming (the house over half the screen wide), then behind the thrower, then low
  behind the running stone (`docs/arcade-standard/downhill.md`, `docs/arcade-standard/curling.md`).

## The bigger Captain (24 Dec 2026)

- **Grappler, swingRev 22** (`docs/arcade-standard/swing.md`): the body is a 44 px box (28), and rocks, trunks and rings give way
  by exactly as much, so the same touches give the same race as swingRev 21. Deal pin `swingPreHero`.
- **Moon Climb, ricoRev 10** (`docs/arcade-standard/ricochet.md`): the body is 44 by 52 px (26 by 52), and shurikens stand further
  apart by as much. Deal pin `ricoPreHero`.
- Both only so that he can be drawn nearer his signed size (`docs/build-dec-2026/hero-size/`); no rule, score or target
  changed. `action-hero-check` proves both, and that the older stamps replay as recorded.

## Orbit's bigger craft and the Action 3D views (24 Dec 2026)

- **Orbit `orbitRev` 21**: the body 20 to 30 px, the craft drawn 24 to 34 px long; asteroids, moons, slingshot rings and belts give
  way by the same 5 px a side and nothing else changes (`docs/arcade-standard/orbit.md`; pin `orbitPreCraft`; proved by
  `orbit-craft-check`).
- **Iron Wall and Orbit in 3D** (view only, no stamp): the signed mockups' own models, cut down (`scripts/three-art/action_models.py`),
  under the 2D painter's own light layer (`bastionValley3d.ts`, `orbitSun3d.ts`). The painter lists each model's place and size
  and leaves it out, so both views draw everything where the sim has it.
- **Arcade playthrough audit** (24-25 Dec 2026, display only, no stamp): all 48 games played in the real app with the tools in `scripts/audit/playthrough/` (not checks); faults, pictures and what was left in `docs/audit-dec24/playthrough-arcade.md`.
- **The next gameplay batch, Arcade A** (26 Dec 2026, from the outside review in `docs/design/roster-review-dec26/`): six games whose safe
  way of playing had become the best one. **Roofbound flipRev 17** (the paired gates; deal pin `flipPrePairs`, flip-pairs-check): a gold
  landing turns the gate behind it, 3 a clean gate and 4 a gold landing (120 and 80), twenty of twenty-four pay.
- **Swerve swerveRev 5** (26 Dec 2026, Arcade A; deal pin `swervePreAuto`, swerve-auto-check): the gun fires by itself, so the Fire button is
  gone and the second thumb has only the Lance. A beam pays 1, 3, 6 or 10 by what it cuts at once, a touch empties the charge, the gun
  eats a column while you wait, and the parts are Shards 80, Near misses 50, Lance breaks 50, Untouched 20.
- **The Storm stormRev 3** (three storms; deal pin `stormPreThree`, storm-three-check): 30 s each with its own lead and hits, a shared
  return at 0:30 and 1:00, gold in the strikes' way; survived 90, gold 90, untouched 20, and places on the score, then survival.
- **The Reactor reactorRev 3** (the gold stripe as a bet; deal pin `reactorPreBet`, reactor3-check): the stripe at the top of power's
  range pays double all round and four times in Peak Demand, the line above it cuts the output for three seconds, each Peak strains
  one gauge, and Normal's turbine holds steady for the first eight seconds (`docs/arcade-standard/reactor.md`).
- **Spacewalk crossRev 19** (the timetable; deal pin `crossPreTimetable`, cross19-check): each bay opens twice, on a strip shown
  from the first second, and a safe bridge lies to it while it is open; 50 for deliveries, 85 for open bays (13 to 21, each worth more than the last),
  30 for decks, 15 damage-free, 20 speed; the round is 75 s (crossRev 18: 90 s, stored with it).
- **Breaker brkRev 17** (the last launch; deal pin `breakerPreLaunch`, breaker-launch-check): hits by a charged ball are a part of
  their own (Bricks 100, Charged hits 60, Wall cleared 20, Speed 20), so plain returns stop at 140, the charge takes a longer stand
  and does more, and with the last three bricks standing for five seconds a still catch holds the ball for an aimed shot.

## Arcade B: five games tightened (26 Dec 2026)

- **Curl Champ `curlRev` 8**: four stones on the player's own 70 s, about 80 s in all, with one red throw after your 2nd. Every
  stone counts up to 30 and the final house pays its same 80 (`docs/arcade-standard/curling.md`). Deal pin `arcadePreB`.
- **Mahjong Solitaire mahjongRev 7** (26 Dec 2026, "Game changes, Arcade B"; `docs/arcade-standard/mahjong.md`): 24 pairs round
  two bridges in 75 s at every level (mahjongRev 6: 56 to 88 tiles, 120 s), Pairs 144 + Speed 56. Three 48-tile stacks; either
  bridge can go first and one is quicker; a tap under a bridge shows its gold-capped pair and what is on it. Own proved deals
  (`mahjongTwoDeals.server.ts`); mahjong-two-check; the pin `arcadePreB` deals mahjongRev 6.
- **Downhill `downhillRev` 4** ("Game changes, Arcade B", `docs/arcade-standard/downhill.md`): 1,050 m and 75 s (1,700 m and 120 s),
  25 / 30 / 33 / 36 gates, course 100, clean gates 60, time 40. A gate missed or clipped loses its points under par too; a missed
  one still adds 2 s, because rooms place finishers by the adjusted time. Open stretches and linked runs come in a dealt order,
  and the hill opens on a pitch or a glide. One flag a gate along the top of the play shows each loss as it happens. Pin
  `arcadePreB`; `arcade-b-check` and `arcade-b-legacy-check`.
- **Home Run `homerunRev` 10**: one innings of 117 s or three outs became three innings of exactly 25 s, nine
  pitches in each on the same fixed ticks for the whole room, with the bases, the count and the outs starting again at each bell.
  The third out clears the bases and the batting goes on. Runs 110 (10 each), hits and walks 45 (3 each), outs left 45 (5 for each
  still in hand at a bell, in an innings with a swing in it). A ball chased and hit fair is a pop-up. The clock is stamped on the
  deal (`HOMERUN10_TIME_MS`, 83 s). `docs/arcade-standard/homerun.md` "homerunRev 10", `docs/gameplay/games/homerun.md`; proof
  `scripts/arcade-b/homerun.ts`; the pin `arcadePreB` deals `homerunRev 9`.
- **Rainbow Bridge `inkRev` 20** (six anchor puzzles in 75 s): a review of every game with an outside critic found ten drops over 120 s stretched the game past its best decision, where to
  hold the ink. inkRev 20 plays six levels in 75 s, each asking inkRev 19's flexible ink for something else (a free spring, a
  stiff ramp, half a spring, one line used twice, a way past an anchor, two lines); its ink, coin, preview and drawing are
  unchanged. Coins potted 120 (20 each), ink efficiency 48 (8 each), completion speed 32. Easy's pot is 88 px (110 before).
  80 deals a level with a stored run each (`scripts/ink-anchor-courses.ts`, ink-anchor-check); the dealt seed is 1 to 80.
  The live entry of arcade-standard-check is `scripts/ink-anchor-entry.ts`; inkRev 19's runs on as a historical one. The pin
  `arcadePreB` deals inkRev 19. Details: `docs/arcade-standard/inkbridge.md`, "inkRev 20".
- **Past Lives and Return to Sender** (27 Dec 2026; two new Action games from Joe's picks on PR 986, names and category
  proposed): `pastRev` 1 (every life you finish runs again as a ghost: Cells 150, Shields 20, Speed 30) and `senderRev` 1 (a
  gravity well that swings the ships' own missiles back: Ships 130, To sender 50, City 20). 120 deals a level each, every one
  proved at 200 through the server (`scripts/past-sender-deal.ts`; pastlives-check, sender-check). Their pictures are the signed
  mockups' own scenes in pieces (`docs/design/game-art/action/past-sender/`), and the light they share is
  `src/lib/arcade/actionLook.renderer.ts`. Details: `docs/arcade-standard/pastlives.md` and `sender.md`.
- **The same two, later that day, before either was ever dealt** (so both keep revision 1): both are practice only (Joe). Past
  Lives shows a hollow ring where the next life will start once two cells are left, and on Hard and Expert a ghost's next steps
  only as it is about to cross him; its deal leaves out any seed a lazy play takes to 190 (`scripts/pastlives-lazy.ts`). Return
  to Sender pays "to sender" only for a missile let go, keeps the well below the ships (y 340) and shows a short line on a held
  missile (`scripts/sender-lazy.ts` plays the dragging that used to score 190). New colours: a navy deck with cyan ghosts and
  warm cells, and an emerald and yellow nebula.

## One Bolt and Hit Me (27 Dec 2026)

Two new games from the December idea rounds, on their own stamps, in the 27 December batch as **Practice only** (`PRACTICE_ONLY_TYPES`;
`docs/roster-moves-dec26.md`).

- **One Bolt** (`onebolt`, **`boltRev` 1**, Action; pitch and mockup PR 1005): wire every robot in a hall with one bolt that never stops;
  letting go strikes straight, and only a strike breaks a glass dome. Robots 130, First bolt 40, Speed 30. Hard makes half of each
  dome steel, Expert turns it. The first hall has a robot on the launch line and a level's lesson on its long diagonal; a hall that
  clears itself after a straight launch is redrawn (Codex's review, PR 1015). `docs/arcade-standard/onebolt.md`.
- **Hit Me** (`hitme`, **`hitRev` 1**, Cards & Board; pitch and mockup PR 986): flick cards to four guns; 21 clears the lane, over 21
  jams it, two cards to 21 fire all four. Ships 90, Twenty-ones 90 (each ship a 21 takes), Unhurt 20. A shoe of two whole packs, so counting
  pays; when it is empty and no gun can fire, the ships left land at once. Hard adds shields,
  Expert ships that change lane. `docs/arcade-standard/hitme.md`.
- 120 proved seeds a level each (`scripts/dec27-deal.ts`), all 200 through the server replay. Checks: onebolt-check, hitme-check (both also play the lazy ways Codex found). The
  star total goes up by 6 (`20261228110000_new_games_star_total.sql`, one migration for all of that day's new games).
- Look (Joe, 27 Dec 2026: every new game its own setting): One Bolt steel grey and electric yellow, Hit Me green felt and gold.
- Art: Blender source in `docs/design/new-games-dec27/source/`, packed to `public/action/{onebolt,hitme}/`. Names wait for Joe's adviser.

## Stampede (27 Dec 2026)

- **Stampede `stampedeRev` 1** (Action, new): a squad runs at pairs of gates, each gate works only on the men who go through it,
  and three walls ask for their numbers. Gates 100, Walls 50, Clean passes 30, Men picked up 20. Changed from the pitch: falling
  short of a wall ends the run, one in five runs on over a wall, Hard and Expert put three gates side by side, the help on the
  counts on the gates show how many go each way, and the men waiting on the road score. After Codex's review (PR 1015): most rows have
  a gate with a limit, a gate pays on who is left past the trap after it, and nothing pays on a stretch nobody steered (one tap then
  nothing: 5 at most). Set in a sunlit canyon (Joe, 27 Dec 2026). **Practice only** for now (`PRACTICE_ONLY_TYPES`). `docs/arcade-standard/stampede.md`; check `stampede-check`.

## Fragile and Bring It Down (27 Dec 2026): `fragileRev` 1, `bringdownRev` 1

Two games Joe chose from the idea rounds (#986, #1005), 2D canvas, both in a 390 × 700 world. **Fragile** (`fragile`, Speed: a real-time run
in a puzzle category, as Landing Lights) and **Bring It Down** (`bringdown`, Strategy). Sims `src/lib/arcade/{fragile,bringdown}.ts`,
rounds `src/lib/duel/{fragile,bringdown}.ts`, proved deals `src/lib/duel/{fragile,bringdown}Deal.server.ts` (200 seeds a level,
`scripts/fragile-bringdown-deal.ts`), players `scripts/{fragile,bringdown}-player.ts`, pictures `public/action/{fragile,bringdown}/`
(built from `docs/design/new-games-f-dec27/blender/`), renderers `src/lib/arcade/{fragile,bringdown}.renderer.ts` with the shared light
kit `lightKit.renderer.ts`, stages `src/puzzles/{fragile,bringdown}.tsx`, boxes `src/puzzles/lightBoxes.tsx`. The one new input piece is
`src/puzzles/thumbField.ts`: a thumb anywhere on the play area, mapped through the renderer's own fit. Checks: fragile-check,
bringdown-check, their arcade-standard-check and self-replay entries. Rules, levels and bands: `docs/arcade-standard/fragile.md`,
`docs/arcade-standard/bringdown.md`. The star total goes up by 6 (`20261228110000_new_games_star_total.sql`, one migration for all of that day's new games).

Before either was ever dealt, Joe asked for these changes (27 Dec 2026, after Codex's review on #1015), so the first stamps were kept,
the deals rebuilt and only these games' own fixtures recorded again. **Fragile:** the points for having many up went; "Juggled" pays
only for a globe banked with its snowflake, which it earns by being kept up for a second, as it fills, as one of a group that has
been flicked again since the stand. The stand tips each globe sideways, and a globe that comes down under the thumb hops up with half
its light. `scripts/fragile-lazy.ts` holds the heaps and blind sweeps that must not pay. **Bring It Down:** every block with a gap is two groups of towers
that only one boosted fall joins, Hard and Expert blocks have a fork (one fall that rocks two), and a block's last tower always drops
clear of homes; `scripts/bringdown-solve.ts` proves it by a complete search on all 800 deals. Both are practice only for now
(`docs/roster-moves-dec26.md` part 4). **Looks:** Fragile is a pale hall of frosted glass; Bring It Down is a concrete city at dusk, teal
turning to peach.

## Swallow the Sun and Flail (Retro, 27 Dec 2026): `swallowRev` 1, `flailRev` 1

Two new Retro games Joe chose from the December idea rounds (#986, pitches 4 and 7). Both 75 s, both born on the standard, both on
120 proved seeds a level with the winning log kept beside each (`scripts/proved-deal-lib.ts`). Names and category are
proposals until Joe and his adviser agree them. The star total goes from 345 to 351 (117 live games).

- **Swallow the Sun** (`docs/arcade-standard/swallow.md`): eat what is smaller, skim what is bigger, then the sun. Worlds 80, Skims
  40, The sun 50, Speed 30. The pitch's 90 / 70 / 40 had nothing for the skim, which is the game's one real skill, so it got its
  own part. Hard sends pairs that swing round each other, Expert flares off the sun.
- **Flail** (`docs/arcade-standard/flail.md`): Wrecked 130, Big swings 30, Shields 20, Speed 20. The pitch's own weak point was balance: the
  ball now only hurts you while it burns, and chargers, guards and twins (new, not in the pitch) carry Hard and Expert in place of
  more speed.

Changed before either was ever dealt (Joe, after Codex's review of the sketches, #1015), so both keep their first stamp:

- **Swallow the Sun**: a bigger world peels at the full rate only while you travel round fresh rim, and at a quarter of it while you
  hang still or go back over used rim, which is drawn dark. A skim needs an eighth of the rim. Worlds is full at 34 of the 37.
- **Flail**: every fourth ship in a run is a big swing (it was once a run), five swings fill the part, one shield may be lost at full
  marks. A ball that goes round one way too long goes cold until it is swung back, and drones hang back from a fast one, so swinging a
  fixed circle no longer scores.
- **Practice only** (`docs/roster-moves-dec26.md` section 7): not dealt in rooms, Ranked, the Daily or tournaments.
- **The look**: each has its own setting now, no navy or purple space. Swallow the Sun is a sky on fire in gold and orange, lit from
  wherever the star lies; Flail a scorched red arena of charred plates and glowing cracks.
- **Action feel (30 Dec 2026):** eight games Joe played on a phone, each on a new stamp: Swallow the Sun `swallowRev` 2, One Bolt `boltRev` 2, Charge & Bank
  `bankRev` 3, Moon Climb `ricoRev` 11, Iron Wall `bastionRev` 9, Grappler `swingRev` 23, Roofbound `flipRev` 18, Rainbow Bridge `inkRev` 21. Each game's page in
  `docs/arcade-standard/` opens with what changed. The shared pin `actionPreFeel` deals all eight as before; `action-feel-check` replays every dealt
  seed at 200 and tests each new rule, `action-feel-legacy-check` replays 288 runs recorded on b6cdac5858; new deals are built with
  `scripts/feel-deal-lib.ts`.

## Past Lives and Return to Sender, rev 2 (30 Dec 2026): `pastRev` 2, `senderRev` 2

A polish of feel and look; levels, waves, cells and marks are unchanged and rev 1 rounds replay as they were.

- **Past Lives**: he slips round a wall's end he only clips, a brush under 4 px of overlap is a near miss, a thumb that turns back
  turns him at once, and eleven seeds that patience alone would now take to 190 are no longer dealt. The deck is a clock, a ghost
  about to touch him glows red with a ring where they would meet, and the life that hits him shows its path.
- **Return to Sender**: a let go that only just passes its own sender is turned onto it (7° at most, 6° on Hard and Expert), a finger
  back within 8 ticks keeps its well, shots from one lift never take each other out, and two home from one lift is called out. The sky is
  darker where the missiles fly, and the aim line goes gold when the shot would go home.
- Checks: `pastlives-polish-check`, `sender-polish-check`. Details in the two games' pages in `docs/arcade-standard/`.

## Seven more new games, rev 2 (30 Dec 2026)

The same polish of feel and look for the rest of the new arcade games. Deals, levels, parts and marks are unchanged, rooms deal rev 2 and rev 1
rounds replay as they were. All stay practice only. Swallow the Sun and One Bolt were left out (another branch had them).

- **One Match** `oneMatchRev` 2: a hold lights the match, a finger lifted by accident has 6 ticks to come back, a bomb near a cell snaps to it.
  Lamplit cells, brass arms, the catch ring and the first blasts drawn before you light it.
- **Tight Fit** `tightFitRev` 2: the wall waits up to 6 ticks for a turn already begun, a shorter flick turns, a held charge waits. The hole is lit
  and fills as you match it.
- **Stampede** `stampedeRev` 2: in the last 10 ticks the crowd eases up to 4 px to a better split. How many go each way stands over the gate.
- **Fragile** `fragileRev` 2: a wider reach for the lowest falling globe, an early flick is kept, a touch-down bounces. A calmer hall, dark rims.
- **Bring It Down** `bringdownRev` 2: early swipes are kept, a near aim turns onto the tower, the chain has a few ticks' grace and says why it died.
- **Hit Me** `hitRev` 2: moves queue while a card lands, a full table and a ship at the line wait a moment. The next card stands apart.
- **Flail** `flailRev` 2: the fire holds 8 ticks, a brush that ends is saved, the ball bites from 4 px a tick. Charcoal lava, pale rims.
- Checks: `<game>-polish-check` for each. Details in each game's page in `docs/arcade-standard/`.

## Sports feel (30 Dec 2026): `bullRev` 12, `freekickRev` 11, `curlRev` 9, `alleyRollRev` 5

Joe played four Sports games on his phone and they did not feel right in the hand. Each got a new stamp; the pin `sportsPreFeel`
deals the ones before (11, 10, 8, 4). Scoring is unchanged in Flightpath, Curl Champ and Ringer. Proof: `scripts/sports-feel-check.ts`;
older runs: `scripts/sports-feel-legacy-check.ts` over `scripts/fixtures/sports-feel-legacy.json.gz`.

- **Flightpath:** the old sight left the wind, the drop and the target's slide for the player to add, so it never pointed at the hit.
  The dot is now the hit itself, and the ring round it is the hold: it closes as the hand settles and opens again if held too long.
- **Top Bins:** the flick is gone. You draw the shot from the ball, the line shown is the sim's own flight, and lifting shoots.
  Slingshot, aim-and-time and the old flick were measured against it with simulated hands (`scripts/sports-feel/freekick-hands.ts`).
- **Curl Champ:** place a ghost stone, push to a marked weight, sweep the frost. The clock runs only while aiming, and the camera
  eases where it used to cut. One line at the top always says what to do.
- **Ringer:** a still view to aim in that leans in to the board as the ball rolls. The gold cup is ringed, with a dashed ring where
  it will be (not on Expert), and the last ball's reach is marked.

## Roofbound, the lava sprint (1 Jan 2027): `flipRev` 19

Roofbound stops being the cave of forty gates. The same name, a different game: a 90 second sprint down a six-sided lava cave, seen straight down the
tunnel. Tap a surface to leap to it; leap late for speed; fill up on crystal and dash through cracked rock; hold his own surface to slide under a bar. Joe passed the
prototype on 31 December and asked for one change: a full charge is kept until he leaps at a wall. Rooms deal it at every level from its own proved
deal (`flipDealV19.server.ts`, 120 caves a level, each either way round); rounds on flipRev 18 and before replay as they did behind the deal pin
`flipPreRace`. Distance 150 and Time 50 against each cave's proved best run. Everything about it, with the tuning tables:
`docs/arcade-standard/flip.md` "flipRev 19". Proof: `scripts/flip-race-check.ts`; older runs: `scripts/flip-race-legacy-check.ts`.

## Swerve, the space race (31 Dec 2026): `swerveRev` 6

Swerve stops being a shooter. The same name, a different game: a real 3D race seen from behind the ship, 90 seconds, no gun and no pickups. The left
thumb points the nose, the right thumb is the engine, and lifting it is the drift. The brief: `docs/build-dec-2026/races-final-dec31.md`. Deal pin
`swervePreRace`. Course 150 and Time 50 against each course's proved best run. Everything about it, with the tuning tables:
`docs/arcade-standard/swerve.md` "swerveRev 6". Proof: `scripts/swerve-race-check.ts`; older runs: `scripts/swerve-race-legacy-check.ts`.

- **Heavier than the drawing.** Joe found the drawing's play jumpy and its controls too sensitive. The stick, the nose, the course and the camera each
  have their own ease, so nothing the thumb does arrives at once and the camera never turns more than 1.6° in a tick.
- **More than one thing to master.** In the drawing the flip and burn was worth far more than the rest together. It is still the heart; rolls and
  flips pay speed when done by rock, and the boost has to be earned by flying close.
- **A 120 course deal a level**, each course with a kept run that scores 200 through the server.

## Swerve, made readable (2 Jan 2027): `swerveRev` 7

An independent review called Swerve the weakest game on the Ranked roster, 5 out of 10, because a player cannot see what they are doing: the nose and
the way the ship is going can differ and nothing showed it, rocks in front hid the gap and the hit, and two circles read as twin sticks. The reading
was fixed first and the tuning after it. Deal pin `swervePreSight`. Everything about it, with the tables: `docs/arcade-standard/swerve.md` "swerveRev 7".
Proof: `scripts/swerve-sight-check.ts`; swerveRev 6's rounds: `scripts/swerve-sight-legacy-check.ts` (120 runs recorded before any of it was written).

- **The line is the sim's own.** The blue flight path is the sim run on with the thumbs as they are, and the gold one is the sim run on with the
  engine pressed, so neither can promise a turn the ship does not make. Both only read: swerveRev 6's numbers would have allowed them, but its rounds
  keep the look they were played with.
- **One thing at a time.** One word by the engine pad, for the one move that matters now; the words over the ship for a burn and a boost are gone.
- **The tuning moved the pay, not the rule.** The engine alone is slower, the flip, the boost and the burn are worth more, and the proved best run is
  one a person could come near.
- Found on the way: in 3D the planets and stars were painted over rocks that stood in front of them. Fixed for both stamps (drawing only).


## Vertigo, the rolling race (31 Dec 2026): `vertigoRev` 4

Rebuilt as the race Joe agreed (`docs/build-dec-2026/races-final-dec31.md`), with his notes on the drawings: more off the wall from a kerb
shot, jumps into corners only back spin can make, a smoother camera, the other heights out of the way, and nothing swapping sides under
the slab. The boost flick, gems, crumbling tiles and moving platforms are gone from new rounds; the signed stone look stays.

- A new sim and courses (`vertigoRoll.ts`, `vertigoRollCourse.ts`), a 90 second clock on the puzzle, Course 150 and Speed 50. Rooms deal
  only courses with a stored best run of exactly 200 through the server's grade and three computer players' times where Joe asked for them
  (`vertigoDealV4.server.ts`). Pin `vertigoPreRoll` deals `vertigoRev` 3 as before; revs 1 to 3 replay and score unchanged.
- Found while building: the ball could be put across a kerb in one tick, and off a tight bend it could go sideways faster than it rolled.
  Both are fixed in the sim, and a course whose roads do not meet exactly is never dealt.
- Check: `vertigo-roll-check`. Details in `docs/arcade-standard/vertigo.md`.

## Hover, the agreed race (31 Dec 2026): `hoverRev` 17

A new race with its own sim (`hoverSkim.ts`): an engine under each thumb, lit ledges the ship skips off like a stone, rolls that give speed,
a scrape between a skim and a crash, no pickups, 90 seconds. Joe passed the drawings with two changes: rolling had to save real time (about a
second for one roll now; about that over a whole race in the drawing), and the skim had to be a stone skipping, with a hit, a bounce and a rhythm.
480 dealt courses, each scored for time against its own proved best run. Pin `hoverPreSkim` deals 16. Sounds: `docs/sound-cues/hover.md`. Proof:
`hoverSkim-check`. Numbers and the three players' table: `docs/arcade-standard/hover.md`.

The staged intro demos can now show a second thumb (`StagedClip.second`), for a game held with both.

## Downhill, the race (31 Dec 2026): `downhillRev` 5

Joe's brief: `docs/build-dec-2026/races-final-dec31.md`. A new sim (`src/lib/arcade/downhillRace.ts`) under the same game: skis with edges, a push that is a swipe
down and lift in rhythm, a tuck that is held down, rolls to soak up, poles that go flat, falls, five others and a split a part. Course 150, Time 50
against a proved best run (`parAt` in the puzzle). Pin `downhillPreRace` deals downhillRev 4 and its help.

- The drawing's master was just short of 15 s to spare on Expert; the village run in and the slopes were trimmed until he had 16 (table in
  `docs/arcade-standard/downhill.md`).
- The race's tree island drew spruces up to 0.5 m past their net; they are kept inside it now, in 3D and flat.
- Proof: `downhill-race-check` (240 of 240 dealt mountains at 200 through the server), `downhill-race-legacy-check` (downhillRev 1 to 4 over
  `scripts/fixtures/downhill-race-legacy.json.gz`). The intro demo (`scripts/staged-demos/games/downhill.ts`) was recorded again on the race.

## Meteor: the rush (31 Dec 2026): `snakeRev` 19

Joe found the loop version (snakeRev 18) low stakes and simple, and asked for the original back, sharper. One star at a time, lanes,
wormholes and vanishing gold stars again, on the flat board; loops score nothing. New: the skim (a burst of speed for passing right
beside a rock or your own older tail), a tail that grows about three a star, and a star that is worth more the sooner it is reached.
150 for stars and 50 for gold. Pin `snakePreRush` deals snakeRev 18. Page: `docs/arcade-standard/snake.md`. Checks: `meteor-rush-check`,
`meteor-rush-deal-check`. Two practice challenges follow the stamp: Star eater (30 stars) and Golden comet (six gold stars).
- The intro film was recorded on snakeRev 19 and the tile and poster shot from it on 1 Jan 2027 (`scripts/staged-demos/games/snake.ts`, `photoSpecs.ts`).

## Ten games retired (31 Dec 2026)

- **Rummy Rush, Touchdown, Swallow the Sun, Swish, Top Bins, Home Run, Ringer, Stampede, Bring It Down and The Reactor**
  are out of all new play (Joe): in `RETIRED_TYPES` and `RETIRED_ARCADE_GAMES`, with migration
  `20261231100000_ten_games_retired.sql` for the database's list and star total (327, 109 playable games). Stored rounds, stars,
  bests and completed challenges are kept and still replay and grade. No stamp changed.
- Code, art, sounds and docs stay, because some may return after a rework. How to bring one back: `docs/roster-moves-dec26.md` section 8.
- What was already dealt plays on (`PLAY_ON_TYPES`): friend challenges to the end of their week, and a ranked match is still rated.
  Past Dailies stay in the archive until they age out (`ARCHIVE_OPEN_TYPES`).
  Check: `retired-mid-play-check`.

## The Divide, divideRev 3 (1 Jan 2027): sparks, fire and cages

More sparks, solid blocks, a wire that smoulders and then burns towards you, small cages that put sparks out, and one stroke of
lightning for a cage a wire shut. Kept from the prototype Joe passed: the smoulder, lightning's bigger cages, a block as home,
points for lives left. 1,000 proved boards a level; 75 s; three quarters claimed wins. Cuts 110 (each worth its percent
squared), Cages 30, Gold beacons 30, Time 20, Lives left 10. Pin `dividePreCage` deals divideRev 2. Rules, levels, scores by
computer player and proofs: `docs/arcade-standard/divide.md`. Checks: divide3-check; divide-rev2-legacy.ts holds stamps 1 and 2.

## Circuit Duel reworked (1 Jan 2027): `circuitRev` 3

The prototype Joe passed on 31 Dec 2026, built for real: gold terminals, dead squares, the split pulse and the closed loop, a
run to the buzzer. Fresh wire 50, Loops 90, Gold terminals 40, Sparks left 20. In the prototype loops paid a good player too
little; here a good player goes from about 110 to 160 on Normal by closing them, and nobody gets far past 110 without. 500
dealt boards a level, each proved at 200. Rounds on circuitRev 1 and 2 are unchanged (pin `circuitPreSplit` deals 2). The
page: `docs/arcade-standard/circuit.md`.

## Charge & Bank, the beat and the catch (1 Jan 2027): `bankRev` 4

Joe passed the prototype of 31 Dec and asked for it as a real game, kinder to beginners. A new sim (`src/lib/arcade/chargebank4.ts`): a beat that
quickens with the multiplier, a miss costing one step, no part banking, and the catch, which doubles the dial or loses it. Pin
`chargebankPreCatch` deals bankRev 3. Rules, tuning table and proof: `docs/arcade-standard/chargebank.md`.

- **Changed from the prototype:** the beat's window is wider (28 to 23 % of a beat, was 20 to 15), a good tap pays 42 (was 40), the dial fills to
  6,000 and a catch to 12,000 (was 8,000 and 16,000), the late bank's extra is 5 % (was 25 %, which made the catch a poor bet at six in ten) and
  the 200 target is a share of the deal's best line.
- **Time is kept in sixteenths of a tick.** An input carries how long before its tick's end the finger landed, so a beat is judged to about a
  millisecond and the answer is drawn and heard with the tap (`chargebank4Hand.ts`).

## Rainbow Bridge: firm ink and the pluck (1 Jan 2027): `inkRev` 22

Joe's old complaint was that lines bounced so much that level 1 was hard to pass. He played a prototype of the reworked game and passed it, with two things
to fix: the last drop was very hard for a beginner, and an average and a strong player scored too close together (172 and 193 on Normal).

- **The rules:** a drawn line is firm; only a pluck throws the coin (touch anywhere once it is dropping, pull, let go as it lands). Six drops in 75 s, one of
  each kind, dealt from the seed. Less ink pays more. Parts: coins 60, ink saved 54, plucks 55 (the best five), speed 31.
- **The two fixes:** the pots narrow gently, the last drop's is as wide as the first (Easy and Normal), two misses show a dashed bridge that works, and ink and plucks now
  hold 109 of the 200. Made-up players on Normal: a beginner 91 with 4.5 coins, a good player 158, a master 186 (`scripts/ink-pluck-players.ts`).
- **Found on the way:** a coin rolling to the edge of the screen was pushed back up the line by the wall. It now stops there.
- The pin `inkPrePluck` deals inkRev 21 as before. Proof: `scripts/ink-pluck-check.ts`; older runs: `scripts/fixtures/ink-pluck-legacy.json.gz` (208 runs, inkRev 0 to
  21, recorded on 58b61cd2a by `scripts/ink-pluck-legacy-record.ts`). New deals: `scripts/ink-pluck-deal.ts`. Sounds: `scripts/sound-ink-pluck-jan1/make.py`.
  Pictures: `scripts/shots/ink-pluck-shots.ts`. The older checks that read the live Rainbow Bridge now hold inkRev 21 under the pin.

## Return to Sender, one at a time (1 Jan 2027): `senderRev` 3

Joe passed the prototype (`docs/design/prototypes-dec-2026/sender/`) and it became the game: the well fills with a whole volley, a blink throws
the front one and keeps the rest, a lift throws them all, the swing's speed is the throw's, a ship's own missile sinks it in one, and a
volley all sent home is a full house. The ships move. To sender 100, Ships 60, Full house 20, City 20; 300 proved deals a level.

- **The blink** is judged on the touches' own times (`src/lib/arcade/senderThumb.ts`). A lift is only called once a touch made in time
  would have arrived: a browser test had slow blinks read as lifts because the touch back came up to 60 ms late.
- **Older rounds**: `scripts/fixtures/sender-legacy-runs.json` holds 56 runs on `senderRev` 1 and 2, recorded before the change; they replay tick for tick.
  The pin `senderPreVolley` deals `senderRev` 2, and `newGamesPrePolish` still deals 1.
- Checks: `sender-blink-check` (new); `sender-check` and `sender-polish-check` keep the older stamps. Details: `docs/arcade-standard/sender.md`.

## Flail thrown (1 Jan 2027): `flailRev` 3

Joe played the boomerang prototype (`docs/prototypes/flail-dec31/`) and passed it. Hold and circle to swing, let go to throw, touch to call the ball home
through everything in its path; the going-cold rule, the fire, guards, twins and your own ball's bite are gone. A new sim beside the old one
(`flailThrow.ts`; `flailGame.ts` picks by the stamp), its own proved deal (`flailDealV3.server.ts`) and the pin `flailPreThrow` for flailRev 2.
Wrecked 30, Big cuts 40, Few throws 50, Speed 60, Shields 20. Few throws is new: with it the two weakest computer players fell from the prototype's 115
and 141 on Normal to 50 and 83 with no hazard made harsher. Hit-stop is in the sim. Practice only, as before. Check: flail-throw-check;
`docs/arcade-standard/flail.md` "flailRev 3".

## High Rise, the thrown floor (1 Jan 2027): `skylineRev` 16

Joe passed the prototype (`docs/design/mockups-dec-2026/clips-dec31/high-rise/`) and asked for two fixes: leaning on purpose was
worth only a floor, and the wind hardly mattered. The pin `skylinePreThrow` deals skylineRev 15. Rules, numbers and the players'
table: `docs/arcade-standard/skyline.md` "skylineRev 16". Proof: `scripts/skyline-throw-check.ts`.

- **Why leaning pays now:** a pair widens the roof and the building steps in every ten floors or so, so width keeps having to be won
  back; a wide roof takes an early throw at full swing. Worth 7 to 15 floors to the made-up master.
- **Why the wind matters now:** it pushes a floor for its whole fall, harder with height and on light floors. Ignoring it costs the
  master 7 to 11 floors.
- The crane waits 3 s after a miss, and an overhang's time waits with it, so a miss never costs the overhang as well.
- A floor in the air at the buzzer comes down and counts: the last throw is always worth making.
- 2 Jan 2027, still undealt: Joe played it, kept the rules and asked for kinder scoring. Full height is 33 floors on Normal (was the
  proved computer run's 56), 39 / 32 / 32 on the other levels (were 64 / 52 / 48). On Normal the made-up players went from
  157 / 85 / 42 to 190 / 133 / 66, and the master who never leans from 121 to 176.

## Grappler, the race through the forest (2 Jan 2027): `swingRev` 24

Grappler is rebuilt from the prototype Joe played and passed (`docs/prototypes/grappler-jan1/`), more zoomed out. One thumb holds to catch, drags
down to pull the rope in, lifts to let go and taps to kick or leap, through a forest of three heights against a 90 second clock. Deal pin
`swingPreForest`. Course 150 and Time 50 against each course's proved best run. Everything about it, with the tuning tables:
`docs/arcade-standard/swing.md` "swingRev 24". Proof: `scripts/grappler-race-check.ts`; older runs: `scripts/grappler-race-legacy-check.ts`.

- **The view** is 820 units across where the prototype's was 625, still on one scale, with the whole height of the forest always on screen.
- **Over the top** is read from a gold part of the circle, a chime and a tap in the hand, not guessed: 0.43 s, 0.30 s and 0.22 s wide by the turn.
- **The best run is a person's.** It is the best of three goes by a computer master whose thumb is as far out as a very good person's.
- **The floor is slow.** In tuning, a player who never left the ground first got further than a beginner. The ground's pace and its leaps were cut
  and the low vines hung closer until the vines were always the better way.
- **A 120 course deal a level**, each course with a kept run that scores 200 through the server.
## Outpost: the forked valleys (2 Jan 2027): `outpostRev` 3

Joe played the prototype (`docs/prototypes/outpost-jan1/`) and passed it with one change: richer valleys. Six short waves against a base
of 100 health, a pause before each that shows only the next one, eight towers with two paths each (four or five in a round's shop),
ten twists. Every kind of enemy has its own way through a valley whose roads fork and rejoin; the bridge turns troops and bikes back to the
ford, holds the heavy ones at its gate and tips what stands on it. Base health 100, enemies stopped 60, coins left 20, sent early
20. Every level deals from 120 seeds proved at 200 through the server. Pin `outpostPreValleys` deals outpostRev 2. Page:
`docs/arcade-standard/outpost.md` "outpostRev 3". Checks: `outpost-valleys-check`; `scripts/outpost-legacy-record.ts` recorded 132 runs of the
older stamps before the change (`scripts/fixtures/outpost-legacy.json.gz`, never to be re-recorded). The practice challenges Bring it on
and All heart follow the stamp. The 3D view stays with outpostRev 1.
## Coral Pop, the shots you earn (2 Jan 2027): `bubbleRev` 17

Stage 2 of `docs/gameplay/games/bubble.md`, signed 24 December and found unbuilt by the mockup audit (row 1.8). The three dim seats by the gun now fill.

- **Earned, never dealt:** Joker for 5 matches in a row, Mine for 10 dropped by one shot, Torpedo for every second chest. A full seat earns nothing, so holding costs; a
  shot that does its own job again refills its seat, so holding for the right root pays.
- **Two roots a cluster** on Normal, Hard and Expert: cut one and it swings up to two bubbles towards the other; three that meet pop and can cut the next root.
- **What made the levels work** was the colours, not the clock: big patches at the tips and small ones at the roots. Even patches everywhere gave either a beginner
  on 27 or a master done in 17 seconds. Normal now: beginner 67, good 156, master 187 on all 120 reefs (`scripts/coral-shots-players.ts`).
- The pin `bubblePreShots` deals bubbleRev 16 as before. Proof: `scripts/coral-shots-check.ts`; older runs: `scripts/fixtures/coral-shots-legacy.json` (174 runs, every stamp,
  recorded on 18fdbb37b). New deals: `scripts/coral-shots-deal.ts` (rebuild after any change to the reef or the rules).
## All-Rounder (2 Jan 2027)

- **All-Rounder** (`allrounder`, **`rounderRev` 1**, Sports; drawn on draft PR 988, 26 Dec 2026, Joe's pick the meeting): a sprint, long jump, high
  jump, hammer and pole vault in one round, 40 points each, the vault always last and the other four in a dealt order. One thumb and one verb an
  event: tap, hold, slide, circle, pull. `docs/arcade-standard/allrounder.md`.
- 120 proved seeds a level (`scripts/allrounder-deal.ts`), all 200 through the server replay. Normal medians of the computer players: beginner 70,
  good 163, master 198. Checks: allrounder-check, allrounder-3d-check.
- Practice only until Joe has played it. Hundred Metres is unchanged.
