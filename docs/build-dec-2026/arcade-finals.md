# Arcade finals: where every signed picture lives, and each game's build notes

Written 24 December 2026, 01:30, from the thread "Finalise arcade mockup designs". All 48 arcade games are signed by Joe: look, win, loss and performance box. Every folder below was confirmed on GitHub at the commit shown. All paths sit under `docs/design/mockups-dec-2026/`. All PRs are open drafts holding pictures only.

Read with: `/mnt/project-files/arcade-mockups/arcade-gap-list-dec24.md` (code against pictures) and `/mnt/project-files/arcade-mockups/arcade-feel-notes-dec23.md` (motion, controls, camera per game).

## How to read a block

- **Look:** the first folder listed is the final. A second folder is the full set (start, mid, win, loss, both sizes) that the final was fixed from; use it only for states the final folder does not show.
- **Finish:** `finishes/<category>/<id>/<folder>/`, files `win-*` and `loss-*` (losses split by cause where the name says so), six-frame strips at 390x844 and 375x667, some with an mp4.
- **Box:** `finishes/<category>/<id>/performance-box/`. These folders hold every round. The signed box is the newest file set (committed 23 December about 18:20; where names carry `-v2`, `-v3`, the highest). For the games whose finish folder is `final-look`, the signed box is inside `final-look/` instead: `box-*` files (Action, Strategy) or a `performance-box/` subfolder (Sports, Joulz).
- **Drawn:** how the mockup is drawn. Check it against the game's current renderer before choosing how to build it.
- Where a build note names a PR, that work is already built as a draft on the gameplay batch (PR 813).

## Rules for every arcade game

**Look**
- The build must match the signed picture at 375x667 and 390x844; list every difference before reporting.
- No instructions, labels the picture explains, aim guides or floating +points on the play screen. No strip of text above the play area. Play area as large as possible. No text cut with "…".
- Lives sit top left under the header in every game. Exceptions: High Rise (crane lamps) and Outpost (hearts on the core). Race progress sits in the header strip.
- Retro looks like a retro arcade game; Sports is premium 3D; Joulz games use black, cyan, gold and red; Cards & Board is clean and sharp.
- Captain Joulz: one final design (deep visor helmet, cyan visor, gold bolt, one cape). Masters: branch claude/action-mockups-b-dec26 (PR 823), `claude/captain-joulz/review-fix/captain-joulz-3d-sheet.png` and `captain-joulz-2d-sheet.png` (poses in `review-fix/3d/` and `2d/`). The 3D lit version is the master. 3D in Roofbound, Crazy Golf, Downhill, Slipstream; 2D in Night Shift, Moon Climb, Grappler, Rainbow Bridge. The folder `claude/captain-joulz/final/` is the older version.

**Finishes**
- The finish plays on the play screen, same camera, using what is on screen when the win or loss lands. No cut to another scene, no zoom to a close-up.
- The big moment is the whole finish, a few seconds long. No count-up rings, bars or tallies in the scene and no floating round score (the box counts). No confetti, tick or cross, praise words or +points.
- Losses are by cause where the folder has more than one, and show what was achieved.
- Retro keeps the RUN BANKED marquee after the game's own finish.
- Sports may keep what a real scoreboard shows (place, time, set score, lamp counts); no "Time up" or "+N" captions.
- Every finish is built with the FINAL art. Finishes not redrawn after the look changed keep their idea and are drawn on the final screen.

**Performance box**
- One object per game from that game's own world, its own layout and silhouette, the same object for win and loss, centred in the play area.
- Fixed contents and order: score counting up, two to four scoring parts, one result line, one button. Minimum 12 px text.
- It is separate from the answer reveal, which follows it.
- Every number shown must be possible under the game's scoring.

**Feel (Joe, in capitals): motion, animation, physics, mechanics, controls and camera must all be right.** The control is the natural action of the sport or game. See the feel notes file for each game.

**Stamps and checks.** No rule, physics, timing or scoring change without a stamp; older stamps replay as before. The look work here is view only unless a note says otherwise.


## Joulz

### The Storm (`storm`)
- **Drawn:** 2D
- **Look:** branch `codex/joulz-round-one` (PR 790, f640d7c9), `joulz/round-9/storm/`
- **Finish:** branch `codex/joulz-finishes` (PR 832, 92abbb97), `finishes/joulz/storm/` folder final-2
- **Box:** `finishes/joulz/storm/performance-box/`, newest set
- Lives (three bolts) top left. Rivals alive count top right.
- No control work: drag anywhere, as built.

### Charge & Bank (`chargebank`)
- **Drawn:** 2D
- **Look:** branch `codex/joulz-round-one` (PR 790, f640d7c9), `joulz/round-9/chargebank/`
- **Finish:** branch `codex/joulz-finishes` (PR 832, 92abbb97), `finishes/joulz/chargebank/` folder final-2
- **Box:** `finishes/joulz/chargebank/performance-box/`, newest set
- Glow on the Charge and Bank buttons; dark circle behind the held amount.

