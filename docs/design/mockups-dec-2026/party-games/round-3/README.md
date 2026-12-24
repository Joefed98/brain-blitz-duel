# Party games, round 3: the finish

Mockups only: no app code. The same eight games as [round 2](../round-2/README.md), drawn to the level of the signed looks. Joe likes all eight and isn't choosing between them yet. Open `index.html`, or [the sheet of all eight](sheets/all-eight.jpg).

| Game | Style | Where | Why that style |
|---|---|---|---|
| **Off Balance** | Sports | An open-air pool on a hot day | Sports, because falling off should be funny, not frightening. You land in a swimming pool in front of a full stand, so a loss gets a splash and a cheer. Bright daylight also shows the tilt best: you see it in the shadows. |
| **Ring Out** | Action | A stone ring over a volcano, at night | Action, because the edge has to look like the end of the world. Glowing cracks tell you which stone goes next without a word of explanation. It’s live: everyone runs and shoves at once. |
| **Roll Over** | Sports | A snow park on a clear winter morning | Sports, because it needs sunshine and big soft shapes. Clean snow means you can see exactly who has eaten what, and the biggest ball is obvious from across the room. |
| **Not Me** | Sports | A bouncy castle at a summer fair, just after sunset | Sports, because it’s playground tag. Everything is soft, shiny and blown up, so the bomb is the only hard black thing in the picture and nobody ever has to ask where it is. |
| **Join the Storm** | Action | A wet city rooftop in a thunderstorm | Action, and close to the app’s own The Storm. The roof is blue and dark so that red only ever means one thing: don’t stand there. |
| **Power Grab** | Action | Inside a power station, at night | Action, because it’s a heist. The hall is heavy grey steel and the cells are the brightest thing in it, so the richest player is also the easiest to spot. |
| **Live Wire** | Retro | A giant circuit board, from above | Retro, because the whole game is glowing lines. Neon on a dark board makes the wires the brightest thing there is, and flat pixels keep every crossing clear. In 3D, 16 wires would be a tangle. |
| **Last Floor** | Retro | A tall hotel, cut open like a doll’s house | Retro, because a side view with floors is what pixels are best at. Each floor is one colour, so you know how far you’ve fallen without counting. |

## Finding yourself among 16

- **A face and a shape of their own.** Sixteen different heads, eyes, ears and mouths. No two share an outline.
- **The thing on your head is the picture on your profile.** Sam’s ringed planet, Priya’s comet, Rowan’s hat. The same picture is on your block in the score strip, so your eye can jump between them.
- **Your card art is your shirt, and your card frame is your belt and collar.** It also rings your feet.
- **Two colours each, never one.** The main colour is on the body and the ring at your feet, and gloves and boots are a second colour. The closest pair of main colours is now about a fifth further apart than in round 2.
- **Your phone shows you as you are on the TV,** in the same place and the same light.

- **Off Balance:** The plate is pale and has no colour of its own, so the players are the only colour on it. The camera sits higher with 16, so nobody stands behind anybody.
- **Ring Out:** The floor is dark and dull, and everyone stands in a glowing ring of their own colour. Knocked-out players ride fans outside the ring, so they never add to the crowd in it.
- **Roll Over:** A thick band in your colour goes round your ball. Anyone you’ve flattened sticks to the outside, still waving, so they can still find themselves.
- **Not Me:** Each bomb carries its own number, big enough to read from the sofa. Knocked-out players sit on striped bumpers, so they look like part of the castle.
- **Join the Storm:** Players who’ve been hit leave the roof and line up in the clouds behind it, so the roof gets emptier as it gets more dangerous. Their aim is a dotted line in their own colour.
- **Power Grab:** A tall stack stands above the crowd and says who to chase. The open bank throws its light across the floor, so everyone knows where it is.
- **Live Wire:** If you’re caught, your outline turns the colour of the wire you’re on. You can see whose you are in one look, and you still have your own face and hat.
- **Last Floor:** This was the smallest and hardest to read in round 2. Each player is now drawn about 160 pixels tall on the TV, and the hotel shrinks or grows to fit how many are playing.

## Worth knowing

- **These are pictures, not a build.** Each 3D frame took a minute or two to draw. A TV has to draw sixty a second, so the real thing would be simpler: fewer reflections, plainer shadows and smaller crowds. The shapes, colours and cameras would carry over.
- **Every profile picture needs its hat.** Fourteen are drawn here. The app has 32 profile pictures, so there are 18 more to make, plus the plain cap for guests.
- **The TV panels and score strip follow the TV show session’s passed direction.** If that changes, these follow.
- **Rules and scoring are the same as round 2.** Nobody has played any of these yet.
- **No names have been searched.** Roll Over also needs an adviser’s look, because a famous game is built on a ball that things stick to.

## Rebuilding

1. `python source/blender/run.py balance ring roll notme storm grab cast` draws the 3D arenas (Blender's `bpy` from PyPI; `OUT` is the folder, `FONT` a TTF of Archivo Black, `DRAFT=1` a quick look).
2. `python source/blender/sprites.py sam,priya,...` photographs the cast, then `python source/pixel/wire.py` and `floor.py` draw the two pixel games (`SPRITES`, `OUT`).
3. `PICS=... FRAMES=... node source/capture.mjs` adds the TV panels and phone controls. It fails on cut text, TV text under 28 px, phone text under 13 px, text past an edge or text over text.
4. `FRAMES=... node source/build.mjs` packs the frames and writes this file, `index.html` and the sheet. The words are in `source/content.mjs` and `source/data.mjs`.

`assets/coins` are the app's own profile pictures in each player's colour. The shirts use the app's card art from `../round-2/assets/art`.
