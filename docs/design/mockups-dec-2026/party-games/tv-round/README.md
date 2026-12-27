# TV round, second pass: fourteen party games, December 2026

Mockups only. No app code, nothing registered, no check changed. Open `index.html` for everything. `sheet.webp` is every television picture on one page. The first pass is at commit `6f4b16974`.

Joe passed the first pass (all twelve looked good) and asked for five changes:

1. **A clean screen in play.** No scoreboard, room code, game name or labels. `source/hud/shoot.cjs` fails if a play picture has any word laid over it. A player's standing lives in the game, and only where it is needed. The scores have a screen of their own between rounds.
2. **Clearer to read.** Judged for a 55-inch television at 3 metres, and measured (below).
3. **A place for each game.** The Joulz colours are a guide, not a rule. One idea runs through the set: the room is nearly one colour, the players are the colour, and red is only for danger.
4. **Gold Grab and Power Grab are one game** called Gold Grab. The free place goes to Brink: aim, power and a drop.
5. **The versus games** from pull request 1000 are in: Bluff and Spitfire are new here. The third one is Blast Maze, which was already in this set, so it moved to that round's rules.

## The games, in the order I would keep them

| Game | Place | What you do | Where your standing shows |
|---|---|---|---|
| Join the Storm | A wet rooftop | Dodge, then get even | Roof or cloud |
| Decoys | A pale marble hall | Blend in | Only on your phone |
| Jump Start | The Joulz reactor | Timing | Lamps at your feet |
| Going Up | A brass and ivory tower | A secret choice | Your column of lit windows |
| Brink (new) | A frozen lake above a drop | Aim and power | Your flag in the ice |
| Gold Grab (two made one) | A steel bank vault | Hold your nerve | The stack over your head |
| Bluff (versus) | A card room | A straight face | Your chips |
| Hot Potato | A raked garden by moonlight | Pass it on | Lamps at your feet |
| Dead Still | A goods yard in snow | Stop and go, one against all | How far along you are |
| Spitfire (versus) | Above the clouds | Get behind somebody | The leader trails gold smoke |
| Last Floor | Sea cliffs | Keep moving | How high you stand |
| Blast Maze (versus) | A sunk stone court | Set a trap | Lamps at your feet |
| Ring Out | Fight night | Shove | Between rounds only |
| Deflect | An old observatory | Defend your stretch | Lamps on the rim |

Bluff's dice each: five with 2 players, four with 3 or 4, three with 5 or 6, two with 7 to 9, one with 10 to 16. Spitfire puts two people in each plane at sixteen, a pilot and a gunner, so there are eight planes.

## Finding yourself

Seven characters fill sixteen seats, so the first player in a suit has a circle, the second a diamond and the third a triangle, always in the suit's colour, on a dark plate under their feet and on their phone. Hold "Find me" on the phone and your player lights up on the television. Decoys has none of this, on purpose.

## The sofa test

A 55-inch screen is 122 cm wide, so one of our 1920 pixels is 0.63 mm. The aim with sixteen players: nobody under 6 cm tall, nobody more than half hidden, and a clear colour step (a Lab difference of 20) between every player and what is behind them. `source/blender/kit.py` measures it from the renders (`judge`), and `source/sofa.json` holds the results shown on the page. Every game passes on size (smallest 6.2 cm, Going Up) and on hiding (most hidden 46%, Going Up). Five fall a point or two short of 20 on contrast: Gold Grab, Bluff, Dead Still, Last Floor and Deflect. In Decoys only the three players who had been found out could be measured, and in Spitfire the planes were measured, not the gunners. It is a measurement of pictures. Nobody has sat on a sofa with it.

## The night

Join 1:00, six games at 1:50 each, podium 0:45: 12:45 in all. Points by place: 10, 7, 4, 2 with four players, and 15 down to 1 with sixteen. The last game counts double.

## Not proved

- Nobody has played any of these. Every number is a first guess.
- The places are slow Blender renders, two to five minutes a picture. What a browser on a television can draw at full speed has not been tested.
- Red means danger, and three of the sixteen seats wear red. A floor plate is dark and a warning is a solid glow, but it is worth watching.
- Jump Start and Deflect need a short, steady delay between phone and television. That is not measured.
- The cast's chest bolt leans the opposite way to the Joulz logo. It is drawn here as signed.
- No name has been searched, "Spitfire" and "Blast Maze" included. Joe's adviser should clear them.

## Rebuilding

Everything is modelled in Blender or drawn in HTML. No generated pictures.

1. Python with `bpy`, `numpy` and `opencv-python`; the cast from branch `codex/joulz-cast-dec26`, folder `cast-codex-4`.
2. `source/blender/poses.py` poses the Captain, `source/blender/bake.py` puts each signed suit on each pose.
3. `python source/blender/<game>.py tv4 tv16 win` renders a game and writes its sofa figures. `controls.py` renders the phone controls. `night.py score4 score16 podium faces` renders the scoreboards, the podium and the portraits. Set `FIG`, `OUT` and `FONT`; `DRAFT=1` is half size and quick.
4. `node source/hud/shoot.cjs <renders> <pictures>` lays the few words over the win and score screens, draws the phones at 390 by 844 and 375 by 667, and fails on cut, overlapping, too small or off-screen words.
5. `python source/pack.py <pictures> <renders>` writes `frames/`, `sheet.webp` and `source/sofa.json`; `node source/build.cjs` writes `index.html`. The words are in `source/words.cjs` and `source/hud/data.cjs`.
