# Joulz Ranked · Full

[Open the final ladder at native size](ladder.png) for all seven tiers on the dark and light app backgrounds. View at 100% to judge the small marks.

![Full ladder on dark and light backgrounds](ladder.png)

The faceted gem grows from Spark’s plain metal seat into stepped armour and flat bands. Storm separates the shoulders from the gem with dark channels. Lightning adds the bent bands and a stronger arc. Top 500 has three raised plates in front of an open gold halo. The background shows through the ring.

The 15 shipped WebPs match the sheet inputs byte for byte. The seven large sources are 503 × 578. Six simplified models cover widths through 32 px. Top 500 has two more small casts, one through 20 px and the other through 32 px. Both have 64 × 80 source pixels. The 16 px treatment gives more space to the ring. Canvas cards select by painted width. Promotion and weekly sharing continue to request large art.

The delivered set totals 225,824 bytes, up from 200,190 bytes. The largest file is 53,092 bytes. Existing SVG fallbacks, placement seal, division markers, number labels, ranking rules, rewards and tournament mapping are unchanged.

## Before and after

Open a picture to see the comparison at native size. Main at `b6cdac5858` comes first. Full comes second. The stage comparisons read top to bottom. Welcome’s Lightning illustration is 130 instead of 146 design pixels wide and starts 9 pixels lower so its right wing clears the card. All pictures are local Chromium captures or canvas exports. Long pages are cropped to the relevant section.

The shared component examples use fixed player and season data so earned marks are visible. The same examples cover other screens using that component. They do not represent separate navigation tests of every host page.

| Screen or component | Picture | Where to look |
| --- | --- | --- |
| Home • PlayerBanner | [Screen](screens/home.webp) | 76 px in the rating banner |
| Compete • StandingPanel | [Screen](screens/compete.webp) | 76 px in the shared Ranked panel |
| Compete • Storm | [Screen](screens/storm.webp) | Recesses between gem, armour and stepped bands |
| Compete • leaderboard preview | [Screen](screens/compete-board.webp) | Card bands and compact player chips |
| Ranked • RatedHome | [Screen](screens/ranked.webp) | 76 px standing |
| Ranked • TierLadder | [Screen](screens/ladder.webp) | 40 px standing and all seven tiers at 56 px |
| Welcome • WelcomeNext | [Screen](screens/welcome.webp) | Spark, Volt and Lightning at 60, 82 and 130 px |
| Match found • live | [Screen](screens/match.webp) | VsFace, 28 px |
| Match found • recorded | [Screen](screens/recorded.webp) | VsFace, 28 px |
| Ranked • filling a multiplayer match | [Component](screens/fill.webp) | MultiFilling, 28 px for placed live players |
| Ranked • multiplayer result | [Screen](screens/multi.webp) | MultiFinal, 28 px on the podium and placing rows |
| Ranked • result | [Screen](screens/win.webp) | 44 px after a rated match |
| Ranked • placement reveal | [Screen](screens/reveal.webp) | 176 px after placement |
| Promotion • 375 × 667 | [Stage](screens/forge-375.webp) | Cracks, impact and landing at 1,220, 1,450 and 2,140 ms |
| Promotion • 390 × 844 | [Stage](screens/forge-390.webp) | Same three frames on the taller stage |
| Ranked • after Continue | [Screen](screens/continue.webp) | 44 px result once the promotion closes |
| Ranked • division up | [Stage](screens/division.webp) | 150 px inline scene with division bars |
| Ranked • tier down | [Stage](screens/down.webp) | 150 px inline scene |
| Career • match report | [Screen](screens/career.webp) | MatchReport, 36 px beside the rating change |
| Leaderboards • ranked rows | [Screen](screens/leaderboard.webp) | BoardList and RowBand, 22 px |
| Leaderboards • categories | [Screen](screens/category.webp) | Shared card bands in category rankings |
| Leaderboards • slim rows | [Component](screens/slim.webp) | 20 px for visible ranked players without a card |
| Room • card opened from standings | [Screen](screens/room.webp) | A player’s tier on the expanded card |
| Tournament arena • live standings | [Screen](screens/arena.webp) | Live board using the shared band |
| Activity feed • tier changes | [Screen](screens/feed.webp) | FeedRows, 32 px |
| Activity feed • row and sheet | [Component](screens/detail.webp) | FeedBits and FeedSheet, 32 and 84 px |
| Profile • season peak and history | [Component](screens/history.webp) | SeasonSection, 36 px with season label |
| Season reward notice | [Component](screens/notice.webp) | SeasonNotice, 36 px |
| Trophy shelf and cabinet | [Component](screens/shelf.webp) | TournamentHub, 44 and 48 px |
| Season marks | [Component](screens/season.webp) | SeasonEmblem with the season and Top 500 labels |
| Player cards • full and mini | [Component](screens/cards.webp) | PlayerCards, sized to the available card width |
| Player identities | [Component](screens/bands.webp) | PlayerBand 22 px, PlayerChip 16 px, Top500Line 16 px and CardStrip 16 or 18 px |
| Weekly share image | [Export](screens/weekly.webp) | The actual 1,080 × 1,350 share export with the large Crown |
| Canvas • full player card | [Component](screens/full.webp) | paintCard at a 600 px output width |
| Canvas • mini player card | [Component](screens/mini.webp) | paintCard at a 600 px output width |
| Design gallery | [Component](screens/design.webp) | MotifsShowcase and dev-design sizes of 96, 150, 64 and 28 px |

