# Joulz consolidated release manifest

> **Latest checkpoint** — [Blockers, evidence and exact approval diffs](release-review/README.md). Decisions 4.08–4.16 and 4.18 are implemented. Use the new proposals for 1.01 and 4.03. Keep the live difficulty guards. Earlier findings and original proposals below are preserved for comparison. No check or fixture change has been approved at this checkpoint.

**Integration draft. No release SHA has been frozen.** The integration branch is `codex/consolidated-release-dec15`. Its initial assembled parent is `9b6cfe21f4a22e7f76092ed8de63882e1e848219` over `main` at `5461428745cd8846e753b1e1748d70b82425c7b1`. The nine retirements, shared puzzle frame correction and Score Attack policy are central draft changes on top of that parent. The head column records observations from remote PR refs. Joe approved #730–735 and #742 at the recorded heads. No puzzle handover is outstanding. Re-fetch all heads before freezing.

| PR | Work | Observed head SHA | State | Remaining dependency or constraint |
|---|---|---|---|---|
| #726 | Three.js | `85a108ca16c390dc65284cd960156da61bf25a48` | Included via #729 | Verify Tilt again on the final combined frame. |
| #727 | Puzzle frame | `2cbff41088e245094ff62e0b13280aea914bd951` | Included through the later demo fix | Check the final puzzle sessions’ recordings against the live frame. |
| #729 | Foundations | `f2d73cc271d1d49b6712a3d84892215f53ae250d` | Included | Keep dependency pins and the original lockfile. |
| #730 | Logic | `bc372cf713fee702e7f9173dacb2925cfa05ac96` | Included, visual handover approved | [Final sizing](redesign-logic-dec-2026/final-sizing.md), historical demos, deadline pins and live ladder. |
| #731 | Pattern | `485507453d1f18c44cf14c9d219336a5c0c98d19` | Included, visual handover approved | Keep local figure compensation. Pending demo, timing and geometry checks. |
| #732 | Attention | `e93f3f4f870e86279d485350659b308e8354eccd` | Included, visual handover approved | Four live games. Check changes held for separate approval. |
| #733 | Number | `b77007e563da306f6307d693a82fc97fdda90c6d` | Included, visual handover approved | Central retirement mirror retained. Ballpark boundary, five missing demos and Kakuro playback hold. |
| #734 | Speed | `ad517bdc1417f0bb07522ca493c5ca5f026ea3b2` | Included, visual handover approved | Retain the lane dimensions and controls. Pending player and eligibility checks. |
| #735 | Word | `9d8df71d25e048583f8d25c8b4b85581385b799a` | Included, visual handover approved | Keep private Forage verdict stamp and historical verdicts. Pending Word demos. |
| #736 | Cards & Board | `2bb972a1c1674e98bc61c335901794e2362bd1da` | Included via #741 | No separate integration. Retain Thirteen assets and grading. |
| #737 | Strategy | `e07675efe4d4d3b364faa7290bd2dac853808906` | Included | Expert expansion excluded. Ball Tracker engine retained. Review historical bank expectations. |
| #738 | Action | `bdd19f9c08920dfb6fa3fd3e7e38b6dbddc736f6` | Included | Keep Moon Climb 8 and older input replays. Shared bands and intros combined. Replay registration review pending. |
| #740 | Small audit fixes | `c5150537ee607e9858aea0b1bf2e684210884cef` | Included | Retest the shared reveals after the puzzle handovers. |
| #741 | Cards scoring and Mahjong | `b9f69a986694d8a7089ede7a4b3528c05c506366` | Included | Two Summit approvals. Classic adapter implemented. Review the legacy and live checks. |
| #742 | Retro five | `3b587b893852a765cc8b0d66394221b2bc3c25e8` | Included, handover accepted | Keep Hover 14. Await approval on 31 proposals, shared bank paths and replay registration. |
| #743 | Retro three | `31144b14580c12bfc6c7f5f65a4fed78d0c11efa` | Included | Preserve Fission 17, Spacewalk 17, Wavefront 18 and the earlier banks. Resolve the shared writer and replay changes. |
| #747 | Navigation and Battery saver | `04a4a8159d9148abc72325273576784bebcc6850` | Included | Verify the header and saved setting on the combined screens. |

## Current working checkpoint

[Decision summary](consolidated-decision-summary.md) · [Exact register](consolidated-approval-register.md) · [Independent evidence](consolidated-investigations.md) · [Six-category measurements](../screenshots/consolidated-six/README.md)

Implementation `bda825348d43f10e25dc64fffe1fba86c43efa96` includes all 17 source heads above. Each was rechecked against GitHub and is an ancestor. The existing assertions, fixture files and check runners are unchanged from `7a8b1a6c7f9c1041f2508be2d159ca6e44fa806a`. New proofs and their new historical datasets come from #730. Release approval is outstanding.

