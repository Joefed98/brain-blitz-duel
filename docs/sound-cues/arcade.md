# Sound cues: arcade games (live play)

The arcade games' live sounds are not `duelz-sound` events. Per-game observers in
`src/lib/fx/gameSounds.ts` read the sim state after each frame and play a sound on a
transition (presentation only: they never write to the sim). Each of those moments has
its own named slot in `src/lib/fx/manifest.ts` (`<gameId>.<event>`, `url: null`). Until
a slot has a file, the moment plays the shared recording in the **Plays today** column, at
the same volume and speed as before. When a slot gets a file, that file plays instead at
normal speed (Tempo's note keeps its lane pitch). See [README.md](README.md).

These names never reuse a replay moment cue (the generator checks it): replays use
`<gameId>.<moment-id>` ([replays.md](replays.md)) and fire only during replays.

The visual effects these moments don't cover (the shared layer's pops, streaks, clears and finishes, and
renderer effects such as a capsule dropping or a lava jet erupting) have named cues of their own in
[arcade-effects.md](arcade-effects.md).

Retro Arcade games (Hover, Meteor, Tempo, Breaker, Pinball, Rally, Fission) also play a coin
when the run starts. Rooms deal Pinball since 14 Oct 2026; Junction is practice only.

| Cue | Game | Trigger | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `orbit.ambience` | Orbit | Loop while the run is live | `arc_space_ambience` (loop, 0.22) | loop | loop |
| `orbit.launch` | Orbit | The rocket is released from a planet | `arc_thruster` | 20–40 | 160 ms |
| `orbit.checkpoint` | Orbit | The first checkpoint is reached | `arc_pickup` | 1 | 100 ms |
| `orbit.crash` | Orbit | A respawn (black hole, missed planet) or the run lost | `arc_crash` | 1–5 | 200 ms |
| `orbit.outOfFuel` | Orbit | The tank runs dry (orbitRev 14+: the run lost, or on 15 a respawn) | `arc_lose_life` | 0–5 | 900 ms |
| `orbit.lowFuel` | Orbit | A flight's tank falls to a quarter, then every half second while it keeps falling (orbitRev 14+; the gauge pulses red with it) | `warning_tick` | 0–40 | 600 ms |
| `orbit.respawnReady` | Orbit | An automatic respawn's hold ends (orbitRev 15) | `countdown_step` | 0–5 | 250 ms |
| `swing.crash` | Grappler | The run ends in a crash | `arc_crash` | 0–1 | 200 ms |
| `swing.grapple` | Grappler | The rope catches | `arc_grapple` | 20–60 | 450 ms |
| `swing.starTaken` | Grappler | A star is taken (swingRev 4+) | `arc_pickup` (0.9) | 5–20 | 100 ms |
| `swing.dragon` | Grappler | The dragon appears behind the player | `arc_siren` (0.6) | 0–1 | 600 ms |
| `swing.rockShake` | Grappler | A stalactite starts to shake | `arc_clank` (0.5) | 2–8 | 150 ms |
| `swing.rockLand` | Grappler | A stalactite hits the floor | `arc_wood_knock` (0.5) | 2–8 | 90 ms |
| `swing.vineCreak` | Grappler | The vine catches (swingRev 17, the jungle canopy; `swing.grapple` before; Joe's `swing.vineCreak.mp3` since 6 Nov 2026) | `arc_grapple` | 20–60 | 480 ms |
| `swing.splash` | Grappler | A miss drops the hero into the river (swingRev 17; `swing.crash` before; Joe's `swing.splash.mp3` since 6 Nov 2026) | `arc_crash` | 0–10 | 880 ms |
| `swing.pterodactyl` | Grappler | The pterodactyl swoops in over the last quarter (swingRev 17; `swing.dragon` before; Joe's `swing.pterodactyl.mp3` since 6 Nov 2026) | `arc_siren` (0.6) | 0–1 | 1200 ms |
| `swing.pteroCatch` | Grappler | The pterodactyl catches the hero (swingRev 17; `clayshoot.birdStartle.mp3` a little lower) | `arc_crash` | 0–3 | 600 ms |
| `swing.pull` | Grappler | The race through the forest (swingRev 24): the rope pulled in (its note climbs with the speed) | `arc_grapple` (0.3) | 20–70 | 300 ms |
| `swing.overTop` | Grappler | The forest race: over the top of a wheel, a note higher each turn | `arc_retro_note` (0.5) | 0–20 | 320 ms |
| `swing.goldOpen` | Grappler | The forest race: the wheel's circle turns gold, the moment to let go (with a light tick of the phone), a note higher each turn | `arc_fair_bell` (0.55) | 0–20 | 380 ms |
| `swing.fling` | Grappler | The forest race: a wheel throws him | `arc_laser_beam` (0.5) | 0–8 | 600 ms |
| `swing.kick` | Grappler | The forest race: a kick off a trunk | `arc_wood_knock` (0.7) | 0–20 | 260 ms |
| `swing.leap` | Grappler | The forest race: a leap off a branch or the ground | `arc_hover_tap` (0.45) | 0–40 | 260 ms |
| `swing.plant` | Grappler | The forest race: his feet land on a trunk | `arc_fair_thud` (0.4) | 0–20 | 200 ms |
| `swing.knock` | Grappler | The forest race: a knock on a gate's wood | `arc_wood_knock` (0.5, rate 0.75) | 0–15 | 240 ms |
| `wavefront.fire` | Wavefront | A shot is fired (one per volley; at most one per 120 ms, two at once) | `arc_blaster` (0.6, overlapping); own soft file `wavefront.greenBolt.mp3` at 0.36 (sound batch 4, slot volume 0.6; batch 3's `wavefront.fire.mp3` deleted) | about 250 in 90 s | 90 ms |
| `wavefront.pierce` | Wavefront | A piercing power-up is taken | `arc_retro_pickup` | 0–3 | 100 ms |
| `wavefront.bigExplode` | Wavefront | A ship or the armoured ship is destroyed | `arc_big_explode` (0.8) | 5–20 | 810 ms |
| `wavefront.shapePop` | Wavefront | Any other shape is destroyed | `arc_shape_pop` (0.7) | 20–60 | 150 ms |
| `wavefront.lifeLost` | Wavefront | A life is lost | `arc_lose_life` | 0–3 | 220 ms |
| `wavefront.bossHit` | Wavefront | The boss is hit and survives (wavRev 2) | `arc_retro_hit` (0.7, overlapping) | 0–30 | 120 ms |
| `wavefront.formation` | Wavefront | The next formation (or the boss) arrives | `stage_complete` (0.8) · own file `wavefront.waveIn.mp3` (sound batch 4, volume 0.8) | 3–5 | 830 ms |
| `wavefront.dive` | Wavefront | A ship peels off to dive | `arc_retro_blip` (0.5, overlapping) | 5–20 | 50 ms |
| `cross.lifeLost` | Spacewalk | The astronaut is hit (Joe's `cross.lifeLost.mp3` since 6 Nov 2026) | `arc_lose_life` | 0–3 | 350 ms |
| `cross.crossed` | Spacewalk | A crossing is completed: the astronaut docks (Joe's `cross.crossed.mp3` since 6 Nov 2026) | `stage_complete` | 5–15 | 610 ms |
| `cross.hop` | Spacewalk | The astronaut hops a lane or moves sideways (at most one per 90 ms) | `arc_honk` (0.6); own file `cross.hop.mp3` (Joe's jet hop since 6 Nov 2026; the old footstep is Rainbow Bridge's `inkbridge.cloudBounce.mp3`) | 50–150 | 490 ms |
| `cross.streakUp` | Spacewalk | The streak bonus rises (crossRev 9+; Joe's recording since 6 Nov 2026, was `arc_fair_sting` at 0.7) | `arc_fair_sting` (0.7) | 0–5 | 610 ms |
| `cross.closeCall` | Spacewalk | A close call (crossRev 9+; Joe's recording since 6 Nov 2026, was `arc_retro_pickup` at 0.6) | `arc_retro_pickup` (0.6) | 0–12 | 220 ms |
| `flip.crash` | Roofbound | The run ends in a crash | `arc_crash` | 0–1 | 200 ms |
| `flip.flip` | Roofbound | Gravity flips | `arc_gravity_flip` (0.7) | 20–60 | 330 ms |
| `flip.flipUp` | Roofbound | Gravity flips and the runner rises to the roof (flipRev 11–13; the Action overhaul, Joe's file to come) | `arc_gravity_flip` (0.7) | 10–30 | 300 ms |
| `flip.flipDown` | Roofbound | Gravity flips and the runner drops to the floor (flipRev 11–13; Joe's file to come) | `arc_gravity_flip` (0.7) | 10–30 | 300 ms |
| `flip.leap` | Roofbound | The sprint: he leaps to the surface touched | `arc_gravity_flip` (0.55) | 25–55 | 330 ms |
| `flip.dash` | Roofbound | The sprint: a full charge turns a leap at cracked rock into a dash | `arc_laser_beam` (0.6) | 0–8 | 420 ms |
| `flip.smash` | Roofbound | The sprint: the rock breaks | `arc_crash` | 0–8 | 600 ms |
| `flip.stumble` | Roofbound | The sprint: he hits something and goes down | `arc_crash` | 0–10 | 420 ms |
| `ricochet.leap` | Moon Climb | The ninja leaps off a wall, a ledge or a sky lantern (ricoRev 2–3) | `arc_gravity_flip` (0.5) | 80–140 | 330 ms |
| `ricochet.doubleJump` | Moon Climb | The double jump in the air (ricoRev 2–3) | `arc_gravity_flip` (0.6, ×1.25) | 10–60 | 330 ms |
| `ricochet.hit` | Moon Climb | A katana or shuriken knocks the ninja down (ricoRev 2–3) | `arc_crash` | 0–20 | 200 ms |
| `ricochet.scroll` | Moon Climb | A scroll taken (ricoRev 2–3) | `correct` (0.9) | 0–4 | 120 ms |
| `ricochet.land` | Moon Climb | The ninja lands on stone (ricoRev 2–3; at most one per 80 ms) | `arc_retro_hit` (0.3) | 80–140 | 120 ms |
| `ricochet.slip` | Moon Climb | The ninja lands on moss or ice (ricoRev 2–3) | `arc_retro_blip` (0.35, ×0.8) | 5–30 | 300 ms |
| `ricochet.lanternGrab` | Moon Climb | A sky lantern grabbed in a leap (ricoRev 3) | `arc_pickup` (0.8) | 0–6 | 120 ms |
| `ricochet.ledge` | Moon Climb | The ninja lands on a mid-ledge (ricoRev 3) | `arc_retro_hit` (0.4) | 0–40 | 120 ms |
| `ricochet.flow` | Moon Climb | Each Flow step (every 7 clean leaps in a row, ricoRev 3) | `combo` (0.75) | 0–16 | 120 ms |
| `hover.start` | Hover | The run starts | `arc_retro_coin` | 1 | 120 ms |
| `hover.crash` | Hover | The craft crashes | `arc_retro_explode` | 0–1 | 260 ms |
| `hover.gate` | Hover | A barrier is passed; since the Retro overhaul (15 Nov 2026) a semitone higher for each gate in a row passed without a scrape or a shield breaking, at most an octave | `arc_retro_note` | 20–60 | 90 ms |
| `hover.star` | Hover | A gold star is collected (hoverRev 2+) | `arc_retro_coin` (0.8) | 3–10 | 120 ms |
| `hover.thrust` | Hover | Each tap: the thrust puff under the saucer (the Retro overhaul) | `arc_retro_blip` (0.18) | every tap | 60 ms |
| `hover.scrape` | Hover | The saucer's edge passes within 3 px of a gap's edge: sparks off the barrier (the Retro overhaul; `hoverScrape` in retroMoments.ts) | `arc_retro_blip` (0.45) | 0–20 | 150 ms |
| `hover.deadCentre` | Hover | A tight gate threaded dead centre: its rims flash gold (hoverRev 9+, the Retro overhaul) | `arc_retro_coin` (0.6) | 0–10 | 250 ms |
| `hover.shieldShatter` | Hover | A shield shatters in place of a crash: glass shards round the saucer (hoverRev 9+, the Retro overhaul; was `hover.crash`) | `arc_retro_hit` (0.9) | 0–3 | 450 ms |
| `hover.skip` | Hover | The ship is thrown off a lit face like a stone off water, two semitones higher for each skip of the chain; quiet when it only brushes (hoverRev 17) | `arc_bounce` | 10–45 | 250 ms |
| `hover.powerSkip` | Hover | A skip after a dive driven upside down (hoverRev 17) | `arc_bounce` | 0–4 | 460 ms |
| `hover.roll` | Hover | A whole roll comes level (hoverRev 17) | `arc_retro_pickup` (0.9) | 0–25 | 430 ms |
| `breaker.goldTang` | Breaker | Each hit on a gold brick that doesn't break it: a metallic tang, the brick's crack deepening (the Retro overhaul) | `arc_retro_coin` (0.6, ×1.6) | 0–12 | 200 ms |
| `breaker.capsuleIcon` | Breaker | A caught power-up: its icon rises over the paddle (the Retro overhaul) | `arc_retro_blip` (0.45, ×1.5) | 0–8 | 120 ms |
| `rally.fwip` | Rally | A swiped return starts a curl: a white swirl leaves the ball (the Retro overhaul) | `arc_retro_blip` (0.4, ×1.8) | 0–20 | 150 ms |
| `rally.edgeSave` | Rally | A return on the paddle's last 4 px: sparks off that end (`rallyEdgeSave` in retroMoments.ts) | `arc_retro_hit` (0.45, ×1.7) | 0–15 | 100 ms |
| `snake.start` | Meteor | The run starts | `arc_retro_coin` | 1 | 120 ms |
| `snake.dead` | Meteor | The snake dies | `arc_retro_explode` | 0–1 | 260 ms |
| `snake.eat` | Meteor | A star is eaten | `arc_retro_blip` | 10–40 | 50 ms |
| `snake.goldHere` | Meteor | A gold star appears for a moment (snakeRev 19, the rush) | `arc_retro_note` (0.7, faster ×1.7; its own file since, scripts/sound-review-nov-2026/make.py) | 5–8 | 240 ms |
| `snake.saved` | Meteor | A crash forgiven (snakeRev 15, the comet holds still) | `arc_retro_explode` (softer, faster; Joe's file to come) | 0–2 | 400 ms |
| `snake.rockLand` | Meteor | A rock lands clear of the head (snakeRev 2+) | `arc_retro_hit` (0.7) | 5–20 | 120 ms |
| `snake.rockWarn` | Meteor | A rock's shadow appears | `arc_retro_note` (0.5, slowed ×0.7) | 5–20 | 90 ms |
| `snake.showerAlarm` | Meteor | A meteor shower's three shadows appear (snakeRev 3+) | `arc_retro_note` (0.7, slowed ×0.5) | 1–3 | 180 ms |
| `beat.start` | Tempo | The run starts | `arc_retro_coin` | 1 | 120 ms |
| `beat.miss` | Tempo | A note is missed (left out when it breaks a combo of 10+ and `beat.comboLost` has a file) | `arc_retro_hit` · own file `beat.miss.mp3` (sound batch 4, volume 0.6) | 5–20 | 150 ms |
| `beat.note` | Tempo | A note is hit or a hold starts (pitched by lane; an own file keeps the lane pitch) | `arc_retro_note` (0.8, lane pitch) · own file `beat.note8bit.mp3` (an 8-bit pulse note on C5, each lane a step up the major pentatonic C D E G A; 28 Oct 2026, was `beat.noteHit.mp3`; volume 0.8); the hit's only sound since 1 Nov 2026 (no generic `combo` on top) | 80–150 | 140 ms |
| `breaker.start` | Breaker | The run starts | `arc_retro_coin` | 1 | 120 ms |
| `breaker.ballLost` | Breaker | A ball is lost | `arc_retro_explode` | 0–3 | 260 ms |
| `breaker.powerUp` | Breaker | A power-up is caught | `arc_retro_pickup` | 2–6 | 100 ms |
| `breaker.fireballLit` | Breaker | Fireball is lit (brkRev 2+) | `arc_retro_coin` (0.8) | 0–3 | 120 ms |
| `breaker.brickHit` | Breaker | A brick is hit (at most one per 50 ms, three at once) | `arc_retro_hit` (0.8, overlapping) | 50–150 | 120 ms |
| `breaker.laser` | Breaker | The laser fires | `arc_laser_beam` (0.8) | 0–6 | 370 ms |
| `breaker.multiball` | Breaker | Extra balls appear (one per ball) | `arc_multiball` (0.7) | 0–6 | 64 ms |
| `breaker.paddle` | Breaker | A ball bounces off the paddle | `arc_retro_blip` (0.8, overlapping) | 30–80 | 50 ms |
| `pinball.start` | Pinball | The run starts | `arc_retro_coin` | 1 | 120 ms |
| `pinball.ballLost` | Pinball | A ball drains (the last one too: since 4 Dec 2026, stage 12 F4, no "game over" phrase follows) | `arc_retro_explode` | 1–3 | 260 ms |
| `pinball.launch` | Pinball | A ball is launched into play | `arc_bounce` (0.8) | 1–4 | 80 ms |
| `pinball.bumperHit` | Pinball | A pop bumper is hit | `arc_retro_hit` (0.8, overlapping) | 20–80 | 120 ms |
| `pinball.sling` | Pinball | A slingshot kicks | `arc_retro_blip` (0.6, ×1.3) | 10–40 | 50 ms |
| `pinball.dropTarget` | Pinball | A drop target falls | `arc_retro_coin` (0.8, overlapping) | 5–20 | 120 ms |
| `pinball.bankComplete` | Pinball | A drop-target bank or the lane set is completed | `arc_retro_pickup` | 1–5 | 100 ms |
| `pinball.laneLight` | Pinball | A top lane lights | `arc_retro_note` (0.8) | 3–15 | 90 ms |
| `pinball.spinner` | Pinball | The spinner turns | `arc_retro_blip` (0.5, ×1.6) | 5–30 | 50 ms |
| `pinball.flipper` | Pinball | A flipper is raised (each side once per press) | `arc_retro_blip` (0.7, ×0.8) | 50–150 | 50 ms |
| `rally.start` | Rally | The run starts | `arc_retro_coin` | 1 | 120 ms |
| `rally.dead` | Rally | The rally ends | `arc_retro_explode` | 0–1 | 260 ms |
| `rally.goldHit` | Rally | The gold ball is returned | `arc_retro_note` | 3–10 | 90 ms |
| `rally.hit` | Rally | The ball is returned | `arc_retro_blip` | 30–80 | 50 ms |
| `rally.lifeLost` | Rally | The blue ball is missed with a life to spare (rallyRev 13); the run goes on | `arc_retro_explode` (0.7) | 0–1 | 420 ms |
| `burst.start` | Fission | The run starts | `arc_retro_coin` | 1 | 120 ms |
| `burst.lifeLost` | Fission | A life is lost | `arc_lose_life` | 0–3 | 220 ms |
| `burst.hit` | Fission | An atom is split or destroyed (at most one per 50 ms, three at once) | `arc_retro_hit` (0.8, overlapping) | 30–100 | 120 ms |
| `burst.powerUp` | Fission | A shield or burst power-up is caught | `arc_retro_pickup` | 1–5 | 100 ms |
| `burst.freezeCaught` | Fission | A FREEZE icon is caught (burstRev 2+) | `arc_retro_coin` (0.8) | 0–3 | 120 ms |
| `burst.shot` | Fission | A shot is fired (at most one per 70 ms, two at once) | `arc_retro_blip` (0.6, overlapping) | 50–200 | 50 ms |
| `minigolf.putt` | Crazy Golf | A putt is struck | `arc_wood_knock` (0.8) | 5–30 | 80 ms |
| `minigolf.bounce` | Crazy Golf | The ball bounces off a rail, log or (golfRev 2) a windmill sail or castle wall (a boulder or planter plays `minigolf.stone`) | `arc_bounce` (0.6) | 0–40 | 60 ms |
| `minigolf.water` | Crazy Golf | The ball goes in a pond | `arc_sea_pop` (0.9) | 0–6 | 200 ms |
| `minigolf.holed` | Crazy Golf | The ball drops in the cup | `arc_marble_clink` | 0–5 | 200 ms |
| `minigolf.birdie` | Crazy Golf | A hole holed under par | `arc_fair_bell` (0.8) | 0–5 | 300 ms |
| `minigolf.chip` | Crazy Golf | golfRev 3: a chip is struck (a crisp lofted click; the putt keeps `minigolf.putt`'s tock) | `arc_wood_knock` (0.9) | 0–15 | 120 ms |
| `minigolf.land` | Crazy Golf | golfRev 3: a chip lands | `arc_bounce` (0.4) | 0–15 | 80 ms |
| `minigolf.rattle` | Crazy Golf | golfRev 3: the ball runs over the cup's lip without dropping | `arc_marble_clink` (0.6) | 0–10 | 150 ms |
| `minigolf.plip` | Crazy Golf | golfRev 3: the ball drops into water (with `minigolf.water`'s splash) | `arc_sea_pop` (0.8) | 0–6 | 200 ms |
| `minigolf.sand` | Crazy Golf | golfRev 3: a chip stops dead in a bunker | `arc_bounce` (0.3) | 0–6 | 120 ms |
| `minigolf.loop` | Crazy Golf | golfRev 3: the ball goes round a loop-the-loop | `arc_marble_roll` (0.7) | 0–6 | 300 ms |
| `minigolf.loopBack` | Crazy Golf | golfRev 3: the ball stalls in a loop and rolls back out | `arc_bounce` (0.5) | 0–6 | 120 ms |
| `bintoss.basket` | Swish | A throw goes in | `arc_fair_bucket` | 3–10 | 200 ms |
| `bintoss.allBaskets` | Swish | The last throw goes in with every throw in | `arc_fair_bell` | 0–1 | 400 ms |
| `bintoss.missBounce` | Swish | A throw misses | `arc_bounce` (0.7) | 0–7 | 80 ms |
| `bintoss.wobble` | Swish | The ball wobbles on the rim | `arc_bounce` (0.7, overlapping) | 0–5 | 80 ms |
| `bintoss.perfect` | Swish | Every throw in (once per run) | `arc_fair_sting` | 0–1 | 300 ms |
| `bullseye.thud` | Flightpath | An arrow lands | `arc_fair_thud` | 5–10 | 160 ms |
| `bullseye.bull` | Flightpath | An arrow lands in the 10 | `arc_fair_bell` | 0–10 | 400 ms |
| `bullseye.perfect` | Flightpath | Every arrow in the 10 (once per run) | `arc_fair_sting` | 0–1 | 300 ms |
| `tilt.roll` | Tilt | Loop while the marble moves | `arc_marble_roll` (loop, 0.14) | loop | loop |
| `tilt.caught` | Tilt | The marble is caught | `arc_crash` | 0–3 | 200 ms |
| `tilt.mazeDone` | Tilt | A maze is finished | `arc_marble_clink` | 2–6 | 120 ms |
| `tilt.cup` | Tilt | The marble drops into a cup | `arc_marble_clink` (0.7) | 2–10 | 120 ms |
| `tilt.starTaken` | Tilt | A star is collected | `arc_leaf_collect` (0.8) · own file `tilt.goldStar.mp3` (sound batch 4, volume 0.7) | 3–15 | 450 ms |
| `tilt.gate` | Tilt | A gate opens | `arc_latch` | 1–6 | 100 ms |
| `tilt.knock` | Tilt | The marble knocks a wall (at most one per 80 ms) | `arc_wood_knock` (0.7, overlapping) | 20–80 | 90 ms |
| `balltrack.roll` | Ball Tracker | Loop while a ball is on the track | `arc_marble_roll` (loop, 0.14) | loop | loop |
| `balltrack.marbleHome` | Ball Tracker | A ball reaches its home | `arc_marble_clink` | 10–30 | 120 ms |
| `balltrack.wrong` | Ball Tracker | A ball reaches the wrong home | `arc_wood_knock` | 0–10 | 90 ms |
| `balltrack.switch` | Ball Tracker | A switch is flipped | `arc_latch` (0.8, overlapping) | 20–60 | 100 ms |
| `junction.horn` | Junction | A car gives up waiting (at most one per 0.7 s) | `arc_horn` (0.6) | 0–10 | 400 ms |
| `junction.siren` | Junction | An ambulance appears | `arc_siren` (0.5) | 1–4 | 600 ms |
| `junction.newRoad` | Junction | A new road opens (junctionRev 2) | `arc_clank` (0.7) | 2–4 | 150 ms |
| `junction.busCleared` | Junction | A bus clears the junction | `arc_honk` (0.4) | 2–8 | 380 ms |
| `junction.crash` | Junction | Two cars crash | `arc_crash` | 0–1 | 200 ms |
| `junction.complete` | Junction | The run is completed | `stage_complete` | 0–1 | 160 ms |
| `skyline.drop` | High Rise | A block lands | `arc_clank` (0.8, overlapping) | 20–50 | 150 ms |
| `skyline.perfect` | High Rise | A perfect drop | `correct` · own file `skyline.floors.mp3` (volume 0.8; Joe's phone notes, 27 Oct 2026: the crane bell that was the every-10-floors sound; `skyline.perfectFit.mp3` retired) | 5–20 | 483 ms |
| `skyline.streakDrop` | High Rise | A streak bonus drop (skylineRev 2+) | `arc_retro_coin` (0.7) | 2–10 | 120 ms |
| `skyline.miss` | High Rise | A block misses the tower | `arc_crash` | 0–1 | 200 ms |
| `homerun.swing` | Home Run | A swing starts | `arc_hover_tap` (0.5, rate 1.4) | 10 | 120 ms |
| `homerun.crack` | Home Run | Bat meets ball (a fair ball or a home run) | `arc_wood_knock` (rate 1.15 on a square hit) | 5–10 | 200 ms |
| `homerun.homer` | Home Run | A home run | `arc_fair_sting` (0.9) | 0–10 | 480 ms |
| `homerun.sign` | Home Run | A sign beyond the fence is struck | `arc_fair_bell` (0.9) | 0–4 | 480 ms |
| `homerun.foul` | Home Run | A foul ball, or weak contact (a fair ball under 400 per mille, once the slot has its file) | `arc_bounce` (0.7) | 0–5 | 150 ms |
| `homerun.strike` | Home Run | The ball in the catcher's mitt: a swing and a miss, or a pitch taken | `arc_fair_thud` (0.6) | 0–10 | 150 ms |
| `homerun.catch` | Home Run | homerunRev 4: a fielder catches the ball as it comes down (with `homerun.groan`, the crowd); the library's glove pop, `homerun_mitt.mp3` | `arc_fair_thud` (0.8) | 0–10 | 400 ms |
| `homerun.umpOut` | Home Run | homerunRev 5: a caught ball reaches the glove (with `homerun.catch` and `homerun.groan`) | `arc_fair_thud` (0.4, rate 0.8) | 0–3 | 700 ms |
| `homerun.strikeout` | Home Run | homerunRev 5: strike three, swinging or looking (with an impact haptic) | `arc_fair_thud` (0.9, rate 0.7) | 0–3 | 1100 ms |
| `homerun.walk` | Home Run | homerunRev 5: ball four, the batter takes first | `arc_hover_tap` (0.5) | 0–5 | 700 ms |
| `homerun.perfect` | Home Run | homerunRev 5: a perfect swing, a note higher for each in a row | `arc_fair_bell` (0.55, rate 1 + 0.06 a swing, at most 1.6) | 0–25 | 400 ms |
| `homerun.slide` | Home Run | homerunRev 5: the runners reach their bases after a hit (a slide into the bag) | `arc_bounce` (0.4, rate 0.7) | 0–25 | 600 ms |
| `homerun.runScores` | Home Run | homerunRev 5: a run scores (with a tick haptic) | `arc_fair_bell` (0.7) | 0–30 | 800 ms |
| `freekick.goldTick` | Top Bins | freekickRev 5: the power bar's needle crosses the gold zone's edge | `arc_hover_tap` (0.45, rate 1.6) | 0–40 | 120 ms |
| `freekick.kick` | Top Bins | The ball is struck | `arc_fair_thud` | 10 | 150 ms |
| `freekick.post` | Top Bins | The ball hits a post or the bar | `arc_clank` | 0–5 | 200 ms |
| `freekick.save` | Top Bins | The keeper saves | `arc_wood_knock` | 0–10 | 200 ms |
| `freekick.goal` | Top Bins | A goal (its file is the net; with it, `freekick.net` is not played) | `arc_fair_sting` | 0–10 | 480 ms |
| `freekick.target` | Top Bins | A target hit | `arc_fair_bell` | 0–4 | 480 ms |
| `freekick.net` | Top Bins | The ball hits the net | `arc_bounce` | 0–10 | 200 ms |
| `bastion.cannon` | Iron Wall | The cannon fires a shell | `arc_blaster` (0.85, rate 0.8) | 20–60 | 420 ms |
| `bastion.dry` | Iron Wall | Fire with no shell ready (reloading or cooling): a dry click | `tick` (0.5) | 0–10 | 120 ms |
| `bastion.reload` | Iron Wall | A reload starts (the magazine empty, or a swipe down) | `arc_latch` (0.7) | 7–15 | 500 ms |
| `bastion.fastReload` | Iron Wall | A tap in the green: a fast reload | `arc_retro_coin` (0.8) | 0–15 | 350 ms |
| `bastion.jam` | Iron Wall | A tap outside the green: the gun jams | `arc_clank` (0.9) | 0–10 | 450 ms |
| `bastion.loaded` | Iron Wall | The reload finishes (five shells) | `arc_latch` (0.5, rate 1.3) | 7–15 | 200 ms |
| `bastion.hit` | Iron Wall | A shell hits a tank's hull or turret | `arc_retro_hit` (0.8) | 10–40 | 250 ms |
| `bastion.weak` | Iron Wall | A shell hits a tank's weak spot | `arc_pickup` (0.8) | 0–36 | 300 ms |
| `bastion.kill` | Iron Wall | A tank is destroyed | `arc_big_explode` (0.9) | 0–29 | 900 ms |
| `bastion.miss` | Iron Wall | A shell lands on open ground | `arc_fair_thud` (0.5) | 0–40 | 300 ms |
| `bastion.baseHit` | Iron Wall | A tank reaches the wall and hits the base (with the base-hit haptic) | `arc_crash` | 0–3 | 800 ms |
| `bastion.wave` | Iron Wall | A wave rolls in | `arc_horn` (0.6) | 5 | 900 ms |
| `bastion.droneDown` | Iron Wall | bastionRev 3: a drone is shot down | `arc_retro_explode` (0.85) | 0–3 | 700 ms |
| `divide.turn` | The Divide | The spark turns (a swipe taken on a centre) | `arc_retro_blip` (0.25, rate 1.3) | 20–120 | 120 ms |
| `divide.leave` | The Divide | The spark steps off its land: the wire starts | `arc_retro_blip` (0.4, rate 0.8) | 5–30 | 250 ms |
| `divide.claim` | The Divide | A loop closes: the molten claim front sweeps the land | `arc_retro_pickup` (0.85) | 5–30 | 900 ms |
| `divide.chain` | The Divide | A back-to-back loop raises the chain (×2, ×3 higher) | `arc_retro_note` (0.7, rate 1.12 / 1.3) | 0–6 | 500 ms |
| `divide.beacon` | The Divide | A gold beacon is enclosed | `arc_retro_coin` (0.8) | 0–3 | 400 ms |
| `divide.close` | The Divide | A spark comes close to the wire (a near miss) | `arc_pickup` (0.6, rate 1.2) | 0–20 | 300 ms |
| `divide.cut` | The Divide | A spark cuts the wire: a life lost (with the impact haptic) | `arc_lose_life` (0.85) | 0–2 | 600 ms |
| `divide.target` | The Divide | The level's land target is reached | `arc_fair_bell` (0.8) | 0–1 | 900 ms |
| `divide.patrol` | The Divide | Expert: the edge patrol comes out for the last 15 s | `arc_siren` (0.5) | 0–1 | 700 ms |
| `divide.lit` | The Divide | divideRev 3: a spark touches the wire, which starts to smoulder | `arc_retro_blip` (0.8, rate 0.55) | 0–12 | 300 ms |
| `divide.burn` | The Divide | divideRev 3: the smoulder is up and the fire runs along the wire | `arc_laser_beam` (0.7, rate 0.8) | 0–10 | 500 ms |
| `divide.saved` | The Divide | divideRev 3: home ahead of the fire | `arc_retro_coin` (0.8, rate 1.25) | 0–8 | 500 ms |
| `divide.cage` | The Divide | divideRev 3: a spark shut in a small cage goes out | `arc_latch` (0.9) | 0–9 | 500 ms |
| `divide.charged` | The Divide | divideRev 3: the cage leaves you charged for lightning | `arc_retro_note` (0.8, rate 1.3) | 0–6 | 600 ms |
| `divide.bolt` | The Divide | divideRev 3: lightning crosses the board (with the impact haptic) | `arc_blaster` (0.9) | 0–6 | 700 ms |
| `divide.won` | The Divide | The run ends with the target reached (the gold finish) | `arc_retro_pickup` (0.9) | 0–1 | 1500 ms |
| `divide.lost` | The Divide | The last life is lost (the red finish, with the impact haptic) | `arc_retro_explode` (0.9) | 0–1 | 1200 ms |
| `onebolt.launch` | One Bolt | The bolt sets off | `arc_laser_beam` (0.5, rate 1.2) | 5–12 | 350 ms |
| `onebolt.zap` | One Bolt | A robot is wired (each one higher) | `arc_marble_clink` (0.7, rate 0.96 to 1.7) | 20–70 | 240 ms |
| `onebolt.crack` | One Bolt | A strike breaks a dome and wires the robot in it | `arc_crash` (0.6, rate 1.4) | 2–15 | 450 ms |
| `onebolt.wall` | One Bolt | The bolt bounces off a wall | `arc_bounce` (0.4, rate 0.8) | 5–40 | 200 ms |
| `onebolt.post` | One Bolt | Off a rubber post, or a glass dome | `arc_bounce` (0.5, rate 1.25) | 0–20 | 240 ms |
| `onebolt.steel` | One Bolt | Off a dome's steel half | `arc_clank` (0.6) | 0–10 | 300 ms |
| `onebolt.strike` | One Bolt | The thumb lets go: the strike | `arc_blaster` (0.3, rate 1.3) | 5–30 | 260 ms |
| `onebolt.fizzle` | One Bolt | The charge runs out and the bolt dies (with the impact haptic) | `arc_lose_life` (0.8) | 0–5 | 700 ms |
| `onebolt.wired` | One Bolt | Every robot is wired (with the success haptic) | `arc_fair_sting` (0.8) | 1–6 | 600 ms |
| `onebolt.blow` | One Bolt | Each robot blows, in the order it was wired (each one higher) | `arc_big_explode` (0.5, rate 0.94 to 1.5) | 20–54 | 380 ms |
| `onebolt.hall` | One Bolt | The next hall opens | `arc_fair_bell` (0.4) | 0–5 | 500 ms |
| `onebolt.won` | One Bolt | The last hall is gone (the win finish) | `arc_retro_pickup` (0.9) | 0–1 | 1500 ms |
| `onebolt.lost` | One Bolt | The last bolt dies or the buzzer goes (with the impact haptic) | `arc_lose_life` (0.9) | 0–1 | 1200 ms |
| `hitme.deal` | Hit Me | A card lands in a tray | `arc_wood_knock` (0.45, rate 1.3) | 50–110 | 180 ms |
| `hitme.jam` | Hit Me | Over 21: the gun jams (with the error haptic) | `arc_clank` (0.8, rate 0.8) | 0–6 | 600 ms |
| `hitme.fire` | Hit Me | A gun fired early (more hits, higher) | `arc_laser_beam` (0.6, rate 1 to 1.2) | 0–25 | 420 ms |
| `hitme.twentyOne` | Hit Me | 21: the lane is cleared | `arc_gem_bomb` (0.8) | 5–25 | 700 ms |
| `hitme.allGuns` | Hit Me | 21 with two cards: all four guns (with the success haptic) | `arc_multiball` (0.9) | 0–5 | 1100 ms |
| `hitme.kill` | Hit Me | A ship is shot down (a bigger ship, lower) | `arc_retro_explode` (0.55, rate 0.84 to 1.08) | 15–38 | 420 ms |
| `hitme.dent` | Hit Me | A ship takes a hit and stays up | `arc_retro_hit` (0.5) | 0–20 | 240 ms |
| `hitme.shield` | Hit Me | A two-card 21 takes a shield off | `arc_shape_pop` (0.7) | 0–4 | 450 ms |
| `hitme.block` | Hit Me | A shot stops on a shield | `arc_clank` (0.5, rate 1.3) | 0–6 | 260 ms |
| `hitme.land` | Hit Me | A ship lands: a life lost (with the impact haptic) | `arc_lose_life` (0.9) | 0–2 | 700 ms |
| `hitme.pack` | Hit Me | The next pack of 52 is opened | `arc_marble_roll` (0.4) | 0–2 | 500 ms |
| `hitme.won` | Hit Me | Every ship is dealt with (the win finish) | `arc_retro_pickup` (0.9) | 0–1 | 1500 ms |
| `hitme.lost` | Hit Me | The last life goes (with the impact haptic) | `arc_big_explode` (0.9) | 0–1 | 1200 ms |
| `allrounder.gun` | All-Rounder | The sprint's gun | `arc_blaster` (0.9, rate 0.7) | 1 | 400 ms |
| `allrounder.falseStart` | All-Rounder | Off before the gun (with the error haptic) | `arc_horn` (0.6) | 0–1 | 500 ms |
| `allrounder.step` | All-Rounder | A tap on a stride; a better one, a little higher | `arc_wood_knock` (0.35, rate 0.8 to 1.2) | 30–45 | 90 ms |
| `allrounder.trip` | All-Rounder | Two taps to a stride: he trips (with the error haptic) | `arc_fair_thud` (0.7) | 0–5 | 350 ms |
| `allrounder.line` | All-Rounder | Through the tape | `arc_fair_bell` (0.7) | 1 | 600 ms |
| `allrounder.push` | All-Rounder | Long jump: down on the gold | `arc_wood_knock` (0.5, rate 1.1) | 0–8 | 200 ms |
| `allrounder.leap` | All-Rounder | Long jump: off the board; nearer the line, higher | `arc_hover_tap` (0.7, rate 0.8 to 1.2) | 0–2 | 350 ms |
| `allrounder.through` | All-Rounder | Long jump: no take-off, he runs through the sand | `arc_orchard_miss` (0.6) | 0–2 | 400 ms |
| `allrounder.land` | All-Rounder | Long jump: down in the sand (with the impact haptic) | `arc_fair_thud` (0.8, rate 0.9) | 0–2 | 450 ms |
| `allrounder.foul` | All-Rounder | Long jump: past the red line (with the error haptic) | `arc_horn` (0.6, rate 0.8) | 0–2 | 700 ms |
| `allrounder.plant` | All-Rounder | High jump: the foot planted; pole vault: the pole in the box | `arc_clank` (0.6, rate 0.8) | 2–6 | 300 ms |
| `allrounder.clear` | All-Rounder | A bar cleared (with the success haptic) | `arc_fair_sting` (0.9) | 0–6 | 900 ms |
| `allrounder.down` | All-Rounder | The bar comes down | `arc_clank` (0.7, rate 1.3) | 0–6 | 500 ms |
| `allrounder.turn` | All-Rounder | Hammer: another turn done, each one higher | `arc_thruster` (0.4, rate 0.9 to 1.8) | 4–16 | 350 ms |
| `allrounder.away` | All-Rounder | Hammer: let go, out of the cage (with the impact haptic) | `arc_laser_beam` (0.6, rate 0.7 to 1.1) | 0–2 | 600 ms |
| `allrounder.net` | All-Rounder | Hammer: into the net | `arc_crash` (0.6, rate 0.8) | 0–2 | 600 ms |
| `allrounder.dizzy` | All-Rounder | Hammer: one turn too many, he sits down | `arc_honk` (0.7) | 0–2 | 900 ms |
| `allrounder.peg` | All-Rounder | Pole vault: the bar moved 5 cm | `arc_latch` (0.5, rate 1.2) | 0–60 | 90 ms |
| `allrounder.spring` | All-Rounder | Pole vault: let go as the pole springs; nearer the moment, higher | `arc_bounce` (0.8, rate 0.8 to 1.2) | 0–3 | 400 ms |
| `allrounder.points` | All-Rounder | An event's points go up, more of them higher | `arc_retro_coin` (0.6, rate 0.9 to 1.3) | 5 | 500 ms |
| `allrounder.next` | All-Rounder | The next event is called | `arc_fair_bell` (0.5, rate 1.2) | 4 | 700 ms |
| `allrounder.clap` | All-Rounder | The stand claps through each run-up and spin, quicker and louder with each event | `arc_fair_bucket` (0.18 to 0.5, rate 1.3) | 40–90 | 300 ms |
| `allrounder.won` | All-Rounder | The meeting ends on 120 or more (with the celebrate haptic) | `arc_retro_pickup` (0.9) | 0–1 | 1995 ms |
| `allrounder.lost` | All-Rounder | The meeting ends under 120 | `arc_lose_life` (0.6) | 0–1 | 1995 ms |
| `reactor.alarm` | The Reactor | An alarm sounds (its sequence and timer appear) | `arc_siren` (0.5) | 0–9 | 600 ms |
| `reactor.step` | The Reactor | A step of the alarm sequence tapped in order | `arc_retro_pickup` (0.6) | 0–54 | 120 ms |
| `reactor.slip` | The Reactor | A wrong step: the sequence restarts | `arc_clank` (0.6) | 0–20 | 200 ms |
| `reactor.cleared` | The Reactor | An alarm cleared (every step in order, inside its time) | `arc_fair_bell` (0.6) | 0–9 | 380 ms |
| `reactor.missed` | The Reactor | An alarm's time runs out | `arc_lose_life` (0.7) | 0–9 | 350 ms |
| `reactor.trip` | The Reactor | Expert: the backup generator trips; reactorRev 3: power over the top cuts the output | `arc_clank` (0.7) | 0–2 | 300 ms |
| `reactor.restart` | The Reactor | Expert: Start let go inside the window, the backup restarts | `arc_fair_bell` (0.5) | 0–4 | 380 ms |
| `reactor.meltdown` | The Reactor | Heat hits the top of its gauge: the run ends | `arc_crash` | 0–1 | 600 ms |
| `reactor.held` | The Reactor | The buzzer with the reactor held (no meltdown) | `stage_complete` | 0–1 | 607 ms |
| `racing.light` | Apex | A red start light comes on (racingRev 2; five a race) | `countdown_step` (0.55) | 5 | 155 ms |
| `racing.go` | Apex | The race starts (racingRev 2: lights out; racingRev 1: the first throttle) | `arc_horn` | 1 | 300 ms |
| `racing.lap` | Apex | A lap is completed | `arc_fair_bell` | 1–2 | 480 ms |
| `racing.sector` | Apex | A clean sector | `arc_retro_coin` | 0–8 | 200 ms |
| `racing.wall` | Apex | The car hits the tyre wall | `arc_crash` | 0–10 | 200 ms |
| `racing.grass` | Apex | The car runs onto the grass or gravel | `arc_bounce` | 0–20 | 150 ms |
| `racing.finish` | Apex | The finish line after lap 2 | `arc_fair_sting` | 0–1 | 480 ms |
| `minigolf.stone` | Crazy Golf | The ball bounces off a boulder or a planter | `arc_bounce` (0.6) | 0–20 | 300 ms |
| `freekick.wall` | Top Bins | The wall blocks the kick | `arc_wood_knock` (0.65, rate 0.85) | 0–10 | 300 ms |
| `pool.click` | Cue Ball | Ball meets ball | `tick` (0.5, overlapping) | 10–60 | 200 ms |
| `pool.jawRattle` | Cue Ball | A ball bounces off a pocket's jaw (the ball shivers) | `arc_bounce` (0.55) | 0–8 | 600 ms |
| `minesweeper.reveal` | Minefield | A tap opens a square (or a few) | `tick` (0.6) | 20–80 | 80 ms |
| `minesweeper.cascade` | Minefield | A tap opens six or more squares (an area opens) | `tick` (0.6) | 2–10 | 604 ms |
| `minesweeper.flag` | Minefield | A flag is placed | `tick` (0.35) | 5–25 | 300 ms |
| `mahjong.blocked` | Mahjong Solitaire | A tap on a covered or hemmed-in tile | `tick` (0.4) | 0–10 | 300 ms |
| `freecell.place` | Free Cell | A move made (a tap or a drag) | `place` (0.8) | 40–120 | 300 ms |
| `freecell.home` | Free Cell | A card goes home (one auto move, or the player's) | `correct` (0.55, a step up its suit's major scale per rank, the Cards & Board overhaul) | 10–52 | 406 ms |
| `freecell.cascade` | Free Cell | Two or more cards go home on their own at once | `correct` (0.55, rising) | 2–10 | 948 ms |
| `freecell.invalid` | Free Cell | A tap that moves nothing | `wrong` (0.5) | 0–10 | 434 ms |
| `freecell.win` | Free Cell | Every card home | `complete` | 0–1 | 1362 ms |
| `tripeaks.run` | Summit | A card played to the discard; with its own file a semitone higher for each card of the run (an octave at most) | `place` (0.8; `combo` from the third card of a run, rising) | 20–40 | 329 ms |
| `tripeaks.deal` | Summit | The stock's next card turned | `move` (0.8) | 5–24 | 220 ms |
| `tripeaks.peak` | Summit | A peak cleared | `correct` (0.7) | 0–3 | 998 ms |
| `tripeaks.invalid` | Summit | A tap on a card that can't be played | `wrong` (0.5) | 0–10 | 434 ms |
| `tripeaks.clear` | Summit | Every peak card cleared | `complete` | 0–1 | 1666 ms |
| `pokersquares.place` | Full House | A card placed that makes no new hand | `place` (0.8; `combo` when the total rises) | 10–25 | 300 ms |
| `pokersquares.hand` | Full House | A card placed makes a pair, two pair or three of a kind on a line | `correct` (0.8) | 5–15 | 484 ms |
| `pokersquares.bigHand` | Full House | A card placed makes a straight or better on a line | `correct` (0.8) | 0–5 | 1122 ms |
| `pokersquares.invalid` | Full House | A tap on a filled square | `wrong` (0.5) | 0–5 | 434 ms |
| `fivehands.place` | Five Hands | A card placed that makes no new hand on its row | `place` (0.8; `combo` when the total rises) | 10–20 | 300 ms |
| `fivehands.hand` | Five Hands | A card placed makes a pair, two pair or three of a kind on its row | `correct` (0.8) | 3–10 | 484 ms |
| `fivehands.bigHand` | Five Hands | A card placed makes a straight or better on its row | `correct` (0.8) | 0–3 | 1122 ms |
| `fivehands.invalid` | Five Hands | A tap on a full row | `wrong` (0.5) | 0–5 | 434 ms |
| `pyramid.pair` | Thirteen | Two cards adding to 13 removed (pyramid or waste) | `correct` (0.8) | 8–14 | 406 ms |
| `pyramid.king` | Thirteen | A King removed alone | `place` (0.8) | 0–4 | 329 ms |
| `pyramid.deal` | Thirteen | A stock card turned onto the waste | `move` (0.8) | 10–60 | 220 ms |
| `pyramid.invalid` | Thirteen | A tap refused (a covered card, a pair not adding to 13, an empty stock) | `wrong` (0.5) | 0–10 | 434 ms |
| `pyramid.clear` | Thirteen | All 28 pyramid cards removed | `complete` | 0–1 | 1666 ms |
| `golfsol.play` | Golf Solitaire | A column's card played to the foundation (a semitone higher each card in the run) | `place` (0.8) | 20–35 | 329 ms |
| `golfsol.deal` | Golf Solitaire | A stock card drawn onto the foundation | `move` (0.8) | 5–15 | 220 ms |
| `golfsol.run` | Golf Solitaire | A run reaches five cards without drawing | `correct` (0.7) | 0–5 | 998 ms |
| `golfsol.invalid` | Golf Solitaire | A tap refused (a card not one away, an empty stock) | `wrong` (0.5) | 0–10 | 434 ms |
| `golfsol.clear` | Golf Solitaire | All 35 cards cleared | `complete` | 0–1 | 1362 ms |
| `rummy.draw` | Rummy Rush | A card drawn from the stock or the discard pile (library: cards_deal) | `move` (0.8) | 5–15 | 220 ms |
| `rummy.discard` | Rummy Rush | A card thrown on the discard pile (library: cards_place) | `place` (0.8) | 5–15 | 300 ms |
| `rummy.meld` | Rummy Rush | A discard that lifts the cards in melds (library: tripeaks_peak) | `correct` (0.7) | 0–6 | 998 ms |
| `rummy.invalid` | Rummy Rush | A tap refused (a discard before drawing, the pile's card thrown straight back, Expert's pile) (library: cards_invalid) | `wrong` (0.5) | 0–10 | 434 ms |
| `rummy.out` | Rummy Rush | RUMMY!: all seven in melds, out (library: freecell_win) | `complete` | 0–1 | 1362 ms |
| `rummy.buzzer` | Rummy Rush | The buzzer or an empty stock, short of out (library: moment.cards.stuck) | `wrong` (0.6) | 0–1 | 996 ms |
| `muggins.place` | Muggins | A tile laid that scores nothing | `place` (0.8) | 4–12 | 359 ms |
| `muggins.score` | Muggins | A tile laid making the ends 5 or 10 | `correct` (0.8) | 1–6 | 484 ms |
| `muggins.big` | Muggins | A tile laid making the ends 15 or 20 | `correct` (0.8) | 0–3 | 1122 ms |
| `muggins.draw` | Muggins | A tile drawn from the pile | `move` (0.7) | 0–12 | 200 ms |
| `muggins.invalid` | Muggins | A play or draw refused | `wrong` (0.5) | 0–10 | 300 ms |
| `muggins.clear` | Muggins | The hand emptied | `complete` | 0–1 | 1806 ms |
| `nightshift.step` | Night Shift | A step onto the next tile (spaced 60 ms or more; library: maze.step) | `move` (0.35) | 30–120 | 38 ms |
| `nightshift.battery` | Night Shift | The floor's gold taken (library: arc_pickup) | `correct` | 0–3 | 100 ms |
| `nightshift.spotted` | Night Shift | Spotted: back to the floor's start (library: alert.newHazard) | `wrong` (0.6) | 0–40 | 648 ms |
| `nightshift.floor` | Night Shift | A floor cleared through its exit (library: banner.clear) | `correct` | 0–2 | 720 ms |
| `nightshift.clear` | Night Shift | All three floors cleared (library: banner.fullClear) | `complete` | 0–1 | 840 ms |
| `nightshift.buzzer` | Night Shift | The buzzer, short of the third exit (library: moment.stage.fail) | `wrong` (0.6) | 0–1 | 800 ms |
| `blockfall.move` | Blockzone | The falling piece moves a column or more | `arc_retro_blip` (0.3, ×0.8) | 40–200 | 50 ms |
| `blockfall.turn` | Blockzone | The falling piece turns | `arc_retro_blip` (0.45) | 20–80 | 50 ms |
| `blockfall.lock` | Blockzone | A piece lands and locks without clearing a row | `arc_retro_hit` (0.45) | 20–80 | 120 ms |
| `blockfall.clear` | Blockzone | One or two rows clear | `arc_retro_coin` (0.8) | 5–25 | 120 ms |
| `blockfall.bigClear` | Blockzone | Three or four rows clear at once (with a `success` haptic) | `arc_retro_pickup` (0.9) | 0–6 | 100 ms |
| `blockfall.speedUp` | Blockzone | The speed rises (every 15 s) | `arc_retro_note` (0.6, rate 1.25) | 3 | 90 ms |
| `blockfall.topOut` | Blockzone | The stack reaches the top and the run ends early (with an `impact` haptic) | `arc_retro_explode` (0.8) | 0–1 | 260 ms |
| `blockfall.start` | Blockzone | The run starts | `arc_retro_coin` | 1 | 120 ms |
| `alleyroll.roll` | Ringer | A ball is rolled | `arc_wood_knock` (0.8) | 9 | 90 ms |
| `alleyroll.ramp` | Ringer | The ball leaves the ramp | `arc_wood_knock` (0.6, rate 1.3) | 9 | 90 ms |
| `alleyroll.ring` | Ringer | The ball drops into a 10–50 cup | `arc_fair_bucket` (0.8) | 0–9 | 200 ms |
| `alleyroll.pocket` | Ringer | The ball drops into a 100 pocket (with a `success` haptic) | `arc_fair_sting` (0.9) | 0–9 | 300 ms |
| `alleyroll.goldCup` | Ringer | The ball drops into the moving gold cup, 150 (with a `success` haptic; rev 2) | `arc_fair_bell` (0.9) | 0–9 | 400 ms |
| `alleyroll.gutter` | Ringer | The ball misses every cup | `arc_fair_thud` (0.7) | 0–9 | 160 ms |
| `alleyroll.streak` | Ringer | A ball keeps the roll streak going (30 or more after 30 or more; 40 on rev 1) | `combo` (0.6) | 0–8 | 300 ms |
| `puckrush.shot` | Puck Rush | A shot leaves the mallet; on `puckRev` 3 every hit, louder the harder it is | `arc_wood_knock` (0.9, rate 1.2; `puckRev` 3 0.25–0.9, rate 1–1.2) | 10–25 | 300 ms |
| `puckrush.rail` | Puck Rush | The puck banks off a side rail (at most one per frame) | `arc_bounce` (0.7, rate 1.1, overlapping) | 0–25 | 200 ms |
| `puckrush.save` | Puck Rush | The keeper stops the puck (with an `impact` haptic) | `arc_clank` (0.85) | 0–15 | 300 ms |
| `puckrush.goal` | Puck Rush | A goal (with a `success` haptic) | `arc_fair_sting` (0.95) | 0–12 | 700 ms |
| `puckrush.beat` | Puck Rush | The goal beat the keeper's read (off a bank or a curl) | `combo` (0.7, overlapping) | 0–12 | 600 ms |
| `puckrush.buzzer` | Puck Rush | Time up before the target | `arc_fair_thud` (0.8) | 0–1 | 600 ms |
| `vertigo.hop` | Vertigo | The ball hops | `arc_hover_tap` (0.8, rate 1.2) | 2–8 | 200 ms |
| `vertigo.land` | Vertigo | The ball lands back on the deck from a hop (overlapping) | `arc_wood_knock` (0.6, rate 1.1) | 2–8 | 200 ms |
| `vertigo.gem` | Vertigo | A gem taken (overlapping) | `arc_pickup` (0.8, rate 1.1) | 0–51 | 300 ms |
| `vertigo.cell` | Vertigo | A boost cell filled on an edge strip | `combo` (0.7) | 0–3 | 300 ms |
| `vertigo.boost` | Vertigo | A boost fired (with a `success` haptic) | `arc_thruster` (0.85) | 0–4 | 600 ms |
| `vertigo.fall` | Vertigo | The ball goes over the edge (with an `impact` haptic) | `arc_fair_thud` (0.85) | 0–1 | 700 ms |
| `vertigo.shot` | Vertigo | A kerb shot: the ball banks off a kerb with more speed than it came with (`vertigoRev` 4, with a `success` haptic) | `arc_bounce` (0.95, rate 1.15) | 2–20 | 400 ms |
| `vertigo.square` | Vertigo | A kerb met too squarely: speed lost (`vertigoRev` 4) | `arc_wood_knock` (0.9, rate 0.7) | 0–15 | 250 ms |
| `vertigo.spin` | Vertigo | A spin given in the air (`vertigoRev` 4, overlapping) | `arc_hover_tap` (0.6, rate 1.7) | 0–25 | 200 ms |
| `vertigo.bite` | Vertigo | The ball lands on back spin and bites (`vertigoRev` 4) | `arc_clank` (0.6, rate 0.8) | 0–10 | 500 ms |
| `vertigo.hook` | Vertigo | The ball lands on side spin and hooks (`vertigoRev` 4) | `arc_bounce` (0.6, rate 1.3) | 0–10 | 350 ms |
| `vertigo.run` | Vertigo | The ball lands on forward spin and runs on (`vertigoRev` 4) | `combo` (0.8, rate 1.1) | 0–15 | 450 ms |
| `outpost.build` | Outpost | A tower built on a socket | `place` (0.8) | 3–10 | 300 ms |
| `outpost.upgrade` | Outpost | A tower upgraded down a path | `arc_fair_bell` (0.8) | 0–10 | 500 ms |
| `outpost.bolt` | Outpost | A Bolt fires (overlapping) | `arc_laser_beam` (0.35, rate 1.2) | 100–400 | 150 ms |
| `outpost.mortar` | Outpost | A Mortar fires (overlapping) | `arc_wood_knock` (0.5, rate 0.8) | 20–80 | 300 ms |
| `outpost.pop` | Outpost | An orb destroyed (overlapping) | `arc_sea_pop` (0.6) | 40–140 | 250 ms |
| `outpost.chain` | Outpost | A Bolt's Chain fired (with a `success` haptic when it hits three or more) | `arc_blaster` (0.85) | 0–12 | 600 ms |
| `outpost.freeze` | Outpost | A Frost's Freeze fired (with a `success` haptic when it holds three or more) | `arc_rainbow` (0.85) | 0–12 | 600 ms |
| `outpost.barrage` | Outpost | A Mortar's Barrage fired (with a `success` haptic when it hits three or more) | `arc_big_explode` (0.85) | 0–12 | 700 ms |
| `outpost.ready` | Outpost | A tower's cooldown ring fills | `arc_retro_note` (0.5) | 0–30 | 300 ms |
| `outpost.wave` | Outpost | A wave marches on its own | `arc_horn` (0.6) | 1–12 | 600 ms |
| `outpost.send` | Outpost | Send early calls the next wave | `arc_horn` (0.6) | 0–11 | 400 ms |
| `swerve.fire` | Swerve | A bolt fired (overlapping; four a second all round and quieter, 0.2, since swerveRev 5) | `arc_blaster` (0.5) | 0–240 | 150 ms |
| `swerve.lanceFire` | Swerve | The Lance fired | `arc_laser_beam` | 0–6 | 600 ms |
| `swerve.split` | Swerve | A rock split in two | `arc_retro_explode` (0.8) | 0–60 | 300 ms |
| `swerve.break` | Swerve | A rock cloud broken (overlapping) | `arc_shape_pop` (0.7) | 0–120 | 220 ms |
| `swerve.shards` | Swerve | A shard collected (overlapping) | `arc_pickup` (0.6) | 0–60 | 160 ms |
| `swerve.nearMiss` | Swerve | A rock passes within a hair of the ship | `arc_thruster` (0.7) | 0–40 | 200 ms |
| `swerve.shieldHit` | Swerve | The shield takes a hit | `arc_clank` | 0–3 | 300 ms |
| `swerve.hullBreached` | Swerve | The hull breached: the run ends | `arc_crash` | 0–1 | 600 ms |
| `swerve.cleanRun` | Swerve | Through the field without a scratch | `arc_fair_sting` | 0–1 | 500 ms |
| `swerve.burn` | Swerve | The race: a flip and burn catches and throws the ship round | `arc_thruster` (0.6) | 0–40 | 700 ms |
| `swerve.boost` | Swerve | The race: the boost lit | `arc_laser_beam` (0.6) | 0–12 | 900 ms |
| `swerve.roll` | Swerve | The race: a roll begins | `arc_thruster` (0.35) | 0–25 | 420 ms |
| `swerve.rollPaid` | Swerve | The race: a roll close to rock pays its speed | `arc_pickup` (0.6) | 0–20 | 380 ms |
| `swerve.flip` | Swerve | The race: a flip begins | `arc_thruster` (0.4) | 0–12 | 560 ms |
| `swerve.flipPaid` | Swerve | The race: a flip close to rock pays its speed | `arc_pickup` (0.7) | 0–10 | 420 ms |
| `swerve.pass` | Swerve | The race: rock passes close by the hull (overlapping; the near miss of the older game until its own is recorded) | `arc_thruster` (0.35) | 0–90 | 300 ms |
| `swerve.crash` | Swerve | The race: the ship hits rock and all its speed is gone | `arc_crash` | 0–12 | 900 ms |
| `swerve.back` | Swerve | The race: the hold after a hit ends and the ship flies again | `arc_thruster` (0.4) | 0–12 | 420 ms |
| `swerve.line` | Swerve | The race: through the finish ring | `arc_fair_sting` | 0–1 | 1200 ms |
| `outpost.heart` | Outpost | An orb reaches the outpost (a heart lost, with an `impact` haptic) | `arc_lose_life` (0.85) | 0–4 | 600 ms |
| `outpost.fall` | Outpost | The outpost falls (the core snaps) | `arc_crash` (0.9) | 0–1 | 1200 ms |
| `inkbridge.draw` | Rainbow Bridge | The first segment of each drawn stroke | `arc_rainbow` (0.6) | 10–30 | 910 ms |
| `inkbridge.pot` | Rainbow Bridge | The pot of gold is reached | `arc_rainbow_pot` | 3–10 | 1000 ms |
| `inkbridge.bump` | Rainbow Bridge | A level fails on a block | `arc_rainbow_bump` | 0–5 | 200 ms |
| `bubble.waves` | Coral Pop | Loop while the run is live | `arc_sea_waves` (loop, 0.18) | loop | loop |
| `bubble.load` | Coral Pop | The next bubble loads | `arc_sea_bubble` (0.7) | 30–80 | 120 ms |
| `bubble.pop` | Coral Pop | Bubbles pop (at most one per 40 ms) | `arc_sea_pop` (0.7, overlapping) | 30–100 | 80 ms |
| `bubble.bomb` | Coral Pop | A bomb bubble goes off (bubbleRev 2+) | `arc_big_explode` (0.6, overlapping) · own file `bubble.seaMine.mp3` (sound batch 4, volume 0.7) | 0–5 | 662 ms |
| `bubble.line` | Coral Pop | A line bubble fires (bubbleRev 2+) | `arc_laser_beam` (0.55, ×1.2, overlapping) · own file `bubble.torpedo.mp3` (sound batch 4, volume 0.7) | 0–5 | 600 ms |
| `bubble.jokerLand` | Coral Pop | A joker bubble lands (bubbleRev 2+) | `arc_rainbow` (0.6, overlapping) · own file `bubble.joker.mp3` (sound batch 4, volume 0.7) | 0–5 | 680 ms |
| `bubble.earned` | Coral Pop | An earned shot fills its seat in the chamber (bubbleRev 17) | `arc_pickup` (0.7, overlapping) · stand-in file `burst.powerUp.mp3` (volume 0.7) | 0–3 | 310 ms |
| `bubble.swing` | Coral Pop | A cluster swings by its last root (bubbleRev 17) | `arc_grapple` (0.6, overlapping) · stand-in file `bubble.reefRumble.mp3` (volume 0.6) | 0–3 | 588 ms |
| `snip.cut` | Scrumper | A rope is cut | `arc_rope_cut` (0.8, overlapping) | 15–40 | 230 ms |
| `snip.springBounce` | Scrumper | The apple bounces off a springy branch (snipRev 3+) | `arc_bounce` (0.7) | 0–10 | 80 ms |
| `snip.hook` | Scrumper | A picker's crook snags the apple (snipRev 5+) | `arc_bounce` (0.6, ×0.7, overlapping) | 0–5 | 110 ms |
| `snip.star` | Scrumper | A leaf star is collected | `arc_leaf_collect` · own file `snip.goldLeaf.mp3` (sound batch 4, volume 0.7) | 10–30 | 386 ms |
| `snip.basket` | Scrumper | The apple lands in the basket (level done) | `arc_orchard_basket` | 5–10 | 399 ms |
| `snip.miss` | Scrumper | The apple is lost (level done) | `arc_orchard_miss` | 0–5 | 399 ms |
| `slice.cut` | Slice | A slice (at most one per 60 ms) | `arc_knife_slice` (0.8, overlapping) | 50–150 | 300 ms |
| `slice.bomb` | Slice | A chilli is sliced | `arc_crash` | 0–3 | 200 ms |
| `slice.bombBell` | Slice | A chilli is sliced (the bell over the crash) | `arc_chilli_bell` | 0–3 | 1832 ms |
| `slice.frenzyStart` | Slice | Ketchup frenzy starts | `arc_ketchup` · own file `slice.ketchup.mp3` (sound batch 4, volume 0.8) | 0–3 | 350 ms |
| `slice.slow` | Slice | Mustard slow-motion starts | `arc_mustard` · own file `slice.mustard.mp3` (sound batch 4, volume 0.8) | 0–3 | 479 ms |
| `slice.comboUp` | Slice | A combo grows past 1 | `arc_slice_combo` (0.8) | 5–20 | 721 ms |
| `stroop.lane` | Mixed Signals | The word changes lane | `pz_clash_lane` (0.8, overlapping) | 30–80 | 100 ms |
| `stroop.right` | Mixed Signals | A word lands in the right gate | `pz_clash_right` | 15–40 | 301 ms |
| `stroop.wrong` | Mixed Signals | A word lands in a wrong gate | `pz_clash_wrong` | 0–10 | 250 ms |
| `storm.warn` | The Storm | A threat's warning starts (any kind) | `arc_retro_blip` (only until its file loads) | per event | 0.3 s |
| `storm.bolt` | The Storm | A bolt strikes | `arc_retro_hit` (only until its file loads) | per event | 0.4 s |
| `storm.lanes` | The Storm | A lane pattern strikes | `arc_retro_explode` (only until its file loads) | per event | 0.6 s |
| `storm.closingRing` | The Storm | A closing ring starts closing | `arc_retro_note` (only until its file loads) | per event | 0.6 s |
| `storm.sweep` | The Storm | A sweep starts across | `arc_retro_hit` (only until its file loads) | per event | 0.5 s |
| `storm.close` | The Storm | A close call counts | `arc_pickup` (only until its file loads) | per event | 0.3 s |
| `storm.cell` | The Storm | A gold cell is taken | `arc_retro_coin` (only until its file loads) | per event | 0.25 s |
| `storm.hit` | The Storm | A hit that doesn't end the run (haptic `impact`) | `arc_lose_life` (only until its file loads) | per event | 0.4 s |
| `storm.rise` | The Storm | The storm rises a stage (every 18 s); stormRev 3: the next storm starts and everyone returns | `arc_retro_note` (only until its file loads) | per event | 0.7 s |
| `storm.struck` | The Storm | Struck down (haptic `impact`) | `arc_retro_explode` (slot silent until recorded) | per event | 1.2 s |
| `storm.outlasted` | The Storm | The buzzer: outlasted the storm | `arc_retro_pickup` (slot silent until recorded) | per event | 1.5 s |
| `chargebank.charge` | Charge & Bank | A counted CHARGE tap (pitch rises with the charge held) | `arc_retro_blip` (only until its file loads) | per event | 0.12 s |
| `chargebank.bank` | Charge & Bank | A deposit | `arc_retro_coin` (only until its file loads) | per event | 0.4 s |
| `chargebank.clutch` | Charge & Bank | A clutch bank (haptic `success`) | `arc_retro_pickup` (only until its file loads) | per event | 0.8 s |
| `chargebank.light` | Charge & Bank | A warning light comes on (pitch rises with each) | `arc_retro_note` (only until its file loads) | per event | 0.3 s |
| `chargebank.fizzle` | Charge & Bank | A warning fizzles | `arc_retro_blip` (only until its file loads) | per event | 0.4 s |
| `chargebank.surge` | Charge & Bank | A surge hits with nothing held | `arc_retro_hit` (only until its file loads) | per event | 0.5 s |
| `chargebank.wipe` | Charge & Bank | A surge wipes held charge (haptic `impact`) | `arc_retro_explode` (only until its file loads) | per event | 0.9 s |
| `chargebank.buzzer` | Charge & Bank | The run's end | `arc_retro_pickup` (slot silent until recorded) | per event | 1.2 s |
| `circuit.turn` | Circuit Duel | A tile is turned | `arc_retro_blip` (only until its file loads) | per event | 0.15 s |
| `circuit.refused` | Circuit Duel | A turn is refused (the pulse's own tile) | `arc_retro_hit` (only until its file loads) | per event | 0.2 s |
| `circuit.fresh` | Circuit Duel | The pulse runs a fresh tile (pitch rises with the streak) | `arc_retro_coin` (only until its file loads) | per event | 0.2 s |
| `circuit.burn` | Circuit Duel | A burn-out with sparks left (haptic `impact`) | `arc_lose_life` (only until its file loads) | per event | 0.6 s |
| `circuit.launch` | Circuit Duel | A source releases the pulse | `arc_retro_note` (only until its file loads) | per event | 0.4 s |
| `circuit.gold` | Circuit Duel | The pulse runs through a gold terminal | `arc_retro_pickup` (slot silent until recorded) | per event | 0.4 s |
| `circuit.armed` | Circuit Duel | A crossing is tapped: the pulse will split there (higher than a turn) | `arc_retro_blip` (slot silent until recorded) | per event | 0.2 s |
| `circuit.split` | Circuit Duel | The pulse splits in two | `arc_laser_beam` (slot silent until recorded) | per event | 0.4 s |
| `circuit.loop` | Circuit Duel | The halves meet and the loop closes, higher for a bigger loop (haptic `success`) | `arc_fair_sting` (slot silent until recorded) | per event | 0.8 s |
| `circuit.dead` | Circuit Duel | The last spark burns out (haptic `impact`) | `arc_retro_explode` (slot silent until recorded) | per event | 1.2 s |
| `circuit.stillLive` | Circuit Duel | The buzzer with the pulse still live | `arc_retro_pickup` (slot silent until recorded) | per event | 1.5 s |
| `pastlives.cell` | Past Lives | A power cell taken, a step higher for each one of the life | `arc_pickup` (0.7) | 0–68 | 260 ms |
| `pastlives.life` | Past Lives | A life lived: the deck starts again | `combo` (0.75) | 0–11 | 700 ms |
| `pastlives.ghost` | Past Lives | The ghosts set off with it | `arc_retro_blip` (0.4, rate 0.7) | 0–11 | 400 ms |
| `pastlives.touch` | Past Lives | A ghost's touch costs a shield | `arc_lose_life` (0.85) | 0–2 | 500 ms |
| `pastlives.lastShield` | Past Lives | The touch that leaves one shield | `arc_lose_life` (0.95, rate 0.85) | 0–1 | 500 ms |
| `pastlives.lived` | Past Lives | Every life lived | `arc_retro_pickup` (0.9) | 0–1 | 900 ms |
| `pastlives.over` | Past Lives | The shields gone (with an `impact` haptic), or the clock | `arc_retro_explode` (0.85) | 0–1 | 900 ms |
| `sender.fire` | Return to Sender | A ship fires | `arc_retro_blip` (0.22, rate 0.7) | 20–60 | 300 ms |
| `sender.open` | Return to Sender | The well opens | `arc_retro_note` (0.4, rate 0.8) | 10–40 | 260 ms |
| `sender.catch` | Return to Sender | A missile is caught, a little higher for each one held | `arc_pickup` (0.5, rate 0.85 to 1.25) | 10–40 | 220 ms |
| `sender.lap` | Return to Sender | The next one to go finishes a lap, a step higher each time up to three | `arc_retro_note` (0.4, rate 1.32 to 1.76) | 10–60 | 260 ms |
| `sender.blink` | Return to Sender | A blink throws one | `arc_retro_blip` (0.5, rate 1.7) | 5–40 | 200 ms |
| `sender.lift` | Return to Sender | One leaves the well, louder and lower the more laps it swung | `arc_thruster` (0.4 to 0.76, rate 1.5 to 1.02) | 10–60 | 300 ms |
| `sender.snap` | Return to Sender | The hold runs out | `arc_lose_life` (0.6, rate 1.1) | 0–8 | 500 ms |
| `sender.burst` | Return to Sender | A missile lands between the domes, or two meet | `arc_retro_explode` (0.35, rate 1.3) | 0–20 | 600 ms |
| `sender.hit` | Return to Sender | A hit that wears a ship down | `arc_retro_hit` (0.6) | 0–12 | 400 ms |
| `sender.armour` | Return to Sender | A shot stops at a steel plate | `arc_wood_knock` (0.6, rate 1.3) | 0–10 | 300 ms |
| `sender.strip` | Return to Sender | A heavy shot takes a steel plate off | `arc_wood_knock` (0.75, rate 0.8) | 0–10 | 400 ms |
| `sender.sunk` | Return to Sender | A ship goes down to another's missile | `arc_retro_explode` (0.65, rate 1.15) | 0–20 | 700 ms |
| `sender.returnedSunk` | Return to Sender | A ship goes down by its own missile | `arc_retro_explode` (0.85) | 0–20 | 900 ms |
| `sender.yours` | Return to Sender | With it, a coin | `arc_retro_coin` (0.35) | 0–20 | 260 ms |
| `sender.chain` | Return to Sender | Each more of the same volley home, up a scale | `arc_retro_coin` (0.7, rate 1 to 1.68) | 0–20 | 300 ms |
| `sender.full` | Return to Sender | A full house | `arc_fair_sting` (1) | 0–6 | 1.2 s |
| `sender.dome` | Return to Sender | A dome cracks | `arc_retro_hit` (0.85, rate 0.8) | 0–3 | 700 ms |
| `sender.domeDown` | Return to Sender | A dome falls | `arc_retro_explode` (1, rate 0.8) | 0–3 | 1 s |
| `sender.wave` | Return to Sender | A new wave arrives | `arc_retro_note` (0.5, rate 1.2) | 1–6 | 800 ms |
| `sender.saved` | Return to Sender | The flagship down, the city saved | `arc_retro_pickup` (0.95) | 0–1 | 900 ms |
| `sender.lost` | Return to Sender | The city lost, or the clock | `arc_retro_explode` (0.9, rate 0.85) | 0–1 | 1 s |

Gemstone (`matchup`) plays `arc_gem_match` (pitched by cascade depth), `arc_gem_zap`, `arc_gem_bomb`,
`arc_gem_star` and `matchup.jackpotBlast` straight from its stage (`src/puzzles/matchup.tsx`); those files are
listed under their own ids in [core.md](core.md). Sound batch 4 replaced the match, cross and star recordings
(`gem.shatter.mp3`, `gem.crossBeam.mp3`, `gem.starBurst.mp3`) and gave the jackpot its own slot; the bomb is unchanged.

Tempo's backing (`music_beat`, sound batch 4) is a recorded 120 BPM track locked to the chart's ticks
(`syncBeatTrack` in `src/lib/sound.ts`): it starts at tick 120 on its first downbeat, is jumped back
into place past 40 ms of drift and stops when the run ends or the player locks in. The synthesised beat
(`beat.backing`) plays until the file has decoded, or if it fails.

beatRev 16's two tracks (`music_beat_pixelrush`, `music_beat_neonhighway`, 22 Dec 2026) play the same way from tick 0
(`syncSongTrack`): one file each, the band on the left channel and the lead on the right, mixed in the middle. The lead drops
when a note is missed. A better recording can replace either file if it keeps the tempo, the bars and the two layers.
