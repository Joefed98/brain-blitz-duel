# Desktop support: PC and laptop browsers (17 Oct 2026)

> **31 Oct 2026:** the layout described here is superseded by the computer layout (`docs/desktop-layout.md`): the
> desktop layout now starts at 1024 px wide (a mouse or trackpad still required), with a left rail, page columns,
> a room panel and each game's desktop mode. The control map below still holds (no game is drawn rotated by itself since
> 27 Dec 2026, when Cue Ball's flat table was stood upright).

Joulz now works in PC and laptop browsers with a mouse, trackpad and keyboard. **Phones and tablets
are unchanged.** All of this is presentation and input only: no version stamps, no sim, scoring or
timing changes, and no stored data touched.

## Who gets what

| Device | Layout | Keys |
| --- | --- | --- |
| Phone or tablet (coarse pointer: touch) | Unchanged | None. No key listener is ever added. |
| Mouse or trackpad (hover and a fine pointer), window at least 1180×560 | Desktop layout | Yes |
| Mouse or trackpad, smaller window (e.g. 1024×768, or a window being shrunk) | The phone layout, as before | Yes |

The query lives in one place in code (`src/lib/desktop.ts`: `DESKTOP_QUERY` for the layout, `KEYS_QUERY`
for keys) and once in CSS (`src/polish-layout/desktop.css`). A phone never reports a fine pointer, so no
desktop rule can reach it whatever its size. A touch-screen laptop used by touch, or a large tablet,
keeps the phone layout. desktop-geometry-check proves this.

**Assumptions.** 1180 px is the narrowest desktop width, so 1024×768 windows and iPads keep the phone
layout. The 1280×720 window in the brief is taken as a 1280×720 viewport. Keys work in any window that
has a mouse or trackpad (no size rule), so shrinking a desktop window never takes them away.

## Layout (`src/polish-layout/desktop.css`)

- **Pages** (home, practice list, lobby, link join, round result, standings, podium, winner reveal):
  the phone column, centred, widened from 430 to 480 px.
- **Puzzle screens** (intro, live round, reveal): a centred column at most 560 × 1000 px, centred
  vertically. Boards size from the column as they do on a phone, so they grow with it and are never
  stretched. Text keeps its phone size, which is normal desktop reading size.
- **Arcade play screens** (the 22 arcade games and the five engine games on the arcade stage): a
  centred column at most 640 × 1120 px. The world keeps its phone shape at the largest uniform scale
  that fits (the same rule as on a phone), now on whole CSS pixels. Its canvas backing store is that
  box × the screen's pixel ratio (`arcadeCanvasRatio`, capped at 2), so it is drawn crisply rather than
  scaled up. The game's fill (#107, `arenaFills.renderer.ts`) still paints the whole screen round it. The
  header is 56 px (44 on phones), with a 28 px timer ring, 24 px seconds and 14 px labels.
- **Hover**: buttons get a pointer cursor and brighten slightly under the mouse. The rule needs only a
  fine pointer, which phones never have. It is never applied to a whole play area (Flash's arena, Bang
  On's screen), where colour is the signal.
- **Intro keys**: on desktop only, the round intro shows one line of key caps for the game
  (`DESKTOP_KEYS` in `src/lib/desktopKeys.ts`, `DesktopKeys` in RoundIntro). Phones never render it.

The canvas sizes, world aspect rule and pointer mapping are the same code as on phones. Pointer
coordinates go through the arena box (`arcadeWorldPoint`), so a bigger box maps to the same world.

## How the controls work

- **Mouse.** Every game already takes pointer events (taps are clicks, drags are mouse drags, swipes
  are a quick drag), so every game plays with a mouse alone. No game uses a long press. Double-tap
  (Tessellate's flip, Integer Pyramid's send-back) works as a double-click. The only multi-touch
  gestures are Pinball's two flippers (it already had keys) and Tempo's chords; see *Decisions for Joe*.
  Rally steers by hovering as well as dragging. That is existing behaviour, left as it is.
- **Keys** (`useGameKeys` in `src/lib/desktop.ts`) call the very handlers the on-screen controls and
  gestures call:
  - arcade keys push the same payloads into the same queue or "wanted" ref, which the 60 Hz loop records
    on the next tick, exactly as it does a tap;
  - held direction keys move a virtual finger a fixed number of world px a tick through the same
    absolute-position drag input (Breaker, Rally, Wavefront, Tilt, Steady);
  - aimed throws (Swish, Flightpath, Coral Pop) nudge a virtual drag vector, drawn by the same aim
    preview, and throw it through the same launch function as a lifted finger;
  - puzzles call the same button handlers (Undo, Reset, Enter, digit and letter keys), under the same
    disabled and locked guards.
  So timing, input logs, replays and scores are unchanged. Keys are ignored while typing in a text field
  (chat), with Ctrl, Alt or Cmd held, for synthetic events, and inside intro demos (`GameKeysOff`).
  Leaving the window releases any held key, so a key can't stick the way a finger never does.
- **Pause / Esc.** No game has a pause (the room clock is shared), so Esc pauses nothing. Where a game
  has a "clear" or "cancel" action, Esc does that instead (Nucleus, Roundabout, Gemstone, Swish, Hot Floor).
- **Cursors.** Gemstone and Ball Tracker show a white ring cursor (`KeyCursor`, display only) once an
  arrow key moves it, and Safe Cracker outlines the drum the arrows turn. None of these ever shows on a
  phone.
- **Every game has keys** (Joe, 20 Nov 2026; built 21 Nov 2026). The board games whose stage takes only taps and
  drags (Counterweight, Tessellate, Don't Break the Chain, Chroma Lines, Lamplighter, Mosaic, Ascend, Matchmaker,
  Pipeline, Shikaku, Swapword, Tents and Trees, Lookout, and Bonk, Pull! and Flash) read their keys through one piece,
  `BoardKeys` (`src/components/puzzles/KeyCursor.tsx`, spec per game `BOARD_KEYS` in `src/lib/desktopKeys.ts`, engine
  `src/lib/gameFrame/boardKeys.ts`): the arrows move a white ring between the board's own pieces (spatial navigation:
  the nearest piece that way), and Space presses there with the very pointer and click events a mouse sends at that
  spot, so the board's own handlers run as for a click; held Space is a held button (a drag as the ring moves; gold
  while held). Bonk presses the centre of a hole's cell, Pull! at a crosshair, Flash its one target. Tenfall and Cue
  Ball need their run's state, so their stages pass their own queue or `send` to `src/lib/gameFrame/stageKeys.ts`
  (Tenfall one `useGameKeys` line in `src/puzzles/tenDrop.tsx`, Cue Ball the `keys` prop in `src/puzzles/pool.tsx`).
  Nothing listens until the game's controls are Keyboard (the default on a computer; Mouse turns it off), and a
  locked board takes no press (it takes no pointer).

