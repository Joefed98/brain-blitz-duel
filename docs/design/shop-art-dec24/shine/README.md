# Shop art, shine pass: the first six (25 Dec 2026)

A finishing pass on colour, light and shine, towards the concept pictures. One sheet per item: the concept, the build
before this pass, and this pass, at shop size and on a player card at 375 × 667 and 390 × 844 (Racing Stripes is a car,
so it is shown in its game at those sizes). `*.clip.webp` shows the build before and this pass moving, side by side.

| Item | What changed | Name contrast* before → now | Files before → now |
|---|---|---|---|
| Season 1 Surge | Water with a dark core and white crests, brighter glass, a lit "1", glints that sit on real highlights, a pale-blue sweep | 5.8 → 5.3 | 54.7 → 62.8 KB (+15%) |
| Championship | Warm gold with near-black in its folds, a hotter cup, a ruby that burns, a gold sweep | 7.1 → 5.3 | 89.3 → 88.1 KB (−1%) |
| Firebird | Deeper crimson to white-hot tips, embers that spill light, a fire sweep | 5.8 → 5.8 | 141.5 → 151.1 KB (+7%) |
| Diamond | Stones that hold black, blue and white at once, bright silver, star glints, an ice sweep | 7.0 → 7.1 | 101.1 → 115.4 KB (+14%), shop 20.7 → 23.3 KB (+12%) |
| Charge | Dark wet stone against a blazing orb, plasma threads, light poured down the stair, warm windows | 2.7 → 5.2 | 66.1 → 72.6 KB (+10%) |
| Racing Stripes | Deep metallic blue under glass, white bands edged in cyan, chrome wheels, blue light on the road | no name on it | shop 22.3 → 23.9 KB (+7%) |

\* The white name (15 letters, plain colour) against the brightest 1% of what lies under its letters, over the light
layers' loop. The rule is 4.5:1. Charge missed it before this pass; the strip the name crosses is now shaded.

No item grew more than 20%. Each frame's glow is held to a faint haze inside its rails, so the centre stays see-through
and the smallest cards keep the room they had for the name.

## Two things to know

- **Racing Stripes was not showing in the game.** Apex's new car (racingRev 6, 24 Dec) ignored car paints, so an owner
  raced the plain red car. Racing Stripes now paints the new car. **Molten Gold and Neon Paint still don't show there**:
  they belong to the rest of the forty and are not fixed yet. The flat view (phones without 3D) already painted all
  three.
- Small shape changes: Charge's side towers lost their overhanging roofs for plain stepped spires, because the roofs
  read as pagodas. Nothing else was remodelled.

## Still short of the concept

- **Charge** (a still picture, so the concept could ship if Joe chooses): the concept has a wider, deeper scene, with
  cliffs, bridges and falls; ours is one tower seen close. Light can't close that.
- **Championship**: brighter and richer, but the wings are smaller and plainer than the concept's. Needs modelling.
- **Firebird**: the smallest gain of the six. The concept's feathers flow and overlap more. Needs modelling.
- **Racing Stripes**: the finish is close, but the concept is a closed sports car and Apex's car is open-wheeled.

Surge and Diamond are close. Surge's waves are still thinner than the concept's.

## Motion

Each of the five has its light layers (glow, twinkle, flowing water or embers) and the four frames a sweep in their own
colour. With Reduce Motion or Battery saver the layers stand still and lit and the sweep is off. Racing Stripes has no
loop of its own; it moves with the race.

## Rebuild

- Finish and materials: `scripts/identity-art/shop_shine.py`, `shop_rails.py` (frames), `shop_scenes.py` (Charge).
- Frames: `python scripts/identity-art/shop_frames.py <item>`; Charge: `python scripts/identity-art/card_arts.py card-art.tier.charge`.
- The car: `src/lib/three/games/racing6Car.ts`, `skins3d.ts`.
- Then `bun scripts/cosmetic-redraws.ts`, `card-frame-windows.ts`, `cosmetic-redraws.ts` again (it reads the windows), `shop-previews.ts`, `look-previews.ts`.
- Sheets and the contrast table: `bun scripts/shots/shop-shine.ts` (its header lists the modes).
