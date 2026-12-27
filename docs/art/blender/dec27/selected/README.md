# Selected art · 27 December

> **Review archive.** Joe approved the balances, star, pass marks and ten badges. PR #1008 ships only those selections. Top 500 and the crew shown here are retained for comparison, with the batch versions left in the app.

[Draft PR 1008](https://github.com/Joefed98/brain-blitz-duel/pull/1008) includes the [batch at e9b6aa3fd](https://github.com/Joefed98/brain-blitz-duel/commit/e9b6aa3fd). These are the before and after pictures for Joe’s picks from the [second look](../second/). The [inventory](../README.md) records the previous drawings and where they appeared.

## Review sheets

Each pair shows the previous batch on the left and the new WebPs on the right. Open the PNG at 100% for the 16 px samples under each picture. The balance sheet uses a common 132 px display area for the largest export and enlarges the smaller exports for comparison. The other sheets use the native file dimensions.

| Sheet | What to look for |
| --- | --- |
| [Balances, stars and pass rewards](balances.png) | Sunburst in brighter yellow gold, Peridot Cell with a light green lower edge, Cut Gold, brass ticket, sapphire freeze and Ice and Silver title |
| [Competitive badges](competition.png) | The five rarities progress from copper to jade, red, violet and cyan. Count the lights under the mark from one to five. |
| [Crew 1](crew-1.png) · [Crew 2](crew-2.png) · [Crew 3](crew-3.png) · [Crew 4](crew-4.png) | All 32 default looks, from Captain Joulz to Orbit |
| [Finishes](finishes.png) · [Gems](gems.png) | All seven finishes and ten gems on the same pilot |

![Balances and pass rewards](balances.png)
![Competitive badges](competition.png)

## What changed

- The shared Coin and JoulesBolt components and the Shop and pass use the same two renders. Ticket, freeze and title now have their own pictures. The small ticket has a one-pixel inset at 1×.
- The shared star icon, earned level stars, Daily, reveal effects, passed meter marks and the live and shared player cards use Cut Gold. Unlit slots, the Expert crown, legacy three-metal tiers and in-game pickups keep their previous meanings and drawings.
- Lightning Strikes and Top 500 have polished black faces, cyan metal, a bright crown, paired arcs and glints. The effect is baked into the render. There is no new movement or reduced-motion dependency. The pair bypass the metal tint on both live and shared cards so even a bronze frame keeps the cyan. The separate rank emblems are unchanged.
- The five race crew helmet styles carry the 32 existing identities through tint, neon, solid finishes and gems. The other 27 pilots have their own game marks. Lightning Core’s existing streaks now fit inside its allotted space. The accessory, named special edition and guest icons remain separate. Eighteen Shop previews that show a pilot were rebuilt.
- Ownership and balances still come through the same server paths. No changes to prices, rewards, eligibility, scoring, unlocks, equipment selection, server code or bun.lock. No new HTML payload is created on render.

## Delivery size

Only files added or replaced in the app are counted. The PNG review sheets and Blender inputs stay outside the app.

| Group | Files after | Before, bytes | After, bytes |
| --- | ---: | ---: | ---: |
| Avatar art | 704 | 9,123,388 | 8,720,874 |
| Competitive badges | 11 | 73,426 | 68,180 |
| Balances, star and pass marks | 18 | 15,012 | 47,120 |
| Shop previews | 18 | 391,120 | 437,502 |
| **Total** | **751** | **9,602,946** | **9,273,676** |

The largest avatar file is 16,656 bytes. The six currency files now share a folder with twelve additional WebPs for the star and the three pass marks. The unchanged Plus files are excluded.

## Rebuilding

Run from the repository root with Blender 4.3.2, Pillow, Bun and Chromium. The Cycles scripts share the approved second-look geometry and studio. The crew renderer builds five sets of material plates and 32 visibility masks. Use a fresh render directory when changing the models. Blender 4.3 uses the glass IOR without the newer dispersion sockets. The masks remain lossless and the crew colour plates use a small grain filter and WebP quality 63.

```sh
D=docs/art/blender/dec27/selected
OUT=$(mktemp -d)
blender -b -t 2 --python-exit-code 1 -P "$D/build.py"
blender -b -t 3 --python-exit-code 1 -P scripts/identity-art/race_crew.py -- "$OUT" plates heads composite
python3 scripts/identity-art/publish_avatars.py "$OUT/heads" --px=280 --crew
python3 scripts/identity-art/publish_rewards.py "$D" --merge
bun scripts/icons-build.ts
bun scripts/shop-art.ts
bun scripts/shop-previews.ts $(ls public/shop | grep -E '^(avatar-(accessory|finish)|frame\.|celebration\.)' | sed 's/\.webp$//')
REVIEW_FILE=/tmp/Joulz-selected.html bun "$D/sheets.tsx"
```

The two publishers and three Bun builders accept `--check`. The archive reader in `sheets.tsx` needs the batch commit available locally. After an approved change to the avatar pixels, `bun scripts/identity-art-record.ts` records the new picture reference.

## Check changes

**No assertion, threshold, check script or test case changed in this PR relative to the target branch.** There are no old and new lines of that kind to approve. The only fixture update is `scripts/fixtures/identity-art-reference.json.gz`, from 107,755 to 140,189 bytes. The recorder replaced the 28 × 28 thumbnails. The IDs, keys, dimensions and four colours `[-1, 0, 13, 31]` are identical. Two recordings matched byte for byte.

The batch advanced from `7f8192d7a` to `7fedb28bf` during checks. Its art inputs are identical. For clarity, the two lines inherited from [the batch’s own check commit](https://github.com/Joefed98/brain-blitz-duel/commit/7fedb28bf) are shown here. Both are already on the target branch.

```diff
diff --git a/scripts/desktop-fairness-check.ts b/scripts/desktop-fairness-check.ts
index 4dd86cc6c..96a4f612e 100644
--- a/scripts/desktop-fairness-check.ts
+++ b/scripts/desktop-fairness-check.ts
@@ -175 +175 @@ const ALL_GAMES = [
-  { type: "pool", name: "Cue Ball (rotate)", mode: "rotate", part: 1 },
+  { type: "pool", name: "Cue Ball (tall)", mode: "tall", part: 1 },
diff --git a/scripts/desktop-layout-check.ts b/scripts/desktop-layout-check.ts
index 2969e03a9..f8cddfbdb 100644
--- a/scripts/desktop-layout-check.ts
+++ b/scripts/desktop-layout-check.ts
@@ -261 +261 @@ function probe() {
-      return { w: c.width, h: c.height, cssW: c.offsetWidth, cssH: c.offsetHeight, softwareVault, scale, idleFx: c.matches(".bomb-fx") };
+      return { w: c.width, h: c.height, cssW: Math.round(c.getBoundingClientRect().width / scale), cssH: c.offsetHeight, softwareVault, scale, idleFx: c.matches(".bomb-fx") };
```

The next [batch update, e9b6aa3fd](https://github.com/Joefed98/brain-blitz-duel/commit/e9b6aa3fd), changed only its practice receipt check. Those two lines also belong to the base.

```diff
diff --git a/scripts/practice-receipt-check.ts b/scripts/practice-receipt-check.ts
index 1f9686f9e..ca4ca2346 100644
--- a/scripts/practice-receipt-check.ts
+++ b/scripts/practice-receipt-check.ts
@@ -113 +113 @@ ok((page.match(/beginRound\(\);/g) ?? []).length >= 2, "both ways into the round
-ok(!/setStartedAt\(Date\.now\(\)\);\s*setStage\("puzzle"\)/.test(page.replace(/const beginRound[\s\S]*?\}, \[sealed\]\);/, "")), "no other path starts the round without the token");
+ok(!/setStartedAt\(Date\.now\(\)\);\s*setStage\("puzzle"\)/.test(page.replace(/const beginRound[\s\S]*?\}, \[sealed, type\]\);/, "")), "no other path starts the round without the token");
@@ -123 +123 @@ for (const [path, tags] of [
-ok((fns.match(/__dealtAt: Date\.now\(\)/g) ?? []).length === 3, "live deals, the same deal again and the intro example are sealed with the deal's time");
+ok((fns.match(/__dealtAt: Date\.now\(\)/g) ?? []).length === 4, "live deals, a hill's one try, the same deal again and the intro example are sealed with the deal's time");
```

## Local verification

The captain owns the full suite. These are targeted local runs, including headless Chromium and PostgreSQL 17. There was no physical device testing.

| Builder or recorder | Result |
| --- | --- |
| Blender selected art | PASS · six marks and eleven badges |
| Blender race crew | PASS · 32 pilots, 22 files per pilot |
| `publish_avatars.py --check` | PASS · 704 WebPs and URL table |
| `publish_rewards.py --merge --check` | PASS · 62 WebPs and URL table, including the 11 new badges |
| `icons-build.ts --check` | PASS · 61 source icons, unchanged SVG table |
| `shop-art.ts --check` | PASS · 21 WebPs and URL table |
| `shop-previews.ts --check` | PASS · 18 rebuilt, 78 in the catalogue |
| `identity-art-record.ts` | PASS · two identical sets of 128 thumbnails |
| `sheets.tsx` and review HTML | PASS · 136 small slots at 16 px, no horizontal overflow at 375, 390 or 1360 px |

| Area | Local check | Final result |
| --- | --- | --- |
| Pictures and icons | `icons-check` | PASS |
| Pictures and icons | `art-check` | PASS |
| Pictures and icons | `identity-art-check` | PASS |
| Pictures and icons | `cosmetics-art-check` | PASS |
| Pictures and icons | `offline-art-check` | PASS |
| Balances, headers, Shop and pass | `coin-balance-check` | PASS |
| Balances, headers, Shop and pass | `header-line-check` | PASS |
| Balances, headers, Shop and pass | `header-overcharge-check` | PASS |
| Balances, headers, Shop and pass | `shop-pages-check` | PASS |
| Balances, headers, Shop and pass | `shop-tryon-check` | PASS |
| Balances, headers, Shop and pass | `pass-screens-check` | PASS |
| Identity and rooms | `account-screens-check` | PASS |
| Identity and rooms | `identity-everywhere-check` | PASS |
| Identity and rooms | `identity-screens-check` | PASS |
| Identity and rooms | `badges-screens-check` | PASS |
| Identity and rooms | `profile-pages-check` | PASS |
| Identity and rooms | `you-page-check` | PASS |
| Cards and motion | `player-card-check` | PASS |
| Cards and motion | `card-art-fit-check` | PASS |
| Cards and motion | `identity-motion-check` | PASS |
| Cards and motion | `cosmetics-motion-check` | PASS |
| Cards and motion | `live-art-motion-check` | PASS |
| Leaderboards | `leaderboards-ui-check` | PASS |
| Leaderboards | `leaderboards-around-ui-check` | PASS |
| Leaderboards | `leaderboards-daily-around-ui-check` | PASS |
| Game pages and practice | `games-moods-check` | PASS |
| Game pages and practice | `game-page-poster-check` | PASS |
| Game pages and practice | `practice-goals-check` | PASS |
| Game pages and practice | `practice-progress-check` | PASS |
| Game pages and practice | `practice-receipt-check` | PASS |
| Reveals and results | `fx-check` | PASS |
| Reveals and results | `app-moments-check` | PASS |
| Reveals and results | `reveal-score-check` | PASS |
| Reveals and results | `reveal-views-check` | PASS |
| Reveals and results | `results-rows-check` | PASS |
| Reveals and results | `results-meter-check` | PASS |
| Reveals and results | `rated-screens-check` | PASS |
| Reveals and results | `rated-multi-check` | PASS |
| Layout and design | `design-lint-check` | PASS |
| Layout and design | `theme-check` | PASS |
| Layout and design | `no-wrap-check` | PASS |
| Battery | `battery-check` | PASS across the idle run and isolated `loops` rerun |

### Coverage and reruns

- The theme and no-wrap filters covered the pass, Shop bundle and coins, profile badges and card, games catalogue, puzzle reveal, rated win and perfect Daily. All 78 layout draws and 66 theme draws passed. The latter measured 1,888 texts at 4.5:1 contrast or higher.
- Card fit passed 23,502 checks across 34 artworks and 18 frames, including six mini heights, full cards, chips, discs and the share canvas. The lowest text contrast measured was 4.6:1. The two legendary pins keep cyan in every frame.
- `app-moments-check` initially failed because the reveal had switched away from its expected star icon call. Restoring that call and rendering Cut Gold inside the shared icon fixed it. The original check passed.
- The first local runs of `identity-motion-check`, `card-art-fit-check` and `battery-check` hit a 240-second shell timeout. The first two passed without that wrapper. Battery passed all nine idle screens, but under concurrent load Breaker failed the visibility test at 11 fps playing, 0 hidden and 9 on return. The isolated `battery-check.ts loops` rerun passed at 52, 0 and 47 fps. The threshold stayed above 30 fps playing and on return.
- Account screens, identity everywhere and practice progress were rerun with the workspace PostgreSQL binaries after their initial runs omitted the database sections. All three passed including those sections.
- The first recorder run wrote the thumbnails but reported a missing browser favicon. A temporary link to the existing app favicon let it finish cleanly and was removed. The gallery was verified from its inline HTML because this Chromium blocks file navigation.
- The batch’s sound update and subsequent practice receipt check did not change the pictures. The publishers and generated tables were rechecked, along with the art, icon, balance, pass, Shop page, effects, moments, rated, results meter and design checks after the sound update. The latest practice receipt check passed all 3,128 checks.
