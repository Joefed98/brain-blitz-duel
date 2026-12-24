# Curl Champ live (`curlchamp`, rev 1)

Built 24 December 2026 on the live framework (`docs/live/server-plan.md`). **Nothing in the app reaches it and nothing is
deployed.** The agreed design is `docs/gameplay/games/curling.md`, "Live". Solo Curl Champ is unchanged.

Two players, one sheet, alternate stones. Each stone runs through solo Curl Champ's own step (`curlRev` 7), so the slide, the
curl, the brushing and the knocks are the solo game's exactly. Only the delivery and the brush strokes travel; the server and
both phones each play them out to the same ice.

## The match

| Part | Rule |
|---|---|
| Opening stone | Both throw one at the same moment, each on clear ice of their own. Neither phone shows the other's until both have stopped. **The nearer to the centre chooses the order.** |
| Opening stone lost | One not let go in 10 s, or out of play, loses to one in play. Exactly level, or both lost: thrown again once, then a seeded toss. |
| The choice | 6 s, throw first or have the last stone. No answer: the last stone. |
| Stones | Five each, one at a time, on one sheet. The thrower brushes their own stone. |
| Shot clock | 10 s from the ice at rest to letting go. **A missed clock loses that stone and passes the turn.** |
| Out of play | As solo: short of the hog line, over the back line, or touching a side board. |
| The end | As curling scores it. The side with the stone nearest the centre gets one for each of its stones in the house nearer than the other side's nearest. The other side gets nothing. |
| Draw | An empty house, or the two nearest exactly level. |
| Drawn decider | Clear ice and one more stone each, the other player first; the next side to score wins. After three of those the draw stands. |

**Score.** 40 for each counting stone, so all five is 200. The other player's score is 0.

There is no free guard zone and no brushing of the other side's stones.

## The last stone nearly decides it

Scripted players, 100 matches at each level, equal skill:

| | casual | club | expert |
|---|---|---|---|
| The player with the last stone won | 74 | 90 | 98 |

So with one end, the opening stone settles most matches between good players. The bots play no guards, so people may do better
against it, but real curling has the same shape and answers it with more ends.

**Two ends, the other player having the last stone in the second,** takes the advantage away. Pairing the same ends up, the
opening stone's winner won 39 and lost 37 to 40, with 21 to 24 in 100 level. Two ends of three stones is 12 stones against 10,
so about the same length. It is built and off: try it with `--ends=2 --stones=3`. The most is then 6 points, so 40 a point
would reach 200 at five; 33 would fit better if this is kept.

## Scripted matches (60 of each, one end of five)

| Players | Middle length | Ends of 1, 2, 3, 4, 5 | Drawn |
|---|---|---|---|
| casual v casual | 2:16 | 29, 21, 7, 3, 0 | 0 |
| club v club | 2:03 | 26, 14, 10, 8, 2 | 0 |
| expert v expert | 1:49 | 24, 11, 21, 3, 1 | 0 |
| club v casual | 2:10 | 28, 18, 9, 4, 0 | 1 |

Neither seat had an edge. A match on the slowest test line sent at most 1,450 messages (88 billed requests) and wrote 71 rows;
its record is about 900 characters.

## What the phones draw

- Your stones are always the gold ones and theirs the red, on both phones.
- Your own stone runs at once. Theirs is drawn slightly late, so it comes out of the slide and not from halfway up the ice.
- While they aim you see their target. That travels as `show`: it isn't stored and no result reads it.
- The clock shows 0 half a second before it runs out, so a stone let go at 0 still counts.
- The other player's opening stone does reach your phone while it runs. The phone hides it; a tampered one could look.

## Files

| | |
|---|---|
| Rules | `src/lib/live/games/curlchamp/game.ts`, `opener.ts`, `sheet.ts` (solo's step, and the count) |
| Every number on trial | `src/lib/live/games/curlchamp/tuning.ts` |
| Drawing and the hand | `src/lib/live/games/curlchamp/view.ts`, `control.ts` |
| Shared with Cue Ball | `src/lib/live/games/opener.ts` (who goes first), `turnsView.ts` (which moment to draw) |
| Check | `bun scripts/live-curlchamp-check.ts` |
| Try it | `bun scripts/live-curlchamp-play.ts` (`?bot=1`, `?lag=80`; `--shot --stones --ends --opener --skill --decider`) |
| Scripted players | `bun scripts/live-curlchamp-bots.ts [matches]` |

## Not built

The round screen in the app (the try-it page is not its look, and draws no hero: its server has no pictures), sounds, the
result screen, and a room dealing the game.
