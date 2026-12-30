# Landing Lights on the arcade scoring standard (`landingRev` 3)

**Landing Lights** (`landing`, Attention, new 18 Dec 2026) is built to the signed round-3 mockup in #752
(`docs/mockups/new-games-dec-2026/games/landing.md`). Planes arrive over a night airfield for 75 s; the player draws each
one a path to the runway of its colour and must never let two planes touch. It is born on `landingRev` 1; new rounds are dealt on `landingRev` 3.

## `landingRev` 3 (30 December)

Each flight now has a place in the 120 landing points. Every manifest has exactly the level's goal in landing units. A
landing with low fuel counts twice. There are no extra arrivals after the player could already have filled that part.
The 50 for time survived and 30 for clean flying keep revision 2's rules. Full marks require every plane home, no
prolonged close calls and all 75 seconds without contact.

| Level | Aircraft | Low fuel | Landing units | Planned ceiling | What to watch |
|---|---:|---:|---:|---:|---|
| Easy | 18 | 0 | 18 | 4 | Two runways, steady propeller planes |
| Normal | 21 | 5 | 26 | 6 | Third runway, low tanks and a choice of landing order |
| Hard | 26 | 6 | 32 | 8 | Jets close a gap quickly |
| Expert | 31 | 7 | 38 | 10 | Four runways, helicopters on the H, two sustained rushes |

After an opening clearance on Normal and above, two planes compete for a single approach. The planner tests that the
two direct flights would touch. Its clean proof bends the earlier flight out of the corridor and lands the low tank
first. Other plans are legal. The schedule, chosen before play, never responds to a player's decisions.

- Tap to inspect a direct approach without interrupting the current flight. Tap that plane again to take it. On
  desktop, use arrows to choose, Enter or Space to commit, Esc to dismiss. Drag for a detour or to change course.
- Movement beyond 6 px starts a new path. A short flick can finish on release. Either the pointer or the tip 42 px
  above it can finish the route. A matching runway joins at the arrow, then the threshold. The helicopter lands from
  any direction. Long paths simplify their least significant bend to make room for the next point.
- The red cross predicts contact. An amber warning predicts a close call long enough to cost five. Compare the
  aircraft's positions on the same tick, including a landing tick, up to eight seconds ahead. Only planes already
  flying enter the forecast. The red rings still signal present proximity.
- The score uses the same input log, including presses and releases. A cancelled pointer uses the reserved release
  at (−1, −1). The stage clamps ordinary gestures to the field. Selection and the waypoints enter the checkpoint.
  Selection never gives points. The replay uses the stored revision and full schedule.
- `manifest` plans individual trajectories with the replay's flight steps and tests overlaps. An unplaceable arrival
  makes it reconsider the preceding two approaches. The entire schedule must then pass an independent full flight
  through `landingAdvance`. All flights must land, all 200 points must be earned and Expert must pass both peak tests.
  Only the arrival list and its scoring rule go on the deal. The server reconstructs the player's score from
  the logged commands. The stored weight is two. The signed line reads it from this rule.
- The Running on fumes Practice challenge compares low-fuel landings with the low tanks on the manifest. An
  aircraft still airborne at the end is neither a landing nor a diversion. Earlier stamps retain the original test.

See [measurements and checks](../audit-dec30/perfect/landing.md). The original schedules, point sampler, direct
threshold entry and checkpoint hashes remain available to the following revisions.

## `landingRev` 2 (22 Dec 2026, `docs/gameplay/games/landing.md`)

