# The live server: where it stands, 30 December 2026 (brought up to date 2 January 2027)

**All the live code is on `main`.** `main` with this pull request is the whole live server. It has never been put on Cloudflare, every switch is
off on `main`, and **no player can play a live game yet**. Six games for two are ready: Rally, Puck Rush, Cue Ball, Curl Champ, Blockzone with its attack,
and The Storm with the same attack. Each has its screens, result, replay, sounds and TV view (`server-plan.md` sections 19, 21 and 22).

**Joe dropped the test address on 1 January.** It goes up on joulz.uk, for rooms he hosts only (section 20). What this page says of a test copy is
how it was planned on 30 December.

To switch it on: `go-live.md`. What Joe has to decide: `decisions-dec30.md`. How it works: `server-plan.md`.

## What exists

| Piece | Where | Switch, all off |
|---|---|---|
| The live server, a Worker of its own (`joulz-live`) | `workers/live/` | `LIVE_FIELD`, `LIVE_CROWD`, `LIVE_SHOW`, and an empty `APP_SETTLE_URL` |
| Two players on one field: Rally, Puck Rush, Cue Ball, Curl Champ, Blockzone, The Storm | `src/lib/live/field/`, `games/` | `LIVE_FIELD_ENABLED`, and one a game: `LIVE_RALLY_ENABLED`, `LIVE_PUCK_RUSH_ENABLED`, `LIVE_CUE_BALL_ENABLED`, `LIVE_CURL_CHAMP_ENABLED`, `BLOCKZONE_LIVE_ENABLED`, `LIVE_STORM_ENABLED` |
| The shared attack: what good play sends, the warning, the answer, the caps | `src/lib/live/games/kit/attack.ts` | With each game |
| A room of 3 to 16 on one field, with a TV: Hundred Metres | `src/lib/live/crowd/` | `LIVE_CROWD_ENABLED` |
| The show channel: pushes the room to its TV | `src/lib/live/show/` | `SHOW_CHANNEL_ENABLED` |
| Party rooms' settings | `src/config/partyRoomsConfig.ts` | `PARTY_ROOMS_ON` |
| The app's end: tickets, storing a finished match, one decision a round | `src/lib/live/attempt/`, `field/settle.server.ts`, `crowd/settle.server.ts`, four migrations | Its addresses aren't there while the two switches above are off |
| The gate asked before a round is dealt live | `src/lib/live/match/gate.ts` | The six games above, each only while its own switch is on |
| Wave 0's judge of ordinary Blockzone rounds | `src/lib/live/match/`, `workers/live/src/object.ts` | Its door (`/live/ws`) is closed |

**Already live, and separate:** the race strip, ghosts, Follow, reactions and the event ticker. They use Supabase, not this server. The TV works today by
asking every 2 seconds.

**The rules hold.** The server plays the match and phones send only their inputs. The app replays the record on the seed it dealt and stores its own
result. A room's content comes from its seed, once. Nothing stored is rewritten.

## Where the scattered work went

