# Versus games: designs and mockups (26 December 2026)

Three games that need a live rival, in Joe's order. This is the third pass, with his answers written in. **Mockups only. Never merge. No app code.**

Open `index.html` for the gallery: a TV frame, a phone mid-play, a win, a loss, the controls beside the first version, six storyboard
frames and a page of design for each, and Bluff and Spitfire with a room. Spitfire has its tilt steering, Bluff the traditional rules.

**Settled by Joe, 26 December 2026:** the games look good; the order is Blast Maze, Bluff, Spitfire; secret dice go into the server plan;
a rough Spitfire on two phones comes before more art; Spitfire stays as a working name and goes to his adviser.
**27 December 2026:** Joe first settled eight as the most in one Spitfire sky, then asked why nine to sixteen can't share one and said he would
prefer it if it works. He then chose **one big sky for every room size up to sixteen**. The two-skies design is an option for
tournaments later, kept at the end of this file and out of the gallery.
**Later on 27 December:** Spitfire is steered by tilting the phone and fired by tapping, with thumb steering kept for anybody who refuses motion
and for computers. Bluff is played by the traditional rules, which replace "everyone backs a side".

**Joe's answers to the third pass, 27 December:**

- **Tilt and thumb** players mix in friendly rooms, and are rated separately until real phones have flown it.
- **Two dice each** to start with eleven or more players.
- **Exact with only two playing:** the player whose turn it is may call it.
- **Exact stays allowed in a last-die round.**

**To test before any rated Spitfire:** the tilt figures below are from scripted pilots with a guessed hand shake. They need a real-phone test first
(`rough-spitfire-brief.md`).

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

- **Bluff can't sit on `turnsGame` as it is.** That helper hears one seat at a time, and Exact comes from players who aren't in turn. Write it as
  a `FieldGame` for two and a `CrowdGame` for a room, with one set of rules. Nothing is answered in secret any more, so it needs no `sealed`.
- **Bluff's state never holds a hidden die**, so its checksum is the same for everybody (`docs/live/secret-dice-proposal.md`).
- **The wandering thumb and the look under the cup** go through `phone.show([...])`, so they are seen and never stored. 
- **Blast Maze and Spitfire** carry a running press count in every input, so the newest input always holds every press.
- **Blast Maze, two equal claims**: a power reached together goes to both, a square bombed together is one shared bomb, a bomb
  kicked two ways at once stays put, and two bombs sliding after one square both stop. Worked out one seat at a time, each of
  these gave the first seat an edge.
- **Spitfire**: the ring only fills from behind.
- **Spitfire, nine to sixteen in one sky**: width 225 a pilot, so 3,600 for sixteen, the same room each as 1,800 for eight. Smaller
  rooms were tested at 900 for two, 1,300 for up to four and 1,800 for up to eight. Height stays
  1,000. A phone shows 490 of the width and all of the height. An arrow at the edge marks somebody off the screen who has you (red), or the nearest
  pilot when the screen is empty (white). The TV's camera shows about 1,220 of the width and follows the fullest ring.

## Bluff: the rules in full

Joe's rules, 27 December 2026, with what a builder has to settle marked *mine*.

| | |
|---|---|
| Aim | Last player with a die |
| Start | Everybody rolls and sees only their own. The seed picks the first starter (*mine*) |
| Raise | More of the same face, or a higher face with the same number or more. A lower face is never a raise |
| Ones | Wild, except when the bid is on ones or in a last-die round. A bolt stands where the one would be |
| To ones | Half the number, rounded up. Six 4s to three ones, five 4s to three ones |
| From ones | Double and add one, on any other face. Or more ones |
| Challenge | Only the next player in turn. Fewer than the bid: the bidder loses a die. Met or beaten: the challenger does. The button says Lie! |
| Exact | Anybody but the bidder and the next player. With only two playing, the player whose turn it is. Right: a die back, never above the starting number. Wrong: a die lost |
| Next round | Starts with whoever lost or gained a die. If they're out, the player on their left |
| Last-die round | The first time a player drops to one die, once each. They start and set the face, ones aren't wild, and only the number can go up. Exact is still allowed |

