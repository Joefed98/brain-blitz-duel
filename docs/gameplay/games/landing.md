# Landing Lights

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `landing` | Puzzles · Attention | `landingRev=1` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Attention**  
**Agreed** · 22 December 2026 · delegated review adopted

## 30 December implementation

New rounds use `landingRev` 3. The table above records the historical branch. The live schedule puts 18, 21, 26 or 31 aircraft into the air for the four weighted goals below. Every flight can land. The first paired approach on Normal and above has a clean solution with the low-fuel plane first. Tap to inspect a direct route, tap again to take it, or drag a detour. A red cross warns of predicted contact. Arrows and Enter give desktop players the same direct route. [Rules](../../arcade-standard/landing.md) · [Measurements](../../audit-dec30/perfect/landing.md)

## Objective

**Agreed** · Land aircraft safely by choosing landing order, separation and when to send one aircraft the long way round.

## Keep

**Agreed** · Keep matching colours, directional approaches, low-fuel warnings, faster jets and the helicopter pad. Colour alone matches a plane to its runway: no shapes or marks. Helicopters are white and land on the white pad with an H. Low-fuel arrivals must land within 25 seconds or divert. They count twice towards the stated goal.

## Cut

**Agreed** · Leave out power-ups and extra near-miss rewards. Do not raise the ceiling alone. Expert already has a planning ceiling of ten, which does not guarantee seven simultaneously airborne.

## Change

**Agreed** · On a clean Expert reference run require 2 separate peaks of at least 7 airborne aircraft. The count must drop below 7 between peaks. **Trial** Hold each peak for at least 2 continuous seconds. Stagger approaches for sequential rerouting. Never adapt arrivals to the player.

## Add

**Trial** · Show entry warnings, a clear approach arrow and red proximity rings. Let a low-fuel aircraft land while a slower one circles. Show rivals landing units only. Record actual peak, time at seven or more and near misses by episode.

## Controls

**Trial** · 75 seconds of traffic. Select a plane and draw a route to its matching runway. Redraw at any time. Offset the pointer so the route stays visible.

## Levels

| Status | Difficulty | What changes |
|---|---|---|
| **Trial** | Easy | Two runways, up to four in the plan, no fuel pressure, goal 18 |
| **Trial** | Normal | Three runways, six in the plan, fuel warnings, goal 26 |
| **Trial** | Hard | Three runways, eight in the plan, jets and crossing approaches, goal 32 |
| **Trial** | Expert | Four runways plus helipad, ten in the plan, two tested traffic peaks, goal 38 |

## Scoring

**Trial** · Keep the continuous survival model. Up to 120 proportional to landing units, 50 for surviving the full period and 30 less 5 per distinct close call or diversion. No score for an untouched run. A collision ends the run. Require a full clean 75 seconds for 200.

## At time or failure

**Trial** · Bank completed landings and elapsed safe time. An airborne plane earns nothing. Resolve contacts before a simultaneous landing. Cap a collision result at 199, including contact on the final tick. A round without a single landing scores zero.

## Open details

**Trial** · Compare the planner and human runs with identical arrivals. Check feasible peak density on phones without a compulsory collision. The previous five-aircraft observation remains unverified. The [current generator](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/arcade/landingDeal.ts) checks the planner’s active count before adding arrivals.

**Agreed** · Record actual peaks and durations. The generator ceiling alone cannot establish how many are airborne.

**Agreed** · [Traffic generator](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/arcade/landingDeal.ts) · reviewed source.

## Mode fit

**Trial** · **Ranked** · Candidate  /  **Best fit** · Score Attack  /  Parallel air traffic control.
