# Moon Climb revision 8

## Deal and input contract

Revision 8 keeps revision 7's movement, scoring, difficulty tables, 26 × 52 body and renderer. The room resolves difficulty before `generateRicochet` verifies the tower. The standalone example also checks its seed. The server sends the seed and stamp without the proof. Different clients reproduce the same tower from the seed and level.

Each candidate places lanterns, ledges and hazards around a sequence of paired pointer gestures. On a vine the three ticks of held climb precede launch. A second pass plays those edges through the full 3,600 ticks on the finished tower. Acceptance requires matching directions on each down/up pair, the reaction and spacing rules, no hits, full height and every scoring part, and an actual 200 without an Overcharge window. The visibility check uses the replayed trajectory, including the climb. The first press waits 15 ticks, later presses are at least nine ticks apart, and an anticipated landing has at least three ticks before another press. A gesture is one decision with a planned release. These are proof constraints. The player can still tap at different speeds, hold, release, change side, use neutral direction or overlap keys.

Each seed gets up to 12 deterministic attempts. On exhaustion the generator uses the same difficulty's seed 12345 and performs the same checks. Failure to prove the backup raises an error before issuance. A fallback run retains the original seed's Overcharge window, which can only add metres. The test calls the fallback directly for every difficulty because ordinary sampling did not trigger exhaustion.

A zero edge is unavailable in the live controls. The client recorder drops it, the simulation cannot leap from it, and the server flags the invalid log and returns zero even if the rest would score 200. The server replays an invalid revision 8 sequence as idle, retaining diagnostics and awarding zero metres, zero leaps and no completion credit. The opt-in input range leaves earlier games unchanged. The new era pin is `ricoPreGestures`. Existing revision 7 logs still accept atomic jumps. Historical grades and the replay state were checked against a fixture recorded on 5e4d4bc53 before implementation.

## Evidence

| Difficulty | Full server proofs | Catches | Short releases launching from vines | Chromium stage on seed 12345 |
|---|---:|---:|---:|---|
| Easy | 64/64 | 322 | 333 | Pointer, 272 edges |
| Normal | 64/64 | 465 | 472 | Keyboard, 266 edges |
| Hard | 64/64 | 284 | 292 | Keyboard, 278 edges |
| Expert | 64/64 | 123 | 125 | Pointer, 286 edges |

The 256 proof runs use seeds 12345 + 7919 × n for n from 0 through 63. Every score was 200 with no flags or hits. Removing bonus metres from the final score calculation also gave 200 on every run. Catches count direct flight-to-vine transitions. Sliding from stone onto a vine also permits a launch.

- `bun scripts/moon-gestures-check.ts` checks these runs, direct fallbacks, neutral and directional keys, overlapping key presses, holding through a catch, an 18-tick hold on a vine, release into a slide and a new tap. It also checks rejection of zero edges, invalid edge values, invalid directions and unknown input kinds inserted into winning submissions. Each difficulty exercises every case.
- The same script compares eight revision 7 deals and 24 complete replays, including atomic, pointer and keyboard submissions, against `scripts/fixtures/moon-5e4d4bc53.json.gz`. The replay digest covers the full state and checkpoints. The grade comparison excludes variable diagnostics and uses a separate replay digest for the client lag flag.
- `bun scripts/moon-browser-check.ts` with `PLAYWRIGHT_CHROMIUM` pointing to the local launcher exercises the production stage in desktop Chromium. Playwright sends mouse or keyboard events at planned ticks using a controlled animation clock. It checks the entire recorded event list and grades the actual browser submission. All four scored an unflagged 200. This controlled test establishes reproducibility. Human success rates remain unmeasured.

## Speed and variety

Revision 8 indexes the first and last tick that visit each 256 px band. During generation only, a hazard placement can skip ticks outside the vertical range of its existing collision test. This also covers returns to an earlier band. All 4,096 deals, including the full proof sequences, matched the unindexed implementation in a separate comparison.

### Server runtime

Run `bun scripts/moon-generation-sample.ts`. For each level it derives the same 1,024 seeds from SHA-256 of `moon-8/` followed by the sample index, maps them into the room seed range, and times uncached construction and verification. The comparison uses the first 128 of those seeds per level for revision 7. Timing excludes hashing and network time. These are desktop Linux measurements in milliseconds. The full replay suite shared the machine.