Logic now follows Word with regionsGiven, towerScatter, floodWide, killerSudoku and logicDeadline. The reducer passes generation context and retains Easy Strikeout. Pattern keeps its own layout compensation. Only six practice signatures changed with Logic. Historical pin checks preserved all 1,248 original live-variant digests and the sixteen room digests match the combined proposal. All 340 seeded source comparisons across six categories matched.

TypeScript, production build, Logic current, deadline, four delayed room cases, 154 review checks, Killer Sudoku stage, art, practice stamps and bests, game guide, score rows, 1,920 sound rows, sound manifest, room draws, archived grades, offline reload and local migration rehearsal passed. An unchanged check still expects only 65 cues and omits Attention’s blast. Other failures are tracked separately.

The integrated phone pass matched all 184 pairs on measured styles and layout, including all twelve specified Logic board sizes. There is a separate Kakuro coordinate demo defect. See decision 4.18. The combined working tree remains blocked for a clean laptop suite.

## Earlier five-category checkpoint

Puzzle checkpoint `11730eae719df1f31ce63c7e4a32862470076085` is on the remote integration branch. This checkpoint preceded Logic. The [consolidated approval register](consolidated-approval-register.md) replaces both earlier packets. There are no new existing assertion, check or fixture changes in this batch. No lockfile, dependency or migration changes were introduced by these four integrations.

- Pattern retains its tall-phone allowance and the shared 72 px reservation. Word row counters preserve the existing centred figures. The shared tone union accepts both gold and caution. The finish tray remains transparent. Labyrinth’s status now reads “Time ran out”.
- The shared Three.js gate contains Tilt, Bomb Defusal, Topsy-Turvy and Pull! in that order. Preserve the existing default and the fallback paths. Keep Strategy Ribbon eligibility alongside Speed’s per-game intro checks.
- The generation suffix is Attention, Pattern, Number and Word following wordStar. Speed uses its own context. All 256 sampled deals, one seeded bank draw per game and level in both live and previous modes, matched the five source archives. The comparisons ignored generation duration.
- Forage keeps wordHuntRev 6. Only new lit deals carry the private forageVerdictRev 1. A maximum after penalties qualifies along with the original par condition. The unstamped reproduction retains a partial verdict. The targeted verdict, seal/open, room, stored result and replay checks passed. All 2,616 Word redesign and 302 polish assertions passed.
- TypeScript, production build, score rows and the sound manifest passed. The nine-retirement PostgreSQL rehearsal, archived grades, daily and room pools, Score Attack and offline storage reload passed after the joins. All 44,303 room versus practice comparisons covered the 74 active games. The check still fails on its source-text assertion about active slots. Its 8,366 stored grades were unchanged.
- Number’s four Ballpark reveal failures share one boundary input. Number’s Exact helper and Speed’s Pull! oracle fail on the unchanged tree. Isolated runs of the original category scripts against the integrated app passed all four Number levels and all 294 Speed checks. These comparisons supply evidence for review only.
- Labyrinth’s identity finding is gone. Nine Number and Speed timeout captions still conflict with the identity guard. Their proposed wording awaits independent approval. Number’s five missing current intro recordings and Word’s stale fixtures remain review items. All nine current Word example objects were regenerated in memory with #735’s helper. Relative to the approved source the differences were exactly the two Forage fields and Lookout public digest.
- The combined review includes the two Summit decisions, Free Cell, the Ballpark boundary, all 31 Retro five items, the joined portrait rule, both Retro writers and the append-only replay roster. The review supersedes per-branch era counts and fixture digests. Preserve the historical baseline when approving current fixture changes.

### Follow-up verification

- The [phone comparison gallery and measurements](../screenshots/consolidated-puzzle-integration/README.md) cover 128 puzzle pairs and 12 Retro pairs. An overlapping Retro rule increased Tenfall and Bonk height by 16 px. The scoped correction restored both approved dimensions. The production build passed again. Pattern retains its own 72 px compensation and the shared tray remains clear.
- Six unchanged Pattern checks report 31 failures matching the handover. Heave accounts for 17, Lightbender two, Skid two, Tessellate one, Gridlock three and Topsy-Turvy six. Keep these and the room waiting-player source assertion open until reviewed. See the [approval register](consolidated-approval-register.md) for exact proposals and separate runtime holds.

- The unchanged room check exposed a legacy Attention-only draw of four with a declared length of six. Both the declared count and category schedule now cap a single category at its available games. The same 12,700 draws across all 127 nonempty legacy category sets produced identical game sequences. The existing 2,100-room check, an additional 1,000 Attention seeds and the repeated 147-migration rehearsal passed. No previous room records were rewritten.
- Practice bests, 104 signatures, offline delta and media refresh, archived run reload, Attention replay, current Cards demo eligibility and Classic card progress passed. This does not certify a live offline sync.
- The Topsy-Turvy browser proof passed with identical 13-tilt answers, 14 successful 3D samples, 2D controls, reduced motion, Battery saver, disabled WebGL and lost-context fallback. There were no page errors.
- The review text for 165 TypeScript files parsed without syntax errors or duplicate import names. This is a static check on proposed text only. The 170 file decisions include fixture data and UI copy. The earlier two review documents remain as historical records.

