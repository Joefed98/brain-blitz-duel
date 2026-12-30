# The rig: how these mockups are drawn

Every frame is the game's own screen. A private dev server mounts the real stage under the real header, plays a real run through the real sim, holds it, and lets a scene file move the pieces, add things, and draw the thumb. Nothing in `src/` is changed.

```bash
bun docs/design/mockups-dec-2026/mechanics/claude/_rig/server.ts --port=6400     # keep running; restart after editing server.ts
bun docs/design/mockups-dec-2026/mechanics/claude/_rig/shoot.ts <id> --look=60,300,900 --state   # the game as it is today
bun docs/design/mockups-dec-2026/mechanics/claude/_rig/shoot.ts <id> [--idea=a] [--still=0,2]     # .shots/mech/<id>/strip-a.jpg and a-1.png…
bun docs/design/mockups-dec-2026/mechanics/claude/_rig/shoot.ts <id> --clips                      # <id>/idea-a.mp4…
bun docs/design/mockups-dec-2026/mechanics/claude/_rig/sheet.ts <id>                              # <id>/sheet.jpg and notes.md from words.ts
```

`shoot.ts` and `server.ts` take `--port=`. A game folder holds `scenes.ts` (three `Scene`s: a, b, c), `words.ts` (`Words`, sheet.ts) and, if the example deal will not do, `play.ts` (`Play`, shoot.ts).

A `Scene` (mech.ts) is a function of the clip's second `t`, so the stills and the clip agree:

- `tick(t)`: which tick of the real run is on screen. `settle`: earlier ticks drawn first, for cameras and trails with memory.
- `edit(state, t)`: set the held sim state's own pieces out; the game's renderer draws them.
- `hooks["<renderer file>.<function>"](orig, args, t)`: wrap, move, repeat or hide any top-level function of a renderer, art or 3D view file. `import { __priv } from ".../x.renderer"` gives every private function and constant.
- `three({ T, scene, camera, group, find }, t)`: add to the 3D world under its own lights, move its objects or the camera, just before it renders.
- `art(g, t)`: draw over the screen in CSS px (`kit.ts`: `thumb`, `trail`, `glow`, `sparks`, `ring`, `at3` for a 3D point, `worldMap()` for a 2D world's).
