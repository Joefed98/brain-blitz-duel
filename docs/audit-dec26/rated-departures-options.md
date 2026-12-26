# Rated matches when both phones go quiet: options for Joe

26 Dec 2026, from finding 2 of the whole-app audit. Nothing here is built: it changes when a rated match is forfeited.

## What happens today

The server hears each phone's heartbeat every 4 s. Away for 20 s after the first intro is a loss (`departureVerdict`,
`src/lib/rated/matchmaking.ts`). If **nobody** has been heard for 20 s, the rule still has to pick someone: it keeps
whoever was heard last and charges the other. The gap can be a second or two, which only depends on whose heartbeat
happened to fall later.

Reproduced on the local stage with two signed-in phones whose heartbeats were both blocked. Neither player tapped Leave.
Indigo was last heard under 4 s (one heartbeat) before Parker: Indigo got the loss, Parker the win. In real life it takes our
server or the network being down for both players for 20 s.

Only heartbeats (and joining) count as being there. Tapping Ready, sending an answer or moving the room on doesn't.

## Options

| | What changes | For | Against |
| --- | --- | --- | --- |
| A | A loss needs someone to have been there. If everyone has gone quiet, nobody is charged, and the 20 s starts again when the first player is heard. Still away 20 s later: a loss, as now. | Nobody loses rating to our outage, and the match carries on. A real leaver still loses. | One new column on the match (a migration). |
| B | If everyone has gone quiet, the match ends with no rating for either. | Simplest; no migration. | Ends a match both players may have come back to. |
| C | Any call the server accepts from a player also counts as being there. | A phone that is plainly playing is never "away". | On its own it doesn't cover a full outage. |
| D | Leave it. | Nothing to do. | The unfair loss stays. |

**My pick: A and C together.**

## The words on the result

A player whose connection dropped reads "You left the match. It counts as a loss." They didn't leave. Those are your
words and a check holds them, so they are unchanged. Suggested, for a player who never tapped Leave:
"Your connection was gone too long. It counts as a loss."

Check line this would add to, in `scripts/rated-screens-check.tsx` (the old line stays, for a real Leave):

```
old: check(text("[data-rated-ending='you-left']") === "You left the match. It counts as a loss.", ...)
new: the same, plus
     check(text("[data-rated-ending='you-dropped']") === "Your connection was gone too long. It counts as a loss.", ...)
```

## One more check line to approve

The final screens tag a player "Left" by this phone's clock, so a phone with its own bad connection can tag the
other player wrongly for a moment (display only; the result is never affected). The fix is one word, but
`scripts/rooms-tv-fixes-check.ts` holds the exact source line:

```
old: /return slot !== mySlot && !!p && goneAtEnd\(p, now\);/
new: /return slot !== mySlot && !!p && goneAtEnd\(p, seenAt\);/
```
