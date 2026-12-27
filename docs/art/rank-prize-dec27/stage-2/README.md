# Joulz competition art · Stage 2

**Ready for the captain** against `claude/gameplay-batch-dec22` at `ccf2143c9`. Include in the single batch suite if open, otherwise ship next. Card fit has an outstanding screenshot timeout and 32 failures also present on the batch.

[Before](components-before.png) · [After, including all four events](components-after.png) · [Original inventory and screen sizes](../README.md) · [Round two](../round-two/README.md)

The two component sheets use Chromium and the app's styles. Compare the chip, division, joint finish, placing disc, 48 px shelf, podium and award rows at 100%. The event rows are examples of the combinations available to each event. A gold cup in a header identifies an event. The cabinet and shelf use the metal on the player's own trophy.

## Joe's picks in the app

A is Flight, B Orbit, C Velocity and D Regalia. The [event table](../../../../src/design/art/prizes.ts) covers every TournamentKind. I treated the Saturday Category Cup as the weekend event. The monthly Joulz Championship takes precedence even though it also runs at the weekend.

|Event|Cup on shelf and in cabinet|Prize and placing medals|Podium or standings|
|---|---|---|---|
|Lunchtime Arena and Evening Arena|A|C|C, dark slanted panels|
|Daily Score Attack|A|A|A, bolt on the right|
|Saturday Category Cup, all categories|B|B|D discs on Swiss standings. No new podium screen.|
|Monthly Joulz Championship|D|D|Existing knockout bracket. D cup in the hall of fame.|

The two larger events have D selected for any shared podium. Their existing switches, eligibility, field minimums, places, ties, prizes and unlocks stay as they were.

|Elsewhere|Art|
|---|---|
|Ranked|Flight shield and growing wings, Velocity bolt and colour. Surge gains chevrons, Storm arcs, Lightning a halo and sparks, Top 500 a crown and rays. These effects are part of the render. Compact models simplify the edge detail. Flight diamonds fill one, two and three for III, II and I.|
|Rank card, career, opponent found, results, player strips and canvases, feed, season history and welcome|Shared shields, with separate compact images for small marks. Unplaced shields and placement results stay distinct. Text-only ratings stay text.|
|Room standings, results, reveal, share card and shelf finishes|C medals, D podium blocks. The room reveal uses A's large cup and the same image for its light mask. The TV keeps its name and total layout, with C medals and a D rail.|
|Ranked multiplayer|B medals and D blocks.|
|Leaderboard rows and podiums|A medals and blocks.|
|Profile, tournament and Ranked placing discs|D rings with live numerals for first through third. Lower places retain their numbers.|
|Fastest Finger, Perfectionist, Comeback Kid and So Close|D medallions with distinct symbols and colours.|
|Compete preview, generic trophy and friendly series share|A gold cup.|
|Shelf|D rail, season mark and shield fitted together, followed by the actual event cups and room medals. The count and order stay unchanged.|

## Picture comparisons

- [Spark to Surge](ranks-1.png) and [Storm to Top 500](ranks-2.png) show native 503 × 578 files and small placements.
- [Cups](cups.png), [medals, awards and full room cup](medals.png) and [podium steps](podiums.png) pair each previous render with its replacements.
- [Promotion at 375 × 667](promotion-375.png) and [390 × 844](promotion-390.png) show Volt I to Surge III at 1,220, 1,450 and 2,140 ms. The new row uses the published files and the existing stage timing. The promotion and weekly card use the large Top 500 source.
- [Share cards](share.png) compare the room, weekly and friendly series canvas exports using sample results. Names and scores on the room podium use the panel width. The weekly emblem fits within the opening above the footer.

## Rebuilding

From the repo root with Blender 4.3.2, Python, Pillow 13.0.0 and NumPy 2.3.5, use an empty scratch directory for each clean run.

```sh
bash scripts/identity-art/competition/render.sh "$(mktemp -d)" --check
```

Omit `--check` to publish. The Blender models, light pass and fitting script feed the existing publishers. The badge files and Captain portraits keep their existing bytes. The extra families use the trophy encoder and a separate URL hash table.

|WebP group|Previous bytes|Replacement bytes|
|---|---:|---:|
|Ranked emblems|180,696|188,832|
|Trophies|67,452|39,864|
|Medals|18,666|14,744|
|Awards|18,678|14,998|
|Podiums|28,208|37,610|
|Same 22 files|313,700|296,048|
|34 additional variants and small marks|0|195,742|
|Total on disk|313,700|491,790|

