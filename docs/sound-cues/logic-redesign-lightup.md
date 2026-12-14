# Sound cues: Lamplighter, the Logic redesign (14 Dec 2026)

Lamplighter's redesign (Joe's logic gallery, round 3) adds one moment. Its slot plays a library recording as its
stand-in until Joe's file arrives; then its url in `src/lib/fx/manifest.ts` becomes `/sounds/<slot>.mp3`. Keep it
short, dry and quiet. Today's other Lamplighter cues are in [logic.md](logic.md) and are unchanged: a lamp placed
(`lightup.lamp`), a lamp tapped off to a dot (`lightup.dot`), a dot cleared (`lightup.clear`), a clash, a wall met, the dark-squares nudge and the solve. A tap on a
wall keeps the shared reject sound (with a small shake on the wall).

| Cue | Trigger | Stand-in file | Prompt for ElevenLabs |
|---|---|---|---|
| `lightup.lightsOut` | The buzzer with the board unsolved: the dark squares are ringed red | `lightup.dark.mp3` | Two old bulbs flickering out together, a soft low electrical fizz falling to silence, 0.6 s |
