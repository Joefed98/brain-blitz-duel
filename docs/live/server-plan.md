# The live server: games two players share

First written 24 December 2026 as stage 1's plan. Joe agreed all 14 of its recommendations the same day (section 7) and
asked for the server to be built with a handful of games. **Nothing is mounted, deployed or dealt**, and both switches are off.
Parallel rounds and every existing game are unchanged. Every number marked *trial* is for tuning.

**Building a game on it? Read "How to add a game" (section 9) first.** One session owns the framework and Rally. If your game
needs something the framework lacks, ask that session; don't edit its files.

**More than two players, or a TV?** Sections 12 to 15: a whole room on one field, the TV's show channel, the Worker's size, and
watching a last round.

## 1. What exists, and what Cloudflare needs

### 1.1 In the repo

| Piece | Where | What it does | Can it host a shared game? |
|---|---|---|---|
| Stage 3's live channels | `src/lib/live/` (on `main`) | Rivals' scores, ghosts, Follow and reactions over Supabase Realtime. Display only: the server never reads them. The last round is dark. | No. It passes messages between phones and runs no game. A room sends about 4 messages a second in total, and the whole project's budget is about 500 a second. One shared match needs about 40 in. |
| Wave 0's plan | PR 695, `docs/wave-0/plan.md` | One Durable Object a room game, on Cloudflare. Joe answered its questions on 13 Dec 2026. | It names a later "sim host" that runs the game itself (its 1.9). This stage builds that. |
| Wave 0's judge | PR 697, `src/lib/live/match/` | The signed ticket, the protocol, and a judge that follows each player's own Blockzone from their inputs. | No. It has one game a player and trusts each phone's clock within limits. Its ticket fits as it is. |
| Wave 0's Worker | PR 702, `workers/live/` (`joulz-live`) | The Durable Object: sleeping sockets, a journal, and a signed call that tells the app a round is over. | Its plumbing fits; its host doesn't. |
| Arcade engine | `src/lib/arcade/engine.ts` | 60 ticks a second, whole numbers, a seeded random stream, input logs that replay. | Yes. Shared games follow the same rules, with an input a seat on each tick. |

The three Wave 0 pull requests were joined to this work on 24 December, with their history, and are all on `main` now (30 December).
Nothing from them is deployed. What had to change to bring them in:

| Wave 0 file | Change |
|---|---|
| `src/lib/live/match/ticket.ts` | The only conflict. A ticket may carry a `field` part (decider, ranked, the room's slots), and a caller may allow the "watch" role. A Wave 0 ticket is unchanged. |
| `workers/live/src/sign.ts` | Moved to `src/lib/live/match/sign.ts`, because the app must check the same signature. The old path passes it on. |
| `workers/live/src/index.ts` | Two routes added: `/live/field/supported` and `/live/field/ws`. |
| `workers/live/src/object.ts` | Two settings added to the `Env` type. |
| `workers/live/wrangler.jsonc` | A second object, `LIVE_FIELD_MATCH`, its migration `v2`, and the switch `LIVE_FIELD: "off"`. |
| `workers/live/src/field.ts` | New here: the live match object. It was `workers/live-field/`, which is gone. |

The batch needed no change for them. Wave 0's judge, room, journal and settle code is as it was, and its five checks pass unedited.

### 1.2 Cloudflare plan and limits

Read on 24 December 2026 from Cloudflare's documentation source on GitHub (`cloudflare/cloudflare-docs`, branch
`production`), because this session's network blocks developers.cloudflare.com. The published pages are listed in section 8.

**The Workers Paid plan ($5 a month) is enough.** `docs/supabase-move/cloudflare-deploy.md` says the app already uses it.
Durable Objects also run on the Free plan, but its 100,000 requests a day is about 770 two-player matches, and past it they stop.

| What | Included each month (Paid) | Then |
|---|---|---|
| Durable Object requests. 20 incoming WebSocket messages count as 1; outgoing messages are free | 1 million | $0.15 a million |
| Duration, charged at 128 MB an object while it is awake | 400,000 GB-s | $12.50 a million GB-s |
| SQLite rows written (each `setAlarm` is one) | 50 million | $1.00 a million |
| SQLite rows read / storage | 25 billion / 5 GB-month | $0.001 a million / $0.20 a GB-month |

| Limit | Value | Here |
|---|---|---|
| Requests a second, one object | about 1,000 (soft) | 40 for 2 players, 320 for 16 |
| Memory / processor time a message | 128 MB / 30 s | one small game; about 75 ms for a whole match, on this session's machine |
| One stored row | 8 MB | about 230 KB at the end of a busy match |
| Objects | unlimited | one a match |

Three rules shape the design:

- An object with sleeping sockets, no timer and no work in hand is not billed for duration. One `setTimeout` breaks that.
- A deploy, a runtime update or a move closes every WebSocket, and there is no warning to act on. Phones must reconnect.
- An object lives where it was first made. `weur` asks for western Europe; it is a hint, not a promise.

## 2. The design

### 2.1 Where the game runs

**One Durable Object a match runs the only copy of the game that counts.** It is named `<room>:<game index>:<round>`. Both
phones run the same code to draw ahead of it, and neither phone's result is ever read.

**The boundary.** The framework knows nothing about any game, and a game knows nothing about sockets, storage or lag.

| Belongs to | Files | What it holds |
|---|---|---|
| The framework | `src/lib/live/field/host.ts` | The match: tickets, clock, input stream, settling, storing, restarts, leaving, watching, the record |
| | `field/phone.ts` | The phone's side: the settled game, the guess, the clock, pacing, and how far behind to draw the other player |
| | `field/protocol.ts`, `field/record.ts` | The messages, and the stored string with its replay |
| | `field/game.ts` | The contract a game fills in |
| | `field/boards.ts`, `field/turns.ts` | Helpers for two of the three shapes |
| | `field/games.ts` | The list of games: one line each |
| | `field/round.ts` | The stamp on a dealt round, and the stored grade |
| | `field/settle.ts`, `field/settle.server.ts` | The call that stores a match, and the app's side of it |
| | `field/ticket.server.ts` | Who gets a ticket, and on what terms |
| | `workers/live/src/field.ts` | Sockets, two stored rows, one alarm, the call to the app |
| Each game | `src/lib/live/games/<game>/` | Its sim, its numbers, its own drawing maths |

The alternatives:

| Alternative | Why not |
|---|---|
| Supabase Realtime | It runs no code between the phones. |
| One phone as host | That player has no lag and could cheat, and the match ends when they leave. |
| An always-on game server elsewhere | It works, but it is a second supplier, billed while empty, for games this small. |

### 2.2 Ticks and inputs

- **The server's clock decides the tick**, 60 a second from the moment both players are in, plus a 3 s count.
- **The game is settled 9 ticks (150 ms) behind real time** (*trial*). A phone dates each input with the tick it was made on.
  If it arrives inside the delay it counts on exactly that tick, whatever the line did.
- **A late input never changes a settled tick.** The game says what happens instead: only the newest position counts, on the
  next open tick ("latest": Rally, Puck Rush), or every press counts, one a tick in turn ("queue": boards and turns).
- **Phones send every 50 ms** in Rally (100 or 250 ms by default in the other shapes), moved or not, and a press goes at once. The server has no timer: those messages are what move it on.
- **The server answers at most every 30 ms** with the settled tick, its checksum and the inputs taken. It never sends
  positions: each phone plays the inputs itself. If a checksum ever differs, the phone asks for the match again.

**Tickets.** Each phone asks the app for its own once the round's play starts (`liveTicketFn`, off). Everything on it is read
from what is stored, so both players' terms are the same: the deal, the seats, the round's end, whether the room is ranked,
whether it is a decider (the last round, with the two level: on games won in ranked and Placings rooms, else on points),
whether the match must have a winner (every round of a ranked match, a knockout room or a Championship match), and
whether nobody may watch: the room's last round, except in a party room whose host hasn't turned that off (Joe, 25 December;
`src/lib/live/lastRound.ts`), and never in a rated or tournament room. For now it gives none to a watcher, and none in a room
of more than two.

### 2.3 Lag

The player's own paddle moves at once. The phone plays the settled game on to this moment with its own inputs, and draws that.

The hard part is the other player's return, which a phone learns about late. Drawn simply, the ball bounces off where their
paddle used to be and then jumps. So the ball is drawn at this moment near the player's own paddle, and slightly in the past
near the other one, sliding between the two. It looks a little slower going away and quicker coming back.

