# Desktop game screen: build notes

What to build, for all 108 live games. Joe passed the look in [round 2](round-2/README.md); [round 3](round-3/README.md) finishes it. The pictures are the reference and the numbers here come from the same sums that draw them (`round-3/tools/measure.ts`).

**Only the frame is new.** The sim, the board's shape, what a player sees of the game and the inputs stay exactly as they are.

## 1. The unit

Everything is set in one unit: **1u = window height ÷ 1080**. In CSS, `--u: calc(100vh / 1080)`.

| Window | 1u | Side-board scale (`k`) |
| --- | --- | --- |
| 1280×720 | 0.667 px | 1.2 |
| 1440×900 | 0.833 px | 1.0 |
| 1920×1080 | 1 px | 1.0 |

The side boards have their own scale, `k`, so their text holds its size when the window is short:

- `free` = the space beside the board in u, less 70 (the upright and a small gap).
- `k = max(1, min(1.2, 275 ÷ (330 × u in px), (free − 14) ÷ 382))`
- In windows under 700 px high the 1.2 becomes 1.38.

## 2. The layout at the three sizes

All in px, from the window's top left. The layout is the same on both sides, so only the left is listed.

| | 1280×720 | 1440×900 | 1920×1080 |
| --- | --- | --- | --- |
| Board height | 691 | 864 | 1037 |
| Board width, Moon Climb (390 × 730) | 369 | 462 | 554 |
| Board width, a puzzle (760 × 1040) | 505 | 631 | 758 |
| Board width, Outpost, the widest (359 × 471) | 527 | 659 | 790 |
| Board's top | 15 | 18 | 22 |
| Board's left: Moon Climb / puzzle / Outpost | 456 / 388 / 377 | 489 / 405 / 391 | 683 / 581 / 565 |
| Upright, width of its face | 41 | 52 | 62 |
| Side board, clear face | 264 × 568 | 275 × 592 | 330 × 710 |
| Side board with its frame, width | 306 | 318 | 382 |
| Clear face, its left: Moon Climb / puzzle / Outpost | 94 / 44 / 36 | 96 / 38 / 24 | 211 / 109 / 98 |
| Clear face, its top | 126 | 164 | 197 |
| Bare world outside the side board: Moon Climb / puzzle / Outpost | 73 / 23 / 15 | 74 / 17 / 3 | 185 / 83 / 72 |

**The board is 96% of the window's height at every size**, for every game. Its width follows from its own shape and is never set separately.

The widest board shape that keeps two side boards is 0.80 (width ÷ height) at 1280×720, 0.76 at 1440×900 and 0.95 at 1920×1080. Outpost, at 0.762, is the widest live game.

## 3. The frame kit

Four pictures per game. The right side is the left side mirrored, so the lighting is the same from left to right.

| Piece | Size | Where it goes | What it does when the window changes |
| --- | --- | --- | --- |
| `jamb`, the upright | 120 × 1080u | Its right edge on the board's left edge. The face is the inner 62u; the other 58u is clear and holds the frame's shadow | Scales with the window's height |
| `rail-t`, the top rail | 800 × 21.5u | From the window's top to the board's top | Scales with height, then is **cut** to the board's width |
| `rail-b`, the bottom rail | 800 × 21.5u | From the board's bottom to the window's bottom | The same |
| `side`, the side board | 540 × 1080u | Clear face 330 × 710u, starting 85u from the left and 197u from the top. Frame 26u all round; the ornament stands above it; two brackets reach behind the upright | Scales with height × `k` |

**Nothing stretches.** Every piece keeps its shape: it only scales evenly, and the rails are cut shorter. An 800u rail covers the widest board (790u); a wider one would need a longer rail.

- **Side board, across:** its clear face ends `62 + 8 + gap + 26k` u from the board, where `gap` = 36% of what is spare, held between 14u and 46u.
- **Side board, up and down:** the picture's top is at `min(60, 300(k − 1)) − 540(k − 1)` u, and never lower than `1072 − 933k` u, so its foot stays inside the window.

