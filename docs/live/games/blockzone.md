# Blockzone versus (live)

Built 24 December 2026 on the shared match server (`docs/live/server-plan.md`). **Off:** its own switch
(`src/lib/live/games/blockzone/switch.ts`), the framework's and the Worker's are all off, no room, practice or rated game
offers it, and nothing in the app imports it. Blockzone itself, its stamps and its rounds are untouched. Every number is a
*trial* until Joe has played it.

## The match

- Two players, a well each, the same pieces in the same order from the seed. 90 seconds.
- Each well is Blockzone's own (blockfallRev 6, Normal: cascades, Hold, its kicks and points). With nobody attacking, it is
  Blockzone's own run, tick for tick. The one difference: reaching 200 doesn't end the match.
- Clearing rows sends rows to the other player. They wait in a queue both players can see for 3 seconds, then come up from
  the floor: full but for one gap, the same column for every row of one attack. The nth attack to land has the same gap for
  either player.
- A clear cancels rows waiting for the player who made it, oldest first, before anything is sent. What it cancels comes off
  what it sends. A clear on the last tick of the warning still counts.
- Rows due while a clear is playing out land when it is done. The falling piece rides up with the stack.
- A square pushed out of the top, or a blocked entry, is topped out: that player loses at once, whatever the points. Both on the
  same tick is a draw.
- At the buzzer more Blockzone points win (Joe, 24 December 2026). Level points go to the lower stack, with waiting rows counted
  as landed, then to more rows cleared. Level on all three is a draw.
- **Decider:** level at the buzzer plays on for up to 30 seconds, and the next row cleared wins.
- **The score** is Blockzone's points, 0 to 200. The match decides the winner, so a player who tops out loses even with the higher score.
- Every room level plays Normal, as Rally live does.

## Who decides

The server runs both wells from the two players' presses. A phone sends presses and nothing else: no rows, points or
outcome. The server settles half a second behind real time, so a press up to that late still counts on the moment it was
made. The 3 second warning hides that, so a player on a good line never sees their own well corrected. The rules refuse a
warning shorter than twice the settling delay.

## Files

| File | What |
|---|---|
| `src/lib/live/games/blockzone/tuning.ts` | Every number that shapes the feel |
| `src/lib/live/games/blockzone/game.ts` | The rules (`blockzonelive@1`, `BLOCKZONE_LIVE_REV`) |
| `src/lib/live/games/blockzone/view.renderer.ts` | What a phone draws: the player's well by Blockzone's own renderer, read only, with the other well in small and the rail of waiting rows |
| `src/lib/live/games/blockzone/hands.ts` | Blockzone's own gestures and keys |
| `src/lib/live/games/blockzone/switch.ts` | The switch |
| `scripts/live-blockzone-check.ts` | The check, with its rules in `live-blockzone-rules.ts` and its scripted player in `live-blockzone-bot.ts` |
| `scripts/live-blockzone-play.ts` | Try it by hand |

The rules fill in `FieldGame` themselves instead of using `boardsGame`: its effects are out of the receiving board's sight
until they land, and here that board shows and cancels them.

## Try it

```bash
bun scripts/live-blockzone-play.ts
```

Open the address it prints on two phones on the same Wi-Fi, or add `?bot=1` for a scripted player and `?lag=80` for a slower
line. Any number can be changed for a session, for example `--warn=2000 --four=5 --stack`. A wrong name prints them all.

## Tuning numbers (*trial*)

| Number | Now | Option |
|---|---|---|
| Rows sent by 1, 2, 3, 4 at once | 0, 1, 2, 4 | `--one` `--two` `--three` `--four` |
| Waiting rows cancelled by 1, 2, 3, 4 at once | 0, 1, 2, 4 | `--cancel-one` (the rest follow what they send) |
| Rows sent and cancelled by a cascade's rows | 0 | `--cascade` |
| Warning | 3 s | `--warn` (ms) |
| Match length | 90 s (the most) | `--seconds` |
| Fall speed | Blockzone Normal's | `--fall` (per cent; higher is slower) |
| Lock delay | 0.5 s | `--lock` (ms) |
| The buzzer | more points, then the lower stack | `--stack` (the lower stack, whatever the points) |
| Decider's extra time | 30 s at most | in `tuning.ts` |
| Settling delay | 0.5 s | in `tuning.ts` |

## The buzzer, measured

40 matches a pairing between scripted players, the same matches judged both ways. They are machines, so this is a guide only.

| Pairing | Ended by topping out | Wins to the first, lower stack | Wins to the first, Blockzone points |
|---|---|---|---|
| Sharp against steady | 5 | 31 of 40 | 34 of 40 |
| Steady against slow | 0 | 29 of 40 | 40 of 40 |
| Sharp against sharp | 6 | 24 of 40 (1 drawn) | 24 of 40 (1 drawn) |

Points are capped at 200, and two sharp players nearly always both get there: 34 of their 40 matches were level at 200 at the
buzzer, so the lower stack decided them. For sharp against steady it was 12 of 40, and for steady against slow none.

Between two sharp players 19 rows are sent and 12 land on each; between steady and slow, 2 and 2.
