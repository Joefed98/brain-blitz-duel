# The TV party games (2 January 2027)

A whole room, 3 to 16 players, on one field on the television, each steering their own figure from their phone. Thirteen are built.
**Every one is off in the repo.** Nothing here has been tried on a real TV or a real phone.

Signed pictures: `claude/party-tv-mockups-dec27` (fourteen games) and `claude/party-games-mockups-dec24` (the older eight and their
rules). Neither is merged. How the live server works: `server-plan.md` section 12. This page is what the party games add to it.

## The games

All thirteen were played again and judged on 2 January, and three were fixed: `party-games/review-jan2.md`.

In the order they were built. Off Balance is the pilot and Ring Out the second, as asked. After that each one needed one new shared
piece and was easier for the last, and the games a stranger understands quickest came first.

| Game | Type | In a line | What it added for the ones after it |
|---|---|---|---|
| Off Balance | `offbalance` | The plate tips to wherever people stand. Stay on. | The engine, and the fallen who still play |
| Ring Out | `ringout` | Hold, let go, and shove them off the edge. | Held presses, shoves, a floor that falls away |
| Join the Storm | `joinstorm` | Get off the red before the bolt lands on it. | Being out is a job, and a way back in |
| Jump Start | `jumpstart` | Tap to jump the red arm. Hold to duck the amber one. | Timing with one thumb, lamps, forgiving the TV's delay |
| Hot Potato | `hotpotato` | Throw the core to somebody else before it goes off. It goes white first: hold on, and their lamp is yours. | Aiming at people, more cores for more players |
| Last Floor | `lastfloor` | Every stone you step off sinks. Be the last one dry. | A floor of pieces that remember |
| Brink | `brink` | Slide, and stop as near the edge as you dare. | Pull back and let go |
| Gold Grab | `goldgrab` | Grab the gold and get out before the doors shut. | Carrying, barging, raids |
| Dead Still | `deadstill` | Hold to run for the diamond. Freeze in the light. | One player against the rest |
| Deflect | `deflect` | Slide your shield and send the ball back at somebody. | The sliding shield |
| Blast Maze | `blastmaze` | Drop a bomb and get round the corner. | Walls, squares, things to find |
| Spitfire | `spitfire` | Get behind a rival and lift your thumb to fire. | Two players to one figure |
| Going Up | `goingup` | Four lifts. The emptiest climbs highest. | A choice nobody else can see |

**Not built**

- **Bluff** and **Decoys** (both signed 27 December) depend on one player knowing what the others must not. The live server sends
  every phone the same field, so an altered phone could read the secret. Joe said yes to keeping secrets on the server on 30 December
  (`decisions-dec30.md`, 10; the method is in `secret-dice-proposal.md`). The live server's session is building it, and these two follow (Joe, 2 January).
- **Roll Over** and **Live Wire** (only in the eight of 24 December) are not wanted (Joe, 2 January).

Going Up is the one game with no skill in it, as signed ("a grandparent can beat a gamer").

## The party engine

| Part | Where |
|---|---|
| A game's rules for up to sixteen: entering, dropping, coming back, points, places | `src/lib/live/games/party/kit.ts`, one file a game beside it |
| What a game puts on the phone | `src/lib/party/pad.ts`, `pads/`; drawn by `src/components/party/PartyPad.tsx` |
| What the TV draws | `src/lib/three/party/stage.ts`, `scenes/`; joined to the match by `src/components/tv/party/TvParty.tsx` |
| What the TV says in big letters | `src/lib/party/tvCall.ts`, `tv/` |
| The cast | `src/lib/party/cast.ts` (poses, no 3D), `src/lib/three/party/cast.ts` (the Captain) |
| Names, one-line rules, length, switch | `src/lib/party/catalogue.ts`, `words.ts` |
| The deal | `src/lib/party/rounds.ts` (pure), `deal.server.ts` |
| The stored result | `src/lib/party/app.server.ts`, `src/components/party/PartyAfter.tsx` |

**To add a game:** its rules, a scripted player (`scripts/party/bots.ts`), its `pads/`, `tv/` and `scenes/` files, one line in each of
the lists above and in `scripts/party/games.ts`, its room colour (`--jz-party-room-<type>`), a switch in a file of its own (`src/config/party<Name>Config.ts`), and its
picture (`bun scripts/party/stills.ts <type>`). Its type must not be the id of any ordinary game.

**To change the cast:** a game asks for a figure by seat, pose, place and turn, and never names the Captain. A new cast is one new
object in `src/lib/three/party/cast.ts` and its portraits (`bun scripts/party/portraits.ts`).

