# The live server: games on one shared field (stage 1)

24 December 2026. A plan and one prototype, Rally live. **Nothing here is mounted, deployed or dealt.** Both switches are
off, and the app imports none of it. Parallel rounds and every existing game are unchanged: this stage adds files only.

Decisions for Joe are in section 7. Every number marked *trial* is for tuning.

## 1. What exists, and what Cloudflare needs

### 1.1 In the repo

| Piece | Where | What it does | Can it host a shared game? |
|---|---|---|---|
| Stage 3's live channels | `src/lib/live/` (on `main`) | Rivals' scores, ghosts, Follow and reactions over Supabase Realtime. Display only: the server never reads them. The last round is dark. | No. It passes messages between phones and runs no game. A room sends about 4 messages a second in total, and the whole project's budget is about 500 a second. One shared match needs about 40 in. |
| Wave 0's plan | PR 695, `docs/wave-0/plan.md` | One Durable Object a room game, on Cloudflare. Joe answered its questions on 13 Dec 2026. | It names a later "sim host" that runs the game itself (its 1.9). This stage builds that. |
| Wave 0's judge | PR 697, `src/lib/live/match/` | The signed ticket, the protocol, and a judge that follows each player's own Blockzone from their inputs. | No. It has one game a player and trusts each phone's clock within limits. Its ticket fits as it is. |
| Wave 0's Worker | PR 702, `workers/live/` (`joulz-live`) | The Durable Object: sleeping sockets, a journal, and a signed call that tells the app a round is over. | Its plumbing fits; its host doesn't. |
| Arcade engine | `src/lib/arcade/engine.ts` | 60 ticks a second, whole numbers, a seeded random stream, input logs that replay. | Yes. Shared games follow the same rules, with an input a seat on each tick. |

The three Wave 0 pull requests are open drafts. They are on neither `main` nor the gameplay batch, and nothing from them
is deployed. No other Durable Object or WebSocket code is in the repo.

This branch carries `src/lib/live/match/ticket.ts` and `protocol.ts`, byte for byte from PR 697, so the two merge cleanly.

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

- `src/lib/live/field/host.ts` (`FieldHost`) holds every rule and has no Cloudflare code, so checks run it in Bun.
- `workers/live-field/src/object.ts` is plumbing: sockets, one stored row, one alarm.
- `src/lib/live/field/game.ts` is what a shared game must provide: `init`, `step` with an input a seat, `isOver`, `result`,
  and the numbers for a checksum. Puck Rush is a second entry in `games.ts`.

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
- **A late input never changes a settled tick.** The newest position takes effect on the next open tick. Rally and Puck Rush
  only need the newest position. A game with presses (Blockzone) will need late ones queued instead.
- **Phones send every 50 ms**, moved or not. The server has no timer: those messages are what move it on.
- **The server answers at most every 30 ms** with the settled tick, its checksum and the inputs taken. It never sends
  positions: each phone plays the inputs itself. If a checksum ever differs, the phone asks for the match again.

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
| A phone never returns | The match is played out without them (decision 7). |
| Both go quiet | Cloudflare puts the object to sleep; the clock runs on. The next message, or the alarm at the end, wakes it. |
| The server restarts | The match is stored every 2 s and at every point, before anyone hears of the point. Both phones reconnect, and the match resumes from the stored tick after a 2 s count. At most 2 s of play is replayed, for both alike. |
| A player never arrives | After 15 s the match is void and nothing is scored (decision 6). |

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
seed | points | inputs | end tick | checksums
   7 | 5:3    | seat 1's log;seat 2's log | 3120 | 300:…,600:…
