# Strategy input and playback review

## Rainbow Bridge

All **87 of 87** current deals reach 200 with the production input counter. The original proof player restarted RELEASE at 1 every level. The [oracle](../../../scripts/ink-x200-oracle.ts) now sends the sampled strokes and buttons through InkInputQueue. A live pointer-up queues LIFT for the next tick. Only a committed attempt advances the run's queue. Trial releases start with a copy of its counter.

The current offline proof file was re-recorded through that queue. Comparing the decoded rows against `0b70df813` found exactly 783 RELEASE and 160 LIFT counter corrections. No changes to event times, coordinates, stroke boundaries, seeds, Coral Pop proofs, historical fixtures or intro logs. The production server replay and the local simulation agree on all final states in strategy-visual-check.

### Timing tolerance

Simply adding 15 ticks to every input reproduces **30/87**. Most moving levels use the earliest successful release. The pot and swaying birds follow the absolute sim clock, so the delayed coin can miss the opening. A miss also puts later inputs on the wrong level. This measures one schedule's sensitivity.

Retiming the same lines gives **87/87** with a half-second reaction delay on every board. Counts below are deals scoring 200 unflagged. Each ± column includes every whole tick from early through late at 60 Hz. The last column is the search limit.

| Difficulty | Deals | Flat +250 ms | Retimed ±150 ms | ±200 ms | ±250 ms | ±300 ms |
|---|---:|---:|---:|---:|---:|---:|
| Easy | 27 | 27 | 27 | 27 | 27 | 27 |
| Normal | 28 | 1 | 28 | 27 | 25 | 23 |
| Hard | 24 | 1 | 24 | 22 | 21 | 19 |
| Expert | 8 | 1 | 8 | 6 | 6 | 4 |
| **Total** | **87** | **30** | **87** | **82** | **79** | **73** |

Run `bun scripts/ink-ribbon-timing.ts` from the repo root. The [study](../../../scripts/ink-ribbon-timing.ts) uses the shipped layouts and [reports targets and windows per deal](release-windows.csv).

1. Wait 30 ticks after the latest catch in the preceding window before drawing. Preserve the stroke points and cadence. Leave at least 15 idle ticks after drawing. Live strokes start 20 ticks after the actual release.
2. Simulate successive release times over a pot cycle, including wraparound, stopping at 37 consecutive successes. Require a catch with at least the original cumulative ink credit, tricks and shamrocks. Aim for the centre of the widest successful band found. The narrowest band across ten boards determines the deal's radius. The smallest was nine ticks on Hard seed 1501270001.
3. Re-encode and server-replay each full schedule with checkpoints, testing every common signed offset through that radius and both alternating early/late extremes. All **3,261** schedules passed. The next board has its own clock target, so timing errors need not accumulate.
4. Hold releases fixed and shift live hands separately. All 60 live deals tolerated every offset through ±4 ticks (67 ms). At ±6 ticks (100 ms), 27/28 Normal, 21/24 Hard and 8/8 Expert passed the whole range. Easy has no live hands.
5. Vary the release independently by up to six ticks per board and the live hand by another three ticks. Ten deterministic schedules per seed gave **870/870** unflagged 200s, with queue payloads checked.

These are alternative timed routes with known lines. The experiment does not vary drawing accuracy or prove every possible combination of errors. It cannot estimate how often a person will find or execute the routes. No change to physics or scoring is needed for these witnesses.

## Expert bank investigation

The shipped banks remain **8 and 17**. I ran the existing [offline search](../../../scripts/strategy-redesign-deals.ts) on consecutive fresh Expert roomSeed indices starting at 10000. I retained only unflagged 200s. A fresh process replayed the candidates against a scratch copy of the game with only the public geometry packed for Rainbow Bridge. The replay matched the full simulated final state for every candidate. All starting grids or ten-level layouts were distinct from the shipped Expert set and one another.

| Game | Indices tested | Perfect | Potential total | Indices with proofs |
|---|---|---:|---:|---|
| Rainbow Bridge 18 | 10000–10011 | 5/12 | 13 | 10001, 10003, 10006, 10008, 10011 |
| Coral Pop 15 | 10000–10191 | 6/192 | 23 | 10028, 10044, 10121, 10150, 10158, 10172 |

* **Rainbow Bridge** retains four live levels, six moving pots, 58/64 px openings, four to six swaying blocks and 67–78 birds across ten boards. The shipped range is five to six moving pots, three to six swaying blocks and 64–77 birds. All five satisfy the existing whole-bird, pot and wall bounds. Their timing radii in index order are 9, 16, 11, 18 and 18 ticks. All 50 mixed trials passed. Review index 10008 separately because its fastest proof finished in 1,387 ticks versus 1,538–2,277 shipped, despite having 78 birds.
* **Coral Pop** starts with 110 bubbles and all six chests were collected. Proofs used 70–90 shots, 10–12 descents, 12–17 scoring banks and 17–26 combos. Shipped proofs use 62–92 shots, 8–13 descents, 13–22 banks and 17–26 combos. Index 10158 needs separate review for its 12 banks.

A conservative first pass would review **12 Rainbow Bridge and 22 Coral Pop deals** including the existing ones, holding back those two outliers for playtesting. At the raw observed yields, doubling the original banks would take roughly 19 and 544 fresh searches respectively, including the sample. These estimates are uncertain, especially for the 12-seed sample. The search can miss solutions and the candidates still need human difficulty review. Any future change to the dealt set should preserve the old mapping under its era pin.

## Demo compatibility

* **Resolved for current players.** Both genuine Normal fallbacks pass selection, checkpoint, full replay and grade verification. Coral Pop 15 scores 190 at tick 3220 and Rainbow Bridge 18 scores 190 at tick 2491. Both are unflagged. All 960 opening ticks agree with direct simulation. A valid live row still wins. No live data was changed.
* **Verified on recorded versions.** The original examples regenerate exactly with bubblePreOvercharge (12, score 186) and strategyPreRedesign (16, score 193). Their historical signatures and playback remain intact. The intro work did not make historical rows eligible on current stamps.
* **Still failing.** overcharge-o3-check lines 303–304 require accepting synthetic rev 12 and 13 rows in today's intro. strategy-demos-check compares historical signatures with current deals, replays the old inkRev 16 log on 18 (14 instead of 193, flagged), and expects older source predicates for 12 and 15. These assertions are unchanged. No signature rewriting, widening of eligibility or archive viewer.

See [verification](verification.md) for the individual check results and [intro evidence](intros/README.md) for playback and stills.