Measured with two scripted players, three matches a line, both phones. A jump is a drawn move over twice the ball's speed:

| Round trip | Jumps, drawn simply | Worst | Jumps, as built | Worst |
|---|---|---|---|---|
| 10 ms | 22 | 97 px | 3 | 29 px |
| 40 ms | 24 | 142 px | 1 | 24 px |
| 80 ms | 27 | 137 px | 0 | 23 px |
| 150 ms | 82 | 183 px | 0 | 25 px |

**The limit.** With a 150 ms delay and a send every 50 ms, a line is fully fair up to about 100 ms each way (200 ms round
trip). Past that, or when a line stalls for longer, the server settles that player's paddle where it last was. They can see a
return they made taken back, and the ball jump by up to about 190 px. The other player is never affected. A longer delay forgives more but
shows points later (decision 5). The score on screen always comes from the settled game, so no point shown is ever undone.

### 2.4 Drops, restarts and no-shows

| What happens | What the server does |
|---|---|
| A phone drops and returns | The match goes on, with that paddle where it was. On return it gets the whole match and carries on. |
| A phone is away or silent for 10 s | That player forfeits: the other wins, whatever the points. |
| Both have gone | No result, unless one of them had already won (section 17). The alarm does it, even if the object was asleep. |
| The server restarts | The match is stored every 2 s and at every point, before anyone hears of the point, and an input is stored before its phone is told it was taken. Both phones reconnect, and the match resumes from the stored tick after a 2 s count. At most 2 s of play is replayed, for both alike. |
| A player never arrives | After 15 s from the first arrival: void in a friendly room, a win for the other in ranked, where it also counts as leaving (section 17). The first arrival has 15 s from the round's start; after that the round ends with no result. |
| A player doesn't return after a restart | They have the same 10 s, then forfeit. |

Cloudflare holds a deploy back for up to 5 minutes by default while objects are busy, so most matches finish first.

### 2.5 Cheating

A phone sends dated paddle positions and nothing else. It can't claim a hit, a point or a result.

| Attempt | Answer |
|---|---|
| Forged, borrowed or expired ticket | Refused. The app signs a ticket for one seat of one match. |
| Changing the past, or inputs from the future | Settled ticks never change; a date is held to 6 ticks (100 ms) ahead at most. |
| Impossible positions, malformed messages, floods | Brought into range, refused, or the socket closed. |
| Causing lag on purpose | It only hurts the player who does it. |
| Backdating inside the 150 ms delay | Possible: a modified phone gains up to 150 ms of reaction time. A longer delay gives more. |
| A program that plays (an aimbot) | Not stopped. The ball is on screen, so a bot can follow it, and the paddle has no top speed (decision 9). The log is stored, so play can be examined. |

### 2.6 Storage and replay

When the match ends the server writes one string, replays it from the seed to prove it, stores it, and only then tells anyone:

```
seed | points | inputs | end tick | checksums | left
   7 | 5:3    | seat 1's log;seat 2's log | 3120 | 300:…,600:… |
```

`left` names a player who had gone when the server ended the match; it is empty for one played out. The rest is today's arcade
answer with a list of two in the middle fields, about 55,000 characters for a busy match (the round-answer limit is 800,000 and the replay limit 400,000).

### 2.7 The match as a round

**The deal.** A live round is an ordinary dealt puzzle, with its own type and seed, and a stamp: `liveField: { id, rev, rules }`
(`dealtLive` in `field/round.ts`, always given `LIVE_RULES`: `live-rules-check` looks). A puzzle without the stamp is an ordinary round, and none of this touches it. Nothing deals
the stamp yet.

**The attempt** (26 December; `docs/live/audit-fixes-dec26.md`, findings 1, 2, 3 and 9). When a live round's play opens, the app
writes one row, `live_attempts`: who plays in which seat, the terms, the deal and the deadlines. Every ticket and the result are held
to it, and the room waits for its decision. If no decision can come any more, the app ends the round with no result.

**The call.** The object's alarm posts the match to `/api/live/settle`, signed with the shared secret, until the app answers with a
signed receipt for that very record: after 30 seconds, then twice as long each time, to an hour. Until then nothing is erased. The app:

1. checks the signature, the time (5 minutes), and that the match is the attempt's, term for term;
2. replays the record on the seed it dealt itself. The result in the call is never used;
3. in one database transaction, writes the decision, every player's row and the room's move to its reveal. The same call again
   gets the same receipt and changes nothing; a different result for a decided round changes nothing and is kept;
4. keeps what it can't store in `live_quarantine`, for a person to look at. A void match has a decision and no rows.

**The two rows** hold the same record in `answer`. `score` is that seat's (see "The scores"), and `extra.live` holds the match's result, the
seats and the setup: with the stored puzzle, all a replay needs.

**The winner.** For a live round the match decides who won it: the round's place, position points, a ranked game won, a draft or
tournament game won, and the rating. Every other round ranks exactly as before (`src/lib/duel/roundRank.ts`).

**The scores** (Joe, 24 December). The match's winner is stored with the higher of the two scores and the loser with the lower,
in every live game (`liveScores` in `field/round.ts`). So in every scoring mode the winner never has fewer points. It matters when
a player leaves while ahead, in Blockzone when the player with more points goes out first, and in Cue Ball when the leader
loses on the black. A draw changes nothing. The record and `extra.live.points` stay as played, and `game.score(live, seat)` is
what a player scored themselves, so the result screen can say why the numbers moved.

**Level scores.** Knockout rooms and ranked groups place a round by its scores. When those are level the match breaks the tie
(`matchAhead` in `roundRank.ts`): a winner is ahead of a draw or a player without a match, and those are ahead of a loser. After
that each has its old rule, time and then the room's draw in a knockout, a shared place in a group. In a Total score room level
scores stay level.

**A phone can't answer a live round.** The app refuses it, so nothing a phone sends can take the place of the match.

**The address isn't there while live games are off** (`LIVE_FIELD_ENABLED`). Wave 0's own room object would post to the same
address one day; its call is a different kind, and this one refuses it. Whoever builds Wave 0's PR 3 adds it there.

## 3. Cost

From the prototype's own counts, for a full 60-second match. "At most" assumes Cloudflare bills the object for every second
of the match; sleeping sockets should make most of that free, but a busy match has not been billed yet.

| | 2 players (measured) | 16 on one field (worked out) |
|---|---|---|
| Messages in | 2,535 | about 20,300 |
| Billed requests | 135 | about 1,030 |
| Rows written | about 46 | about 48 |
| Duration, at most | 8.3 GB-s | 8.3 GB-s |
| **Cost, at most, past what's included** | **$0.00016** | **$0.0003** |

Cloudflare rounds each overage up to the next million.

| Two-player matches a month | Extra on the bill, at most |
|---|---|
| 7,500 | $0 (inside the plan) |
| 100,000 | about $14 |
| 1,000,000 | about $120 |

A room of 16 playing two-player matches is eight objects, so eight times the first column. Sixteen on one field sends every
phone every input. That is about 530 messages a second out: free, but its processor time must be measured before we promise it.
Racing would be the first game to need that. (Built and measured since, in section 12: 156 a second.)

## 4. The prototype: Rally live

`rallylive`, stamp `rallyLiveRev 1`, following the "Live proposal" (Trial) in `docs/gameplay/games/rally.md`:

- One mirrored court and one ball. Each player sees their own end at the bottom. Turning the match round and swapping the
  players gives exactly the same match, so neither end has an edge.
- Rally's own feel: where the ball meets the paddle sets the angle, and a swipe adds spin. It imports Rally's constants and
  changes none of them.
- Each return speeds the ball up by 7% to a cap; a point resets it. First to five, or ahead at 60 seconds. Level is a draw.
- No bumpers, gold or powers. Every number is in `src/lib/live/games/rally/tuning.ts`.

- In a decider, level at 60 seconds plays on and the next point wins. The speed cap comes off, so it can't last: still level
  after another minute is a draw after all, which took players who never miss at normal speed.

**The speed cap** went up from 3400 to 4600 on 24 December (Joe: raise it first). At 3400, even scripted players often ended 0-0 or
1-0. At 4600 they average 2.3 points a match and draw 1 in 12. Real players will differ.

## 5. Try it

This runs on your own computer, with no Cloudflare and no database:

```bash
bun scripts/live-rally-play.ts
```

Open the address it prints on two phones on the same Wi-Fi. Add `?bot=1` to play a scripted player and `?lag=80` to add 80 ms
of round trip. The page is a plain canvas for judging feel, not a design. To try other numbers, stop it and start it with
options (any wrong one prints the list):