### Circuit Duel (`circuit`)
- **Drawn:** 2D
- **Look:** branch `codex/joulz-round-one` (PR 790, f640d7c9), `joulz/direction-fix/circuit/` — final (23 Dec 23:15 version: unlit tracks crisp pale steel about 3 px, only the live route glows)
- **Finish:** branch `codex/joulz-finishes` (PR 832, 92abbb97), `finishes/joulz/circuit/final-look/`
- **Box:** inside the same `final-look/` folder: `box-*` files, or its `performance-box/` subfolder (Sports and Joulz)
- Overdrive box in cyan at the bottom.
- Unlit tracks must stay readable at 375x667.

### The Divide (`divide`)
- **Drawn:** 2D
- **Look:** branch `codex/joulz-round-one` (PR 790, f640d7c9), `joulz/review-fix/divide/` — final (marker white-gold)
- **Look, full set:** branch `codex/joulz-round-one` (PR 790, f640d7c9), `joulz/round-8/divide/` — full set it was fixed from
- **Finish:** branch `codex/joulz-finishes` (PR 832, 92abbb97), `finishes/joulz/divide/` folder final-2
- **Box:** `finishes/joulz/divide/performance-box/`, newest set
- Thin rail at the bottom, no strip or frame (built in PR 854).
- Three lives: top left.

### The Reactor (`reactor`)
- **Drawn:** 2D
- **Look:** branch `codex/joulz-round-one` (PR 790, f640d7c9), `joulz/direction-fix/reactor-normal/` — final, Normal
- **Look, full set:** branch `codex/joulz-round-one` (PR 790, f640d7c9), `joulz/direction-fix/reactor-expert/` — final, Expert
- **Finish:** branch `codex/joulz-finishes` (PR 832, 92abbb97), `finishes/joulz/reactor-normal/final-look/` and `finishes/joulz/reactor-expert/final-look/`
- **Box:** the `performance-box/` subfolder inside each of those two `final-look/` folders
- Three matching columns (Heat, Power, Pressure) with its control under each (Coolant, Rods, Vent).
- Finish folders are finishes/joulz/reactor-normal/ and reactor-expert/.


## Cards & Board

### Free Cell (`freecell`)
- **Drawn:** 2D
- **Look:** branch `codex/cards-board-directions-dec26` (PR 786, 5ded1134), `cards-board/review-fix/freecell/` — final (top row fixed)
- **Look, full set:** branch `codex/cards-board-directions-dec26` (PR 786, 5ded1134), `cards-board/round-8/freecell/` — full set
- **Finish:** branch `codex/cards-board-finishes-dec26` (PR 834, 848dd895), `finishes/cards-board/freecell/` folder final
- **Box:** `finishes/cards-board/freecell/performance-box/`, newest set
- Portrait presentation: the rules page still lists this as outstanding.
- Top-row cards must sit inside their slots.

### Mahjong Solitaire (`mahjong`)
- **Drawn:** 2D
- **Look:** branch `codex/cards-board-directions-dec26` (PR 786, 5ded1134), `cards-board/review-fix/mahjong/` — final (tile faces not squashed at 375)
- **Look, full set:** branch `codex/cards-board-directions-dec26` (PR 786, 5ded1134), `cards-board/round-8/mahjong/` — full set
- **Finish:** branch `codex/cards-board-finishes-dec26` (PR 834, 848dd895), `finishes/cards-board/mahjong/` folder final
- **Box:** `finishes/cards-board/mahjong/performance-box/`, newest set
- Undo and Reset only, no Shuffle.
- Text fixes are in PR 855 (Clean sweep, 75 s).
- Its box has no turning-number counter.

### Summit (`tripeaks`)
- **Drawn:** 2D
- **Look:** branch `codex/cards-board-directions-dec26` (PR 786, 5ded1134), `cards-board/round-9/` — final: files tripeaks-*.png sit flat in this folder
- **Finish:** branch `codex/cards-board-finishes-dec26` (PR 834, 848dd895), `finishes/cards-board/tripeaks/` folder final
- **Box:** `finishes/cards-board/tripeaks/performance-box/`, newest set
- No hints, no Undo. Run count beside the waste, draws on the stock, park slot.

### Five Hands (`fivehands`)
- **Drawn:** 2D
- **Look:** branch `codex/cards-board-directions-dec26` (PR 786, 5ded1134), `cards-board/round-8/fivehands/`
- **Finish:** branch `codex/cards-board-finishes-dec26` (PR 834, 848dd895), `finishes/cards-board/fivehands/` folder final
- **Box:** `finishes/cards-board/fivehands/performance-box/`, newest set
- "Poker hands" button as drawn.
- Its box keeps the turning-number counter (the only game that does).

