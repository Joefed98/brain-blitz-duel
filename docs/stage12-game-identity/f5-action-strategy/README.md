# Stage 12 F5: the Action and Strategy finishes (5 Dec 2026)

Built from the arcade finishes audit (`../audit-arcade.md`, "Action (F5)" and "Strategy (F5)") on Joe's art direction:
every run gets a designed finish, bold colour, glow and motion, never "Game over", "Time's up" or a failure word.
Display and sound only: no stamps, no change to any sim, score, grade or stored result.

## The shared piece: the plaque

`src/lib/arcade/finishPlaque.renderer.ts`, after Iron Wall's WALL HELD card: the world dims, a navy plate in a glowing
gold frame stamps in, its headline names what the run achieved with the run's own number counting up (hot gold, then
the game's colour), a line under it, chips that count up in turn, one light sweep and gold sparks at the corners
(`FINISH_PLAQUE_MS`, 1.5 s). Reduced motion draws it finished and still; reduced effects drop the blur and half the
sparks.

**Joe's rule (5 Dec 2026): the game's own moment first.** A game's own big moment always plays first and in full. The
shared success layer notes how long each game's own moment lasts (`arcadeFxNoteMoment` / `arcadeFxMomentUntil`: every
banner but the small "+n" pop, its border bulbs, a miss's red pulse and puff), the plaque starts only after it
(`finishPlaqueAge(ctx, key, game)`), and each stage holds its submit for the plaque after that wait
(`finishPlaqueHoldMs`, measured once as the run ends). Runs whose own finish is the moment keep it alone: Orbit's sun,
Rainbow Bridge's ALL 10 LEVELS! and the Captain's cheer.

## Game by game

| Game | Finish |
|---|---|
| Roofbound | Kept: SURVIVED!, best flow counting up; now a second number, the perfect landings, below the finish beat's logo |
| Grappler | The plaque: stretches swung tallying up (the stretch-tally sound follows it), course %, pars beaten, gates; after COURSE CLEARED! on a cleared course |
| Moon Climb | New: the plaque over the moon, metres climbed counting up, lantern rides, scrolls, best flow (it ended on its last frame) |
| Iron Wall | Kept: the waves tally and WALL HELD |
| High Rise | The plaque at the top while the camera pulls back: floors counting up, perfect drops (no more LAST LIFE LOST) |
| Orbit | Kept: the sun bloom, ALL 40 PLANETS!; a run ended in a grace hold gets the plaque, planets counting up |
| Tilt | New: the plaque, mazes cleared counting up, each finished maze's time landing in turn; after ALL MAZES! |
| Gemstone | The goals' tally lifted onto the board: goals met counting with their ticks, gems cleared, treasure; after PAR SMASHED! and the rest |
| Coral Pop | The plaque: the share of the reef counting up (the reveal's "% of the reef"), bubbles cleared, combos; after REEF CLEARED! |
| Rainbow Bridge | A run short of every level: the plaque, levels counting up ("coins in the pot"), under par, trick shots, clovers |
| Ball Tracker | The plaque on every run: marbles home counting up, gold marbles; after ALL 36 HOME! |

## Sounds

Each plaque plays its game's `<game>.finish` slot once as it stamps in, the shared streak flourish until Joe's
recording lands (`plaqueFinish` in `gameSounds.ts`, Gemstone's from its stage beside the goal ticks). No new slots.

## Pictures

- `sheets/`: 375×667 and 390×844, dark and light, strong (bot) and poor (weak) runs: each game's finish mid-count beside
  its reveal (`python3 -I scripts/audit/finish-f5-sheets.py`, from `scripts/audit/finish-audit.ts` runs).
- `clips/`: 8 s of each run's end at 390×844 dark, `<game>-bot.mp4` and `<game>-weak.mp4`.