```bash
bun scripts/live-rally-play.ts --cap=5200 --paddle=72 --delay=200
```

The checks:

- `bun scripts/live-field-check.ts` (about 5 s): the framework, with a toy game for each of the other two shapes.
- `bun scripts/live-rally-check.ts` (about 5 s): Rally live's rules, the standard proof, and the drawing.
- `bun scripts/live-field-worker-check.ts` (about 65 s): Rally live over real WebSockets in Cloudflare's own runtime, run locally, with
  a restart partway, someone watching, a match both players go quiet in, and the call to the app. The first run downloads wrangler.
- `bun scripts/live-settle-check.ts` (about 13 s): a match stored as a round of a room, on a local database with every
  migration; the refusals; the tickets; and every other round ranking as before.

## 6. What comes next (nothing starts without Joe)

The call that stores a match (step 3) is built and off. **What a live game still needs before players can have it:**

- the deal: a room, practice or ranked format that deals the stamp;
- the screens: the wait, the match, a player away, the reveal, and a replay that plays a live record. Today's reveal and
  replay read a Rally answer as a solo log, so they need the live case;
  the reveal also says why when the winner was given the higher score;
- making a challenge from a round's result: a live round must be refused, since nobody can play a match alone;
- who meets whom in a room of more than two, and tickets for the others to watch;
- the room's own rules for a quiet player: today's would mark a no-show as quiet, which is right, but it hasn't been tried;
- tries on two real phones, then on Cloudflare itself.

1. **Joe plays the prototype** and settles the numbers.
2. **Puck Rush live** on the same host. It adds a puck both players push, the first real test of disputed contact.
3. **The server goes up, dark.** Joined to Wave 0's Worker, with the app's ticket and the result call. Test accounts only.
4. **Rally and Puck Rush live as rounds**, behind the switch: a designed screen, reveal, replay viewer and rooms.
5. **Cue Ball and Curl Champ.** Turn-based, so the easiest on lag: the server plays a shot and both phones watch it.
6. **Blockzone versus**: built on this framework, off (`claude/live-blockzone-dec24`).
7. **Racing**, last. It has the most players on one field, and contact at speed is where lag shows most.

## 7. Decisions, all agreed

Joe said yes to all 14 recommendations on 24 December 2026. 1, 4 to 8, 10, 12 and 13 are built. 2 is section 11. 11 is Joe's playtest.

| # | Question | Recommendation |
|---|---|---|
| 1 | Wave 0's drafts (PRs 695, 697, 702): bring them in first, and should shared fields join that Worker? | Yes to both. One Worker, `joulz-live`, with a second kind of object. Done. |
| 2 | Cloudflare: confirm the Paid plan, add the route `joulz.uk/live/*` and the secret `LIVE_HMAC_KEY`, and set a billing alert or limit? | Yes, at step 3, not now. |
| 3 | Is live Rally its own game, or a way to play Rally? | A way to play Rally, with its own stamp. No new name or separate queue. |
| 4 | How does a live result become a score out of 200? | 40 a point, so first to five is 200. The match itself decides the winner, position points and ranked rounds won. |
| 5 | The settling delay | Keep 150 ms. Try `?lag=80` and `?lag=150` first. |
| 6 | A player who never arrives | Void in friendly rooms after 15 s; a win for the player who came in ranked, and the other has left. |
| 7 | A player who drops and stays away | Play on for 10 s, then they forfeit. |
| 8 | A server restart mid-match | Resume from the last stored moment (at most 2 s back), as built. |
| 9 | Give the paddle a top speed? | Not yet. Look at real logs first. It would limit bots a little, and fast honest swipes too. |
| 10 | Who gets the serve, and does the clock run between points? | The player who missed; yes. As built. |
| 11 | The rules' numbers: speed, growth, cap, paddle width, five points, 60 s | Joe's playtest. If rallies run too long, raise the cap first. |
| 12 | A draw in a decider | Next point wins. |
| 13 | Can others watch, and does "the final round is dark" apply? | The two players must see the field. Others can watch, but not in a room's last round (a party room shows it: Joe, 25 December). |
| 14 | Is Puck Rush next? | Yes. Its branch is `claude/live-puck-rush-dec24` (PR 887). |

## 8. Sources

Cloudflare documentation, read 24 December 2026 (see 1.2):

- Pricing: developers.cloudflare.com/durable-objects/platform/pricing/ and developers.cloudflare.com/workers/platform/pricing/
- Limits: developers.cloudflare.com/durable-objects/platform/limits/
- WebSockets and sleeping: developers.cloudflare.com/durable-objects/best-practices/websockets/
- Life of an object, shutdowns: developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/
- Where objects live: developers.cloudflare.com/durable-objects/reference/data-location/

## 9. How to add a game

**1. Pick the shape.** All three fill in the same contract, `FieldGame` in `src/lib/live/field/game.ts`.

| Shape | Games | Write | Lag |
|---|---|---|---|
| One field, real time | Rally, Puck Rush | `FieldGame` directly. Example: `games/rally/game.ts` | Both act on one thing, so the delay is short (Rally: 9 ticks) and drawing needs care (step 4) |
| Separate boards, effects between | Blockzone | `boardsGame({ … })`: your one-player board, and what it sends | An effect travels at least twice the delay. A player on a fair line never sees their own board corrected |
| Turns on one table | Cue Ball, Curl Champ | `turnsGame({ … })`: your table, when it rests, whose turn is next | Only the player at the table is heard. The helper keeps the shot clock |

`scripts/live-field-toys.ts` has a complete small game for each of the last two.

**2. Write the sim** in `src/lib/live/games/<game>/`. The arcade engine's rules hold: whole numbers, 60 ticks a second, no clock,
no `Math.random`, `step` never changes the state it is given. Reuse an existing game's functions by importing them; change
nothing in them. Things to know:

- `init(seed, setup)`: `setup` has the level and whether this is a **decider**. Level at the end of a decider must play on until
  the next point. `runTicks` includes that time.
  `setup.mustWin` is there in every round of a ranked or knockout match, whatever the room's score, and never in a friendly
  room. Read it only if your game's rules differ there. Blockzone's do (Joe, 24 December): level on everything is a draw among
  friends and plays on in ranked and knockout. A Category Cup match and an Arena duel count draws, so they don't have it.
- `standing(state)` is the match: the points, and who is ahead. Points may go down if your rules say so (a foul). Every change of points is stored before anyone hears of it.
- `score(result, seat)` is what a seat scored, a whole number from 0 to 200. The match decides the winner, not the score, and the
  framework gives the winner the higher of the two. You need no code for that.
- `sums(state)` lists every number that decides play. Leave one out and two copies can drift apart unseen.
- Anything one player may know and another may not never comes from the seed: section 24.
- Seats are 0 and 1. If the ends of the field differ, prove the turned match is the same match, as `live-rally-check` does.
- Leaving, no-shows, restarts and watching are not yours to handle.

**3. Register it**: one line in `src/lib/live/field/games.ts`, appended. Two games' branches meet there: keep both lines. It is the only framework file you touch. Tickets, storing the
match, and who won the round then work for your game with no more code.

**4. Draw it** from `FieldPhone` (`field/phone.ts`):

- `phone.frames(now)` gives the states up to this moment; the last is now, the player's own inputs included.
- Draw the player's own side at now. Draw the other player at `phone.time(now) - lag.lag(now)` (`FieldLag`), read with
  `phone.at(tick, now)`. One ball between two players needs both: see `games/rally/view.ts`.
- Show points from `phone.settled` only, and from `phone.done.result` at the end.
- `phone.seat` is -1 for someone watching. `phone.show([…])` sends something to look at that isn't an input, such as a cue as
  it is aimed; the other phone finds it in `phone.shown[seat]`.

**5. Prove it.** Write a bot (a `SimBot`, about 40 lines: `scripts/live-rally-bot.ts`) and a check named `scripts/live-<game>-check.ts`:

```ts
const check = checker("live-puckrush-check");
// your own rules, then:
await proveFieldGame(check, { game: puckRushLiveGame, bot: (seat, seed) => new PuckBot(seat, seed) });
check.report();
```

`proveFieldGame` plays full matches on lines from 10 to 240 ms, with tampering, dropped phones, two restarts, a player leaving, no-shows
and someone watching. Both phones, the server and the replay must agree every time. Your match must still be on 40 seconds in.