### Rummy Rush (`rummy`)
- **Drawn:** 2D
- **Look:** branch `codex/cards-board-directions-dec26` (PR 786, 5ded1134), `cards-board/round-8/rummy/`
- **Finish:** branch `codex/cards-board-finishes-dec26` (PR 834, 848dd895), `finishes/cards-board/rummy/` folder final
- **Box:** `finishes/cards-board/rummy/performance-box/`, newest set


## Action

### Iron Wall (`bastion`)
- **Drawn:** 3D
- **Look:** branch `claude/action-mockups-a-dec22` (PR 825, 810bc8e0), `claude/action/bastion/review-fix/`
- **Finish:** branch `design/action-finishes-dec26` (PR 830, a706edcb), `finishes/action/bastion/final-look/`
- **Box:** inside the same `final-look/` folder: `box-*` files, or its `performance-box/` subfolder (Sports and Joulz)
- JOE, 24 Dec: keep the built River Valley map exactly (bastionRev 8: hills, river, stone bridge, bend, junction) and draw it in the signed muddy, muted war look. No bright green, no castles, no bright colours. No rule or stamp change.
- No colour strips on tanks. Three tank builds by size show hits needed (Scout 1, Medium 2, Heavy 4).
- Tanks must be visible as soon as they appear far back.
- Later maps (Desert Pass, Frozen Frontier, Industrial Siege) are not part of this build; when they come, same muted palette.
- Base hits (lives): top left.

### Orbit (`orbit`)
- **Drawn:** 3D look
- **Look:** branch `claude/action-mockups-a-dec22` (PR 825, 810bc8e0), `claude/action/orbit/review-fix/` — final (rocket redrawn)
- **Look, full set:** branch `claude/action-mockups-a-dec22` (PR 825, 810bc8e0), `claude/action/orbit/round-final-2/` — full set on camera A
- **Finish:** branch `design/action-finishes-dec26` (PR 830, a706edcb), `finishes/action/orbit/` folder final-3
- **Box:** `finishes/action/orbit/performance-box/`, newest set
- Camera A (the lower one): most of the course visible, small rocket.

### Swerve (`swerve`)
- **Drawn:** 2D painted, 3D-shaded ship
- **Look:** branch `claude/action-mockups-a-dec22` (PR 825, 810bc8e0), `claude/action/swerve/review-fix/`
- **Finish:** branch `design/action-finishes-dec26` (PR 830, a706edcb), `finishes/action/swerve/` folder final-3
- **Box:** `finishes/action/swerve/performance-box/`, newest set
- Two buttons: Fire and Lance (swerveRev 4).
- Shields (lives) top left.

### High Rise (`skyline`)
- **Drawn:** 2D
- **Look:** branch `claude/action-mockups-a-dec22` (PR 825, 810bc8e0), `claude/action/skyline/review-fix/` — final (lamps, not emoji hearts)
- **Look, full set:** branch `claude/action-mockups-a-dec22` (PR 825, 810bc8e0), `claude/action/skyline/round-final/` — full set
- **Finish:** branch `design/action-finishes-dec26` (PR 830, a706edcb), `finishes/action/skyline/` folder final-3
- **Box:** `finishes/action/skyline/performance-box/`, newest set
- Hero building in today's colours (silver, yellow, dark blue).
- Lives are the three crane lamps: an agreed exception to "top left".

### Vertigo (`vertigo`)
- **Drawn:** 3D
- **Look:** branch `claude/action-mockups-a-dec22` (PR 825, 810bc8e0), `claude/action/vertigo/`
- **Finish:** branch `design/action-finishes-dec26` (PR 830, a706edcb), `finishes/action/vertigo/` folder final-3
- **Box:** `finishes/action/vertigo/performance-box/`, newest set
- Hero is a rolling metal ball: rolls with speed, leans in bends, squashes on hop, shadow stays on the track.
- No control strip: drag anywhere, tap to hop, flick up to boost (vertigoRev 3, PR 848). Optional tilt.
- Ball weight and momentum are left for a later stamp.

### Roofbound (`flip`)
- **Drawn:** 3D
- **Look:** branch `claude/action-mockups-b-dec26` (PR 823, 1848f257), `claude/action/flip/review-fix/` — final. Ignore the magenta/ subfolder
- **Finish:** branch `design/action-finishes-dec26` (PR 830, a706edcb), `finishes/action/flip/final-look/`
- **Box:** inside the same `final-look/` folder: `box-*` files, or its `performance-box/` subfolder (Sports and Joulz)
- Hazards are the cave itself: obsidian spikes with red-hot edges, open lava floor. No magenta.
- Captain: final 3D lit, about a third smaller and set lower.
- Race progress strip in the header.
- Box: the molten version (box-*.png in final-look, 24 Dec 01:10).

