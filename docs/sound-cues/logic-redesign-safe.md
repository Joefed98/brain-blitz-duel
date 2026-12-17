# Sound cues: Safe Cracker, the Logic redesign (14 Dec 2026)

Safe Cracker's redesign (Joe's logic gallery: the vault door, round 2, signed off in round 3) adds four moments. Each
slot plays a library recording as its stand-in until Joe's file arrives; then its url in `src/lib/fx/manifest.ts`
becomes `/sounds/<slot>.mp3`. Keep them short, heavy and mechanical, a steel vault rather than a toy. Today's other
Safe Cracker cues are unchanged ([logic.md](logic.md)): a drum turned a step (`safe.click`, at most one each 60 ms), a
wrong try (`safe.wrongTry`, with the shared shake), each drum locking in on the opening (`safe.drumLock`) and the
opening itself (`safe.solve`, `pz_safe_open`).

| Cue | Trigger | Stand-in file | Prompt for ElevenLabs |
|---|---|---|---|
| `safe.tryIn` | Try pressed: the spoked wheel turns a quarter and the bolts test the code | `arc_latch.mp3` | A heavy steel vault handle turning a quarter and a deep latch clunking against its bolts, short and solid, no ring, 0.3 s |
| `safe.clueTick` | After a wrong try, each clue it held is checked off on the card in turn (rises a little each time) | `checkout.tick.mp3` | A soft pencil tick on thick paper, crisp and quiet, 0.1 s |
| `safe.goldOpen` | The win on the board: the pins draw back, the door swings open and the gold inside lights | `done.glowSweep.mp3` | A massive vault door swinging open on oiled hinges, then a warm golden shimmer as light spills over gold bars, 1.2 s |
| `safe.lockOut` | The loss on the board: the lamps go red one by one and the drums roll to the code | `moment.stage.fail.mp3` | Three short low alarm blips as red lamps light, then a heavy mechanical lock-down clank, not harsh, 0.8 s |
