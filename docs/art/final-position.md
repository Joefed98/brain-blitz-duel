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
| Celebrations | 7 | 0 | 7 (the redraws show Captain Joulz, not the winner's own avatar: see Celebrations) |
| Avatar finishes | 4 | 4 | 0 |
| Reactions | 6 | 3 | 3 (withdrawn: Spark, Zap, Retro Arcade; outside A4's brief) |
| Accessory | 1 | 0 | 1 (Neon Bolt, withdrawn; outside A4's brief) |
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

## Celebrations (7, held)

All seven are rendered on the Captain rig (A1), but each render stands Captain Joulz on the plinth where the winner's own
avatar goes: the redraws have no avatar slot, so switched on they would never show the winner (cosmetics-art-check's
"a celebration draws the player's own avatar and place" fails, as on 4 Dec 2026, when Joe switched four back off for
this). The A1 follow-up (the winner's avatar disc on the plinth, Captain Joulz cheering beside it) was never rendered.
So on 6 Dec 2026 all seven switches stay off and Spotlight, Shockwave and Circuit Overload stay withdrawn (left out of
the restore migration), until the avatar redraw is made and Joe has seen it. Flat Confetti Pop, Fireworks, Gold Rush
and Power Surge (not withdrawn) keep drawing as today.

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

Joe said yes on 6 Dec 2026. 21 of the 24 lines below are in the migration, with their switches on in the same change;
the three celebration lines wait for the celebrations' avatar redraw (see Celebrations):

```sql
SELECT economy.restore_item('card-art.tier.top-500', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('card-art.diamond-plate', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('card-art.neon-skyline', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('card-art.frost', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('card-art.royal', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('card-art.joulz-navy', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('card-art.static', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('frame.founding', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.top-500', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.championship', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.s1-spark', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.s1-charge', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.s1-volt', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.s1-surge', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.s1-storm', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.s1-lightning', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.s1-top-500', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('name-colour.electric-orange', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('name-colour.neon-cyan', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('name-colour.neon-pink', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('name-colour.neon-red', 'Joe, 6 Dec 2026: redrawn and approved (stage 12 A3)');
-- waiting for the celebrations' avatar redraw (not in the migration):
SELECT economy.restore_item('celebration.spotlight', 'Joe, <date>: redrawn and approved (stage 12 A1)');
SELECT economy.restore_item('celebration.shockwave', 'Joe, <date>: redrawn and approved (stage 12 A1)');
SELECT economy.restore_item('celebration.circuit-overload', 'Joe, <date>: redrawn and approved (stage 12 A1)');
```

Still withdrawn after the migration (7): the three celebrations above and, outside A4's brief, `avatar-accessory.neon-bolt`,
`reaction.spark`, `reaction.zap`, `reaction.retro-arcade` (all redrawn, switches off; before/after
`screenshots/stage12-a4-dec-2026/withdrawn-four-before-after.png`, for Joe). Founding Supporter waits for its catalogue
entry.

`economy.restore_item` clears the item's withdrawal (sold and given again as before), logs it in `economy.admin_log`, and
gives it to everyone it was owed to while withdrawn (season rewards, pass levels, badges). Nothing is deleted; no price or
ownership changes.

## Polish-week notes (no change now)

- Neon Table: a pale sheen on the left rail where the lacquer catches the key light; the corner pockets' outer ring
  reads slightly grey at game size (Joe, 6 Dec 2026).
- So Close's two bolts are small inside their medallion at 36 px (as approved 29 Nov 2026).
- From earlier: Sunset's sun is dim on the 96 px mini card; the plaque finish could be bigger and brighter; Iron Wall's
  skyline barely shows at phone size.
