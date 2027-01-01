# Return to Sender on the arcade scoring standard

Live stamp: **`senderRev` 3** (1 Jan 2027; "Rev 3" below is the whole game as it is dealt now). Rounds stamped `senderRev` 1 (27 Dec
2026, born on the standard) and 2 (30 Dec 2026) replay and score as they always did; the pin `senderPreVolley` deals them.

**Return to Sender** (`sender`; Action) defends a city with the attackers' own missiles. Hold to open a gravity well, let what
it catches swing round, and lift when it points at the ship that fired it. Built from Joe's pick of the December idea rounds
(PR 986, `docs/design/new-games-dec26/stage-2/`). The name is for Joe's adviser.

Rev 1 and 2: sim `src/lib/arcade/sender.ts` (levels as data in `senderLevels.ts`), art `sender.renderer.ts` with the light it shares with
Past Lives in `actionLook.renderer.ts`, stage `src/puzzles/sender.tsx`, replay `replaySenderRun(seed, raw, rev, level)` in
`src/lib/duel/sender.ts`, deal `senderDeal.server.ts`, check `scripts/sender-check.ts`, oracle `scripts/sender-oracle.ts`,
simulated players `scripts/sender-bots.ts`.

## Rev 3 (1 Jan 2027): one at a time

The well fills with a whole volley and you choose which missile goes, when and how hard. Joe played and passed the prototype
(`docs/design/prototypes-dec-2026/sender/`); the design is the Return to Sender section of `docs/build-dec-2026/races-final-dec31.md`.

Sim `src/lib/arcade/senderVolley.ts` (levels in `senderVolleyLevels.ts`), thumb `senderThumb.ts`, art `senderVolley.renderer.ts` on the pieces all
three stamps share (`senderPieces.renderer.ts`), deal `senderVolleyDeal.server.ts`, check `scripts/sender-blink-check.ts`, oracle
`scripts/sender-volley-oracle.ts`, players `scripts/sender-volley-bots.ts`. `sender.ts` picks the sim by the stamp.

### Rules

- 75 s on the same 390 × 780 sky, 60 ticks a second, whole numbers only. Three inputs: the thumb (`k` 1, where), the thumb off (`k` 2, `a` 0)
  and the thumb gone (`k` 2, `a` 1: off for longer than a blink).
- **The well** opens 70 px above the thumb and catches what falls within its ring. Everything in it goes round the way the first one came in,
  slowly at first and faster every lap, up to three. The first caught swings on the outside and is the front one: only it shows its line.
- **Blink**: thumb off and back within 200 ms. The front one is thrown as the thumb comes off, the rest hang still, and the well stays.
- **Lift**: off for longer. The rest are thrown too. Held past the level's time, the well snaps and it all comes down on the city.
- **Power**: a missile leaves at the speed it swings. After three laps it is a heavy shot: through steel, and on through the ship.
- **Ships** fire together, one missile each in their own colour. Its own missile sinks a ship in one; another's takes two (a big ship three). On Normal and
  up the heavies carry two steel plates, which stop anything but a heavy shot (its own light shot knocks one off). The flagship, last and alone, fires a whole volley and takes as many of its own.
- **Full house**: every missile of one volley of three or more sent home from one hold. The world slows as the last one arrives.
- **The ships move**, a drift on Easy, a weave and a bob by Expert. A throw that only just misses its own ship is turned onto where that ship will be: 13° at
  most on Easy, 10°, 7.5° and 6°. It is never turned towards another ship.

### The blink

What decides it is the touches' own times, not the frames. `SenderThumb` gives every down and up a tick of its own, in order, so two in one
frame are never merged, and it tells the sim the thumb has gone only when a touch made in time would already have arrived: 200 ms, and then the lateness this phone has
lately shown (34 to 90 ms). The sim waits at most 18 ticks by itself. A browser test with real touches found the need for that
wait: blinks of 182 and 189 ms had been read as lifts because the touch back was still on its way (`scripts/sender-blink-phone.ts`).
The cost is that what a lift throws leaves about a quarter of a second after the thumb does. The front one leaves at once either way.

### Levels (`VOLLEY_LEVELS`)

| Level | Ships | Missile speed (px a tick) | Hold | The line | Turns gold | Heavies | Steel | Flagship takes |
| --- | ---: | ---: | ---: | ---: | --- | ---: | --- | ---: |
| Easy | 15 | 1.75 | 8 s | 120 px | yes | 2 | none | 3 |
| Normal | 17 | 2.05 | 7.2 s | 92 px | yes | 4 | heavies | 3 |
| Hard | 19 | 2.4 | 6.5 s | 74 px | no | 6 | heavies | 4 |
| Expert | 20 | 2.7 | 6.2 s | 56 px | no | 7 | heavies | 4 |

