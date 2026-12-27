# Versus games: designs and mockups (26 December 2026)

Three games that need a live rival, in Joe's order. This is the second pass, after his view of the first. **Mockups only. Never merge. No app code.**

Open `index.html` for the gallery: a TV frame, a phone mid-play, a win, a loss, the controls beside the first version, six storyboard
frames and a page of design for each, and Bluff and Spitfire with a room.

**Settled by Joe, 26 December 2026:** the games look good; the order is Blast Maze, Bluff, Spitfire; secret dice go into the server plan;
a rough Spitfire on two phones comes before more art; Spitfire stays as a working name and goes to his adviser.
**27 December 2026:** Joe first settled eight as the most in one Spitfire sky, then asked why nine to sixteen can't share one and said he would
prefer it if it works. He then chose **one big sky for every room size up to sixteen**. The two-skies design is an option for
tournaments later, kept at the end of this file and out of the gallery.

| File | What it is |
|---|---|
| `docs/live/secret-dice-proposal.md` | How the live server keeps dice secret, for the live server session to take into its plan after the deploy |
| `rough-spitfire-brief.md` | What the two-phone try must build and answer. Not started |
| `names-for-adviser.md` | The three names for Joe's adviser |
| `frames/v1/` | The first version's play screens, for the side by side |

| | Game | Live shape in `docs/live/server-plan.md` | What the server is missing for it |
|---|---|---|---|
| 1 | Blast Maze | One field, real time | Nothing of its own |
| 2 | Bluff, two to sixteen | Turns on one table | Secret dice, and turns in the room-sized match (`docs/live/secret-dice-proposal.md`) |
| 3 | Spitfire, two to sixteen | One field, real time | For a room: the whole match stored, not each seat's own inputs |

All three also wait on what every live game waits on: player screens, a TV ticket for a match of two, a way to deal the round,
and who meets whom in a bigger room.

## Notes for whoever builds these

- **Bluff can't sit on `turnsGame` as it is.** That helper hears one seat at a time and `openedTurnsGame` seals only the start of a
  match, while Bluff opens in secret at the start of every hand. Write it as a `FieldGame` with its own `sealed(state)`.
- **Bluff's state never holds a hidden die**, so its checksum is the same for everybody (`docs/live/secret-dice-proposal.md`).
- **The wandering thumb and the look under the cup** go through `phone.show([...])`, so they are seen and never stored. `show` is
  held back while a hand is sealed.
- **Blast Maze and Spitfire** carry a running press count in every input, so the newest input always holds every press.
- **Blast Maze, two equal claims**: a power reached together goes to both, a square bombed together is one shared bomb, a bomb
  kicked two ways at once stays put, and two bombs sliding after one square both stop. Worked out one seat at a time, each of
  these gave the first seat an edge.
- **Spitfire**: the ring only fills from behind.
- **Spitfire, nine to sixteen in one sky**: width 225 a pilot, so 3,600 for sixteen, the same room each as 1,800 for eight. Smaller
  rooms were tested at 900 for two, 1,300 for up to four and 1,800 for up to eight. Height stays
  1,000. A phone shows 490 of the width and all of the height. An arrow at the edge marks somebody off the screen who has you (red), or the nearest
  pilot when the screen is empty (white). The TV's camera shows about 1,220 of the width and follows the fullest ring.

## Measured with scripted players

`source/measure/*.mjs` are rough models in floats, to test the rules. They are not the games' sims. No person has played any of these.

| For two | Length, 10th / 50th / 90th | Good v good | Good v beginner |
|---|---|---|---|
| Blast Maze, 9 × 15 | 75 / 96 / 104 s | 48.8 / 40.0, 11.2% level (250 matches) | 89.2 / 7.6 |
| Bluff | 64 / 89 / 112 s | 50.5 / 49.5 | 67.8 / 32.2 |
| Spitfire | 44 / 90 / 90 s | 45.3 / 44.0, 10.6% level | 56.6 / 29.7 |

| For a room | |
|---|---|
| Bluff at 6 | 91 / 100 / 110 s, 4.1 hands, 4.2 raises a hand, 43% of calls catch a lie. A great player among beginners wins 20 in 100 (even luck: 17) |
| Bluff at 16 | 91 / 101 / 111 s, 4.0 hands, 4.7 raises a hand. A great player among beginners wins 8 in 100 (even luck: 6). First is shared 42% of the time |
| Spitfire at 8 | A hit every 1.8 s, best pilot 11 cells. A great pilot among beginners wins 41 in 100 (even luck: 13) |
| Spitfire, 16 in two skies, reaching the final | 70% of the great, 54% of the good, 33% of the beginners. The last place up is level 48% of the time (150 rooms) |

**Sixteen in one sky against two skies and a final**, same scripted pilots (`source/measure/skyone.mjs`). Mixed is 4 great, 6 good, 6 beginners.

| | One sky, 3,600 wide, 90 s | Same, 118 s | Two skies, 50 s then 55 s |
|---|---|---|---|
| Mixed: won by great / good / beginner | 57 / 35 / 8 (830 rounds) | 57 / 35 / 8 (630) | 57 / 36 / 8 (1,100) |
| Mixed: better of any two finishes ahead | 66% | 66% | 68% |
| One great among fifteen good wins (even luck: 6) | 11% (430) | 13% (600) | 19% (1,100) |
| Shared first, mixed | 23% | 20% | 27% |
| On a phone 490 wide: other planes, and a hit every | 2.7, 2.9 s | 2.7, 2.9 s | 2.7, 3.0 s (as eight in 1,800) |
| Hits from a pilot off that phone's screen | 15% | 15% | 15% |
| On a TV camera 1,220 wide, a hit every | 1.3 s | 1.3 s | 1.7 s |

