# Touchdown (Retro, new, `touchdown`)

**Goal:** fly a small craft down onto a landing pad. Thrust and turn against gravity and a drifting wind on a limited tank, and land slow and level on the pad (softer and nearer the centre mark scores more). Then the next pad, harder each time.

Pictures: [contact sheet](../../../../screenshots/new-games-dec-2026/touchdown-sheet.png), `screenshots/new-games-dec-2026/touchdown/` (start, play 1, play 2, win, loss, reveal and the four levels, at 375×667 and 390×844).
Clip (8 s): [GIF](../../../../screenshots/new-games-dec-2026/clips/touchdown.gif) · [MP4](../../../../screenshots/new-games-dec-2026/clips/touchdown.mp4). The craft drops in, a gust from the left pushes it off line, it tilts into the gust and burns back over the pad, levels out, flares and touches down on the centre mark; the pad lights sweep and "+38 soft & central" flies up.

## What Joe asked, and what is drawn

| Ask | Drawn |
| --- | --- |
| Thrust and turn against gravity and drifting wind, fuel limited | Three thumb buttons in the control band: rotate left, rotate right and a wide THRUST. The tank is a tall segmented gauge at the world's right edge (green, amber under 40%, red under 20%). Wind shows three ways: streaks drifting across the sky, a windsock by the pad, and a wind tile. |
| Readouts kept minimal | Four big tiles at the top of the world, an icon and a number each, no words: fall speed, drift, tilt, wind. Each turns green, amber or red against this level's safe limit, so you read colour first. |
| A landing zone with a centre mark and score bands | The pad has three bands (amber edge, green, gold middle) and a white centre mark, with lamps along its foot. |
| Ghost "safe descent" cue | A dotted line from the craft to where it lands if you stop touching now, with a bracket on the ground: green when that landing is on the pad and slow enough, amber when not. |
| Win in-world: clean touchdown with landing lights | Lamps sweep out from the centre, beams rise off the pad, dust puffs from the feet, "+38 SOFT & CENTRAL" in pixel type, the field's rim lights Retro cyan; plaque "Clean touchdown, 188". |
| Loss in-world: crash or empty tank | Drawn: the crash (too fast and tilted, on the pad's edge): pixel blast, the hull on its side, bits flung out, smoke, the gauges still red. The other loss, not drawn: the tank runs dry, the flame sputters out in two flickers, the craft drops and lands hard. |
| Levels | Easy wide pad, low gravity, no wind; Normal light wind; Hard gusts and a small pad on a ledge; Expert a raised pad sliding on a rail between two spires. |
| Reveal: the flight path traced, touchdown speed, angle and offset | #745 option B, 188 / 200 at the top; info row "Pad 5 · 0.4 down · 1° · 1 px off" and "Soft & central"; the last pad's world with the path dotted in cyan, the burns in amber, START and the gust ringed. |
| Pixel-art Retro look like Hover and Meteor | Hover's gold saucer and cyan dome for the craft, Meteor's purple night with stars and scanlines, a ringed pixel planet, blocky ground with a neon lip, Press Start 2P only inside the world. Not drawn after any commercial game's look: no white vector lines, no grey moon. |
| New header, group gradient, world centred, no "…", nothing under 10 px | Yes. Play 2 shows the red 7 s countdown. shoot.mjs checks all 20 pictures, clip.mjs every second of the clip. |

## How it's played

The round is 75 s and a run of pads (4 to 6 by level). Each pad starts with the craft dropping in from the top, a full tank for that pad, and the pad somewhere below. Gravity pulls; THRUST pushes along the craft's nose; the rotate buttons turn it (a fixed rate, it stays where you leave it). To cancel a drift you tilt against it and burn, then level out before the ground. Land with the fall speed under the level's limit (1.5 on Normal) and the tilt under its limit (8°) with both feet on the pad: you score and the next pad comes. Too fast, too tilted, or off the pad is a crash; an empty tank leaves you falling. A crash or dry tank ends the run.

**Why it's skilful.** It is all feel and planning: when to start the braking burn so you arrive slow without wasting fuel, how much to lean into a gust and when to straighten up, and holding the centre while the wind pushes. Fuel ties the pads together: a sloppy pad leaves less for the hard ones.

## How it reaches 200 (arcade standard, `touchdownRev` 1)

| Part | Max | How |
| --- | --- | --- |
| Pads landed (core) | 120 | shared evenly over the level's pads |
| Softness | 30 | per pad, full at a fall speed of half the limit or less, down to 0 at the limit |
| Centre | 30 | per pad, full inside the gold band, half in the green, none on the amber edge |
| Fuel | 20 | fuel left across the run, full at the par amount |

Win picture (Normal, 5 pads): 120 + 28 soft + 27 centre + 13 fuel = 188. Loss picture: 2 pads landed, crash on the third = 64.

**Fairness.** Pads, ground, wind and every gust are dealt from the room seed, the same for every player; the wind is a fixed schedule, not a reaction to you. Fixed 60-tick sim in integer 1/256 px; the phone records the three buttons per tick and the server replays them. An oracle flight (a search over burn timings per pad) proves every deal can reach 200: a slow, central landing on every pad inside 75 s with par fuel left.

## Levels

| Level | Pads | Pad width | Gravity | Wind | Safe landing | Extra |
| --- | --- | --- | --- | --- | --- | --- |
| Easy | 4 | wide (44% of the screen) | low | none | under 2.0, tilt under 10° | none |
| Normal | 5 | medium (30%) | normal | light, the odd gust | under 1.5, under 8° | none |
| Hard | 6 | small (20%) | normal | strong, with gusts | under 1.2, under 6° | the pad sits on a ledge with a drop beside it |
| Expert | 6 | small (18%) | high | gusts | under 1.0, under 5° | the pad is raised and slides on a rail between two spires you must clear |

## How close to a game we have

**Hover** (`hover`) is a one-button side-scroller: a gold saucer, a tap shoves it up, gravity pulls it down, and the course scrolls past; you thread barrier gaps for 60 s. Touchdown shares "push up against gravity" and the Retro saucer look, and nothing else: no scrolling, it adds turning and a fuel budget, and the skill is a controlled arrival (speed, angle, place) rather than survival through gaps. The overlap is real in the first second of feel (holding thrust against gravity feels like Hover's tap); it would be worth making the craft read differently from Hover's disc (I kept the colours for family look but gave it a dome, legs and a flame). **Meteor** shares only the look. Verdict: close in look and in one verb, different game. Keep, with the craft's silhouette kept clearly different from Hover's saucer.

It is also, plainly, the classic lander idea, which many games have used. The name and look here are our own; the adviser should still check the name.

## Honest note: fun and skill

Fun: yes, if the controls feel right. Landing games give a strong "nailed it" moment, and a gust on short final is real tension. The risk is the controls on glass: three buttons (two thumbs) for rotate and thrust must respond instantly, and rotation that is too fast makes it twitchy. Skill: high and readable, with a clear ceiling (soft, central, fuel-thrifty) and a 200 that needs all three. It is slower than most Retro games: a pad takes 10 to 15 s, so a 75 s round is five or six moments, not fifty.

**Found while drawing.** (1) Four readout tiles is the most the 375-wide screen takes beside the fuel gauge; any more and they need words. (2) Expert's sliding pad plus gusts may be one hazard too many; the oracle should say whether the timing window stays fair.

**The one question.** Do three buttons feel good on a phone, or does it need tilt-to-turn? **Stop if** a playtest shows players cannot land Normal reliably within a few goes with the buttons (the controls, not the skill, are the problem), or it plays as Hover with a pad.