### Parts of rev 1 and 2 (200 in all)

| Part | Max | How it pays |
| --- | ---: | --- |
| To sender (core) | 100 | an even share for every ship sunk by its own missile |
| Ships | 60 | an even share for every ship sunk |
| Full house | 20 | 10 each, for two |
| City | 20 | cleared runs only: every dome whole for all of it, a crack costs a sixth and a lost dome a third |

### The deal

300 seeds a level, dealt by the room seed, each proved at exactly 200 through the server's own grade (1,200 winning logs in
`scripts/fixtures/sender-volley-runs.json`; `sender-blink-check` replays them all). A seed draws its ships' places, colours, drifts and every volley's order and aim.
`scripts/sender-volley-deal.ts` builds the lists; 300 took 300 seeds on Easy, 304 on Normal, 345 on Hard and 453 on Expert.

### Simulated players (30 dealt seeds a level)

Median (middle half); runs cleared; full houses a run.

| Level | Beginner | Good | Master |
| --- | --- | --- | --- |
| Easy | 96 (74 to 106); 0; 0.2 | 200 (196 to 200); 24; 3.1 | 200 (200 to 200); 30; 4.9 |
| Normal | 65 (47 to 79); 0; 0.2 | 160 (131 to 170); 5; 1.4 | 200 (196 to 200); 28; 3.6 |
| Hard | 58 (49 to 75); 0; 0.2 | 127 (117 to 144); 0; 1.1 | 170 (170 to 193); 14; 2.6 |
| Expert | 48 (40 to 48); 0; 0 | 114 (104 to 123); 0; 0.7 | 172 (162 to 183); 9; 1.9 |

Where the gap comes from, medians on Normal: a master who never blinks 112, who sends any missile at any ship 83, who never swings for steel 151,
whose taps are slower 200. A good player with quicker taps 160, no better; with a master's choices 170.

Plays without a choice in them (lifting or blinking to a beat, holding for ever) average under 25 at every level.

### Where it differs from the prototype

Gaps between volleys are shorter (36, 24, 22 and 18 ticks, were 46, 36, 28 and 20), and Expert has 7 heavies, not 8: with more, 200 did not fit the clock.
A volley's order and aim come from the seed, the wave and its number, so what one player does never changes the next volley. The run waits for a last full
house's moment before it ends. The hints stop for good on a device once two blinks have been made in a run. The swing's hum is a recording.

## Rev 2 (30 Dec 2026)

The same waves, shots, wells, levels and marks with a truer let go. A round without a known stamp is refused; a sim asked for without
one is rev 1.

- **The send-off.** A missile that is yours, let go of on a line that only just passes the ship that fired it, is turned onto that
  ship's edge (8 px inside it), leading its sway. It turns by 7° at most on Easy and Normal and 6° on Hard and Expert (`sendOff`), and
  never towards another ship.
- **A slip.** A finger back within 8 ticks and 60 px of the well it left still has that well: the time it had left, and its missiles with
  the swing they had. It is not a way to a longer hold.
- **The double return.** Two shots from one lift that both go home are called out. It pays nothing extra: it is already the quickest way
  through a wave. Shots from one lift no longer take each other out.
- **The deal** is the same 120 seeds a level.

Drawing, both stamps: the sky is darker and cooler where the missiles fly. The aim line is plain white, and gold with a ring round the
ship when the shot would go home; on rev 2 it shows the turn the send-off would give. The ship a held missile came from is ringed in
the colour they share. A dome about to be hit glows red.

Proof: `sender-polish-check` replays 16 runs recorded on rev 1 before the change, holds each rule above, and replays a winning log for
all 480 dealt seeds (`scripts/fixtures/sender-rev2-wins.json`, built by `scripts/sender-rev2-wins.ts`). The lazy plays on rev 2 (mean,
best over the dealt seeds): nudging pays 97, 186 on Easy, 94, 174 on Normal, 98, 179 on Hard and 66, 119 on Expert; dragging is as before.

## Rules (`senderRev` 1)

- 75 s, on a 390 × 780 sky. Whole numbers in 1/256 px and whole angles, 60 ticks a second.
- **Two inputs**: hold (`k` 1, where the well is, whole px) and lift (`k` 2). Dragging moves an open well, 7 px a tick at most.
  On a phone the well opens 70 px above the thumb, so the thumb never covers it.
