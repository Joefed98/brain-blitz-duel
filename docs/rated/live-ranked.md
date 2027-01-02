# Live Ranked: the rules, and how it is switched

2 January 2027. A ranked match deals its games as it always has. When a game has a live form and both phones can play it, that game is played live, one
against the other. The rest of the match is today's. Off in the repo, and for named accounts only.

## The rules, and why

| | The rule | Why |
|---|---|---|
| **What a live game is worth** | One game, like any other. Best of 3 is still first to two | Ranked already counts games, not points. If live games weighed more, a match would turn on which games were dealt |
| **Its points** | Shown out of 200 beside the others. Rally is 40 a point, so 5–3 is 200 and 120. The winner never has fewer | The report reads the same all the way down. The points never decide the match: the live result does |
| **Draws** | None. Level when the time is up, and the next point wins | "You drew" after a real duel is flat, and a drawn game makes a best of 3 drag on. If nobody has won after another minute, it is level and counts for neither |
| **The decider** | The last game of a match is played like the others | Every live game already has to be won |
| **Who starts** | Drawn from the game's seed on the server. In Rally, whoever lost the last point is served to next | Nobody can pick, guess or refresh for it. The court is mirrored, so both players see themselves at the bottom |
| **Leave** | That game is lost in ten seconds. Twenty seconds after leaving, the match is lost, even when ahead | It costs the same as losing, so there is nothing to gain by it |
| **The line drops for a moment** | Ten seconds to come back. Play goes on without them. Both see the seconds | Pausing would let a player stop the game whenever they were losing |
| **The line is gone for good** | The game is the other player's at ten seconds, the match at twenty more, if they haven't come back to the room | The phone that stayed isn't left waiting. Nobody can tell a broken line from a pulled one, so both cost the same |
| **Never arrives** | Fifteen seconds, then the game goes to the one who is there. The other has twenty seconds to say they are here, and then plays on from one down | Losing a whole match to one slow start is too much. Saying so takes the page in front of them: a phone in a pocket is not a player |
| **Both gone** | Nobody scores the game. If both stay away, the match has no result | Nobody won it |
| **A poor connection** | Tried before the match: three quick answers from the live server, and a real line opened. Slower than 200 ms there and back, or no line: the match is today's, for both | The fair moment to find out is before anything counts. Neither player is told, because nothing has gone wrong |
| **A line that turns poor in the match** | Each move counts from when the server hears it. Both have the same short delay. A late move hurts only its sender, and is never made up | The rival gains nothing they can aim for, and a player can't gain by slowing their own line |
| **Our fault** | The live server doesn't answer, or the record doesn't replay: nobody scores that game, and the other games decide. If no game of the match was played, no result and no rating change | A player never pays for our mistake |

**Dropping on purpose to dodge a loss.** It never helps. The game is stored as lost at ten seconds, from the server's own record. Staying away loses the
match and the rating with it. Coming back late plays on from a game down.

**What the rating comes from.** The live server plays the only match that counts. When it ends, the app replays the record from the seed it dealt, and
stores only what the replay says. Then the match is rated once, as any match is. A phone never sends a score, a winner or a time.

**A game with no result** shows as Level, 0 and 0, in the report. It moves no rating: it is not a drawn game (`noResult`).

## From the search to the live game

1. **Accept or Decline** (`accept.md`). Nothing says yet whether the match will be live: a player who knew could turn down only the live ones.
2. **Both accept.** The last Accept makes the match, and only then is it dealt. Each phone goes on saying what it can play while the ring runs, and its
   word is good for twenty seconds, so a slow Accept is live all the same. If either phone has gone quiet, the match is today's.
3. **One declines, or the ring runs out.** No match, no room, nothing opened on the live server. The other goes back to searching and can be matched live
   with the next player. What a decline costs is the same whatever the match would have been.
4. **The tale of the tape** (`tape.md`), then the first game. When that is live, its fifteen seconds to arrive start with the game, not with the tape.

The rating for each game (`README.md`) takes a live game's result as the match does. One nobody scored counts for neither player there too.

## Which games

