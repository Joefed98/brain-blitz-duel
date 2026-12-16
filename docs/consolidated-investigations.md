# Consolidated integration investigations

> **Latest checkpoint** — [Blockers, evidence and exact approval diffs](release-review/README.md). Decisions 4.08–4.16 and 4.18 are implemented. Use the new proposals for 1.01 and 4.03. Keep the live difficulty guards. Earlier findings and original proposals below are preserved for comparison. No check or fixture change has been approved at this checkpoint.

[Decision summary](consolidated-decision-summary.md) · [Exact lines](consolidated-approval-register.md) · [Manifest and exclusions](consolidated-release-manifest.md)

Targeted work on implementation `bda825348d43f10e25dc64fffe1fba86c43efa96`. The integration baseline for existing checks and fixtures was `7a8b1a6c7f9c1041f2508be2d159ca6e44fa806a`. There were no edits to existing scripts or fixtures. Source-helper results below came from isolated archives of the approved PR scripts pointed at the integrated runtime. Additional diagnostics used local fixtures and disposable databases. None of the proposed replacements was run as an edited check.

## Action and shared scoring

The Action redesign proof reproduced all 32 historical grades. The four levels passed the current gameplay proofs, including 260 High Rise deals per level. The Moon gesture proof passed. The six archived Action intros each reproduced the original example digest under the historical pins and replayed unflagged at the stored score. The unpinned four redesigned examples agree with their current selector stamps and live bands. Iron Wall and Orbit retain their compatible prior demos, including Orbit’s belt metadata.

| Existing check | Observed result | Investigation |
|---|---|---|
| flip-rev11 | 4 failures of 728 | All 260 witness routes reached the maximum. Failures concern the prior help, score wording and demo gate. |
| flip-x200 | 10 of 677 | Band stamp and old terms for trails, zones, slides and sweet spots. All 60 tuning and 200 fresh seeds had a 200-point witness. |
| ricochet-overhaul | 5 of 148 | Four revision 6 references and the previous literal array expression. The current breakdown inserts the optional Hits note before the foul note. Rev 3 hits, exclusions and total checks survived. See 2.79. |
| skyline-rev12 | 9 of 48 | Prior 13 deal, practice stamp, spec, bands and fixed numbers in revised help. |
| swing-dark and swing-slide | 3 of 16,579 and 3 of 996 | The old help and intro expect 19 and dark ledges. Current Grappler uses 20 and removes the darkness. |
| action-demos | 19 failures, 119 passes | Four stale examples affect dry run, key handling, save and readback. Only two of six save successfully. Old → current stamps are Roofbound 13 → 15, Grappler 19 → 20, Moon Climb 5 → 8 and High Rise 12 → 14. Keep negative and positive historical cases. A real six-row save test needs compatible examples. |

**Shared standard failure** — 97 of 6,328 assertions failed. The test checks the roster, dealt revision, live band, spec, component maxima, perfect scores and core line. An old adapter reading a new shared spec combines different scoring generations. Updating the live number alone cannot repair that comparison.

| Game | Failed | Game | Failed | Game | Failed |
|---|---:|---|---:|---|---:|
| Summit | 40 | Free Cell | 25 | Mahjong | 4 |
| Spacewalk | 5 | Fission | 2 | Wavefront | 3 |
| Blockzone | 3 | Breaker | 2 | Hover | 2 |
| Roofbound | 2 | Grappler | 2 | Moon Climb | 3 |
| High Rise | 1 | Bubble | 1 | Ink Bridge | 2 |

For Free Cell 6/7 and Summit 5/6/7, separate server replays on seeds 0, 1, 2, 150 and 299 gave **25 of 25 unflagged 200s** with every part at its own maximum. Free Cell 6 has 105/50/45 and 7 has 120/50/30 for core/par/speed. Summit 5 has 105/30/10/10/20/25 for core/peaks/run/clear/par/speed. Revisions 6 and 7 have 120/30/25/25 for core/run/par/speed. The stock and Classic compatibility proofs passed. The two separate Summit stamp checks still fail at lines 97 and 38. The historical Free Cell demo check fails four assertions, including a score of 192 when graded on the wrong revision. The current Cards selector proof passed.

