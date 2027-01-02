# Sound cues: arcade effects (live play)

Every visual effect on the arcade stage (the 22 arcade games plus Letterfall, Tenfall, Bonk, Pull! and Mixed
Signals) that had no sound of its own now dispatches a named `duelz-sound` cue at the frame it starts. Each has a
manifest slot (`<gameId>.<event>`) whose `url` names its recording in `public/sounds/` (or an app-wide one), the
**Plays today** column ([README.md](README.md) says how to change one). Sound batch 2 (18 Oct 2026,
[batch2-mapping.csv](batch2-mapping.csv)) filled every slot here but the five below that a shared sound already
covers; batch 3's must-haves ([batch3-mapping.csv](batch3-mapping.csv), [arcade-gaps-oct-2026.md](arcade-gaps-oct-2026.md)
section 4) added the rows for moments that had no cue, including quiet loops (`wavefront.danger`, `swing.lava`,
`inkbridge.coinRoll`: 0.25–0.35, faded in over 500 ms and out at the end, one per game).
Batch 3's nice-to-have slots are not made yet. Still silent here, by design: `tendrop.refused`, `clayshoot.shatter`,
`clayshoot.goldShatter`, `clayshoot.goldSparkle` and `stroop.gatePulse` (a shared sound plays on the same frame).

**Play caps** (arcade-gaps-oct-2026.md section 3) are set on the slot in the manifest: `gapMs` (a play this soon after
the last is dropped) and `voices` (how many may sound at once), kept by the player (`playSlotOr`, `playCueSlot` in
`src/lib/sound.ts`) whether the slot plays its own file or the shared sound; the trigger column notes each one.

Where they fire:

