# The framed game screen's art

What it is and how it is drawn: `docs/desktop-layout.md` "The framed game screen". The pictures are served from `public/desk-frame/`
(`kit/<kit>-{side,jamb,rail-t,rail-b}.webp`, `worlds/<world>.webp`), on a computer only and only for the game being played.

- `kit.py <skin> <out dir> [samples] [scale]` renders a frame. A skin is a few lines at the foot of the file: a family (`study`,
  `cabinet`, `club`) or a hero (`gate`, `booth`) and the materials it wears. The six signed skins (`nucleus`, `tubes`, `snake`,
  `ricochet`, `minigolf`, `pool`) are the signed mockups' own renders; `study`, `cabinet` and `club` are the families' plain dress.
- `worlds.py <family> <out.png> [samples] [scale]` renders the three family rooms. The six signed worlds came with the mockups.
- `publish.py <render dir>` turns the renders into the WebP files the app serves.

All three need a Python with `bpy` (5.x), `numpy` and `Pillow`; none of them is run by the app, a build or a check. To give a game its
own frame: add a skin, render it, publish it, and name it in `src/lib/deskFrame/frames.ts`. A frame never uses the game's own pieces.
