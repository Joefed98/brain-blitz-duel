# Joulz consolidated release manifest

**Integration draft. No release SHA has been frozen.** The integration branch is `codex/consolidated-release-dec15`. Its initial assembled parent is `9b6cfe21f4a22e7f76092ed8de63882e1e848219` over `main` at `5461428745cd8846e753b1e1748d70b82425c7b1`. The nine retirements, shared puzzle frame correction and Score Attack policy are central draft changes on top of that parent. The head column records observations from remote PR refs. Joe approved #732 and #742 at the recorded heads. The other five puzzle heads are provisional. Re-fetch all heads before freezing.

| PR | Work | Observed head SHA | State | Remaining dependency or constraint |
|---|---|---|---|---|
| #726 | Three.js | `85a108ca16c390dc65284cd960156da61bf25a48` | Included via #729 | Verify Tilt again on the final combined frame. |
| #727 | Puzzle frame | `2cbff41088e245094ff62e0b13280aea914bd951` | Included through the later demo fix | Check the final puzzle sessions’ recordings against the live frame. |
| #729 | Foundations | `f2d73cc271d1d49b6712a3d84892215f53ae250d` | Included | Keep dependency pins and the original lockfile. |
| #730 | Logic | `c6f09c9ec3944e4ea45206329fadefcdee684070` | Awaiting final handover | Deal version and identity. |
| #731 | Pattern | `a54da5c1790e636ea9fbf553efe437a4e174ed75` | Awaiting final handover | Figure slot and demo compatibility. |
| #732 | Attention | `e93f3f4f870e86279d485350659b308e8354eccd` | Included, visual handover approved | Four live games. Check changes held for separate approval. |
| #733 | Number | `081f12cec00751065b60c8cce63d29389891b3fd` | Awaiting final handover | Keep central Operator and Brimful retirements. Check recorded taps. |
| #734 | Speed | `e09e84afab863c1c640508a035fee82f30106a10` | Awaiting final handover | Shared renderer and Three.js gate. |
| #735 | Word | `6a539acd81a682948dbc438d16ac18511351aa8c` | Awaiting final handover | Keep central Cryptogrid retirement. Preserve previous era combinations. |
| #736 | Cards & Board | `2bb972a1c1674e98bc61c335901794e2362bd1da` | Included via #741 | No separate integration. Retain Thirteen assets and grading. |
| #737 | Strategy | `e07675efe4d4d3b364faa7290bd2dac853808906` | Included | Expert expansion excluded. Ball Tracker engine retained. Review historical bank expectations. |
| #738 | Action | `bdd19f9c08920dfb6fa3fd3e7e38b6dbddc736f6` | Included | Keep Moon Climb 8 and older input replays. Shared bands and intros combined. Replay registration review pending. |
| #740 | Small audit fixes | `c5150537ee607e9858aea0b1bf2e684210884cef` | Included | Retest the shared reveals after the puzzle handovers. |
| #741 | Cards scoring and Mahjong | `b9f69a986694d8a7089ede7a4b3528c05c506366` | Included | Two Summit approvals. Classic adapter implemented. Review the legacy and live checks. |
| #742 | Retro five | `3b587b893852a765cc8b0d66394221b2bc3c25e8` | Included, handover accepted | Keep Hover 14. Await approval on 31 proposals, shared bank paths and replay registration. |
| #743 | Retro three | `31144b14580c12bfc6c7f5f65a4fed78d0c11efa` | Included | Preserve Fission 17, Spacewalk 17, Wavefront 18 and the earlier banks. Resolve the shared writer and replay changes. |
| #747 | Navigation and Battery saver | `04a4a8159d9148abc72325273576784bebcc6850` | Included | Verify the header and saved setting on the combined screens. |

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

