# Return to Sender: the one-at-a-time prototype (31 Dec 2026)

A rough playable page for Joe to judge with his thumbs, from "Return to Sender" in `docs/build-dec-2026/races-final-dec31.md`.
**Not app code:** nothing in the app imports it, no check was changed, and it is not on the stamped engine (it uses decimals; a real
build is written again in whole numbers on `src/lib/arcade`). Nothing here has been tested on a phone until Joe plays it.

Page (private to Joe's account): https://claude.ai/artifact/JnHHhKcDwALVzE9xshmNhf

![At 390 by 844](shots/390x844.jpg)

| File | What it is |
| --- | --- |
| `sim.js` | The rules. The page and the made-up players run this same file |
| `draw.js` | The signed look, redrawn from the game's own pictures |
| `page.js`, `page.html` | The thumb, clock, sounds and screens |
| `build.ts` | `bun build.ts` puts it all in one `index.html` (git ignores it) |
| `players.ts` | The made-up players. `bun players.ts`, `--ways`, `--window`, `--level=normal`, `--seeds=60` |

## The blink, as built

- **How short counts:** thumb off for up to 200 ms (12 ticks), back within 110 px of where it left. The result screen tells the
  player their own average, and how many lifts came back just too late.
- **The front missile leaves the instant the thumb lifts**, blink or not. The blink only decides whether the others follow.
- **While the thumb is off, the others all but stop** (12% of their pace) and the rim drains white. Back in time and they carry on.
  Not back, and they are thrown the way they pointed when the thumb lifted.
- **The well does not jump** when the thumb comes back somewhere slightly different: it stays put and the drag carries on from there.
- **Which is at the front:** the first one caught, always. It rides the outside lane alone, at full light, with the only aim line. The
  heart of the well takes its colour and only its ship is ringed. The rest wait dimmer in lanes further in, and all go round the same
  way. Dots over the well show the order, and turn gold as the volley goes home.

### The ways that were tried

Middle scores for the average and the strong made-up player, 48 skies a level.

| Way | Easy | Normal | Hard | Expert | What it showed |
| --- | --- | --- | --- | --- | --- |
| **Built: front goes on the lift, rest hang** | 180, 200 | 113, 200 | 101, 172 | 80, 154 | |
| Front goes on the lift, rest swing on | 193, 200 | 114, 200 | 93, 172 | 77, 146 | Scores the same. The others are elsewhere when the thumb is back, and a full lift throws them where nobody aimed |
| Nothing goes until the thumb is back, all hang | 173, 200 | 114, 200 | 93, 172 | 80, 146 | Scores the same. Turned down for feel: every throw answers about a tenth of a second late |
| Nothing goes until the thumb is back, all swing on | 128, 149 | 94, 66 | 75, 67 | 64, 48 | Much worse: the blink's own length spoils the aim |
| Next is whichever lines up with its ship soonest | 159, 200 | 95, 197 | 79, 153 | 72, 122 | Worse: it changes too often to follow, and the game does the colour matching for you |
| Blink up to 100 ms | 138, 193 | 94, 160 | 80, 138 | 66, 122 | Four or five blinks a run read as full lifts |
| Blink up to 150 ms | 159, 200 | 114, 200 | 91, 172 | 75, 149 | About one a run lost by the average player |
| Blink up to 250 ms | 197, 200 | 114, 200 | 99, 172 | 75, 154 | No better than 200, and a full lift feels slower |

The first and third rows score the same, so the choice between them is a judgement about feel, not something the numbers settle.
How long a real thumb is off in a blink was assumed (about 100 to 140 ms), not measured. Joe's own number on the result screen is the
first real one.

## The rules, where they go beyond the brief

- **Laps:** 1.7 s, 1.3 s and 1 s for the first three. Three marks close round a missile, one a lap; a closed ring is a heavy shot. A
  shot after three laps flies about twice as fast as one after half a lap.
- **The well** holds 8 s on Easy, 7.2 on Normal, 6.5 on Hard, 6.2 on Expert, from the first catch. When it snaps, what it held falls on
  the city.
- **Ships fire together as a volley**, one missile each, down roughly the same patch of sky, so a volley can be caught whole.
- **Full house:** a volley of three or more, all caught in one well and all sent home from it. Time slows for the last one, each path is
  drawn again in its colour, and the city sends up lights.
- **Score, 200:** to sender 100, ships 60, full houses 20 (two pay it all), city 20 (cleared runs only, as today). Today it is ships
  130, to sender 50, city 20.

| Level | Ships | Drift | Line | Armoured ships | The moment to blink: half a lap, three laps |
| --- | ---: | --- | --- | ---: | --- |
| Easy | 15 | slow, 20 px | long, turns gold | 0 | 202 ms, 129 ms |
| Normal | 17 | 32 px and a light weave | turns gold | 4 | 174 ms, 113 ms |
| Hard | 19 | 44 px, weaving | plain | 6 | 152 ms, 100 ms |
| Expert | 20 | 56 px, weaving | short, plain | 8 | 139 ms, 93 ms |

## Where the brief was changed

1. **Armour is the one exception to "its own missile sinks it in one".** With no exception the quick half turn was always the best shot
   and three laps were never worth it. Armour has two plates. A three lap shot goes straight through; a lighter one from its own ship
   knocks off one plate; a lighter one from anyone else bounces off. With this the strong player makes 200 on Normal swinging for
   armour and 151 never doing so (Hard 172 and 129, Expert 154 and 124).
2. **The flagship takes its whole volley** (three missiles, four on Hard and Expert), since a last ship that falls to one shot is flat.
3. **Twins fire one missile, not two.** The second had no ship to go home to once the first had sunk it. They weave more instead.
4. **A missile goes home by colour**, so one left over from a sunk ship still counts on a new ship of that colour.
5. **A dome still takes two hits** (it cracks, then falls), as in the game today.

## Made-up players

60 skies a level. Weak, average and strong differ in timing (typically 117, 67 and 30 ms out), where they put the well, how well they lead,
how quickly they notice the next missile, how often they trust the blink and how often they mix up colours. These are guesses about
people, not measurements.

| Level | Weak | Average | Strong | Full houses a run | Strong clears it | No mistakes at all |
| --- | ---: | ---: | ---: | --- | ---: | ---: |
| Easy | 85 | 169 | 200 | 0.1, 1.7, 4.6 | 100% | 200 |
| Normal | 56 | 108 | 200 | 0.1, 0.8, 3.2 | 93% | 200 |
| Hard | 42 | 96 | 172 | 0.1, 0.4, 2.2 | 42% | 197 |
| Expert | 43 | 80 | 154 | 0, 0.2, 1.3 | 12% | 195 |

Without the blink, throwing everything every time, the same three make 75, 117, 128 on Easy; 47, 75, 104 on Normal; 42, 67, 101 on Hard;
40, 56, 88 on Expert.

## Still open

- **The city is hardly ever lost.** Made-up players lost it in 5 of 720 runs, all on Expert. They place the well better than a person
  will, so this needs Joe's play before the volleys are made harder.
- **Easy and Normal are full marks for the strong player.** They never tire or panic, so real players should sit lower.
- **Another ship's missile is rarely worth throwing.** Nearly every ship that went down was sunk by its own.
- **Normal, Hard and Expert sit close together for a weak player** (56, 42, 43).
