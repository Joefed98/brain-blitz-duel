# The framed game screen's art

What it is and how it is drawn: `docs/desktop-layout.md` "The framed game screen". The pictures are served from `public/desk-frame/`
(`kit/<kit>-{side,jamb,rail-t,rail-b}.webp`, `worlds/<world>.webp`), on a computer only and only for the game being played. They are the
signed mockups' own renders (PR 916, rounds 2 and 3); the tools that made them are kept here.

- `kit.py <skin> <out dir> [samples] [scale]` renders a frame seen flat on. The six games with a frame of their own: `nucleus`, `tubes`,
  `snake`, `ricochet`, `minigolf`, `pool`.
- `families.py <skin|family:<name>> <out dir>` renders a category's frame: undressed (`family:<name>`, served as `family-<name>`) or in one
  game's colours (served under the game's id).
- `places.py <category> <out.png>` renders a category's room in grey (served as `plain-<name>`); `grade.py <in> <out> [game …]` gives it a
  game's colours.
- `publish.py <render dir>` writes the renders as the WebP files the app serves.

All but `grade.py` and `publish.py` need a Python with `bpy` (5.x); none of them is run by the app, a build or a check. To give a game its
own dress: add a skin and a grade, render, publish, and add its id to `DRESSED` in `src/lib/deskFrame/frames.ts`. A frame never uses the
game's own pieces.

**Not made yet**: 84 games wear their family's undressed frame and grey-blue room. The signed notes propose nine more frames of their own
and 19 worlds rendered from the games' own scenes (`docs/design/mockups-dec-2026/desktop/BUILD-NOTES.md` on the mockups branch).