**Inside the upright**, from the board outwards:

| From the board's edge | What |
| --- | --- |
| 0 to 6u | Dark gap. On the board's other side it is the same. This is what keeps the frame from reading as play, so it is never removed or lit |
| 5 to 20u | The groove |
| 20 to 23.5u | A thin lip in the frame's metal |
| 23.5 to 62u | The face: this is where a family's character goes |

**From back to front:** world, the two side boards, the shadow round the frame, the rails, the uprights, the board, the grooves' contents, the text.

### The eleven families

Every family has exactly the measurements above, so one layout serves all of them. They are three builds, as Joe passed them, with a different face, ornament and corner for each category.

| Category | Games | Build | Its mark | Its family world |
| --- | --- | --- | --- | --- |
| Word | 9 | Study | Reeded pilasters, corner roundels | Library |
| Number | 6 | Study | Abacus beads on rods | Counting hall |
| Logic | 18 | Study | Coffered panels with studs | Cloister |
| Pattern | 12 | Study | Lozenge inlay, stepped head | Tiled court |
| Speed | 8 | Cabinet | Swept fins, cut corners | Tunnel |
| Attention | 7 | Cabinet | Portholes, rivets, ship's lantern | Harbour lookout |
| Retro | 12 | Cabinet | Cabinet cheeks, lit edge | Arcade hall |
| Action | 13 | Cabinet | Lattice girders, hung from a beam | Engine shed |
| Sports | 12 | Club | Clubhouse timber and brass | Stadium |
| Cards & Board | 5 | Club | Buttoned leather, nailheads, gilt shell | Card salon |
| Strategy | 6 | Club | Brass-bound chest, rolled map | Campaign tent |

**To dress a game** you choose three material colours (face, panel, metal), a backing colour for the side board, a key light and, if it earns one, an ornament from the shared box. That is one line in `round-3/tools/families.py` and one render of about a minute.

**Two rules when dressing.** Never use the game's own pieces as ornament. Never match the material the board itself is edged with (Cue Ball's frame is near-black for that reason).

## 4. The timer and race grooves

Both grooves run the board's full height and are 10u wide.

| | Timer | Race |
| --- | --- | --- |
| Where | Left upright, 17.5u left of the board | Right upright, 7.5u right of the board |
| Fills | From the bottom; empties downwards as time goes | See below |

**Timer.** It is the app's own timer drawn upright: the same five colours at the same moments (`--jz-timer-1` to `-5`, DESIGN.md), the same pulse in the last 10 seconds and the same steady red under reduced motion. It reads the same clock as the timer bar, which is not shown.

**Race, arcade games.** The bottom is zero and the top is a full 200, marked by 20u of checks. A player sits at `score ÷ 200 × 92% + 3%` of the groove's height.
- You are a 34u portrait with a 3u cyan ring, always on top.
- The player just ahead of you in the room is a 34u portrait. If you lead, it is the player just behind.
- Everyone else is a 6u line. With 16 players that is 14 lines, which still reads as a field.
- It uses the arcade race feed the app already has, and is hidden wherever that is hidden today (rated games).

**Race, puzzles.** One step per player in the room, 6u apart, filling green from the bottom as players finish. It never says how far anyone has got, because the app doesn't share that.

**In Practice and the Daily** there is no room, so the race groove stays empty and dark.

## 5. The side boards

Inside each clear face: 26u above, 24u at the sides, 22u below. All of these sizes are multiplied by `k`.

**Text never goes below 18 px, or 20 px when the window is 900 px high or less.** The px columns are what you get.

| Line | Size | 1280×720 | 1440×900 | 1920×1080 |
| --- | --- | --- | --- | --- |
| Score | 128u, weight 900 | 102 | 107 | 128 |
| Two figures, in a game with no score | 76u, down to 32u to fit | 61 | 63 | 76 |
| Game name | 48u | 38 | 40 | 48 |
| Small figures under a score | 32u | 26 | 27 | 32 |
| "8 behind Kit" | 30u | 24 | 25 | 30 |
| A player's total | 29u | 23 | 24 | 29 |
| A player's name, the room code | 26u | 21 | 22 | 26 |
| Key words, category and round | 19u | 20 | 20 | 19 |
| Key caps, small labels, places | 18u | 20 | 20 | 18 |

