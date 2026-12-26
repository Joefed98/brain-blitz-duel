# Ranked play, tournaments and player rewards

26 December 2026 · Launch review of `claude/gameplay-batch-dec22` at `580bb7eefa3f` · Draft for review only. Do not merge.

**Keep public access off.** Two competing finalizations can leave two first-place rows for one tournament. Score Attack can award pass progress twice for one finish. A completed rated duel can fail to reach rating history after a day. A shared phone can send an unowned offline round to the wrong account. These are separate problems with how the game identifies an earning event, when it finishes saving it and whose event it was.

The public ranked and tournament switches are off. Testers have best of three in Mixed, Puzzles and Arcade, plus Arena and Score Attack. Longer matches, free-for-all, single categories, Category Cup and Championship are gated. A launch blocker for a gated feature applies before enabling that feature. See `src/config/{ratedConfig,matchmakingConfig,tournamentConfig}.ts`.

Paths below start at `src/lib/` unless marked otherwise. SQL filenames omit the timestamp prefix in `supabase/migrations/`. Findings describe code paths and realistic player situations. Only the local checks listed near the end were run. I did not touch live data, test on phones or simulate real player abuse. Proposed fairness rules are recommendations.

## Ranked play

### R1 · A finished match can age out before it counts

**Must fix before strangers**

`rated/rated.server.ts:1144–1148,1314–1369,1412–1415`, `rated/match.ts:169–174`, `rated/ratings.server.ts:218–226`, `rated/ratingsAdapter.server.ts:271–274`. Both players close at the finish, or the service fails before saving the result. Settlement depends on another call. More than 24 hours later the rating validator refuses the original finish time, even before checking for a previously applied result. Only busy and error responses throw. The match can therefore become permanently settled as unrated, or lose the link to a rating already committed. Sweep finished rooms independently of clients, recover existing outcomes first, and accept validated historical server finish times. Test a 25-hour outage on both sides of the ratings commit, including a season change.

### R2 · Searches outlive the people who started them

**Must fix before strangers**

`rated/matchmaking.ts:126–190`, `rated/rated.server.ts:434–445,478–519`, `data/rated.server.ts:51–60`. The band grows from ±50 to ±100, ±150 and ±200 at 2, 4 and 6 seconds. Pairing uses the wider of the two ranges. Live pairing precedes recorded fallback at 8 seconds. A killed app leaves an unclaimed row with no freshness test. It can pull a fresh player straight into a wide match against an absent player. The oldest 200 rows can also hide a suitable opponent. The 20-second orphan repair covers claimed rows only. Renew a short server lease on poll, check it in the pairing transaction and filter by placement and rating before limiting. Show the effective range.

### R3 · A rematch can cross placement and overlap another search

**Must fix before strangers**

`rated/rated.server.ts:366–424,1421–1466`, `data/rated.server.ts:201–211`. Two players in different placement games meet. One graduates, but both can go straight back together. The rematch ignores a still-playing settlement response and bypasses normal pair eligibility, current moderation and open-match checks. An early accepter can also move on before the other accepts. Require a settled predecessor and reserve both players together, rechecking eligibility, placement, current queue and active rooms. Expire consent on a new search.

### R4 · A rematch can say waiting forever

**Should fix**

`rated/rated.server.ts:1426–1429,1444–1465`. The two acceptances succeed, then a rating lookup fails after the new ID is reserved but before the guarded room creation. Later calls follow that ID before checking the deadline. There is no match to show. Lease the reservation, include all lookups in recovery and expire a missing destination. Test process death as well as a thrown error.

### R5 · Repeated opponents keep paying

**Must fix before strangers**

`rated/match.ts:417–429,501–510,570–578`, `rated/rewards.server.ts:72–99`, `pass/joules.ts:63–88`. The fourth live meeting of a pair on a UK day freezes their comparison and stops 1v1 placement progress. Eligible participants still get match Joules on each new ID. The daily soft cap only halves further play. Friends playing agreed results can keep earning, and the pair rule alone cannot distinguish several cooperating accounts from independent opponents. Tie repeat rewards to counted play, review concentrated reciprocal wins and forfeits across opponents, and test the UK midnight reset. Shared devices or friendships alone should never trigger a penalty.

