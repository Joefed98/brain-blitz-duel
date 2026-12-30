# Outpost

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `outpost` | Arcade · Strategy | `outpostRev=1` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Arcade · Strategy**  
**Agreed** · 21 December 2026 · gameplay decision

## Objective

**Agreed** · Defend the crystal core for up to 120 seconds. Read the next waves, place complementary towers and decide when to invite an overlapping attack. The revised design builds on [the Outpost draft](https://github.com/Joefed98/brain-blitz-duel/pull/782). The new maps, balancing and scoring still need implementation and testing.

## Keep

**Agreed** · Start with four hearts. Every enemy that reaches the core costs one heart. Losing the fourth ends that player’s run. Otherwise play until the last enemy is resolved or the clock expires. Keep the wave preview, multiple entrances and branching paths.

**Agreed** · **Competition** — Give everyone the same map, sockets, starting resources, enemy composition, entrances, paths and base schedule. Sending early changes only the player’s own wave timing. A failed defence leaves rivals free to continue.

## Cut

**Agreed** · Remove score for spending coins or finishing near a prescribed coin balance. Keep coins as the only resource. No extra currencies or collectible boosts.

**Agreed** · Remove the requirement to call every wave after the first early for a perfect score. The player chooses which four risks to take.

## Change

**Agreed** · **Stage 1** — Build The Crossing with all six upgrade paths and scored early waves. Vary sockets and enemy mixes. Show that adapting upgrades and special timing beats repeating one layout.

**Agreed** · **Stage 2** — Expand to Spiral Canyon, Twin Peaks and The Labyrinth after that comparison. Test every map at every level.

**Agreed** · **Tower specialisation** — Strengthen each branch so the forecast can change the best purchase. The [revision 1 development report](https://github.com/Joefed98/brain-blitz-duel/blob/8b4fba8aa63985c8c986169c7b3a31e3671ec3ab/docs/arcade-standard/outpost.md) found similar win rates with and without upgrades, little advantage to timing specials and a few layouts that handled most deals. These were preliminary bot results. Test the revised rules against the same strategies.

| Status | Tower and special | First permanent path | Second permanent path |
|---|---|---|---|
| **Agreed** | Bolt fires rapidly at range. Chain strikes several targets. | Arc jumps between clustered enemies. | Lance pierces armour. |
| **Agreed** | Frost slows enemies. Freeze holds them still. | Glacier freezes larger groups for longer. | Shatter makes frozen enemies take double damage. |
| **Agreed** | Mortar deals area damage. Barrage targets a pack. | Cluster produces several smaller explosions. | Skyburst gives the Mortar explosive anti-air capability. |

**Agreed** · **Send early** — Keep the option to bring forward the next wave for extra coins. Score an early call only if the previous attack is still advancing, the overlap is meaningful and the called wave is successfully defended. Give ten points per qualifying defence, up to four. No points merely for pressing the button. **Trial** The current build gives 20 coins per early call. Recheck that value against the new balance.

## Add

**Agreed** · **Coordinated defences** — Frost can hold a column in Mortar range. Shatter and Lance can break a frozen armoured group. Glacier and Cluster can hold a formation under several explosions. Let these combinations emerge from the tower abilities without another bonus or control.

**Agreed** · **Example** — An armoured column approaches a bend. Frost is nearly charged and Barrage is ready. Call the next wave early, wait for both groups to converge, then freeze and bombard them together. Waiting to send the next wave protects the core but loses this opportunity for overlap points.

| Status | Map | Decision |
|---|---|---|
| **Agreed** | The Crossing | Cover two converging roads at the junction or weaken enemies on each approach. |
| **Agreed** | Spiral Canyon | Use central towers to cover several passes of the same route. |
| **Agreed** | Twin Peaks | Divide investment between separate entrances. |
| **Agreed** | The Labyrinth | Cover branching paths and choose where to concentrate defences. |

**Agreed** · Each map has several predetermined socket configurations. Vary the enemy mix substantially across deals and show enough of the coming waves to plan upgrades. Identical competitors’ opportunities are preserved by dealing the same configuration to everyone.

## Controls

**Agreed** · **Building** — Tap or click a socket and choose Bolt, Frost or Mortar. Towers fire automatically. Kills earn coins for construction and upgrades. From wave two, hold a tower to choose one of two permanent upgrades. One upgrade per tower.

**Agreed** · **Specials** — Tap a tower with a full ring to activate Chain, Freeze or Barrage. Keep independent cooldowns and manual timing. Preserve the desktop shortcuts for tray choices (1–3), sending early (Space or Enter) and cancelling a selection (Escape).

## Levels

| Status | Level | Waves | Challenge |
|---|---|---:|---|
| **Agreed** | Easy | 6 | Basic enemies and straightforward routes. |
| **Agreed** | Normal | 8 | Armour, runners, upgrades and tactical combinations. |
| **Agreed** | Hard | 10 | Flyers, multiple entrances and mixed formations. |
| **Agreed** | Expert | 12 | Shielded enemies, branching routes and demanding wave combinations. |

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Enemies destroyed | 120 | Weight kills by enemy difficulty and scale to the full enemy roster on the deal. |
| **Agreed** | Core health | 40 | Ten points per remaining heart. |
| **Agreed** | Early waves defended | 40 | Ten per qualifying overlapping wave successfully defended, capped at four. |
| **Agreed** | **Total** | **200** | Destroy all enemies, retain four hearts and successfully defend at least four qualifying early waves. |

## At time or failure

**Agreed** · End on loss of the last heart, resolution of all enemies or time. Confirm unresolved waves and simultaneous core hits before grading.

## Open details

**Trial** · First playable target of 1 representative map. Full content target of 4 maps, each tested at every difficulty.

**Agreed** · **Open for testing** — Define enemy weights, rounding, how much overlap qualifies, when a wave is secured, and how to handle a leak, a simultaneous kill and core hit, a final projectile or an unresolved wave at expiry. Prevent empty-lane calls or delaying a single weak enemy from reliably earning the overlap award. Decide the exact upgrade costs, strength, cooldowns, preview depth and bonus coin rules after testing. Check whether each branch beats its alternative in appropriate situations. Compare timed and immediate specials, fixed and adaptive layouts, and upgraded and basic towers on identical deals. Test the feasibility of **Trial** four genuine overlaps on Easy with six waves before using the fallback. Use a fresh gameplay stamp, preserve historical replays and prove a human-feasible 200 on every map and deal.

**Trial** · Try 4 overlaps at 10 each first. Only if Easy is overwhelmed, try 2 at 20 each on Easy. Retain 4 at 10 elsewhere so all 40 overlap points stay attainable.

## Mode fit

**Trial** · **Ranked** · Very strong  /  **Best fit** · Knockout  /  Parallel defence. Possible future coin-funded attacks.

**Trial** · Very strong Ranked candidate. Excellent for Rooms and Weekend Cup, exceptional for Score Attack and Knockout. A future interactive mode could allow players to spend defence coins to send extra enemies to a rival. Keep this separate from the agreed parallel game.

## 30 December · display only

On The Crossing, hold a tower from the second wave to see both permanent paths and their shared cost. Each still uses its existing price. The saved scene holds the defended or burnt road at the end of the run. The crossing, wave clock, inputs, parts and deal stay on revision 2. [Measurements and pictures](../../audit-dec30/perfect/outpost.md).