At 1920×1080 on a 24-inch monitor at 65 cm, the smallest capitals measure 18 minutes of arc; 16 is the usual floor and 20 is comfortable. Worked out, not tried on a real monitor.

**Left board, top to bottom:** name, category and round, the round segments, then the figures in the middle, then the keys at the foot.

- **The name** is 48u on one line. If that doesn't fit it is 37u on one line, then two lines at 44, 40 or 37u. One very long word (Counterweight) is set in the narrower width. It is never cut.
- **The keys** come from `src/lib/desktopKeys.ts`, which has a list for 106 of the 108 games. Up to four rows, 11u apart, in that file's order; the rest are in the game menu (seven games have five or six). If the caps take more than 62% of the width, the words go underneath. If the board is still too full, it shows fewer rows.
- **The two with no entry** (Landing Lights and Trio) say "Click: play with the mouse".

**Right board, top to bottom:** the gap to the player ahead, "After round 3", the standings, then the room code and the sound, full-screen and menu buttons (44u each) at the foot.

- Standings rows are 64u: place, movement, a 38u portrait, name, total. Your row has a cyan edge.
- **Up to seven players:** everyone. **Eight or more:** the first three, a 20u space, then you with the player each side of you.
- Totals are after the last finished round, as now. They don't move during a round.

## 6. Windows below 1280 wide, and squarer ones

Width alone doesn't decide it; the board's height does too. The rule is: **two side boards when each can keep a clear face of 260 px. Otherwise one.**

Narrowest window for each layout, in px:

| Window height | Two side boards: tall arcade / puzzle | One side board: tall arcade / puzzle |
| --- | --- | --- |
| 600 | never | 700 / 800 |
| 720 | 1082 / 1218 | 824 / 960 |
| 768 | 1115 / 1260 | 879 / 1024 |
| 900 | 1239 / 1408 | 1031 / 1200 |
| 1080 | 1485 / 1689 | 1235 / 1439 |

**One side board** (drawn at 1024×768 and 1024×600):

- The board keeps its 96%. The board, its frame and the side board are centred together, with the side board on the right.
- It carries the name, round and figures above, and the standings below. Four players show, and fewer if the window is very short, but never without you.
- The keys are not shown; they stay in the round intro and the game menu.
- The world is centred on the board, not on the window, and is enlarged just enough to cover the far side.

**Squarer still** (a puzzle at 1200×900 is the limit): scale the whole arrangement down to fit the width and let the world show above and below. Not drawn.

**Below 1024 wide, below 500 high, or on a touch screen,** nothing changes: `src/lib/layoutMode.ts` gives the tablet or phone layout, as today.

**Larger windows** need nothing new. Every game was tested at 2560×1440 and 3440×1440 as well.

## 7. A game with no art yet

It is never blank and never waits for art. It gets, in this order:

1. **The undressed family frame:** the app's slate, with the category's colour in the metal and no ornament.
2. **The family world in slate.**
3. **The board on slate** (`#263350` to `#1a2338`) where the game draws no background of its own.

Give it its colours later and it becomes a dressed frame and a recoloured world, with no layout change. Drawn for Regions and The Divide.

**While the pictures load,** show the slate gradient and the side boards' plain backing. The board and the text never wait for them, and nothing moves when they arrive.

## 8. The world pictures

One still picture behind everything, covering the window, dimmed to 86%.

- **Size:** 1920 × 1200, webp. It is scaled evenly to cover the window and centred on the board.
- **What shows** at 1920 wide: the outer 70 to 190 px on each side, and the strips above and below the side boards. The middle 680 px is always hidden by the board and its uprights, so don't spend effort there.
- **What must not be in it:** the board again, any piece in play, or anything that moves like play. Double Take's picture *is* its puzzle, so it uses the family world.

