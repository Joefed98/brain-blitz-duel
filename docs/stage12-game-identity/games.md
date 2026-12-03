# Every game's identity (stage 12, draft for Joe)

83 active games from main's registry (3 Dec 2026). ★ = in the first 20. Perfect-moment names are drafts: they go into
`src/lib/words/moments.ts` once approved. Overcharge: **done** (already on main's stamps), **yes** (fits: the core earns
steadily, an 8 s window can't land on one sparse event), **no** (with the reason). Puzzles have no sim ticks, so
Overcharge is an arcade-engine feature only. Each family's finish template is in README.md; the column says the game's
own touch.

## Word: template "Word wall" (family colour `--category-word`)

| Game | Motif (solid) | Perfect moment | Finish touch | Overcharge |
|---|---|---|---|---|
| ★ Nucleus `wordsmith` | Hexagon with a core (mock B) | **Every tile** (a word using all seven) | The every-tile word lifted in gold over the list | no: puzzle |
| Interlock `tilegrid` | Cross of tiles (mock B) | **Locked in** | The mini crossword lights across, then down | no: puzzle |
| Slider `wordslide` | Four bars, one offset | **On par** | The five rows slide home as words | no: puzzle |
| Forage `wordhunt` | A traced path through four dots | **Long trace** (7+ letters) | The longest trace redrawn over the grid | no: puzzle |
| Lookout `wordsearch` | A ringed run of cells | **Sharp eye** (the bonus word) | Each found word ringed in turn | no: puzzle |
| Roundabout `letterwheel` | Wheel with spokes | **Full wheel** | The crossword fills word by word | no: puzzle |
| ★ Strikeout `strikeout` | Tile crossed by one bar | **Clean strike** (a word with no strikes) | The five words stack in gold order | no: puzzle |
| Cryptogrid `codeword` | Key in a grid cell | **Cracked clean** | Numbers turn to letters across the grid | no: puzzle |
| Swapword `swapword` | Two tiles and a swap arc | **Fewest swaps** | Each swapped tile flips once | no: puzzle |

## Number: template "The sum closes"

| Game | Motif | Perfect moment | Finish touch | Overcharge |
|---|---|---|---|---|
| Counterweight `balance` | Balance beam on a post | **Dead level** | The four scales settle level one by one | no: puzzle |
| ★ Exact `target` | Ringed target (mock B) | **Exact** | The working as one line, "= 603" struck in gold | no: puzzle |
| Operator `equation` | Two sign discs over a bar | **First try** | Each equation ticks true | no: puzzle |
| Integer Pyramid `numpyramid` | Stepped stone pyramid | **Capstone** | Stones turn gold bottom row first (today's, kept) | no: puzzle |
| Brimful `measure` | Jug pouring | **To the line** | The jugs fill to their marks | no: puzzle |
| Checkout `checkout` | Price tag | **Exact change** | The receipt totals | no: puzzle |
| Ballpark `numline` | Number line with a marker (mock B) | **On the nose** | Guesses drop on the line, the closest gold | no: puzzle |
| Kakuro `kakuro` | Split clue cell | **No pencil** (no mistakes) | Each run's sum ticks off | no: puzzle |

## Speed: template "The trace"

| Game | Motif | Perfect moment | Finish touch | Overcharge |
|---|---|---|---|---|
| Flash `reaction` | Square with a burst | **Lightning** (a reaction under 200 ms) | Reactions as bars, the fastest in gold | no: puzzle |
| ★ Ascend `numhunt` | Rising steps (mock B) | **Clean climb** | The 1→24 route traced through the discs | no: puzzle |
| Don’t Break the Chain `chain` | Three linked rings | **Unbroken** | The chain lights link by link | no: puzzle |
| Bonk `whack` | Mallet over a hole | **Diamond** | The hit tally, the diamond hit marked | yes (engine game; hits are steady) |
| Tenfall `tendrop` | Two falling blocks | **Clean ten** | Stacks summed | no: totals are judged at the end |
| ★ Pull! `clayshoot` | Clay disc in flight (mock B) | **Double** (two clays in one shot window) | Shards for hits, hollow rings for misses | yes (engine game; 14–16 birds over 60 s) |

## Attention: template "The found"

| Game | Motif | Perfect moment | Finish touch | Overcharge |
|---|---|---|---|---|
| ★ Eagle Eye `symscan` | Eye (mock B) | **Eagle eye** | Matches ringed in turn | no: puzzle |
| Double Take `spotdiff` | Two overlapping frames | **Spotted** | Differences ringed on both pictures | no: puzzle |
| Tally `countup` | Four bars and a stroke | **Spot on** | Your counts beside the true ones | no: puzzle |
| Labyrinth `maze` | Square maze | **On par** | The route traced | no: puzzle |
| Bomb Defusal `bomb` | Round bomb with a cut wire | **Clean cut** | Wires cut, the clock frozen: "Defused at 0:41" | no: puzzle |
| Matchmaker `pairmatch` | Two cards, one turned | **Gold pair** | Pairs turn face up in the order found | no: puzzle |

## Pattern: template "The path lit"

| Game | Motif | Perfect moment | Finish touch | Overcharge |
|---|---|---|---|---|
| ★ Gridlock `unblock` | Frame with two cars (mock B) | **On par** | The gold car runs out of the exit once more | no: puzzle |
| Tessellate `blockparty` | Three locked polyominoes | **Perfect fit** | Pieces seat one by one | no: puzzle |
| Pipeline `pipes` | Pipe elbow (mock B) | **Full flow** | Water runs from the source to every outlet | no: puzzle |
| Chroma Lines `flow` | Two dots joined by a path | **Every cell** | Lines fill in colour order | no: puzzle |
| Skid `iceslide` | Puck with three streaks | **On par** | The puck's route as a streak | no: puzzle |
| Heave `push` | Crate and arrow | **On par** | Crates seat on their marks | no: puzzle |
| Lightbender `laser` | Beam off a mirror | **Every target** | The beam traced end to end | no: puzzle |
| Topsy-Turvy `gravity` | Ball in a tilted box | **Home clean** | The ball's path drawn | no: puzzle |

## Logic: template "The grid closes"

| Game | Motif | Perfect moment | Finish touch | Overcharge |
|---|---|---|---|---|
| ★ Box Six `sudoku` | Six-box grid (mock B) | **No pencil** | Boxes close in gold, "Solved in 1:12" | no: puzzle |
| Hanoi `tower` | Three discs on a peg | **Fewest moves** | The tower restacks once | no: puzzle |
| Polypotions `tubes` | Test tube, two layers | **Pure** | Each tube glows its one colour | no: puzzle |
| Safe Cracker `safe` | Dial with a notch | **First try** | The dial clicks open | no: puzzle |
| Mosaic `nonogram` | Pixel grid with a clue bar | **Clean picture** | The picture fills in colour | no: puzzle |
| Colour Flood `flood` | Square spiral | **Under par** | The flood sweeps the last corner | no: puzzle |
| ★ Minefield `minesweeper` | Mine (mock B) | **No mines hit** | The field clears, every mine flagged | yes (arcade run; squares opened are steady): optional, see questions |
| Tents and Trees `tents` | Tree beside a tent | **Clean camp** | Tents pitch in turn | no: puzzle |
| Shikaku `shikaku` | Rectangle split in three | **Clean cut** | Rectangles outline in gold | no: puzzle |
| Lamplighter `lightup` | Bulb in a cell | **All lit** | Light spreads from each lamp | no: puzzle |
| Trail `trail` | Path through three dots | **No undo** | The path draws from start to end | no: puzzle |
| Loopline `fences` | Closed loop round a dot | **Closed loop** | The loop draws once round | no: puzzle |
| Regions `fillomino` | Three clustered blocks | **Every region** | Regions tint in turn | no: puzzle |
| Island Link `bridges` | Two islands, a double bridge | **All linked** | Bridges draw island to island | no: puzzle |

## Retro: template "Run banked" (pixel marquee; never GAME OVER)

| Game | Motif | Perfect moment | Finish touch | Overcharge |
|---|---|---|---|---|
| Hover `hover` | Saucer | **Thread** (a gap passed close) | "GAPS 41 · SHIELDS 2" | yes |
| ★ Breaker `breaker` | Bricks, ball, paddle | **Wall cleared** | "WALL CLEARED" or "BRICKS 84" | done (`brkRev 14`) |
| Pinball `pinball` | Flipper and ball | **J-O-U-L-Z** | The score plate rolls up | yes |
| ★ Blockzone `blockfall` | L piece | **Four lines** | "LINES 38 · BEST CLEAR 4" | yes |
| Rally `rally` | Paddle, ball, net | **Spin return** | Rally length counted | yes |
| Tempo `beat` | Note in a lane | **Perfect** (a perfect-window hit) | "PERFECTS 112 · STREAK 64" | yes |
| ★ Meteor `snake` | Comet | **Warp** | "STARS 31 · WARPS 4" | yes |
| Spacewalk `cross` | Astronaut | **No-stop crossing** | "CROSSINGS 9" | yes |
| Wavefront `wavefront` | Ship | **Wave wiped** | "WAVES 5 OF 5" | yes |
| Fission `burst` | Atom | **Chain reaction** | "ATOMS 87 · WAVES 5" | yes |

## Action: template "The plaque"

| Game | Motif | Perfect moment | Finish touch | Overcharge |
|---|---|---|---|---|
| ★ High Rise `skyline` | Tower with a hook | **Perfect drop** | "41 floors" on the plaque over the city | done (`skylineRev 13`) |
| Moon Climb `ricochet` | Crescent over a wall | **Flow** | "245 m climbed" | yes |
| Iron Wall `bastion` | Crosshair on a shield | **Weak spot** | "Base held · 63 armour" | yes |
| Roofbound `flip` | Runner over an arc | **Sweet spot** | "8 sweet spots · 0 crashes" | no: the core is clean time |
| ★ Orbit `orbit` | Planet with a ring | **Slingshot** | "Reached the sun" or "Planet 38" | yes |
| Grappler `swing` | Vine and a hook | **Clean swing** | "Course 86 %" | no: the core is a share of the course |

## Cards & Board: template "The table squared"

| Game | Motif | Perfect moment | Finish touch | Overcharge |
|---|---|---|---|---|
| Mahjong Solitaire `mahjong` | Tile with a bamboo stroke | **Table cleared** | The last pair lifts | yes |
| ★ Free Cell `freecell` | Ace in a frame | **Under par** | Cards sweep home suit by suit | no: auto-moves bunch cards home |
| ★ Summit `tripeaks` | Three card peaks | **Run of ten** | The waste fans out, the run counted | yes |
| Five Hands `fivehands` | Fan of five | **Straight flush** (each hand named) | The five rows score in turn | no: hands score at the end |
| Thirteen `pyramid` | Pyramid of cards | **Kings out** | The pyramid's pairs lift away | yes |

## Sports: template "The scoreboard"

| Game | Motif | Perfect moment | Finish touch | Overcharge |
|---|---|---|---|---|
| Home Run `homerun` | Bat and ball | **Moonshot** | The board: runs, home runs, longest | no: discrete pitches |
| Top Bins `freekick` | Ball in a top corner | **Top bins** | The ten kicks on the goal frame | no: ten discrete kicks |
| ★ Apex `racing` | Chequered flag | **Clean lap** | Lap times on the board | no: the core is average pace |
| Crazy Golf `minigolf` | Flag in a hole | **Hole in one** | The card: strokes per hole | no: discrete holes |
| ★ Cue Ball `pool` | Cue ball and cue tip | **Clearance** | The rack, potted balls in order | no: sparse pots |
| Curl Champ `curling` | Curling stone | **On the button** | The house with every stone | no: discrete ends |

## Strategy: template "Board at rest"

| Game | Motif | Perfect moment | Finish touch | Overcharge |
|---|---|---|---|---|
| ★ Gemstone `matchup` | Cut gem | **Cascade** | The board settles, "Goals 6 of 6" | done (`matchupRev 15`) |
| ★ Coral Pop `bubble` | Three bubbles | **Reef cleared** | The reef's last bubbles drop | yes |
| Rainbow Bridge `inkbridge` | Arch to a pot | **Pot of gold** | Coins settle in the pot | no: levels are discrete |
| Tilt `tilt` | Marble in a disc | **Under par** | The four mazes' times | no: mazes are discrete |
| Ball Tracker `balltrack` | Cup over a marble | **Combo** | Marbles home counted | yes |

**Overcharge totals:** 3 done; 20 fit (Hover, Pinball, Blockzone, Rally, Tempo, Meteor, Spacewalk, Wavefront, Fission;
Moon Climb, Iron Wall, Orbit; Mahjong, Summit, Thirteen; Coral Pop, Ball Tracker; Bonk, Pull!; Minefield optional);
60 no.
