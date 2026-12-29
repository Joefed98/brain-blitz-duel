# The computer layout, chess.com style (31 Oct 2026)

Presentation and input mapping only, plus recording how each result was played. No game's world, rules,
simulation, scoring, grading or version stamps changed; no stored data is touched. **Phones look and behave
exactly as before**: every new element renders nothing under 700 px, and the phone markup is byte-identical
(celebrations-check's recorded markup and desktop-layout-check's phone pass prove it).

## Fairness rule

Every game's world, rules and simulation are identical on every device. The desktop changes only how a world
is drawn (scale, rotation, layout, scenery) and how mouse and keys reach the same inputs. The sim receives
exactly what a phone would give it, so a run replays identically. `desktop-fairness-check` proves it (below).

## Breakpoints (`src/lib/layoutMode.ts`)

| Layout | When | What changes |
| --- | --- | --- |
| Desktop | 1024 px wide and up, 500 px tall and up, **with a mouse or trackpad** (hover, fine pointer) | Left rail, banner slot, right columns, room panel, each game's desktop mode, controls hint |
| Tablet | 700 px wide and up otherwise (any touch screen that wide) | Tab pages in two columns (page + side column); header and bottom tab bar kept; **game screens exactly as a phone's** |
| Phone | Under 700 px (or under 500 px tall: a phone in landscape) | Nothing |

**Assumption:** the desktop layout also needs a mouse or trackpad. The brief gives width breakpoints; the
existing checks (arcade-play-check's 1280×800 touch laptop, desktop-geometry-check's 1440×900 touch screen)
require that a touch screen keeps the phone's game screens, and a rail with hover tooltips, keys and a
rotated world are mouse-and-keyboard features. So a 1024×768 iPad gets the tablet layout and a 1024×768
window with a mouse gets the desktop layout (its narrowest size). PhoneShell marks the screen `data-layout`
(never on a phone); every rule in `polish-layout/desktop-layout.css` is scoped to it.

## App shell

