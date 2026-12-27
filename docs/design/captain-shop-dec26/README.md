# Captain Joulz and the shop · 26 December

**26 Dec update** · [Joe’s approved Ready B and Win A, plus the post-merge measurements](joe/README.md). The first-pass comparisons below are historical.

Review against `580bb7eef` on `claude/gameplay-batch-dec22`. The Captain reference is [the signed master](../../build-dec-2026/README.md#captain-joulz). For the shop I used [the final Blender notes](../shop-art-dec24/build/README.md), [the shine review](../shop-art-dec24/shine/README.md) and the build and shine commits `d6b3e473e` and `c8c3c6f20`. Concept pictures stayed in the reference folder. All new scenes, geometry and light passes come from Blender.

| Review | 375 × 667 | 390 × 844 | Motion |
| --- | --- | --- | --- |
| Captain | [Before and after](captain-375x667.webp) | [Before and after](captain-390x844.webp) | [Five beats](captain.mp4) · [Final landing](landing.mp4) |
| Shop | [Cards and frames](shop-375x667.webp) | [Cards and frames](shop-390x844.webp) | [Live layers](shop.mp4) |

The panels are phone-sized comparison sheets. The Captain panels combine the opening reliefs, the canvas renderer at 90 and 30 px and two frames from the finish. The taller sheet also has four strides. The shop panels use the app’s PlayerCard in Chromium with the same wearer, name and animation time. The clips are silent. The five-beat study uses the exported skeleton, cloth and mesh with matching Cycles studio lights, eight samples per beat, with no camera motion or game world. The landing plays both sets of 40 source frames at 30 fps. The shop clip samples the browser’s animations at 8 fps for six seconds.

## Captain review and differences

![Before and after for idle, run, hit, fall and win](motion-keys.webp)

| Where | What held him back | Changes at both sizes |
| --- | --- | --- |
| Helmet and suit | The cyan read as a strip across a flat face. Black plates merged with the undersuit, especially from behind. | The lens bows further forward, the centre brow dips and the side and lower rims wrap into the jaw. A dark upper band, cyan lower edge and two view-dependent glints give the glass depth. The shader smooths the highlights as they get smaller. Cooler blue-black plates have a tighter coat reflection. The bolt and trim are warmer. Kept the adult seven-head build, closed face, shoulders, limb lengths and gold cape. |
| Idle | The start pose looked frozen even next to moving cloth. | Roofbound’s ready stance shifts the chest, head and one shoulder on existing draws. The start clock is zero, so only this held pose uses elapsed wall time. |
| Run | Hands reversed with the torso and the cape repeated the stride too precisely. | Eight contact keys retain their foot targets. Hips and shoulders counter-roll, the gaze stays steadier, wrists follow the turn and the rear hem lifts and trails off beat. |
| Hit | The torso stayed rigid through contact. | The landing compresses through the shoulders and releases over 12 visual ticks. A separate skid key braces the hands and gathers the cape. The film samples landing. |
| Fall | The whole body spun as one shape. | Inside the existing tumble rotation the head turns, the gloves separate and the cape twists. The spent pose lowers the chest and chin. Reduced motion skips these extra poses. |
| Win | The fist, legs and cape settled together. The long straight cape merged with the legs. | He drops into a deeper crouch, releases some weight, rises, then finishes the salute with the right fist. The other hand settles at the belt. The cape fans to one side. The study isolates the arm motion. The final uses the mirrored fist and a separate reflection frame, with the existing fall, strike, flash and arc timings. |
| Flat games | Steel and visor highlights disappeared first at small sizes. | Seven glass, steel and highlight colours come from the Blender salute. At 30 px the rim and bolt carry most of the shape. The outlines, glows, handholds, soles and drawing scale stay fixed. |
| Opening | The glass went nearly white and the trim read like a line. | Ready and win use deeper cyan glass, stronger bevel reflections, cooler enamel and less self-lit gold. Both retain the approved relief silhouette and arm poses. |

The 40-frame atlas went from 994,606 to 580,506 bytes and the three-frame reduced-motion version from 91,578 to 53,268 bytes. Neither the runtime timing nor the slot sizes changed. The review captures at 375 × 667 and 390 × 844 show model and material differences. They are not playthroughs. The allowed checks cover the legacy figure bounds. They do not independently measure every 3D pose against every sim box.

### Where he is drawn

- **Shared 3D body.** Roofbound, Crazy Golf, Downhill and Slipstream load the same GLB via `captain3d.ts`. Roofbound uses the new movement in `flipCave3d.ts`. The club, poles, skis, handlebars and pedals keep their game-specific placements and poses. The bake grew from 323,348 to 328,748 bytes.
- **Shared flat body.** Night Shift including overhead and sacks, Moon Climb including its end, Grappler including its end, and Rainbow Bridge all use `captain2d.renderer.ts`. The existing pose selection and large drawings share the same finish.
- **Stage and opening.** The room final uses `captainSheet.ts` and `scenes/final.tsx`. The reliefs in `design/art/Captain.tsx` appear in FirstOpen, account settings, sign-up, duel invitation, the design gallery and Captain empty states including offline, error and social views. Launch chrome uses the bolt or avatar.
- **Legacy Moon Climb.** In `ricochetNinja.renderer.ts` the ninja outfit wraps the older Captain. Its leap inherited the cape angle of the previous draw, which could put the hem outside the allowed width. The leap alone now uses the renderer’s existing gentle cape setting. This keeps the hem nearer the body and avoids inheriting another figure’s sway. No joints, contacts, physics or check fixtures changed.
- **Other representations reviewed and retained.** The Captain avatar, helmets, calls, celebration cameos, profile and player cards, badges, icons, room seats and result decorations are separate small symbols or bakes. Older drawings include the signed SVG and `hero.renderer`, `gameArt`, the run sheet, action and sports brushes and sprite atlases, Roofbound’s flat sheet, earlier swing and wall-climb art, Sprint’s strip, Ink Bridge, golf and downhill fallbacks. Curling has its own jointed figure and Home Run a uniformed batter. These do not load the shared model. Their silhouettes, replay art, kit and animation remain as on the base branch.

## Shop review and differences

I compared the [whole shine sheet](../shop-art-dec24/shine/everything.webp) at shelf size. Gold was the additional weak frame. The small leaves merged into comb-like lines. The darker Obsidian edges still separated from the card, and the helmet finishes, lettering, reactions, celebrations, card backs and game equipment kept distinct shapes at thumbnail size. I left those alone.

| Item | Difference at both sizes | Moving detail retained |
| --- | --- | --- |
| Charge | The orb was lost in the architecture. A larger raised green core, broken stone crescents, deeper parapets and little falls give the electric branches a darker surround. | Core and two lightning passes |
| Lava | The cone read as thin red stripes. A wider mountain, raised charcoal banks and cool violet edge light frame a winding yellow-orange channel. The tributaries are narrower. | Crater and three flow passes |
| Maple Dusk | The building crowded the sky. A smaller offset pagoda sits on a steeper bluff, the trunk is thicker and the larger scarlet disc stands out against separated ridges. | Sun, lamps and leaves |
| Frost | The arms read as broad bars. Tapered branches, finer side cuts, extra splinters and a brighter heart break up the ice into white and blue reflections. | Breathing light and three shimmer passes |
| Season 1 Surge | The water was thin at the sides. A thicker curl, deeper blue trough, turquoise edge and denser white spray give the crest more volume. | Water and sweep |
| Championship | The badge swallowed the trophy. A broader turned bowl, open handles, ribs, layered wings, folded silk and a raised ruby give the cup a distinct gold silhouette. | Ruby and sweep |
| Firebird | The tips read as short separate spikes. Longer overlapping plumes bend around the corners. A tapered gold barb picks up the light against the red-orange curls. | Two twinkle passes, wings and sweep |
| Gold | Fewer, broader leaves and heavier rails let separate polished faces catch the light. | Gold light sweep |

### Colour and fit

The print pass takes Charge towards turquoise with a near-white filament, cools Lava's solid rock while deepening the reds, separates Maple's vermilion sun from plum shadows and brings the ice highlights towards white. It deepens Surge's blue, shifts the ruby towards garnet, separates Firebird's orange and gold, and brightens the leaf faces on Gold. The trim fades out behind the player name. The live frames still sweep and the four card arts still animate. The two phone widths both showed 14 browser animations across the four card arts and 21 across the four frames, before and after.

At 375 px the name has less space and the upper rail is close to the crest. At 390 px the highlights have more separation. The same crops apply at both widths. Charge still has a straighter staircase and fewer distant bridges than the painting. Lava's main river is broader. Maple retains lit windows and more foreground leaves. Frost's outer arms run out of the frame. Surge keeps the numeral and the lower curls. The Championship cup sits lower between the wings to preserve name room. Firebird keeps the central bird and Gold keeps the bolt medallion. Championship's switch stays off and Firebird's availability is unchanged. Both are shown worn in the review harness.

The frame builder remeasured the following offsets in 300 × 112 card units. All other offsets are unchanged.

| Frame | Art inset changes | Content inset changes |
| --- | --- | --- |
| Gold | Top 11.5 → 12, sides 11 → 11.5 | Sides 11 → 11.5 |
| Surge | Top 11 → 10.5, right 14.5 → 16, left 14.5 → 16.5 | Right 14.5 → 16, left 14.5 → 16.5 |
| Championship | None | Top 27 → 27.5 |
| Firebird | Right 12.5 → 13, left 13 → 14 | Right 12.5 → 13, left 13 → 14 |

Only these eight sets of layers get new cache names. The card text, masks, wearer and motion definitions retain their roles. The preview builder uses the same Chromium lookup as the card renderer and accepts IDs to avoid re-encoding unrelated shop art.

## Reproduction

Use the repo’s Blender Python environment with Bun, Chromium, FFmpeg and DejaVu Sans. Run from the root. The review script reads the base revision from Git and keeps its intermediate files outside the checkout.

```sh
python scripts/three-art/captain/bake.py
python scripts/three-art/captain/studio_take.py docs/design/room-moments/captain --final
python scripts/three-art/captain/palette.py
bun scripts/captain-final-sheet.ts
python scripts/identity-art/trophy_build.py /tmp/open captain-ready captain-win
python scripts/identity-art/publish_trophies.py /tmp/open --captain-only
cards="card-art.maple-dusk card-art.lava card-art.tier.charge card-art.frost"
frames="frame.gold frame.s1-surge frame.championship frame.firebird"
python scripts/identity-art/card_arts.py $cards
python scripts/identity-art/shop_frames.py $frames
python scripts/identity-art/card_arts.py $cards --publish
python scripts/identity-art/shop_frames.py $frames --publish
bun scripts/cosmetic-redraws.ts
bun scripts/card-frame-windows.ts
bun scripts/shots/shop-stills.ts $cards $frames
bun scripts/shop-previews.ts card-art.lava card-art.frost frame.gold
bash scripts/shots/captain-shop/review.sh
```

## Checks

These are the checks run on the affected art and screens. The Blender geometry exporters have no check mode. The comparisons use the builders that provide one.

| Check | Result | Coverage |
| --- | --- | --- |
| `publish_trophies.py --captain-only --check` | Pass | Ready and win, with the existing trophy, award and podium files |
| `palette.py --check` | Pass | Seven colours from the held Cycles render |
| `captain-final-sheet.ts --check` | Pass | Full and reduced-motion sheets and atlas data |
| `card_arts.py --check` | Pass | Charge, Lava, Maple Dusk and Frost, all 18 layers |
| `shop_frames.py --check` | Pass | Gold, Surge, Championship and Firebird. The first run found a differing block on the wing light. I rebuilt Firebird and all four passes matched on the rerun. |
| `cosmetic-redraws.ts --check` | Pass | Live data and assets |
| `card-frame-windows.ts --check` | Pass | Art and content insets |
| `shop-previews.ts --check` | Pass | All 78 preview hashes, with three previews rebuilt |
| `icons-check` | Pass | 61 icons |
| `art-check` | Pass | 1,132 assertions twice after the leap change. The earlier run failed 13 legacy ninja bounds assertions. The same figure also failed on the untouched base. |
| `battery-check` | Pass | Profile, room lobby, round result, standings and podium. The first navigation timed out under render load. The retry used the original timeout. |
| `design-lint-check` | Pass | Changed lines and player colours |
| `theme-check` | Pass | 170 draws across 52 screens, 2,422 text contrast measurements |
| `no-wrap-check` | Pass | 205 draws across 29 screens |

The theme and wrapping runs used the repo’s shared harness with filters for Shop S10, settings intro and sign-up, and room and identity podium and final results. Battery coverage was limited to the five relevant screens available in its harness. No sim, rules, scoring, stamps, thresholds, fixtures, check lines or lockfile changed.