| Category | Games | Own, drawn | Own, from its art | Family, own later | Family |
| --- | --- | --- | --- | --- | --- |
| Word | 9 | 1 |  |  | 8 |
| Number | 6 |  |  | 1 | 5 |
| Logic | 18 | 1 |  | 3 | 14 |
| Pattern | 12 |  |  | 2 | 10 |
| Speed | 8 | 1 |  |  | 7 |
| Attention | 7 |  | 1 | 2 | 4 |
| Retro | 12 | 1 | 2 | 2 | 7 |
| Action | 13 | 2 | 6 | 1 | 4 |
| Sports | 12 | 3 | 9 |  |  |
| Cards & Board | 5 |  |  |  | 5 |
| Strategy | 6 | 1 | 1 |  | 4 |
| **All** | **108** | **10** | **19** | **11** | **68** |

- **Own, drawn:** in this folder, ready.
- **Own, from its art:** the game already draws scenery past its board or has a 3D scene. Photograph it wide and take the pieces in play out, as was done here for Grappler, Coral Pop, Pull! and Curl Champ. These 19 are not made yet. In 13 the scenery already shows in a wide window. In the other six (Downhill, Slipstream, Puck Rush, Vertigo, Roofbound and Swerve) the space beside the board is plain today, so their scene or art has to be drawn wide first.
- **Family, own later:** a strong place of its own that nobody has drawn wide. These are the ones worth painting first.
- **Family:** the category's picture in the game's own colours. Recolouring is one line and a second's work (`round-3/tools/grade.py`), baked into the file, so nothing is blended on the player's machine.

All 12 Sports games end up with their own, so the stadium is only a stand-in until those are made.

## 9. Games with their own frame

**Joe agreed this list on 25 Dec 2026.** Eleven games, at most two per category. Moon Climb and Crazy Golf are drawn; the other nine are still to be designed, and until then each uses its family frame.

| Category | Game | The frame, in a line |
| --- | --- | --- |
| Action | **Moon Climb** (passed) | Temple gate |
| Action | Iron Wall | A dugout: timber props and sandbags |
| Sports | **Crazy Golf** (passed) | Pier booth |
| Sports | Home Run | A ballpark's hand-turned scoreboard |
| Retro | Pinball | Chrome side rails and a backbox |
| Attention | Three Cups | A little theatre: arch and drawn curtains |
| Logic | Safe Cracker | A vault door standing open |
| Pattern | Gridlock | A car park: concrete, a height bar, painted kerbs |
| Number | Checkout | A dartboard cabinet, its two doors the chalkboards |
| Cards & Board | Mahjong Solitaire | A lacquered moon gate |
| Strategy | Coral Pop | The ribs and portholes of a sunken ship |

- **Word and Speed have none.** Their family frames already suit every game in them.
- **I'd build Checkout, Three Cups and Safe Cracker first.** Their frames are naturally two boards either side of a middle, and they are furthest from their family's look.
- **Mahjong and Coral Pop can wait.** Both are drawn here in their family frame and hold up well.
- A hero keeps all the measurements in section 3. It is a new model, not a new layout.

## 10. What to change in the app

1. One new game layout for the desktop, replacing the side rail, the top bar and the room panel during a round.
2. The board's box: 96% of the window's height at the board's own shape. Today's columns (puzzles up to 760 × 1100, tall arcade 640, cards 960) go.
3. **Crazy Golf and Cue Ball** must stop drawing past the board's shape, which today shows a desktop player more than a phone player. Cue Ball stands upright instead of turning on its side.
4. **Apex** keeps its 340 × 634 world, scaled up to the board's box, because that cap is what holds 60 frames a second.
5. **Drop the landscape board for Meteor (`snake`), Orbit (`orbit`) and Crazy Golf (`minigolf`).** Joe agreed this on 25 Dec 2026, so that a desktop player sees the same board as a phone player. Today a computer player can turn these three boards on their side.
   - **The change:** take the `landscape` field off the three entries in `src/lib/duel/desktopModes.ts`, and the landscape wording out of their `why` lines. From reading the code, that hides the choice in the game menu and the side panel, stands the board and its keys upright, and ignores a choice already saved on a device (`duelz-landscape:v1`).
   - **What must not change:** the sims, stamps, deals, scoring and stored runs. The setting only ever turned the picture and the keys, so every old run replays as before.
   - **Fairness:** `desktop-fairness-check` must still pass: the same gestures give the same inputs and the same result on a computer and a phone. It plays Cue Ball, Apex and Free Cell today, so add these three, upright, when this is built.
   - **Its own check:** `landscape-check` asserts that exactly these three games offer the board, and tests each one turned. Those lines will fail once it goes. Show Joe the old and new lines first; don't delete them to get green.
   - **Crazy Golf needs item 3 as well.** Dropping landscape alone does not stop it showing more of the course than a phone does.
