# Desktop size work: handover (29 Nov 2026)

For the session that picks up the rest of the desktop plan. Joe has playtested Meteor's landscape board and is happy with
it. Done so far: PR 1 (#491: full screen, hidden panels, the HUD band given back to the board) and PR 2 (#499: the
landscape board, Meteor first), both on main. #512 (the 1280×800 band fix, below) is a draft, not merged. Still to do:
PR 3 and PR 4.

The longer reference is `docs/desktop-support.md` ("Landscape board", "The HUD row given back", the control map) and
`docs/desktop-layout.md`. Read `DESIGN.md` before any screen change.

## Who owns what

**Lane A owns `PhoneShell`, `GameFrame`, `ArenaGamePanel` and everything in `src/lib/gameFrame/`** (landscape.ts,
arena.ts, hudBands.ts, screenMode.ts, arenaHud…). PR 3 and PR 4 will need changes there (a new game's `turnedPlay`
case, a card column, a wide Apex view, a card-game panel). Agree each one with lane A before editing; don't edit those
files in parallel with them.

## How the landscape layer works

A computer setting, per game, off by default, that draws a portrait game's own world turned 90° clockwise into the
landscape screen, as Cue Ball's table always is. Presentation and input mapping only.

- **Which games:** a game offers it when its entry in `src/lib/duel/desktopModes.ts` has `landscape: { keys }`. Today
  only Meteor (`snake: { mode: "tall", landscape: { keys: "all" } }`). `keys` names the keys that are directions on the
  screen and so turn with the world: `"arrows"` (the four arrows) or `"all"` (arrows and WASD). Leave it out for keys
  that aren't screen directions (Space, a checkpoint key, aim left/right: a turn clockwise stays clockwise).
- **The choice:** `src/lib/gameFrame/landscape.ts` (`landscapeOffered`, `landscapeChosen`, `setLandscape`,
  `useLandscapeChosen`), kept on the device as `duelz-landscape:v1` (the ids switched on), read safely (storage that
  throws reads as none).
- **Where it turns:** `PhoneShell` sets `turnedPlay` only on the desktop layout's game screen while the round is live
  (intros, reveals and replays stay upright), never on a phone or a tablet (a sideways tablet keeps the upright arena).
  A turned board runs through the `rotate` mode's rotor in `ArcadeArenaSlot` (`data-arena-rotor`), the same one Cue Ball
  uses. The world is the same size: no new board, deal, rule or stamp.
- **Input remapping:**
  - Keys: `useGameKeys` turns the entry's direction keys back to the world through `rotatedKey`
    (`src/lib/desktopPresentation.ts`), so a key pressed for a screen direction moves the world that way on screen. The
    intro, the controls hint and the Controls card name the keys as they work on the turned board (`screenKeys`).
  - Pointers and swipes: a swipe's screen movement goes back through `arenaDelta`, a point through `arenaPointer`, the
    canvas size through `arenaSize` (all in `src/components/puzzles/tapMapping.ts`). Meteor's swipe rule is one shared
    function, `snakeTurnOfSwipe` (`src/lib/arcade/snakeTurns.ts`), so the stage and landscape-check run the same
    arithmetic. Give each new game the same: one pure mapping module the stage and the check both import.
- **Upright text:** while turned, the stage draws inside `withUprightText` (`src/lib/arcade/uprightText.ts`), which turns
  every `fillText` / `strokeText` back by `UPRIGHT_ON_TURNED` about its own ink centre, whoever paints it. No text is
  ever drawn rotated. Painters that already turn their own text (the success layer's `setArcadeTextTurn`, Cue Ball's
  ball numbers) must not also be drawn inside the wrapper, or the text turns twice. The HUD is never drawn in a turned
  world (`hudInWorld()` false, `src/lib/arcade/hudPlacement.ts`): its values go to the panel, and with the panels hidden
  to the corner under the timer (`ArenaScreenTools` FocusHud).
- **The 1,200 px cap:** a turned board's column is capped at 1,200 px (`[data-landscape-board]` in
  `src/polish-layout/desktop-layout.css`; Cue Ball keeps 1,000 px) so it is never smaller than the upright board. Meteor
  turned against upright: 1.20 against 1.04 at 1440×900, 1.12 against 0.88 at 1366×768, 1.38 against 1.25 at
  1920×1080. 1,000 px gave 1.15 at 1920×1080, smaller than upright; 1,400 px was as heavy to draw as upright or heavier
  at DPR 2 (frame times in docs/desktop-support.md).
