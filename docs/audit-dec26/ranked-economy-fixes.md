# Ranked and economy fixes (26 Dec 2026)

What was done about `docs/audit-dec26/ranked-and-economy.md` (on branch `codex/ranked-economy-audit-dec26`). Every fault below was looked for in the code first; "proved by" names the section of the check
that fails on the batch as it was and passes now. **Nothing here was tested on a phone.** No stored result, rating,
balance or play is rewritten; matches and events already settled stay as they are.

Checks: `reliability-tournaments-check` (T), `reliability-ranked-check` (R, E6, E11), `reliability-practice-check` (E1 to
E5), `reliability-rewards-check` (E7 to E9, E13), `guest-unsent-check` (E10). All run on a local PostgreSQL 16 with the
repository's migrations.

## Joe's decisions (26 Dec 2026)

| Finding | Decision |
| --- | --- |
| R5 | The same two ranked players are paid for three matches a UK day; from the 4th, no Joules (their rating already stood still). |
| R6 | Both phones gone from an undecided 1v1: no result. If one of them pressed Leave, that player loses. A match already won stands. |
| T3 | A ban in force when an event finishes takes the player off the table and the prizes; everyone below moves up. |
| T4 | The same two Arena players score, earn and build Arena Ace from their first three duels. Medals and coins need four players who played. |
| T10 | A Score Attack under five entrants gives every entry back. Place and Joules for finishing stay. |
| E1 | An offline run earns stars, bests and challenges, but no coins that depend on the time taken. |
| T9, T11, R12 | Left until each format is switched on (last section). |

## Must fix before strangers, the audit's ten first

| Finding | What a player would have met | What changed | Proved by |
| --- | --- | --- | --- |
| **T12** One final table | Two servers finishing the same event with different boards: two first places, and a prize for each. | `tournament_finish` takes the event's row first, refuses a finished one before writing anything, and stores one table. Boards and prizes read that table. | "T12: one final table", "T12: finished boards show the stored places" |
| **T1** Score Attack paid twice | 250 Joules for one Score Attack instead of 150, and one of the day's five friend challenges used up. | `pass_activity` names the rooms it reads; a Score Attack's finish is left to its own key. Its rounds still count for weekly challenges, as before. | "T1: a Score Attack is paid once" |
| **R1** A finished match never counts | Both close the app at the end: no rating until someone returns, and after 24 hours never. | A 5-minute sweep settles finished matches. A match is rated as of its own finish, however late, and one already rated is answered from its receipt. | the six "R1" sections |
| **E2** A round goes to the next player (server side) | On a shared phone, one player's round counted for whoever signed in next. | A live deal carries its player inside the seal, a queued run may name its own, and another player's send is refused so the phone keeps it. The answer says whom it was kept for. | "a round played by one player, sent by the next", "a saved deal played by the player the phone names" |
| **E3** A grade nobody kept | A round shown as graded while the save had failed: no star, no best, and gone from the phone. | A run that couldn't be stored, or whose player couldn't be read, is an error, asked twice; the phone keeps it and sends it again. | "a play that couldn't be stored", "a stored play whose reply was lost", "a player who couldn't be read" |
| **E1** Offline speed | A changed phone clock could earn coins for speed, or become a ranked opponent's recorded run. | Who timed a run is stored with it. One only the phone timed is never a recorded opponent, and a coin challenge that depends on time isn't completed by it. That includes arcade times: the rule is a run played online. | "who timed the run", "coins that depend on the time taken" |
| **R3** Rematches | A rematch before the last match had settled, between players who may no longer meet, or while one was already in another match. | One reservation seats both players or neither, only after settlement, with bans, placement, open matches and deadline checked again. | the five "R3" sections |
| **T6** Rewards still owed | A failed badge or a stopped server lost an Arena's Joules or badge, and the event was marked paid. | A duel's rewards are written with its result and paid from there. An event is paid only once every prize, trophy and badge is in, with no three-day limit; ops-watch reports a wait over 6 hours. | "T6: a duel's Joules are owed by the write that settles it", "T6: an event is paid when all of it is in" |
| **E8** Taking test rewards back | A second clean-up took coins earned since. A clawback could be refunded. | What is left of each test line is worked out from the ledger, taken once, and the line closed for good. Only purchases and entries can be refunded. | "… taken back" (three), "refunds" |
| **R5** Repeat opponents | Two friends playing all evening were paid in full every match while their rating stood still. | Joe's decision above. The result says those matches earn no Joules. | "R5: the same two players all evening" |

## The other must-fix ones

