# Word #735 · Merge Captain handover

This pass follows `a6fdca595`. Use the commit containing this directory as the candidate. Keep the PR in draft. The [earlier evidence](../review/README.md) covers Interlock timing, recharge witnesses, the approved Easy Strikeout rev 9, path storage and Lookout restrictions. This handover supersedes the [Forage finding](../visual-review/forage.md) and the earlier fixture list.

## Visual review

Each row shows the approved #716 Normal artwork, the previous PR head and this revision. The two builds use the same seed and inputs. The gallery has different example letters. Phone captures are native size. Letter sheets enlarge the original pixels 3× without smoothing.

| Viewport | Swapword, Strikeout, Nucleus, Lookout | Interlock, Slider, Roundabout, Forage | Lettering |
| --- | --- | --- | --- |
| 390×844 | [Boards](boards-390-1.png) | [Boards](boards-390-2.png) | [3×](letters-390.png) |
| 375×667 | [Boards](boards-375-1.png) | [Boards](boards-375-2.png) | [3×](letters-375.png) |

[Compact Hard and Expert](compact.png) · [64 measurements and touch results](measurements.csv)

- Kept the rendered faces and board dimensions. Darker navy ink, warmer cream and gold materials and stronger inset edges preserve the state-specific rings, shadows and feedback. Forage still dims unlit pieces. Slider, Roundabout and Forage retain their layouts.
- Strikeout showed fractional glyph sizing (24.49 px in a sampled row), full opacity and no active blur filter. The glyph now renders at a whole CSS pixel size where supported, with weight 900, unit line height and the inactive sheen behind the letter. Tile sizes remain responsive.
- Swapword's Normal board moved up 10 px on the taller phone and 1 px on the shorter one. The board-to-legend box gap grew from 8 to 28 and 14 px respectively. The compact layout keeps the enlarged cells and the counter, which disappeared with a larger offset.
- Lookout moved up 6 px while leaving the chip faces in place. The first control includes 12 px of top padding. The bonus still requires all listed paths before disclosure.
- Interlock moved the board up 6 px and tray up 12 px. The gap above the actions is 16 px. All 19 Hard and 23 Expert targets were present, unobstructed and 40×40 on both phones.
- Nucleus outer dots sit at 23% of board width from centre, previously 22%. The disc radius from centre remains 37%. No dot intersected a disc in eight layouts. The Normal recharge animation kept a fixed board top and 72 px figure slot. The centre infinity marker stays fixed. Bracket access to the pip dataset fixes TS4111.

Measurements use CSS pixels. Cell span is the vertical extent of the cells. Counter and control gaps use the nearest measured boxes. Outside counts include controls, figures and cells. Obscured counts use centre hit tests. All 64 runs retained a single figure row and stable first-cell position over 12 frames. Interlock columns additionally measure each tray and its centre hit tests.

## Forage completion and compatibility

The old verdict used word points against par. The lit board scores validated letter value up to 170 plus 30 for lighting every tile, with miss deductions on both parts. A maximum therefore already proves both objectives. New lit deals retain wordHuntRev 6 and add private `forageVerdictRev: 1`. Accept the existing par success or the final full score after deductions. Only this boolean changes. Keep the private field through split, storage, practice sealing and merge. No public shape, threshold, generation probabilities, SQL schema or stored result changes. No backfill. Absence of the stamp retains historical grading.

| Normal seed 1 | Score | Old | New |
| --- | ---: | --- | --- |
| [14 exact traces](../visual-review/forage.md), 36/36, value 210, 99/192 points | 200 | partial | correct |
| 29 traces, 36/36, value 445, 192/192 | 200 | correct | correct |
| Eight covering paths, 36/36 | 112 | partial | partial |
| 14 traces plus penalised misses | below 200 | partial | partial |
| 29 traces plus penalised misses | below 200 | correct | correct |

Both full runs went through pointer tracing, stage encoding and one timeout submission each. The 14-word payload matched the supplied reproduction exactly. The longer payload ended with those same 14 paths. The regression also covers duplicate paths, partial boards, 13 words, malformed and empty input, JSON result columns, practice seal/open and room grading. It compares all grade fields against unstamped grading except for the expected verdict.

### Consumer review

- Room and async results persist `is_correct` through resultColumns. Standings use it for roundCorrect and presentation now says Correct for the new maximum. Total points, placings and tie timing still use score and elapsed time. Practice, offline confirmations, challenges, shared results and beta records carry the verdict from grading or storage.
- useSignature and signatureTierForVerdict use correctness for a recent local submission and the board win. Existing timing gates still apply. The buzzer can play timeout feedback before the verdict arrives. A successful grade does not guarantee a second animation.
- Room, async and practice analytics record completed from the verdict. Replay reads stored correctness, score, words and extra. The Forage summary and best-word card use words and score data. Forage has no correctness-gated timelapse. Historical rows keep their original presentation.
- Fastest requires correctness, qualifying score and time remaining. Buzzer and Speed Demon achievement counters also require qualifying times. Neither zero-time reproduction gains a timing award. The four Forage practice challenges use gold words, long words, clean play and Hard score. All four evaluated identically with either verdict. No change to score-based progression or unlock thresholds.

## Verification

Chromium mounted the actual phone shell, frame and stages locally with server word and move checks. These were emulated touch and keyboard runs. No physical device, hosted database or live multiplayer writes were used. Persistence checks exercised the code and serialized results locally.

- 64/64 touch inputs across two viewports, four levels and eight games. Slider cancellation left an empty draft before the valid move. Nucleus Normal keyboard witness scored 200 with one submission. Lookout completed the listed paths and bonus for 200.
- `bun scripts/forage-verdict-check.ts` passed, including room presentation, replay card, summary and challenge checks.
- `bun scripts/word-completion-check.ts` passed, including Easy Strikeout 250/250 full scores on rev 9.
- `bun scripts/word-polish-check.ts` passed 302 checks. `bun scripts/word-redesign-check.ts` passed 2,616 including historical replay.
- Repository `tsc --noEmit --pretty false` passed. The regression also passed a separate type check with Node types and a local declaration for Bun’s import.meta.main. Shared answer-reveal clipping remains with central results. No full laptop suite, merge or deployment.

## Release holds

1. `bun scripts/word-demos-check.ts` stops on the Forage full-example digest. Independently regenerating all nine demo objects in memory identified exactly the following differences in `scripts/fixtures/word-demos.json`. Joe's approval is pending. No fixture or existing assertion was edited.

| Line and game | Existing | Proposed |
| --- | --- | --- |
| 5 Forage | `"exampleDigest":175773037` | `"exampleDigest":3623137158` |
| 5 Forage | `"stamps":{"puzzleScoreRev":3,"speedPar":1,"wordHuntRev":6}` | `"stamps":{"forageVerdictRev":1,"puzzleScoreRev":3,"speedPar":1,"wordHuntRev":6}` |
| 6 Lookout | `"publicDigest":1118754946` | `"publicDigest":757860308` |

Forage publicDigest stays 2338461092. Demo inputs, scores and verdicts stay unchanged. After approval apply only those fields and rerun the demo check.

2. Merge Captain must allocate a unique unused migration version to one of `20261214120000_retire_cryptogrid.sql` and Attention's `20261214120000_retire_eagle_eye_tally.sql`, then verify order, combined catalogue, practice eligibility and historical replay. Preserve Cryptogrid retirement. Neither migrations nor catalogue were changed in this pass.