- **The Cabinet card column:** a turned board takes the width, so there is no Cabinet left panel. Its one panel stacks the
  Cabinet's glowing cards in one column (PhoneShell's `landscapeCards` → the arena mount's `cardColumn` → ArenaGamePanel
  `cards`, the game's group colour on their edge): the game, Score with this run, Goal, Controls, then Next challenges. In
  a room the room panel is unchanged.
- **The Upright/Landscape row:** the Controls card's first row (`ArenaGamePanel`: a Board segmented choice, Upright /
  Landscape), on screen without scrolling at 1366×768, so it is one tap back to upright; the game menu has the same
  setting as a switch, "Landscape board" (`GameMenu.tsx`).
- **No HUD band when turned:** a turned board may not declare a band (arena-world-check). So the world's own top strip
  (Meteor's world units 0–44, where its HUD sits on a phone) shows along the turned board's right edge, empty while the
  HUD is in the panel (about 61 px wide at 1920×1080).

## Joe's rules for this work

1. **No change to any game's rules, sim, deal, timing or scoring.** The same world at the same size, the same inputs to
   the sim. No version stamp is needed because nothing about play changes; if something seems to need one, stop and ask.
2. **A per-game desktop setting, off by default,** kept on the device. **Allowed in every mode, rated play and
   tournaments included:** it changes nothing anyone else sees or plays.
3. **No cut HUD band on turned boards for now.** Upright arena boards keep the band (#491); a turned board shows its
   world whole.
4. Standing working rules: merge commits only, author and committer the noreply address; no GitHub comments; never
   rebase, force-push or amend. Any change to a check's line is a proposal shown to Joe first (put it on a
   `proposal/...` branch). Never loosen or delete an assertion. A timeout that happens before any assertion runs (a cold
   dev server, the first game in a run) may be re-run once, alone, without asking; say so in the report. A real failure
   or a second timeout goes to Joe. Don't re-run unchanged code otherwise, or anything on GitHub, without Joe's OK.

## The three proofs each game needs

Before a game's landscape board ships, `scripts/landscape-check.ts` must prove, for that game:

1. **Identical replays.** Every recorded run of the game in the fixtures (for Meteor: replay-runs.json,
   retro-demos.json, d5-levels-legacy.json.gz; every revision and level there) is played again as a landscape player
   would make it (each move made with the screen key, WASD or swipe that moves that way on the turned board), through the
   stage's own mapping. The input log it builds is byte for byte the recorded one, and the server's replay scores it as
   stored.
2. **Byte-identical input logs.** Seeded scripts of intended moves (Meteor: 300, keys, WASD and swipes mixed on their
   ticks), made as the upright player and as the landscape player would make them, encode to the same bytes and replay
   to the same end state.
3. **arcade-self-replay-check stays green** (that check's own run; new entries go at the end of its list).

landscape-check also proves the setting (offered only where declared, off on a fresh device, kept per game, computers
and live rounds only, no band, HUD out of the world), no text drawn rotated (every text in many turned frames reads
upright; with no turn the wrapper draws the same pixels), and the real stage in Chromium at 1440×900, 1366×768 and
1920×1080 (keys and mouse queue the same world moves as upright, the turned board never smaller, the card column with
the Upright choice on screen, a phone and a sideways tablet never turned). Extend each section with the new game; keep
the existing Meteor lines exactly as they are.

### The checks involved

| Check | What it guards here |
| --- | --- |
| landscape-check | the proofs above, per game |
| arena-world-check | every arcade play screen shows exactly the world, its shape held; a turned game may not declare a band |
| desktop-geometry-check | the computer layout at 1366×768, 1440×900, 1920×1080, 1280×720 and while resizing; largest fit |
| hud-bands-check | the HUD bands: nothing the game draws reaches a band, only on the stamps listed; crop only on the arena |
| arcade-play-check's layout pass | every arcade play screen at phone sizes and the 1280×800 touch-laptop arena: shape, fit, anchor, controls |
| desktop-layout-check | the rail, panels, Cabinet, each game's desktop mode (a rotor only where expected) |
| desktop-fairness-check | turned points and swipes map back exactly; no sim reads the layout; real gestures give identical payloads and sim results |

Also run arcade-play-check `--desktop` (arcade-play-desktop-check) for frame times, and theme-check / no-wrap-check for
any changed panel.

## What's left

### PR 3: Orbit, Spacewalk, Crazy Golf and Tilt turned; Apex wide

Each game gets `landscape: { keys }` in desktopModes.ts, its mapping module, its landscape-check sections and its shots
(1366×768, 1440×900, 1920×1080, panels shown and hidden, upright against turned). Notes from the current code:

- **Orbit** (`orbit`). Keys: Space releases, C sets a checkpoint. Neither is a screen direction, so the entry needs
  `keys` left out (check that `RotatedKeys` allows a landscape entry with no direction keys; today `landscape.keys` is
  required, so that type may need an optional field, a lane A file). Clicks release, so the click needs no mapping
  beyond `arenaPointer`.
  - Traps: SET CHECKPOINT is a held button (`CheckpointHoldButton`, 450 ms) laid over the world's reserved top-right
    corner (`ORBIT_XP_ZONE`, play-control-clearance-check); turned, that corner is the top-left of the screen board, so
    the button must sit upright outside the rotor, as Cue Ball's power meter does.
  - The fuel meter is drawn in the world (`ORBIT_FUEL_METER`, a framed bar) and would turn with it; decide with Joe
    whether a sideways meter is acceptable or it moves to the panel.
  - The still camera (`orbitStillCamera`, `orbitCamera.ts`) pans only along the world's height; turned, that becomes a
    sideways pan, which is fine, but orbit-camera-check measures the world view, so shots are the proof here.
  - Orbit is not banded (play reaches the top).
- **Spacewalk** (`cross`). Arrows and WASD step, and a drag-flick in any direction steps: `keys: "all"`, swipes through
  `arenaDelta`, the same shape as Meteor (one shared `crossStepOfSwipe` like `snakeTurnOfSwipe`).
  - Traps: its Retro pixel HUD (`retroHud`) must stay out of the world (it goes to the panel on the arena).
  - The Retro text floor (`retroScale.ts`, no Retro text under 11 px on a 390×844 phone) is measured upright;
    retro-overhaul-check doesn't know about turned boards, so check pop sizes in the shots.
  - Spacewalk's success effects reach the world's top, so it is not banded.
- **Crazy Golf** (`minigolf`). Keys: ← → aim, ↑ ↓ power, C putt/chip, Space plays; the mouse drags to putt.
  - Traps: aim left/right is a rotation and needs no turn, but ↑ ↓ is a power level, not a direction. If the power meter
    is drawn in the world it turns sideways, and ↑ ↓ would no longer match what the player sees. Keep ↑ ↓ unturned and
    put the meter upright outside the rotor, or ask Joe.
  - The drag-to-putt vector must go back through `arenaDelta` (the putt's direction and strength are both read from it).
  - Each hole has a fixed camera (`minigolfCamera`, a 390×720 view) and a `sceneKey` that repaints on a new hole; check
    the scene still repaints turned.
  - The windmill sails run on the round clock: shots of a few moments, not one.
- **Tilt** (`tilt`). Drag sideways to tilt; ← → (A D) tilt as a virtual drag, 4 px a tick.
  - Traps: the drag's x is the input, so on a turned board a sideways screen drag is a world-vertical drag, which Tilt
    ignores. The drag must go back through `arenaDelta`, and the keys need turning so that a screen left/right press
    tilts the way the turned disc shows. Work out which screen keys those are and prove them in landscape-check; don't
    assume `"arrows"` is right.
  - Tilt is a centred world (`CENTRED_WORLDS`, `data-arena-centred`) with the biggest band of all (75 top, 175 foot).
    Turned, with no band, 250 world units of table show beside the disc, so the turned disc may come out smaller than the
    upright cut one. Measure the scale turned against upright before anything else; if it's smaller, ask Joe (the 1,200
    px cap and the no-band rule are both his).
  - The disc camera (`tiltFixedZoom`) is display-only and stays as it is.
- **Apex** (`racing`): **wide, with the car at the bottom middle, not turned.** A behind-the-car camera can't be turned,
  so this is a different change: a wider view of the same track (more scenery left and right) with the car kept at the
  bottom middle.
  - Traps: Apex is capped at 340×634 on the desktop (`APEX_DESKTOP_WORLD_W`, `maxWorldWidth`) because wider drew under
    60 fps in headless Chromium's CPU raster (538×1003 at ~21 ms a frame). A wide view must hold the desktop frame limit
    in arcade-play-check `--desktop`, or the cap stays.
  - racing-render-check pins the renderer pixel for pixel (it skips near-grass bands the haze already paints).
  - The camera, the projection, the ghosts (`raceGhosts.ts`, the 3 nearest drawn) and the stick (`racingStickDrawAt`,
    the thumb mapping) must keep exactly the same world. The view is the renderer's alone; nothing reaches the sim (Apex
    steers by keys or the stick, not by screen position, so the keys need no turning).
  - A new desktop mode or a wide flag on the entry is a lane A and desktop-layout-check matter. desktop-layout-check
    reports each game's mode, so agree the name with lane A and add the line Joe approves.

### PR 4: the card games use the full width and height on a computer

Free Cell, Summit, Five Hands, Thirteen, Mahjong and Minefield (and Full House, Golf Solitaire and Muggins in practice)
are `wide` today (`CARDS` in desktopModes.ts): each keeps its portrait world and scales up in a wide column. Joe wants
them bigger, using the whole available width and height, with the same deals and rules.

- **The approach that keeps play identical:** a desktop layout per game that places the same state's cards in a
  landscape arrangement, with its hit tests mapping every click and drag to the same move inputs (the same kinds and
  payloads) the phone layout gives. desktop-fairness-check's Free Cell section is the model (scripted gestures in world
  units, identical payloads and sim results); extend it to every card game.
