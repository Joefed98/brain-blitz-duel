# Merge Captain handover · Number · draft #733

The final polish is on `claude/redesign-number-dec-2026`, based on `45ba2ca32`. The verified commit ID is in the review message. Keep this PR in draft pending final review.

## Visual evidence

Each comparison shows Normal and Expert on seed 41. The left panels are the unmodified gameplay captures from [the preceding review](final-visual-review.md). The right panels are the revised practice build in Chromium at the specified CSS viewport. These are browser checks, without physical device testing.

| Game | 375×667 | 390×844 |
| --- | --- | --- |
| Counterweight | [375×667](../../screenshots/number-redesign-dec-2026/polish/balance-375x667.png) | [390×844](../../screenshots/number-redesign-dec-2026/polish/balance-390x844.png) |
| Kakuro | [375×667](../../screenshots/number-redesign-dec-2026/polish/kakuro-375x667.png) | [390×844](../../screenshots/number-redesign-dec-2026/polish/kakuro-390x844.png) |
| Exact | [375×667](../../screenshots/number-redesign-dec-2026/polish/target-375x667.png) | [390×844](../../screenshots/number-redesign-dec-2026/polish/target-390x844.png) |
| Checkout | [375×667](../../screenshots/number-redesign-dec-2026/polish/checkout-375x667.png) | [390×844](../../screenshots/number-redesign-dec-2026/polish/checkout-390x844.png) |
| Integer Pyramid | [375×667](../../screenshots/number-redesign-dec-2026/polish/numpyramid-375x667.png) | [390×844](../../screenshots/number-redesign-dec-2026/polish/numpyramid-390x844.png) |

- Counterweight restores stand height with a higher pivot and more room below the beam. Chain length still accounts for full tilt and the hung weight. The rack, weight sizes and peg positions are unchanged.
- Kakuro moves the board, suggestions and keypad up together. Exact raises only the brass display.
- Checkout shifts the finish ring towards green, keeping aim feedback distinct. Integer Pyramid uses warmer cream stone faces. Neither change affects geometry.
- Ballpark is unchanged. The previous [completion report](completion.md) covers gameplay corrections, historical grading, revision handling and the broader verification record.

## Open checks and release decisions

`number-levels-ladder-check numline` passed 11 checks and failed one. The elite full-score share was 91% on Easy and 92% on Normal. Joe has deferred balancing until after deployment. Leave the bands and ladder assertion intact.

`number-overhaul-measure-numline-check` passed 867 checks and has four linked failures. Exactly 3% is inside Normal's full-credit band. The intended miss therefore selects the wrong line for the test's subsequent verdict, tab, marker and label expectations. Joe's explicit approval is still required for the following [pending correction](check-changes.md) in `scripts/number-overhaul-measure-numline-check.ts`. Apply it to the test only after approval. The completion check covers the inclusive boundary.

```diff
-  // Ballpark: line 1 exact, line 2 every marker 3 % off, line 3 two placed.
+  // Ballpark: line 1 exact, line 2 every marker 4 % off, line 3 two placed.
-    const off = (t: number) => (t > 5000 ? t - 300 : t + 300);
+    const off = (t: number) => (t > 5000 ? t - 400 : t + 400);
-    ok(rows.length === 5 && rows.every((r) => /3\.0% off/.test(r.textContent ?? "")), `Ballpark ${label}: each number says how far off it was (${rows.map((r) => r.textContent).join(" | ")})`);
+    ok(rows.length === 5 && rows.every((r) => /4\.0% off/.test(r.textContent ?? "")), `Ballpark ${label}: each number says how far off it was (${rows.map((r) => r.textContent).join(" | ")})`);
```

## Shared dependencies

On a 200-point reveal, `AnswerReveal.tsx` calls `heroGrand`. The absolute 64-pixel `.reveal-band-hero` lane in `src/polish-layout/reveal-screen.css` can briefly put the moving Captain over the points caption or bonus text. The overlap clears after the three-second lap. Coordinate any change with the shared reveal owner. Number's gold win text already occupies its own counter space. Five intro recordings still await the shared intro frame, with the existing fallback in use.

## Catalogue and migration

Keep Operator (`equation`) and Brimful (`measure`) in the combined catalogue's `RETIRED_TYPES`. Exclude both from new pools while keeping historical lookup and replay. Reconcile `supabase/migrations/20261214130000_retire_operator_brimful.sql` with the other category migrations. Union the IDs into `public.game_retirement` and deduct three stars only for each newly retired ID. Check the mirror and badge totals against the combined catalogue after deduplication. Preserve earned stars, bests, challenge completions and saved rounds. Combined totals, migration ordering and application belong to Merge Captain. This pass changed neither the list nor the migration.

## Final focused verification

- Project TypeScript check (`tsc --noEmit`) and the Chromium practice bundle build passed.

- Inspected 20 updated gameplay screens at 375×667 and 390×844. At maximum tilt (16°), the eight- and ten-notch layouts retain clearance above the notch controls and below the weights. The tall Normal pivot moved up 33 CSS pixels and the foot moved down about 48. Kakuro's measured board widths remain 347 and 362, with digit keys 52×52 and 54×52. Exact's target moved up 7 and 19 pixels.
- Passed `number-input-check` on the practice bundle, covering Ballpark motion parity and single submission, touch and keyboard corrections in Kakuro, and Counterweight hang, move and return.
- Passed `number-redesign-check` (297), `number-completion-check` at all four levels and the three overhaul checks for balance/target, checkout/kakuro and equation/pyramid. The checkout/kakuro run preserved all 336 historical grades.
- No gameplay, timing, generation, scoring, revision, retirement, historical fixture, existing assertion or lockfile changes. No full laptop suite, merge or deployment.

The two Ballpark checks above remain red. The 3% test edit needs Joe's decision. The ladder finding is deferred. No additional Number-specific release blocker surfaced in the targeted checks.
