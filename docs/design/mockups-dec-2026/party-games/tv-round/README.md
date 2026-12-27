# TV round: twelve party games, December 2026

Mockups only. No app code, nothing registered, no check changed. Open `index.html` for everything. `sheet.webp` is all 36 television pictures on one page.

Real games on the TV with each phone as the controller, a night of about 13 minutes, scored by points. Every game is shown with four players, with sixteen, on the phone, and at the moment somebody wins. The players are the signed cast (Codex's final round, `cast-codex-4`).

## The games, in the order I would keep them

| Game | What you do | Where it came from |
|---|---|---|
| Decoys | Blend in | new here |
| Join the Storm | Dodge, then get even | Codex's round |
| Jump Start | Timing | Codex's round |
| Going Up | A secret choice | Codex's round |
| Gold Grab | Hold your nerve | Joe's list; no written rules were found, so these are new |
| Hot Potato | Pass it on | Joe's list |
| Dead Still | Stop and go, one against all | new here |
| Power Grab | Carry and steal | Codex's round |
| Last Floor | Keep moving | Joe's list |
| Blast Maze | Set a trap | Joe's list |
| Ring Out | Shove | Joe's list |
| Deflect | Defend your stretch | new here |

Codex's games keep their idea. The arenas, the exact rules and the phones are this round's.

## The night

Join 1:00, six games at 1:50 each, podium 0:45: 12:45 in all. Points by place in even steps from 100 to 10 (100, 70, 40, 10 with four players). The last game counts double.

## Rules the pictures follow

- Red is danger, gold is points. Each game has one colour and one room of its own.
- Your colour is the ring under your feet and the edge of your phone. Seven characters fill sixteen seats, so the second player in a suit has a broken ring and the third a double one. In Decoys nobody has a ring until they are found out.
- TV words are 28 px or larger on a 1920 by 1080 screen, phone words 13 px or larger, and nothing is cut with dots.

## Not proved

- Nobody has played any of these. Every number is a first guess.
- The arenas are slow Blender renders, one to four minutes a picture. What a browser on a TV can draw at full speed has not been tested.
- With sixteen, a few people are hard to see: behind the machine in Jump Start, and under the floor above in Last Floor. The camera has to solve that.
- The cast's chest bolt leans the opposite way to the Joulz logo. It is drawn here as signed; every other bolt here is the logo's own shape.
- Jump Start and Deflect need a short, steady delay between phone and TV. That is not measured.
- No name has been searched. Joe's adviser should clear them, and look at how close Blast Maze and Last Floor are to games people know.

## Rebuilding

Everything is modelled in Blender or drawn in HTML. No generated pictures.

1. Python with `bpy`, `numpy` and `opencv-python`; the cast from branch `codex/joulz-cast-dec26`, folder `cast-codex-4`.
2. `source/blender/poses.py` poses the Captain, `source/blender/bake.py` puts each signed suit on each pose.
3. `python source/blender/<game>.py tv4 tv16 win` renders a game. `controls.py` renders the stick, buttons, pads, slider and dial. `night.py podium faces` renders the podium and the portraits. Set `FIG`, `OUT` and `FONT`; `DRAFT=1` is half size and quick.
4. `node source/hud/shoot.cjs <renders> <pictures>` lays the words over the renders, draws the phones at 390 by 844 and 375 by 667, and fails on cut, overlapping, too small or off-screen words.
5. Save the pictures as WebP in `frames/`, then `node source/build.cjs` writes `index.html`. The words are in `source/words.cjs` and `source/hud/data.cjs`.
