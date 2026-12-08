# Journeys and bugs audit (Dec 2026, report only)

A tester's walk through Joulz on a production build of main's head (754c5240), against the server-fn harness's local
PostgreSQL (all 136 migrations) and its sign-in stand-in. Nothing was made on joulz.uk and no real email was sent.
Everything here was seen in headless Chromium; **nothing here says anything works on a phone**. Inside a room (lobby
onwards), the TV and motion belong to other lanes; speeds and timings to the speed lane
(`docs/audit-dec-2026/speed-and-smoothness.md` on `claude/hopeful-franklin-tb6z9b`), whose F9 and F19 are mapped in full
here. No fixes were made.

Images: `screenshots/audit-dec-2026/journeys-and-bugs/` (WebP, 4.4 MB). Scripts: `scripts/audit-dec-2026/journeys-*.ts`
(none of them a check).

## The five worst things a new player can hit

1. **The Daily and every friend challenge refuse about four in ten new players, with "Can't reach us. Try again."**
   (B1). The name a new guest is given ("Radiant Star 61") is up to 16 letters; the Daily's database table only takes
   14. 42 % of generated names are 15 or 16 letters (20,000 drawn). An account whose username is 15 or 16 letters can
   never play the Daily at all: its name box is locked to the username. The one-game challenge link (`/c/CODE`), which
   is how a friend's challenge reaches a stranger, uses the same table. The message blames the connection.
2. **A server hiccup turns into a false dead end** (B2, B4, B5, B6). If the Daily's first call fails, the Daily page is a
   grey skeleton for ever, with no words and no retry. If a room link's or a challenge link's lookup fails, the player is
   told "Room not found" / "Challenge not found". If Create a room fails, the player reads the raw text "Invariant
   failed". F9's "No Flash games are saved for offline play yet." while online is confirmed, with no retry.
3. **The app's own Back button leaves the app** when a page was opened from a link (B7): Leaderboards, the Daily top
   100, Challenges, Settings, Terms and the tournament rules all go to a blank tab. Browser Back during a practice round
   (F19) leaves the round running under the Games list.
4. **Terms come before bad news** (B3). A room link for a room that has started, finished, closed or never existed,
   and a wrong friend-challenge code, all ask a stranger to agree to the beta terms first, and only then say it's no
   good. The terms screen has no way out but "I agree".
