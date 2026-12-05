# Stage 12 F6: the Cards & Board and Sports finishes (5 Dec 2026)

Built from the arcade finishes audit (`../audit-arcade.md`, "Cards & Board (F6)" and "Sports (F6)") on Joe's art
direction: every run gets a designed finish, bold colour, glow and motion, never "Game over", "Time's up" or a failure
word. Display and sound only: no stamps, no change to any sim, score, grade or stored result.

## The shared piece: F5's plaque

The family plaque from F5 (`src/lib/arcade/finishPlaque.renderer.ts`): the world dims, a navy plate in a glowing gold
frame stamps in, the run's own number counts up, chips count up in turn, one light sweep, gold sparks at the corners.
F6 adds a row of **pips** (`FinishPlaqueSpec.pips`), one per item (a kick, a ball, a hole, a hand), the lit ones
lighting in turn.

**Joe's rule (5 Dec 2026): the game's own moment first.** Each plaque starts only once the game's last banner, its bulbs
and any miss pulse have ended (`finishPlaqueAge(ctx, key, game)`), and each stage holds its submit for that wait plus the
plaque (`finishPlaqueHoldMs`). A clear keeps its own finish alone (#608 already holds them): Mahjong's tile shower and
CLEARED!, Free Cell's cascade and ALL HOME!, Summit's and Thirteen's CLEARED!, Five Hands' column count-up, Curl Champ's
counting stones.

## Game by game

| Game | Finish |
|---|---|
| Mahjong | Kept on a clear; at the buzzer the plaque: pairs matched counting up out of the deal's, tiles cleared, shuffles |
| Free Cell | Kept on a clear; at the buzzer the plaque: cards home counting up, suits started, moves |
| Summit | Kept on a clear; at the buzzer or with the stock spent the plaque: cards cleared out of 28, longest run, peak tops |
| Five Hands | A finished table holds until its count-up has landed (2.3 s); at the buzzer the plaque: the points counting up, a pip for each hand made, the best hand |
| Thirteen | Kept on a clear; at the buzzer or a dead end the plaque: cards removed counting up, pairs of 13, Kings |
| Home Run | Kept (the innings scoreboard); its line names only what the innings achieved, never "0 home runs · best 0 perfect" |
| Top Bins | New: the scoreboard after the last kick, goals counting up out of ten, a pip per kick, targets, best streak, skill shots; low on the pitch so the kicks' dots on the goal frame stay in view (the old "8 OF 10 SCORED" text is now the plaque's) |
| Apex | The chequered flag drawn larger with the plaque under it: average speed counting up, both lap times, clean sectors; at the buzzer the plaque: the share of the race, the lap reached, average speed |
| Crazy Golf | New: the scorecard, holes holed out of five with a pip each, strokes, par and score to par, after BIRDIE! / ALL FIVE HOLED! |
| Cue Ball | New: the rack's tally, your set potted out of seven with a pip a ball, the black when potted legally, best run, shots, after CLEARED! on a clearance |
| Curl Champ | Kept: the house zooms, the counting stones light |

Cue Ball's and Crazy Golf's plaques are drawn turned back on a turned (desktop / landscape) table, so no text is ever drawn
rotated.

## Sounds

Each plaque plays its game's existing `<game>.finish` slot once as it stamps in, the shared streak flourish until Joe's
recording lands (`plaqueFinish` in `gameSounds.ts`). Apex's finish keeps `racing.chequer`; its buzzer plaque plays
`racing.finish`. No new slots.

## Pictures

- `sheets/`: 375×667 and 390×844, dark and light, strong (bot) and poor (weak) runs: each game's finish 0.6 s before the
  reveal's first frame beside its reveal (`python3 -I scripts/audit/finish-f6-sheets.py`, from
  `scripts/audit/finish-audit.ts` runs). The script finds the reveal's first frame in the video (its header matched
  against the reveal's screenshot): the report's reveal time is on the audit's clock, which starts about 1.3 s before
  the video, so a frame "1.2 s before the reveal" by it could already be the reveal (Top Bins' poor run did).
- `clips/`: 8 s round each run's end at 390×844 dark (6 s before the reveal's first frame), `<game>-bot.mp4` and
  `<game>-weak.mp4`.

The plaque is drawn on the live stage only: the card games' reveal pictures and replays draw the same renderers without
the stage's view, and Top Bins' and Apex's reveal and replay renderers draw outside `drawingLive`, so no reveal carries
it.

A capture note: under two parallel capture jobs at 375×667, Cue Ball's sim fell more than 3 s behind the page's 93 s
clock and the time-out cut its plaque short; captured alone, the plaque plays in full (the run in the sheets).