**Required resolution.** Keep archived adapters on their own specs and logs. Add separate current entries with real current perfect lines, idle and one-input runs, core boundaries and live help. Roofbound uses the earlier curve on 15, while Grappler deals 20 with its own level settings. Do not label an old witness with the current stamp or remove the consecutive-revision test. The remaining unmatched adapters, old copy and missing current recordings have no verified replacement lines. They remain explicit holds, outside bulk approval.

## Helpers, replay and example selection

| Area | Existing check | Independent evidence and disposition |
|---|---|---|
| Pull! | 289/294, four zero-of-six full-score sets and one Overcharge failure | The #734 oracle handles the double barrel and reload windows. It passed 294/294 on the same runtime. Retain all 24 perfect runs and the 12-run Overcharge check. |
| Exact | Hard seed 41 stops at one target instead of two | The #733 player passed all four levels including two and three targets and incomplete-prefix rejection. Keep partial and complete cases and the server receipt checks. |
| Labyrinth | Old player omits the gate timestamps | The #732 helper reproduced 48 deals and 3,426 old grades. The independent stored-answer test passed, including a Normal solve at 193, missing/shut/late entries at 24, reversed at 56, wall at zero, partial at 114 and timeout at 117. Keep the timing checks and route validation. |
| Spacewalk | Old player failed the current perfect proof in the earlier rehearsal | All 20 original rev 16 grades matched. The #743 helper completed the current 200 proof rows for rev 17. Preserve both older generation pins and the current crossing proof. |
| Pattern | 34 failures in pattern-demos and 2 in pattern-overhaul-demos | Regraded the seven pre-redesign rows on their original deals and all four replacements on current deals. All 11 matched public puzzle, score, completion and stored time. The selector rejects the old Flow and Gridlock rows and selects their new bundles. The two overhaul expectations describe the older Flow board. |
| Number | 16 failures before browser replay | All eight stored answers still solve at their stored scores. The phone presentation gate rejects the older Counterweight, Exact, Integer Pyramid, Checkout and Ballpark logs. The #733 non-browser check passes only three recordings, including two retired titles. Kakuro is the single live recording still accepted by the phone filter. It fails playback. Preserve the old recordings and require successful demonstrations of all six live titles. |
| Logic | 23 failures in logic-demos, one in logic2-demos, 16 in flood-wide | The integrated tree still runs the foundation checks. The Logic branch’s nine-failure count included its own older era pins. Keep the current protections for Minefield, Mosaic, Flood, Box Six and Hanoi. All seven old Logic 2 examples and seven #730 examples matched their era and server score. The rev 2 Regions recording is refused for current play, rev 3 accepted. All 64 archived Flood deals and 5,856 answers matched. The current deadline proof isolated the one new field on all 16 Easy deals and the recorded Mosaic intro. |

### Confirmed Kakuro playback defect

The unchanged browser test reports 23 Number problems, including the 16 non-browser findings. Brimful’s missing submission passed on individual replay. The active Kakuro example failed individually on the approved #733 archive and on the integrated build. A disposable experiment disabling the frame host for this pre-frame log also failed. That experiment was discarded.

In the integrated 390 × 844 browser with the existing 360 × 340 intro box, the first recorded tap maps to approximately (221, 314) in the recording’s 382 × 738 coordinates. The intended first white cell is index 9. Its measured vertical bounds were 252–311 at the event. The next digit went into cell 15. The stored solution starts with 1, 6, 5 in cells 9–11. The recorded playback instead selected cells 15–17. No answer arrived. The stored answer separately grades at 200. A correct stored answer does not certify coordinate playback.

This is a presentation defect in the eligible recording. No production recording or account was inspected. See 4.18 for an exact fallback proposal. Only a new recording that plays to completion can restore current positive coverage. Approval of the source fixture alone cannot repair it.

## Generation, replay order and database

