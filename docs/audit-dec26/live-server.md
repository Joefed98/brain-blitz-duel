# Live server audit · 26 December

*Brought to `main` on 30 December 2026 from PR 978, unchanged. What was done about it: `docs/live/audit-fixes-dec26.md`.*

**Keep ranked play off.** A match can produce a winner without either player acting, lose accepted inputs on restart, or finish on both phones without ever reaching the room. The first release gate is a single durable decision linking the match, the room and rated play. A switch flip alone cannot start a playable match.

## Scope and evidence

Fetched each branch by name. Paths below are relative to these tips, with `field/`, `crowd/`, `games/` and `show/` under `src/lib/live/` and Worker files under `workers/live/src/`. The report base lacks the proposed live stack.

| Branch under claude/ | Commit | Scope |
|---|---|---|
| gameplay-batch-dec22 | 580bb7eef | PR base, newer room and rated rules |
| live-server-stage1-dec24 | ec66e80da | #885, Worker, field, Rally, results |
| live-puck-rush-dec24 | 93e55f5ae | #887, Puck Rush |
| live-blockzone-dec24 | 5b870dfe8 | #888, Blockzone |
| wonderful-noether-14h8w2 | baf680dda | Includes #885, turn games, Sprint, TV and show |

The design gets several things right. Signed tickets bind a seat to a named object. A phone cannot submit a normal answer for a stamped round (`duel.functions.ts:1277`). Both settlement handlers replay inputs and derive scores. Fixed ticks, a shared seed and game revisions make independent verification possible. The results insert is one batch, and a unique room/slot/round key blocks an ordinary duplicate. I found no direct phone path to write a ranked score. A provisional display, a completed simulation and a committed result are three different events here.

Local checks on extracted sources using Node and esbuild, with no network play or changes to the app tree

- **Idle games, pass for termination, fail for guaranteed winner.** Normal, seed 1, decider and mustWin set, both inputs null every tick. Rally ended 5–4 at tick 2,384. Puck Rush, Blockzone, Cue Ball and Curl Champ drew at ticks 7,200, 4,656, 10,500 and 12,720 respectively. Only Blockzone consumes mustWin. These are simulation outcomes with the connection policy tested separately below.
- **Silent Rally and Sprint restart, fail.** In-memory hosts with synthetic clocks reproduced findings 4 and 5.
- **Field log and Sprint log round trips, fail.** A 6,001-event Cue Ball log hit the engine cap before checkpoint comparison. A 1,500-event Sprint log decoded to 1,000. **Crowd serialization, pass for measurement only.** See cost section.
- **Git merge-tree, conflicts** detailed below. No combined build, repository gameplay suite, production database, Cloudflare deployment or device test. The local probes establish specific counterexamples, not their frequency.

## Must fix before live

### 1. The room can close before its match

`src/lib/duel/duel.functions.ts:1005–1011,1150–1178`, `roomClose.ts:55–66`, `answerWindow.ts`, both live `round.ts`, `ticket.server.ts` and `settle.server.ts`.

The room can advance on its normal timer or end through rated departure review. The object starts its wait on arrival, grants countdowns and can restart without a durable total deadline. The room budgets two restarts. Ticket expiry slides with each request via max(now, start) plus duration. A late pair or repeated restarts can finish after reveal, when acceptsAnswers rejects the result. A 30-second callback retry can cross the same boundary. If nobody connects, no player-created object is guaranteed to make a decision.

Create a server-owned attempt at deal time with a fixed join cutoff, play deadline, roster, bounded recovery budget and settlement state. Gate room advance and rated review on its terminal decision. Give the app a watchdog for no object, no quorum and unavailable Worker. Record explicit no-contest or forfeit and block rating until resolved. Test a delayed callback on both sides of reveal.

### 2. A duplicate key does not prove the same match settled

`field/settle.server.ts:37–86`, `crowd/settle.server.ts:storeCrowdMatch`, `src/lib/data/{results,rooms}.server.ts:insertRoundResults,movePhase`, `duel/betaRecord.server.ts:gameIndexOf`.

The read of history length, phase and deal, insert, phase change and event writes are separate. A retry after insert can legitimately repair a missed transition. But **any** unique violation is treated as success, even if one existing seat blocked the entire batch or the stored decision differs. Phase update checks room, round and phase only. A delayed operation spanning a rematch could affect a new game at the same round. A null record advances without a durable void decision. Concurrent callbacks can disagree about the outcome even though a second identical row cannot be inserted.