**6. Let Joe play it.** `scripts/live-play-server.ts` serves a page for two phones on the same Wi-Fi or a bot. `scripts/live-rally-play.ts` and
its `.client.ts` are the example, with the numbers as options.

**The Worker's size.** Every game goes into the one Worker, and Wave 0's `live-bundle-check` holds it to 250 source files and
500 KiB zipped (raised with Joe's yes, section 14, and again on 2 January). Keep a game's drawing and gestures out of what its sim imports.

## 10. Cheating in ranked

Written for Joe to decide from. **None of the options is built.**

### What nobody can do

Whatever the phone runs, it sends only inputs. It can't claim a point, a hit or a win, play the other seat, change a settled
tick, or send a result. The server plays the match, and the app replays it before storing it.

### What a tampered phone can gain

The player still plays, on a changed app.

| Gain | How | How much |
|---|---|---|
| Reacting late and dating it early | An input counts on the tick it is dated, up to the settling delay ago | Up to 150 ms in Rally and Puck Rush, 500 ms in Blockzone. In Rally that is worth most on fast balls. In Blockzone falling pieces make it worth little |
| Seeing the other player sooner | Their inputs are sent as they arrive; the real app draws them slightly late to look smooth | Under about 100 ms |
| **Knowing what is coming** | The phone is given the seed, so it can work out everything random in advance | **Blockzone: the whole order of pieces and every gap column, which is a real advantage.** Rally: where each serve goes, which is small. Puck Rush, Cue Ball, Curl Champ: whatever they draw at random. Bluff would give away every die on the table: section 24 |
| Aids on the screen | The app knows the sim, so it can draw where the ball will go | Large in Cue Ball and Curl Champ: a perfect aiming line. Moderate in Rally and Puck Rush |

### What a playing bot can gain

| Game | How strong |
|---|---|
| Cue Ball, Curl Champ | **The strongest case.** With the sim on the phone, a bot can try thousands of shots inside the shot clock and play the best. It would beat nearly anybody. |
| Blockzone | Strong. Programs that play falling blocks well are easy to find. |
| Rally, Puck Rush | Strong if it aims. Never missing isn't enough: a scripted player that only follows the ball perfectly took 5 matches and lost 5 against a person-like one (12 matches, two drawn). One that also aims was not measured, and would do better. |

This isn't new. The phone has the seed and the sim in today's ranked arcade rounds too. What is new is that a person sits on the
other side of it, and loses rating to it directly.

### The options

| Option | What it stops | Cost to build | Cost to run, and to honest players |
|---|---|---|---|
| **A. Look at the stored matches.** A script reads the records for play no hand makes: reaction times too short or too even, paths too straight, inputs always dated at the limit | Finds clumsy bots and steady backdating, afterwards. A careful bot gets past | Small to medium | Nothing. It will be wrong sometimes, so a person decides |
| **B. Use the flag ranked already has.** A flagged match moves nobody's rating | Undoes the harm once A finds it | Small | Nothing |
| **C. Keep the seed on the server.** It sends each piece, gap or serve only when it is due | All knowledge of what is coming | Medium. Built for hidden dice and cards: section 24. Blockzone's pieces are a separate decision | Nothing on a good line. On a slow one, a piece may show late |
| **D. A shorter settling delay in ranked** (100 ms) | A third of the backdating | Small | Players on slow lines have more returns taken back |
| **E. A top speed for the paddle** | Impossible jumps. A bot just stays under it | Small, with a new stamp | Limits fast honest swipes |
| **F. A longer record before ranked live play**: a verified account, placements, some friendly live matches first | Throwaway accounts | Small | New players wait |
| **G. Shot limits in turn games**: play Cue Ball and Curl Champ ranked as today's separate rounds only | Losing rating to a perfect shot-maker face to face | None | No ranked live turn games |
| **H. App checks** (Apple's and Google's proof that the app is unchanged) | Most changed apps | Large | It works in store apps only. A web page can't use it, and Joulz is a web app |

Nothing stops a program that watches the screen and moves the mouse. Every online game lives with that, and catches it by looking
at play.

### Recommendation

1. Open live games in friendly rooms first. Nothing is lost to a cheat there, and the stored matches show what honest play looks like.
2. Before ranked live Rally or Puck Rush: A, B and F.
3. Before ranked live Blockzone: C as well.
4. Cue Ball and Curl Champ: G, until A has been shown to work on them.
5. Not D or E: both cost honest players more than they cost a cheat.

## 11. When the server goes up: Joe's steps

They are a page of their own now, with the way back: `docs/live/go-live.md` (30 December 2026). It replaces the ten steps that stood here.

## 12. A whole room on one field

Built 24 December 2026, off. A second kind of match object holds 3 to 16 seats and any number of screens that only watch. The
two-seat games' files are unchanged and their checks pass as before. It is a separate object because most of the pair's rules
are wrong for a room: a pair waits for both, ends when one goes, and has one winner.

| File | What it is |
|---|---|
| `src/lib/live/crowd/game.ts` | What a game must be: `init`, a pure `step`, `standing`, `marks`. The stored record and its replay |
| `crowd/protocol.ts`, `host.ts`, `phone.ts` | Messages and ticket; the server's side; the phone's and the TV's side |
| `crowd/round.ts`, `games.server.ts`, `ticket.server.ts`, `settle.ts`, `settle.server.ts` | The app's side: the round's stamp (`crowdField`), tickets, storing |
| `workers/live/src/rooms.ts` | `LiveCrowdMatch`, the Cloudflare object. Switch `LIVE_CROWD`, off. The app's is `LIVE_CROWD_ENABLED`, off |
| `src/lib/live/games/sprint/race.ts` | Hundred Metres, the first game on it |

### The rules

All the times are trials.

| When | What happens |
|---|---|
| Before the start | It starts 3 s after everybody is in, or 6 s after the first came if at least two are there. One alone waits 15 s, then the round is void. In a ranked race they run it alone, and win |
| Somebody comes late or joins the room mid-round | They come in until the game's own cut-off (Hundred Metres: 5 s after GO). Their clock is everybody's. After that they watch |
| A phone drops | Nothing for 10 s: it comes back to its place. After 10 s silent its seat leaves the field and the match goes on. It can still come back in |
| Everybody goes | No result, unless somebody was already home (section 17) |
| The server restarts | It goes on from the last stored moment, at most 2 s back, once those who were in are back (or after 6 s) |
| A TV | It gets what the phones get, draws 0.4 s behind so that it never has to guess, and may say nothing after its ticket: a word closes it. It never delays a start |
| The last round | A TV gets no ticket (section 15 has the one exception) |
| Secrets | A room's game may have them, with one seat in turn and a call open to the others: section 24 |

One frame is written once and sent to everybody as it is, ten times a second at most. That is what keeps sixteen cheap. Every
phone checks its copy against the server's on each frame.

### Hundred Metres

It is the solo game's race walked a step at a time. `live-sprint-check` holds the two to the same time, distance, stumbles and
hurdles on 768 logs. So a runner's log is an ordinary Hundred Metres answer: the app grades and stores it as one, and
today's reveal, replay and race placing work on it. The solo game's file isn't changed and no old round is touched.

**First across the line wins the round** (Joe, 25 December 2026). Each stored result carries the finish time as the race's placing
fact (`src/lib/duel/placeRule.ts`), as an ordinary room's Hundred Metres does. So the reveal, the TV and a Placings room all go by
the line, also when several runners score 200. Two details:

- **The dip counts, and can win the race** (Joe, 25 December 2026). The time is the agreed one, with up to half a second off for a dip
  at the line. So a runner who dips well can beat one whose feet crossed just before. **The TV shows the final times** beside the
  scores, so the room can see why. Times that would read alike are shown to the thousandth. A runner short of the line has their metres.
- **If nobody gets home**, the round goes by score, which is the distance to about 77 cm. Two runners closer than that draw, though
  the TV shows one ahead.

### Scores follow the finishing order

Joe, 25 December 2026: nobody who finished behind may end the round with more points than someone ahead of them. Everybody is
graded on their own run. Then the server hands the scores out in finishing order: the highest to first, the next to second, and so on
(`crowd/scores.ts`). In finishing order, 200 200 200 197 197 197 195 197 becomes 200 200 200 197 197 197 197 195. It is the rule a two-seat match
has (`liveScores`), and it holds for every game played on one field.

- **How often it matters**: before it, 142 of 200 scripted races of eight mixed runners had somebody behind on more points, by 6 at most.
  Among eight good runners it never happened in 200.
- **A knock still costs time on the track**, as now: the runner slows. That is what people see.
- **A shared place shares a score**: the higher one.
- **Runners who don't get home** come after everybody who did, by distance. Their scores (130 at most) are always below a finisher's
  (150 at least), so nothing moves between the two.
- **Each runner's own score is kept** (`extra.crowd.own`). Where the order changed it, the reveal's parts have a row, "Finishing order",
  so they still add up.
- Solo and ordinary rounds don't change. No live race has ever been dealt, so it needs no stamp.

Faults costing time instead was turned down: the 20 points for hurdles and clean running would go, live and solo would score one run
differently, and good runners would still nearly all score 200.

The trial start, late entry and drop-out times stay until Joe has played it.

### What it costs, measured

Sixteen scripted runners and a TV, one 21-second match, in Cloudflare's own runtime on this machine (`live-crowd-worker-check`):

| | 16 runners and a TV |
|---|---|
| Messages in | 1,614 (77 a second), billed as 81 requests |
| Messages out | 3,260 (156 a second), free |
| To each screen | 2.7 KiB a second |
| Processor | about 2.9 s, or 14% of one core, nearly all of it sockets. The game's own work is 0.05 s |
| Rows written | 25, the largest 51 KiB |
| Duration, at most | 2.8 GB-s |
| **Cost, at most, past what's included** | **$0.00008** |

Section 3 guessed 530 messages a second out for sixteen. Sending one frame to everybody makes it 156.

### How to add a game to it

1. Write a `CrowdGame` in `src/lib/live/games/<game>/`: whole numbers only, a pure `step`, seats that are null until they enter. A
   seat can leave and come back. `marks` is what may never be shown and then taken back.
2. Add it to `crowd/games.ts`, and its app side to `games.server.ts`: what of the puzzle the ticket carries, and what a seat's
   play is worth. Hundred Metres stores each runner's own log. A game where players touch each other must store the whole
   record, because one seat's log means nothing alone.
3. Prove it with `scripts/live-crowd-sim.ts`: `playCrowd` and `proveCrowd` give it late phones, drops, restarts and a TV.
   `scripts/live-crowd-toy.ts` is a small example in which players do collide.

## 13. The show channel

Designed first, on 24 December 2026, then built as below. Off (`SHOW_CHANNEL_ENABLED` in the app, `LIVE_SHOW` in the Worker).

Today a TV asks the app for the whole room every 2 seconds, and gets live scores on a second connection to Supabase. A change
reaches the room's biggest screen up to 2 seconds late, and most of the asking brings nothing. The show channel is one
connection for the TV. Everything arrives on it as it happens.

### How it works

One Cloudflare object a room, `LiveShow`, in the same Worker. It has no rules of its own about what a TV may see: **the app
still builds the view**, with `buildTvView` and every rule in it. The object asks for it when there is a reason to, keeps the
last one, and sends it on when it has changed.

| | Who says it | What the object does |
|---|---|---|
| **The phase, places, scores, who has finished** | Each phone says "the room moved" when it sees it move or its own answer is in. The object also knows when the phase is due | Asks the app once, however many phones say it, and sends the TV the new view |
| **Live scores** | Each phone, at the rate it already sends to the race strip | Sends the TV the newest of each, twice a second at most, only while the app's view says live scores may be shown |
| **A room's match on one field** | The match object beside it | Points, places and finishes, once a second and at each finish |
| **How far through a puzzle** | Each phone, as its goal line moves | Joins them together, twice a second at most, and never loses the last. Only where the app says a TV may look on, and never in a game with live scores |
| **Moments** (a combo, a finish) | With the scores | Sends them on at once, under the same rule |
| **Reactions** | The phone, after the app has let the reaction through | Checks the code against the ones in that phone's ticket, one a second a player, never from a player the host has muted; sends it on at once |

**Why phones say "it moved" and not the app.** The app can't call the live Worker: Cloudflare doesn't let a Worker fetch a route
on its own zone without a binding. The Worker can call the app. A binding would change how the app is deployed, and about 30
places in the app write to a room. A phone's word is only ever a reason to look, so a tampered phone can't put anything on the
TV that way. It can fake its own live score, as it can on the race strip today; stored scores never come from here.

**Phones connect only while a TV is attached.** The room's heartbeat tells them. A room without a TV costs nothing.

**What the TV may show from it** (Joe, 25 December 2026):

- **A live score is what the phones report. A result never is.** Scores on a reveal, a result or a podium come from the app's view,
  which reads the stored ones, and the round's live scores are dropped as each player finishes.
- **A puzzle shows progress and no number.** The channel carries a share of the way, which the feed gives as `far`, 0 to 1. Draw a bar.
- **Reactions from players who have finished arrive while the others play**, and so do a pack's emotes (`emoteOf` draws the code).
  Those are marked `small`: keep them small, and never over the game. Somebody still playing can't send one.

### Sounds are never doubled

Joe, 25 December 2026: each sound once, keyed by its event, however many times the TV is told.

- **On the TV**, every sound for something that happened goes through one record (`src/lib/tv/tvOnce.ts`), under the round and the
  event. The channel, a poll, a view told twice, a line that came back or a start time put right can't sound it again. A new game in
  the same room starts afresh. A view older than the one on the screen is ignored, so the show never steps back. The channel's
  moments and reactions carry an id: play their sounds through the same record. `live-show-tv-check` tells a real TV page the same
  moment seven times over, by both ways, and counts one sound.
- **Between the TV and the phones**, a phone gives its room sounds to the TV as soon as the channel says the TV has sound. It never
  takes them back because a line dropped, since the TV may still be playing. It takes them back when the TV says its sound is off,
  or when the room's heartbeat says no TV has been seen for 40 seconds. So **a TV that is switched off leaves the room without
  those sounds for up to about 40 seconds**: silence was chosen over a doubled sound. Each phone's own game sounds go on.
- **One gap is left**: at the tap that turns the TV's sound on, a phone can be a moment behind (under a second on the channel, up to its next
  heartbeat without it), and a sound in that moment could play on both.