- **Success effects** (the shared layer's pops, streaks, combos, clears and finishes): `MOMENT_CUES` in
  `src/lib/fx/momentCues.ts`, fired by `momentFrame()` with the shared layer's own firing rule (the counters
  the replays' moments read, `src/lib/replay/moments.ts`). Every stage calls it through `arcadeFeedback({ game })`
  and the game's sound observer; it is worked out once per frame, so call order does not matter.
- **Renderer effects** (bursts, warnings and animations drawn by a game's own renderer or stage): `effectCue()`
  in the game's observer in `src/lib/fx/gameSounds.ts`, or `liveCue()` / `soundCue()` in the stage
  (`matchup.tsx`, `wordfall.tsx`, `tenDrop.tsx`, `whack.tsx`, `clayShoot.tsx`, `inkBridge.tsx`).

Neither fires during an intro demo or a replay (replays play their own moment cues, [replays.md](replays.md)), and
neither reads or writes game state beyond observing it. Frequent ones are rate-limited (the trigger says so).

**No double sounds.** A cue that starts at the same frame as an existing sound (a wave cleared on the shot that
also plays a hit, a finish on the run's last frame that also plays the generic `complete`) lists that sound
in `replaces` (`MOMENT_CUES`). Once the new cue's slot has a file, the replaced sound is left out on that frame
for that game only; without a file nothing changes. The generic `complete` and `combo` sounds are left out the
same way in `arcadeFeedback`, and `correct` in Letterfall and Bonk's stages.

These names never reuse a replay cue (`<gameId>.<moment-id>`, kebab-case): live cues are camelCase.

## Hover

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `hover.newZone` | Every 7th barrier passed (a new zone) | The arena border flashes in the next zone colour with a STREAK banner | `banner.streak.mp3` · own file `hover.zone.mp3` (sound batch 4, volume 0.8) | 3–8 | 480 ms |
| `hover.twoGap` | Through a two-gap barrier (hoverRev 2+) | A +1 pop over the barrier, cyan glow | `pop.bonus.mp3` · own file `hover.splitGap.mp3` (sound batch 4, volume 0.7) | 2–8 | 300 ms |
| `hover.slippedThrough` | Past a moving barrier (hoverRev 2+) | A near-miss pop over the sliding barrier | `pop.bonus.mp3` · own file `hover.slipPast.mp3` (sound batch 4, volume 0.7) | 2–8 | 350 ms |
| `hover.allBarriers` | Every barrier on the course passed | FULL CLEAR banner, confetti pixels, border lights chase | `banner.fullClear.mp3` | 0–1 | 1200 ms |
| `hover.newHazard` | The first two-gap barrier and the first moving barrier scroll into view (hoverRev 2+) | The new kind of barrier enters from the right | `alert.newHazard.mp3` | 0–2 | 600 ms |

Already sounded: barrier passed (`hover.gate`), gold star (`hover.star`), crash (`hover.crash`), thrust (`arc_hover_tap`). The white pulse through a barrier just before it is passed has no cue of its own: `hover.gate` follows it within a few frames.

## Breaker

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `breaker.brickBreak` | A brick is destroyed (at most one per 40 ms) | The brick bursts into coloured pixels | `retro.brickBreak.mp3` | 40–120 | 120 ms |
| `breaker.bricksStreak` | Every 10th brick destroyed | STREAK banner with cool lights over the wall | `banner.streak.mp3` · own file `breaker.tenBricks.mp3` (sound batch 4, volume 0.8) | 5–12 | 450 ms |
| `breaker.movingTarget` | A brick out of a sliding row (brkRev 2+; at most one per 120 ms) | A +1 pop on the sliding row | `pop.bonus.mp3` · own file `breaker.slider.mp3` (sound batch 4, volume 0.7) | 0–10 | 250 ms |
| `breaker.rowClear` | A whole row cleared | ROW CLEAR! banner, cabinet bulbs chase along the border | `banner.clear.mp3` · own file `breaker.rowClear.mp3` (sound batch 4, volume 0.8) | 1–6 | 680 ms |
| `breaker.wallCleared` | The whole wall cleared | WALL CLEARED! banner, strong bulb chase, shake | `banner.fullClear.mp3` | 0–1 | 1200 ms |
| `breaker.capsuleDrop` | A power-up capsule drops from a brick | A coloured capsule starts falling from the broken brick | `retro.itemDrop.mp3` | 2–8 | 200 ms |
| `breaker.fireballOut` | Fireball runs out | The ball turns back from orange to white and the timer bar goes | `retro.powerDown.mp3` | 0–3 | 300 ms |
| `breaker.relaunch` | The ball relaunches after a pause | RELAUNCHING disappears and the ball leaves the paddle | `arc_retro_blip` (shared recording) | 1–3 | 200 ms |
| `breaker.wallBounce` | A ball turns back off a side wall or the ceiling (no brick hit, no paddle return; at most one per 120 ms, volume 0.4) | The ball changes direction at the frame | `retro.wallBounce.mp3` · own file `arcade.wallThock.mp3` (sound batch 4, volume 0.4) | 60–150 | 60 ms |
| `breaker.rowsSlide` | Rows 3 and 7 start sliding (brkRev 2+, at 30 s and 60 s) | The row begins to glide side to side | `alert.newHazard.mp3` | 0–2 | 600 ms |

Already sounded: power-up caught (`breaker.powerUp`), Fireball lit (`breaker.fireballLit`), brick cracks (`breaker.brickHit`), laser (`breaker.laser`), multiball (`breaker.multiball`), paddle (`breaker.paddle`), ball lost (`breaker.ballLost`).

## Pinball

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `pinball.spinnerRip` | 8 or more spinner turns in one frame | SPINNER! text and a bulb ripple at the spinner | `pinball.spinnerRip.mp3` | 0–5 | 500 ms |
| `pinball.bankReset` | A dropped target bank pops back up | All four drop targets reappear | `arc_latch` (shared recording) | 1–5 | 250 ms |
| `pinball.lastBall` | The last ball is launched | BALL 3/3 in the HUD | `pinball.lastBall.mp3` | 0–1 | 800 ms |
| `pinball.joulz` | J-O-U-L-Z completed (pinRev 4+; its file stands in for `pinball.bankComplete` on that frame; 1 Nov 2026) | JOULZ in gold, large and centred, and the border flashing gold three times (0.15 s on, 0.15 s off) | `sfx_streak_flourish.mp3` (the celebrations library's streak flourish) | 0–4 | 1200 ms |
| `pinball.ballLocked` | A ball locked (pinRev 4+) | The lock flares gold, "BALL n LOCKED" over it | `sfx_count_ding.mp3` (`shared.celebrate.countDing`) until Joe's file (retro-elevenlabs.md), then only the file | 0–6 | 500 ms |
| `pinball.multiballEnd` | Multiball ends: the last extra ball drains with the main ball still in play (pinRev 4+) | The lock's lights settle | silent until Joe's file (retro-elevenlabs.md) | 0–3 | 600 ms |

Already sounded: bumper glow and ripple (`pinball.bumperHit`), drop target (`pinball.dropTarget`), bank down and the multiplier lanes (`pinball.bankComplete`; J-O-U-L-Z has `pinball.joulz` on pinRev 4+), lane lit (`pinball.laneLight`), spinner turn (`pinball.spinner`), flippers and lane rotation (`pinball.flipper`), sling (`pinball.sling`), drain and lights out (`pinball.ballLost`).

## Rally

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `rally.longRally` | Every 10th return | STREAK banner, white and blue bulbs | `banner.streak.mp3` | 3–8 | 400 ms |
| `rally.targetHit` | The gold ball strikes a far-wall pad (rallyRev 2+) | Pink light and a burst on the pad, then the pad moves | `pop.perfect.mp3` · own file `rally.padPlusThree.mp3` (sound batch 4, volume 0.8) | 1–6 | 486 ms |
| `rally.bumperBounce` | A ball comes off a bumper (rallyRev 2+; at most one per 150 ms) | The bumper flashes white with a +1 pop | `arc_bounce` (shared recording) | 2–15 | 150 ms |
| `rally.goldEnter` | A gold ball enters the court | The gold ball flies in with a trail | `retro.appear.mp3` · own file `rally.goldServe.mp3` (sound batch 4, volume 0.7) | 3–10 | 350 ms |
| `rally.bumperWarn` | 2 s before a bumper appears (rallyRev 2+, again for rev 5's second) | BUMPER blinks where the post will stand | `ui.warn.mp3` | 1–2 | 500 ms |
| `rally.bumperIn` | A bumper appears (30 s; rev 5's second at 45 s) | The round post appears in the court | `retro.appear.mp3` | 1–2 | 300 ms |
| `rally.serve` | The lost blue ball serves again after its 1.5 s wait (rallyRev 13) | The waiting ball stops blinking and flies up | silent until Joe's file (retro-elevenlabs.md) | 0–1 | 160 ms |
| `rally.spinShot` | A ball still curving from a swiped return strikes a pink pad or a gold target (rallyRev 13) | The pad's or target's own burst | silent until Joe's file (retro-elevenlabs.md) | 0–8 | 360 ms |
| `rally.wallBounce` | A ball turns back off a side or the far wall (no return, bumper or pad; at most one per 120 ms, volume 0.4) | The ball changes direction at the wall | `retro.wallBounce.mp3` · own file `arcade.wallThock.mp3` (sound batch 4, volume 0.4) | 60–150 | 60 ms |

Already sounded: paddle light-up (`rally.hit`), gold ball returned (`rally.goldHit`), rally over (`rally.dead`).

## Tempo

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `beat.comboTen` | Every 10th note in the combo | COMBO ×n banner over the lanes | `banner.streak.mp3` | 3–15 | 400 ms |
| `beat.comboTier` | The combo reaches 25 (the pink glow tier; 10 and 50 have beat.comboTen) | The combo glow bands step up in size and turn pink | `banner.combo.mp3` | 0–1 | 400 ms |
| `beat.swipeHit` | A swipe note hit | A +1 pop on the swipe note's lane | `pop.bonus.mp3` · own file `beat.swipe.mp3` (sound batch 4, volume 0.7) | 3–15 | 200 ms |
| `beat.fullCombo` | Every note hit (full combo) | FULL CLEAR banner and confetti pixels | `banner.fullClear.mp3` | 0–1 | 1200 ms |
| `beat.comboLost` | A combo of 10 or more broken (its file stands in for `beat.miss` on that note) | The combo glow bands vanish | `combo.lost.mp3` | 0–6 | 500 ms |
| `beat.swipeArrive` | The first swipe notes come into the lanes (beatRev 2+, about 30 s) | Swipe arrows appear at the top of the lanes | `alert.newHazard.mp3` | 0–1 | 600 ms |
| `beat.feverRiser` | Fever starts (beatRev 9+) | The fever bar's own flash | silent until Joe's file (retro-elevenlabs.md) | 0–4 | 700 ms |
| `beat.holdCrackle` | A hold note released cleanly (at most one per 80 ms) | Sparks crackle at its button while it is held | silent until Joe's file (retro-elevenlabs.md) | 0–20 | 200 ms |
| `beat.missThud` | A note missed (beside `beat.miss`) | A grey block drops out of its lane | silent until Joe's file (retro-elevenlabs.md) | 0–40 | 120 ms |

Already sounded: lane flash, judgement word and perfect ring (`beat.note` / `beat.miss`). The combo glow's 10 and 50 tiers start with `beat.comboTen`.

Since 1 Nov 2026 (Joe: remove the "perfect" hit sound) a hit plays only its lane's note (`beat.note`): Tempo's stage passes
`combo: false` to `arcadeFeedback`, so the generic `combo` sound that played on every rise of the combo (every hit after the
first, a Perfect or a Good) is left out. The combo pop, the PERFECT word and burst, and every cue above are unchanged.

## Meteor

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `snake.starsStreak` | Every 10th star eaten | STREAK banner, the snake's palette shifts | `banner.streak.mp3` | 2–5 | 400 ms |
| `snake.showerDodged` | A meteor shower lands clear of the head (snakeRev 3+) | PERFECT pop over the shower's craters | `pop.perfect.mp3` | 0–3 | 500 ms |
| `snake.allEaten` | Every star on the course eaten | FULL CLEAR banner, confetti pixels | `banner.fullClear.mp3` | 0–1 | 1200 ms |
| `snake.rockFalling` | A rock (or a meteor shower) enters its last 0.8 s before impact (at most one per 300 ms) | The rock sprite drops in, growing, and the crosshair blinks faster | `snake.rockFalling.mp3` | 5–20 | 800 ms |
| `snake.speedUp` | A speed step on the 5th, 15th and 25th star (the 10th and 20th have the STREAK banner) | The snake steps faster | `speed.up.mp3` · own file `snake.cometRush.mp3` (sound batch 4, volume 0.7) | 0–3 | 400 ms |
| `snake.turn` | The comet turns (at most one per 60 ms) | A few sparks flare off the head | silent until Joe's file (retro-elevenlabs.md) | 20–80 | 60 ms |
| `snake.wrap` | The head comes in through an edge (snakeRev 13; at most one per 150 ms) | A cyan ring where it arrives | silent until Joe's file (retro-elevenlabs.md) | 0–20 | 250 ms |
| `snake.rockGraze` | The head passes a rock square beside it (`snakeRockGraze`; at most one per 200 ms) | Dust puffs off the rock | silent until Joe's file (retro-elevenlabs.md) | 0–20 | 180 ms |
| `snake.goldStar` | A gold star eaten (snakeRev 9+) | A gold ring where it was eaten | silent until Joe's file (retro-elevenlabs.md) | 0–8 | 300 ms |
| `snake.warp` | Through a wormhole (snakeRev 9+; at most one per 150 ms) | The wormhole's own flash | silent until Joe's file (retro-elevenlabs.md) | 0–10 | 300 ms |
| `snake.laneWhoosh` | A speed-lane ride counted (snakeRev 11+) | The lane's own glow | silent until Joe's file (retro-elevenlabs.md) | 0–10 | 400 ms |

Already sounded: star eaten (`snake.eat`), rock shadow (`snake.rockWarn`), rock lands clear, the replays' "rock dodged" pop (`snake.rockLand`), shower alarm and the "meteor shower incoming" banner (`snake.showerAlarm`), death (`snake.dead`). The falling rock's sprite and the crosshair blink are the rest of the warning `snake.rockWarn` starts.

No cue, by design: the board border's colour step and glow pulse every 4 s (16 Oct 2026, `drawBorder` in
`snake.renderer.ts`). It is ambient decoration on a clock, not a game event, so it stays silent.

## Fission

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `burst.waveCleared` | A wave of atoms cleared | WAVE n CLEARED banner, a light sweep along the edges | `banner.clear.mp3` · own file `burst.waveCleared.mp3` (sound batch 4, volume 0.8) | 2–5 | 686 ms |
| `burst.lastLifeWave` | A wave cleared on the last life | LAST-LIFE CLEAR! banner over the wave sweep | `banner.clear.mp3` · own file `burst.waveCleared.mp3` (sound batch 4, volume 0.8) | 0–2 | 686 ms |
| `burst.flawlessFinish` | The run ends with every life and 4+ waves | FULL CLEAR banner, confetti pixels | `banner.fullClear.mp3` | 0–1 | 1200 ms |
| `burst.iconDrop` | A power-up icon drops from a split atom | An icon starts falling from the split | `retro.itemDrop.mp3` | 2–8 | 200 ms |
| `burst.shieldBreak` | The shield takes a hit (no life lost) | The shield ring breaks and the ship blinks | `retro.shieldBreak.mp3` | 0–3 | 300 ms |
| `burst.thaw` | FREEZE wears off (burstRev 2+) | The ice glaze fades off every atom | `retro.powerDown.mp3` | 0–3 | 400 ms |
| `burst.newWave` | A new wave of atoms spawns | New atoms drop in from the top | `retro.appear.mp3` · own file `burst.atomsDrop.mp3` (sound batch 4, volume 0.7) | 3–6 | 450 ms |
| `burst.ceilingTouch` | An atom touches the ceiling (at most one per 120 ms, volume 0.4) | The ceiling flashes white | `retro.wallBounce.mp3` | 5–30 | 60 ms |
| `burst.atomBounce` | An atom bounces off the floor, pitched by its size, the biggest that bounced (at most one per 100 ms, volume 0.35) | The atom rebounds off the floor | `retro.atomBounce.mp3` | hundreds | 120 ms |
| `burst.lastLife` | Down to the last life | The two spare ship icons dim | `ui.warn.mp3` | 0–1 | 500 ms |
| `burst.fizzle` | A wasted beam reaches the ceiling with no hit (burstRev 11's whiffs; at most one per 120 ms) | A grey puff and sparks at the ceiling | silent until Joe's file (retro-elevenlabs.md) | 0–30 | 160 ms |
| `burst.overheadHum` | An atom skims within 6 px over the ship (`burstOverhead`; at most one per 400 ms) | A white ring shimmers over the ship | silent until Joe's file (retro-elevenlabs.md) | 0–20 | 300 ms |
| `burst.lifeIconBreak` | A life is lost (beside `burst.lifeLost`) | The ship breaks into red shards | silent until Joe's file (retro-elevenlabs.md) | 0–3 | 200 ms |

Already sounded: atom split (`burst.hit`), shield / burst power-up (`burst.powerUp`), freeze glaze (`burst.freezeCaught`), shots (`burst.shot`), life lost (`burst.lifeLost`). The ceiling's white flash is worked out in the renderer from atom positions, not from a sim event, so it has no cue.

## Wavefront

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `wavefront.saucerDown` | The saucer is shot down | PERFECT pop and a big burst where the saucer was | `pop.perfect.mp3` | 0–3 | 600 ms |
| `wavefront.waveCleared` | A wave cleared | CLEAR! banner, white warp streaks, a light sweep | `banner.clear.mp3` | 3–5 | 700 ms |
| `wavefront.diverDown` | A diver shot mid-dive (at most one per 150 ms) | A +1 pop at the diver | `pop.bonus.mp3` · own file `wavefront.diverDown.mp3` (sound batch 4, volume 0.7) | 2–15 | 350 ms |
| `wavefront.bossStreak` | Every 6th hit on the boss (wavRev 2) | STREAK banner over the boss | `banner.streak.mp3` | 0–5 | 400 ms |
| `wavefront.bossDown` | The boss destroyed (all waves on older rounds) | FULL CLEAR banner, confetti, shake | `banner.fullClear.mp3` | 0–1 | 1500 ms |
| `wavefront.saucerEnter` | The saucer flies in | The saucer enters from the side with its rotating light ring | `retro.saucerEnter.mp3` | 1–3 | 600 ms |
| `wavefront.laserDrop` | The laser pickup appears | A purple diamond starts falling | `retro.itemDrop.mp3` | 0–3 | 250 ms |
| `wavefront.armourHit` | An armour plate knocked off without a kill | The armoured ship loses one plate | `arc_retro_hit` (shared recording) | 0–6 | 150 ms |
| `wavefront.enemyFire` | An enemy or the boss fires (at most one per 150 ms, two at once, volume 0.5) | A red bolt leaves the ship | `retro.enemyFire.mp3` | 20–80 | 80 ms |
| `wavefront.march` | The formation marches a step (at most one per 100 ms, volume 0.3) | The ships shuffle one step sideways | `wavefront.march.mp3` | 150–400 | 120 ms |
| `wavefront.rowDrop` | The formation drops a row at a wall (at most one per 100 ms) | The ships step down a row | `wavefront.march.mp3` | 5–20 | 120 ms |
| `wavefront.danger` | While the formation's lowest ship is within two drops of the ship line (it ends the run on reaching it) | The formation closes on the ship | `wavefront.danger.mp3` | loop | loop |
| `wavefront.powerChirp` | A power-up caught (the Retro overhaul) | A ring opens round the fighter | silent until Joe's file (retro-elevenlabs.md) | 0–8 | 220 ms |
| `wavefront.boltZip` | An enemy bolt passes within 4 px of the fighter (`wavBoltNearMiss`; at most one per 330 ms) | A white streak beside the fighter | silent until Joe's file (retro-elevenlabs.md) | 0–20 | 140 ms |
| `wavefront.plateOff` | An armoured ship loses a plate without dying (beside `wavefront.armourHit`) | The warship flashes white | silent until Joe's file (retro-elevenlabs.md) | 0–12 | 200 ms |
| `hover.flyOff` | The run lasted the minute (stage 3 of the Retro overhaul) | The saucer lifts away with streaks; COURSE COMPLETE and the barriers counting up | silent until Joe's file (retro-elevenlabs.md) | 0–1 | 700 ms |
| `breaker.timeToPoints` | The wall cleared (stage 3) | WALL CLEARED! and SPEED +n counting up, sparks | silent until Joe's file (retro-elevenlabs.md) | 0–1 | 1200 ms |
| `wavefront.bossStages` | The final boss destroyed (stage 3) | Three bursts across the hull, then the big one; BOSS DOWN! and the waves counting up | silent until Joe's file (retro-elevenlabs.md) | 0–1 | 2000 ms |
| `pinball.counterRoll` | The run ends (stage 3) | TABLE TOTAL rolls up digit by digit like a mechanical counter | silent until Joe's file (retro-elevenlabs.md) | 0–1 | 1500 ms |
| `pinball.outlaneSave` | A ball that fell into an outlane's mouth climbs back out (pinRev 8, the sim's `outSaves`) | Gold sparks at the post, SAVED! | silent until Joe's file (retro-elevenlabs.md) | 0–1 | 400 ms |

Already sounded: shots (`wavefront.fire`), pierce pickup (`wavefront.pierce`), ship bursts (`wavefront.bigExplode` / `wavefront.shapePop`), boss hit (`wavefront.bossHit`), formation arriving (`wavefront.formation`), dive (`wavefront.dive`), life lost (`wavefront.lifeLost`).

## Orbit

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `orbit.planetCaught` | The rocket is caught by a planet (at most one per 200 ms, volume 0.5) | A glow bloom and an easing ring round the planet | `orbit.planetCatch.mp3` | 20–40 | 200 ms |
| `orbit.shootingStar` | Every 10th planet caught | A shooting star crosses the sky | `orbit.shootingStar.mp3` | 0–4 | 800 ms |
| `orbit.planetsStreak` | Best run reaches a multiple of 10 | STREAK banner with star particles | `banner.streak.mp3` | 0–4 | 400 ms |
| `orbit.allPlanets` | All 40 planets | FULL CLEAR banner, stars burst, shake | `banner.fullClear.mp3` | 0–1 | 1200 ms |
| `orbit.blackHole` | Through a black hole (orbitRev 4+) | The hole's rim turns gold and the rocket jumps ahead; CLEAR banner | `pz_gravity_pull` (shared recording) · own file `orbit.blackHole.mp3` (sound batch 4, volume 0.8) | 0–5 | 1080 ms |
| `orbit.newHazard` | The planet before the first figure-eight (21) or the first asteroid belt is reached | The new orbit shape or belt comes into view ahead | `alert.newHazard.mp3` | 0–2 | 600 ms |
| `orbit.thrust` | The rocket flies (orbitRev 14+, the Action overhaul) | The flame; the loop's rate falls with the fuel left | silent until its own file is set (loop) | loop | loop |
| `orbit.stardust` | A stardust mote is taken (orbitRev 12+) | The mote's glitter | own file once set; until then `shared.celebrate.countTick` (0.8) as before | 0–30 | 120 ms |
| `orbit.sunBloom` | The sun is reached (orbitRev 14+) | The sun's bloom (stage 2 of the Action overhaul) | silent until its own file is set | 0–1 | 2.5 s |

Already sounded: launch (`orbit.launch`), first checkpoint (`orbit.checkpoint`), respawn and crash (`orbit.crash`), ambience loop, and (orbitRev 12+) a stardust mote taken (`shared.celebrate.countTick` from `gameSounds.ts`; since Nov 2026 its glitter flash and sparkle trail streaming after the rocket, display only, play on that same tick).

## Grappler

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `swing.distanceStreak` | Every 100 m | STREAK banner with embers | `banner.streak.mp3` · own file `swing.hundredMetres.mp3` (sound batch 4, volume 0.8) | 1–5 | 562 ms |
| `swing.overLava` | Past a lava jet | A +1 pop behind the jet | `pop.bonus.mp3` | 2–8 | 250 ms |
| `swing.finishLine` | 500 m reached (dragon outrun) | FULL CLEAR banner, embers, shake | `banner.fullClear.mp3` | 0–1 | 1200 ms |
| `swing.rockFall` | A shaking stalactite drops | The stalactite falls with a pale streak above it | `cave.rockCrumble.mp3` | 2–8 | 250 ms |
| `swing.jetBubble` | A lava jet starts bubbling (at most one per 600 ms across all jets) | Bubbles rise and a glowing ring opens on the lava | `cave.lavaBubble.mp3` | 5–20 | 400 ms |
| `swing.jetErupt` | A lava jet erupts (at most one per 600 ms across all jets) | A molten column shoots up | `cave.lavaErupt.mp3` | 5–20 | 500 ms |
| `swing.dragonNear` | The dragon closes within 4 m while off the left edge (at most one per 4 s) | The DRAGON label grows to full size and its arrow turns red | `swing.dragonNear.mp3` | 0–5 | 1000 ms |
| `swing.rockCrumble` | Halfway through a stalactite's warning | Grit and chips crumble off and its shadow grows | `cave.stoneCrack.mp3` | 2–8 | 500 ms |
| `swing.lava` | While the run is live (every revision before swingRev 17) | Lava waves, embers and drips | `swing.lava.mp3` | loop | loop |
| `swing.jungle` | While the run is live (swingRev 17, the jungle canopy): an ambience bed, held off while the music is muted | The river, leaves and light shafts | `swing.jungle.mp3` (Joe's 8 s loop, 6 Nov 2026) | loop | loop |
| `swing.wings` | While the pterodactyl chases (swingRev 17) | The pterodactyl flapping behind the hero | `swing.wings.mp3` (Joe's 2 s loop) | loop | loop |
| `swing.slideVine` | While a sliding vine still slides on screen (swingRev 17) | Swinging vines gliding along their rails | `swing.slideVine.mp3` (Joe's 2 s loop) | loop | loop |
| `swing.release` | The hero lets go of a vine (swingRev 17; at most one per 90 ms) | The vine swings back empty | `swing.release.mp3` | 20–60 | 480 ms |
| `swing.land` | The hero lands on a tree platform (swingRev 17; never the restart's placing) | The hero on the platform | `swing.land.mp3` | 0–40 | 490 ms |
| `swing.streak` | Each block of the clean-swing streak paid (swingRev 17) | STREAK ×n in the HUD | `swing.streak.mp3` | 0–20 | 600 ms |
| `swing.gate` | A speed gate lit on the jungle canopy (swingRev 17, in place of `swing.assaultGate`) | SPEED GATE! pop under the hero | `swing.gate.mp3` | 0–5 | 480 ms |
| `swing.gemTaken` | A high-route gem taken (swingRev 13) | +GEM pop in cyan at the hero | `sfx_spark_chime.mp3` (shared recording, volume 0.7) | 0–12 | 600 ms |
| `swing.gateLit` | A speed gate lit by a fast swoop (swingRev 13) | SPEED GATE! pop under the hero | `sfx_joulz_zap.mp3` (shared recording, volume 0.8) | 0–8 | 380 ms |
| `swing.ledgeLanded` | Landed on a set-route ledge (swingRev 13) | LANDED! pop above the hero | `sfx_count_ding.mp3` (shared recording, volume 0.7) | 0–15 | 487 ms |
| `swing.comboPoint` | Every fifth linked swing (swingRev 13) | SWING COMBO ×n streak | `banner.combo.mp3` (volume 0.85) | 0–10 | 500 ms |
| `swing.sectionClear` | A set-route section's finish flag reached (swingRev 13) | SECTION CLEAR! banner | `done.chimeSweep.mp3` | 0–3 | 600 ms |
| `swing.parBeaten` | A section finished under its par time (swingRev 13) | "−0.8 s UNDER PAR" pop above the hero (in place of the section chime) | `done.goldPulse.mp3` (shared recording, volume 0.8) | 0–3 | 600 ms |
| `swing.assaultGate` | A speed gate lit on the assault course (swingRev 14–16; swingRev 17 plays `swing.gate`) | SPEED GATE! pop under the hero | `sfx_joulz_zap.mp3` (shared recording, volume 0.8) | 0–4 | 380 ms |
| `swing.assaultGem` | A gem taken on a harder line (swingRev 14; a miss puts it back) | +GEM pop in cyan at the hero | `sfx_spark_chime.mp3` (shared recording, volume 0.7) | 0–4 | 600 ms |
| `swing.assaultStar` | A star taken on a tighter swing (swingRev 14; a miss puts it back) | STAR! burst in gold | `sfx_spark_chime.mp3` (shared recording, volume 0.8) | 0–4 | 600 ms |
| `swing.assaultClear` | A section's landing ledge reached (swingRev 14) | CLEAR! (or "−0.4 s UNDER PAR") pop above the hero | `sfx_count_ding.mp3` (shared recording, volume 0.6) | 0–36 | 487 ms |
| `swing.assaultCourse` | The last section cleared (swingRev 14) | COURSE CLEARED! banner | `banner.fullClear.mp3` (shared recording) | 0–1 | 1200 ms |
| `swing.ropeSnap` | Action overhaul: every grab, on top of `swing.vineCreak` (swingRev 17) | The vine pulled taut at the grab point | none yet (silent until it has a file) | 20–60 | 200 ms |
| `swing.speedWhoosh` | Action overhaul: a release fast enough to light a speed gate (swingRev 17) | The hero flying off the vine | none yet (silent until it has a file) | 0–20 | 450 ms |
| `swing.courseCleared` | Action overhaul: the whole course cleared (swingRev 17) | COURSE CLEARED! banner | none yet (silent until it has a file) | 0–1 | 1600 ms |
| `swing.streakMeter` | Action overhaul stage 2: each clean grab (swingRev 17+), a pentatonic step higher up the block of eight | A segment of the arc meter under STREAK lighting gold | none yet (silent until it has a file) | 0–60 | 120 ms |
| `swing.outOfReach` | Action overhaul stage 2: a press that grabbed nothing, the nearest vine ahead just out of reach (swingRev 17+, live play only) | That vine and its ring tinted red for half a second | none yet (silent until it has a file) | 0–20 | 300 ms |
| `swing.pteroShadow` | Action overhaul stage 2: the pterodactyl starting the chase (swingRev 17+); its screech and wingbeats follow 1.2 s later | Its shadow sweeping across the canopy | none yet (silent until it has a file) | 0–1 | 1200 ms |
| `swing.stretchTally` | Action overhaul stage 2: the end banner counting the stretches cleared up, one tick a stretch, rising | "COURSE CLEARED!" (or "TIME") and "n / 51 stretches" | none yet (silent until it has a file) | 0–51 | 90 ms |

Already sounded: rope catch and anchor flash (`swing.grapple`), star (`swing.starTaken`), dragon (`swing.dragon`), stalactite shake (`swing.rockShake`), stalactite lands and the replays' "dodged" pop (`swing.rockLand`), crash (`swing.crash`).

## Spacewalk

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `cross.pastBikes` | Past the comets' plasma lane (Spacewalk) | A +1 pop at the astronaut | `cross.pastBikes.mp3` (Joe's comet, 6 Nov 2026; was the library's `orbit.shootingStar.mp3`) | 2–8 | 480 ms |
| `cross.pastRoadworks` | Through the drifting debris (Spacewalk) | A +1 pop at the astronaut | `cross.pastRoadworks.mp3` (Joe's `cross.pass` recording, 6 Nov 2026; was the library's `hover.slipPast.mp3`) | 2–8 | 460 ms |
| `cross.freighter` | A freighter lane crossed (crossRev 9+; at most one per 600 ms) | The long cargo freighter going by | `cross.freighter.mp3` (Joe's, 6 Nov 2026) | 0–15 | 1350 ms |
| `cross.newHazard` | A new layout's crossing begins (its kerb pause ends): the first cycle lane (crossing 3), roadworks (4) and the chicane (7), crossRev 2+ | Cyclists, cones or a chicane on the road ahead | `alert.newHazard.mp3` | 0–3 | 600 ms |
| `cross.land` | A hop lands with no hit (at most one per 80 ms) | A dust ring at the astronaut's feet | silent until Joe's file (retro-elevenlabs.md) | every hop | 90 ms |

Already sounded: crossing and its banner (`cross.crossed`), hops (`cross.hop`), hit and tumble (`cross.lifeLost`).

## Roofbound

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `ricochet.heightStreak` | Every 50 m climbed (ricoRev 2) | "50 m" streak banner | `banner.streak.mp3` (volume 0.8) | 1–7 | 480 ms |
| `ricochet.fullHeight` | The core's full height reached (241 m on ricoRev 2, 245 m on Moon Climb's ricoRev 3) | FULL HEIGHT! banner | `banner.fullClear.mp3` | 0–1 | 840 ms |
| `flip.surviveStreak` | Every 10 s survived | STREAK banner with confetti | `banner.streak.mp3` · own file `flip.tenSeconds.mp3` (sound batch 4, volume 0.8) | 1–6 | 480 ms |
| `flip.survivedFinish` | Survived to the end | SURVIVED! banner, confetti, shake | `banner.fullClear.mp3` | 0–1 | 1200 ms |
| `flip.starTaken` | A star taken (flipRev 2+) | +STAR pop; the star stops being drawn | `arc_pickup` (shared recording) | 3–10 | 200 ms |
| `flip.allStars` | All 10 stars taken | PERFECT banner | `pop.perfect.mp3` | 0–1 | 600 ms |
| `flip.justInTime` | Off a crumbling tile just in time | JUST IN TIME! pop | `pop.perfect.mp3` | 0–5 | 300 ms |
| `flip.crackStart` | A crumble tile is first touched | Orange cracks grow and the tile shivers | `cave.stoneCrack.mp3` | 2–10 | 250 ms |
| `flip.collapse` | A cracked tile collapses | A lava pool opens and stone chunks fall | `cave.rockCrumble.mp3` | 2–10 | 400 ms |
| `flip.trailStar` | A trail star taken in the air (flipRev 8) | The small star stops being drawn (a sparkle at the runner) | `arc_pickup` (shared recording, volume 0.75) | 0–20 | 200 ms |
| `flip.trailDone` | All five stars of a trail taken (flipRev 8) | STAR TRAIL! banner | `done.chimeSweep.mp3` | 0–4 | 600 ms |
| `flip.doubleFlip` | A flip within 8 ticks of landing with a hazard close by (flipRev 8) | DOUBLE FLIP! / TRIPLE FLIP! combo pop at the runner | `banner.combo.mp3` (volume 0.85) | 0–25 | 500 ms |
| `flip.checkpointPassed` | A checkpoint gate passed at 15, 30 or 45 s (flipRev 8) | CHECKPOINT banner; the gate's pennant and curtain turn gold | `done.goldPulse.mp3` (volume 0.85) | 0–3 | 600 ms |
| `flip.crashSaved` | A crash saved by a checkpoint (flipRev 8) | SAVED! pop; the runner box flickers gold for a second | `done.glowSweep.mp3` | 0–3 | 600 ms |
| `flip.speedZone` | Into a speed zone (flipRev 8) | SPEED ZONE! banner; warm air and streaks between the zone's gates | `hover.zone.mp3` (volume 0.8) | 0–2 | 528 ms |
| `flip.sweetLanding` | A flip landed with the runner's centre on a roof's sweet spot (flipRev 8) | a small molten PERFECT at the runner (neon orange, dripping, ~0.6 s; no burst; since 3 Nov 2026, every flipRev 8+ round); the strip glows orange and cools | `sfx_spark_chime.mp3` (shared recording, volume 0.6) | 0–8 | 600 ms |
| `flip.speedUp` | Every third speed step (9, 18, 27, 36 and 45 s; the tunnel still speeds up every 3 s, sound batch 4) | The scroll speeds up | `speed.up.mp3` · own file `flip.tunnelRush.mp3` (sound batch 4, volume 0.6) | 5 | 390 ms |
| `flip.respawn` | After a crash the runner blinks back and runs on (flipRev 13's grace, the Action overhaul) | A short white flash at the runner (8 ticks), then it blinks for its second of shield; a "−10 s" pop | none yet (silent until it has a file) | 0–5 | 450 ms |
| `flip.land` | A landing on the stone lip (flipRev 11–13, at most one a 60 ms) | A dust puff at the landing spot, drifting back with the cave (stage 2; gold on a sweet spot) | none yet (silent until it has a file) | 20–60 | 180 ms |
| `flip.flowTick` | A clean landing adds to the flow streak (flipRev 11–13; pitched up along the streak) | The flow counter riding over the runner's head ("×12") pops up a step (stage 2); the FLOW chip ticks up | none yet (silent until it has a file) | 20–60 | 160 ms |
| `flip.flowTen` | Every 10th clean landing in a row (flipRev 11–13) | The counter turns gold for the step, bigger, with two small glints (stage 2) | none yet (silent until it has a file) | 0–6 | 300 ms |
| `flip.flowBreak` | A crash breaks a flow streak of 3 or more (flipRev 11–13) | The counter cracks in two, dulls and falls away (stage 2); the FLOW chip drops to 0 | none yet (silent until it has a file) | 0–5 | 350 ms |
| `flip.nearMiss` | The runner flips off just before a spike or lands just past one, within 24 px of its box (flipRev 11–13, stage 2 of the Action overhaul) | A white glint on the spike's nearest blade tip | none yet (silent until it has a file) | 0–10 | 250 ms |
| `flip.sweetGold` | A sweet-spot landing's gold dust puff (flipRev 11–13, stage 2; the chime stays `flip.sweetLanding`) | A gold puff at the landing spot | its own file | 0–8 | 350 ms |
| `flip.flowCount` | The end card's flow best counting up (flipRev 11–13, stage 2) | SURVIVED! with BEST FLOW counting up under it (800 ms) | none yet (silent until it has a file) | 0–1 | 800 ms |

Already sounded: gravity flip (`flip.flip`), crash into the pool (`flip.crash`).

## Rainbow Bridge

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `inkbridge.goldStar` | The coin passes through the gold star (inkRev 4 only: rooms deal inkRev 7, so stored and practice rev-4 rounds) | A gold ring round the coin and a PERFECT pop | `pop.perfect.mp3` | 0 (rev 4: 2–10) | 400 ms |
| `inkbridge.allLevels` | Every level cleared (six on inkRev 20, ten before) | FULL CLEAR banner, confetti | `banner.fullClear.mp3` | 0–1 | 1200 ms |
| `inkbridge.release` | The coin is released | The coin drops and its gold trail starts | `marble.release.mp3` | 10–20 | 200 ms |
| `inkbridge.fail` | A level fails off the bottom, stalled or by dropping again | The coin's ghost fades | `move.softFall.mp3` | 0–5 | 300 ms |
| `inkbridge.inkOut` | The pre-release ink cap is reached | The ink meter and pen tip pulse red | `ui.nope.mp3` | 0–5 | 250 ms |
| `inkbridge.reject` | A stroke is refused (no ink, too close; at most one per 300 ms) | A red border flash with a No ink / Too close label | `ui.nope.mp3` | 0–5 | 200 ms |
| `inkbridge.liveLevel` | The live levels (9–10) begin (inkRev 3+) | The no-draw ring appears round the coin | `alert.newHazard.mp3` | 0–1 | 600 ms |
| `inkbridge.coinLand` | The coin lands on a rainbow (at most one per 150 ms) | The coin meets the line | `arc_marble_clink` (shared recording) | 10–30 | 120 ms |
| `inkbridge.coinRoll` | While the coin rolls along a rainbow | The coin rolls with its gold trail | `arc_marble_roll` (shared recording) | loop | loop |
| `inkbridge.cloudBounce` | The coin springs off a bounce cloud (inkRev 10; at most one per 120 ms) | The cloud squashes and springs back (still under reduced motion) | `inkbridge.cloudBounce.mp3` (Jaywalk's old footstep, `cross.hop.mp3` until 6 Nov 2026) | 0–15 | 300 ms |
| `inkbridge.trickShot` | The coin is potted after bouncing off a cloud (inkRev 10) | A TRICK SHOT! pop over the pot | `sfx_spark_chime.mp3` | 0–5 | 600 ms |
| `inkbridge.silverCoin` | The coin in flight takes a silver coin (inkRev 10; at most one per 60 ms) | The silver coin goes | `pop.perfect.mp3` (higher, quieter) | 0–25 | 150 ms |
| `inkbridge.shamrock` | The coin in flight takes the run's shamrock (inkRev 10) | The shamrock goes; a SHAMROCK +20! pop when the coin is potted | `sfx_spark_chime.mp3` (a little higher) | 0–1 | 600 ms |
| `inkbridge.snap` | The pulled bridge is let go (inkRev 22), whenever the coin lands | The cord springs back to the thumb's dial and the bridge flicks | its own file | 5–20 | 150 ms |
| `inkbridge.pluck` | The coin is thrown by a bridge let go right on the landing (inkRev 22): higher off a shorter bridge and a harder pull | The bridge rings, Perfect or Good over it | its own file | 3–8 | 620 ms |
| `inkbridge.pluckDull` | The same, let go a little early or late (inkRev 22) | The bridge rings less, Early or Late over it, with its share | its own file | 0–10 | 220 ms |
| `inkbridge.strain` | While a bridge is pulled (inkRev 22): higher and louder the further the pull | The bridge bends to the thumb, the dial fills | its own file | loop | loop |

Already sounded: drawing (`inkbridge.draw`), pot of gold and level clear (`inkbridge.pot`), stopped on a block (`inkbridge.bump`).

## Slice

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `slice.slicedStreak` | Every 25 slices | 25 SLICED banner with drops | `banner.streak.mp3` | 2–5 | 400 ms |
| `slice.mayoSqueeze` | Mayonnaise squeezed | SQUEEZE! pop with the mayo glow and swirl | `arc_mustard` (shared recording) · own file `slice.mayo.mp3` (sound batch 4, volume 0.8) | 1–5 | 450 ms |
| `slice.manyInOne` | Four or more cut in one slice | COMBO ×n pop at the cut | `banner.combo.mp3` | 0–5 | 600 ms |
| `slice.comboEnd` | The combo meter runs out (a chilli ending it has its own sound) | The combo meter empties and the gold border goes | `combo.lost.mp3` | 2–10 | 500 ms |
| `slice.fuse` | A chilli launches (at most one per 150 ms; sliceRev 12 plays `slice.chilli`) | The chilli flies up with a fizzing fuse | `slice.fuse.mp3` | 5–15 | 600 ms |
| `slice.chilli` | A chilli launches on sliceRev 12's food board (at most one per 150 ms) | The red chilli flies up, sizzling | `slice.chilli.mp3` (Joe's, 6 Nov 2026) | 5–15 | 490 ms |
| `slice.toss` | Food is thrown up (at most one per 250 ms, volume 0.4; left out on a frame `slice.specialIn` plays its file) | Discs fly up from below | `arrow.whoosh.mp3` | about 100 | 250 ms |
| `slice.specialIn` | A special bottle (ketchup, mustard or mayonnaise) is thrown up (sound batch 4) | The bottle flies up spinning | `slice.bottleToss.mp3` (volume 0.6) | 3–6 | 300 ms |

Already sounded: slices and juice (`slice.cut`), combo and the gold border (`slice.comboUp`), ketchup frenzy (`slice.frenzyStart`), mustard simmer (`slice.slow`), chilli flash (`slice.bomb`, `slice.bombBell`). The blade trail follows the finger and has no cue.

## Swish

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `bintoss.inARow` | 3 or more baskets in a row | COMBO ×n banner | `banner.combo.mp3` | 1–5 | 400 ms |
| `bintoss.hoopSwish` | A basket through the hoop | PERFECT pop as the hoop glow fades | `pop.perfect.mp3` | 0–5 | 500 ms |
| `bintoss.spinnerBasket` | A basket past the spinner | A +1 pop at the bucket | `pop.bonus.mp3` | 0–5 | 250 ms |
| `bintoss.hoopGlow` | The ball goes through the hoop | The hoop glows | `pop.bonus.mp3` | 0–5 | 250 ms |
| `bintoss.spinnerKnock` | The ball hits the spinner or a hoop cap (at most one per 100 ms) | The paddle flashes gold | `arc_wood_knock` (shared recording) | 0–8 | 120 ms |
| `bintoss.throw` | The ball is thrown | The ball flies with its trail | `arrow.whoosh.mp3` | 10 | 300 ms |
| `bintoss.wind` | A throw with wind comes into hand | The wind flag waves with its strength | `bintoss.wind.mp3` (Joe's gust, 6 Nov 2026) | 0–10 | 800 ms |
| `bintoss.ambience` | While the run is live: the boardwalk's ambience bed, held off while the music is muted | The seaside boardwalk at dusk | `bintoss.ambience.mp3` (Joe's 8 s loop) | loop | loop |
| `bintoss.newHazard` | The next ball brings the narrower bucket (throw 4), the first spinner or the first trolley | The bucket narrows, or the spinner or trolley appears | `alert.newHazard.mp3` | 1–3 | 600 ms |

Already sounded: basket and bucket sway (`bintoss.basket`), wobble (`bintoss.wobble`), miss bounce (`bintoss.missBounce`), ten out of ten (`bintoss.allBaskets`, `bintoss.perfect`).

## Flightpath

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `bullseye.innerBull` | An arrow in the inner bull | PERFECT pop, bigger than a bullseye | `pop.perfect.mp3` | 0–5 | 500 ms |
| `bullseye.balloonPop` | An arrow pops a balloon (bullRev 4+) | The balloon bursts into rubber shreds | `arc_sea_pop` (shared recording) | 0–5 | 200 ms |
| `bullseye.bullsRow` | Two or more bulls in a row | n BULLS IN A ROW banner | `banner.combo.mp3` | 0–5 | 500 ms |
| `bullseye.allOnTarget` | All ten arrows on the target | FULL CLEAR banner, confetti | `banner.fullClear.mp3` | 0–1 | 1200 ms |
| `bullseye.dartThrow` | An arrow is thrown | The arrow flies with a chalk trail | `arrow.whoosh.mp3` | 10 | 150 ms |
| `bullseye.ambience` | While the run is live: the darts stall's ambience bed, held off while the music is muted | The darts stall | `bullseye.ambience.mp3` (Joe's 8 s loop) | loop | loop |

Already sounded: arrow lands (`bullseye.thud`), bullseye (`bullseye.bull`), all tens (`bullseye.perfect`).

## Coral Pop

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `bubble.bigPop` | 5 or more bubbles popped in one shot | COMBO pop and a rush of bubbles | `banner.combo.mp3` | 2–10 | 500 ms |
| `bubble.bigDrop` | 3 or more loose bubbles drop in one shot | PERFECT pop as the loose bubbles fall away | `pop.perfect.mp3` | 2–10 | 500 ms |
| `bubble.reefCleared` | The whole reef cleared | REEF CLEARED! banner, bubbles, shake | `banner.fullClear.mp3` | 0–1 | 1200 ms |
| `bubble.descend` | The rock ledge and grid drop a row | The reef moves down one row | `cave.rockCrumble.mp3` | 2–8 | 300 ms |
| `bubble.stick` | A shot sticks without popping | The bubble settles into the grid | `sea.bubbleStick.mp3` | 10–40 | 100 ms |
| `bubble.rush` | 8 or more bubbles cleared by one shot | A rush of bubbles rises | `bubble.rush.mp3` | 0–5 | 900 ms |
| `bubble.reefLost` | The reef reaches the gun: the run is lost | The reef touches the gun line | `arc_lose_life` (shared recording) | 0–1 | 220 ms |

Already sounded: pop (`bubble.pop`), next bubble (`bubble.load`), mine blast (`bubble.bomb`), torpedo (`bubble.line`), joker (`bubble.jokerLand`), sea loop. The replays' mine, torpedo and joker moments are these live cues.

## Scrumper

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `snip.allApples` | All 10 apples fed | FULL CLEAR banner, leaves, shake | `banner.fullClear.mp3` | 0–1 | 1200 ms |

Already sounded: rope cut (`snip.cut`), springy branch (`snip.springBounce`), picker's crook (`snip.hook`), leaf star (`snip.star`), apple fed and level clear (`snip.basket`), apple lost and the wasp nest's angry flash (`snip.miss`). The swipe streak follows the finger and has no cue.

## Tilt

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `tilt.allMazes` | All 4 mazes finished | FULL CLEAR banner, confetti, shake | `banner.fullClear.mp3` | 0–1 | 1200 ms |
| `tilt.pitFall` | The marble falls into a pit (run over) | The marble drops out of sight | `arc_crash` (shared recording) | 0–1 | 300 ms |
| `tilt.chaserFall` | The red chaser marble falls into a pit | The chaser drops and vanishes | `move.softFall.mp3` | 0–3 | 300 ms |

Already sounded: gate (`tilt.gate`), maze done (`tilt.mazeDone`), cup (`tilt.cup`, also the first marble home), star (`tilt.starTaken`), caught (`tilt.caught`), knocks and roll.

## Moon Climb

The Action overhaul (15 Nov 2026; `docs/sound-cues/action-elevenlabs.md` has the brief for each recording).

| Cue | When | Looks like | File | Per run | Length |
| --- | --- | --- | --- | --- | --- |
| `ricochet.fallWhistle` | ricoRev 3: a hit (with `ricochet.hit`), the ninja tumbling down 3 m | The ninja stunned and falling, a red wash | its own file | 0–20 | 900 ms |
| `ricochet.flowBreak` | ricoRev 3: a Flow streak of 3 or more broken by a slide, never on a hit | FLOW ×n drops to ×0 in the HUD | none yet (silent until it has a file) | 0–20 | 350 ms |
| `ricochet.scuff` | ricoRev 3: while the ninja slides down moss or ice (a loop, faded out when the slide stops) | The ninja sliding down a green or icy patch | its own file | loop | loop |
| `ricochet.scrollTally` | Stage 2 (15 Nov 2026): a taken scroll lands on the HUD's SCROLLS count, 24 ticks after it was taken | The scroll flies up into the count, the chip flashing | none yet (silent until it has a file) | 0–3 | 400 ms |
| `ricochet.lanternSway` | Stage 2 (15 Nov 2026): a sky lantern grabbed (with `ricochet.lanternGrab`) | The lantern brightens and sways under the ninja's hands, settling over the ride | its own file | 0–6 | 500 ms |

## Iron Wall

| Cue | When | Looks like | File | Per run | Length |
| --- | --- | --- | --- | --- | --- |
| `bastion.drone` | bastionRev 3: while a drone is in the sky and not yet downed (faded out when it is downed, flies off or the run ends) | A small dark drone with a blinking red light crosses the sky | none yet (silent until it has a file) | loop | loop |
| `bastion.weakTing` | Action overhaul: a shell hits an open weak spot (on top of `bastion.weak`; also a weak-spot kill) | The weak spot flashing gold (a disc, then a ring opening out), every time | none yet (silent until it has a file) | 0–36 | 260 ms |
| `bastion.shellIn` | Action overhaul stage 2: after a fast reload ends, each shell snapping in, one click a shell every 4 ticks (a step higher each) | The five shell slots lighting one by one beside the green needle | none yet (silent until it has a file) | 0–50 | 90 ms |
| `bastion.jamGrind` | Action overhaul: the gun jams (on top of `bastion.jam`) | The needle turns red and shakes | none yet (silent until it has a file) | 0–10 | 700 ms |
| `bastion.debris` | Action overhaul: a tank is destroyed (after `bastion.kill`) | The burst, armour debris flung out and falling, "+n" rising off it, then the smoke | none yet (silent until it has a file) | 0–30 | 600 ms |
| `bastion.nearMiss` | Action overhaul: a shell lands on open ground within a tank-length of a tank's hull | A bigger, dustier puff where it landed and CLOSE rising off it | none yet (silent until it has a file) | 0–40 | 350 ms |
| `bastion.panelCrack` | Action overhaul: the base is hit (after `bastion.baseHit`) | The red edge flash and a crack splitting across the bottom panel where the tank came through (it stays) | none yet (silent until it has a file) | 0–3 | 500 ms |
| `bastion.wallHeld` | Action overhaul stage 2: the end card's stamp, after the five wave rows, when the run ended with the base standing (the clock out or every tank gone) | WALL HELD stamped under the tally | none yet (silent until it has a file) | 0–1 | 1800 ms |
| `bastion.tally` | Action overhaul stage 2: each wave's row landing on the end card (150 ms apart, a step higher each) | WAVE n with its tank pips and "4 / 5" | none yet (silent until it has a file) | 0–5 | 150 ms |
| `bastion.tip` | Action overhaul: the one-time reload tip appears (the first time the magazine runs dry) | "Tip: swipe down to reload early" on the panel | none yet (silent until it has a file) | 0–1 | 300 ms |
| `bastion.dustWind` | Action overhaul: waves 3–4, the dusty desert setting (an ambience bed under the music) | Amber haze and sand hills | none yet (silent until it has a file) | loop | loop |
| `bastion.stormFire` | Action overhaul: wave 5, the battle-smoke storm (an ambience bed under the music) | Smoke columns and fires on the skyline | none yet (silent until it has a file) | loop | loop |

Already sounded: the drone shot down (`bastion.droneDown`, arcade.md), every shell, hit, reload and wave (arcade.md).

## Ball Tracker

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `balltrack.homeStreak` | Every 5th marble home | n HOME banner | `banner.streak.mp3` · own file `balltrack.homeStreak.mp3` (sound batch 4, volume 0.8) | 1–6 | 479 ms |
| `balltrack.allHome` | All the marbles home (36 on btRev 7+, 30 before) | ALL 36 HOME! banner (ALL 30 HOME! before btRev 7), confetti | `banner.fullClear.mp3` | 0–1 | 1200 ms |
| `balltrack.turnedHome` | A marble home off a turned tube | TURNED HOME! pop | `pop.perfect.mp3` | 0–10 | 300 ms |
| `balltrack.switchedHome` | A marble home past a switch | SWITCHED HOME! pop | `pop.perfect.mp3` | 0–10 | 300 ms |
| `balltrack.release` | A marble leaves the hopper | A marble drops in at the top | `marble.release.mp3` | 30 | 120 ms |
| `balltrack.lost` | A marble falls into a pit or misses every cup | An expanding ring where it fell | `move.softFall.mp3` | 0–10 | 250 ms |
| `balltrack.shuffle` | The cups move (relay, then shuffle) | The cups slide to new places and flash white | `cups.shuffle.mp3` | 2 | 500 ms |
| `balltrack.countdown` | Each step of the hopper's 5-4-3-2-1 before the relay and before the shuffle | The countdown digit changes | `countdown_step` (shared recording) | 10 | 251 ms |

Already sounded: switch and tube turn (`balltrack.switch`), marble home and cup flash (`balltrack.marbleHome`), wrong cup (`balltrack.wrong`), roll loop.

## High Rise

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `skyline.floorsStreak` | Every 10th floor | n FLOORS banner | the whoosh, `sky.gust.mp3` (Joe's phone notes, 27 Oct 2026; was `skyline.floors.mp3`, now the perfect drop's; the rev-7 zap no longer stacks on it) | 1–4 | 648 ms |
| `skyline.windFlag` | The wind flag goes up (skylineRev 2+) | A flag is raised on the top block | `sky.gust.mp3` | 0–1 | 400 ms |
| `skyline.windPerfect` | A perfect drop in the wind | PERFECT pop at the seam in a gust | `skyline.floors.mp3` (volume 0.8; Joe's phone notes, 27 Oct 2026: the old every-10-floors sound on every perfect drop; `skyline.perfectFit.mp3` retired) | 0–5 | 483 ms |
| `skyline.gust` | A gust starts blowing | Gust streaks cross the sky | `sky.gust.mp3` | 2–8 | 600 ms |
| `skyline.gustWarn` | The flag streams a second before a gust blows | The flag streams and ripples | `ui.warn.mp3` | 2–8 | 500 ms |
| `skyline.lifeLost` | A block misses and costs a life; the run carries on (skylineRev 11, the Action overhaul) | The block falls away, "−1 LIFE", the LIVES chip rings | none yet (silent until it has a file; `arc_lose_life` plays meanwhile) | 0–2 | 600 ms |
| `skyline.wideBlock` | The wide-block rescue arrives after five trims in a row (skylineRev 11) | The NEXT panel shows WIDE | none yet (silent until it has a file; `arc_pickup` plays meanwhile) | 0–3 | 400 ms |
| `skyline.trim` | A drop cuts an overhang off (the Action overhaul) | The overhang falls away spinning and the cut edge crumbles (stage 2) | none yet (silent until it has a file; `arc_wood_knock` plays meanwhile) | 10–40 | 700 ms |
| `skyline.sliver` | A drop lands with under a quarter of the block on the tower (the Action overhaul) | A thin floor on the tower wobbles on its foot (stage 2) | none yet (silent until it has a file; `arc_clank` plays meanwhile) | 0–5 | 700 ms |
| `skyline.release` | skylineRev 16: a floor leaves the crane | The cable whips up, the floor flies on with the swing | `arrow.whoosh.mp3` (volume 0.45) | 25–60 | 528 ms |
| `skyline.heavy` | skylineRev 16: a stone floor lands | Dust at both ends, a deeper dip | `arc_fair_thud.mp3` | 8–20 | 160 ms |
| `skyline.balance` | skylineRev 16: a pair settles level, or one floor balances over both edges | Steel fills in, the tower comes upright | `skyline.goldChime.mp3` | 0–10 | 382 ms |
| `skyline.strain` | skylineRev 16: an overhang runs low on time | The crack grows, sparks, the tower tips further | `swing.vineCreak.mp3` (volume 0.7) | 0–8 | 522 ms |
| `skyline.snap` | skylineRev 16: an overhang snaps off | Everything past the edge falls away | `cave.stoneCrack.mp3` | 0–6 | 528 ms |

Already sounded: block lands, chunk and windows (`skyline.drop`), perfect drop (`skyline.perfect`; since stage 2, 15 Nov 2026, a semitone higher for each drop in the streak, up to seven, as the gold ring spreads from the join), streak drop (`skyline.streakDrop`), miss (`skyline.miss`).

## Gemstone

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `matchup.lineOfFive` | Five or more in a line | n IN A LINE! text | `banner.combo.mp3` · own file `gem.forge.mp3` (sound batch 4, volume 0.8) | 0–5 | 680 ms |
| `matchup.jackpotMade` | A jackpot gem is made | JACKPOT GEM! text in white | `pop.jackpotGem.mp3` (deleted in sound batch 4) · own file `gem.forge.mp3` (sound batch 4, volume 0.8, rate 0.9) | 0–3 | 680 ms |
| `matchup.parSmashed` | The score passes par | FULL CLEAR banner | `banner.fullClear.mp3` · own file `gem.parSmashed.mp3` (sound batch 4, volume 0.9) | 0–1 | 1360 ms |
| `matchup.swap` | Two gems swap | The pair slides past each other | `move.slide.mp3` · own file `gem.swap.mp3` (sound batch 4, volume 0.7) | 20–60 | 200 ms |
| `matchup.invalid` | A swap that makes no match | The pair slides out and back | `ui.nope.mp3` · own file `gem.refuse.mp3` (sound batch 4, volume 0.6) | 0–10 | 280 ms |
| `matchup.hint` | The hint appears after a spell without a match | A possible swap is highlighted | `ui.hint.mp3` (deleted in sound batch 4) · own file `gem.glint.mp3` (sound batch 4, volume 0.5) | 0–5 | 300 ms |
| `matchup.select` | A gem is picked | The gem is highlighted | `ui.select.mp3` · own file `gem.pick.mp3` (sound batch 4, volume 0.6) | 20–60 | 80 ms |

Already sounded: gem shatters (`arc_gem_match`, pitched by depth, `gem.shatter.mp3` since sound batch 4), specials (`arc_gem_bomb`, `arc_gem_star`, `arc_gem_zap`), jackpot set off (`matchup.jackpotBlast`, `gem.jackpot.mp3`; `arc_rainbow` until sound batch 4). Since sound batch 4 the generic combo is left out (`arcadeFeedback({ combo: false })`): the chime climbs with the cascade on its own. Gems falling into place follow the shatter chimes, step by step, and have no cue of their own.

## Blockzone

The Retro overhaul, stage 2 (15 Nov 2026): Blockzone's in-world moments, each silent until Joe's recording drops in
by name (retro-elevenlabs.md).

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `blockfall.turnRefused` | A move or turn refused (the state's `rejects`; at most one per 120 ms) | The piece outlined red | silent until Joe's file (retro-elevenlabs.md) | 0–30 | 120 ms |
| `blockfall.hardDrop` | A piece locks after a drop of three rows or more (`bfHardDropped`) | A streak down each of the piece's columns | silent until Joe's file (retro-elevenlabs.md) | 10–60 | 250 ms |
| `blockfall.sweep` | A line clear (beside `blockfall.clear` / `blockfall.bigClear`) | Sparks off both walls along the rows | silent until Joe's file (retro-elevenlabs.md) | 5–30 | 300 ms |
| `blockfall.heartbeat` | The stack within three rows of the top (`bfNearTop`; a loop while it stays) | The well's rim beats red | silent until Joe's file (retro-elevenlabs.md) | loop | loop |

## Letterfall

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `wordfall.longWord` | A word of six or more letters | N LETTERS! burst, bigger than a word pop | `banner.combo.mp3` | 0–6 | 600 ms |
| `wordfall.parReached` | The score reaches par | PAR REACHED! banner | `banner.clear.mp3` | 0–1 | 1000 ms |
| `wordfall.danger` | A column comes within one tile of full | The column's top glows red | `ui.warn.mp3` | 0–6 | 300 ms |

Already sounded: word made (`correct`), not a word and overflow (`wrong`), chain growing (`tick`), end shimmer (`wordfall.finish`).

## Tenfall

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `tendrop.nextTarget` | The next target starts | The old lane's tiles fade out | `move.appear.mp3` | 5–8 | 300 ms |

Already sounded: tile applied (`tendrop.apply`), ten made (`correct` + `tendrop.clear`), reset (`wrong` + `tendrop.reset`), refused (`tick` + `tendrop.refused`), all cleared (`tendrop.clear`, then `tendrop.solve`).

## Bonk

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `whack.bonkStreak` | Every 10th bonk | n BONKS banner | `banner.streak.mp3` | 2–5 | 400 ms |
| `whack.cleanTwenty` | Twenty bonks without a wrong tap | 20 CLEAN BONKS! banner | `banner.combo.mp3` | 0–1 | 600 ms |
| `whack.bomb` | A bomb is tapped | The hole flashes red | `arc_retro_explode` (shared recording) | 0–3 | 260 ms |
| `whack.popUp` | A gopher rises (at most one per 120 ms, volume 0.35) | The gopher pops out of its burrow | `bonk.popUp.mp3` | 100–115 | 120 ms |
| `whack.sink` | A gopher sinks away unbonked (at most one per 200 ms) | The target sinks and fades | `move.softFall.mp3` | 45–60 | 150 ms |
| `whack.hedgehogUp` | A hedgehog pops up (in place of `whack.popUp`) | The hedgehog rises from its burrow | `whack.hedgehogUp.mp3` | 10–15 | 200 ms |
| `whack.emptyTap` | A tap on an empty hole (−3 points) | Nothing is drawn yet (the score drops by 3) | `ui.nope.mp3` | 0–10 | 200 ms |

Already sounded: bonk (`correct`), wrong colour (`wrong`), rule flip (`tick`), finale (`whack.finale`).

## Pull!

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `clayshoot.claysStreak` | Every 10th clay | n CLAYS banner | `banner.streak.mp3` | 1–3 | 400 ms |
| `clayshoot.doubleHit` | Two or more clays with one shot | DOUBLE! / TRIPLE! banner | `banner.combo.mp3` | 0–5 | 500 ms |
| `clayshoot.launch` | A clay leaves its trap | The clay appears in flight | `clay.launch.mp3` | 20–30 | 150 ms |
| `clayshoot.missPuff` | A shot that hits nothing (at most one per 150 ms, volume 0.5) | A smoke puff where the shot landed | `clay.missPuff.mp3` | 5–30 | 150 ms |
| `clayshoot.birdIn` | A bird flies in (don't shoot) | The bird crosses the sky | `clayshoot.birdIn.mp3` | 14–16 | 500 ms |
| `clayshoot.escape` | A clay escapes unshot | Its HUD pip turns red | `move.softFall.mp3` | 0–25 | 300 ms |

Already sounded: shatter (`pz_clay_hit` + `clayshoot.shatter` / `clayshoot.goldShatter`), bird startled (`clayshoot.birdStartle`), final burst (`clayshoot.finalBurst`, `clayshoot.goldSparkle`), each shot (`tick`).

## Mixed Signals

| Cue | Trigger | Looks like | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `stroop.sortedStreak` | Every 5th word sorted | n SORTED banner | `banner.streak.mp3` | 3–8 | 400 ms |
| `stroop.ruleFlash` | The rule changes (every 15 s; gates reshuffle at the same moment) | SORT BY INK / WORD banner flashes and the gate colours reshuffle | `signals.ruleChange.mp3` | 3–4 | 500 ms |
| `stroop.lanesGrow` | A lane is added (30 s) | The lanes widen and the gates redraw | `move.appear.mp3` | 1 | 500 ms |
| `stroop.drop` | The word is dropped | The word falls fast to its gate | `signals.whoosh.mp3` | 15–40 | 100 ms |

Already sounded: lane change (`stroop.lane`), right / wrong gate (`stroop.right`, `stroop.wrong`, `stroop.gatePulse`), finish and its all-sorted / flawless moments (`stroop.gatesFlash`).

## Apex (the Sports overhaul, stage 2)

| Cue | When | Looks like | File | Per run | Length |
| --- | --- | --- | --- | --- | --- |
| `racing.speedRush` | While driving above 200 km/h (0.2) | Speed lines at the screen's edges, stronger with speed | none yet (silent until it has a file) | loop | loop |
| `racing.scrape` | Against the tyre wall and still moving (at least an eighth of top speed), after the first impact; at most one per 0.8 s | Sparks off the car's touching side | none yet (silent until it has a file) | 0–10 | 800 ms |
| `racing.chequer` | The finish line after lap 2, with `racing.finish` and `racing.roar` | The chequered flag waves in, then the lap times and average speed count up | none yet (silent until it has a file) | 0–1 | 2500 ms |
| `nightshift.unlock` | Night Shift: the floor's battery picked up, with `nightshift.battery` | The floor's exit opens to the thief (library: pool.blackUnlock) | `pool.blackUnlock.mp3` | 0–3 | 390 ms |

Already sounded: a clean sector (`racing.sector`, its bar flashing on the timing bar), the kerb (`racing.kerb`, the view's rumble), the grass (`racing.grass` / `racing.grassLoop`, the dust and the speedo's red drop). The corner sign's green or red verdict is silent (it would fall on every corner). The prompts for all six are in `sports-elevenlabs.md`.


Removed 19 Nov 2026 (Joe's bring-back, docs/sound-cues/sounds-bring-back.md): `pinball.multiballStart` (multiball plays the zap, `shared.celebrate.zap`, once a ball again), `cross.traffic` (Spacewalk plays no traffic loop) and `cross.jetPuff` (a hop plays no jet puff). Their recordings are kept, unused.
