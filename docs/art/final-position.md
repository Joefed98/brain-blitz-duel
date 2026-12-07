# The art pass: final position (stage 12 A4, 6 Dec 2026)

Where every cosmetic and identity piece stands at the end of the stage 12 art pass (A1–A4: the studio, the Captain rig,
frames, card arts, name colours, the game looks, the light pass and the awards). "On" means its switch in
`src/config/cosmeticRedraws.ts` is true, so the app draws the studio render; "held" means the render is built, published and
wired but its switch is off until Joe says yes. Nothing here changes a game's play or scoring.

Contact sheet of every card art, frame and name colour as redrawn (all on since 6 Dec 2026):
`screenshots/stage12-a4-dec-2026/contact-sheet/` (`arts-`, `frames-`, `names-` × `dark` / `light`), drawn by
`bun scripts/shots/a4-contact-sheet.tsx` on the real PlayerCard and mini card.

## Summary

| Group | Redrawn | On | Held |
| --- | --- | --- | --- |
| Card arts | 32 | 32 | 0 (7 restored 6 Dec 2026) |
| Frames | 17 | 17 | 0 (10 restored 6 Dec 2026) |
| Name colours | 11 | 11 | 0 (4 restored 6 Dec 2026) |
| Celebrations | 7 | 7 | 0 (#596's avatar redraw merged in; 3 restored 6 Dec 2026) |
| Avatar finishes | 4 | 4 | 0 |
| Reactions | 6 | 6 | 0 (Spark and Zap redrawn again and restored 6 Dec 2026) |
| Accessory | 1 | 1 | 0 (Neon Bolt, restored 6 Dec 2026) |
| Tile style | 1 | 1 | 0 (Circuit Trace, light pass swapped in 6 Dec 2026) |
| Special edition | 1 | 1 | 0 |
| Game looks (skins, world themes, card backs) | 27 | 27 | 0 |
| Award medallions | 4 | 4 (B, published 6 Dec 2026) | 0 |

Founding Supporter's frame is rendered (`docs/art/blender/frames/frame.founding-supporter.webp`) but has no catalogue row
yet, so it is in neither the data nor the sheet.

## Card arts (32, all on)

On: Galaxy, Lightning, Storm, Surge, Volt, Charge, Spark, Lava, Crimson, Emerald, Sunrise (`card-art.sunburst`),
Bolt Stripes, Grid, Waves, Hexes, Dots, Sunset, Neon City, Gold Circuit, Aurora, Neon Wave, Grid Runner, Neon Pulse,
Neon Circuit, Circuit; and, restored and switched on 6 Dec 2026 (withdrawn since the 13 Nov 2026 review, redrawn and
approved in A3): Top 500 (`card-art.tier.top-500`), Diamond Plate, Neon Skyline, Frost, Royal, Joulz Navy, Static.

## Frames (17, all on)

On: Plain, Bronze, Silver, Gold, Diamond, Obsidian, Neon Circuit; and, restored and switched on 6 Dec 2026 (redrawn and
approved in A2): Founding, Top 500, Championship, and the seven Season 1 frames (Spark, Charge, Volt, Surge, Storm,
Lightning, Top 500). Their card windows re-measured (`bun scripts/card-frame-windows.ts`).

## Name colours (11, all on)

On: Chrome, Amethyst, Gold Leaf, Emerald Glow, Prism, Neon Flux, Sapphire; and, restored and switched on 6 Dec 2026
(redrawn in A3): Electric Orange, Neon Cyan, Neon Pink, Neon Red. Every one keeps all 128 test names at 4.5:1 or above
(Neon Flux 4.66:1 at its hum's dimmest).

## Celebrations (7, all on)

The seven celebrations with the winner's own avatar on the drum and Captain Joulz cheering beside it (#596, branch
`claude/stage12-celebrations-avatar`, approved by Joe on 4 Dec 2026), merged into this branch on 6 Dec 2026. All seven
switches on; Spotlight, Shockwave and Circuit Overload restored in the migration.

## Frames on the mini card

The redrawn Founding, Top 500, Championship and Season 1 frames carry their plate on top, so their content box is
shorter (windows re-measured). On the mini card: the Title line drops first where the row is short (the existing rule),
and where the row is shorter than the avatar (64 units) or the emblem over the pins (68), both are drawn smaller to fit
it (`fit` in `MiniPlayerCard`, `data-fit` in card.css; Founding 0.96, Top 500 0.96, Championship 0.87; every other frame
unchanged, markup and all). Neon Pulse's veil 0.74 → 0.80 so its signature line keeps 4.5:1 under S1 Storm at 96 px.

## The game looks (27, all on)

- Crazy Golf: Watermelon, Disco, Neon Glow, Plasma; the Neon Course. Since 6 Dec 2026 each rendered ball draws a 2-unit
  dark rim inside the ball (size unchanged), so skins-check's 3:1 line describes what is drawn (Watermelon 3.78:1, the
  others 5.30:1).
