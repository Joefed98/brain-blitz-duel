# Game tile mock-ups, v3 (2 Dec 2026)

Mock-ups only: no app code. Six games (Box Six, Gridlock, Breaker, Cue Ball, Free Cell, High Rise), three options each, beside today's tile.
Format (Joe, 28 Nov / 1 Dec): one rendered hero object filling the tile, the name as live Archivo wide and heavy, inset over a soft fade,
the category colour as the border, the motif in the same corner; at 36–44 px the object only, drawn about 30 % larger.

- A Studio: 3/4 view on the dark studio floor, category light behind, gold accents
- B Colour: the object on a lacquered field of its own category colour, gold and ivory pieces
- C Close-up: low macro crop, shallow focus

Files: `render.py` (Blender, bpy 5.3 in a venv outside the repo; Archivo 800 / wdth 125 static instance via `ARCHIVO_TTF`) -> `out/*.png` (ignored);
`build_gallery.py` + `gallery.css` -> `gallery.html` and `webp/`.

## Status
- [x] Scenes and renders for all 18 options (`render.py`)
- [x] Gallery built (`gallery.html`, `webp/`) and published: https://claude.ai/artifact/GLrZoLfFvz44ty7GXAUCgQ
- Recommended: set style B (Colour); per game Box Six B, Gridlock B, Breaker A, Cue Ball A, Free Cell B, High Rise B (redraw Breaker and Cue Ball on the colour field if B is adopted)
- Not done: the other tiles, app code

## v4 (2 Dec 2026, Joe's feedback on v3: posters of the real games)
- [x] `v4/scenes.tsx` + `v4/harness.tsx` + `v4/run.ts` (`bun docs/design/game-tile-mockups-v3/v4/run.ts` -> `out-v4/*.png`, ignored): two options a game drawn with the game's own art (Breaker's brick painter in neon cyan and magenta, the real pool table renderer, the card renderer and felt, High Rise's floors and hook, the Box Six and Gridlock board components and CSS), cropped close
- [x] Puzzles on their category colour (no coloured border), arcade and sports on their own world; shared frame: radius, a fine light edge, name and stars bottom left as in v3, motif chip top right, the same soft light
- [x] Gallery rebuilt (`build_gallery.py` -> `gallery.html`, `webp/v4-*.webp`), same link; v3's gallery kept as `gallery_v3.html` (`build_gallery_v3.py`)
- Recommended: option 1 for the set (High Rise option 2)
- Note: Box Six's real board is now the light tiles with dark digits (Logic overhaul), and Gridlock's "gold" car is the champagne render; both are drawn as the live game draws them

## v5 (2 Dec 2026, Joe: v4's direction, more pizzazz)
- [x] `V5` in `v4/scenes.tsx` (rendered by the same `v4/run.ts` as `out-v4/<game>-5.png`): v4's chosen compositions (Box Six 1, Gridlock 1, Breaker 1, Cue Ball 1, Free Cell 2, High Rise 2) lifted with deeper, glowing category fields, one lit hero each (gold pick, a truly gold car, neon bricks and the ball's light trail, the cue ball's highlight, the Ace in its gold free cell, the lit swinging floor), a soft spotlight and vignette (`spotlight` / `SpotShade` in `v4/harness.tsx`), shadows under pieces and a colour-and-contrast grade
- [x] Gallery: a v5 section at the top (each game beside today and its v4 option at 208 px, and the three shelf set rows at 160 px); v4's options kept below. Same link.

## Approved style: the brief for stage 12 (Joe, 2 Dec 2026)
Joe approved v5 as the Joulz tile style. Stage 12 draws the full set to these rules. v5's six tiles are the reference: `out-v4/<game>-5.png` is ignored by git, so rebuild it with `v4/run.ts` (the `V5` scenes in `v4/scenes.tsx`, lit by `spotlight` / `SpotShade` in `v4/harness.tsx`); `webp/v5-*.webp` holds the committed copies.

**Each tile**
- **The game's own art.** Start from the game's renderer painters or the puzzle's own board components and CSS: the game as it really looks now. No new illustration style and no generic 3D render.
- **A poster.** The game's key moment, cropped close so it fills the tile. No empty floor or sky. Keep the key pieces in the top ~70 %, clear of the name.
- **Richer colour.** Saturated backgrounds. Puzzles sit on their category colour, deep, with a soft glow behind the board. Puzzles have no coloured border. Arcade and sports games sit in their own world (Breaker's arcade field, the real table, the card felt, the city).
- **One hero element**, emphasised and lit: Box Six's gold pick, Gridlock's gold car, Breaker's ball and glowing bricks, the cue ball's highlight, Free Cell's Ace in its gold frame, High Rise's swinging floor.
- **Light and depth:** a soft spotlight on the key moment, a gentle vignette, subtle shadows under the pieces, and a colour-and-contrast grade so the tile pops on the shelf.
- Classy, clean and orderly. No sparkles, no rainbow, no glitter, no text in the image.

**The shared frame** (live markup in the app, never baked into the image)
- The same corner radius on every tile, and a fine light edge (1 px inner line, a lighter top edge).
- The name bottom left: Archivo at its widest and heaviest (wdth 125, weight 800), in capitals, inset from the edge (about 8.5 % of the tile), over a soft dark fade.
- The mastery stars sit just above the name, bottom left.
- The motif in a small dark chip, top right, outlined in the category colour.
- Below 100 px (Practice and results rows, which print the name beside the tile): the art only, drawn about 30 % larger, with no name, stars or chip.

**Notes for the full set**
1. **Gridlock:** the gold car in a deep champagne gold, not yellow (v5's CSS filter pushed it to yellow).
2. **Breaker:** use the game's own brick colours (its real coloured rows, `RAINBOW` in `breaker.renderer.ts`), still glowing and retro. Not only cyan and magenta.
3. **High Rise:** tone down the glow on the swinging floor. Warmly lit, not blazing.
4. **Cue Ball:** a slight angle and more drama. It is the flattest of the six.

**Status:** v5 approved. No more mock-up renders. Next: stage 12 draws every active game's tile to this brief.
