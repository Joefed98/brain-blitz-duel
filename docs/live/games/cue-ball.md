# Cue Ball live (`cueball`, rev 1)

Built 24 December 2026 on the live framework (`docs/live/server-plan.md`). **Nothing in the app reaches it and nothing is
deployed.** The agreed design is `docs/gameplay/games/pool.md`, "Live". Solo Cue Ball is unchanged.

Two players, one table. The game sends only shots: the server and both phones each play the same shot with the same whole
numbers, so all three have the same table.

## The match

| Part | Rule |
|---|---|
| Who breaks | **The lag.** Both strike a white up their own half at the same time. It must touch the far cushion; the one that stops nearest its own cushion breaks. The start line moves with the seed. |
| Tied lag | Within 1 px, or both failed: one retake from a new line, then a seeded toss. |
| Balls | Seat 1 pots the spots, seat 2 the stripes, seven each, then the black. |
| Turn | A legal pot keeps the table. A miss passes it. **So does a missed shot clock**, with no foul. |
| Shot clock | 20 s, from the balls at rest to the strike. It stops while they roll. |
| Foul | The wrong ball first, no ball hit, or their ball potted: 10 points off as in solo, and the other player has the white in hand anywhere. |
| White potted | White in hand for the other player, no points off (as solo). |
| Black | Potted legally once your own are down, it wins. Too early or with a foul, it loses. |
| End | The black, or 5 minutes from the break; a shot already struck rolls out and counts. At time more points wins; level is a draw. In a decider the next lead wins, for at most 2 minutes more. |

**Break faults.** A break must move four balls a ball's width from the pack, or pot one. If it doesn't, the pack is racked
afresh and the other player breaks, at most twice; then the table is played as it lies. The black potted on the break goes
back on its spot. The white potted on the break gives the other player the white in hand.

**Points** are solo's (`poolRev` 8 and 9), 0 to 200 for each player: 140 for your seven, 30 for the black, 30 for leaving
yourself a next pot, less 10 a foul. The match decides the winner, not the points: a player who is ahead and then loses the
black early has lost. The two scores are then stored the other way round, so the winner always has the higher (Joe, 24 December;
`docs/live/server-plan.md` 2.7).

## What the phones draw

- Your own shot runs at once. Theirs is drawn slightly late, so it starts from the cue and not halfway down the table.
- While they aim you see their cue, their pull and the white they are carrying. That travels as `show`: it isn't stored and
  no result reads it.
- The clock shows 0 half a second before it runs out, so a shot let go at 0 still counts.

## Files

| | |
|---|---|
| Rules | `src/lib/live/games/cueball/game.ts`, `lag.ts` |
| Every number on trial | `src/lib/live/games/cueball/tuning.ts` |
| Drawing and the hand | `src/lib/live/games/cueball/view.ts`, `control.ts` |
| Shared with Curl Champ | `src/lib/live/games/opener.ts` (who goes first), `turnsView.ts` (which moment to draw) |
| Check | `bun scripts/live-cueball-check.ts` |
| Try it | `bun scripts/live-cueball-play.ts` (`?bot=1`, `?lag=80`; `--shot --seconds --lag --break --skill --decider`) |
| Scripted players | `bun scripts/live-cueball-bots.ts [matches] [level]` |

## Scripted matches (40 of each, Normal)

| Players | Middle length | Won on the black | Went to time | Drawn |
|---|---|---|---|---|
| casual v casual | 5:08 | 1 | 39 | 2 |
| club v club | 4:36 | 31 | 7 | 0 |
| expert v expert | 2:57 | 37 | 0 | 0 |
| club v casual | 5:05 | 20 | 18 | 0 |

(The rest were lost on the black.) About 30 shots a match. Neither seat had a clear edge, nor the player who broke. In 9 of the
160 the winner had scored fewer points, and would be stored with the higher score. The bots are only scripted players: how long people take is for the phone test.

A match on the slowest test line sent at most 2,639 messages (154 billed requests) and wrote 111 rows; its record is about
1,600 characters.

## For Joe to settle

- **Length.** Five minutes is far longer than any other round. A shorter clock, or fewer balls each, are the two ways down.
- **The break is struck at 180%** of the hardest normal shot. At 100% the pack hardly opened and nothing was ever potted.
- **The winner of the lag breaks.** Winner chooses would need one more screen.

## Not built

The round screen in the app (the try-it page is not its look), sounds, the result screen, and a room dealing the game.
