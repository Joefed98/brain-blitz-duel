# Attention review for draft #732

Base `23349332c`. Each comparison pairs approved #719 with the running game at 390×844 and 375×667. It covers Easy, Expert, win and loss. The second column of links includes Expert intro and help, plus actual result screens. The gallery harness can hold a verdict or trigger a finish for composition. The input runs below are separate.

| Game | Design comparison | Player screens |
|---|---|---|
| Labyrinth | [Boards and finishes](../screenshots/redesign-dec-2026/attention/review/maze.jpg) | [Hard and Expert, keyed routes, stored walks and input](../screenshots/redesign-dec-2026/attention/review/maze-screens.jpg) |
| Matchmaker | [Boards and finishes](../screenshots/redesign-dec-2026/attention/review/pairmatch.jpg) | [Instructions and awards](../screenshots/redesign-dec-2026/attention/review/pairmatch-screens.jpg) |
| Double Take | [Boards and finishes](../screenshots/redesign-dec-2026/attention/review/spotdiff.jpg) | [Painted differences and result](../screenshots/redesign-dec-2026/attention/review/spotdiff-screens.jpg) |
| Bomb Defusal | [Boards and finishes](../screenshots/redesign-dec-2026/attention/review/bomb.jpg) | [Clue key and result](../screenshots/redesign-dec-2026/attention/review/bomb-screens.jpg) |

## Reproduce the storage regression

Run `bun scripts/attention-replay-proof.ts`. This standalone script submits to the server grader, persists the production resultColumns row and puzzle in local SQLite, reads them back, and compares the answer, correctness, steps and score after replay. No production data or migration is involved.

| Labyrinth seed 5 | Accepted steps | Submitted score | Replay score |
|---|---:|---:|---:|
| Normal, 19.5 s left | 132 | 193 | 193 |
| Missing, closed or future first gate time | 32 | 24 | 24 |
| Times out of order | 65 | 56 | 56 |
| Wall | 0 | 0 | 0 |
| Partial | 126 | 114 | 114 |
| Timeout | 129 | 117 | 117 |
| Extra unused timestamp | 132 | 193 | 193 |
| Hard, keys 21 and 142 | 190 | 200 | 200 |
| Expert, keys 31, 267, 471 and 680 | 348 | 200 | 200 |

Normal retained gate entries at 5,405, 12,072 and 18,738 ms. Only entries on the accepted walk survive. The display reads the accepted walk directly. A historical-format simulation with the suffix removed kept all 132 steps and the stored 193. No times are inferred. Fresh submissions still require times. Stored scores remain authoritative, including for older answers and bonuses that depend on a separate submission timeline.

The ordinary exit paths were 176 and 212 steps. Hard and Expert now show all keys and a legal tour at par 190 and 348. Browser reveal paths had 133, 191 and 349 points including the start. The grille warns during the last 300 ms of open time. Boundary checks cover the warning, the last open millisecond, closure and the last closed millisecond. Windows remain 2,200 ms open and 1,800 ms closed. No grace or scoring revision was added.

Matchmaker Hard 77 completed in 62 flips with nine memory misses, gold at 12 s and best streak 21. The raw 15 and 5 are retained for challenges. The awarded bonus was zero, speed zero, total 150 on submit and replay. The reveal explains the reduction. Best streak measured 11 px on both phones, preserving #740.

## Browser evidence

Chromium emulated the two phone viewports. The local harness fed player answers to the server grader and reloaded the result for display. These are Normal seed 41 runs.

| Game | Input | Score on submit and replay |
|---|---|---:|
| Labyrinth | Arrow keys, 122 steps | 197 |
| Labyrinth | Touch, timeout after 104 of 122 steps | 101 |
| Matchmaker | Space and touch, 15 pairs in 30 flips | 200 |
| Double Take | Touch, 12 differences, no misses, hidden bonus missed | 180 |
| Bomb Defusal | Touch and independent keyboard run, six correct wires | 200 |

Expert captures used reduced motion. Checked instructions and hints while the clock was active. Keyboard input marked a mirrored Double Take difference and early Done stayed disabled. A pixel comparison found visible changes for all 36 painted differences, including the previously invisible market moon, fish and camp lantern. Each changed region's centre mapped to its intended cell. Checked 44 px targets against other possible changes on 347×232 and 362×269 panels. Expert Matchmaker tiles measured 46×47 and 48×67 px. Bomb Defusal keeps clues beside the board when space permits and wire targets measured 233×44 and 248×44 px.

These runs cover browser input, local persistence and rendered reveals. Physical devices, hosted database writes and the full laptop suite were outside this pass.

## Checks and integration

- Attention redesign preserved 48/48 historical deals and 3,426/3,426 grades. Standard Attention passed 166/166. Ladder samples passed for Double Take (300) and Matchmaker (200).
- TypeScript, design lint against the reviewed head and 1,950 score rows passed. Existing Prettier findings remain in touched files. No existing check, assertion or historical fixture edits proposed.
- Merge Captain must resolve the duplicate Word and Attention version `20261214120000` before applying migrations. This change leaves `20261214120000_retire_eagle_eye_tally.sql` and ordering untouched.
- Carry Eagle Eye (`symscan`) and Tally (`countup`) into the combined RETIRED_TYPES and the sorted, deduplicated retired array in the public.game_retirement singleton. Preserve Word and every earlier retirement. Set star_total to three times the combined eligible live count. The Attention-only 23 retired, 81 live and 243 stars cannot be copied blindly.
- Keep the four live Attention IDs `pairmatch`, `maze`, `spotdiff` and `bomb`, the Attention minimum of four and the four-game Score Attack and Category Cup coverage. Regenerate live score rows after integration. Preserve stars, bests, completions and historical rounds.