### R6 · When everyone disappears, someone wins by default

**Must fix before strangers**

`rated/matchmaking.ts:566–600`, `rated/rated.server.ts:1661–1736`, `rated/match.ts:440–475`. During an undecided live game, a common network outage can put both players beyond grace on the same review. The last heartbeat survives, with user ID deciding identical timestamps. The other player loses and every included game is rated as a loss. During setup the same selection can put an absent player back in search. Add an explicit all-absent outcome, preserve a clinched result, distinguish deliberate departures from a service outage and require a fresh heartbeat to requeue. Keep individual abandonment history for review.

### R7 · A stale settlement worker can publish a result

**Should fix**

`rated_settle_lease.sql:18–34`, `data/rated.server.ts:168–186`, `rated/rated.server.ts:1327–1374`. A slow worker resumes after another takes its lease. Release checks the claim time, but publication checks only settling status. The earlier worker can win the write with its own snapshot. The rating ID and reward keys protect against a second ordinary payment. The risk is mismatched snapshots. Fence completion with the lease token and compare the committed rating input to the final report on takeover.

### R8 · Long careers can break the active-match check

**Should fix**

`data/rated.server.ts:109–145`, `rated/rated.server.ts:406–408,1555–1570`. A veteran's entire match membership is fetched before filtering for active matches or common opponents. At a REST row cap a current match can be absent, and a long ID list can exceed request limits. This can admit another match, block search on error or undercount head-to-head. Use indexed server joins for active membership, latest opponent and pair aggregates. Check with a history larger than the deployed cap.

### R9 · Two answers to who won a tied match

**Should fix**

`rated/matchmaking.ts:435–457`, `rated/rated.server.ts:1221–1225,1537–1545`, `rated/match.ts:431–448`, `rated/w3Binding.ts:353–375`, `rated_career.sql:68–84`. At one game each plus a draw, higher points or lower time can put a winner in the settlement while the rating row says draw. Career and the normal report both use the rated answer and agree on rounded rating movement. The report falls back to the other answer without ratings. Store one canonical outcome for new matches and label the tiebreak separately. Check both seats, a forfeit while ahead and a missing rating response. Leave historical scores intact.

### R10 · The career page can forget an opponent it knows

**Minor**

`rated_career.sql:56–66`, `rated/career.server.ts:144–169`. The other player's page looks for them in the viewer's top 20 rivals. A less frequent opponent can have a real head-to-head record but no record on that page. Query that pair directly under the existing visibility checks. Keep the top 20 for the list.

### R11 · The placement reveal mixes snapshots

**Should fix**

`rated/w3Binding.ts:379–395`, `src/components/rated/RatedMatchScreens.tsx:555–578`. If standings move before the reveal loads, the player sees a mixed snapshot. The overall rank is historical but the reveal object uses current pool ratings and ladder distribution. The win/loss summary also requires five results even when a reset uses three. Read stored pool changes and placement length, label any live comparison and omit unavailable history.

The recorded opponent path has meaningful safeguards. `rated/matchmaking.ts:270–331` checks ownership, recent opponent, age, daily uses, flags, choice, Normal level, current signatures and the beginner threshold. `rated/match.ts:395–415,460–501` distinguishes an older flagged match from a new broken log scored zero, weights pool and category comparisons separately and limits recorded-owner movement. A recorded owner can have rating movement without a new live career entry. Test that distinction when explaining a rating change between visits. Single-category play should stay off until `rated/ratingsAdapter.server.ts:157–159` can map it to a rating.

### R12 · A short free-for-all queue has no finish line

**Should fix**

