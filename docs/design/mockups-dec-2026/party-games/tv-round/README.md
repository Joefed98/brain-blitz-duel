# TV round: fourteen party games, December 2026

**Approved by Joe, 27 December 2026: all fourteen games, as drawn in this third pass.** The build waits for the live server. Before then, see [Not proved](#not-proved) and [Names still to search](#names-still-to-search).

Mockups only. No app code, nothing registered, no check changed. Open `index.html` for everything. `sheet.webp` is every television picture on one page. The first pass is at commit `6f4b16974`, the second at `7a322dc58`; `sheet-round-1.webp` and `sheet-round-2.webp` show them.

Joe passed the second pass and asked for one last pass on colour: where a setting naturally has rich colour, use it. **All fourteen games changed.** Each has a new four-player, sixteen-player and win picture. The games, the cast, the clean screen, the scoreboards and the podium are as they were. The phones only took the new room colours behind them.

## What changed in each game

| Game | Before | Now |
|---|---|---|
| Join the Storm | Grey cloud, grey roof | Indigo storm over a blue city with its windows lit, and a strip of brass light on the horizon |
| Decoys | White and grey marble | Honey and sea-green marble, deep teal columns on gold feet, blue sky in the windows |
| Jump Start | Black metal in a dark hall | A glowing blue pool under the floor, and the hall lit by it |
| Going Up | Ivory and black | Warm stone and brass, with peacock enamel in the lift shafts |
| Brink | Slate ice, pale sky | Turquoise ice, a blue cliff, blue snow, and an orange and violet sunrise |
| Gold Grab | Grey steel | Blue enamel and brass, with the pile of gold lighting the floor |
| Bluff | Brown and dim | Emerald cloth, red-brown wood, amber lamps and the city at night |
| Hot Potato | Grey sand, black wall | Silver-blue sand, green moss, a teal pond and bamboo. The core looks molten |
| Dead Still | Dark yard, black sky | Green and violet northern lights, blue snow, painted wagons |
| Spitfire | Dark sea seen from above | Deep blue sky into an orange and yellow sunset, lit cloud, the sun on the sea |
| Last Floor | Grey stone, grey-green sea | Honey stone, turquoise water, evening sky |
| Blast Maze | Pale stone, black blocks | Gold and clay stone, glazed teal blocks, a deeper orange fire |
| Ring Out | Black hall | Blue and violet beams, a crowd you can see, a warm canvas and navy plates |
| Deflect | Dark wood, dull blue floor | Lapis floor with brass lines, red-brown wood, and a violet and blue night sky overhead |

Other changes, all small: Spitfire's camera now looks along the sky, not down at the sea, so the planes are all banked towards us. Brink's camera is a little lower so the sunrise shows. In Gold Grab two players swapped places, because an orange one was standing in front of the gold. In Join the Storm's win picture one rider moved out from behind the bolt.

## The rules that stayed

1. **A clean screen in play.** No scoreboard, room code, game name or labels. `source/hud/shoot.cjs` fails if a play picture has any word laid over it. A player's standing lives in the game, and the scores have a screen of their own between rounds.
2. **Clear from the sofa.** Judged for a 55-inch television at 3 metres, and measured again (below).
3. **Two or three colours to a place.** The players stay the brightest thing in it. A solid red glow is only for danger.
4. **Cool, not cartoony.** The colour belongs to something real: sky, water, ice, enamel, molten rock. Three drafts went too far (Bluff, Ring Out, Hot Potato) and were pulled back.

## The games, in the order I would keep them

| Game | Place | What you do | Where your standing shows |
|---|---|---|---|
| Join the Storm | A wet rooftop over a lit city, in a storm | Dodge, then get even | Roof or cloud |
| Decoys | A sunlit hall of sea-green and honey marble | Blend in | Only on your phone |
| Jump Start | The Joulz reactor, over its glowing blue pool | Timing | Lamps at your feet |
| Going Up | A brass tower with peacock enamel shafts | A secret choice | Your column of lit windows |
| Brink (new) | Turquoise ice above a drop, at sunrise | Aim and power | Your flag in the ice |
| Gold Grab (two made one) | A blue vault, lit by the gold | Hold your nerve | The stack over your head |
| Bluff (versus) | A card room, late, with the city outside | A straight face | Your chips |
| Hot Potato | A moonlit garden, with a pond and bamboo | Pass it on | Lamps at your feet |
| Dead Still | A snowy goods yard under the northern lights | Stop and go, one against all | How far along you are |
| Spitfire (versus) | Over the sea at sunset | Get behind somebody | The leader trails gold smoke |
| Last Floor | Honey-coloured stones in a turquoise sea | Keep moving | How high you stand |
| Blast Maze (versus) | A desert court with glazed teal blocks | Set a trap | Lamps at your feet |
| Ring Out | Fight night, under blue and violet lights | Shove | Between rounds only |
| Deflect | An open observatory, in lapis and brass | Defend your stretch | Lamps on the rim |

Bluff's dice each: five with 2 players, four with 3 or 4, three with 5 or 6, two with 7 to 9, one with 10 to 16. Spitfire puts two people in each plane at sixteen, a pilot and a gunner, so there are eight planes.

## Finding yourself

Seven characters fill sixteen seats, so the first player in a suit has a circle, the second a diamond and the third a triangle, always in the suit's colour, on a dark plate under their feet and on their phone. Hold "Find me" on the phone and your player lights up on the television. Decoys has none of this, on purpose.

## The sofa test

A 55-inch screen is 122 cm wide, so one of our 1920 pixels is 0.63 mm. The aim with sixteen players: nobody under 6 cm tall, nobody more than half hidden, and a clear colour step (a Lab difference of 20) between every player and what is behind them. `source/blender/kit.py` measures it from the renders (`judge`), and `source/sofa.json` holds the results shown on the page. Every game passes on size, on hiding and on contrast. The closest on contrast are Bluff (21), Last Floor (22) and Spitfire (23); in the second pass five games fell a point or two short of 20. Going Up is the tightest for hiding, with seven people in one lift. Decoys measures only the three players who had been found out, and Spitfire measures the planes, not the gunners. It is a measurement of pictures. Nobody has sat on a sofa with it.

## The night

Join 1:00, six games at 1:50 each, podium 0:45: 12:45 in all. Points by place: 10, 7, 4, 2 with four players, and 15 down to 1 with sixteen. The last game counts double.

## Not proved

- Nobody has played any of these. Every number is a first guess.
- The places are slow Blender renders, two to five minutes a picture. What a browser on a television can draw at full speed has not been tested. The skies are cheap to draw. The water, the fire and the clouds people stand on are not.
- Televisions differ a lot in how strong they make colour. None has been tried.
- Red means danger, and three of the sixteen seats wear red. A floor plate is dark and a warning is a solid glow, but it is worth watching.
- Jump Start and Deflect need a short, steady delay between phone and television. That is not measured.
- The cast's chest bolt leans the opposite way to the Joulz logo. It is drawn here as signed.

## Names still to search

The approval covers the games and their look, not the names. None has been searched, and Joe's adviser should clear all fourteen before any is used: Join the Storm, Decoys, Jump Start, Going Up, Brink, Gold Grab, Bluff, Hot Potato, Dead Still, Spitfire, Last Floor, Blast Maze, Ring Out and Deflect. Spitfire comes first, then Blast Maze and Last Floor, which are close to games people know.

## Rebuilding

Everything is modelled in Blender or drawn in HTML. No generated pictures.

1. Python with `bpy`, `numpy` and `opencv-python`; the cast from branch `codex/joulz-cast-dec26`, folder `cast-codex-4`.
2. `source/blender/poses.py` poses the Captain, `source/blender/bake.py` puts each signed suit on each pose.
3. `python source/blender/<game>.py tv4 tv16 win` renders a game and writes its sofa figures. `controls.py` renders the phone controls. `night.py score4 score16 podium faces` renders the scoreboards, the podium and the portraits. Set `FIG`, `OUT` and `FONT`; `DRAFT=1` is half size and quick.
4. `node source/hud/shoot.cjs <renders> <pictures>` lays the few words over the win and score screens, draws the phones at 390 by 844 and 375 by 667, and fails on cut, overlapping, too small or off-screen words.
5. `python source/pack.py <pictures> <renders>` writes `frames/`, `sheet.webp` and `source/sofa.json`; `node source/build.cjs` writes `index.html`. The words are in `source/words.cjs` and `source/hud/data.cjs`.
