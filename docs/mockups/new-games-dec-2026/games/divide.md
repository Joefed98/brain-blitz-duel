# The Divide (Joulz, flagship candidate, solo targets, `divide`)

## Round 4: look round

**Clip:** [divide.gif](../../../../screenshots/new-games-dec-2026/clips/divide.gif) · [divide.mp4](../../../../screenshots/new-games-dec-2026/clips/divide.mp4) (round 3: [clips/round-3/divide.gif](../../../../screenshots/new-games-dec-2026/clips/round-3/divide.gif)). The sheet shows round 3 (signed-off pass) beside round 4 at both sizes.

**What Joe asked.** "A real premium pass; the open field must not be a flat grid (depth, light, material, the claim front as the hero). Show it beside round 3."

**What changed (look only).**
- **The open field is a physical surface now, rendered in Blender.** Every cell is a bevelled tile of smoked glass with a 2 px seam, lying over a dark substrate whose faint blue ghost circuitry shows through the glass. A soft key light from the top left catches the bevels facing it and falls off towards the bottom right; a long diagonal window reflects as a sheen across the tops; the seams sit in shadow. The flat line grid, the dot pattern and the parallax layer are gone. The tiles are rendered from the page's own grid numbers through a straight-down orthographic camera, 1 px to 1 px, so each tile sits exactly on the cell the sim uses (arcade bounds rule).
- **Your land is a different material: a raised slab of brushed gold** with the cell lines etched in and the circuit traces standing proud and glowing (also rendered, from the same seeded traces the page animates, so the live pulses run exactly along them). The slab casts a soft contact shadow onto the glass beside it, and its lip is bright where it faces the light and dark where it faces away.
- **Light falls on the glass.** A third render (the tiles lit only from the horizon, so just the bevels show) is tinted and let through soft masks, so your spark throws gold light on the bevels round it, each plasma spark throws orange, the exposed wire throws cyan along its length and the cut throws red. On a win every open bevel catches gold; on the loss the board browns out and the open bevels glow red.
- **The claim front is the hero** (play 1 and the clip, 5.5 to 7.4 s, eased in and out). From the closing point a blazing wavefront crosses the new land: an amber bloom, a white core with lightning riding on it, forked bolts reaching back. Behind it the gold floods in molten and cools towards the closing point, the cells flash one by one as it reaches them (cell by cell, so it reads as the board's own tiles turning) and the cells just ahead pre-charge cyan. Its light carries on past the edge of the new land onto the open tiles round it, a fainter ring runs on across the whole field catching every bevel, and where the front meets open ground arcs leap off it and throw sparks. The closed wire turns white-hot gold as the front passes along it.
- **Smaller:** the hazards' routes are lit tracks (a soft orange glow with a fine core) instead of dashed lines; juice text has a dark halo so "+22%" and "Chain ×2" stay readable over the bright gold.
- Kept as round 3: the trail and its hatched "−n% if cut" chip, the back-to-back chain and its meter, "Close!", the swipe strip and its compass, the bevelled gold frame, both finishes, the reveal with every loop numbered.

**Mechanic and controls: unchanged.** Play 1 is now drawn at 6.45 s of the run (was 6.05 s) so it catches the front halfway across the new land; the sweep runs 1.9 s instead of 1.4 s. The proposed scoring and `divideRev` stay proposals until the build.

**In the app.** The plates stand for what the 3D engine would draw live with three.js (docs/three-engine.md): one instanced tile mesh with a glass material, one gold slab revealed by the claimed-cell mask, and lights for the sparks. The page draws the wire, front, sparks and HUD live in 2D over three still plates per field size (`assets/3d/divide/open|claim|rim-<w>x<h>.webp`, from `src/3d/divide.py`), so every frame of the clip is cheap.

**Premium now?** Nearly yes. The open field reads as lit, bevelled glass with depth under it, the land as raised gold, and the claim front is clearly the most striking thing on screen. What a build would still add: true per-light shading on the glass tops (here only the bevels take the sparks' light) and a slow ambient shimmer in the glass between claims.

## Round 3: premium pass (kept short)

- **Look:** an electric claim front with sparks and bloom; pulses running along the lit gold traces; a bevelled gold frame with screws and an inner lip; a parallax layer and vignette; plasma-orb sparks. Honest note then: nearly premium, the open field still a flat grid.
- **Mechanic: back-to-back chain. Verdict: keep, with a size floor.** Close the next loop within 6 s of the last and the chain rises (×2, then ×3, the cap); only loops of 5% or more join, so tiny edge loops cannot farm it. It feeds a Chain part of the score, not the land: Land 100, Beacons 40, Clean 25, Chain 20, Speed 15 (still 200; it would be a new `divideRev`). It asks you to leave again soon after landing, into a field whose spark timing you now have to read on the move. Needs the bots to confirm that a 5% floor is enough on Hard.
- **Controls.** Controlled by: one thumb, swiping anywhere (the spark turns the way you swipe), resting on a gold swipe strip under the board (full width, 351×52 px at 375×667, with a compass for the heading). Readouts sit away from the thumb.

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
