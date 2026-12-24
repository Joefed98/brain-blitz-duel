# Joulz server and data audit · 24 December

## Top ten

| Rank | Severity | What can go wrong |
|---|---|---|
| 1 | must fix before strangers play | A failed result read can turn a rated match into zero scores. |
| 2 | must fix before strangers play | A rated match can stay in settlement after ratings have changed. |
| 3 | must fix before strangers play | A Daily or challenge answer can be acknowledged without being saved. |
| 4 | must fix before strangers play | A finished attempt can be missing from the board. |
| 5 | must fix before strangers play | A failed deal can leave the day's room unusable on retry. |
| 6 | should fix | A series or rematch can lose the winner when a read fails. |
| 7 | should fix | A rated win can miss its pass credit. |
| 8 | should fix | A practice score can arrive without its star or challenge progress. |
| 9 | should fix | A shop purchase can succeed and then report failure. |
| 10 | should fix | A pass reward can arrive while its claim is still open. |

Reviewed commit `9524cbd680d734769382d88bdbfb619714c6e802`. Paths below start at the repository root. The failure cases below are code traces. Reproduction steps describe local regression tests to add, not observed production incidents. Use a fake data adapter returning the usual Supabase error object, without throwing. That distinction matters because several handlers only catch exceptions.

## Ranked findings

### 1 · Must fix before strangers play · Rated results
A database read failure can replace both players’ earned scores with zeros before rating calculation.

- **Reproduce** Finish a non-tied match in a local fixture and return null data plus a read error from readRoomResults during settlement.
- **Evidence** `src/lib/data/results.server.ts:13–15` returns both fields. `src/lib/rated/rated.server.ts:1216–1222,1239–1246` discards errors from players, results and private puzzles and substitutes empty arrays. Lines 1069–1085 score absent rows as zero. A recorded opponent still has its saved scores.
- **Fix** Require successful reads and a complete roster before building the result. Reserve absent-answer scoring for a successful query. Compare the retried outcome with a clean settlement.

### 2 · Must fix before strangers play · Rated finish
A player can see a finished match once and then be sent back to waiting on the next poll.

- **Reproduce** Let ratings commit, fail only markSettled, then poll the same match. Also stop the worker just after claimSettle.
- **Evidence** `src/lib/data/rated.server.ts:155–179` claims playing → settling and returns an error value on a failed update. `src/lib/rated/rated.server.ts:1202–1215,1245–1253` ignores that value, returns settled, then treats any unfinished non-playing state as playing on re-entry. No lease expires in this path.
- **Fix** Check error and affected row count. Lease the claim and reconcile abandoned claims against the existing match ID before retrying. Test interruption on both sides of the ratings write.

### 3 · Must fix before strangers play · Daily, challenges and async tournaments
A player can submit on time and later receive zero for a missed round.

- **Reproduce** Fail the first conditional answer update on an open round, read the reply, then reload after the deadline.
- **Evidence** `src/lib/data/async.server.ts:144–160` returns data and error. `src/lib/duel/asyncRoom.server.ts:681–682` maps every empty response to success with alreadySubmitted. Lines 471–487 can later mark the open row missed. `src/lib/duel/asyncRoom.functions.ts:99–101` also skips the normal input record on that reply.
- **Fix** Propagate database errors as retryable. For a successful zero-row write, read back the stored result and distinguish an answered round from a missed one.

### 4 · Must fix before strangers play · Async standings
A player's finish can be recorded in events while the board still has their old total.

- **Reproduce** Save the final answer, fail only updateAttempt, then compare the attempt row, round rows and finish event on reload.
- **Evidence** `src/lib/duel/asyncRoom.server.ts:417–452,508–512,718` computes totals, ignores the write result, emits a finish and returns the computed state. The view refreshes totals when it closes a missed round. All answered rounds need no such closure. `src/lib/data/async.server.ts:87–98` returns the error without verifying affected rows.
- **Fix** Aggregate committed rows in the same transaction as the answer, or queue repair by attempt ID. Emit finish only after commit. Reconcile a stale total on read.

### 5 · Must fix before strangers play · Daily deal
The first failed setup can leave everyone retrying a room without the data needed to play.

- **Reproduce** In a disposable database, interrupt room creation between the room insert and its private half, then request the same daily key again.
- **Evidence** `src/lib/duel/asyncRoom.server.ts:172–187,201–211` performs two writes. A duplicate key returns the existing room before the second insert. There is no rollback in this function.
- **Fix** Insert both halves in one transaction and publish only a complete deal. Detect incomplete existing rooms and stop with a repairable error. Never pair a new random half with an existing board.

### 6 · Should fix · Room series and Play again
A temporary results outage can make a decided game look drawn or lose a tie-break winner in history.