| Players | 2 to 4 | 5 or 6 | 7 to 10 | 11 to 16 |
|---|---|---|---|---|
| Dice each (settled by Joe) | 5 | 4 | 3 | 2 |

**How Exact is offered** (*mine*)

- It's live from the moment a bid lands until the next player's answer lands. There is no waiting window.
- An answer lands no sooner than 1.5 s after the bid, however fast it was picked, so nobody can shut the others out.
- Hold it for half a second. The first to finish has it. On one tick: whoever is next in turn order after the player due to answer.
- A player with all their dice may still call it. They win nothing and risk a die, but they do start the next round.
- It works in a last-die round too. Settled by Joe. The usual rules don't allow that.

**With two left**, in a game for two or at the end of a bigger one, nobody out of turn is free to call Exact, so the player in turn may call it on
the bid in front of them, for the same prize and price. Settled by Joe for the two-player game; that it also holds when a bigger table gets down to two is *mine*. The usual rules drop both Exact and last-die rounds with two left. Last-die rounds are kept here, because Joe's
rule is once for each player.

**Clock** (*mine*): eight seconds a turn. Out of time is a challenge, or a bid of one 2 for a starter. Ten seconds away and the player is out when the round ends.

**The old room rule, kept as a note only:** until 27 December a call at a big table stopped the game for three seconds while everybody else
backed True or Lie! in secret. A right call was worth three cells, backing the right side one, and most cells after 88 seconds won. Dice went from five each down to one. Joe replaced
it with the rules above. Its model is `source/measure/bluffroom.mjs`, and `bluff.mjs` is the old game for two.

## Spitfire: how a tilt is recorded

The replay stays exact because **the sensor never gets into the game**. The phone turns the tilt into a small whole number, and that number is the input.

1. **Read.** The phone's own motion reading, as Downhill and Vertigo do (`src/lib/arcade/tiltSensor.ts`). They read side to side only. Spitfire needs front to back as
   well, so work from which way is down, not from the raw angles, which jump when a phone is held upright.
2. **Take away level.** The way the phone was held at the end of the countdown.
3. **Steady it.** Smooth over about 0.15 s (*trial*).
4. **Make it one of 65 values.** Under 2° from level is 0, fly straight on. Anything more is one of 64 directions. How far it's tipped doesn't matter. A change
   counts only when it's well past the edge between two directions, so a still hand sends nothing.
5. **Send it.** Dated with the tick it was made on, only when it changes, at most 30 times a second like Downhill's.

Steps 1 to 4 can use fractions and the wall clock, because they happen before the input exists. The game sees the number and nothing else, on the phone, on the
server and in the replay. A thumb slide becomes one of the same 64 directions, and lifting becomes "fire", then 0 until the thumb lands. So both
play by one set of rules, and a replay doesn't need to know which it was. Store which one each player used beside the match, never in the
game, so that fairness can be checked on real players.

**Are tilt and thumb fair in one sky?** Not by themselves. **These figures need a real-phone test before any rated play.** Scripted pilots of equal skill, half on each (`source/measure/skytilt.mjs`):

| | Tilt wins (even is 50) |
|---|---|
| Check: the same settings for both | 49 |
| Tilt shakes twice as much as a thumb (6° against 3°) and is slower (0.12 s against 0.05 s) | 33 with two flying, 22 with eight |
| Slower only | 52 |
| Shakier only | 34 |
| Smoothed on the phone (4°, 0.16 s) | 41 with two, 33 with eight |
| **Smoothed, and the steadying rule** | **49 with two (500 rounds, give or take 4), 45 with eight (110, give or take 9)** |

- **The steadying rule** belongs to the game, for everybody: a nose within 20° of a plane it's behind and in range of settles on it. It hardly touches skill: a
  great pilot beat a good one 53 in 100 with it and 55 without, give or take 6.
- **The shake is my guess.** Nobody has measured a hand. Settled by Joe: friendly rooms mix the two, and they are rated separately until real phones have flown it.
- A thumb player flies straight on for about 0.3 s after firing. A tilt player doesn't. That is worth little: 46 to 54.

