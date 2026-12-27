# Sound cues: Pattern games (13 Oct 2026)

Added by the Pattern polish. Every new effect, animation or feature moment
dispatches a named cue; **no audio is attached yet**. Existing sounds
(`playCorrect`, `playLock`, `playWrong` and so on) are unchanged and still play
as before.

```ts
window.dispatchEvent(new CustomEvent("duelz-sound", { detail: { cue: "<gameId>.<event>" } }));
```

The helper is `soundCue()` in `src/lib/fx/patternFx.ts`. Each `<game>.solve`
cue fires through `useSolveMoment()` at the solve moment, the same render
that submits. Completion effects never delay the submission. They all finish
within 1.2 s and leave room for the shared signature beat at about 1.0 s.
Cues fire only on the live board, never on intro examples or reveal boards.

"Length" is how long the matching animation runs, so audio can be cut to fit.

## Gridlock (`unblock`)

| Cue | Trigger | Length |
|---|---|---|
| `unblock.slide` | A car settles into a new bay one or two bays away (each kept move, each undo, a reset with moves to undo) | 170 ms (undo / reset 210 ms) |
| `unblock.slideLong` | A car slides three or more bays (since 15 Nov 2026; `move.slide.mp3` until its own file) | 170 ms |
| `unblock.blocked` | A drag pushed into the car or wall in the way: the car shakes and stays (a plain tap keeps the shake's quiet `wrong`; since 15 Nov 2026, `arc_wood_knock.mp3` until its own file) | 320 ms shake |
| `unblock.laneClear` | A move leaves nothing between the gold car and the exit, short of the solve (since 15 Nov 2026, `gem.glint.mp3` until its own file) | — |
| `unblock.solve` | The solving drop: the gold car revs back and drives out through the exit with speed streaks | `pz_car_escape.mp3` (2.47 s, since 15 Nov 2026); placeholder `unblock.solve.mp3` with NEW_GAME_SOUNDS on |
| `unblock.gateOpen` | The lit lot's win (unblockRev 5, the Pattern redesign of 14 Dec 2026): the gate's two lamps go green and the exit lane lights gold as the gold car drives out; a soft electric click and a rising two-note chime | 600 ms (stand-in: `arc_latch.mp3` until recorded) |
| `unblock.hazard` | The lit lot's loss at the buzzer: the cars still in the gold car's row ringed red, the rest dimmed, the gold car's hazard lights blinking three times; a dry indicator tick-tock | 800 ms (stand-in: `alert.newHazard.mp3` until recorded) |

## Tessellate (`blockparty`)

| Cue | Trigger | Length |
|---|---|---|
| `blockparty.place` | A piece dropped legally on the board pops into place | 260 ms (outline 320 ms) |
| `blockparty.turn` | A single tap rotates a tray piece (shown once the double-tap window has passed, 260 ms; Pattern overhaul) | 180 ms |
| `blockparty.flip` | A double tap flips a tray piece (it no longer turns first) | 180 ms |
| `blockparty.pickup` | A piece lifted: the first drag movement of a tray or board piece, or a tap that takes a placed piece back | lift |
| `blockparty.illegal` | A piece let go over the board where it doesn't fit: it slides back (blockRev 4 counts it) | ~300 ms |
| `blockparty.undo` | Undo (blockRev 4): the last move given back | short |
| `blockparty.reset` | Reset (blockRev 4): every piece back to the tray | short |
| `blockparty.solve` | All squares covered: rings leave the pegs, then a shine sweeps outwards | ~1,100 ms |
| `blockparty.lockIn` | The win finish (Pattern redesign, 14 Dec 2026): each of the last pieces placed comes down again and locks in, one by one (`block.place.mp3` until its own file); then the light sweeps the board with gold sparks, on the stage 12 slot `blockparty.finish` (stage12-elevenlabs.md) | 180 ms a piece, 110 ms apart; sweep 480 ms |
| `blockparty.gapsLeft` | The loss finish (the buzzer with squares uncovered): the empty squares glow red, the shelf's pieces grey out (`blockparty.illegal.mp3` until its own file) | 800 ms |

## Skid (`iceslide`)

| Cue | Trigger | Length |
|---|---|---|
| `iceslide.slide` | A slide of up to four squares starts (the ball and its frost trail move) | ~100 ms per cell crossed |
| `iceslide.slideLong` | A slide of five squares or more starts (since 15 Nov 2026, `move.slide.mp3` until its own file) | ~100 ms per cell crossed |
| `iceslide.stop` | The ball comes to rest against what stopped it (not a fall or the exit; since 15 Nov 2026, `arc_fair_thud.mp3` until its own file) | 160 ms |
| `iceslide.bump` | A slide straight into a wall or the edge: nothing moves and nothing counts (since 15 Nov 2026, `arc_wood_knock.mp3` until its own file) | 90 ms |
| `iceslide.nearExit` | The ball rests one slide from the exit with the finish still at par: the exit glows softly (since 15 Nov 2026, `gem.glint.mp3` until its own file) | 300 ms |
| `iceslide.portal` | The ball comes out of a portal; both cells of the pair flare | 450 ms |
| `iceslide.crack` | Thin ice breaks as the ball leaves it (shards fly) | 520 ms |
| `iceslide.fall` | The ball reaches a hole and spins down | 400 ms |
| `iceslide.solve` | The ball arrives at the exit: gold burst, the ice frosts over and shatters into glints, the portals flare | 1,200 ms |
| `iceslide.exitFlare` | The round's win on the board (the Pattern redesign, 14 Dec 2026): the last slide replays into the gold exit, the ball sinks into it and the exit flares, sparks rising (`iceslide.solve.mp3`, quieter, until its own file) | 900 ms |
| `iceslide.lastSlide` | The round's loss on the board at the buzzer: the last slide replays along a dotted red line and a dotted red ring marks where it ended (`iceslide.slideLong.mp3`, quieter, until its own file) | 800 ms |

## Topsy-Turvy (`gravity`)

A swipe on the board (the Pattern redesign, 14 Dec 2026) is the same tilt as its arrow and plays the same sounds.

| Cue | Trigger | Length |
|---|---|---|
| `gravity.tilt` | A tilt that moves a ball: the balls' rolling rumble, looped for exactly as long as any ball moves (since the Pattern overhaul, 15 Nov 2026; `arc_marble_roll.mp3` until its own file). A tilt that moves nothing is silent (a small lean only) | the roll (45 ms a square) |
| `gravity.stop` | A ball comes to rest at the end of its roll (one each; since 15 Nov 2026, `arc_marble_clink.mp3` until its own file) | 120 ms |
| `gravity.lock` | A ball drops into its own hole, as it reaches it (not on the solving tilt's last board sound) | 201 ms pip |
| `gravity.combo` | Two or more balls drop home in one tilt, after their pips (since 15 Nov 2026, `combo.mp3` until its own file) | 486 ms |
| `gravity.boardClear` | A board cleared, short of the round's solve: the next board comes (since 15 Nov 2026, in place of the generic `correct`; `ui.counterLock.mp3` until its own file) | 486 ms |
| `gravity.outOfTilts` | The tilt that used the board's last one: a closing clunk (since 15 Nov 2026, silent before; `checkout.thud.mp3` until its own file) | 606 ms |
| `gravity.solve` | The solving tilt: the balls light up on their holes one after another | ~1,150 ms |
| `gravity.missed` | The buzzer's in-world loss (the Pattern redesign, 14 Dec 2026): the board settles and the balls left out of their holes get red rings. Plays the out-of-tilts recording, a little quieter, until its own file (a low, soft glass-on-stone settle with a muted two-note fall) | ~600 ms |

## Gradient (`tiles`)

| Cue | Trigger | Length |
|---|---|---|
| `tiles.slide` | A tile changes cell (a slide or an undo) | 160 ms |
| `tiles.solve` | The colour ramp flows across the tiles from 1 to 8, then the gap glows | ~980 ms |

## Turntable (`rings`)

| Cue | Trigger | Length |
|---|---|---|
| `rings.turn` | A turn: the ring rotates and every linked ring that moved flashes | 210 ms turn + 380 ms flash |
| `rings.solve` | The record spins up through two turns with the spokes strobing | 1,100 ms |

## Lightbender (`laser`)

| Cue | Trigger | Length |
|---|---|---|
| `laser.place` | A mirror or splitter is placed or moved | 180 ms |
| `laser.turn` | A placed mirror is flipped | 180 ms |
| `laser.fire` | The beam starts | As long as the shot travels (about 2 s on the intro example) |
| `laser.gem` | Each gem the beam lights, a note higher each time | 260 ms |
| `laser.bomb` | The beam hits a bomb (the miss's one sound) | 420 ms |
| `laser.nearMiss` | A shot ends with every gem but one lit and no bomb ("1 gem dark", in place of `wrong`) | 600 ms |
| `laser.outOfShots` | laserRev 4: the third shot fades without a solve; the board locks and says "Out of shots" | 528 ms |
| `laser.solve` | The beam flares to full and the gems burst with light in beam order | 1,150 ms |
| `laser.boardWin` | The Pattern redesign's win on the board (14 Dec 2026): the beam draws out again and lights the gems in turn; the chime as it reaches the last (stand-in `sfx_spark_chime.mp3`) | 560 ms draw, 900 ms in all |
| `laser.beamEnd` | The redesign's loss at the buzzer: the beam draws out and sparks against the wall where it ends, the gems it missed ringed red; the crackle as it strikes (stand-in `sfx_meter_crackle_1.mp3`) | 360 ms draw, 800 ms in all |

## Chroma Lines (`flow`)

| Cue | Trigger | Length |
|---|---|---|
| `flow.draw` | The line grows by a square (a soft liquid tone, played a little higher as the line grows; the `move` tick until it has a file) | 140 ms |
| `flow.cut` | flowRev 3: drawing over another colour cuts that line back | 180 ms |
| `flow.connect` | A pair is joined and a pulse runs along it (not on the solving join; the only sound for a join since the Pattern overhaul) | 460 ms |
| `flow.nearMiss` | The board first reaches one pair short, or every pair joined with squares still empty (a soft hint) | 600 ms |
| `flow.solve` | Each path pulses end to end in its colour, then the board glows | 1,150 ms |
| `flow.bridge` | flowRev 4: a line steps onto a bridge's deck (stand-in `maze.step`) | 40 ms |
| `flow.oneway` | flowRev 4: a line passes a one-way square the way it points, and the plate lights (stand-in `checkout.tick`) | 90 ms |
| `flow.undo` | flowRev 4: Undo takes the last line back (stand-in `blockparty.undo`) | 170 ms |
| `flow.reset` | flowRev 4: Reset clears every line (stand-in `moment.undo.swipe`) | 320 ms |
| `flow.lossEnds` | flowRev 4, the buzzer: the open ends of the lines not joined pulse red (stand-in `maze.deadEnd`) | 440 ms |

## Pipeline (`pipes`)

| Cue | Trigger | Length |
|---|---|---|
| `pipes.rotate` | Each tile turn, either way (a quarter turn) | 170 ms |
| `pipes.flow` | Water reaches more pipes after a turn (not on the solve) | 220 ms |
| `pipes.combo` | Water reaches 6 or more pipes in one turn, in place of `pipes.flow` (pipesRev 5) | 486 ms |
| `pipes.drain` | A turn cuts pipes off the water (pipesRev 5) | 486 ms |
| `pipes.solve` | Water rushes from the source through every pipe | 1,200 ms |
| `pipes.bubble` | The source bubbles as the solve fills the network (pipesRev 5) | 486 ms |
| `pipes.undo` | Undo turns the last tile you turned back (the redesign, 14 Dec 2026; stand-in `blockparty.undo.mp3`) | 168 ms |
| `pipes.reset` | Reset turns every tile back to the deal, after asking (stand-in `moment.undo.swipe.mp3`) | 323 ms |
| `pipes.valve` | The valve opens and the water runs: a tap, or by itself from pipesRev 7 (older rounds: the win) | 260 ms |
| `pipes.leak` | The loss at the buzzer: the water stops at the breaks, the caps light and drip (stand-in `pipes.drain.mp3`) | 468 ms |

## Heave (`push`)

| Cue | Trigger | Length |
|---|---|---|
| `push.step` | A walking step | 120 ms |
| `push.push` | A step that pushes a crate | 120 ms |
| `push.home` | A crate lands on a marking: it thumps and kicks up dust (not on the solving push) | 300 ms thump, 520 ms dust |
| `push.solve` | The crates thump in turn and the warehouse lights switch on in a row | 1,200 ms |
| `push.goldOff` | The gold crate pushed off its gold mark (since 15 Nov 2026, `retro.powerDown.mp3` until its own file) | — |
| `push.stuck` | A crate pushed where it can never leave: a warning creak (fired by the deadlock hint on Easy and Normal and, on pushRev 4, by every crate cornered off a mark; `moment.outofmoves.mp3` until its own file) | — |
| `push.undo` | An Undo on pushRev 4, which costs a move (the "+1 move" chip pops; `blockparty.undo.mp3` until its own file) | 168 ms |
| `push.lost` | The buzzer on an unsolved pushRev 4 room: the cornered crate turns red and the worker sags (`beat.missThud.mp3` until its own file) | 108 ms |
