# Installed checks

Each row is a named check on d7097c7eb, at full depth unless marked quick. All limits are the repository defaults. The quick Swing pass does not replace the full bank.

| Scope | Check | Result | Seconds | Detail |
|---|---|---|---:|---|
| B2 | desktop-layout-check.ts@3/3 | pass | 215.0 | PASS: computer layout (part 3/3): 24 screens. 24 games' desktop modes (active games: wide 48, rotate 1, tall 25) without overflow, crisp, in the centre. |
| R | cross-x200-check.ts | pass | 60.0 | PASS cross-x200-check: 210629 checks — legacy crossRev 3/7 identity, crossRev 9 replay and determinism, courses, 20 coins a run, island, streak, bounds, the skill pay, the ceiling (min  |
| R | hover-standard-check.ts | pass | 16.6 | PASS hover-standard-check: 84 checks — hoverRev 10 (hoverRev 9's play; barriers 120, chains 30, gold stars 20, tight gates 20, centre lines 10 = 200; every witness 200); older stamps un |
| R | hover-x200-check.ts | pass | 15.4 | PASS hover-x200-check: 70 checks — hoverRev 9 (390 × 727, tight gates with centre lines, star chains, shields, up to 200; every tuning and fresh seed reaches 200); older revisions repla |
| R | ink-x200-check.ts | pass | 39.1 | PASS ink-x200-check: 581 checks in 38.0 s — legacy identity, inkRev 10 kept (rooms deal inkRev 11), fixed and proved features, a 200 ceiling and recorded runs through the server replay, |
| R | swing-x200-check.ts | timeout | 300.2 | [run-checks] killed after 300000ms timeout (the check's process group and 0 other process(es) that carried its token) |
| R | breaker-overcharge-check.ts | pass | 46.9 | breaker-overcharge-check: PASS (2036 checks) |
| R | bubble-rev4-check.ts | pass | 2.7 | PASS: bubble-rev4-check |
| R | fission-carry-check.ts | pass | 12.8 | PASS fission-carry-check: 224946 checks — rooms deal burstRev 10 (burstRev 9 still proven here); the same carriers and golden atoms for every player, every drop from a carrier's split;  |
| R | number-ballpark-bulls-check.ts | pass | 4.0 | number-ballpark-bulls-check: all 19 passed |
| R | partial-credit-check.ts | pass | 46.0 | partial-credit-check: 319 passed |
| R | pattern-overhaul-push-check.ts | pass | 7.6 | pattern-overhaul-push-check: all 237 assertions pass |
| R | strategy-overhaul-check.ts | pass | 115.7 | PASS strategy-overhaul-check: 415 checks — Coral Pop's fast shot on the same path and its 86-bubble reef, Rainbow Bridge's moving pot from its proved deal, words off the boards, edge-to |
| Quick | snake-renderer-check.ts | pass | 3.1 | {"checks":"warm cache, full-cell centring, sprite bounds, immutable drawing, pellet/death events, 32 sparks, reduced motion, fallback","segments":300,"frames":600,"caches":260,"liveBlur |
| Quick | swing-x200-check.ts | pass | 8.1 | PASS: 170 swingRev 13 checks (7 s) |
| Full retry | swing-x200-check.ts | pass | 212.9 | PASS: 2615 swingRev 13 checks (211 s) |
| Independent | number-redesign-check.ts | pass | 5.5 | number-redesign-check: 297 passed, 0 failed |
| Independent | pattern-redesign-push-check.ts | pass | 3.4 | pattern-redesign-push-check: all 668 assertions pass |
| Independent | tower-scatter-check.ts | pass | 106.9 | PASS: tower-scatter-check, 1476 passed, 0 failed |
| Independent | strategy-visual-check.ts | pass | 51.4 | PASS strategy-visual-check |
| Independent | retro-demos-check.ts | pass | 5.7 | PASS retro-demos-check: 98 checks — a demo for each Retro game on its intro example deal and dealt stamp, scoring what the server's replay says, playable under the stop rules; the save  |
