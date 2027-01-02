# Live matches for five more games

Written 2 January 2027. Each of these games keeps its ordinary solo form for rooms, practice and the Daily. This is the extra way to
play it: everybody in one game at the same moment, run by the live server.

| Game | For | Its page | Stamp | Switch |
| --- | --- | --- | --- | --- |
| The Divide | two | [divide.md](divide.md) | `dividelive@1` | `LIVE_DIVIDE_ENABLED` |
| Circuit Duel | two | [circuit.md](circuit.md) | `circuitlive@1` | `LIVE_CIRCUIT_ENABLED` |
| Common Ground | two | [common.md](common.md) | `commonlive@1` | `LIVE_COMMON_ENABLED` |
| Trio | two | [trio.md](trio.md) | `triolive@1` | `LIVE_TRIO_ENABLED` |
| Word Thief | two | [thief.md](thief.md) | `thieflive@1` | `LIVE_THIEF_ENABLED` |
| Common Ground | 3 to 16 | [room.md](room.md), [common-room.md](common-room.md) | `commonparty@1` | `LIVE_COMMON_ROOM_ENABLED` |
| Trio | 3 to 16 | [room.md](room.md), [trio-room.md](trio-room.md) | `trioparty@1` | `LIVE_TRIO_ROOM_ENABLED` |

Word Thief stays at two: [thief-many.md](thief-many.md) says why, with the figures. The pictures are in [sheets/](sheets/):
the real screens, taken by the screen checks at 390 x 844 and 375 x 667, and the TV. (The red note on some intros belongs to the test
page, whose other players aren't real.)

## When a round is live

Every switch is off in the repo. A round is dealt live only when all of these say yes: the build (`JOULZ_LIVE_HOSTS=1`, which only
`scripts/deploy-*.sh` sets), the live server's own switches (`LIVE_FIELD` for two, `LIVE_CROWD` for a room), the door row in the
database, and every phone in the room. Any doubt deals the ordinary round. A live round is stamped when it is dealt and never changes
after. The door opens only to rooms Joe hosts.

The Divide and Circuit Duel are Joulz games, so they come up only as a friendly room's last round.

## Where things are

- **Rules**: `src/lib/live/games/<game>/game.ts` (two) and `…/room.ts` (a room). Whole numbers, sixty ticks a second, one seed. The
  live server, the phones and the app's own replay all run the same file.
- **Shared by the games for two**: `src/lib/live/games/versus/`. A game gives it a spec: its rules, one drawn table and its words.
- **Shared by the room games**: `src/lib/live/games/party/`. `party.ts` holds the rules both follow.
- **The TV**: `src/components/tv/versus/` (`TvVersus` for two, `TvParty` for a room). Nothing is shown in a room's last round.
- **The result**: phones send inputs. The live server keeps the record, the app plays it again on the seed it dealt and stores its
  own score.

## Proof

| Check | What it plays |
| --- | --- |
| `live-divide-check`, `live-circuit-check`, `live-common-check`, `live-trio-check`, `live-thief-check` | the rules, both seats level, poor lines, the record played back |
| `live-party-check` | the room's rules for 3, 8 and 16, poor lines, drops, a late comer, a restart, guessing |
| `live-versus-screen-check`, `live-party-screen-check` | every screen at 390 x 844 and 375 x 667, the replay and the TV, in Chromium |
| `live-versus-room-check` | a friendly room from its deal to its result |
| `live-rehearse-check` | scripted players at real sockets against the real Worker code, one line dropped and back, and the result stored by the app |
| `live-gate-check` | every game's recorded match still plays as it did |

What a run here can't prove: how it feels on a phone, a real mobile line, a real TV, or the live server on Cloudflare itself. For that:
`bun scripts/live-rehearse.ts --at=https://test.joulz.uk`, then a room you host.

## Worth knowing

- **A changed app could look ahead.** The phone has the seed, as in every live game, so somebody who rewrote the app could work out
  the deals to come. Rooms with a friend only; worth another look before any of these is rated.
- **Word Thief's words never reach the phone.** It has a list of 32-bit fingerprints (24 KB) to say at once if a word is good. The
  live server decides with the same list.
- Every number in the rules is a trial value, chosen with scripted players. Change one after a round has been played live and the
  game's revision goes up by one.
