# Live (stage 3)

**The live games server** (Versus games, a whole room on one field, the show channel) is not on this page. Start at `state-dec30.md`; to
switch it on, `go-live.md`; what waits for Joe, `decisions-dec30.md`; how
each Ranked game is to be played live, `docs/rated/roster-jan1.md`.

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
  phone. This applies to every room (Joe, 30 Nov 2026). Finished players see only who has finished in that round, with
  no Follow and no live scores (question 4, approved 30 Nov 2026).
- **One final-round rule.** On the phone the rule is Lane B's signal, `isFinalRound` in
  `src/components/moments/lastRoundSignal.ts`. That file is on Lane B's PR 4 and not yet on main. The topic builders
  take its answer from the caller rather than keep a second rule; PR 2's `src/lib/live/finalRound.ts` connects them. The
  database refuses the same rounds (round ≥ the room's round count), so a modified phone can't open them.

### The packet

`src/lib/live/packet.ts` defines the packet: `{k, t, sc, rk, pr, gx, gy, o, m, f}`. These are the sender's seat, its
server-clock time, the live score (arcade only), the points held at risk (Charge & Bank only; the TV shows them), progress (0–1000), a ghost position, a moment code and the seat this
finished player is following.

- **Sending.** A sender clamps every value before it goes out. The score is clamped to the game's own maximum,
  `liveScoreMax(type)`, never a flat 0–200.
- **Receiving.** A receiver refuses anything out of range rather than clamping it. It also drops:
  - its own packets, and packets from seats not in the room;
  - packets outside the round's clock (5 s of slack);
  - packets older than that seat's last one.
- **A genuine score is never dropped.** Jumps between packets are not judged: a card game's clear adds its par and speed
  parts in one step, Five Hands adds its column and multiplier at the pick, and Overcharge doubles units for 8 s. The
  range is the game's own maximum. Today that is its round maximum, because every arcade game's parts add up to at most
  200; Overcharge's extra units are capped by their part and the 200 total, and Five Hands is capped at 200. A game that
  can go higher gets a line in `LIVE_SCORE_MAX`. live-channel-check proves every active arcade game's parts fit, from its
  live spec and its arcade-standard-check entry.
- **Moment codes.** Moments travel as codes, `m3` and `m4`: Lane C's third and fourth combo milestones. The milestone
  names are under review, so the words are chosen where a moment is drawn (PR 7) once Joe decides.
- **Moments.** A sender gets one every 10 s. A second one inside that gap silences the sender's moments for the rest of
  the round.

### The budget

`src/lib/live/budget.ts` sets the rates, using Joe's agreed rates (planning review, 30 Nov 2026):
- **Up to 4 players:** each player sends 1 packet a second.
- **Bigger rooms:** each player sends 4 ÷ players a second (0.8 at 5, 0.5 at 8, 0.25 at 16).

Each player sends its own packets and receives everyone else's. At these rates every player, in a room of any size,
accounts for 4 messages a second. That is about 125 people at once inside Pro's ~500 a second.

Follow streams count in the same budget. Each finished player receives at most one stream, batched once a second, and
the watcher plays 1.5 s behind. The worst case for any room is then 75 deliveries a second, at 16 players.

`RateGovernor` halves a sender's rate on Supabase's "too many messages" answer, never below 0.125 a second. It climbs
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
  - packet decoding, ordering and moment codes;
  - each active arcade game's parts against its live maximum;
  - the budget figures the gallery states;
  - the channel wrapper against a stand-in Supabase and clock;
  - who may join and send on each topic, round by round;
  - that the existing room topics are unchanged.
- **security-rooms-check** now counts every `.channel(` call in `src/`, whatever form its topic takes: four, all private. The wider pattern and the count of four were changed with Joe's approval, 30 Nov 2026.

## The in-game event ticker (25 Dec 2026)

What the other players are doing, in a strip of its own under the header: `docs/live/ticker.md`. It hears the packets the race feed
keeps. The packet gained one optional field, `o: 1`: the sender's own stored result says the run ended early.