| Work | State |
|---|---|
| PRs [885](https://github.com/Joefed98/brain-blitz-duel/pull/885), [887](https://github.com/Joefed98/brain-blitz-duel/pull/887), [888](https://github.com/Joefed98/brain-blitz-duel/pull/888) and `claude/wonderful-noether-14h8w2` | All on `main`. Nothing left on them |
| PR [985](https://github.com/Joefed98/brain-blitz-duel/pull/985), which joined them and fixed the audit's faults | On `main` |
| Wave 0: PRs [695](https://github.com/Joefed98/brain-blitz-duel/pull/695), [697](https://github.com/Joefed98/brain-blitz-duel/pull/697), [702](https://github.com/Joefed98/brain-blitz-duel/pull/702) | On `main` |
| The live server audit (PR [978](https://github.com/Joefed98/brain-blitz-duel/pull/978)) | **Brought in**: `docs/audit-dec26/live-server.md` |
| The secret dice proposal (PR [1000](https://github.com/Joefed98/brain-blitz-duel/pull/1000)) | **Built on 2 January**: `server-plan.md` section 24 |
| Mockups: live match screens (PR [993](https://github.com/Joefed98/brain-blitz-duel/pull/993)), TV game show ([896](https://github.com/Joefed98/brain-blitz-duel/pull/896)), party games ([902](https://github.com/Joefed98/brain-blitz-duel/pull/902)), party TV ([1019](https://github.com/Joefed98/brain-blitz-duel/pull/1019)), rooms and TV ([958](https://github.com/Joefed98/brain-blitz-duel/pull/958)), watching ([959](https://github.com/Joefed98/brain-blitz-duel/pull/959)), Versus ([1000](https://github.com/Joefed98/brain-blitz-duel/pull/1000)) | Left where they are. They are pictures, not code |

All 209 branches on GitHub were searched for live files that `main` lacks. Everything else found was an older copy.

## What this pull request changes

- **Wave 0's door is shut.** With a secret set, `/live/ws` let anybody in even with every switch off, and nothing in the app could take its
  results. It now stays closed, before and after go-live.
- **A fault found while proving it:** when a phone closed its connection to a match, the server never answered, so the phone's side hung half
  closed. Fixed for both kinds of match.
- **One switch:** `scripts/live-server.sh` with `off`, `on`, `drain` and `look`, always told which copy first (`test` or `joulz.uk`), and for joulz.uk
  `secret`, `route` and `unroute`.
- **A rehearsal** (`scripts/live-rehearse.ts`): scripted players on the real server, in made-up rooms.
- **The two-phone test** was to be at test.joulz.uk. Joe dropped that address: he plays on joulz.uk, in rooms he hosts (`go-live.md`).
- **The deal, the phones' word and the seat** (below), off.
- **Four new checks:** `live-rehearse-check` for all of it together, `live-deal-check` from the lobby to the stored result, `live-show-room-check` for
  the show channel with the app's own answers, and `live-server-check` for the switch.
- **Since 2 January it has the whole live family in it**, and the batch of 30 December: the table at the top of pull request 1041 says what.

## What works in a local run

`live-rehearse-check` runs the live server in Cloudflare's own program on one machine, joined to the app's own ticket and storing code and a local
database with every migration. Scripted players are at real sockets, in real time. All matches run at once.

| Match | Proved |
|---|---|
| Rally, Puck Rush, Cue Ball, Curl Champ, Blockzone and The Storm, two players each | A whole match. One player's line is cut and they come back. Both are told one record. The app replays it to the same result, stores the scores and moves the room on |
| Hundred Metres with 3, 8 and 16 players and a TV | The same, for every phone and the TV |
| Rehearsals in rooms that don't exist | Put aside. No result stored |
| The doors | All four closed as configured |

Other checks prove the rest: stopping and restarting the server mid-match and `drain` (`live-field-worker-check`), a restart with sixteen and a TV
(`live-crowd-worker-check`), and the show channel (`live-show-worker-check`).

## What a local run cannot prove

- That the deploy, the route, the secret and the call back to the app work on Cloudflare.
- What happens when Cloudflare puts a match to sleep, moves it, or a deploy lands in the middle of one.
- **Anything on a phone.** Wi-Fi to mobile data, locking, going to another app.
- How it feels at a real distance: a rival is drawn up to 150 ms late.
- Sixteen real phones and a real, cheap TV.
- The bill.
- That real rooms agree with today's scoring. The trial uses made-up rooms; live Rally in real rooms is tried in Joe's own.

`go-live.md` covers all but the sixteen phones, the cheap TV and the real rooms. Real rooms can now be tried there with Rally.

## What is missing

1. **Players' screens** and the TV's view for every live game but Rally. Puck Rush, Cue Ball and Curl Champ are drawn and wait for Joe's yes
   (`next-live/`), and so is attack for Blockzone (`attack/`).
2. **Party rooms:** the host's screen, and the party games themselves.
3. **A limit for slow lines.** It has to be measured first.
4. **Bluff itself.** What it needed (secret dice) was built on 2 January.
5. **Wave 0's app side:** tickets for ordinary rounds and the stream from the phone. Not recommended now.

**Built since this page was first written, and off** (`server-plan.md` section 18): the deal, each phone telling the room which live games it can play,
and the ticket and line for a round dealt live. The show channel was already wired into the app, the phones and the TV; it is now proved in one piece.

| Waiting on it | What it still needs besides the server |
|---|---|
| Versus games | 1. Bluff also needs 4 |
| The TV game show, Connect a TV | Only the show channel's two switches, for a TV that updates at once |
| Party games | 1 and 2, for a room |
| Watching a match | 1. The server already lets a TV and others in the room watch |

## What there are two of

| Two of | Keep |
|---|---|
| Two judges: Wave 0's (each player's own Blockzone) and the match server's | The match server's. Wave 0's stays closed |
| Two kinds of ticket and message, for a pair and for a room | Both. They do different jobs and share the signing, the storage and the call to the app |
| Two ways to the TV: asking every 2 seconds, and the show channel | Both. The first is what the TV falls back on |
| Go-live steps, in `server-plan.md`, `workers/live/README.md` and the Wave 0 plan | `go-live.md`. The first two now point to it |
| Two copies of the code that starts a local server for checks | Left alone, so that no existing check changes |