6. Standings between rounds loses its top bar, as passed in round 2.
7. The sound, full-screen and menu buttons need keyboard focus and labels, as they have now.

**Checks this will touch:** `desktop-fairness-check` (its turned-board proofs use Cue Ball, which item 3 stands upright), `landscape-check`, `desktop-geometry-check`, `arcade-play-check`, `arcade-device-bottom-check`, `bottom-clearance-check`, `theme-check`, `no-wrap-check`, `battery-check`. Some of their desktop lines describe today's columns, so Joe will need to see the old and new lines first.

**A good order:** the layout with the eleven undressed frames and the family worlds in slate, which covers all 108 games at once. Then each game's colours. Then the worlds that can be photographed. Then the heroes.

## 11. Cost

| | Size |
| --- | --- |
| A game's frame, all four pieces | 20 to 46 KB to download, about 3 MB unpacked |
| A family world in a game's colours | 47 to 143 KB, about 9 MB unpacked |
| A game's own world | 113 to 129 KB for the four made in this round, about 9 MB unpacked |

- **Slow laptops:** the frame and the world are still pictures. Nothing is blurred or blended live, and nothing outside the board moves except the two grooves. Load only the current game's five pictures, and the next game's during the intro.
- **None of this has been timed on a slow laptop.** Do that with the first game built. If it is slow, serve a 1280 × 800 world.
- The dearest part is still the worlds: 19 to photograph and 11 worth painting. Everything else is one line per game.

## 12. Known faults, not for this build

**Nucleus:** the letter tiles overlap on a computer at all three sizes, worst at 1920×1080. That is an app fault for the puzzle play-through session; the likely cause is in the [round 2 notes](round-2/README.md).

## 13. Every game

The board column is the shape of the game's world for arcade games. For puzzles it is the largest stage they are given, 760 × 1040, and some draw narrower. Five Hands and Rally couldn't be photographed for this survey, so take their shape from their code.

**Word**

| Game | Id | Board | World picture | Frame |
| --- | --- | --- | --- | --- |
| Nucleus | `wordsmith` | 760 × 1040 | Own, drawn | Family |
| Interlock | `tilegrid` | 760 × 1040 | Family | Family |
| Slider | `wordslide` | 760 × 1040 | Family | Family |
| Forage | `wordhunt` | 760 × 1040 | Family | Family |
| Lookout | `wordsearch` | 760 × 1040 | Family | Family |
| Roundabout | `letterwheel` | 760 × 1040 | Family | Family |
| Strikeout | `strikeout` | 760 × 1040 | Family | Family |
| Swapword | `swapword` | 760 × 1040 | Family | Family |
| Word Thief | `wordthief` | 760 × 1040 | Family | Family |

**Number**

| Game | Id | Board | World picture | Frame |
| --- | --- | --- | --- | --- |
| Counterweight | `balance` | 760 × 1040 | Family | Family |
| Exact | `target` | 760 × 1040 | Family | Family |
| Integer Pyramid | `numpyramid` | 760 × 1040 | Family | Family |
| Checkout | `checkout` | 760 × 1040 | Family, own later | Its own |
| Ballpark | `numline` | 760 × 1040 | Family | Family |
| Kakuro | `kakuro` | 760 × 1040 | Family | Family |