One list: `RANKED_LIVE_GAMES` in `src/lib/live/match/rankedGames.ts`. A game joins when a friendly room can already be dealt it (`docs/live/server-plan.md`,
section 22) and its id is added here, at the end.

| Game | In the list | Waits for |
|---|---|---|
| Rally | yes | |
| Puck Rush | no | Built for friendly rooms. Your yes, and a run through the checks below |
| The Storm | no | The same |
| Attack Blockzone | no | The same. Also the phone holds the seed, so a changed app would know every piece to come (`docs/live/server-plan.md` section 10) |
| Cue Ball, Curl Champ | no | Built for friendly rooms. Your answer 8 of 30 December keeps them out of ranked live, because a computer can aim for a player |
| Races | no | Being built on `claude/live-races-jan2` |
| The Divide and others | no | Being built on `claude/live-versus-jan2` |

The screens come with the game. What a ranked match says differently is in the shared kit (`src/lib/live/games/kit/`), so a game using the kit has nothing
to add. Before adding one, play it through `live-ranked-match-check` as Rally is, and check that it can't end level (`mustWin`).

## Before it opens to everyone

The list of accounts is what makes it safe now. `docs/live/server-plan.md` section 10 says what a changed app or a playing bot could gain, and asks for
three things before ranked live Rally or Puck Rush: a script that looks at stored matches for play no hand makes, flagged matches that move nobody's rating,
and a longer record before a new account plays live. **None of the three is built.** Don't open live Ranked past named accounts without them.

## Who gets it

All of these, or the match is today's:

1. The build has it: `JOULZ_LIVE_RANKED=1` with `JOULZ_LIVE_HOSTS=1` in front of the deploy. In the repo it is off (`src/config/liveRankedConfig.ts`).
2. The live server is on and its door is open (`docs/live/go-live.md`).
3. Ranked's own switch is open.
4. **Both** players are on the list.
5. Both phones said in the last twenty seconds that they can play it, having tried their line.

It is a match of two people. A recorded opponent, a tournament and a match of four or eight are never live.

## Switching it on

After live Rally is up for your friendly rooms (`docs/live/go-live.md`). Deploy the app with both words in front:

```bash
JOULZ_LIVE_HOSTS=1 JOULZ_LIVE_RANKED=1 bash scripts/deploy-local.sh <the secrets file>
```

The build must print `[live-ranked] live rounds in Ranked are in this build`. Then name two accounts by their usernames, and open it:

```bash
bun scripts/live-ranked.ts let <your username>
```

```bash
bun scripts/live-ranked.ts let <the other username>
```

```bash
bun scripts/live-ranked.ts open
```

Each asks for `joulz.uk` to be typed. `who` says how it stands and changes nothing.

**To find each other:** both search for the same kind of match at the same time. After eight seconds alone, a search takes a recorded opponent, and that
match is never live. Choose All arcade: Rally is one of its games and doesn't come up every time.

**The off switch.** The next match is today's. One being played goes on to its end:

```bash
bun scripts/live-ranked.ts stop
```

Or in Supabase, table `live_door`, set `ranked` to `FALSE`. Use this one first. Setting `open` to `FALSE` also stops live games inside matches being
played: nobody scores those.

## In the code

| | |
|---|---|
| The deal, the list, each phone's word | `src/lib/live/match/ranked.server.ts`, `rankedGames.ts`, `rankedWord.ts` |
| A match where nothing was played; back after missing the start | `src/lib/rated/rated.server.ts` (`nothingPlayed`, `stayAfterNoShow`), `src/components/rated/useLiveStay.ts` |
| What the screens say | `src/lib/live/match/rankedWords.ts`, `rankedRoom.ts`, and the kit's `Stage.tsx` and `Result.tsx` |
| Every ranked live game has a winner: the stamp `liveField.toWin` | `src/lib/live/field/round.ts`, read in `ticket.server.ts` |
| Database | `supabase/migrations/20270102150000_live_ranked.sql` |
| Checks | `live-ranked-check` (who gets it), `live-ranked-match-check` (whole matches at real sockets), `live-ranked-screen-check` (the screens) |