5. **Words that aren't true** (B8, B9, B11). A mistyped sign-in code says "That code has expired." Signing in on a phone
   with guest progress promises "Practice bests and stars on this phone stay on this phone whoever is signed in", then
   the best is gone from that phone. Several pages point at rated play, which is off for everyone ("No ratings yet: your
   friends' ratings show here once you've played rated matches", "Rated wins 0 of 0", "See the Rating board").

## How this was tested

- **Build and environment.** `NITRO_PRESET=node-server bunx vite build` with `VITE_SUPABASE_URL=http://127.0.0.1:4494` and the
  harness's anon key, served by `scripts/audit-dec-2026/journeys-env.ts` (the speed lane's environment copied, plus
  `/__j/mail` to read the stand-in's sign-in codes and `/__j/slow?ms=` to make the server answer late). Room states were
  set in the local database with psql (never live).
- **Browser.** Headless Chromium through Playwright: 390×844 (most journeys), 375×667, 1440×900, and the iPhone 11
  home-screen app emulation (`scripts/device-emulation.ts`). A fresh browser profile per journey unless stated.
- **Turnstile** stands in with a token after 500 ms (its host is unreachable here).
- **Automation switches.** Under automation (`navigator.webdriver`) the app deliberately skips some server calls
  (badges, packs, safety notices, rated, tournaments, the pass). The offline journeys set `__DUELZ_ALLOW_PACKS__`; the
  Badges page stayed a skeleton because of this switch (its failure path is still a real finding, B13).
- **Rounds were left to run out** (no input), so every reveal here is a time-out's (0 points). No room was played past
  the lobby.

## Routes (as on main today)

| Route | What it is |
| --- | --- |
| `/` | Home tab: the adaptive hero (a new player's "NEW HERE · Gridlock"), Today's three, Play friends, the Add to Home Screen hint |
| `/practice` | Games tab (the catalogue); `?page=<id>` a game's page; `?game=<id>` the round intro with Ready |
| `/tournaments` | Compete tab: ranked play (opens soon), tournaments (open soon), leaderboards |
| `/profile` | You tab |
| `/shop` | Shop tab: hidden while the switch is off, sends everyone else to Home |
| `/daily` | The Daily (Puzzle / Arcade), its runs and results |
| `/daily-board` | The Daily top 100 |
| `/daily-archive` | Plus's past Dailies |
| `/rooms` | Create, join, Challenge a friend |
| `/duel/$code` | A room: link join, lobby, the whole room |
| `/challenge` | Friend challenge: make one (no code) or play one (`?code=`) |
| `/c/$code` | One-game challenge link |
| `/friends` | Friends (accounts only); `?invite=` an invite link; `?player=` a friend's profile; `?add=1` Add a friend |
| `/account` | Sign in, sign up, Account settings |
| `/settings` | Settings |
| `/customise`, `/card`, `/badges`, `/challenges` | Your card's editor, your card, badges, practice challenges |
| `/leaderboards`, `/tiers`, `/rated` | Boards; the tier ladder and rated play (both off: sent Home) |
| `/tournament`, `/tournament-rules` | One event; its rules |
| `/terms` | Beta terms |
| `/tv` | Show a room on a TV |
| `/more`, `/play` | Old links: redirect to You and Home |
| `/dev-crash`, `/dev-design`, `/replay-lab` | Development only ("Nothing here" in production) |

Switched off today (`src/config/`): the Shop tab, the Pass, Plus, rated play (and so tiers), tournaments for
everyone, phone notifications (player numbers 1 and 2 only), Google and Apple sign-in, house banners, public games,
first-open onboarding, the first game on open, Home's bell, room formats; Sentry, Tally and Discord links are empty.

## 1. A stranger's first visit, from each kind of link

Taps are counted from the page the link opens to a round that is playing (the countdown included).

| Link | Taps to playing | Asked on the way | Notes |
| --- | --- | --- | --- |
| Home `/` | **1** (Play) | nothing | Strip: `strip-1-home.webp`. At 375×667 the intro's "Pattern, Practice" is cut with "…" (B15). |
| Share `/?ref=share` | 1 | nothing | A "Your friend played Joulz" card under the hero; desktop strip `strip-1-share-desktop.webp`. `?ref=share&room=ABCD` for a missing room shows the same. |
| A game's page `/practice?page=reaction` | 1 (Play Normal) | nothing | A "Difficulty levels · Got it" tip covers part of the page on the first visit. `strip-1-gamepage.webp`. An unknown id (`?page=flash`) quietly shows the catalogue. |
| Room link, lobby open | 2 (I agree, Join room) to the lobby | **terms**, a name (prefilled) | `strip-1-room-link.webp`. |
| Room link, started / finished / closed / wrong code | dead end after **terms** | terms | "This game's already started. Join the next one when the host plays again." / "This game has finished. Ask the host to play again, then reopen the link." / "This room is closed. The host closed it." / "Room not found". Each has only Home. `strip-1-room-states.webp`. |
| Room link, full | not reached (needs 16 players) | | Read in code: Join is greyed "Room's full", with Home under it and no word on what to do (B21). |
| Daily `/daily?ref=daily` | 3 (Play, I agree, Ready) | **terms**, a name (prefilled) | **Fails for 42 % of new guests** (B1). `strip-1-daily-link.webp` (panels 1–3 and 4 are two separate fresh visitors). |
| One-game challenge `/c/CODE` | 2 (Play Flash, Ready) | none (playing agrees to terms) | Same name bug as the Daily (B1). `strip-1-challenge-link.webp`. Wrong code: "Challenge not found" at once. |
| Friend challenge `/challenge?code=` | | **terms** | Wrong code: terms first, then "Challenge not found … make your own". An ended or already-played one was not reached (making one needs a full set played; covered by challenge-check). |
| Friend invite `/friends?invite=` | n/a | guest: sign-up first | Bogus link: "This invite link doesn't work". Account: "Request sent to Friend_fa". `strip-1-invite.webp`. |

Where a stranger lands after the first game: the reveal, with Back (the game's page), Challenge a friend and Play
again. Nothing asks for an account before a first game; the save-your-progress sheet came on the next tab page after
the first finished Daily, as its rules say.

## 2. A guest's first session

One guest, one sitting: Home → Gridlock (time-out, 0) → Play again → Back → Games → Flash's page → both Dailies to
their results and Share → Home → You → Customise → Compete → More → Settings → Friends → Challenges → Leaderboards.
Frames `s2-*.webp`.

- Worked: Play again, Back to the game's page, the Daily Arcade's three rounds and results, Share (Card / Link sheet),
  the streak on Home ("Daily streak: 1 day"), the save-your-progress sheet on the next tab page after the first
  finished Daily (once only), More → You, Play → Home.
- Guests refused: `/customise`, `/card`, `/badges` quietly send a guest to You (no word); Friends says "Sign in first.
  You need an account to add friends." with Sign in. Plain and true.
- The reveal's "Challenge a friend" button wraps to "Challenge" with "a friend" cut off at 390 px (`s2-first-03.webp`),
  and is offered for a score of 0 (B23).
- Pull!'s reveal after 0 hits reads "Warming up / Finished / 25 clays left to hit" (B24).
- The arcade reveal in a Daily shows a "Room" tab (`s2-daily-arcade-*`): the Daily isn't a room (B25).

## 3. Becoming an account

Ways in: Settings → Account, the Friends gate (Sign in), the save-your-progress sheet: all open `/account` on "Sign in
to Joulz · Continue with email". Frames `s3-*.webp`.

| Case | What happened |
| --- | --- |
| Sign-up from the Friends gate | Email → username (Available, 32 colours) → birthday → inbox → code → "You're in · Welcome, … Founding Player #0002" → back to Friends. Fine. |
| Wrong code | "That code has expired. Send a new one." (B8: it hadn't; it was wrong.) Resend waits a minute. |
| Expired code | The stand-in answers expired and wrong alike (as Supabase does), so the same words: true here. |
| Reload on the inbox step | Back to the very start (Sign in to Joulz); the email already sent is forgotten (B12). |
| Reload on username or birthday | Back to the email step, the email box empty (B12). |
| Browser Back on the username step | Leaves sign-up for Home (B12). The app's own Back goes one step back (fine). |
| Under 13 | "Thanks for telling us. You need to be 13 or over to make an account. You can keep playing as a guest. Keep playing." Kind and true. |
| Taken name | "That username is taken." with three suggestions. Fine. |
| 16-letter username, then the Daily | "Playing as Abcdefghijk02753 · Can't reach us. Try again." for ever (B1). |
| Sign out | One tap, no confirm; Settings shows "Sign in or create an account". |
| Sign in on a fresh browser | Code → "Welcome back". Fine. |
| Sign in where a guest has played | Warning "This phone's guest games stay here … 1 practice game … Practice bests and stars on this phone stay on this phone whoever is signed in." Then Flash's best on that phone shows "–", and Home says "LAST PLAYED Flash · No best yet" (B9). |
| Delete account | Two steps, then "Your account will be deleted. It's removed on 7 January 2027. Sign back in before then to keep it." Cancel on sign-in is covered by account-flow-check (not repeated). |
| Stars, bests, streak carry over | Not proved here: the sign-up runs that finished skipped the guest's round to save time. The accounts doc's rule (the guest's own id becomes the account) and account-flow-check cover it. |

## 4. Back, reload and direct links

Guest, 390×844, fresh profile each time. "Direct" is the first open; "reload" the same page reloaded; "browser Back"
from a page opened directly; "app Back" is the page's own Back control.

| Route | Direct | Reload | Browser Back | App Back |
| --- | --- | --- | --- | --- |
| `/` | fine | fine | leaves (expected) | none |
| `/practice` | fine | fine | Home | none (tab) |
| `/practice?page=reaction` | fine | fine | leaves | Back to Games: fine |
| `/practice?game=reaction` | fine (intro); 5 AudioContext warnings | lands on the game's page (round lost; practice, so acceptable) | Home | lands on the game's page |
| `/daily`, `/daily?kind=arcade` | fine | fine | leaves | "‹ Play" goes Home (B19) |
| `/daily-board` | fine (redirects to today's) | fine | leaves | **leaves the app** (B7) |
| `/daily-archive` | "Part of Joulz Plus" and nothing to do (B10) | same | leaves | "‹ Plus" goes back: leaves the app from a link (B10) |
| `/tournaments` | fine | fine | Home | none (tab) |
| `/tournament?id=x` | "That tournament isn't here" | fine | leaves | Compete: fine |
| `/tournament-rules?kind=arena` | fine | fine | leaves | **leaves the app** (B7) |
| `/leaderboards` | fine (empty boards, B11) | fine | leaves | **leaves the app** (B7) |
| `/profile` | fine | fine | Home | none (tab) |
| `/customise`, `/card`, `/badges` | guest: sent to You without a word | same | Home | none |
| `/friends` | guest: Sign in first | fine | leaves | none |
| `/challenges` | fine | fine | leaves | **leaves the app** (B7) |
| `/challenge` | fine | fine | leaves | none ("‹ Play", B19) |
| `/challenge?code=ZZZZZZ` | terms, then not found (B3) | fine | leaves | Back home: fine |
| `/c/ZZZZZZ` | Challenge not found | fine | leaves | Back home: fine |
| `/rooms` | fine | fine | leaves | Back → Home: fine |
| `/duel/ZZZZ` | terms, then not found (B3) | fine | leaves | Back home: fine |
| `/settings` | fine | fine | leaves | **leaves the app** (B7) |
| `/account` | fine | fine | leaves | Back → Home: fine |
| `/shop`, `/rated`, `/tiers`, `/play` | sent Home, no word | same | | |
| `/more` | sent to You | same | Home | |
| `/terms` | fine | fine | leaves | **leaves the app** (B7) |
| `/tv` | "Show a room on this screen" | fine | leaves | none |
| `/replay-lab`, `/dev-design`, `/nope` | "Nothing here" (404) | fine | leaves | Back home: fine |

Mid-round (frames `s4-*.webp`):

| Where | Reload mid-round | Reload at reveal / result | Back |
| --- | --- | --- | --- |
| Practice | the game's page; the round is gone (fine for practice) | the game's page; the result was kept (Best 0) | **browser Back: the address drops to the catalogue and the round keeps playing** (F19, B14); a second Back goes Home |
| Daily | the Daily page with "0 of 3 rounds played · Continue"; Continue resumes the same round on the same clock | "1 of 3 rounds played · Continue" (the round counted) | leaves the page |
| One-game challenge | "Continue Flash"; the clock runs on while the page waits, so a player who reads before tapping loses time | the result ("Level with Player · You 0 – Player 0"); the same link on the same device opens the result again | |

## 5. Two at once

| Case | What happened |
| --- | --- |
| Guest, the Daily in two tabs | Tab B shows "0 of 3 rounds played · Continue"; Continue opens the **same live round** in B while A is still playing it. No word that it's open elsewhere (B16). The server keeps one answer, so whichever tab sends first wins: a tab left idle can send the empty time-out over the real run (not proven here; worth a check). |
| Guest, practice in two tabs | Two independent rounds; both reveals stored. Fine. |
| Account, sign out in tab A | Tab B still shows the signed-in You page until it moves; then Friends says "Sign in first". Acceptable. |

## 6. Losing the connection

Offline is the browser's own switch; "server fails" is an aborted or 500 answer while online; "slow" is every server
call answered after 10 s. Frames `s6-*.webp`.

| Moment | What the player sees | True? | Retry? | Recovers when back? |
| --- | --- | --- | --- | --- |
| Home, offline | "You're offline. Practice still works." banner and a "No signal" card, Go to Practice | yes | | yes |
| A page opened by address while offline, before any practice round finished | the service worker's plain page "You're offline … Go to Practice"; on `/practice` itself it links to itself (B17) | partly | loops | **no**: stays until tapped (B17) |
| Practice deal, server fails while online | "No Flash games are saved for offline play yet." (F9, B4) | **no** | none | |
| Practice deal, server 10 s | "Making a puzzle", no words, 13.4 s to the stage | yes | | |
| Mid-round and answer offline (practice) | "Score pending · Confirmed when you're back online"; back online it said "Confirmed" within 15 s, no reload | yes | automatic | yes |
| Daily start, server 500 | the Daily page is a skeleton for ever (B5) | | none | no |
| Daily offline at the start of a round | "Couldn't start the round. Check your connection and try again." Try again works | yes | yes | no, needs the tap |
| Daily offline at a round's end | "Can't reach us. Check your signal and try again." and Try again; it does not go on by itself when the signal is back (B18). Whether the run survives Try again was not proven. | yes | yes | no |
| Daily start, server 10 s | Play shows nothing for 5 s, then a skeleton with no words at 20 s | | | |
| Create a room, server 500 | "Invariant failed" (B6) | **raw** | | |
| Room link, server 500 | "Room not found" (B5) | **no** | Join box | |
| One-game challenge link, server 500 | "Challenge not found" (B5) | **no** | | |
| Sign-up, Send link offline | "Something went wrong. Try again." under the offline banner | vague | yes | |
| Tab pages offline (in-app) | Compete "Compete needs a connection"; You shows the cached card; Daily via the worker's page | yes | | |

**F9 mapped: every place a failure is told as something else**

- `src/routes/practice.tsx:507-519` (F9): any deal failure at Normal says "No {game} games are saved for offline play
  yet.", online or not; no retry.
- `src/components/duel/JoinFromLink.tsx:52`: a failed room preview becomes `{ found: false }` → "Room not found".
- `src/routes/c.$code.tsx:89-90`: a failed one-game lookup → "Challenge not found".
- `src/lib/duel/challenge.functions.ts:311`: the room-lookup rate limit answers `{ found: false }` → "not found".
- `src/routes/daily.tsx:193-199, 357-362`: a failed status keeps `null` → the loading skeleton for ever.
- `src/lib/badges/badgesApi.ts:105, 111` with `src/routes/badges.tsx:62-64`: a failed read leaves the skeleton for ever.
- `src/routes/daily.tsx:276-277`, `src/routes/c.$code.tsx:110-111`, `src/routes/challenge.tsx:276, 299`: any start
  failure (B1's name refusal included) says "Can't reach us. Try again."
- `src/lib/home/useRoomStart.ts:76`: a raw error's message shown ("Invariant failed").
- `src/components/account/SignUpFlow.tsx` (`209`, `277`, `375`) and `AccountSettings.tsx` (`89`, `125`): "Something went
  wrong. Try again." for offline and server errors alike.

## 7. Offline practice

Against `docs/offline-practice.md`, on the production build (its service worker registers on 127.0.0.1). Frames
`s7-*.webp`.

- After the first finished round the worker took control and the packs database appeared; offline, Gridlock (a puzzle)
  and Mahjong (arcade) dealt from saved packs and played. Strikeout said "Strikeout is online only." (true).
- Mahjong offline: "Provisional score · Confirmed when you're back online". Practice's queue confirmed runs without a
  reload (section 6).
- Offline, Home and Compete show their in-app offline card; `/daily` opened by address shows the worker's own page,
  which looks different from the app (no tab bar) and uses a straight apostrophe "You're" (B17, B26).
- Not staged: a new build arriving while the app is open, and "Couldn't be confirmed" (a changed deal).

## 8. The installed app (emulated)

iPhone 11 home-screen app emulation: 414×848 laid out, 48/34 px insets, `navigator.standalone` and display-mode
standalone from the first paint. Frames `s8-*.webp`.

- First paint shows Home's layout at once; at about 150 ms the hero area is empty and "Featured" shows where "Ball
  Tracker" lands 250 ms later (a swap the speed lane times). No launch screen was seen after hydration.
- The Add to Home Screen hint does not show inside the app (correct); in Safari it shows on Home and Games.
- With the session's storage cleared, the app quietly makes a new guest ("Player · Guest"): earlier games are not
  there and nothing says so (B20). On a real iPhone this is what a cleared website store looks like; Joe should check
  whether it happens to the installed app.
- An emulation can't show: where shared links open (in Safari or in the app), the status bar, the real launch image,
  what iOS does to storage after days away, the keyboard, or haptics.

## 9. Two players

Two local accounts in two browser profiles. Frames `s9-*.webp`.

- Invite link: A's "Add a friend" shows the link (`https://joulz.uk/friends?invite=…`, Copy link, Share, Reset link);
  B opening it sends a request at once ("Request sent to Friend_fa"); A sees "Requests 1 · Used your invite link ·
  Decline / Accept"; Accept makes both friends. B has no list of requests sent.
- A friend's profile offers "Challenge Friend_fb" (opens Challenge a friend with "Friend_fb gets it when you've played
  it") and "You v Friend_fb · 0 matches". No Invite to room from a profile; it is offered only from a lobby (not
  tested: the lobby is the rooms lane's).
- Decline and block are proved by friends-check; this script didn't reach them cleanly and its frames were dropped.
- The notifications ask never appeared: phone notifications are on for player numbers 1 and 2 only.

## 10. Switched-off features still pointed at

| Where | What points at something a player can't reach |
| --- | --- |
| Compete | "RANKED PLAY · Opens soon" (fine) but its board link "See the Rating board" opens an empty board |
| Leaderboards | Joulz Rating, Puzzles and Arcade boards: "No ratings yet. Your friends' ratings show here once you've played rated matches." Nobody can play rated (B11) |
| You (account) | "Rated wins 0 of 0" (B11) |
| `/daily-archive` | "That’s part of Joulz Plus." with nothing to do, and a back button labelled "Plus" (B10) |
| Desktop rail | "Notifications" for an account the push switch is off for: it opens Settings at the top, with no notifications group (B22) |
| `/shop`, `/rated`, `/tiers` | an old or shared link quietly lands on Home, no word |
| Compete | "Tournaments open soon: The Arena, Score Attack and the Category Cup, each with prizes" (fine) |

The Pass card, coin counter, first-game "Play a real opponent" and Home's weekly card are all guarded by their switches
(read in code).

## 11. Words

| Text | Where | Problem |
| --- | --- | --- |
| "Can't reach us. Try again." | Daily, challenges, when the name is refused | untrue; the player can't fix it (B1) |
| "That code has expired. Send a new one." | sign-in, a mistyped code | untrue for a typo (B8) |
| "Practice bests and stars on this phone stay on this phone whoever is signed in." | sign-in warning | untrue (B9) |
| "No {game} games are saved for offline play yet." | practice, server failure online | untrue (F9, B4) |
| "Room not found" / "Challenge not found" | link lookups that failed | untrue when the server failed (B5) |
| "Invariant failed" | Create a room | raw error text (B6) |
| "Something went wrong. Try again." | sign-up offline | vague; doesn't say offline |
| "‹ Play" | Daily's and Challenge a friend's back button | there is no Play page; it goes Home (B19) |
| "You're offline" (straight apostrophe) | the worker's offline page | DESIGN.md's curly quotes (B26) |
| "Player challenged you · 0 on Flash" | one-game challenge from a guest who never set a name | weak; "Player" is a stand-in (B23) |
| "Warming up / Finished / 25 clays left to hit" | Pull!'s reveal at 0 | contradictory (B24) |
| "Your friends' ratings show here once you've played rated matches." | Leaderboards | points at a switched-off feature (B11) |

Everything else met was plain, UK spelling and said what to do next: the room-state lines, "Sign in first", the
under-13 message, the deletion line, "Score pending · Confirmed when you're back online", "Strikeout is online only.",
"This invite link doesn't work. It may have been reset. Ask your friend for a new one."

## 12. Other things tripped over

- Two names for one guest: the header avatar says "Y" while the card and challenges say "Player" (B23).
- The Daily's name box is prefilled with a different generated name on each visit until one is saved.
- `/practice?game=` logs five "AudioContext was not allowed to start" warnings on a direct open (sound before a tap).
- A guest's first visit to a game's page shows a "Difficulty levels · Got it" tip over the levels.

## Every bug

How bad: **blocker** (a player is stuck, loses a finished game or sees something broken in a first session) /
**should fix** / **nice**. Size: small / medium / large.

**B1. The Daily and challenges refuse names of 15–16 letters, saying "Can't reach us."** Blocker, small.
What: `async_attempts.display_name` is `CHECK (char_length BETWEEN 1 AND 14)`, but guest names (`GUEST_NAME_MAX`) and
usernames go to 16. 42.4 % of `generatedGuestName()` names are over 14 (20,000 drawn). Steps: fresh browser → `/daily`
→ leave the prefilled name if it's 15+ letters ("Radiant Star 61") → Play → I agree. Or sign up with a 16-letter
username, then open the Daily. Where: `/daily`, `/c/CODE`, `/challenge?code=`; every size; guests and accounts.
Proof: `b-daily-longname.webp` vs `b-daily-shortname.webp`, `s3-signup-8.webp`; server log `[db] asyncRoom: new row for
relation "async_attempts" violates check constraint "async_attempts_display_name_check" (23514)`. Cause:
`supabase/migrations/20261021130000_async_rooms_daily.sql:55` against `src/lib/names/username.ts:12`
(`GUEST_NAME_MAX = 16`); the error becomes "Can't reach us" in `src/routes/daily.tsx:276-277`,
`src/routes/c.$code.tsx:103-111`. Joe should confirm the live table has the same check. Fix: a new migration widening
the check to 16 (and say "That name is too long" if any refusal stays).

**B2. The Daily page and Badges page can wait for ever.** Should fix (blocker for a Daily link on a bad signal), small.
What: a failed first call leaves a skeleton with no words, retry or way back. Steps: open `/daily` while the server
errors (500). Proof: `s6-daily-500.webp`. Cause: `src/routes/daily.tsx:193-199` keeps `null`, `357-362` draws the
skeleton; `src/lib/badges/badgesApi.ts:105, 111`, `src/routes/badges.tsx:62-64`. Fix: an error state with Try again.

**B3. Terms before bad news.** Should fix, small. What: a room link for a started, finished, closed or missing room,
and a wrong friend-challenge code, ask for the beta terms before saying so; the terms screen has only "I agree". Steps:
fresh browser → `/duel/ZZZZ`. Proof: `strip-1-room-states.webp`, `s1-room-*-0.webp`. Cause: the terms gate wraps the
whole link page (`TermsGate` in `src/components/beta/`, used by `duel.$code.tsx` and `challenge.tsx`). Fix: ask only
before joining or playing; give the terms screen a "Not now".

**B4. F9: a failed deal blames offline play.** Should fix, small. Steps: a game's page → Play Normal while the server
refuses. Proof: `s6-deal-fails-online.webp`. Cause: `src/routes/practice.tsx:507-519`. Fix: say "Couldn't get a
game. Try again." with a button when online.

**B5. Failed lookups shown as "not found".** Should fix, small. Steps: a room or `/c/` link while the server fails.
Proof: `s6-roomlink-500.webp`, `s6-challenge-500.webp`. Cause: `src/components/duel/JoinFromLink.tsx:52`,
`src/routes/c.$code.tsx:89-90`, `src/lib/duel/challenge.functions.ts:311`. Fix: an error state with Try again.

**B6. "Invariant failed" on Create a room.** Should fix, small. Steps: Rooms → Create a room while the server answers
500. Proof: `s6-room-500.webp`. Cause: `src/lib/home/useRoomStart.ts:76` shows the error's own message. Fix: map
unknown errors to "Couldn't make the room. Try again."

**B7. The app's Back leaves the app from a direct link.** Should fix, small. Steps: open `/settings` (or
`/leaderboards`, `/daily-board`, `/challenges`, `/terms`, `/tournament-rules`) from a link → tap Back → blank tab.
Proof: the route table in section 4 (`journeys-routes.ts`). Cause: these Backs call history back with no
"nothing behind me" check (compare Rooms, whose Back goes Home). Fix: one shared back helper that goes Home when there
is no app history.

**B8. A wrong sign-in code is called expired.** Should fix, small. Proof: `s3-signup-3.webp`. Cause: Supabase's
`otp_expired` (sent for both) maps to that line in `src/lib/account/auth.ts:39`. Fix: "That
code didn't work. Check it, or send a new one."

**B9. The sign-in warning promises the phone keeps its bests; it doesn't.** Should fix, small. Steps: as a guest play
a round → sign in to an account → the game's page shows "Best –", Home "No best yet". Proof: `s3-signin-guest-a.webp`,
`s3-signin-guest-c.webp`. Cause: bests come from the server per player since C1a; the warning's line predates it.
Fix: change the words (or show the guest's bests).

**B10. The Daily archive is a dead end while Plus is off.** Should fix, small. Every account reaching `/daily-archive`
(an old link, Plus's Shop row for testers) reads "That’s part of Joulz Plus." with no way to get it; its only control is
a back button labelled "Plus" (`router.history.back()`), which leaves the app when the page was opened from a link.
Proof: `s10-390-daily-archive.webp`. Cause: `src/routes/daily-archive.tsx:60, 113-116`. Fix: while
`PLUS_FOR_EVERYONE` is off, send non-members Home or say "Coming with Joulz Plus", and make the back go Home.

**B11. Rated play is off, but pages talk about it.** Should fix, small. "No ratings yet … once you've played rated
matches", "Rated wins 0 of 0", "See the Rating board". Proof: `s10-390-leaderboards.webp`, `s10-390-profile.webp`.
Fix: hide or reword while `RATED_PLAY_FOR_EVERYONE` is false.

**B12. Sign-up forgets where you were.** Should fix, medium. A reload on the inbox step goes back to the start (the
email sent is lost); a reload on username or birthday goes back to an empty email box; browser Back on username leaves
for Home. A second try with the same email after the reload stopped on the birthday step in one run (not pinned
down). Proof: `s3-signup-4.webp`, `s3-reload-*.webp`, `s3-back-username.webp`, `s3-signup-4b.webp`. Cause: the steps
live in component state only (`SignUpFlow.tsx`). Fix: keep the step and email in session storage and in history.

**B13. Badges' failure path is a skeleton for ever.** Should fix, small (part of B2). In this audit the page stayed a
skeleton because the app skips the call under automation; any real failure does the same.

**B14. F19: Back during a practice round doesn't leave it.** Should fix, small. Proof:
`s4-practice-back-midround.webp` (the address is `/practice`, the round still on screen). Cause:
`src/routes/practice.tsx:297-299` follows the URL for the page but not the round's stage. Fix: end the round (or ask)
when the URL leaves the game.

**B15. "Pattern, Practice" cut with "…" on the intro at 375 px.** Should fix (Joe's never-"…" rule), small. Proof:
`s1-home-375-01.webp`. Cause: the round intro's category line has `text-overflow: ellipsis`.

**B16. A Daily open in two tabs plays the same round twice, without a word.** Should fix, medium. Proof:
`s5-daily-tabB-continue.webp`, `s5-daily-tabA-after.webp`. Risk: an idle tab's time-out may land before the real run.

**B17. The worker's offline page doesn't come back by itself, and can loop.** Should fix, small. A page opened while
offline shows the worker's "You're offline … Go to Practice"; it stays after the signal returns, and on `/practice`
before any saved games its button opens itself. Proof: `s6-offline-practice.webp`, `s6-back-online.webp`. Cause:
`src/lib/offline/sw.template.js`'s fallback page. Fix: reload on `online`; send a page with no saved games somewhere
true.

**B18. Daily errors don't recover when the signal returns.** Nice, small. "Can't reach us. Check your signal and try
again." stays after the connection is back; Try again works. Proof: `s6-daily-online-again.webp`.

**B19. "‹ Play" back buttons.** Nice, small. The Daily's and Challenge a friend's back button says Play and goes Home.
Proof: `s1-daily-00.webp`, `s9-a-challenge.webp`. Cause: `src/routes/daily.tsx:366-373` (left from the old Play page).

**B20. A lost session quietly becomes a new guest.** Nice (Joe to judge on a phone), medium. Proof:
`s8-app-session-gone.webp`.

**B21. A full room says only "Room's full".** Nice, small. Read in `src/components/duel/JoinFromLink.tsx:186-194`.

**B22. The desktop rail's "Notifications" when notifications are off.** Nice, small. The rail always lists it
(`src/components/app/AppRail.tsx:170`); for an account outside the push testers it opened Settings at the top, with no
notifications group to scroll to (`src/routes/settings.tsx:18`).

**B23. Small reveal and name oddities.** Nice, small. "Challenge a friend" cut to "Challenge" at 390 px and offered
after 0 points (`s2-first-03.webp`); a nameless guest is "Player" in challenges and "Y" in the header.

**B24. Pull!'s reveal at 0 says "Finished".** Nice, small (`FINISH_ONLY_TYPES`). Proof: `s2-daily-puzzle-*`.

**B25. "Room" tab on a Daily's arcade reveal.** Nice, small. Proof: `s2-daily-arcade-04.webp`.

**B26. The worker's offline page uses a straight apostrophe.** Nice, small. `sw.template.js`'s fallback text.

## Ranked top 25

| # | Bug | How bad | Size | Picture |
| --- | --- | --- | --- | --- |
| 1 | B1 Daily and challenges refuse 15–16-letter names | blocker | small | `b-daily-longname.webp` |
| 2 | B2 Daily page skeleton for ever on a failed call | should fix (blocker on a bad signal) | small | `s6-daily-500.webp` |
| 3 | B5 Failed lookups shown as "not found" | should fix | small | `s6-roomlink-500.webp` |
| 4 | B4 F9 failed deal blames offline play | should fix | small | `s6-deal-fails-online.webp` |
| 5 | B7 App Back leaves the app from links | should fix | small | |
| 6 | B3 Terms before bad news, no way out | should fix | small | `strip-1-room-states.webp` |
| 7 | B6 "Invariant failed" | should fix | small | `s6-room-500.webp` |
| 8 | B14 F19 Back mid-round | should fix | small | `s4-practice-back-midround.webp` |
| 9 | B9 Sign-in warning promises bests stay | should fix | small | `s3-signin-guest-a.webp` |
| 10 | B8 Wrong code called expired | should fix | small | `s3-signup-3.webp` |
| 11 | B16 Daily in two tabs | should fix | medium | `s5-daily-tabB-continue.webp` |
| 12 | B12 Sign-up forgets its step | should fix | medium | `s3-signup-4.webp` |
| 13 | B15 "…" on the intro at 375 | should fix | small | `s1-home-375-01.webp` |
| 14 | B11 Rated play talked about while off | should fix | small | `s10-390-leaderboards.webp` |
| 15 | B10 Daily archive's dead Plus button | should fix | small | `s10-390-daily-archive.webp` |
| 16 | B17 Worker's offline page stuck / loops | should fix | small | `s6-back-online.webp` |
| 17 | B13 Badges skeleton on failure | should fix | small | |
| 18 | B18 Daily error doesn't recover by itself | nice | small | `s6-daily-online-again.webp` |
| 19 | B19 "‹ Play" back buttons | nice | small | `s1-daily-00.webp` |
| 20 | B20 Lost session becomes a new guest silently | nice | medium | `s8-app-session-gone.webp` |
| 21 | B23 Reveal and name oddities | nice | small | `s2-first-03.webp` |
| 22 | B22 Rail's Notifications with push off | nice | small | |
| 23 | B21 Full room has no next step | nice | small | |
| 24 | B24 Pull! "Finished" at 0 | nice | small | |
| 25 | B25 / B26 "Room" tab on a Daily, straight apostrophe | nice | small | `s2-daily-arcade-04.webp` |

## For Joe's phone

1. On joulz.uk, open `/daily` in a private tab several times until the prefilled name is 15–16 letters (for example
   "Radiant Star 61"); tap Play. Does it say "Can't reach us"? (B1 on the live database.)
2. Add Joulz to the Home Screen; open a room link and a Daily link from Messages: do they open in the app or Safari?
3. Leave the installed app unused for a week; open it: are you still the same guest with your games?
4. Turn on Airplane mode mid-Daily, finish the round, turn it off: does the round come back on Try again?
5. In the installed app, open Settings from a shared link and tap Back.
6. A room that's full (16 players): what does the 17th see?
7. The notifications ask, on player #0001 or #0002, after sending a friend request.
8. Sign-in code by email: does tapping the link in Mail open the app or Safari, and does the sign-in finish there?

## What wasn't covered

Inside rooms (the rooms lane), motion (the motion lane), real phones, a new build arriving while the app is open,
"Couldn't be confirmed" for a changed deal, blocking (friends-check covers it), an ended or already-played friend
challenge (`/challenge?code=` with a real code), and a full room with 16 players.

## Progress log (for a later session)

- Environment: `bun scripts/audit-dec-2026/journeys-env.ts` after a production build of main with
  `VITE_SUPABASE_URL=http://127.0.0.1:4494` and the harness's anon key. Room states and account names were read or set
  through psql on the env's socket.
- All twelve sections done in one pass. Raw JSON and logs were kept in the session's scratchpad only.
