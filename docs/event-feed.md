# The event feed ("Happening now")

Joe, 25 Dec 2026: direction A, "the wire", of the competitive mockups (`docs/design/mockups-dec-2026/competitive/` on
`claude/competitive-mockups-dec25`). One line on Home, the newest four on Compete, everything on `/happening`; a tap on
a friend's row opens a sheet with one action. Check: `event-feed-check`. Screens: `scripts/screens/event-feed.ts`.
Review frames: `bun scripts/shots/event-feed-shots.ts`.

## Turning it off

No deploy. In the Supabase SQL editor:

```sql
UPDATE public.app_switches SET is_on = false, updated_at = now() WHERE name = 'event_feed';
```

Every phone's next answer is then empty: the line and the panel are gone and `/happening` says nothing is happening. A
phone already showing it keeps what it has until it asks again (it asks at most every 2 minutes, on opening a page or
coming back). `is_on = true` turns it on again.

## How it is fetched

`useFeed` (`src/lib/feed/useFeed.ts`) asks once the page has painted and the phone is idle, and loads the asking code
then. One answer in memory serves Home, Compete and the page. It is asked for again only when one of them opens, or the
app returns, 2 minutes or more after the last answer; nothing polls. The phone stores only whether the last answer had a
line, so Home can reserve its space. On a device's first visit nothing is reserved, so the line first shows on the
second visit: Home never jumps.

The server makes one read, `public.event_feed` (`src/lib/data/feed.server.ts`), then the shown players' cards and
friends' public ids. Limit: 120 reads in 10 minutes a player.

## What is in it

| Row | From | Who sees it |
|---|---|---|
| A friend challenged you | `friend_events`, `challenges`: open, not yet played | you |
| A friend is in a game | the Friends page's own live status | their friends |
| A friend passed you | worked out, below | you, where ranked play is open to you |
| A friend (or you) reached a tier | the tier before and after, stored on each match; only while they stand there | friends, you |
| A friend won a ranked match | `rated_match_players`, newest two a friend | their friends |
| A friend's best on a hill | `hill_bests`, this week's top 5 | their friends |
| King of the Hill | `hill_bests`; at most 3 who aren't friends | everyone the hill page shows them to |
| Yesterday's Daily winner | the final board | everyone |
| Next above you | worked out, below | you |
| A tournament open for entries | the schedule and `tournament_events`; at most 2 | players tournaments are open to |
| Your badge, your Practice best | `player_badges`, `practice_progress` | you alone |

Newest first, at most 24, nothing older than 7 days.

**Worked out.** All of it is inside the same one read.

- *Passed you*: a friend's match that took them from at or below your rating to above it. It shows only while all of
  these hold: your rating is still the one your own last match left you on, that match was before theirs, no season reset
  came since, and they are still above you. Otherwise it is left out and their win shows instead.
- *Ahead of you*: two rows of the last rating board. "Next above you" only when nobody stands between; else "Above you".
- *In a game*: the Friends page's status at that moment.

**Left out, because it can't be made true today.** The score within a match being played (a room's running score isn't
readable outside it), strangers' live matches, Watch, a friend's Practice best (private to them), all-time records, "took
the hill from you" (the king before isn't stored), a friend's badges (no friend's page dates them).

## Who may be named

The app's own rules, applied in the read: `leaderboards.row_json` for anyone you aren't friends with, exactly as the
boards show them (under-18s and opted-out players hidden), never with a time; a friend's dated activity only while
`friends.shows_online` says they show it (off by default under 18); nobody with a block either way, or waiting for
deletion. The loser of a friend's match is named only if they are you, a friend who shows when they're about, or a
player the boards show who does too. A guest gets the hills' kings and the Daily's winners. No account id leaves the
server.