### Night Shift (`nightshift`)
- **Drawn:** 2D
- **Look:** branch `claude/action-mockups-b-dec26` (PR 823, 1848f257), `claude/action/nightshift/review-fix/`
- **Finish:** branch `design/action-finishes-dec26` (PR 830, a706edcb), `finishes/action/nightshift/final-look/`
- **Box:** inside the same `final-look/` folder: `box-*` files, or its `performance-box/` subfolder (Sports and Joulz)
- Captain: final 2D, with a cyan edge. No window light beams or floor cracks that look like hazards.
- Tap to walk with a dotted path (kept).
- Losses by cause: beam and time.

### Moon Climb (`ricochet`)
- **Drawn:** 2D
- **Look:** branch `claude/action-mockups-b-dec26` (PR 823, 1848f257), `claude/action/ricochet/review-fix/`
- **Finish:** branch `design/action-finishes-dec26` (PR 830, a706edcb), `finishes/action/ricochet/final-look/`
- **Box:** inside the same `final-look/` folder: `box-*` files, or its `performance-box/` subfolder (Sports and Joulz)
- Captain: final 2D. Race progress strip in the header.

### Grappler (`swing`)
- **Drawn:** 2D
- **Look:** branch `claude/action-mockups-b-dec26` (PR 823, 1848f257), `claude/action/swing/review-fix/`
- **Finish:** branch `design/action-finishes-dec26` (PR 830, a706edcb), `finishes/action/swing/final-look/`
- **Box:** inside the same `final-look/` folder: `box-*` files, or its `performance-box/` subfolder (Sports and Joulz)
- Captain: final 2D. Race progress strip in the header.


## Retro

### Hover (`hover`)
- **Drawn:** 2D
- **Look:** branch `claude/retro-mockups-a-dec22` (PR 821, 5de99b33), `claude/retro/round-3/hover/`
- **Finish:** branch `codex/retro-finishes-dec26` (PR 833, 3472d3cc), `finishes/retro/hover/` folder final-2
- **Box:** `finishes/retro/hover/performance-box/`, newest set
- Today's pixel UFO, glowing gates. Boost bar at the bottom. Race progress strip in the header.

### Breaker (`breaker`)
- **Drawn:** 2D
- **Look:** branch `claude/retro-mockups-a-dec22` (PR 821, 5de99b33), `claude/retro/round-3/breaker/`
- **Finish:** branch `codex/retro-finishes-dec26` (PR 833, 3472d3cc), `finishes/retro/breaker/` folder final-2
- **Box:** `finishes/retro/breaker/performance-box/`, newest set
- Paddle a little higher, small falling perks. Lives top left.

### Meteor (`snake`)
- **Drawn:** 2D
- **Look:** branch `claude/retro-mockups-a-dec22` (PR 821, 5de99b33), `claude/retro/round-3/snake/`
- **Finish:** branch `codex/retro-finishes-dec26` (PR 833, 3472d3cc), `finishes/retro/snake/` folder final-2
- **Box:** `finishes/retro/snake/performance-box/`, newest set
- Built as snakeRev 18 (in the batch). Shields top left.

### Blockzone (`blockfall`)
- **Drawn:** 2D
- **Look:** branch `claude/retro-mockups-a-dec22` (PR 821, 5de99b33), `claude/retro/round-2/blockfall/`
- **Finish:** branch `codex/retro-finishes-dec26` (PR 833, 3472d3cc), `finishes/retro/blockfall/` folder final-2
- **Box:** `finishes/retro/blockfall/performance-box/`, newest set
- Hold top left, next three top right.

### Gold Rush (`goldrush`)
- **Drawn:** 2D pixel
- **Look:** branch `claude/retro-mockups-a-dec22` (PR 821, 5de99b33), `claude/retro/review-fix/goldrush/` — final (pixel buttons)
- **Look, full set:** branch `claude/retro-mockups-a-dec22` (PR 821, 5de99b33), `claude/retro/round-3/goldrush/` — full set
- **Finish:** branch `codex/retro-finishes-dec26` (PR 833, 3472d3cc), `finishes/retro/goldrush/` folder final-2
- **Box:** `finishes/retro/goldrush/performance-box/`, newest set
- Hero is a spiral digger, not a person. "Depth 43 of 80" and a depth gauge.
- Swipe to dig (goldrushRev 3, PR 850). TNT bottom right with a dot per charge, small recover bottom left. No four-way pad on screen.
- The finish was drawn before the deep map: keep the idea, draw it on the deep cave.

### Touchdown (`touchdown`)
- **Drawn:** 2D pixel
- **Look:** branch `claude/retro-mockups-a-dec22` (PR 821, 5de99b33), `claude/retro/review-fix/touchdown/` — final (pixel buttons, bigger dials)
- **Look, full set:** branch `claude/retro-mockups-a-dec22` (PR 821, 5de99b33), `claude/retro/round-3/touchdown/` — full set
- **Finish:** branch `codex/retro-finishes-dec26` (PR 833, 3472d3cc), `finishes/retro/touchdown/` folder final-2
- **Box:** `finishes/retro/touchdown/performance-box/`, newest set
- Pad keeps green, yellow, red zones. No light beams from the landing lights.

