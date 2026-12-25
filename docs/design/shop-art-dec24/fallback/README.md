# The fallback list (25 December 2026)

> This records the December build. See the [25 December polish](../polish/README.md) for the current frames, file names and comparison sheets.

> **The pictures here named `*.AI-GENERATED.webp` were made by an image generator.** They are the art director's concept
> pictures, cropped and sized. Nothing in the app, the shop or the builders reads this folder. None may ship until Joe
> has said yes to that item **and** his adviser is comfortable with selling generated art.

Items whose build still falls short of its concept after the second pass. Both pictures side by side:
`../build/sheet-fallback.webp`. The list itself is `FALLBACK` in `scripts/shop-art-notes.ts`.

| Item | Why | In the app until Joe decides |
| --- | --- | --- |
| Season 1 Surge (`frame.s1-surge`) | Its foam reads as beads; the water is paler and flatter than the concept's | Today's frame |
| Championship (`frame.championship`) | A small, plain cup, a flat ribbon, and red without depth | Today's frame (its switch was off already) |
| Firebird (`frame.firebird`) | The bird holds up; the corners are plain beside the concept's plumes | New item: built, offered nowhere |

There are no game skins here: a skin must be the game's own drawing.

## What is in the folder

- `<item>.AI-GENERATED.webp`: the concept as that item's shop still, 720 × 312, no motion. The only source is the brief's
  sheet, so the picture is enlarged from 408 × 152 (Season 1 Surge, Championship) or 690 × 258 (Firebird), with the sample name and avatar
  baked in. It is good for judging, and as a shop picture. To be **worn** on a card, the item would also need a clean frame
  at 960 × 396 on a clear ground, without the name and avatar, which doesn't exist.
- `built/`: this pass's own Season 1 Surge and Championship stills, and Season 1 Surge's masters, kept so it can be switched on or taken further.

## What each answer means

- **Use the build:** Season 1 Surge gets its line back in `SHOP_FRAMES` (`scripts/cosmetic-redraws/v3/shop-dec24.ts`) and
  leaves `HELD` (`scripts/identity-art/shop_frames.py`), then `shop_frames.py --publish`. Firebird needs nothing.
  Championship: turn its switch on in `src/config/cosmeticRedraws.ts`.
- **Use the concept:** a clean picture first (above), then the adviser's yes, then a session to wire it in as a still.
- **Neither:** another pass on the build, or today's look stays.
