# Curl Champ live (`curlchamp`, rev 1)

Built 24 December 2026 on the live framework (`docs/live/server-plan.md`). **Nothing in the app reaches it and nothing is
deployed.** The agreed design is `docs/gameplay/games/curling.md`, "Live". Solo Curl Champ is unchanged.

Joe, 24 December 2026: **two ends of three stones, so each player has the last stone once** (it was one end of five). No room
has ever dealt the game, so this is still rev 1.

Joe, 25 December 2026: about 3 in 10 were drawn, which is too many. **A level match now goes to one extra stone each, and the
nearest to the centre wins.** In 400 scripted matches none was drawn.

Two players, one sheet, alternate stones. Each stone runs through solo Curl Champ's own step (`curlRev` 7), so the slide, the
curl, the brushing and the knocks are the solo game's exactly. Only the delivery and the brush strokes travel; the server and
both phones each play them out to the same ice.

## The match

| Part | Rule |
|---|---|
| Opening stone | Both throw one at the same moment, each on clear ice of their own. Neither phone shows the other's until both have stopped. **The nearer to the centre chooses the order.** |
| Opening stone lost | One not let go in 10 s, or out of play, loses to one in play. Exactly level, or both lost: thrown again once, then a seeded toss. |
| The choice | 6 s, throw first or second in the first end. No answer: second. |
| Ends | Two. The other player throws first in the second, so each has the last stone once. |
| Stones | Three each in an end, one at a time, on one sheet. The thrower brushes their own stone. |
| Between ends | The finished end stays up for 3 s with its count, then the ice is cleared. Nobody can throw and no shot clock runs. |
| Shot clock | 10 s from the ice at rest to letting go. **A missed clock loses that stone and passes the turn.** |
| Out of play | As solo: short of the hog line, over the back line, or touching a side board. |
| The end | As curling scores it. The side with the stone nearest the centre gets one for each of its stones in the house nearer than the other side's nearest. The other side gets nothing. |
| Nobody scores | An empty house, or the two nearest exactly level. |
| The match | More points over the two ends wins. |
| Level | **One extra stone each, the nearest to the centre wins**, in the house or not. The first is looked at for 2 s and lifted, so each has clear ice and neither can touch the other. It adds one point. |
| Level again | Both out of play or lost, or exactly level: one more each, the other player first. Level after that is a draw. |

**Score.** 40 for each counting stone over both ends, 200 at most: five and six both give 200. Both players can score.

There is no free guard zone and no brushing of the other side's stones.

## The match clock

There is no fixed one: a match's longest time is worked out from its ends, stones and shot clock, and the round is given that.

| | One end of five | Two ends of three |
|---|---|---|
| Scripted match, middle | 1:49 to 2:16 | 2:13 to 2:44 |
| 9 in 10 within | | 2:38 to 3:14 |
| Longest a match can be | 5:28 | 8:21 |

The longest needs every stone let go on the last tick and rolling for the full 15 s solo allows, and two
goes at the extra stones.

## The last stone

Scripted players of equal skill, 100 matches each, before the extra stones. With one end the last stone nearly decided it; with
two nobody has the edge:

| | casual | club | expert |
|---|---|---|---|
| One end of five: the player with the last stone won | 74 | 90 | 98 |
| Two ends of three: the player with the first end's last stone won, lost, drew | 38, 36, 26 | 29, 33, 38 | 39, 31, 30 |

The price was the draws, about 3 in 10. The extra stones settle those, and they must not hand the edge back. Thrown one after the
other on the same ice, the second thrower won 75 of 79 between club players. On clear ice each it is even: the second thrower won
27 of 61 (casual), 43 of 79 (club) and 38 of 79 (expert).

## Scripted matches (100 of each, two ends of three)

| Players | Middle length | Won by 1, 2, 3, 4, 5, 6 | Drawn |
|---|---|---|---|
| casual v casual | 2:44 | 62, 22, 11, 4, 1, 0 | 0 (was 26) |
| club v club | 2:30 | 70, 16, 9, 4, 1, 0 | 0 (was 38) |
| expert v expert | 2:13 | 73, 22, 3, 2, 0, 0 | 0 (was 30) |
| club v casual | 2:37 | 53, 18, 11, 13, 3, 2 | 0 (was 28) |

Neither seat had an edge. A match on the slowest test line sent at most 2,032 messages (122 billed requests) and wrote 98 rows;
its record is about 1,200 characters.

