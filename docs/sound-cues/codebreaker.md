# Codebreaker sound cues (Dec 2026)

> Joe's picks of 26 Dec 2026 are in (scripts/sound-wiring-dec27/); a slot in the table with `url: null` in the manifest is still silent.

Codebreaker's own cues (`src/lib/fx/manifest.ts`). Each is silent (`url: null`) until Joe records it; the game plays
nothing for a silent cue. The two identity slots (`codebreaker.signature`, `codebreaker.finish`) are on the stage 12
table (`stage12-elevenlabs.md`). Its music slot (`music_logic_codebreaker`) is in the manifest beside the other
Logic games' and is listed on the cue sheet with them.

| Cue | When it plays | Feel | Length |
|---|---|---|---|
| `codebreaker.place` | A glass peg drops into the lit row's next slot | a small glass tick on brass | 100 ms |
| `codebreaker.lift` | A peg is lifted back out of the lit row | the tick reversed, softer | 100 ms |
| `codebreaker.check` | Check is pressed on a full row | a brass latch click | 150 ms |
| `codebreaker.mark` | Each mark lands in the row's key box (bead or ring), one after another | a bead dropped in a dish | 90 ms |
| `codebreaker.note` | A tray colour's note changes on a long-press (out, in, none) | a pencil tap | 90 ms |
| `codebreaker.unlock` | The code is cracked: the padlock opens and the lid lifts | a lock turning, then a lid on hinges | 1400 ms |
| `codebreaker.locked` | The last row fails: the padlock turns red | a heavy lock thud | 900 ms |
