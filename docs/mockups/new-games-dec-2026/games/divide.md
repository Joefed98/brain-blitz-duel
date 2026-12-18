# The Divide (Joulz, flagship candidate, solo targets, `divide`)

## Round 3: premium pass

**Clip:** [divide.gif](../../../../screenshots/new-games-dec-2026/clips/divide.gif) · [divide.mp4](../../../../screenshots/new-games-dec-2026/clips/divide.mp4). Out with 5.6 s left on the chain window, a spark glides past the wire (Close!), home just in time: an electric front surges across the new land, +22% and Chain ×2.

**Look.** Same board, more energy and more depth.
- **Claims surge.** The sweep's front is now an electric ring, re-struck every frame, with forked bolts reaching back into the new land and sparks flung outward; a white bloom sits under it.
- **Lit circuitry that pulses.** Bright packets run along every trace on your land all the time, so held ground feels live; on a win every trace runs at once.
- **Bloom.** Everything bright (wire, your spark, the plasma sparks, the cut) has a blurred light copy laid under it, added like light.
- **Gold frame with depth.** The outer border is a bevelled moulding lit from the top left (bright top, dark bottom and right), mitred corners, an engraved line, a screw head in each corner and an inner lip that throws a shadow on the field. On a win the frame itself glows.
- **Parallax and vignette.** A coarser, dimmer grid with drifting dust sits below the field and slides against the spark's position, and the field's edges sink into a vignette.
- **Plasma sparks.** The hazards are now plasma orbs: hot corona, two counter-turning spike crowns, a white core and three orbiting embers. Your spark has a turning gold halo.
- Kept: everything from round 2, including "Close!", the "−n% if cut" chip and both finishes.

**Mechanic: back-to-back chain. Verdict: keep, with a size floor.** Close the next loop within 6 s of the last and the chain rises (×2, then ×3, the cap). A meter under the pills shows the multiplier and the window draining (amber under 2 s). Play 2 shows the tension: the window is at 1.6 s while a spark passes the wire. It feeds a new Chain part of the score (×2 is worth 10, ×3 is worth 20), not the land, so the land figure stays honest; the table becomes Land 100, Beacons 40, Clean 25, Chain 20, Speed 15 (still 200; it would be a new `divideRev`).
Honest judgement: as Joe proposed it, it makes the game worse, because quick tiny loops along the edge are the easiest way to keep a chain alive, and that is exactly the edge-hugging this page's stop rule fears. With a floor (only loops of 5% or more join the chain) it does the opposite: it asks you to leave again soon after landing, into a field whose spark timing you now have to read on the move. That is a real choice (bank the safe wait, or go now for the chain). It needs the bots to confirm that a 5% floor is enough on Hard.

**Controls.** Controlled by: one thumb, swiping anywhere (the spark turns the way you swipe), resting on a gold swipe strip under the board.
- The board no longer runs to the screen's foot: a 62 px strip sits under it, with a compass that lights the spark's heading. Swipes work anywhere, but the natural resting place is the strip, so the thumb never covers the spark or the wire. The start state shows a ghost right thumb on the strip.
- Swipes are relative (direction, not position), so there is no target to hit; the strip is the full width (351 px at 375×667) by 52 px. One-handed.
- Readouts sit away from the thumb: the pills and the chain meter at the field's top; juice text above the land it is about.

**Does it look premium now?** Nearly. The claim moment, the frame and the bloom now feel like a finished game, and the clip is the best of the three rounds. What is missing: the open field is still a flat grid between moments (it wants a slow ambient shimmer or caustic in the deep layer), and the sparks' routes are still dashed lines rather than lit tracks. Both are art passes, not design changes.

**Round 2: what changed** (kept short). Lit gold circuitry on your land; a sweep that lights new land from the closing point with a rising "+n%"; the land at stake hatched with a "−n% if cut" chip; the near miss ("Close!"); in-world win (the board lights gold) and loss (the wire shatters, the board reddens, a cracked life); the #745 B reveal with every loop numbered. Round 2 clip: [divide.gif](../../../../screenshots/new-games-dec-2026/clips/round-2/divide.gif).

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