## How a round goes

1. **Dealt** as the host starts the room, from the room's seed, once. A Party room's rounds are all party rounds; a Mixed room's every
   second one. No game comes again until every one has been. A round is left ordinary if there is any doubt: a phone that can't play it,
   no TV showing the room, two players, a host who isn't let in, a rated or tournament room, or a last round kept dark.
2. **Played** on the live server. Phones send a stick, a press and now and then a choice. Nothing else.
3. **Stored** by the app, which replays the record on the seed it dealt and works out its own scores.
4. **Scored** out of 200 like any round, so it counts beside ordinary rounds the same way. Each game's score is two to four parts that add
   up, shown on the result.

**A line that drops.** For a moment the figure keeps doing what it was doing, then it looks after itself: it stays out of trouble and scores
little. After ten seconds the seat is given up. Coming back gives the same player the same figure. A phone that says nothing at all is
never the way to win.

**A slow phone.** It sends less often, and every game is played on what the server has. Jump Start, the one game of timing, forgives a jump
that was right on the TV.

**From thumb to TV** is about 0.23 s on a good network: the send, the server's step, and the TV drawing a quarter of a second behind so that
what it shows is settled.

## Switching one on

Joe's to do, and only rooms he hosts are let in (the door's list, `server-plan.md` section 20). A game needs all of:

- its own switch, one a file, `src/config/party<Name>Config.ts`;
- `LIVE_CROWD_ENABLED` and `PARTY_ROOMS_ON` in the app;
- `LIVE_CROWD` on the live server;
- a room marked as a party room, which the room chooser makes (`claude/rooms-tv-build-jan2`).

The build for Joe's own rooms (`JOULZ_LIVE_HOSTS=1`, `scripts/live-hosts/plugin.ts`) has the two-player games only. Each party game's
switch is in a file of its own so that it can be added to that list, `HOSTS_SWITCHES`; `LIVE_CROWD_ENABLED` and `PARTY_ROOMS_ON` have to be
on it too.

## Joins with the other work

- **The room chooser** (`claude/rooms-tv-build-jan2`) owns how a room is marked (`party:room`, `party:mixed`, `party:dark`) and reads the list of
  games from `src/lib/party/catalogue.ts`. This branch reads `mixed` if it is there. Whoever is merged second makes that branch's empty `BUILT` list
  (`src/lib/party/games.ts`) this branch's `partyGamesOn()`; until then the chooser shows Party and Mixed as not ready. A party round doesn't
  wait for a TV that is lost in the middle of it, so that branch's "Party paused" stays off.
- **The TV show** (`claude/tv-show-build-jan2`) draws everything around a round. `TvView.party` says which game to draw; the party field has the
  screen while the round is played, and the show has it again from the reveal. Whoever is merged second adds to `showDraws`: not while
  `view.party` is set in the `puzzle` phase, with an assertion in `tv-show-check`.

## Checks

| Check | What it proves |
|---|---|
| `party-games-check [game…]` | Every game's rules, and whole rooms of 3, 8 and 16 on a simulated network |
| `party-rooms-worker-check [game…]` | The same rooms and a TV at real sockets, on the live server in Cloudflare's own runtime, in real time |
| `party-round-check [game]` | A round from the lobby to the stored result, with a real database and the app's own functions |
| `party-screens-check [game…]` | The phone and the TV: nothing cut or out of reach, at 375×667 and 390×844 |

Run `party-rooms-worker-check` two or three games at a time: every room has its own server object and plays in real time.

Tools, not checks: `scripts/party/judge.ts` (is it funny, does skill show, can the last come back, for every game and size), `tune.ts` and `skill.ts` (how a game goes over many matches), `where.ts`, `clips.ts`, `stills.ts`, `portraits.ts`,
`theatre/shots.ts` (any moment of a match, as a picture).

## What a local run cannot prove

- That it is fun, or that a stranger understands it from the sofa.
- A real TV's speed, and how sixteen figures run on a cheap one. A TV with no WebGL shows the usual round screen instead of the field.
- A real phone: the thumb, the buzz, locking the screen, Wi-Fi to mobile data.
- The delay as it is felt, over a real network and a TV's own picture processing.
- Cloudflare itself: the deploy, a match put to sleep or moved, and the bill.

## Known limits

- Hot Potato's hidden time left is in the field every phone holds. The app never shows it, but an altered phone could read it.
- Going Up's choices reach the other phones only while the doors are shutting, 1.3 seconds in which nobody can change theirs.
- The names haven't been searched. Joe's adviser should clear them before anything is public, Spitfire first.
