# The framed game screen, built beside signed (25 Dec 2026)

`<game>.webp`: the signed picture on the left, the built screen on the right, at 1440x900 and 1920x1080. `others-1` to `others-3`: the 82 games with no
signed picture of their own, in their category's frame and room, at 1440x900. All of it is a headless browser's picture: nothing here was seen on a real monitor.

**Differences on every game**: test rooms have letter avatars and no movement arrows, and the right groove shows only your own racer, because the test room sends
no live places. The full-screen and menu icons are the app's own. On-screen buttons keep their small key hints. Counts read as the app writes them ("0 / 35").

**Cost**: the pictures a game downloads, and the time between frames with the CPU slowed four times at 1440x900, today's arena → framed (average, then
the slowest twentieth), in ms. Headless Chromium draws in software and two games were measured at a time: compare the two figures, never read them as a frame rate.

## Games with a signed picture

| Game | Differences from its picture | Pictures | Average ms | Slowest 5% ms |
|---|---|---|---|---|
| Nucleus (`wordsmith`) | Ring about 5% smaller. The clear-tile key hint shows on the Clear button, as today. | 180 KB | 20.5 → 19.1 | 60.7 → 55.4 |
| Polypotions (`tubes`) | The pours figure says "Pours of 26". Undo and Reset stand at the two sides, not together. | 158 KB | 17.3 → 17.1 | 41.3 → 39.1 |
| Meteor (`snake`) | Also shows Loop and Save. | 86 KB | 24.5 → 20.4 | 55.1 → 48.3 |
| Cue Ball (`pool`) | None beyond the general ones. | 91 KB | 91.4 → 67.4 | 142.5 → 95.4 |
| Moon Climb (`ricochet`) | None beyond the general ones. | 80 KB | 57.1 → 43.5 | 82.8 → 70.1 |
| Crazy Golf (`minigolf`) | Figures say "Hole 1 of 5, Par 3, Stroke 1 of 6" (signed: Hole, Shots). | 214 KB | 161.7 → 99.3 | 237.2 → 150.1 |
| Interlock (`tilegrid`) | Shows Tiles left only (signed also Words). The board keeps today's light wood; the signed picture has a dark one. | 175 KB | 20.5 → 17.4 | 56.5 → 48.7 |
| Counterweight (`balance`) | One extra goal line under the rounds. | 118 KB | 18.8 → 17.2 | 54.4 → 44.6 |
| Kakuro (`kakuro`) | The board keeps today's cream cells, joined grid and icon keys; the signed picture has white cells with gaps. | 114 KB | 19.1 → 16.8 | 53.6 → 38.5 |
| Island Link (`bridges`) | Shows Moves and Islands (signed: Bridges, Moves). The sea keeps today's blue; signed is green. | 111 KB | 22 → 19.8 | 69.9 → 55.2 |
| Skid (`iceslide`) | Rink about 3% wider: the game sizes its own squares. | 119 KB | 17.4 → 18.7 | 44.2 → 50 |
| Turntable (`rings`) | None beyond the general ones. | 101 KB | 18.6 → 16.7 | 50.9 → 32.5 |
| Hundred Metres (`sprint`) | No score or Best (the game has neither while running). It is a puzzle in the app, so the right groove shows who has finished. | 153 KB | 18.5 → 16.8 | 48.3 → 40.6 |
| Pull! (`clayshoot`) | Says Clays 0/25 and Shells (signed: Hits, Shells). | 156 KB | 21.9 → 18.8 | 56.1 → 45.8 |
| Landing Lights (`landing`) | Says Landed 0/26 and Close calls (signed: Landed). | 82 KB | 22.9 → 19.6 | 54.7 → 47.2 |
| Double Take (`spotdiff`) | No "Picture 1/5" figure; the dots on the board show it. | 81 KB | 16.9 → 17 | 40.4 → 36.6 |
| Breaker (`breaker`) | Shows Bricks, Lives and Gold (signed: Level, Lives). The lives are not repeated on the board. | 115 KB | 22.4 → 20.9 | 53.9 → 49.3 |
| Grappler (`swing`) | Shows Course % and Falls (signed: Run, Rings). | 144 KB | 23.1 → 20.6 | 53.9 → 49.9 |
| The Reactor (`reactor`) | None beyond the general ones. | 172 KB | 52.6 → 41.8 | 105.4 → 75.2 |
| Curl Champ (`curling`) | None beyond the general ones. | 150 KB | 209 → 93.7 | 265.9 → 132.1 |
| Mahjong Solitaire (`mahjong`) | Also shows Bridges. At 1440x900 the Reset key line is left out for room (the button is on the board). | 121 KB | 20.4 → 20.4 | 51.1 → 51.1 |
| Summit (`tripeaks`) | Shows Cleared 0/28, Drawn and Stock par (signed: Cleared, Run). | 124 KB | 61.5 → 61.1 | 92.8 → 119 |
| Outpost (`outpost`) | Wave reads 0/8. | 115 KB | 20.3 → 19.2 | 45.6 → 42 |
| Coral Pop (`bubble`) | Shows Bubbles and Treasure (signed: Shots, Popped). | 157 KB | 22.9 → 19.2 | 54.4 → 43.5 |
| Regions (`fillomino`) | None beyond the general ones (signed at 1920x1080 only). | 95 KB | 18.5 → 19.6 | 57.1 → 51.5 |
| The Divide (`divide`) | Also shows Lives, and Land with its target (signed at 1920x1080 only). | 162 KB | 48.3 → 35 | 77.6 → 61 |

