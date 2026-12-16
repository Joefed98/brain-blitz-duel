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
