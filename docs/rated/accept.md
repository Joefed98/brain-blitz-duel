# Accept and Decline (ranked 1v1)

Signed Dec 2026 (wave-1-galleries round 3, "match found"), built 2 Jan 2027. A ranked 1v1 is **offered** before it is made: both
cards, a gold line between them, a ten second ring, and two buttons. The match starts only when both have accepted.

## What happens

1. Two searchers fit (or one and a recorded run). Their seats are taken and an offer is stored. **No room, no deal, no match, and
   the recorded run isn't used.**
2. Each phone hears on its next queue poll (about once a second) and shows the page. The ring runs ten seconds on the server's
   clock; the offer allows one second before it for both phones to hear, and one after it for an accept already on its way.
3. **Both accept**: the last accept makes the match, once, and the room opens on the tale of the tape (`tape.md`).
4. **One declines, lets it run out, cancels the search or leaves the page**: the offer closes for both at once.

| Who | What happens to them |
| --- | --- |
| The one who was let down | Back to searching at once, with the place and the wait they had (so the range they had reached), and a line saying the other didn't accept. Nothing counts against them. They press nothing. |
| The one who declined or ran out | Out of the search, and a wait before the next: **one minute** the first time, then the waits set-up leaves already have, counted together over 24 hours (`RATED_ABORT_COOLDOWN`: 2, 10, 30 minutes). |
| A player whose phone never showed it | Out of the search (so nobody is offered them again), with nothing counted. |

No rating moves for a decline: there was no match. Nobody is left waiting, since an offer that is over is closed by whichever phone
asks next, and a phone that never comes back can't hold the other past the ring.

The first **set-up leave** in 24 hours is still free, as Joe decided on 13 Nov 2026: a connection can drop. A decline is a choice,
so its first is a minute (`RATED_MISS_WAIT_MS`).

## Who is asked

- A 1v1 found by the search, live or recorded. Against a recorded run the other side is "ready" from the start and labelled
  "Recorded run · 2 h ago"; declining one counts the same.
- Not a rematch (both pressed Rematch), nor 4 and 8 players, nor tournaments.
- A page opened before this build sends no `accepts` and is never asked: it counts as in. Two such pages are paired as before.

## Where it lives

| Piece | File |
| --- | --- |
| The offer's rules, under its own lock | `supabase/migrations/20270102120000_ranked_accept.sql` (`mm_offers`, `mm_offer_players`, `mm_offer_*`) |
| The server | `src/lib/rated/accept.server.ts`; `pollQueue`, `answerOfferedMatch`, `joinQueue`, `leaveQueue` in `rated.server.ts` |
| The phone's call | `ratedOfferAnswerFn` in `src/lib/rated/before.functions.ts`; the offer itself comes in the queue poll's answer |
| The search on the phone | `searchLoop.ts` (`offer`), `w3Binding.ts`, `src/routes/rated.tsx` |
| The page | `src/components/rated/MatchFound.tsx`, `foundLayout.ts`, `src/polish-layout/match-found.css` |
| Check | `scripts/ranked-accept-check.ts` |

Nothing stored is rewritten: one new column on the queue (false for every row), two new tables.

## Where live Ranked meets it

`claude/live-ranked-build-jan2` decides whether a match is live as it is **made**. That is step 3: `answerOfferedMatch` calls
`createLiveMatch` once both are in. The phones keep polling the queue through the ring, so the word each phone gives on a poll is
fresh when the match is made. Nothing in the offer knows how the match will be played. Proved in `live-ranked-match-check` (8).

The last of the two to accept is answered "found" by that Accept, which takes them out of the queue. Their search page asks the queue
next, so a poll with no place left in it answers with the match they are in (`foundAlready` in `rated.server.ts`).
