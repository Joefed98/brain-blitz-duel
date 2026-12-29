# Art needed: Attention (Codex, branch `codex/painted-art-dec24`)

Three games take painted pictures. Every file below is loaded from exactly the path given; until it lands (or if it fails
to load) the game draws today's code-drawn picture, so files can land one scene at a time.

| Game | Files | Status |
| --- | --- | --- |
| Double Take (`spotdiff`) | 3 scenes: 3 bases + 36 patches | painted, merged (24 Dec) and in play; the bases stay; **17 of the 36 changes repainted for review on 26 Dec**, see [Back to Codex](#back-to-codex) |
| Matchmaker (`pairmatch`) | 32 card pictures | painted, merged |
| Common Ground (`commonground`) | 91 objects | painted, merged |

# Double Take: three painted scenes

Signed picture: `spotdiff/look/spotdiff.png` ("Last light"), all sizes and levels; `spotdiff/finish/finishes.png` for the
light. That picture is the **style** to match: a rich, warm, storybook painting with real light, texture and depth. Its
layout is not the one to copy: the place of every change is already fixed in the game's data (it is what the server grades
taps against), so the lighthouse, boat, lanterns and so on have to stand where the tables below say.

## 1. The canvas

- Every scene is **1200 x 1290 px**, opaque webp, sRGB, quality about 80, target 250 KB or less, 350 KB at most.
- All positions below are **pixels on that canvas**, from its top left. (The game's own unit is a third of this: canvas px
  = `x * 3` and `(y + 90) * 3`, for the `x, y, r` in `src/lib/duel/doubleTakePainted.ts`.) Paint larger if you like, at an
  exact multiple, and export at 1200 x 1290.
- How much of it shows: the full 1200 px width always; in height about **y 78 to 1242** on a 390 x 844 phone and about
  **y 196 to 1124** on a 375 x 667 phone. Every change sits between **y 270 and 1050** (only the market moon reaches a little above). Above and below is sky and
  foreground only: paint it fully, but nothing that matters and nothing that looks wrong when cropped off.
- No text, logo, frame, border, rounded corner or vignette. No people's faces, no brands.
- The panels are small (375 to 390 px wide on a phone), so big clear shapes; a changed object should still read at a third
  of the canvas size.

## 2. How the 12 changes are stored

A round deals two of the three scenes and, in each, 4, 6, 8 or 9 of its 12 changes. The **upper** panel shows the base
picture; the **lower** panel shows the base with the dealt changes drawn over it. So the changes are not separate paintings:

- `base.webp`: the scene with **none** of the changes.
- one **patch** per change, named by the change's id: a small transparent webp, drawn over the base at the fixed position in
  the table, that turns that one thing into its changed state.

The three kinds of patch:

| Kind | The base shows | The patch paints |
| --- | --- | --- |
| Recolour or swap | the original object | the same object, same outline, in its new state |
| Gone | the object | the background that was behind it, matching the base exactly around it |
| Added | nothing there | the new object, with its own small shadow or reflection |

Patch rules:

1. **Exact size.** The file is exactly the "size" in the table, and its top left goes at "top left". Do not trim it.
2. **Transparent wherever it does not change the base**, and fully transparent (alpha 0) along all four edges unless the
   edge is the canvas edge. Soft edges are fine. Do not ship an opaque rectangle: it can show as a faint box.
3. **Registered to the base.** Cut the patch from the same painting, so outline, light and grain line up to the pixel.
4. **Everything that changes stays inside the patch box.** The box is exactly the area where a tap on this change can
   count, so a change that spills out of it would be a fair tap marked as a miss. Its main body sits on "centre", at about
   "radius" in size, and may spread softly to the box. No long reflection, beam or glow that would change outside the box:
   keep reflections and halos of these 12 things short.
5. **Independent.** Any mix can be dealt, so no patch may rely on another. Boxes that overlap are never dealt together.
6. Same picture everywhere else. Nothing else in the scene may differ, and nothing else may look like a mistake (no
   half-hidden, blurred or doubled object a player could take for a difference).
