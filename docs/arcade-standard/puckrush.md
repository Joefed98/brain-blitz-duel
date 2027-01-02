# Puck Rush on the arcade scoring standard

**Puck Rush** (`puckrush`, `puckRev` 4; 1 to 3 replay; Dec 2026; Sports) is air hockey against a keeper bot, built to Joe's signed
round-3 mockup (#752: `docs/mockups/new-games-dec-2026/puckrush.html`, `games/puckrush.md`, the Blender scene in
`src/3d/puckrush.py`). Born on the standard. Sim `src/lib/arcade/puckrush.ts`, camera
`src/lib/arcade/puckrushView.ts`, 2D art (the fallback and the overlay) `puckrush.renderer.ts`, 3D view
`src/lib/three/games/puckrush3d.ts` (models `scripts/three-art/puckrush.py`), stage `src/puzzles/puckrush.tsx`, replay
`replayPuckRushRun(seed, raw, rev, level)`, checks `scripts/puckrush-check.ts`, `scripts/puckrush-v2-check.ts`, `scripts/puckrush-v3-check.ts`, `scripts/three-puckrush-check.ts`
and `scripts/three-puckrush-stick-check.ts`, oracle `scripts/puckrush-oracle.ts`.

## puckRev 4: the signed size, and a table that builds (2 Jan 2027)

**Rooms deal puckRev 4** at every level. Joe: the pieces were built at about half the size he signed, and nobody scored between
hopeless and perfect (a beginner 1, a good player 79, a master 200 on Normal). Both are one stamp. puckRev 1 to 3 replay, score and
look exactly as before (arcade-difficulty-check, sports-six-legacy-check, sports-controls-legacy-check); checks written for
puckRev 3 pin `arcadePreDifficulty`. The sim's figures are `PR4_BODY`, `PR4_LEVELS` and `PR4_TILT`.

**The sizes** (radius in table units; across on screen in px at 375x667 and 390x844, at the same place on the table):

| | puckRev 3 | px | signed px | puckRev 4 | px |
|---|---|---|---|---|---|
| Stick | 0.15 | 66, 72 | 163, 181 | 0.34 | 164, 182 |
| Puck (halfway) | 0.085 | 29, 31 | 53, 61 | 0.148 | 55, 61 |
| Keeper | 0.14 to 0.155 | 36, 38 | 61, 67 | 0.228 | 60, 67 |
| Pillar | 0.07 | 20, 21 | 30, 34 | 0.1 | 31, 34 |
| Lamps | 8, 10 or 12 | 21, 26 | 23, 28 | always 10 | 23, 26 |

- **The camera** (`puckrushView.ts`, "near") is the same eye zoomed in until the hood, the halfway line and the far rail are as
  large and as high as in the signed pictures. The touch mapping reads the same camera. The thumb is still 0.2 behind the
  stick's middle and the stick's front edge 0.34 ahead of it, so the puck it strikes is always clear of the thumb.
- **Your half** is narrower for a wide stick (its middle stays within 0.66 of the middle and between -1.46 and -0.425), and serves
  drop between -0.64 and -0.46, so there is room to swing.
- **Your end slopes.** A slow puck below -0.95 or out past 0.56 drifts back to the middle of your half and settles there: a
  wide stick cannot dig a puck out of a corner, and the corners are off the screen.

**The play.** The goal and its mouth are as before (and as signed), so a keeper this wide would fill it standing still.
It now **glides to one side of its goal, waits there a moment, and glides across to the other** until the puck is struck: shoot for
the side it has left. It still reacts `delay` ticks after the hit, and a hard strike gets there first.

**It has to be looked at.** The ranked review's players who never look ("straight up the table, hard, every time", and "at the middle of
the goal") came within 16 points of a good player on puckRev 3 and beat one on Hard. Two things stop them. Pucks drop 0.4 to 0.5 to
one side (`PR4_SPOT_IN`), where straight up the table meets the end wall; and the keeper never goes further out than its own width
(0.36 to 0.38, it was 0.4 to 0.52), so the middle of the goal is never open. The better of the two
now scores 67 / 69 / 74 / 69 from Easy to Expert (medians of 40 deals), where the review's good player scores 166 / 152 / 133 / 95;
`arcade-difficulty-check puckrush` holds them at or under 100 on Normal. Aiming at the corner the keeper is further from is the game's skill,
not a way round it: with a master's hands it scores 147 on Normal, under the good player, who also looks for the open line.