## Control map

*Mouse* says how each touch gesture is done. *Keys* is empty where the game is mouse-only, with the
reason given. "Practice" marks games retired to practice.

### Arcade

| Game (id) | Mouse | Keys |
| --- | --- | --- |
| Ball Tracker (`balltrack`) | Click a tile to turn it | ← → ↑ ↓ / WASD move a cursor; Space or Enter turns the tile |
| Breaker (`breaker`) | Drag the paddle; quick click fires a held power-up | ← → / A D move the paddle (7 px a tick); Space fires the power-up |
| Coral Pop (`bubble`) | Drag to aim, release to shoot | Arrows / WASD aim (Shift: fine); Space or Enter shoots |
| Fission (`burst`) | Click the arena to fire; hold the ◀ ▶ buttons | ← → / A D hold to move; Space fires |
| Flightpath (`bullseye`) | Drag to aim, release to shoot | Arrows / WASD aim (Shift: fine); Space or Enter shoots |
| Gemstone (`matchup`) | Click a gem then a neighbour, or drag onto it | Arrows / WASD move a cursor; Space or Enter picks; an arrow with a gem picked swaps it that way; Esc drops the pick |
| Grappler (`swing`) | Hold to grapple, release to let go; drag up or down while holding to reel | Hold Space to grapple, let go to release; ↑ ↓ / W S reel while held |
| High Rise (`skyline`) | Click to drop | Space, ↓ or S drops |
| Hover (`hover`) | Click to flap | Space, ↑ or W flaps |
| Home Run (`homerun`) | homerunRev 4 (3 Nov 2026): click a spot on the field before the pitch, then click anywhere to swing as the ring closes on the ball (rev 1–3: drag through the ball; rev 3 also Contact or Power) | Space = swing (homerunRev 4; the spot stays a click); rev 3: C or 1 = Contact, P or 2 = Power, the swing a mouse drag |
| Spacewalk (`cross`; was Jaywalk) | Drag-flick up, down, left or right | ← → ↑ ↓ / WASD step |
| Meteor (`snake`) | Drag-flick to turn | ← → ↑ ↓ / WASD turn |
| Orbit (`orbit`) | Click to release; SET CHECKPOINT button | Space releases; C sets a checkpoint (when the button shows) |
| Pinball (`pinball`) | Hold the left or right half (one flipper at a time) | ← or Z left flipper, → or M right flipper, both at once (existing) |
| Rainbow Bridge (`inkbridge`) | Drag to draw; the four buttons | Mouse draws. Enter or Space = Release, Z or Backspace = Undo, R = Reset, D = Drop again |
| Rally (`rally`) | Drag (or hover) to move the paddle | ← → / A D move the paddle (7 px a tick) |
| Roofbound (`flip`) | Click to flip | Space, ↑ or W flips |
| Scrumper (`snip`) | Drag across a rope to cut | None: cutting is an aimed stroke, and a key cut would be aim assist |
| Slice (`slice`) | Drag across the discs | None: a slice is an aimed freehand stroke |
| Swish (`bintoss`) | Drag to aim, release to throw (release on the bottom strip cancels) | Arrows / WASD aim (Shift: fine); Space or Enter throws; Esc hides the aim |
| Tempo (`beat`) | Click a lane (hold for hold notes; flick sideways on swipe notes) | D F J K the lanes (D F Space J K on five; hold a key for a hold note), ← → flick the lane last pressed, Enter fever (Joe, 16 Nov 2026) |
| Tilt (`tilt`) | Drag sideways to tilt | ← → / A D tilt (a virtual drag, 4 px a tick) |
| Top Bins (`freekick`, freekickRev 4) | Drag from the ball with the mouse to draw the shot (where it ends is the target, its bend the curl), hold the power bar and let go to strike | ← → ↑ ↓ nudge the drawn shot's target (20 cm, Shift 5 cm; with nothing drawn the first press aims at the goal's centre); A D its curl left / right (10 a press); hold Space for the power meter, let go to strike. freekickRev 3: click the goal to aim, drag sideways to curl, the same keys. Revisions 1–2 (a drawn stroke): mouse only |
| Wavefront (`wavefront`) | Drag in the bottom quarter to move | ← → / A D move (6 px a tick) |
| Curl Champ (`curling`) | Drag the target; drag the stone sideways to slide it; In / Out buttons; curlRev 4: click or drag on the power bar (right) to set the weight, then the Throw button (curlRev 1–3: drag up to throw, its speed the weight); rub left or right of a moving stone to brush | ← → ↑ ↓ move the target (Shift: further); A D slide the stone; I / O the turn; − / + set the weight on the power bar (from the draw zone's mark the first time; Shift: 50; curlRev 3 the meter), Enter throws it (curlRev 1 and 2: Enter throws a draw weight); while a stone travels ← → brush its left / right, S carries it |
| Cue Ball (`pool`) | Drag anywhere to turn the cue; pull the power bar left and let go; the spin ball | ← → turn the aim (Shift: a tenth as far); ↑ ↓ set the power on the bar; W A S D move the spin dot; Space shoots (Joe, 21 Nov 2026) |
| Iron Wall (`bastion`; was Bastion) | Drag to aim (the crosshair 120 px above the thumb), lift to fire, swipe down to reload, tap for the fast reload | the mouse aims, click fires, R reloads, Space is the fast-reload tap (unstamped rounds: ← → / A D rotate) |
| Dual (`dual`, practice) | Click the left or right half | ← / A / F left, → / D / J right |
| Hot Floor (`hotfloor`, practice) | Click tiles and the drawn buttons | Mouse for tiles. Enter or G = Go, Z or Backspace = Undo, C or Esc = Clear |
| Junction (`junction`, practice) | Click an approach | Rev 1: ← → ↑ ↓ / WASD. Rev 2: 1–8 for the eight lights, once built |
| Moon Climb (`ricochet`) | Click to leap (on a lantern, the side clicked) | Space, ↑ or W; ← / A and → / D leap off a lantern that way |
| Rooftop Run (`rooftop`, practice) | Drag-flick | ← → ↑ ↓ / WASD |
| Steady (`steady`, practice) | Press and drag | Hold ← → / A D to steer (4 px a tick) |
| Swerve (`swerve`, practice) | Click the left or right half | ← → / A D |

### Engine games on the arcade stage

| Game (id) | Mouse | Keys |
| --- | --- | --- |
| Letterfall (`wordfall`, Word) | Click tiles; Enter box/button | Mouse for tiles. Enter or Space = Enter. Typing letters is not mapped, because several touching tiles can share a letter |
| Mixed Signals (`stroop`, Attention) | Click a lane, flick down to drop; ◀ ▼ ▶ pad | ← → / A D move, ↓ / S drops (the pad's own buttons) |
| Bonk (`whack`, Speed) | Click a hole | 1 2 3 4 / Q W E R / A S D F / Z X C V: one key a hole, row by row (Joe, 21 Nov 2026) |
| Pull! (`clayshoot`, Speed) | Click a clay | ← → ↑ ↓ / WASD move a crosshair (held keys speed up); Space or Enter shoots at it (Joe, 21 Nov 2026) |
| Tenfall (`tendrop`, Speed) | Click a falling tile | 1 2 3 4 tap that column's lowest tile (21 Nov 2026) |

### Word

| Game (id) | Mouse | Keys |
| --- | --- | --- |
| Cryptogrid (`codeword`) | Click a square, then a letter | A–Z type the letter; Backspace or Delete = Clear; Enter = Next empty |
| Forage (`wordhunt`) | Drag or click a path | A–Z add the first touching cell with that letter (anywhere to start); Backspace steps back; Enter submits |
| Interlock (`tilegrid`) | Click a tray tile, then a cell | A–Z pick or unpick the first tray tile with that letter (click a cell to place it); Enter = Done |
| Lookout (`wordsearch`) | Drag a line | ← → ↑ ↓ / WASD move the board cursor; hold Space and move to trace a word, let go to check it; Enter = Done |
| Nucleus (`wordsmith`) | Click tiles; Shuffle / Clear / Enter | A–Z tap the first unused tile with that letter; Backspace takes the last off; Esc clears; Enter enters |
| Roundabout (`letterwheel`) | Drag or click wheel letters | A–Z add the first unused letter; Backspace steps back; Esc clears; Enter checks the word; Space shuffles |
| Slider (`wordslide`) | Drag a row or column; the padlock | Z or Backspace = Undo, R = Reset |
| Strikeout (`strikeout`) | Click keypad letters | A–Z press the letter; Backspace = Delete/Back; Enter = Solve |
| Swapword (`swapword`) | Click two tiles, or drag one onto another | ← → ↑ ↓ / WASD move the board cursor; Space picks a tile, Space on another swaps |

### Number

| Game (id) | Mouse | Keys |
| --- | --- | --- |
| Ballpark (`numline`) | Drag or click the line; Place | ← → / A D move the marker 1 % of the line (Shift: 0.1 %); the first press centres it; Enter = Place; 1–4 pick a mark’s name (ballparkRev 3) |
| Brimful (`measure`) | Click jugs; Fill/Empty; Reset | 1–9 pick jug n; F = Fill, E = Empty; R = Reset |
| Checkout (`checkout`) | Click wedges and ring buttons; Undo; Throw | Z or Backspace = Undo; Enter = Throw (wedges and rings by mouse) |
| Counterweight (`balance`) | Click a weight, then a notch | ← → ↑ ↓ / WASD move between the weights and the notches; Space picks, Space places |
| Exact (`target`) | Click tiles and operators; Undo / Reset / Lock | 1–6 pick tile n; + − × ÷ (also * x /) the operator; Z or Backspace = Undo; R = Reset; Enter = Lock |
| Integer Pyramid (`numpyramid`) | Drag or click tiles to cells; double-click sends one back | Enter = Skip |
| Operator (`equation`) | Click operators and slots; Next | + − × ÷ (also * x /) fill the next slot; Backspace clears the last slot; Enter = Next/Submit |
| Trail (`trail`) | Drag or click the path; Undo / Reset | Z or Backspace = Undo; R = Reset |
| Tenfall (`tendrop`) | See the engine games | |

### Speed

| Game (id) | Mouse | Keys |
| --- | --- | --- |
| Ascend (`numhunt`) | Click the numbers in order | ← → ↑ ↓ / WASD move a ring to the nearest disc that way; Space taps it (no key taps "the next number": finding it stays the game; Joe, 21 Nov 2026) |
| Bang On (`stopwatch`) | Click to stop | None: a decision for Joe (below) |
| Don't Break the Chain (`chain`) | Click the nodes | ← → ↑ ↓ / WASD move the board cursor; Space taps |
| Flash (`reaction`) | Click the arena | Space or Enter taps (Joe, 21 Nov 2026) |
| Bonk, Pull! | See the engine games | |

### Attention

| Game (id) | Mouse | Keys |
| --- | --- | --- |
| Double Take (`spotdiff`) | Click differences; Next picture | Enter or N = Next picture |
| Eagle Eye (`symscan`) | Click cells; Submit | Enter = Submit |
| Labyrinth (`maze`) | Drag on the board, or the arrow pad | ← → ↑ ↓ / WASD press the pad's arrows (held keys repeat as a held button does) |
| Matchmaker (`pairmatch`) | Click cards | ← → ↑ ↓ / WASD move the board cursor; Space turns a card |
| Tally (`countup`) | Click the keypad | 0–9 type; Backspace deletes; Enter enters |
| Mixed Signals | See the engine games | |

### Pattern

| Game (id) | Mouse | Keys |
| --- | --- | --- |
| Chroma Lines (`flow`) | Drag paths | ← → ↑ ↓ / WASD move the board cursor; hold Space on a dot (or a line's end) and move to draw |
| Gridlock (`unblock`) | Drag blocks; Undo / Reset | Z or Backspace = Undo; R = Reset |
| Heave (`push`) | Drag-flick, or the arrow pad | ← → ↑ ↓ / WASD the pad's arrows; Z or Backspace = Undo; R = Reset |
| Gradient (`tiles`; Jumbled until 27 Oct 2026) | Click two tiles to swap them, or drag one onto the other (tilesRev 4+; older rounds slid a tile into the gap) | Esc lets go of a picked tile (`DESKTOP_KEYS`); the old slide keys (← → ↑ ↓ / WASD, Z or Backspace = Undo, R = Reset) were for the slide rounds |
| Lightbender (`laser`) | Click to place/flip, drag to move; tray; Fire | M / S pick mirror / splitter; Enter or Space = Fire; Z or Backspace = Undo; R = Reset |
| Pipeline (`pipes`) | Click a tile to turn it (right-click turns back) | ← → ↑ ↓ / WASD move the board cursor; Space turns, Shift + Space turns back |
| Skid (`iceslide`) | Drag-flick, or the arrow pad | ← → ↑ ↓ / WASD the pad's arrows; Z or Backspace = Undo; R = Reset |
| Tessellate (`blockparty`) | Drag pieces; click rotates; double-click flips | ← → ↑ ↓ / WASD move between the tray's pieces and the board's squares; Space turns (twice quickly: flips); hold Space and move to carry a piece, let go to drop it; Z undo, R reset |
| One Match (`onematch`) | Drag and release on a bomb, or click to trace and again to light. Click a turntable to rotate | Arrows trace rows and columns. R rotates. Enter or Space lights the selection or advances a finished board. Esc cancels |
| Landing Lights (`landing`) | Click a plane to preview, click again to commit, drag to take a detour | Arrows choose a plane, Enter or Space commits, Esc dismisses the preview |
| Tight Fit (`tightfit`) | Drag to roll, click a side to spin, hold the charge button to accelerate | Arrows roll, Q and E spin, hold Space to charge |
| Topsy-Turvy (`gravity`) | The arrow pad | ← → ↑ ↓ / WASD the pad's arrows; Z or Backspace = Undo; R = Reset |
| Turntable (`rings`) | Click a ring; ↺ ↻ (hold to look, let go to turn) | 1–6 or ↑ ↓ / W S select a ring; hold ← → / A D to look, let go to turn it |

### Logic

| Game (id) | Mouse | Keys |
| --- | --- | --- |
| Blackout (`lightsout`) | Click cells; Undo / Reset | Z or Backspace = Undo; R = Reset |
| Bomb Defusal (`bomb`) | Click wires and buttons; Defuse / Reset | 1–9 cut wire n; A / B the buttons; Enter = Defuse; R = Reset |
| Box Six (`sudoku`) | Click a cell, then a digit; Pencil; Clear | ← → ↑ ↓ / WASD move the selection; 1–6 the digit; Backspace or Delete = Clear; P = Pencil |
| Loopline (`fences`) | Click an edge: line, ✕, clear; drag along edges to draw several | Mouse only (wide layout) |
| Regions (`fillomino`) | Click a number on the pad, then click or drag squares; the eraser clears | 1–9 pick the number; 0, E, Backspace or Delete the eraser; ← → ↑ ↓ move a cursor, Enter or Space apply |
| Island Link (`bridges`) | Drag from island to island: one bridge, two, none | Mouse only (wide layout) |
| Kakuro (`kakuro`) | Click a square, then a digit; Pencil; Clear | ← → ↑ ↓ move between white squares; 1–9 the digit; Backspace or Delete = Clear; P = Pencil |
| Colour Flood (`flood`) | Click a colour pot | 1–5 the pots, left to right |
| Hanoi (`tower`) | Click pegs; Undo / Reset | 1–3 the pegs; Z or Backspace = Undo; R = Reset |
| Lamplighter (`lightup`) | Click cells | ← → ↑ ↓ / WASD move the board cursor; Space places, marks, clears |
| Mosaic (`nonogram`) | Click cells | ← → ↑ ↓ / WASD move the board cursor; Space fills, crosses, clears; hold Space and move to paint |
| Polypotions (`tubes`) | Click flasks; Undo / Reset | 1–9 and 0 the ten flasks; Z or Backspace = Undo; R = Reset |
| Safe Cracker (`safe`) | ▲ ▼ buttons or flicks; Try | ← → / A D pick a drum (outlined); ↑ ↓ / W S turn it; Enter = Try |
| Shikaku (`shikaku`) | Drag rectangles | ← → ↑ ↓ / WASD move the board cursor; hold Space and move to draw a rectangle; Space on one removes it |
| Tents and Trees (`tents`) | Click cells | ← → ↑ ↓ / WASD move the board cursor; Space places a tent, grass, clears |
| Dig (`dig`, practice) | Drag to dig | None |

## The Cabinet (polish plan B1, 21 Nov 2026)

A computer's live arcade round outside a room (`ARENA_CABINET_LEFT`, `src/lib/gameFrame/arena.ts`; off until Joe
approves desktop-geometry-check's K18 lines): the identical world at its largest uniform scale, centred between two
panels that open onto the game's own scenery (no fade). Left (`[data-arena-panel-left]`, 280 px): the game's head, the
big score (this run's own running score, the sim's, read through `src/lib/rated/liveScore.ts` once a second), the
timer, the best and stars, and "This run" (the board's DOM status pills, where it has them). Right (`[data-arena-panel]`,
320 px): the goal, the next challenges (practice) and the controls as key chips with the Keyboard / Mouse choice. Navy
cards (`.cab-card`) with one edge in the game's arcade group colour (`--cab-edge`; cyan for the engine games). Sideways
tablets, rooms (the room panel is the right panel there) and a turned board keep the one panel, and so does
any window where the left panel would draw the world smaller than the single panel does (`cabinetFits`, Joe 22 Nov
2026: the Cabinet never draws a game smaller than before; read before paint and on every resize). Nothing here
reaches a sim, an input or a score.

Not built (Joe, 22 Nov 2026): **Blockzone's own cabinet** (the plan's B2: Next and the stats beside the well, drawn as
scene) is dropped for now: it needs `blockfallScene` and the world's own drawing changed, not only `bfLayout`.
**Puzzles in two columns** (B3) waits: a right controls column inside today's puzzle column (at most 960 px; 765 px at
900 px tall, pinned by desktop-geometry-check) would make every board smaller, so puzzles keep one column on computers.

### The canvas HUD in the panel (`ARENA_HUD_IN_PANEL`, on since 27 Nov 2026)

The HUD painters already skip drawing when `hudInWorld()` is false (`src/lib/arcade/hudPlacement.ts`), but nothing
carries their values to the panel, so the flag stays off (Joe, 21 Nov 2026) until this channel is in:

1. `hudPlacement.ts`: a per-draw list, `noteHud(item: { label: string; value: string; gold?: boolean; main?: boolean })`,
   cleared by `withHudInWorld` at the start of each draw and read after it with `takeHud()`.
2. Each painter records before it returns early when `!hudInWorld()`:
   - `retroHud(ctx, worldW, main, side)`: `main` as `{ label: "", value: main.text, main: true }`, each side item as
     `{ label: "", value: item.text }` (Retro readouts are one string, e.g. "WAVE 2 OF 5");
   - `drawActionHud(ctx, width, rows)`: every chip of every row, `{ label: chip.label, value: chip.value, gold: chip.gold }`;
   - `drawHudPillRow` and `drawHudTextPillRow`: each pill `{ label, value }`;
   - the cards' `drawChip(ctx, x, y, label, value, { gold })`: `{ label, value, gold }`;
   - `drawHudPill` (single pill: Ball Tracker, Coral Pop, Rainbow Bridge, Gemstone, Orbit, Tilt call it directly) does
     not honour the flag today; it needs the same early return and record.
3. `ArcadeCanvasStage`, after its `withHudInWorld(false, draw)`: publish `takeHud()` to a tiny store beside
   `liveScore.ts` (at most 4 times a second, only when the list changed).
4. `ArenaGamePanel`'s "This run" card (P4's) lists the store's items (label left, value right; `main` items as the big
   line), then the flag goes on in a small follow-up PR.