Use one transactional database operation locking the current attempt, checking game index, phase incarnation, immutable deal, eligible account-to-slot map and expected result set. Insert a unique decision including void, results and an outbox for advancement/rating once. Acknowledge repeats only on exact agreement. Quarantine conflicts and preserve all prior rows. Test simultaneous duplicate, conflicting result, partial existing set, crash after commit and rematch.

### 3. The Worker can discard its only evidence

`field.ts:126–147,168–179`, `rooms.ts:LiveCrowdMatch.alarm/tell`, `index.ts`, `workers/live/wrangler.jsonc`, both settlement HTTP handlers and host finish methods.

Field and crowd can open with an empty APP_SETTLE_URL. Missing URL counts as told. A successful HTTP response also counts, including 200 with stored false for a closed round or failed replay. Other errors retry every 30 seconds without an explicit request timeout, then deleteAll after one hour even if delivery never succeeded. A flagged replay still produces a done message. A player may celebrate a result the app rejected. Crowd stores individual grades and summaries, losing the joint moves, checkpoints and stop decision after cleanup.

Require a working callback before admission. Bound requests, verify an attempt-specific receipt, distinguish committed, intentional void, retry and quarantine, and alert on age. Archive the immutable joint record and revision once under restricted access before cleanup. Keep rejected evidence for reconciliation. Show pending until AnswerReveal has the stored decision. Never regrade historical results.

### 4. Silence can win, and the grace period depends on the opponent

`field/host.ts:174–218,300–328`, `field/game.ts:fieldResult`, `field/protocol.ts`, `games/rally/game.ts`.

Two ranked Rally seats joined at 10,000 ms with t0 then. Waking at 20,000 with no further messages produced tick 411, points [0,1], both seats left, winner seat 1. Advance runs before absence handling. Both gone preserves the standing. One phone silent for ten seconds also classifies a rival quiet for just three seconds as gone. Conversely a return updates heardAt before wake, so a late return can beat a delayed alarm. During gathering even an unresponsive open socket counts as present. An empty but connected pair can play out automated serves.

Persist last valid play heartbeat and absolute per-seat deadlines. Resolve expired deadlines in time order before accepting returns or advancing beyond them. Separate connection, readiness and meaningful participation. Agree a consistent double-absence/no-play rule with rated review. Test both alarm orderings, an unanswered countdown and simultaneous sleep near a goal.

### 5. Hibernation can lose entrants, extend waits and erase acknowledged play

`crowd/host.ts:constructor,begin,save,come,wake,nextWake`, `field/host.ts:111–132,258–268,286–328`, both phone restart methods.

Sprint begin schedules entry at tick 1 then saves only moves through tick 0. With two seats starting at 10,000 ms, restoring that row at 22,000 with both sockets present produced playing false for both. The entry cutoff of tick 480 had passed, so ordinary re-entry could no longer restore those lanes. More generally, field waitUntil and crowd since are volatile. With no sockets a cold alarm can recreate the wait on each wake. Crowd wake returns immediately on null since, then nextWake starts gathering again. An idle object repeatedly evicted between alarms can keep rescheduling.

Both hosts acknowledge before the next durable checkpoint (normally up to 120 settled ticks, plus pending inputs). Recovery can replay old state against a continuing clock. A released shot or last-second save disappears, and restart clears the phone queue. Persist entry transitions, deadlines, session sequence and accepted events before durable acknowledgement. Restore from a checkpoint plus journal and deduplicate retransmissions. Verify cold wakes with zero, one and all sockets, including before tick 1 and between saves.

### 6. The server accepts more play than replay can represent

`field/host.ts:222–237,272–283`, `field/record.ts:64–85`, `src/lib/arcade/engine.ts:MAX_INPUT_EVENTS`, `games/sprint/race.ts:sprintAnswer`, `crowd/games.server.ts`, `duel/sprint.ts:91,155–170`.

One event per tick can exceed 6,000 after 100 seconds. Field games allow 7,200 to 30,043 ticks. Even inputs ignored by the turn sim consume log space. A long, busy game can finish and fail verification for both seats. Sprint simulates 1,500 possible ticks but the ordinary grader drops events beyond 1,000. Its place fact and the room's score ordering can then come from different runs.

Use a versioned live codec sized for the actual upper bound. Apply identical admission, encoding and replay limits, reject excess explicitly before simulation, and compare final state, winner, places and stored grades. Test cap minus one, cap, cap plus one, and maximum length. Keep old decoders intact.

### 7. Inputs reveal decisions before they are final

`field/host.ts:take,frame,startMessage`, `crowd/host.ts:take,frame`, `games/opener.ts:1–8`, `games/{cueball/lag,curlchamp/opener}.ts`.

