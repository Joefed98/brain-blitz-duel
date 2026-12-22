# The Speed redesign: new sound slots (14 Dec 2026)

The Speed redesign (Joe's gallery, draft PR #718) adds a moment per action and an in-world win and loss for each Speed
game. Every new moment has a slot in `src/lib/fx/manifest.ts`; until Joe's files arrive each plays a stand-in (an
existing recording, named in the last column). Save a new file as `public/sounds/<slot>.mp3` and point the slot at it.

## Flash

| Cue | Trigger | Length (ms) | Stand-in | Prompt for ElevenLabs |
|---|---|---|---|---|
| `reaction.goldBurst` | The stage bursts into gold (once per gold) | 363 | `reaction.combo.mp3` | A bright, short brass-and-glass swell, like a light snapping on; 0.3 s |
| `reaction.lightning` | The clean run's finish: the lightning strike with the average | 1000 | `reaction.done.mp3` | A crisp lightning crack with a short rumble tail, not too loud; 1 s |
| `reaction.freeze` | The false-start loss: the screen freezes red | 198 | `reaction.wrong.mp3` | A short ice crackle, as if the screen froze over; 0.4 s |

## Ascend

| Cue | Trigger | Length (ms) | Stand-in | Prompt for ElevenLabs |
|---|---|---|---|---|
| `numhunt.ignite` | The win: the numbers ignite in order, lowest first | 363 | `numhunt.combo.mp3` | A quick rising run of soft bell tones, like lamps catching one after another; 1 s |
| `numhunt.lossPulse` | The loss at the buzzer: the numbers not found pulse red | 857 | `numhunt.warn.mp3` | Two low, soft pulses, a muted alarm; 0.8 s |

## Don't Break the Chain

No new slots: the redesign's moments play the slots the game already has.

| Moment | Slot it plays |
|---|---|
| The reverse sweep, right to left, at the reversal | `chain.reverse` |
| A wrong tap: the chain snaps | `chain.breakTone` |
| The win: the chain glows link by link | `chain.finishShine` |

## Bonk

| Cue | Trigger | Length (ms) | Stand-in | Prompt for ElevenLabs |
|---|---|---|---|---|
| `whack.sweep` | The rule flip's sweep runs down the lawn in the new hat colour | 248 | `whack.slam.mp3` | A fast whoosh down a garden, a soft swish of grass with a low thump at the end; 0.3 s |
| `whack.crown` | The win: the crowned gopher rises in the middle burrow | 1000 | `moment.finish.speed.mp3` | A short, cheerful brass fanfare with a sparkle on top, cartoonish; 1 s |
| `whack.curl` | The loss: the hedgehog curls into a ball of spines | 308 | `whack.hedgehog.mp3` | A comic prickly rustle and a soft "hmph", a hedgehog rolling up; 0.3 s |

## Pull!

| Cue | Trigger | Length (ms) | Stand-in | Prompt for ElevenLabs |
|---|---|---|---|---|
| `clayshoot.dry` | A shot with both barrels spent: the hammer falls on an empty chamber | 100 | `arc_latch.mp3` | A dry metallic click of a shotgun hammer on an empty chamber; 0.1 s |
| `clayshoot.reload` | The swipe down: the gun breaks open and two shells slide in | 590 | `bastion.reload.mp3` | A side-by-side shotgun broken open, two shells pushed into the chambers; 0.6 s |
| `clayshoot.reloaded` | The reload is done: the gun snaps shut | 367 | `bastion.fastReload.mp3` | A solid, satisfying clack of a shotgun closing; 0.2 s |
| `clayshoot.spent` | A run that falls short: the gun breaks open and both spent shells tumble out in smoke | 78 | `bastion.shellIn.mp3` | Two hollow plastic shells clattering out of a broken shotgun onto gravel; 0.5 s |

## Hundred Metres (Dec 2026)

The second half of Hundred Metres (the signed gallery's stadium). Each moment plays a library file until Joe's recording
arrives; the gun and the photo-finish camera are silent until recorded.

| Cue | Trigger | Length (ms) | Stand-in | Prompt for ElevenLabs |
|---|---|---|---|---|
| `sprint.set` | The starter's "Set" | 155 | `racing_light.mp3` | A starter's low "set" click over a hushed stadium; 0.3 s |
| `sprint.go` | GO: the race starts (the gun's stand-in) | 469 | `racing_go.mp3` | A starting pistol crack with a short stadium echo; 0.5 s |
| `sprint.step` | A step in rhythm (spaced 60 ms or more) | 38 | `maze.step.mp3` | A single spike shoe striking a rubber track, dry and quick; 0.05 s |
| `sprint.stumble` | A stumble (the same thumb twice, or off the beat) | 108 | `beat.missThud.mp3` | A scuffed, off-balance double footfall; 0.2 s |
| `sprint.clear` | A hurdle cleared | 528 | `arrow.whoosh.mp3` | A short airy whoosh as a body clears a bar; 0.4 s |
| `sprint.knock` | A hurdle knocked over | 604 | `racing_bump.mp3` | A light aluminium hurdle clattering onto the track; 0.5 s |
| `sprint.dip` | The dip at the line | 528 | `arrow.whoosh.mp3` | A quick forward lunge whoosh, a little lower than the hurdle's; 0.4 s |
| `sprint.finish` | Across the line: the photo finish | 1000 | `moment.finish.speed.mp3` | A crowd roar rising over a camera shutter; 1 s |
| `sprint.buzzer` | The buzzer, short of the line | 996 | `moment.cards.stuck.mp3` | A stadium buzzer, flat and final; 1 s |
| `sprint.gun` | The starting gun (wanted; GO plays `sprint.go` until then) | 400 | silent | A sharp starting pistol shot; 0.4 s |
| `sprint.photo` | The photo-finish camera on the board | 1200 | silent | A slit camera's shutter whirr and click; 0.6 s |
