# Live Blockzone

Two games, one after the other, on the shared match server (`docs/live/server-plan.md`):

- **`blockzonelive@2`, Trade** (2 January 2027; Joe's order, `docs/live/attack/README.md`): what a friendly room of two is dealt
  in place of an ordinary Blockzone round, when it is let in. Its own switch (`src/lib/live/games/blockzone/switch.ts`) is off in
  the repo; only a build for the rooms Joe hosts turns it on. A bigger room plays the ordinary round.
- **`blockzonelive@1`** (24 December 2026): never dealt. It stays registered so its own records still play. Described below.

Blockzone itself, its stamps and its rounds are untouched. Every number is a *trial* until Joe has played it.

## Trade (rev 2)

- Two players, a well each, the same pieces in the same order from the seed. 90 seconds. Each well is Blockzone's own
  (blockfallRev 6, Normal); with nobody attacking it is Blockzone's own run.
- **Good play:** the piece that clears two, three or four rows at once is worth 1, 2 or 4 rows. A clear with the very next piece
  is worth one more, whatever it clears, for as long as the streak lasts. Rows a fall clears after the piece are worth points only.
- **The answer:** what a clear is worth first takes off the rows coming to the player who made it, oldest first. What is left goes
  to the other player.
- **The warning:** 3 seconds, on the player's own two walls. Then the rows come up as the next piece locks (at the latest 2
  seconds on): full but for one gap, the same gap for either player's nth landing.
- **The caps:** 4 rows at once, 2 seconds' rest between, 8 waiting at most. Rows that would lift a stack past the 17th row wait.
  So a hit never ends a run by itself: only the player's own piece can.
- **The end:** a full well loses at once. At 90 seconds more points win, then the lower stack (rows on their way counted), then
  it is a draw. In a round that must be settled, the last of a level room included, a level match plays on for up to 30 seconds
  and the next row cleared wins.
- **The score** is Blockzone's own points, 0 to 200, and the winner takes the higher of the two.
- The server settles 0.3 seconds behind real time. A press up to that late counts on the moment it was made.

### Between scripted players, 40 matches a pairing

| Pairing | Wins to the first | Full wells | Level on points, settled by the stack | Sent, cancelled, landed (each) | Points |
|---|---|---|---|---|---|
| Sharp against sharp | 22 (4 drawn) | 2 | 38 | 24.1, 13.9, 9.3 | 196, 195 |
| Sharp against steady | 40 | 1 | 0 | 20.2, 10.1, 9.4 | 200, 173 |
| Steady against steady | 21 | 0 | 3 | 11.2, 5.2, 5.5 | 150, 149 |
| Steady against slow | 40 | 0 | 0 | 9.8, 4.0, 5.4 | 146, 98 |
| Slow against slow | 18 | 0 | 1 | 8.2, 3.0, 4.8 | 94, 95 |

They are machines, so this is a guide only. The better player wins, and a hit hurts without ending the match. **Two sharp players
nearly always both reach 200**, so the lower stack decides them.

### What a phone draws

- This player's own well at this very moment. Every press is answered on the frame it is made.
- The rival's whole well in small in the header, a moment late (measured in `docs/live/next-live/built/blockzone.md`), so nothing
  they do is drawn before it has happened.
- Two players can clear at nearly the same moment. Then this phone may say a row was sent, and a moment later that it cancelled one:
  the rival's rows had set off first. The stored match is the one the server played.

### Files

| File | What |
|---|---|
| `trade.ts` | The rules |
| `tradeView.ts`, `tradeHud.ts`, `wells.renderer.ts`, `BlockzoneLive.tsx`, `hands.ts` | The screen: what is drawn, said and pressed |
| `tradeMatch.ts`, `RowsSent.tsx`, `after.tsx` | The stored match again: result and replay |
| `tvView.ts`, `tradeTv.ts`, `tvResult.tsx` | The room's TV |
| `../kit/attack.ts` | The attack's rules, the same for every game |
| `../kit/attackWatch.ts`, `attackLook.renderer.ts`, `attackWords.ts`, `AttackWord.tsx` | How an attack is seen, heard (`attackSounds`, `src/lib/fx/gameSounds.ts`) and said, the same for every game |

Checks: `live-blockzone-trade-check` (rules), `live-attack-kit-check` (the attack's), `live-blockzone-feel-check` (what is seen and
heard), `live-blockzone-screen-check` (the screens), `live-blockzone-tv-check` (the TV).

# Rev 1 (24 December 2026)

Never dealt. Its numbers are a record.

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
- At the buzzer more Blockzone points win. Level points, which includes both players on the 200 cap, go to the lower stack,
  with waiting rows counted as landed (Joe, 24 December 2026).
- **Level on both:** a draw in a friendly room. In a knockout or ranked match the next player to clear a row wins. Clears made
  by the buzzer are already in the comparison, so they don't count again. Both clearing
  on the same tick: more rows win, and the same number plays on. If nobody has cleared a row after 30 seconds more, it
  goes to points, then the lower stack, then it is a draw.
- The framework says which matches those are (`setup.mustWin`): every round of a ranked match, a knockout room or a Championship
  match. A Category Cup match and an Arena duel score a draw by their own rules, so there a level match is a draw. The room's
  own score doesn't matter, so the last round of a level friendly room is still a draw.
- **The score** is Blockzone's points, 0 to 200. The match decides the winner. When the round is stored, the framework gives the
  winner the higher of the two scores (`liveScores`), so a player who tops out while ahead on points gets the lower one.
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
| Extra time, ranked and knockout | 30 s at most | in `tuning.ts` |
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

Level on points and stacks is rare: of 60 matches a pairing, 7 between two sharp players, 2 sharp against steady, 1 between two
steady and 3 between two slow. Played as ranked matches, all 13 were won by the next row cleared, within 3.4 seconds.
