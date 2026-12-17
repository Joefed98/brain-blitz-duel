# Attention review for draft #732

Each gallery compares the signed-off #719 mockup, the reviewed build (`4a2ed2aaa` for Labyrinth and Double Take, `14dff36ca` for the other two) and the revision for visual review. Both phone sizes include Easy, Expert, win and loss. The player screens links retain the earlier instruction and result evidence.

| Game | Design comparison | Player screens |
|---|---|---|
| Labyrinth | [Boards and finishes](../screenshots/redesign-dec-2026/attention/review/maze.jpg) | [Hard and Expert, keyed routes, stored walks and input](../screenshots/redesign-dec-2026/attention/review/maze-screens.jpg) |
| Matchmaker | [Boards and finishes](../screenshots/redesign-dec-2026/attention/review/pairmatch.jpg) | [Instructions and awards](../screenshots/redesign-dec-2026/attention/review/pairmatch-screens.jpg) |
| Double Take | [Boards and finishes](../screenshots/redesign-dec-2026/attention/review/spotdiff.jpg) | [Painted differences and result](../screenshots/redesign-dec-2026/attention/review/spotdiff-screens.jpg) |
| Bomb Defusal | [Boards and finishes](../screenshots/redesign-dec-2026/attention/review/bomb.jpg) | [Clue key and result](../screenshots/redesign-dec-2026/attention/review/bomb-screens.jpg) |

## Final Labyrinth and Double Take review

The revised Chromium captures cover all four levels, Normal win and loss, and an extra Easy walk past par at both sizes. All 26 passed the geometry checks for clipping and control overlap. Hard used reduced motion. The galleries show Easy, Expert and the finishes. The win and loss frames use the gallery hooks to isolate the board animation, so the clock can still show time remaining. The additional Labyrinth Buzzer row shows actual Normal practice timeouts after ten moves in both builds, with the same #719 loss reference. The shared tally fades in and out over the board, so overlay visibility varies by capture.

- Labyrinth uses a centred 24 px line with a decorative divider. Help explains that par is a target. Keyboard input took seed 41 from the start to 66 moves on a par of 64. The extra row uses the approved Easy reference because #719 has no dedicated over-par frame. “Time’s up” replaces the gate information at timeout. The Easy practice clock ran for 60 seconds and the submission recorded 0 ms remaining with “Time’s up” visible. Maze dimensions and control positions stay fixed.
- Double Take uses a 13 px label on a 101×32 px face centred on Misses. The button measures 101×44 px. Its centre aligned with the counter to within one CSS pixel. A touch 2 px below the top edge of the active button advanced to Picture 2/2. The gap between pictures remains 6 px. The final Done control retains its previous size. Rechecked the 44 px difference targets at both new panel sizes.

| Measurement in CSS pixels | 390×844 reviewed → revised | 375×667 reviewed → revised |
|---|---:|---:|
| Labyrinth board | 366×631 → 366×631 | 351×454 → 351×454 |
| Double Take picture with Next picture, each | 366×336 → 366×340 | 351×247 → 351×251 |

The targeted rerun covered the Attention replay proof, historical deal and grade comparisons, Standard Attention, design lint against `4a2ed2aaa` and TypeScript diagnostics for the three changed TS/TSX files. No gameplay versions, scoring, timing, storage, migrations, shared frame styles or existing checks changed in this pass.

## Earlier layout and typography review at `4a2ed2aaa`

The before and revised columns show seed 41. Reassembling the original screenshots reproduced all four reviewed JPEGs byte for byte. The revised captures use Chromium at the same viewport sizes. Win and loss use Normal deals and the gallery finish hooks. The separate gameplay runs below cover grading and storage.

The stage publishes its count on the existing goal line. The label and value use one centred 24 px line. Double Take uses two centred 20 px counts. Only the four redesigned boards select the local typography. The header, frame implementation and shared backdrop are unchanged.

