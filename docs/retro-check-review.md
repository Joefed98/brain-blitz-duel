# Draft #742 • Outstanding checks and approval decisions

**Review only. No existing check, assertion, fixture or oracle was edited.** These proposals concern the current production stamps Hover 14, Breaker 15 and Blockzone 5. The opt-in Hover 15 prototype is excluded. An eventual rollout will need its own stamp review. Line numbers and deletions below were matched verbatim against [5cad51c0b](https://github.com/Joefed98/brain-blitz-duel/tree/5cad51c0ba11c94d9038cc146c914c0896a275d4). The same check sources are present in this revision.

## Failure inventory

| Check | Failed | Cause and proposed review |
| --- | ---: | --- |
| hover-ladder-check | 3 | Help and practice metadata still expect 13, generation expects 12. Group A. |
| hover-standard-check | 3 | Room and help revisions still expect 13, practice uses the old source spelling for 12. Group A. L152 is a dependent change when the shared entry moves. |
| hover-x200-check | 3 | Same three sources. Keep the expansion and older play assertions. Group A. |
| breaker-ladder-check | 4 | Band, generated practice revision, intro renderer and serialized stamp expect 14. Group A. |
| breaker-overcharge-check | 6 | Two current metadata expectations and four historical seed comparisons, one per difficulty. Groups A and B. |
| breaker-standard-check | 2 | Practice and band revision expect 14. Group A. |
| blockfall-check | 1 | Current room revision expects 4. Keep the revision 1 identity assertion. Group A. |
| blockfall-ladder-check | 1 | Combined Normal band and practice revision. Group A. |
| arcade-standard-check | 7 | Three deals, three live bands and the Blockzone spec disagree with the old entries. Its roster also has to move with those entries. Group A and the proof safeguards below. |
| retro-overhaul-check | 2 | Breaker generator and help expect 14. Group A. |
| arcade-play-check | 4 games | Hover, Breaker, Meteor and Pinball use the available portrait slot. Blockzone passes. Group C. |

The 32 failures count assertion executions. One line can run once per level. Some roster entries agree with one another today and need to move together. The same portrait assertion failed for each of four games at 375×667, 390×700, 390×844 and 430×932. The respective arenas measured 375×599, 390×632, 390×776 and 430×864. No other browser condition failed.

## Passing checks

| Scope | Checks |
| --- | --- |
| Hover | `hover-check`, `verify-hover` (400 historical revision 14 scores of 200), `hover15/verify.ts` (267 distinct surviving revision 15 proofs) |
| Pinball | `pinball-check`, `pinball-ladder-check`, `pinball-standard-check`, `pinball-90-check`, `pinball-joulz-check` |
| Meteor | `snake-ladder-check`, `snake-standard-check`, `snake-rev10-check`, `snake-rev12-check`, `snake-renderer-check` |
| Shared | `arcade-self-replay-check` (369 entries), `retro-redesign-proof` (495 perfect runs and 58 unchanged legacy results), `retro-bounds`, `portrait-bounds` (552,288 samples, maximum 1.95 px), `design-lint-check`, `tsc --noEmit` and a separate TypeScript pass covering the new offline trial files |

## Group A • Current production revisions

29 lines. Treat the central roster, per-game entries and dependent Hover L152 as one decision. The standard entries must continue running their original perfect methods. Run the independent current-stamp proofs alongside them as described in Group D. Existing inline historical comments are shown in the original text. No prior approval extends to these proposed lines.

### [scripts/hover-standard-check.ts · L138](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-standard-check.ts#L138)

Expect Hover 14 in rooms while still requiring the original standard to be revision 10.

```diff
-  ok(HOVER_REV_STANDARD === 10 && generateHover().hoverRev === HOVER_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */, "rooms deal hoverRev 13 (hoverRev 12's play with Overcharge); hoverRev 12 (D5: hoverRev 11's play on fitted lines)"); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  ok(HOVER_REV_STANDARD === 10 && generateHover().hoverRev === 14, "rooms deal hoverRev 14 (zoomed course)");
```

### [scripts/hover-standard-check.ts · L140](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-standard-check.ts#L140)

Read the actual Hover practice generator’s zoom constant instead of the fitted revision 12.

```diff
-  ok(/hoverRev: HOVER_REV_FIT \}\) satisfies HoverPuzzleData/.test(stage), "practice deals hoverRev 12"); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  ok(/hoverRev: HOVER_REV_ZOOM \}\) satisfies HoverPuzzleData/.test(stage), "practice deals hoverRev 14");
```

### [scripts/hover-standard-check.ts · L141](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-standard-check.ts#L141)

Match the live Hover help stamp to 14 and keep the fitted curve identity check.

```diff
-  ok(LIVE_BANDS.hover.rev === HOVER_REV_OVERCHARGE && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "LIVE_BANDS lists hoverRev 13 on hoverRev 12's core line"); /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  ok(LIVE_BANDS.hover.rev === 14 && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "LIVE_BANDS lists hoverRev 14 on hoverRev 12's core line");
```

### [scripts/hover-standard-check.ts · L152](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-standard-check.ts#L152)

Match the standard entry to 14, retaining the 200-point sum. This depends on the entry change at hover.ts line 47.

```diff
-  ok(STANDARD.stamp === HOVER_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && STANDARD.parts.reduce((a, p) => a + p.max, 0) === 200, "the standard module lists parts summing to 200"); // Changed with Joe's approval, 27 Nov 2026 (D5's hoverRev 12)
+  ok(STANDARD.stamp === 14 && STANDARD.parts.reduce((a, p) => a + p.max, 0) === 200, "the standard module lists parts summing to 200");
```

### [scripts/hover-x200-check.ts · L160](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-x200-check.ts#L160)

Expect room revision 14 while retaining the explicit revision 9 expansion anchor.

```diff
-  ok(generateHover().hoverRev === HOVER_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): hoverRev 13, hoverRev 12's play with Overcharge */ && HOVER_REV_EXPAND === 9, "rooms deal hoverRev 13 (hoverRev 12 with Overcharge: hoverRev 9's play on the standard, starting shielded, fitted lines)"); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  ok(generateHover().hoverRev === 14 && HOVER_REV_EXPAND === 9, "rooms deal hoverRev 14 (zoomed course)");
```

### [scripts/hover-x200-check.ts · L162](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-x200-check.ts#L162)

Verify that practice uses the zoom stamp. Keep the historical revision 10 to 9 play mapping.

```diff
-  ok(/hoverRev: HOVER_REV_FIT \}\) satisfies HoverPuzzleData/.test(stage) && playRevOf("hover", HOVER_REV_STANDARD) === HOVER_REV_EXPAND, "practice deals hoverRev 12 (hoverRev 10 is hoverRev 9's play)"); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  ok(/hoverRev: HOVER_REV_ZOOM \}\) satisfies HoverPuzzleData/.test(stage) && playRevOf("hover", HOVER_REV_STANDARD) === HOVER_REV_EXPAND, "practice deals hoverRev 14 (hoverRev 10 is hoverRev 9's play)");
```

### [scripts/hover-x200-check.ts · L167](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-x200-check.ts#L167)

Require revision 14 in the help registry without changing its score curve.

```diff
-  ok(LIVE_BANDS.hover.rev === HOVER_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "the help reads the dealt revision's curve (hoverRev 10's core, on hoverRev 11)"); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  ok(LIVE_BANDS.hover.rev === 14 && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "the help reads the dealt curve for hoverRev 14");
```

### [scripts/hover-ladder-check.ts · L118](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-ladder-check.ts#L118)

Require the new live Hover revision while still checking the revision 12 band curve.

```diff
-  ok(LIVE_BANDS.hover.rev === HOVER_REV_FIT + 1 && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "LIVE_BANDS names hoverRev 13 (hoverRev 12's play with Overcharge) and its core line"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(LIVE_BANDS.hover.rev === 14 && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "LIVE_BANDS names hoverRev 14 (zoomed course) and its core line");
```

### [scripts/hover-ladder-check.ts · L119](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-ladder-check.ts#L119)

Read revision 14 in the serialized practice stamp, which previously named 13.

```diff
-  ok(/hoverRev=13\b/.test(PRACTICE_STAMPS.hover ?? ""), `practice stamps name hoverRev 13 (${PRACTICE_STAMPS.hover})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(/hoverRev=14\b/.test(PRACTICE_STAMPS.hover ?? ""), `practice stamps name hoverRev 14 (${PRACTICE_STAMPS.hover})`);
```

### [scripts/hover-ladder-check.ts · L120](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-ladder-check.ts#L120)

Require the practice definition to generate 14 instead of the older default 12.

```diff
-  ok((hoverPuzzle.generate() as unknown as { hoverRev: number }).hoverRev === HOVER_REV_FIT, "practice's definition deals hoverRev 12");
+  ok((hoverPuzzle.generate() as unknown as { hoverRev: number }).hoverRev === 14, "practice's definition deals hoverRev 14");
```

### [scripts/breaker-ladder-check.ts · L129](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-ladder-check.ts#L129)

Check the current Breaker help stamp without changing the revision 13 curve.

```diff
-  ok(LIVE_BANDS.breaker.rev === BRK_REV_LADDER + 1 && LIVE_BANDS.breaker.curve === BRK_V13_BAND_CURVE, "LIVE_BANDS reads brkRev 14 and brkRev 13's core line");
+  ok(LIVE_BANDS.breaker.rev === 15 && LIVE_BANDS.breaker.curve === BRK_V13_BAND_CURVE, "LIVE_BANDS reads brkRev 15 and brkRev 13's core line");
```

### [scripts/breaker-ladder-check.ts · L130](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-ladder-check.ts#L130)

Require practice to deal the smooth-paddle stamp 15.

```diff
-  ok((breakerPuzzle.generate() as any).brkRev === BRK_REV_LADDER + 1, "the practice definition deals brkRev 14");
+  ok((breakerPuzzle.generate() as any).brkRev === 15, "the practice definition deals brkRev 15");
```

### [scripts/breaker-ladder-check.ts · L131](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-ladder-check.ts#L131)

Check that the intro still uses the same renderer factory with the live smooth-paddle stamp.

```diff
-  ok(/breakerArtGameFor\(BRK_REV_OVERCHARGE\)/.test(readFileSync("src/puzzles/breaker.tsx", "utf8")), "the intro still is drawn on brkRev 14");
+  ok(/breakerArtGameFor\(BRK_REV_SMOOTH\)/.test(readFileSync("src/puzzles/breaker.tsx", "utf8")), "the intro still is drawn on brkRev 15");
```

### [scripts/breaker-ladder-check.ts · L132](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-ladder-check.ts#L132)

Require the serialized practice stamp to name Breaker 15.

```diff
-  ok(/brkRev=14\b/.test(PRACTICE_STAMPS.breaker ?? ""), `the practice stamps name brkRev 14 (${PRACTICE_STAMPS.breaker})`);
+  ok(/brkRev=15\b/.test(PRACTICE_STAMPS.breaker ?? ""), `the practice stamps name brkRev 15 (${PRACTICE_STAMPS.breaker})`);
```

### [scripts/breaker-standard-check.ts · L123](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-standard-check.ts#L123)

Match the Breaker practice generator, keeping the old standard-room pin separate.

```diff
-  ok((breakerPuzzle.generate() as { brkRev?: number }).brkRev === BRK_REV_CLEAR + 2, "practice's own generate deals brkRev 14 (brkRev 11 before the Retro overhaul)");
+  ok((breakerPuzzle.generate() as { brkRev?: number }).brkRev === 15, "practice's own generate deals brkRev 15 (brkRev 11 before the Retro overhaul)");
```

### [scripts/breaker-standard-check.ts · L124](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-standard-check.ts#L124)

Require Breaker 15 while retaining the straight-line curve and point assertions.

```diff
-  ok(LIVE_BANDS.breaker.rev === BRK_REV_CLEAR + 2 && LIVE_BANDS.breaker.curve === BRK_V13_BAND_CURVE && BRK_V13_BAND_CURVE.points.at(-1) === BRK_V11_BAND_CURVE.points.at(-1), "LIVE_BANDS names brkRev 14 and brkRev 13's straight line");
+  ok(LIVE_BANDS.breaker.rev === 15 && LIVE_BANDS.breaker.curve === BRK_V13_BAND_CURVE && BRK_V13_BAND_CURVE.points.at(-1) === BRK_V11_BAND_CURVE.points.at(-1), "LIVE_BANDS names brkRev 15 and brkRev 13's straight line");
```

### [scripts/retro-overhaul-check.ts · L582](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/retro-overhaul-check.ts#L582)

Require room stamp 15 while retaining the revision 12 versus 11 relationship.

```diff
-  ok((generatePuzzle("breaker") as any).brkRev === BRK_REV_CLEAR + 2 && BRK_REV_CLEAR === BRK_REV_STD + 1, "breaker: rooms deal brkRev 14 (brkRev 12 two below it)"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
+  ok((generatePuzzle("breaker") as any).brkRev === 15 && BRK_REV_CLEAR === BRK_REV_STD + 1, "breaker: rooms deal brkRev 15 (brkRev 12 three below it)");
```

### [scripts/retro-overhaul-check.ts · L586](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/retro-overhaul-check.ts#L586)

Require the help stamp to match the new Breaker room deal.

```diff
-  ok(LIVE_BANDS.breaker.rev === BRK_REV_CLEAR + 2, "breaker: the help reads brkRev 14"); // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
+  ok(LIVE_BANDS.breaker.rev === 15, "breaker: the help reads brkRev 15");
```

### [scripts/breaker-overcharge-check.ts · L74](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-overcharge-check.ts#L74)

Only the live help assertion advances to 15. The historical comparison stays on 14.

```diff
-ok(LIVE_BANDS.breaker!.rev === BRK_REV_OVERCHARGE, "LIVE_BANDS lists brkRev 14");
+ok(LIVE_BANDS.breaker!.rev === 15, "LIVE_BANDS lists brkRev 15");
```

### [scripts/breaker-overcharge-check.ts · L75](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-overcharge-check.ts#L75)

Only the serialized live practice stamp advances to 15.

```diff
-ok(/brkRev=14\b/.test(PRACTICE_STAMPS.breaker ?? ""), `the practice stamps follow (${PRACTICE_STAMPS.breaker})`);
+ok(/brkRev=15\b/.test(PRACTICE_STAMPS.breaker ?? ""), `the practice stamps follow (${PRACTICE_STAMPS.breaker})`);
```

### [scripts/blockfall-check.ts · L158](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/blockfall-check.ts#L158)

Match the current Blockzone room stamp while retaining the revision 1 identity check.

```diff
-  ok(BLOCKFALL_REV === 1 && dealt.blockfallRev === BLOCKFALL_REV_OVERCHARGE, "deal: blockfallRev 1 keeps this deal; rooms now deal blockfallRev 4 (blockfallRev 2's play with Overcharge)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(BLOCKFALL_REV === 1 && dealt.blockfallRev === 5, "deal: blockfallRev 1 keeps this deal; rooms now deal blockfallRev 5 (back-to-back)");
```

### [scripts/blockfall-ladder-check.ts · L114](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/blockfall-ladder-check.ts#L114)

Require the current Blockzone stamp in both the band registry and practice metadata.

```diff
-  ok(LIVE_BANDS.blockfall.rev === 4 && PRACTICE_STAMPS.blockfall.includes("blockfallRev=4"), "Normal's stamp is blockfallRev 4, blockfallRev 2's play with Overcharge (LIVE_BANDS, practice stamps)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(LIVE_BANDS.blockfall.rev === 5 && PRACTICE_STAMPS.blockfall.includes("blockfallRev=5"), "Normal's stamp is blockfallRev 5, back-to-back (LIVE_BANDS, practice stamps)");
```

### [scripts/arcade-standard-check.ts · L46](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/arcade-standard-check.ts#L46)

Make the central roster agree with the new Breaker entry and room deal.

```diff
-  { type: "breaker", field: "brkRev", rev: 14, batch: "A" }, // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
+  { type: "breaker", field: "brkRev", rev: 15, batch: "A" },
```

### [scripts/arcade-standard-check.ts · L66](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/arcade-standard-check.ts#L66)

Make the central roster agree with the new Hover entry and room deal.

```diff
-  { type: "hover", field: "hoverRev", rev: 13, batch: "A" }, // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  { type: "hover", field: "hoverRev", rev: 14, batch: "A" },
```

### [scripts/arcade-standard-check.ts · L164](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/arcade-standard-check.ts#L164)

Make the central roster agree with the new Blockzone entry and room deal.

```diff
-  { type: "blockfall", field: "blockfallRev", rev: 4, batch: "Retro" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  { type: "blockfall", field: "blockfallRev", rev: 5, batch: "Retro" },
```

### [scripts/arcade-standard/blockfall.ts · L31](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/arcade-standard/blockfall.ts#L31)

Match Blockzone’s live standard spec, which is now 5. This declaration alone does not prove current gameplay.

```diff
-  rev: 4, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): Normal's play is blockfallRev 2's, the levels' 3's
+  rev: 5,
```

### [scripts/arcade-standard/blockfall.ts · L32](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/arcade-standard/blockfall.ts#L32)

Record 4 as the predecessor of 5. The checker still requires exactly one revision step.

```diff
-  before: 3, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  before: 4,
```

### [scripts/arcade-standard/breaker.ts · L31](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/arcade-standard/breaker.ts#L31)

Declare Breaker 15 in the live standard entry. The current perfect method still proves 14, so this alone is insufficient to verify 15.

```diff
-  rev: BRK_REV_OVERCHARGE, // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
+  rev: 15,
```

### [scripts/arcade-standard/hover.ts · L47](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/arcade-standard/hover.ts#L47)

Declare Hover 14 in the live standard entry. The current perfect method still proves 13, so this alone is insufficient to verify 14.

```diff
-  rev: HOVER_REV_OVERCHARGE, // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  rev: 14,
```

## Group B • Historical deal pin

One line. The assertion itself and both historical stamps remain intact. The live revision 15 bank has its own proof. Pinning this historical generator keeps the original 12 samples per difficulty on the original seed stream.

### [scripts/breaker-overcharge-check.ts · L68](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-overcharge-check.ts#L68)

Keep all four 12-of-12 assertions on revision 14 versus 13. The unpinned selector now deals revision 15 from a different bank. Leave the comparison side on breakerPreOvercharge and retain the identical-seed requirement.

```diff
-    const now = withSeededRandom(9100 + n, () => generatePuzzle("breaker", opts as never)) as unknown as { seed: number; brkRev: number };
+    const now = withSeededRandom(9100 + n, () => withDealOptions({ pins: ["breakerPreSmooth"] }, () => generatePuzzle("breaker", opts as never))) as unknown as { seed: number; brkRev: number };
```

## Group C • Shared portrait assertion, separate approval

### [scripts/arcade-play-check.ts · L700](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/arcade-play-check.ts#L700)

The current assertion requires a uniform world ratio in every case. The existing CSS container query fills the entire slot at height/width from 1.5 through 2.2 inclusive. Assert both dimensions against the measured slot for the four current practice games inside those bounds. Retain the fixed-world test verbatim on the other branch, including turned layouts. Keep overflow, centring, timer, header, touch, fill and maximum-fit checks. This proposal depends on the shared aspect investigation and makes no CSS change. The check is for current practice, so this would deliberately fail if the expected responsive marker disappeared.

```diff
-    if (Math.abs(arena.h - (arena.w * ah) / aw) > (m.turned ? 2.5 : 1)) problems.push(`${at}: arena ${arena.w.toFixed(1)}x${arena.h.toFixed(1)} is not the ${aw}:${ah} world aspect${m.turned ? " (turned)" : ""}`);
+    const portrait = !m.turned && !inArena &&
+      (game === "hover" || game === "breaker" || game === "pinball" || game === "snake") &&
+      2 * slot.h >= 3 * slot.w && 5 * slot.h <= 11 * slot.w;
+    if (portrait) {
+      if (Math.abs(arena.w - slot.w) > 1 || Math.abs(arena.h - slot.h) > 1)
+        problems.push(`${at}: portrait arena ${arena.w}x${arena.h} must fill ${slot.w}x${slot.h}`);
+    } else {
+      if (Math.abs(arena.h - (arena.w * ah) / aw) > (m.turned ? 2.5 : 1)) problems.push(`${at}: arena ${arena.w.toFixed(1)}x${arena.h.toFixed(1)} is not the ${aw}:${ah} world aspect${m.turned ? " (turned)" : ""}`);
+    }
```

## Group D • Proof coverage and unapproved alternatives

No proof-input replacement or oracle edit is requested. In particular, the nine earlier fixture substitutions and the two Blockzone changes remain withdrawn. Keep the historical checks unchanged and run the additional existing command `bun scripts/retro-redesign-proof.ts` in verification mode. It independently verifies the current simulations and preserves 58 legacy digests. It does not establish the prototype's survival condition. Use [the prototype investigation](retro-hover15.md) for that.

| Original proof kept | Additional independent coverage |
| --- | --- |
| `scripts/arcade-standard/hover.ts` L26, L29–39 and L55–61 retain witness zero, original taps and its revision 13 server replay. The standard check still reads its first perfect run. | 83 Hover 14 perfect server results. A separate Hover 15 trial replays candidate inputs and rejects every crash for qualification. |
| `scripts/arcade-standard/breaker.ts` L26 and L42–46 keep the original compressed run, embedded revision, seed, raw decoder and flagged check. The revision 14 versus 13 deal comparison keeps all 48 samples through Group B. | 400 Breaker 15 perfect server results, including all four levels. |
| `scripts/arcade-standard/blockfall.ts` L38 still calls `blockfallOracleRun(seed, 4)` on all four seeds. `scripts/blockfall-oracle.ts` L26 keeps its original horizon. Its score, parts and low-stack assertions remain intact. | 12 Blockzone 5 perfect server results across all four levels. The separate `retro-blockzone-proof.ts` sweep remains available. |
| Original self-replay order and all old fixture data remain intact. | The current list still ends with the existing #742 additions. No new line is applied for the opt-in prototype. |

For a future production decision, the additional work includes a separate deal era, an explicit revision 15 eligibility manifest and an appended self-replay case. None belongs in the current production-number proposal. The command above must continue to run without generation flags. No proposed line has been installed or used to claim a green check.