**Logic**

| Game | Id | Board | World picture | Frame |
| --- | --- | --- | --- | --- |
| Box Six | `sudoku` | 760 × 1040 | Family | Family |
| Hanoi | `tower` | 760 × 1040 | Family | Family |
| Polypotions | `tubes` | 760 × 1040 | Own, drawn | Family |
| Safe Cracker | `safe` | 760 × 1040 | Family, own later | Its own |
| Mosaic | `nonogram` | 760 × 1040 | Family | Family |
| Colour Flood | `flood` | 760 × 1040 | Family | Family |
| Minefield | `minesweeper` | 760 × 1040 | Family | Family |
| Tents and Trees | `tents` | 760 × 1040 | Family, own later | Family |
| Shikaku | `shikaku` | 760 × 1040 | Family | Family |
| Lamplighter | `lightup` | 760 × 1040 | Family, own later | Family |
| Ball Tracker | `balltrack` | 760 × 1040 | Family | Family |
| Trail | `trail` | 760 × 1040 | Family | Family |
| Loopline | `fences` | 760 × 1040 | Family | Family |
| Regions | `fillomino` | 760 × 1040 | Family | Family |
| Island Link | `bridges` | 760 × 1040 | Family | Family |
| Crowns | `queens` | 760 × 1040 | Family | Family |
| Round Trip | `roundtrip` | 760 × 1040 | Family | Family |
| Codebreaker | `codebreaker` | 760 × 1040 | Family | Family |

**Pattern**

| Game | Id | Board | World picture | Frame |
| --- | --- | --- | --- | --- |
| Gridlock | `unblock` | 760 × 1040 | Family, own later | Its own |
| Tessellate | `blockparty` | 760 × 1040 | Family | Family |
| Pipeline | `pipes` | 760 × 1040 | Family | Family |
| Chroma Lines | `flow` | 760 × 1040 | Family | Family |
| Skid | `iceslide` | 760 × 1040 | Family | Family |
| Heave | `push` | 760 × 1040 | Family, own later | Family |
| Lightbender | `laser` | 760 × 1040 | Family | Family |
| Topsy-Turvy | `gravity` | 760 × 1040 | Family | Family |
| Turntable | `rings` | 760 × 1040 | Family | Family |
| Trio | `trio` | 760 × 1040 | Family | Family |
| Blueprint | `blueprint` | 760 × 1040 | Family | Family |
| Untangle | `untangle` | 760 × 1040 | Family | Family |

**Speed**

| Game | Id | Board | World picture | Frame |
| --- | --- | --- | --- | --- |
| Ascend | `numhunt` | 760 × 1040 | Family | Family |
| Don’t Break the Chain | `chain` | 760 × 1040 | Family | Family |
| Bonk | `whack` | 760 × 1040 | Family | Family |
| Tenfall | `tendrop` | 760 × 1040 | Family | Family |
| Pull! | `clayshoot` | 360 × 680 | Own, drawn | Family |
| Snap | `snap` | 760 × 1040 | Family | Family |
| Hundred Metres | `sprint` | 760 × 1040 | Family | Family |
| True Colours | `truecolours` | 760 × 1040 | Family | Family |

**Attention**

| Game | Id | Board | World picture | Frame |
| --- | --- | --- | --- | --- |
| Double Take | `spotdiff` | 760 × 1040 | Family | Family |
| Labyrinth | `maze` | 760 × 1040 | Family, own later | Family |
| Bomb Defusal | `bomb` | 760 × 1040 | Family, own later | Family |
| Matchmaker | `pairmatch` | 760 × 1040 | Family | Family |
| Common Ground | `commonground` | 760 × 1040 | Family | Family |
| Three Cups | `cups` | 760 × 1040 | Own, from its art | Its own |
| Landing Lights | `landing` | 360 × 640 | Family | Family |

**Retro**

