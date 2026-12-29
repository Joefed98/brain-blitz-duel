# Roofbound

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `flip` | Arcade · Action | `flipRev=15` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Arcade · Action**  
**Agreed** · 21 December 2026 · gameplay decision

## Objective

**Agreed** · Captain Joulz runs continuously through a four-sided cave. Read several gates ahead and choose where to land so the surface sets up the next crossing. The key skill is choosing a route while moving. Moon Climb focuses on vertical jump precision.

## Keep

**Agreed** · Automatic forward running on the floor, ceiling and both walls. Keep spikes, crash recovery and the clean streak as feedback.

## Cut

**Agreed** · Perfect landing points, double-flip points, streak points, separate clean-time scoring and universal Overcharge. No extra buttons, manual charging or collectibles.

## Change

**Agreed** · Cross above spikes while airborne. Extended lava sections require a safe alternative surface.

## Add

**Agreed** · Four materials with distinct appearances and automatic effects. Offer a choice between a safer passage and a harder, higher-scoring route at selected gates.

| Status | Surface | Effect |
|---|---|---|
| **Agreed** | Ordinary stone | The next crossing takes the usual time. |
| **Trial** | Crystal | The next crossing is twice as fast in the proposed tuning. |
| **Agreed** | Rough rock | The next crossing is slower, keeping the runner airborne longer. Forward running continues. |
| **Agreed** | Crumbling rock | The surface breaks shortly after landing. Move again before it gives way. |

**Agreed** · For example, the ceiling gives a safe way past a row of spikes. Crystal on the right wall sets up a rapid crossing through the tighter passage immediately afterwards. Later, launching from rough rock can keep the runner above a long bed of spikes until it is safe to land. Using a material earns no points by itself.

## Controls

**Agreed** · Tap to flip to the opposite face. Swipe left or right to move to the adjacent face in that direction. No buttons or instructions are drawn; the intro demo teaches the controls. On desktop use Space, Up or W to flip and the left and right arrows for adjacent faces.

## Levels

| Status | Level | Challenge |
|---|---|---|
| **Agreed** | Easy | Wider openings, more time between decisions and introductory crystal routes. |
| **Agreed** | Normal | All four materials, alternative passages and linked hazards. |
| **Agreed** | Hard | Tighter timing and more demanding surface combinations. |
| **Agreed** | Expert | Complex sequences requiring several decisions ahead, with little spare recovery time. |

**Agreed** · Keep each material’s underlying movement physics consistent across difficulties. Harder courses must still allow recovery.

## Scoring

**Changed, 26 Dec 2026 (flipRev 17, the paired gates; for Joe's play test)** · Each of the twelve gold landings is tied to the gate behind it. Left alone, that gate is one long open wall. Touch the gold and it turns: that wall shuts, another opens in each row and the last row is a second gold landing. A crash at the first gate turns it back. Clean gates pay 3 each (120) and gold landings 4 each (80, twenty of twenty-four paying). The figures below are flipRev 16's.

**Trial** · 60 seconds, 40 gates. Twelve gates offer alternative passages. Score the gate once and add the difficult-route points only for a successful difficult passage.

| Status | Achievement | Award | Maximum |
|---|---|---|---|
| **Trial** | Clear a gate without contact | 4 per gate | 160 |
| **Trial** | Clear the difficult passage at a choice gate | 4 extra, capped at ten | 40 |
| **Trial** | Total | All 40 clean and at least 10 of the 12 difficult passages | 200 |

**Trial** · Players can take two safe alternatives and still earn 200. A clean difficult passage earns 8 while the bonus is available. The ten-passage cap means extra difficult routes cannot erase a missed gate. A crash at one gate limits the run to at most 196. These values replace both earlier scoring proposals, including separate points for surface use and longest streak.

## At time or failure

**Agreed** · **Crash** — Lose the points available for that gate and break the streak. Recover automatically on a safe surface with the clock running. No lives, elimination or additional time penalty. The next gate must remain possible after every crash. The run continues to the next gate under the shared end-of-round rules.

## Open details

**Trial** · **Open for testing** — Validate the 60-second course, gate spacing, scoring, crystal speed, rough-rock airtime and crumble delay. Prove that all 40 gates and ten difficult passages can be cleared together on every deal. Check that the player can read the upcoming choice and reach the next gate after a crash. Define the exact collision and scoring order for a crossing still in progress at the buzzer. These tests and timings remain outstanding.

## Mode fit

**Trial** · **Ranked** · Strong candidate  /  **Best fit** · Score Attack  /  Parallel courses with rival milestones.

**Trial** · **Competition** — Use identical seeded parallel courses. No physical opponent ghosts initially because they could reveal routes. The existing events feed shows overtakes, clean streaks and difficult passage achievements. Excellent fit for Rooms, Score Attack and Weekend Cup. Strong fit for Knockout. Strong Ranked candidate, with final selection deferred to the roster review.