Done (27 Nov 2026, P4): A3's channel (items 1–3) is in; the panel lists the store's items (`HudRows` in
`ArenaGamePanel.tsx`: the Cabinet's "This run" card, and the single panel's status block, in a room too; the run's
main count first and larger, a Retro readout on its own line, gold values in gold), only while the flag is on, so each
value shows once. Eleven active arcade stages run their own frame loop rather than ArcadeCanvasStage's (Breaker, Tempo,
Hover, Rally, Meteor, Pinball, Spacewalk, High Rise, Coral Pop, Gemstone, Ball Tracker); each wraps its world's draw in
`useArenaHudDraw()` (`src/lib/gameFrame/arenaHud.ts`), which does what ArcadeCanvasStage does round its draw: the
painters skip the world on the arena only, and the values go to the store. Phones, tablets upright, intro demos,
reveals, replays and every check's render draw exactly as before (the flag is read only inside a live stage's draw on
the arena). Since the desktop size PR 1 (27 Nov 2026) Ball Tracker's strip above its board, Blockzone's speed and
Gemstone's goals panel go to the side panel too (below).

Games whose HUD is drawn some other way and would keep it in the world: Rainbow Bridge, Curl Champ, Top Bins, Home Run,
Crazy Golf, Cue Ball (its upright strip), Apex; Tenfall, Bonk and Pull! have DOM HUDs, already mirrored in "This run".