### Tempo (`beat`)
- **Drawn:** 2D
- **Look:** branch `claude/retro-mockups-b-dec-2026` (PR 820, 74d4a98d), `claude/retro/round-3/beat/`
- **Finish:** branch `codex/retro-finishes-dec26` (PR 833, 3472d3cc), `finishes/retro/beat/` folder final-2
- **Box:** `finishes/retro/beat/performance-box/`, newest set
- Tile length and design show tap, double tap, hold, swipe. "Perfect" in white just above the tap box.
- Joe still has to listen to every track.

### Fission (`burst`)
- **Drawn:** 2D
- **Look:** branch `claude/retro-mockups-b-dec-2026` (PR 820, 74d4a98d), `claude/retro/round-3/burst/`
- **Finish:** branch `codex/retro-finishes-dec26` (PR 833, 3472d3cc), `finishes/retro/burst/` folder final-2
- **Box:** `finishes/retro/burst/performance-box/`, newest set
- Edge buttons kept (Joe said no to drag). Lives top left.

### Spacewalk (`cross`)
- **Drawn:** 2D
- **Look:** branch `claude/retro-mockups-b-dec-2026` (PR 820, 74d4a98d), `claude/retro/review-fix/cross/` — final (astronaut pixel size)
- **Look, full set:** branch `claude/retro-mockups-b-dec-2026` (PR 820, 74d4a98d), `claude/retro/round-3/cross/` — full set
- **Finish:** branch `codex/retro-finishes-dec26` (PR 833, 3472d3cc), `finishes/retro/cross/` folder final-2
- **Box:** `finishes/retro/cross/performance-box/`, newest set
- JOE: lives move to top left (the picture has them bottom left).

### Rally (`rally`)
- **Drawn:** 2D
- **Look:** branch `claude/retro-mockups-b-dec-2026` (PR 820, 74d4a98d), `claude/retro/round-3/rally/`
- **Finish:** branch `codex/retro-finishes-dec26` (PR 833, 3472d3cc), `finishes/retro/rally/` folder final-2
- **Box:** `finishes/retro/rally/performance-box/`, newest set
- JOE: lives move to top left (the picture has dots bottom left).
- Top-corner targets must not look like bumpers.

### Wavefront (`wavefront`)
- **Drawn:** 2D
- **Look:** branch `claude/retro-mockups-b-dec-2026` (PR 820, 74d4a98d), `claude/retro/round-3/wavefront/`
- **Finish:** branch `codex/retro-finishes-dec26` (PR 833, 3472d3cc), `finishes/retro/wavefront/` folder final-2
- **Box:** `finishes/retro/wavefront/performance-box/`, newest set
- Background changes with the waves. Defensive line hidden, lights only when an enemy nears. Lives top left.

### Pinball (`pinball`)
- **Drawn:** 2D
- **Look:** branch `codex/retro-round-one-dec26` (PR 795, edb5fa56), `retro/review-fix/pinball/` — final ramps: the picture holds two tables side by side, the RIGHT one "Revised ramps and arch" is final
- **Look, full set:** branch `codex/retro-round-one-dec26` (PR 795, edb5fa56), `retro/round-5/pinball/` — full set
- **Finish:** branch `codex/retro-finishes-dec26` (PR 833, 3472d3cc), `finishes/retro/pinball/` folder final-2
- **Box:** `finishes/retro/pinball/performance-box/`, newest set
- Plunger: pull down and let go, no meter, no auto launch (pinRev 13, PR 852). Taller table.


## Sports

### Flightpath (`bullseye`)
- **Drawn:** 3D
- **Look:** branch `claude/sports-mockups-a` (PR 828, e2da3161), `claude/sports/review-fix/bullseye/` — final: near, middle, far
- **Look, full set:** branch `claude/sports-mockups-a` (PR 828, e2da3161), `claude/sports/round-3/bullseye/` — earlier full set
- **Finish:** branch `codex/sports-finishes-dec26` (PR 831, e253aa90), `finishes/sports/bullseye/` folder final-3
- **Box:** `finishes/sports/bullseye/performance-box/`, newest set
- Target distance grows through the round (the code shrinks the target per arrow).

### Swish (`bintoss`)
- **Drawn:** 3D
- **Look:** branch `claude/sports-mockups-a` (PR 828, e2da3161), `claude/sports/round-4/bintoss/`
- **Finish:** branch `codex/sports-finishes-dec26` (PR 831, e253aa90), `finishes/sports/bintoss/` folder final-3
- **Box:** `finishes/sports/bintoss/performance-box/`, newest set
- Tap objects to call them, then flick. No aim line, no power bar (binRev 12, PR 849).

