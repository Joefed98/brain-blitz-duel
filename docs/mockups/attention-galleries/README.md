# Attention galleries (mockups only)

Design mockups for six Attention games, drawn to Joe's rules: the board centred between the header and the controls and
growing with the level, one big live figure in the same place on every game (the band under the header), an in-world
win and loss for each, no text cut with "…", and lit, layered art. Nothing under `src/` or `supabase/` changes.

Open `index.html` in a browser (no network needed: the tokens are a copy of `src/design/tokens.css`, the Archivo font is
in `assets/`). Every page takes `?level=` and `?state=`; the pictures are in `screenshots/attention-galleries/`, at
375×667 and 390×844, made by `node docs/mockups/attention-galleries/shots.mjs [game]` from the repo root.

| Page | What it shows | Decisions for Joe |
| --- | --- | --- |
| `double-take.html` | Three painted, lit scenes (harbour, market, camp) from a larger bank, both panels full width, every difference tappable over 44 px or more (`state=play&areas=1` draws the areas), gold ring per find. Win: every difference rings gold in turn. Loss: the missed ones circled red. Easy and Expert (mirrored lower panel). | The scenes are taller than today's, so panels grow to the full width. |
| `labyrinth.html` | (A) Easy 13×15, Normal 19×23, Hard 21×31 with 2 keys, Expert 23×35 stone with 4 keys, each growing down into today's empty space; moves / par as the figure. Win: the trail lights to the exit. Loss: the best route drawn over yours. | Hard and Expert sizes are proposals (today both are 21×27). |
| `labyrinth-gates.html` | (B), playable: one 11×15 hedge maze, three gates on the best route, opening 2.2 s and shut 1.8 s on the round clock (the same for everyone), each with a longer bypass; drag the path, Undo, Reset, a par counter. | The rhythm (4 s beat, offsets a third apart) and the detour lengths (6–8 moves). |
| `bomb-defusal.html` | (A) clue icon cards (cut red → before → cut blue, a crossed-out icon for "don't") and (B) the bomb case with wires, keypad and switch, one Normal bomb. Win: timer freezes, LED green. Loss: flash and smoke, then the right order plays back on the bomb and the cards. | Normal only, as asked. |
| `matchmaker.html` | 3 s face-up preview, then the flip; the grid fills to the controls (Easy 4 columns, Expert 7); real 3D flips; pairs left as the figure. Win: the cards light in a wave. Loss: unmatched pairs flip up together. | |
| `three-cups.html` (#706) | A lit table, copper cups, the glowing charge; show (Easy, 3 cups), swap (Normal, 4), pick (Expert, 5); round as the figure. Win: every cup lights in turn. Loss: your cup lifts empty, the right one lifts, the last swaps drawn. | |
| `common-ground.html` (#692) | Two big glazed cards stacked in the slot, symbols drawn in code in player colours; Easy 6 a card, Expert 10; pairs as the figure; a wrong tap's 0.8 s lock. Win: the common picture lights gold and a bolt jumps between the cards. Loss: the pair you missed is ringed, the rest fades. | |