## Desktop size, PR 1 (27 Nov 2026): full screen, hidden panels, the HUD row given back

### Full screen and hiding the panels (`src/lib/gameFrame/screenMode.ts`, `ArenaScreenTools.tsx`)

- **Full screen**: on the arena's live round (a computer, or a sideways tablet), a button in the screen's top right corner
  and the **F** key; **Esc** leaves it (the browser's own). The browser's Fullscreen API on the whole page, offered
  wherever the browser has one and never on an iPhone (its Safari has no page full screen); Android phones have it as a
  "Full screen" switch in the game menu. Remembered on the device (`duelz-fullscreen:v1`): a player who left it on is
  put back into full screen by their next click or key on a game screen (browsers allow it from one only); leaving it
  any way turns the choice off.
- **Hidden panels**: the **H** key and the "Hide panels" button hide the rail and every side panel (the Cabinet's two,
  the single panel, a room's panel) during play; the same key or button brings them back (kept for the visit). With
  them hidden the world takes the whole screen at its largest uniform scale, each game draws its own HUD in the world
  again (the panel that listed it is gone) and the timer moves to the corner beside the buttons.
- F and H are shortcuts only where the game doesn't use the letter: checked after the game's own key listeners have run
  (`defaultPrevented`), so Minefield's F (Reveal / Flag), Tempo's F lane and the six word games that type letters keep
  them (the buttons work there). DesktopControlsHint names F and H only where they work.

### The HUD row given back (`src/lib/gameFrame/hudBands.ts`)

With the HUD's values in the panel, the strip each arcade game kept for its HUD holds only backdrop on a computer.
ArcadeArenaSlot sizes the world as if that strip were not there and draws it that much higher, the strip above the
slot's clip, so the board grows; the world, its drawing and its pointer mapping (the arena element's own box) are
unchanged. Only the arena's live round, with the panels showing (hidden panels draw the whole world, HUD and all).
Phones, tablets upright, intros, demos, reveals and replays draw the whole world as before.

With a band cut, the shared success layer's frame effects (the flash, the edge and neon frames, the arena glow, the
colour sweep, the border bulbs and the miss pulse) follow the visible edge and are clipped to it, as the world's edge
clips them everywhere else (`withArcadeFxInset` in arcadeFx.renderer.ts, set by ArcadeCanvasStage and the own-loop
stages' HUD wrapper from the same rule as the slot, `hudCut`). Particles, rings, pops and banners keep their places.

Each band is measured, not reckoned (28 Nov 2026, hud-bands-check): every recorded run of the game on the stamps it is
dealt on, and bot runs at every level, are drawn twice a second, effects playing as on screen, by the game's own
renderer at the tablet's and the computer's arena sizes; the band is 3 units inside the highest draw seen (the lowest,
for a foot band).

| Game | Cut from the top (world units) | Cut from the foot | The nearest draw |
|---|---|---|---|
| Meteor | 20 | | a star's pop (23.9); the board from 44 |
| Breaker | 28 | | the ball's glow and a brick's burst (31.1) |
| Pinball | none since `pinRev 12` (was 20) | | the taller table's arch starts at 10 |
| Gemstone | | 88 | the PAR SMASHED! banner (91.7 from the foot); its goals panel goes to the side panel |
| Tilt | 75 | 175 | a marble's success burst (78.6); the table under the disc (190.2 from the foot) |
| Mahjong | 39 | | a matched pair's lift (42.3) |

Measured and left whole: Rally (the ball's glow, the pads), Tempo (hold-note tails come in from the top), Coral Pop (its
rock ledge), Roofbound (the runner and its crash shards), Grappler (the canopy, the darkness, the streak meter),
Spacewalk and Minefield (their success effects) and Gemstone's top (the success flash) reach the world's top;
Blockzone's well glow (18) and Thirteen's cards (15.6) leave too little to cut; Free Cell, Summit and Five Hands drag a
card wherever the pointer goes. Never cut: Hover, Wavefront, Orbit, Rainbow Bridge and Moon Climb (play reaches the
world's top), High Rise (its crane's cable), Iron Wall (the crosshair goes anywhere), Fission (its lives ships at the
very top) and Ball Tracker's world (its marble queue); Ball Tracker's strip above the board goes instead. Each band
names the stamps it was measured on and hud-bands-check fails when a level is dealt on another, so a new stamp is
measured again before it can be cut.

Into the panel too: **Ball Tracker's strip** (not drawn; its pills note their figures inside the frame's draw, the
board taking its 36 px), **Blockzone's speed** ("Speed 1/6"; it sits beside the well, so the board gains no height from
it) and **Gemstone's goals panel** (Ice, Treasure, Big lines and each goal by its gem's shape, its count or a tick; its
strip under the board given back). A long list (Gemstone's) is two columns of smaller rows.

## Desktop size, PR 2 (28 Nov 2026): the landscape board, Meteor first

### The setting (`src/lib/gameFrame/landscape.ts`)

A computer setting, per game, off by default: **Board: Upright | Landscape** in the arena's Controls card (or its
Controls tab) and **Landscape board** in the game menu, for a game whose desktop entry (`desktopModes.ts`) has a
`landscape` field; today Meteor (`landscape: { keys: "all" }`), Crazy Golf and Orbit (`landscape: {}`, no turning keys). Kept on the device (`duelz-landscape:v1`, the ids
switched on). Computers only: PhoneShell turns a board only on the desktop layout's game screen, never a phone or a
tablet (a sideways tablet keeps the upright arena), and only while the round is live (intros, reveals and replays stay
upright). Allowed in every mode (practice, rooms, the Daily, challenges, rated play, tournaments): it changes nothing
anyone else sees.

