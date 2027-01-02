# Cue Ball live (`cueball`, rev 1)

Built 24 December 2026 on the live framework (`docs/live/server-plan.md`). **Nothing in the app reaches it and nothing is
deployed.** The agreed design is `docs/gameplay/games/pool.md`, "Live". Solo Cue Ball is unchanged.

Joe, 25 December 2026: **a match is three minutes at most** (it ran five minutes from the break, and longer with the lag). So
the clock now counts everything, the shot clock is 12 s and not 20, and four of your own open the black and not seven. No room
has ever dealt the game, so this is still rev 1.

Two players, one table. The game sends only shots: the server and both phones each play the same shot with the same whole
numbers, so all three have the same table.

## The match

| Part | Rule |
|---|---|
| Who breaks | **The lag.** Both strike a white up their own half at the same time. It must touch the far cushion; the one that stops nearest its own cushion breaks. The start line moves with the seed. |
| Tied lag | Within 1 px, or both failed: one retake from a new line, then a seeded toss. |
| Balls | Seat 1 pots the spots, seat 2 the stripes, seven of each on the table. **Any four of your own, then the black**, at every level. |
| Turn | A legal pot keeps the table. A miss passes it. **So does a missed shot clock**, with no foul. |
| Shot clock | 12 s, from the balls at rest to the strike. It stops while they roll. |
| Foul | The wrong ball first, no ball hit, or their ball potted: 10 points off as in solo, and the other player has the white in hand anywhere. |
| White potted | White in hand for the other player, no points off (as solo). |
| Black | Potted legally once your four are down, it wins. Too early or with a foul, it loses. |
| End | The black, or **3 minutes from the start, the lag included**. The last shot can be struck up to 2:55; it rolls out and counts. At time more points wins; level is a draw. |
| Decider | It is called half a minute sooner, at 2:25. Level then plays on, and the next lead wins, up to the same 2:55. |

**Break faults.** A break must move four balls a ball's width from the pack, or pot one. If it doesn't, the pack is racked
afresh and the other player breaks, at most twice; then the table is played as it lies. The black potted on the break goes
back on its spot. The white potted on the break gives the other player the white in hand.

**Points** are solo's (`poolRev` 8 and 9), 0 to 200 for each player: 140 for your four, 30 for the black, 30 for leaving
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
| Try it | `bun scripts/live-cueball-play.ts` (`?bot=1`, `?lag=80`; `--shot --balls --seconds --lag --break --skill --decider`) |
| Scripted players | `bun scripts/live-cueball-bots.ts [matches] [level]` |

## Scripted matches (60 of each, Normal)

| Players | Middle length | 9 in 10 within | Won on the black | Went to time | Drawn |
|---|---|---|---|---|---|
| casual v casual | 2:55 | 2:56 | 5 | 55 | 6 |
| club v club | 2:49 | 2:56 | 32 | 26 | 0 |
| expert v expert | 2:03 | 2:39 | 54 | 4 | 0 |
| club v casual | 2:55 | 2:55 | 14 | 44 | 2 |

(The rest were lost on the black.) About 18 shots a match. Neither seat had a clear edge, nor the player who broke. In 6 of the
240 the winner had scored fewer points, and would be stored with the higher score. The bots are only scripted players: how long
people take is for the phone test.

The other sizes tried, 40 matches each with a 20 s shot clock. With seven before the black, three minutes nearly always ran out:

| Before the black | casual pair won on the black | club pair | expert pair |
|---|---|---|---|
| 7 | 0 | 1 | 16 |
| 5 | 1 | 11 | 32 |
| **4** | 3 | 20 | 36 |
| 3 | 9 | 23 | 35 |

A match on the slowest test line sent at most 2,303 messages (135 billed requests) and wrote 97 rows; its record is about
1,300 characters. The hardest shots stopped in 4 s, so 5 s are kept for the last one.

## For Joe to settle

- **A casual pair usually still plays to time**, and the points decide it. Three before the black would finish more of them. Joe, 25 December 2026: it stays at four until he has played it.
- **The break is struck at 180%** of the hardest normal shot. At 100% the pack hardly opened and nothing was ever potted.
- **The winner of the lag breaks.** Winner chooses would need one more screen.

## On screen

The round screen, its sounds, the result, the replay and the TV's view are in `src/lib/live/games/cueball/`, behind `LIVE_CUE_BALL_ENABLED`
(off). What differs from the drawn sheets, and how late the rival is drawn: `docs/live/next-live/built/cue-ball.md`. Checks:
`live-cueball-check`, `live-cueball-feel-check`, `live-cueball-screen-check`.