The app requests the selected image for each slot. The total on disk includes all families. Every one of the 56 files has a transparent outer edge.

## Checks

|Builder or area|Result|
|---|---|
|Clean Blender rebuild, light pass, fit and 34 variants|PASS. All 98 source renders completed and the variant bytes and URL table matched.|
|publish_rewards.py --emblems-only --check|PASS. 62 files and the data file matched.|
|publish_trophies.py --competition --close=bolts --check|PASS. 16 files and the data file matched.|
|Identity art and legacy vector fallbacks|PASS identity-art, art, tournament-art, design-lint|
|Player and identity screens|PASS player-card, identity-screens, identity-everywhere|
|Shelf, profile, career and seasons|PASS trophy-shelf-fit at 320, 360, 375, 390 and 414 px, profile-pages, career-ui, seasons-screens|
|Rated match, results and promotion|PASS rated-screens, rated-multi, promotion-hit, results-rows|
|Tournament pages|PASS tournaments-screens, tournament-plates including PostgreSQL, tournament-events, compete-strip|
|Room, TV and moments|PASS tv, show-kit, app-moments, moments-group1, moments-group2, moments-group3, moments-group4, moments-final|
|Boards|PASS leaderboards-ui, leaderboards-around-ui, leaderboards-daily-around-ui, leaderboards-daily-fit (49 checks, 390 × 844 and 375 × 667)|
|Share and brag cards|PASS share (277 checks), brag (112 checks)|
|Theme and contrast|PASS theme, 10 draws, 288 text samples at 4.5:1 or better, including the light Arena board|
|Text fit|PASS no-wrap, 13 draws|
|TypeScript|PASS tsc --noEmit|
|Card fit, player types and painting|PASS card-art-fit --part=19/19 (1,496 checks). This part draws every player kind and compares canvas cards to the DOM.|
|Card fit, all frames|TIMEOUT card-art-fit, both the full run and the isolated retry. Chromium exceeded Playwright's 30 s screenshot limit.|
|Card fit, two CI parts|TIMEOUT card-art-fit --part=1/2. FAIL card-art-fit --part=2/2 on Chromium Headless Shell 158 (32 of 12,135). Both parts timed out on a further software-rendering retry.|
|Chromium promotion playback|PASS at 375 × 667 and 390 × 844, both rows linked above|

### Card fit comparison

[Branch log](card-fit-branch.txt) · [Batch log](card-fit-batch.txt)

The same Chromium Headless Shell and unchanged card-art-fit check ran against the branch and a clean export of `ccf2143c9`. The batch's second half also timed out as a single run, so I ran those same nine frames in groups with `--part=2/6`, `4/6` and `6/6`. Together those runs made 12,147 checks including the per-run pin checks. Sorting the 32 individual failure lines and comparing them gave an empty diff. The six extra pin checks on each additional invocation account for the count difference.

Nine 40 px mini cards with a sixteen-W name each report three problems with line count, fit and contrast. At that height miniLayers hides the emblem. Five 96 px signature lines also fail contrast. These failures are unchanged on the batch. Card fit part 1 remains unverified because the animated screenshot timed out. I left the card typography and background artwork alone.

The Daily leaderboard test first timed out on a tab click, then passed alone. The card-fit retry used the same checks with Chromium Headless Shell 158 from @sparticuz/chromium and a separate run with software rendering. The screenshot timeout, motion settings, fixtures and assertions were left intact.

The theme and no-wrap checks used the repo's bundled harness with the following screen filters and part 2 of 6. These were targeted runs. They leave the full suite to the captain.

```sh
for check in theme no-wrap; do
  bun scripts/"$check"-check.tsx 'identity art: podium' 'identity art: profile' \
    'category board, top view' 'rated: multi final' 'arena, live with its board' \
    'score attack, entered and finished' 'you s10: the card, the shelf' \
    'rated s7: promoted, full screen' --part=2/6 --verbose
done
```

The first theme run found 1.09:1 contrast on all three light-mode Arena scores. The light theme remaps `--jz-white` to navy. The Arena panel and placing rings now use `--jz-art-sheen`, which stays white against the dark enamel. The same theme run then passed.

No check, fixture, snapshot assertion or lockfile changed relative to the merged gameplay batch. There are no old and new check lines to reconcile. The captain owns the full suite. Joe handles device review.
