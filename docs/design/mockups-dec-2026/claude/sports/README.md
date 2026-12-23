# Sports mockups, part B

Pictures only. No game code, check or fixture is changed by this folder.

**Round 2 (play screens) is in [round-2/](round-2/README.md)**, with round 1 beside it. **Three later fixes from the design review (Crazy Golf, Slipstream, Home Run) are in [review-fix/](review-fix/README.md).** **The second review's direction changes (Crazy Golf's opening sweep, and new cameras for Apex, Slipstream and Downhill) are in [direction-fix/](direction-fix/README.md).** The rest of this page is round 1.

| Game                      | Sheet                                    | Based on                                      |
| ------------------------- | ---------------------------------------- | --------------------------------------------- |
| Top Bins (`freekick`)     | [sheet](freekick/freekick-sheet.jpg)     | Codex direction C, the floodlit night stadium |
| Home Run (`homerun`)      | [sheet](homerun/homerun-sheet.jpg)       | Codex direction C, the night ballpark         |
| Crazy Golf (`minigolf`)   | [sheet](minigolf/minigolf-sheet.jpg)     | Codex direction A, the pier at dusk           |
| Apex (`racing`)           | [sheet](racing/racing-sheet.jpg)         | Codex's direction, all three circuits         |
| Slipstream (`slipstream`) | [sheet](slipstream/slipstream-sheet.jpg) | Codex direction B, the glass velodrome        |
| Downhill (`downhill`)     | [sheet](downhill/downhill-sheet.jpg)     | Codex direction B, the daylight village       |

Every sheet has today's screen, then start, mid-play, and the win and the loss as three key frames each (beginning, peak, end), at 390×844 and 375×667. The single frames are in `<game>/frames/` at 2×.

**Play area on every sheet:** 390×792 px on a 390×844 phone and 375×615 px on a 375×667 phone: the whole screen under the app's own 52 px header.

## How the pictures are made

- Each picture is one frame from the repo's own engine (`createHost` in `src/lib/three/host.ts`), photographed in Chromium. No picture, texture or model is AI-generated.
- The header is the app's real header, photographed from the running app (`source/header.ts`) with that moment's score and clock.
- The athletes start from the MakeHuman base body (CC0), posed, dressed and cloth-simulated in Blender (`source/blender/`). The car, bikes, skis and courses are built from code.
- Captain Joulz follows the master sheet on the Action mockup branch: the final one in round 2's play screens, the round 4 one in the win and loss frames until their own pass. He plays in Crazy Golf, Apex, Slipstream and Downhill. Crazy Golf shows no player today, so he is new there. Top Bins and Home Run have ordinary athletes, as today.
- The scores, times and splits are examples.

## Before any of this is built

- **Weight.** Frames draw about 0.12 to 1.7 million triangles, shadow passes included. The heaviest is Apex's Sunset Park (the trees). None has been timed on a phone, and each needs a triangle budget first.
- **Models.** The Blender models are not committed. `source/blender/people.py` and `car.py` rebuild them.
- **Solo play.** These are solo frames, so no rival chips or feeds are drawn, and Apex shows only the player's car.

## Rebuilding

Needs Python with `bpy`, `numpy` and `Pillow`, the MakeHuman data folder and a TTF of the app's Archivo.

```bash
MH_DATA=<makehuman/data> TEXDIR=<tmp> ARCHIVO=<archivo.ttf> python source/blender/people.py <models> '.*'
```

```bash
python source/blender/car.py <models>
```

The final Captain Joulz of round 2 is built from the master sheet's own source, on the Action mockup branch (`docs/design/mockups-dec-2026/claude/captain-joulz/source`). Until that branch is merged, point `CAPTAIN_SRC` at a copy of it:

```bash
CAPTAIN_SRC=<captain-joulz/source> python source/blender/soldier.py <models>
```

```bash
MODELS=<models> bun source/shoot.ts downhill all --size=390x844,375x667 --dpr=2 --out=<renders>
```

```bash
ARCHIVO=<archivo.ttf> python source/sheet.py <renders> <headers> <today> .
```

```bash
ARCHIVO=<archivo.ttf> python source/sheet2.py <renders> <headers> round-2
```

The Downhill and Apex sheets are drawn with `SHEET_SCALE=2`, so they keep every pixel of the frames.

Round 1's start and mid-play scenes for Crazy Golf, Downhill, Apex, Slipstream and Top Bins were redrawn for round 2. The code that drew the round 1 versions is in commit `ef7d63541`.