- Cue Ball: Pixel Pool, Galaxy Set, Neon 8-Ball, Neon Ball Set; the Neon Table (A4, switched on 6 Dec 2026: cyan neon
  frame, pink channel tube and pocket rings, lit sights; balls 3.02–10.45:1 on its cloth).
- Curl Champ: Glacier, Aurora, Neon Stones; the Neon Rink.
- Full House: Midnight Felt, Crimson Velvet, Neon Felt. Card backs: Royal Damask, Holo Foil, Neon.
- Apex: Racing Stripes, Molten Gold, Neon Paint (A4, switched on 6 Dec 2026: 8.75 / 7.90 / 6.91:1 on the road); the
  Neon Night.
- Top Bins: Comet, Retro Leather, Neon Football (A4, switched on 6 Dec 2026: 3.77:1 on the brightest pitch, with the
  dark rim).

## The light pass (A4, swapped in 6 Dec 2026)

Clutch (polished gold plaque), Captain's Calls (glazed ceramic), Neon Signs (tubes in their own colour in a gunmetal box)
and Circuit Trace (a denser board): `emote4.*` and `tile4.circuit` in public/, in place of `emote2.*` and `tile2.circuit`.

## Award medallions (B, published 6 Dec 2026)

Joe picked B (6 Dec 2026): each award its own badge enamel (Fastest Finger red, Perfectionist violet, Comeback Kid
green, So Close blue), the approved icons raised in polished rich gold on a guilloché face, a thicker polished gold rim
and a soft gold glow (`trophy_build.py --award=colour`; the A/B sheet `screenshots/stage12-a4-dec-2026/awards-a-b.png`).
Masters in `docs/art/blender/awards/award/`, published by `python3 -I scripts/identity-art/publish_trophies.py
docs/art/blender/awards --close=bolts --awards-only` (the new `--awards-only` mode keeps every other trophy, medal and
podium file's bytes; `trophyArt.data.ts` changes only `AWARD_ART`'s four hashes and the byte total).

## The restores (applied on merge: `supabase/migrations/20261206120000_restore_a4_redraws.sql`)

Joe said yes on 6 Dec 2026: 28 lines, the 24 of A4's list plus Neon Bolt, Retro Arcade, Spark and Zap (Spark and Zap
redrawn again first: `screenshots/stage12-a4-dec-2026/spark-zap-before-after.png`), each with its switch on in the same
change. After it nothing from the 13 Nov 2026 review stays withdrawn. Founding Supporter waits for its catalogue entry.

`economy.restore_item` clears the item's withdrawal (sold and given again as before), logs it in `economy.admin_log`, and
gives it to everyone it was owed to while withdrawn (season rewards, pass levels, badges). Nothing is deleted; no price or
ownership changes.

## Polish-week notes (no change now)

- Neon Table: a pale sheen on the left rail where the lacquer catches the key light; the corner pockets' outer ring
  reads slightly grey at game size (Joe, 6 Dec 2026).
- So Close's two bolts are small inside their medallion at 36 px (as approved 29 Nov 2026).
- From earlier: Sunset's sun is dim on the 96 px mini card; the plaque finish could be bigger and brighter; Iron Wall's
  skyline barely shows at phone size.
