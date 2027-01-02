# The opponent's ghost in a ranked race (2 Jan 2027)

In a ranked match between two, on a race game, the opponent's run plays see-through beside yours in their colour, with no name,
and the score bar can say how many seconds ahead or behind you are. It only watches: nothing here reaches a sim, an input log,
an answer or a score. Ordinary rooms' ghosts (`src/lib/live/courseGhosts.ts`, `useGhostLayer.ts`) are as they were.

- **Races**: the games of `RANKED_ROSTER` with rules in `src/lib/live/rival/rules.ts`: Hover, Downhill, Slipstream, Apex,
  Grappler, Moon Climb, Orbit, Vertigo, Swerve. The Storm has places but no course, so it is not one. A new ranked race needs its
  rules, a reading (`rival/reads.ts`) passed to its stage as `rival`, and `drawGhostFigure` / `RivalGhost3d` in its renderers.
- **A recorded opponent**: the server replays the run when the match is made and keeps its places (`run`, ten a second, in
  `recorded_games`). `ratedGhostFn({ whole: true })` gives them in one piece from the round's title on, cut at the hidden last
  fifth, never in the dark last game. A match made before this uses the coarser track it kept (games that kept none have no ghost).
- **A live opponent**: each phone's live packet carries its last second and a half of places (`tr`), two packets a second each,
  which is the agreed 4 messages a second a player. They are played 650 ms behind, then drawn forward along the course at their
  own pace, so level on the course is level on screen. Orbit and Vertigo wind too much for that: there the ghost is drawn where
  the opponent was about 0.65 s ago (the seconds on the line are still right).
- **Grappler's rope**: the third number of its places is the ring in hand (from 1; 0 in the air), sent as it is and never drawn between
  two (`held`), so the ghost swings on a dashed rope in its colour while that ring is near.
- **The gap** (`src/lib/rated/raceGap.ts`, `src/components/rated/useRaceGap.ts`): how long after the one the other came to the
  same place on the course. Null where there is nothing to say: no race, no place yet, the hidden last fifth, the dark last game.
- **Another source**: `RivalSource` (`rival/store.ts`) is all the ghost and the gap read. A live match server that runs both
  games can give its own in place of `liveSource`.
- **Checks**: `bun scripts/ranked-ghost-check.ts` (the parts, all nine games); `bun scripts/ranked-ghost-room-check.ts` (the whole way
  to the picture in the app's room screen, a recorded and a live opponent).
