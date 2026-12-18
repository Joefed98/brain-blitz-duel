# Moon Climb controls and High Rise scoring

## What revision 7 proves

The offline proof player now finds and submits a route with the same input edges as the pointer controls. Every one of the 192 sampled deals reached 200 through `gradeAnswer` without a flag. **Revision 7 still has no universal live-control guarantee.** No sampled deal proved impossible. A failed conversion only rules out that particular sequence.

Run `bun scripts/action-controls-check.ts`. For each difficulty the first 16 seeds reproduce the review set. The full sample uses seed 12345 + 7919 × n for n from 0 through 47. The first two score columns are diagnostics on the original sample. The last two count contacts and short releases on the 48 corrected runs.

| Difficulty | Atomic 200s | Same times with three-tick taps | Replanned 200s | Vine catches | Short vine launches |
|---|---:|---:|---:|---:|---:|
| Easy | 16/16 | 4/16 | 48/48 | 186 | 184 |
| Normal | 16/16 | 0/16 | 48/48 | 241 | 228 |
| Hard | 16/16 | 5/16 | 48/48 | 123 | 108 |
| Expert | 16/16 | 10/16 | 48/48 | 56 | 48 |

### Why the conversion breaks

In `src/puzzles/ricochet.tsx`, NinjaStage emits a down edge (+1) and an up edge (−1). In `stepMoon`, pressing on a vine starts climbing. A short release within eight ticks launches from the new height. A longer hold followed by release lets the player slide. Holding through a catch also climbs, but releasing that airborne press does not launch. An atomic zero skips this distinction.

The old generator route supplies suggested landing positions and times only. The offline search restarts from the real initial state and varies takeoff and double-jump timing. It advances the production step through each edge, accounts for the release delay on vines, and fails explicitly if no proof is found. The winning log uses only left or right presses with matching releases three ticks later. The existing proof check and revision 7 flawless bot both use this player. Historical bots and the generator retain their old paths.

Each gesture is one decision. At 60 Hz the first press waits at least 15 ticks (250 ms), successive presses at least 9 ticks (150 ms), and anticipated landings at least 3 ticks (50 ms) before another press. The existing visibility test checks nearby hazards, scrolls, ledges and lanterns 15 ticks before the decision using the new trajectory. This models the game's anticipation allowance. It does not establish how easily a person can reproduce a run. The proof replays to the end, including checkpoints and idle time.

### Sustained holds

Two additional runs per level reached an unflagged 200. One presses on a vine for 12 ticks, then releases, slides and taps. The other keeps an earlier airborne press down through the catch. The check observes rising height, continued contact on release, sliding and departure. The tick pairs below give the long release and subsequent short release that launches.

| Difficulty | Seed | On-vine hold | Held through catch |
|---|---:|---:|---:|
| Easy | 12345 | 1332 → 1344 | 843 → 864 |
| Normal | 12345 | 2215 → 2230 | 2215 → 2230 |
| Hard | 28183 | 2051 → 2066 | 2051 → 2066 |
| Expert | 146968 | 2046 → 2061 | 2046 → 2073 |

### Fallback and server acceptance

After 61 unsuccessful attempts, `moonBuildDeal` reuses seed 12345 at the same difficulty. The test exercises those four towers directly. The naive conversions scored 172, 69, 140 and 200 in level order. Corrected runs reached 221, 221, 191 and 181 metres. All 192 primary routes also score 200 when evaluated without any bonus metres, so a different Overcharge window cannot invalidate the fallback route. Actual server submissions always use the real window.

Revision 7 uses an inclusive −1 to +1 input range. The server replay accepts zero and all 64 atomic logs received an unflagged 200. The generator and its human-limit pass still test atomic leaps. The dealer draws from 2,147,483,647 possible seeds per difficulty. Neither the sampled proofs nor the existing generator certifies that whole space.

**Approval requested for ricoRev 8.** Keep stored revision 7 unchanged. For new deals reject zero edges in server validation, preserve real pointer and keyboard inputs (including neutral direction), and require a complete gesture proof before accepting a candidate. Bound retries and use a separately verified fallback per difficulty. Validate the new stamp with server replay, rejection tests, historical fixtures, an era pin and appended self-replay cases. Keep expensive route search offline if necessary by shipping a proved deal bank. No change to production dealing, movement, scoring or input acceptance is included here.

## High Rise

The revision 14 help reads the level targets used by the scorer. A trimmed gold contributes one unit and a perfect gold two. The game floors the cumulative fraction of 20 points once, capped at 20. Easy totals are 3, 6, 10, 13, 16, 20. Normal, Hard and Expert totals are 5, 10, 15, 20. The check compares every combination of zero to five landed golds and the number perfect against the scoring breakdown on all four difficulties. Floor, perfect-drop and streak targets in help also follow the level rules.