## Retirement ownership

| Category | Removed from new play | Implementation |
|---|---|---|
| Attention | Tally (`countup`), Eagle Eye (`symscan`) | #732 and central catalogue |
| Number | Brimful (`measure`), Operator (`equation`) | #733 and central catalogue |
| Word | Cryptogrid (`codeword`) | #735 and central catalogue |
| Sports | Home Run (`homerun`), Top Bins (`freekick`) | Central catalogue and arcade effects register |
| Strategy | Ball Tracker (`balltrack`) | Central. Keep all code, art and mechanics for possible puzzle reuse |
| Cards & Board | Thirteen (`pyramid`) | Central catalogue and arcade effects register |

Keep Rally, Orbit and Iron Wall (`bastion`) live. Retain historical engines, answer encodings, replay logs, grades, assets, bests, stars, badges, gems and completed challenges. The existing policy rejects a queued submission after retirement without awarding new progress. Stored results remain intact. Cryptogrid was online-only.

One central migration, `20261216090000_consolidated_retirements.sql`, replaces three **unpublished** migrations during final integration. Omit `20261214120000_retire_eagle_eye_tally.sql`, `20261214120000_retire_cryptogrid.sql` and `20261214130000_retire_operator_brimful.sql`. Two reuse one version. The first two write competing whole lists. Check the migration ledger before deployment. If any version was deployed, reconcile forward and preserve deployed history. Check the mirror after the old Worker has stopped serving traffic, since each process can sync its catalogue.

## Totals and scheduling

104 registered games, 30 retired, 74 live (46 puzzles and 28 arcade), 222 available stars, 174 live Classic challenges and 65 offline-eligible games. The pre-release counts were 83 live games, 249 stars and 195 live challenges. Retirement of the five puzzles hides nine Classic challenges and the four arcade retirements hide twelve more. Confirm all numbers again after the Logic handover.

Each Score Attack uses distinct games. Attention, Cards & Board and Strategy have four (800 points). Word, Number, Speed, Pattern, Logic, Retro, Sports and Action have five (1,000 points). Sports can include Pull! through its secondary listing. Preserve the original length of already dealt rooms. Daily Puzzle continues to use six categories. Daily Arcade uses three distinct games.

Daily standings, entry fees, prizes and finish Joules remain unchanged. The currently disabled Championship ranks each player’s best ten raw daily totals. A short day has a 200-point lower ceiling. Joe decides any later change before activating monthly qualification.

## Remaining release gates

1. Reconfirm all selected heads and the main base before any freeze.
2. Recheck generation context, revision combinations, graders, bands, demos, practice signatures and shared CSS after each incoming handover. Complete the replay registry and generator paths after review. Run the corresponding historical proofs. Do not substitute the offline prototypes.
3. Review the [single decision register](consolidated-approval-register.md). Keep all original fixtures and checks intact pending approval. Reverify the full offline flow using a live puzzle after approval. Resolve genuine failures before requesting the laptop run.
4. Verify the final branch with a frozen install, TypeScript, build, migrations, targeted server and browser checks. Compare the current remote base and all source heads. Only then prepare a single immutable candidate for the planning adviser. Joe approves release and performs Ubuntu and Cloudflare deployment.

## Exclusions