## What the phones draw

- Your stones are always the gold ones and theirs the red, on both phones.
- Your own stone runs at once. Theirs is drawn slightly late, so it comes out of the slide and not from halfway up the ice.
- While they aim you see their target. That travels as `show`: it isn't stored and no result reads it.
- The clock shows 0 half a second before it runs out, so a stone let go at 0 still counts.
- The other player's opening stone does reach your phone while it runs. The phone hides it; a tampered one could look.

## Rev 2 (2 January 2027): the new stone, and its screens

Joe, 2 January 2027: live Curl Champ with the new Curl Champ, the same frost for both players, and the rival's aim shown. It is **`curlchamp@2`**, and
it is what a room is dealt. Rev 1 stays registered and plays its stored matches as it did (`scripts/fixtures/live-curlchamp-v1.json`). The
switch, `LIVE_CURL_CHAMP_ENABLED`, is off in the repo.

What is not as in rev 1:

| Part | Rule |
|---|---|
| The ice and the stone | Solo's `curlRev` 9: aim the stone itself, push up to the mark, and sweep the frost in front of it. |
| The frost | From the room's seed, and **the same for both players**: each one's nth stone of an end crosses the same bands. So do the two opening stones, and the two of a pair of extra ones. |
| The shot clock | 10 s as before, after a second to read the ice. |
| Level | Up to two pairs of extra stones, then a draw. In the room's last round with the room itself level, up to four. |
| The opening stones | Neither phone is told of the other's until both have stopped, and the screen says who was nearer only once the server has. |

100 scripted matches of each:

| Players | Middle length | 9 in 10 within | Longest played | To extra stones | Drawn |
|---|---|---|---|---|---|
| casual v casual | 3:09 | 3:43 | 3:45 | 31 | 0 |
| club v club | 2:51 | 3:21 | 3:22 | 26 | 0 |
| expert v expert | 2:54 | 2:58 | 3:26 | 51 | 0 |
| club v casual | 3:00 | 3:33 | 3:34 | 21 | 0 |

The longest one can be is 7:59 (rev 1: 8:21). Between equal players neither seat had an edge (50, 46 and 47 of 100), nor had the first end's last stone (46, 53 and 46).
At most 2,405 messages in (143 billed requests) and 151 rows; a record is about 1,400 characters.

**The rival is drawn 0.4 to 0.5 s late**, on any line up to 150 ms there and back. Only what they do is: their aim, and their stone as it runs. It is never
seen to matter, because nobody plays while the other's stone runs; your turn begins as it comes to rest in your picture. Your own stone leaves on the
next frame.

Its screens, and every way they differ from the drawings: `docs/live/next-live/built/curl-champ.md`.

## Files

| | |
|---|---|
| Rules | `src/lib/live/games/curlchamp/game.ts`, `opener.ts`, `sheet.ts` (solo's step, and the count) |
| Every number on trial | `src/lib/live/games/curlchamp/tuning.ts` |
| Drawing and the hand | `src/lib/live/games/curlchamp/view.ts`, `control.ts` |
| Shared with Cue Ball | `src/lib/live/games/opener.ts` (who goes first), `turnsView.ts` (which moment to draw) |
| Check | `bun scripts/live-curlchamp-check.ts` |
| Try it | `bun scripts/live-curlchamp-play.ts` (`?bot=1`, `?lag=80`; `--shot --stones --ends --count --opener --skill --extras`) |
| Scripted players | `bun scripts/live-curlchamp-bots.ts [matches]`, and rev 2's `live-curlchamp-v2-bots.ts` |
| Rev 2's screen | `CurlChampLive.tsx`; what it draws `look.ts`, `table.renderer.ts`, `hall.tsx`; the finger `hand.ts`; the words `hud.ts`; the sounds `action.ts` |
| Rev 2 after the match | `match.ts` (the stored match read back), `after.tsx` (result and replay), `Story.tsx` |
| Rev 2 on a TV | `tv.ts`, `tvView.ts`, `sheetTv.renderer.ts`, `tvResult.tsx` |
| Rev 2's checks | `live-curlchamp-v2-check` (rules, frost, rev 1's stored run), `-feel-check`, `-screen-check`, `-tv-check` |

## Not built

Ranked. Everything else rev 1 was waiting for came with rev 2.