7. The change must be fair: clear once seen, on its own colours, never a hair-thin or same-tone change. Do not make one
   louder than the meaning in the table; the ids, places and meanings are fixed and used in the game's own text.
8. Webp with alpha, quality about 85, normally 3 to 15 KB each.

A good way to work: paint the base; paint each change on its own layer over it at full canvas size; crop each layer to its
box; export. To check, lay all 12 patches on the base and compare it with the base alone.

## 3. File names

```
public/attention/spotdiff/harbour/base.webp
public/attention/spotdiff/harbour/<id>.webp      12 patches
public/attention/spotdiff/market/base.webp
public/attention/spotdiff/market/<id>.webp       12 patches
public/attention/spotdiff/camp/base.webp
public/attention/spotdiff/camp/<id>.webp         12 patches
```

39 files. The names are lower case and spelled as in the tables. A scene is used once its base **and** all 12 patches are
there; order of value: harbour (the signed picture), then camp, then market.

## 4. Today's drawings, for position only

In `docs/build-dec-2026/assets-needed/attention/`, each 1200 x 1290, so they can be laid under the painting:

- `spotdiff-<scene>-base.webp`: today's code-drawn scene without changes.
- `spotdiff-<scene>-changes.webp`: the same with all 12 changes, their patch boxes (yellow), centres and radii (pink
  circles), the change area y 270 to 1050 (white lines) and what a 375 x 667 phone shows (cyan lines).

Keep where the things are; the drawing itself is to be replaced. Where today's art spills out of its box (the harbour
boat's red reflection, the market's wide green awning, the camp's wide lantern glow), the painting must not.

## 5. The scenes

### Harbour at dusk: `public/attention/spotdiff/harbour/`

A lighthouse on rocks at the left, a sailing boat in the middle, a hill town and a pier with four lanterns at the right, mountains and a low sun, exactly the mood of the signed picture.

Fixed points (they do not change, and the game draws light on them):

- Lighthouse lamp: **156, 426**. Paint the lamp lit, but **no beam**: the game draws the beam, and swings it in both finishes.
- The pier lanterns stand at x 852, 942, 1032 and 1122, about y 750 to 786, all lit.
- Low sun, half behind the hills, near **864, 672**, with its glitter path on the water below it.
- Boat: hull about x 492 to 696, y 748 to 786; mast at x 594.

| File | Top left x, y | Size w x h | Centre x, y | Radius | Kind | The change |
| --- | --- | --- | --- | --- | --- | --- |
| `sail.webp` | 480, 570 | 240 x 180 | 588, 654 | 60 | recolour or swap | **The big sail turns red**: white in the base, red in the patch; hull, mast and reflection do not change. The sails fit in the box |
| `stripe.webp` | 60, 450 | 180 x 180 | 156, 546 | 48 | recolour or swap | **The lighthouse loses a red band**: the red band at this height becomes plain white tower |
| `window.webp` | 900, 450 | 240 x 240 | 1014, 582 | 36 | recolour or swap | **A window goes dark**: one lit window among the hill houses, unlit in the patch |
| `flag.webp` | 480, 390 | 240 x 240 | 603, 507 | 36 | gone | **The mast's pennant is gone**: a small yellow pennant at the masthead; only the pennant goes, the mast stays |
| `gull.webp` | 300, 270 | 180 x 240 | 384, 402 | 42 | added | **An extra gull**: one more gull like the few already in the sky; leave this spot empty in the base |
| `buoy.webp` | 240, 750 | 180 x 240 | 336, 858 | 39 | recolour or swap | **The buoy turns green**: red and white in the base, green and white in the patch |
| `lantern.webp` | 840, 690 | 180 x 180 | 942, 774 | 39 | recolour or swap | **A pier lantern is out**: the second of four pier lanterns, lit in the base; dark glass and no glow in the patch |
| `star.webp` | 960, 270 | 180 x 180 | 1056, 336 | 36 | gone | **The evening star is gone**: one bright star, clearly larger than the rest of the sky |
| `crab.webp` | 0, 810 | 180 x 240 | 90, 918 | 39 | added | **A crab on the rocks**: on a low rock, which is in the base |
| `rowboat.webp` | 720, 870 | 240 x 180 | 828, 978 | 42 | added | **A rowing boat on the water**: on open water |
| `fish.webp` | 420, 870 | 240 x 180 | 528, 972 | 36 | added | **A fish leaps from the sea**: a leaping fish with a small splash, on open water |
| `cloud.webp` | 660, 270 | 180 x 240 | 750, 390 | 48 | gone | **A cloud is gone**: one small separate cloud, all of it inside the box |