All fourteen unfinished new games and their supporting infrastructure, including the separate Wave 0 judge and Worker (#697 and #702), are excluded. Exclude all galleries, reports and research, including #739, #744, #745 and #746. Defer Hover 15 to post-deployment prototype review, the unpublished Strategy Expert expansion, further balancing, portrait layout studies and the future header, answer reveal and results implementations. Keep the included small audit corrections. No new production game or prototype is enabled by this draft.

## Central puzzle frame ownership
[Open the comparison gallery](../screenshots/shared-puzzle-frame/README.md). All 36 paired comparisons passed across six source snapshots, two phone sizes and three visual states. Measured boxes and sampled centre hit targets were unchanged. Finish effects were triggered through the development hook. These checks precede the final category handovers.

Commit `045fd704c029bf7b97f6d02cfb7c7e6a3f661496` changes only `src/polish-layout/game-frame.css`. Joe accepted the central correction. Keep the transparent `.game-tray` and its measured, non-interactive box for board finishes. Retain the category branches’ own art, borders, shadows, controls, timer changes and feedback. Keep the shared correction when bringing in each source head. Do not reintroduce the older low-tray shadow. Recheck the same boards after final integration.

## Earlier checkpoint evidence and continuing holds

- Disposable PostgreSQL applied all 147 migrations. The original, partial, clean, missing-row and repeat cases produced the expected mirror. The unknown-retirement guard rejected an unexpected ID. Previous completions and earned records remained present.
- The nine retired games passed 922 historical puzzle grades and 24 arcade score samples. Synthetic browser storage retained queued records and bests across reload. This does not verify an end-to-end offline submission after deployment.
- Daily passed 1,000 seeds per mode. All 2,047 nonempty room pick combinations passed. Score Attack passed the 11-pick rotation, room reuse and maximum checks. Its screen check passed 22 cases.
- On #740, both previously timed-out foundation probes passed individually, including the original frame and Three.js Tilt checks.
- Unchanged retirement, category pool, practice progress and two Summit stamp checks still use earlier expectations. The existing practice goals check stops at line 272 looking up the old Peak tops line in the live spec. Test old scoring lines against the old spec and the new adapter against server facts. Full challenge verification remains open.
- The integrated Retro dispatcher selects separate original banks with their own seed arithmetic. The selector comparison passed 60,090 cases. Do **not** regenerate either bank in place. Both existing writers still target the dispatcher until their path changes are approved. The current Retro proof compares one whole bank to that dispatcher and fails.

## Attention handover

- Retain the approved counters, Labyrinth par, Double Take navigation, keyboard and touch handling, and the Matchmaker reveal minimum label size. Keep all four Cards pins alongside preAttentionRedesign. The single nine-game migration supersedes #732’s unpublished version and the conflicting Word migration.
- Active lists use 74 score rows, identities and motifs. Archived SVGs live in docs/design/game-motifs/retired. Tile art remains available for historical use. Four distinct games yield 800 points in Score Attack. The Cup uses three distinct games drawn from those four.
- All existing checks, test helpers and fixtures stay at the integration baseline pending review. The new redesign proof passes its 48 historical deals and 3,426 grades. Its live Labyrinth player lacks gate timestamps on the baseline helper. Matchmaker’s preview also shifts the existing speed probe by three seconds. Joe approved the Labyrinth wording change. The accessible status is unchanged.

- [Integrated Attention captures](../screenshots/consolidated-attention/README.md) cover both phone sizes. All 16 layout comparisons with the approved head matched. Attention Cup draws passed 1,000 seeds. Logic was subsequently integrated.

## Arcade and practice checkpoint

The branch includes Strategy, Action and both Retro sets alongside #741. The Strategy expansion is absent from the working tree. Hover runs revision 14 and Moon Climb runs revision 8. Keep the same historical grading paths, including the pre-redesign deal pins. Existing replay registrations remain unchanged pending approval.

- TypeScript and production build passed. The dependency manifest and lockfile match the pre-Attention integration baseline. All 432 sampled live and historical deals across #732, #737, #738, #741, #742 and #743 matched the individual source archives.
- Strategy visual, intro, bounds and historical demo checks passed. Action controls, redesign and Moon gestures passed. Score bands passed with 88 historical samples. Revised Skyline and Wavefront help exposes the component maxima to the score-row generator. All 1,773 score-row checks passed.
- Independent Retro fixture checks passed for 58 legacy, 83 Hover, 400 Breaker, 12 Blockzone, 200 Spacewalk, 358 Fission and 176 Wavefront records. These samples supplement the unchanged proofs.
- Summit 6/7 and Free Cell 7 derive Classic progress from server replay facts. Historical lines remain readable and stored progress, rewards and IDs are unchanged. Boundary cases, empty records and ten 200-point replays covering all six Classic goals passed. All 104 practice signatures are current. Storage reload preserved nine retired packs, queued runs and bests. The new-play pool lists 65 eligible games and excludes all nine retirements.
- Open checks include Strategy’s 14/17 comparison against live 15/18, Retro B’s 16-era transcripts against live 17, the Spacewalk bot, Ball Tracker help and the bank writer comparison. Separate #732 and #743 source helpers passed against the combined runtime for the failing Labyrinth and Spacewalk runs. The unchanged helpers still fail. Keep the approved Labyrinth wording and the Matchmaker preview.
- All 1,200 Blockzone deals passed the 200-point replay and input limit proof across four levels. The proof reused four historical input sequences and searched for 20 finishes. Six existing Retro self-replay entries passed two runs each and the Breaker repair probe passed. This sample does not cover pending registry additions.
- Practice challenge text passed 2,095 fit checks on 320 and 375 px layouts. The Cards intro rule now admits Normal Free Cell 7, Summit 7 and Mahjong 5 while retaining older supported stamps. Five new and five archived examples matched their own server grades. The existing demo check has four Free Cell failures because it tests the archived revision 6 example against revision 7. See the [recording proposal](consolidated-approval-register.md). No recording was published.
