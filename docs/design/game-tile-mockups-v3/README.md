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
