# Stars, rewards and notifications audit (24 Dec 2026)

Everything a player earns and every notification the app can send, checked against the code and docs.
Measured on `claude/gameplay-batch-dec22` at `31d546b69`; the findings were read again after merging `2937332a5`.

**How it was tested.** The server-function harness (`scripts/server-fn-harness.ts`: real PostgreSQL, every migration, the
real server functions), once as a guest and once as an account, plus the real app in Chromium on that same database for
the finish, box, results, Home, game page and You. Pushes went to a stand-in push service, so nothing here says a real
phone rings: that is Joe's test. No stored round, reward or fixture was changed.

## Findings, most serious first

| # | Finding | Who it hits | Status |
| --- | --- | --- | --- |
| 1 | A practice answer sent twice counts as two plays, and the player never sees "Star earned" | Everyone on a poor connection | Fixed, `43e923010` |
| 2 | A push that failed to send still uses up the reminder and the daily limit | Testers (push is testers only) | Fixed, `76ad8d693` |
| 3 | A banned player still gets every kind of push | Testers | Fixed, `3af555f12` |
| 4 | "Challenge done" shows only on the Games list, but Back from a result now opens the game's page | Everyone | For Joe (a check pins it) |
| 5 | A star earned on a run that synced later is never shown | Everyone who plays offline or loses a reply | Fixed, `aad9b725d` |
| 6 | The Joules line on the finish trusts the phone's clock and a 30 second window | Testers (the pass is not open) | Fixed, `07ee07459` |
| 7 | Home and You ignore an Easy, Hard or Expert best | Anyone who doesn't play Normal | You fixed, `68fc64e36`; Home is in #894 |
| 8 | On some phones, tapping a notification with Joulz already open only brings the app forward | Testers | Fixed, `475202305` |
| 9 | The Score Attack reminder says it "starts soon" at midday, 12 hours after it opened | Testers | For Joe (wording) |
| 10 | Friend request pushes open You, one tap short of the request | Testers | For Joe (a check pins it) |

### 1. A practice answer sent twice counts twice

*Reproduce:* finish a practice round and drop the server's reply (harness: call `practiceGradeFn` twice with the same
deal and answer). The app sends the answer again by itself.

*What happens:* `practice_claim_deal` answers "same" and the run is graded again, which is right. But a second row is then
stored in `practice_plays` and counted. In the app: the server graded 200, the reply was dropped, the app sent it again,
and the player saw a plain "200, Confirmed" with **two** counted plays 0.3 s apart. The first reply carried the star, the
new best and the challenge; the second says none of them happened. Three sends at once stored three plays.

*What it touches:* the star and the best are safe (one per game and level). Weekly challenges that count runs are not:
Speed Demon read 8 after 5 real runs. Play counts, badges that count plays and the brain profile read the same rows.
The resend was also graded on a later clock, so it could come back with a lower score (151) than the one stored (180).

*Fixed:* a run is stored once per player and deal (`practice_store_play`, new migration
`20261225100000_practice_play_once.sql`, which only adds). A resend is answered with the stored score and what it earned
the first time, two at once included. Second plays already stored are left as they are. **The migration must be applied
before the fix does anything**; without it the server stores runs as it did before.

### 2. A failed push uses up the reminder

*Reproduce:* make the push service answer 500, call `notify` for `daily_streak`, then try again an hour later.

*What happens:* the place in `notification_log` is taken before sending and never given back. The 19:41 reminder failed
and the 20:41 try answered "duplicate", so the player got nothing that evening. After three failures the next working
push of the day answered "capped".

*Fixed:* a notification that reached no device gives its place back. A tournament reminder that failed is tried again by
the next ticks for 10 minutes (an Arena's or a cup's start), then dropped. The Daily reminder's next hourly run sends it.

### 3. Banned players get pushes

*Reproduce:* `SELECT moderation.ban('Name', 7)`, then send each of the six kinds. All six answered "sent".

*What happens:* `serverPushAllowed` reads the player number only. A banned player cannot join a room, a tournament or a
challenge (`docs/moderation.md`), so each push leads to a screen that turns them away.

*Fixed:* nothing is sent until the ban ends or is lifted. If the ban can't be read, nothing is sent and it counts as failed.

### 4. "Challenge done" waits on a page the player may not open

`ChallengeMoments` is drawn only on the Games list. Back from a result opens the game's page (since 14 Nov), so the card
and its coins wait until the player next opens the list. The game's page already ticks the challenge, with no moment.

*Not changed.* The code's own rule says "shown on the Practice list" and practice-challenges-check pins it there, so moving
it is Joe's call. The change is one slot at the top of the game's page; the check line is under "Check lines" below.

### 5. A star from a synced run is not shown