### What turns (presentation and input mapping only)

The game's own world, the same size (Meteor's 15 × 28 board in its 468 × 868 world), drawn turned 90° clockwise in the
`rotate` mode's rotor, as Cue Ball's table; no new board, deal, rule or stamp.

- **Keys:** `useGameKeys` turns the direction keys the entry names (Meteor: the arrows and WASD) back to the world, so a
  key pressed for a screen direction moves the comet that way on screen. The intro, the controls hint and the Controls
  card name the arrows as they work on the turned board (`screenKeys`).
- **Swipes and the mouse:** a swipe's screen movement goes back through `arenaDelta` before Meteor reads it
  (`snakeTurnOfSwipe`, `src/lib/arcade/snakeTurns.ts`, the one mapping the stage and the check share); the canvas is sized
  from the arena's own box (`arenaSize`).
- **Text is never drawn rotated:** while turned, the stage draws inside `withUprightText` (`src/lib/arcade/uprightText.ts`),
  which turns every text back about its own ink centre, whoever paints it (the Retro pops, the success layer's pops and
  banners). The HUD is never drawn in a turned world: its values stay in the panel, and with the panels hidden they show
  in the corner under the timer (`ArenaScreenTools` FocusHud).
- **One panel of the Cabinet's cards:** a turned board has no Cabinet left panel (the board takes the width), so its one
  panel stacks the Cabinet's glowing cards in one column (ArenaGamePanel `cards`, PhoneShell's `cardColumn`, the game's
  group colour on their edge): the game, Score with this run, Goal, Controls, then Next challenges. The Board choice is
  the Controls card's first row, on screen without scrolling at 1366x768 (one tap back to upright; landscape-check). In a
  room the room panel is unchanged.
