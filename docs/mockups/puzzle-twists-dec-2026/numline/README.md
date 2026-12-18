# Ballpark · Reference pins

**Verdict: OK.** Pins turn a pure guess into a plan: which line deserves them, and where on it. Spending them on an easy line is legal and accurate, and leaves the hard line blind. It replaces bullseye farming, which only paid for re-aiming at the same skill.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`ballparkRev 1`, `numlineRev 2`, `depthRev 3`):
- The tall glass ruler, three lines of five numbers, the gold line and its round handle, then Place.
- When a line's fifth number is placed, the marks drop onto their true spots with each gap bar and "% off".
- Bullseyes: 2.5 each within 1.5 % of the line (3 on Hard and Expert), up to 30.

**The upgrade** keeps all of that: the ruler, handle, Place, the drop and the gap bars.
- **New:** a brass pin holder at the board's top right ("Pins · 3 left").
- **Changed:** with bullseyes cut, the gap label always gives the distance ("1.4 % off"), never "bullseye".
- **New:** a dropped pin is a dashed brass bar across the glass with its exact value on a brass plate inside the ruler, clear of the number labels on the left and the gap bars on the right.

## The rule

- Each round has **three pins** (Normal), for all three lines together.
- Before or between Places, tap Pins, then the ruler: the pin lands there and shows the exact value at that height (on 0 to 1,000, a pin dropped near 410 reads "408").
- A pin stays on its line until the line is done. Pins don't come back.
- Every other rule is today's.

**Cut:** bullseyes (up to 30: 2.5 each on Normal). Players re-aimed for the extra 1.5 % on every number; it changed no decision.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app (the round’s intro: the capture tool’s play screen did not open) | [375x667](375x667/0-today-intro.png) | [390x844](390x844/0-today-intro.png) |
| 1 | The twist: three brass pins for the whole round. Drop one on a line before you estimate and it shows its exact value there. Which line, and where, is yours to choose. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: all three pins kept for the 0 to 1,000 line. Dropped near 410 and 890, they read their exact heights, so √17 and √79 go straight beside them. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: two pins on the first line, at a half and three quarters. Legal and accurate, but the fractions line was easy from its ends, and the roots line will have one pin. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: the roots line done with two pins, every number within 3 %. The marks drop onto their true spots as today, and the board’s edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the average line. The last pin went near 1,000 ÷ 13 + 600, √79 went in at 800 with nothing to check it against, and the clock ran out before √17. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the roots line with each mark on its true spot and the two pins shown where they were dropped. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**How the example was made:**
- Drawn on today's live intro example (0 to 1, 0 to 100, 0 to 1,000), played with real drags and Places (`source/live/games/numline.ts`).
- The roots line's numbers are the example's own: 6³ = 216, 1,000 ÷ 13 + 600 ≈ 677, 5³ = 125, 100√79 ≈ 889, 100√17 ≈ 412. The win's placements are aimed 1.6 % to 1.9 % from the truth and land between 1.6 % and 3 % (a drag lands to the nearest pixel), inside today's 3 % band. Where a drag fell inside 1.5 %, the frame shows the upgrade's "% off" label, worked out from today's own marks, in place of today's "bullseye".
- Nothing here needs proving: a pin's value is worked out from the line's own ends.

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | Four pins; the marks are labelled as today. Pins teach the idea and rarely run short. |
| Normal | Three pins for three lines (as pictured): the player picks the line that needs them. |
| Hard | Two pins, and a pin reads only to the line's nearest 5 % ("about 400"), so the player still splits the gap. |
| Expert | Two pins on the 0 to 10,000 lines, and **each pin costs 3 s of the clock**: a pin is a trade against speed. |

## Scoring (new stamp `ballparkRev 2`, puzzle standard)

- **Today:** finish 150 × accuracy + speed up to 20 (full by 60 s) × accuracy + bullseyes up to 30, less the wild-number cost.
- **Proposed:** finish 150 × accuracy + speed up to 30 (full by 60 s) × accuracy + **on target 20**: 20 × (numbers within the full band) ÷ 15. The full band is today's `ballparkRev 1` one: 3 %, 4 % on Easy. The wild-number cost stays.
- **Unfinished:** 8 per number × its accuracy + up to 10 early (at most 130), as today without the bullseyes.
- **Older stamps:** `ballparkRev 1` and earlier replay as today, bullseyes included.

## Solver and proof

No solver: every number has one true value. The grader is today's (`gradeNumlineItems`, `ballparkError`, `ballparkBands`, the `numline` entry in `standard/number.server.ts`) with the bullseye part swapped for the on-target count.

- **Pins:** a pin is a move in the answer (line and share). The phone shows its value from the line's public ends; the server checks no more pins than the supply, and they change no grade.
- **The 200 proof:** each number placed on its true share reaches 150 + 30 + 20 through the server replay, on every dealt deal.

## Multiplayer

- **Seed and moves only:** the seed deals the lines and the pin supply; the answer is today's placements plus the pin moves.
- **Rival progress at a glance:** numbers placed (n of 15) and pins left.
- **The first 20 seconds:** the first line's fractions go in as today; the choice to keep pins is made at once.

## Decisions for Joe

1. **Pin supply.** Three for the whole round (pictured) or one per line? **Recommend three for the round**: one per line removes the choice.
2. **What a pin shows.** The exact value (pictured) or the nearest round number? **Recommend exact on Easy and Normal**, rounded on Hard (as in Levels).
3. **Bonus.** On target within the full band (3 %) or a sliding accuracy bonus? **Recommend the full-band count**: it is one number the reveal can show ("15 within 3 %").
