> See the [subsequent three-way visual review](visual-review.md) for the current screens and measured comparisons. The two-way sheets below document f6a5898b1.

# Number review · draft #733

Work continued from e13615991. The comparison source is gallery #717 at d86ae9f44. The PR ref, branch, commits and repository handovers were available. GitHub did not expose the PR conversation to this session.

## Visual review

Open the sheets at native size. Each puts the gallery on the left and the running practice screen on the right. The upper rows use 390×844 and the lower rows 375×667. Each size covers introduction, Easy, Expert, controls, motion, win, timeout and both reveals. The gallery only supplies play and finish scenes. Normal is the reference for the intro and controls, and the corresponding finish is the reference for each reveal. The headers say which reference was used.

Chromium captures use the practice harness, seed 41, the app's own stages and grading, a simulated deadline for partial attempts and no live network. Motion is sampled in still frames, so effects and overlays are at different points in their transitions. Mockups use illustrative deals. The shared clock, frame, result tabs and short-screen fallback remain in force. These are viewport checks without physical phone coverage.

| Comparison | Inspection and changes |
| --- | --- |
| [Exact R2](../../screenshots/number-redesign-dec-2026/target-mockup-sheet.png) | Larger target, badge clearance, long-number sizing and keyboard selection by visible rack position. The intro shows the operator between the two picks. |
| [Ballpark R2](../../screenshots/number-redesign-dec-2026/numline-mockup-sheet.png) | Vertical example and ruler, less competition between zero and crowded labels, consistent decimal feedback. The compact layout retains the expression and Place button. |
| [Integer Pyramid R5](../../screenshots/number-redesign-dec-2026/numpyramid-mockup-sheet.png) | Increased cell text size. Checked the full Expert tray and short-screen row spacing. Dense deals keep all pieces visible. |
| [Counterweight R2](../../screenshots/number-redesign-dec-2026/balance-mockup-sheet.png) | Invalid selection guidance uses the figure subtitle or compact fallback. It stays clear of the beam, hang counts and tray. |
| [Kakuro R2](../../screenshots/number-redesign-dec-2026/kakuro-mockup-sheet.png) | Checked notes, digit replacement and clearing. Compact controls reserve space for Notes and Clear, with run status when the full figure cannot fit. |
| [Checkout R3](../../screenshots/number-redesign-dec-2026/checkout-mockup-sheet.png) | Dart chips show the score equation. Aim and release, remaining score and finishing ring replace stale Throw instructions. Stray releases cannot add darts. |

## Competitive and scoring review

New Exact, Ballpark and Counterweight deals carry `numberClockRev=1` and separate practice signatures. Stored puzzles keep their existing scoring paths. Exact and Counterweight used to send 400 ms before the deadline. New deals use the shared deadline and draft. Early valid finishes still lock immediately. Other stage transitions were reviewed for motion-dependent waits. Shorter post-verdict effects cannot reopen the controls.

* **Ballpark** previously allowed two 900 ms holds with reduced motion versus two 1,500 ms holds. Both now use the same persisted deadline per line and the last placement submits immediately. Reduced motion skips travel. Touch probes at 1,499 and 1,500 ms on each transition checked the lock and one 15-placement submission. A timeout mid-drop keeps the correct line. New deals normalize binary error at 12 decimal places before band comparisons. Tested ±1 placement unit around bullseye (≤1.5%), full (≤4% Easy, ≤3% otherwise), zero (≥25% Easy, ≥20% otherwise) and wild (≥25%). The live band, server facts, grade and reveal agree. Older puzzles retain binary comparisons, including the 5150 midpoint case.
* **Exact** awards up to 20 par points averaged over the targets and 30 speed points on a 150 finish. A used intermediate can be the closest result. The win previously showed only the last bonus. Verified the two Hard and three Expert racks, incomplete prefixes, slash-separated answers and advance after a hit. The generic simulated player now follows successive racks and includes the 1.1 s transition. Multi-rack deals reuse the shortest routes established by generation, avoiding a second exhaustive search at room start.
* **Integer Pyramid** checks legal sums and unique solutions after the decoy change. Seeded legal completions across all four levels reached 200 and revealed all boards correct. Wrong stones and partial progress remain distinct from a finish.
* **Counterweight** checks legal placement, torque, hang limits and hang-count suffixes. Touch exercised hanging, moving and returning a weight. The server counts balanced scales and compares hangs with the tray minimum.
* **Kakuro** notes stay local. Tested touch and keyboard notes, digit entry, overwrite and clear. Checked encoded grids against server and reveal counts. Locked controls reject edits.
* **Checkout** checked legal routes, exact finishes, bust rules, fewest darts and big finishes. A solved board locks during advance. Joined board answers were replayed and compared with revealed verdicts.