`rated/multi/multiQueue.server.ts:26–52,80–90`, `rated/multi/rules.ts:80–99`. Three players waiting for four, or seven for eight, can sit at the widest band indefinitely. The live poll requires a complete group and never invokes the recorded fill plan. Once a match does start, tied stayers share places and leavers rank below them. Before enabling, give a server deadline and offer an explicit switch to another format. Do not silently change the rated field.

## Tournaments

| Format | Entry and small fields | What decides the result and prize |
| --- | --- | --- |
| Arena | Free. One to three at start cancels despite the late-entry window. | Played duels only. Points, wins, total, last win then ID. Gold starts at four entries. |
| Score Attack | 50 coins or ticket, including Cup tickets while Cup is off. A lone entrant pays the entry fee. | Total, time, finish timestamp then ID. A final started round gets its clock. No medal or coins below five entries. |
| Category Cup | 150 coins or ticket. Under 16 cancels with refunds. | Five to seven Swiss rounds, rotating byes. Points, Buchholz, head-to-head, total then entry order. Fixed prizes through eighth subject to field limits. |
| Championship | Top 64 by monthly Score Attack standings. Under 16 means no event or charge. | Seeded elimination with byes and a third-place match. Exact ties advance the higher seed. Top eight get prizes, with champion frame and hall of fame. |

See `tournaments/rules.ts:73–93,171–205,297–314,363–401`, `eventRules.ts:58–77,117–148,191–224` in that folder, `tournaments/{swiss,knockout}.ts` and `src/config/tournamentConfig.ts`. The schedule uses UK civil time for starts and Score Attack day boundaries. Advance entry windows use elapsed hours. Run both UK clock-change Sundays with a last-round timeout and a delayed payout. A 24-hour advance window can open one wall-clock hour earlier or later than players expect. Display actual opening times.

### T1 · Score Attack also earns friend-challenge credit

**Must fix before strangers**

`tournaments/tournaments.server.ts:895–901,1037–1055`, `joules_rework.sql:92–136`, `pass/pass.server.ts:172–202,673–704`. A normal unflagged finish gets a tournament key worth 150 base Joules. Opening the pass also picks up the same finish under a different key. A local PostgreSQL fixture for 26 December returned `score_attack:2026-12-26` as kind `challenge`, base 100. Below caps that means 250 instead of 150 and one of five friend slots consumed. Explicitly select the two Daily kinds and friend challenges in both activity branches. Test the ledger and weekly counters after two syncs and after cancellation.

### T2 · An entry can be charged after the Cup field freezes

**Must fix before strangers**

`tournaments/tournaments.server.ts:418–451`, `tournaments.sql:285–324`, `tournaments/eventsFlow.server.ts:158–205`. A request begins just before closing, then waits while the tick reads entries and seeds the Cup. The entry transaction checks finished/cancelled status but accepts live events and uses no closing timestamp. A player can pay without a seat. Freeze registration and capture eligible entries under the same event lock. Recheck database time and format-specific late entry before debiting. Race the last entry against start and cancellation.

### T3 · A ban during the event need not stop a prize

**Must fix before strangers**

`tournaments/tournaments.server.ts:433–440,694–698,829–850,910–933,1077–1116`, `tournaments/eventsFlow.server.ts:169–201,420–451,465–496`. Moderation is checked at entry, Arena readiness and Championship selection. A player banned after posting a score can remain in standings and payouts. A grading flag is a separate check. Define which sanctions disqualify, recheck at pairing and before finalization, hold disputed prizes, and apply explicit Swiss and bracket walkover rules. Check a ban after the final game but before credit.

### T4 · Arena can reward a small cooperating group

**Must fix before strangers**

`tournaments/tournaments.server.ts:510–531,588–619,829–850,1081–1087`, `tournaments.sql:550–594`. Only the most recent opponent is avoided temporarily. Repeat duels still add points, streaks and Joules. Registered entrants unlock medals even if only two play. A thin field of friends can determine the podium without broad competition. Require a minimum active field, limit scoring and rewards against repeat pairs and review one-sided streaks. Keep a low-population mode where players know the stakes before joining.

