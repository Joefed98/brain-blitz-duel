# The kind of room, Connect a TV, and watching a match (2 January 2027)

Three things Joe signed off as pictures (PRs 958 and 959, never to be merged), built on `claude/rooms-tv-build-jan2`. Each has its own switch,
off in the repo, and its own row in the database; with a switch off, rooms, the TV and Follow are what they were.

| | Switch (off in the repo) | Word for a build | Row |
| --- | --- | --- | --- |
| The kind of room | `PARTY_ROOMS_ON`, `src/config/partyRoomsConfig.ts` | `kinds` | `room_features.kinds` |
| Connect a TV | `TV_PAIRING_ENABLED`, `src/config/tvPairingConfig.ts` | `tv` | `room_features.tv` |
| Watching | `WATCHING_ENABLED`, `src/config/watchingConfig.ts` | `watch` | `room_features.watch` |

**A thing is there only when all three hold**: the build has it, its row is open, and the room's host is in `live_door.hosts` (the same list as live
Rally's). The server decides room by room (`src/lib/roomFeatures/door.server.ts`); a read that fails means shut.

Turning it on, once the migrations are on the database (`20270102100000` on):

- Build: `JOULZ_ROOM_FEATURES=kinds,tv,watch` in front of the deploy (any of the three). `scripts/room-features/plugin.ts` turns on those switches
  and no others; it is separate from `JOULZ_LIVE_HOSTS`, whose list of two switches is pinned.
- Door: `bash scripts/room-features.sh`, or tick `open` in `room_features`. Unticking it is the off switch, at once and with no deploy.

## 1. The kind of room

- After "Create a room" a host who is let in chooses Classic, Party or Mixed. Everybody else makes today's room, with no kind stored.
- The kind is a settings token on the room (`kind:classic`, `party:room`, `party:mixed`), so nothing else about a room changes, and one made without a
  kind is stored word for word as before. The host can change it in Room settings. A new room never takes the last one's kind.
- **Party and Mixed are offered only once a party game is built** (`partyGames()`, `src/lib/party/games.ts`), on the page and on the server.
- **The join with the party games** (`claude/party-games-build-jan2`): that branch deals the party rounds (`dealPartyRounds`), from the room's seed, and only
  with a TV showing. Here each such room always has an ordinary game under every round (`drawnFrom`, `src/lib/party/kind.ts`). When the two meet, `BUILT` in
  `games.ts` becomes `partyGamesOn()`: one line.

## 2. Connect a TV

1. `joulz.uk/tv` shows a six-character code and a QR of its own (ten minutes, renewed by itself). The TV alone holds the secret that goes with it.
2. Anybody in the room opens ⋯, "Connect a TV", and points the phone at it or types the code. Or the phone shows a code and the TV types it.
3. The server gives the TV the room's ordinary TV code, and from there it is today's TV page: the same view, heartbeat and show channel.

- One TV a room: a new one replaces the old. The same code twice does nothing more. A wrong, used or old code says so and changes nothing.
- "Disconnect the TV" (the host, or whoever connected it) ends the TV's code; it is back at its waiting page in about four seconds.
- A phone calls a TV lost after 14 seconds without word; a TV calls its room lost after 10. Both find each other again by themselves.
- Guessing is limited by account and by address, and a failed limit check refuses.
- **The join with the TV's show** (`claude/tv-show-build-jan2`): `src/routes/tv.tsx` draws `PairedTv` while the TV is waiting, connecting or lost, and everything
  after that is the show's. Nothing of the show is drawn here.
- "Party paused … Round 3 carries on when the TV is back" is built and waits behind `PARTY_WAITS_FOR_TV` until a party round does wait.
- Today's `/tv` page is the default. The new waiting page is asked for on the TV itself with `joulz.uk/tv?new=1`, once.

## 3. Watching

- **Who**: a player whose own result for the round is in, or a friend from outside the room. A friend must be a friend of somebody playing who shows
  friends when they're playing, with nobody in the room having blocked them. They may then switch between the players.
- **Never**: rated and tournament matches, live-server rounds, a last round that is kept dark, a round that isn't being played. A friend is told the
  round's puzzle (what every phone in the room holds) and never an answer, a score from the server or an account's id.
- **A player who is hidden outside their room** (an under-18 by default, or anyone who turned it off) is "Hidden player", with no card, icon or look, to a friend looking on, as on a shared
  picture; their own friends see their name.
- **How**: an arcade game is played again on the watcher's phone from the player's inputs; a puzzle's board is the player's own board state
  (`useShownState`, `src/lib/duel/stageState.ts`). It travels on a private topic for that player and round, `room-look-<room>:<round>:<seat>`. The database lets
  only that player write to it, and only the watchers it has just said yes to read it.
- **What it costs the player**: nothing at all while nobody looks (no message, no timer, no read). While somebody does, about five small messages and under 2 kB a second,
  the same for one watcher or fifteen.
- The old Follow (a batch a second, arcade only) and its database rule are untouched, and still what a room without watching has.

Measured on a simulated line, never a phone (`watching-check` prints it): on a good line a puzzle touch is seen in about a quarter of a second and Breaker runs about
0.3 seconds behind; on a poor one (120 to 380 ms each way, a message in ten lost) about 0.35 and 0.7.

`room_topic_allowed` is redefined by `20270102120000_watching.sql` (the 26 December version and two additions). A later migration that redefines it must start from this one.

## Checks

`room-kinds-check`, `connect-tv-check`, `connect-tv-page-check`, `watching-check`, `watching-board-check` (all 55 puzzle boards, drawn by a player and a watcher side by side).
Screens: `scripts/screens/room-features.ts`; pictures: `bun scripts/shots/room-features-shots.ts`.

Pictures beside the signed sheets, and every difference: `docs/design/rooms-tv/README.md`.
