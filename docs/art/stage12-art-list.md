# Stage 12 art pass: what Joe has approved and what each later PR carries

The art session's running list beside the plan (`docs/stage12-game-identity/plan.md` rows A1–A4, on the planning
branch). Each line is Joe's word; a later PR does what its section says, and ticks it off here.

## A1 (#582), approved by Joe on 4 Dec 2026

- The look: the near-black glossy suit, the warm yellow-gold, the glowing cyan visor and chest bolt, the satin plinth
  top, the electric-blue strike and rim, the gold-rimmed blue-black Neon Captain disc. Glow only on the visor, the
  chest bolt and a lightning strike.
- `render_all.py --check`'s average limit 0.25 → 0.5 (the denoiser's own noise); the worst-block limit stays 10.
- Confetti Pop, Fireworks, Gold Rush and Power Surge: switched back off on 4 Dec 2026 (Joe, option (a)). The seven
  redraws drew Captain Joulz in the winner's place; the flat ones draw the winner's own avatar
  (cosmetics-art-check's "a celebration draws the player's own avatar and place").
- Live now: the Neon Captain Joulz special edition on the rig (`se4.neon-captain`, its switch on), with the two
  approved lines in `cosmetic-redraws-check.ts` and one in `cosmetics-art-check.ts` (the disc may be the redraw's image).

## A2 (#584), Joe's notes of 4 Dec 2026

- Shapes and metals approved, the Top 500 redraw included; Founding Supporter rendered only (its catalogue row and rule
  in A4's migration).
- The colour pass: each frame's own colours pop (more saturated and brighter), its enamels, gems and neon lit from
  within with a soft glow a few px from the frame. This replaces "no frame glows" for the coloured parts only; still
  no sparkles, stars or rainbow, the metal stays metal, the gold mirror-bright, the card's name and number contrast
  unchanged (`frame_build.py`'s `pop()`).

## After A2, before A3: the celebrations again

- Redraw all seven celebrations with the winner's own avatar disc on the plinth; Captain Joulz may cheer beside it
  where it fits. They switch on again only once Joe has seen them.
- Done (4 Dec 2026, branch `claude/stage12-celebrations-avatar`): the winner's avatar on a gold medallion mount on
  the drum (`avatar_mount()` in `celebrations.py`, solved from each scene's camera to the app's avatar box x 102,
  y 56, 36 x 36), Captain Joulz beside it on the floor, cheering (Gold Rush: the crown in his hands). All seven switches
  stay off until Joe has seen them; with the four live ones switched on, cosmetics-art-check passes 575 of 575.
- Approved by Joe (4 Dec 2026): all seven switches on. A switch changes only the drawing: Spotlight, Shockwave and
  Circuit Overload stay withdrawn (never sold or given) until A4's `economy.restore_item` lines.
- The run sheet (`public/identity/captain-rig/run.webp`) goes to N3 (Roofbound's runner).

## A3: card arts and name colours (waiting for Joe)

- All 16 card arts rendered on the studio (`scripts/identity-art/card_arts.py`, masters in `docs/art/blender/card-arts/`,
  published as `public/cosmetics/redrawn/card-art4.<id>.webp`), and the four withdrawn name colours as rendered bars by
  Chrome's method (`nc4.<id>.webp`, masters in `docs/art/blender/name-colours/`). Placed by `scripts/cosmetic-redraws/v3/card-arts.ts`.
- Switched on: Sunset, Neon City, Gold Circuit, Aurora, Neon Wave, Grid Runner, Neon Pulse, Neon Circuit and (4 Dec
  2026, Joe approved cosmetic-redraws-check's new example, a name colour with no redraw) Circuit. Off until A4: the
  seven withdrawn arts and the four name colours.
- **The showpieces** (Joe, 4 Dec 2026: the art is the shop's engine; Galaxy is the standard for detail, colour and a
  design that fills the card): Neon Circuit, Gold Circuit and Aurora are rendered as a base and light layers
  (`scripts/identity-art/card_showpieces.py`) and animated with their own light by `scripts/cosmetic-redraws/v3/showpieces.ts`:
  Neon Circuit's tubes flicker on and hum with a shine over its gold bolt; Gold Circuit's live traces breathe with
  current running along them and a shine across the chip; Aurora's curtain drifts through three phases over a starlit
  lake and a pine shore. Still under Reduce Motion and Battery saver (every light on, Aurora on its first phase);
  showpiece-motion-check proves it on PlayerCard and the mini card. Clips: `bun scripts/shots/showpiece-clips.tsx`.
- **Step 2** (Joe approved the showpieces' level, 4 Dec 2026): the other card arts, the name colours and the frames
  redone to the same standard (Galaxy as the reference), in batches, each stopping for Joe. The live arts are rendered
  like the showpieces (`scripts/identity-art/card_live.py`, through `card_arts.py`) and animated by the same code
  (`V3_LIVE_ARTS` in `v3/showpieces.ts`: flicker and hum, breathe, a heartbeat, cross-faded phases, and current running
  through a layer's own light); live-art-motion-check proves them, still under Reduce Motion and Battery saver.
  - Batch 1: Neon Wave (three neon waves over perforated gunmetal), Neon Pulse (a heartbeat over an oscilloscope's
    graticule and machined rings, beating with the sweep), Sunset (a great sun in a calm sea under lit cloud bands,
    a sailboat and gulls, its road shimmering), Grid Runner (a neon grid to a striped sun between neon-edged mountains
    under stars, a light-cycle's ribbon streaking towards it). Clips and stills: `screenshots/stage12-a3-dec-2026/live-arts/`.
    Joe's two tweaks (4 Dec 2026): Neon Pulse's peak moved to x 236 and brighter, Sunset's sun smaller with a warm
    halo at x 228, both left of the mini card's badges; neither takes the mini card's deep fade any more, and their
    strip veil falls off earlier (`veil` in `V3_LIVE_ARTS`), so both read on the mini card.
  - Batch 2: Neon Skyline (a moonlit skyline over black water, neon round its crowns, red mast beacons, a hazy far
    city), Neon City (street-level towers in the violet dusk, blade signs and a billboard, sky traffic, the far city
    behind the name), Static (colour snow on a curved CRT: white, cyan and magenta cells in phosphor stripes; it boils
    and a bright band rolls down), Frost (ice ferns grown in from the edges of a sapphire night window, a cold moon
    behind the frost that breathes, a glint running across the ferns). Per-layer motions (`motion: { layer: … }`,
    including a beacon `blink`) and a vertical current (`run.axis: "y"`).
  - Batch 3: Diamond Plate (black-chrome tread plate under show lights, amber raking in from the top right and cyan
    from the bottom right; each breathes and a glint crosses the lozenges), Royal (a jewelled gold crown with a red
    velvet cap on royal-blue velvet folds; a warm spotlight and the gold's own softbox, the sapphires, rubies and
    emeralds lit from within and breathing, a glint crossing the gold), Joulz Navy (a sunburst watch dial in electric
    navy, polished gold indices, chapter ring and bolt; a band of light turns round the dial in three cross-faded
    phases), Circuit (a populated emerald board, tinned etching, vias and parts; live traces carry a green current that
    lights the mask, and status LEDs blink beside the chip), Top 500 (a black-platinum sunburst round the gold laurel
    and medallion; a gold burst and cyan and violet light run out along the rays and breathe, a glint crossing them).
    Diamond Plate, Royal, Joulz Navy and Top 500 stay switched off until A4; Circuit is on.
    Joe approved Joulz Navy, Circuit and Top 500 (5 Dec 2026) and asked for two more passes, now in: Diamond Plate is
    marquise diamonds (refractive index 2.42, with dispersion for their fire) in black-platinum collets on a deep
    black-platinum plate under a soft cool spotlight; two sets of tiny lamps trade places so the sparkle moves (motion
    `twinkle`), a slow band of light travels across the stones, and one stone flares now and then (motion `glint`).
    Royal's crown is mostly bright polished gold (the gold's own softboxes, light-linked), its red cap small and dark
    behind the band, the jewels small bright accents.
  - Batch 4 (5 Dec 2026), each redone on the studio to Galaxy's standard with its own light: Bolt Stripes (polished
    gold bolt stripes on black lacquer; on the right a cyan charge runs along the stripes), Grid (a night floor of
    glass tiles running to a violet horizon; light runs up the seams), Waves (black-glass swells lit cyan on the crests
    and magenta from behind; three phases cross-fade so the sea rolls), Hexes (a honeycomb of dark machined cells; a
    few glow amber and a heat band crosses them), Dots (an LED matrix in deep blue; waves of light pass through it in
    three phases), Sunburst (a low sun over a sea of billowed clouds; the sun breathes). Every live art's outermost
    1.5 units are now drawn dark (`showpieces.ts`): that edge sits under the frame, and a bright art no longer shows a
    1 px fringe past the frame's edge. Joe approved all six (5 Dec 2026).
  - Batch 4's follow-up (Joe, 5 Dec 2026): **Lava** is today's art again (the second pass's render, its depth, the
    molten flow and rising embers, and its motion), with only the 1 px fringe fix (`edge` in `v2/compose.ts`); the
    batch 4 redo is dropped. **Crimson** redone: red stage velvet in deep folds, a drawn-back panel gathered by a
    polished twisted gold rope with a bullion tassel, a gold fringe along both hems, under a soft follow spot with
    footlight warmth (the spot and footlights breathe). **Emerald** redone: a glowing green crystal cavern, big lit
    crystals in clusters with green mist and floating motes round them, the name's side darker (the glow breathes, a
    glint runs along the rim light). Joe approved both as they are and both are switched on (5 Dec 2026); Lava
    and batch 5 approved the same day.
  - **Amethyst name colour** (Joe, 5 Dec 2026: Stage 10 measured it at 3.96–4.15:1): a cut amethyst rod rendered on
    the studio and graded through the stone's own stops (`NAME_GEMS` in `card_arts.py`), so the letters' darkest point
    is still a bright amethyst, with a close dark edge and a violet glow outside it. Measured by
    `scripts/shots/name-colour-measure.tsx` (the letters' darkest paint against what is drawn right round them) on
    every card art, PlayerCard and the mini card, dark and light: today's lowest 1.12:1 (all 128 under 4.5), the
    redraw's lowest 4.77:1 (none under). Joe approved it (5 Dec 2026): published as `nc4.amethyst.webp`, wired in
    `v3/card-arts.ts` with its switch on, measured as wired at 4.86:1 lowest (none under, with Crimson and Emerald on).
    cosmetic-redraws-check's two examples of an item with no redraw now use made-up ids (Joe's approval, 5 Dec 2026).
  - Batch 5 (5 Dec 2026): the tier arts, each redone on the studio to Galaxy's standard with its own light. **Spark**
    (a forge: an anvil before a brick hearth, two showers of sparks trading places off it), **Charge** (three glass
    energy cells, their cores glowing and arcs jumping between them), **Volt** (a high-voltage arc between two chrome
    spheres on posts, jumping through three paths), **Surge** (a night swell, its crest lit electric blue, spray
    sparkling), **Storm** (a violet thunderhead over dark ground; now and then the bolt strikes and lights it all),
    **Lightning** (the same in gold, the strike hitting the ground with rain in the flash). Their switches are on, as
    the second pass's were.
  - **Next in A3, after batch 5** (Joe, 5 Dec 2026, from the coverage check: no new PR): the five name colours no row
    covered, Gold Leaf, Sapphire, Emerald Glow, Prism and Neon Flux, as material textures by Chrome's method, held to
    the Galaxy bar (bold colour, shine, every name at 4.5:1 on every card art, dark and light), before/after stills on
    the PR.
  - **Gold Leaf** (5 Dec 2026): gold leaf laid over a round rod on the studio, small beaten leaves each tilted its
    own way, fine raised seams where they overlap and a soft crinkle, so the strip light breaks into small gold facets
    along the name; graded through gold stops (`NAME_GEMS`), deep warm gold to a pale gold shine, so the darkest paint
    is still a rich gold; the same close dark edge as Amethyst and a soft warm glow (0.45). Measured on every card art,
    full and mini, dark and light: today's lowest 1.44:1 (34 of 128 under 4.5), the redraw's 4.56:1 (none under;
    `screenshots/stage12-a3-dec-2026/live-arts/gold-leaf-ratios.md`). Joe approved it (5 Dec 2026): published as
    `nc4.gold-leaf.webp`, wired with its switch on, measured as wired at 4.56:1 lowest (none under).
  - **Emerald Glow** (5 Dec 2026): today it is hollow letters, a mint outline with a green glow. Redrawn as a cut
    emerald lit from within on the studio (Amethyst's gem rod in emerald green, mint inclusions), graded through
    emerald stops (`NAME_GEMS`: #14C068 → #EAFFF4), so the letters are solid bold emerald with a mint shine along the
    table facet; Amethyst's close dark edge and a green glow (0.55). Today's already clears 4.5 (lowest 5.28:1); the
    redraw's lowest is 5.69:1 (`screenshots/stage12-a3-dec-2026/live-arts/emerald-glow-ratios.md`). Joe approved
    the solid emerald (5 Dec 2026): published as `nc4.emerald-glow.webp`, wired with its switch on,
    measured as wired at 5.69:1 lowest (none under).
  - **Prism** (5 Dec 2026): today a flat rainbow gradient sliding along the name (`nc-prism`), every one of 128 names
    under 4.5 (lowest 1.21:1). Joe chose direction B of `prism-directions.png`, dichroic glass: a ten-sided cut rod
    whose facets each take a colour from a run of sea teal, blue, violet, rose and gold, neighbouring facets a good
    step apart, the run drifting once along the bar so every hue comes round as it slides (`prism_bar`). The bar is
    twice the name's width and repeats along its length (`prism_tile`), so today's slide keeps moving it and stops
    under Reduce Motion as before. Colour restored after the film look (`PRISM_SATURATION` 2.3), the darkest paint
    held at relative luminance 0.30 (`PRISM_FLOOR`). The three Diamond Plate names that fell short are fixed by a
    denser shadow under the letters (a tight 0.6-unit dark edge twice, then today's), not by brightening the name:
    the light round the letters is at most 0.016 on every card art. Lowest 6.11:1, none under; at least 5.3:1 at any
    moment of the slide (`screenshots/stage12-a3-dec-2026/live-arts/prism-ratios.md`, `prism-before-after.png`,
    the slide on Galaxy `prism-slide-galaxy.mp4`). Approved by Joe and wired, switch on (5 Dec 2026): its own class
    (`rd-prism`) slides one full length every 3.5 s (today's pace), still under Reduce Motion and Battery saver;
    measured again as wired, lowest 6.11:1.
  - **Neon Flux** (5 Dec 2026): today white letters with a cyan and magenta glow that flickers (`nc-flux`), every one
    of 128 names under 4.5 (lowest 1.95:1). Redrawn as a lit neon tube (`flux_bar`): the gas runs from cyan into
    magenta and back once a bar, a white-hot core facing the viewer, the key's highlight along the top, the bar twice
    the name's width and repeating, so the current flows along the name as it slides (5 s, as today); Prism's dense
    dark edge, then today's two glows (cyan close, magenta wider). Today's flicker animated the glow round the text,
    which would paint over a rendered fill, so the redraw hums instead: its own class (`rd-flux`) slides and dips to
    0.96 opacity twice every 3 s (opacity dims the dark edge too, so the dip is kept small), and both stop under
    Reduce Motion. First sent with a pale cyan end (lowest 5.56:1). Joe's note (5 Dec 2026): the cyan end read pale
    lilac at card size. Each gas is now held for most of its half, the crossing turns through blue and violet by hue
    rather than mixing to lilac, and the white-hot core is a thin line (`FLUX_HOLD`, `FLUX_HUE`, `FLUX_CORE`;
    `neon-flux-cyan-before-after.png`). Approved by Joe and wired, switch on, with the hum (5 Dec 2026); still under
    Reduce Motion and Battery saver. Measured as wired at both ends of the slide: lowest 5.12:1, none under; at least
    4.66:1 at the hum's dimmest (`neon-flux-ratios.md`, the slide on Galaxy `neon-flux-slide-galaxy.mp4`).
  - **Sapphire** (5 Dec 2026): today flat blue letters with a stepped deep-blue 3D shadow, every one of 128 names
    under 4.5 (lowest 2.51:1). Redrawn as a cut sapphire lit from within (the gem rod of Amethyst and Emerald Glow,
    graded through sapphire stops, `NAME_GEMS`: #3E8CFF → #E8F3FF, most of the body held at the deepest blue 4.5:1
    allows); Prism's denser dark edge, a deep-blue drop (1.5 units down and right, today's depth) and a blue glow.
    Lowest 5.40:1, none under (`sapphire-ratios.md`, `sapphire-before-after.png`). Approved by Joe and wired, switch
    on (5 Dec 2026); measured again as wired, lowest 5.40:1.

## A4 carries, in addition to its plan row

- **Spotlight, Shockwave and Circuit Overload come back:** turn their switches on (`"celebration.spotlight"`,
  `"celebration.shockwave"`, `"celebration.circuit-overload"`) and put their lines in the restore migration:
  `SELECT economy.restore_item('celebration.spotlight', '<note>');` and the same for the other two.
- **The four award icons redrawn** (Close, Comeback, Fastest, Perfect; `public/identity/awards/`): today they are line
  icons on a dark disc, the flattest of the identity art. Redraw them on the studio to the badges' standard.
- **The seven game looks still drawn in code** (Joe, 5 Dec 2026): Apex's Racing Stripes, Molten Gold and Neon Paint;
  Top Bins' Comet, Retro Leather and Neon Football; Cue Ball's Neon Table world theme. Rendered in the studio and drawn
  by each game's skin code (`src/lib/arcade/skins/`); skins-default-check stays green (the default look unchanged).
  Before/after stills, and clips for anything that moves.
- **A light pass on the earlier renders** (Joe, 5 Dec 2026): Clutch, Captain's Calls and Neon Signs (emotes) and Circuit
  Trace (tile style), on the studio's light and materials so they match the rest.

### A4 progress (5 Dec 2026, draft stacked on #598; nothing switched on without Joe)

- **The seven game looks, rendered** (each behind a new switch, set off: `src/config/cosmeticRedraws.ts`):
  - Top Bins' footballs (`game_looks.py football`): Comet and Neon Football on a real football's 32 panels (12
    pentagons, 20 hexagons, sunk seams): navy with gold-foil pentagons; dark lacquer with cyan-lit pentagon seams and
    pink hexagon seams. Retro Leather a laced hide ball in curved panels. Each is lit evenly from the camera so it turns
    with the ball's spin; the key light is the pool balls' `pool.gloss`, laid over it unturned (`ballArt.ts`
    `TURNED_SPRITES`). Inside the ball's draw radius, as every skin.
  - Apex's paints (`render_sports.py paints`): each paint a real material on the rendered car at its seven yaws, cropped
    onto the published paint mask (coverage matched at IoU 0.998–0.999). Redone after Joe's review (6 Dec 2026: the
    first renders were duller than today's; his rule, bold colour, glow and shine): a brighter studio and the Standard
    view, so the hues stay bold: Racing Stripes a vivid candy blue under a mirror coat with two bold white stripes lit a
    little from within; Molten Gold a bright polished gold glowing from within, a small hot key for its highlight, slow
    molten ripples; Neon Paint a deep indigo lacquer, a lit cyan stripe and pink neon along every edge.
    `drawRacingCarSprite` draws the paint's own layer in place of the tinted mask (`carPaintRedrawn`). Molten Gold's
    animated shine and sparkles are unchanged (the painted car's, as today). Switches off until Joe's word.
  - Cue Ball's Neon Table (`render_pool_table.py --theme=neon`): built from the sim's own rails and pockets, as the
    default table. Redone after Joe's review (6 Dec 2026: the rails read grey): violet-black lacquer rails with a cyan
    neon frame round their outside edge (as today's), a pink tube in the channel, pink neon pocket rings, satin-black
    castings and lit cyan sights, night cloth with its printed grid, a soft bloom of the neon on the lacquer, the
    Standard view; the frame's corners follow the rails' round, so the layer's outline is the old one's (2 px of 2.3 M
    differ). The baulk line and the jaws drawn over it. Switch off until Joe's word.
  - Before/after stills: `screenshots/stage12-a4-dec-2026/game-looks-before-after.png` (one per look in `game-looks/`).
    Joe's second review sheet of the four redone looks, close up and at their in-game size (2× pixels):
    `screenshots/stage12-a4-dec-2026/looks-review-before-after.png` (`bun scripts/shots/a4-looks-review.ts`).
  - **Switched on (Joe, 6 Dec 2026, as at afa6d31f2):** Racing Stripes, Molten Gold, Neon Paint and the Neon Table.
    skins-check now reads the colours each draws from the renders (`PAINT_COLOURS_V2` in racing.skins.ts, the table's
    cloth `NEON_CLOTH_V2` in pool.skins.ts): cars 8.75 / 7.90 / 6.91:1 on the road; on the Neon Table the cue ball
    10.04, the black 10.45, the spot and stripe 3.02:1 against the cloth's lightest 5 % (its printed grid).
    Polish-week notes from Joe (no change now): the pale sheen on the table's left rail; the corner pockets' outer ring
    reading slightly grey at game size.
  - **Crazy Golf's rendered balls** draw the same 2-unit dark rim inside the ball (Joe, 6 Dec 2026), so skins-check's
    3:1 line describes what is drawn: watermelon 3.78, disco, neon glow and plasma 5.30:1.
  - **Switched on (Joe, 6 Dec 2026):** the three Top Bins footballs, which now draw the source's 2-unit dark rim inside
    the ball as the default does (skins-check's 3:1 line counts it; each 3.77:1 on the brightest pitch).
- **The light pass, rendered** (`identity_cosmetics.py lightpass`, masters in
  `docs/art/blender/light-pass/`, copied to public/): Clutch's plaque in true polished gold with an engraved line; Captain's Calls' glazed ceramic
  with a highlight along the top; Neon Signs' tubes in their own colour (glass round a lit core, never white) in a
  gunmetal box; Circuit Trace a denser board with pads, vias and chips with legs, lit evenly.
  `screenshots/stage12-a4-dec-2026/light-pass-before-after.png` (each emote with its word, as the app draws it).
  Swapped in (Joe, 6 Dec 2026): `emote4.*` and `tile4.circuit` in public/ in place of `emote2.*` and `tile2.circuit`.
- **The A3 withdrawn pieces come back:** switch on Diamond Plate, Frost, Joulz Navy, Neon Skyline, Royal, Static, Top
  500 and Electric Orange, Neon Cyan, Neon Pink, Neon Red, and give each its `economy.restore_item` line.
- **Joe's answers of 6 Dec 2026 (at d2f1a774c), done:**
  - The awards: B (each award its own enamel), published in place of today's four (`publish_trophies.py --awards-only`).
  - The restores: 21 of the 24 lines in `supabase/migrations/20261206120000_restore_a4_redraws.sql` (the seven A3 card
    arts, the ten A2 frames, the four A3 name colours), their switches on in the same change; frame windows re-measured.
  - **Held, for Joe:** the seven celebrations. Every redraw stands Captain Joulz on the plinth where the winner's own
    avatar goes (no avatar slot), the reason Joe switched four back off on 4 Dec; the avatar redraw (above, "After A2")
    was never rendered. So all seven switches stay off, and Spotlight, Shockwave and Circuit Overload stay withdrawn
    (their three lines left out of the migration) until that redraw is made and Joe has seen it.
  - Neon Bolt and the Spark, Zap and Retro Arcade packs: before/after for Joe,
    `screenshots/stage12-a4-dec-2026/withdrawn-four-before-after.png`; withdrawn and off until he says.