**What never goes on it**: answers; a picture of a live puzzle, or live points in one; anything live in a dark last round, or in a
rated or tournament room. The object drops what the app's view doesn't allow, whoever sends it.

### What a 45-minute show costs

A TV and twelve rounds, every one an arcade game with live scores, which is the most there can be. Counted by `live-show-check`,
which runs the real server, TV and phone code through a whole show on a simulated clock. The money is what Cloudflare would
charge past what the $5 plan includes, with the object awake the whole time.

| | 3 players | 8 players | 16 players | Today, any number |
|---|---|---|---|---|
| Asks to the app | 184 | 260 | 359 | about 1,350, and more at each hand-over |
| Database reads, about five an ask | 900 | 1,300 | 1,800 | 6,750 |
| Messages in, pings included | 4,100 | 10,400 | 20,400 | 0 |
| Billed for them as | 207 requests | 521 | 1,022 | 0 |
| **Cost, at most** | **$0.0042** | **$0.0043** | **$0.0044** | about $0.0004 |

So 1,000 shows a month cost about $4.40 at most, nearly all of it for being awake. The plan's included time covers about 1,180
shows if nothing else uses it. A second TV in the room adds almost nothing.

A change of phase reaches the TV about a quarter of a second after it happens. Today it takes up to two seconds.

### What a cheap TV must handle

A browser in a television is often years old, short of memory, and slow. So:

- **One connection and plain JSON.** Nothing newer than `WebSocket`, `JSON` and `setTimeout`.
- **One message every two seconds on average, and never more than eight in one.** A view is 4.7 KB for sixteen players and comes
  only when something has changed. The object joins scores together, so sixteen players cost the TV no more messages than three.
- **During a room's match on one field, about ten messages and 3 KiB a second**: the race itself on its own connection, and how it
  stands on this one (`live-show-worker-check`, sixteen runners).
- **Nothing to work out.** Places, ties and names come ready. The one exception is a room's match on one field, where the TV runs
  the game to draw it (section 12): Hundred Metres takes well under a millisecond a tick here. A cheap TV is untested.
- **It may fall behind.** Each view is whole and each score is the newest, so a TV that was busy skips to now.
- **It can miss anything.** No message depends on an earlier one.

### When the TV drops

1. The TV notices within 25 seconds even if nobody tells it: it sends a ping every 10 and expects an answer. A closed connection it
   notices at once.
2. It tries again after 1, 2, 4 and then every 8 seconds. From the first moment it also asks every 2 seconds as it does today, so the
   picture goes on. If the channel never works on that TV or network, it is today's TV.
