# Live races

Everybody in the room on the same course at the same moment. Hover, Downhill, Vertigo, Swerve, Slipstream, Apex, Moon Climb and Orbit, for
2 to 16 players and the room's TV. Each has its own switch, all off in the repo, and even switched on only the rooms on the database's
door list (the ones Joe hosts) are dealt one. **Nobody has raced on a phone yet**: everything here was proved by scripted players.

## What was chosen, and why

- **The race is the solo game.** Each racer's lane is the solo run on the round's course, stepped by the solo rules. Nothing about a
  game's driving, course or score was touched, so a live race and an ordinary round sit in one table on the same 200.
- **Rivals are seen and never touched, in all eight.** They are the game's own figure in their owner's colour, a little see-through.
- **No slipstream behind a rival, in Slipstream or Apex.** It can't be made fair: the leader could never earn it, it would
  depend on who has the better connection, and the other rounds in the same table have no rival to tuck in behind. Slipstream's own pack
  of computer riders is the same for everybody and still gives its draft.
- **Won on the line.** The time is taken to the thousandth inside the tick it is crossed. Within a tenth of a second the screen says "Photo
  finish" until the server has settled it; the same thousandth is a dead heat. Short of the line, whoever got furthest is ahead.
- **Who beat whom always shows in the points.** Each run gets its solo score, then the room's finishing-order rule (the one rooms already
  have) swaps points so nobody scores more than someone they finished behind. Two runs the solo game both calls perfect both keep 200.
- **Downhill's missed gates** are two seconds on the clock, so the one in front on the hill may not be leading. Their name says "+2 s".
  Its five computer skiers are left out of a live race, because they'd be mistaken for players. Slipstream's numbered riders stay: they are the course.

### What a race looks like on a phone

- The header: your place, large; the racer ahead and the one behind by name, colour and gap in seconds; the clock; and a line of the whole
  course with everybody's dot on it.
- **The start:** the grid fills as phones arrive, then one 3-2-1 for the whole room, then the game's own lights.
- **A split** at each quarter: your time there, and how far behind whoever went through first, or “First through”.
- **A pass** is told once it has held for 0.45 s, so two racers side by side don't make it flicker. **The last stretch** is the last eighth.
- **Home first,** you watch the best racer still out. Then the finish, to the thousandth, and "Watch the race again".
- **Sixteen players:** seven rivals at most are drawn, the nearest, and only the two next to you are named. Everybody is still on the course
  line. A rival between the camera and you thins out.
- **Near real time:** the server sends every 100 ms at most. Each phone carries its rivals on from their last known
  steering to this very moment, and lets any difference out over a few frames, so they move at the screen's own pace.

### When things go wrong

- **A player who drops:** their racer carries on with its last steering for 10 s, then its hands come off and it coasts. They can come back at any
  time before the end and take it over where it is. Someone who never arrived may still start until 5 s after GO, behind by what they missed.
- **A bad connection:** anything you do counts on the moment you did it if it reaches the server within half a second. Later than that it counts when it
  arrives, and your own racer moves to where that puts it.
- **A phone too slow:** the server keeps the race's time, so a slow phone never slows anyone else. It skips drawing to catch
  up, draws 3 rivals instead of 7, and stops showing other racers once it is home.
- **The live server restarts:** the race stops for everybody, then a 2 s count starts it again where it was.

### On the TV

Everybody's row on one board (place, name, a track of the whole course, the gap), rows sliding when a place changes. Beside it a camera on the
leader or on the closest fight in the top five, for at least 9 s at a time, and always on the leader in the last stretch. One line under it
tells the story. Then the same board with times and points while the finish plays again.

## How it works

| | |
|---|---|
| `src/lib/live/games/race/solos.ts` | the races: how each game's solo run is dealt, stepped and measured |
| `field.ts` | all of them as one shared field on the crowd server (`../../crowd/`), which was not changed for this |
| `app.server.ts`, `answers.ts` | the app's side: each lane as the ordinary solo answer, and its grade |
| `drive.ts`, `ghosts.ts`, `hud.ts` | the race as a screen sees it: the clock, rivals at this moment, what is said |
| `Race.tsx`, `after.tsx` | the phone's screen; the result and the replay |
| `board.ts`, `src/components/tv/race/` | the TV |

Each player's row holds **their own run as an ordinary solo answer**, so it is checked, shown and replayed like any other. The whole
race is the live server's record (`live_attempts.record`); the phones and the TV of that room can fetch it once the round is over.

## Adding a race

Most of it is one line in each list. Grappler's and Roofbound's new builds would go:

1. **The game:** a block in `solos.ts` and its name in `RACES` (`races.ts`).
2. **The app's side:** a line in `SHEETS` (`answers.ts`) and one in `LIVE_DEALS` (`src/lib/live/match/deal.server.ts`).
3. **The screens:** a line in `RACE_LOOKS` (`looks.ts`), in `LIVE_WORDS` (`src/lib/live/match/words.ts`) and in `RACE_TYPES` (`src/lib/live/match/screens.ts`).
4. **The switch:** two lines in `src/config/liveRacesConfig.ts`, one in `scripts/live-races/plugin.ts` and one in `scripts/test-address/config.ts`.
5. **Rivals in its picture:** the only real drawing work. A 3D view makes a `Rivals3D` (`src/lib/three/games/rivals3d.ts`; `racing6View.ts` is a
   short example); a flat one draws `nearestCourseGhosts()` with `drawGhostFigure` (`orbitSun.renderer.ts`).
6. **Proof:** a recorder in `scripts/live-race-runs.ts`, then `bun scripts/live-race-runs.ts <game>`; `live-race-check` and `live-race-screen-check` find
   it by themselves, and `live-race-rehearse-check` wants a line with its number of players.

A new stamp of a game is a new `rev` of its race: until that is written its rounds are simply dealt as ordinary ones. Swerve has two (`swerveOn` in
`solos.ts`): `swervelive@1` is swerveRev 6, `swervelive@2` is swerveRev 7, the one rooms deal. Keep the old one and its recorded runs, put the new
one after it in `RACES`, change its number in `liveRacesConfig.ts`, `words.ts` and `screens.ts`, and record its runs (they get a file of their own).

## Switching it on

The build for Joe's rooms (`JOULZ_LIVE_HOSTS=1`, [go-live.md](go-live.md)) has all eight. `JOULZ_LIVE_RACES=hover,orbit` beside it builds in only those (`scripts/live-races/plugin.ts`); the
repo's switches stay off. The live server must carry them too (`go-live.md`). The names: hover, downhill, vertigo, swerve, slipstream, apex,
moonclimb, orbit. To rehearse against the real server with scripted players in made-up rooms:
`bun scripts/live-rehearse.ts --at=<address> --only=races` (or `hover`, `apex-16`, …).

## Limits

- The whole record of a 16-player Apex race is about 372 KiB. One over 400,000 characters isn't sent to phones: they show their own place and time, without the
  replay. The scores are not affected.
- In a room that keeps its last round hidden, the racers see it live as they race, because they are in it, but the TV shows nothing of it until the winner is told.
