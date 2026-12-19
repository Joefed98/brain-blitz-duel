# Touchdown (Retro, new, `touchdown`)

**Goal:** fly a small craft down onto a landing pad. Thrust and turn against gravity and a drifting wind on a limited tank, and land slow and level on the pad (softer and nearer the centre mark scores more). Then the next pad, harder each time.

## Round 3: premium pass

Pictures: [contact sheet](../../../../screenshots/new-games-dec-2026/touchdown-sheet.png) (round 2 above round 3 at each size), `screenshots/new-games-dec-2026/touchdown/`. Clip, round 3 (8 s): [GIF](../../../../screenshots/new-games-dec-2026/clips/touchdown.gif), [MP4](../../../../screenshots/new-games-dec-2026/clips/touchdown.mp4): the craft drops in, a gust front rolls in from the left with a countdown chip riding on it, the craft leans in early and burns, levels out, and lands soft on the centre mark as the lamps sweep. Round 2 clip: [GIF](../../../../screenshots/new-games-dec-2026/clips/round-2/touchdown.gif).

**Look.** Still pixel art (Hover's gold craft and cyan dome, Meteor's purple night, Press Start 2P only in the world), now drawn as real pixels: a low-res buffer at 3 CSS px an art pixel, `image-rendering: pixelated`, with a faint scanline per art row. What changed:
- *Sky and depth.* An eight-band dusk sky, ordered-dithered between palette colours; a two-colour nebula; two star layers (the near one twinkles); a ringed planet shaded with a dithered terminator and lit edge, its ring passing behind and in front; two mesa ridges with a sunset rim that slide in parallax against the craft; horizon haze between them.
- *Ground and pad.* A lit lip on the ground, strata, craters and glowing crystals. The pad is a steel deck with struts, rivets and painted score bands (amber, green, gold, white centre mark), a row of lamps along its foot, and a beacon mast at each end with a blinking red light.
- *The craft.* A 15 × 13 sprite, rotated pixel by pixel (no blur at any angle), rim-lit pink from the sunset side, with running lights and a glowing dome. The flame flickers in five colours and lights the pad when the craft is low; under 30 art pixels it kicks dust off the ground.
- *Finishes.* Win: the lamps sweep from the centre, floodlight beams rise off the pad, sparks fly, dust rings out, "+38 SOFT & CENTRAL". Loss: a dithered fireball with a white core, a shock ring, debris with trails, a smoke column, the hull on its side, a scorch, a one-pixel screen shake and a red vignette. The other loss (empty tank) is drawn on the Hard picture: the flame is out, a last sputter of smoke, the tank gauge and THRUST key turn red ("EMPTY", "TANK DRY") and the ghost shows it falling short of the ledge.

**Mechanic: visible wind (keep).** Wind is now something you read, not a surprise: dust streaks drift with the wind (short and dim in light air, long and bright in strong), each beacon mast flies a red-and-white streamer whose length and angle show the wind *where it stands*, and a **gust front** is drawn as a ragged wall of bright dust moving across the field, with a chip on it counting down to the craft ("GUST 0.8 s"). Drawn on Play 1 (the front 0.8 s away, the craft already leaning in) and in the clip. Verdict: **keep**. It turns the gust from luck into anticipation (lean and burn a beat early, then straighten as it passes), which is a clear skill gain, and it costs nothing in the sim (the gust schedule was already dealt from the seed; the front is only its drawing). The countdown chip is a strong aid; if playtests show it makes gusts trivial, drop the number and keep the wall.

**Controls.** Controlled by: two thumbs, a springy **tilt slider** on the left (slide to lean; the knob's place is the lean the craft turns towards at a fixed rate; let go and it springs back to level) and a big **THRUST** pad on the right (hold to burn). I compared this with a single-thumb drag-to-aim-thrust: one thumb cannot lean without burning, and leaning without burning is exactly what you do before a gust and when levelling on short final, so the two-thumb layout is better. It replaces round 2's rotate-left and rotate-right buttons, whose commonest failure was landing tilted because of the controls, not the flying; with the spring, level is the default and the skill stays in when to burn and how far to lean. Not one-handed: the lander genuinely needs two inputs at once. Targets: slider 46% of the band wide × 66 px (about 160 px at 375) with a 56 × 52 px knob; THRUST about 180 × 66 px. Both sit in the band below the world, so the craft, the pad and the ghost line are never under a thumb; the four readouts sit at the world's top and the tank at its right edge. The start picture draws a ghost thumb and reach ring on each. A sim note: the input log becomes the slider's position (9 steps) plus the thrust bit per tick, which is a new `touchdownRev` input format.

**Does it look premium now?** Nearly. The sky, planet, lighting, flame and finishes now look like a finished pixel game and clearly beat round 2 side by side. Still missing: the craft is small on screen (45 px) and its legs need a squash on touchdown; the pad is a thin strip at the bottom of a tall field, so the drama sits low; and real premium feel here depends on the craft's handling and sound, which pictures cannot show.

## Round 2: what Joe asked, and what is drawn (short)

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

**Fairness.** Pads, ground, wind and every gust are dealt from the room seed, the same for every player; the wind is a fixed schedule, not a reaction to you. Fixed 60-tick sim in integer 1/256 px; the phone records the controls per tick (round 3: the tilt slider's step and the thrust bit) and the server replays them. An oracle flight (a search over burn timings per pad) proves every deal can reach 200: a slow, central landing on every pad inside 75 s with par fuel left.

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

Fun: yes, if the controls feel right. Landing games give a strong "nailed it" moment, and a gust on short final is real tension. The risk is the controls on glass. Round 3's springy tilt slider plus THRUST removes the worst of it (landing tilted by accident), but the turn rate behind the slider still has to be tuned: too fast is twitchy, too slow and gusts feel unfair. With the gust front visible, the gust becomes something you plan for, which is more skilful and more satisfying than reacting to it. Skill: high and readable, with a clear ceiling (soft, central, fuel-thrifty) and a 200 that needs all three. It is slower than most Retro games: a pad takes 10 to 15 s, so a 75 s round is five or six moments, not fifty.

**Found while drawing.** (1) Four readout tiles is the most the 375-wide screen takes beside the fuel gauge; any more and they need words. (2) Expert's sliding pad plus gusts may be one hazard too many; the oracle should say whether the timing window stays fair.

**The one question.** Does the two-thumb tilt slider and THRUST feel good on a phone, or does it need tilt-to-turn? **Stop if** a playtest shows players cannot land Normal reliably within a few goes with the slider (the controls, not the skill, are the problem), or it plays as Hover with a pad.