### Night market: `public/attention/spotdiff/market/`

Three striped stalls under a string of coloured bulbs, a cobbled street in front, roofs and a night sky behind. Same painter, same warmth as the harbour, at night.

Fixed points (they do not change, and the game draws light on them):

- String of bulbs across the whole width, about y 340 to 410; the bulb that changes is at 714, 402.
- A second front lantern that never changes: **642, 546**. The finishes throw their light from it.
- Counter top about y 750, street from about y 860.

| File | Top left x, y | Size w x h | Centre x, y | Radius | Kind | The change |
| --- | --- | --- | --- | --- | --- | --- |
| `bulb.webp` | 600, 270 | 240 x 240 | 714, 402 | 36 | recolour or swap | **A bulb turns blue**: one warm bulb on the string of lights becomes blue |
| `awning.webp` | 180, 450 | 180 x 240 | 276, 564 | 66 | recolour or swap | **An awning's stripes turn green**: red and white stripes become green and white. This stall awning is no wider than the box, or the green would run outside it |
| `lantern.webp` | 900, 450 | 180 x 180 | 990, 546 | 48 | gone | **A paper lantern is gone**: a round paper lantern hanging at the front |
| `apples.webp` | 480, 690 | 180 x 240 | 558, 816 | 48 | recolour or swap | **The apples turn yellow**: a crate of red apples; the crate stays |
| `sign.webp` | 780, 570 | 240 x 180 | 900, 654 | 42 | recolour or swap | **The fish sign becomes a star**: a small hanging sign with a fish; the same board with a star in the patch |
| `cat.webp` | 60, 750 | 240 x 240 | 186, 858 | 48 | gone | **The cat's tail is gone**: a black cat sitting on a crate; only the raised tail (left of the cat) goes |
| `moon.webp` | 960, 210 | 180 x 180 | 1056, 300 | 42 | gone | **The moon is gone**: a full moon, close to the top of the change area (its box reaches above it, over plain sky); keep its glow inside the box |
| `lantern2.webp` | 0, 390 | 180 x 180 | 72, 468 | 42 | recolour or swap | **A paper lantern turns blue**: a warm red and orange lantern at the left edge becomes blue |
| `barrel.webp` | 960, 810 | 180 x 240 | 1056, 936 | 48 | added | **A barrel by the stall**: on the street, right |
| `basket.webp` | 300, 870 | 180 x 180 | 384, 948 | 42 | added | **A basket on the street**: a basket of fruit on the street |
| `shoot.webp` | 240, 270 | 240 x 180 | 360, 342 | 36 | added | **A shooting star**: one short streak, all of it inside the box |
| `fishgone.webp` | 960, 630 | 180 x 180 | 1044, 726 | 36 | gone | **A fish is gone**: the last fish at the right of a row of fish on the counter; the others stay |

### Forest camp: `public/attention/spotdiff/camp/`

An orange tent glowing from inside, a campfire with a tripod, pines and mountains behind, a tall tree at the left with the owl and the lantern. Same painter, by moon and firelight.

Fixed points (they do not change, and the game draws light on them):

