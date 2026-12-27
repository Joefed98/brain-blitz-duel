# Desktop fixes, 27 Dec 2026

Two faults from the suite dry run (PR 901) and the desktop and TV audit (`docs/audit-dec24/desktop-tv.md`), confirmed in a browser at
1280x800 and 1920x1080. Presentation only: no sim, stamp, scoring or stored data changed. An update for after the 27 Dec deploy.

| Game | What was wrong | What changed | Before and after |
| --- | --- | --- | --- |
| Apex, without 3D | Enlarged twice: 410 px shown over 497 at 1280x800, 556 over 909 at 1920x1080. The car and the figures ran off the board | The page's scaling is undone on the canvas (`ArcadeCanvasStage` `sizeCanvas`), which keeps the same pixels as before | `racing-flat.jpg`; with 3D, unchanged: `racing-3d.jpg` |
| Cue Ball, without 3D | The table lay on its side on the old plain screen, while the 3D view stands upright in its frame | Desktop mode `tall`, was `rotate`: upright in the frame in both views | `pool-flat.jpg`; with 3D, unchanged: `pool-3d.jpg` |
| Touchdown | The three key pictures held 41 or 48 px for 62 or 72 | `PixelPicture`: they hold the pixels they are shown at. Pixel art, so it looks almost the same | `touchdown.jpg`, `keys.png` |
| Gold Rush | The same: 23, 31 and 6 px for 45, 61 and 12 | The same | `goldrush.jpg`, `keys.png` |

"Without 3D" is what a player gets with reduced motion, Battery saver, a slow computer or no WebGL.

**Not faults for a player.** The dry run's other low resolution games (Tilt, Swish, Flightpath, Top Bins, Downhill, Slipstream, Vertigo,
Iron Wall, Orbit, Roofbound, Puck Rush) draw at 0.7 only where the browser has no graphics card (`SOFTWARE_RATIO`, `src/lib/three/host.ts`),
as the test machine has not. With that switched off every one drew at full size at 1920x1080.

**How it was searched.** `bun scripts/shots/canvas-sharpness.ts` measures every canvas of a game's live round against its box on screen.