### Crazy Golf (`minigolf`)
- **Drawn:** 3D
- **Look:** branch `claude/sports-mockups-b-dec22` (PR 827, 5d40a252), `claude/sports/direction-fix/minigolf/` — opening sweep frames
- **Look, full set:** branch `claude/sports-mockups-b-dec22` (PR 827, 5d40a252), `claude/sports/review-fix/minigolf/` — final play look (ball, club, buttons)
- **Finish:** branch `codex/sports-finishes-dec26` (PR 831, e253aa90), `finishes/sports/minigolf/` folder final-3
- **Box:** `finishes/sports/minigolf/performance-box/`, newest set
- JOE, 24 Dec: the opening sweep over the hole plays BEFORE the clock starts, a tap skips it, view only. Not in the code yet.
- Low camera behind the ball with the map button. A club (putter or wedge, no golfer) strikes the ball (golfRev 7, PR 851).
- Captain, where shown: final 3D from the master sheet.

### Cue Ball (`pool`)
- **Drawn:** 3D
- **Look:** branch `codex/sports-directions-r1` (PR 796, a2ebbe09), `sports/direction-fix/pool/` — final: camera B, plain short line with no arrowhead
- **Finish:** branch `codex/sports-finishes-dec26` (PR 831, e253aa90), `finishes/sports/pool/final-look/`
- **Box:** inside the same `final-look/` folder: `box-*` files, or its `performance-box/` subfolder (Sports and Joulz)
- Aiming view from behind the white (camera B) with the corner table map; built in PR 851 (poolRev 9) behind a switch that stays OFF for players until Joe's phone test. Top-down only on weak phones.
- One cue action; spin by a small cue ball with a red dot.
- Finish starts on white-black contact, same camera, no cut.

### Curl Champ (`curling`)
- **Drawn:** 3D
- **Look:** branch `claude/sports-mockups-a` (PR 828, e2da3161), `claude/sports/review-fix/curling/` — final, including the raised aim view
- **Look, full set:** branch `claude/sports-mockups-a` (PR 828, e2da3161), `claude/sports/round-4/curling/` — earlier full set
- **Finish:** branch `codex/sports-finishes-dec26` (PR 831, e253aa90), `finishes/sports/curling/final-look/`
- **Box:** inside the same `final-look/` folder: `box-*` files, or its `performance-box/` subfolder (Sports and Joulz)
- OUT OF DATE IN THE PICTURES: In, Out, power bar and Throw. curlRev 7 (PR 849) has none: one flowing delivery, power shown live during the push.
- Hero slides out with the stone, camera follows, swipe to brush.

### Home Run (`homerun`)
- **Drawn:** 3D
- **Look:** branch `claude/sports-mockups-b-dec22` (PR 827, 5d40a252), `claude/sports/review-fix/homerun/` — final: no buttons
- **Look, full set:** branch `claude/sports-mockups-b-dec22` (PR 827, 5d40a252), `claude/sports/homerun/` — earlier full set
- **Finish:** branch `codex/sports-finishes-dec26` (PR 831, e253aa90), `finishes/sports/homerun/` folder final-3
- **Box:** `finishes/sports/homerun/performance-box/`, newest set
- No buttons: the swipe is the swing (homerunRev 9, PR 851).
- Batter's feet must not be covered at 375x667.

### Top Bins (`freekick`)
- **Drawn:** 3D
- **Look:** branch `claude/sports-mockups-a` (PR 828, e2da3161), `claude/sports/review-fix/freekick/` — final
- **Look, full set:** branch `claude/sports-mockups-a` (PR 828, e2da3161), `claude/sports/round-4/freekick/` — full set and motion strips
- **Finish:** branch `codex/sports-finishes-dec26` (PR 831, e253aa90), `finishes/sports/freekick/` folder final-3
- **Box:** `finishes/sports/freekick/performance-box/`, newest set
- Low camera behind the ball; number 10 runs up and strikes; wall jumps; keeper dives (freekickRev 10, PR 849).
- Direct and Short pass buttons. Flick through the ball, no aim line.

### Apex (`racing`)
- **Drawn:** 3D
- **Look:** branch `claude/sports-mockups-b-dec22` (PR 827, 5d40a252), `claude/sports/direction-fix/racing/` — final camera (harbour, park, ridge)
- **Look, full set:** branch `claude/sports-mockups-b-dec22` (PR 827, 5d40a252), `claude/sports/round-2/racing/` — full set
- **Finish:** branch `codex/sports-finishes-dec26` (PR 831, e253aa90), `finishes/sports/racing/final-look/`
- **Box:** inside the same `final-look/` folder: `box-*` files, or its `performance-box/` subfolder (Sports and Joulz)
- NOT BUILT BY ANY SESSION: the lower camera with the horizon in the top quarter. View only.
- Two laps, one push to pass.