Frames relay fresh inputs even above the settled tick. Rejoin sends the log too. The opener relies on the phone hiding the opponent's throw. A later player can learn the earlier choice before committing. Rally and Puck Rush allow replacement on an unsettled tick, so seeing an opponent's pending position is useful. A faster connection gets more opportunity to react inside that window.

Keep private opener inputs on the object until both commit or time expires, including reconnects, previews and TV. Broadcast only committed opponent inputs. Predict locally from one's own inputs. Check the actual wire transcript before reveal and test mirrored latency assignments.

### 8. Client timing still changes legal play

`field/host.ts:receive,take,wallTick`, `field/phone.ts:input,outgoing,FieldLag`, `crowd/host.ts:receive,come,take`, `games/sprint/race.ts:pressMs,step`.

The host clamps a client-selected tick between the next unsettled tick and wall tick plus six. Queue games can extend another 60 ticks. Field also accepts the initial zero epoch while waiting if an input passes the epoch comparison. Countdown wall time floors at zero. A queued move can therefore be ready before control opens. A late shot can move into a different turn. Sprint accepts a 0–16 ms offset and a 30-tick delay. A late entrant can have inputs logged before their future entry tick. The sim ignores presses with no lane, while sprintAnswer includes them for grading.

Rally and Puck Rush allow nine ticks (150 ms) of delay. A roughly 50 ms send interval already spends part of that allowance before uplink jitter. Late input moves forward and multiple latest positions may collapse. Client c and tk influence clock estimates and opponent display lag, not the server tick. A valid clock sample does not establish when a finger moved.

Reject unstarted, expired, wrong-turn and pre-entry actions. Bind sequence numbers to a server session and turn, cap lead and lateness by action, and use a common measured buffer for ranked pairings. Log retiming and offer unranked play when latency exceeds the tested envelope. Compare identical traces under switched one-way delays, batching and jitter.

### 9. Freeze the participants and rules once

`field/ticket.server.ts:leadOf,liveTicketFor`, `crowd/ticket.server.ts`, `crowd/protocol.ts:crowdKey`, `crowd/host.ts:admit`, both settlement handlers.

Field sorts all room rows, even left or eliminated seats, while the room waits on activePlayers. A knockout down to two can still have more than two rows and fail ticketing. Each request recomputes the lead and setup. Different reads can produce incompatible tickets. Field settlement checks seed, level and existence of slots but accepts the signed slot order, mustWin and decider without matching a fixed deal. Crowd unions changing expectations, omits slots and darkness from its key and drops unknown players during grading. A departing runner can change the population whose scores are redistributed. Signed data can still be stale.

Persist one attempt manifest at round opening. Derive it from eligible users and committed prior results, bind every ticket and settlement to it, and validate all seats or reject the batch. Specify late entry, withdrawals, minimum field and no-show outcomes for each format. Crowd currently starts with two after six seconds even in a 16-seat room and voids below two at 15 seconds. Decide explicitly whether that is a valid ranked field.

### 10. Resolve wins consistently across the integration

`games/blockzone/game.ts:121–130,171–176`, `field/round.ts:liveScores`, `duel/roundRank.ts:liveSide,survivalAhead`, `rated/matchmaking.ts:gameWinner`, base `rated/roomGames.ts:19` and `rated/rated.server.ts:clinchedBy`.

Blockzone can draw even with mustWin on simultaneous equal top-out or equal extra time. A win can also carry equal numerical scores, such as a no-show at zero. The base's game-counting paths can call gameWinner without the live decision. Conversely a field draw retains individual scores, and a score fallback after equal survival ranks can split a draw. Total-score rooms deliberately sum scores. Do not conflate this with winning a game.

Define a terminal tie policy for mandatory winners. Route draft, knockout, placings, clinch, tournament, rated history and HUD through one stamped verdict adapter. Preserve the base's placeRev 2, recorded rival and legacy scoring rules. Test an equal-score forfeit, unequal-score draw, simultaneous top-out and an early clinch against every consumer.

### 11. Feature gates do not complete the player journey

`field/live.functions.ts`, `crowd/crowd.functions.ts`, both round helpers, `src/routes/duel.$code.tsx`, `show/tvFeed.ts`, `src/lib/replay/`, `src/config/live*Config.ts`, `games/blockzone/switch.ts`.

At the reviewed tips there are no production callers dealing via dealtLive/dealtCrowd or requesting either player ticket. The phone simulation classes do not own a production socket lifecycle. The show feed can carry a crowd ticket but there is no production CrowdPhone consumer. A manually stamped round would reject ordinary submission without providing the full alternative. Field stores a joint answer under the original puzzle type. A solo decoder cannot be assumed to understand it.