- Campfire: base at **696, 858**, flames up to about y 790. Paint it lit; the game adds sparks and light. The finishes throw their light from it.
- Tent: about x 300 to 612, peak at 456, 630, foot at y 856.
- Tree stump: about x 1080 to 1152, top at y 666.

| File | Top left x, y | Size w x h | Centre x, y | Radius | Kind | The change |
| --- | --- | --- | --- | --- | --- | --- |
| `moon.webp` | 840, 270 | 240 x 180 | 948, 372 | 54 | recolour or swap | **The full moon is a crescent**: a full moon in the base; the same moon as a crescent in the patch, its glow unchanged outside the box |
| `flap.webp` | 360, 690 | 180 x 180 | 450, 774 | 54 | recolour or swap | **The tent flap turns blue**: one side flap of the orange tent |
| `kettle.webp` | 660, 690 | 180 x 180 | 750, 780 | 42 | gone | **The kettle is gone**: hanging from a tripod by the fire; the tripod stays |
| `owl.webp` | 120, 450 | 180 x 180 | 216, 546 | 39 | recolour or swap | **The owl's eyes are shut**: an owl on the tree at the left, bright open eyes in the base, closed lids in the patch; the owl stays |
| `mushroom.webp` | 960, 750 | 180 x 240 | 1056, 882 | 42 | added | **One more mushroom**: a clump of red mushrooms is in the base; the patch adds one to it |
| `firefly.webp` | 480, 510 | 240 x 180 | 588, 594 | 36 | added | **An extra firefly**: one more like the few in the base; leave this spot empty in the base |
| `star.webp` | 480, 270 | 240 x 180 | 600, 348 | 30 | gone | **A bright star is gone**: one bright star, clearly larger than the rest of the sky |
| `lanternout.webp` | 240, 510 | 180 x 180 | 336, 612 | 36 | recolour or swap | **The lantern is out**: a lantern hanging from a branch, lit in the base, dark in the patch; a small glow, inside the box |
| `rabbit.webp` | 0, 870 | 240 x 180 | 120, 972 | 42 | added | **A rabbit in the grass**: in the grass, left |
| `axe.webp` | 1020, 570 | 180 x 180 | 1116, 654 | 42 | added | **An axe in the stump**: in the top of a tree stump that is in the base |
| `bat.webp` | 0, 270 | 180 x 240 | 102, 390 | 36 | added | **A bat flies past**: in open sky, left of the tree; readable against the night (a lit rim, no halo box) |
| `pack.webp` | 480, 870 | 240 x 180 | 588, 966 | 42 | added | **A backpack by the tent**: on the grass near the fire |

Boxes that reach the canvas edge (`crab`, `lantern2`, `rabbit`, `bat`, `axe`) may be painted right up to that edge.

## 6. What the game draws itself (do not paint)

The rings round finds, the red cross on a miss, the lighthouse beam, rain, lightning, sun rays, sparks, the joining lines of
the win, and all text. The bases stay calm so these read on top.

# Back to Codex

**26 Dec 2026** — Repainted the 17 details below in their existing boxes. The three bases and 19 other changes are unchanged. Checked the 39 files at their declared sizes and inspected the composites. The original brief follows for review.

**17 changes of Double Take to repaint. Nothing else** (Joe, 24 Dec 2026): the three `base.webp` files are good and stay exactly
as they are, and so do the other 19 changes.

- Same file names, same boxes, over the present bases. Each file sits in `public/attention/spotdiff/`.
- All numbers are pixels on the 1200 x 1290 canvas, from its top left, as in the tables above.
- **Position is right on all 17**, and on all 36: keep each change where it is. What fails is edge, style or light.
- **Edge**: cover the old object *and* its outline, a few px wider than the object, and fade the patch out softly.
- **Style**: paint as the lighthouse, the tree stump and the flower pots are painted: brushwork, no even outline.
- **Light**: lit from the scene's own light (harbour: the low sun; market: the stalls and lanterns; camp: the fire and the moon),
  standing in the ground or water, not on top of it.