## The other games

| Game | Figures on the left board | Pictures | Average ms | Slowest 5% ms |
|---|---|---|---|---|
| Apex (`racing`) | Score | 74 KB | 229.5 → 100.5 | 333.9 → 143.9 |
| Ascend (`numhunt`) | Found | 133 KB | 17.1 → 17.1 | 40.6 → 37 |
| Ball Tracker (`balltrack`) | Changes, Par | 95 KB | 25.8 → 22.7 | 74.2 → 67.3 |
| Ballpark (`numline`) | Line, Placed | 101 KB | 17.3 → 18 | 43.9 → 50.3 |
| Blockzone (`blockfall`) | Score, Lines, Speed | 102 KB | 24.2 → 20.9 | 59.7 → 51.7 |
| Blueprint (`blueprint`) | Cubes, Par | 92 KB | 18.4 → 19.1 | 51.1 → 56.5 |
| Bomb Defusal (`bomb`) | Steps | 77 KB | 23 → 17.9 | 58.3 → 42.1 |
| Bonk (`whack`) | Score | 133 KB | 21.5 → 19.9 | 60 → 48.7 |
| Box Six (`sudoku`) | Filled | 95 KB | 17.6 → 17.4 | 48.8 → 47.5 |
| Charge & Bank (`chargebank`) | Score | 162 KB | 37.5 → 29.1 | 66.9 → 54 |
| Checkout (`checkout`) | none | 101 KB | 20.9 → 20.7 | 57 → 60.5 |
| Chroma Lines (`flow`) | Pairs | 92 KB | 22.1 → 22.9 | 56.4 → 66.9 |
| Circuit Duel (`circuit`) | Score, Lives | 94 KB | 51.1 → 42.3 | 83 → 70.5 |
| Codebreaker (`codebreaker`) | Tries, Target | 95 KB | 79 → 71.5 | 161.1 → 143.4 |
| Colour Flood (`flood`) | Pours, Par | 95 KB | 20.6 → 17.4 | 56.1 → 43.1 |
| Common Ground (`commonground`) | Found | 77 KB | 18.3 → 16.8 | 56.5 → 43 |
| Crowns (`queens`) | Moves | 95 KB | 18.4 → 18.5 | 49.4 → 48.7 |
| Don’t Break the Chain (`chain`) | Links | 133 KB | 17.2 → 16.8 | 46.7 → 38.5 |
| Downhill (`downhill`) | Score | 74 KB | 224.5 → 210.1 | 263.3 → 254.2 |
| Exact (`target`) | Moves, Par | 101 KB | 17.5 → 17.1 | 44.3 → 44 |
| Fission (`burst`) | Score, Wave, Lives | 102 KB | 47.6 → 34.3 | 72.3 → 60 |
| Five Hands (`fivehands`) | Score, Turn, Hands | 105 KB | 52.8 → 51.1 | 94.5 → 104.3 |
| Flightpath (`bullseye`) | Score | 74 KB | 79.6 → 77.7 | 123.5 → 110.9 |
| Forage (`wordhunt`) | Points | 146 KB | 21.8 → 20.7 | 66.3 → 63.2 |
| Free Cell (`freecell`) | Score, Moves, Home, Par | 105 KB | 26.3 → 22.4 | 53.5 → 45.2 |
| Gemstone (`matchup`) | Score, Chests, Gems, Refills, Circle, Square, Triangle, Diamond, Star, Hexagon | 94 KB | 24.5 → 22.6 | 61.6 → 62.3 |
| Gold Rush (`goldrush`) | Score, Banked, Aboard, Depth, TNT, Digger | 102 KB | 28.9 → 24.3 | 64.2 → 57.1 |
| Gridlock (`unblock`) | Moves, Par | 92 KB | 43 → 35.4 | 112.7 → 99.6 |
| Hanoi (`tower`) | Moves, Par, On gold | 95 KB | 17 → 17.1 | 39.8 → 41.5 |
| Heave (`push`) | Home, Moves, Par | 92 KB | 16.9 → 16.9 | 35.9 → 38.5 |
| High Rise (`skyline`) | Score | 162 KB | 29 → 21.6 | 58.2 → 47.9 |
| Home Run (`homerun`) | Score | 74 KB | 342.9 → 163.6 | 423.7 → 237.6 |
| Hover (`hover`) | Score, Speed, Shields | 102 KB | 38 → 25.5 | 72.9 → 53.3 |
| Integer Pyramid (`numpyramid`) | Pair | 101 KB | 20.5 → 21.2 | 59.3 → 66.7 |
| Iron Wall (`bastion`) | Score, Wave, Base | 162 KB | 60.4 → 46.4 | 89.4 → 74.7 |
| Labyrinth (`maze`) | Moves, Par | 77 KB | 17.4 → 17.3 | 38.2 → 45.4 |
| Lamplighter (`lightup`) | Moves | 95 KB | 20.6 → 17.2 | 56.3 → 44.5 |
| Lightbender (`laser`) | Mirrors, Par, Shots | 92 KB | 21.5 → 22.7 | 65.3 → 71.2 |
| Lookout (`wordsearch`) | Found | 146 KB | 20.7 → 17.6 | 58 → 49.3 |
| Loopline (`fences`) | Moves | 95 KB | 21.5 → 20.6 | 65.6 → 63.7 |
| Matchmaker (`pairmatch`) | Pairs left, Misses | 77 KB | 17.4 → 17.7 | 44.1 → 48 |
| Minefield (`minesweeper`) | Score, Safe, Mines, Hits | 95 KB | 22.8 → 20.3 | 57.7 → 52.8 |
| Mosaic (`nonogram`) | Lines matched | 95 KB | 18.6 → 18.9 | 47.4 → 50.6 |
| Night Shift (`nightshift`) | Score | 162 KB | 44.9 → 32.5 | 75 → 61.2 |
| Orbit (`orbit`) | Score | 162 KB | 114.3 → 105.3 | 163.3 → 143.3 |
| Pinball (`pinball`) | Score, Table, Drop, Combo, Joulz, Call, Skill, Multi, Jack, Balls left | 102 KB | 31.4 → 24 | 63.7 → 52.8 |
| Pipeline (`pipes`) | Filled, Turns, Par | 92 KB | 20.6 → 17.4 | 56.7 → 43.7 |
| Puck Rush (`puckrush`) | Score | 74 KB | 133.5 → 134.7 | 185.6 → 189.1 |
| Rainbow Bridge (`inkbridge`) | Score, Level, Ink | 94 KB | 22.1 → 19.9 | 55.6 → 51 |
| Rally (`rally`) | Score, Finishes, Setups, Lives | 102 KB | 47 → 35.5 | 72.7 → 61.3 |
| Ringer (`alleyroll`) | Score | 74 KB | 140.9 → 144.6 | 181.4 → 176.9 |
| Roofbound (`flip`) | none | 162 KB | 143.6 → 131.3 | 179 → 184.8 |
| Round Trip (`roundtrip`) | Loop, Return | 95 KB | 19.4 → 17.1 | 47.9 → 32.9 |
| Roundabout (`letterwheel`) | Words | 146 KB | 21.3 → 21.2 | 64.4 → 59.9 |
| Rummy Rush (`rummy`) | Score, Turn, Par, Stock, Melded | 105 KB | 43.6 → 35.5 | 89.2 → 81.8 |
| Safe Cracker (`safe`) | Keys | 95 KB | 20.6 → 17.8 | 59.3 → 47.5 |
| Shikaku (`shikaku`) | Covered | 95 KB | 17.4 → 17.7 | 47.7 → 47.4 |
| Slider (`wordslide`) | Moves, Par, Padlocks left | 146 KB | 19.8 → 18.7 | 58.1 → 51.9 |
| Slipstream (`slipstream`) | Score | 74 KB | 169.8 → 163.1 | 237.8 → 239.1 |
| Snap (`snap`) | Caught, Wrong | 133 KB | 17.8 → 17.8 | 48.4 → 47.2 |
| Spacewalk (`cross`) | Score, Deliveries, Lives | 102 KB | 49.7 → 39.7 | 78.8 → 63 |
| Strikeout (`strikeout`) | Strikes left | 146 KB | 21.3 → 19 | 60.2 → 52.3 |
| Swapword (`swapword`) | Swaps left, Par | 146 KB | 19.9 → 18 | 54.1 → 49.7 |
| Swerve (`swerve`) | Score | 162 KB | 34.2 → 29.8 | 76.7 → 58.9 |
| Swish (`bintoss`) | Score | 74 KB | 63.9 → 59.4 | 89.6 → 80.8 |
| Tempo (`beat`) | Score, Combo, Choices | 102 KB | 47.2 → 36.3 | 75 → 61.9 |
| Tenfall (`tendrop`) | Score | 133 KB | 31.8 → 26.6 | 62.3 → 56.8 |
| Tents and Trees (`tents`) | Tents, Moves | 95 KB | 17.8 → 17.1 | 48.9 → 44 |
| Tessellate (`blockparty`) | Pieces | 92 KB | 54 → 45.4 | 145.1 → 127 |
| The Storm (`storm`) | Score, Lives | 162 KB | 41.7 → 31.7 | 82.8 → 69.9 |
| Three Cups (`cups`) | Round, Right, Missed | 77 KB | 18.7 → 17.7 | 48.7 → 44.8 |
| Tilt (`tilt`) | Score | 94 KB | 71.8 → 68.9 | 117 → 106.8 |
| Top Bins (`freekick`) | Score | 74 KB | 81.3 → 79 | 120.4 → 124.5 |
| Topsy-Turvy (`gravity`) | Tilts, Par | 92 KB | 20.8 → 20.8 | 60.4 → 59.9 |
| Touchdown (`touchdown`) | Score, Pad, undefined, Perfect | 102 KB | 18.6 → 17.3 | 43.8 → 40.6 |
| Trail (`trail`) | Path | 95 KB | 17.3 → 17.1 | 44.6 → 42 |
| Trio (`trio`) | Trios | 92 KB | 17.5 → 17.2 | 45.9 → 42.2 |
| True Colours (`truecolours`) | Right, Wrong, Too slow | 133 KB | 26.3 → 24.4 | 54.3 → 48.2 |
| Untangle (`untangle`) | Moves, Par, Crossings | 92 KB | 20.1 → 18.4 | 57 → 49.9 |
| Vertigo (`vertigo`) | Score | 162 KB | 114.5 → 109.8 | 153.7 → 161.4 |
| Wavefront (`wavefront`) | Score, Wave, Lives | 102 KB | 54.5 → 39.6 | 85.3 → 66.7 |
| Word Thief (`wordthief`) | Points | 146 KB | 20.1 → 17.7 | 54.1 → 46.9 |