## Difficulty and zero scores

These are seeded simulations across 96 deals at each level, in Easy / Normal / Hard / Expert order. They do not estimate real player success rates.

| Game | Mean points | Elite share at 200 (%) |
| --- | --- | --- |
| Exact | 198.4 / 144.7 / 74.1 / 41.0 | 100 / 100 / 54 / 27 |
| Ballpark | 167.2 / 105.6 / 73.0 / 55.8 | 91 / 92 / 90 / 82 |
| Integer Pyramid | 192.9 / 50.6 / 35.0 / 28.4 | 97 / 51 / 34 / 30 |
| Counterweight | 196.0 / 139.3 / 57.4 / 32.3 | 96 / 93 / 44 / 36 |
| Kakuro | 173.5 / 80.6 / 58.9 / 48.2 | 92 / 80 / 51 / 25 |
| Checkout | 175.6 / 64.1 / 41.0 / 21.6 | 100 / 100 / 56 / 27 |

Ballpark's Easy/Normal reversal fails the existing ladder requirement with the actual waits included. Pyramid and Checkout show large Easy to Normal drops. Partial work can score zero on Counterweight or Checkout until a whole scale or board is solved. Ballpark wild misses cost one point and blank submissions scored zero throughout. No difficulty, penalty or award tuning was made.

## Merge Captain

Keep Operator (`equation`) and Brimful (`measure`) in the combined catalogue's `RETIRED_TYPES`. Exclude both from new pools while keeping historical lookup and replay. Reconcile `supabase/migrations/20261214130000_retire_operator_brimful.sql` with the other category migrations. Union the IDs into `public.game_retirement` and deduct three stars only for each newly retired ID. Check the mirror and badge totals against the combined catalogue after deduplication. Preserve earned stars, bests, challenge completions and saved rounds. Combined totals, migration ordering and application belong to Merge Captain. This pass changed neither the list nor the migration.

## Verification and release gates

Focused runs with Bun, with names below matching `scripts/<name>.ts`. No full laptop suite or deployment.

* Passed `number-completion-check` (72 seeded deals, four levels, round-trip clocks, submitted answers, room and practice grading, blanks, exact prefixes and boundary probes), `number-input-check` (Chromium, both motion settings, Kakuro touch and keyboard, Counterweight touch), `number-redesign-check` (297), `standard-number-check` (963), `number-depth-check` (15,003 including 1,004 stored answers), `number-ballpark-bulls-check` (19), `practice-bests-check` (519), `number-pyramid-check` (1,600 pyramids) and `number-pyramid-partial-check` (16).
* Passed `number-levels-balance-target-check` (174 after correcting the redundant Exact search that exceeded its time budget), `number-levels-checkout-kakuro-check`, `number-levels-equation-pyramid-check`, `number-levels-measure-numline-check`, `number-overhaul-balance-target-check`, `number-overhaul-checkout-kakuro-check` and `number-overhaul-equation-pyramid-check`.
* Passed `number-demos-check --no-browser` for three recordings. The existing five pending recordings (all live Number games except Kakuro) still depend on the shared intro frame. The sheets show the intro fallback where applicable.
* Passed project `tsc --noEmit` before the final Kakuro performance edit, then a focused strict TypeScript check including that module and Vite's client declarations. Repeated the completion and redesign checks after that edit.
* `deal-identity-check --part=32/32` passed all four signature assertions. The broad cross-category run hit its 300 s cutoff after the live digest and several historical variants. Full cross-category identity remains unverified.
* **Blocked** on `number-levels-ladder-check`. The initial combined run hit its time limit. Targeted runs completed the remaining games and reproduced Ballpark's single Easy/Normal failure. Leave the difficulty decision to Joe.
* **Blocked** on `number-overhaul-measure-numline-check` (867 passed, four linked failures). The [only pending proposal](check-changes.md) moves the intentional miss beyond the inclusive 3% boundary. No existing assertion was changed in this pass.
* Passed `kakuro-check` after optimizing the generator. Initial maxima were 571.9 and 754.9 ms against 400 ms. An intermediate optimization still took 467.2 ms under load and 556.6 ms alone. The final search uses dense candidate arrays, cached allowed digits and the existing stable run proof, and prunes impossible layout prefixes. Final median 5.4 ms, maximum 151.5 ms. Compared all 136 ordered layouts and the serialized boards, clues, grades and solutions for all 240 seeds with the original generator. Both comparisons were byte-identical.