| No. | File | Box: top left; size | Tap spot: centre; radius | Where the fault is | Fault | What is wrong | What is wanted |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `harbour/flag.webp` | 480, 390; 240 x 240 | 603, 507; r 36 | The pennant's old rim: x 591-662, y 488-525 | **edge** | A thin broken line still draws the pennant's outline in the sky | Paint the sky over the pennant and its outline. The mast stays |
| 2 | `harbour/cloud.webp` | 660, 270; 180 x 240 | 750, 390; r 48 | The cloud's old rim: x 686-812, y 373-407 | **edge** | A thin line marks the cloud's lower edge, a fainter one its top | Paint the sky over the cloud and its rim |
| 3 | `harbour/lantern.webp` | 840, 690; 180 x 180 | 942, 774; r 39 | Right side of the patch: a curved edge at about x 990, y 745-800 | **edge, light** | The dark area ends in a hard curved line on the water, and clips the faint outer rim of the third lantern's glow (x 982-992) | Fade the patch out before x 980. The third lantern's glow stays whole |
| 4 | `harbour/crab.webp` | 0, 810; 180 x 240 | 90, 918; r 39 | The whole crab: x 46-133, y 885-940 | **style, light** | Flat bright orange with an even pale outline in the dusk; the legs hang over the rock without touching, no real shadow | Painted shell in dusk light, legs on the rock, a contact shadow |
| 5 | `harbour/rowboat.webp` | 720, 870; 240 x 180 | 828, 978; r 42 | The whole boat: x 758-897, y 948-1019 | **style, light** | Flat bands of brown and a thick pale rim; it lies on top of the water, with no waterline and no reflection in the sun's path | Painted wood, a waterline, a broken reflection below it |
| 6 | `harbour/fish.webp` | 420, 870; 240 x 180 | 528, 972; r 36 | Fish and splash: x 480-555, y 939-1006 | **style** | Flat turquoise with a black outline; the tail fin looks like a bent stick, and the splash is a thin drawn oval | A painted fish with dusk light on its back, and a splash of real water |
| 7 | `market/awning.webp` | 180, 450; 180 x 240 | 276, 564; r 66 | Specks: x 224-331, y 507-520. Red edges: down every green stripe, x 187-356, y 505-611 | **edge, style** | Turquoise specks along the top of the cream stripes; a thin red line left beside each green stripe; the green is one even colour, without the cloth's weave | Clean cream stripes, no red left, a green with the red stripes' own weave and shading |
| 8 | `market/cat.webp` | 60, 750; 240 x 240 | 186, 858; r 48 | The tail's old rim: x 152-224, y 819-909 | **edge** | The tail's whole outline is still there, on the street and across the cat's body | Paint street, crate and body over the tail and its outline. The cat stays |
| 9 | `market/sign.webp` | 780, 570; 240 x 180 | 900, 654; r 42 | The fish's old rim: x 863-934, y 626-682 | **edge** | The fish's outline still shows on the board, round the star and through it | Paint the board clean over the fish and its outline, then the star |
| 10 | `market/barrel.webp` | 960, 810; 180 x 240 | 1056, 936; r 48 | The whole barrel: x 999-1118, y 880-997 | **style, light** | Even dark outline and flat staves; lit from the front, though the stall's light is behind it | Painted staves, a warm edge on the stall side, the front in shade |
| 11 | `market/basket.webp` | 300, 870; 180 x 180 | 384, 948; r 42 | The whole basket: x 321-446, y 879-993 | **style, light** | Flat, outlined and evenly bright: the brightest thing on the dark street | Painted wicker and fruit, dimmed to the street, lit from the stall |
| 12 | `market/shoot.webp` | 240, 270; 240 x 180 | 360, 342; r 36 | Star and tail: x 308-419, y 294-371 | **style, edge** | A hard four-pointed star with a grey wedge for a tail; no other star in this sky looks like it | One thin soft streak that fades out along its tail |
| 13 | `camp/moon.webp` | 840, 270; 240 x 180 | 948, 372; r 54 | The full moon's old rim: x 924-1000, y 319-409 | **edge** | A thin ring still closes the full moon round the crescent | Paint the sky's glow over the dark part and its rim. The crescent stays |
| 14 | `camp/rabbit.webp` | 0, 870; 240 x 180 | 120, 972; r 42 | The whole rabbit: x 78-155, y 917-1018 | **style, light** | White and evenly lit in the darkest corner, with a black outline; it sits on top of the grass | Moonlit fur, a warm edge on the fire side, blades of grass in front of its feet |
| 15 | `camp/axe.webp` | 1020, 570; 180 x 180 | 1116, 654; r 42 | The whole axe: x 1078-1176, y 585-670; the blade meets the stump at about y 668 | **style, light** | Outlined, with a daylight-bright blade in the dark; the blade stands on the stump and does not bite into it | A dim blade sunk into the wood, with a small shadow |
| 16 | `camp/bat.webp` | 0, 270; 180 x 240 | 102, 390; r 36 | The whole outline: x 48-147, y 357-416 | **style, edge** | An even pale line all the way round makes it a sticker | No outline; a thin moonlit rim on the moon's side only, so it still reads against the night |
| 17 | `camp/pack.webp` | 480, 870; 240 x 180 | 588, 966; r 42 | The whole pack: x 534-630, y 912-1016 | **style, light** | Flat colours and a thick black outline; no light from the fire right beside it | Painted cloth and straps, warm light from the fire (upper right), shade on the far side |

