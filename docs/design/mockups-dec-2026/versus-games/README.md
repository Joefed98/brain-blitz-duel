# Versus games: designs and mockups (26 December 2026)

Three head to head games that need a live rival, in order of confidence. **Mockups only. Never merge. No app code.**

Open `index.html` for the gallery: a TV frame, a phone mid-play, a win, a loss, six storyboard frames and a page of design for each.

| | Game | Live shape in `docs/live/server-plan.md` | What the server is missing for it |
|---|---|---|---|
| 1 | Blast Maze | One field, real time | Nothing of its own |
| 2 | Bluff | Turns on one table | Secret dice: the seed kept on the server, each phone sent only its own dice (section 10, option C) |
| 3 | Spitfire | One field, real time | Nothing of its own |

All three also wait on what every live game waits on: player screens, a TV ticket for a match of two, a way to deal the round,
and who meets whom in a bigger room.

## Notes for whoever builds these

- **Bluff can't sit on `turnsGame` as it is.** That helper hears one seat at a time and `openedTurnsGame` seals only the start of a
  match, while Bluff opens in secret at the start of every hand. Write it as a `FieldGame` with its own `sealed(state)`.
- **Bluff's checksum has to differ by seat**: the public state and that seat's own dice. Today it covers the whole state, dice included.
- **The wandering thumb and the look under the cup** go through `phone.show([...])`, so they are seen and never stored. `show` is
  held back while a hand is sealed.
- **Blast Maze and Spitfire** carry a running press count in every input, so the newest input always holds every press.
- **Blast Maze, two equal claims**: a power reached together goes to both, a square bombed together is one shared bomb, a bomb
  kicked two ways at once stays put, and two bombs sliding after one square both stop. Worked out one seat at a time, each of
  these gave the first seat an edge.
- **Spitfire**: the ring only fills from behind.

## Measured with scripted players

`source/measure/*.mjs` are rough models in floats, to test the rules. They are not the games' sims. No person has played any of these.

| | Length, 10th / 50th / 90th | Good v good | Good v beginner |
|---|---|---|---|
| Blast Maze | 68 / 93 / 105 s | 44.0 / 42.4, 13.6% level | 90.0 / 5.6 |
| Bluff | 64 / 89 / 112 s | 50.5 / 49.5 | 67.8 / 32.2 |
| Spitfire | 44 / 90 / 90 s | 45.3 / 44.0, 10.6% level | 56.6 / 29.7 |

- Blast Maze: 20,000 deals all the same turned round. 3,000 of 3,000 matches with players pressing at random came out the same with
  the two sides swapped, and 199 of 200 when the scripted players also chose their moves. The odd one out is a choice made by the
  scripted player, not by a rule: both runs held the same position when it chose differently. Two beginners finish in 47 s, under
  the 60 asked for.
- Bluff: great beat good 54.6%, and beginners 63.3%. The lower opener won 50.0%.
- Spitfire: great beat beginners 61.1%. Half of good v good ran to the clock. This is the weakest evidence of the three.

```bash
bun source/measure/maze.mjs gogo
```

## How the pictures were made

Modelled and rendered in Blender (`bpy`) by the scripts in `source/blender/`, with no generated pictures. The figures, the lights and
the finish come from two other mockup branches, which must be unpacked first with `git archive`:

- `claude/party-games-mockups-dec24`, `docs/design/mockups-dec-2026/party-games` (point `RIG` at it)
- `claude/five-events-mockups-dec26`, `docs/design/mockups-dec-2026/five-events` (point `FIVE` at its `source/blender`)

Also set `FONT` (an Archivo Black TTF), `OUT` and `SCULPT_CACHE`. Then `python source/blender/maze.py play win loss tv s1 s2 s3 s4 s5 s6`,
and the same for `bluff.py` and `sky.py`. `DRAFT=1` gives a quick look. Copy each `.webp` and `.json` to `frames/render/<game>/`, run
`node source/page/shoot.mjs` to draw the words and controls, and `node source/page/build.mjs` for the page.

Captain Joulz is signed off. The rival is Farad, from the squad that hasn't been passed, and is only a stand-in. The planes are our own
and copy no real aircraft. Archivo is under the Open Font Licence (`assets/OFL-Archivo.txt`).

"Spitfire" needs a proper name search: other games and an esports team use the word. No search was made for the other two names.