3. When it is back it gets the whole view first. There is nothing to catch up on. It joins the show where the show is.
4. The object tells the phones at once: "no TV". They stay quiet until the heartbeat says so too (above). What else they should show
   while there is none is for the party screens; `readRoomTv` (`show/phoneShow.ts`) tells them. When the TV goes silent without
   closing, the object finds out after 25 seconds.
5. If the app stops answering the object, it lets the TV go after three tries, and the TV asks for itself.
6. If the object restarts, every connection drops and comes back the same way. It asks the app afresh. Nothing is stored in it that
   the room doesn't have.

### Where it is

| | |
|---|---|
| The rules | `src/lib/live/show/host.ts` |
| The object | `LiveShow` in `workers/live/src/rooms.ts`, at `/live/show/ws` |
| The app's answer, tickets and receipts | `show/app.server.ts`, at `/api/live/show` |
| The TV | `src/routes/tv.tsx`, and `show/tvFeed.ts`: scores, progress, race, moments and reactions for the TV's screens to draw |
| The phones | `show/phoneLine.ts` and `show/phoneShow.ts` |

The TV draws the phase and the live scores from it today. What the TV show draws besides is in [tv-show.md](tv-show.md). Moments and
reactions arrive and are kept, and nothing draws them yet.

**The games being played** (2 January 2027, for the TV show; `show/heldRuns.ts`, `pictured.ts`). In thirteen games a phone also says its own
inputs, about once a second (`pic`), and the object passes them on to televisions alone (`pics`), each only once everybody still playing has
passed that moment and that place. Only in a room that has the show. At most that is one more message a second from each player while they
play: sixteen players through twelve rounds of a minute send about 11,500 more, billed as some 580 requests. An object that doesn't know the
message drops it, and there are no pictures.

## 14. The Worker's size

Two limits are ours, held by `live-bundle-check`: fewer than 100 source files, and 200 KiB gzipped. **Joe raised them on
25 December 2026** from 60 and 100 KiB, which were set when the Worker held one judge. **Neither is Cloudflare's.** Theirs is
64 MiB before zipping and one second to start, on any plan.

| | Files | Gzipped |
|---|---|---|
| This branch | 59 | 74.7 KiB |
| With Puck Rush and Blockzone | 65 | 91.9 KiB |
| Our limit | under 100 | 200 KiB |

The second row is a scratch copy with both merged. It would have failed the old file limit.

| | Raise our limit | A second Worker |
|---|---|---|
| Cloudflare's bill | Nothing | Nothing by itself: calls between Workers aren't billed as requests |
| Work | Two lines | A second deploy, route, secret, set of switches and check |
| What it buys | Room for about ten more games | Deploying one doesn't restart the other's matches |
| What it costs later | The check catches a mistake a little later | Two things to deploy in step, for ever |

**Why the limit was raised and the Worker not split.** The other checks in that file stop what the limits were for:
a package, a screen, a server file or a timer getting in. A second Worker is worth it once deploys interrupt matches often enough to notice. The show channel
would be the first thing to move out.

## 15. Watching a room's last round

Nobody may watch a room's last round until the winner is shown. **A party room shows it, unless its host turns that off** (Joe, 25
December 2026: the TV needs its finale). A party room is one its host marks as such. All of it is off while
`PARTY_ROOMS_ON` (`src/config/partyRoomsConfig.ts`) is false: the server refuses a party room's settings, so no room is one.

- **How it is stored**: with the room's other settings, `party:room`, and `party:dark` if the host turned the last round off.
  Neither is carried to the host's next room.
- **What opens**: the TV's live scores and its place at the room's match, the race strip, and Follow for players who have finished.
  Racing's ghost cars stay off in every last round, as they are.
- **The last round's scores on the TV** (Joe, 25 December 2026): a party room that shows its last round has them on the results screen, with a
  race's final times beside them, as in any other round. The standings still wait for the winner's reveal. In every other room the
  TV says "Scores are in" there, and is sent the scores and times only from that reveal on. The reveal itself draws the podium, not the
  times. Phones hold the scores in every room. The last round's results screen lasts 3.5 seconds (8 in other rounds), a party room's too.
- **What never does**: a rated or tournament room, whatever its settings say.
- **Three places hold the rule**: the app (`src/lib/live/lastRound.ts`), the show channel through the app's answer, and the
  database (`supabase/migrations/20261224170000_party_last_round.sql`), so an altered phone can't get round it.
  `live-show-app-check` asks the old and new database rules the same questions, and only a party room's last round differs.

There is no switch for it on any screen yet. The two-seat games' tickets follow the same rule (section 2.2).

## 16. The player's line, and what may be dealt

26 December 2026 (`docs/live/audit-fixes-dec26.md`, finding 11).

**The line** (`src/lib/live/match/line.ts`; on a real page, `matchLine.browser.ts`) is a player's one connection to a match, for a pair or
a whole room. A game's screen gives it a `FieldPhone` or a `CrowdPhone` and draws what the phone knows.