**It builds.** A run is ten goals in quarters (after 3, 5 and 8 goals): each quarter's keeper glides, dashes and reacts
quicker, and the obstacles come out (`PR4_LEVELS`; `quarters` in gameLevels.ts). Which quarter a serve is played in is fixed when it
drops. The deal re-rolls each of the first ten serves until one plain strike scores on it in its own quarter with 1.3 to 3.3 degrees
and three ticks to spare either way, so every deal reaches 200. The proof is home inside
24 s too, which is where Speed is full: the last three serves would be drawn again in a deal where it was not (`PR4_PROOF_END`; none in 4,600).

**The score only ever rises.** Joe: it went down during play, which reads as a mistake (accuracy was a share of the shots, so every miss
took some back). Each part now only adds, and the figure on screen is the server's own at every tick (`arcade-standard-check puckrush`
plays runs with misses at each level and asks). puckRev 3 and older keep their own scores and their own display.

| Part | Max | How |
|---|---|---|
| Goals | 140 | 14 for each of ten goals; a saved shot earns 3, for the first ten shots on target |
| First shots | 20 | 2 more for each goal scored with the first shot after the puck drops |
| Speed | 40 | the tenth goal inside 24 s, a straight line to none at 50 s |

Speed is where a master's last points are: a good player makes the ten goals, but not at that pace, so 200 is a master's.

## puckRev 3: the stick (23 Dec 2026)

Dealt until 2 Jan 2027 at every level (`PUCKRUSH_REV_STICK`; `docs/gameplay/games/puckrush.md`): Joe's rule that the control
is the action the hand would naturally make. Every figure is in `PR3_TRIAL`. Parts, quotas, courses, the keeper's speed, reach
and delay, the ring and the end are puckRev 2's. puckRev 1 and 2 replay and score exactly as before
(sports-six-legacy-check, sports-controls-legacy-check). What changed:

- **The input** (k2): `a`, `b` where the thumb asks for the stick (sim units), `c` whether it is touching; at most one a tick
  and only when it changes. The stick goes there on that very tick, at most 0.115 table units of it, and never leaves its own
  half. The phone never sends a shot. A round's log can hold a move on all 3,600 ticks (107 kB; the engine's limit is 6,000).
- **The strike**: the stick (radius 0.15) sweeps to its new place; where it first meets the puck, the puck takes 21/16 of the
  stick's speed along the line between their centres (a heavy stick, `bounce` 5/16), at most 0.15 a tick. A still stick takes
  two thirds of the pace off a puck. A squeezed puck slides out along the rail; the two never overlap.
- **A shot** is a struck puck that crosses halfway going up. Nudges and stops are not shots. The keeper reads the puck
  `delay` ticks late, as before, so a hit reaches it after its delay and tapping the puck again resets nothing.
- **The puck** slows by 1/256 a tick in every direction (puckRev 2 braked a returning puck by 1/32). A shot that dies past
  halfway is put back on a spot after 240 ticks.
- **The goal is 0.8 wide at every level** (0.72 / 0.60 / 0.56 / 0.54 before) and the serve spots are within ±0.45 of the
  middle (±0.6). Without curl the keeper's reach covered almost the whole of the old mouths, and some serves had no scoring
  strike at all.
- **The deal**: each of the first `target` serves is re-rolled until one plain strike scores on it (stick at 0.11 a tick,
  within 48° of straight up, 45, 57 or 66 ticks after the serve lands), still scores a degree either side and three ticks
  early or late, and is a strike a real stick can make. Full Speed is still 3 s a goal.
- **What you see**: the whole of your half (`puckrushView.ts`, camera "stick"), the stick where the sim has it, the serve
  dropping onto its spot. A plain dashed ring marks where the thumb goes until the first hit. The art is unchanged.

## puckRev 2: the agreed gameplay decisions (22 Dec 2026)

`docs/gameplay/games/puckrush.md`; dealt until 23 Dec 2026, now under the pin `puckrushPreStick`. The table, the shot, the
spin and the keeper are puckRev 1's. puckRev 1 rounds replay and score exactly as before (sports-six-legacy-check: 29 runs
recorded on main before the change; puckrush-check under the pin `puckrushPreAgreed`). What changed:

| Part         |     Max | How it pays                                                                                 |
| ------------ | ------: | ------------------------------------------------------------------------------------------- |
| Goals (core) |     150 | `stdLine(150, goals, target)`                                                               |
| Accuracy     |      30 | goals ÷ shots, times goals ÷ target                                                         |
| Speed        |      20 | a win only: full within 3 s a goal (`PR2_PAR_PER_GOAL`), none at the buzzer                 |
| **Total**    | **200** |                                                                                             |

- **No points for beating the read.** The keeper reacts after the release, as before.
- **Obstacles are taught apart** (Trial, all in `PR2_TRIAL`): each serve carries its own. Easy none. Normal two open
  serves, four with the pillar, four with the sliding bar, never both. Hard the pillar and the bar together, Expert two
  pillars and the bar. Quotas 8 / 10 / 10 / 12.