- **Phone byte-identical:** skins-default-check pins the four redesigned card games' default frames
  (`scripts/fixtures/skins-default-frames-cards.json`), and cards-board-overhaul-check covers their renderers. Keep the
  phone layout's code path exactly as it is and add the desktop layout beside it; never re-record those fixtures.
- **Art resolution:** the Blender card and tile renders are fixed bitmaps (`public/cards-board/cards.webp` 1632×2086,
  `tiles.webp` 1140×1464, felt 828×1544, Mahjong table 712×1216). Drawn much bigger they may go soft. Check them at
  1920×1080 DPR 2 before promising a size; a re-render is `scripts/cards-board-art/` (textures.ts, render.py, pack.py).
- **Per game:**
  - Free Cell: click or drag a card; the Undo and Reset buttons sit under the columns; the "Need a free cell" toast.
    Eight columns of five on freecellRev 4+.
  - Summit: click a card; Space or S turns the stock; the STOCK PAR readout.
  - Five Hands: click a row to place the card; the bonus-column pick (kind 2) at the end.
  - Thirteen: click a card or pile; Undo and Reset; Easy's hint glow after 8 s idle.
  - Mahjong: click a tile; S shuffle, Z undo, R reset; 72 / 56 / 88-tile layouts by level (`mahjongLayoutOf`).
  - Minefield: click reveals or flags; F switches Reveal/Flag; long press flags on touch. A 10×16 grid (minesRev 2:
    20 mines); it is a Logic game now, but still `CARDS` on the desktop.
