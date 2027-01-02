# Past Lives on the arcade scoring standard

Live stamp: **`pastRev` 3** (2 Jan 2027; see "Rev 3" below). Rounds stamped `pastRev` 2 (30 Dec 2026, "Rev 2") and 1 (27 Dec 2026, born
on the standard) replay and score as they always did.

## Rev 3 (shields that pay, 2 Jan 2027: what is dealt)

The difficulty pass (`docs/arcade-difficulty-jan2027.md`). A master finished every life, yet scored no more than a good player: the cells
paid 150 for anyone who finished, and lives and shields were too few on the upper levels for most runs to finish at all.
**`pastRev` 3** (`PAST_LEVELS_V3`) keeps the decks, the running, the ghosts and the touch rules:

| Part | Max | How |
|---|---|---|
| Cells (core) | 110 | an even share for every cell of every life |
| Shields | 50 | finish the last life with four shields left on Easy, three on the rest, for all of it; an even share below that |
| Speed | 40 | finish the last life quickly; nothing from the second figure below |

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Lives to run | 9 | 10 | 10 | 10 |
| Shields | 5 | 4 | 5 | 4 |
| Full Speed by / none from | 40 / 60 s | 45 / 72 s | 48 / 72 s | 45 / 72 s |

- **The deal** is pastRev 2's less the seeds a player who only stops for every ghost takes to 190 (`PAST_LEFT_OUT_V3`: 4 on Easy, 1 on
  Normal, 8 on Hard). Every one left is proved at 200 through the server's grade (`arcade-difficulty-check pastlives --full`).
- `arcadePreDifficulty` deals pastRev 2. Rounds on the stamps before replay and grade as before.

**Past Lives** (`pastlives`; Action) is a run of short lives on one deck. Every life you finish runs again beside you as a
ghost, step for step as you ran it, so the maze you dodge is the one you drew. Built from Joe's pick of the December idea
rounds (PR 986, `docs/design/new-games-dec26/stage-2/`). The name is for Joe's adviser.

Sim `src/lib/arcade/pastlives.ts` (levels as data in `pastlivesLevels.ts`), art `pastlives.renderer.ts` with the light it
shares with Return to Sender in `actionLook.renderer.ts`, stage `src/puzzles/pastlives.tsx`, replay `replayPastRun(seed, raw,
rev, level)` in `src/lib/duel/pastlives.ts`, deal `pastlivesDeal.server.ts`, check `scripts/pastlives-check.ts`, oracle
`scripts/pastlives-oracle.ts`, simulated players `scripts/pastlives-bots.ts`.

## Rev 2 (30 Dec 2026)

The same deck, lives, levels and marks with a kinder hand. A round without a known stamp is refused; a sim asked for without one is rev 1.

- **Corners.** Held against a wall within 16 px of its end, with the drag at least 12 px past the wall and pulling into it more than
  along it, he slips round the end at his own speed. The middle of a wall still stops him. On rev 1 he stuck.
- **A brush.** Two bodies touch when their middles are nearer than 26 px (30 on rev 1), so the drawn figures must overlap by 4 px. A
  ghost whose nearest pass is under 40 px without a touch is a near miss: a white ring and a soft sound, no marks.
- **The thumb.** On the phone, a thumb that turns back 7 px gives up a target 40 px or more ahead, so he turns at once instead of
  running off the rest of the last drag. The log holds the target as before.
- **The deal.** The same proved lists, less eleven seeds (eight on Easy, three on Normal) that a player who only stops for every ghost
  would now take to 190 (`PAST_LEFT_OUT`): 112, 117, 120 and 120 are dealt.

Drawing, both stamps: the deck is a clock whose hand goes round once in 12 s of a life, with a mark on its rim where each past life
ends. A ghost about to touch him if he runs on as he is glows red up to half a second ahead, with a ring closing where they would meet, on
every level. The life that does hit him shows its whole path for a second. Old lives' trails are shorter and fainter, behind the cells.

Proof: `pastlives-polish-check` replays 16 runs recorded on rev 1 before the change, holds each rule above, and takes the oracle's run
on every dealt seed through the server's grade (a sample; `--full --level=<level>` for all). All 469 dealt seeds reach 200.

## Rules (`pastRev` 1)