- **No HUD band on a turned board,** so the world's own top row (Meteor's world units 0 to 44, `SNAKE_BOARD_Y`, where its
  HUD sits on a phone) shows along the board's right edge, empty while the HUD is in the panel: about 61 px wide at
  1920x1080. Upright, PR 1's band cut hides it; a turned board may not declare a band (arena-world-check, Joe's approval
  of 28 Nov 2026), so cutting it there would need that rule changed. The scenery runs to the screen's edges past it (the
  turned view's `boxTop`).
- **Its own width cap, 1,200 px** (`[data-landscape-board]`, desktop-layout.css; Cue Ball keeps 1,000 px), so a turned
  board is never smaller than the upright one: Meteor's scale turned against upright is 1.20 against 1.04 at 1440x900,
  1.12 against 0.88 at 1366x768 and 1.38 against 1.25 at 1920x1080 (1,000 px gave 1.15 there, smaller than upright).

Frame times, Meteor at 1920x1080 (28 Nov 2026; practice on a warmed dev server, headless Chromium, the mean frame of three
6 s plays with arrow turns every 300 ms; arcade-play-check's desktop limit is 18.3 ms at DPR 1):

| DPR 1 | panels shown | panels hidden |
|---|---|---|
| Upright | 16.7, 16.7, 16.7 ms | 16.7, 16.7, 16.7 ms |
| Turned, cap 1,000 | 16.7, 16.7, 16.8 ms | 16.7, 16.7, 16.7 ms |
| Turned, cap 1,200 | 16.7, 16.7, 16.7 ms | 16.7, 16.7, 16.7 ms |
| Turned, cap 1,400 | 16.7, 16.7, 16.7 ms | 16.7, 16.7, 16.8 ms |

At DPR 2 this container draws in software and runs under 60 fps even upright, so those figures only compare: upright 32.6
to 36.1 ms shown, 30.7 to 31.2 hidden; turned 1,000 px 22.6 to 23.4; 1,200 px 28.3 to 30.5 (no heavier than upright);
1,400 px 34.2 to 38.3 (as heavy as upright or heavier). Earlier, at 1440x900 with arcade-play-check `--desktop`: upright 16.7
and 16.9 ms, turned 16.7 and 16.7 ms.

### The proofs (`scripts/landscape-check.ts`)

1. The setting: offered by Meteor alone, off on a fresh device, kept per game; computers and live rounds only; no band;
   the HUD out of the world; the stage maps through the shared functions.
2. Recorded runs replay identically with landscape on: 36 recorded Meteor runs (replay-runs.json, retro-demos.json,
   d5-levels-legacy.json.gz: every revision and level there), each turn made as the landscape player would (the screen
   key, WASD or swipe that moves that way on the turned board), through the stage's own mapping: the same bytes as
   recorded and the stored score.
3. The same intended moves give byte-identical input logs: 300 seeded scripts of turns by arrows, WASD and swipes, made
   upright and turned, encode to the same bytes and end state.
4. No text drawn rotated: every text in 240 turned frames of a recorded run (its pops) reads upright on screen, no HUD
   text in the world; with no turn the wrapper draws the same pixels.
5. The real stage in Chromium: off by default; the Board choice turns it and back; at 1440x900, 1366x768 and 1920x1080
   the screen's arrows, WASD and mouse swipes queue the world turns the upright board queues for the same intended
   moves, the turned board is never smaller than the upright one, panels shown or hidden, and its panel is the Cabinet's
   cards with the Upright choice on screen; a phone and a sideways tablet with landscape stored on are never turned.

The brief's third proof, arcade-self-replay-check staying green, is that check's own run.

### Only the geometry turns: sprites with an obvious up stay upright (Joe, 29 Nov 2026; every turned game)

A turned board turns the gameplay geometry (the course, paths, flight lines). Everything else reads upright: all text and
numbers (`uprightText.ts`, as before) and anything with an obvious "up" that is not play geometry (characters and figures,
icons, signs, meters, buttons, badges, HUD elements drawn in the world), which `src/lib/arcade/uprightSprites.ts` turns back
about its own anchor (`withUprightSprites` set by the stage for one draw; `uprightSprite(ctx, cx, cy, draw)` around a
sprite; `figureStance` for a figure that follows a line). Hit areas and play are unchanged; nothing is drawn differently
with no turn (landscape-check section 11, which fails with the turn-back removed). Per game, what is re-oriented, and what
is deliberately left turned:

- **Crazy Golf:** re-oriented: the cup flag (pole, pennant), the castle gatehouse's roof flag and the towers' pennants and the
  gate arch's pennant (legacy courses), the Captain (head up on screen beside the ball, mirrored for a shot to the screen's
  left; the ball and the aim line are where they were), the power pill's backing (earlier) and every text. Left turned
  (course geometry or no up): the course, walls, ramps and chevrons, windmill house and sails, tunnels, loops, bridges, water,
  sand, boulders, planters, the ball and the rubber band.
