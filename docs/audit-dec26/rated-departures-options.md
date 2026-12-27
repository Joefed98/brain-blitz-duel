# Rated matches when a connection drops: what is settled, what is left

26 Dec 2026, from finding 2 of the whole-app audit.

## Settled

- **Both phones of a 1v1 go quiet.** The rule charged whoever was heard last one heartbeat earlier. Reproduced on the local
  stage with two signed-in phones whose heartbeats were both blocked: nobody left, one of them took the loss. Joe has since
  decided it (26 Dec 2026, `ranked-economy-fixes.md` R6): no result and no rating change. That is on the batch.
- **Each phone telling its player the other had left.** Each phone judged the other by its own stale news. Fixed: a phone
  whose own connection has stalled says so, and says nothing about the other player.

## Decided by Joe, 27 Dec 2026, and built

### 1. Any call the server accepts is a sign of life

Only a heartbeat, or joining, used to count as being there, so a player whose heartbeats failed for 20 s while their answers
got through lost a 1v1. Now any call about the match or its room that the server accepts from a player counts
(`noteSignOfLife` in `rated.server.ts`).

- The 20 s grace is unchanged. It runs from the last accepted call instead of the last heartbeat.
- A refused call, a stranger's call or one from somebody who pressed Leave counts for nothing.
- If both had gone, the first one back still doesn't win by being first, with an answer as with a heartbeat.
- The game header asks for the opponent's score once a second. It now stops while the app is hidden, as the heartbeat does:
  without that, a player who had switched away would have counted as there.

`scripts/rated-sign-of-life-check.ts` proves it, and lists every server function with whether it counts.

### 2. The words on the result

A player who never pressed Leave reads "Your connection was gone too long. It counts as a loss." One who pressed Leave still
reads "You left the match. It counts as a loss." Their opponent isn't told which it was. It is worked out when a player
asks, from the Leave time each match has always kept, so nothing new is stored and older matches read right too.
A match cancelled before its first game goes the same way: "Match cancelled: your connection was gone too long. No rating
change." for a player who never pressed Leave, "Match cancelled: you left before it started. No rating change." for one who did.

Added to `scripts/rated-screens-check.tsx`; the old line stays:

```
check(text("[data-rated-ending='you-dropped']") === "Your connection was gone too long. It counts as a loss.", ...)
```

### 3. "Left" on the final screens

Judged by when this phone last heard from the server, not by its clock, so a phone with its own bad connection doesn't tag
the other player. In `scripts/rooms-tv-fixes-check.ts`:

```
old: /return slot !== mySlot && !!p && goneAtEnd\(p, now\);/
new: /return slot !== mySlot && !!p && goneAtEnd\(p, seenAt\);/
```