### Other hosts of the same artwork

- The [band, chip and nameplate](screens/bands.webp) and [card](screens/cards.webp) comparisons cover profile and friend cards, room lobby, chat, answer reveal, results, standings, knockout, podium, awards, report sheets, tournament event and live standings, King of the Hill, live follow, ticker and TV views when player rank data is available. They use PlayerCards, RoomPlayer, NameplateStrip or BoardList.
- The [season marks](screens/season.webp) appear on You and in tournament results. The reward notice uses the same mark in the phone shell and desktop frame.
- The [canvas cards](screens/mini.webp) also supply the player pictures in moments. The [weekly image](screens/weekly.webp) uses its own large emblem.
- The career overview and profile rating box display rating text. The career emblem is in the [match report](screens/career.webp). Unplaced players keep their sealed mark.

### Promotion

The stage reads both large URLs through `tierEmblem`. The existing clock cracks Volt, bursts into Surge and settles on the new art. The replay was sought back to zero and sampled again at both viewport sizes. At 375 × 667 the stage uses the 180 px image box. At 390 × 844 it uses 220 px. The crack, burst, reflection, placement text and player card keep their original timing and layout. The mini card also picks up the new tier. There is no new animation timer or change to promotion eligibility.

### Reproduction and checks

Run `bash scripts/identity-art/competition/render.sh <empty-directory> --check` with Blender 4.3.2, Python, NumPy and Pillow. The ladder geometry is in `ladder.py`, the glow and electrical arcs in `tier_light.py`. The existing publishers encode the WebPs and update the content hashes.

| Local check | Result | Coverage |
| --- | --- | --- |
| competition/render.sh --check | PASS | Blender casts, lighting, 35 variants, both publishers and their data files |
| theme-check | PASS | 18 targeted draws plus both Ranked Welcome themes after the fit adjustment |
| no-wrap-check | PASS | 22 targeted draws plus Ranked Welcome at 414 × 896, 375 × 667 and 1440 × 900 after the adjustment |
| design-lint-check | PASS | Changed lines and player colour tokens |
| icons-check | PASS | 61 icons and their generated data |
| art-check | PASS | 1,132 checks |
| identity-art-check | PASS | 2,915 checks |
| promotion-hit-check | PASS | 179 checks across all tiers |
| moments-group1-check | PASS | 133 assertions |
| rated-screens-check | PASS | 365 checks |
| rated-multi-check | PASS | 176 checks |
| career-ui-check | PASS | 58 checks |
| leaderboards-ui-check | PASS | 60 checks |
| player-card-check | PASS | 1,931 checks |
| identity-everywhere-check | PASS | 98 checks |
| seasons-screens-check | PASS | 28 checks |
| profile-pages-check | PASS | 36 checks |
| share-check | PASS | 277 checks |

The two screen sweeps used the repository’s screen filters with `--part=2/6`. The additional Welcome runs covered the entire “what next, Ranked open” filter. The app-wide suite and physical devices remain with the batch and Joe. No test lines, limits or fixtures changed. The lockfile matches main byte for byte.
