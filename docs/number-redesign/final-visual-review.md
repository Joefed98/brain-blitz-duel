# Number · final visual approval · draft #733

Each sheet shows **approved #717**, **081f12cec** and **proposed #733** from left to right. Open at original size and scroll through Easy, Normal, Expert, win and timeout. The first two columns are the original pixels from the [previous review](visual-review.md). Gallery deals are illustrative. Both practice builds use seed 41.

| Game | Short phone | Tall phone |
| --- | --- | --- |
| Ballpark R2 | [375×667](../../screenshots/number-redesign-dec-2026/final/numline-375x667.png) | [390×844](../../screenshots/number-redesign-dec-2026/final/numline-390x844.png) |
| Checkout R3 | [375×667](../../screenshots/number-redesign-dec-2026/final/checkout-375x667.png) | [390×844](../../screenshots/number-redesign-dec-2026/final/checkout-390x844.png) |
| Counterweight R2 | [375×667](../../screenshots/number-redesign-dec-2026/final/balance-375x667.png) | [390×844](../../screenshots/number-redesign-dec-2026/final/balance-390x844.png) |
| Integer Pyramid R5 | [375×667](../../screenshots/number-redesign-dec-2026/final/numpyramid-375x667.png) | [390×844](../../screenshots/number-redesign-dec-2026/final/numpyramid-390x844.png) |
| Exact R2 | [375×667](../../screenshots/number-redesign-dec-2026/final/target-375x667.png) | [390×844](../../screenshots/number-redesign-dec-2026/final/target-390x844.png) |
| Kakuro R2 | [375×667](../../screenshots/number-redesign-dec-2026/final/kakuro-375x667.png) | [390×844](../../screenshots/number-redesign-dec-2026/final/kakuro-390x844.png) |

Hard has its own proposed-build contact sheets at [375×667](../../screenshots/number-redesign-dec-2026/final/hard-375x667.png) and [390×844](../../screenshots/number-redesign-dec-2026/final/hard-390x844.png).

The settled results following the wins are also shown at [375×667](../../screenshots/number-redesign-dec-2026/final/settled-375x667.png) and [390×844](../../screenshots/number-redesign-dec-2026/final/settled-390x844.png).

## What changed and what limits the fit

Measurements are CSS pixels, short phone first. These are Chromium practice viewports with a local network harness and the game grader. The timeout driver advanced the clock on partial answers. The win driver played through the Normal stages. No physical phone was used.

- **Exact** gives distance its own line above the brass target. Moves and Par stay together, and the target index moves inside the display. The target measures 253×87 and 264×110. A six-tile opening needs two rows. The layout reserves that space as the available numbers shrink to one row so history and operators stay reachable.
- **Ballpark** centres the ruler between expression labels and error feedback. The face is 114 and 119 wide. Minor numerals paint over the placement marks with a light outline. Widening further would narrow the two label columns. The placement handle and counter stay separate from the feedback.
- **Counterweight** caps the chain at half the beam width and centres the instrument with clearance for maximum tilt. The wooden rack is 82 high and carries 60×72 weights. On the beam the notch pitch limits each weight's diameter. The ten-notch Expert beam has 36×44 hit areas at both widths. Ten 44-wide targets would need 440 pixels. Larger discs would collide on neighbouring pegs. The timeout reports which side is heavier without disclosing Expert torque.
- **Integer Pyramid** keeps the generated rows and decoys. The shelf can use more columns than the pyramid if it saves a row. In the Expert deal this fits seven loose stones across, with 45×46 and 47×56 targets. The six pyramid rows have 53×47 and 56×71 stones. Normal has five rows plus two shelf rows, compared with four plus one in the illustration. Tray height stays reserved after a placement.
- **Kakuro** retains the remaining sum, horizontal combination list, Notes and Clear. The square grid measures 347 and 362 across. The Expert white cells measured 48 and 50, and the digit keys measured 52×52 and 54×52. Rectangular deals have more room above the grid because cells stay square.
- **Checkout** keeps the circular face, scoring rings and aim geometry. The target grows on tall phones and space separates dart history from the controls. The board already reaches the usable width. Increasing its diameter vertically would distort the wedges. The win call moves from the bull to the score area.

## Finish sequence and shared integration note

Wins use gold and timeouts use coral in the counter's own space. The local result remains visible while the board is held. Reduced motion skips the gold glow animation. The shared timing, sounds and particles are unchanged.

The body-level layer created by `src/lib/fx/signature.ts` positions its logo and moment name against the whole game region. The previous Number bottom offset put that name on top of live button labels. The perfect-score stamp from the same file can then repeat the title above the score dial. The separate timeout tally in `src/lib/fx/finishMoment.ts` covers the player's board and can remain mounted briefly after the stage leaves. Number CSS hides the duplicate title and logo during the local result, and scopes tally suppression to these games' timeout layers. Ballpark already uses its own tally. A shared solution would need a reserved result location or a way to omit just the duplicate artwork while keeping the hold. No shared files changed.

One shared effect remains visible during the reveal. On a 200-point win, `AnswerReveal.tsx` calls `heroGrand` using `[data-hero-spot]`. The absolute `.reveal-band-hero` lane in `src/polish-layout/reveal-screen.css` runs across the foot of the score band. The moving Captain can briefly cross the points caption or bonus line. It clears after the three-second lap. This is separate from the gold finish title. Any change to that shared lane belongs with the integration owner.

## Verification

- Inspected seeded Easy, Normal, Hard and Expert states at both sizes. Captures use the same deal at both widths. The Easy pyramid is shown before its first move because the demonstration can complete the board.
- Sampled finish frames with `requestAnimationFrame` from the local result through the transition to reveal. Checked the result against the board and control bounds and checked for visible duplicate layers. The sheets show selected frames. A separate capture used the browser clock to sample Ballpark after the last drop. The post-win checks continued for at least 8.7 seconds so the score and shared celebration could settle.
- TypeScript and the practice bundle build passed. The Number redesign check passed all 297 checks. Completion, Ballpark bulls and the three Number overhaul checks for balance/target, equation/pyramid and checkout/kakuro passed. Browser input checks passed both 1,500 ms Ballpark holds in both motion modes, single submission, Kakuro touch and keyboard corrections, and Counterweight hang, move and return.

## Separate review items

The [difficulty simulation](completion.md) still has 91% Easy and 92% Normal elite full scores for Ballpark. The [exactly 3% assertion proposal](check-changes.md) remains pending Joe's approval. This visual pass changes neither the bands nor the existing assertions. No release handover has been issued.
