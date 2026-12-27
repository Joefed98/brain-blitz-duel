# Joe’s third look · Top 500 and the race crew

[PR #1008](https://github.com/Joefed98/brain-blitz-duel/pull/1008#issuecomment-8122736120) can go to the captain independently. It contains the approved Sunburst, Peridot Cell, Cut Gold, pass rewards and ten badges. This review is a separate branch based on that split, `fe6352af2`. The **before** pictures come from `08f25192f`, the build Joe reviewed. The **after** pictures use the new WebPs with the app’s own avatar layers. Alternative badges B and C are review renders only.

## Top 500

**A · Black Prism** is my pick and the version in the app. The black glass leaves room for larger silver numerals. The faceted outline and spectrum edge distinguish it from Lightning Strikes even without motion. Two highlights travel between the glass rails for three turns of 3.4 seconds each. Reduce Motion, Battery saver, locked presentations and exported cards use the still. The separate ranked tier emblem stays as it was.

**B · Eclipse** sets a gold crescent inside a solar corona. **C · Regent** uses a ruby crown with a pointed base. Compare all three at 128, 16, 28 and 56 px. The last line pairs A with Lightning Strikes.

![Top 500, before, Black Prism, Eclipse and Regent](badge.png)

## Race crew

View at 100% for actual pixels. Follow the numbers into the full-size sheets. Ring colour, gaps, headpiece and optics carry identity. Look for Pinball’s bumper, Tempo’s waveform, Safe Cracker’s dial and Orbit’s tilted ring. Player paint still colours the shell. The lights and rim keep the pilot’s palette.

![All 32, before and after at 16 and 28 px](rows.png)

[01–08](crew-1.png) · [09–16](crew-2.png) · [17–24](crew-3.png) · [25–32](crew-4.png)

## Gem helmets

Ten materials on each of the 32 heads. Captain Joulz holds the visor shape constant for comparison. Ruby and Jade use saturated cuts with an inner light. Obsidian has broad, near-black mirror planes, Diamond has fine icy facets and Pearl has a smooth, warm, iridescent surface.

![All ten stones on Captain Joulz at 280, 16 and 28 px](stones.png)

## Build and verification

The 704 avatar files fell from 8,720,874 to 8,267,902 bytes. The largest is 17,972 bytes. Top 500 adds 1,638 bytes over the previous design. Only the rendered artwork, its presentation, hashes, 18 Shop previews and pixel reference changed in the app and test data. The Lightning Core outer layer fits inside the helmet slot. No changes to prices, unlocks, ownership, server decisions or bun.lock.

**No check line changed.** There are no old and new assertion lines to show. The avatar reference changed only in its picture payloads. Compared with both the split and the previous build, its dimensions (28 × 28), 32 IDs, four colour keys (-1, 0, 13, 31) and payload lengths match.

| Check | Result |
| --- | --- |
| Approved split | PASS · identity-art, icons, art, shop-pages, pass-screens, badges-screens, player-card, publish_rewards |
| Blender Cycles and composition | PASS · three Top 500 designs, 32 pilots, ten stones |
| publish_avatars, publish_rewards, shop-previews with --check | PASS · 704 avatar files, 62 reward files, 78 previews |
| icons-check, art-check, identity-art-check | PASS |
| design-lint | PASS after correcting the local animation property name flagged on the first run |
| player-card, badges-screens, you-page, identity-everywhere, profile-pages, identity-screens | PASS |
| leaderboards-ui, leaderboards-around-ui, leaderboards-daily-around-ui | PASS |
| cosmetics-art, cosmetics-motion, shop-tryon, shop-pages, pass-screens | PASS |
| identity-motion, live-art-motion | PASS · 63 and 441 checks |
| no-wrap, theme (badges, player card, avatar customisation, round leaderboard) | PASS · 28 no-wrap draws, eight themed variants including light mode |
| card-art-fit | PASS · 23,502 checks across 34 artworks and 18 frames. Minimum text contrast 4.6 to 1. |
| Chromium motion samples | PASS · 84, 220, 724 and 2,485 pixels changed by at least 10 levels in one colour channel between 0 and 900 ms at 16, 28, 56 and 128 px. No animation on Lightning Strikes or under Reduce Motion, Battery saver or lock. |
| Review gallery | PASS · replay and both still modes, all 32 entries at 16 and 28 px, 375 / 390 / 1360 px layouts |

Targeted local checks only. Physical device review and the batch suite belong to Joe and the captain.

## Rebuild

Run from the repository root with Blender 4.3.2, Pillow, NumPy, Bun and Chromium. The renderers share the second look’s light rig. Use a fresh output directory after changing geometry. The two proof commands are optional and write the small studies separately. The review builder reads the prior commit through Git.

```sh
D=docs/art/blender/dec27/third
OUT=$(mktemp -d)
blender -b -t 3 --python-exit-code 1 -P "$D/stones.py" -- "$OUT"
blender -b -t 3 --python-exit-code 1 -P "$D/crew.py" -- "$OUT" proof
python3 "$D/finish.py" "$OUT" proof
blender -b -t 4 --python-exit-code 1 -P "$D/crew.py" -- "$OUT"
blender -b -t 3 --python-exit-code 1 -P "$D/podium.py" -- "$OUT"
python3 "$D/finish.py" "$OUT"
python3 scripts/identity-art/publish_avatars.py "$OUT/heads" --px=280 --crew
python3 scripts/identity-art/publish_rewards.py "$D" --merge
bun scripts/shop-previews.ts $(ls public/shop | grep -E '^(avatar-(accessory|finish)|frame\.|celebration\.)' | sed 's/\.webp$//')
REVIEW_FILE="$OUT/Joulz-crew-glass.html" bun "$D/review.ts"
```

The picture recorder is `bun scripts/identity-art-record.ts`. The publishers and Shop preview builder also accept `--check`.
