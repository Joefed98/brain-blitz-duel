# Sound cues: Swerve, the space race (swerveRev 6, 31 Dec 2026)

The race's sounds (src/lib/fx/gameSounds.ts `swerveRaceSounds`, an observer: nothing here writes to the sim). The moments are in
[arcade.md](arcade.md) under Swerve; the two loops are here. Everything is a stand-in from the library until Joe records the race's
own: each has its own manifest entry, so a recording drops in by changing that entry's url alone.

| Cue | Game | Trigger | File | Per round | Length |
|---|---|---|---|---|---|
| `swerve.engine` | Swerve | The engine held on (loop; its note climbs with the speed, and it stops in a drift) (a library stand-in until Joe's recording) | `orbit.thrust.mp3` (0.5) | loop | 1332 ms |
| `swerve.boosting` | Swerve | The boost burning, over the engine (loop) (a library stand-in until Joe's recording) | `racing.speedRush.mp3` | loop | 1307 ms |

## What the race's own recordings should be

- `swerve.engine`: a big, low, heavy engine, felt more than heard. A seamless loop of about 2.4 s with no beat in it: the game bends its
  pitch from 0.7 to 1.4 times. Letting go is silence, so the drift has its own sound: nothing.
- `swerve.boosting`: a hard, bright roar over the engine. A seamless loop, about 2.4 s.
- `swerve.burn` (0.7 s): the engine catching hard as the ship is thrown round. A cough, then a shove.
- `swerve.boost` (0.9 s): the boost lit. A deep push outwards.
- `swerve.roll` (0.4 s) and `swerve.flip` (0.6 s): the ship turning over, air-like and soft; the flip longer and rising.
- `swerve.rollPaid` (0.4 s) and `swerve.flipPaid` (0.4 s): speed gained; the flip's a step higher.
- `swerve.pass` (0.3 s): rock going past close by. Up to 90 a race, so quiet and short.
- `swerve.crash` (0.9 s): hull on rock, then all the sound gone.
- `swerve.back` (0.4 s): the engine lit again after a hit.
- `swerve.line` (1.2 s): through the gold ring.
