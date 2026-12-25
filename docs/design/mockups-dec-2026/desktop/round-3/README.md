# Round 3: the design for every game

Joe passed the mix in [round 2](../round-2/README.md). This finishes it: a frame for every category, a world for every game, and the [build notes](../BUILD-NOTES.md). Pictures only.

| Sheet | What it shows |
| --- | --- |
| [A frame for every category](sheets/1-every-family.webp) | Eleven families, two games each, 1920×1080 |
| [The same on a laptop](sheets/2-every-family-1440.webp) | The same 22 games, 1440×900 |
| [The frames, undressed](sheets/3-the-frames.webp) | The eleven models in the app's slate |
| [Family worlds](sheets/4-family-worlds.webp) | One place per category, plain and in a game's colours |
| [The other cases](sheets/5-other-cases.webp) | No art yet, 1280×720, too narrow for two side boards, a room of 16 |

Every screen at full size is in `game-screens/`, with 1280×720 as well. `kit/` holds the frame pieces and `worlds/` the pictures behind them.

## How "every category" is read

The catalogue has six puzzle categories and Arcade, and Arcade splits into five groups. That makes eleven families: Word, Number, Logic, Pattern, Speed, Attention, Retro, Action, Sports, Cards & Board and Strategy.

They are still the three builds Joe passed, with the same measurements. What changes by category is the face, the corners and the ornament. Word, Retro and Sports are the passed Study, Cabinet and Club frames, unchanged.

**One passed game looks a little different.** Polypotions keeps its colours, copper and crocks, but now stands in Logic's own frame. In round 2 it shared the Study frame with Nucleus.

## Tested

All 108 live games were laid out at nine window sizes, from 1024×600 to 3440×1440, with their real names, key lists and board shapes. In every one the board is 96% of the window's height, and no text is cut, overlaps or crosses the board. The figures were stand-ins for the games not drawn here. Puzzle boards were all given the largest puzzle stage. Five Hands and Rally couldn't be photographed, so they used a stand-in shape.

## How it was made

- `tools/families.py` models and dresses the frames, on round 2's `kit.py`.
- `tools/places.py` renders the family worlds and `tools/grade.py` recolours them.
- `tools/survey.ts` photographs the games' real stages, part way through a round where it can be played by script.
- `tools/screens.ts` composes and tests the screens, `tools/sheets.ts` lays out the sheets.
- `tools/measure.ts` and `tools/plan.ts` print the numbers and tables in the build notes.

Grappler, Coral Pop, Pull! and Curl Champ use their own scenery. In Pull!'s picture a clay at the edge was painted out. Players and scores are made up.