- **Reproduce** Finish a series game with unequal scores, fail readRoomResults during seriesContext, then repeat with a tie decided by time at rematch.
- **Evidence** `src/lib/duel/duel.functions.ts:1587–1602,1780–1795` uses an empty array on null, computes the winner and can proceed to restart the room. The restart error check comes after the missing read.
- **Fix** Stop before recording or restarting on any results error. Compute and archive the winner from one consistent snapshot.

### 7 · Should fix · Rated pass progress
An eligible player can get their rating change without the Joules for that match.

- **Reproduce** Fail only the pass credit for one player, finish the match and request the settlement again.
- **Evidence** `src/lib/rated/rewards.server.ts:68–76,103–110` logs the failure and returns zero. `src/lib/rated/rated.server.ts:1204,1245–1249` can cache the settlement and return it next time without invoking rewards. The stable match key in `src/lib/pass/pass.server.ts:674–685` helps only if retried.
- **Fix** Persist pending credits per match and player, retry under the original key and distinguish failure from a legitimate capped award.

### 8 · Should fix · Practice progress
A player can see a grade for a qualifying run that never contributes to account progress.

- **Reproduce** Let the practice row insert succeed and fail the subsequent progress RPC for a signed-in qualifying play. Compare the reveal with the star count after reload.
- **Evidence** `src/lib/duel/betaRecord.server.ts:45–62,239–246,284–291` wraps insert and count in a best-effort operation. `src/lib/duel/practice.functions.ts:388–410,422–429` depends on the count callback for challenges but returns the grade separately.
- **Fix** Persist a progress job with the play, retry by play ID and show pending sync until counted or explicitly excluded.

### 9 · Should fix · Shop
A player can be charged and receive the item while the buy request appears to fail.

- **Reproduce** Complete a single item purchase and fail a following catalogue lookup. Verify wallet and inventory before retry.
- **Evidence** `src/lib/economy/economy.server.ts:122–123,410–415` and `src/lib/shop/shop.server.ts:351–360` await metadata after the purchase RPC. The second lookup supplies analytics. The duplicate branch at 362–363 provides recovery for a repeated key. This is an ambiguous receipt, with no demonstrated second charge.
- **Fix** Return the committed receipt before optional enrichment. Reconcile the wallet using the same request key on uncertain replies.

### 10 · Should fix · Pass claims
A player can get a reward and still see it as claimable.

- **Reproduce** Fail recordClaimRpc after a successful grant, reopen the pass and retry the same level.
- **Evidence** `src/lib/pass/pass.server.ts:378–410,436–472` grants first and records the claim separately. Coin and consumable duplicates, already owned items and existing titles are accepted on retry. The claim list drives the button.
- **Fix** Commit both changes together or persist an incomplete claim for automatic reconciliation. Keep the stable key. No double payout established.

### 11 · Should fix · Live migration window
Busy rooms can stall during an upgrade through the public ID migration.

- **Reproduce** On a populated staging copy hold a player update open, apply `supabase/migrations/20261117500300_public_player_ids.sql:103–104` in its normal transaction and measure waits and WAL for the backfill. Also time the check validation in `20261111101500_practice_progress.sql:29–30`.
- **Evidence** The two updates cover all unfilled live and archive rows. The practice constraint is added with immediate validation. A fresh install measures neither contention nor scan time.
- **Fix** For deployments still crossing these versions, rehearse with production-size copies, set a short lock timeout and plan a quiet window. For future changes batch backfills and validate constraints separately. Leave deployed migrations intact.

### 12 · Minor · Duplicate write costs
Each player join and round insert maintains two equivalent unique indexes.

- **Reproduce and evidence** Compare pg_indexes on the migrated database. `supabase/migrations/20260909205823_123d91e8-755f-4c5c-9d31-7aa15436e6d9.sql:23–24` creates duel_players_duel_slot_key and round_results_duel_slot_round_key. PostgreSQL 17 also listed the constraint indexes on exactly (duel_id, player_slot) and (duel_id, player_slot, round_number).
- **Fix** Verify dependencies and remove only redundant standalone indexes in a future migration using an appropriate concurrent operation.

### 13 · Minor · Room chat query
Reading a quiet sender’s recent messages can scan a busy room’s other messages.

- **Reproduce and evidence** Compare EXPLAIN ANALYZE on a large uneven staging room for `src/lib/data/chat.server.ts:13–26` called at `src/lib/duel/chat.functions.ts:93`. The fresh database has only the primary key and (duel_id, created_at DESC). The sender filter is residual.
- **Fix** Measure rows removed and latency first. If material, test (duel_id, sender_user_id, created_at DESC). No production slowdown measured.

### 14 · Minor · Practice regression check
The receipt check reports two failures even though both relevant timestamp operations remain in the source.