### Ringer (`alleyroll`)
- **Drawn:** 3D
- **Look:** branch `claude/sports-mockups-a` (PR 828, e2da3161), `claude/sports/review-fix/alleyroll/` — final (sign spacing and size)
- **Look, full set:** branch `claude/sports-mockups-a` (PR 828, e2da3161), `claude/sports/alleyroll/` — full set
- **Finish:** branch `codex/sports-finishes-dec26` (PR 831, e253aa90), `finishes/sports/alleyroll/` folder final-3
- **Box:** `finishes/sports/alleyroll/performance-box/`, newest set
- Ball must not be cut off at 375x667.

### Downhill (`downhill`)
- **Drawn:** 3D
- **Look:** branch `claude/sports-mockups-b-dec22` (PR 827, 5d40a252), `claude/sports/direction-fix/downhill/` — final camera
- **Look, full set:** branch `claude/sports-mockups-b-dec22` (PR 827, 5d40a252), `claude/sports/round-2/downhill/` — full set
- **Finish:** branch `codex/sports-finishes-dec26` (PR 831, e253aa90), `finishes/sports/downhill/final-look/`
- **Box:** inside the same `final-look/` folder: `box-*` files, or its `performance-box/` subfolder (Sports and Joulz)
- Long steep mountain and the lower camera are built (downhillRev 3, PR 849).
- Captain as the skier: final 3D from the master sheet.

### Slipstream (`slipstream`)
- **Drawn:** 3D
- **Look:** branch `claude/sports-mockups-b-dec22` (PR 827, 5d40a252), `claude/sports/direction-fix/slipstream/` — final camera
- **Look, full set:** branch `claude/sports-mockups-b-dec22` (PR 827, 5d40a252), `claude/sports/review-fix/slipstream/` — final details (judge)
- **Finish:** branch `codex/sports-finishes-dec26` (PR 831, e253aa90), `finishes/sports/slipstream/final-look/`
- **Box:** inside the same `final-look/` folder: `box-*` files, or its `performance-box/` subfolder (Sports and Joulz)
- NOT BUILT BY ANY SESSION: the lower camera. View only.
- Captain as the rider: final 3D from the master sheet.

### Puck Rush (`puckrush`)
- **Drawn:** 3D
- **Look:** branch `claude/sports-mockups-a` (PR 828, e2da3161), `claude/sports/round-2/puckrush/` — final
- **Look, full set:** branch `claude/sports-mockups-a` (PR 828, e2da3161), `claude/sports/puckrush/` — full set
- **Finish:** branch `codex/sports-finishes-dec26` (PR 831, e253aa90), `finishes/sports/puckrush/` folder final-3
- **Box:** `finishes/sports/puckrush/performance-box/`, newest set
- Stick follows the thumb and strikes the puck (puckRev 3, PR 851). No aim line.


## Strategy

### Gemstone (`matchup`)
- **Drawn:** 2D
- **Look:** branch `codex/strategy-directions-dec26` (PR 789, bdc07050), `strategy/round-3/matchup/`
- **Finish:** branch `codex/strategy-finishes-dec26` (PR 835, ad3de3ef), `finishes/strategy/matchup/` folder final (win) and final-2 (the time-out loss)
- **Box:** `finishes/strategy/matchup/performance-box/`, newest set
- Two-row refill preview at the top, goal counts at the bottom.

### Coral Pop (`bubble`)
- **Drawn:** 2D
- **Look:** branch `claude/strategy-mockups-dec-2026` (PR 826, 1f711170), `claude/strategy/review-fix/bubble/` — final (crab icon)
- **Look, full set:** branch `claude/strategy-mockups-dec-2026` (PR 826, 1f711170), `claude/strategy/round-5/bubble/` — full set
- **Finish:** branch `codex/strategy-finishes-dec26` (PR 835, ad3de3ef), `finishes/strategy/bubble/` folder final
- **Box:** `finishes/strategy/bubble/performance-box/`, newest set
- Earned-specials chamber left of the launcher. Icons in the bubbles.

### Rainbow Bridge (`inkbridge`)
- **Drawn:** 2D
- **Look:** branch `claude/strategy-mockups-dec-2026` (PR 826, 1f711170), `claude/strategy/round-5/inkbridge/`
- **Finish:** branch `codex/strategy-finishes-dec26` (PR 835, ad3de3ef), `finishes/strategy/inkbridge/` folder final-2
- **Box:** `finishes/strategy/inkbridge/performance-box/`, newest set
- Thin drawn lines, rich ink par line. Undo, Reset, Release.
- Captain beside the pot: final 2D from the master sheet (sprite also in claude/strategy/src/art/captain/).