- **The ring**: `openTick` is the tick the puck became playable. A rebound coming back down your half is ringed at the
  puck's own radius from that tick, white for its first 8 ticks, with the word "Shoot".
- **The end**: the quota or 60 s. A shot on its way at the buzzer is played out once inside the last tick and counts;
  nothing new is taken.
- **The deal**: each of the first `target` serves is re-rolled until a shot scores on it from 45 ticks after it is ready
  (0.75 s to look and aim). No fixed shot scores from more than 80 % of the serves at any level (puckrush-v2-check).

## Rules (puckRev 1)

- A 60 s run (63 s round clock), or until the level's goal target is reached (a win). The table is 2 × 3.6 table units
  (`PR_U` = 16 384 sim units to one), seen low from behind your end.
- **A serve** slides the puck to a spot in your half (x within ±0.6, y −1.0 … −0.6) and the keeper home. **One input a
  shot** (k1): `a`, `b` the puck's speed across and up the table, `c` the spin step −3 … 3 (a flick right is positive
  and bends the shot left). A shot is taken only while the puck waits or comes back down your half; its speed is held to
  `PR_VMIN` … `PR_VMAX` and up the table; a curled shot leaves at three quarters of the speed and is pushed sideways by
  the level's spin every tick until it first touches anything.
- **The keeper reads the puck, never your finger**: each tick it takes the puck's straight line to its track
  (`PR_KY`, its body reaching the goal line), acts on the read from `delay` ticks before, moves at most its speed a tick
  and only `reach` either side of home. Rails keep 15/16 of the speed; the back rail outside the mouth ends the shot
  (wide); a save sends it back down; a puck that stops in your half waits to be shot again.
- **Read beaten**: a goal off a side rail or a curl that goes in on the far side from a keeper drawn at least a
  quarter of its reach the other way (and not saved on the way).
- **The deal** (`prDeal`, from the room seed and the level): the keeper's speed ±10 %, its delay ±1 tick, the bar's
  period (Expert), and 48 serve spots. Each of the first `target` serves is re-rolled until the oracle finds a shot that
  beats the read within `PR_PROOF_MAX_TICKS` (69) ticks from a serve 15 ticks old, so every deal at every level can
  reach 200. Each serve starts from the same keeper and bar, so the proofs compose.
- **Controls**: pull back below the puck and let go (the shot goes the other way, a longer pull is harder, mapped onto
  the table through the camera); flick sideways as you let go for spin (0.45 / 0.9 / 1.5 px/ms for steps 1 / 2 / 3).
  Computer: ← → aim, ↑ ↓ spin, hold Space to charge and let go.

## Levels of puckRev 1 (gameLevels.ts mirrors PR_LEVELS with puckRev 2's quotas and obstacles; puckrush-check proves they agree)

| Level | Goal width | Keeper radius | Reach | Keeper speed | Delay | Spin push | Target | Pieces |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Easy | 0.72 | 0.14 | 0.08 | 0.020 | 24 | 40 | 8 | |
| Normal | 0.60 | 0.145 | 0.15 | 0.025 | 20 | 36 | 10 | |
| Hard | 0.56 | 0.15 | 0.19 | 0.028 | 18 | 36 | 10 | a pillar at (0, 0.72) |
| Expert | 0.54 | 0.155 | 0.22 | 0.030 | 16 | 40 | 12 | two pillars, the sliding bar |

The goal mouths are wider than the mockup's (0.56 / 0.48 / 0.42 / 0.38): at the mockup's widths the keeper covers the
whole mouth from home and no serve can be proved. The keeper's track sits at 1.58 (the mockup's 1.5) so nothing passes
behind it.

## Parts of puckRev 1 (200 in all)

| Part | Max | How it pays |
| --- | ---: | --- |
| Goals (core) | 120 | `stdLine(120, goals, target)` |
| Read beaten | 40 | 5 a goal that beats the read, up to 8 |
| Speed | 25 | a win only: `stdSpeed(25, endTick, target × 150, 3600)`, 0 at the buzzer |
| Accuracy | 15 | `stdLine(15, goals, shots)` |

No input scores 0; any played run at least 1. The oracle (every proved shot, 15 ticks after each serve) scores exactly
200 through the server replay at every level (puckrush-check: 80 seeds a level, 400 at full depth).

## The stop rule

No fixed shot from a grid of 31 angles × 2 speeds × 7 spins scores from more than 80 % of the dealt serves, and none
beats the read on more than 80 %, at any level (puckrush-check), so no bank or curl always scores.