Deploy support first and gate dealing on compatible app, Worker, game revision and player clients. Wire the stage, ticket refresh, single socket ownership, background/foreground recovery, pending result, joint replay and TV path. Unsupported clients must fail before dealing. A rollback must stop new deals while draining stamped ones.

## Should fix

### 12. A replacement phone can fight the old connection

`field.ts:96–123`, `rooms.ts:LiveCrowdMatch.hello,LiveShow.hello`, `show/{client,app.server,host}.ts`.

The newest valid connection replaces the old. Show close 4000 goes through retry with its held ticket, so two tabs can keep displacing one another. Show phone tickets last 12 hours and bind room and slot across rematches. TV tickets can outlive the underlying code. ShowHost.join can send a cached view before the next code check, and asking selects one TV's code for all. A replaced screen may see stale room data or affect sound.

Make replacement terminal until explicit takeover. Bind a short lease to the account, game generation and current TV grant. Revalidate each screen before sending cached data and on membership or code changes. Test two tabs, replacement during handshake, code rotation and slot reuse.

### 13. TV information can be false, stale or arrive in the wrong round

`show/host.ts:195–258,288–313`, `show/tvFeed.ts:67–98`, `rooms.ts:show,race`, `live/lastRound.ts`, migration `20261224170000_party_last_round.sql`.

A seated phone supplies score, risk, progress and moment within bounds. Reactions have signed receipts. Neither the receipt nor the bounds verify a score. The 500 ms throttle queues scores but held flushes only progress. A last update can stay queued, and stale scores age out on another live message. Race messages identify round without game index or monotone tick. A delayed update can replace newer standings. The show uses its cached lit view while refreshing. The migration's race-ghosts branch checks membership independently of the final-round exception. Topic access alone does not prove any actual final-round payload is sent.

Use authoritative match summaries where available. Label other progress provisional and keep it out of decisions. Bind updates to game, round, phase and sequence, expire visibility at the phase deadline, flush trailing updates and clear stale state on a timer. Exercise party shown/dark, ordinary, rated and tournament rooms across TV, Follow, ghosts and fallback. Deny spectator access by default on stale state.

### 14. Replay revisions need to freeze dependencies

`games/curlchamp/sheet.ts:8–23`, `games/cueball/game.ts:sums`, `games/cueball/lag.ts:sums`, `games/blockzone/game.ts:110–115`, `field/record.ts`.

Curl Champ selects the current CURLING_REV. Blockzone derives its rules from Normal even when the ticket carries a different level. A later solo change can alter old live play, or the room can advertise difficulty the well ignores. Partial checksums can miss divergence, for example the lag's still flags and Cue Ball shot spin state. Field replay compares points, end and periodic checkpoints without an independent final winner comparison.

Pin each dependency and tuning table per live revision, restrict unsupported levels at deal time, include all rule-bearing state in a canonical final check and retain immutable golden records across builds. Append revisions. Never replace a historical fixture or result.

## Capacity and cost

### 15. Should fix · Budget the busiest second as well as the average

`field/protocol.ts`, `crowd/protocol.ts`, both hosts and phones, `field.ts:SqlStore,deliver`, `rooms.ts:deliver,show`, `show/host.ts:askAt`, Worker observability settings.

Illustrative full runs, excluding joins, countdown, retries, clock replies and show traffic. These counts are workload estimates. They are not measured bills.

| Case | Incoming player messages | Outgoing frame deliveries | Active duration at 128 MiB |
|---|---:|---:|---:|
| 60 s Rally or Puck Rush, 20 sends/s each | 2,400 | up to about 4,000 at 30 ms × 2 seats | 7.5 GB-s |
| 90 s Blockzone, idle 10/s each | 1,800 plus urgent presses | at most about 6,000 | 11.25 GB-s |
| 25 s Sprint, 16 active at 10/s and one listening TV | 4,000 | about 4,250 at 10 Hz × 17 | 3.125 GB-s |

For planning under Cloudflare's [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/), at 20 incoming WebSocket messages per request unit, $0.15/million units and $12.50/million GB-s, Rally's message plus duration subtotal is about $0.000112 and Sprint's $0.000069 before allowances. Verify current plan and rates. Add upgrades, alarms, Worker calls, storage, logs, app reads and separate show duration. Hibernation can reduce idle duration. A 60-second field writes roughly 30 periodic snapshots plus starts, points, ending and alarms. Each snapshot serializes the growing logs again. Sixteen crowd ticket requests alone initiate 48 room/player/private reads plus match checks. Show refresh can range from 30 seconds idle with phones to 200 ms between urgent asks.

