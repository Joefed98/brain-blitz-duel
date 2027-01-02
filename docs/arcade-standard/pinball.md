# Pinball on the arcade scoring standard (`pinRev 6`, 29 Oct 2026; `pinRev 11` and `pinRev 12`, 22 Dec 2026; `pinRev 13`, 23 Dec 2026; `pinRev 14`, 2 Jan 2027)

## pinRev 14 (the build, 2 Jan 2027)

Every level deals **`pinRev 14`** (`PIN_REV_BUILD`) for 115 s, from pinRev 13's proved seeds. The table, the ball, the plunger and the
rules are pinRev 13's: no wall or target moved. Its own levels and points are in `src/lib/arcade/pinballCallTuning.ts`
(`PIN_BUILD_LEVELS`, `PIN_BUILD_TUNING`, all **Trial**). Stored rounds on 13 and older replay and score as before
(`arcade-difficulty-check pinball`, `pinball13-check`); checks written for 13 pin `arcadePreDifficulty`.

**What was wrong.** What a ball strikes by itself (bumpers, slingshots, drop targets, letters) was worth 85 of the 200, so Easy paid a
beginner 170. The end of the round, multiball and its jackpots, was where a master fell short: one jackpot in a short multiball paid 5 of
25, and 90 seconds seldom held all eight goals. Expert's two balls on a steeper table than Hard's were over before a good player had
made a combination.

| Part | pinRev 13 | pinRev 14 |
| --- | --- | --- |
| General table | 40, up to 14 from any one toy | 30, up to 10 from any one toy |
| Letters | 25: 5 each | 20: 4 each |
| Drop targets | 20: 5 each | 20: 5 each |
| Skill shots | 15: 5 each | 15: 5 each |
| Called ramps | 30: 10 each | 15: 5 each |
| Combinations | 30: 15 each way | 15: 10 for the first, 5 for the other way |
| Multiball | 15 | 25 |
| Jackpots | 25: 5, then 10 and 10 | 15 for one |
| Ball bonus, paid when the run ends | none | 45 with no ball lost, 40 with one lost, 15 with two lost |

| Level | Balls | Ball save | Multiball | Combination | Gravity, flippers |
| --- | --- | --- | --- | --- | --- |
| Easy | 3 (was 4) | 7 s (was 10) | 30 s | 16 s (was 15) | 57 px (was 62) |
| Normal | 3 | 5 s | 30 s | 15 s (was 12) | as before |
| Hard | 3 | 3 s (was none) | 30 s | 13 s (was 9) | 107 % and 53 px (was 110 %, 52 px) |
| Expert | 3 (was 2) | 2 s (was none) | 30 s | 9 s (was 7) | 107 % and 52 px (was 115 %, 50 px) |

Multiball lasted 20 s before.

**Why a ball bonus.** Both pairs of hands below make much the same goals at "good" and at "master"; what sets them apart is the ball. In the
first twenty Normal rounds the good player lost one to three balls in every round of the first pair and 16 of the second, and the master lost
none in 14 and 11. The bonus is no goal: the eight goals still light the table and end the run. A ball the save gives back is not lost.

**A ball that bounced for ever.** A ball that came off the top rail square above a bumper bounced straight up and down on it for the rest
of the round, out of reach of both flippers (two of the first twenty rounds measured). On pinRev 14 a ball that leaves a bumper dead straight
goes 96/256 px a tick to one side.

**The proof.** `scripts/pinball14-deal.ts` plays pinRev 13's own proved runs on pinRev 14; those that no longer make every goal (a longer
multiball rests the calls for longer) are found again by the same planner with a person's limits. Every dealt seed has a run to exactly 200
through the server's replay (`scripts/fixtures/pinball14-wins.json.gz`).

**Two pairs of hands.** `scripts/arcade-difficulty/players/pinball.ts` tries its flips in the real table before it makes one, which no
person can do: its master was already at 199 on pinRev 13. `second/pinball.ts` sees the table late and misjudges, as the review's
player does. The levels and points are set so that both keep the three strengths apart.

## pinRev 13 (the plunger, 23 Dec 2026)

