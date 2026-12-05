# Retro finishes: the sounds (stage 12 F4, 4 Dec 2026)

Every Retro run now ends on a designed finish (docs/stage12-game-identity/audit-arcade.md, "Retro (F4)"). The RUN
BANKED marquee plays the game's own `<game>.finish` slot as it opens, and the streak flourish
(`shared.celebrate.streak`) stands in until that slot has a recording (`docs/sound-cues/stage12-elevenlabs.md` lists
them). Spacewalk's and Blockzone's existing tallies (`cross.tally`, `blockfall.linesCount`) now play under a tally that
is drawn, and Pinball's finish stays its counter roll (`pinball.counterRoll`).

No game-over sounds: Fission's last life lost plays `burst.lifeLost`, as every other life does, and Pinball's last
drain plays `pinball.ballLost`. Both game-over slots are kept, with no file played:

## Slots kept with no file

| Cue | Trigger | Length |
|---|---|---|
| `pinball.gameOver` | No longer played: the last drain plays `pinball.ballLost`, then the counter roll (Joe's file kept, `keptUnusedSounds.ts`) | 1.6 s |
| `burst.gameOver` | No longer played: the last life lost plays `burst.lifeLost`, then the RUN BANKED marquee's finish | 260 ms |
