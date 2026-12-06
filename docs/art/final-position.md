# The art pass: final position (stage 12 A4, 6 Dec 2026)

Where every cosmetic and identity piece stands at the end of the stage 12 art pass (A1–A4: the studio, the Captain rig,
frames, card arts, name colours, the game looks, the light pass and the awards). "On" means its switch in
`src/config/cosmeticRedraws.ts` is true, so the app draws the studio render; "held" means the render is built, published and
wired but its switch is off until Joe says yes. Nothing here changes a game's play or scoring.

Contact sheet of every card art, frame and name colour as redrawn (held pieces labelled):
`screenshots/stage12-a4-dec-2026/contact-sheet/` (`arts-`, `frames-`, `names-` × `dark` / `light`), drawn by
`bun scripts/shots/a4-contact-sheet.tsx` on the real PlayerCard and mini card.

## Summary

| Group | Redrawn | On | Held |
| --- | --- | --- | --- |
| Card arts | 32 | 25 | 7 (withdrawn: restore lines below) |
| Frames | 17 | 7 | 10 (withdrawn: restore lines below) |
| Name colours | 11 | 7 | 4 (withdrawn: restore lines below) |
| Celebrations | 7 | 0 | 7 (three withdrawn: restore lines below; four not withdrawn, switch only) |
| Avatar finishes | 4 | 4 | 0 |
| Reactions | 6 | 3 | 3 (withdrawn: Spark, Zap, Retro Arcade; outside A4's brief) |
| Accessory | 1 | 0 | 1 (Neon Bolt, withdrawn; outside A4's brief) |
| Tile style | 1 | 1 | 0 (Circuit Trace, light pass swapped in 6 Dec 2026) |
| Special edition | 1 | 1 | 0 |
| Game looks (skins, world themes, card backs) | 27 | 27 | 0 |
| Award medallions | 4 | (today's) | A or B, for Joe's pick |

Founding Supporter's frame is rendered (`docs/art/blender/frames/frame.founding-supporter.webp`) but has no catalogue row
yet, so it is in neither the data nor the sheet.

## Card arts (32)

On (25): Galaxy, Lightning, Storm, Surge, Volt, Charge, Spark, Lava, Crimson, Emerald, Sunrise (`card-art.sunburst`),
Bolt Stripes, Grid, Waves, Hexes, Dots, Sunset, Neon City, Gold Circuit, Aurora, Neon Wave, Grid Runner, Neon Pulse,
Neon Circuit, Circuit.

Held (7, withdrawn since the 13 Nov 2026 review; redrawn and approved in A3): Top 500 (`card-art.tier.top-500`), Diamond
Plate, Neon Skyline, Frost, Royal, Joulz Navy, Static.

## Frames (17)

On (7): Plain, Bronze, Silver, Gold, Diamond, Obsidian, Neon Circuit.

Held (10, withdrawn; redrawn and approved in A2): Founding, Top 500, Championship, and the seven Season 1 frames
(Spark, Charge, Volt, Surge, Storm, Lightning, Top 500).

## Name colours (11)

On (7): Chrome, Amethyst, Gold Leaf, Emerald Glow, Prism, Neon Flux, Sapphire. Every one keeps all 128 test names at
4.5:1 or above (Neon Flux 4.66:1 at its hum's dimmest).

Held (4, withdrawn; redrawn in A3): Electric Orange, Neon Cyan, Neon Pink, Neon Red.

## Celebrations (7)

All seven are rendered on the Captain rig (A1) and all seven switches are off:

- Spotlight, Shockwave and Circuit Overload are also withdrawn: restore lines below (A4's brief).
- Confetti Pop, Fireworks, Gold Rush and Power Surge are not withdrawn; they need only their switches. Joe to say.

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

## Award medallions (for Joe's pick)

`screenshots/stage12-a4-dec-2026/awards-a-b.png`. Both keep the approved icons, raised in polished rich gold, on a
guilloché enamel face with a thicker polished gold rim and a soft gold glow, the badges' standard:

- A: Joulz navy (`trophy_build.py --award=navy`).
- B: each award its own badge enamel: Fastest Finger red, Perfectionist violet, Comeback Kid green, So Close blue
  (`--award=colour`). Recommended: each reads at a glance at the app's 36 px.

On Joe's pick: render at full quality, publish with `publish_trophies.py` (which rewrites `trophyArt.data.ts`'s hashes).

## Restore lines for Joe (not applied: nothing is switched on until he says yes)

On his yes these go into a new migration (`supabase/migrations/<date>_restore_a4_redraws.sql`, additive only, applied
on merge to main), with the matching switches set true in `src/config/cosmeticRedraws.ts`:

```sql
SELECT economy.restore_item('card-art.tier.top-500', 'Joe, <date>: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('card-art.diamond-plate', 'Joe, <date>: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('card-art.neon-skyline', 'Joe, <date>: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('card-art.frost', 'Joe, <date>: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('card-art.royal', 'Joe, <date>: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('card-art.joulz-navy', 'Joe, <date>: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('card-art.static', 'Joe, <date>: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('frame.founding', 'Joe, <date>: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.top-500', 'Joe, <date>: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.championship', 'Joe, <date>: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.s1-spark', 'Joe, <date>: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.s1-charge', 'Joe, <date>: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.s1-volt', 'Joe, <date>: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.s1-surge', 'Joe, <date>: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.s1-storm', 'Joe, <date>: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.s1-lightning', 'Joe, <date>: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('frame.s1-top-500', 'Joe, <date>: redrawn and approved (stage 12 A2)');
SELECT economy.restore_item('name-colour.electric-orange', 'Joe, <date>: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('name-colour.neon-cyan', 'Joe, <date>: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('name-colour.neon-pink', 'Joe, <date>: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('name-colour.neon-red', 'Joe, <date>: redrawn and approved (stage 12 A3)');
SELECT economy.restore_item('celebration.spotlight', 'Joe, <date>: redrawn and approved (stage 12 A1)');
SELECT economy.restore_item('celebration.shockwave', 'Joe, <date>: redrawn and approved (stage 12 A1)');
SELECT economy.restore_item('celebration.circuit-overload', 'Joe, <date>: redrawn and approved (stage 12 A1)');
```

These 24 are exactly the items still withdrawn (the 72 of `20261116800000_catalogue_withdrawn.sql` less every
`restore_item` since) that A4's brief brings back. Four more stay withdrawn, outside the brief: `avatar-accessory.neon-bolt`,
`reaction.spark`, `reaction.zap`, `reaction.retro-arcade` (all redrawn, switches off).

`economy.restore_item` clears the item's withdrawal (sold and given again as before), logs it in `economy.admin_log`, and
gives it to everyone it was owed to while withdrawn (season rewards, pass levels, badges). Nothing is deleted; no price or
ownership changes.

## Polish-week notes (no change now)

- Neon Table: a pale sheen on the left rail where the lacquer catches the key light; the corner pockets' outer ring
  reads slightly grey at game size (Joe, 6 Dec 2026).
- So Close's two bolts are small inside their medallion at 36 px (as approved 29 Nov 2026).
- From earlier: Sunset's sun is dim on the 96 px mini card; the plaque finish could be bigger and brighter; Iron Wall's
  skyline barely shows at phone size.
