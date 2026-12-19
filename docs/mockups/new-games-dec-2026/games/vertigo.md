# Vertigo (Action, `vertigo`)

**Goal:** the Dart, a small light craft, flies forward on its own down a course hung high above the clouds at dusk. Steer it, hop it and boost it to the finish gate without going over the edge.

## Round 3: premium pass

**Clip (8 s, Normal):** [vertigo.gif](../../../../screenshots/new-games-dec-2026/clips/vertigo.gif) · [vertigo.mp4](../../../../screenshots/new-games-dec-2026/clips/vertigo.mp4) · [contact sheet](../../../../screenshots/new-games-dec-2026/vertigo-sheet.png) (round 2 beside round 3). Over the glass bridge's turn, onto the amber boost strip on the edge (a cell fills), swipe up to boost, a boosted hop over a gap, a left turn, onto weak tiles.

**Look: real 3D.** Every world picture is a Blender (Cycles) render from `src/3d/vertigo.py`; in the app the 3D engine draws the same models live with three.js (`docs/three-engine.md`), so these stills stand for that. The course in the .py is the page's own course, ported line for line with the same seeded PRNG, so the reveal map and the renders show the same pieces, tiles and gems.
- **The Dart replaces the ball.** A pearl-white arrowhead craft with gold leading edges, a dark glass canopy, a cyan engine and spine light and cyan wingtip lights. It hovers, banks into its steering and leaves a cyan light trail (a wide soft ribbon, a bright core and two wingtip threads). Boosting turns the trail amber and lights an engine flame. It throws its own cyan glow onto the deck.
- **Modular track pieces with lit edges.** Dark brushed-metal decks with faintly lit panel seams, cyan neon edge strips, a violet under-glow so each slab floats, and a bevelled underside. **Glass bridges** are real glass (the clouds show through) with bright rails and a slim spine and struts below. **Crumbling tiles**: sound tiles are deck panels; weak ones turn dark maroon with glowing amber cracks and amber trim a beat ahead, tilt and wobble, then drop with crumbs falling; tiles behind the Dart crumble away. **Sliding platforms** are teal with lit edges and arrows, on amber slide rails. Hazard stripes mark every edge before a gap; a white lip marks every landing.
- **Dusk sky with depth.** A painted gradient (deep indigo overhead, magenta, then a hot orange band at the horizon), a low sun with a wide glow, a few stars, a sea of cloud islands below with a deeper cloud floor under them, and far cumulus banks on the horizon. Everything fades into a warm haze with distance (aerial perspective). Masts with red beacons and cables stand beside the course for scale. The camera sees the full sky; the light the sky throws is dimmer and cooler, so shadows go deep violet and the sunlit sides go warm.
- **Chase camera.** 2.0 behind the Dart, 0.9 up, looking 3.4 ahead, 70° vertical field of view; it follows the Dart across the deck, banks into turns and widens when boosting (speed streaks rush past).
- **Win in-world:** the Dart crosses under the gold finish arch; the finish deck lights gold, the landing lights along it glow, and fireworks (gold, cyan, pink) burst over the gate and light the deck. **Loss in-world:** a new drop camera beside the course watches the Dart tumble off the glass bridge's turn into the clouds; its trail runs off the edge and down, and the rail is lit red where it went over (round 2's soft spot, a tiny falling ball, is fixed: the Dart is big in frame).

**Mechanic: boost. Verdict: keep, as earn-and-spend.** The round-2 edge boost strips no longer speed you up by themselves: riding one fills a boost cell (three cells, shown in the Boost pill). **Swipe up** anywhere in the strip to spend one: 1.6 s at ×1.5 speed, and a hop taken while boosting flies further. Play 1 shows the earning (riding the amber strip on the edge, "+1 boost"), Play 2 and the clip the spending (a boosted hop over a gap). It feeds the existing Pace part (a finish under par), so the score table does not change (a new `vertigoRev` would deal and time it).
Honest judgement: it adds a real decision, and two separate risks: earning means riding the edge, one steer from the drop; spending means arriving at the next gap, turn or tile field faster than you can read it. Spending on a straight is safe and small; spending into a gap is the big gain. It makes the game better than round 2's always-on strips (which were a line choice only). The risk: if the oracle finds that "spend every cell on the last straight" is always best, the choice collapses; the deal should put a long straight early as well, and the bots should check that.

