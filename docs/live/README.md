# Live (stage 3)

The plan, mock-ups, PR order and open questions are in the stage 3 gallery (Joe's artifact, version 2 of 30 Nov 2026).
This page records what is built. Everything live is for display only. The server never reads a live channel. Stored
scores still come from the server's replay of each player's input log, and every screen snaps to them.

## PR 1: the live channels (30 Nov 2026)

Nothing is mounted yet. PR 2 onwards use these pieces.

### Topics

The topics are built in `src/lib/live/topics.ts`, and the database rule that matches them is `public.room_topic_allowed`
in `supabase/migrations/20261130120000_live_channels.sql`. The rule is the existing function with three shapes added. No
table, column or policy is added, so the two policies on `realtime.messages` cover the new topics too.

| Topic | Who joins (reads) | Who sends |
|---|---|---|
| `room-live-<room id>:<round>` | players still in the room | the same players |
| `room-watch-<room id>:<round>` | players still in the room whose own result for the round is stored | nobody (the server broadcasts reactions) |
| `room-follow-<room id>:<round>:<seat>` | the room's other players whose result is stored | that seat's own player, until their result is stored |

- "Result stored" means a `round_results` row exists for the player's seat and round.
- **The final round is dark.** No live, watch or Follow topic exists in a room's last round, in the database or on the
  phone. This applies to every room (Joe, 30 Nov 2026).
- Follow is closed in the final round too. That follows the recommendation in the gallery's question 4. If Joe decides
  otherwise, PR 8 opens it with a new migration.

### The packet

`src/lib/live/packet.ts` defines the packet: `{k, t, sc, pr, gx, gy, m, f}`. These are the sender's seat, its
server-clock time, the live score (0–200, arcade only), progress (0–1000), a ghost position, a moment (`overload` or
`lightning`) and the seat this finished player is following.

- **Sending.** A sender clamps every value before it goes out.
- **Receiving.** A receiver refuses anything out of range rather than clamping it. It also drops:
  - its own packets, and packets from seats not in the room;
  - packets outside the round's clock (5 s of slack);
  - steps a real run can't make, which `plausibleStep` judges: about 60 points or 6 % of a course a second, plus a
    margin.
- **Moments.** A sender gets one every 10 s. A second one inside that gap silences the sender's moments for the rest of
  the round.

### The budget

`src/lib/live/budget.ts` sets the rates. Live packets go out at 2 a second each in rooms of up to 4 players. That drops
to 1.5 for 5–6 players, 1 for 7–8 and 0.5 above 8.

Follow streams count in the same budget. Each finished player receives at most one stream of 2 batches a second. The
worst case for any room is then 150 deliveries a second, at 16 players.

`RateGovernor` halves a sender's rate on Supabase's "too many messages" answer, never below 0.25 a second. It climbs
back after 30 s without another.

These figures assume the worst case: that Supabase counts every delivery to each listener. Supabase's docs don't say,
and the room load test should measure it before PR 2.

### The channel

`src/lib/live/liveChannel.ts` wraps one private broadcast channel. A stage can call `send` every frame:
- the sends are coalesced, the latest values winning;
- a moment or a Follow note is kept until it has gone out;
- at most one message goes out per interval;
- nothing is sent while the page is hidden.

A dropped channel is rejoined after 1, 2, 4, then 8 s, and the caller is told "paused" after 3 s. Nothing in a round
waits for it. The opener and the clock are injected, so the check drives it with no network.

### Checks

- **live-channel-check** (shard `e`, local PostgreSQL) covers:
  - topics and the final round;
  - packet decoding, plausibility and moments;
  - the budget figures the gallery states;
  - the channel wrapper against a stand-in Supabase and clock;
  - who may join and send on each topic, round by round;
  - that the existing room topics are unchanged.
- **security-rooms-check** counts the phone's `.channel(` calls written with a template-literal topic (3). The live
  channel's call takes its topic from `topics.ts`, so that count doesn't see it. live-channel-check proves every
  `.channel(` call in `src/` is private. Widening security-rooms-check's pattern is a check-line proposal for Joe and
  isn't applied here.