When a run is queued (no signal, or a lost reply) and graded later, the queue keeps only `improved`. The result says
"Confirmed" or "Confirmed, new best", never "Star earned". The star itself is stored and shows on the game's page and You.

*Fixed:* the result says "Confirmed, star earned", or "Confirmed, new best, star earned".

### 6. The Joules line on the finish

`PracticeJoules` (`AnswerReveal.tsx`) asks for Joules earned since "now minus 30 seconds" on the phone's clock, compared
with the server's. A phone running over 30 s fast shows nothing; one running slow repeats the last run's Joules. A finish and
box watched for over 30 s also shows nothing. `AsyncResults.tsx` does the same with 5 minutes.

*Fixed:* both use the server's clock, and practice asks from the moment the run was sent. The Daily's and a challenge's 5
minutes are as they were.

### 7. Home and You ignore other levels

*Reproduce:* a new account scores 200 on Interlock, Easy. Seen in the app after a reload:

| Screen | Shows |
| --- | --- |
| Finish and results | 200, Star earned, New best |
| Game page | Best 200 on Easy, 1 of 3 stars |
| You | 1 star of 324, but "Set a practice best" still not done |
| Home, Last played | "No best yet" |

The same run on Normal shows "Your best 200" on Home and the step done. `bestOf` reads Normal unless told a level.
The new Home on #894 shows the best at whatever level it was set, so Home is left to that branch.

*Fixed on You:* a best on any level ticks the step. #894 rewrites You and still reads Normal, so whoever merges second
should keep `hasBest`.

### 8. A tap with the app already open

`sw.push.js` falls back to a `NOTIFICATION_OPEN` message where the browser cannot navigate an open window. Nothing in the
app listens for it, so the app comes forward on whatever screen it was on.

*Fixed:* the open page goes to the link itself (same-site links only).

### 9. Tournament reminder wording

Score Attack opens at midnight and its reminder goes at midday: "Your tournament is starting. … starts soon." It also goes
to entrants who have already played.
Suggested words: "Score Attack is open" / "… closes at midnight." Left for Joe.

### 10. Friend request pushes

They open `/profile`, as documented; requests are answered on `/friends`. `push-notifications-check` pins it, so the change
needs Joe's yes: see "Check lines" below.

### Smaller points

- The browser keeps `?notif=…` in the address after a tap when the player is outside the push audience. Harmless.
- A coin challenge is lost if its record call fails after the deal is noted. It fails closed on purpose; very rare.
- A play stored but not counted at once is counted at the next read, but its challenges are not checked again.
- The push request has no timeout of its own, so one stuck push service holds up the rest of that five-minute sweep.
- Out-of-date comments: weekly amounts in `weekly.ts` (500/750/1,250; the code pays 750/1,000/1,500) and star totals of 276.

## Rewards

"Once" means: sent twice, on two devices, closed part way and with the network dropped.

| Reward | Rule | Awarded right | Once | Shown and kept | Verdict |
| --- | --- | --- | --- | --- | --- |
| Star | 175+ on Easy, Normal or Hard, one per game and level; never Expert | Yes, from the stored score | Yes | Lost on a resent run (1, 5) | Faults 1, 5 |
| Star total and gem colours | 324 (108 games × 3); gems at 10 to 324 | Yes; a retired game's star is left out | Yes | Same on Games, You and the game page | OK |
| Personal best | Best stored score per game and level | Yes | Yes | Home and You read Normal only | Fault 7 |
| Practice challenges | 256 live, 18 pay 100 coins; Normal only | Yes; coins only on a deal's first run | Yes | Wrong page (4) | Fault 4 |
| Weekly challenges | Easy 750, medium 1,000, hard 1,500 Joules | Counts resent runs | Paid once | Yes | Fault 1 |
| Daily streak | A day counts when a Daily is started (documented) | Yes | Yes | Yes | OK |
| Streak freeze | Used by itself, one per missed day | Yes | Yes | Yes | OK |
| Badges | 54, eight of them pay 250 coins | Yes | Yes, two syncs at once | Next tab page, documented | OK |
| Trophies and season rewards | From finished tournaments and seasons | Yes (checks) | Yes | Yes | OK |
| Pass: Daily | 200 Puzzle, 200 Arcade | Yes | Yes | Yes | OK |
| Pass: friend challenge | 100, five a day; creator only once a friend finishes | Yes | Yes | 5 minute window (6) | Fault 6 |
| Pass: star, practice challenge | 150 for a Normal star, 100 a challenge | Yes | Yes | 30 second window (6) | Fault 6 |
| Pass tiers | Claimed by hand; premium needs premium | Yes; a guest is refused | Yes, three claims at once | Yes | OK |
| Sign-up, founding player | 1,000 and 250 coins | Yes; a guest keeps their stars | Yes | Yes | OK |
| Level or rank outside rated | Pass level only; there is no other player level | Yes | Yes | Notice on the next tab page | OK |