104 registered games, 30 retired, 74 live (46 puzzles and 28 arcade), 222 available stars, 174 live Classic challenges and 65 offline-eligible games. The pre-release counts were 83 live games, 249 stars and 195 live challenges. Retirement of the five puzzles hides nine Classic challenges and the four arcade retirements hide twelve more. Confirm all numbers again after the five remaining handovers.

Each Score Attack uses distinct games. Attention, Cards & Board and Strategy have four (800 points). Word, Number, Speed, Pattern, Logic, Retro, Sports and Action have five (1,000 points). Sports can include Pull! through its secondary listing. Preserve the original length of already dealt rooms. Daily Puzzle continues to use six categories. Daily Arcade uses three distinct games.

Daily standings, entry fees, prizes and finish Joules remain unchanged. The currently disabled Championship ranks each player’s best ten raw daily totals. A short day has a 200-point lower ceiling. Joe decides any later change before activating monthly qualification.

## Remaining release gates

1. Receive final source handovers for #730, #731 and #733–735. Respect category ownership. Update the head table and compare each against the actual integrated tree.
2. Recheck generation context, revision combinations, graders, bands, demos, practice signatures and shared CSS after each incoming handover. Complete the replay registry and generator paths after review. Run the corresponding historical proofs. Do not substitute the offline prototypes.
3. Review [the exact check proposals](consolidated-check-review.md). Keep all original fixtures and checks intact until approved. Review [the Attention and arcade supplement](consolidated-attention-arcade-review.md), including the Classic challenge checks and Labyrinth status text. Reverify the full offline flow using a live puzzle after approval. Resolve genuine failures before requesting the laptop run.
4. Verify the final branch with a frozen install, TypeScript, build, migrations, targeted server and browser checks. Compare the current remote base and all source heads. Only then prepare a single immutable candidate for the planning adviser. Joe approves release and performs Ubuntu and Cloudflare deployment.

## Exclusions

