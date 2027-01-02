# Jaywalk on the arcade scoring standard (crossRev 10, 29 Oct 2026; crossRev 11, 3 Nov 2026; crossRev 18, 22 Dec 2026; crossRev 19, 26 Dec 2026; crossRev 20, 2 Jan 2027)

## crossRev 20 (a swipe kept as the wait ends, 2 Jan 2027)

Every level deals **`crossRev 20`** (`CROSS_REV_KEPT`): crossRev 19's deal, levels, scoring, clock and look. After a delivery, and
after a hit, there is a wait of one second before the walker can move. On crossRev 19 every swipe made in it was lost, so the first
hop often needed two.

- **A swipe in the wait's last 10 ticks is kept** (`CROSS_KEEP_TICKS`, a sixth of a second) and goes on the tick the wait ends. The
  newest one counts. An earlier one is lost as before, so it can't spill into the next crossing. A swipe made during a hop still
  waits for the landing, and is dropped if that landing is a hit or a delivery, because a whole wait follows it.
- **Swiping without looking gains nothing.** A hop kept from the wait leaves no sooner than one swipe made as it ends. After a hit,
  it also spends the ticks it was early by, and 10 more, of the 30 ticks of protection that follow. With full protection, drumming
  through that wait scored up to a point more than on crossRev 19. Over 480 rounds a level, the best of twelve tappers that only swipe
  up scores the same on both: 9.7 and 9.6 on Easy, 8.5 and 8.4 on Normal, 8.2 and 8.2 on Hard, 5.1 and 5.2 on Expert.
- **Proof.** The 120 seeds a level are crossRev 19's, each won again at 200 through the server with the same swipes
  (`arcade-difficulty-check cross --full`, which also proves the rules above). `arcadePreDifficulty` deals crossRev 19, which
  replays and grades as before.
- **Stored:** states add `cargo.kept` and `cargo.early`. A demo recorded on crossRev 19 plays the same run, so it still plays.

## crossRev 19 (the timetable, 26 Dec 2026)

Every level deals **`crossRev 19`** (`CROSS_REV_TIMETABLE`, `src/lib/arcade/crossCargo.ts`). From the outside review
(`docs/design/roster-review-dec26/`): five alike journeys, and 90 seconds of them. crossRev 18's crossings, walker, cargo and
hits, seed for seed; new are the bays' opening times, what they pay, and a **75 second** clock (`timeLimitMs` 78,000 stored on the
puzzle; crossRev 18's rounds keep their 93,000). `crossPreTimetable` deals crossRev 18 as before.

- **The timetable.** Each bay opens twice. The ten openings are dealt from the seed, on the round's own clock, and shown from
  the first second: a strip in every bay still waiting, its bars sliding left to the post that is now, 30 seconds ahead.
- **The bridge.** While a bay is open and waiting, a bridge of safe deck lies over all ten rows in front of it. Nothing hits a
  walker on it and there is no open space under it. Empty-handed they stand still on it and take only that bay's cargo, from its
  ship as it passes below; with that bay's cargo it takes them off the ship; with any other cargo the ship carries them on past.
  Its outline shows a second before it lies, and its lamps turn red for its last two seconds.
- **The order.** Five of the openings follow one another a journey apart in a dealt order; the other five fall elsewhere. At a
  steady ten seconds a journey only a few of the 120 orders dock all five cargoes at open bays (table below), and waiting for a
  bay's second opening costs a journey.
- **Shut bays** still take their cargo, through the traffic, for the delivery alone.

| Part | Points |
| --- | --- |
| Deliveries (the core) | 10 each, 50 |
| Open bays | 13, 15, 17, 19 and 21 for docking while the bay is open, so 85: each is worth more than the last (open as the last hop sets off) |
| Safe decks | 3 for each of the two a journey, the second with cargo, 30 |
| Damage-free deliveries | 3 each, 15 |
| Completion speed (all five only) | 20 at the level's par, falling to 0 at 75 s |

A round with no open bay is worth 115 at most, whatever its order and speed. No streak, transfer points or route ghosts.

