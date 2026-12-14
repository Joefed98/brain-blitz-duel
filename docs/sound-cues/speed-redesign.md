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
