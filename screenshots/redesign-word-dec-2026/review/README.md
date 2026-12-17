# Word release review for draft #735

The starting point was `daf438871e3e04ca0a65e4fd943f4f18fb1e58bf`. The earlier sheets one directory up document that version. These sheets cover the follow-up.

## Phone comparisons

Open a comparison to see [gallery #716](https://github.com/Joefed98/brain-blitz-duel/pull/716) and the revised build side by side. From left to right the columns are gallery and build at 390×844, then gallery and build at 375×667. Both use Normal. The gallery illustrates moves already made. The builds show the initial deal for seed 1. The live frame keeps its goal line, clock and required controls, including Slider's locks.

Each states sheet shows the intro, opening board, graded answer and empty-run reveal. The larger phone is on top. The intro diagrams are examples. The answers use server inputs with a simulated clock, so the times on those screens are illustrative.

| Game | Gallery and build | States | Review notes |
| --- | --- | --- | --- |
| Swapword | [Compare](swapword.jpg) | [Screens](swapword-states.jpg) | The gold, teal and grey key stays below the lattice. |
| Slider | [Compare](slider.jpg) | [Screens](slider-states.jpg) | More room around the brass rims and shaded faces. Row locks stay aligned on the right. |
| Interlock | [Compare](interlock.jpg) | [Screens](interlock-states.jpg) | Separate the floating word from frame measurement. Centre two rows in the oak tray and fit taller grids to available height. |
| Roundabout | [Compare](roundabout.jpg) | [Screens](roundabout-states.jpg) | A compact dock leaves more height for letter squares on short phones. The wheel expands to spell. |
| Strikeout | [Compare](strikeout.jpg) | [Screens](strikeout-states.jpg) | Keep the strike count above the five rows. The hint has its own space above the keypad. |
| Nucleus | [Compare](nucleus.jpg) | [Screens](nucleus-states.jpg) | [Touch recharge sequence](recharge.jpg) shows seven spent discs, ABORIGINAL selected and the restored charges. |
| Forage | [Compare](forage.jpg) | [Screens](forage-states.jpg) | The example uses tile values. The intro now shows Words 170 and Board lit 30. |
| Lookout | [Compare](lookout.jpg) | [Screens](lookout-states.jpg) | The category and intended length clues remain public. The bonus stays hidden until earned. |

Chromium rendered the actual React components in an isolated local harness with the phone shell, puzzle frame, styles and Word assets. The harness bound stage checks to the server functions locally. Both sizes were inspected, including finish-effect previews. The tests below used separate stage inputs. The answer sheets are graded examples, including Forage's 112 and Roundabout's 170. They are not recordings of full matches. No authenticated route, physical device or production database was used.

## Input and replay evidence

- **Interlock** previously submitted at 99,600 ms on Easy. The stage used the Normal 100,000 ms minus 400. With the fix it sent nothing at 99,600 or 119,999 and submitted once at 120,000. The existing server already allowed that time. Easy, Normal, Hard and Expert use 120, 100, 90 and 70 seconds. Slider also lost the 400 ms offset. Nucleus and Forage lost their 600 ms offsets. Server limits, receipt rules and competitive scoring versions stay unchanged.
- **Nucleus** previously entered LABA for LABIA. Keyboard play now prefers the centre then the fullest available duplicate. Spent letters can be selected. The server still refuses ordinary spending without charge. Words using every tile are free and only the first recharges. A deliberately delayed BARONIAL response after timeout left the single empty submission, draft and zero points unchanged. The old correctness test compared raw points to an independent par even at 200. Only Charge grades at 200 gain the corrected verdict. Saved verdicts remain intact.
- **Forage** dragged ABRASIVES, UNBUCKLES, LESSORS, COEVAL, APEX, IRON, BANS and LIRE. The old reveal lit 34 cells. The revised reveal lit 36, matching the server's 93 letter points, 82 word score and 30 board bonus. UNBUCKLES crossed gold on cells `23-17-11-4-5-10-9-14-20`. Two traces of ABRASIVES while validation was held produced one request and one local entry. The local finish now applies the free allowance and miss cut. New rev 6 grades keep validated paths in the same order as `extra.words`. The saved answer remains word-only. Old rows without paths use the previous search fallback and can still be ambiguous. Never regrade stored scores to recreate missing paths.
- **Slider** cancelled a moved pointer with an empty draft and no submission. The subsequent sequence `c0+,c2+,c2+,c3+,r3+,r2+` scored 200. **Swapword** took nine touch swaps for 200. **Interlock** accepted all fifteen tray placements and Done for 200. **Roundabout** accepted LACKING via the touch wheel and Submit. **Strikeout** accepted five Easy Solve entries through its onscreen keys for 200.
- **Lookout** six listed paths unlocked the hint, then the bonus completed the run for 200. Tested incomplete paths, repeated paths, claimed names, the sealed deal and the earlier public-line seal. The clock and server scoring are unchanged. The line is part of the puzzle itself, so the letters remain on the board.
- **Storage** used room grading, JSON round trips, practice seal/open and rendered replay from answer and extra. Room writes use `extra`, practice uses `breakdown` and `extraJson`. No live writes or backfills.

### Nucleus seed 1 maximum-score witnesses

Every word below went through the mounted stage by keyboard, followed by timeout submission and server grading. Each returned 200 and correct. Touch input also completed the Normal sequence at both sizes.

| Level | Ordered answer |
| --- | --- |
| Easy | BAILING, BLARING, BOILING, LAIR, ORAL, ABORIGINAL, GRANOLA, RAILING, ROILING, ALIBI, BOLA, ALB |
| Normal | BARONIAL, BROILING, ORIGINAL, LABIA, ABORIGINAL, BAILING, BLARING, BOILING, LAIR, ORAL |
| Hard | FIGURINE, INFRINGE, REFINING, REUNIFYING, UNIFYING, FUNNIER, GUNFIRE, FINERY |
| Expert | DISCOUNT, FUNCTION, CONDUIT, DYSFUNCTION, CUSTODY, SUCTION, UNCTION |

### Joe's approved Strikeout change

On rev 8 seeds 1–250, 251 of 1,250 rows had only two blanks after the starting letters were shown. The three-hidden threshold cost four points per affected row even with an immediate Solve. That affected 178 deals in this run. The independent report counted 174.

| Immediate-solve score | 184 | 188 | 192 | 196 | 200 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Easy rev 8 | 1 | 11 | 48 | 118 | 72 |
| Easy rev 9 | 0 | 0 | 0 | 0 | 250 |

New Easy deals alone receive rev 9. A correct Solve earns four points with at least `min(3, original row blanks)` still hidden, capped at 20 across five rows. Words, givens, speed, strikes and other weights stay fixed. Earlier deals retain their thresholds.

Joe approved the two changes to `scripts/word-redesign-check.ts` at lines 75 and 165. Both replace `p.strikeoutRev === STRIKEOUT_REV_FIRST` with `p.strikeoutRev === (level === "easy" ? 9 : STRIKEOUT_REV_FIRST)`. The two diagnostic interpolations use the same conditional. Line 165 retains `&& stable(words) === stable(old.words)`. No other existing assertions changed.

## Merge Captain handover

**Block combined release until migration ordering is resolved.** Word's `20261214120000_retire_cryptogrid.sql` and Attention's `20261214120000_retire_eagle_eye_tally.sql` use the same version. Assign a unique unused later timestamp to one before combining, for example `20261214120100` if still free. Verify the combined migration order, catalogue counts, practice eligibility, historical replay and retired entries together. Keep Cryptogrid retired. This branch leaves both migrations and the combined catalogue to Merge Captain. The generated intro score rows reflect this branch's active games.

The Git refs, checked-in handover, original sheets and gallery source were available. GitHub denied the API requests for PR discussion, so any additional web-only comments still need review. No merge, deployment or full laptop suite.

## Targeted checks

| Command | Evidence |
| --- | --- |
| `bun scripts/word-redesign-check.ts` | 2,616 checks including 64 historical deals and 512 stored grades |
| `bun scripts/word-completion-check.ts` | Clock boundaries, sealed Lookout proofs, all four Nucleus witnesses, Forage coverage, misses, JSON and 250 Strikeout pairs |
| `bun scripts/standard-word-check.ts` | 212 checks |
| `bun scripts/word-polish-check.ts` | 302 checks including cues and reduced motion |
| `bun scripts/score-row-check.ts` | 1,968 checks |
| `bun scripts/intro-score-text-check.ts` | 313 checks |
| `node_modules/.bin/tsc --noEmit --pretty false` | Passed with the project TypeScript configuration and incremental cache |
| `bun scripts/word-demos-check.ts` | Fails at the Lookout public digest. See the proposal below. |

**Pending Joe's approval.** Only the Lookout public projection changed. Regenerating all nine demo runs independently produced exactly one difference. In `scripts/fixtures/word-demos.json` line 6, replace only `"publicDigest":1118754946` with `"publicDigest":757860308` for `wordsearch`. The earlier public shape and new one both have explicit coverage in `scripts/word-completion-check.ts`. Keep the full example digest, score, steps, stamps and existing assertions. The committed demo fixture remains untouched pending approval.
