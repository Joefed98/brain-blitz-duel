# Puck Rush live

A live way to play Puck Rush, on the shared match server (`docs/live/server-plan.md`). The game 24 December 2026, its real screens 2 January 2027.
**Off:** its own switch is `LIVE_PUCK_RUSH_ENABLED` in `src/config/livePuckRushConfig.ts`, and the live server's switches are
off too. Nothing is deployed. A build made for the rooms Joe hosts (`scripts/live-hosts/plugin.ts`) turns it on for those rooms
alone. Puck Rush itself plays and looks exactly as it did.

## The screens

Built from the sheets in `docs/live/next-live/`, on the kit in `src/lib/live/games/kit/`. What was built beside what was drawn,
with every difference and the measured delay, is in `docs/live/next-live/built/puck-rush.md`.

## The game

Id `puckrushlive`, stamp `puckRushLiveRev 1`, from "Live" (Trial) in `docs/gameplay/games/puckrush.md`.

- Two players, one table, one puck, a goal at each end. Each player sees their own end at the bottom.
- The stick follows the thumb. A strike is exactly solo Puck Rush's (`puckRev 3`), tick for tick, below the puck's top speed.
- First to five goals, or ahead at 60 seconds. Level is a draw; in a decider the next goal wins, for up to a minute more.
- The player who conceded gets the next puck. The clock runs on. An own goal counts.
- A puck kept in one half for 7 seconds goes to the other player, so nobody can sit on a lead.
- 40 points a goal, so five goals are 200. The match decides the winner, not the score. The server stores the winner with the higher
  of the two scores, which only matters when a player leaves while ahead (server-plan.md 2.7).

Turning the match round and swapping the players gives exactly the same match, so neither end has an edge.

## Lag

The server, the inputs and the 150 ms settling delay are Rally live's. One rule is Puck Rush's own: **a stick stops where it
can just touch a puck on halfway, so the two sticks can never reach the same puck.** No strike is ever disputed.

So in a player's own half the puck is drawn at this very moment, because nobody else can touch it. In the other half it is
drawn as late as the other player's news. Between the two it falls behind and catches up at set rates.

`live-puck-rush-check` measures it on ten matches, on round trips of 10, 40, 80 and 150 ms, both phones. A jump is a drawn
move of over twice the puck's top speed:

| | Jumps | Worst (the table is 3.6 long) |
|---|---|---|
| Drawn simply | 717 | 1.66 |
| As built | 2 | 0.27 |

At a player's own hard strikes the puck was drawn on time at least half the time; one strike in twenty came with it drawn 5
or more ticks (about 90 ms) late. As with Rally, a line that stalls for longer than the delay can still take a strike back.

## Try it

```bash
bun scripts/live-puck-rush-play.ts
```

Open the address it prints on two phones on the same Wi-Fi. Add `?bot=1` for a scripted player and `?lag=80` for a slower
line. Any wrong option prints the list of options:

```bash
bun scripts/live-puck-rush-play.ts --puck=0.12 --hold=5 --goals=3
```

## Files

| File | What it holds |
|---|---|
| `src/lib/live/games/puckrush/tuning.ts` | Every number that shapes the feel |
| `…/game.ts` | The rules |
| `…/view.ts` | What a phone draws, and when |
| `…/action.ts`, `hud.ts` | What each frame sets off (strikes, goals, sounds), and the header's and the plate's words |
| `…/picture.renderer.ts` | The 2D table, the count on a puck kept too long, and where a touch puts the stick |
| `…/PuckRushLive.tsx`, `Still.tsx` | The screen, and the table behind the intro |
| `…/after.tsx`, `match.ts` | The result and the replay, from the stored record alone |
| `…/tv.ts`, `tvView.ts`, `tableTv.renderer.ts`, `tvResult.tsx` | The TV |
| `scripts/live-puck-rush-feel-check.ts` | What a player sees and hears, and how late the rival is drawn (about 5 s) |
| `scripts/live-puck-rush-screen-check.ts` | Every drawn state in Chromium at both phone sizes, in four parts |
| `scripts/live-puck-rush-harness.tsx`, `live-puck-rush-bench.ts` | The page and the room behind it |
| `scripts/live-puck-rush-check.ts` | The check (about 7 s) |
| `scripts/live-puck-rush-bot.ts` | The scripted player |
| `scripts/live-puck-rush-play.ts`, `.client.ts` | The page for two phones |