### T5 · Arena Ace can disagree with a game win

**Should fix**

`tournaments/tournaments.server.ts:588–600,646–663`, `rated/matchmaking.ts:418–425`, `tournaments.sql:550–559`. Duel winners use placing facts. SQL independently rebuilds the eight-game streak from raw score then time. Equal scores with different times and no placing facts draw in the game but extend one SQL streak. A race or survival placing can also reverse score order. Pass each server-decided game winner to the streak transaction and test a split across two duels.

### T6 · Paid events can still owe rewards

**Must fix before strangers**

`tournaments/tournaments.server.ts:601–620,1063–1071,1104–1130`, `badges/rules.server.ts:100–118`, `data/tournaments.server.ts:97–105`. A failed winner badge is logged and swallowed, then the event can be marked paid. Ordinary badge evaluation excludes these badges. Arena Joules and Ace also run only on the first settled response, leaving a crash gap before a debt can be written. Unpaid events stop being scanned after three days. Record all obligations with the result, retry until individually acknowledged, and alert on age. Include associated legendary coins.

### T7 · The big event can remain unpaid on paper

**Should fix**

`tournaments/eventsFlow.server.ts:140–152,553–561`. If the awarded timestamp succeeds but the paid timestamp fails, the next tick returns early on the former. Repeated payout calls are keyed, but bookkeeping never closes. Commit both flags together or repair the second after verifying the receipts. Use the stored finish time for Joules. A retry at midnight currently uses the retry day, possibly a different season.

### T8 · Large fields can silently lose entrants

**Must fix before strangers**

`data/tournaments.server.ts:161–164,274–293`, `data/tournamentEvents.server.ts:137–150`, `tournaments/platform.server.ts:26–32`. Entrants, Arena players, results and a full month's qualifying results use unpaged reads. At a configured REST cap even a modest daily field can exceed the monthly limit. A successful partial response can seed the wrong qualifiers or omit a paid entrant. Aggregate in SQL or paginate a stable snapshot and reconcile counts before finishing. Verify with a deliberately small local row cap. The deployed limit was not measured.

### T9 · Championship qualification ends before the month does

**Should fix**

`tournaments/eventRules.ts:85–92,134–145,202–206`, `data/tournamentEvents.server.ts:137–150`. Players are promised the month's best ten totals. The draw starts on the last Sunday at 19:00 UK and counts only finished events. That Sunday's live Score Attack and subsequent days cannot help, while a delayed start may include more days. Publish and persist a qualification cutoff, assign later events to an explicit period and wait for all included results.

### T10 · A lone entrant can take first with no prize

**Should fix**

`tournaments/rules.ts:363–401`, `tournaments/tournaments.server.ts:188–210,954–955,1081–1106`. This follows the prize table. It is a purchase expectation risk. A lone Score Attack entrant spends coins or a ticket and even a perfect run earns no first-place trophy. At close, partial attempts are eligible too. Show the live minimum and incomplete-run policy before payment and offer a refund or a free practice conversion below quorum. Keep the existing once-only cancellation keys for coins and tickets in `tournaments.sql:343–369`.

### T11 · A Swiss disqualification can still affect opponents

**Should fix**

`tournaments/eventsFlow.server.ts:420–451,465–496`, `tournaments/swiss.ts:104–135`. An early flagged entrant can remain in later pairings and the full Buchholz and head-to-head calculation. Only the final list removes them. Two clean players tied on points can exchange prize places because of results against that entrant. Specify treatment of prior results, remove disqualified seats from future draws and calculate tiebreaks on the published eligible field.

### T12 · A losing finalizer can still write winners

**Must fix before strangers**

`tournaments.sql:147–155,612–625,644–667`, `tournaments/tournaments.server.ts:1013–1026,1077–1116`. The finish transaction inserts results before checking whether the event is still open. A stale tick with a different set of players can append more results even though it reports failure. I called the local function twice with different one-player first-place snapshots. It returned true then false and stored **two first places**. Payout deduplicates per user, so both could be paid if the second row arrives before the prize read. The closed Score Attack board also recomputes live ranks. Lock and transition the event first, persist exactly one snapshot in that transaction, enforce unique places where ties are broken and render and pay that snapshot. Retry an identical snapshot, a conflicting one and cancellation in either order.