- 75 s, on a 390 × 780 deck. Whole numbers in 1/256 px, 60 ticks a second.
- **One input**: the point he runs to (`k` 3, whole px). He goes straight at it at the level's speed and slides along walls.
  On a phone the finger can be anywhere: he follows it from a distance, 1.35 times as far. Keys lead him by 30 px.
- **A life** is its own 3 to 6 cells, taken in any order. The last one ends the life, and the next begins at once from where he
  stands. The next life's cells show as dim sockets, and once two cells are left a hollow ring marks the next life's cell
  nearest you: the place to end this one.
- **Ghosts**: a finished life is kept as the exact path he ran and runs again from its first step at the first tick of every life
  after it. On Easy, Normal and Hard a ghost leaves the deck when its run is over. On Expert it turns round and runs it back.
- **A touch** (two bodies of 15 px) costs a shield and burns that ghost out for the rest of the run. Four shields; the last one
  gone ends the run.
- **A crossing**: on Hard and Expert a ghost shows its next steps only when it is about to run into you, up to 26 ticks ahead. That is
  a warning, not a plan: the rest of its run you remember.
- **Cover**: 24 ticks as a life starts and 50 after a touch, shown as a ring that runs down.
- The run ends when the last life's last cell is taken, when the shields are gone, or at the clock.

## Where the skill is

The choice is made a life early: a short, tidy life leaves a short ghost that is soon gone, a scruffy one is in the way for the
rest of the run. The order of the cells, where a life ends, and which gaps your own past will leave are all yours to plan. Speed
alone does not help, since a faster line is also a ghost.

## Levels (`PAST_LEVELS`)

| Level | Lives | Cells in each | Cells | Walls | A ghost's trail ahead | A ghost at its end | Speed (px a tick) | Full speed marks |
| --- | ---: | --- | ---: | ---: | --- | --- | ---: | ---: |
| Easy | 10 | 3, 4, then 5 | 47 | 2 | 1 s | leaves | 4.4 | 40 s |
| Normal | 11 | 3, 4, then 5 | 52 | 3 | half a second | leaves | 4.9 | 42 s |
| Hard | 12 | 3, 5, then 6 | 68 | 4 | only as it is about to cross you | leaves | 5.4 | 45 s |
| Expert | 12 | 3, 5, then 6 | 68 | 4 | only as it is about to cross you | turns and runs back | 5.9 | 45 s |

The levels climb in planning and memory: more lives, longer lives, the trails gone, then ghosts that never leave.

## Parts (200 in all)

| Part | Max | How it pays |
| --- | ---: | --- |
| Cells (core) | 150 | an even share for every cell of every life |
| Shields | 20 | finished runs only: an even share for every shield left |
| Speed | 30 | finished runs only: all of it at the level's own time, none at the end of the clock |

A run that does not live every life stays under 150. A phone nobody touches scores 0; any played run scores at least 1.

## The deal

120 seeds a level (`pastlivesDeal.server.ts`), each proved at exactly 200 through the server's own grade by the oracle's run
(`scripts/past-sender-deal.ts` builds the lists; `pastlives-check --full` proves every one again).

## The lazy plays

From Codex's review of the idea. `scripts/pastlives-lazy.ts` plays them, and a seed any of them takes to 190 is not dealt (15 on
Easy, 4 on Normal). One shield burnt caps a run at 195 however fast it is. Over all 120 dealt seeds:

| Play | Easy | Normal | Hard | Expert |
| --- | ---: | ---: | ---: | ---: |
| Straight at the nearest cell, minding no ghost | 91, 143 | 85, 129 | 72, 103 | 72, 119 |
| Standing still each life until the ghosts have gone | 52, 57 | 48, 51 | 43, 46 | 43, 46 |
| Pausing for every ghost, seen perfectly 24 ticks ahead | 130, 188 | 116, 189 | 99, 185 | 87, 132 |

(mean, best)

## Simulated players (30 fresh seeds, medians)

| Level | Weak | Average | Good | Great | Near-perfect | Elite |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Easy | 105 | 137 | 181 | 182 | 188 | 193 |
| Normal | 95 | 112 | 126 | 141 | 184 | 189 |
| Hard | 70 | 88 | 101 | 112 | 132 | 141 |
| Expert | 72 | 81 | 88 | 99 | 125 | 119 |

The two best are held back by how the simulated hand moves, not by the deal: every dealt seed has a 200 run.
