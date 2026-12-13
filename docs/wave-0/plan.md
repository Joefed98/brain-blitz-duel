# Wave 0: the live match server (plan)

13 Dec 2026. Plan only: nothing under `src/` or `supabase/` changes in this PR. Written from `main` at 754c5240 after
reading CLAUDE.md, `src/lib/arcade/engine.ts`, `src/lib/arcade/blockfall.ts`, `src/lib/duel/arcadeRun.ts`,
`src/lib/duel/blockfall.ts`, `src/lib/duel/grade.ts` (Blockzone's case), `submitAnswerFn` and `advancePhaseFn` in
`src/lib/duel/duel.functions.ts`, `src/lib/round/` (receipt, trust, window), `src/components/puzzles/ArcadeCanvasStage.tsx`
(the sim loop), `useDuel`, `src/lib/rated/` (`rated.server.ts`, `matchmaking.ts`, `timeline.server.ts`,
`ghostTrack.server.ts`), `docs/rated/matchmaking-interface.md`, `src/lib/live/` and `docs/live/README.md` (stage 3's
display-only live channels and Follow), and `docs/supabase-move/` (the Cloudflare deploy).

**The goal** (Joe's master plan): a small program runs per live match on Cloudflare. Phones stream their inputs as they
play instead of sending the whole log at the end. Because arcade games are deterministic, the server runs both players'
games live and judges moment by moment; it is still the judge. It must later carry Versus attacks, Party games on the TV
with phones as controllers, spectating and a live event feed. It is proven first in Blockzone, 1v1, with no attacks.

**In one paragraph.** One Cloudflare Durable Object per live room game, in a small separate Worker (`joulz-live`) that bundles
only the arcade engine and the game's sim. Each phone keeps playing its own sim exactly as today and streams its inputs to
the object ten times a second. The object runs each player's sim from the same seed, step for step, holds every phone to
the wall clock (time no longer stops when a phone pauses or hides), and at the end writes the run back through today's
grading as an answer string in today's exact format. Grading, replays, reveals, ratings and every stored row read it
unchanged. It ships first in **shadow mode** (the phone still submits as today; the object only judges and compares),
then in **judge mode** (the object submits).

---

## 1. The design

### 1.1 What exists today, and what changes

Today a room's arcade round works like this (`ArcadeCanvasStage`, `arcadeRun.ts`, `submitAnswerFn`):

1. The phone runs the sim on its own `requestAnimationFrame` clock, at most 12 catch-up ticks a frame
   (`MAX_CATCH_UP_TICKS`). It records each input on the tick it applied (`recordInput`: at most one event a tick,
   strictly increasing ticks, clamped to the game's `inputRanges`) and a checkpoint every 300 ticks.
2. When the run ends it sends one answer, `seed|claimedScore|events|endTick|checkpoints`.
3. The server replays the events on the **stored** seed, compares checkpoints, and stores its own score
   (`replayBlockfallRun`, `grade.ts`, `insertRoundResult`).

What the phone can still do today, and what the live server is for:

- **Time is the phone's.** The sim stops while the page is hidden (`arenaFrame` draws nothing while hidden), and a
  phone can run its sim slowly. In Blockzone that is more time to think for every piece. The wall-clock trial
  (`src/lib/round/wallClock.ts`) only logs runs that arrive late; it never flags them.
- **Nothing is judged until the end**, so nothing live can depend on the server's view of a game: no attacks on a
  rival, no trustworthy live feed, no spectating that isn't the player's own phone relaying (stage 3's Follow, which is
  display only by design).
- Stage 3's live channels run on Supabase Realtime, budgeted at ~500 messages a second for the whole project
  (`src/lib/live/budget.ts`). Streaming every player's inputs ten times a second through it would fill that budget at
  about 25 games. The server also can't run code on a Realtime channel.

What stays exactly as it is: the sims, the engine, the stored answer format, `gradeAnswer` / `gradeRoomAnswer`, the
room's phases and timers, the rated flow (matchmaking, departures, settling), ratings, replays, reveals.

### 1.2 Where it runs: Durable Objects, and the alternatives

| Option | For | Against | Verdict |
|---|---|---|---|
| **Cloudflare Durable Objects** in a separate small Worker | Same host and account as the app (Workers Paid, already paid). One object per game: a single thread with its own memory and storage, addressable by name (`<room id>:<round>`), placed near the first caller. WebSockets with the hibernation API. Runs our own TypeScript sims unchanged (same V8 as the phones' engines, integer maths only). Scales to zero. | A second deploy target. Objects restart on every deploy of their Worker (we must rebuild state). Billed by wall time while busy (128 MB an object). | **Recommended.** |
| Durable Objects inside the main `joulz` Worker | One deploy. | The Worker is built by nitro (`cloudflare-module` preset); exporting a Durable Object class through it means custom nitro entry work, and the object would load in a 25 MB, 468-module bundle (`docs/supabase-move/cloudflare-deploy.md`). Every app deploy (several a day) would restart every live game. | No. Keep the live Worker small and deployed only when its own code changes. |
| Supabase Realtime plus Edge Functions | Already used for stage 3's display channels. | No long-lived compute: nothing can run two sims live. ~500 messages a second for the project. | No. Stage 3's channels stay for display. |
| A game server on a VM (Fly.io, Hetzner; Node, or a framework like Colyseus) | Cheaper per CPU at large scale; full control. | A new host, its own ops, scaling, regions, certificates and secrets; nobody to run it. | Not now. The object code stays portable (pure judge, thin Worker shell), so moving later is possible. |
| Cloudflare Containers | Any runtime. | Heavier, slower to start, priced per instance; nothing here needs a container. | No. |

**The live Worker.** `workers/live/` (new top-level folder, its own `wrangler.toml`), deployed by its own job in the
deploy workflow only when `workers/live/**` or the files it bundles change. It bundles `src/lib/arcade/engine.ts`, the
game's sim (for Blockzone: `blockfall.ts`, `retroLevels.ts`, `overcharge.ts`, `arcadeStandard.ts`, `scoreBands.ts`,
`cards/cards.ts`'s `hashInts`) and the pure judge from `src/lib/live/match/` (section 5). A check proves it imports no
React, Supabase or server module, and holds a size budget.

**Placement.** London players: the object is created with `locationHint: "weur"`, next to the London Supabase project.

**One object per room game, not per round.** Its name is `<room id>:<game index>` (Play again starts a new game
index, so a new object). Each phone opens one socket for the whole room; rounds that aren't live games just don't use it.
Spectators, the TV, presence and the event feed all need room scope later, so this is the shape that lasts.

**Second opinion.** No architect helper is set up in `.claude/agents` on main, so the Plan agent reviewed this section
against the code. Its findings are folded in: the server-owned time base (1.5), the phone applying the same floor
(1.5), "acknowledged means stored" (1.6), fallback as a way round the judge (1.8, question 4), the settle race (1.7),
version skew (1.3), one object per room game (above), a separate lane for server events (1.9) and roles in the protocol
from day one (1.4).

**Addressing.** Phones reach it on the app's own domain, `https://joulz.uk/live/*`, a Worker route sending that path to
`joulz-live` (no new hostname, certificate or CORS). The route is a one-time dashboard step for Joe (question 5).

### 1.3 Who may connect: the ticket

1. A seated player in a live round calls `liveTicketFn({ roomId, round })` on the main app (normal Supabase auth,
   `requireParticipant`, not left). It answers `{ url, ticket }`.
2. The ticket is `base64url(json).hmac`, HMAC-SHA-256 with a secret both Workers hold (`LIVE_HMAC_KEY`): room id, round,
   seat (player slot, never an account id: C1b's rule), the game (`type`, `seed`, stamp, level, run ticks), the puzzle
   phase's start, and an expiry (the round's close).
3. The object checks the HMAC and expiry with WebCrypto. It never calls Supabase on the hot path.
4. One socket per seat: a newer connection for the same seat replaces the older one (a reconnect, or a second tab).
5. Watchers (later) get a ticket with `role: "watch"` and a delay; controllers on a TV (later) `role: "pad"`.

The game's setup rides in the ticket, so the object needs no separate "configure" call: the first valid ticket creates
the game, and every later ticket must carry the same setup (or it is refused and logged).

**Version skew.** The two Workers deploy separately. The live Worker publishes the games and stamps it can judge
(`GET /live/supported`, e.g. `blockfall@4`), and `liveTicketFn` issues a ticket only for a round whose game and stamp
are on that list; any other round is played the old way. Rule 2's stamps keep every older round safe either way.

**Main app to object.** The nitro Worker can hold a cross-script Durable Object binding (`script_name: "joulz-live"`,
through `vite.config.ts`'s `cloudflare.wrangler`, as Workers Logs and the Cron Triggers already go), so the app can ask
an object for its canonical log without HMAC. Reaching the binding from a server function goes through nitro's
Cloudflare event context; PR 3 proves that first and falls back to HTTPS with HMAC if it can't.

### 1.4 The message format

JSON text frames, small integer arrays (Blockzone sends about 1 event a second; a message is under 200 bytes).
Every message has `v` (the protocol version, 1) and `m` (its kind). Every socket has a role from the ticket, used as
its hibernatable socket tag so the object can send to one group: `player` (wave 0), and reserved `watch`, `pad`, `tv`.

Phone to server:

| `m` | Fields | When |
|---|---|---|
| `hello` | `ticket`, `have` (events the phone holds), `tk` (its sim tick) | on connect and every reconnect |
| `in` | `n` (index of the first event in this batch), `ev` (`[[t,k,a,b,c,d], …]`, may be empty), `tk` (the newest tick the phone has simulated), `cp` (optional: checkpoint ticks and checksums since the last batch) | every 100 ms while the run is live, empty or not |
| `end` | `tk`, `score` (the phone's own, for comparison only) | when the phone's run ends |

Server to phone:

| `m` | Fields | When |
|---|---|---|
| `start` | `t0` (the seat's tick 0 in server ms), `now` (server ms) | on `hello`, and to every ping (clock offset) |
| `ok` | `n` (events **stored** so far: the phone may drop them from its buffer), `tk` (the server's judged tick for this seat), `wall` (the server's wall tick) | in answer to each `in` |
| `sync` | `ev` (the whole canonical log), `forced` (the tick the server advanced to without the phone), `why` | when the phone's view and the server's differ: after a reconnect, a forced advance or refused events |
| `done` | `score` (the live judged score), `stored` (the stored score once graded) | at the run's end |
| `rival` | `tk`, `score` (and later state digests) | 1 a second, for the race strip; hidden for the final 20 % in rated games (`HIDDEN_FINISH_SHARE`) and dark in a room's last round, as stage 3's rules |

Events are numbered from 0 for the whole run (`n`), so every batch is idempotent: the server keeps what it hasn't got and
ignores what it has. Reserved now for later waves (the object refuses them in wave 0): `m: "atk"` (an attack scheduled
onto a seat at a tick), `m: "feed"` (an event-feed item), `m: "pad"` (a controller's input for a Party game).

Binary frames would be smaller, but JSON is easier to log and debug, and cost is driven by message count and object
time, not bytes (section 2). Revisit only if a game streams many events a second.

### 1.5 Ticks, time and lag

The phone stays the place a game is played: it runs its sim locally with no waiting on the network, exactly as today.
The server follows behind and judges.

- **The server owns tick 0.** Today a run starts at the phone's first unlocked frame after the intro (`runStartedAt` in
  `ArcadeCanvasStage`), a moment the server never learns, and intro timing plus network delay would eat the grace. So
  the object fixes each seat's `t0` (the room's puzzle phase start, from the ticket) and sends it in `start`; the phone
  measures its offset to server time over the socket (the app's existing clock sync, `clock.ts`, refined by pings) and
  starts its sim at `t0` on that clock. That is `wallTick = 0` for the seat.
- **The server advances a seat's sim to the tick the phone reports** (`tk`), applying the batch's events on their ticks
  with the same rules as `recordInput` and `checkInputEvents` (one event a tick, strictly increasing, the game's
  `inputRanges`). It never runs ahead of the phone while the phone keeps up.
- **The wall-clock floor.** Let `wall = (now − seatStart) × 60 / 1000`. A seat's judged tick may never fall more than
  `GRACE` behind it (question 1: 5 s, 300 ticks, for wave 0). If it does (the app was hidden, the phone stalled, the
  network dropped, or someone is slowing time), the server steps that seat's sim forward on its own, with no input, to
  `wall − GRACE`. It checks this on every message and on a one-second alarm.
- **The phone applies the same floor.** Today a hidden tab doesn't lose time: the stage keeps the owed time in its
  accumulator and plays it back at 12 ticks a frame on return, applying any queued input during that fast-forward. In a
  live round the phone does what the server does: ticks below `wall − GRACE` on the synced clock are stepped with no
  input. So a forced tick is empty on both sides, the two sims stay identical, and a `sync` only happens after an outage
  the phone couldn't see (or a cheat).
- **Forced ticks are final.** An event later claimed for a forced tick is refused (counted), and the phone gets a
  `sync`: it rebuilds its state by replaying the canonical log from the seed (Blockzone's 5,400 ticks replay in a few
  milliseconds) and carries on from the server's tick. The player sees the game jump to where time really is.
- **A phone running fast** (claiming ticks ahead of wall time) is held the other way: `tk` beyond `wall + 30` (0.5 s of
  clock skew) is refused until the wall catches up. An honest phone never runs ahead: its rAF clock is real time.
- **Clock drift.** rAF time and server time drift by milliseconds over a 90 s run; the grace swallows it. What matters
  is iOS stopping rAF during calls, alerts and backgrounding, which the shared floor above covers. The object's own
  `Date.now` advances on each message, so every message reads fresh server time. A long frame on a
  slow phone is at most 12 ticks of catch-up today, carried forward; the grace swallows that too.
- **The end.** A seat's run ends when its sim says so (`isOver`: Blockzone's top-out or the 90 s clock). The server
  never waits past `runTicks / 60 + GRACE` seconds from the seat's start: by then it has forced the sim to its end.

Net effect for an honest player on a normal connection: nothing changes. Their inputs land on the ticks they played, the
server's sim matches theirs tick for tick, and the stored log is the one their phone would have sent.

### 1.6 Reconnects and dropped phones

| What happens | What the server does | What the player sees |
|---|---|---|
| Network blip under 5 s | Nothing: the phone buffers unacknowledged events and resends from the last `ok.n`. | Nothing. |
| Network down longer than 5 s, app still open | Forces the seat's sim forward with no input at `wall − 5 s`. On reconnect, `sync`. | The game jumps to the server's state on reconnect ("You lost connection: the game kept going"). |
| App hidden (call, notification, home screen) | Same as above. | Same, on return. Time no longer stops when the app is hidden (question 2). |
| App closed or phone dead | Plays the seat out to its end with no input (Blockzone's pieces fall and stack to a top-out), then stores the run as usual. **This changes today's rule**, where a phone that drops sends its draft at the time-out (question 12). | Rooms' and rated play's existing departure rules (heartbeats, the 20 s rated grace, forfeits) are untouched and still decide the match. |
| The live object restarts (a deploy of `joulz-live`, a Cloudflare move) | On restart it reloads the canonical log it stored (below), replays it, and waits for the phones to reconnect and resend. | A short `sync` at most. |
| The live Worker is unreachable | Shadow mode: nothing, the phone submits as today. Judge mode: the phone submits as today and the result is marked `live: fallback` (question 4). | Nothing. |

**What the object stores, and what "acknowledged" means** (as built in PR 2, `workers/live/src/host.ts`). The object
keeps a **journal**, not a copy of each log: every input that changes the room (a ticket connecting, a phone's
message, a settle) with its server time. The judge is deterministic in those inputs, so replaying the journal rebuilds
the room exactly. It is written to the object's SQLite storage as **one row every 5 s** for the whole room (sooner once
it holds 1 MB, and at every settle). Rows written are the price that matters (section 2), and one room-wide row every
5 s is about 20 rows a game instead of 180.

`ok.n` only ever counts events already in a stored row. Acknowledgements therefore lag by up to 5 s, so the phone sends
new events as it plays without waiting for them, and resends from `ok.n` only after a reconnect. A restart therefore
loses nothing a phone can't resend. The one exception is events played in the gap between the crash and the reconnect
that are by then older than the 5 s grace: those are refused and the phone is rebuilt by a `sync`, as for any outage.

On every wake or restart the object rebuilds from storage alone. A settled round's answers wait in an outbox until the
main app confirms them, and its tickets are refused from then on. A room with nothing left to do clears its storage an
hour after its last activity. live-host-check proves the rebuild after every write, crashes at many points, and the
rows written for each game.

**Nothing drives a quiet game but the alarm.** If both phones go silent, the object's one alarm wakes it at
`t0 + run + grace` to settle. The floor needs no alarm of its own, because the next message and the settle both apply
it. Each `setAlarm` is a row written, so the alarm is set only when the wake moves earlier.

### 1.7 How a live run is stored, so everything downstream reads it unchanged

1. At a seat's end the object builds the answer string **in today's format** from the canonical log:
   `seed|liveScore|events|endTick|checkpoints`, with its own checkpoints (so the grader's checkpoint comparison passes
   and no desync is flagged). Nothing is appended to the string (no `~` sections), so no reader can trip on it.
2. It tells the main app the seat is done: a signed call (`LIVE_HMAC_KEY`) to the internal endpoint `/api/live/settle`
   with ids only (`roomId`, `round`, `seat`), retried with backoff until acknowledged. The main app then **pulls** the
   canonical log from the object through its binding (1.3) and grades what it fetched itself, so a forged call can't
   carry a log. Without the binding, the call carries the answer and its HMAC is the only proof.
3. The endpoint runs **the same code `submitAnswerFn` runs** after its auth step: the room checks, `gradeRoomAnswer` on the
   server's receipt (the puzzle phase), `insertRoundResult`, `recordInputType`, the finished ping and "everyone
   answered". That code moves into one shared function (`storeRoomAnswer`) in PR 3; `submitAnswerFn` calls it too, so the
   two paths can't drift. `round_results` gets exactly the row it gets today.
   **One writer per round and seat.** The live settle, a phone's fallback and a retried settle after a restart can all
   arrive. `round_results` already keeps one row per room, seat and round (the insert treats a unique violation as
   "already stored"); `live_runs` records which path wrote it (`source`: `live` / `phone` / `fallback`), and in judge
   mode only the live path or a permitted fallback may write a live round.
4. The grade's score must equal the object's live score. A difference is logged and stored (`live_runs.mismatch`), and
   the grade's score is the one that stands (rule 7: only the stored score is ever shown).
5. Live facts go to a new additive table, `public.live_runs` (room, round, seat, mode, the phone's own final score in
   shadow mode, the live score, forced ticks, refused events, reconnects, round-trip p50 / p95, `fallback`, `mismatch`),
   written by the endpoint with the service role; no phone reads it. Analytics events `live_run_settled`,
   `live_run_fallback`.

So `grade.ts`, replays (`steppers.ts`), reveals, the recorded-run timelines (`timeline.server.ts`), recorded rated runs,
ratings (`toRatingsResult`'s `gradeExtras`), Play again's archive and every check read a live round exactly as any other.

**No version stamp is needed for wave 0.** Blockzone's rules, deal, timing and scoring don't change: a forced tick is a
tick with no input, which the stored log already expresses. What changes is who decides when time passes, which is
trust, not rules (the same as the 1.5 s receipt check). Versus attacks will need a stamp (below).

### 1.8 Shadow mode, then judge mode

- **Shadow mode** (PRs 1–5). The phone plays and submits exactly as today. It also streams to the object, which judges,
  stores its canonical answer in `live_runs` (not `round_results`) and grades it there for comparison. Zero risk to a
  stored score. This is how we learn the real numbers: agreement, round trips, forced ticks, costs.
- **Judge mode** (PR 6, after Joe's go-ahead on the shadow results). For live rounds the object's answer is the one
  stored. `submitAnswerFn` refuses a phone's answer for a live round unless the object has no record of that seat ever
  connecting (`fallback`). The fallback is a way round the judge (block the socket and today's trust is back), so every
  fallback is marked on the result, counted per player and shown in the tester list; rated play gets no fallback at all
  (question 4).

Both behind `src/config/liveConfig.ts`: `LIVE_MATCH_MODE` (`off` / `shadow` / `judge`), `LIVE_MATCH_GAMES`
(`["blockfall"]`), `LIVE_MATCH_FOR_EVERYONE` (false: D1's `shop.testers` only), rooms of exactly 2 players.

### 1.9 What later waves build on it (nothing here forces a redesign)

- **Versus attacks.** The object decides an attack from seat A's judged sim (say a double clear) and schedules it on
  seat B at `atTick = B's newest reported tick + LEAD` (LEAD ≈ 30 ticks plus B's measured round trip; the +0.5 s ceiling on a phone's reported tick keeps this honest). It is a
  server-made event, travels to B as `m: "atk"`, and is decided only from A's acknowledged, judged state (never A's
  claim). It needs **its own lane**: `recordInput` and `inputAt` allow one event a tick, so an attack and a player's
  input on the same tick would collide. The plan: a separate server-event list in the stored answer, a sixth `|` field
  that today's decoder already ignores, read only by the new stamp (e.g. `blockfallRev 5`) whose sim applies attacks
  before inputs on a tick. Stored in both seats' answers (B's as applied, A's as sent), so replays and grading are
  exact. If B's phone has already passed `atTick` when it arrives, B rolls back: the phone keeps a
  state snapshot every 30 ticks and replays from the one before. That is the one real new piece on the phone; wave 0
  builds the snapshot ring and the `sync` rebuild, which is the same mechanism.
- **One shape for everything that carries a log**: `{ seat, from, ev, through }`, used by `sync` now and by the
  watchers' relay and the TV later.
- **Spectating.** A watcher's ticket (`role: "watch"`) gets each seat's canonical log from the object, held back by the
  delay (a few seconds), and replays it with the game's own renderer (the replay steppers already do this for reveals
  and recorded runs). Watchers cost one socket each and outgoing messages, which aren't billed (section 2).
- **Live event feed.** The object reads its own sims through pure observers (the replay's existing `observe` hook in
  `makeArcadeRun`) (line clears, top-outs, Overcharge) and emits feed items; it never
  trusts a phone's claim. Same rules as stage 3: dark in a room's last round, nothing about rivals in a rated game's
  final 20 %.
- **Party games on the TV.** The TV connects as a watcher with no delay, phones as pads (`role: "pad"`) sending inputs
  only. The object runs the one shared sim; the TV draws it from the object's events. This is the case where the server
  runs the only copy of the game, so it needs a tick loop in the object (an alarm or a timer during play) rather than
  following phones, and sends state to the TV. That is a different authority model, so PR 1 keeps the **judge** (follows
  a phone, checks it) apart from a later **sim host** (runs the game itself); both share the game table and the log
  format.

---

## 2. Cost and limits

**Sources.** All of these are Cloudflare's own documentation pages, read on 13 Dec 2026 from the source of
developers.cloudflare.com (the `production` branch of github.com/cloudflare/cloudflare-docs; this session's network
couldn't open the site itself):

| Topic | Page |
|---|---|
| Pricing | https://developers.cloudflare.com/durable-objects/platform/pricing/ |
| When duration is charged | the FAQ, https://developers.cloudflare.com/durable-objects/reference/faq/ |
| Lifecycle | https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/ |
| Limits | https://developers.cloudflare.com/durable-objects/platform/limits/ |
| Spending limits | https://developers.cloudflare.com/durable-objects/platform/spend-management/ |
| Budget alerts | https://developers.cloudflare.com/billing/manage/budget-alerts/ |
| Workers pricing | https://developers.cloudflare.com/workers/platform/pricing/ |

The Workers Paid plan ($5 a month minimum) is already paid (`docs/supabase-move/cloudflare-deploy.md`, 9 Nov 2026).

**What changed from the first draft.** That draft used figures quoted in search results. Two matter:

- **Duration.** An object waiting on hibernatable WebSockets is **not billed for duration while idle**, "even during the
  brief window before the runtime hibernates it". So play is billed for the time handlers run, not the whole 120 s. The
  draft budgeted it as always billed; that is now the worst case.
- **SQLite storage.** It now has its real prices, below. Rows written are the larger storage cost, so PR 2 writes one
  journal row for the whole room every 5 s, not one row a seat every second.

| Item | Workers Paid, read 13 Dec 2026 |
|---|---|
| Requests | 1 million a month included, then $0.15 per million. These include HTTP requests, RPC sessions, WebSocket upgrades and alarm runs. |
| Incoming WebSocket messages | Billed as requests at **20 messages to 1 request**. Outgoing messages and protocol pings are free. |
| Duration | 400,000 GB-s a month included, then $12.50 per million GB-s. Billed at 128 MB per object, only while a handler runs or the object is idle and can't hibernate (a timer, pending I/O, or `ws.accept()`). |
| Rows read | 25 billion a month included, then $0.001 per million |
| Rows written | 50 million a month included, then **$1.00 per million**. Each `setAlarm` is a row written, and so is each row deleted. |
| SQL stored data | 5 GB-month included, then $0.20 per GB-month |
| Rounding | Each dimension's usage over its allowance is rounded **up** to the next million before the rate applies |

**One live game**, measured by live-host-check (1v1 Blockzone, 90 s of play):

| What | Amount | Cost a game |
|---|---|---|
| Requests | About 1,770 incoming messages (two phones at 10 a second), billed as 89. Plus 2 socket upgrades, 2 alarm runs and the main app's confirm call (PR 3): **about 94**. | $0.000014 |
| Duration, expected | The handlers' own time: about 5 ms a message (to measure on the real platform in PR 5) plus about 0.1 s for settling and the replay after a wake, so about 9 s × 0.125 GB, **about 1.1 GB-s**. | $0.000014 |
| Duration, worst case | Always billed, 120 s × 0.125 GB = 15 GB-s. | $0.00019 |
| Rows written | 23 measured for play (journal, settle, outbox), plus about 4 for the room's two settings rows (each has an index), 3 `setAlarm`s, the outbox delete and about 23 deletes when the room is cleared: **about 55**. | $0.000055 |
| Rows read and stored data | About 20 rows read a wake. About 200 KB stored for up to an hour. | Negligible |
| **Total** | **≈ $0.00008 expected; ≈ $0.00026 worst case.** | |

**N games at once, sustained for a whole month** (30 days, every second; a ceiling, since real play peaks in the
evening). A game slot turns over every 120 s, so N at once is N × 21,600 games a month. Each line is the usage above its
allowance, rounded up to the next million.

| At once | Games a month | Requests | Duration, expected | Rows written | Storage | **Expected a month** | **Worst case** (always billed) |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 10 | 216,000 | 20.3 M: $3.00 | 0.24 M GB-s, inside the allowance: $0 | 11.9 M, inside: $0 | 60 MB: $0 | **≈ $3** | ≈ $41 |
| 100 | 2.16 M | 203 M: $30.30 | 2.4 M GB-s: $25.00 | 119 M: $69 | 0.6 GB: $0 | **≈ $124** | ≈ $499 |
| 1,000 | 21.6 M | 2,030 M: $304.50 | 23.8 M GB-s: $300 | 1,188 M: $1,138 | about 6 GB: $0.20 | **≈ $1,743** | ≈ $5,493 |

All of this is on top of the $5 plan, which is already paid.

Read it as: about **$0.0001 a game**, and about **$1.75 a month for every game slot busy around the clock**. If evening
play averages a fifth of peak, divide the monthly figures by five. At scale, **rows written are about two thirds of the
expected bill**, so they are the lever:

- Keep the journal in one row updated in place, instead of a row every 5 s plus deletes at the end. That cuts a game's
  rows from about 55 to about 22.
- Or clear rooms less eagerly.

Both are small changes to `workers/live/src/object.ts` and can wait until real play shows the need. The duration
estimate is the soft figure, because handler time is a guess until PR 5 measures it on Cloudflare's own metrics. The
worst-case column bounds it.

The live Worker's own invocations (the WebSocket upgrades) are ordinary Worker requests, inside the plan's 10 million a
month. The settle call to the main app is one request a round to the app's Worker, as today's submissions are.

**Limits that matter**, from the limits page:

- Objects: unlimited in number. Each holds up to 10 GB (ours hold about 200 KB).
- CPU: 30 s per incoming message, configurable to 5 minutes (a batch takes microseconds, a full Blockzone replay
  milliseconds).
- WebSocket messages received: up to 32 MiB (ours are bytes, capped at 16,000 characters).
- SQLite: rows up to 8 MB (the journal writes early at 1 MB), statements up to 100 KB (ours bind their data), and 100
  bound parameters.
- Memory: 128 MB per isolate (two Blockzone sims and their logs are well under 1 MB).
- One object is single-threaded, and a game sends about 20 messages a second.
- **A deploy of `joulz-live` restarts its objects and closes their sockets.** The phones reconnect and the objects
  rebuild from their journals, which live-worker-check proves with a restart. Cloudflare also offers a "deferred" update
  that lets busy objects finish first; deploys should still avoid busy hours.

Supabase is untouched by the live traffic: one `round_results` insert and one `live_runs` insert per seat per game,
the same as today plus one.

**Guard rails** (question 10; PR 2's README has the dashboard steps):

- A **$50 budget alert**, which emails but never stops anything.
- Optionally, a **Durable Objects spending limit**, which stops their operations for the rest of the billing period
  once reached.
- Per socket: 20 messages a second (past that they are dropped, and past 60 the socket is closed), 64 events a message,
  and the game's `MAX_INPUT_EVENTS` for the run.
- A room's storage is cleared an hour after its last activity.

---

## 3. Cheating and trust

**Rule 7 holds:** the phone sends inputs, never scores or correctness; the server grades. What changes is that the
server now sees inputs as they happen, so it owns time.

What the live server closes:

| Trick | Today | With the live server |
|---|---|---|
| Pausing or hiding the app to think | Works: the sim stops while hidden; only logged afterwards. | Time runs on; at most `GRACE` (5 s) of slack in the whole run, not per piece. |
| Running the sim slowly | Works, unbounded until the round's close. | Same 5 s budget for the whole run. |
| Editing the log after seeing how a run went (a retry, a spliced run) | Possible in principle: the log arrives whole at the end. | Events are fixed once acknowledged; forced ticks are final. |
| Claiming a different end tick or checkpoints | Caught by replay, flagged. | The server makes the end tick and checkpoints itself. |
| Sending the answer through the old path | n/a | Judge mode refuses a phone answer for a live round unless the object never connected. |
| Two connections for one seat | n/a | One socket a seat; the newest wins. |

What the phone **can still lie about**, and what we do:

1. **Who is playing.** A bot or a script feeding perfect inputs looks exactly like a perfect human. Same as today. The
   live server makes later detection possible (input timing per piece, reaction-time distributions), but wave 0 only
   records round trips and input gaps; it doesn't judge humanness.
2. **Up to `GRACE` of extra time.** A phone may hold its sim up to 5 s behind wall time over the whole run. That's the
   price of tolerating real network blips. Rated play can use a tighter grace (question 1).
3. **Lag switching inside the grace.** Holding back packets and releasing them in a burst gains nothing beyond the grace:
   the events still land on the ticks the phone claims, and the server never lets those ticks fall more than 5 s behind.
4. **Knowing the future.** The seed is in the public half (the phone must have it to play), so a modified phone can work
   out Blockzone's whole piece order. The game shows the next three anyway. Same as today. Attacks (later) are decided
   on the server and can't be foreseen.
5. **Seeing the rival.** Whatever the object sends about a rival, a modified phone can show. The object sends only what
   the screens may show (the race strip's score, dark in a room's last round and hidden in rated games' final 20 %).
6. **Leaving at the right moment.** Rage-quitting a lost match: the rated departure rules (20 s grace, forfeit) already
   decide it, and the object plays the leaver's game out with no input.
7. **Blocking the live server on purpose.** In judge mode a phone that never connects falls back to today's path. That
   is marked, counted per player and refused in rated play (question 4).
8. **The answer path in shadow mode.** Until judge mode, the phone's own answer is still the stored one; shadow mode
   proves the machinery, not the trust.

---

## 4. The Blockzone proof

### 4.1 Exactly what is built first

- Blockzone as rooms deal it today: `blockfallRev 4` (Overcharge), Normal, 90 s, a seed from the proved deal. No
  attacks, no rule or stamp change.
- 1v1 only: a **Live test** room for testers (D1's `shop.testers`): `createLiveTestRoomFn` makes an already-started
  two-player room (W3b's `createDealtMatchRoom` / `createStartedRoom`, as the Arena does) of three Blockzone rounds, not
  rated, not counted anywhere a normal room is. Joe and a second tester open it from a tester-only card on Play.
- Shadow mode, then judge mode (section 1.8). One live object for the room, its three rounds in it.

### 4.2 How we know it works

**Checks** (each in `scripts/`, picked up by CI's shards; run 10 times before its PR opens, as the page-screen rule asks):

| Check | Proves | Browser |
|---|---|---|
| `live-protocol-check` | The codec round-trips; every malformed or out-of-range message is refused with a reason; batches are idempotent in any order and with duplicates. | no |
| `live-judge-check` | Bot runs on `blockfallRev 4` (weak, good and elite on dealt seeds, plus an idle and a random-input run; the stored Blockzone fixtures are `blockfallRev 1` and 2, which the live server doesn't judge), fed to the judge in random batches with jitter, duplicates and reordering, gives an answer string that `replayBlockfallRun` grades to **exactly** the score of the phone's own log, with no flag. Forced-tick cases (a phone 8 s and 30 s behind, a dead phone) give the score of the log with those ticks empty. A fast phone is held to the wall. | no |
| `live-worker-check` | The real `joulz-live` Worker under workerd (`bunx wrangler@4.153.0 dev`; no `bun.lock` change, question 6) with two scripted phones over WebSockets: ticket refusals (bad HMAC, expired, wrong seat), one socket per seat, reconnect and `sync`, a restart mid-game (the object rebuilds from storage), the alarm forcing a silent seat, settling retried until acknowledged. | no |
| `live-settle-check` | On the server-fn harness's PostgreSQL: `/api/live/settle` stores the same `round_results` row `submitAnswerFn` stores for the same answer, field for field; refuses an unsigned or replayed call; is idempotent; `live_runs` is written and unreadable to phones. `server-functions-check` still passes unchanged (the shared `storeRoomAnswer`). | no |
| `live-bundle-check` | `joulz-live` imports no React, Supabase or `*.server.ts` module and stays under a size budget. | no |
| `live-e2e-check` | Two Chromium pages (two phones) on the dev server and a local `joulz-live` play a Live test room's Blockzone round with scripted inputs; one page goes offline for 8 s mid-run and the other is hidden for 3 s (inside the grace: no `sync`). Both stored scores equal the grade of the canonical logs, and the offline page's game shows the server's state after its `sync`. | yes (`play` shard) |

**The two-phone test Joe runs** (after PR 5, in shadow mode; then again after PR 6, in judge mode):

1. On two phones signed in as testers, open Play → **Live test**. Phone A taps Create; phone B joins with the code.
2. Play the three Blockzone rounds normally. After each round, the reveal shows the stored score as usual, plus a
   tester-only line under it: "Live: 1,234 lines… agreed ✓ · round trip 42 ms" (or the difference).
3. Round 2: put phone B in airplane mode for about 3 s, then back. Expect nothing visible.
4. Round 3: on phone B, go to the home screen for about 15 s, then come back. Expect the game to have moved on (pieces
   stacked while away) with "The game kept going while you were away" (in shadow mode the stored score is still the
   phone's own; the tester line shows both).
5. Afterwards, Profile → (testers) **Live runs**, or the SQL in `docs/wave-0/queries.md`, lists every live run with
   agreement, round trips, forced ticks and reconnects.

**Done for wave 0** when: every check above is green; over at least 50 tester rounds in shadow mode, every round in
which no phone fell behind the floor agrees exactly (live score = the phone's stored score), and every round where one
did is explained by its forced ticks; round trips p95 under 150 ms on UK mobile data; the measured cost per game is
within 2× of section 2's expected $0.00008 (and never above its $0.00026 worst case). Then Joe decides on judge mode (question 3).

---

## 5. The build, PR by PR

Models: **Opus** for the hard code (the judge, the object, the phone's sim loop, the shared submit path), **Sonnet** for
scoped work against a clear contract.

| # | PR | What | Model | After | Parallel with |
|---|---|---|---|---|---|
| 1 | **The judge and the protocol** | `src/lib/live/match/`: message types and codec (`protocol.ts`), the per-seat judge (`seatJudge.ts`: advance to a reported tick, apply events with `recordInput`'s rules, the wall-clock floor and the +0.5 s ceiling, forced ticks, refusals, checkpoints, the canonical log and today's answer string; kept apart from a later sim host), the game table (`games.ts`: only `blockfall` at `blockfallRev 4`), a snapshot ring for later rollback. Pure: no Cloudflare, no React, no Supabase; driven by an injected clock. `live-protocol-check`, `live-judge-check`. | Opus | — | — |
| 2 | **The live Worker** | `workers/live/`: `wrangler.toml`, the Worker (route `/live/*`, WebSocket upgrade, ticket check) and the Durable Object (one per room game, hibernation API, socket tags by role, one socket a seat, the alarm's deadline list, SQLite writes before acknowledging, rebuild on wake, settle with retries, cleanup, `/live/supported`). A deploy job for it (secrets `LIVE_HMAC_KEY`, `APP_SETTLE_URL`), behind a path filter. Re-reads Cloudflare's pricing and limits pages and corrects section 2. `live-worker-check`, `live-bundle-check`. | Opus | 1 | 3, 4 |
| 3 | **The app's side** | `src/config/liveConfig.ts` (switches); migration `live_runs` (additive, service role only); `liveTicketFn` (only for supported games and stamps); the cross-script binding to the object (or HTTPS with HMAC); `/api/live/settle` (notify, then pull the log) on the shared `storeRoomAnswer` extracted from `submitAnswerFn` (no behaviour change, proved by `server-functions-check`); `createLiveTestRoomFn` and its tester card; `docs/wave-0/queries.md`. `live-settle-check`. | Sonnet (the `storeRoomAnswer` extraction reviewed by Opus) | 1 | 2, 4 |
| 4 | **The phone** | `src/lib/live/match/client.ts` (socket, batching every 100 ms, the unacknowledged buffer, reconnect with backoff, `sync`), and a small optional hook into `ArcadeCanvasStage`: publish each recorded event and the current tick (the `liveScore.ts` pattern: imports nothing), the synced clock and `t0`, the same wall-clock floor as the server (empty ticks below `wall − GRACE`), and a rebase API for `sync` (reset the events, checkpoints, held target and accumulator, then replay the canonical log from the seed with sound and feedback muted). Only Live test rooms in shadow mode; every other stage is byte for byte unchanged (`arcade-play-check`, `arcade-self-replay-check`, `room-practice-parity-check` green). Tester-only reveal line. | Opus | 1 | 2, 3 (against PR 1's judge run in-process as a fake server) |
| 5 | **The proof** | `live-e2e-check`; the tester Live runs list; the two-phone test steps in this folder; a short report of the first tester sessions. | Sonnet | 2, 3, 4 | — |
| 6 | **Judge mode** | `LIVE_MATCH_MODE: "judge"` for testers: the object's answer is stored; `submitAnswerFn` refuses a phone answer for a live round unless `fallback`; the fallback marked in `live_runs` and analytics. Proved by `live-settle-check` and `live-e2e-check` in judge mode. | Opus | 5 and Joe's go-ahead | — |

Every PR is a draft until Joe's review; none is merged by its session. Each lists every check by name with its result.
PRs 2, 3 and 4 can run as three sessions at once once PR 1 is merged; they meet only through PR 1's types.

After wave 0 (not planned here): rated 1v1 Blockzone in judge mode; the next games (each game's sim already runs
anywhere; a game joins `games.ts` with its own `live-judge-check` fixtures); Versus attacks (a stamp per game);
spectating; the event feed; Party games.

---

## 6. Open questions for Joe

**Joe's answers (13 Dec 2026).** Questions 1–5 and 7–13: **accepted as recommended**. Question 6: **no**. `bun.lock`
stays unchanged, and `live-worker-check` fetches Wrangler 4.153.0 with `bunx wrangler@4.153.0` (the version the deploy
already pins) on each run.

1. **How far behind may a phone fall before the server moves its game on?** Recommend **5 s** for wave 0 (mobile
   handovers and tunnels often stall 2–4 s), then tighten from the measured figures (`live_runs` and the existing
   `arcade_run_timed` trial); about **3 s** once rated play uses it.
2. **Should time keep running when a player leaves the app during a live round** (a call, a notification)? Recommend
   **yes**: that is the point of a live judge, and it matches what a rival experiences. The game tells them on return.
3. **When does shadow mode become judge mode?** Recommend after **50 tester rounds with every un-forced round agreeing
   exactly**, and your two-phone test passing.
4. **In judge mode, if the live server can't be reached at all, may the phone's own answer stand?** It is also a way to
   dodge the judge (block the connection). Recommend **yes for ordinary rooms, marked `fallback` and counted per
   player**; **no for rated play** when it moves over (a seat that never connects is played out with no input, or the
   match is void if the live server itself was down: your call then).
5. **Where do phones connect?** Recommend a route on the app's own domain, **`joulz.uk/live/*`**, sent to the
   `joulz-live` Worker (one dashboard step), rather than a new `live.joulz.uk` hostname.
6. **May we add Wrangler as a pinned dev dependency** (4.153.0, as the deploy already uses) so checks can run the live
   Worker locally? This changes `bun.lock`, which needs your yes. Recommend **yes**; without it `live-worker-check`
   downloads Wrangler with `bunx` each run. **Answer: no.** `bun.lock` stays as it is; `live-worker-check` uses
   `bunx wrangler@4.153.0`.
7. **Inputs ten times a second, or five?** Recommend **ten**: the difference is under 4 % of the cost and halves the lag
   the server sees.
8. **Where is the first test?** Recommend the **tester-only Live test room** (three Blockzone rounds, not rated), not
   any two-player room that happens to deal Blockzone.
9. **Do stage 3's display rules carry over to anything the live server sends** (the last round dark, rivals hidden in
   rated games' final 20 %)? Recommend **yes, unchanged**.
10. **A spending alert.** Recommend a Cloudflare budget alert at **$50 a month** while testers only use it (the dashboard steps are in `workers/live/README.md`, PR 2).
11. **The tester reveal line and Live runs list:** testers only, or you only? Recommend **testers** (`shop.testers`).
12. **A phone that drops out of a live round now plays on with no input** (in Blockzone: the stack tops out), where today
    its draft is sent at the time-out. Recommend **yes for live rounds**: it is the same game for both players and the
    rival keeps playing; rooms' and rated play's departure rules are unchanged.
13. **Deploying the live Worker drops every live socket** (games resume from storage after a short `sync`). Recommend
    deploying `joulz-live` only from its own path filter and, once players use it, outside evening play hours.