- All 340 selected live and historical deals matched approved sources, including 84 Logic cases. These seeded comparisons cover all 46 puzzle games and four levels. They are a sample of revision combinations.
- The unchanged identity test reported 72 differences on its live variant and 24 on cardsPreShare before the broad sweep was stopped. A separate comparison using all 29 post-foundation pins recovered all 1,248 live-variant fixture digests across 104 games, six seeds, banked and unbanked. The 16 room hashes were recomputed twice. They match the earlier combined proposal. The complete options matrix remains unverified.
- The registry proposal removes two redundant import lines. Static inspection found 32 appended keys with no collisions, after all existing entries. That includes 4 Strategy, 20 Action including both Moon Climb revisions, 3 Retro Five and 5 Retro Three. All 181 proposed TypeScript files parsed with no duplicate imported names. Static review cannot certify the runtime replay, edge input or shard cost. Retain index-based seeds and run all appended keys plus the repair proof after approval.
- The unmodified Retro writers each target the dispatcher. Running either in place would overwrite it. From isolated output directories the three-game writer reconstructed its file from existing witnesses, and the five-game writer rebuilt its bank from proofs. Both files matched byte for byte. All 25,025 dispatcher comparisons matched direct bank selection for five games, four levels plus default, seeds −500 through 500. This did not search for fresh witnesses.
- The local PostgreSQL probe passed 147 migrations, upgrades, stored progress, all 2,047 nonempty room selections and Daily draws. The catalogue remains 74 active, 30 retired, 222 stars, 174 Classic challenges and 65 pack-eligible games. The nine retired titles retained the recorded 922 puzzle and 24 arcade grades. Offline reload, delta and media checks passed. All 2,100 room draws and the 104-entry practice table passed. Score Attack keeps distinct four-game days at 800 and five-game days at 1,000. Cumulative raw scores can favour five-game days. No change to ranking or rewards.

### Further targeted evidence

The existing Pattern save check tries to publish old rows into a disposable local database. A separate loopback-only run using the existing save API, four current rows and the three unchanged rows verified rejection of the wrong key, a dry run with zero writes and seven successful local saves and reads. The earlier tool-only comparison from a source archive lacked its migration directory. The 34 and two failures reported above are from the actual integrated checkout with migrations available.

Logic passed 56 current game/level combinations, 64 stage deadline cases, all four delayed room cases with both motion modes, 154 review checks, 113 Killer Sudoku stage checks and art. The late Flood edits submitted `2,1,3,1` and Mosaic submitted `0,1,2,3`. Retain the D−400 ms behaviour for historical deals. The common timeline uses the previous render tick. A stalled frame can assign an earlier timestamp even if the submitted answer is correct. Verify a suspended room across expiry and reconnect on real devices before changing this versioned behaviour. Keep Minefield on its simulation clock.

The remaining Logic polish failure comes from `bomb.blast`, already documented in the Attention sound table and dispatched by Bomb Defusal. It is absent from the single-document set in the old check. Keep all 65 earlier cues and require the additional documented one. The shared cue generator produced 1,920 rows. Manifest, guide, practice and desktop-button verification passed.

## Confirmed red checks and deferred work

| Check | Effect on the laptop run |
|---|---|
| logic-1-steps | 52 passed, four failed. Killer Sudoku great-bot Normal/Hard/Expert means 177.6/180.5/182.7 violate both five-point steps. Near-perfect Easy/Normal 197.6/198.7 violates the permitted increase. Wide Flood Hard/Expert 190.6/189.6 misses the same five-point requirement. |
| number-levels-ladder numline | 11 passed, one failed. On 96 deals per level the elite reached 200 on 91%, 92%, 90% and 82%. The Easy/Normal inversion remains. |
| number-overhaul-measure-numline | Four related verdict and reveal failures from the intended miss landing inside the inclusive 3% tolerance. The 4% example proposal does not repair the ladder. |
| game-identity | Nine timeout captions fail. Labyrinth no longer fails. Preserve the accessibility and layout guards. |
| Older unresolved checks | The previous checkpoint also found 31 Pattern timing, help and geometry failures in six files, retirement and pool totals, practice progress/goals, Word recordings, one room source assertion, old Strategy and Retro eras, bank paths and Action layout/performance checks. These remain open until rerun on approved changes. |

No sampled stored score loss was established. The mismatches above block a clean suite. Keep the short-lived Captain overlap on a perfect reveal and the intro’s unused space with the deferred shared design work. No changes to the header, answer reveal, results, Strategy expansion, Hover 15 or balancing were included. The existing game-frame reservation remains intentional. The evidence covers emulated gameplay and local services. It does not verify hardware sleep, actual network reconnect, live PostgreSQL or production offline synchronisation.
