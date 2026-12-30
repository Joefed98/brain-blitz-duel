# Return to Sender on the arcade scoring standard

Live stamp: **`senderRev` 2** (30 Dec 2026; see "Rev 2" below). Rounds stamped `senderRev` 1 (27 Dec 2026, born on the standard)
replay and score as they always did.

**Return to Sender** (`sender`; Action) defends a city with the attackers' own missiles. Hold to open a gravity well, let what
it catches swing round, and lift when it points at the ship that fired it. Built from Joe's pick of the December idea rounds
(PR 986, `docs/design/new-games-dec26/stage-2/`). The name is for Joe's adviser.

Sim `src/lib/arcade/sender.ts` (levels as data in `senderLevels.ts`), art `sender.renderer.ts` with the light it shares with
Past Lives in `actionLook.renderer.ts`, stage `src/puzzles/sender.tsx`, replay `replaySenderRun(seed, raw, rev, level)` in
`src/lib/duel/sender.ts`, deal `senderDeal.server.ts`, check `scripts/sender-check.ts`, oracle `scripts/sender-oracle.ts`,
simulated players `scripts/sender-bots.ts`.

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
best over the dealt seeds): nudging pays 95, 166 on Easy, 93, 174 on Normal, 99, 179 on Hard and 66, 119 on Expert; dragging is as before.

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

## Where the skill is

Every missile is a choice: lift now at whatever it points at, or carry it another half turn for its own ship while the ring runs
down and the next one falls. Better players open the well where two missiles will pass, lead a swaying ship, and send both home.

## Levels (`SENDER_LEVELS`)

| Level | Ships | Missile speed (px a tick) | Hold | The line it shows | Own hits: gun, twin, heavy, flagship | Another ship's hits: gun, twin, heavy, flagship |
| --- | ---: | ---: | ---: | --- | --- | --- |
| Easy | 13 | 1.7 | 3.7 s | 92 px | 1, 1, 1, 2 | 1, 2, 2, 4 |
| Normal | 13 | 1.9 | 2.8 s | 66 px | 1, 1, 1, 3 | 1, 2, 2, 6 |
| Hard | 14 | 2.3 | 2.5 s | 50 px | 1, 1, 1, 4 | 1, then armoured |
| Expert | 15 | 2.6 | 2.1 s | 38 px | 1, 2, 1, 5 | every ship armoured |

The levels climb in what they ask: aim by eye, then only the right missile will do, then the right missile twice.

## Parts (200 in all)

| Part | Max | How it pays |
| --- | ---: | --- |
| Ships (core) | 130 | an even share for every ship sunk |
| To sender | 50 | an even share for every ship finished off by a missile it fired itself |
| City | 20 | cleared runs only: every dome whole for all of it, a crack costs a sixth and a lost dome a third |

A phone nobody touches scores 0; any played run scores at least 1.

## The deal

120 seeds a level (`senderDeal.server.ts`), each proved at exactly 200 through the server's own grade by the oracle's run, less any a
lazy play takes to 190 (one, on Normal).
`scripts/past-sender-deal.ts` builds the lists. It gives a seed one short go and drops it if that falls short, so a dropped seed is
one the oracle did not solve quickly, not one that cannot be solved. `sender-check --full --level=<level>` proves every one again.

## Simulated players (20 fresh seeds, medians)

| Level | Weak | Average | Good | Great | Near-perfect | Elite |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Easy | 65 | 103 | 116 | 134 | 124 | 138 |
| Normal | 51 | 75 | 120 | 144 | 124 | 134 |
| Hard | 44 | 79 | 102 | 120 | 115 | 115 |
| Expert | 23 | 36 | 59 | 59 | 72 | 83 |

The simulated players only ever take one missile at a time, so the three best sit together; every dealt seed has a 200 run.

## The lazy plays

From Codex's review of the idea: a missile dragged into its ship while still held paid the same as one aimed. As first built that was
worth 192 on Easy, 192 on Normal, 191 on Hard and 156 on Expert. Now only a missile let go is returned, and the well stays below the
ships. `scripts/sender-lazy.ts` plays both shortcuts and `sender-check` holds them down (mean, best over the dealt seeds):

| Play | Easy | Normal | Hard | Expert |
| --- | ---: | ---: | ---: | ---: |
| Drag it at its ship, never let go | 18, 55 | 25, 65 | 22, 86 | 11, 47 |
| Carry it as near as the well goes, then let go | 76, 166 | 80, 152 | 84, 162 | 57, 108 |