### Outpost (`outpost`)
- **Drawn:** 3D look
- **Look:** branch `codex/strategy-directions-dec26` (PR 789, bdc07050), `strategy/review-fix/outpost/` — final (shield soldier)
- **Look, full set:** branch `codex/strategy-directions-dec26` (PR 789, bdc07050), `strategy/round-4/outpost/` — full set, open valley
- **Finish:** branch `codex/strategy-finishes-dec26` (PR 835, ad3de3ef), `finishes/strategy/outpost/` folder final
- **Box:** `finishes/strategy/outpost/performance-box/`, newest set
- Hearts on the core are the lives: an agreed exception to "top left".
- Upgrade names as in code (Arc, Lance and so on).

### Tilt (`tilt`)
- **Drawn:** 3D
- **Look:** branch `claude/strategy-mockups-dec-2026` (PR 826, 1f711170), `claude/strategy/direction-fix/tilt/` — final (black holes, 32 px bright marbles, quieter walls)
- **Look, full set:** branch `claude/strategy-mockups-dec-2026` (PR 826, 1f711170), `claude/strategy/round-5/tilt/` — full set
- **Finish:** branch `codex/strategy-finishes-dec26` (PR 835, ad3de3ef), `finishes/strategy/tilt/final-look/`
- **Box:** inside the same `final-look/` folder: `box-*` files, or its `performance-box/` subfolder (Sports and Joulz)
- The table visibly dips to the side it is tilted and the marbles roll.

## App screens handled in this thread

**Signed**
- **Front door** (app icon, opening page, loading mark): branch `codex/front-door-dec23` (PR 844, 012b0e5c), `front-door/final/`. Icon C3 (glowing gold on black, slim bolt) is the main icon; A3 is an alternative players can choose (`final/C3/`, `final/A3/`). Opening: the bolt fills, shakes and sparks, then settles into Home (`opening-full.mp4`, `opening-calm.mp4` for reduced motion). One loading mark: the bolt filling with the cyan arc round it. The in-app Charge bolt follows the chosen icon shape.
- **Round intro and countdown:** branch `codex/round-moments-dec23` (PR 843, a6757d30), `round-moments/final/`. Both ENHANCE the live screens (`src/components/duel/RoundIntro.tsx`, `src/components/moments/CountdownCharge.tsx`), they do not replace them. Intro: the Medium version, with the light level pill (no background), no background on the chat button and none on the points parts under the demo. Countdown: Bold, with B's bolt in the middle, and the game screen visible behind at 10% strength. The game stays frozen until GO.
- **No time's up card.** The time-out loss finish is that moment.
- **Game header** (Hybrid A, red countdown) and **answer reveal** (option B, score at top) stay as already signed and built.

**Parked by Joe until other things are final (do not build)**
- Rooms and lobby: PR 845, `codex/rooms-lobby-dec23`. Leanings only: create or join A but sharper, lobby C seat ring, match found too dark.
- Results, standings and leaderboards: PR 846, `codex/results-final-dec23`. Not reviewed.
- Home and tabs: PR 847, `codex/platform-final-dec23`. Not shown to Joe.

## Gameplay code the looks are built on

- Captain's batch: PR 813, `claude/gameplay-batch-dec22` (3d55db2c).
- Seven control drafts based on it, all check lines approved by Joe, not yet merged into the batch: 848 Vertigo, 849 Downhill, Swish, Top Bins, Curl Champ, 850 Gold Rush, 851 Puck Rush, Home Run, Crazy Golf, Cue Ball, 852 Pinball, 854 The Divide, 855 Mahjong text. The captain merge message was given to Joe at 01:08; it is not confirmed sent.

## Still out with a session

Nothing on the arcade mockup side. Roofbound's box was the last item and Joe passed it at 01:15.

## What the plan must not miss

1. **Merge the seven control drafts first.** A look session that starts from the bare batch will build on old controls (power bars, aim lines, strips) that the signed pictures no longer have.
2. **Apex and Slipstream's lower cameras** belong to no session yet.
3. **Crazy Golf's opening sweep** is new view code and needs the clock to start after it.
4. **Iron Wall** keeps its built map; only the dressing changes. A session matching the picture literally would redraw the roads.
5. **Curl Champ's pictures are out of date** on the bottom bar; the code is right.
6. **Performance-box folders hold old rounds.** Take the newest set, or the box inside `final-look/` where that folder exists.
7. **Finishes for about 17 games were drawn before small look fixes** (single items such as a rocket, a crab, a sign). They were not redrawn: the build uses the final art in them.
8. **The Captain** is taken from the master sheets, never from an older game folder.
9. **Intro demos** are re-recorded once, after tuning. Stills show until then.
10. **Tuning numbers are first guesses** until Joe plays on his phone, and he still has to listen to Tempo's tracks.
11. **Cue Ball's behind-the-white view** stays off for players until Joe's phone test.
12. **Limits of my checking:** I compared Normal mid-play screens only, ran nothing, and did not study every finish frame. Drawn 2D or 3D is how the picture looks, not a statement about the renderer.