| Game | Id | Board | World picture | Frame |
| --- | --- | --- | --- | --- |
| Hover | `hover` | 390 × 727 | Own, from its art | Family |
| Breaker | `breaker` | 420 × 784 | Family | Family |
| Pinball | `pinball` | 390 × 776 | Family | Its own |
| Blockzone | `blockfall` | 390 × 790 | Family | Family |
| Touchdown | `touchdown` | 390 × 610 | Family, own later | Family |
| Rally | `rally` | from its code | Family | Family |
| Tempo | `beat` | 390 × 730 | Family | Family |
| Meteor | `snake` | 468 × 868 | Own, drawn | Family |
| Spacewalk | `cross` | 390 × 727 | Family | Family |
| Wavefront | `wavefront` | 390 × 800 | Own, from its art | Family |
| Fission | `burst` | 390 × 650 | Family | Family |
| Gold Rush | `goldrush` | 390 × 610 | Family, own later | Family |

**Action**

| Game | Id | Board | World picture | Frame |
| --- | --- | --- | --- | --- |
| Swerve | `swerve` | 390 × 792 | Own, from its art | Family |
| High Rise | `skyline` | 390 × 735 | Own, from its art | Family |
| Vertigo | `vertigo` | 390 × 730 | Own, from its art | Family |
| The Reactor | `reactor` | 390 × 660 | Family | Family |
| Moon Climb | `ricochet` | 390 × 730 | Own, drawn | Its own |
| Iron Wall | `bastion` | 390 × 720 | Own, from its art | Its own |
| Roofbound | `flip` | 390 × 730 | Own, from its art | Family |
| Orbit | `orbit` | 450 × 862 | Own, from its art | Family |
| Grappler | `swing` | 480 × 844 | Own, drawn | Family |
| Night Shift | `nightshift` | 390 × 720 | Family, own later | Family |
| The Storm | `storm` | 390 × 780 | Family | Family |
| Charge & Bank | `chargebank` | 390 × 720 | Family | Family |
| The Divide | `divide` | 496 × 832 | Family | Family |

**Sports**

| Game | Id | Board | World picture | Frame |
| --- | --- | --- | --- | --- |
| Swish | `bintoss` | 390 × 792 | Own, from its art | Family |
| Flightpath | `bullseye` | 390 × 792 | Own, from its art | Family |
| Home Run | `homerun` | 390 × 656 | Own, from its art | Its own |
| Top Bins | `freekick` | 390 × 682 | Own, from its art | Family |
| Apex | `racing` | 390 × 727 | Own, from its art | Family |
| Crazy Golf | `minigolf` | 390 × 720 | Own, drawn | Its own |
| Cue Ball | `pool` | 390 × 740 | Own, drawn | Family |
| Curl Champ | `curling` | 390 × 720 | Own, drawn | Family |
| Ringer | `alleyroll` | 390 × 792 | Own, from its art | Family |
| Puck Rush | `puckrush` | 390 × 730 | Own, from its art | Family |
| Downhill | `downhill` | 390 × 720 | Own, from its art | Family |
| Slipstream | `slipstream` | 390 × 720 | Own, from its art | Family |

**Cards & Board**

| Game | Id | Board | World picture | Frame |
| --- | --- | --- | --- | --- |
| Mahjong Solitaire | `mahjong` | 390 × 792 | Family | Its own |
| Free Cell | `freecell` | 390 × 792 | Family | Family |
| Summit | `tripeaks` | 390 × 792 | Family | Family |
| Five Hands | `fivehands` | from its code | Family | Family |
| Rummy Rush | `rummy` | 390 × 792 | Family | Family |

**Strategy**

| Game | Id | Board | World picture | Frame |
| --- | --- | --- | --- | --- |
| Gemstone | `matchup` | 390 × 760 | Family | Family |
| Outpost | `outpost` | 359 × 471 | Family | Family |
| Coral Pop | `bubble` | 344 × 646 | Own, drawn | Its own |
| Rainbow Bridge | `inkbridge` | 390 × 730 | Own, from its art | Family |
| Tilt | `tilt` | 440 × 820 | Family | Family |
| Circuit Duel | `circuit` | 384 × 640 | Family | Family |
