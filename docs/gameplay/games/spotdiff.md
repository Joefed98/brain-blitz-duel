# Double Take

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `spotdiff` | Puzzles · Attention | `puzzleScoreRev=3` `speedPar=1` `spotRev=5` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Attention**  
**Agreed** · 21 December 2026 · gameplay decision

## Objective

**Agreed** · Find all the differences across two illustrated scenes before time runs out. Each scene appears as two stacked pictures. Reward fast, systematic observation and accurate taps. The [earlier gallery decision](https://github.com/Joefed98/brain-blitz-duel/blob/6e0f8b9454ac0a0b2fa64b2839ab62542859aaa9/docs/mockups/puzzle-twists-dec-2026/README.md) retains the classic game. Joe also agreed to expand the picture catalogue.

## Keep

**Agreed** · Mark correct finds and wrong taps clearly. Retain the per-scene miss allowances and the shared timer for both scenes. Maintain generous, separate tap areas on phones.

## Cut

**Agreed** · Remove mirroring from Expert. Both pictures face the same way so the challenge is noticing subtle changes.

**Agreed** · Remove the secret seventh difference and its bonus. Every difference needed for full marks is included in the visible count.

**Agreed** · Drop linked pairs, consecutive-tap requirements and penalties for finding genuine differences in the wrong order. Do not limit players to a small number of inspection windows.

## Change

**Agreed** · Advance automatically as soon as the first scene is complete. End the run on the final correct tap in the second scene. No Next or Done tap is required to claim completion.

**Agreed** · Replace the all-or-nothing clean-tap bonus with a gradual accuracy deduction. Increase the subtlety of changes to objects, orientation, colours and details on Hard and Expert.

**Agreed** · The [historical level table](https://github.com/Joefed98/brain-blitz-duel/blob/8b4fba8aa63985c8c986169c7b3a31e3671ec3ab/src/lib/levels/attentionLevels.data.ts) mirrors the lower panel on earlier Expert deals. Retain that behaviour when replaying those deals only.

## Add

**Agreed** · **Larger picture catalogue agreed** — Expand the range of illustrated settings to reduce memorisation. The [painted scene data](https://github.com/Joefed98/brain-blitz-duel/blob/8b4fba8aa63985c8c986169c7b3a31e3671ec3ab/src/lib/duel/doubleTakePainted.ts) contains Harbour at dusk, Night market and Forest camp, with 12 possible changes apiece. With two scenes per round, consecutive rounds must share at least one setting even when the changes differ.

**Agreed** · **Rival progress** — Show the number found out of the round total, such as 7 of 12 on Normal. Keep locations private during play.

**Agreed** · **Reveal** — Highlight missed differences after the round so players can see what they overlooked.

**Agreed** · **Expert** — Replace mirroring with two aligned views of a more detailed scene. Hide changes among repeated patterns, shapes and objects. Examples include a missing stripe on a stall awning, a different time on a clock, a missing shop-window reflection, a flower with one fewer petal, a changed fabric pattern or a missing bow on a kite’s tail. Keep the clue readable at normal phone size and the tap area generous. Test whether the change is obvious once revealed.

**Trial** · **Full launch ambition** — Prepare 30 distinct illustrated scenes with at least 24 possible changes per scene, giving at least 720 candidate changes across the catalogue. Vary which objects change from deal to deal, with a mix of difficulties. Select a non-overlapping set suitable for the level and avoid repeating either scene in consecutive rounds where possible. Example settings include airports, football stadiums, underwater reefs, theme parks, ski resorts, museums, beaches and busy city streets. Preserve the same deal for every competitor when rotating scenes.

## Controls

**Agreed** · Deal two different painted scenes. All competitors see the same scenes, changes, order and clock. Tap or click a difference in either panel, in any order. Each difference counts once.

## Levels

| Status | Level | Differences per scene | Round time | Misses allowed per scene |
|---|---|---:|---:|---:|
| **Agreed** | Easy | 4 | 60 seconds | 8 |
| **Agreed** | Normal | 6 | 60 seconds | 5 |
| **Agreed** | Hard | 8 | 75 seconds | 3 |
| **Agreed** | Expert | 9 | 90 seconds | 2 |

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Completion | 150 | Find all listed differences within the time and miss allowances. |
| **Agreed** | Speed | 30 | Reward an earlier finish. The gallery gives full speed credit by **Trial** 40 seconds on Normal. |
| **Agreed** | Accuracy | 20 | Deduct 5 per wrong tap across both scenes, down to zero. |
| **Agreed** | **Total** | **200** | Finish within the full speed target with no misses. |

## At time or failure

**Agreed** · The miss allowance applies separately to each scene. The accuracy bonus applies to the whole round. For example, one miss in each scene leaves 10 accuracy points. The [gallery scoring plan](https://github.com/Joefed98/brain-blitz-duel/blob/6e0f8b9454ac0a0b2fa64b2839ab62542859aaa9/docs/mockups/puzzle-twists-dec-2026/spotdiff/README.md) awards unfinished runs 10 per difference plus up to 0.8 each for early finds, less 4 per miss, capped at 130. Validate the unfinished formula across levels and the speed targets before implementation.

## Open details

**Agreed** · **Validation** — Use spotRev 6 for the new rules. Preserve earlier deals and scoring including the old hidden bonus. Check the server can replay both scenes from the deal and tap log. Confirm that tapping either panel works, every selected change is unambiguous and tappable, and a human can reach 200 on the smallest supported phone.

**Trial** · First playable batch of 8 distinct scenes with 24 selectable changes each. That gives only 4 two-scene rounds before a repeat. Preserve the 30 × 24 launch ambition. A smaller public launch needs Joe’s explicit acceptance.

## Mode fit

**Trial** · **Ranked** · Reserve  /  **Best fit** · Rooms  /  Parallel searches with a delayed reveal.

**Trial** · Excellent for Rooms, very good for Knockout, good for Score Attack. Ranked reserve candidate. Test how much familiarity with recurring illustrations helps experienced players.
