# Stage 12 F4: the Retro finishes (4 Dec 2026)

Built from the arcade finishes audit (`../audit-arcade.md`, "Retro (F4)", approved by Joe with #608). Display and sound
only: no stamp, no sim, scoring or timing change. Every Retro run now ends on a designed finish, bold, lit and moving,
that names what the run banked with its own numbers; the perfect banners that already existed stay on top when earned.

## The shared piece

`retroMarquee` / `retroRunBanked` in `src/lib/arcade/retroFx.renderer.ts`: at the run's end the world dims, a band of
ink with neon edges (a glow, or on Meteor a halo drawn without blur) and chasing marquee bulbs opens from the middle,
**RUN BANKED** stamps in with a light sweep, and the run's counts rise one after another. It plays on the payoff clock
(`retroEndAge`) while the stage holds the submit for `RETRO_PAYOFF_MS` (1.6 s; the answer is fixed and sent as the
draft first, as Breaker's and Hover's payoffs already did). Reduced motion: the finished marquee, still. Never "game
over".

## Game by game

| Game | Audit | Strong run | Poor run |
|---|---|---|---|
| Hover | Upgrade | COURSE COMPLETE, barriers count up (kept) | A crash: RUN BANKED, barriers and gold stars, after the crash's red beat |
| Breaker | Upgrade | WALL CLEARED!, TIME BONUS on a clear (kept); otherwise RUN BANKED, bricks and gold | RUN BANKED; the relaunch countdown no longer shows once the run has ended |
| Rally | Build new | RUN BANKED: gold, pads and (rallyRev 10+) targets, the court dimmed | The same, after a miss's beat |
| Wavefront | Upgrade | SECTOR CLEAR on the boss (kept) | RUN BANKED: the wave reached and ships downed, in the wave's neon |
| Fission | Upgrade | FLAWLESS! (kept) | RUN BANKED: the wave and atoms; the game-over sting is gone (the last life sounds as a life) |
| Tempo | Upgrade | FULL COMBO! with no miss (kept); otherwise RUN BANKED: notes, perfects, best streak | RUN BANKED |
| Meteor | Upgrade | ALL EATEN! (kept); otherwise RUN BANKED: stars and length | RUN BANKED, after a crash's beat |
| Spacewalk | Build new | RUN BANKED: crossings and close calls, drawn with the tally sound it already played | The same, after a hit's beat |
| Pinball | Keep, two touches | The backbox counter half again as large (40 × 58 digits) over a dimmed table, a neon gold frame, chasing bulbs, each digit flashing as it lands | The same, with RUN BANKED under it; no falling "game over" phrase |
| Blockzone | Build new | A light sweeps down the well as the stack locks, then RUN BANKED: lines and pieces | The same after a top-out |

Every Retro stage now holds 1.6 s at the end of every run (Hover's and Rally's, Meteor's and Spacewalk's crash
freezes were 0.8 s; buzzer ends were 0).

## Coral Pop's results (Joe, 5 Dec 2026)

Not a Retro game, carried here at Joe's word: the reveal's "% of the reef" is worked out on screen from the stored
"Bubbles cleared: 8 of 86 bubbles" row (`bubbleReefShown` in `StrategyRunSummary.tsx`), so the two agree on every
stamp (a reef that grew read 0 %). Display only: no stored data changes (#608 gated its own stored line on O3's
bubbleRev 13). A cleared reef reads 100 %, and older runs without the row keep their stored figure.

## Sounds

`docs/sound-cues/retro-finish-dec-2026.md`. The marquee plays the game's own silent `<game>.finish` slot once it has a
recording, the streak flourish (`shared.celebrate.streak`) until then. Spacewalk's and Blockzone's tallies and
Pinball's counter roll play as before. Pinball's `pinball.gameOver` recording is no longer played (its file is kept on
the kept-unused list), and Fission's `burst.gameOver` slot is no longer used.

## Pictures

`sheets/`: one sheet per size (375×667, 390×844), theme (dark, light) and run (strong, poor), eight in all: the finish mid-count
beside the reveal. `clips/`: an 8-second clip of each game's poor-run finish at 390×844, dark. Made with
`scripts/audit/finish-audit.ts` and `scripts/audit/finish-f4-sheets.py`.

## Not done here

- The Retro perfect banners (FULL COMBO!, ALL EATEN!, FLAWLESS!) are kept as they are; the marquee does not draw over
  them, so a perfect run shows its banner and no count-up.
- Recordings for the ten `<game>.finish` slots (Joe's list, `docs/sound-cues/stage12-elevenlabs.md`).