## Economy and accounts

### Where value moves

| Value | Earning, spending and reversal paths checked |
| --- | --- |
| Stars and gems | `practice/progressRules.ts:22–65`, `practice/progress.server.ts:55–83`, `practice_progress.sql:153–225`. Practice scores of 175+ on a star level earn one per game and level. Best improvements do not stack stars. Retired games leave the live count. Gems unlock for accounts. Stars are never debited. |
| Pass | `pass/{pass.server,joules,weekly}.ts`, `joules_rework.sql`. Daily puzzle and arcade pay 200 each, friend and Practice challenges 100, Classic stars 150, rated wins 150 and other short results 100, Arena duels 100, event finishes 150 before limits. Rooms and ordinary Practice feed weekly goals without direct credit. Weekly awards bypass the 4,000 soft cap. Free and premium claims spend no Joules. |
| Coins, inventory and consumables | `badges/badges.server.ts:67–106`, `challenges/challenges.server.ts:54–128`, `shop/shop.server.ts:341–462`, `plus/plus.server.ts:83–175`, `pass/pass.server.ts:385–425,550–619`. Sign-up, legendary badges, challenge completions, prizes, pass, Plus and tester packs feed balances. Shop purchases and entries spend coins. Pass and Plus can grant consumables. Daily freezes debit once per covered day (`badges_titles.sql:403–435`). Tickets are spent and restored through entry and cancellation. |
| Looks and recognition | `economy/economy.server.ts`, `badges/rules.server.ts`, `rated/rewards.server.ts`, `seasons/seasons.server.ts`. Inventory ownership gates equipping. Bundles use one spend line per item. Claims also grant titles and cosmetics. Badge evaluation uses stored facts plus explicit event awards. Founding, competitive and champion frames have separate grants. Season close and reset are administrative. |

### E1 · Offline speed can become permanent progress

**Must fix before strangers**

`duel/practice.functions.ts:304–307,352–359,393–415,587–612`, `duel/practiceReceipt.ts:19–23`. The server verifies the sealed deal and grades the answer. A queued answer, including a disconnected live round, has no trusted receipt clock. A wrong or dishonest remaining time can change a speed-sensitive grade near 175, its rewards and eligibility for the recorded opponent pool. Replaying inputs alone cannot establish elapsed wall time. Persist timing provenance, preserve verified achievements and keep unverifiable speed bonuses out of competitive sources. Offer a timed online confirmation where a reward depends on speed.

### E2 · A shared phone can assign a round to the next account

**Must fix before strangers**

`offline/queue.ts:130–140,170,277–321`, `practice/useProgress.ts:34–54,100–111`. Known owners normally wait for their own session. Older runs and rounds saved when identification fails have no owner and match any player. A later login can see and submit them. A separate race occurs if the session changes during a request. The reply can update the next player's display cache even when the server credited the original player. Bind the owner when the deal starts, quarantine unknown ownership, recheck the session before applying replies and key cache writes to the captured identity.

### E3 · A grade can be confirmed without a durable play

**Must fix before strangers**

`duel/betaRecord.server.ts:235–259,295–327`, `duel/practice.functions.ts:393–405,457–458,610–612`, `offline/queue.ts:299–321`. A failed insert or missing caller can leave progress null. The phone treats a graded response as final, even though no player-owned row exists for later repair. This differs from a stored pending play, which `practice/progress.server.ts:37–60` can recover. Return an explicit durable receipt for eligible plays, retry missing receipts under the same key and distinguish a permanently uncounted example from temporary failure.

### E4 · Challenge credit can vanish while the star survives

**Must fix before strangers**

