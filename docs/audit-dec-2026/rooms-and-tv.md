# Rooms and the room TV: audit before the Christmas beta (Dec 2026)

Report only: nothing in `src/`, `supabase/`, `.github/` or any existing script, check, fixture or doc was changed.
Every number below was measured in headless Chromium on this machine against a production build of main (754c5240)
and a local database. **Nothing here was tried on a real phone or a real TV**: Joe does all real-phone and real-TV
testing. Where a sentence says "the phone" or "the TV", it means the browser page standing in for one.

Images: `screenshots/audit-dec-2026/rooms-and-tv/`. Tools: `scripts/audit-dec-2026/` (none named `*-check.ts`).

## 1. The five worst things

1. **When the host's phone goes (app closed, crashed, battery), nobody takes over.** There is no host hand-over
   (`useDuel.ts:300` `isHost`, `duel.$code.tsx:701` `leads = isHost`). Every other phone waits 2.5 s past each
   hand-over (`duel.$code.tsx:810`), so from then on every reveal, results and standings screen runs 2.5–2.7 s long,
   the next intro ran its full 33 s (+2.5 s) instead of ending when everyone tapped Ready, the round titles after
   the Mystery wheel and Underdog's pick were shown 2.6 s late (0.4 s of their 3 s left; the TV never showed them),
   the host who had gone still took a podium place, and at the end nobody could press Play again ("Waiting for the
   host"). Measured twice (host's tab closed on purpose at standings 2 in the 6-player TV room; host's tab died on its
   own in the knockout room). **Blocker** for a party night.
2. **The TV is 0.2–3.0 s behind the phones and drops its timed voice lines when it is more than 1 s late.** It polls
   every 2 s (`tv.ts:14`, `tv.tsx:102`, one request after another), and `useTvSound` drops any cue more than 1 s late
   (`useTvSound.ts:36`, `:91`). While a TV is attached the phones leave room sounds to it. In the 6-player TV room the
   TV played "Prepare to duel", "Round 1" and "Final round", but not "Round 2" and not one of the three "Time's up"
   lines; in the 2-player room it missed "Final round" and one "Time's up". **Should fix** (the whole point of a sound-on TV).
3. **The reveal can arrive 6–10 s after the buzzer.** Arcade-clock rounds wait up to 5 s more for a late run
   (`roomClose.ts:23`), and with a missing or slow phone that wait is used in full, then the 2.5 s non-host wait is
   added if the host is the one missing: Pull! with the host gone 8.6–9.0 s buzzer → reveal on phones (10.1 s on the
   TV); Wavefront with 16 players 6.2–8.7 s (that room ran 16 tabs on 4 cores, so this is a pessimistic case). With
   everyone present and quick, reveals land 0.1–0.9 s after the buzzer (table in section 6). **Should fix.**
4. **In room formats the TV shows a round that isn't happening.** During the veto, the draft, the Mystery wheel and
   Underdog's pick the TV falls through to its "live" moment (`tvShow.ts:70`): a running clock, "0 of 6 finished", every
   player "Ready", a game name (in the draft, the first game of the pool before anyone has picked it) and a wrong round
   count ("Round 1 of 8" in a 4-round knockout, "Round 1 of 6" in a 3-round draft room). Formats are switched off
   at launch (`ROOM_FORMATS_ON`), so **should fix before formats go on**, not a beta blocker.
5. **The "finished" ping covers the puzzle's goal line at both 375 and 390.** "Bartholomew Kay and Christabel Ruiz
   finished" is laid over the header's name slot (`duel.$code.tsx:1867`, `FinishedPings.tsx:58–77`), shrinks to 11 px
   and then wraps to five lines, spilling over the timer bar and the goal ("U…bers to make the target"), and breaks a
   name mid-word ("Bartholom|ew"). **Should fix.**

## 2. How this was measured

- **Build.** A production build of main at 754c5240 (`vite build`, Nitro's node-server preset, the same bundle the
  Worker serves; the live site's `styles-DTO04mZl.css` has the same hash), served by Node on this machine.
- **Server.** Every server function ran for real against a local PostgreSQL 16 with all of `supabase/migrations`
  applied, through the server-fn harness's PostgREST / GoTrue stand-in (`scripts/server-fn-harness.ts`).
- **Realtime.** The harness has no Realtime socket, and every phone's phase change arrives over Realtime
  (`useDuel.ts`), so without one a room falls back to its 3 s catch-up reads and nothing measured would be real.
  `scripts/audit-dec-2026/realtime-proxy.ts` stands one in: triggers `pg_notify` every row change of `duels`,
  `duel_players`, `duel_round_puzzles`, `round_results` and `room_messages`, and a small Phoenix socket (realtime-js
  2.x's own protocol) pushes them to the phones within a few ms, and relays broadcasts (race lanes, live scores).
  It is faster than Supabase's hosted Realtime (no network, no WAL decoding), so **every phone-side number here is a
  best case**: on the live site add the phone's round trip to Cloudflare and Cloudflare's to London on each step.
- **Devices.** One headless Chromium on a 4-core machine, each phone its own browser context (its own guest sign-in):
  390×844 and 375×667 alternating, touch, 1× pixels. One phone in every room at 4× CPU slowdown (the "slow phone").
  The TV a desktop context at 1280×720, 1920×1080 or 3840×2160, its Sound on pressed. With 16 phones and a 4K TV in one
  browser on 4 cores, frame times are pessimistic for the 16-player rooms (the machine is busier than any one phone is).
- **What each screen showed.** `scripts/audit-dec-2026/page-probe.js` runs in every page before the app and, every
  animation frame, names the moment on screen from markers the room's components already draw (`[data-tv-show]` on the
  TV; aria labels and data attributes on the phones), notes each change with the wall clock (all pages share one
  clock), every frame over 100 ms, the reveal score's text as it counts, and each sound started (matched back to its
  file by decoded length). The server's own phase log comes from the same `pg_notify` triggers.
- **Players.** Every phone taps Ready on each intro (as players do). Every other phone (never the slow one) taps and
  swipes at random in the play area, so some players score and finish early. Nobody taps Continue between rounds, so
  result and standings screens run their full timers. Every player is an account (a `profiles` row on the local
  database) so cards draw; three seats carry 15- or 16-character names.