- **The well** reaches 100 px. A missile inside it is caught and swings round, faster and faster, at the distance it came in at.
  A lift lets it go in a straight line, the way it points. The well holds for the level's time and then snaps; a snapped or
  burst well takes a second to come back, a lifted one almost none. A missile that reaches the middle (13 px) bursts it.
- **The well stays below the ships**: its middle never goes above y 340, so nothing it swings can reach one. A ship is hit by a
  shot you let go.
- **Yours**: a missile that has swung about 69° round the well is yours (a gold ring): once let go it hits ships. A short line on it
  shows the way it would leave now. The line stops well short of any ship, so the lead is yours to judge.
- **Ships** fire in their own colour: a gunship one missile, a twin two, a heavy one big slow one, the flagship three. A ship hit
  by a missile it fired, once you have let that missile go, goes down **returned to sender**. One still in the well would only wear it
  down like another ship's. The flagship and Expert's twins take more than one, and whoever fired the last one decides whether it counts
  as returned. Another ship's missile wears it down, or stops at its armour.
- **The city** is three domes. A hit cracks one, a second brings it down, and three down end the run.
- Six waves, the flagship last. Two missiles that meet, one of them yours, take each other out.

## Where the skill was on rev 1 and 2

Every missile is a choice: lift now at whatever it points at, or carry it another half turn for its own ship while the ring runs
down and the next one falls. Better players open the well where two missiles will pass, lead a swaying ship, and send both home.

## Levels of rev 1 and 2 (`SENDER_LEVELS`)

| Level | Ships | Missile speed (px a tick) | Hold | The line it shows | Own hits: gun, twin, heavy, flagship | Another ship's hits: gun, twin, heavy, flagship |
| --- | ---: | ---: | ---: | --- | --- | --- |
| Easy | 13 | 1.7 | 3.7 s | 92 px | 1, 1, 1, 2 | 1, 2, 2, 4 |
| Normal | 13 | 1.9 | 2.8 s | 66 px | 1, 1, 1, 3 | 1, 2, 2, 6 |
| Hard | 14 | 2.3 | 2.5 s | 50 px | 1, 1, 1, 4 | 1, then armoured |
| Expert | 15 | 2.6 | 2.1 s | 38 px | 1, 2, 1, 5 | every ship armoured |

The levels climb in what they ask: aim by eye, then only the right missile will do, then the right missile twice.

## Parts of rev 1 and 2 (200 in all)

| Part | Max | How it pays |
| --- | ---: | --- |
| Ships (core) | 130 | an even share for every ship sunk |
| To sender | 50 | an even share for every ship finished off by a missile it fired itself |
| City | 20 | cleared runs only: every dome whole for all of it, a crack costs a sixth and a lost dome a third |

A phone nobody touches scores 0; any played run scores at least 1.

## The deal of rev 1 and 2

120 seeds a level (`senderDeal.server.ts`), each proved at exactly 200 through the server's own grade by the oracle's run, less any a
lazy play takes to 190 (one, on Normal).
`scripts/past-sender-deal.ts` builds the lists. It gives a seed one short go and drops it if that falls short, so a dropped seed is
one the oracle did not solve quickly, not one that cannot be solved. `sender-check --full --level=<level>` proves every one again.

## Simulated players on rev 1 (20 fresh seeds, medians)

| Level | Weak | Average | Good | Great | Near-perfect | Elite |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Easy | 65 | 103 | 116 | 134 | 124 | 138 |
| Normal | 51 | 75 | 120 | 144 | 124 | 134 |
| Hard | 44 | 79 | 102 | 120 | 115 | 115 |
| Expert | 23 | 36 | 59 | 59 | 72 | 83 |

The simulated players only ever take one missile at a time, so the three best sit together; every dealt seed has a 200 run.

## The lazy plays on rev 1

From Codex's review of the idea: a missile dragged into its ship while still held paid the same as one aimed. As first built that was
worth 192 on Easy, 192 on Normal, 191 on Hard and 156 on Expert. Now only a missile let go is returned, and the well stays below the
ships. `scripts/sender-lazy.ts` plays both shortcuts and `sender-check` holds them down (mean, best over the dealt seeds):

| Play | Easy | Normal | Hard | Expert |
| --- | ---: | ---: | ---: | ---: |
| Drag it at its ship, never let go | 18, 55 | 25, 65 | 22, 86 | 11, 47 |
| Carry it as near as the well goes, then let go | 76, 166 | 80, 152 | 84, 162 | 57, 108 |
