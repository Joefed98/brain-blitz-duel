# Joulz shop art · 25 December

Open an item below for its concept, the prior build and the new rendering. The middle column uses the Blender build at `5b6c352d59e1`, including the two stills held back from the app. The left column uses concept crops from `codex/shop-art-dec24` for review only. The app draws the player's name and avatar separately. The sample player appears only in previews and comparisons.

## What changed

- **Season 1 Surge** has a darker hollow, ribbons of white water and finer spray. **Championship** has a fluted cup, a ruby medallion, folded satin and mottled red enamel. Both now use their rebuilt frames. The Championship art switch has no effect on eligibility or grants.
- **Firebird** has overlapping fans with gold shafts on all four corners. It remains unlisted. **Diamond** has a wider centre stone and a deeper setting.
- **Charge** has a stepped approach, flanking towers and a smaller plasma globe in the composition. **Racing Stripes** keeps the open-wheel car, with a split stripe, wing flashes, brighter rims and more room around the nose in the preview.
- The other ten came from reviewing all 38 remaining items. Bronze's vents and Silver's blades lacked contrast. Gold's medal and laurel were small at phone size. The facets in Sapphire and Amethyst broke up the letters, while Chrome needed a stronger horizon. The Neon Bolt's enamel hid its veins. Emerald and Neon Pulse cropped out their reflections. Comet's thick seams hid the cooler iron between them.

The player card constrains the height of crests, so the cup and bird sit lower than the concept silhouettes. The Championship plaque remains live text. The two game skins use the games' 3D scenes and lighting, including the sunset track and stadium.

## Files and sizes

The [per-file report](sizes.csv) lists masters, wearables, stills and previews in bytes. Totals below count the wearable base and light layers. Racing Stripes and Comet are drawn in code, so their rows count the shop and Customise thumbnails. For Surge, the comparison uses the prior live frame's single file against both new layers together. Its new light layer is 6,170 bytes at 240 × 99 over a 960 × 396 frame. The prior Blender masters for that item are in the fallback archive.

| Comparison sheet | Before (bytes) | After (bytes) | Change |
| --- | ---: | ---: | ---: |
| [Season 1 Surge](frame.s1-surge.webp) | 45,826 | 54,746 | +19.5% |
| [Championship](frame.championship.webp) | 79,024 | 89,348 | +13.1% |
| [Firebird](frame.firebird.webp) | 146,482 | 141,464 | -3.4% |
| [Diamond](frame.diamond.webp) | 97,496 | 101,096 | +3.7% |
| [Charge](card-art.tier.charge.webp) | 70,840 | 66,060 | -6.7% |
| [Racing Stripes](game-skin.apex.racing-stripes.webp) | 25,056 | 25,612 | +2.2% |
| [Bronze](frame.bronze.webp) | 54,332 | 57,442 | +5.7% |
| [Silver](frame.silver.webp) | 59,804 | 54,162 | -9.4% |
| [Gold](frame.gold.webp) | 64,204 | 55,066 | -14.2% |
| [Sapphire](name-colour.sapphire.webp) | 4,802 | 4,972 | +3.5% |
| [Amethyst](name-colour.amethyst.webp) | 4,170 | 4,938 | +18.4% |
| [Chrome](name-colour.chrome.webp) | 904 | 922 | +2.0% |
| [Neon Bolt](avatar-accessory.neon-bolt.webp) | 6,346 | 6,250 | -1.5% |
| [Emerald](card-art.emerald.webp) | 57,358 | 48,258 | -15.9% |
| [Neon Pulse](card-art.neon-pulse.webp) | 52,454 | 48,274 | -8.0% |
| [Comet](game-skin.top-bins.comet.webp) | 35,670 | 37,642 | +5.5% |

## Rebuilding

Use the [build guide](../build/README.md) with Blender 5.3.1 as a Python module. The render scripts set the sample count and WebP settings per piece. The following commands use Bash brace expansion and a Python environment with bpy, Pillow, SciPy, NumPy and OpenEXR.

```bash
python scripts/identity-art/shop_frames.py frame.{s1-surge,championship,firebird,diamond,bronze,silver,gold}
python scripts/identity-art/card_arts.py card-art.{tier.charge,emerald,neon-pulse} name-colour.{chrome,amethyst,sapphire}
python scripts/identity-art/shop_objects.py acc5.bolt
bun scripts/cosmetic-redraws.ts
bun scripts/card-frame-windows.ts
bun scripts/cosmetic-redraws.ts
bun scripts/shots/shop-stills.ts frame.{s1-surge,championship,firebird,diamond,bronze,silver,gold} card-art.{tier.charge,emerald,neon-pulse} name-colour.{chrome,amethyst,sapphire} avatar-accessory.neon-bolt
# With Vite on port 5191
bun scripts/shots/skin-stills.ts game-skin.apex.racing-stripes game-skin.top-bins.comet
bun scripts/shop-previews.ts
bun scripts/look-previews.ts
# CONCEPTS holds upgrades.png and ideas.png from the concept branch
bun scripts/shots/shop-polish.ts "$CONCEPTS"
```