**Economy reasons.** Every reason in the migrations was traced to where it is written:

| Reason | Paid or taken by | Verdict |
| --- | --- | --- |
| `signup_reward`, `challenge_reward`, `badge_reward` | Tested on the harness | OK |
| `pass_reward`, `test_pass_reward`, `test_pass_reward_removed` | Tested on the harness; test pairs by pass-check | OK |
| `plus_monthly`, `plus_test_monthly`, `plus_test_removed` | plus-check | OK |
| `shop_purchase`, `bundle_purchase`, `pack_purchase`, `refund`, `test_purchase`, `test_purchase_removed` | economy-check | OK |
| `streak_freeze_used` | badges-check | OK |
| `tournament_entry`, `tournament_prize` | #939 covers a missed Score Attack prize at midnight | See #939 |
| `admin_adjustment` | By hand | OK |
| `ad_reward` | Nothing pays it | Unused |

**Retired games and old stamps.** None of the 23 retired games can be dealt in Practice. Their stored stars stay stored
and count towards nothing. An old-stamp run that was queued is graded on its own stamp and does count, as documented.

### Can it be reached in every game?

- **Normal stars: yes, all 108 games.** A scripted player scored 175 or more on today's deals of each.
- **Easy and Hard stars: yes.** General players reached 175 on 128 of the 216. The other 88 are arcade games they
  can't play; those rest on each game's own proof that every deal reaches 200. All 47 proof checks run here passed.
- **Challenges: yes, all 256 live ones.** One is rare: `burst.golden-touch` (5 fusions) was met by 1 of 48 skilled
  scripted runs. Runs by fusions reached, 0 to 5: 10, 6, 12, 14, 5, 1.
- **Best run seen where a general player fell short.** Tenfall "Nothing wasted" asks for 200: the general player's best
  was 196, and `tendrop-agreed-check` proves a 200 route a person can see on 30 of 30 Normal deals. Forage "Full basket"
  asks for 15 words: the general player found 10, and a run that enters 15 board words meets it on 4 of 4 deals.

## Notifications

Push goes to testers only, on Joe's switch. All links are paths on the app's own address, so they open on the site the app was
installed from; no link is built from another address.

| Push | Sent when | Once | Says | Opens | Verdict |
| --- | --- | --- | --- | --- | --- |
| Friend request | At once, or the five-minute sweep | Yes, each event claimed once | "… wants to be friends on Joulz." | You | 10 |
| Friend accepted | As above | Yes | "You and … are now friends." | You | OK |
| Friend challenge | As above | Yes | "… challenged you" | The challenge | OK |
| Room invite | Within 10 minutes of the invite | Yes | "Room … is waiting. Tap to join." | The room | OK |
| Tournament starting | 10 minutes before; Score Attack at midday | Yes, but lost if it fails | "… starts soon." | Tournaments | 2, 9 |
| Daily streak | 19:00 to 20:59 UK, a live streak, no Daily today | Yes, but lost if it fails | "Today's Daily closes at midnight." | The Daily | 2 |

| Rule | Result |
| --- | --- |
| Settings switches, quiet hours 22:00 to 08:00 on the player's clock, three a day | Kept. A fresh room invite passes quiet hours and the limit, as documented |
| Signed out | The device is removed on sign-out; other devices stay |
| Guest | Never sent |
| Account deleted | Every device removed at the request |
| Under 13 | Cannot make an account, so never sent |
| Banned | **Sent (finding 3)** |

| In the app | Appears | Verdict |
| --- | --- | --- |
| Star earned, New best | On the finish | 1, 5 |
| Challenge done | Games list | 4 |
| Badge earned, season over, pass level | The next tab page, one at a time, then marked shown | OK |
| Joules line | On the finish | 6 |
| Warning, ban, new name needed | On opening the app | OK |
| Waiting friend requests | The badge on You | OK |
| Tournament reminder and trophy | On opening the app | OK |

## For Joe: rules left alone

- **Hard and Expert challenges are off** (`LIVE_CHALLENGE_LEVELS` is Normal only) although those levels are dealt now.
- **Easy and Hard stars pay no Joules.** The provisional 50 and 250 still wait for a yes; stars earned meanwhile would be paid later.
- **Weekly challenges that ask for 150+.** An unfinished puzzle now stays under 150, so "150 or more" has come to mean "finished".
- **`burst.golden-touch`** may be too hard: 1 skilled run in 48.
- **No check proves the challenge goals on this week's stamps.** `practice-challenges-check` pins deals from before 22 Dec, and
  43 live challenges have no recorded run that meets them.