**Controls.** Controlled by: one thumb in the bottom strip: drag sideways to steer (relative, not under the Dart), tap to hop, swipe up to boost.
- The whole 88 px band is one touch strip, 351 × 78 px at 375×667 (366 × 78 at 390×844): far above the 44 px minimum. The thumb ring is 52 px; nothing needs aiming.
- Steering is relative: the Dart moves by how far the thumb slides, wherever it rests, so the thumb never sits over the Dart (the Dart sits about two thirds of the way down the field, well above the strip).
- Readouts are at the field's top (level, gems, boost cells) and juice text sits above the Dart, never in the strip. The start picture shows a ghost thumb resting in the strip. One-handed, either hand.

**Does it look premium now? Nearly.** The sky, haze, clouds, lit decks, glass and the Dart now look like a finished mobile 3D game, far beyond round 2's flat SVG. What is missing: the cloud islands are a little smooth and lumpy up close (they want volumetric wisps or a hand-painted cloud texture), the deck panels repeat, and the fireworks are simple sticks. Those are art passes. The game would also want motion blur and a screen shake on landings, which stills cannot show.

**Does it still read as Tilt or Rooftop Run?** Fresh, honest answer: **not Tilt any more, but yes, it still reads as a forward runner like Rooftop Run, and like Slope or Rolling Sky.** Swapping the ball for a craft removes the "gold ball game again" first look completely; nobody will see Tilt in these pictures. But the shape of the game (auto-forward down a track, dodge the edge, hop gaps) is exactly the genre Rooftop Run was in, and a craft over a sky course is a very familiar phone look. What separates it from Rooftop Run is free steering (no lanes), edges instead of obstacles, turns, glass and crumbling tiles, and now the earn-and-spend boost. That is enough to be its own game in play, not at first glance. My recommendation is unchanged: one playable test, not a commitment.

## Round 2 (kept short)

Round 2 made it an auto-runner (no maze, no tilt, no route to find; steer and hop only), with a chase camera that banks into turns, decks, gaps, narrow glass bridges, weak tiles that wobble a beat ahead, sliding platforms and edge boost strips; levels add speed, narrower decks and more moving pieces; the #739 header (red seconds to the gate) and the #745 B reveal (the course unrolled into three columns). Round 2 clip: [vertigo.gif](../../../../screenshots/new-games-dec-2026/clips/round-2/vertigo.gif).

## How it's played

The Dart flies forward by itself and speeds up as the run goes on. **Drag** in the bottom strip to steer across the deck. **Tap** to hop a gap, or to hop from a crumbling tile onto a sound one. Gems sit on the inside line of each turn, along the edge boost strips, and in an arc over each gap, so you only get those by hopping at the right moment. If the Dart goes over the edge, the run ends: it is a single run to the gate.

**Why it's skilful.** It is reading at speed. You choose a line through each turn (the inside line has the gems, the edge has the drop), time each hop against a gap or a moving platform, and read which tiles are wobbling a beat before they go. The edge boost strips fill the boost meter, but they keep you one steer away from falling; when to spend a boost is the second decision.

## How it reaches 200 (arcade standard, `vertigoRev` 1)

| Part | Max | How |
| --- | --- | --- |
| Course (core) | 120 | a straight line over the distance reached, full at the finish gate |
| Gems | 40 | share of the course's gems taken |
| Pace | 40 | only if you finish: full at the oracle's par time (boost strips ridden), down to 0 at the plain-speed time |

Pictures: the win is 120 + 38 + 34 = 192. The loss falls at 58 % of the course: 70 + 14 = 84 (no pace without a finish). No input scores 0; any played run scores at least 1.

**Fairness.** Everything is dealt from the seed and is the same for every player: the pieces, the turns, which tiles are weak, the platforms' timing and the gems. Weak tiles are placed so that a sound column always runs through. The Dart runs on the fixed 60-tick integer sim, and the server replays the steering and hop log. The oracle proves that every deal can reach 200.

## Levels

