# Rated matches when a connection drops: what is settled, what is left

26 Dec 2026, from finding 2 of the whole-app audit.

## Settled

- **Both phones of a 1v1 go quiet.** The rule charged whoever was heard last one heartbeat earlier. Reproduced on the local
  stage with two signed-in phones whose heartbeats were both blocked: nobody left, one of them took the loss. Joe has since
  decided it (26 Dec 2026, `ranked-economy-fixes.md` R6): no result and no rating change. That is on the batch.
- **Each phone telling its player the other had left.** Each phone judged the other by its own stale news. Fixed: a phone
  whose own connection has stalled says so, and says nothing about the other player.

## For Joe: three things, none built

### 1. A phone that is plainly playing can still be "away"

Only a heartbeat, or joining, counts as being there. Tapping Ready, sending an answer or moving the room on doesn't. So a
player whose heartbeats fail for 20 s while their answers get through loses a 1v1 to a player who was heard.

| | What changes |
| --- | --- |
| A | Any call the server accepts from a player also counts as a sign of life. |
| B | Leave it: only heartbeats count. |

**My pick: A.** It changes when a match is forfeited, so it waits for a yes.

### 2. The words on the result

A player whose connection dropped reads "You left the match. It counts as a loss." They didn't leave. Suggested, for a
player who never tapped Leave: "Your connection was gone too long. It counts as a loss."

Check line this would add to, in `scripts/rated-screens-check.tsx` (the old line stays, for a real Leave):

```
old: check(text("[data-rated-ending='you-left']") === "You left the match. It counts as a loss.", ...)
new: the same, plus
     check(text("[data-rated-ending='you-dropped']") === "Your connection was gone too long. It counts as a loss.", ...)
```

### 3. One check line

The final screens tag a player "Left" by this phone's clock, so a phone with its own bad connection can tag the other player
wrongly for a moment (display only; the result is never affected). The fix is one word, but `scripts/rooms-tv-fixes-check.ts`
holds the exact source line:

```
old: /return slot !== mySlot && !!p && goneAtEnd\(p, now\);/
new: /return slot !== mySlot && !!p && goneAtEnd\(p, seenAt\);/
```