| Finding | What a player would have met | What changed | Proved by |
| --- | --- | --- | --- |
| **T4** Arena friends | Two friends with two idle entries could share medals and coins. | Joe's decision above. The board says how many duels didn't count. | "T4: the same two players over and over" |
| **R2** Searches nobody is behind | Matched at once, at a wide gap, with someone who had closed the app. | A search holds only while its phone keeps asking; the pairing looks again as it seats them. | the three "R2" sections |
| **R6** Both vanish | An outage made one player the winner and took rating from the other. | Joe's decision above. The sweep ends such a match, so it no longer blocks the next search. | the six "R6" sections |
| **T2** Charged after the field is set | 150 coins or a ticket gone, and no seat. | The Cup's field and its closing are one write; entry is checked again once the event's row is held. | the three "T2" sections |
| **T3** Banned mid-event | A banned player still placed and paid. | Joe's decision above; also checked at Arena pairing and Score Attack start. | "T3: banned while searching", "T3: banned by the time it finishes" |
| **T8** Large fields | Past 1,000 rows, entrants silently missing from boards, prizes and qualifying. | Every such list is read a page at a time, by key. | "T8: fields past Supabase's 1,000 rows" |
| **E4** A lost challenge | The star kept, but a challenge and its coins gone for good. | What a run still owes is stored with the play and finished on the next look, once. | "the second challenge's write failed" and the three after it |
| **E13** Last season's rewards | The 14 days to claim ended the moment the next season began. | The last season stays claimable to its deadline, a claim names its season, and the pass page lists what is left. | "the last season's rewards after the next begins", "a stale tap", "the deadline and the UK clocks"; pass-screens-check |

## Should fix, and minor

| Finding | What a player would have met | What changed | Proved by |
| --- | --- | --- | --- |
| **R4** Waiting for ever | A rematch that said "waiting" with no match behind it. | A reservation that never became a match is let go. | the three "R4" sections |
| **R7** A stale worker | A result screen that didn't match the rating. | Publishing needs the claim that is still held, and a rated match shows what it was rated on. | "R7: the report and the rating". "R7: a claim taken over" passes; it was **not** shown to fail before |
| **R8** Long careers | After about 1,000 matches, a second match while one was open, or a wrong head-to-head. | The database finds one player's open match, last opponent and pair history by joining. | "R8: a long career" |
| **R9** A draw with a winner | One screen said a draw, another named a winner. | The result shown is the rated one. | "R9: level on games" |
| **R10** A forgotten rival | A player met often enough to have a record, shown with none. | That pair is read directly. | "R10: a rival outside the twenty met most" |
| **R11** Placement reveal | Rank from the day and ladder from today on one screen. | The stored values of that match are used. | "R11: the placement reveal" |
| **T5** Arena Ace | A race won on placing could break the run of wins. | The run follows the server's own winner of each game. | "T5: the run of games follows the duel" |
| **T7** A Cup never marked paid | Nothing seen, but it was retried for ever, and Joules could land on the wrong day. | Both marks are repaired, and Joules are dated by the finish. | "T7: a Cup's paid marks and its Joules' day" |
| **T10** A lone entrant | 50 coins for a first place that could win nothing. | Joe's decision above; the entry screen says so before paying. | "T10: a Score Attack too small for a prize" |
| **E5** A late resend | An offline round sent again after two months counted twice. | Receipts last 400 days, and no answer is graded while nobody can say it is the first. | "a run sent again two months later", "whether it is the first answer can't be asked" |
| **E6** Joules shown | 150 on screen, 75 received. | The screen shows what the pass credited. | "E6: the Joules really credited" |
| **E7** A second tap | A reward taken back could be claimed again. | The claim is recorded before anything is paid. | "a second tap after a clean-up", "a premium claim as the track is taken away" |
| **E9** Plus and a new season | No premium track until the member's next month. | It is asked for each season. | "a season that begins mid-month", "months paid" |
| **E10** Guest warning | Signing in to another account with no word of rounds still on the phone. | The warning counts them. | guest-unsent-check |
| **E11** Deleted players | The same deleted opponent under two different ids in one answer. | One stand-in id for each, kept nowhere. | "E11: a deleted opponent". A deletion between entry and payout has no assertion of its own |

**E12: nothing changed.** The database's cutoff is already right, as the audit says; the wording on the sign-up screen is
Joe's to choose.

## What a player may notice

- An old phone that names no season on a claim still claims in the season on show.
- A returning phone after a match with no result sees "Match cancelled: you both lost connection" and searches again.
- A refund in a small Score Attack also goes to a flagged or banned entrant: they paid as the others did.
- A match settled after a season reset counts towards the new season's placement, but is noted in the season it was played.
- A test line closed with its coins already spent stays closed even if that spend is refunded later.

## Needs the phone (another session owns `src/lib/offline/queue.ts` and `src/lib/practice/useProgress.ts`)

1. **E2:** name the player when a deal starts and send it as `player` with a queued run.
2. **E2:** set aside runs with no player instead of offering them to the next sign-in. Until then the server takes such a run
   for whoever is signed in.
3. **E2:** look at who is signed in again before using an answer, use the answer's own `player`, and keep the cache per
   player.
4. **E3:** nothing new: an error already keeps the run. Worth playing once with the signal cut.
5. **E1:** an offline result shouldn't promise the coins of a timed challenge.

## Before a format is switched on (Joe, 26 Dec 2026)

- **Championship (T9):** decide and store when qualifying closes. Today it is the last Sunday at 7 pm, before the month ends.
- **Category Cup (T11):** decide what a disqualified player's earlier results do to others' tiebreaks, and take them out of
  later pairings. Today only the final list drops them.
- **Ranked for 4 and 8 (R12):** give a short queue a deadline and an offer to switch. Today it can wait for ever. If everyone
  leaves such a match, the player seen last still wins.