| Level | Speed | Deck | Pieces |
| --- | --- | --- | --- |
| Easy | slow (×1.0) | wide | gentle turns, short gaps, a wide glass bridge, few weak tiles, nothing moving |
| Normal | ×1.1 | medium | + longer gaps, weak tiles, one sliding platform, a glass bridge in a turn |
| Hard | ×1.2 | narrow | + glass bridges in tighter turns, sliding platforms over gaps |
| Expert | ×1.4 | narrowest | + crumbling tiles in turns, long gaps, two sliding platforms |

## Honest verdict: does it still read as "roll a ball"?

**It no longer plays like Tilt. But at a glance it still reads as "a ball rolling down a track".** Tilt is a top-down disc maze: you turn the whole board and work out a route. Nothing in Vertigo works like that now. There is no route to find and nothing to stop or turn round. It is a forward runner where the skill is line choice and timing at speed. On play, it is its own game next to Tilt.

Two honest warnings, though:
1. **The look is still a ball.** In a still picture, someone who knows Tilt will see "the gold ball game again". If Joe's worry is that first impression, swapping the ball for something else (a spark, a puck or a little craft) would fix it without changing the play.
2. **The new closest game is not Tilt but the retired Rooftop Run** (a three-lane perspective runner with jumps), and to a lesser degree the retired Swerve. Vertigo differs because it steers freely rather than in lanes, the danger is the edge rather than obstacles, and it has turns, gaps and falling tiles. Still, an auto-runner has been tried in this app before and retired. The genre is also well known on phones (Slope, Rolling Sky).

**Recommendation: keep it for one playable test, not as a commitment.** The auto-runner does make it its own game against Tilt, but the first look and the Rooftop Run history make it a weaker bet than The Divide or Gold Rush.

## How it reaches 200 (arcade standard, `vertigoRev` 1)

| Part | Max | How |
| --- | --- | --- |
| Course (core) | 120 | a straight line over the distance reached, full at the finish gate |
| Gems | 40 | share of the course's gems taken |
| Pace | 40 | only if you finish: full at the oracle's par time (boost cells earned and spent well), down to 0 at the plain-speed time |

Pictures: the win is 120 + 38 + 34 = 192. The loss falls at 58 % of the course: 70 + 14 = 84 (no pace without a finish). No input scores 0; any played run scores at least 1.

**Fairness.** Everything is dealt from the seed and is the same for every player: the pieces, the turns, which tiles are weak, the platforms' timing, the boost strips and the gems. Weak tiles are placed so that a sound column always runs through. The Dart runs on the fixed 60-tick integer sim, and the server replays the steer, hop and boost log. The oracle proves that every deal can reach 200. The Dart's drawn hull stays within 2 px of its collision box (the arcade bounds rule); the trail is light only and never collides.

## Levels

| Level | Speed | Deck | Pieces |
| --- | --- | --- | --- |
| Easy | slow (×1.0) | wide | gentle turns, short gaps, a wide glass bridge, few weak tiles, nothing moving |
| Normal | ×1.1 | medium | + longer gaps, weak tiles, one sliding platform, a glass bridge in a turn |
| Hard | ×1.2 | narrow | + glass bridges in tighter turns, sliding platforms over gaps |
| Expert | ×1.4 | narrowest | + crumbling tiles in turns, long gaps, two sliding platforms |

## Found while drawing

1. Round 3: the turn gems sat on the outside of each turn in round 2 (a sign slip); they now sit on the inside line, as the text always said. The reveal's line follows them.
2. The win camera had to pull back and widen (15.5 mm) to keep the gate's arch in frame at 359 × 511; the Dart is a little smaller there.
3. The loss needed its own camera beside the course: from behind, the glass rail filled the frame and the fall read as nothing.
4. Bright neon (edges, trails, fireworks) burns to white under the default film look; the renders use a plain (Standard) view with lower emission so the cyan and amber stay saturated.
5. Weak tiles need their tell one beat ahead (amber cracks and trim, a wobble), or a fall feels unfair at speed. This is unchanged from round 2.

## The one question and a stop rule

**The one question:** does steering and hopping at speed feel like a new skill, or like "Rooftop Run with a craft"? **Stop if** testers call it Rooftop Run (or Slope) after one round, or if the bots show that one safe middle line with fixed hop timings and every boost spent on the last straight scores near 200 on every deal (no reading and no boost decision needed).