- **Rooms played** (each 3 rounds unless noted): see the table below.
- **Rooms that need a dev server.** Room formats (knockout, veto, draft, the wheel, Underdog's pick) are switched off
  in production builds (`ROOM_FORMATS_ON`, and the check-only override is ignored there), so those two rooms ran on
  the Vite dev server with the formats override; their timings are not comparable with the others.
- **What didn't work as a stand-in.** Chromium's page-freeze call (`Page.setWebLifecycleState`), meant to stand in for
  an app switch, did not stop the page in headless Chromium (the frozen host kept showing each phase on time), so the
  app-switch case is listed under "Not measured". Playwright's offline switch may leave an open WebSocket alive, so
  the 10 s and 30 s signal-loss cases are reported as measured but may be gentler than a real loss of signal.
- **Memory.** The 16-player rooms (16 phones, plus a 4K TV) ran in one 16 GB container; the kernel killed tabs for
  memory in both (one phone in the room without a TV; the TV and four phones in the room with one). Their timings are pessimistic and are marked as such.
- **Word round trip.** `scripts/audit-dec-2026/word-run.ts`: two phones (390×844, and 375×667 at 4× slowdown) in a Word
  room; real words from the server's own dictionary over the round's letters, entered by tapping the tiles and Enter;
  the page times Enter → the word's chip showing as found.

### Rooms played

| Room | Players | TV | Scoring / format | Games (in order) | Server |
|---|---|---|---|---|---|
| p2-notv | 2 | none | Total | Flash, Spacewalk, Labyrinth | production build |
| p2-tv | 2 | 1920×1080, sound on | Total | Wavefront, Matchmaker, Flash | production build |
| p6-notv | 6 | none | Placings | Tally, Pull!, Breaker | production build |
| p6-tv | 6 | 1280×720, sound on | Placings + trouble cases | Pinball, Labyrinth, Pull! | production build |
| p16-notv | 16 | none | Total | Wavefront, Eagle Eye, Ascend | production build |
| p16-tv | 16 | 3840×2160, sound on | Total + 17th player | Ascend, Labyrinth, Blockzone (the TV's tab and four phones were killed for memory after round 1: used for the 17th player and 4K screenshots only) | production build |
| p2-tv4k | 2 | 3840×2160, sound on | Total | Ballpark, **Forage**, Integer Pyramid | production build |
| p3-again | 3 | 1920×1080 | Total, Play again with the TV | Ascend, Matchmaker, Chroma Lines | production build |
| ko6-tv | 6 | 1920×1080 | Knockout, veto, Mystery wheel, Underdog's pick, 4 rounds | Ascend, Pull!, Bomb Defusal (Mystery wheel), Matchmaker (Underdog's pick) | dev server (formats are off in production builds) |
| draft2-tv | 2 | 1920×1080 | Draft (best of 3) | Eagle Eye, Gridlock, Bonk (decider) | dev server |
| word | 2 | none | Total, Word only | Roundabout, **Nucleus**, Strikeout | production build |
| pings | 4 | none | Total | Exact, Gridlock, Safe Cracker (round 1 used) | production build |

The dev-server rooms (ko6-tv, draft2-tv) are used for what the screens show and for the order of events, not for
timings: the dev server is several times slower than the production build.

## 3. The flow, moment by moment (point 1)

A room runs: lobby → (format phases: veto, draft, wheel, Underdog's pick) → Prepare to Duel (6 s) → for each round:
round title (3 s) → intro (up to 33 s, ends once every connected player taps Ready) → the round (the game's clock; a
puzzle round ends early once every active player has answered) → answer reveal (9 s puzzle, 10.5 s arcade) → round
results (8 s, or "Scores are in" 3.5 s after the last round) → standings (10 s, not after the last round) → … →
winner reveal (the scene plan: 6.3 s for 2 players up to 10 s for 16, +1 s for a close finish) → podium.

The phones move the room: the host's phone asks the server to advance each phase when it is due; the others step in
2.5 s later if the host hasn't. Every phone learns of a new phase over Realtime; the TV asks the server every 2 s.

Timed strips (each row is what that screen actually showed; black ticks are frames over 100 ms; red is blank, a
spinner or a screen the probe couldn't name):

**2 players**, TV at 1080, Wavefront, Matchmaker, Flash:

![2 players with a TV](../../screenshots/audit-dec-2026/rooms-and-tv/strip-p2-tv.webp)

**2 players**, no TV, Flash, Spacewalk, Labyrinth:

![2 players without a TV](../../screenshots/audit-dec-2026/rooms-and-tv/strip-p2-notv.webp)

**6 players**, TV at 720, Placings, with the trouble cases (the host, Ali, closes the app at 169 s; the probe's log for
that tab ends there, so its row is the last screen it showed):

![6 players with a TV](../../screenshots/audit-dec-2026/rooms-and-tv/strip-p6-tv.webp)

**6 players**, no TV, Placings:

![6 players without a TV](../../screenshots/audit-dec-2026/rooms-and-tv/strip-p6-notv.webp)

**16 players**, no TV (16 tabs on 4 cores: pessimistic; one tab killed for memory):

![16 players without a TV](../../screenshots/audit-dec-2026/rooms-and-tv/strip-p16-notv.webp)

**6 players**, knockout with veto, Mystery wheel and Underdog's pick (dev server; the host's tab died early, so this is
also a "host gone" room):

![Knockout](../../screenshots/audit-dec-2026/rooms-and-tv/strip-ko6-tv.webp)

The 16-player room with a 4K TV lost the TV's tab and four phones to memory after round 1, so it has no strip; its 4K
screenshots are used in section 7.

## 4. Dead time at each hand-over, and each moment's length (point 2)

Measured from the server's own phase start (`phase_started_at`) to the first frame each screen showed the new moment.
Server "ran" is how long the server's phase actually lasted against its constant.

#### 2 players, no TV

| Moment | Constant | Server ran | Phones first showed it (median / worst) | Slow phone | TV |
|---|---|---|---|---|---|
| starting r1 | 6.0 s | 6.00 s | 0.14 / 0.14 s | 0.5 s | no TV |
| round_title r1 | 3.0 s | 3.00 s | 0.03 / 0.03 s | 0.1 s | no TV |
| intro r1 | 33.0 s (ends early when all Ready) | 3.35 s | 0.10 / 0.10 s | 0.2 s | no TV |
| puzzle r1 | 60 s clock | 45.50 s | 0.04 / 0.04 s | 0.3 s | no TV |
| reveal r1 | 9.0 s | 9.10 s | 0.08 / 0.08 s | 0.2 s | no TV |
| result r1 | 8.0 s | 8.13 s | 0.04 / 0.04 s | 0.1 s | no TV |
| standings r1 | 10.0 s | 10.24 s | 0.06 / 0.06 s | 0.3 s | no TV |
| round_title r2 | 3.0 s | 3.00 s | 0.11 / 0.11 s | 0.1 s | no TV |
| intro r2 | 33.0 s (ends early when all Ready) | 6.21 s | 0.84 / 0.84 s | 3.0 s | no TV |
| puzzle r2 | 63 s clock | 61.70 s | 0.56 / 0.56 s | 2.2 s | no TV |
| reveal r2 | 10.5 s | 10.61 s | 0.09 / 0.09 s | 0.2 s | no TV |
| result r2 | 8.0 s | 8.09 s | 0.03 / 0.03 s | 0.1 s | no TV |
| standings r2 | 10.0 s | 10.24 s | 0.04 / 0.04 s | 0.1 s | no TV |
| round_title r3 | 3.0 s | 3.00 s | 0.07 / 0.07 s | 0.1 s | no TV |
| intro r3 | 33.0 s (ends early when all Ready) | 3.66 s | 0.16 / 0.16 s | 0.4 s | no TV |
| puzzle r3 | 60 s clock | 60.35 s | 0.07 / 0.07 s | 0.4 s | no TV |
| reveal r3 | 9.0 s | 9.05 s | 0.08 / 0.08 s | 0.1 s | no TV |
| result r3 | 3.5 s | 3.56 s | 0.04 / 0.04 s | 0.1 s | no TV |
| winner_reveal r3 | 6.3 s | 7.37 s | 0.04 / 0.04 s | 0.1 s | no TV |

#### 2 players, TV at 1080

| Moment | Constant | Server ran | Phones first showed it (median / worst) | Slow phone | TV |
|---|---|---|---|---|---|
| starting r1 | 6.0 s | 6.00 s | 0.11 / 0.11 s | 0.3 s | 1.0 s |
| round_title r1 | 3.0 s | 3.00 s | 0.11 / 0.11 s | 0.1 s | 1.0 s |
| intro r1 | 33.0 s (ends early when all Ready) | 3.72 s | 0.38 / 0.38 s | 0.4 s | 2.2 s |
| puzzle r1 | 93 s clock | 59.58 s | 0.16 / 0.16 s | 0.4 s | 0.4 s |
| reveal r1 | 10.5 s | 10.62 s | 0.13 / 0.13 s | 0.1 s | 0.5 s |
| result r1 | 8.0 s | 8.10 s | 0.03 / 0.03 s | 0.1 s | 2.1 s |
| standings r1 | 10.0 s | 10.26 s | 0.02 / 0.02 s | 0.3 s | 0.2 s |
| round_title r2 | 3.0 s | 3.00 s | 0.03 / 0.03 s | 0.2 s | 0.2 s |
| intro r2 | 33.0 s (ends early when all Ready) | 3.67 s | 0.22 / 0.22 s | 0.5 s | 1.3 s |
| puzzle r2 | 90 s clock | 89.72 s | 0.07 / 0.07 s | 0.2 s | 1.7 s |
| reveal r2 | 9.0 s | 9.08 s | 0.05 / 0.05 s | 0.3 s | 2.0 s |
| result r2 | 8.0 s | 8.13 s | 0.03 / 0.03 s | 0.0 s | 1.1 s |
| standings r2 | 10.0 s | 10.22 s | 0.03 / 0.03 s | 0.2 s | 1.1 s |
| round_title r3 | 3.0 s | 3.00 s | 0.12 / 0.12 s | 0.2 s | 1.1 s |
| intro r3 | 33.0 s (ends early when all Ready) | 3.95 s | 0.28 / 0.28 s | 0.8 s | 0.3 s |
| puzzle r3 | 60 s clock | 52.95 s | 0.10 / 0.10 s | 0.1 s | 0.5 s |
| reveal r3 | 9.0 s | 9.05 s | 0.07 / 0.07 s | 0.2 s | 0.8 s |
| result r3 | 3.5 s | 3.59 s | 0.04 / 0.04 s | 0.2 s | 2.0 s |
| winner_reveal r3 | 6.3 s | 6.38 s | 0.08 / 0.08 s | 0.2 s | 0.5 s |

#### 2 players, TV at 4K

| Moment | Constant | Server ran | Phones first showed it (median / worst) | Slow phone | TV |
|---|---|---|---|---|---|
| starting r1 | 6.0 s | 6.00 s | 0.27 / 0.27 s | 1.2 s | 1.8 s |
| round_title r1 | 3.0 s | 3.00 s | 0.50 / 0.50 s | 0.5 s | 3.0 s |
| intro r1 | 33.0 s (ends early when all Ready) | 4.43 s | 0.46 / 0.46 s | 0.8 s | 2.2 s |
| puzzle r1 | 90 s clock | 90.59 s | 0.49 / 0.49 s | 2.7 s | 2.1 s |
| reveal r1 | 9.0 s | 9.16 s | 0.55 / 0.55 s | 0.9 s | 0.2 s |
| result r1 | 8.0 s | 8.16 s | 0.08 / 0.08 s | 0.7 s | 1.6 s |
| standings r1 | 10.0 s | 10.23 s | 0.05 / 0.05 s | 0.4 s | 1.9 s |
| round_title r2 | 3.0 s | 3.00 s | 0.14 / 0.14 s | 0.5 s | 0.9 s |
| intro r2 | 33.0 s (ends early when all Ready) | 4.53 s | 0.46 / 0.46 s | 1.1 s | 2.2 s |
| puzzle r2 | 100 s clock | 99.71 s | 0.15 / 0.15 s | 1.0 s | 1.7 s |
| reveal r2 | 9.0 s | 9.13 s | 0.24 / 0.24 s | 0.5 s | 0.6 s |
| result r2 | 8.0 s | 8.18 s | 0.07 / 0.07 s | 0.1 s | 1.8 s |
| standings r2 | 10.0 s | 10.26 s | 0.05 / 0.05 s | 0.2 s | 1.9 s |
| round_title r3 | 3.0 s | 3.00 s | 0.04 / 0.04 s | 0.5 s | 2.0 s |
| intro r3 | 33.0 s (ends early when all Ready) | 5.78 s | 1.67 / 1.67 s | 2.5 s | 2.4 s |
| puzzle r3 | 90 s clock | 90.37 s | 0.40 / 0.40 s | 1.0 s | 2.0 s |
| reveal r3 | 9.0 s | 9.16 s | 0.21 / 0.21 s | 0.6 s | 0.6 s |
| result r3 | 3.5 s | 3.62 s | 0.08 / 0.08 s | 0.9 s | 1.8 s |
| winner_reveal r3 | 6.3 s | 6.45 s | 0.18 / 0.18 s | 0.6 s | 0.6 s |

#### 6 players, no TV

| Moment | Constant | Server ran | Phones first showed it (median / worst) | Slow phone | TV |
|---|---|---|---|---|---|
| starting r1 | 6.0 s | 6.00 s | 0.44 / 0.54 s | 2.0 s | no TV |
| round_title r1 | 3.0 s | 3.00 s | 0.09 / 0.24 s | 0.3 s | no TV |
| intro r1 | 33.0 s (ends early when all Ready) | 5.56 s | 0.70 / 0.78 s | 1.8 s | no TV |
| puzzle r1 | 60 s clock | 60.56 s | 0.36 / 0.53 s | 3.5 s | no TV |
| reveal r1 | 9.0 s | 9.13 s | 0.29 / 0.35 s | 1.5 s | no TV |
| result r1 | 8.0 s | 8.27 s | 0.25 / 0.35 s | 1.3 s | no TV |
| standings r1 | 10.0 s | 10.23 s | 0.09 / 0.10 s | 0.5 s | no TV |
| round_title r2 | 3.0 s | 3.00 s | 0.18 / 0.18 s | 0.5 s | no TV |
| intro r2 | 33.0 s (ends early when all Ready) | 3.79 s | 0.31 / 0.46 s | 0.7 s | no TV |
| puzzle r2 | 63 s clock | 60.52 s | 0.20 / 0.29 s | 0.6 s | no TV |
| reveal r2 | 9.0 s | 9.10 s | 0.08 / 0.45 s | 0.3 s | no TV |
| result r2 | 8.0 s | 8.19 s | 0.14 / 0.32 s | 0.8 s | no TV |
| standings r2 | 10.0 s | 10.24 s | 0.19 / 0.21 s | 0.8 s | no TV |
| round_title r3 | 3.0 s | 3.00 s | 0.14 / 0.26 s | 0.3 s | no TV |
| intro r3 | 33.0 s (ends early when all Ready) | 4.00 s | 0.57 / 0.70 s | 0.6 s | no TV |
| puzzle r3 | 93 s clock | 93.16 s | 0.25 / 0.28 s | 0.9 s | no TV |
| reveal r3 | 10.5 s | 10.66 s | 0.38 / 0.44 s | 1.2 s | no TV |
| result r3 | 3.5 s | 3.73 s | 0.24 / 0.33 s | 1.3 s | no TV |
| winner_reveal r3 | 9.6 s | 10.65 s | 0.10 / 0.11 s | 1.5 s | no TV |

#### 6 players, TV at 720 (host gone from standings 2)

| Moment | Constant | Server ran | Phones first showed it (median / worst) | Slow phone | TV |
|---|---|---|---|---|---|
| starting r1 | 6.0 s | 6.00 s | 0.26 / 0.35 s | 1.0 s | 1.3 s |
| round_title r1 | 3.0 s | 3.00 s | 0.05 / 0.20 s | 0.2 s | 1.0 s |
| intro r1 | 33.0 s (ends early when all Ready) | 5.88 s | 0.49 / 0.54 s | 1.9 s | 2.3 s |
| puzzle r1 | 93 s clock | 38.60 s | 0.34 / 0.36 s | 0.8 s | 0.4 s |
| reveal r1 | 10.5 s | 10.67 s | 0.47 / 0.67 s | 1.4 s | 2.0 s |
| result r1 | 8.0 s | 8.17 s | 0.45 / 0.63 s | 1.4 s | 2.0 s |
| standings r1 | 10.0 s | 10.24 s | 0.15 / 0.31 s | 0.5 s | 2.1 s |
| round_title r2 | 3.0 s | 3.00 s | 0.22 / 0.24 s | 0.5 s | 1.8 s |
| intro r2 | 33.0 s (ends early when all Ready) | 4.22 s | 0.18 / 0.39 s | 0.9 s | 0.9 s |
| puzzle r2 | 60 s clock | 60.85 s | 0.21 / 0.29 s | 1.2 s | 0.8 s |
| reveal r2 | 9.0 s | 9.07 s | 0.48 / 0.77 s | 0.6 s | — |
| result r2 | 8.0 s | 8.17 s | 0.19 / 0.54 s | 1.5 s | 7.0 s |
| standings r2 | 10.0 s | 12.69 s | 0.19 / 0.23 s | 0.2 s | 1.1 s |
| round_title r3 | 3.0 s | 3.00 s | 0.07 / 0.08 s | 0.6 s | 0.7 s |
| intro r3 | 33.0 s (ends early when all Ready) | 35.56 s | 0.33 / 0.36 s | 0.7 s | 1.7 s |
| puzzle r3 | 63 s clock | 71.35 s | 0.14 / 0.20 s | 0.4 s | 0.9 s |
| reveal r3 | 9.0 s | 11.61 s | 0.37 / 0.45 s | 0.6 s | 1.8 s |
| result r3 | 3.5 s | 6.15 s | 0.10 / 0.13 s | 0.2 s | 0.6 s |
| winner_reveal r3 | 9.6 s | 10.62 s | 0.24 / 0.32 s | 0.4 s | 0.8 s |

#### 16 players, no TV (overloaded machine)

| Moment | Constant | Server ran | Phones first showed it (median / worst) | Slow phone | TV |
|---|---|---|---|---|---|
| starting r1 | 6.0 s | 6.00 s | 1.16 / 1.75 s | 4.0 s | no TV |
| round_title r1 | 3.0 s | 3.00 s | 0.23 / 0.34 s | 0.6 s | no TV |
| intro r1 | 33.0 s (ends early when all Ready) | 12.32 s | 1.61 / 2.25 s | 5.2 s | no TV |
| puzzle r1 | 93 s clock | 98.68 s | 0.65 / 0.76 s | 3.8 s | no TV |
| reveal r1 | 10.5 s | 10.73 s | 1.07 / 1.53 s | 3.0 s | no TV |
| result r1 | 8.0 s | 8.22 s | 0.39 / 0.67 s | 2.5 s | no TV |
| standings r1 | 10.0 s | 10.12 s | 0.59 / 0.95 s | 3.6 s | no TV |
| round_title r2 | 3.0 s | 3.00 s | 0.10 / 0.38 s | 0.1 s | no TV |
| intro r2 | 33.0 s (ends early when all Ready) | 7.87 s | 1.32 / 1.52 s | 2.8 s | no TV |
| puzzle r2 | 60 s clock | 61.08 s | 0.90 / 1.42 s | 2.9 s | no TV |
| reveal r2 | 9.0 s | 9.26 s | 0.43 / 0.89 s | 1.3 s | no TV |
| result r2 | 8.0 s | 9.50 s | 0.45 / 0.71 s | 3.7 s | no TV |
| standings r2 | 10.0 s | 11.70 s | 0.36 / 0.54 s | 1.6 s | no TV |
| round_title r3 | 3.0 s | 3.00 s | 0.07 / 0.26 s | 0.2 s | no TV |
| intro r3 | 33.0 s (ends early when all Ready) | 6.03 s | 1.19 / 1.32 s | 2.5 s | no TV |
| puzzle r3 | 60 s clock | 61.60 s | 0.26 / 0.31 s | 1.1 s | no TV |
| reveal r3 | 9.0 s | 9.11 s | 0.57 / 1.00 s | 1.6 s | no TV |
| result r3 | 3.5 s | 3.67 s | 0.36 / 0.60 s | 1.1 s | no TV |
| winner_reveal r3 | 10.0 s | 10.08 s | 0.43 / 0.55 s | 1.6 s | no TV |

What the tables say:

- **Every between-rounds hand-over overruns by about 0.2 s**: results 8.07–8.27 s for 8 s, standings 10.12–10.26 s
  for 10 s, reveals 9.05–9.13 s for 9 s and 10.6–10.7 s for 10.5 s. The host's clock ticks every 250 ms between rounds
  (`roomTick.ts:11`), then the advance is a round trip. Small; nice to fix.
- **The host gone adds 2.5–2.7 s to every timed hand-over** (6-player TV room after standings 2; the whole knockout room).
- **Phones**: a normal phone shows a new moment 20–700 ms after it starts (median under 0.3 s); the slow phone
  (4× CPU) 0.1–3.5 s, worst on the first intro and the first play screen of a game it hasn't loaded yet (Spacewalk:
  intro 3.0 s late and a 2.85 s frame; its play screen 2.2 s late).
- **Dead frames**: frames over 100 ms happen at nearly every screen change on the slow phone (0.7–1.9 s in the 6-player
  room; up to 4.6 s with 16 players). On normal phones the podium's first frame took 0.73–0.83 s with 6 players and
  2.2–2.6 s with 16; an arcade game's first intro and play frames 0.6–0.65 s.
- **The winner reveal follows the scene plan** (`winnerRevealMsFor`, `duel.$code.tsx:569`): 6.4–7.4 s for 2 players,
  10.6 s for 6, 10.1 s for 16. The "Constant" column shows the plan without the extra second a close finish adds.
- **The TV can miss a whole moment**: at 4K it first showed round 1's 3 s title 3.0 s after it began, i.e. not at all.
- **No blank screens or spinners** were seen at any hand-over in the production rooms, apart from page loads.

## 5. Sync between phones and the TV (point 3)

| Room | Normal phones: median / worst | Spread between normal phones (median per moment) | Slow phone: median / worst | TV: median / worst |
|---|---|---|---|---|
| p2-notv | 0.07 / 0.84 s | — (one normal phone) | 0.17 / 3.04 s | no TV |
| p2-tv | 0.08 / 0.38 s | — (one normal phone) | 0.17 / 0.76 s | 0.96 / 2.16 s |
| p2-tv4k | 0.21 / 1.67 s | — (one normal phone) | 0.68 / 2.71 s | 1.81 / 2.95 s |
| p6-notv | 0.24 / 0.78 s | 0.20 s (worst 0.42 s) | 0.81 / 3.46 s | no TV |
| p6-tv | 0.21 / 0.77 s | 0.17 s (worst 0.67 s) | 0.64 / 1.90 s | 1.19 / 7.03 s |
| p16-notv | 0.52 / 2.25 s | 0.41 s (worst 1.06 s) | 2.45 / 5.16 s | no TV |

The spread is the gap between the first and the last normal phone to show the same moment. The TV's 7.03 s worst in
the 6-player room is its 15 s offline test; otherwise its worst there was 2.35 s. Median phone-to-TV lag (TV median
minus phones' median): about 0.9 s at 1080 and 720, about 1.6 s at 4K.

## 6. Buzzer → reveal → score landed (point 4)

"Buzzer" is the round's clock running out, or the last answer arriving if everyone finished early. "Reveal" is the
first frame of the answer reveal; "landed" is when the reveal's score stopped changing.

| Room | Round | Game | Kind | Buzzer | Normal phones: reveal median / worst | Score landed median / worst | Slow phone reveal / landed | TV reveal |
|---|---|---|---|---|---|---|---|---|
| p2-notv | 1 | Flash | puzzle | all done early | 0.09 / 0.09 s | 0.09 / 0.09 s | 0.22 / 0.77 s | no TV |
| p2-notv | 2 | Spacewalk | arcade | all done early | 0.11 / 0.11 s | 0.49 / 0.49 s | 0.19 / 0.46 s | no TV |
| p2-notv | 3 | Labyrinth | puzzle | clock | 0.44 / 0.44 s | 0.44 / 0.44 s | 0.46 / 0.71 s | no TV |
| p2-tv | 1 | Wavefront | arcade | all done early | 0.16 / 0.16 s | 1.04 / 1.04 s | 0.11 / 0.28 s | 0.48 s |
| p2-tv | 2 | Matchmaker | puzzle | all done early | 0.06 / 0.06 s | 0.13 / 0.13 s | 0.33 / 1.04 s | 2.01 s |
| p2-tv | 3 | Flash | puzzle | all done early | 0.08 / 0.08 s | 0.08 / 0.08 s | 0.17 / 0.38 s | 0.82 s |
| p2-tv4k | 1 | Ballpark | puzzle | clock | 1.14 / 1.14 s | 1.14 / 1.14 s | 1.45 / 3.30 s | 0.80 s |
| p2-tv4k | 2 | Forage | puzzle | all done early | 0.25 / 0.25 s | 0.25 / 0.25 s | 0.50 / 3.57 s | 0.65 s |
| p2-tv4k | 3 | Integer Pyramid | puzzle | clock | 0.58 / 0.58 s | 0.58 / 0.58 s | 0.93 / 4.20 s | 0.99 s |
| p6-notv | 1 | Tally | puzzle | clock | 0.86 / 0.91 s | 2.20 / 2.57 s | 2.08 / 4.28 s | no TV |
| p6-notv | 2 | Pull! | Speed, arcade clock | all done early | 0.09 / 0.46 s | 1.06 / 1.16 s | 0.29 / 1.10 s | no TV |
| p6-notv | 3 | Breaker | arcade | clock | 0.54 / 0.60 s | 1.26 / 1.67 s | 1.35 / 1.35 s | no TV |
| p6-tv | 1 | Pinball | arcade | all done early | 0.51 / 0.71 s | 1.08 / 1.37 s | 1.41 / 1.41 s | 2.02 s |
| p6-tv | 2 | Labyrinth | puzzle | clock | 1.33 / 1.62 s | 1.40 / 1.62 s | 1.42 / 2.51 s | — |
| p6-tv | 3 | Pull! | Speed, arcade clock | clock | 8.72 / 8.81 s | 8.72 / 8.81 s | 8.99 / 8.99 s | 10.15 s |
| p16-notv | 1 | Wavefront | arcade | clock | 6.75 / 7.20 s | 7.08 / 8.22 s | 8.71 / 16.04 s | no TV |
| p16-notv | 2 | Eagle Eye | puzzle | clock | 1.51 / 1.97 s | 3.95 / 4.61 s | 2.34 / 10.29 s | no TV |
| p16-notv | 3 | Ascend | puzzle | clock | 2.18 / 2.60 s | 4.51 / 4.86 s | 3.19 / 5.76 s | no TV |
| ko6-tv | 1 | Ascend | puzzle | clock | 3.13 / 3.85 s | 3.39 / 3.85 s | 3.06 / 9.32 s | 2.92 s |
| ko6-tv | 2 | Pull! | Speed, arcade clock | clock | 8.71 / 8.73 s | 8.71 / 8.73 s | 9.60 / 9.60 s | 8.94 s |
| ko6-tv | 3 | Bomb Defusal | puzzle | clock | 0.33 / 0.47 s | 0.54 / 0.61 s | 0.88 / 1.57 s | 1.79 s |
| ko6-tv | 4 | Matchmaker | puzzle | clock | 0.09 / 0.15 s | 0.41 / 0.66 s | — | 1.58 s |

ko6-tv ran on the dev server with its host's tab gone: its numbers are the host-gone case (Pull! 8.7–9.6 s), not a typical room.

## 7. The TV (point 5)

### What the TV shows against the phones

The TV picks its moment from the room's phase (`tvMomentOf`, `src/lib/tv/tvShow.ts:58–70`) on each 2 s poll and
cross-fades 600 ms to it. "Lag" is the measured median / worst over the four TV rooms, from the server's phase start.

| Moment | Phones show | TV shows | Missing, doubled or wrong on the TV | TV lag |
|---|---|---|---|---|
| Lobby | players, room settings, code, chat | "Waiting for the host to start", the players as nameplates, a QR code "Scan to join", the code (`tv-lobby.webp`) | Fine. "Show on a TV" lives only in the lobby's menu, so a TV can't be added once the room has started (`duel.$code.tsx:1355–1357`) | — |
| Prepare to Duel (6 s) | the lineup of cards, "6 players · 3 rounds" | the same lineup, larger (`tv-prepare-6p.webp`) | Fine; at 6 players the cards sit in two rows in the middle third of a 720 screen | 0.9–2.8 s (median 1.0 s) |
| Round title (3 s) | game name, motif, numeral | "ROUND 1", the category ("ARCADE"), "Round 1 of 3" (no game name) | Round 1 shown twice in the header ("Round 1 of 3", "Round 1") and twice in the middle; with a 1–2 s lag the TV shows the title for only 1–2 s of its 3 s, and not at all after the wheel or Underdog's pick when the host is gone | 0.2–1.8 s |
| Intro (≤ 33 s) | the game's how-to with Ready | goal, how to play, the game's still (never the demo), a countdown clock, "Tap Ready there to start" | How-to lines repeat (Bomb Defusal: "Read every clue, then cut in order." and "Read every clue: together they fix six steps…"); the still sits in a large empty box; on 720 its caption is small and grey | 0.3–2.3 s |
| The round | the game | names with "Playing" / "Finished", "0 of 6 finished", the clock, LIVE (`tv-live.webp`) | No running score or race for arcade rounds (phones have the race strip); the clock is the room's | 0.3–2.3 s |
| Answer reveal (9 / 10.5 s) | your score, the arc, "Your run / Room" (the snake chart) | "At the buzzer" with every row "At the buzzer" or "Finished", LIVE still on | **No scores for 9–10.5 s**: the TV shows nothing the room is reacting to; a player who has left still reads "At the buzzer" | 0.5–2.0 s |
| Round results (8 s) | everyone's round score, medals, tie notes | "Round 1 scores": place, nameplate, score, and (≤ 8 players) the round winner's replay | Ties: the TV numbers level scores 1, 2, 3… in slot order (`tv.server.ts:191`), the phones in tie-break order with "Level on …" notes, so the two disagree on who is "1st" (6 × 0: phones Eve first, TV Ali first). Replay named three times ("Replay · Eve", "REPLAY, EVE", "REPLAY Eve's run") and drawn ~170 px wide in a ~520 px panel at 720 | 0.5–2.1 s |
| Standings (10 s) | the table, movement, placings points | "Standings after round 1", same table with medals | Fine; the same tie order as the phones here | 0.2–2.1 s |
| Scores are in (3.5 s, last round) | "Scores are in" with the last round's scores | "Scores are in" with Playing / Finished, **no scores**; a player who left still "Playing" | Scores missing | 0.6–2.0 s |
| Winner reveal (6.3–10 s) | the scene, names last | "And the winner is", the winner's full card in the middle, 2nd and 3rd's nameplates, scores | The winner's player number twice (card art corner and the pill, `PlayerCard.tsx:184,198`); the winner's name twice (card and the gold label); "No mastery yet" and "Earn stars in Practice" on the shared screen; 4th–16th never shown | 0.5–1.8 s |
| Podium / finished | podium, list, Share, Play again (host only) | "Final standings": the same three; 2 players: right of centre with the left third empty | Same as above; the 600 ms cross-fade overlaps two headers ("And the winner is" under "Final standings") | 0.3–1.5 s |
| Veto, draft, Mystery wheel, Underdog's pick | each format's own screen | **the "live" round**: a game name, a running clock, "0 of N finished", every row "Ready", and "Round 1 of 8" / "of 6" | Wrong moment altogether (`tvShow.ts:70` falls through to `"live"`); in the draft it names a game nobody has picked yet; the round count is the format's pool size, not the room's rounds | 0.9–2.6 s |

### Reading it from across a room

The TV's layout scales with the screen: the same moment reads the same at 720, 1080 and 4K (measured text sizes
are the same share of the screen's height at 1080 and 4K). Numbers are the rendered font size as a share of screen height.

| | 2 players | 6 players | 16 players |
|---|---|---|---|
| Smallest text on the room moments ("Join at joulz.uk", the LIVE tag, the replay strip) | 2.4–2.6 % (1080 and 4K) | not measured by the probe (the same layout) | 1.7 % (lobby: a long name fitted down) |
| Names on the boards | 4.5 % (98 px at 4K) | about 3 % (≈22 px at 720, read off the screenshot) | 2.5–2.7 % (55–58 px at 4K); "Christabel Ruiz" fitted down to about 1.6 % |
| Code-entry screen text | 3.1 % at 1080, **2.2 % at 4K** (it doesn't scale the same way) | | |
| Used height | the board sits in the middle third; top and bottom thirds empty (`tv-reveal.webp`, `tv-draft.webp`, `tv-round-2p-4k.webp`); the final leaves the left third empty (`tv-final-2p.webp`) | rows fill the height; 15 % empty either side at 720 | two columns of eight fill the screen (`tv-standings-16-4k.webp`) |

As a rough guide (not measured in a room): on a 55-inch TV the picture is about 68 cm tall, so 2.5 % is about 17 mm,
readable from 3 m; 1.6 % is about 11 mm, small from the sofa. The fitted-down long names at 16 players and the 4K entry
screen are the two places under 2.5 %.

Names against the bands (known item): each nameplate draws the player's card art as a tall band with a large lightning
dial on the right; at 6 players on 720 the name is about a quarter of the band's height and sits low in it
(`tv-standings-6p.webp`), so the art reads before the name. At 2 players the same band is drawn 4.5 % tall and the name
reads well.

TV lag by screen size (median / worst from the phase's start): 720 (6 players) 1.19 / 2.35 s (7.0 s once, after its
15 s offline test); 1080 (2 players) 0.96 / 2.16 s; 4K (2 players) 1.81 / 2.95 s. The 4K page drew its first frame of a
new moment later than the smaller ones on this machine (a 4K canvas is four times the pixels of 1080).

### Sound hand-over

How it works (`src/lib/tv/tvSoundGate.ts`, `src/lib/sound.ts:2184`, `src/lib/tv/tv.server.ts:44`, `tvShow.ts:15–17`): the
TV tells the server it is there every 5 s; each phone learns it from its own heartbeat reply (every 4 s) and, while a
TV has been seen in the last 10 s, leaves room-level sounds (beds, voices, stings) to the TV and plays only its own
game's sounds. The TV schedules each voice line on the phase's own clock and drops it if it would start more than 1 s
late (`useTvSound.ts:36`, `:91`).

Measured, from the sounds each page actually started (6-player room, TV at 720, sound on; 2-player room the same):

| Moment | Voice or sting | Played on the TV? | Why |
|---|---|---|---|
| Prepare to Duel | "Prepare to duel" | yes | TV saw the phase 1.3 s in; the line is scheduled at 0.6 s with the 1 s grace |
| Round 1 title | "Round 1" | yes | |
| Round 2 title | "Round 2" | **no** | TV saw the phase 1.83 s late |
| Final round title | "Final round" | yes | |
| Each reveal | "Time's up" | **no, 0 of 3** | the TV saw reveals 1 and 3 2.0 s and 1.8 s late, and was offline (its drop test) for reveal 2 (`at(0, …)` with a 1 s grace, `useTvSound.ts:100`) |
| Round results | the results sting | not identified | its file shares its length with other sounds, so the probe could not tell it apart; it is scheduled the same way (`useTvSound.ts:102`) |
| Winner reveal | "And the winner is", drumroll, crash, victory | yes | |
| Podium | fanfare, "Photo finish", podium bed | yes | |

In the 2-player room (TV at 1080) the TV was quicker on some moments: "Time's up" played twice in three (missed on the
round the TV saw 2.0 s late), "Round 2" played, but "Final round" did not (the TV saw that title 1.13 s late), and the
round-2 title cue `room.round.early` started twice 0.2 s apart. Because the phones stay quiet while a TV is attached,
a dropped line is heard nowhere.

**The start.** The slow phone started the Prepare to Duel bed 0.6 s after Start even though the TV's sound was on:
a phone only learns a TV is there from its next heartbeat reply (up to 4 s), so the first seconds of a room can play
on a phone and the TV together.

**The TV dropping off and coming back** (TV page offline for 15 s from the start of round 2's reveal): phones started
playing room music again about 10.4 s after the drop (the 10 s `TV_ATTACHED_MS`), the TV came back on its next poll and
showed round results 7.0 s late, and the TV restarted its own bed at once. For about 5 s after the TV returned the
phones and the TV could both be playing a bed (the phones learn the TV is back only on their next heartbeat). The
probe sees sounds start, not stop, so how long both played together was not measured.

## 8. Older TV browsers (point 6, report only)

Read from main's source and from the production build's CSS and JS (`.output/public/assets`); not run on an old browser.

| Feature | Where it is used | Chromium needed | Below it |
|---|---|---|---|
| CSS cascade layers (`@layer`, Tailwind 4) | every stylesheet, `tv-*.css` included | 99 | the whole layered sheet is ignored: the page is unstyled |
| `color-mix()` | 1,297 uses in the build's CSS, the TV's own sheet included | 111 | the declaration is dropped: those colours fall back to nothing (transparent or inherited) |
| `:has()` | 98 selectors (app-wide; a few on room screens) | 105 | the rule is dropped |
| `dvh` / `svh` units | the TV sheet and every shell | 108 | heights fall back to whatever came before (often none) |
| `oklch()` / `lch()` | tokens | 111 | the colour is dropped |
| `round()` in CSS | a few sizes | 125 | the size is dropped |
| `@container` | boards and cards | 105 | the rule is dropped |
| `@property` | animated custom properties | 85 | fine |
| `structuredClone` (JS) | `RoundHighlight` (the TV's replay) | 98 | the replay throws (caught by `ReplayBoundary`) |
| `Array.prototype.toSorted` (JS) | `PhoneShell` | 110 | throws: a TV that ever draws PhoneShell breaks |

Vite 8's default build target is "baseline widely available" (about Chrome 107). The TV entry page
(`src/routes/tv.tsx`) and its moments (`src/components/tv/TvScreen.tsx`, `tv.css`) are built with the rest of the app.

So a TV browser older than about Chromium 111 (many 2019–2022 smart TVs, older Fire TV sticks, some set-top boxes)
gets a page whose layers and mixed colours are missing; below 99 it is effectively unstyled.

What a build-target change would involve (not done):
- JS: set `build.target` (for example `chrome87`) in `vite.config.ts`. Syntax is lowered by esbuild/Rolldown, but
  `toSorted` and `structuredClone` are library calls and need a polyfill or a code change in the two files.
- CSS: lowering the target does not remove `@layer` or `color-mix()` by itself; Tailwind 4 relies on both. The
  options are a separate TV stylesheet built with Lightning CSS's older targets (which flattens layers and computes
  `color-mix()` with static colours where it can), or a TV-only plain stylesheet. Either is a medium-to-large change
  touching the build, and every token that mixes colours at run time (`var()` inside `color-mix()`) can't be
  pre-computed.
- Size: the cost would fall on the TV route only if it is split out; doing it app-wide raises the phone bundle.

**What the TV downloads.** Read from joulz.uk's public `/tv` page (no room, no account): the HTML's first byte took about
2.3 s on a cold fetch from this machine, and the page preloads 81 files, 593 KB compressed (1.53 MB uncompressed), the
largest the app's stylesheet (147 KB compressed, 824 KB uncompressed), the router entry (110 KB) and the game catalogue
and instructions (100 KB together). A TV stick's slower CPU has to parse all of it before the code entry screen shows;
in this browser the entry screen appeared 1.4–2.3 s after the page loaded locally. The stylesheet's hash on joulz.uk
matches this audit's build.

## 9. The party playtest's five points (point 7)

**a. Is the room flow seamless?** With everyone present, yes in the browser: no blank screen or spinner at any
hand-over in the production rooms, every moment ran within 0.1–0.3 s of its constant, and normal phones showed each
moment within 0.3 s (median). It stops being seamless in three ways: the host's phone going away (every hand-over
+2.5 s, the intro waits its full 33 s, no Play again: finding F1); the slow phone, which shows Prepare to Duel 1–2 s
late and loses up to 2–3 s of a round's start to loading a game it hasn’t loaded yet (F8); and the TV, which is a beat
behind every moment (F2).

**b. Which room-eligible games' intros show a still or a stopped demo?** From main's source: all 83 active games are
room-eligible. 13 have a demo bundled in the app (always plays): Gridlock, Tessellate, Pipeline, Box Six, Chroma Lines,
Skid, Lightbender, Hanoi, Polypotions, Safe Cracker, Topsy-Turvy, Mosaic, Colour Flood. 66 have a demo recorded in a
fixture that only plays once the manual "Save intro demos" workflow has stored it in the live database: whether it has
been run against London isn't visible from here (not measured); until it has, all 66 show their still. **4 have no
demo recorded at all and always show a still: Flash, Ascend, Don't Break the Chain, Heave.** On the TV every game's intro
shows the still, never the demo (`TvScreen` intro uses the game's `IntroExample`). In the local runs (no saved demos)
every intro outside the 13 showed its still.

**c. Does the reveal run swiftly from the buzzer?** When everyone finishes early it is quick: the reveal's first frame
0.06–0.16 s after the last answer on normal phones, the score landed by 0.1–1.1 s. At the clock it takes longer:
0.4–1.6 s for puzzles (the server's close, the room's advance, then the reveal), 0.5–0.7 s for arcade rounds. It is
slow when anyone's run is late or a player is missing: 6–9 s (Pull! with the host gone; Wavefront with 16 players on an
overloaded machine), because arcade-clock rounds wait up to 5 s for a late run and then the 2.5 s non-host wait (F3).
The slow phone's score lands 0.3–4.3 s after the buzzer (16 s in the overloaded 16-player room). The TV shows its reveal
moment 0.5–2.0 s after the buzzer, and it never shows a score there (F6).

**d. Is there lag on any screen switch?** Normal phones: 20–700 ms from the server's phase change to the new screen
(median 0.08–0.24 s at 2–6 players, 0.52 s at 16), plus one long frame on screens that build a lot at once: the podium
(0.73–0.83 s at 6 players, 2.2–2.6 s at 16) and an arcade game's first intro and play screen (0.6–0.65 s). The slow
phone (4×): 0.1–3.5 s, with frames of 0.7–1.9 s at nearly every switch at 6 players and up to 4.6 s at 16. The TV:
0.2–2.3 s, by design of its 2 s poll. Hand-overs overrun their constants by about 0.2 s each (250 ms between-rounds tick
plus a round trip).

**e. Word games: submitting a word to seeing it found.** Nucleus, two phones, real words entered by tapping tiles and
Enter, against the production build and the local database:

| Phone | Words timed | Median | Worst |
|---|---|---|---|
| Normal (390×844) | 8 | 0.10 s | 0.14 s |
| Slow (375×667, 4× CPU) | 6 | 0.31 s | 0.57 s |

The round trip: Enter → `checkWordFn` (`duel.functions.ts` ~1774): the auth middleware reads the session's claims,
`requireParticipant` reads the player row, then the rate-limit RPC and the room read run together, then the
wordsmith and dictionary modules load (on the first word only), then the verdict comes back. The phone shows nothing
until the answer arrives (`WordsmithPuzzle.tsx:148–169`: `busy` blocks taps, no optimistic chip). On the live site each
word also pays the phone's round trip to Cloudflare and Cloudflare's to London (three database calls in a row):
**not measured here**, and likely the bigger part on a real phone. After 8 and 6 words the driver's later words
timed out (8 s) on both phones; the cause was not established (it may be the driver), so only the words that showed are
counted.

## 10. Trouble cases (point 8)

All in the 6-player TV room (round 2 unless said), production build.

| Case | What happened | Verdict |
|---|---|---|
| Reload mid-round | Back on the live round 3.3 s after the reload began; the answer for the round was stored (`phone-after-reload.webp`) | Fine |
| Signal lost 10 s (mid-round) | The phone stayed on the round; its answer was stored; it showed the reveal 0.42 s after it began | Fine in the browser (see "Not measured": the switch may not drop an open socket) |
| Signal lost 30 s (mid-round) | The same; reveal 0.75 s after it began (`phone-after-offline30.webp`) | Same caveat |
| App switch (20 s) | Not measured: the page wasn't actually frozen | — |
| Host leaves | Tab closed at standings 2: every hand-over +2.5–2.7 s, intro 3 ran its full 33 s, Pull! waited to 71.4 s, the gone host took 3rd, nobody could Play again (F1, F10) | **Blocker** |
| Late join (room already playing) | "This game's already started. Join the next one when the host plays again." | Fine |
| A 17th player | The 16-player room's link, opened by a 17th phone: "16 of 16 players", the name box, and the button reads "Room's full" and is disabled (`phone-17th-player.webp`) | Fine |
| Two tabs on one device | The second tab opened straight into the live round on the same seat ("Labyrinth, 3rd of 6") | Nice to fix (F23) |
| TV drops off 15 s | Dropped at the start of round 2's reveal: the TV missed the reveal, showed results 7.0 s late on its return; the phones took the music back after ~10.4 s | Fine; see section 7 |
| Play again with a TV attached | 3-player room with the TV at 1080: Play again took the room back to the lobby in 0.91 s; 6 s later the TV showed the new lobby with all three players (`tv-after-play-again.webp`). With the host gone (6-player room) nobody could press it (F1) | Fine with the host present |

## 11. The known items (point 9)

| Known item | Verdict | Proof | Where it comes from |
|---|---|---|---|
| The winner's card shows the player number twice on the TV | **Confirmed** | `tv-winner-number-twice.webp`, `tv-final-2p.webp` | `PlayerCard.tsx:184` writes the number into the card art (`fill(…, founder)`) and `:198` draws it again as the pill |
| "Replay · Ali" and "REPLAY, ALI" both showing | **Confirmed**, and a third time in the strip ("REPLAY Eve's run") | `tv-round-replay.webp` | `TvScreen.tsx:505–507` (TV heading), `RoundHighlight.tsx:283` (panel heading), `ReplayBroadcast.tsx` strip |
| The replay picture narrow in its panel | **Confirmed**: Pinball's world ~170 px wide in a ~520 px panel at 720 (a third) | `tv-round-replay.webp` | `TV_REPLAY_PX` 580 tall (`tvLayout.ts:89`) sets the height; a tall arcade world is then narrow |
| The small, plain code-entry screen | **Confirmed**: plain heading, six boxes and a button on black; no logo, no room art, nothing that says Joulz; its text is the right size at 720 and 1080 (34 px at 1080, 3.1 % of the height) | `tv-entry-720.webp`, `tv-entry-4k.webp` | `src/routes/tv.tsx` entry form |
| Names small against the bands with about 6 players | **Confirmed**: on a 720 TV each name is ~22 px on an ~88 px band (the band's tall artwork takes the eye), about 3 % of the screen's height | `tv-tie.webp`, `tv-standings-6p.webp` | the nameplate band's height is set by the board, the name by `--tv-name` (`tv.css`) |
| The "Ali finished" ping over the puzzle goal line at 375 | **Confirmed at 375 and at 390**: two names run to five lines and cover the goal and the timer bar; a name breaks mid-word | `phone-ping-375.webp`, `phone-ping-390.webp` | `FinishedPings.tsx:58–77` (absolute over the header's name slot, `FitName` 11 px then wraps), placed at `duel.$code.tsx:1867` with `lines={2}` |
| Room ghost and finished-ping overlaps | Ping: confirmed (above). Ghosts: **not measured** (no Apex round was dealt in these rooms) | — | — |
| Any "…" anywhere in a room or on the TV | **One found**: Flash's "Wait for gold…" at 375 (a cut line, not copy). Two cuts without "…": Underdog's header "Alexandria Moss is choosing Fina[l round]" at 375, and the arcade reveal's breakdown line ("…boss speed 0 + sauc") at 390 | `phone-underdog-375.webp`, `phone-reveal-breakdown-390.webp` | `ExtraScreens.tsx:34–41` (`Head`, title and sub on one row); the reveal's summary line |
| The empty bottom third on the Underdog and Mystery wheel screens at 390 | **Underdog: confirmed at 375** (the choosing screen uses the top 45 %; the 390 phone in that room had dropped out, so 390 was not captured). **Mystery wheel: cleared** at 375 (the wheel and its result fill the screen) | `phone-underdog-375.webp`, `phone-wheel-375.webp` | `ExtraScreens.tsx` (`data-underdog-wait`) |
| Draft and lineup screens using only the top half | **Draft: confirmed at 390** (pick screen top 45 %, the match screen top 38 %). **Lineup (Prepare to Duel): cleared**: it sits in the middle third, centred, at 390 | `phone-draft-390.webp`, `phone-draft-match-390.webp`, `phone-lineup-390.webp` | `DraftScreens.tsx:98` |
| The podium caption leaving a lone "2" on its second line at 390 | **Not reproduced.** "You finished 6th of 6" (375) and "You win!" with 16 players (390) each sat on one line; a 3-player podium at 390 the same | `phone-host-gone-podium.webp`, `phone-podium-16-390.webp`, `phone-before-play-again.webp` | `Podium.tsx:259` |

## 12. Findings

Each: what · where · how bad · proof · likely cause (file and line) · size of the fix. Severity: **blocker**,
**should fix**, **nice**.

**F1. Nobody takes over when the host's phone goes.** Rooms (every format). **Blocker.**
Proof: 6-player TV room, host's tab closed at standings 2: standings 12.69 s for 10 s, the next intro 35.6 s (all other
phones had tapped Ready within 4 s in rounds 1–2), Pull! 71.4 s for a 63 s clock, reveal 11.6 s for 9, "Scores are in"
6.15 s for 3.5; the host who had gone came 3rd on the podium; the final screens said "Waiting for the host" and no phone
offered Play again (`phone-host-gone-podium.webp`). Knockout room (host's tab died by itself): every hand-over +2.6 s,
and the round titles after the Mystery wheel and Underdog's pick appeared 2.6 s late on every phone (0.4 s of 3 s left)
and not at all on the TV. Strips: `strip-p6-tv.webp`, `strip-ko6-tv.webp`.
Cause: only the host leads (`duel.$code.tsx:701` `leads = isHost`; `useDuel.ts:300`); the others wait 2.5 s after due
(`duel.$code.tsx:806–811`); the intro's early end waits for every player it counts as connected (`roomFlow.ts:50–62`,
`isConnected` on `last_seen_at`, `DISCONNECT_MS` 15 s) and the gone host still counted 16 s later; Play again is the
host's only (`canPlayAgain`, `duel.$code.tsx:1457`). There is no host hand-over anywhere in `src/`.
Fix: medium (let the longest-connected active player lead once the host is away; count away players out of the intro;
let any player start Play again; the server's `advancePhase` is already idempotent).

**F2. The TV is a beat behind and its timed voice lines are dropped.** TV. **Should fix.**
Proof: TV first showed each moment 0.2–3.0 s after it began (median 0.96 s at 1080, 1.19 s at 720, 1.81 s at 4K), normal phones
0.02–0.78 s (2–6 players). In the 6-player
room "Round 2" and all three "Time's up" never played; in the 2-player room "Final round" and one "Time's up" didn't
(section 7). Cause: one request every 2 s, sequential (`tv.ts:14`, `tv.tsx:102`), and every cue more than 1 s late is
dropped (`useTvSound.ts:36,91,100`); phones stay quiet for room sounds while a TV is attached (`sound.ts:2184`).
Fix: small to medium (the TV can listen to the room's Realtime phase changes like the phones do, or poll on the phase's
due time; and play a late line late rather than drop it, or let the TV's lag widen the grace).

**F3. The reveal waits for the slowest or missing player.** Rooms, arcade-clock rounds. **Should fix.**
Proof: buzzer → reveal 8.6–9.0 s on phones and 10.1 s on the TV for Pull! with the host gone; 6.2–8.7 s for Wavefront
with 16 players (overloaded machine); everyone present and quick: 0.1–0.9 s (section 6). Cause: arcade-clock rounds wait
`ARCADE_LATE_RUN_MS` 5 s for a late run (`roomClose.ts:23–28`) even for a player who is away, then the non-host 2.5 s.
Fix: small (don't wait for runs from players counted away; pair with F1).

**F4. In room formats the TV shows a round that isn't happening.** TV, formats (off at launch). **Should fix before
formats go on.**
Proof: `tv-veto.webp` ("Labyrinth · Round 1 of 8", clock 0:52, "0 of 6 finished", all "Ready" during the veto),
`tv-wheel.webp` (Bomb Defusal's clock running during the Mystery wheel), `tv-underdog.webp`, `tv-draft.webp` (names
Eagle Eye before anyone picked; "Round 1 of 6" in a 3-round room). Cause: `tvMomentOf` falls through to `"live"`
(`tvShow.ts:70`), and the round count comes from `round_order`, which holds the format's whole pool until the format
phase settles it. Fix: small (a moment per format phase, or a neutral "Choosing the games" card).

**F5. The "finished" ping covers the goal line and the timer.** Phones, puzzles, rooms. **Should fix.**
Proof: `phone-ping-375.webp`, `phone-ping-390.webp`: "Bartholomew Kay and Christabel Ruiz finished" in five lines
over the goal ("U…bers to make the target") and the timer bar, "Bartholom|ew" broken. Cause: `FinishedPings.tsx:58–77`
(absolute over the header's name slot, `FitName` down to 11 px then wrapping) at `duel.$code.tsx:1867` (`lines={2}`
isn't held to two). Fix: small (count instead of names past one, or one line with "2 finished").

**F6. The TV shows no scores at the two moments everyone is reacting to.** TV. **Should fix.**
Proof: the reveal moment (9–10.5 s) shows "At the buzzer" rows with LIVE still on (`tv-reveal.webp`); "Scores are in"
after the last round shows Playing / Finished, not scores, and a player who left still reads "Playing"
(`tv-scores-in.webp`). Cause: the reveal moment draws statuses only (`TvScreen.tsx`); after the last round the
server holds the scores back on purpose for the winner reveal (`finalHeld`, `tv.server.ts:193`), but the TV still says
"Scores are in". Fix: small to medium (the reveal: show the round's scores as they land; the last round: a heading
that doesn't promise scores).

**F7. Ties: the TV and the phones disagree, and every level score gets its own place and medal.** Rooms, TV. **Should
fix.** Proof: six players all on 0: phones list Eve, Finn, Alexandria Moss with gold, silver and bronze medals, then
4, 5, 6 (`phone-tie-375.webp`); the TV lists Ali 1, Bo 2, Cat 3… (`tv-tie.webp`). Cause: the TV sorts level scores by
seat (`tv.server.ts:191`), the phones by the room's tie-break; medals are given by row. Fix: small (one shared order;
shared places for level round scores, at least for 0).

**F8. The slow phone falls 1–3 s behind on a game's first appearance.** Phones (4× slower CPU). **Should fix.**
Proof: Spacewalk's intro reached the slow phone 3.0 s late with a 2.85 s frame, its play screen 2.2 s late with a 2.3 s
frame (2-player room); Prepare to Duel 2.0 s late in the 6-player room (it then lasted 4.3 s, not 6). Cause: the game's
chunk and art are fetched and built when the round's intro mounts; the room preloads "the current and next round's
game" (CLAUDE.md, speed fixes 1 and 5) but the first round's is not ready before Prepare to Duel ends on a slow phone.
Fix: medium (start loading round 1 at Start, and each next round during the standings).

**F9. The podium's first frame is long.** Phones. **Should fix** at 16 players, nice at 6.
Proof: 0.73–0.83 s on normal phones at 6 players, 2.2–2.6 s at 16 (the 16-player number is from an overloaded machine).
Cause: the podium mounts cards, medals, the Captain and the list at once. Fix: medium.

**F10. A player who has gone still takes a podium place.** Rooms. **Should fix.** Proof: the host closed their app at
standings 2 and finished 3rd with 27 (`phone-host-gone-podium.webp`). Cause: standings rank every seated player
(`ranking.ts`); "left" is set only by Leave, not by going away. Fix: small (mark players away at the end, or rank them
after those present; a decision for Joe).

**F11. The TV's final shows three players only, and two players sit off-centre.** TV. **Should fix** for 6–16 players.
Proof: `tv-winner-number-twice.webp` (6 players: 4th–6th never shown), `tv-final-2p.webp` (left third empty). Cause: `TvScreen.tsx` podium
moment. Fix: small to medium (a final table after the scene; centre the two-player layout).

**F12. A TV can only be added in the lobby.** TV. **Should fix.** Proof: the room menu with "Show on a TV" exists only
while the room is waiting (`duel.$code.tsx:1353–1357`); the TV entry screen tells people to use "the lobby's menu".
Fix: small (the same menu item in the in-game "⋯" menu).

**F13. The winner's card repeats itself and shows practice prompts.** TV and podium. **Nice.** Proof:
`tv-winner-number-twice.webp`: "#0006" in the card art's corner and in the pill; the name on the card and again in the
gold label; "No mastery yet" and "Earn stars in Practice" on a shared screen. Cause: `PlayerCard.tsx:184,198`;
`PlayerCards.tsx:288,306`. Fix: small.

**F14. The round replay is named three times and drawn narrow.** TV. **Nice.** Proof: `tv-round-replay.webp` ("Replay ·
Eve", "REPLAY, EVE", "REPLAY Eve's run"; Pinball 170 px wide in a 520 px panel at 720). Cause: `TvScreen.tsx:505–507`,
`RoundHighlight.tsx:283`, `ReplayBroadcast.tsx`; `TV_REPLAY_PX` 580 tall (`tvLayout.ts:89`). Fix: small.

**F15. Older TV browsers get an unstyled page.** TV. **Should fix** if TV sticks and older smart TVs are a target.
Proof and cause: section 8 (cascade layers, `color-mix()`, `toSorted`). Fix: large.

**F16. Draft and Underdog screens use the top half; Underdog's header is cut.** Phones, formats. **Nice** (formats off
at launch). Proof: `phone-draft-390.webp`, `phone-draft-match-390.webp`, `phone-underdog-375.webp` ("…is choosing Fina").
Cause: `DraftScreens.tsx:98`, `ExtraScreens.tsx:34–41,141–144`. Fix: small.

**F17. Two menu buttons on the phone's intro header.** Phones. **Nice.** Proof: `phone-intro-two-menus-375.webp` ("⋯" and
"⋮" side by side on Bomb Defusal's intro). Cause: the room's "⋯" menu and the game frame's menu both drawn on the
intro. Fix: small.

**F18. Cut lines on room screens.** Phones. **Nice.** Proof: the arcade reveal's breakdown line runs off the right
edge at 390 ("…boss speed 0 + sauc", `phone-reveal-breakdown-390.webp`); Flash's "Wait for gold…" at 375. Fix: small.

**F19. Every between-rounds hand-over runs about 0.2 s long.** Rooms. **Nice.** Proof: results 8.07–8.27 s for 8 s,
standings 10.12–10.26 s for 10 s (section 4). Cause: the 250 ms between-rounds tick (`roomTick.ts:11`) then a round
trip. Fix: small (schedule the advance on the due time).

**F20. TV title and intro repeat themselves; the TV never plays the demo or the race.** TV. **Nice.** Proof:
`tv-title.webp` ("Round 1" four times), `tv-intro.webp` (how-to lines repeated, the still in an empty box), the live
moment's rows show "Playing" with no running score in arcade rounds. Fix: small to medium.

**F21. The TV's code-entry screen is plain.** TV. **Nice.** Proof: `tv-entry-720.webp`. Fix: small.

**F22. Phones and the TV can both play the bed for a few seconds.** Sound. **Nice.** Proof: the slow phone started
Prepare to Duel's bed 0.6 s after Start with the TV's sound on; after the TV came back from 15 s offline the phones only
learn it on their next heartbeat. Cause: phones learn the TV from the heartbeat reply (every 4 s; `tvShow.ts:15–17`).
Fix: small (send "TV attached" with the room row, or check at Start).

**F23. Two tabs on one phone both play the same seat.** Rooms. **Nice.** Proof: the host's second tab opened straight
into the live round (`phone-second-tab.webp`). The server keeps one answer a round, so no score is doubled. Fix: small
(a "playing in another tab" notice).

**F24. Word checks wait for the server with nothing on screen.** Word games. **Nice** (fast here). Proof: section 9e
(0.10 s median normal, 0.31 s slow, locally). Cause: three database calls in a row and no optimistic chip
(`checkWordFn`, `WordsmithPuzzle.tsx:148–169`). Fix: small to medium.

**F25. The 2-player final lists one game of three.** Phones. **Nice; check.** Proof: `phone-final-2p-390.webp`: "Wavefront
48 – 0" alone in a half-empty panel; rounds 2 and 3 ended 0 – 0 and are not listed. Whether level games are left out on
purpose was not established.

## 13. Ranked top 20

1. F1 Nobody takes over when the host's phone goes (blocker).
2. F2 The TV is a beat behind and drops "Time's up" and round-title voice lines.
3. F3 The reveal waits up to 5 s (+2.5 s) for a missing or slow player's run.
4. F6 The TV shows no scores at the reveal or at "Scores are in".
5. F5 The "finished" ping covers the goal line and timer at 375 and 390.
6. F7 Ties: TV and phones disagree; medals and places for level scores.
7. F8 The slow phone falls 1–3 s behind on a game's first appearance.
8. F10 A player who has gone still takes a podium place.
9. F12 A TV can only be added in the lobby.
10. F11 The TV's final shows only three players; two players off-centre.
11. F4 The TV shows a fake live round during veto, draft, wheel and Underdog's pick (before formats go on).
12. F9 The podium's first frame takes 0.7–2.6 s.
13. F15 Older TV browsers (below about Chromium 111) get a broken page.
14. F13 The winner's card shows the player number and name twice, and practice prompts, on the TV.
15. F14 The round replay is named three times and drawn a third of its panel's width.
16. F16 Draft and Underdog screens use only the top half; Underdog's header is cut.
17. F17 Two menu buttons on the phone's intro header.
18. F18 Cut lines on the arcade reveal's breakdown and Flash's intro line.
19. F22 Phones and the TV both play the bed at the start and when the TV returns.
20. F20 The TV's title and intro repeat themselves; no demo or race on the TV.

## 14. Not measured

- Anything on a real phone or a real TV (Joe's testing): touch latency, real Wi-Fi, a TV's own browser, a phone's
  speaker, battery.
- The live site's own latencies: every phone-side number here is a local best case (no Cloudflare, no London, no
  Supabase Realtime). The live round trip per word check and per phase change was not measured.
- Whether the 66 recorded intro demos have been saved to the live database (that's a query on London).
- An app switch: Chromium's page-freeze call didn't stop the page in headless Chromium, so the host-frozen and
  app-switch cases didn't happen as intended (the host-gone case was measured by closing the tab instead).
- A real loss of signal: Playwright's offline switch may leave the open WebSocket alive; the 10 s and 30 s cases showed
  answers stored and the phone back on time, which may be kinder than real life.
- Apex's ghost cars (no Apex round was dealt), so ghost overlaps were not checked.
- How long phones and the TV played music together after the TV returned (the probe records starts, not stops).
- The round-results sting on the TV (its length matches other sounds, so the probe couldn't name it).
- The TV at 3840×2160 with 16 players (the TV's tab was killed for memory after round 1 of the 16-player room; 4K was measured in a 2-player room and from the 16-player room's lobby and first standings).
- Commentator lines: there are no recordings and no captions on main, so there was nothing to check.
- The Mystery wheel and Underdog screens at 390 (the 390 phone in that room had dropped out); 375 only.
- Frame times on the slow phone are a 4× CPU slowdown of this machine, not any real phone.
- Why the word driver's later words timed out after 8 and 6 words.
