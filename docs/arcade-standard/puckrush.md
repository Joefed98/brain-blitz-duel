# Puck Rush on the arcade scoring standard

**Puck Rush** (`puckrush`, `puckRev` 2; 1 replays; Dec 2026; Sports) is air hockey against a keeper bot, built to Joe's signed
round-3 mockup (#752: `docs/mockups/new-games-dec-2026/puckrush.html`, `games/puckrush.md`, the Blender scene in
`src/3d/puckrush.py`). Born on the standard. Sim `src/lib/arcade/puckrush.ts`, camera
`src/lib/arcade/puckrushView.ts`, 2D art (the fallback and the overlay) `puckrush.renderer.ts`, 3D view
`src/lib/three/games/puckrush3d.ts` (models `scripts/three-art/puckrush.py`), stage `src/puzzles/puckrush.tsx`, replay
`replayPuckRushRun(seed, raw, rev, level)`, checks `scripts/puckrush-check.ts` and `scripts/puckrush-v2-check.ts`, oracle `scripts/puckrush-oracle.ts`.

## puckRev 2: the agreed gameplay decisions (22 Dec 2026)

**Rooms deal puckRev 2** at every level (`PUCKRUSH_REV_DEALT`; `docs/gameplay/games/puckrush.md`). The table, the shot, the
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