Field and crowd accept sockets before validating hello. Neither has a bounded pending wait here. A 16-player crowd allows 960 messages/s at the seat caps alone, near the [per-object soft limit](https://developers.cloudflare.com/durable-objects/platform/limits/) of 1,000 requests/s as a planning warning, not a direct conversion from messages to HTTP requests. Preview messages bypass normal frame pacing. Each delivery scans sockets. A slow TV can fall behind. Field resync sends entire logs and replays from zero. Logging samples every invocation.

Cap pending and authenticated connections by role, time out missing hello, budget previews and resync separately, coalesce slow viewers and measure queued bytes. Use indexed socket groups and sample routine logs. Instrument CPU, duration, alarms, storage bytes, database calls and cost per completed match, including abandoned rooms.

### 16. Must fix before live · One SQLite row holds the whole match

`field.ts:34–56`, `rooms.ts` row storage, `crowd/game.ts:encodeCrowdRecord`, both host save/finish paths.

A 16-lane synthetic Sprint with 1,500 small events per lane encoded to 342,343 bytes. JSON containing just logs and the finished record took 1,308,694 bytes. This fits the 2 MB SQLite row limit today. The largest turn game advertises 30,043 ticks. Two such logs at even 40 bytes per JSON event exceed 2 MB before the final encoded copy. A long match can fail while saving, before any callback. Simply raising the replay cap worsens this. The callback limits of one million field and two million crowd characters are separate constraints.

Bound worst-case serialized bytes per revision before admission. Chunk immutable events by sequence, store a small checkpoint and terminal manifest, and avoid duplicating full logs in one row. Verify peak row, callback bytes, heap and replay CPU on maximum legal traces. Fail closed with a recoverable decision on write failure.

### 17. Minor · Gathering countdown can promise the wrong start

`crowd/host.ts:waitMessage,wake`, `crowd/phone.ts:receive`. One runner sees a deadline of gather plus six seconds even though fewer than two wait up to 15 seconds and may void. Send a distinct quorum deadline and start status, and refresh it when a runner leaves.

## Merge order

1. Reconcile the gameplay base with main first. Fetched main 73e2e2bc2 is already an ancestor of the report base. Land **#885** behind gates. Against the base, resolve `duel/roomFormats/draft.server.ts`, `duel/scoring.ts`, `rated/rated.server.ts` and `src/routes/duel.$code.tsx`. Preserve placeRev 2, placingPoints, clinchedBy, recorded opponents and the filtered shownResults while adding the live verdict. Prove the settlement and recovery contract before enabling any game.
2. Integrate **#887**, then **#888**. Each merged cleanly against #885 in isolation. They conflict with each other in `field/games.ts`. Keep both imports and registry entries, Rally first, and independent deal gates.
3. Integrate **wonderful-noether-14h8w2** last. It contains #885 already and conflicts with each game branch in the same registry. Append Cue Ball and Curl Champ. Verify five field entries and Sprint in its separate registry against the deployed supported endpoints. Resolve the additional base conflicts in `src/lib/tv/tv.server.ts` and `src/components/tv/TvScreen.tsx` preserving score detail, final hold, lost connection and sound deduplication. Review the SQL replacement against the then-current policy. Keep Worker SQLite migrations v1 through v4 in order.
4. Deploy dormant support, verify old records, then exercise private unranked rooms one game at a time. Enable crowd, show and party visibility independently. Ranked comes last. This order concerns the implementation branches only. Keep this report PR unmerged.

## What still needs real Cloudflare and phones

- On staging, prove the route, bindings, migrations, clocks, HMAC callback, alarm retries, hibernation and deploy restart. Lose the response after commit and prove one decision, one complete result set and one rating change.
- On two physical phones, swap Wi-Fi and mobile data, add asymmetric delay and jitter, and compare mirrored saves, shots, opener secrecy, finish order and the stored replay. Lock, background, switch networks, kill and reopen during countdown, play and settlement.
- Exercise a full 16-seat race plus TV, including late entrants, a slow TV, concurrent reconnects, TV code rotation and every final-round visibility mode. Verify sound transfers once and the fallback does not leak or duplicate updates.
- Measure maximum legal runs and abandoned rooms on the actual plan. Capture p95/p99 input delay, CPU, memory, row sizes, alarm lag, callback latency and billed units. Confirm rollback drains existing matches and leaves old records unchanged.
