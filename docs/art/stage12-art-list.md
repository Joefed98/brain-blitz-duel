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
    three phases), Sunburst (a low sun over a sea of billowed clouds; the sun breathes), Crimson (red stage velvet
    in deep folds with a gold fringe, under a soft follow spot, footlight warmth at the hem; the spot and footlights
    breathe), Emerald (emerald crystals lit from within on dark rock, a green rim; the glow breathes), Lava (black
    crust broken into plates, molten rock in every crack right of the name and white-hot pockets; heat breathes and a
    pulse runs down through the pockets). The switches stay as they were (Crimson and Emerald off). Every live art's
    outermost 1.5 units are now drawn dark (`showpieces.ts`): that edge sits under the frame, and a bright art no longer
    shows a 1 px fringe past the frame's edge.

## A4 carries, in addition to its plan row

- **Spotlight, Shockwave and Circuit Overload come back:** turn their switches on (`"celebration.spotlight"`,
  `"celebration.shockwave"`, `"celebration.circuit-overload"`) and put their lines in the restore migration:
  `SELECT economy.restore_item('celebration.spotlight', '<note>');` and the same for the other two.
- **The four award icons redrawn** (Close, Comeback, Fastest, Perfect; `public/identity/awards/`): today they are line
  icons on a dark disc, the flattest of the identity art. Redraw them on the studio to the badges' standard.
- **The A3 withdrawn pieces come back:** switch on Diamond Plate, Frost, Joulz Navy, Neon Skyline, Royal, Static, Top
  500 and Electric Orange, Neon Cyan, Neon Pink, Neon Red, and give each its `economy.restore_item` line.