**Also needed for tilt**

- The question once, Tilt picked, then the phone's own prompt inside the tap on Ready. iPhones need it, Android phones don't. Reports differ on whether an
  iPhone remembers after the browser is closed, so try it on Joe's phone.
- Refused, no sensor, or no reading within a second: thumb steering, and one line that says so.
- Level is set in the last second of every countdown, and again from the game menu.
- Keep the screen awake while a tilt player flies. Nothing in the app does that today.
- Twenty degrees is as far as anyone needs to tip, so that the phone doesn't turn the picture round. If it does, set level again.

## Measured with scripted players

`source/measure/*.mjs` are rough models in floats, to test the rules. They are not the games' sims. No person has played any of these.

| For two | Length, 10th / 50th / 90th | Good v good | Good v beginner |
|---|---|---|---|
| Blast Maze, 9 × 15 | 75 / 96 / 104 s | 48.8 / 40.0, 11.2% level (250 matches) | 89.2 / 7.6 |
| Bluff, Exact on your own turn | 90 / 126 / 174 s | even | 65 / 35 |
| Bluff, no Exact | 90 / 114 / 144 s | even | 63 / 37 |
| Spitfire | 44 / 90 / 90 s | 45.3 / 44.0, 10.6% level | 56.6 / 29.7 |

| For a room | |
|---|---|
| Spitfire at 8 | A hit every 1.8 s, best pilot 11 cells. A great pilot among beginners wins 41 in 100 (even luck: 13) |
| Spitfire, 16 in two skies, reaching the final | 70% of the great, 54% of the good, 33% of the beginners. The last place up is level 48% of the time (150 rooms) |

**Bluff at a table**, good players, 300 games each (`source/measure/bluffdice.mjs`):

| Players, dice each | Length, 10th / 50th / 90th, minutes | Rounds | First one out after | One great among good wins (even luck) |
|---|---|---|---|---|
| 3, five | 3.0 / 3.9 / 5.2 | 16 | 2.9 | 36 (33) |
| 4, five | 4.7 / 5.6 / 7.2 | 22 | 3.7 | 37 (25) |
| 6, four | 6.2 / 7.3 / 8.7 | 27 | 3.8 | 22 (17) |
| 8, three | 6.2 / 7.4 / 8.8 | 27 | 3.2 | 16 (13) |
| 10, three | 8.4 / 9.6 / 11.0 | 34 | 3.8 | 15 (10) |
| 12, two | 6.1 / 6.9 / 8.5 | 27 | 2.1 | 9 (8) |
| 16, two | 8.8 / 9.8 / 11.1 | 35 | 2.7 | 6 (6) |
| 16, three | 15.4 / 16.5 / 18.2 | 52 | 6.2 | 8 (6) |

Exact was called four to seven times a game and was right about 4 times in 10. With two dice each at sixteen, nearly half the rounds are last-die rounds (16 of 35). With
three it's 16 of 52.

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
- Bluff for two, 7,500 games: great beat good 54, and beginners 69. Whoever started won 49 to 51. Another idea, where a right Exact takes a die off the bidder
  instead, made no difference to skill (63 for good against beginner), so the simpler rule stands.
- Spitfire for two: great beat beginners 61.1%. Half of good v good ran to the clock. This is the weakest evidence of the three.

```bash
bun source/measure/maze.mjs gogo
N=1500 bun source/measure/bluffdice.mjs two
N=300 bun source/measure/bluffdice.mjs room 16 2
HELP=20 N=500 bun source/measure/skytilt.mjs 2 .16 4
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
and the same for `bluff.py` (also `p6 p6x p6r p6l p16 tv6 tv6r tvlast tv16`) and `sky.py` (also `p8 tv8`, and `tvone tvall o1 o2 o3` for sixteen in one sky, `tvdawn tvdusk tvheat tvfinal h1 h2 h3 h4` for the tournament option). `DRAFT=1` gives a quick look. Copy each `.webp` and `.json` to `frames/render/<game>/`, run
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