- **Meteor:** re-oriented: the CRT's scanlines (they run across the world so they stay horizontal on the turned screen; every
  Retro screen draws them through `retroScreen`) and every text. Left turned: the comet's path and head, the stars, the
  wormholes (symmetric), the lit rocks (their light and their 2 x 1 footprints are part of the board's geometry, and rocks
  must agree with each other), the lanes and grid.
- **Orbit (PR 3c):** re-oriented: the fuel meter (not drawn in the world; its level is the panel's Fuel row, the corner
  under the timer with the panels hidden), the canvas HUD pills (the panel), SET CHECKPOINT (an upright button under the board,
  outside the rotor), and every text ("PERFECT ORBIT", "RESPAWN", the pops). Left turned (the flight's geometry): the planets
  and their orbit rings, the rocket with its flame and trail (they follow the flight), stardust, belts' rocks, black holes,
  moons, the starfield.

### Orbit on the landscape board (lane F, PR 3c, 29 Nov 2026; Joe: yes, 29 Nov 2026)

`orbit: { mode: "tall", landscape: {} }`: offered with **no turning keys**. Orbit's inputs carry no direction: any press on the
board releases the rocket (the pointer's point is never read), Space the same, C or the held SET CHECKPOINT button (450 ms) a
checkpoint, so Space and C are as before. Same course, view (450 × 862), deal, rules and scoring; presentation and input mapping only.

- **Inputs:** one pure module, `src/lib/arcade/orbitInputs.ts` (`orbitPointerPayload`, `orbitKeyAction`, `orbitCheckpointPayload`),
  called by the stage and landscape-check.
- **SET CHECKPOINT:** the stage's new `turnedFooter` prop (ArcadeCanvasStage, used only while the world is turned) draws it as
  the usual 44 px upright button row under the board, outside the rotor; the corner overlay's button is for the upright board.
- **Fuel:** `drawFuelMeter` draws nothing in a turned world (`spriteTurn() !== 0`); its level is noted for the panel (`Fuel 42%`,
  gold at a quarter or less; `noteHud`), the words of a dry tank are drawn as ever. A graphical bar in the panel (as the phone's
  meter) is a lane A line, proposed separately: a `bar` field on the HUD item and a few lines in ArenaGamePanel's `HudRows`.
- **The HUD** is never drawn in a turned world, even with the panels hidden (ArcadeCanvasStage `hudOutWhenTurned`, opt-in; its
  values go to the panel or the corner). **Text** is drawn upright (`withUprightText`, `withUprightSprites` set for the draw).
- **No HUD band:** Orbit has none.
- **Scale** (CSS px per world unit, upright to turned): 1366×768 0.87 to 1.12 (panels shown), 0.87 to 1.39 (hidden); 1440×900
  1.04 to 1.20 in the proof's run; 1920×1080 1.23 to 1.39. A phone (375×667, 0.69) is not turned.
- **Frame times** (29 Nov 2026, this container, headless Chromium, mean frame of 6 s plays, three runs): DPR 1 upright 16.6 ms,
  turned 16.6 to 16.8 ms at 1920×1080 and 1440×900, panels shown or hidden; DPR 2 (software here) upright 16.6 to 18.0,
  turned 16.6 to 18.9.
- **Proofs** (`landscape-check` sections 12 to 16): 12. the setting, and that Space and C are listed and sent as before;
  13. **34 recorded runs** (replay-runs.json, d5-levels-legacy.json.gz: every revision and level there; 981 taps, 33
  checkpoints), each event made as a landscape player would (a press at any point of the turned board, or Space; C or the held
  button): the same bytes, end state and score; 14. **300 seeded scripts** of intended inputs (6,958): byte-identical upright and
  turned; 15. turned frames of recorded runs: every text upright on screen, the fuel level noted for the panel and no meter
  drawn in the world, and, not turned, the meter drawn as before; 16. the real stage in Chromium at 1440×900, 1366×768 and
  1920×1080: four presses anywhere, Space and the held button queue the same inputs as the upright board, C sets a checkpoint, the
  turned board is never smaller, Fuel is in the panel (the corner when hidden), SET CHECKPOINT is an upright button outside the
  rotor, a phone and a sideways tablet are never turned. arcade-self-replay-check is that check's own run.

### Crazy Golf on the landscape board (lane F, PR 3b, 29 Nov 2026; Joe: yes, 29 Nov 2026)

`minigolf: { mode: "tall", landscape: {} }`: offered with **no turning keys** (`landscape.keys` is now optional in
`desktopModes.ts`; `screenKeys` turns the keys listed only when the entry names some). Aim left and right turn the aim
the same way on screen whatever the board's orientation, and up and down set a power, not a direction, so ← → aim and
↑ ↓ power are as on the upright board. Same course, view (390 × 720), deal, rules and scoring; presentation and input
mapping only.

- **The pull:** `ArcadeCanvasStage` already hands a stage its pointer in the world's own points (`arenaPointer`, the
  inverse turn in a rotor, then `arcadeWorldPoint`), which is `arenaDelta`'s vector part applied to both ends of the
  drag. The stage's pull, shot fields and aim keys are one pure module, `src/lib/arcade/golfAim.ts` (`golfPull`,
  `golfShotFields`, `golfAimOfKey`), which the stage and landscape-check both call.