- **Reproduce and evidence** Run bun scripts/practice-receipt-check.ts. Lines 114 and 116 expect two timestamp sites and a specific destructuring order. `src/lib/duel/practice.functions.ts:198,220,238` has three including Same deal. `src/lib/duel/practiceSeal.server.ts:106,115–116` also extracts the classic clock revision.
- **Fix** With the owner’s approval, test each deal path and the returned fields directly. Preserve every existing behavioral assertion.

### 15 · Minor · Three Cups receipt parity
A room and practice can count different misses for the same incomplete log.

- **Reproduce and evidence** Run bun scripts/room-practice-grade-check.ts. Six comparisons at 80 ms and 1.2 s differ by 11 versus 12 errors and misses, including the empty log. Both grades are zero. `src/lib/duel/standard/cups.server.ts:30–37` passes the receipt cutoff to replay and `src/lib/duel/cups.ts:295–301` stops counting before a pick window closes.
- **Fix** Compare identical authoritative receipt times and define what a still-open pick should show. Keep a boundary test on each side of the last close. No evidence of a points difference here.

## Controls and coverage

- **Room writes** `src/lib/duel/duel.functions.ts:1205–1211,1240–1271` resolves the authenticated participant, grades against the stored puzzle and writes resultColumns from the grade. The slot/round unique constraint handles retries. `src/lib/duel/roomGrade.server.ts:35–58` bounds time by receipt and calls gradeAnswer. `src/lib/duel/gradeAnswer.server.ts:37–84` dispatches logs and moves by game and revision.
- **Practice and async** `src/lib/duel/practice.functions.ts:302–310,345–358,569–572` opens the deal and computes a grade. Offline packs have different timing guarantees. Daily and challenge rounds use the caller’s attempt (`src/lib/duel/asyncRoom.functions.ts:25–45,69–101`) and gradeRoomAnswer (`asyncRoom.server.ts:624–628,661–681`). The reviewed scoring paths derive score and correctness on the server. This is not a universal guarantee for every game, import, historical revision, ghost or tournament writer.
- **Ratings** Settlement uses stored results and the ratings adapter (`src/lib/rated/ratingsAdapter.server.ts:268–271`). `src/lib/rated/ratings.server.ts:218–226,286–287` loads state and applies the calculated match by RPC. See 1–2 for failure semantics.
- **Identity and rewards** Account and wallet calls use context.userId (`src/lib/account/account.functions.ts:39–41`, `src/lib/economy/economy.functions.ts:68–72`). Daily activity maps to pass keys in `src/lib/pass/pass.server.ts:173–174,194–202`. Local economy and pass checks exercised duplicate handling. No independent high-contention or live payment test.
- **Database** All 155 migrations applied on a clean local PostgreSQL 17.12 harness. Grouping pg_class regular tables by namespace and relrowsecurity gave public 129/129, accounts 2/2, economy 1/1, plus 1/1, shop 2/2, pass 1/1, tournaments 1/1, analytics 1/1, realtime 1/1 and moderation 3/5. Both private moderation flag tables lacked authenticated schema usage and SELECT. Harness auth and migration bookkeeping were outside app RLS coverage. RLS enabled alone cannot establish effective access.
- **Column review** Compared information_schema.column_privileges with pg_policies. The phone’s round_results SELECT includes submitted answer and extra, gated by participant plus own slot or ended round. These are player submissions. Neither duel_secrets nor async_room_secrets appeared in phone SELECT grants. The unblock bank has a solution column in the grant inventory but RLS with no read policy in this database. Keep server-only tables free of phone grants as defense in depth. No production role or payload certification.
- **Index coverage** The fresh catalog covers room/slot results, duel/user membership, async room/round, attempt/round and board order. Home’s featured lookup (`src/lib/data/practice.server.ts:96–105`) can bound a player’s day via (user_id, created_at) then filter game and flags. No production query frequency, sizes or EXPLAIN statistics. Findings 12–13 distinguish confirmed redundancy from a candidate index.

## Local checks and limits

Passed migrations-check (104), economy-check (179), pass-check (225) and ratings-check (272). Failed practice-receipt-check (2 of 3,180) and room-practice-grade-check (7 problems across a run with 45,431 comparisons, 109 active games covered and 8,366 stored entries matching their scores). Alongside finding 15 the latter expects two literal calls at `scripts/room-practice-grade-check.ts:238`. One branch now intersects answered slots with active players at `src/lib/duel/duel.functions.ts:993,1122–1129`, the other calls activeAnsweredCount at 1307. Verify the behavior with disconnected and eliminated players before revising the source check.

This is a defensive correctness review of selected paths. No exploit discovery, modified-client testing, cross-account probing, exhaustive endpoint or writer certification, live Supabase, production migration rehearsal, fault injection or physical phone testing. The listed test scenarios are proposals unless explicitly reported as run. Later browser and supporting check outcomes are in the companion report.
