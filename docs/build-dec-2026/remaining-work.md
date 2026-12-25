# What stands between the batch and the planned product

25 December 2026. Read from the code of `claude/gameplay-batch-dec22` at `010f081b4` ([PR 813](https://github.com/Joefed98/brain-blitz-duel/pull/813)), its migrations, the open draft PRs and the live branches as they stood that day. Nothing was run, played or tested for this report, and no app code changed.

**How to read it.** Five states are used: **reachable** (a player gets to it once the batch is deployed), **built, off** (finished code behind a switch, for nobody or for testers only), **half built**, **designed only** (pictures or a written plan), **not started**. "On a branch" means the code exists but is not in the batch. **Unproved** marks anything the code could not show me.

**Two limits on the whole report**

- Your newest master plan is not in the repo. `docs/duelz-master-plan.md` is dated 10 October and does not mention most of the items you listed. I checked your list, not the plan itself. **Unproved:** anything the newest plan asks for that your message left out.
- I can't see the live site, the live database, Cloudflare or Supabase. **Unproved:** which commit is live, which migrations are applied, and every dashboard setting.

---

## The two-minute page

### What is finished

- **108 games** (60 puzzles, 48 arcade) can be dealt in Practice, the Daily, challenges, rooms and Ranked. The new signed looks are in the batch for all but Top Bins, Apex, Downhill and Slipstream ([PR 876](https://github.com/Joefed98/brain-blitz-duel/pull/876)).
- **Rooms** of up to 16, the new lobby, room moments, results and podium, replays of the round winner, following another player once you finish, live scores and ghosts, and a TV view.
- **Practice** with levels, stars and bests; offline Practice; the Daily; friends and friend challenges; leaderboards; King of the Hill.
- **Accounts** by email, reporting and moderation, and our own analytics.
- **Built and waiting behind a switch:** Ranked best of 3, the Arena, Score Attack, the Category Cup, the Championship, room knockout and draft, the shop, the pass, Joulz Plus and phone notifications.

### The ten biggest things missing, in the order I'd build them

| # | What | Why here | Depends on |
|---|---|---|---|
| 1 | **Ship the batch.** 40 draft PRs still point at it, 29 of them with code. Eight of its migrations are not on `main` | Everything below sits on it. Nothing in the batch reaches a player until it lands | Your full suite and your deploy |
| 2 | **Ready for strangers.** Crash reports, a feedback link, the five readiness figures, a way to dispute a score, and saying a game's goal before the clock starts | Small jobs. Without them you can't tell whether a test with strangers worked | Row 1; a Sentry key and a form link from you |
| 3 | **Ranked, ready to open.** Merge the audit's fixes, choose the 12 to 16 games, build the agreed decider, and have recorded opponents | Built already, but it deals all 108 games, High Rise included, and a lone player would find nobody | Row 1; the roster from you |
| 4 | **Live matches, friendly first.** Put the server up, then add the deal and the screens for Rally and Puck Rush | The engine for six games exists. No player can reach any of it | Row 1; your Cloudflare steps; a PR for the branch that has none |
| 5 | **One Rooms entry and the first TV show build.** Classic, Party and Mixed; the TV shows the code and the phone claims it; build 1 of the show | Signed off, and build 1 needs nothing from the live server | Row 1 |
| 6 | **Career page, match report and event feed** | Not started. The scores they need are already stored | Row 1; a design for each |
| 7 | **Per-game ratings and a ranked draft** | The room draft exists but Ranked doesn't use it. There is no per-game rating | Row 3; ban rules from you |
| 8 | **The Weekend Cup, then the two cups that are off** | The cups are built. The Weekend Cup is a plan only | Row 3, and [PR 939](https://github.com/Joefed98/brain-blitz-duel/pull/939) |
| 9 | **Practice with no clock** | Planned, accepted and proved for 47 puzzles. No code yet | Row 1: you said not before the batch ships |
| 10 | **Party games, starting with Off Balance** | The biggest single piece: characters, phone controllers, a TV game and a new kind of match | Rows 4 and 5; your pick of the characters |

**Not in the ten, but can't be forgotten**

- **The Founding Player cut-off is 26 January 2027, 00:00.** It is fixed in the app and in the database. It runs out in 32 days whether or not strangers have been let in.
- **Opening the shop** is switches plus Season 1's dates. **Taking money** is not started: there is no payment code.
- **Sound:** 897 of 2,646 slots have no file. [PR 892](https://github.com/Joefed98/brain-blitz-duel/pull/892) brings that to 659, of which 318 are moments inside games.
- **The live server work you listed as "on draft PRs 885, 887, 888" is only half there.** Cue Ball, Curl Champ, Hundred Metres and the show channel are on `claude/wonderful-noether-14h8w2`, which has **no pull request**.

---

## 0. The batch itself

| Fact | Evidence |
|---|---|
| The batch is a draft into `main` and is not merged | [PR 813](https://github.com/Joefed98/brain-blitz-duel/pull/813); `main` is at `73e2e2bc` |
| 40 open drafts point at the batch | GitHub, 25 December |
| 11 of them are pictures, plans or reports, not code | [PR 935](https://github.com/Joefed98/brain-blitz-duel/pull/935), [PR 933](https://github.com/Joefed98/brain-blitz-duel/pull/933), [PR 926](https://github.com/Joefed98/brain-blitz-duel/pull/926), [PR 916](https://github.com/Joefed98/brain-blitz-duel/pull/916), [PR 907](https://github.com/Joefed98/brain-blitz-duel/pull/907), [PR 904](https://github.com/Joefed98/brain-blitz-duel/pull/904), [PR 902](https://github.com/Joefed98/brain-blitz-duel/pull/902), [PR 901](https://github.com/Joefed98/brain-blitz-duel/pull/901), [PR 896](https://github.com/Joefed98/brain-blitz-duel/pull/896), [PR 889](https://github.com/Joefed98/brain-blitz-duel/pull/889), [PR 857](https://github.com/Joefed98/brain-blitz-duel/pull/857) |
| Eight migrations are in the batch and not on `main` | `supabase/migrations/20261224100000` to `20261224150000`: ratings settling, async room repair, play again, tournament paid, owed rewards, pass claims, Placings by default, Flash retired |
| Three more are on branches | `20261224170000_party_last_round.sql` (live branch), `20261225100000_practice_play_once.sql` ([PR 953](https://github.com/Joefed98/brain-blitz-duel/pull/953)), `20261225100000_badge_rule_words.sql` ([PR 936](https://github.com/Joefed98/brain-blitz-duel/pull/936)) |

**Watch for these when merging**

- [PR 953](https://github.com/Joefed98/brain-blitz-duel/pull/953) and [PR 936](https://github.com/Joefed98/brain-blitz-duel/pull/936) have migrations with **the same number** (`20261225100000`). I'd renumber one before either is applied.
- [PR 936](https://github.com/Joefed98/brain-blitz-duel/pull/936) (words) waits for [PR 940](https://github.com/Joefed98/brain-blitz-duel/pull/940) (intro demos).
- [PR 927](https://github.com/Joefed98/brain-blitz-duel/pull/927) (cosmetics) meets [PR 915](https://github.com/Joefed98/brain-blitz-duel/pull/915) in the same five 3D files. [PR 876](https://github.com/Joefed98/brain-blitz-duel/pull/876) replaces two views it wired.
- `claude/unused-code-removal-dec24` is out of date and must not be merged. [PR 942](https://github.com/Joefed98/brain-blitz-duel/pull/942) replaces it.

**Fixes a player would notice that are still outside the batch**

| PR | What a player meets without it |
|---|---|
| [PR 930](https://github.com/Joefed98/brain-blitz-duel/pull/930) | A 2–0 Ranked match goes on to a third game and then moves nobody's rating. Leaving a match against a recorded run locks you out of Ranked |
| [PR 939](https://github.com/Joefed98/brain-blitz-duel/pull/939) | Word Thief has no letters in the Daily, challenges and Score Attack. The winner of a tournament duel can be told they lost |
| [PR 924](https://github.com/Joefed98/brain-blitz-duel/pull/924) | The play of the game sticks on its first frame when it is a puzzle. The phone jumps back a screen after Continue |
| [PR 932](https://github.com/Joefed98/brain-blitz-duel/pull/932) | A game tapped just after a release can hang on "Making a puzzle". Hover's Continue can't be tapped |
| [PR 953](https://github.com/Joefed98/brain-blitz-duel/pull/953) | A practice run sent twice counts twice. A failed notification uses up the day's limit |
| [PR 912](https://github.com/Joefed98/brain-blitz-duel/pull/912) | Apex is off the right edge of the screen on phones. Flightpath's replay is a black picture |
| [PR 927](https://github.com/Joefed98/brain-blitz-duel/pull/927) | Several bought looks don't show |

These are the PRs' own findings. **Unproved by me:** I read the reports, I did not reproduce the faults.

---

## 1. Live competition

**State: half built, on branches, all off. No player can reach it.**

| Piece | State | Where |
|---|---|---|
| Shared framework, the live server, storing a match | On a branch, off | [PR 885](https://github.com/Joefed98/brain-blitz-duel/pull/885): `src/lib/live/field/`, `workers/live/` |
| Rally | On a branch, off | [PR 885](https://github.com/Joefed98/brain-blitz-duel/pull/885): `src/lib/live/games/rally/` |
| Puck Rush | On a branch, off | [PR 887](https://github.com/Joefed98/brain-blitz-duel/pull/887): `docs/live/puck-rush.md` |
| Blockzone versus, 90 seconds | On a branch, off | [PR 888](https://github.com/Joefed98/brain-blitz-duel/pull/888): `docs/live/games/blockzone.md` |
| Cue Ball, Curl Champ | On a branch, off, **no PR** | `claude/wonderful-noether-14h8w2`: `src/lib/live/games/cueball`, `curlchamp` |
| Hundred Metres, 3 to 16 on one track | On a branch, off, **no PR** | The same: `src/lib/live/games/sprint`, `src/lib/live/crowd/` |

No branch holds all six. The PR-less one contains [PR 885](https://github.com/Joefed98/brain-blitz-duel/pull/885) but not Puck Rush or Blockzone.

**Switches:** `LIVE_FIELD_ENABLED`, `LIVE_PUCK_RUSH_ENABLED`, `LIVE_CROWD_ENABLED`, `SHOW_CHANNEL_ENABLED` and `PARTY_ROOMS_ON` in the app; `LIVE_FIELD`, `LIVE_CROWD` and `LIVE_SHOW` on the server. All are off. Turning them on would not be enough, because nothing deals a live round.

**What is missing before anyone can play** (`docs/live/server-plan.md`, section 6, on those branches)

1. The deal: a room, practice or Ranked format that gives out a live match.
2. The screens: waiting, the match, "player away", the reveal and a replay that can play a live match.
3. No friend challenge from a live round, since nobody can play one alone.
4. Who meets whom in a room of more than two, and tickets for the others to watch.
5. Tries on two real phones, then on Cloudflare.

### The rules for live matches

| Rule | State |
|---|---|
| Phone silent for 10 seconds: forfeit | Built in the framework |
| Opponent never arrives in 15 seconds: void in a friendly, a win in Ranked | Built |
| Both gone: the match ends as it stood. Server restarts: play resumes | Built |
| No draw in Ranked or a knockout: next point wins | Built (`mustWin`). Curl Champ gives one extra stone each; Cue Ball is three minutes at most |
| Hundred Metres: scores follow the finishing order | Built 25 December, on the PR-less branch |
| Best of three made of live games | **Not started.** Ranked's best of 3 only deals recorded rounds |
| What a tampered phone or bot can gain | Written, nothing built (section 10 of the plan). It recommends friendly rooms first |

**Today's Ranked, not live** (`src/lib/rated/rated.server.ts`, `src/config/ratedConfig.ts`): leaving during set-up calls the match off; the first is free, then you wait 2, 10 and 30 minutes. Leaving mid-match loses after 20 seconds' grace. One game each and a drawn third is a drawn match.

**A gap between the agreed rules and the code:** `docs/gameplay/platform-rules.md` says a level match plays one decider from the Joulz games. Ranked has no such decider.

### The server going live: your steps

None is done, going by the plan. **Unproved:** your Cloudflare account itself. The exact clicks are in section 11 of the plan.

1. Check the plan says Workers Paid.
2. Set a $50 budget alert.
3. Check `joulz.uk` is a **Custom Domain**, not a Route.
4. Make the ticket secret.
5. Deploy `workers/live` from your laptop.
6. Add the secret as `LIVE_HMAC_KEY` to both Workers.
7. Add the route `joulz.uk/live/*`.
8. Look at `/live/health` and `/live/field/supported`.
9. Apply the new migration before the next app deploy.
10. Switching on is a separate yes, app first, server second.

### A 16-player load test

**Half done.** Two measurements exist and neither is on a real server:

- `scripts/room-load-test.ts`: whole rooms of 16 and 32 against an in-memory database. No failures, but it leaves out network and database delay (`docs/room-16-oct-2026.md`).
- `live-crowd-worker-check`: 16 scripted runners and a TV in Cloudflare's own software on one machine. About 14% of one processor core.

The October master plan also asks for hundreds of rooms at once (step 16). It is still unticked, and I found no result for it.

**Why it matters:** in ordinary rooms every phone reports in every 4 seconds and every other phone is told. The fix list (`docs/build-dec-2026/fix-lists/status.md`, L7 and L14) still has this open and says it waits for the live server.

---

## 2. Watching

| Item | State | Evidence and what is left |
|---|---|---|
| Following a player in your own room once you finish | **Reachable** | `FollowView`, `useFollowStream`, about 1.5 seconds behind. Never in the last round |
| Live scores of everyone in the room | **Reachable** | `useRaceFeed`, `LiveStandings`. Rated rooms hide the last fifth |
| Ghosts of other players | **Reachable** in eight arcade games | Roofbound, Grappler, Moon Climb, Orbit, Spacewalk, Hover, The Storm (`src/lib/live/courseGhosts.ts`) and Apex |
| Ghosts on Downhill and Vertigo | **Not started** | Both are in the seven agreed races; neither is in `courseGhosts.ts` |
| Rivals' progress in puzzles | **Not started** | `docs/build-dec-2026/puzzle-gap-list.md`: "no puzzle has it and no mockup draws it" |
| Watching a match you are not in (a friend's, Ranked, a tournament's) | **Not started** | No screen or server call. The design put it after the beta (`docs/stage9-rooms-tournaments/README.md`) |
| Watching a live match | **Half built, off** | The show channel, on the PR-less branch, can send a room's match to its TV. Nobody else can get a ticket |
| Tug-of-war on the TV | **Not started** | The words appear nowhere in the code, the TV notes or the party games notes. The nearest is the head-to-head screen in [PR 896](https://github.com/Joefed98/brain-blitz-duel/pull/896), build 3. **Unproved:** whether that is what you mean |

---

## 3. Rooms and TV

| Item | State | Evidence and what is left |
|---|---|---|
| One Rooms entry | **Reachable**, without the choice | `src/routes/rooms.tsx` offers Join and Create |
| Classic, Party, Mixed | **Not started** on screen | Only a stored setting exists (`party:room`), on the PR-less branch, with no button |
| Connecting a TV | **Reachable**, the old way round | The phone shows a code and someone types it on the TV (`TvSheet`, `room_tv_codes`). The QR on the TV joins the *room*, it does not pair the TV |
| The TV showing its own code and QR for the phone to claim | **Designed only** | [PR 896](https://github.com/Joefed98/brain-blitz-duel/pull/896), build notes 3.1 |
| The TV view | **Reachable** | `src/routes/tv.tsx`, `src/components/tv/`. Fixes in [PR 912](https://github.com/Joefed98/brain-blitz-duel/pull/912) |
| The TV game show | **Designed only** | [PR 896](https://github.com/Joefed98/brain-blitz-duel/pull/896). You settled what build 1 needs on 24 December |
| Party games | **Designed only** | [PR 902](https://github.com/Joefed98/brain-blitz-duel/pull/902): Off Balance, Ring Out, Roll Over, Not Me, Join the Storm, Power Grab, Live Wire, Last Floor. Looks passed; characters wait for your pick; names not searched; nothing playtested |

**The TV show in four builds**

1. **The set.** Needs nothing from the live server, and three small app changes: phones know a TV is on, only the host skips, phones don't show the order first.
2. **The show channel.** Its code is on the PR-less branch, off.
3. **Pictures:** head-to-head tables and the best moment. Needs live matches.
4. **Party Night:** the vote and teams. Needs the party games.

**Check before build 1:** the TV notes suspect live scores blink in rooms of 11 or more, because a phone reports every 4 seconds and the TV drops anyone silent for 2.5. **Unproved:** read in code by that session, not seen.

---

## 4. The competitive shell

| Item | State | Evidence and what is left |
|---|---|---|
| Event feed | **Not started** | Named in the agreed rules; no code |
| Career page | **Not started** | You shows ratings, badges and the last five rooms *from this phone's own storage*. There is no history from the server |
| Match report | **Not started** | Results screens exist; no page to open afterwards |
| Draft with bans and picks | **Built, off, rooms only** | Two-player draft, `src/lib/duel/roomFormats/`, `ROOM_FORMATS_ON = false`. Ranked never uses it. The agreed rules say bans "still need detailed rules" |
| Knockout, veto, underdog's pick, Mystery round | **Built, off** | The same switch. The TV shows the wrong thing in these formats (fix list, F4) |
| Per-game ratings | **Not started** | `rated_ratings` only accepts Puzzles, Arcade and the 11 categories |
| Replays in the match | **Reachable** | The round winner's highlight and full run, and the play of the game. Also in Daily and challenge results |
| Replays saved, shared or opened later | **Not started** | They open only from a results screen |
| Weekend Cup | **Designed only** | `docs/stage9-rooms-tournaments/README.md`: Friday 6 pm to Sunday 10 pm, one category, six rounds, free |
| Arena and Score Attack | **Built, testers only** | `TOURNAMENTS_FOR_EVERYONE = false` |
| Category Cup and Championship | **Built, off** | `TOURNAMENT_KINDS_ON` in `src/config/tournamentConfig.ts`. [PR 939](https://github.com/Joefed98/brain-blitz-duel/pull/939) played both with scripted players. The Championship's frame is still placeholder art |
| Ranked best of 3 | **Built, testers only** | `RATED_PLAY_FOR_EVERYONE = false` |
| Ranked best of 5 and 7, four and eight players, single categories | **Built, off** | `RATED_FORMATS_ON`, `RATED_CHOICES_ON` |

### Which games are in Ranked

**All 108.** There is no roster in the code. Mixed deals 102 (everything but the six Number games), Puzzles 60, Arcade 48 ([PR 930](https://github.com/Joefed98/brain-blitz-duel/pull/930)).

This does not match the gameplay record of 22 December (`docs/gameplay/`):

- It aims for "roughly 12–16 Ranked games", with the roster still open.
- High Rise's Ranked place is **"Deferred by Joe"**, yet Ranked deals it.
- Games marked **Reserve** are meant to stay out of the first selection, yet Ranked deals them.

The game pages mark a **Priority** group you could test first. The record calls these a shortlist, not a decision: Blockzone, Curl Champ, Cue Ball, Puck Rush, Rally, Hover, Apex and Tilt. The Storm and Circuit Duel are Priority as tie-breakers.

**The empty queue:** every game has new stamps, so no old recorded run fits. On opening day a player alone has no recorded opponent ([PR 930](https://github.com/Joefed98/brain-blitz-duel/pull/930), finding 6). Runs only come from play, so testers have to play first.

---

## 5. Identity

| Item | State | Evidence and what is left |
|---|---|---|
| Captain Joulz in games | **Reachable** in Roofbound, Crazy Golf, Night Shift, Moon Climb, Grappler and Rainbow Bridge | `captain2d.renderer.ts`, `captain3d.ts`. The final Captain in Downhill and Slipstream comes with [PR 876](https://github.com/Joefed98/brain-blitz-duel/pull/876) |
| Captain Joulz in results and room moments | **Reachable** | `HeroLane.tsx`, `src/components/moments/stage/` |
| His voice | **Not started** | 112 lines written, none recorded ([PR 896](https://github.com/Joefed98/brain-blitz-duel/pull/896)) |
| Other characters to own and play as | **Designed only** | Avatars and one Neon Captain finish exist; none is a playable character. [PR 902](https://github.com/Joefed98/brain-blitz-duel/pull/902) draws three directions |
| Teams | **Designed only** | Mentioned for Party Night. No code |
| Rivalries | **Half built** | Home's rival line and head-to-head records with friends and Ranked opponents exist (`src/lib/home/rival.ts`). No rivalry page or story |
| Choosing the app icon | **Not started** | [PR 954](https://github.com/Joefed98/brain-blitz-duel/pull/954) changes the one icon for everyone. I found no code for a choice |

---

## 6. Practice

| Item | State | Evidence and what is left |
|---|---|---|
| Practice with no clock | **Designed only** | [PR 933](https://github.com/Joefed98/brain-blitz-duel/pull/933). You accepted all 16 recommendations on 25 December. 47 puzzles, a 24-hour limit, a sealed mark, and a fix in five games that drop moves after 2 h 46 min |
| Offline play | **Reachable** | Up to 10 deals a game kept on the phone. 96 of the 108 games play offline ([PR 932](https://github.com/Joefed98/brain-blitz-duel/pull/932)); the other 12 ask the server during play |
| Offline scores in arcade games | **Reachable** | A provisional score shows at once |
| Offline scores, bests and stars in puzzles | **On a branch, off** | [PR 932](https://github.com/Joefed98/brain-blitz-duel/pull/932): 73 of 96 games, `OFFLINE_SCORES`. Off after merging too, until you say so |
| The other 23 offline games, all puzzles | **Stays "Score pending"** | Marking them needs the sealed answer, which stays on the server |

---

## 7. Games on paper, retired or promised back

**Promised back and returned:** all eight are in the batch: Ringer, Flightpath, Swish, Home Run, Top Bins, Turntable, Ball Tracker and Swerve.

**New games signed in December:** all 13 are in the batch: True Colours, Landing Lights, Gold Rush, Codebreaker, Blueprint, Untangle, Round Trip, Touchdown, The Reactor, Puck Rush, Vertigo, The Divide and Outpost.

**Games with an agreed second stage that is not built** (each game's page in `docs/gameplay/games/`)

| Game | Built | Still to come |
|---|---|---|
| Iron Wall | River Valley | Desert Pass, Frozen Frontier, Industrial Siege |
| Outpost | The Crossing | Spiral Canyon, Twin Peaks, The Labyrinth |
| Gemstone | Single specials | The five special-pair effects |
| Coral Pop | Coral roots | Swinging double roots; Joker, Mine and Torpedo as earned specials |
| Rainbow Bridge | Flexible ink | Rotating paddles, one-way gates, moving platforms |

**On paper**

| Game | State |
|---|---|
| The eight party games | Mockups, [PR 902](https://github.com/Joefed98/brain-blitz-duel/pull/902) |
| Pulse Runner | A rough prototype outside the app, [PR 691](https://github.com/Joefed98/brain-blitz-duel/pull/691) |
| Trap and Run, Arc | Named in `platform-rules.md` as ideas; I found nothing else |
| The one-against-one strategy game | Described in `docs/duelz-game-bank.md`; no code |
| The Vault, The Haul | Dropped ([PR 752](https://github.com/Joefed98/brain-blitz-duel/pull/752)) |

**Retired, 23** (`RETIRED_TYPES` in `src/lib/duel/catalogue.ts`; code and stored rounds kept): Operator, Flash, Mixed Signals, Eagle Eye, Bang On, Tally, Blackout, Gradient, Full House, Thirteen, Golf Solitaire, Muggins, Steady, Slice, Dual, Rooftop Run, Junction, Scrumper, Hot Floor, Cryptogrid, Letterfall, Dig and Brimful.

I found no promise in the repo to bring any of these 23 back. **Unproved:** whether your newest plan makes one.

---

## 8. Before strangers can test

| Item | State | What is left |
|---|---|---|
| Email accounts | **Reachable** | Nothing in code |
| Google and Apple sign-in | **Off** | `src/config/accountConfig.ts`. Needs set-up in Supabase and, for Apple, a developer account |
| Reporting and blocking | **Reachable** | Report a name or message; three reports mute; you warn, rename or ban |
| Your moderation desk | **Database only** | You run commands in Supabase. There is no screen |
| Bot protection | **Built, on in the app** | Turnstile's key is set. **Unproved:** that the server secret and Supabase's own switch are set |
| Crash reports | **Off** | `SENTRY_DSN` is empty. The daily watch over jobs and reports also uses Sentry, so today it only writes logs |
| Feedback link | **Off** | `TALLY_URL` is empty, so every "Send feedback" link is hidden |
| Notifications | **Built, testers only** | `PUSH_FOR_EVERYONE = false`, players 1 and 2. Merge [PR 953](https://github.com/Joefed98/brain-blitz-duel/pull/953) first |
| Notification inbox | **Not started** | `HOME_BELL` is false and nothing reads it |
| First visit | **Reachable, with a fault** | A new player goes from Home into a timed game without being told the goal ([PR 928](https://github.com/Joefed98/brain-blitz-duel/pull/928), decision 1). Two earlier guides, `FIRST_OPEN_ONBOARDING` and `FIRST_GAME_ON_OPEN`, are built and off |
| Terms | **Needs you** | [PR 936](https://github.com/Joefed98/brain-blitz-duel/pull/936) left the age line and the list of what is recorded for you and your adviser |

### The readiness measures

There is no report or screen for any of them. Four can be worked out from events already recorded.

| Measure | Recorded? | What is left |
|---|---|---|
| First match finished | Yes: `game_finished`, `room_finished` | A saved query |
| Rematch | Ranked: `rematch_requested`, `rematch_accepted`. Rooms: only through `room_started`'s game number | A saved query |
| Daily return | Yes: `daily_finished` by day | A saved query |
| Invites | Taps and opens: `share_tapped`, `invite_opened`, `room_joined` | A query. Which player's invite brought whom isn't in the documented events |
| Disputed scores | **No** | No event and no button. `moderation.rated_flags` holds only what the server finds by itself |

### The Founding Player cut-off

**26 January 2027, 00:00 UK**, in `src/config/accountConfig.ts` and in the database (`is_founding` rule in `20261110120000_accounts_profiles.sql`). The two match. Moving it needs both changed.

### Are the shop and pass safe to switch on?

**The shop, for coins: nearly.** `SHOP_TAB_ENABLED` is one switch, and there is no way to pay, so players only spend coins the game gives them. Do these first:

- Merge [PR 927](https://github.com/Joefed98/brain-blitz-duel/pull/927), so bought items show.
- Merge the art, [PR 915](https://github.com/Joefed98/brain-blitz-duel/pull/915) and [PR 955](https://github.com/Joefed98/brain-blitz-duel/pull/955).
- Decide what stops coins being farmed in tournaments (fix list, L16).

**The pass: nearly.** `PASS_FOR_EVERYONE`, plus Season 1's dates set in the database. **Unproved:** whether the dates are set. Its paid track says "Premium unlock coming soon". It tells players tickets are "for tournaments, coming soon", which stops being true when tournaments open.

**Real money: not started.** I found no payment code. Coin packs, premium and Plus are test purchases for testers. Even with the switches on, nobody can be charged.

---

## 9. Sound

`src/lib/fx/manifest.ts` has **2,646 slots; 897 have no file**. [PR 892](https://github.com/Joefed98/brain-blitz-duel/pull/892) adds your picked finish and box sounds and leaves **659 of 2,858**. Both were counted by loading the manifest, on the batch and on that branch.

| Area | No file, batch | No file after [PR 892](https://github.com/Joefed98/brain-blitz-duel/pull/892) |
|---|---|---|
| Moments inside the 48 arcade games | 173 | 173 |
| Moments inside the 60 puzzles | 145 | 145 |
| Win and loss finishes, two for each of 108 games | 216 | 0 |
| Each game's own box slot | 108 | 108, but shared box sounds now play there |
| Older single "finish" slots | 95 | 95, beside the new win and loss ones |
| Music | 85 | 85, but a shared track plays |
| Retired games | 35 | 35 |
| Room moments | 20 | 0 |
| Player card | 6 | 6 |
| Overcharge tiers | 5 | 5 |
| Ranked | 5 | 3 |
| Commentator lines | 3 | 3 |
| Tension loop | 1 | 1 |

**So the real list is 318 moments inside games:**

| Puzzles | | Arcade | |
|---|---|---|---|
| Logic | 40 | Action | 85 |
| Pattern | 30 | Strategy | 34 |
| Attention | 29 | Sports | 30 |
| Speed | 25 | Retro | 19 |
| Word | 14 | Cards & Board | 5 |
| Number | 7 | | |

Action includes four of the five Joulz games. Circuit Duel counts under Strategy, as it does in the code.

- **Most in one game:** Outpost 14, The Storm 12, The Divide 12, Swerve 10, The Reactor 10.
- **Music:** Swerve, Touchdown, Downhill, Slipstream and Gold Rush borrow another game's track (fix list).
- **Unproved:** that every empty slot is asked for during play. I counted slots, not calls. **Also unproved:** that the 95 older finish slots are no longer needed.

---

## 10. Things the plans don't mention

### Switches that are off

| Switch | File in `src/config/` | What it hides |
|---|---|---|
| `RATED_PLAY_FOR_EVERYONE` | `ratedConfig.ts` | Ranked |
| `RATED_FORMATS_ON`, `RATED_CHOICES_ON` | `matchmakingConfig.ts` | Four formats and eleven categories |
| `TOURNAMENTS_FOR_EVERYONE`, `TOURNAMENT_KINDS_ON` | `tournamentConfig.ts` | All tournaments; two cups for testers too |
| `ROOM_FORMATS_ON` | `roomFormatsConfig.ts` | Knockout, veto, draft, Mystery, underdog's pick |
| `SHOP_TAB_ENABLED`, `PASS_FOR_EVERYONE`, `PLUS_FOR_EVERYONE` | `shopConfig.ts`, `passConfig.ts`, `plusConfig.ts` | Shop, pass, Plus and the Daily archive |
| `PUSH_FOR_EVERYONE` | `pushConfig.ts` | Notifications |
| `GOOGLE_SIGN_IN_ENABLED`, `APPLE_SIGN_IN_ENABLED` | `accountConfig.ts` | Two ways to sign in |
| `FIRST_OPEN_ONBOARDING`, `FIRST_GAME_ON_OPEN` | `betaConfig.ts` | Both first-visit guides |
| `SENTRY_DSN`, `TALLY_URL`, `DISCORD_URL` | `betaConfig.ts` | Crash reports, feedback, Discord |
| `HOME_BELL` | `homeConfig.ts` | Nothing: no code reads it |

Two lists are also empty, so their places show nothing: public games (`publicGames.ts`) and house banners (`banners.ts`).

### Built, but no screen shows it

- The keys hint for computer players (`DesktopControlsHint.tsx`).
- High Rise's level picture beside its results.
- "Level 12 reached" on the pass, and "back in the shop" for a wished item.

You said on 25 December to leave all four in place.

### Server functions nothing calls

I checked all 209 by name. Four have no caller in the app:

- `getMyBadges` (`src/lib/badges/badges.functions.ts`)
- `joinRatedMultiQueueFn` (`src/lib/rated/multi/multi.functions.ts`). Four- and eight-player searches go through the main queue instead (`rated.server.ts`)
- `placementStatusFn` (`src/lib/rated/ratings.functions.ts`)
- `allowReactionFn` (`src/lib/duel/chat.functions.ts`), replaced by `sendReactionFn`

### Things a screen offers that do nothing, or say something untrue

| What | Fixed by |
|---|---|
| "Fission: one thumb" in Settings does nothing | [PR 936](https://github.com/Joefed98/brain-blitz-duel/pull/936) |
| Arrows or joystick for Skid, Heave and Topsy-Turvy does nothing | [PR 936](https://github.com/Joefed98/brain-blitz-duel/pull/936) |
| 18 of 54 badges can't be earned by a player without Ranked or tournaments | [PR 936](https://github.com/Joefed98/brain-blitz-duel/pull/936) hides them |
| Customise says card backs show in "Every card game" | Nobody yet |
| World themes don't show in 3D games | Nobody yet; [PR 927](https://github.com/Joefed98/brain-blitz-duel/pull/927) only corrects the words |
| `/daily` can say "coming soon" when the service has failed | **Unproved** whether fixed. The line is still in `daily.tsx`; [PR 889](https://github.com/Joefed98/brain-blitz-duel/pull/889) reported it |
| `/dev-design` and `/dev-crash` open for players | [PR 942](https://github.com/Joefed98/brain-blitz-duel/pull/942) |

### Agreed rules the code doesn't follow yet

- The Joulz decider in a level Ranked match (section 1).
- The Ranked roster, and High Rise's deferral (section 4).
- Rivals' milestones in a feed (section 4).

### Still open on the fix list and worth a decision

From `docs/build-dec-2026/fix-lists/status.md`:

- Guests in Ranked (L17) and coins farmed in tournaments (L16). Decide both before opening either.
- Chat for guests and under-18s (L10), and how long data is kept (L5).
- Database recovery to a point in time, a paid Supabase setting (L22).
- Two tabs playing the same seat (F23).
- Old smart TVs (`old-smart-tvs.md`).

[PR 889](https://github.com/Joefed98/brain-blitz-duel/pull/889) listed five server faults to fix before strangers play. The batch's server reliability work and its migrations cover the same areas. **Unproved:** that all five are closed. I matched them by subject, not by test.

---

## 11. The whole list

Size is a rough guess: **small** is one short session, **medium** one full session, **large** several.

| Item | State | Where it lives | What is left | Size | Depends on |
|---|---|---|---|---|---|
| Ship the batch | Not merged | [PR 813](https://github.com/Joefed98/brain-blitz-duel/pull/813) and 40 drafts | Merge, renumber a migration, full suite, deploy | Large | Joe |
| Live framework, Rally | On a branch, off | [PR 885](https://github.com/Joefed98/brain-blitz-duel/pull/885) | Deal, screens, replay | Large | Batch |
| Puck Rush live | On a branch, off | [PR 887](https://github.com/Joefed98/brain-blitz-duel/pull/887) | The same screens | Medium | Rally |
| Blockzone versus | On a branch, off | [PR 888](https://github.com/Joefed98/brain-blitz-duel/pull/888) | The same screens | Medium | Rally |
| Cue Ball, Curl Champ live | On a branch, off, no PR | `claude/wonderful-noether-14h8w2` | Open a PR; the same screens | Medium | Rally |
| Hundred Metres live | On a branch, off, no PR | The same | Open a PR; start and result screens | Medium | Rally |
| Live server on Cloudflare | Not deployed (unproved) | Plan, section 11 | Joe's ten steps | Small | Joe |
| Live best of three in Ranked | Not started | | Format, cheating rules | Large | Live screens, roster |
| 16-player load test | Half done | `room-load-test.ts`, `live-crowd-worker-check` | One on the real servers | Medium | Server up |
| Watching a match you're not in | Not started | | Rules, tickets, screen | Large | Live server |
| Ghosts on Downhill and Vertigo | Not started | `courseGhosts.ts` | Add both | Small | Batch |
| Rivals' progress in puzzles | Not started | | Design, then build | Medium | A design |
| Tug-of-war on TV | Not started | | Say what it is; design | Unknown | Joe |
| Classic, Party, Mixed | Not started | `rooms.tsx` | The choice and its settings | Medium | Batch |
| TV shows the code | Designed | [PR 896](https://github.com/Joefed98/brain-blitz-duel/pull/896) | TV code, claim, QR | Medium | Batch |
| TV show build 1 | Designed | [PR 896](https://github.com/Joefed98/brain-blitz-duel/pull/896) | The set and three app changes | Large | Batch |
| TV show builds 2 and 3 | Channel on a branch | [PR 896](https://github.com/Joefed98/brain-blitz-duel/pull/896), no-PR branch | Screens, pictures | Large | Live server |
| Party games | Designed | [PR 902](https://github.com/Joefed98/brain-blitz-duel/pull/902) | Characters, controllers, eight games | Large | Live server, TV build 1 |
| Event feed | Not started | | Design and build | Medium | Batch |
| Career page | Not started | | History from the server, page | Medium | Batch |
| Match report | Not started | | Page to reopen a match | Medium | Career page |
| Saved and shared replays | Not started | `src/lib/replay/` | A link, a page, privacy | Medium | Match report |
| Room draft and formats | Built, off | `roomFormats/` | Screens, TV, switch | Small | Batch |
| Ranked draft | Not started | | Ban rules, wiring | Medium | Roster |
| Per-game ratings | Not started | `rated_ratings` | Migration, maths, screens | Medium | Roster |
| Ranked roster | Not started | `matchmaking.ts` | The list, and dealing only from it | Small | Joe |
| Ranked decider | Not started | `rated.server.ts` | A Joulz game when level | Medium | Batch |
| Ranked for everyone | Built, testers only | `ratedConfig.ts` | [PR 930](https://github.com/Joefed98/brain-blitz-duel/pull/930), recorded runs, decide on guests | Medium | Roster |
| Arena, Score Attack for everyone | Built, testers only | `tournamentConfig.ts` | [PR 939](https://github.com/Joefed98/brain-blitz-duel/pull/939), coin farming decision | Small | Batch |
| Category Cup, Championship | Built, off | The same | Frame art, enough players, switch | Small | Arena open |
| Weekend Cup | Designed | `docs/stage9-rooms-tournaments/` | Build on Score Attack | Medium | [PR 939](https://github.com/Joefed98/brain-blitz-duel/pull/939) |
| Final Captain everywhere | On a branch | [PR 876](https://github.com/Joefed98/brain-blitz-duel/pull/876) | Merge | Small | Batch |
| Playable characters | Designed | [PR 902](https://github.com/Joefed98/brain-blitz-duel/pull/902) | Pick, model, shop, fit in games | Large | Joe |
| Teams | Designed | [PR 896](https://github.com/Joefed98/brain-blitz-duel/pull/896) | Rules, then build | Large | Party games |
| Rivalries | Half built | `src/lib/home/rival.ts` | Page or stories | Medium | Career page |
| App icon choice | Not started | | Check phones allow it; build | Unknown | [PR 954](https://github.com/Joefed98/brain-blitz-duel/pull/954) |
| Practice with no clock | Designed | [PR 933](https://github.com/Joefed98/brain-blitz-duel/pull/933) | All of it | Large | Batch |
| Offline puzzle scores | On a branch, off | [PR 932](https://github.com/Joefed98/brain-blitz-duel/pull/932) | Merge, switch | Small | Batch |
| Second stages of five games | Not started | `docs/gameplay/games/` | Maps, pairs, specials, platforms | Large | Joe plays stage 1 |
| Google and Apple sign-in | Off | `accountConfig.ts` | Accounts and switches | Small | Joe |
| Crash reports, feedback link | Off | `betaConfig.ts` | A key and a link | Small | Joe |
| Readiness report | Not started | `docs/analytics.md` | Five queries, one new event | Small | Batch |
| Disputing a score | Not started | | Button, event, queue | Small | Batch |
| Goal before the clock | Open decision | [PR 928](https://github.com/Joefed98/brain-blitz-duel/pull/928) | Pick an answer, build | Small | Joe |
| Notifications for everyone | Built, testers only | `pushConfig.ts` | Merge [PR 953](https://github.com/Joefed98/brain-blitz-duel/pull/953), switch | Small | Batch |
| Notification inbox | Not started | `homeConfig.ts` | Design and build | Medium | Batch |
| Moderation screen | Not started | `docs/moderation.md` | Optional: a page for Joe | Medium | Batch |
| Shop and pass on | Built, testers only | `shopConfig.ts`, `passConfig.ts` | Art, Season 1 dates, switches | Small | [PR 915](https://github.com/Joefed98/brain-blitz-duel/pull/915), [PR 927](https://github.com/Joefed98/brain-blitz-duel/pull/927) |
| Real payments | Not started | | Provider, legal, server, refunds | Large | Joe, adviser |
| Finish sounds | On a branch | [PR 892](https://github.com/Joefed98/brain-blitz-duel/pull/892) | Merge | Small | Batch |
| 318 sounds inside games | Not started | `manifest.ts` | Choose which matter, record | Large | [PR 892](https://github.com/Joefed98/brain-blitz-duel/pull/892) |