- **Rail** (`AppRail`, 240 px): the Joulz wordmark, Play, Practice, Tournaments, Profile; at the bottom a
  search (opens Practice with the words typed, `/practice?q=`), the account (this device's name and badge, to
  Profile), settings (Profile's sheet) and sound. It replaces the bottom tab bar and the phone header.
- **Icon rail** (76 px) on rooms, rounds, results and games: the mark and the four icons with tooltips.
- **Banner slot** (`BannerSlot`, 112 px) at the top of Play, Practice and Tournaments, fed by
  `src/config/banners.ts` (house promotions only; the next scheduled public game comes first, automatically).
  Nothing to show: no slot at all. It is drawn by PhoneShell on those three tab pages only, so it can never
  appear in rooms, rounds, reveals or standings; desktop-layout-check fails if it does. Ads are not part of
  this work.

## Pages

- **Practice**: the Puzzles | Arcade switch, the search and the group chips in one row; each section's games a
  grid of large cards (the tile, name and best), 3 to 5 across; a 320 px right column (`PageAside`): the next
  public room, today's Daily Puzzle and Daily Arcade (when the dailies are live), and *Your week* (rooms, wins,
  practice games and the daily streak from this device's own records, `practiceRecent.ts` `practiceThisWeek`).
- **Play, Tournaments, Profile**: the page and the same style of right column.

## Rooms

- Centre: the lobby or the game. The lobby's players four across; its settings line uses the width.
- **Room panel** (`RoomPanel`, 380 px, through PhoneShell's `RoomPanelSlot`): the room code; "Round x of y"
  over a bar of one segment a round in that round's category colour (an arcade round its group's); live
  standings for up to 16 (badge with initial, name, status: *playing* / *finished ✓* from the live
  "finished" column and its buzzer rule, *left*, and the total through the last round everyone has seen,
  never the round being played); the chat between rounds (the room's own chat), "Chat opens between rounds"
  during a round. Full-screen moments (Prepare to Duel, round titles, the winner reveal) stay full screen.

## Games on a wide screen (`src/lib/duel/desktopModes.ts`, `desktop` on every registry entry)

- **wide** (puzzles, card and board games): puzzles get a column up to 760 × 1100 px and their boards re-flow
  into it; canvas card games keep their world and scale up in a column up to 960 px.
- **rotate** (no game's own mode since 27 Dec 2026: Cue Ball's flat table, turned from 31 Oct, now stands upright at full height like
  its 3D view; still used by a landscape board the player asks for): the identical world drawn turned 90° clockwise into landscape in a
  rotor (`ArcadeArenaSlot`, `data-arena-rotor`). Pointer positions map back through the inverse turn
  (`tapMapping.ts` `arenaPointer`, `unrotatePoint`) and the canvas sizes from the arena's own box (`arenaSize`).
  **Only the world turns**: the HUD chips are drawn upright on their own strip above it
  (ArcadeCanvasStage `hud`, `data-arena-hud`, `drawPoolHud`), ball numbers and effect pop-ups are drawn turned
  back so they read upright (`drawPool(…, turned)`, `setArcadeTextTurn`). **No text is ever drawn rotated** (desktop-fairness-check spies on every
  `fillText` on the turned table; desktop-layout-check fails on any DOM text inside a rotor). The rotor is
  capped at 1,000 px across so its canvas holds 60 fps. (`arenaDelta` and `rotatedKey` stay as tested
  helpers; no game uses them today.)
- **Apex on desktop** (1 Nov 2026): its world is capped at **340 × 634** (`APEX_DESKTOP_WORLD_W`,
  `maxWorldWidth` in `desktopModes.ts`; the arena slot no wider, the world centred down its column) with its own
  static backdrop (sky, grass, tarmac; `racingScene`) beside it instead of the moving view carried on past the world
  (`setRacingLargeScreen`). Joe's order was optimise first, then cap. The optimisation that held: the near grass's
  full-width bands are no longer filled where the haze under the road is already exactly that colour, pixel for pixel
  the same on every screen (racing-render-check). Tried and dropped (no measurable gain in headless Chromium's CPU
  raster): batching the tyre walls, a narrower or slower moving side band, drawing the road once into both canvases,
  and a phone-sized canvas scaled up (the compositor's upscale cost as much as it saved). Measured with
  `arcade-play-check --desktop racing` (mean frame, limit 18.3 ms): full height 538 × 1003 ~21 ms; 430 × 802 18.0–19.4;
  380 × 709 17.7–18.3; **340 × 634 17.3 ms on three runs**. Apex's own phone pass on the same machine averages ~21 ms
  (the phone check's floor is 30 fps).
- **tall** (every other arcade game: side-on, behind-camera and the top-down Crazy Golf, Orbit, Meteor, Tilt,
  Spacewalk and Curl Champ, upright): the world scales to the full height of a column up to 640 px; the
  game's own scenery runs out to both sides under a static fade at the rail and panel edges (`data-dk-fade`);
  the HUD stays in the play column.
- All: canvases sized by their box within the pixel-ratio cap of 2.

Active games (107): wide 60, rotate 0, tall 47.

| Game | Id | Category | Desktop mode | Keys | Why |
| --- | --- | --- | --- | --- | --- |
| Forage | `wordhunt` | Word | **wide** |  | puzzle board: re-flows into the wider column |
| Interlock | `tilegrid` | Word | **wide** |  | puzzle board: re-flows into the wider column |
| Lookout | `wordsearch` | Word | **wide** |  | puzzle board: re-flows into the wider column |
| Nucleus | `wordsmith` | Word | **wide** |  | puzzle board: re-flows into the wider column |
| Roundabout | `letterwheel` | Word | **wide** |  | puzzle board: re-flows into the wider column |
| Strikeout | `strikeout` | Word | **wide** |  | puzzle board: re-flows into the wider column |
| Swapword | `swapword` | Word | **wide** |  | puzzle board: re-flows into the wider column |
| Word Thief | `wordthief` | Word | **wide** |  | puzzle board: re-flows into the wider column |
| Ballpark | `numline` | Number | **wide** |  | puzzle board: re-flows into the wider column |
| Checkout | `checkout` | Number | **wide** |  | puzzle board: re-flows into the wider column |
| Counterweight | `balance` | Number | **wide** |  | puzzle board: re-flows into the wider column |
| Exact | `target` | Number | **wide** |  | puzzle board: re-flows into the wider column |
| Integer Pyramid | `numpyramid` | Number | **wide** |  | puzzle board: re-flows into the wider column |
| Kakuro | `kakuro` | Number | **wide** |  | puzzle board: re-flows into the wider column |
| Ascend | `numhunt` | Speed | **wide** |  | puzzle board: re-flows into the wider column |
| Bonk | `whack` | Speed | **tall** |  | Bonk's meadow is a side-on scene: full height |
| Don’t Break the Chain | `chain` | Speed | **wide** |  | puzzle board: re-flows into the wider column |
| Hundred Metres | `sprint` | Speed | **wide** |  | Hundred Metres: a DOM stage (the stadium canvas re-sizes to the column), pads and keys below |
| Pull! | `clayshoot` | Speed | **tall** |  | side-on sky: full height, scenery out to both sides |
| Snap | `snap` | Speed | **wide** |  | puzzle board: re-flows into the wider column |
| Tenfall | `tendrop` | Speed | **tall** |  | falling-number engine game: things fall down the screen, kept upright |
| True Colours | `truecolours` | Speed | **wide** |  | puzzle board: re-flows into the wider column |
| Bomb Defusal | `bomb` | Attention | **wide** |  | puzzle board: re-flows into the wider column |
| Common Ground | `commonground` | Attention | **wide** |  | puzzle board: re-flows into the wider column |
| Double Take | `spotdiff` | Attention | **wide** |  | puzzle board: re-flows into the wider column |
| Labyrinth | `maze` | Attention | **wide** |  | puzzle board: re-flows into the wider column |
| Landing Lights | `landing` | Attention | **tall** |  | the airfield from above: kept upright, full height |
| Matchmaker | `pairmatch` | Attention | **wide** |  | puzzle board: re-flows into the wider column |
| Three Cups | `cups` | Attention | **wide** |  | puzzle board: re-flows into the wider column |
| Blueprint | `blueprint` | Pattern | **wide** |  | puzzle board: re-flows into the wider column |
| Chroma Lines | `flow` | Pattern | **wide** |  | puzzle board: re-flows into the wider column |
| Gridlock | `unblock` | Pattern | **wide** |  | puzzle board: re-flows into the wider column |
| Heave | `push` | Pattern | **wide** |  | puzzle board: re-flows into the wider column |
| Lightbender | `laser` | Pattern | **wide** |  | puzzle board: re-flows into the wider column |
| Pipeline | `pipes` | Pattern | **wide** |  | puzzle board: re-flows into the wider column |
| Skid | `iceslide` | Pattern | **wide** |  | puzzle board: re-flows into the wider column |
| Tessellate | `blockparty` | Pattern | **wide** |  | puzzle board: re-flows into the wider column |
| Topsy-Turvy | `gravity` | Pattern | **wide** |  | puzzle board: re-flows into the wider column |
| Trio | `trio` | Pattern | **wide** |  | puzzle board: re-flows into the wider column |
| Turntable | `rings` | Pattern | **wide** |  | puzzle board: re-flows into the wider column |
| Untangle | `untangle` | Pattern | **wide** |  | puzzle board: re-flows into the wider column |
| Ball Tracker | `balltrack` | Logic | **tall** |  | cups and marbles read top to bottom: kept upright |
| Box Six | `sudoku` | Logic | **wide** |  | puzzle board: re-flows into the wider column |
| Codebreaker | `codebreaker` | Logic | **wide** |  | puzzle board: re-flows into the wider column |
| Colour Flood | `flood` | Logic | **wide** |  | puzzle board: re-flows into the wider column |
| Crowns | `queens` | Logic | **wide** |  | puzzle board: re-flows into the wider column |
| Hanoi | `tower` | Logic | **wide** |  | puzzle board: re-flows into the wider column |
| Island Link | `bridges` | Logic | **wide** |  | puzzle board: re-flows into the wider column |
| Lamplighter | `lightup` | Logic | **wide** |  | puzzle board: re-flows into the wider column |
| Loopline | `fences` | Logic | **wide** |  | puzzle board: re-flows into the wider column |
| Minefield | `minesweeper` | Logic | **wide** |  | card / board layout, no physics world: scaled up in a wide column |
| Mosaic | `nonogram` | Logic | **wide** |  | puzzle board: re-flows into the wider column |
| Polypotions | `tubes` | Logic | **wide** |  | puzzle board: re-flows into the wider column |
| Regions | `fillomino` | Logic | **wide** |  | puzzle board: re-flows into the wider column |
| Round Trip | `roundtrip` | Logic | **wide** |  | puzzle board: re-flows into the wider column |
| Safe Cracker | `safe` | Logic | **wide** |  | puzzle board: re-flows into the wider column |
| Shikaku | `shikaku` | Logic | **wide** |  | puzzle board: re-flows into the wider column |
| Tents and Trees | `tents` | Logic | **wide** |  | puzzle board: re-flows into the wider column |
| Trail | `trail` | Logic | **wide** |  | puzzle board: re-flows into the wider column |
| Apex | `racing` | Arcade · Sports | **tall** |  | behind-camera view; on desktop its world capped at 340×634, centred, with its static backdrop beside it, for 60 fps |
| Blockzone | `blockfall` | Arcade · Retro | **tall** |  | a tall well of falling pieces: kept upright at full height, the cabinet glow carried to the sides |
| Breaker | `breaker` | Arcade · Retro | **tall** |  | portrait play with controls at the bottom (paddle, flippers, launcher): kept upright |
| Charge & Bank | `chargebank` | Arcade · Joulz | **tall** |  | two meters over two pads (Charge & Bank), kept upright at full height |
| Circuit Duel | `circuit` | Arcade · Joulz | **tall** |  | a 6 × 8 board of wire tiles (Circuit Duel), kept upright at full height |
| Coral Pop | `bubble` | Arcade · Strategy | **tall** |  | shooter aiming up from the bottom: kept upright |
| Crazy Golf | `minigolf` | Arcade · Sports | **tall** |  | top-down course, kept upright at full height; the landscape board turns it on its side (its aim and power keys do not turn) |
| Cue Ball | `pool` | Arcade · Sports | **tall** |  | the table from behind the white or from above: kept upright at full height in both views |
| Curl Champ | `curling` | Arcade · Sports | **tall** |  | top-down sheet, kept upright at full height |
| Downhill | `downhill` | Arcade · Sports | **tall** |  | the slalom seen from behind the skier (a chase camera down the hill): kept upright at full height, the view carried past the world's edges |
| Fission | `burst` | Arcade · Retro | **tall** |  | portrait play with controls at the bottom (paddle, flippers, launcher): kept upright |
| Five Hands | `fivehands` | Arcade · Cards & Board | **wide** |  | card / board layout, no physics world: scaled up in a wide column |
| Flightpath | `bullseye` | Arcade · Sports | **tall** |  | behind-camera view: full height, scenery out to both sides |
| Free Cell | `freecell` | Arcade · Cards & Board | **wide** |  | card / board layout, no physics world: scaled up in a wide column |
| Gemstone | `matchup` | Arcade · Strategy | **wide** |  | match-three board, no physics world: scaled up in a wide column |
| Gold Rush | `goldrush` | Arcade · Retro | **tall** |  | a tall cave seen side-on, the camera following the digger down: kept upright at full height |
| Grappler | `swing` | Arcade · Action | **tall** |  | side-on world: full height, scenery out to both sides |
| High Rise | `skyline` | Arcade · Action | **tall** |  | side-on world: full height, scenery out to both sides |
| Home Run | `homerun` | Arcade · Sports | **tall** |  | behind-camera view: full height, scenery out to both sides |
| Hover | `hover` | Arcade · Retro | **tall** |  | side-on world: full height, scenery out to both sides |
| Iron Wall | `bastion` | Arcade · Action | **tall** |  | first person from behind the wall: upright at full height, the dusk carried out to the sides |
| Mahjong Solitaire | `mahjong` | Arcade · Cards & Board | **wide** |  | card / board layout, no physics world: scaled up in a wide column |
| Meteor | `snake` | Arcade · Retro | **tall** |  | top-down grid, kept upright at full height; the landscape board turns it on its side (its arrows and WASD turn with it) |
| Moon Climb | `ricochet` | Arcade · Action | **tall** |  | a two-wall climb up a tall tower: upright at full height, the temple wall and night sky carried on beside it |
| Night Shift | `nightshift` | Arcade · Action | **tall** |  | top-down sneak, the camera following the thief: kept upright at full height |
| Orbit | `orbit` | Arcade · Action | **tall** |  | top-down space flight, kept upright at full height; the landscape board turns it on its side (Space and C do not turn) |
| Outpost | `outpost` | Arcade · Strategy | **tall** |  | the outpost seen from high above at three-quarters: upright at full height, the violet rock carried out to the sides |
| Pinball | `pinball` | Arcade · Retro | **tall** |  | portrait play with controls at the bottom (paddle, flippers, launcher): kept upright |
| Puck Rush | `puckrush` | Arcade · Sports | **tall** |  | the arena table seen low from behind your end: kept upright at full height, the arena carried to the sides |
| Rainbow Bridge | `inkbridge` | Arcade · Strategy | **tall** |  | side-on world: full height, scenery out to both sides |
| Rally | `rally` | Arcade · Retro | **tall** |  | portrait play with controls at the bottom (paddle, flippers, launcher): kept upright |
| Ringer | `alleyroll` | Arcade · Sports | **tall** |  | the funfair lane seen from the player's end: kept upright at full height, the alley carried to the sides |
| Roofbound | `flip` | Arcade · Action | **tall** |  | side-on world: full height, scenery out to both sides |
| Rummy Rush | `rummy` | Arcade · Cards & Board | **wide** |  | card / board layout, no physics world: scaled up in a wide column |
| Slipstream | `slipstream` | Arcade · Sports | **tall** |  | the velodrome seen from behind your bike (a chase camera round the banked track): kept upright at full height, the view carried past the world's edges |
| Spacewalk | `cross` | Arcade · Retro | **tall** |  | top-down space lanes (Spacewalk), kept upright at full height |
| Summit | `tripeaks` | Arcade · Cards & Board | **wide** |  | card / board layout, no physics world: scaled up in a wide column |
| Swerve | `swerve` | Arcade · Action | **tall** |  | chase camera behind the ship: kept upright at full height, the nebula carried to the sides |
| Swish | `bintoss` | Arcade · Sports | **tall** |  | side-on world: full height, scenery out to both sides |
| Tempo | `beat` | Arcade · Retro | **tall** |  | notes fall down lanes to the bottom: kept upright |
| The Divide | `divide` | Arcade · Joulz | **tall** |  | a top-down field of glass and gold (The Divide), kept upright at full height |
| The Reactor | `reactor` | Arcade · Joulz | **tall** |  | a control room seen face on (the core, its machines, the gauges and the key band): kept upright at full height |
| The Storm | `storm` | Arcade · Joulz | **tall** |  | a top-down storm plain (The Storm), kept upright at full height, the night carried to the sides |
| Tilt | `tilt` | Arcade · Strategy | **tall** |  | top-down maze, kept upright at full height; its column is 960 px so the disc fills the height |
| Top Bins | `freekick` | Arcade · Sports | **tall** |  | behind-camera view: full height, scenery out to both sides |
| Touchdown | `touchdown` | Arcade · Retro | **tall** |  | a lander seen side-on, the pad at the foot: kept upright at full height, the night sky carried to the sides |
| Vertigo | `vertigo` | Arcade · Action | **tall** |  | the chase camera behind the ball down the sky course: upright at full height, the dusk carried out to the sides |
| Wavefront | `wavefront` | Arcade · Retro | **tall** |  | portrait play with controls at the bottom (paddle, flippers, launcher): kept upright |

Retired to practice (24):

| Game | Id | Category | Desktop mode | Keys | Why |
| --- | --- | --- | --- | --- | --- |
| Cryptogrid | `codeword` | Word | **wide** |  | puzzle board: re-flows into the wider column |
| Letterfall | `wordfall` | Word | **tall** |  | falling-letter engine game (practice only): kept upright |
| Slider | `wordslide` | Word | **wide** |  | puzzle board: re-flows into the wider column |
| Brimful | `measure` | Number | **wide** |  | puzzle board: re-flows into the wider column |
| Operator | `equation` | Number | **wide** |  | puzzle board: re-flows into the wider column |
| Bang On | `stopwatch` | Speed | **wide** |  | puzzle board: re-flows into the wider column |
| Flash | `reaction` | Speed | **wide** |  | puzzle board: re-flows into the wider column |
| Eagle Eye | `symscan` | Attention | **wide** |  | puzzle board: re-flows into the wider column |
| Mixed Signals | `stroop` | Attention | **tall** |  | lanes falling down the screen: kept upright |
| Tally | `countup` | Attention | **wide** |  | puzzle board: re-flows into the wider column |
| Gradient | `tiles` | Pattern | **wide** |  | puzzle board: re-flows into the wider column |
| Blackout | `lightsout` | Logic | **wide** |  | puzzle board: re-flows into the wider column |
| Dig | `dig` | Logic | **wide** |  | puzzle board: re-flows into the wider column |
| Dual | `dual` | Arcade | **tall** |  | practice only: kept upright |
| Full House | `pokersquares` | Arcade · Cards & Board | **wide** |  | card / board layout, no physics world: scaled up in a wide column |
| Golf Solitaire | `golfsol` | Arcade · Cards & Board | **wide** |  | card / board layout, no physics world: scaled up in a wide column |
| Hot Floor | `hotfloor` | Arcade | **tall** |  | practice only: kept upright |
| Junction | `junction` | Arcade | **tall** |  | practice only: kept upright |
| Muggins | `muggins` | Arcade · Cards & Board | **wide** |  | card / board layout, no physics world: scaled up in a wide column |
| Rooftop Run | `rooftop` | Arcade | **tall** |  | side-on world: full height, scenery out to both sides |
| Scrumper | `snip` | Arcade | **tall** |  | practice only, hanging fruit falls down: kept upright |
| Slice | `slice` | Arcade · Action | **tall** |  | side-on world: full height, scenery out to both sides |
| Steady | `steady` | Arcade | **tall** |  | practice only: kept upright |
| Thirteen | `pyramid` | Arcade · Cards & Board | **wide** |  | card / board layout, no physics world: scaled up in a wide column |

`bun scripts/desktop-modes-table.ts` prints this table from the registry.

## The framed game screen (24 Dec 2026, signed by Joe)

On a computer, during a live round, the window is the game's own world: a frame from that world holds the board at 96 % of the
height, and two framed boards at the sides carry the game's figures (left) and the standings (right). Signed as
`docs/design/mockups-dec-2026/desktop/` on the mockups branch (rounds 2 and 3, `BUILD-NOTES.md`). It takes the place of the icon rail and the side panel for that
round only; the intro, the reveal, the standings and every page are as they were.

**Where it is on** (`useDeskFrame`): the desktop layout, a live round, panels not hidden (H), the board not turned (a
landscape board). Every active game is listed in `src/lib/deskFrame/frames.ts`; a new game needs a line there. Phones and tablets
subscribe to nothing, mark nothing and fetch nothing.

**Two side boards or one** (`deskGeometry`): two while each keeps a clear face at least 260 px wide; in a squarer window one on the right,
the figures over the standings, with the world centred on the board; squarer still, the whole frame is scaled down and the world shows
above and below. A window under about 595 px tall keeps the plain arena. The two layouts are the same elements, so a resize never
remounts a game.

| Part | Where |
| --- | --- |
| Every measurement, one pure function | `src/lib/deskFrame/geometry.ts` |
| Which game has which frame, world and board shape | `src/lib/deskFrame/frames.ts` |
| The words and figures | `src/lib/deskFrame/text.ts`; the counts a puzzle prints on its own board, `src/lib/deskFrame/counts.ts` |
| The pictures, the boards, the grooves | `src/components/deskFrame/DeskFrame.tsx`, `desk-frame.css` (one lazy chunk) |
| The board's own box | `src/polish-layout/desktop-layout.css` |
| The art and how it is rendered | `public/desk-frame/`, `docs/design/desk-frame/README.md` |

**Rules.**
- The game's own tree never moves in the page, so turning the screen on or off never remounts a game. The column is only given a box; an
  arcade world is still the largest even scale that fits it, and a puzzle lays itself out in it as in any column: 760 × 1040, the largest
  stage a puzzle is given (Nucleus 390 × 620, as signed). Apex is still drawn at 340 × 634 for its 60 frames a second (`desktopModes.ts`)
  and enlarged evenly to the board.
- An arcade game's own sky or field, which fills the area round its column on the plain arena, is painted inside the board's box.
- A figure noted for these side boards alone is marked `desk` (`noteHud`, `hudPlacement.ts`); every other panel leaves it out
  (`panelHud`, `liveHud.ts`), so tablets and the plain arena list what they always did.
- The frame never moves, never uses the game's own pieces, and stands off the board by its grooves: the timer's on the left, and on the
  right the race (arcade; the race strip's feed and its rules: you alone in the final round, still while Overcharge runs) or who has
  finished (puzzles).
- The side boards say only what the plain arena's panel says: the figures the game's HUD notes, its keys, the totals after the last
  round everyone has seen, and how many have finished. Never an answer, never another player's board.
- Text on them is at least 18 px, 20 px in a window 900 px tall or less; a name that doesn't fit shrinks or takes two lines, never "…".
- The pictures are still: no filter, blend, blur or animation. They are fetched while the game's intro is up, for that game only, and are
  left out of the offline download (`src/lib/offline/assets.ts`).
- A game with no dress of its own takes its category's frame and room (eleven families: Word, Number, Speed, Attention, Pattern, Logic,
  Retro, Sports, Cards & Board, Action, Strategy).

Rooms of eight or more show the first three and the three places round you. The one side board shows as many as fit, at most four. Practice and the Daily, which the
signed pictures don't show, put your stars, your best, the goal and the next challenges on the right board.

`scripts/shots/desk-frame-shots.ts` takes the review shots, `scripts/shots/desk-frame-cost.ts` measures the download and the frame time.

## Keyboard and mouse

- Mouse drag is touch drag (pointer events); keys go through `useGameKeys` into the same queues as taps
  (`docs/desktop-support.md` has each game's control map). On a rotated game the direction keys turn with the
  world. A short controls hint (`DesktopControlsHint`) shows the game's keys and how the mouse plays for 8 s at
  the start of every live round, with a mouse only.
- **Input type with every result** (`src/lib/inputType.ts`): each stage notes, from its mount, whether it was
  played by touch, mouse or keyboard (or a mix, "mouse+keyboard"); rooms (`round_results`), dailies and
  challenges (`async_results`) and practice (`practice_plays`) store it in `input_type`, best effort, after
  the result itself (`inputType.server.ts`). Grading never reads it. Migration
  `supabase/migrations/20261031170000_result_input_type.sql` is **applied**; on a database without it the
  writes fail quietly and nothing else changes.

## Checks

- **desktop-layout-check** (thirds, `play22`/`play23`): shell and rails, banner slot (and never in rooms),
  pages and their right column, Practice's tools row and 3–5 card grid, the room panel with 16 players in the
  lobby, results, standings, a live round and a reveal, at 1440×900, 1920×1080 and 1024×768; every active
  game's desktop mode at 1440×900 (one of each mode at every size) without overflow, in the centre, crisp;
  phones (414×896 home-screen app, 375×667) unchanged; a 1440×900 touch screen on the tablet layout.
- **desktop-fairness-check** (`play22`): the mapping round trip, keys and swipes on a turned world, upright text on Cue Ball's turned table, no sim,
  replay or grader reading the presentation, real gestures on Cue Ball (rotate), Apex (tall) and Free Cell
  (wide; Cue Ball's shot pulled on its upright power control) reaching the stage as the same world points and payloads at both desktop sizes, and the same payloads
  ending in the same sim state, score and checksum.
- On the framed game screen, desktop-layout-check and desktop-geometry-check judge the board, its frame, the side boards, the grooves and
  the timer against `deskGeometry`; the plain arena keeps its own lines, and a phone or tablet fails on any part of the frame.
- **arcade-play-check --desktop** (`arcade-play-desktop-check`, halves on `play24`/`play25`): every arcade game
  at 1440×900 and 1920×1080 in its desktop mode, live, error-free, crisp, at 60 fps.
- **racing-render-check** (fast shard): Apex's grass saving draws exactly the same pixels, world and beyond, on 1,080
  frames across whole races (six seeds, racingRev 1 and 2, three world sizes).
- **beta-recording-check**: Play again's archive keeps `input_type` (the same migration redefines `restart_duel_room`,
  its archive insert the previous one plus that column; checked as text and on a local PostgreSQL).
- desktop-geometry-check now proves the new columns (its 17 Oct assertions kept where the brief did not change
  them).
- Review shots: `bun scripts/shots/desktop-layout-shots.ts` (`screenshots/desktop-layout-oct-2026/`).