Every one beside its base, with the area where a tap counts, is on the sheets
[harbour](../../design/build-sheets-dec-2026/spotdiff/art-harbour.jpg),
[market](../../design/build-sheets-dec-2026/spotdiff/art-market.jpg) and
[camp](../../design/build-sheets-dec-2026/spotdiff/art-camp.jpg). When the new files land, make them again with
`bun scripts/shots/double-take-art.ts` (it also proves each file's path and size).

**Good, do not touch:** the three bases; harbour `sail`, `stripe`, `window`, `gull`, `buoy`, `star`; market `bulb`, `lantern`,
`apples`, `moon`, `lantern2`, `fishgone`; camp `flap`, `kettle`, `owl`, `mushroom`, `firefly`, `star`, `lanternout`.

# Matchmaker: 32 card pictures

- `public/attention/pairmatch/pictures/<name>.webp`, 256 x 256, transparent, 32 files, as already briefed.
- **Delivered** on `codex/painted-art-dec24` (ba54d0e06), all 32, right size and clear ground; the list in
  `src/puzzles/pairPictures.ts` names the same 32. Tried in the game from a local copy: they load and draw as signed.
- `back-dec24.webp` and `face-dec24.webp` (180 x 384) came with them and are not used: the game draws the same card back and
  face itself at whatever size a level's cards are.
- Painted pictures show only when every file on the list loads; until then the whole board uses the drawn symbols.
- Shown from about 40 px (Expert, 375 x 667) to 75 px (Easy), so no two may be told apart by colour or a small detail only;
  the ice cream and the carrot (both tall and pointed) need clearly different outlines.
- No card, shadow plate or white sticker border in the file: the game draws the cream card. The picture fills about 90% of
  the square, centred.

# Common Ground: 91 objects

- `public/attention/commonground/<two-digit id>-<name>.webp`, 320 x 320, transparent, 91 files, ids and names from
  `src/lib/duel/commonGroundSymbols.ts`; **delivered** on the same branch, every name right and tried in the game: lower case, a space becomes a hyphen (`06-water-drop`, `64-t-shirt`).
- Signed picture: `commonground/look/commonground.png`. One painted set, **no white sticker border** (build note).
- The game turns each picture to any angle and shows it between small and large on one card, so centre it on its visual
  middle, keep it inside a circle of 300 px, and give it no ground shadow.