The same field, planes, levels, controls and parts. What changed (every number is a named constant at the top of
`src/lib/arcade/landing.ts`, for Joe's tuning):

- **Expert has two rushes.** Its deal is kept only if the clean run has two separate peaks of at least 7 planes in the
  air, each unbroken for 2 s, with fewer than 7 for at least 1 s between them (`landingPeaks`). The schedule is fixed by
  the seed; it never answers to the player.
- **Staggered arrivals:** each plane comes in at least 120 px from where the one before it did, on its own random stream.
- **Contacts first:** a plane that reaches its runway on the tick another touches it has not landed.
- **No landing, no score:** a run without a single landing scores 0, whatever was pressed (the standard's "any input is
  at least 1" gives way to the game's own page here).
- **A touch never scores 200:** Survive is at most 49 on a touched run, so a touch on the very last tick gives 199.
- **Recorded:** the most planes in the air, the seconds with 7 or more, the separate peaks and every near miss (which two
  planes, when, how long, how close; one line each time they came inside 84 px), in the round's stored detail (`traffic`).
- **Drawn:** two plain arrows on the way in to each runway. Rivals and the header see the Landings part only while the
  run is on.

`landingRev` 1 rounds keep every rule as it was; attention-play-check grades 180 recorded answers against the old results.

## Which standard

It is a real-time game: what happens depends on when each point of a path is drawn, so the puzzle standard's
"150 + speed + bonus for a finish" has nothing to hold on to (there is no solution to finish, only a run that lasts 75 s
or ends at a touch). It is therefore on the **arcade scoring standard** (`src/lib/arcade/arcadeStandard.ts`), like
Minefield (another real-time game in a puzzle category, Logic): a core on a straight line, feature
parts, 200 in all, no input 0 and any input at least 1 (`landingRev` 2: no landing scores 0). It runs on the arcade play screen (`arcadeRun: true`), with the
sim, replay and checkpoints of every arcade game (CLAUDE.md rule 1).

## The parts (sum 200)

| Part | Max | How it counts |
|---|---|---|
| Landings (core) | 120 | straight line: floor(120 × points ÷ the level's goal), full at the goal. A plane landed counts 1, a low-fuel plane landed counts 2. |
| Survive | 50 | floor(50 × ticks flown without a touch ÷ 4500): all 75 s = 50. |
| Clean | 30 | 30 less 5 for each close call that lasts over 1 s, less 5 for each low-fuel plane that diverts, never below 0. |

The design page's examples: the win drawn (26 landed at Normal, two close calls) is 120 + 50 + 20 = 190; the loss (a
touch at 48 s, 15 landed, one close call) is 69 + 32 + 25 = 126. landing-check scores both on the sim's own formula.

- **Clean is paid on an early touch as well** (as the design page's formula reads): a run that ends at 10 s with no close
  call keeps its 30. Survive and Landings carry the cost of the touch. Flagged for Joe.
- Goals: Easy 18, Normal 26, Hard 32, Expert 38 (the design page's levels).

## Rules of revisions 1 and 2 (the sim, `src/lib/arcade/landing.ts`)

- A fixed 360 × 640 world, 60 ticks a second, 4500 ticks a run, positions and speeds in 1/256 px integers, no floats,
  no clock and no `Math.random` in the sim (landing-check scans for them).
- **Input** is one drag at a time (k 7: the finger in world px and 1 while held, 0 on release), logged on the tick it
  applied. A press within 30 px of a plane (a 60 px grab area) grabs it and starts its path again. While held, the
  line's end leads the finger by **42 px straight up**, easing in over the first 24 px of the drag; a point joins the
  path once it is over 6 px from the last (64 points at most). On release a path that ends on the runway of the plane's
  colour (a helicopter: the helipad) is cleared: the plane follows it and lands on the threshold.
- **Touch:** planes closer than 36 px (twice the 18 px body radius) touch and the run ends. **Close call:** closer than
  84 px; one that lasts over 1 s counts once.
- **Low fuel** (Normal and up, one arrival in four): an amber ring drains over 25 s from its arrival; landed it counts 2,
  run dry it diverts (leaves, no landing and no touch) and costs 5 from Clean.
- **Levels:** Easy 2 runways, up to 4 planes in the air, no low fuel; Normal 3 runways, up to 6; Hard 3 runways, up to 8,
  jets (52 px/s, against the propeller planes' 32) one arrival in four; Expert 4 runways, up to 10, jets and helicopters
  (26 px/s, landing on the helipad from any side) one arrival in six.
- **Bounds rule:** the planes' drawn reach is within 2 px of the 18 px body (`landingArtReach`, checked for every kind).

## Earlier deals (`src/lib/arcade/landingDeal.ts`, server only)

The arrival schedule (tick, entry, heading, colour, kind, low fuel) is built once on the server from the room seed
(salted by type, at the round's level) and stored on the round; every player flies the same planes. Each arrival is added
when the planner can keep a clean flight while it lands or until time runs out. Reaching the clock limit can leave
planes airborne. Arrivals are spaced
through the 75 s by the level's gap (shorter as the round goes on), an arrival the planner cannot place is dropped, and the
whole round is then flown again from the start on the planner's log: the deal is kept only if that run is clean and
reaches the goal (score 200), otherwise the next of up to 40 attempts on the same seed is tried. The planner draws like a player: press on the plane, move the finger 42 px
below each point it wants, one point a tick, let go on the runway. So **every dealt deal reaches 200**, and the proof is
re-derived from the stored seed and level alone. The planner uses floats (`Math.hypot`, the seeded RNG's floats); it runs
only on the server, once, and its result is stored, so no float ever reaches the replayed sim.

The schedule is in the phone's half of the round (the phone draws the edge tabs 2 s ahead, as the design page shows); it
holds no answer, because there is no answer, only the drawn paths.

## The proof

- landing-200-check: for 30 room seeds at each level (200 with `CHECKS_FULL=1`), through `generatePuzzle` →
  `splitPuzzle` → `gradeAnswer`: the deal's stamp and level, the phone's half holds the schedule, the same seed deals the
  same round, the planner's run scores 200 through the server (pts at the goal, no close call, no touch), an idle run 0
  (a claimed 200 is not believed), a run stopped half way 1 to 199, an out-of-range event 0.
- arcade-standard-check (the `landing` entry, `scripts/arcade-standard/landing.ts`): 200 on 40 deals (4 levels × room
  seeds 0–9) through the replay, a played run at least 1, idle 0, core only, the level stamps, Clean's costs, the help
  text and `LIVE_BANDS`.
- attention-play-check (`landing`): the rules above, two peaks counted from the planes themselves, 200 on every deal.
- arcade-self-replay-check (`landing/v1`, `landing/v2`): phone-recorded runs replay on the server with the same checkpoints.