## Checks

Run on the untouched base (`31d546b69`), all by name:

- **Pass:** badges-screens-check, economy-check, pass-screens-check, badges-check, pass-check, practice-progress-check,
  practice-bests-check, practice-goals-check, practice-challenge-fit-check, practice-receipt-check, push-testers-check,
  push-notifications-check, trophy-shelf-fit-check, reliability-economy-check, seasons-check, game-catalogue-check,
  category-pool-check, progress-cache-check, daily-check, challenge-check.
- **Fail before any change here:** economy-neutral-check (17 pass, 4 fail: rooms' scoring now loads the rated rewards code),
  plus-check (148 pass, 1 fail: the reach of `cosmetics.ts`), practice-challenges-check (2,751 pass, 2 fail:
  `sudoku.speed` and `target.countdown`).
- **Pass, the 47 game proofs:** swerve4-check, mahjong-bridges-check, gemstone-rev12-check, freecell-costs-check,
  puckrush-v3-check, outpost-crossing-check, pool-v9-check, orbit-race-check, snake-rev12-check, slipstream-v2-check,
  nightshift-check, skyline-pairs-check, circuit2-check, homerun-v9-check, summit-park-check, vertigo-drag-check,
  breaker16-check, rally17-check, cross18-check, flip-cave-check, goldrush3-check, pipeline-valve-check, action-hero-
  check, fivehands-draft-check, blockzone6-check, pinball13-check, coral-roots-check, touchdown2-check, ink-flex-
  check, moon-race-check, tilt-plates-check, storm-check, hoverRace-check, racing-v6-check, reactor2-check,
  minigolf-v7-check, wavefront19-check, burst18-check, beat16-check, chargebank2-check, landing-200-check, rummy-par-
  check, lookout-play-check, divide2-check, bastion-valley-check, pattern-redesign-flow-check, tendrop-agreed-check.

### After the fixes

Run on this branch after merging the base at `98a5a1679`, each by name. `tsc --noEmit` is clean.

- **New, 10 of 10 each:** practice-resend-check (38 lines), push-delivery-check (32), synced-star-check (14),
  joules-line-check (9). The first three fail on the code before their fix; joules-line-check tests a setting the old
  code didn't have.
- **Pass:** practice-progress-check, practice-goals-check, practice-bests-check, practice-seal-check, practice-receipt-check,
  practice-challenge-fit-check, room-practice-grade-check, hills-check, beta-recording-check, brain-profile-check,
  reliability-economy-check, economy-check, pass-check, pass-screens-check, badges-check, badges-screens-check,
  trophy-shelf-fit-check, seasons-check, daily-check, challenge-check, push-notifications-check, push-testers-check,
  tournaments-check, tournament-events-server-check, moderation-check, friends-check, accounts-check,
  account-screens-check, you-page-check, profile-pages-check, analytics-events-check, server-input-check,
  security-fixes-check, server-task-check, migrations-check, design-lint-check, fx-check, ci-shards-check.
- **Sometimes fails, here and before any change:** server-functions-check ("a player makes a challenge from their own room
  round"): 2 of 6 runs on the untouched base. It passed 276 of 276 twice on the merged branch. The cause was not found.
- **Fail with the same lines on the untouched base:** practice-challenges-check, economy-neutral-check, plus-check,
  security-hardening-check (window stand-ins), hills-ui-check ("nothing hill-related on the reveal"), journeys-fixes-check
  ("the offline page reloads when the signal returns"), identity-screens-check (gems and "out of 249"),
  identity-everywhere-check (the full card), offline-check (83.4 MB against 64 MB, then no offline result after 90 s),
  cards-offline-stamps-check (stamp 8 against 7), celebrations-check (browser part: the reveal's recorded header).
- **Not run:** theme-check, no-wrap-check and the full suite. The only screen text added is ", star earned".

The last five of those failures were read before the final merge of the base.

### Check lines that would need changing (not changed)

**Finding 10**, `scripts/push-notifications-check.ts` line 544:

- Before: `g.payload.url === "/profile"`
- After: `g.payload.url === "/friends"`

**Finding 4**, `scripts/practice-challenges-check.ts` lines 376 and 377 (the page would be handed the card by `practice.tsx`):

```ts
// Before
const at = practice.indexOf("<ChallengeMoments />");
check(at > listStart && at < listEnd && practice.indexOf("<ChallengeMoments", at + 1) === -1, "the moment is drawn only on the Practice list");
// After
const at = [...practice.matchAll(/<ChallengeMoments \/>/g)].map((m) => m.index);
check(at.length === 2 && at.every((i) => i > listStart && i < listEnd), "the moment is drawn only on the Practice list and a game's page");
```