`challenges/challenges.server.ts:65–83,96–118`, `duel/practice.functions.ts:484–523`. A challenge write fails during a qualifying run. The loop logs it, continues and can save an empty or partial completion list as the finished answer. The pending coin payer only sees completions that exist. Commit evaluation and the completion receipt together or keep incomplete evaluations queued by play and challenge. Test a failure on the second of two completions and verify both coins and pass credit once.

### E5 · A delayed resend can count as another play

**Should fix**

`practice_play_once.sql:1–52`, `duel/practice.functions.ts:81–94,587–612`, `offline/queue.ts:271–298`. Deal receipts are pruned after 60 days. Unresolved phone runs have no such limit. If a reply is lost and a still-readable deal returns after pruning, it can become a second play for weekly counts. The unique star and challenge identities still limit those awards. Align receipt retention with the accepted lifetime of a deal, keep a compact durable identifier and return retryable failure when the first-answer check is unavailable.

### E6 · A rated result can announce more than the pass received

**Should fix**

`rated/match.ts:577`, `rated/rewards.server.ts:72–80`, `rated/w3Binding.ts:405–410`, `pass/pass.server.ts:698–719`, `src/components/rated/RatedMatchScreens.tsx:402–407`. The tile uses the nominal award. A player above the soft cap can see 150 for a win and receive 75. A closed pass or pending debt can also yield no immediate credit. Return the actual ledger amount or an explicit pending/ineligible state and reconcile the tile after retry.

### E7 · A duplicate claim can restore a removed entitlement

**Should fix**

`pass/pass.server.ts:550–570`, `pass_claim_together.sql:18–43`, `season_pass.sql:335–346`, `pass_titles_test_rewards.sql:144–168`. Payment and recording are now atomic. However item and title grants run before discovering a duplicate. After test cleanup removes a free item but keeps its claim, a delayed retry while the same track remains available can grant it again. Lock and reserve the claim first inside the transaction, return its existing receipt on duplicate and require an explicit authorized restoration. Check premium access again under that lock during revocation.

### E8 · Reversals can consume later legitimate earnings

**Must fix before strangers**

`pass_titles_test_rewards.sql:106–143`, `joulz_plus.sql:648–708`, `economy.sql:543–562`. A tester spends all test coins. Cleanup takes zero and leaves no reversal key, so a rerun after genuine earnings can take those coins. A partial recovery writes a key and stops further collection. Separately the generic refund accepts any negative line, including administrative clawbacks, and only knows how to remove linked inventory. Record a final disposition even for zero recovery, isolate test value and restrict refunds to supported original spend types. Route event refunds through entry cancellation. Test zero, partial and full balances twice with intervening earnings.

### E9 · Plus can miss a new season

**Should fix**

`plus/plus.server.ts:91–140`, `plus/passBinding.server.ts`, `pass/pass.server.ts:599–619`. The premium grant marker is keyed by membership month. A new season that starts during a month already marked paid can be skipped until the member's next month. Track premium by membership and season, keep coins and freezes monthly, and report actual grants rather than the number of elapsed months. Test a season rollover one day after renewal.

### E10 · Guest progress warnings miss unsent rounds

**Should fix**

`account/auth.ts:5–19,165–179`, `account/account.server.ts:350–364`, `offline/queue.ts:277–289`. Linking a new account retains the guest ID. Signing into an existing one leaves the guest rows behind. With only pending offline runs the server counts can all be zero, so the warning can miss the only progress the player cares about. Include the local owned queue in the warning and offer to sync before switching. Do not silently transfer guest progress.

### E11 · Deletion can leave stale identity inside stored results

**Should fix**

`matchmaking_practice_and_forget.sql:81–108`, `forget_user_more.sql:17–39`, `rated/rated.server.ts:1274–1291`, `tournaments.sql:70–81,323`. Deletion removes owned runs and rekeys relational seats. The shown cleanup does not traverse settled result JSON containing historical player IDs, ratings and leavers. Entry rows cascade while the stored entrant counter was incremented separately. A deletion can therefore leave different identities across reads or a prize threshold based on vanished entries. Verify installed deletion triggers, resolve removed identities through a consistent tombstone at read time and freeze an explicit eligible field. Test deletion between entry and payout and reopen the survivor's report. This finding concerns retention and consistency. I did not observe public exposure.