- **Shared traps:**
  - `CardMotion` / `CardLayer` animate from positions held by each game's view, so a desktop layout needs its own
    positions or cards will fly from the phone layout's places.
  - Reveals and replays (`CardsRevealPicture`, the steppers) draw still; decide whether they stay in the phone layout.
  - Card backs (`CARD_BACK_GAMES`) and the player's equipped skins must draw the same in both layouts.
  - Free Cell, Summit and Five Hands drag a card wherever the pointer goes, which is why none of them has a HUD band.

## Open items

- **#512** (draft, head 888dcebb, `claude/p4-arena-fix-1280`): the touch arena's band rule is exact (#491 rounded the
  world to whole pixels on every arena, leaving Breaker 434×813 on the 1280×800 touch laptop), mouse windows unchanged.
  It also holds Joe's approved arcade-play-check lines (judge the visible part of a banded world; Ball Tracker's strip is
  in the panel on the arena). Until it merges, arcade-play-check's 1280×800 pass fails on main for Breaker, Gemstone,
  Meteor, Pinball, Tilt, Mahjong and Ball Tracker. On 888dcebb all seven pass, as do arena-world-check,
  desktop-geometry-check and hud-bands-check.
- **arcade-play-check's warm-up** loads only the Practice list, not the first game's own round. On a cold dev server the
  first game's layout pass can time out waiting for Ready (seen for Meteor and Breaker). Warming the first game's round
  would fix it; that's a check change, so it would go to Joe as a proposal.
- **Meteor's empty strip** along the turned board's right edge (world units 0–44): Joe left it as it is (no band on
  turned boards for now).
