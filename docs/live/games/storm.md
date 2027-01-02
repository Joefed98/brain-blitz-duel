# The Storm for two (live)

Built 2 January 2027 on the shared match server (`docs/live/server-plan.md`) and the shared attack rules
(`src/lib/live/games/kit/attack.ts`). **Off:** `LIVE_STORM_ENABLED` (`src/config/liveStormConfig.ts`) is off, so no round is
dealt it. The Storm itself, its stamps and its rounds are untouched. Every number is a *trial* until Joe has played it.

## The match

- Two players, each in their own arena, in the identical three storms from the seed: The Storm's own run (stormRev 3, Normal), 90
  seconds, two hits a storm, thirty gold. With nobody attacking it is Practice's run, tick for tick, and its score.
- **Good play.** Most gold lies where a strike is about to fall. Taking that gold sends one strike; taking the next such gold too,
  without missing one or being hit, adds one more. It counts as the storm's strike falls there, for both players on the same
  tick, so being a split second quicker to the same gold makes no difference. Gold in the calm sends nothing and breaks nothing.
- **Sent.** Lightning columns, 40 px wide, from the top of the other arena to the bottom. They show on the walls for three seconds.
  The same gold takes off what is coming, oldest first, before it sends. At most eight wait, and at most four land at once.
- **Landing.** Each column is marked in the sender's colour for 0.9 s, then strikes for about a quarter of a second. They land only
  when none of the storm's walls, sweeps, closing rings or lanes is dangerous near then, and wait for a gap otherwise. Their places
  come from the seed, never from where the player is.
- **Never fatal by itself.** A sent strike costs a hit, but never the last one of a storm: with one hit left it only ends the
  streak. It can touch a player once each time. Only the storm itself can knock anybody out.
- **Out.** Knocked out of a storm, a player sits out the rest of it and is back with the next, as in Practice. What was still
  coming to them is gone, and nothing is sent to them, or counted as sent, until they are back. Out of the last storm, they watch the other.
- **The score** is The Storm's own points, 0 to 200; attacks give none. More points win, then lasting longer, then it is a draw.
  `liveScores` gives the winner the higher of the two.
- Every room level plays Normal.

## Who decides

The server runs both arenas from the two players' drags, a quarter of a second behind real time. A phone sends where its spark
is aimed and nothing else. The three seconds of warning hide that quarter of a second: on a good line no player's own arena is
ever corrected.

## What was measured (live-storm-check, live-storm-feel-check)

| | |
|---|---|
| A way out | 351 volleys on 30 storms: of 998,704 places the storm alone could be outlasted from, none was lost as the strikes were marked, and none half a second before they struck |
| Two sharp players | each sent 24.5, took off 14.0, had 9.5 land, was hit by 0.1; won 5, lost 5, drew 2 |
| The better player | won 11, 10 and 11 of 12 against the next kind down |
| The server's work | 5 to 8 µs a tick |
| The rival's spark | drawn 0.31 to 0.38 s behind, on lines of 20 to 150 ms there and back |

A scripted player who sees every mark is almost never hit by one. For them the strikes cost room and attention, not hits. How
often people are hit is for a phone to say: `width`, `mark` and `worth` in `tuning.ts` are the numbers to turn.

## Files

| File | What |
|---|---|
| `src/lib/live/games/storm/tuning.ts` | Every number that shapes the attack |
| `src/lib/live/games/storm/game.ts` | The rules (`stormlive@1`) |
| `src/lib/live/games/storm/{view,action,hud}.ts` | Where things are drawn, what is heard, what is said |
| `src/lib/live/games/storm/arena.renderer.ts` | The arena: Practice's own drawing with the strikes and the rival's spark over it, and the kit's walls, flights and words (`attackLook.renderer.ts`, `attackWords.ts`) |
| `src/lib/live/games/storm/StormLive.tsx` | The screen |
| `src/lib/live/games/storm/{match,Story,after}` | The result and the replay |
| `src/lib/live/games/storm/{tv,tvView,tvResult}` | The TV |
| `scripts/live-storm-{check,feel-check,screen-check}.ts` | The checks |
| `scripts/live-storm-sheets.ts` | Every state, as pictures (`docs/live/next-live/built/storm.md`) |
