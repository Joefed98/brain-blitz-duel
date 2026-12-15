# Joulz consolidated release manifest

**Integration draft. No release SHA has been frozen.** The integration branch is `codex/consolidated-release-dec15`. Its assembled parent is `9b6cfe21f4a22e7f76092ed8de63882e1e848219` over `main` at `5461428745cd8846e753b1e1748d70b82425c7b1`. The nine retirements, shared puzzle frame correction and Score Attack policy are central draft changes on top of that parent. The head column records observations from remote PR refs. Joe approved #732 and #742 at the recorded heads. The other five puzzle heads are provisional. Re-fetch all heads before freezing.

| PR | Work | Observed head SHA | State | Remaining dependency or constraint |
|---|---|---|---|---|
| #726 | Three.js | `85a108ca16c390dc65284cd960156da61bf25a48` | Included via #729 | Verify Tilt again on the final combined frame. |
| #727 | Puzzle frame | `2cbff41088e245094ff62e0b13280aea914bd951` | Included through the later demo fix | Check the final puzzle sessions’ recordings against the live frame. |
| #729 | Foundations | `f2d73cc271d1d49b6712a3d84892215f53ae250d` | Included | Keep dependency pins and the original lockfile. |
| #730 | Logic | `9fa2607c83f84a486ffaf0ad9ef96becd06316f4` | Awaiting final handover | Deal version and identity. |
| #731 | Pattern | `e3ea9982f21dec948d32d1cda51e16342000ff12` | Awaiting final handover | Figure slot and demo compatibility. |
| #732 | Attention | `e93f3f4f870e86279d485350659b308e8354eccd` | Included, visual handover approved | Four live games. Check changes held for separate approval. |
| #733 | Number | `f6a5898b1f03458f649a6573bc17a545af4467d2` | Awaiting final handover | Retire Operator and Brimful. Check recorded taps. |
| #734 | Speed | `22264e54b6a13dce1bf065c82b5e037775424690` | Awaiting final handover | Shared renderer and Three.js gate. |
| #735 | Word | `caa21f49e8af2035903f2c4031fd0db7d4f8e70d` | Awaiting final handover | Retire Cryptogrid. Preserve previous era combinations. |
| #736 | Cards & Board | `2bb972a1c1674e98bc61c335901794e2362bd1da` | Included via #741 | No separate integration. Retain Thirteen assets and grading. |
| #737 | Strategy | `e07675efe4d4d3b364faa7290bd2dac853808906` | Pending central integration | Exclude the unpublished Expert expansion. Retire Ball Tracker while keeping the engine. |
| #738 | Action | `bdd19f9c08920dfb6fa3fd3e7e38b6dbddc736f6` | Pending central integration | Keep Moon Climb 8 and older input replays. Resolve shared bands, intros and registrations. |
| #740 | Small audit fixes | `c5150537ee607e9858aea0b1bf2e684210884cef` | Included | Retest the shared reveals after the puzzle handovers. |
| #741 | Cards scoring and Mahjong | `b9f69a986694d8a7089ede7a4b3528c05c506366` | Included | Two Summit approvals. Reconcile the practice goals against the live scoring lines. |
| #742 | Retro five | `3b587b893852a765cc8b0d66394221b2bc3c25e8` | Final handover accepted | Keep Hover 14. Await approval on 31 proposals, shared bank paths and replay registration. |
| #743 | Retro three | `31144b14580c12bfc6c7f5f65a4fed78d0c11efa` | Pending central integration | Preserve Fission 17, Spacewalk 17, Wavefront 18 and the earlier banks. Resolve the shared writer and replay changes. |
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
2. Reconcile deal generation context, historical revision combinations, server graders and bands, replay ordering, demo adapters, the Retro bank split, practice signatures and shared CSS. Run the corresponding historical proofs. Do not substitute the offline prototypes.
3. Review [the exact check proposals](consolidated-check-review.md). Keep all original fixtures and checks intact until approved. Confirm the practice goal semantics for Summit and Free Cell. Reverify the full offline flow using a live puzzle after approval. Resolve genuine failures before requesting the laptop run.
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
- Unchanged retirement, category pool, practice progress and two Summit stamp checks still use earlier expectations. Practice goals also encounters a missing Summit scoring line. Resolve how stored part goals map to live Summit and Free Cell scores before calling all 174 challenges achievable.
- The proposed separate Retro bank dispatcher matched 60,090 selectors in isolation. The final combined writer and self-replays remain outstanding.

## Attention handover

- Retain the approved counters, Labyrinth par, Double Take navigation, keyboard and touch handling, and the Matchmaker reveal minimum label size. Keep all four Cards pins alongside preAttentionRedesign. The single nine-game migration supersedes #732’s unpublished version and the conflicting Word migration.
- Active lists use 74 score rows, identities and motifs. Archived SVGs live in docs/design/game-motifs/retired. Tile art remains available for historical use. Four distinct games yield 800 points in Score Attack. The Cup uses three distinct games drawn from those four.
- All existing checks, test helpers and fixtures stay at the integration baseline pending review. The new redesign proof passes its 48 historical deals and 3,426 grades. Its live Labyrinth player lacks gate timestamps on the baseline helper. Matchmaker’s preview also shifts the existing speed probe by three seconds. Keep the approved timeout status pending the identity wording decision.