Every level deals **`pinRev 13`** (`PIN_REV_PLUNGER`): pinRev 12's table, physics, levels, rules and parts, launched by a plunger
that is pulled down and let go, not by a press on a moving meter. `pinballPrePlunger` deals pinRev 12, which keeps the meter.

**Why not 12.** The taller table already has its own proved deal, stored runs and approved check lines at `pinRev 12`, so the
plunger takes the next number and leaves them alone.

**The pull.** While a ball waits, a thumb anywhere on the table pulls the plunger down as it goes down.

- Only the distance counts. The first 10 table px do nothing (`PLUNGER_CANCEL_PX`); the next 100 are the full pull
  (`PLUNGER_PULL_PX`), 20 for each letter: a short pull drops the ball into Z, a full one into J. Holding still changes nothing.
- Letting go launches. Back inside the first 10 px it does not, and neither does a touch the phone takes away.
- **Nothing launches by itself.** The ball waits as long as it is left, and the 90 seconds run on.
- While a ball waits the flippers stay down. A thumb still down from flipping has to lift before it can pull.
- Keys: down and up move the pull a letter at a time; a flipper key then names its ramp and launches as it lifts.

**The call.** The half of the table the first thumb lands on names that ramp, wherever it goes after. A thumb on each half names
neither. After a lock or a ball save the sequence that was running goes on, so the landing names nothing. Naming is one input with
the launch, so the first flips after it can no longer cancel the call as pinRev 11's second press within 0.1 s could.

**On screen, with no words.** As the thumb lands, before any pull, its half of the table glows softly and its ramp's lamp lights;
until then both lamps blink. The meter reads the way the plunger goes, Z at the top and J at the bottom, with a line at the pull now.
An idle plunger dips twice every 3 seconds. That twitch and the glow are drawn from the state and write nothing to it: the ball the
simulation holds stays still. With reduced motion the spring lights up instead of moving.

**Trial** numbers are all in `src/lib/arcade/pinballPlungerTuning.ts`. The pull length, the cancel distance, the twitch and the glow
live on the phone only, so they can be tuned with no new stamp. How far the waiting ball sinks (14 px) is part of the stamp.

**The replay.** One event a tick (`PIN_INPUT_PLUNGER`): the pull (0, or its power + 1), the halves the thumbs landed on, and whether
it was let go. The server launches from those, and a replay shows the plunger moving.

**The proof** (`scripts/pinball13-deal.ts`, `pinball13-check`). Rooms deal 60 seeds a level. On each, the
proof's player (250 ms to answer, 150 ms between a thumb's presses, at least 250 ms for a full pull) scores exactly 200 through the
server's replay, in 88.4 / 87.5 / 88.1 / 85.6 seconds at most (Easy to Expert). Seeds on which the search found no such run are left out
of the deal (10 of 70 on Expert, none on the other levels). The check also flies every power of the old meter's as pinRev 12 does,
tick for tick, proves that an untouched ball waits for the whole run, replays pinRev 1 to 11 as recorded and pinRev 12's 240 proof
runs at 200, and holds the drawing to changing no state.

**To watch when it is played.** The meter no longer moves, so a skill shot tests distance and not timing, and is easier. If it is too
easy, the pull length is the number to change.

The intro demo needs a pinRev 13 recording.

## pinRev 12 (the taller table, 22 Dec 2026)

Every level dealt **`pinRev 12`** (`PIN_REV_TALL`): pinRev 11's game, rules, parts and Trial numbers on a taller table.
Nothing about the ball, gravity, the flippers, the plunger or the scoring changes; only positions do. `pinballPreTall` deals
pinRev 11, which keeps its own table.

**The size.** The play box on a 390 × 844 phone is 390 × 776: the screen less the 52 px game header (the signed one of 18
December) and the 16 px at the foot. That is shorter than the 780 asked for, so the table is **390 × 776** and is drawn there at its own size, edge to edge.

| Stamp | Table | Drawn on a 390 × 844 phone |
| --- | --- | --- |
| pinRev 1 to 3 | 390 × 700 | whole, at one scale |
| pinRev 4 to 9 | 390 × 820 | whole, at one scale |
| pinRev 10, 11 | 390 × 820 | full width, squashed to 776 px; two rows of counts over the top 56 px |
| pinRev 12 | 390 × 776 | full width, not squashed; nothing over the top |