| State | What the screen shows |
|---|---|
| `connecting` | Getting in |
| `live` | The match, or the wait for the others (the phone's own `phase` says which) |
| `lost` | Coming back. It tries after 0.2, 0.5, 1 and then every 2 seconds, and gives up on a silent connection after 2.5 |
| `hidden` | Nothing: the page isn't in view. It is silent, so the player's ten seconds run |
| `elsewhere` | "You're playing on another screen", with a button that calls `again()` |
| `pending` | The match is over and its result isn't stored yet. Never say who won |
| `settled` | `phone.done.kept` is the app's word: `stored`, `void` or `held` |
| `refused` | There is no match here for this player, and why |

**The gate** (`match/gate.ts`). `mayDealLive` is asked before a round is dealt live, because a stamped round can't be played any other way.
It says no unless all of these hold: the app's switches and the game's are on, this build has a player's screen for the game, the live server
answers that it is on and has that game at that version, the number of players fits, and every player's phone says it can play it.
**`LIVE_STAGES`, the list of games with a screen, holds Rally only while `LIVE_RALLY_ENABLED` is on**, and it is off on `main`. No other game can be
dealt until its own change adds its screen, its result and its replay there. The deal that asks it is section 18; Rally's screens are section 19.

**The rules stay put.** A live game names the solo rules it is made of (`CURL_SHEET_REV`, `CUE_BALL_POOL_REV`, Blockzone's own numbers), and
`scripts/fixtures/live-golden.json` holds a fixed match of every game at every level. A change to a solo game that would change a live one fails
`live-gate-check`: give the live game a new revision and keep the old one, and add the new one's runs with `--record`, which never changes a
recorded one. A game that plays one level only says so (`oneLevel`), and its rounds are dealt as Normal.

## 17. How a match ends: Joe's rules

26 December 2026 (`src/lib/live/match/rules.ts`; what Joe decided and how each is proved: `docs/live/audit-fixes-dec26.md`, "Joe's seven
rules"). They hold for a round whose stamp says `rules: 1`. One without it ends as it did before. The live server asks `liveNoResult` before it
says how a match ended, and the app asks again before it stores it.

- Everybody quiet: no result, unless somebody had already won. A game whose lead can become safe before the end says so with `won`.
- Ranked: a player who never played doesn't win on play. They win only when no rival came.
- Ranked: whoever never came loses, and counts as having pressed Leave (`noShowsLeft` in `attempt/attempt.server.ts`).

**A new rule is a new number.** Never change what `rules: 1` means once a room has been dealt it.

## 18. The deal: how a round comes to be played live

30 December 2026. Built and off. `scripts/live-deal-check.tsx` plays it from the lobby to the result, on the real Worker run locally.

1. **The phone's word** (`match/phoneWord.ts`). In a lobby, a phone asks the live server which games it runs, keeps those it has a screen for itself,
   and says them with its heartbeat. The phone asks, not the app's server: a Worker can't fetch a route of its own site.
2. **The room keeps it** in `live_phones` (service role only). A word older than 20 seconds counts for nothing.
3. **The deal** (`match/deal.server.ts`), once, in `startRoomFor`, after the room's puzzles are drawn from its seed. If the gate says yes, the round gets
   the live stamp and its clock. The seed and everything else stay, so both players have the same match and nobody has another one.
4. **Any doubt is the ordinary round**: a phone that is silent, late or old; a third player; a rated, tournament or format room; a challenge; a database
   that doesn't answer. All of it is in place before the first round, so a round never changes its kind later.
5. **The seat** (`match/seat.browser.ts`, `components/live/LiveRound.tsx`). In the round's puzzle phase the phone asks for its ticket, opens the line and
   gives both to the game's screen. It submits no answer: the live server hands the match to the app.
6. **The room waits** for the app's decision (`attempt/round.ts`), and its phones ask for the next step only when there may be one (`liveRoundDue`).
7. **No challenge** is made from a round played live, or from a room with one.

**A game becomes dealt when** its change adds it to both `LIVE_STAGES` and `LIVE_SCREENS` (`match/screens.ts`), with its result and its replay, behind a
switch of its own. While `LIVE_STAGES` is empty nothing in the list above runs, whatever the other switches say.

`LIVE_DEALS` has Rally, Cue Ball and Curl Champ for two and Hundred Metres for 3 to 16. Cue Ball and Curl Champ wait only for their
screens: `scripts/live-next-room-check.ts` plays each through a whole room. A Hundred Metres is never drawn in an ordinary room, so that
one waits for party rooms.

**The show channel** (section 13) needs no more code: the TV and the phones use it as soon as `SHOW_CHANNEL_ENABLED` and the server's `LIVE_SHOW` are on, and
the TV asks every 2 seconds as before when it isn't there. `scripts/live-show-room-check.ts` proves the whole of it with the app's real answers.

## 19. Rally live's screens

30 December 2026, from the mockups Joe passed as a first test (`docs/design/mockups-dec-2026/live-match`, second pass). `LIVE_RALLY_ENABLED`
(`src/config/liveRallyConfig.ts`) is off in the repo and on in a build made for hosts' rooms (section 20). Friendly rooms of two only.

| Part | File, in `src/lib/live/games/rally/` |
|---|---|
| The match: court, input, every state | `RallyLive.tsx`, and the kit's (section 22) |
| What it says, and when | `hud.ts` |
| The court as drawn, and the hits, points and sounds | `court.renderer.ts`, `action.ts` (sounds: `rallyLiveSounds` in `src/lib/fx/gameSounds.ts`) |
| Where everything is drawn at a moment | `view.ts` |
| The result and the replay, from the stored record | `after.tsx`, `match.ts`, `Story.tsx` |
| The intro's words and picture | `../../match/words.ts`, `Still.tsx` |

**The round.** Match found and the intro are the room's own, with the live game's words. Both Ready (or the intro's time) opens the match. The one
3-2-1 is on the court, on the server's clock, once both phones are there. "Round over" is the room's own. The result takes the reveal's place and
length. The replay lies over whatever the room shows next, until it is closed or the next round starts.

**How far behind the rival is.** Their paddle is drawn at the last moment the server has settled: 150 ms, plus the sending and half of each round trip.
Measured with scripted players: 0.21 s at a 20 ms round trip, 0.22 at 40, 0.24 at 80, 0.28 at 150; up to 0.40 for a moment on a line that stalls.

What hides it: the player's own end is drawn at this very moment, so a return flashes and sounds on the frame it is made; the ball slides between the
two moments as it crosses, and never moves more than 1.9 of its own steps in a frame; the rival's paddle is eased and has a top drawn speed; and
a return or point is sounded once, even if the server then puts it a tick later.

**Nobody's score is made on a phone.** The result reads the stored match; the score is `liveScores`, 40 a point and the winner the higher.
A match nobody can score (they never came, both gone, or kept to be looked at) says so, and stores nothing.

**Against the mockups.** `rally-live/compare-390-*.webp` has each mockup beside the built screen, `rally-live/built-375.webp` the sizes that weren't
drawn. What differs:

| Where | Mockup | Built, and why |
|---|---|---|
| The court's foot | On the bottom edge | 16 px above it, where the app ends every arcade court. It is exactly where an ordinary Rally's is |
| Waiting | The rival's half only | "You're in" on the player's half too. After a few seconds: the seconds the rival has, and "If they don't make it, nobody scores this round." |
| The 3-2-1 | After Match found | Once, on the live court, on the server's count. The room's own intro has none for a live round, or there would be two |
| The menu | Three dots across | Three dots down, the app's own |
| Try again | Shaded gold | The app's flat gold button |
| Match point for the rival | Not drawn | "Match point" with their name |
| 4-4 | Not drawn | "Next point wins", as in extra time |
| The header at 375 | Not drawn | The rival's score, lights and menu sit a little closer together |
| Result: the label | "Rated, game 1 of 3", "Points this game" | "Round 1 of 3", "Points this round" |
| Result: the line under the name | "Four points in a row in eight seconds." | Said only of a match where it happened; otherwise "First to five." and the like |
| Result: Continue | A gold button | "Round results in 9 s": a room moves on together |
| Result: a rival who never came | Not drawn | "Marlowe didn't connect. Nobody scores this round." |
| Replay | A share button | None: there is nothing yet that a shared live match could open |
| The intro | Not drawn | Rally's own screen with the live rules, a still of the live court and no level mark |
| A computer | Not drawn | One phone-wide column |

**The TV's view of the match** is section 21.

Checks: `live-rally-feel-check` (what is seen and heard, on simulated lines), `live-rally-screen-check` (the room's own screens in Chromium, at both
sizes), `live-rally-room-check` (a whole room, from the lobby to the final results, on a local database and the live Worker). None is a phone.

## 20. The door: live rounds on joulz.uk, for some hosts' rooms only

1 January 2027. Joe dropped the test address: he plays live games on joulz.uk, in rooms he hosts, and nobody else sees a change. Three things must all
say yes before a room is dealt a live round.

| | What it is | In the repo, and on joulz.uk today |
|---|---|---|
| The build | `JOULZ_LIVE_HOSTS=1` in front of the deploy turns on everything live as the app is built: the matches, the races, the tables, the party games, the kinds of room, Connect a TV, watching and the TV show (`FOR_HOSTS`, `vite.config.ts`). Not Ranked | Off. The files always say off |
| The live server | `LIVE_FIELD` on `joulz-live` | Off, and never put up |
| The door | One row, `public.live_door`: `open`, and the accounts in `hosts` (`match/door.server.ts`) | Shut, with nobody in it |

- **The host is what counts.** The room's host must be signed in and on the list. Whoever joins may be anybody.
- **Other rooms do nothing new.** A phone's heartbeat is answered with `live: true` only in such a room, and only then does it ask the live server anything.
  In every other room the deal, the screens and what is stored are what they were.
- **Any doubt is shut:** no row, no table, an error, or no answer.
- **The off switch is `open`.** It is asked at each deal, heartbeat and ticket, so it needs no deploy. A match being played keeps its line and is stored. A
  live round dealt but not begun gets no ticket, so it ends by itself and nobody scores it.
- **Written** only by `scripts/live-server.sh joulz.uk host | open | stop`, or by hand in Supabase. Phones can't read it.

`scripts/live-door-check.ts` proves it on a local database: the host's rooms, everybody else's, the switch in the middle of a room, and a build without it.

## 21. A live match on the room's TV

1 January 2027, from the recommended mockup, 9A, and the results 9-5 and 9-7 (`docs/design/mockups-dec-2026/live-match`). Any live game of two can have
one: it needs a line in `TV_GAMES` (`match/tvGames.ts`) with how its table is drawn for a TV. Rally has it.

1. **The TV is told** (`versus` in `src/lib/tv/tv.ts`) which live game the round is, while it is played and at its results.
2. **It asks for a ticket** (`tvWatchFn`) with the room's TV code. The ticket has no seat: the live server sends it the match and takes nothing from it.
3. **It draws only what is settled** (`field/watch.ts`): a moment both players' moves are known for, so nothing is guessed or taken back. That is a little
   behind the phones.
4. **If the line doesn't open,** the TV shows its usual screen for the round.

**Never shown:** a rated or tournament room's match, or a last round that is kept dark. The app gives no ticket for one and the live server refuses it too.

**Against the mockups** (`rally-live/tv-compare.webp`: mockup on the left, built on the right). What differs:

| Where | Mockup | Built, and why |
|---|---|---|
| Before the first serve | Not drawn | The court with "Starting in 3" on the captain's line |
| After a silence | Not drawn | "Carrying on in 2", the same way |
| The reveal, between the match and its results | Not drawn | The TV's own "round over" screen, as in every round |
| Long names | Not drawn | Smaller, on two lines. Nothing is under 28 px on a 1920 × 1080 TV |
| A room scored by places | Not drawn | No points are added to the stacks during play: they aren't known until the end |
| The very high totals of a long room | Not drawn | The slice a round adds is thin |

Checks: `live-tv-match-check` (the screens in Chromium at 1920 × 1080, from a simulated match) and the TV's part of `live-rally-room-check` (the app's
own answers and ticket, and the live Worker). Neither is a TV.

## 22. The kit: a live game's screens

2 January 2027. Every live game for two has the same screens round its own table, in `src/lib/live/games/kit/`. They are Rally's signed ones, taken out of
Rally, which now uses them too. **A game never draws these itself.**

| File | What it gives |
|---|---|
| `Stage.tsx` `LiveStage` | The header in its place, the wait, the 3-2-1, "Carrying on", the word of the moment, this phone's lost line, "another screen". `pairOf`: this player and the other |
| `hud.ts` `LiveHud` | What all of that says. A game extends it: `stage(...)`, then its own `say(...)`, then `finish(...)` |
| `Header.tsx` `LiveHeader` | 52 px: faces, names, scores. The game gives what is under each name (`Lights`) and the clock (`RingClock`) |
| `useTable.ts` `useTable` | The canvas and its frame loop |
| `Result.tsx` `LiveResultPage` | The result, and the page for a round with none |
| `Replay.tsx` `LiveReplayShell` | The replay: play, half speed, step, scrub, turn round |
| `useStored.ts` `useStored` | The stored match read back, for both |

`games/rally/` is the worked example: `RallyLive.tsx`, `hud.ts`, `after.tsx`, `tvView.ts`, `tvResult.tsx`.

**To have a game dealt**, one line in each, all under the game's own switch in `src/config/` (`false` in the repo):

1. `match/gate.ts` `LIVE_STAGES` and `match/screens.ts` `LIVE_SCREENS`, both by the switch. They must name the same games (`live-deal-check`).
2. `match/screens.ts` `LIVE_STILLS` (the intro's picture) and `LIVE_RESULTS`; `match/words.ts` `LIVE_WORDS`.
3. `match/tvGames.ts` `TV_GAMES` and `TV_RESULTS`. A game with a still must have its TV picture (`live-tv-match-check`).
4. `match/deal.server.ts` `LIVE_DEALS`: the puzzle type it is dealt from, and how many players.
5. `scripts/live-hosts/plugin.ts` `HOSTS_SWITCHES`: on in a build for Joe's rooms.

**To prove its screens:** a page like `scripts/live-rally-harness.tsx` (it gives `liveBenchPage` the two scripted players) and a check that opens it with
`startBench(entry)` and `openLive(...)` from `scripts/live-rally-bench.ts`. The live server runs in the page.

Every game in `scripts/live-rehearsal.ts` `TWO_SEAT` plays a whole room of two in `live-games-room-check`, and a real-time match on the Worker in
`live-rehearse-check`. A new game is a line there.

## 23. The attack: what good play sends

2 January 2027, Joe's choice: Trade (`attack/README.md`). `src/lib/live/games/kit/attack.ts` holds the rules, whole numbers and no clock, for any game:

- Good play sends at once. The next good play without a break in between sends one more.
- What is sent is warned for three seconds on the other player's own walls.
- The same good play takes off what is coming, oldest first. What is left over goes back.
- At most four land at once, then two seconds' rest. At most eight wait.
- Nothing sent ends a run by itself.

**A game supplies three things:** what good play is, what is sent, and how it is drawn arriving. `games/blockzone/trade.ts` (rows) and `games/storm/game.ts`
(lightning) are the two. The look they share is `kit/attackLook.renderer.ts`, `attackWords.ts`, `attackWatch.ts`, `AttackWord.tsx` and `attackSounds`.

**To hold a game to the rules,** add it to `ATTACK_USERS` (`scripts/live-attack-users.ts`): `live-attack-kit-check` plays whole matches of it, and fails for a game that uses
the kit and isn't there. `attackTarget` already picks who is hit in a room of 3 to 16. Both games are for two today; bigger rooms play the ordinary round.

## 24. Secrets: what one player knows and the others must not

Agreed by Joe on 26 December (that it is needed) and 30 December (this way of doing it). Built on 2 January, for two seats and for a whole room. No
game uses it yet: Bluff and Decoys are the first two that need it.

### Why the match couldn't do it before

- **The seed goes to every phone**, so a changed app could work out every die.
- **A room sends its state whole** to a phone that comes back, and to the TV.
- **A second seed of the same size isn't enough.** There are about four billion. A phone could try them all against its own dice, and
  then read everybody's.

### The idea

**The game never holds a secret.** Its state says "seat 3 has three dice, unseen". The server alone can work out what they are. It tells
seat 3 privately, and tells everybody when the cups come off, as part of the match, like a player's move. So the state is the same on the server,
on every phone, on a TV and in the replay.

### The rules

1. **The match key** is an HMAC-SHA-256 with `LIVE_HMAC_KEY`, over a label of its own and the match's terms (room, game index, round, game, rev, seed). It is stored
   nowhere. The app works it out again when it checks the match.
2. **One number at a time**: an HMAC with the match key over the hand, the seat and the number's place, drawn again rather than favouring any. One says
   nothing about another.
3. **The game asks, the server answers** (`src/lib/live/match/secrets.ts`; the drawing is `draw.ts`, which never goes to a phone):

   ```ts
   secrets: {
     held: (state) => [{ hand, seat, n: 3, of: 6 }], // what is hidden now, and whose
     opens: (state) => [/* the same shape */],        // what everybody is told on the very next tick
   }
   ```

   `step` is given the numbers as `opened`, in the order they were asked for. `pack: true` deals the hand from one pack, so no two seats have
   the same card. Seat -1 is nobody's: for chances of the game's own that the seed would give away.
4. **Dealt privately.** A phone gets its own in a message to it alone, and reads them at `phone.own`. They come again when it comes back, and after a restart.
5. **A reveal is stored before anybody hears of it.** A phone guessing ahead stops where a reveal is due: it can't guess it.
6. **Never sent or written down:** the match key, and anything not opened and not that phone's own. Not in a ticket, a frame, a log line or the record.
7. **A TV and anyone watching** are never told one privately.
8. **Wait a fixed time** between the call and `opens`, whatever the numbers are, so that the wait says nothing.
9. **Older games are untouched.** One with no secrets sends, stores and replays exactly the same bytes as before.

### For turns in a room

- **`counts(state, seat, input, made)`**: a press that doesn't count (somebody else's turn, an answer too soon) is dropped before the game and
  the record see it. `made` is the tick the player made it on.
- **`minds: true`**: `step` is told at once when a line goes quiet (`away`) and when it is heard again (`back`), so the game can pass a seat over and not wait
  the ten seconds until it leaves.

### When watching the field would give a player away

In Decoys the secret isn't a number but which figure on the field is somebody's. Everybody's state has the figures, and a press moves one of them. So a room's
game may have a **`view(state, seat)`**: the state as one seat may see it, with the rest left out (seat -1 is the TV). Then nobody is ever sent the
state, the seed or anybody's input. Each phone and the TV gets its own picture ten times a second, and draws between two of them (`phone.between(tick)`).

This goes one step past the method Joe approved, which covered dice only. It costs more: one picture written for each phone in place of one for
all, and nothing on the phone answers ahead of the server. Use it only where the field itself is the secret.

### What a game must look after

- Every chance that gives something away is asked for as a secret, with seat -1. Anything from the seed is known to all.
- `marks` and `standing` go out on the show channel, so nothing hidden may be in them, nor in an event a screen shows.
- Not with `sealed` (two seats), nor with `apart` (a room).
- `turnsGame` doesn't pass `opened` on: a game of turns for two with secrets writes the contract itself.

### Checking a finished match

The record has the players' inputs and the reveals, so it replays anywhere with no key. When the app stores a match it also draws every reveal again,
and holds the match back if one differs. After `LIVE_HMAC_KEY` is changed, matches not yet handed in are held back too, so run box C of
`go-live.md` first, as for any change of it.

### Proof

`live-secrets-check` and `live-secrets-room-check`, with three toy games to copy from in `scripts/live-secrets-toys.ts`: cups for two, cups for a room, and a hall of
look-alikes. They read every message to every phone and TV. They change another seat's numbers and hold this phone's messages to the same bytes. They drop
each phone, the TV and the server in every part of a hand. They look for the numbers from the seed and the ticket. And they hold the games without
secrets to the bytes they sent before.

**What it doesn't stop:** two people in one room telling each other, and a program that works out the odds. **Left out for now:** proof for players that the dice
were settled before the first bid, and hiding Blockzone's pieces, which is a separate decision (section 10).