| Measurement in CSS pixels | 390×844 before → revised | 375×667 before → revised |
|---|---:|---:|
| Matchmaker Expert card, all 56 visible | 48×70 → 48×83 | 46×48 → 46×61 |
| Last card bottom / statistics top | 768 / 794 → 782 / 794 | 591 / 617 → 605 / 617 |
| Labyrinth board | 366×529 → 366×631 | 351×352 → 351×454 |
| Double Take picture, each | 366×332 → 366×336 | 351×243 → 351×247 |
| Double Take first picture top | 98 → 90 | 99 → 91 |
| Bomb Defusal Easy clue height | 75 → 104 | 61 → 65 |
| Bomb Defusal Expert clue height | 61 → 68 | 49 → 52 |

- Checked all four levels, plus win and loss, at both sizes for each game. The 48 captures passed counter centring, text width, board and control bounds, and interactive overlap checks. Measured buttons and touch surfaces were at least 44 px in both dimensions.
- Labyrinth fits the SVG view box to the inner touch grid. The former denominator was keyed par. Double Take keeps a 6 px gap and uniform scale. Both canvas heights matched their visible bounds. Checked the 44 px squares against other possible differences at both sizes.
- Bomb Defusal version 3 icon rules identify buttons by letter. Red A and blue B are presentation colours across clues, controls, accessible names and reveal. Older colour-dependent text rules retain the dealt colours. Puzzle data, answers and grading stay unchanged.
- The timer is horizontal at both Easy sizes and for seven wires at 390×844. A 375×667 seven-wire case needs the side timer to preserve readable cards and 44 px wire bands. Checked 400 deals at both sizes.
- Merge Captain retains the shared backdrop and retirement migration decisions below. This draft is awaiting visual review.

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

## Browser evidence from the accepted gameplay pass

Chromium emulated the two phone viewports. The local harness fed player answers to the server grader and reloaded the result for display. These are Normal seed 41 runs.

| Game | Input | Score on submit and replay |
|---|---|---:|
| Labyrinth | Arrow keys, 122 steps | 197 |
| Labyrinth | Touch, timeout after 104 of 122 steps | 101 |
| Matchmaker | Space and touch, 15 pairs in 30 flips | 200 |
| Double Take | Touch, 12 differences, no misses, hidden bonus missed | 180 |
| Bomb Defusal | Touch and independent keyboard run, six correct wires | 200 |

Expert captures used reduced motion. Checked instructions and hints while the clock was active. Keyboard input marked a mirrored Double Take difference and early Done stayed disabled. A pixel comparison found visible changes for all 36 painted differences, including the previously invisible market moon, fish and camp lantern. Each changed region's centre mapped to its intended cell. See the layout and typography review above for updated dimensions.

These runs cover browser input, local persistence and rendered reveals. Physical devices, hosted database writes and the full laptop suite were outside this pass.

## Checks and integration

- Attention redesign preserved 48/48 historical deals and 3,426/3,426 grades. Standard Attention passed 166/166. Ladder samples passed for Double Take (300) and Matchmaker (200).
- TypeScript, design lint against the reviewed head and 1,950 score rows passed. Existing Prettier findings remain in touched files. No existing check, assertion or historical fixture edits proposed.
- Merge Captain must resolve the duplicate Word and Attention version `20261214120000` before applying migrations. This change leaves `20261214120000_retire_eagle_eye_tally.sql` and ordering untouched.
- Carry Eagle Eye (`symscan`) and Tally (`countup`) into the combined RETIRED_TYPES and the sorted, deduplicated retired array in the public.game_retirement singleton. Preserve Word and every earlier retirement. Set star_total to three times the combined eligible live count. The Attention-only 23 retired, 81 live and 243 stars cannot be copied blindly.
- Keep the four live Attention IDs `pairmatch`, `maze`, `spotdiff` and `bomb`, the Attention minimum of four and the four-game Score Attack and Category Cup coverage. Regenerate live score rows after integration. Preserve stars, bests, completions and historical rounds.