- **Text is never drawn rotated:** the stage draws inside `withUprightText`. The HUD's two chips ("Hole 1 of 5 · Par 4",
  "Stroke 1 of 7") are never drawn in a turned world: `drawMinigolfPlay(…, hudInPanel)` notes their values (`Hole`,
  `Stroke`) for the panel's This run card, or the corner under the timer with the panels hidden. The power pill's
  backing is turned back about its centre (`MinigolfAim.turn`, the text by the wrapper) so it lies flat.
- **Outside the rotor:** the Putt / Chip switch is the stage's footer, upright under the board.
- **No HUD band:** golf has none, and a turned board may not declare one.
- **Scale** (CSS px per world unit, upright against turned): 1366×768 0.96 → 1.34 (panels shown), 0.96 → 1.67 (hidden);
  1440×900 1.14 → 1.45; 1920×1080 1.39 → 1.67. A phone (375×667, 0.74) is not turned.
- **Frame times** (29 Nov 2026, this container, headless Chromium, mean frame of 6 s plays, three runs; DPR 1 first,
  then DPR 2 where this container draws in software): 1920×1080 upright 16.6 to 16.8 ms, turned 16.7 to 17.0 ms, panels
  shown or hidden; DPR 2 upright 16.7 to 18.7, turned 17.1 to 23.2 (the first play of a page is the slowest);
  1440×900 DPR 1 16.6 to 17.1 both ways, DPR 2 upright 16.6 to 18.2, turned 16.7 to 19.3.
- **Proofs** (`landscape-check` sections 6 to 10, appended after Meteor's, whose lines are untouched except the one
  offered-games list, which needs a game added: proposal branch):
  6. the setting, and that no key turns; 7. **29 recorded runs** (replay-runs.json, crazy-golf-demos.json,
  d6-levels-legacy.json.gz: every revision and level there; 559 shots): a drag can only reach integer world points while
  the recorded shots are keyboard and bot shots with exact directions, so each shot is played as its nearest drag, on
  boards of five sizes and places, upright and turned, through the stage's own chain: identical payloads, identical log
  bytes, end state and score for both players (81 shots too short for any drag are keyboard-only, which no turn touches);
  8. **300 seeded scripts** of intended shots (2,143: drags of every direction and length, and aim keys): byte-identical
  upright and turned; 9. **every one of the five holes drawn turned** (370 frames of recorded runs, with the aim pill and
  the effects' pops): every text upright on screen, no HUD chip in the world, the unturned frames pixel-identical through
  the wrapper; 10. the real stage in Chromium at 1440×900, 1366×768 and 1920×1080: the same keys and four pulls queue the
  same shots as the upright board, the turned board is never smaller, the Putt / Chip switch is upright outside the
  rotor, Hole and Stroke are in the panel (and the corner when hidden), a phone and a sideways tablet are never turned.
  arcade-self-replay-check is that check's own run.
- **Windmill sails** (hole 1, turned at 1366×768, a third of a second apart): `screenshots/desktop-size-pr3b/
  minigolf-1366x768-turned-sails-1..3.webp`. Every hole's scene is the same terrace (`paintMinigolfScene`, hole-independent),
  so there is no per-hole repaint to miss; section 9 draws all five holes turned.

## Decisions for Joe

*21 Nov 2026: superseded for Flash, Bonk, Tenfall, Pull!, Ascend and Cue Ball, which now have keys (Joe: every game
playable from the keyboard on a computer). The notes below are the October reasoning, kept for the record.*

Each of these games was left exactly as it was: mouse only, no keys added.

1. **Flash (`reaction`) and Bang On (`stopwatch`).** These are pure reaction taps. A key (Space) under
   a resting finger is likely quicker and steadier than a thumb tapping glass, and a mouse button is
   similar. They have no keys. Mouse clicks work, as they did before this change. Should desktop
   players meet phone players in Speed rounds at all?
2. **Bonk (`whack`) and Tenfall (`tendrop`).** A key per hole or column needs no aim and no hand travel,
   so it would beat touch on a 0.6 s pop. No keys.
3. **Tempo (`beat`).** Lane keys (D F J K, the rhythm-game standard) would be natural and would let a
   desktop player hit the last twenty seconds' two-lane chords. A mouse can't press two lanes at once,
   so mouse-only desktop players miss chord notes. Keys, though, may beat tapping a phone. No keys for
   now; this needs a ruling either way.
4. **Mouse versus touch in general.** A mouse is more precise than a thumb for small aimed taps (Pull!,
   Ascend, Don't Break the Chain, Matchmaker) and lets Rally steer by hovering. That is a property of the
   device, not of anything added here, but it matters for real-money play.
5. **Swipe-direction games** (Meteor, Spacewalk, and Rooftop Run in practice). An arrow key replaces a
   short flick anywhere on the screen. Both reach the sim on the next tick and neither needs aim, so they
   were judged equal and given keys. Say if you'd rather treat them like Bonk.

## Checks

- **hud-bands-check** (desktop size PR 1; ~2.5 min, no browser): every band belongs to a live game measured on the
  stamps each level deals; only the arena's live arcade round is cut, by one rule for the slot and the effects' frame;
  Blockzone's speed and Gemstone's goals are noted for the panel out of the world and drawn exactly as before in it;
  nothing any game draws enters its band in its recorded runs (replayed to their stored scores) and bot runs at every
  level, drawn twice a second at the tablet's and the computer's arena sizes (`scripts/draw-bounds-lib.ts` records
  each draw's box; `scripts/hud-bands-lib.ts` the runs and the arena's drawing; `--report` prints each game's nearest
  draw); and a band past Meteor's board is caught.

- **desktop-geometry-check** (new; headless Chromium, ~4 min). At 1366×768, 1440×900, 1920×1080 and
  1280×720 it checks the pages (centred column ≤ 480 px, no sideways scroll, text no smaller than the phone's 10 px).
  - It plays four puzzle rounds and checks each is a centred column ≤ 560 × 1000, with every control on
    screen.
  - It plays six arcade rounds at DPR 1 and 2. Each must be a centred column ≤ 640 × 1120 with a 56 px
    header and 28 px timer. The world must keep its phone shape at the largest fit, on whole pixels,
    with a crisp canvas, and the fill must cover the screen.
  - It resizes one arcade round through 13 steps, down to the phone layout at 1024×768 and back.
  - It checks that intros show the keys, and that a touch screen of the same size keeps the phone layout.
- **arcade-play-check**'s layout proof includes a 1280×800 window. That window is now proved as a
  touch-screen laptop (CDP touch emulation), which keeps the phone layout it checks. Its four phone
  sizes are unchanged.
- The phone checks (presentation-geometry, safe-area-screens, arcade-device-bottom, first-paint,
  screen-bottom, arcade-fill) run unchanged. None uses a viewport 1180 px or wider.