All fourteen unfinished new games and their supporting infrastructure, including the separate Wave 0 judge and Worker (#697 and #702), are excluded. Exclude all galleries, reports and research, including #739, #744, #745 and #746. Defer Hover 15 to post-deployment prototype review, the unpublished Strategy Expert expansion, further balancing, portrait layout studies and the future header, answer reveal and results implementations. Keep the included small audit corrections. No new production game or prototype is enabled by this draft.

## Central puzzle frame ownership
[Open the comparison gallery](../screenshots/shared-puzzle-frame/README.md). All 36 paired comparisons passed across six source snapshots, two phone sizes and three visual states. Measured boxes and sampled centre hit targets were unchanged. Finish effects were triggered through the development hook. These checks precede the final category handovers.

Commit `045fd704c029bf7b97f6d02cfb7c7e6a3f661496` changes only `src/polish-layout/game-frame.css`. Joe accepted the central correction. Keep the transparent `.game-tray` and its measured, non-interactive box for board finishes. Retain the category branches’ own art, borders, shadows, controls, timer changes and feedback. Keep the shared correction when bringing in each source head. Do not reintroduce the older low-tray shadow. Recheck the same boards after final integration.

## Targeted evidence and blockers

- Disposable PostgreSQL applied all 147 migrations. The original, partial, clean, missing-row and repeat cases produced the expected mirror. The unknown-retirement guard rejected an unexpected ID. Previous completions and earned records remained present.
- The nine retired games passed 922 historical puzzle grades and 24 arcade score samples. Synthetic browser storage retained queued records and bests across reload. This does not verify an end-to-end offline submission after deployment.
- Daily passed 1,000 seeds per mode. All 2,047 nonempty room pick combinations passed. Score Attack passed the 11-pick rotation, room reuse and maximum checks. Its screen check passed 22 cases.
- On #740, both previously timed-out foundation probes passed individually, including the original frame and Three.js Tilt checks.
- Unchanged retirement, category pool, practice progress and two Summit stamp checks still use earlier expectations. The existing practice goals check stops at line 272 looking up the old Peak tops line in the live spec. Test old scoring lines against the old spec and the new adapter against server facts. Full challenge verification remains open.
- The integrated Retro dispatcher selects separate original banks with their own seed arithmetic. The selector comparison passed 60,090 cases. Do **not** regenerate either bank in place. Both existing writers still target the dispatcher until their path changes are approved. The current Retro proof compares one whole bank to that dispatcher and fails.

## Attention handover

- Retain the approved counters, Labyrinth par, Double Take navigation, keyboard and touch handling, and the Matchmaker reveal minimum label size. Keep all four Cards pins alongside preAttentionRedesign. The single nine-game migration supersedes #732’s unpublished version and the conflicting Word migration.
- Active lists use 74 score rows, identities and motifs. Archived SVGs live in docs/design/game-motifs/retired. Tile art remains available for historical use. Four distinct games yield 800 points in Score Attack. The Cup uses three distinct games drawn from those four.
- All existing checks, test helpers and fixtures stay at the integration baseline pending review. The new redesign proof passes its 48 historical deals and 3,426 grades. Its live Labyrinth player lacks gate timestamps on the baseline helper. Matchmaker’s preview also shifts the existing speed probe by three seconds. Keep the approved timeout status pending the identity wording decision.

- [Integrated Attention captures](../screenshots/consolidated-attention/README.md) cover both phone sizes. All 16 layout comparisons with the approved head matched. Attention Cup draws passed 1,000 seeds. Recheck the five remaining puzzle layouts when accepted.

## Arcade and practice checkpoint

The branch includes Strategy, Action and both Retro sets alongside #741. The Strategy expansion is absent from the working tree. Hover runs revision 14 and Moon Climb runs revision 8. Keep the same historical grading paths, including the pre-redesign deal pins. Existing replay registrations remain unchanged pending approval.

- TypeScript and production build passed. The dependency manifest and lockfile match the pre-Attention integration baseline. All 432 sampled live and historical deals across #732, #737, #738, #741, #742 and #743 matched the individual source archives.
- Strategy visual, intro, bounds and historical demo checks passed. Action controls, redesign and Moon gestures passed. Score bands passed with 88 historical samples. Revised Skyline and Wavefront help exposes the component maxima to the score-row generator. All 1,773 score-row checks passed.
- Independent Retro fixture checks passed for 58 legacy, 83 Hover, 400 Breaker, 12 Blockzone, 200 Spacewalk, 358 Fission and 176 Wavefront records. These samples supplement the unchanged proofs.
- Summit 6/7 and Free Cell 7 derive Classic progress from server replay facts. Historical lines remain readable and stored progress, rewards and IDs are unchanged. Boundary cases, empty records and ten 200-point replays covering all six Classic goals passed. All 104 practice signatures are current. Storage reload preserved nine retired packs, queued runs and bests. The new-play pool lists 65 eligible games and excludes all nine retirements.
- Open checks include Strategy’s 14/17 comparison against live 15/18, Retro B’s 16-era transcripts against live 17, the Spacewalk bot, Ball Tracker help and the bank writer comparison. Separate #732 and #743 source helpers passed against the combined runtime for the failing Labyrinth and Spacewalk runs. The unchanged helpers still fail. Keep the Labyrinth status and Matchmaker preview intact pending review.
- All 1,200 Blockzone deals passed the 200-point replay and input limit proof across four levels. The proof reused four historical input sequences and searched for 20 finishes. Six existing Retro self-replay entries passed two runs each and the Breaker repair probe passed. This sample does not cover pending registry additions.
- Practice challenge text passed 2,095 fit checks on 320 and 375 px layouts. The Cards intro rule now admits Normal Free Cell 7, Summit 7 and Mahjong 5 while retaining older supported stamps. Five new and five archived examples matched their own server grades. The existing demo check has four Free Cell failures because it tests the archived revision 6 example against revision 7. See the [exact recording proposal](consolidated-attention-arcade-review.md#cards-intro-recordings). No recording was published.