- The first test of sixteen used a sky only 2,500 wide and counted every hit in it (one every 0.7 s), which no phone ever shows. That is why it
  looked too fast. At 2,500 a phone has 3.6 others on it and more than four 30% of the time. At 3,600 that is 14%, against 12% for eight.
- Scripted pilots who knew only what a 490 screen shows won 55 / 34 / 11 (130 rounds, give or take 9), so the arrows are there for people, not for balance.
- A phone zoomed out to 640 cuts hits from off the screen to 2%, but every plane is a quarter smaller. Not drawn.
- Only one ring allowed on a plane at a time made no difference (two at once is 1% of the time), so it isn't a rule.

- Blast Maze: 20,000 deals all the same turned round. 3,000 of 3,000 matches with players pressing at random came out the same with
  the two sides swapped, and 199 of 200 when the scripted players also chose their moves. The odd one out is a choice made by the
  scripted player, not by a rule. So the gap between the sides above is chance. Two beginners finish in 48 s, under the 60 asked for.
  The first version's 9 × 11 maze took 68 / 93 / 105 s (`ROWS=11 PER=13`).
- Bluff for two: great beat good 54.6%, and beginners 63.3%. The lower opener won 50.0%.
- Bluff in a room: everybody opening in secret was tried first and dropped. The highest of sixteen openings was called at once, so
  there was no bidding.
- Spitfire for two: great beat beginners 61.1%. Half of good v good ran to the clock. This is the weakest evidence of the three.

```bash
bun source/measure/maze.mjs gogo
bun source/measure/bluffroom.mjs
bun source/measure/skyroom.mjs 4 8 16
bun source/measure/skyheats.mjs 50 55
N=400 bun source/measure/skyone.mjs one 3600 90    # LONE=1 for one great among fifteen good
N=400 bun source/measure/skyone.mjs split
```

## How the pictures were made

Modelled and rendered in Blender (`bpy`) by the scripts in `source/blender/`, with no generated pictures. The figures, the lights and
the finish come from two other mockup branches, which must be unpacked first with `git archive`:

- `claude/party-games-mockups-dec24`, `docs/design/mockups-dec-2026/party-games` (point `RIG` at it, and add its
  `round-3/source/blender` to `PYTHONPATH`, for the recoloured players)
- `claude/five-events-mockups-dec26`, `docs/design/mockups-dec-2026/five-events` (point `FIVE` at its `source/blender`)

Also set `FONT` (an Archivo Black TTF), `OUT` and `SCULPT_CACHE`. Then `python source/blender/maze.py play win loss tv s1 s2 s3 s4 s5 s6`,
and the same for `bluff.py` (also `p6 p6b p16 tv6 tv16`) and `sky.py` (also `p8 tv8`, and `tvone tvall o1 o2 o3` for sixteen in one sky, `tvdawn tvdusk tvheat tvfinal h1 h2 h3 h4` for the tournament option). `DRAFT=1` gives a quick look. Copy each `.webp` and `.json` to `frames/render/<game>/`, run
`node source/page/shoot.mjs` to draw the words and controls, and `node source/page/build.mjs` for the page.

Captain Joulz is signed off. Every other figure is from the squad that hasn't been passed, some recoloured, and is only a stand-in. The planes are our own
and copy no real aircraft. Archivo is under the Open Font Licence (`assets/OFL-Archivo.txt`).

## For tournaments later: Spitfire in two skies and a final

Not in the gallery and not part of the room game. Joe chose one big sky for rooms on 27 December 2026 and kept this as an option for
tournaments. Its one advantage: when nearly everybody is good, the very best pilot wins more often (19 in 100 against 11, where even luck
gives 6). In a mixed room the two ways come out level. The measurements are in the table above.

![The start: Dawn sky and Dusk sky side by side](frames/sky-tvsplit.webp)
![The last seconds of a sky: the gold line is the cut](frames/sky-tvheat.webp)
![The final: four from each sky](frames/sky-tvfinal.webp)

| In your sky | You're up | In the final | Just missed |
|---|---|---|---|
| ![](frames/sky-h1.webp) | ![](frames/sky-h2.webp) | ![](frames/sky-h3.webp) | ![](frames/sky-h4.webp) |

1. **0:00 to 0:50, two skies at once.** Players are shuffled into a Dawn and a Dusk sky from the seed. The phone shows who holds the last place up.
2. **0:50 to 1:03, changing over.** The top half of each sky, rounded up, go up. Level for the last place: whoever got to that number first, and if
   both did on one tick, the seed picks. It was level 48% of the time.
3. **1:03 to 1:58, the final.** Cells go back to nought. The storm starts down for the last 30 seconds. Everybody else flies at the same time for
   the lower places.

| Players | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 |
|---|---|---|---|---|---|---|---|---|
| Skies | 5 + 4 | 5 + 5 | 6 + 5 | 6 + 6 | 7 + 6 | 7 + 7 | 8 + 7 | 8 + 8 |
| In the final | 3 + 2 | 3 + 3 | 3 + 3 | 3 + 3 | 4 + 3 | 4 + 4 | 4 + 4 | 4 + 4 |
| For the rest | 4 | 4 | 5 | 6 | 6 | 6 | 7 | 8 |

- **Points**: 20 a cell in the second flight, handed out in finishing order, so nobody lower has more.
- **A drop** before the final starts: the next pilot in that sky takes the place.
- **On a TV**: side by side for the start, then one sky at a time, then the final.
- **To build it**: one match of up to sixteen whose own state holds both skies, not two matches and then two more. One seed, one
  record, one TV ticket.
