# Attention galleries (mockups only)

**Signed off by Joe, 14 Dec 2026.** Final: Double Take, Labyrinth (option B gates as drawn), Bomb Defusal (bigger clue
cards and the How to play key) and Three Cups as in round 3; Matchmaker (card back A) and Common Ground as in round 2.
This folder is the build reference.

Design mockups for six Attention games, drawn to Joe's rules: the board centred between the header and the controls and
growing with the level, one big live figure in the same place on every game (the band under the header), an in-world
win and loss for each, no text cut with "…", and lit, layered art. Nothing under `src/` or `supabase/` changes.

Open `index.html` in a browser (no network needed: the tokens are a copy of `src/design/tokens.css`, the Archivo font is
in `assets/`). Every page takes `?level=` and `?state=`; the pictures are in `screenshots/attention-galleries/`, at
375×667 and 390×844, made by `node docs/mockups/attention-galleries/shots.mjs [game]` from the repo root.

## Round 1

The first pass (`screenshots/attention-galleries/*.png`, `shots.mjs`). The pages have since moved on to round 2;
the round 1 pictures stay as they were.

| Page | What it shows | Decisions for Joe |
| --- | --- | --- |
| `double-take.html` | Three painted, lit scenes (harbour, market, camp) from a larger bank, both panels full width, every difference tappable over 44 px or more (`state=play&areas=1` draws the areas), gold ring per find. Win: every difference rings gold in turn. Loss: the missed ones circled red. Easy and Expert (mirrored lower panel). | The scenes are taller than today's, so panels grow to the full width. |
| `labyrinth.html` | (A) Easy 13×15, Normal 19×23, Hard 21×31 with 2 keys, Expert 23×35 stone with 4 keys, each growing down into today's empty space; moves / par as the figure. Win: the trail lights to the exit. Loss: the best route drawn over yours. | Hard and Expert sizes are proposals (today both are 21×27). |
| `labyrinth-gates.html` | (B), playable: one 11×15 hedge maze, three gates on the best route, opening 2.2 s and shut 1.8 s on the round clock (the same for everyone), each with a longer bypass; drag the path, Undo, Reset, a par counter. | The rhythm (4 s beat, offsets a third apart) and the detour lengths (6–8 moves). |
| `bomb-defusal.html` | (A) clue icon cards (cut red → before → cut blue, a crossed-out icon for "don't") and (B) the bomb case with wires, keypad and switch, one Normal bomb. Win: timer freezes, LED green. Loss: flash and smoke, then the right order plays back on the bomb and the cards. | Normal only, as asked. |
| `matchmaker.html` | 3 s face-up preview, then the flip; the grid fills to the controls (Easy 4 columns, Expert 7); real 3D flips; pairs left as the figure. Win: the cards light in a wave. Loss: unmatched pairs flip up together. | |
| `three-cups.html` (#706) | A lit table, copper cups, the glowing charge; show (Easy, 3 cups), swap (Normal, 4), pick (Expert, 5); round as the figure. Win: every cup lights in turn. Loss: your cup lifts empty, the right one lifts, the last swaps drawn. | |
| `common-ground.html` (#692) | Two big glazed cards stacked in the slot, symbols drawn in code in player colours; Easy 6 a card, Expert 10; pairs as the figure; a wrong tap's 0.8 s lock. Win: the common picture lights gold and a bolt jumps between the cards. Loss: the pair you missed is ringed, the rest fades. | |

## Round 2 (Joe's review of round 1)

Rules for every game: start from today's game and upgrade it (its palette, objects and identity kept, fundamental
changes only where agreed), the category's purple gradient always behind the game, no figure shown twice on a screen,
and every picture puts TODAY's game on the LEFT with the mockup beside it.

`node docs/mockups/attention-galleries/shots-r2.mjs [game …]` draws them into `screenshots/attention-galleries/round-2/`.
Today's frames are in `today/`: Double Take, Labyrinth, Bomb Defusal and Matchmaker cut from #704's audit sheet (main
754c5240, every level at both sizes; low resolution, because only the sheet is committed there), Three Cups from #706's
own shots (show, swap and five cups stand in for Easy, Normal and Expert), and Common Ground redrawn from #692's own
deal, layout and glyph code (`today/common-ground-692.html` with `today/cg692.js`, bundled from that branch: #692 has
no screenshots). Today has no in-world win or loss, so those pictures put today's Normal on the left.

| Game | Round 2 | Decisions for Joe |
| --- | --- | --- |
| Double Take | The two pictures grow to fill the band down to the Misses pill. Easy on the camp (4), Normal the market (6), Expert the harbour (9, lower picture mirrored). | None new. |
| Labyrinth | Hedges at every level (Expert's stone gone); the maze sized with its hedge border counted, so it sits exactly centred. Gates (B): timber garden gates whose two leaves slide out of the hedge to shut (starting 0.3 s before the gate shuts) and back in to open; a gate you have walked through keeps a soft warm glow and brass caps. No red disc, no green tick, no countdown ring. | Whether the leaves' slide is enough warning on its own. |
| Bomb Defusal | The case pushed further: brushed aluminium with a lit chamfer, rubber corner guards, cross-head screws, a circuit board with chips and parts between the wires, brass ferrules and terminal screws, a lit display behind glass with faint unlit segments. Easy (5 wires, 4 steps, 5 cards), Normal (7, 6, 8) and Expert (7, 6, 9 cards: a switch move, and one wrong move ends it). | The header drops its timer ring here: the bomb's display is the clock, so the time never shows twice. |
| Matchmaker | `matchmaker-backs.html`: four backs mixing today's pink lattice and ring with the bolt (A lattice bolt, B neon bolt, C quilted, D split), each big and at Expert's 46 px size. **Pick: A** (today's look, the bolt where the dot was, clear at 46 px). The game uses A; its faces go back to today's dark card, lit. | Which back. |
| Three Cups | The camera moves in: cups as wide as the row allows (Expert's five fill the width), the table a close felt slab hugging them, centred in the slot. Today's pale cups (lit silver, round 1's copper gone) on a purple table, with the screen's purple above. | |
| Common Ground | One consistent set of lit pictures (die-cut enamel stickers: white cut edge, light top left, shade bottom right, gloss, each picture's own details) on today's white cards, on the purple. The wrong-tap count shows once, in the figure. | The mockup draws 20 pictures; a full Expert deck (order 9) needs 91 different ones, Normal 57. Whether to draw 91 pictures or keep today's counted glyph families (91 by design) restyled in this lit sticker look. |

### Pictures (`screenshots/attention-galleries/round-2/`)

Each `<game>-<state>-<size>.png` is today on the left and round 2 on the right, at `375x667` and `390x844`;
`<game>-gallery.png` is today's Easy, Normal and Expert on the left and every round 2 state beside them (390×844).

- **Double Take**: `double-take-easy`, `-normal`, `-expert`, `-win`, `-loss`; `double-take-gallery.png`
- **Labyrinth**: `labyrinth-easy`, `-normal`, `-expert`, `-win`, `-loss`, `-gates-play`, `-gates-wait`, `-gates-win`, `-gates-loss`; `labyrinth-gallery.png`
- **Bomb Defusal**: `bomb-easy`, `-normal`, `-expert`, `-win`, `-loss`; `bomb-gallery.png`
- **Matchmaker**: `matchmaker-easy`, `-normal`, `-expert`, `-win`, `-loss`, `-backs`; `matchmaker-gallery.png`
- **Three Cups**: `three-cups-easy`, `-normal`, `-expert`, `-win`, `-loss`; `three-cups-gallery.png`
- **Common Ground**: `common-ground-easy`, `-normal`, `-expert`, `-win`, `-loss`; `common-ground-gallery.png`

## Round 3 (Joe's verdict on round 2)

Signed off as round 2 left them: **Matchmaker** (card back A, today's lattice with the bolt) and **Common Ground**.
Round 3 changes the other four, on round 2's look.

`node docs/mockups/attention-galleries/shots-r3.mjs [game …]` draws them into `screenshots/attention-galleries/round-3/`
(today's frames as in round 2).

| Game | Round 3 | Decisions for Joe |
| --- | --- | --- |
| Double Take | An in-world win: when the last difference is found every find rings gold in turn, then the rings fade and the picture comes alive in both panels. Harbour: the lighthouse lamp flares and its beam sweeps, windows light one by one, the pier lanterns flare with gold reflections, the boat's cabin lamp glows, stars twinkle. Market: the string lights chase, lanterns glow and sway, the stalls light, the cat's eyes catch the light. Camp: the fire roars with sparks, the lantern and tent glow, the owl's eyes shine, fireflies swarm. `?at=<ms>` freezes the clock for frames. Everything else as round 2. | None. |
| Labyrinth (B, gates) | Every gate drawn on the maze: two stone gateposts in the hedge, a lantern on each. Open: the lanterns burn gold and throw a warm pool over the gravel and the stone sill. Shut: an iron grille (a beam with spear-topped bars) slides out of the left post across the gap, the lanterns sink to embers and the gravel falls into shadow. A thin arc round the right post runs down to the next change; a gate you have walked through keeps a gold sill. The timings pill stays small. `?demo=cycle&p=<ms into the beat>` shows one gate's cycle with the trail waiting at it. | Whether the countdown arc stays. |
| Bomb Defusal | The clue icons about 20 % bigger: the page works out round 2's icon scale and sizes the cards for 1.2 × it (Easy 2 columns, Normal 3 instead of 4, Expert 3), on a viewBox trimmed to the icons. The How to play key (the header's "?", or `?state=key`) is a sheet over the game with every icon and what it means: cut, don't cut, this one then that one, A first, B last, leave the switch, move the switch then B, one wrong move, done. Everything else as round 2. | On a 375×667 phone the bigger cards leave a shorter case (its top panel and margins tighten so the seven wires keep about 20 px each, round 2 had about 26): bigger clues or more room for the wires. |
| Three Cups | The camera comes closer: the purple felt table now runs from behind the cups right down to the controls (round 2 left about 40 % empty below it), the cups stand taller (seen a little lower) and sit low on the table, with a stitched gold mat round them. Expert's five still fit the width. The spotlight, the silver cups and the charge are kept. | None. |

### Pictures (`screenshots/attention-galleries/round-3/`)

Each `<game>-sheet.png` is TODAY's Easy, Normal and Expert on the left and round 3 beside them (390×844, dark), and
each `<game>-375x667.png` is today's Normal beside round 3's Normal at 375×667.

- **Double Take**: `double-take-sheet.png` (Easy, Normal, Expert, Win), `double-take-375x667.png`, `double-take-win-frames.png` (the win coming alive, five frames each for the harbour, market and camp)
- **Labyrinth**: `labyrinth-sheet.png` (Easy, Normal, Expert, gates open, waiting at a shut gate), `labyrinth-375x667.png`, `labyrinth-gates-frames.png` (one gate shutting and opening with the trail waiting, six frames and the same close up)
- **Bomb Defusal**: `bomb-sheet.png` (Easy, Normal, Expert, How to play key), `bomb-375x667.png`, `bomb-key.png` (the key beside the Normal bomb)
- **Three Cups**: `three-cups-sheet.png` (Easy, Normal, Expert, Win, Loss), `three-cups-375x667.png`