```

It is today's arcade answer with a list of two in the middle fields, about 55,000 characters for a busy match (the round-answer limit is 800,000 and the replay limit 400,000).

- **Both players' `round_results` rows would hold the same string.** The grader replays it and reads that seat's points.
- The puzzle row would hold the seed and the stamp `rallyLiveRev: 1`, as every arcade round does.
- The result always comes from the replay. A changed string is flagged and scores what its inputs give.
- **Not built:** the call from the object to the app that writes those rows. Wave 0's signed, retried call (PR 702) does this
  job. Until then a finished match stays in the object for an hour and is erased. Tickets must expire sooner than that.

## 3. Cost

From the prototype's own counts, for a full 60-second match. "At most" assumes Cloudflare bills the object for every second
of the match; sleeping sockets should make most of that free, but a busy match has not been billed yet.

| | 2 players (measured) | 16 on one field (worked out) |
|---|---|---|
| Messages in | 2,535 | about 20,300 |
| Billed requests | 130 | about 1,030 |
| Rows written | 39 | about 40 |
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
Racing would be the first game to need that.

## 4. The prototype: Rally live

`rallylive`, stamp `rallyLiveRev 1`, following the "Live proposal" (Trial) in `docs/gameplay/games/rally.md`:

- One mirrored court and one ball. Each player sees their own end at the bottom. Turning the match round and swapping the
  players gives exactly the same match, so neither end has an edge.
- Rally's own feel: where the ball meets the paddle sets the angle, and a swipe adds spin. It imports Rally's constants and
  changes none of them.
- Each return speeds the ball up by 7% to a cap; a point resets it. First to five, or ahead at 60 seconds. Level is a draw.
- No bumpers, gold or powers. Every number is in `rallyLiveTuning.ts`.

**One thing to watch.** Steady scripted players reach the speed cap after about 14 returns and then rally on, so several
of their matches ended 0–0 or 1–0. Real players will differ, but the cap, the growth or the paddle may need to be harsher.

## 5. Try it

This runs on your own computer, with no Cloudflare and no database:

```bash
bun scripts/live-rally-play.ts
```

Open the address it prints on two phones on the same Wi-Fi. Add `?bot=1` to play a scripted player and `?lag=80` to add 80 ms
of round trip. The page is a plain canvas for judging feel, not a design.

The checks:

- `bun scripts/live-field-check.ts` (about 20 s): the rules, two scripted players on lines from 10 to 240 ms, unfair inputs,
  drops, restarts, tickets, the cost counts and the switches.
- `bun scripts/live-field-worker-check.ts` (about 65 s): the same match over real WebSockets in Cloudflare's own runtime, run
  locally, with a restart partway. Both players' records are the one the object stored. The first run downloads wrangler.

## 6. What comes next (nothing starts without Joe)

1. **Joe plays the prototype** and settles the numbers.
2. **Puck Rush live** on the same host. It adds a puck both players push, the first real test of disputed contact.
3. **The server goes up, dark.** Joined to Wave 0's Worker, with the app's ticket and the result call. Test accounts only.
4. **Rally and Puck Rush live as rounds**, behind the switch: a designed screen, reveal, replay viewer and rooms.
5. **Cue Ball and Curl Champ.** Turn-based, so the easiest on lag: the server plays a shot and both phones watch it.
6. **Blockzone effects**, on Wave 0's judge: two fields and attacks between them.
7. **Racing**, last. It has the most players on one field, and contact at speed is where lag shows most.

## 7. Decisions for Joe

| # | Question | Recommendation |
|---|---|---|
| 1 | Wave 0's drafts (PRs 695, 697, 702): bring them in first, and should shared fields join that Worker? | Yes to both. One Worker, `joulz-live`, with a second kind of object. `workers/live-field/` then goes away. |
| 2 | Cloudflare: confirm the Paid plan, add the route `joulz.uk/live/*` and the secret `LIVE_HMAC_KEY`, and set a billing alert or limit? | Yes, at step 3, not now. |
| 3 | Is live Rally its own game, or a way to play Rally? | A way to play Rally, with its own stamp. No new name or separate queue. |
| 4 | How does a live result become a score out of 200? | 40 a point, so first to five is 200. The match itself decides the winner, position points and ranked rounds won. |
| 5 | The settling delay | Keep 150 ms. Try `?lag=80` and `?lag=150` first. |
| 6 | A player who never arrives | Void in friendly rooms after 15 s; a win for the player who came in ranked. |
| 7 | A player who drops and stays away | Play on for 10 s, then they forfeit. The prototype plays on to the end. |
| 8 | A server restart mid-match | Resume from the last stored moment (at most 2 s back), as built. |
| 9 | Give the paddle a top speed? | Not yet. Look at real logs first. It would limit bots a little, and fast honest swipes too. |
| 10 | Who gets the serve, and does the clock run between points? | The player who missed; yes. As built. |
| 11 | The rules' numbers: speed, growth, cap, paddle width, five points, 60 s | Joe's playtest. If rallies run too long, raise the cap first. |
| 12 | A draw in a decider | Next point wins. Not built. |
| 13 | Can others watch, and does "the final round is dark" apply? | The two players must see the field. Others can watch, but not in a room's last round. |
| 14 | Is Puck Rush next? | Yes, once Rally feels right. |

## 8. Sources

Cloudflare documentation, read 24 December 2026 (see 1.2):

- Pricing: developers.cloudflare.com/durable-objects/platform/pricing/ and developers.cloudflare.com/workers/platform/pricing/
- Limits: developers.cloudflare.com/durable-objects/platform/limits/
- WebSockets and sleeping: developers.cloudflare.com/durable-objects/best-practices/websockets/
- Life of an object, shutdowns: developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/
- Where objects live: developers.cloudflare.com/durable-objects/reference/data-location/
