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