### E12 · Starting sign-up is not the Founding Player cutoff

**Minor**

`accounts_profiles.sql:95–114,193`, `account/account.server.ts:200–242`, `badges/badges.server.ts:90–106`. A guest starts on 25 January but completes the profile after midnight. Only database profile creation strictly before 26 January 2027 00:00 Europe/London qualifies. A local boundary check returned true one microsecond before and false at midnight. Keep this rule, state “Finish creating your account before midnight UK time” with the date in the signup flow, and verify delayed badge, legendary coins and frame settlement uses the original flag.

### E13 · A new season hides unclaimed rewards early

**Must fix before strangers**

`pass/pass.server.ts:76,115–154,550–570`, `season_pass.sql:619–643`, `docs/economy/pass.md:49`. The advertised claim window continues for 14 days. If the next season begins immediately, the server selects the newest visible season and accepts only track and level. A returning player loses access to the older reward. A stale tap can even claim the new season's corresponding level if eligible. Accept a season and epoch identifier, validate the selected window and entitlement server-side and keep every claimable season visible until its deadline. Test adjacent seasons, a late offline sync and both UK clock changes.

## Local verification and limits

I used synthetic players and local PostgreSQL 17 with the repository migrations. The focused checks exercise existing safeguards. A passing check does not cover all the interleavings above.

| Local check | Result |
| --- | --- |
| `rated-matchmaking-check` | Pass, 117 assertions |
| `reliability-rated-check` | Pass, 70 assertions including lease recovery |
| `reliability-economy-check` | Pass, 58 assertions including lost responses |
| `tournaments-check` | Pass, 194 assertions including database tests |
| `tournament-events-check` | Pass, 63 assertions |
| `career-check` | Pass, 48 assertions |
| `audit-local` (ad hoc) | Confirmed T1's extra source row and the correct E12 boundary. No live pass payment attempted. |
| `audit-finalize` (ad hoc) | Confirmed T12 at the SQL function with conflicting snapshots. No second payout attempted. |
| Ranked and calendar checks (ad hoc) | Same valid 2–0 input accepted immediately and refused at +25 hours. A day-old waiting row paired at a 200-point gap. Simultaneous absence produced one leaver. London midnights spanned 23 and 25 hours on 28 March and 31 October 2027. |
| `audit-reversal` (ad hoc) | Confirmed E7 and E8. The duplicate level-six claim restored the bronze frame. A second cleanup removed all 100 newly earned challenge coins after the first cleanup recovered zero. |
| `offline-practice-check` | Fail, incomplete. The full run and the scenario rerun (part 2/3) both missed the Cups start despite visible game text, then failed the waiting-round assertion. The full run also missed the expected second send and failed asset retry checks. I stopped both after the repeated failure, so browser-close errors and aggregate counts are inconclusive. Repeat on an unloaded runner with the offline score flag enabled. These tests did not demonstrate a cross-account credit or a duplicate play. |

## Ten fixes I would make first

1. **T12** Make one final standings snapshot authoritative and reject all later writes before inserting results.
2. **T1** Remove Score Attack from friend-challenge activity and reconcile the two earning paths.
3. **R1** Settle finished matches without a returning phone and recover old rating receipts.
4. **E2** Bind offline progress to the player across sign-in, upload and response.
5. **E3** Require a stored play receipt before confirming an offline round.
6. **E1** Separate verified timing from offline estimates wherever speed changes rewards or ranked opponents.
7. **R3** Reserve both rematch seats only after settlement and fresh eligibility checks.
8. **T6** Record unpaid badges, Joules and prizes durably with their source results.
9. **E8** Close test reversals exactly once before any real balances coexist with test value.
10. **R5** Stop repeat-pair farming and apply the same participation review to Arena (T4).