**Trial numbers** (`CROSS_TIMETABLE_LEVELS`, `crossCargoTuning.ts`; the rows, ships and lives are crossRev 18's):

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| An opening lasts, first to last | 13 to 9 s | 10 to 6.5 s | 9 to 6 s | 8.5 to 6 s |
| Openings in the dealt order | every 11.5 s from 5 s | every 10 s from 4 s | every 9.7 s from 4 s | every 9.3 s from 4 s |
| Speed full by | 60 s | 50 s | 49 s | 48 s |
| Orders that meet every opening, of 120 (fewest, middle, most) | 5, 10, 12 | 3, 4, 7 | 2, 4, 5 | 2, 4, 5 |

**Simulated players** (`scripts/cross-cargo-bands.ts`, 60 of each stamp's dealt seeds; the skill-band tool's hands and eyes, held to the human
limits). Median score. Ignoring the timetable, a player takes whichever ship comes first, as on crossRev 18; reading it, they pick the
order and the waits on the second deck by it. A tool for tuning, not a claim about people.

**Corrected 2 Jan 2027.** On Easy the four ship rows are one ship, and these players also boarded a ship whose bay was already done:
with no cargo to give and no other ship to step to, it carried them off the edge. That was 46 of the 66 lives a good player lost there over 30 rounds.
They no longer board it. Over 60 dealt rounds Easy measures 101, 160 and 200 (beginner, good, master) and Normal 63, 160 and 200; the
averages are 98, 162 and 191 against 56, 153 and 191. So Easy is no longer the harder one for a good player, but it is not clearly
easier either: their median is the same. Longer openings on Easy were tried and did not separate the two, so the game and its stamp
stay as they are. The Easy rows below are from before the correction.

| | | Weak | Average | Good | Great | Near-perfect | Elite | Perfect |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | crossRev 18 | 99 | 133 | 137 | 133 | 200 | 200 | 200 |
|  | 19, ignoring it | 73 | 115 | 122 | 137 | 140 | 140 | 143 |
|  | 19, reading it | 86 | 121 | 154 | 173 | 194 | 193 | 179 |
| Normal | crossRev 18 | 69 | 99 | 194 | 200 | 200 | 200 | 200 |
|  | 19, ignoring it | 57 | 106 | 140 | 143 | 140 | 143 | 143 |
|  | 19, reading it | 54 | 110 | 164 | 179 | 200 | 200 | 200 |
| Hard | crossRev 18 | 10 | 44 | 98 | 199 | 200 | 200 | 200 |
|  | 19, ignoring it | 48 | 70 | 128 | 143 | 143 | 143 | 143 |
|  | 19, reading it | 41 | 86 | 151 | 189 | 197 | 200 | 200 |
| Expert | crossRev 18 | 10 | 10 | 40 | 184 | 199 | 200 | 200 |
|  | 19, ignoring it | 19 | 35 | 85 | 128 | 143 | 143 | 143 |
|  | 19, reading it | 16 | 63 | 124 | 193 | 197 | 200 | 200 |

Ignoring it caps out at about 140 at every level (the parts without open bays, 115, and the two openings anyone meets by chance); on
crossRev 18 the strongest three of these players scored 199 or 200 that way. The average player still docks four of the five at Easy and Normal in 75 s. Swiping up without looking scores 3 to 6.

**The proof** (`scripts/cross19-deal.ts`, `cross19-check`). Rooms deal 120 seeds a level. On each, crossRev 18's proof holds with
every bay shut (every bay reached on every crossing at a person's pace, the slowest order inside 75 s); a bay's two openings are at
least 2 s apart; between 1 and 12 orders meet every opening; and the quickest run through five open bays, 250 ms before setting
off and 200 ms between swipes, scores exactly 200 through the server's replay inside the par. Those runs take
25 to 47 s.

**Stored:** states add `timetable` and `cargo.open`; grades add `openBays`. The intro demo is recorded on crossRev 19; one on
crossRev 20 plays too.

## crossRev 18 (the cargo run, 22 Dec 2026)

Every level deals **`crossRev 18`** (`CROSS_REV_CARGO`, `src/lib/arcade/crossCargo.ts`), built from
`docs/gameplay/games/cross.md`. Five deliveries in 90 seconds, in the player's own order. The world, the walker, the hop and
the controls are crossRev 17's; the rules are its own, so crossRev 17 and older are untouched (`crossPreCargo` deals 17).

- **A journey:** three rows of traffic, the first safe deck (row 4), four rows of moving ships over open space (5–8), the
  second safe deck (row 9), three more rows of traffic, then the five bays.
- **Cargo:** every ship carries one bay's symbol, all five in turn along each row. The first ship boarded whose bay is still
  open gives its cargo. It stays with the walker through transfers, hits and steps back until docked at its own bay; the last
  hop works only into that bay. A finished bay stays lit and its ships are transport only.
- **Hits:** traffic, or a ship row with no ship underneath, costs a life: back to the latest safe deck (the start pad before
  the first) after a 1 s wait, cargo and progress kept, then 0.5 s in which traffic cannot hit. The clock never stops.
- **Schedules:** each crossing's rows come from the seed and run from that crossing's own start, whatever was delivered before.
- **The end:** the fifth delivery, the last life or the clock.

| Part | Points |
| --- | --- |
| Deliveries (the core) | 20 each, 100 |
| First deck | 5 a journey, 25 |
| Second deck with cargo | 5 a journey, 25 |
| Damage-free deliveries | 4 each, 20 |
| Completion speed (all five only) | 30 at the level's par, falling to 0 at 90 s |

No Overcharge, no streak, no transfer points and no charge for a hit beyond its damage-free 4. No route ghosts.

**Trial numbers** are all in `src/lib/arcade/crossCargoTuning.ts`:

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Lives | 4 | 3 | 3 | 2 |
| Ship rows | one deep ship | own ships, a new formation each crossing | the same, directions turned by the seed | the same |
| Ships' speed / length | 85 % / 100 % | 100 % / 100 % | 112 % / 92 % | 122 % / 86 % |
| Traffic (twelfths) | 5, 5, 6, 6, 7 | 7, 8, 9, 10, 10 | 9, 10, 11, 12, 12 | 11, 12, 12, 13, 13 |
| Speed full by | 50 s | 48 s | 46 s | 44 s |

**The proof** (`scripts/cross18-deal.ts`, `cross18-check`). Rooms deal 60 seeds a level. On each, a planner that looks for
250 ms before setting off and leaves 200 ms between swipes docks at every bay on every crossing with that bay's ship first
(so every delivery order works), the slowest order still fits the clock, every bay is docked within 24 s from the first deck
whenever the walker sets off, and the quickest order scores exactly 200 through the server's replay. The planner knows the
traffic ahead; it proves the deal is possible, not that it feels right.

**Stored:** `timeLimitMs` 93,000 on the puzzle (stored rounds without it keep the type's 63 s). States add `cargo`, folded into
the checkpoint checksum last. The intro demo needs a new recording (older demos play the older rules).

## crossRev 15 (Overcharge, stage 12 O2, 4 Dec 2026)

Rooms, practice, rated play and the Daily deal **`crossRev 15`** (`CROSS_REV_OVERCHARGE`), Joe's rule for Overcharge (a new
stamp per game, older rounds replay exactly, no score-band tuning). It is crossRev 13's Normal and crossRev 14's levels exactly (the same seeds: Normal any seed as before, each level its proved deal; the same walker, traffic, streak, close calls and hit rules), on exactly the seed crossRev 13 (Normal) and crossRev 14 (levels) dealt,
with one **Overcharge** window a run:

- **The window:** 8 seconds (480 ticks), its start drawn once from the room seed's own Overcharge stream (`ocWindow` in
  `src/lib/arcade/overcharge.ts`), inside 25 %–65 % of the run; the same for every player and every level of the seed,
  never from how a run is going.
- **Scoring:** every row crossed and every crossing made inside the window counts twice towards Rows and crossings (`ocExtra`; the core's straight line takes the units + those, still full at 76 at Normal and capped at 150, and the total at 200). The no-stop streak, close calls and hit costs are as before. The state's own `rev` stays 13 or 14, as the play reads it. The reveal's line reads "38 rows · 4 crossings (9 more in Overcharge)".
- **Built** by the shared wrapper `withOvercharge(game, units)` (overcharge.ts, O1's): the game before it, plus the window
  on the state and the rows and crossings won inside it counted once more.
- **On screen:** the shared game-feel layer (presentation only; since O1 for every game whose state has a window): the gold
  edge building in the last 1.5 s before it, the steady edge, the "2× OVERCHARGE" pill and `shared.overchargeStart` during
  it, three slow end pulses (three gentle steps under reduced motion), then the power-down haptic and
  `shared.overchargeEnd`. The "?" help has a help-only Overcharge line.
- **States** add `oc` and `ocExtra`, folded into the checkpoint checksum last, so every older stamp's checksums are
  unchanged. The pin `crossPreOvercharge` deals crossRev 13 (Normal) and crossRev 14 (levels) as before.
- **Intro demo:** a demo recorded on crossRev 13 or 15 plays; re-recording comes in the final pass.
- No score simulations or tuning: Joe tunes the numbers later. overcharge-o2-check proves it.

## Levels (D5, 23 Nov 2026): crossRev 14, the traffic from the first crossing

Normal is unchanged: rooms, the Daily and rated play deal **crossRev 13** at Normal exactly as before (its realistic elite
already reaches 200 on about half of its runs, so no Normal refit). Easy, Hard and Expert deal **`crossRev 14`**
(`CROSS_REV_DENSE`, `crossDenseFor(level)`, `CROSS_LEVELS_V14` in retroLevels.ts; the registry shows the same rows).
crossRev 13's level table (`CROSS_LEVELS`) stays as it is, so its stored level rounds replay exactly: the 82 runs recorded
before this stamp (`scripts/fixtures/cross-rev14-legacy.json.gz`, `scripts/cross-rev14-legacy-record.ts`) regrade exactly
(cross-ladder-check section 1), and so does D5's levels fixture (retro-levels-check).

**The lever: the traffic on the first crossing.** A level's crossing k is crossRev 9's own course for the seed with every
traffic lane's period scaled to `density[k]` twelfths of crossRev 9's (the last entry holds on), **exactly**: crossRev 13
stepped a crossing it could not prove back toward 12, crossRev 14 never does. Instead rooms deal a level only on a seed
where every one of the ten crossings is proved passable at its density (crossRev 10's proofs: `crossPassable` over 1,200
ticks, and `crossFairPassable`, the up-only walker standing 24 ticks in each lane, on the first two;
`crossDenseCrossingsProved`) **and** the proof walker scores exactly 200 (below). A seed that fails is dropped.

| | Easy | Normal (crossRev 13) | Hard | Expert |
| --- | --- | --- | --- | --- |
| Traffic per crossing (twelfths of crossRev 9's) | 3, 4, 5, 6, 7, then 8 | 6, 7, 8, 9, 10, 11, then 12 | 10, 11, 12, 13, then 14 | 12, 12, 13, 14, then 15 |
| Lives | 4 | 3 | 3 | 2 |
| A hit before the last costs | 10 | 15 | 15 | 20 |
| Rows and crossings (150) full at | 70 | 76 | 76 | 72 |
| No-stop streak (40) full at | 4 in a row after the first | 4 | 3 | 2 |
| Close calls (10) full at | 10 | 10 | 16 | 8 |
| Seeds dealt (proved of candidates tried) | 100 of 124 | every seed | 85 of 900 (688 with a crossing not proved) | 68 of 900 (687) |

**What the proofs allow.** Measured on 40 room seeds a table: the fairness proof on the first two crossings passes at 12
twelfths on every seed (12 is crossRev 9's own proved course) but fails on 45 % of seeds at 13 and 80–95 % at 14–15, so
the spec's Expert (14 on the first crossing, 15 from the second) could not be dealt; and crossings 5–10 at 14–15 twelfths
(faster later traffic) fail plain passability on about a quarter of seeds. Hence Hard tops out at 14 and Expert starts at
12 (twice Normal's first crossing) and reaches 15 from the fifth.

**The proof.** The flawless skill-band walker held to the human limits (`new Human("cross", seed, "perfect",
HUMAN_LIMITS)`: about 0.25 s to react, 0.15 s to move; its swipes are at least 10 ticks apart, a vehicle that came on
screen less than a reaction time ago is not taken into account) plays the level; its log is kept only if the server's
replay scores exactly 200, unflagged (`src/lib/duel/crossLevelDeals.server.ts`, built by
`bun scripts/cross-level-deal.ts campaign … / build`; `--check` replays every stored witness and rebuilds the file;
witnesses `scripts/fixtures/cross-level-deal-witness.json.gz`).

**The ladder** (Joe's test; `scripts/d5-ladder-lib.ts`: the Average and Elite skill-band bots under the human limits,
graded by the server). Before: crossRev 13's levels as dealt on 22 Nov 2026, 24 deals a level (`bun scripts/d5-ladder.ts
cross --deals=24`). After: crossRev 14's levels and Normal's crossRev 13, 96 deals a level, recorded in
`scripts/fixtures/d5-ladder-cross.json.gz` (`bun scripts/d5-ladder-record.ts cross --deals=96`):

| Level | Average before → after | Elite before → after | Elite at 200 before → after |
| --- | --- | --- | --- |
| Easy | 143.7 → **145.0** | 194.2 → **198.4** | 67 % → **86 %** |
| Normal | 116.5 → **121.6** (the same game; 24 → 96 deals) | 184.8 → **186.3** | 42 % → **43 %** |
| Hard | 76.8 → **71.8** | 158.0 → **183.6** | 4 % → **40 %** |
| Expert | 49.3 → **64.9** | 133.9 → **177.4** | 0 % → **30 %** |

The average player steps down every level (by 23, 50 and 7), no level is a cliff, and the realistic elite reaches 200 less
often each level up, on Expert on 30 % of runs. The levels' own feature lines are what bring Hard and Expert's 200 into
reach (Hard's elite reached 200 on 4 % of today's runs, Expert's on none): Hard fills its streak at 3 no-stop crossings in a
row but asks 16 close calls (more traffic, more close calls); Expert fills the streak at 2 and the close calls at 8, and
its rows and crossings at 72.

Checks: cross-ladder-check (the legacy fixture, the deals, the levels as dealt and each crossing's density, every
witness at 200, the proof walker re-played on a sample, Joe's ladder test on 96 deals a level).

## crossRev 13 (the Retro overhaul, stage 3, 16 Nov 2026): a lighter Normal

crossRev 12's walker, streak, close calls, parts and hit rules exactly, on lighter traffic: each crossing is crossRev 9's
course for the seed with its lanes at `CROSS_V13_DENSITY_12` twelfths of crossRev 9's density (6, 7, 8, 9, 10, 11, then
12: half on the first crossing, full from the seventh; crossRev 10–12 went on to 15). Every crossing passes crossRev 10's
proofs. Levels bring their own density table, lives, hit cost and core figure. Rooms deal it (preRetro: crossRev 12).

Rooms deal **`crossRev 11`** since 3 Nov 2026 (no coins, the no-stop streak: [below](#crossrev-11-no-coins-the-no-stop-streak-3-nov-2026)); crossRev 10 (was `crossRev 9`, the x200 expansion) before it. Every earlier revision replays and scores
exactly as before (cross-x200-check, arcade-batch1-check, arcade-tuning-f2-check).

## Play change: busier crossing by crossing

Each crossing is **crossRev 9's own course for the seed**: the same lanes, kinds, vehicles, speeds, directions,
phases, roadworks, island and the same twenty coins in the same cells. Only each traffic lane's period changes
(and a bike or motorbike lane's rider offsets, in proportion), so its vehicles come `CROSS_STD_DENSITY_12[k]`
twelfths as often as on crossRev 9:

| Crossing | 1 | 2 | 3 | 4 | 5 | 6 | 7–10 |
|---|---|---|---|---|---|---|---|
| Density (of crossRev 9's) | 6/12 (half) | 8/12 | 10/12 | 12/12 (full) | 13/12 | 14/12 | 15/12 |

Every scaled crossing must pass the same proofs as crossRev 9's (`crossPassable` over `CROSS_X_SEARCH_TICKS`, and
`crossFairPassable` on crossings 1–2). One that fails steps its density a twelfth toward 12 until one passes; 12
is crossRev 9's own proved course, so every crossing is proved. Everything is fixed at init from the seed, the same
for every player (arcade-room-identity-check runs crossRev 10). Measured on room seeds 0–39
(`bun scripts/cross-std-density.ts`): crossings 1, 3 and 4 always on target, crossing 2 on target 37/40 (else up to
11/12), crossings 5–6 on target 39/40 and 38/40; crossing 7+ hit 15/12 on most seeds, and fall back toward 12 where
the busier course could not be proved (ramp chosen at 15/12 rather than 16/12, which only 8–13 of 40 seeds reached).
Coins never move (the script fails if one does).

## Scoring (the parts total 200)

| Part | Max | How it counts |
|---|---|---|
| Rows and crossings (core) | 150 | units = rows crossed + 2 per full crossing (crossRev 9's units); `stdLine(150, units, 92)` — a straight line, full at 92 |
| Coins | 30 | 1.5 each of the run's 20 coins (`stdLine(30, coins, 20)`) |
| Crossing streak | 10 | 2 for each clean crossing straight after a clean crossing (the 2nd, 3rd, … clean crossing in a row), at most 5 of them; a hit ends the run of them, points already earned stay |
| Close calls | 10 | 1 each (crossRev 9's close-call rule: a forward hop landing within 6 ticks behind a passing vehicle, once a lane a crossing), up to 10 |

No penalties beyond the lives (three, as before). A run with any input scores at least 1; no input scores 0.
Earning a feature never costs core: coins sit on the forward path's lanes, clean crossings are the fastest ones and
close calls are forward hops. `streakPts` holds the standard's streak points on crossRev 10 (state flag `std: 1`,
folded into the checkpoint checksum after crossRev 9's fields).

**Core target.** The Near-perfect level's median core units on crossRev 10, 30 room seeds, `--rev=now
--levels=all --jobs=1`: **91.5 → 92** (elite 90, flawless 100.5).

**Perfect run.** The perfect-play oracle (`scripts/cross-ceiling.ts --rev=10`) takes every coin, a full streak and
17–38 close calls on seeds 0–5 and scores 200 through the server replay; arcade-standard-check replays it on three
seeds. No built state was needed.

## After-medians (crossRev 10, 30 room seeds, score median and p10–p90)

| Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
|---|---|---|---|---|---|---|
| 88 (59–110) | 117 (90–129) | 133 (113–149) | 144 (124–171) | 181 (157–189) | 187 (163–192) | 194 (185–195) |

## Assumptions

- "Half the traffic": every traffic lane's period doubled (half the vehicles passing a point), the lanes themselves
  unchanged; roadworks and the island are not traffic.
- The streak's "full at 5" read as five back-to-back clean crossings after the first (six clean crossings in a row).
- Help (`instructions.ts`) and intro (`introScore.ts`) state the parts; the HUD's ×2–×4 pill and the "STREAK" pop
  still mark the clean run (no multiplier pays on crossRev 10). The crossRev 9 intro demo stays stopped until one is
  recorded on crossRev 10.

## crossRev 11: no coins, the no-stop streak (3 Nov 2026)

Rooms deal **`crossRev 11`** (one above crossRev 10). Joe's brief: take the coins out, keep close calls exactly as
they are, pay a **no-stop streak** for crossings made without stopping at a kerb for more than about half a second,
and rebalance so the weaker levels score less. crossRev 1–10 replay and score exactly as before (cross-rev11-check
replays 44 runs on unstamped and crossRev 2–7, 9 and 10 rounds recorded on unmodified main 63261010,
`scripts/fixtures/cross-rev11-legacy.json.gz`, `bun scripts/cross-rev11-legacy.ts <main checkout>`).

### What changes in play

- **The courses are crossRev 10's exactly** (the same lanes, traffic, densities, roadworks and island from the seed,
  proved the same way), without their coins: nothing is drawn or collected (`rollCourseV11`). The walker moves
  exactly as on crossRev 10 (the check plays crossRev 10 bot logs on both stamps and compares the walker tick for
  tick); `playRevOf` maps 11 to crossRev 10's play (`STD_REVS`).
- **A stop** (`CROSS_V11_STOP_TICKS` = 30 ticks, 0.5 s): the walker stands on the **start kerb or the island** for more
  than 30 ticks in a row. Standing is every tick on one of those two safe rows that is not part of a hop; side-steps
  along the kerb or the island still count as standing there (walking up and down the kerb is waiting). The second's
  kerb pause at a crossing's start, or after a hit, does not count. Waiting in a traffic lane is not a stop (the rule is
  about the kerbs). The sim counts it in `still` (ticks stood in a row) and sets `stopped` once it passes 30.
- **A no-stop crossing** is one reached without a hit and without a stop. **The no-stop streak** is the no-stop
  crossings in a row (`streak`); a crossing that stops or is hit ends it. The clean streak is gone (a hit already
  breaks a no-stop crossing).
- States add `flow: 1` with `still` and `stopped`, folded into the checkpoint checksum last (every crossRev 10
  checksum is unchanged).

### Scoring (the parts total 200)

| Part | Max | How it counts |
|---|---|---|
| Rows and crossings (core) | 150 | units = rows crossed + 2 per full crossing (as crossRev 10); `stdLine(150, units, 76)`, a straight line, full at 76 (four crossings and a few rows) |
| No-stop streak | 40 | 10 for each no-stop crossing straight after a no-stop crossing (the 2nd, 3rd, … in a row), at most 4 of them; points earned stay when the run breaks |
| Close calls | 10 | exactly crossRev 10's: 1 each (a forward hop landing within 6 ticks behind a passing vehicle, once a lane a crossing), up to 10 |
| Hits | −15 each | each life lost costs 15 (the third still ends the run) |

A run with any input scores at least 1; no input scores 0. Earning a feature never costs core: a no-stop crossing is
a crossing (it adds the same rows), and close calls are forward hops.

**Core target.** The brief's targets (weak 30–60, average about 90, good 120–140, great about 160, near-perfect
about 175, elite 185–195, flawless 200) cannot be met by a straight line from 0 on the units alone: on fresh seeds
the weak level crosses 51.5 units, more than half the near-perfect level's 96, so any core full at the Near-perfect
median would give a weak player over 80. Two things separate the levels instead: **hits** (weak players lose all
three lives, near-perfect ones none) and the **no-stop streak** (1, 1, 2, 3, 4, 5, 6 no-stop crossings by level). The
parts were fitted on the bots' per-run counts over a grid (core 130–170, full at 70–120 units, streak 20–60 in steps of
5–20, hit cost 0–25), choosing a 40-point streak (the brief's new feature carries real weight) and the closest fit:
core 150 full at **76 units** (between the Good and Great medians, 68.5 and 81; the Great level fills it), streak 10 ×
4, hit cost 15. The Near-perfect median (96) sits well past the core's full figure, as Meteor's snakeRev 12 does.

**Perfect run.** The perfect-play oracle (`scripts/cross-ceiling.ts --rev=11`) searches each crossing's quickest path
that never stands more than 30 ticks on the kerb or the island (`crossingPath`'s `stop`: the stand count rides in the
search state, crossRev 11 having no coins), and on the last, unfinished crossing ends on the deepest lane still clear
at the deadline (`survive`; a hit costs points here). On room seeds 0–39 every run scores 200 through the server
replay (11–19 crossings, all no-stop, a full streak, 18 or more close calls, no hit); arcade-standard-check replays
seeds 0, 7 and 61 and cross-rev11-check twelve.

### Bots

`scripts/arcade-skill-bands/bots/cross.ts`, read only on states with `flow` (every older revision's runs are
unchanged): no coins to chase; per crossing a player decides whether to keep it moving (`FLOW_TRY`: weak 0.1, average
0.25, good 0.45, great 0.65, near 0.85, elite 0.95, flawless 1). While they do, their plan (as they perceive the
traffic, with their usual read errors) never stands on the kerb or the island longer than 30 ticks less their own
margin (`FLOW_MARGIN`, 14 ticks weak to 2 flawless), a plan reaching the island carries on into the lane above it,
and on the kerb or the island they take a gap they would otherwise take only after a few seconds of waiting
(`FLOW_HOLD`). When no such plan shows they cross as usual and the crossing stops. `bun scripts/cross-rev11-bands.ts`
prints each level's units, no-stop crossings, streak, close calls and lives.

### Before → after (fresh seeds 10000–10039, `--rev=now --levels=all`, score median and p10–p90)

| | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
|---|---|---|---|---|---|---|---|
| crossRev 10 | 89 (70–111) | 115 (95–132) | 133 (114–157) | 151 (124–173) | 180 (148–188) | 188 (152–194) | 192 (174–196) |
| crossRev 11 | 59 (28–87) | 83 (52–121) | 124 (85–154) | 150 (117–175) | 172 (150–190) | 185 (160–191) | 200 (175–200) |

What the levels do on crossRev 11 (medians, the same seeds):

| Level | Units | Core | Crossings | No-stop crossings | Streak | Close calls | Hits |
|---|---|---|---|---|---|---|---|
| Weak | 51.5 | 101 | 3 | 1 | 0 | 1 | 3 |
| Average | 60 | 118 | 3 | 1 | 0 | 2 | 2 |
| Good | 68.5 | 135 | 4 | 2 | 0 | 3 | 2 |
| Great | 81 | 150 | 5 | 3 | 10 | 7 | 1 |
| Near-perfect | 96 | 150 | 6 | 4 | 20 | 10 | 0 |
| Elite | 98.5 | 150 | 6 | 5 | 30 | 10 | 0 |
| Flawless | 103.5 | 150 | 6 | 6 | 40 | 10 | 0 |

Against the targets: weak 59 (30–60), elite 185 (185–195) and flawless 200 hit them; good 124 is inside 120–140;
average 83 (about 90), great 150 (about 160) and near-perfect 172 (about 175) are a little under. Every gap between
levels is at least 13 points. The spread is wider than crossRev 10's because a hit now costs 15.

### Display, sound and the rest

- HUD: no coin pill; "NO-STOP ×n" after the crossings pill (the no-stop crossings in a row the crossing under way
  makes if it carries on: white at ×1, gold from ×2, when it pays), grey "NO-STOP –" once the crossing has stopped or
  been hit. The streak pop reads "NO-STOP ×n". No coins are drawn (the courses hold none).
- Sound: the streak paying plays the existing streak sting (`arc_fair_sting`), as crossRev 9 and 10 did; no new
  slot. No new haptics.
- Help, intro and reveal: the help drops the coins and states the no-stop rule, its half second, 10 each up to 40 and
  the 15 a hit; the intro reads "150 for rows and crossings, a no-stop streak 40, close calls 10; hits cost 15. Up to
  200." (89 characters); the reveal's lines are "47 rows · 3 crossings → 104", "no-stop streak 10 · 4 close calls 4
  +14", "1 hit −15", "Total → 103". Grading stores `noStop`, `streakPts` and `closeCalls` (no coins) for crossRev 11.
- The intro still drops its coin; the intro demo stays stopped until one is recorded on crossRev 11.
- Room identity: nothing new is dealt (scripts/room-identity/cross.ts deals crossRev 11); the streak is scored from the
  walker alone.

### Assumptions

- "Stopping at a kerb": the start kerb and the island (the road's two safe rows); the goal kerb ends the crossing at
  once, and waiting in a traffic lane is not a stop.
- "More than about 0.5 s": more than 30 ticks in a row; 30 is still no-stop.
- Side-steps along the kerb or the island count as standing there, so pacing the kerb is still waiting.
- The kerb pause (a second at a crossing's start and after a hit) is the game's, not the player's, and never counts.
- "Consecutive crossings": paid from the second no-stop crossing in a row (as crossRev 10's clean streak was), so a
  single no-stop crossing between stops pays nothing.
- A hit breaks the no-stop crossing; the clean streak is dropped rather than kept beside it (one streak, simpler).
- The hit cost is the standard's "mistakes cost what each game says"; it is what brings the weak level into 30–60.

## crossRev 12: progress made always counts (Nov 2026, the scoring audit)

`docs/audit-nov-2026/scoring.md` issue 2: blind forward hops reached a core of 35–43 and three hits (−45) took the run to
1. crossRev 12 (`CROSS_REV_KEEP`) is crossRev 11's courses, walker, streak and parts exactly (a crossRev 11 log replays tick
for tick, the same checksum; states add `keep: 1` outside it), with the hits' cost changed:

- the third hit, which ends the run, is not charged: only the hits before it cost 15 each (`stdLivesCharged`);
- the hits together never take more than half the rows-and-crossings points (`stdCappedPenalty`).

| Level | Weak | Average | Good | Great | Near | Elite | Flawless |
|---|---|---|---|---|---|---|---|
| crossRev 11 | 57 (25–105) | 99 (60–143) | 135 (80–156) | 155 (105–183) | 180 (145–200) | 185 (165–200) | 200 (180–200) |
| crossRev 12 | 72 (40–112) | 106 (75–143) | 135 (95–156) | 155 (119–183) | 180 (150–200) | 185 (165–200) | 200 (180–200) |

Lowest run at each level rises (weak 10 → 28); no run scores less. Proofs: scoring-audit-arcade-check, arcade-standard-check
(the oracle's 200 on crossRev 12).

The table's medians (p10–p90) are 30 room seeds, measured with `bun scripts/arcade-skill-bands.ts cross wavefront burst skyline slice --rev=now --seeds=30 --levels=all` on main and on this branch.