On a computer the top 20 px used to be cut off (`src/lib/gameFrame/hudBands.ts`), where the counts sat. Nothing is cut from this table.
The check lines Joe approved for it are in [pinball-rev12-check-lines.md](pinball-rev12-check-lines.md).

So 776 is a smaller number than 820 and the playfield is still longer: pinRev 11 left the top of its table to the counts and
more of its foot empty.

| Distance | pinRev 11, table px | pinRev 11, drawn at 390 × 844 | pinRev 12, both |
| --- | --- | --- | --- |
| Drops to the slingshots (the open middle) | 90 | 85 | 150 |
| Flippers to the drops | 270 | 256 | 330 |
| Flippers to the low bumper | 358 | 339 | 418 |
| Flippers to the ramp mouths | 440 | 416 | 488 |

Drawn size, and the gap from a resting bat (Normal's, 56 px) to the table's foot:

| Phone | Play box, filled by both | Gap, pinRev 11 | Gap, pinRev 12 |
| --- | --- | --- | --- |
| 375 × 667 | 375 × 599 | 31 px | 9 px |
| 390 × 844 | 390 × 776 | 43 px | 14 px |
| 430 × 932 | 430 × 864 | 48 px | 16 px |

**How it is built.** Each group of parts is moved whole (`src/lib/arcade/pinballTallTuning.ts`, all **Trial**): the arch, lanes,
lock and plunger 30 px up, the ramp mouths and spinner 60 up, the bumpers, drops and jackpot target 72 up, the slingshots,
guides and flippers 12 up. The arch keeps its shape. A launched ball climbs the same distance to the gate, so the power meter
reads the same. A launch's path depends on its power alone, so a few px decide whether its first fall can be answered: the
shifts were picked from about 800 sets by how many launches can be on Hard and Expert, then by how many seeds the
proof's player takes to 200 there. A state says which table it is on (`tall: 1`, folded into the checkpoint checksum last);
`p4TableOf(state)` gives it.

**On screen.** The eight objectives are lit inserts in the open middle, two rows of four: TABLE, DROP, COMBO, JOULZ, CALL,
SKILL, MULTI, JACK, each filling as it goes and gold when full. A ball rolls over them. The rest is pinRev 11's art moved with
its parts.

**The proof** (`scripts/pinball12-deal.ts`, `pinball12-check`). Rooms deal 60 seeds a level. On each, pinRev 11's player (250 ms
to answer, 150 ms between a thumb's presses) scores exactly 200 through the server's replay, in 89 / 85 / 88 / 88 seconds at most (Easy
to Expert). Seeds on which the search found no such run are left out of the deal (1 of 61 on Hard, none on the
other levels). The check also holds launches and
the flippers to pinRev 11's tick for tick, and pinRev 1 to 11 to runs recorded before this stamp.

**To watch when it is played.** The same player with one try at each choice (no second thoughts) averages, on pinRev 11 and then
on pinRev 12: Easy 199 and 199, Normal 200 and 195 (24 and 20 seeds), Hard 193 and 152, Expert 148 and 149 (36 seeds). So Hard may play
nearer to Expert than it did. If it does on a phone, the levels' own Trial numbers (ball save, gravity, flipper length) are the
place to ease it; moving the table's parts means proving the deal again.

The intro demo needs a new recording on this table.


## pinRev 11 (the calls, 22 Dec 2026)

Every level dealt **`pinRev 11`** (`PIN_REV_CALLS`, `src/lib/arcade/pinballCalls.ts`), built from
`docs/gameplay/games/pinball.md`: light every table objective through controlled launches, calls and combinations. The table,
the ball, the plunger, the ramps, the locks and multiball are pinRev 10's; the calls and the scoring are new, so pinRev 10
and older are untouched (`pinballPreCalls` deals 10).

- **The call.** The flipper that launches the ball names its ramp: left the left one, right the right one, and that ramp
  lights. Both flippers together (the second within 0.1 s of the first) or a launch by itself calls nothing.
- **Combinations.** After any ramp the other one lights. Making the lit ramp is a called ramp; making it within the level's
  time after the ramp before is a combination. Left then right pays once, right then left pays once.
- **Interruptions.** Locking a ball keeps the call, and its time waits until the next ball is loose on the table; that launch
  names nothing. A ball save does the same. A drained ball ends the sequence. Calls rest in multiball.
- **General table.** Bumpers, slingshots, the spinner and locks each fill at most 14 of its 40 points, so no single toy can
  be farmed.
- **The end:** every objective made (200), the last ball or 90 seconds.

| Part | Points |
| --- | --- |
| General table (the core) | 40: a point for 2 bumper hits, 2 slingshot hits or 4 spins, 4 a lock |
| Letters | 25: 5 for each of J-O-U-L-Z |
| Drop targets | 20: 5 for each of the four, once |
| Skill shots | 15: 5 each |
| Called ramps | 30: 10 each |
| Combinations | 30: 15 each way |
| Multiball | 15 for starting it |
| Jackpots | 25: 5, then 10, then 10 |

No table score, multiplier or Overcharge.

**Trial numbers** are all in `src/lib/arcade/pinballCallTuning.ts` (`PIN_CALL_LEVELS`, `PIN_CALL_TUNING`): balls 4/3/3/2, ball
save 10/5/0/0 s, gravity 100/100/110/115 %, multiball 20 s, flippers 62/56/52/50 px, the combination time 15/12/9/7 s, and
every rate in the table above.

**The proof** (`scripts/pinball11-deal.ts`, `pinball11-check`). Rooms deal 60 seeds a level. On each, a player that answers a
ball only 250 ms after its last bounce and presses a thumb again no sooner than 150 ms scores exactly 200 through the
server's replay, in 76 / 88 / 88 / 88 seconds at most (Easy to Expert). Seeds on which the search found no such run are left out of the deal
(8 of 68 on Easy, 9 of 69 on Normal, 11 of 71 on
Hard, 9 of 69 on Expert).

**On screen.** A strip of eight counts at the top (gold when full), a green lamp by the lit ramp, both lamps blinking before a
launch that will name one, and a time bar while a combination waits. The game header shows the live score (the table no longer
prints one).

**States** add `call` and `comboTicks`; `call` is folded into the checkpoint checksum last. The intro demo needs a new
recording (older demos play the older rules).

## pinRev 10 (Overcharge, stage 12 O2, 4 Dec 2026)

Rooms, practice, rated play and the Daily deal **`pinRev 10`** (`PIN_REV_OVERCHARGE`), Joe's rule for Overcharge (a new
stamp per game, older rounds replay exactly, no score-band tuning). It is pinRev 9's game exactly at every level (the same proved seeds, table, flippers and lines), on exactly the seed pinRev 9 dealt,
with one **Overcharge** window a run:

- **The window:** 8 seconds (480 ticks), its start drawn once from the room seed's own Overcharge stream (`ocWindow` in
  `src/lib/arcade/overcharge.ts`), inside 25 %–65 % of the run; the same for every player and every level of the seed,
  never from how a run is going.
- **Scoring:** every table point scored inside the window counts twice towards Table points (`ocExtra`; the core's straight line takes table points + those, still full at 56,000 and capped at 130, and the total at 200). J-O-U-L-Z, multiball, jackpots and ramp combos are pinRev 9's. A run that drains its last ball before the window ends as before, so the window can go unused. The reveal's line reads "31,200 table points (4,350 in Overcharge)".
- **Built** by the shared wrapper `withOvercharge(game, units)` (overcharge.ts, O1's): the game before it, plus the window
  on the state and the table points won inside it counted once more.
- **On screen:** the shared game-feel layer (presentation only; since O1 for every game whose state has a window): the gold
  edge building in the last 1.5 s before it, the steady edge, the "2× OVERCHARGE" pill and `shared.overchargeStart` during
  it, three slow end pulses (three gentle steps under reduced motion), then the power-down haptic and
  `shared.overchargeEnd`. The "?" help has a help-only Overcharge line.
- **States** add `oc` and `ocExtra`, folded into the checkpoint checksum last, so every older stamp's checksums are
  unchanged. The pin `pinballPreOvercharge` deals pinRev 9 as before.
- **Intro demo:** a demo recorded on pinRev 6, 7, 8, 9 or 10 plays; re-recording comes in the final pass.
- No score simulations or tuning: Joe tunes the numbers later. overcharge-o2-check proves it.

## pinRev 9 (D5's ladder, 23 Nov 2026): Normal's refit

Rooms, rated play and the Daily deal **`pinRev 9`** (`PIN_REV_LADDER`, `pinball9Game`). At Normal it is pinRev 8's table,
play and timings exactly (56 px flippers, 3 balls, no ball save, gravity 100 %, a 20 s multiball, 90 s); the state adds
`lad: 1`, folded into the checkpoint checksum last. Only the lines move (Joe's rule of 23 Nov 2026):

| Part | Max | pinRev 8 | pinRev 9 (Normal) |
|---|---|---|---|
| Table points | 130 | full at 61,000 | full at 56,000 (`PIN_V9_FULL_AT`) |
| J-O-U-L-Z | 20 | one set | one set |
| Multiball | 20 | started | started |
| Jackpots | 15 | 5 each (3) | 8 each (`PIN_V9_JACKPOT_EACH`: 2 of 3 fill it) |
| Ramp combos | 15 | 5 each (3) | 8 each (`PIN_V9_COMBO_EACH`: 2 of 3 fill it) |

Measured: with one combo filling the part (15 each, the brief's "about 1 of 3") the realistic elite reached 200 on 63 % of
96 proved Normal deals, over Joe's 40–60 %; 8 each puts it at 59 %. The help and the standard's spec read pinRev 9's lines
(`PIN_STD_SPEC_V9`, LIVE_BANDS). Normal deals only the seeds whose human-limited flawless run scores 200
(`pinballLevelDeals.server.ts`, below). The pin `pinballPreLadder` deals pinRev 8 as before (`dealEra.ts`); every older
stamp replays and scores exactly as before (`scripts/fixtures/pinball-ladder-legacy.json.gz`: pinRev 8 at every level,
pinRev 7 and 6, recorded before any pinRev 9 code by `scripts/pinball-ladder-legacy-record.ts`).

## Levels (D5, 23 Nov 2026)

The lever is **the flippers' length** and so the drain between their tips (`flipLen` in `PINBALL_LEVELS`,
`src/lib/arcade/retroLevels.ts`, on the state as `lv`; pinRev 8's rounds replay on `PINBALL_LEVELS_V8`). The sim sweeps and
resolves each bat at its level's length (`pinFlipLenFp` in `pinball4.ts`, every older state 56 px); the art draws it from
the same figure (`drawFlippers` and the flip flash read `lv.flipLen`), within 2 px of the capsule's end. The deal stamps
`level`; every level deals pinRev 9.

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Flippers (drain at rest) | 62 px (17 px, about one ball) | 56 px (27 px) | 52 px (34 px) | 50 px (37 px) |
| Balls | 4, a 10 s ball save | 3 | 3 | 2 |
| Gravity | 100 % | 100 % | 110 % | 115 % |
| Multiball | 20 s | 20 s | 20 s | 20 s |
| Lines (table points, jackpot, combo) | 44,000, 15, 15 | 56,000, 8, 8 | 56,000, 15, 15 | 56,000, 15, 15 |
| Average (mean) | 134.9 | 68.0 | 48.2 | 30.8 |
| Elite (mean) | 195.0 | 187.3 | 185.2 | 147.9 |
| Elite at 200 | 71 % (68 of 96) | 59 % (57) | 38 % (36) | 29 % (28) |
| Proof | 60 seeds of 82 | 60 of 94 | 60 of 79 | 60 of 91 |

Measured on the recorded ladder (`scripts/fixtures/d5-ladder-pinball.json.gz`, `bun scripts/d5-ladder-record.ts pinball
--deals=96`: 96 real deals a level, each graded by the server). Before (pinRev 8 at every level, the same players, 24 deals):
average 89.5 / 87.1 / 92.8 / 38.9, elite 182.3 / 168.9 / 177.3 / 161.2, elite at 200 17 % / 21 % / 4 % / 25 %.

Why the numbers moved from the spec's row:

- **The flippers.** The spec's 48 and 42 px left almost nothing to play on Hard and Expert: at 42 px, gravity 120 % and 2
  balls the average player scored 9 and the realistic elite 40 (24 deals); at 48 px Hard's elite reached 200 on 8 %. A
  few pixels of bat are a lot of drain: 52 and 50 px put both levels back in reach, each still a step below Normal's 56.
- **Easy's gravity 100 %** (spec 85 %): at 85 % the floaty ball seldom climbed to the lanes, so the realistic elite missed
  J-O-U-L-Z on a third of Easy runs and reached 200 no more often than on Normal.
- **Expert's gravity 115 %** (spec 120 %), with 2 balls.
- **Per-level lines** (decision 12): Easy's table points full at 44,000; on Easy, Hard and Expert one jackpot and one ramp
  combo fill their parts (shorter games hold fewer of both). Normal keeps 2 of 3 of each.

**The proof.** Every level, Normal included, deals only seeds (the seed sets the skill shot's lanes; the table is fixed) on
which the flawless skill-band player held to the human limits (0.25 s to react, 0.15 s to move) scores exactly 200 through
the server's grade: `scripts/pinball-level-witness.ts` tries the skill-band room seeds in order and keeps 60 a level, writing
`src/lib/duel/pinballLevelDeals.server.ts` and the witness logs `scripts/fixtures/pinball-level-witness.json.gz` (`--check`
replays them all and rebuilds the file byte for byte). `scripts/pinball-ladder-check.ts` (~1 min) proves the legacy fixture,
the stamp and pin, Normal's same play and lines, each level's rules, the flippers swept and drawn at their length, the proof
and the ladder test.

## pinRev 8 (the Retro overhaul, stage 3, 16 Nov 2026): outlane saves counted

pinRev 7's table, play, timings and parts exactly (playRevOf maps 8 to 7's play), with the outlane saves counted: the
main ball falling into an outlane's mouth (within `P4_POST_R` of a guide's lower post, on its outer side) and climbing
back out without draining (`outSaves`, `outSaveTick`); the art sparks gold at the post with "SAVED!" and
`pinball.outlaneSave` plays. A save is rare (none to one a run for the bots). Levels: balls, a ball save after each
launch (Easy 10 s), gravity, the multiball's length and the table points the core is full at. States add `rev8` and the
counters (checksum, last). Rooms deal it (preRetro: pinRev 6).

Joe's row: "Pinball: core up to 130 = table points, full at the near-flawless total. J-O-U-L-Z completed 20 (10 each,
up to 2). Multiball started 20. Jackpots 15 (5 each, up to 3). Ramp combos 15 (5 each, up to 3). Replaces the
266,000-point scale."

## The stamp

`pinRev 6` (`PIN_REV_STD`, `src/lib/arcade/pinball.ts`; game `pinball6Game`, spec `PIN_STD_SPEC`, parts
`pinballStdParts` in `src/lib/arcade/pinball4.ts`). Rooms deal it (`generatePinball`). Its states carry `rev5: 1` (the
90 s run), `rev6: 1` and `combos`; the checkpoint checksum folds `rev6` and `combos` in after pinRev 5's flag, so pinRev
5's checksum is unchanged. Every earlier stamp plays and scores exactly as before.

## Parts (200 in all)

| Part | Max | How it pays |
| --- | ---: | --- |
| Table points (core) | 130 | `stdLine(130, table points, 61,000)`: a straight line, full at 61,000 |
| J-O-U-L-Z | 20 | 10 for each completed set of all five letters, up to 2 |
| Multiball | 20 | once multiball has started (any number) |
| Jackpots | 15 | 5 each, up to 3 |
| Ramp combos | 15 | 5 for each back-to-back ramp shot (within 4 s of the last ramp's exit), up to 3 |

Score = `stdScore(parts, acted)`: 0 with no input, else the sum held to 1…200.

## What changed (and what did not)

Play is pinRev 5's tick for tick (same table, physics, flippers, lanes, lock, multiball, jackpot, skill shot, 90 s).
Only the table's point counting changed, to take the rising scales out of the core:

- **No multiplier.** pinRev 5's J-O-U-L-Z completions and ramp shots raised a table multiplier (x2…x5) that multiplied
  bumpers, slingshots, targets, the bank, the spinner and lane letters: a rising scale inside "table points". On
  pinRev 6 the multiplier stays x1 (the multiplier inserts stay dark; the FX labels drop "x2"…), so table points are a
  plain count of what the ball did. J-O-U-L-Z is paid as a feature instead.
- **Flat combos.** pinRev 5 paid a ramp combo 1,000 × (combo − 1), rising with the chain; pinRev 6 pays a flat 1,000 for
  each back-to-back ramp shot (plus the ramp's 1,000) and counts it in `combos`.
- Every feature still scores its own table points (J-O-U-L-Z 5,000, ramps, locks 2,000, jackpots 5,000, skill shot
  2,500), so earning a feature never costs core points.

The lead's note allowed keeping the table's own counting unless it made the core a rising scale; the multiplier and
the combo chain both did, so they are removed from scoring on pinRev 6 (they had no effect on play).

## Core target (how measured)

`bun scripts/arcade-skill-bands.ts pinball --rev=now --levels=all --seeds=60 --jobs=2` (default fixed bots) on pinRev 6
with a provisional full-at of 100,000: the near-perfect level's median table points were **60,780** → set
`PIN_V6_FULL_AT = 61,000` (nearest 1,000). Fresh seeds (10000–10099) put the near median at 61,000 too.

## Medians, before (pinRev 5) → after (pinRev 6)

Tuning seeds 0–59 (`--seeds=60`):

| Level | Weak | Average | Good | Great | Near | Elite | Flawless |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| pinRev 5 | 60.5 | 66.5 | 97 | 123 | 169 | 173.5 | 195.5 |
| pinRev 6 | 34.5 | 48 | 90.5 | 146 | 175 | 180 | 190 |
| pinRev 6 table points | 14,943 | 20,695 | 29,668 | 48,110 | 60,780 | 65,720 | 103,195 |

Fresh seeds 10000–10099 (`--from=10000 --seeds=100`):

| Level | Weak | Average | Good | Great | Near | Elite | Flawless |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| pinRev 5 | 57.5 | 75.5 | 106.5 | 124 | 163 | 176 | 188 |
| pinRev 6 | 33.5 | 63.5 | 118 | 143.5 | 179 | 185 | 190 |

No run scored 0 and none was flagged, on either revision or seed set. Medians rise at every level. Part medians on
pinRev 6 (tuning): near core 129, J-O-U-L-Z 10, multiball 20, jackpots 10, combos 10; elite core 130, jackpots 15,
combos 15; flawless core 130, J-O-U-L-Z 10, multiball 20, jackpots 15, combos 15. The top gaps (near 175 → elite 180 →
flawless 190) come from the features: the bots seldom complete a second J-O-U-L-Z set in 90 s, so 200 is rare.
The weak and average levels drop (pinRev 5's curve was lenient at the bottom); the standard's straight line pays them
their share of 61,000.

## Texts and display

- Help SCORE: `liveStdHelp("pinball", "Every switch, ramp, lock, jackpot and skill shot scores table points (no multiplier).")`;
  the how lines no longer mention the multiplier.
- Intro SCORE: "Table points, plus J-O-U-L-Z sets, multiball, jackpots and ramp combos. Up to 200."
- Reveal: lines from the parts; on pinRev 6 the tiles are J-O-U-L-Z, Multiball, Jackpots, Ramps · combos, Balls left
  (no Multiplier tile). Round summary and the stage's reveal text drop the multiplier and add combos. Grade extras add
  `combos` on pinRev 6.
- Intro demo: stopped (only a pinRev 6 demo plays, as High Rise's skylineRev 8) until one is recorded on pinRev 6.

## Checks

- `scripts/arcade-standard/pinball.ts` (arcade-standard-check's case) and `scripts/pinball-standard-check.ts`
  (fixture `scripts/fixtures/pinball-standard-runs.json.gz`, 14 bot runs weak → flawless, `--record`): older stamps,
  pinRev 5's recorded runs (`pinball-90-runs.json.gz`), pinRev 6 = pinRev 5 tick for tick, the flat combo award, no
  multiplier, dealing, help, recorded runs through the server path, the replay stepper and the reveal.
- pinball-check, pinball-90-check and e4-expansion-check now assert the dealt stamp is pinRev 6 (pinRev 5's play).
