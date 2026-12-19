# Landing Lights (Attention, real time, 75 s, `landing`, new)

**Goal:** keep the airfield moving for 75 s. Draw each arriving plane a path to the runway of its colour, and never let two planes touch.

**Pictures:** [contact sheet, round 2 beside round 3](../../../../screenshots/new-games-dec-2026/landing-sheet.png) · round 3 clip: [gif](../../../../screenshots/new-games-dec-2026/clips/landing.gif) · [mp4](../../../../screenshots/new-games-dec-2026/clips/landing.mp4) · round 2 clip: [gif](../../../../screenshots/new-games-dec-2026/clips/round-2/landing.gif) · pictures in `screenshots/new-games-dec-2026/landing/` (round 2 in `round-2/landing/`).

**Try it on a phone:** open [`landing-test.html`](../landing-test.html) (one standalone file, nothing loaded from the network). Round 3 adds the drag offset (the line's end, a white reticle, leads your finger by 42 px; the "Offset on" button at the top turns it off so you can feel the difference), a 60 px grab area round each plane, and a low-fuel plane one arrival in four. Touch and mouse both work, and the page does not scroll.

## Round 3: premium pass

**Look: a cinematic night airfield.** Wet tarmac under drifting fog, with a moonlit sheen and a dark vignette. Every light is drawn three times: a soft bloom, a hard core, and a streak below it where the wet ground reflects it. Runways have piano-key thresholds, rubber marks and a wet glint. Their edge lights are warm white, a bar of threshold lights is in the runway's colour, and there are red end lights. Approach lights run out from each threshold in the runway's colour, with a white "rabbit" strobe racing in toward it (it moves in the clip). The taxiways have green centre lights and the perimeter road has sodium lamps. The apron sits under two floodlight pools, with a puddle and a terminal with lit windows, and the tower's beacon sweeps green and white. Planes are lit from above and cast blurred shadows well below them, because they are in the air. They carry red and green wingtip lights and a flashing white tail strobe, and their landing lights throw a cone and a pool of light ahead. On the runway the landing plane's cone runs down the centre line, with tyre smoke at the touchdown point. **Kept:** the colour-plus-shape coding: each runway's colour is on its threshold lights, approach lights and symbol, and the same symbol (now white on a dark disc) is on each plane's back. **Win:** dawn warms the sky at the top, the fog thins and every runway light sweeps. **Loss:** fire glow and smoke where the planes met, a red tint, and three crash trucks racing in from the apron with red and blue lights.

**Mechanic: the low-fuel plane. Verdict: keep.** From Normal up, now and then a plane arrives with an amber fuel ring that drains (about 25 s; it turns red under a quarter). Land it and it counts 2. If the ring empties, the plane diverts: it leaves with no landing and no crash, and costs 5 from the Clean part. Shown in Play 1 (you draw its path first), on Normal, Hard and Expert (fuller to nearly empty), in the clip (the orange plane lands on low fuel: "+2 Priority", 11 to 13) and on the reveal (the two low-fuel landings are ringed with a fuel drop). Why it helps: it adds triage, the skill the game is about. You choose which plane goes first, not only whether paths cross. A low-fuel plane drawn the long way round is a visible mistake, so strong and average players separate more. Cost: one more thing to read. The ring sits round the plane and nowhere else, so it is read at a glance. **Dropped: the hold pattern** (tap a plane to make it circle). It is an escape hatch that lets you freeze danger instead of solving it, which flattens the top of the game. A tap on a plane would also clash with the drag that starts on the same plane, and on a phone that ambiguity costs more than the idea gives.

**Controls.** *Controlled by: one thumb. Touch a plane and drag; the line is drawn 42 px above your thumb (easing in over the first 24 px), so the plane and the line's end stay in view.* Each plane has a 60 px grab area (30 px from its centre, drawn as dashed rings in the start picture), well over 44 px. The thumb never needs to be anywhere in particular: the pills (level, goal, close calls) sit at the top of the field, out of the thumb's way. The plane being drawn and its reticle are always above the thumb. The start picture and Play 1 show the ghost thumb under the reticle. One-handed: yes. The whole field is a drag surface and there are no buttons in the band.

**Does it look premium now? Nearly.** The lights, wet reflections, fog and finishes put it in the same league as good mobile night scenes, and side by side with round 2 the difference is clear. What is missing for a "yes": the planes are still flat top-down silhouettes with a painted highlight, not modelled aircraft. The fog is static in the stills; it drifts only in the clip. On Expert, with ten planes and their cones, the field gets busy. A real build would want hand-made plane sprites (or Blender-rendered ones) and slightly shorter cones as traffic rises.

The scoring below adds the low-fuel rule: a low-fuel landing counts 2 toward the landings line, and a diverted one costs 5 from Clean. The parts still sum to 200, as a proposed `landingRev` 1.

## Round 2 (what the first drawing had, still true)

- A night airfield from above on the Attention pink gradient. Up to four runway colours (orange, cyan, lime, violet), each with its own shape (circle, triangle, square, diamond) on the runway and on the plane, so colour is never the only cue.
- A coloured tab at the screen's edge warns of a plane about to arrive. Paths are dotted lines in the plane's colour, and a path that ends on its runway lights that runway's approach.
- **Too close:** two planes inside the warning distance each get a red dashed ring, joined by a dotted line. **Landing:** the plane rolls out with a light trail and +1.
- **Header** (#739 Hybrid A): the ring is the share of the 75 s left, with red digits for the last 10 s (Play 2). The gold number is planes landed. The pills show level, goal and close calls. **Reveal** (#745 B): the run's traffic map, close calls marked, landings per runway.
- **Clip** (8 s, Normal): a path is drawn for cyan, lime's line meets it, the ring warns, lime is redrawn round the back. Round 3 makes the orange plane a low-fuel one that lands for +2.

## How it reaches 200 (proposed, arcade standard, `landingRev` 1)

| Part | Max | How |
| --- | --- | --- |
| Landings (core) | 120 | a straight line over planes landed (a low-fuel landing counts 2), full at the level's goal |
| Survive | 50 | share of the 75 s flown without a touch |
| Clean | 30 | less 5 for each close call that lasts over 1 s, and 5 for each low-fuel plane that diverts |

So the win drawn here is 120 + 50 + 20 = 190, and the loss (a touch at 48 s, 15 landed, one close call) is 69 + 32 + 25 = 126.

**Fairness.** The arrival schedule (time, edge, colour, kind and speed of every plane) is dealt once from the room seed and stored, identical for every player. Paths are inputs: the phone logs each drawn point on the sim tick it was taken, and the server replays the log on the fixed 60-tick integer sim, so paths, landings, warnings and touches are all decided by the server's replay. Planes and touch circles are drawn within 2 px of the sim's bounds. An oracle that draws paths for the dealt schedule would prove every deal can reach 200.

## Levels

| Level | Runways | Planes in the air at once | Goal | Extras |
| --- | --- | --- | --- | --- |
| Easy | 2 | up to 4, slow | 18 | none |
| Normal | 3 | up to 6 | 26 | none |
| Hard | 3 | up to 8 | 32 | fast jets mixed in (drawn with streaks) |
| Expert | 4 | up to 10 | 38 | jets, and helicopters that land on the helipad from any side |

## Is it fun and skilful? (honest note)

**Fun: yes, very likely.** Drawing a path and watching a plane follow it is satisfying on a phone, and the rising traffic gives a natural "one more go". The near miss (ring, redraw, ring clears) is the peak moment, and it happens many times a round.

**Skilful: yes, but with a ceiling to watch.** The skill is triage: which plane is in most danger, drawing paths that keep out of each other's way in time as well as in space, and spotting crossings before they meet. Expert, with fast jets and helicopters, rewards planning several moves ahead. The risk is that a strong player draws wide, tidy loops, and the 75 s round ends before the traffic gets hard enough to separate the best players. The goal counts and arrival rate must be tuned so that Hard and Expert are near-impossible to finish clean.

**The genre risk.** Path-drawing traffic control is a well-known mobile genre with famous games in it. To keep ours original: our own name and look (the night airfield, lit runways with colour-plus-shape ends, the Joulz header and reveal), our own rules (a fixed 75 s round on a seeded identical deal, close calls cost points, scoring out of 200), and our own levels. We copy no existing game's name, art, sounds, maps or level layouts. Joe's adviser should still look at the name and the idea before any build (not legal advice).

**Round 3 on skill.** The low-fuel plane is the answer to the "wide tidy loops" risk above: a loop that is safe but slow now costs, because the low-fuel plane needs the short way in.

**Kit notes for the lead.** At 375 px the reveal's title slot holds about 70 px, so the title is the short "All safe". No kit change was needed in round 3.

## The one question and a stop rule

**The one question.** In a seeded 75 s round, does skill separate players? Do strong players land clearly more planes, with fewer close calls, than average ones on the same deal? **Stop if** the bots show a simple "draw a wide loop to every runway" habit scores within 10 % of the oracle on Hard, or if most touches in playtests come from paths that could not be seen or reached in time (bad luck, not bad play).
