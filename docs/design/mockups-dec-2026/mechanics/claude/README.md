# Skill ideas for the arcade games, set B

Mockups only. No game code changes on this branch.

Every Retro game except Hover, and every Strategy, Joulz and Cards & Board game, worst first by the [30 December ranking](https://github.com/Joefed98/brain-blitz-duel/tree/codex/game-briefs-dec30/docs/design/game-briefs-dec30). Each game's folder has a `sheet.jpg` (three ideas, each drawn from start to payoff), a `notes.md` and a clip of each idea.

## How these were made

- **The screens are real.** Each game's own screen runs in a browser at 390 x 844 on its Normal deal, in the look that is on `main`. The new move is drawn into it with the game's own pieces.
- **Playing.** I ran each game in a local browser with its recorded perfect run and watched it through before writing ideas. I have not played on a phone, so nothing here is a claim about how a thumb feels.
- **The white circle is the player's thumb.** It is there for the picture and is not part of the game.
- **Nothing has been built.** Scores are proposals. Each would need its own version stamp, and a proof that every deal still reaches 200.

`src/` holds the drawing tool and the scenes. It is not imported by the app.