| Difficulty | Rev 7 median | Rev 8 median | Rev 8 p95 | Rev 8 p99 | Rev 8 max | First attempt | Fallback | Identical full towers | Similar first patches |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Easy | 8.68 | 3.72 | 7.48 | 24.34 | 39.81 | 1024/1024 | 0 | 0 | 1.42% |
| Normal | 13.71 | 6 | 14.82 | 29.81 | 66 | 1023/1024 | 0 | 0 | 1.04% |
| Hard | 20.55 | 9.41 | 13.54 | 20.83 | 40.79 | 1024/1024 | 0 | 0 | 1.23% |
| Expert | 17.75 | 8.79 | 15.79 | 40.14 | 75.2 | 1024/1024 | 0 | 0 | 2.54% |

One Normal tower took two attempts. The other 4,095 passed on the first attempt. No fallback occurred. The shared backup can repeat on exhaustion. A zero count in this sample does not imply a zero probability.

All 4,096 whole-tower hashes were unique. Within each difficulty all 1,024 openings also differed when comparing exact wall patches, katanas and shuriken starts below 1,000 px. The final column is a deliberately coarser comparison over 523,776 pairs per level. Two openings count as similar when each wall's first surface has the same kind and starts in the same 64 px band. This ignores length, hazards and lanterns. Expert has more similar openings. No recent-history filter was introduced. Under independent uniform sampling of 2,147,483,647 nonzero seeds, the chance of drawing a seed twice within 100 same-level deals is about 0.00023%. This estimate covers seed collisions only.

### Chromium

Measured on the cloud desktop with `/usr/bin/chromium` through a local launcher. These measurements isolate generation after loading the code. They exclude network fetches, rendering and page navigation. Fresh-page medians use five new pages per stamp per level, alternating order on the same five seeds. Warm medians and p95s use 128 further uncached seeds per stamp per level in the same page. Wall time varied with CPU contention.

| Difficulty | Fresh rev 7 median, ms | Fresh rev 8 median, ms | Warm rev 7 median, ms | Warm rev 8 median, ms | Warm rev 8 p95, ms |
|---|---:|---:|---:|---:|---:|
| Easy | 262 | 203 | 6.1 | 3.5 | 11.0 |
| Normal | 289 | 217 | 13.1 | 6.1 | 12.1 |
| Hard | 377 | 320 | 16.2 | 8.1 | 15.1 |
| Expert | 347 | 318 | 19.0 | 9.3 | 12.1 |

The first build still has a visible cost. The slowest fresh build of revision 8 took 388 ms, and one warm Expert outlier took 373.2 ms. The unchanged cache reuses the resulting deal for repeated requests at the same stamp, seed and level. Physical-device latency remains unmeasured.

## Check review

[All proposed existing check changes, verbatim](pending-checks.md) include the [High Rise line 80 change](pending-checks.md#high-rise). No existing assertion was changed. Four revision 8 cases were appended at the end of the self-replay list. Existing indices stayed in place.

| Check | Result |
|---|---|
| `moon-gestures-check` | Passed 256 server proofs, four backups, hold and input cases, and 24 historical submissions |
| `moon-generation-sample` | Passed 4,096 deals |
| `moon-browser-check` | Passed all four production stage submissions in desktop Chromium |
| `ricochet-ladder-check` | Passed 64 checks |
| `ricochet-levels-check` | Passed 49 checks |
| `action-controls-check` | Passed revision 7 gesture and hold coverage |
| `action-redesign-check` | Passed historical grade and Action coverage |
| `arcade-skill-bands.ts ricochet --seeds=30` | Passed 120 runs |
| `art-check` | Passed 1,132 checks |
| `ricochet-mid-check` | 6 of 90 failed on old stamp expectations |
| `ricochet-overhaul-check` | 5 of 148 failed on four old stamp expectations and the unchanged hits source expression at line 194 |
| `skyline-ladder-check` | 4 of 92 failed on line 80, one per level |
| `deal-identity-check` | Parts 29 and 30 failed on five unrepresented era switches. Part 31 expects 106 switches and counts 111. Part 32 passed all four signature checks. Parts 1–28 were outside this run. |
| `arcade-self-replay-check` | Passed 386 entries. The full run started before the generation optimization and final invalid-log handling. Reran all eight revision 7 and 8 entries on the final code, 320 of 320 passed. |
| `arcade-help-bands-check` | Passed 384 checks |
| `arcade-score-bands-check` | Passed 31,821 checks |
| `tsc --noEmit -p tsconfig.json` | Passed |
| `eslint` | Passed on the four new Moon Climb scripts |
| `arcade-standard-check` | 8 of 6,352 failed. High Rise roster 13 vs 14, Moon Climb spec, rooms and bands 6 vs 8, Roofbound rooms and bands 13 vs 15, Grappler rooms and bands 19 vs 20. The latter two depend on their [historical adapters](checks.md#remaining-dependencies). |
| `design-lint-check` | Passed |
