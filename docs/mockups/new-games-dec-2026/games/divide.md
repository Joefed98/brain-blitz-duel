# The Divide (Joulz, flagship candidate, solo targets, `divide`)

**Round 2: what changed** (Joe's asks, Dec 2026)

- **Keep it all; it's the lead game.** Kept every rule, level, hazard and the scoring table. The board is now centred in the field between the new header (#739, red countdown) and the screen's foot, on the Joulz gold gradient. There is no control band: it is a swipe game.
- **Claimed land feels more rewarding.** Your land now carries lit gold circuitry (traces, pads and vias, glowing). When a loop closes, the new land lights in as a sweep from the closing point: the bright front runs across it, the traces flare white-gold, a beacon inside lights as the front passes, and a big "+21%" rises. On a win every trace on your land lights up and the sparks fizzle to hollow outlines.
- **What a cut costs, on the trail.** While you are out, the land your wire would enclose is hatched cyan, with a chip on it: "−n% if cut", growing as the wire grows. On a cut (Loss) the wire shatters into knocked-off pieces, the hatch turns red with "Cut: −21% lost", and the life goes: its bolt in the lives pill is cracked and red, with "−1 life" under it.
- **The near miss.** Play 2 and the clip's peak: a spark's route turns 1.5 cells above the wire's top corner and glides along it; the spark rings red, the wire flares where it passes, "Close!" pops, and the chip turns amber. Then the loop closes and the land lights in.
- **In-world finishes.** Win: the board lights gold (plaque on the lit land). Loss: the shattered wire and a reddened board, at 8 s left (the red countdown).
- **New reveal (#745 B).** The finished board with each loop outlined and numbered in the order it was closed, its gain, and the near miss ringed ("Close!").
- **Clip:** [divide.gif](../../../../screenshots/new-games-dec-2026/clips/divide.gif) · [divide.mp4](../../../../screenshots/new-games-dec-2026/clips/divide.mp4). Eight seconds: out from the border, a spark glides past the wire (Close!), back home, the new land lights in; the red countdown starts at the end.
- Pills: level, land against the target, then one pill with the three beacons and the three lives.

**Goal:** leave your safe ground, draw a line out and back, and claim the land you enclose, without letting a spark cut your trail.

**How it's played.** The field starts as a dark grid with a safe border that is yours. Swipe to steer your spark along the grid. While you are on your own ground you are safe. The moment you step out, you lay a glowing **trail**, and the trail is exposed: if a roaming hazard touches it, the trail is cut, you lose a life and the trail is wiped. Come back to your own ground and the area you have enclosed lights up and is yours. The bigger the bite, the longer you were exposed. You have three lives and 60 s.

**Solo targets.** There is no opponent. Each run gives you a land target and three gold beacons set in the open field. Hit the land target and enclose the beacons. (Duels and Party are for later and are not drawn.)

**Why it's skilful.** It is risk against reward on every move. A long bold loop claims a lot but leaves you exposed for longer. A short loop is safe and slow. You read the hazards' beats and pick the gap. Hazards are on fixed seeded routes and none aims at you.

**How it reaches 200** (arcade standard, `divideRev` 1):

| Part | Max | How |
| --- | --- | --- |
| Land (core) | 100 | a straight line over the land claimed, full at the level's target |
| Beacons | 50 | share of the three beacons enclosed |
| Clean | 30 | less 10 for each cut trail |
| Speed | 20 | full if the target is reached by par time, to 0 at the buzzer |

**Fairness.** The hazard routes and beats and the beacon positions are dealt from the seed, identical for every player. Everything is on the grid on the fixed 60-tick integer sim; claiming land is a flood fill with a fixed rule for which side is kept (the side without the hazards). The server replays the swipes. Every deal is proved to reach 200 by the oracle.

**Levels.**

| Level | Hazards | Land target | Extras |
| --- | --- | --- | --- |
| Easy | 1 slow | 55 % | none |
| Normal | 2 | 65 % | none |
| Hard | 3, they bounce off the walls | 72 % | none |
| Expert | 4, faster | 78 % | a hazard patrols your own ground's edge for the last 15 s |

**How close to a game we have.** I could not check this against **Live Wire** or **Paint Wars**: neither is in the repo (Live Wire is only a cosmetic reaction pack, and Paint Wars appears nowhere), so Joe's notes on them are needed. Against what is here, the nearest is **The Storm** (Joulz: survive threats on a field), which is pure dodging, while The Divide is claiming ground. The real overlap is with the classic enclose-the-land genre, not with anything in the app. Keep: it has nothing near it, which is why it is the flagship.

**The one question.** Does risking a long trail make real choices, or is hugging the edge always best? **Stop if** the bots show a safe edge-hugging line reaches the target on Hard (the risk isn't paid for), or cut trails are mostly bad luck of hazard timing.
