# Would a stranger come back to Joulz?

**Hold the public invitation.** A friend can explain which button to press, who is in a room and what happens to a guest score. The app needs to answer those questions itself. My clearest example came on the very first tap. Ascend failed to load. Home then congratulated me on completing it and offered “Play again”.

I audited `claude/gameplay-batch-dec22` at `1ab3f9983` (browser run on `f5cc514be`, identical app and migrations). **Seen** means local Chromium at 375 × 667 or the initial HTML returned by the local app. I used the app’s first-game automation switch for the welcome, blocked external requests and deliberately kept the backend unavailable for failure checks. **Traced** means I followed the branch’s UI, server decisions or migrations. The steps below are reproduction cases, including cases for a disposable test environment. Days 2–10 are a walkthrough of return paths, not ten elapsed days of observation. I didn’t send mail or push, charge anyone, delete an account, interact with real players, inspect production configuration or test individual messaging apps. No claim about actual audience size, delivery rates or legal compliance follows from this review.

## The first ten days

| When | What I came to do | Where I could leave |
|---|---|---|
| First message | Work out whether this link is worth tapping | A challenge looks like the home page. A dead invitation can cost me the guided first game as well. |
| First minute | Play or join the person waiting | The front door offers Ascend, Blockzone and sign-in. A room code in another app is no help until I can get to Rooms. |
| First result | Pick a name and save my score | A name can be accepted here and refused later. Using an existing account and making a new one have very different consequences. |
| Days 2–3 | Return on another phone and compete | I need the right inbox. Compete has two closed attractions. The Daily is the strongest immediate alternative. |
| Days 4–6 | Invite people, compare scores and control contact | A forwarded room is treated as trusted company. A report, a local mute and an account block do different things. |
| Days 7–9 | Preserve a streak, check the week and spend rewards | UK rollover matters. A failed feed can look deserted. Shop, Pass and push depend on access, even for a regular player. |
| Day 10 | Recover, leave or change my mind | The guest has no visible return path. Deletion instructions omit the final action needed to keep an account. |

## Ranked findings

Order weighs likely exposure in this small beta and consequence together. **Wide** means a default or common journey, **group** a particular intent or condition, **narrow** a rarer failure or conflict. **Critical** means safety, privacy or lasting loss, **high** means blocked play or substantial damage to trust, **medium** means confusion with a way out. **Gated** describes exposure if opened, discounted in the order today. Paths below start in `src/` unless specified.

### 1 · Two different minimum ages — Wide · Critical · Seen and traced

Open `/terms`, then start a new email account with a test birthday making the applicant 16. The page says “You must be 18 or over to play the beta.” The server rejects under 13 and has an explicit teen path. The first practice game comes before either question. A teen can be asked to agree to terms that exclude them. Decide who can participate and apply the same answer before first play, invitations and account creation. Check ages 12, 13, 17 and 18 across all four doors.

Evidence in `components/beta/TermsScreen.tsx`, `lib/account/age.ts`, `lib/account/account.server.ts` (birthday validation), `routes/practice.tsx` and `components/beta/TermsGate.tsx`.

### 2 · No privacy page when asked for personal information — Wide · Critical · Seen and traced

From Continue with email, follow the terms link, then try `/privacy`. Chromium returned “Nothing here”. The terms list device ID, nicknames, scores, events, chat and crashes. They don’t explain the full birthday stored on a profile, email, inferred country, audience defaults, notification subscriptions, retention or the 30-day deletion process. Support email is present. The Privacy section in Friends controls social settings. Publish a readable notice and link it before the relevant choices. Include who operates the service, what others can see, recipients and how to exercise rights.

Evidence in `routes/terms.tsx`, `components/beta/TermsScreen.tsx`, `components/account/{SignUpFlow,AccountSettings}.tsx`, `lib/account/age.ts` and `lib/push/push.server.ts`.

### 3 · A code holder cannot go straight to Rooms — Wide · High · Seen

Open bare `/` on a clean online phone with a four-character code in hand. “Puzzle or arcade?” offers two games and Sign in. Fail the first deal while the browser still thinks it is online. “Couldn’t get your game” adds Try again. Neither state offers Home, Join or a guest skip. A working invitation URL avoids this, but a spoken code does not. Put Join and a skip on the choice and keep them on failure.

Evidence in `lib/firstOpen.ts`, `routes/__root.tsx` and `components/welcome/WelcomeChoice.tsx`.

### 4 · Saving as a returning player can strand guest progress — Group · Critical · Traced

Play as a guest, tap Save your progress and use an address with an existing player. Compare a fresh address, which links the guest. The existing-account warning says “This phone’s guest games stay here”. Continue and sign out. The app remembers an ID, but I found no player-facing way to resume that guest session. If the progress lookup throws, the flow can go straight to the inbox without the warning. This is a loss of access risk, not evidence of erased rows.

Explain the fork before sending mail. If history cannot be checked, say so. Offer to keep playing as this guest or save under a new address. Verify rooms, bests, stars and queued offline rounds separately after both paths. See `components/account/SignUpFlow.tsx` (sendEmail, loadProgress, warn), `lib/account/auth.ts` (rememberLeftGuest, leftGuests) and `lib/account/devicePerson.ts`.

### 5 · A forwarded room link turns strangers into trusted chat partners — Group · Critical · Traced

In an isolated lobby, have an invited player forward the link to another test guest. Before the host locks it, compare that guest’s composer with a guest in Ranked. Private rooms allow typed chat for everyone, including teens. The word filter does not establish who knows whom or prevent unwelcome personal questions. Ranked restricts strangers more carefully. Locks, host controls, reporting and mute help after contact. Warn that anyone with the link may join, expose lock or approval at creation and default unfamiliar company to quick phrases until trust is established.

Evidence in `lib/safety/chatPolicy.ts`, `lib/duel/chatAudience.server.ts`, `components/duel/{RoomLobby,RoomChat}.tsx`.

### 6 · Home says a failed game is complete — Wide · High · Seen and traced

Choose Puzzle, let the deal fail and reopen Home on the same device. I reached it via the closed Shop route. Home showed “First game complete”, “Ascend”, “No best yet” and “Play again”. A single recent type also stays a single type after repeated plays. Record a completion only on a finished round. Until then offer “Try Ascend”.

See `routes/practice.tsx` (notePracticePlayed before the deal completes), `routes/index.tsx` (recent.length === 1) and `components/home/PlayerBanner.tsx`.

### 7 · The invitation consumes the welcome even if it fails — Wide · High · Traced

In a fresh browser open an expired `/duel/…`, a missing `/c/…` or even `/terms` first. Follow Home, close and reopen. A non-front-door visit writes the finished welcome mark before the destination succeeds. Home still has a quick game but the guided choice is gone. Keep the invitation first. Offer the introduction on return until someone actually plays or explicitly skips it.

See `lib/firstOpen.ts` (decideWelcome), `components/duel/JoinFromLink.tsx` and `routes/c.$code.tsx`.

### 8 · Returning players must remember the right inbox — Group · High · Seen and traced

On a new phone choose Sign in. Email is the only enabled route. Try a different address you own. A new address moves to choosing a username and birthday, so someone who expected their old name can start a second identity. The inbox offers a link, six-digit code, resend and a different email. There is no equivalent of “I can’t access that inbox” or obvious account help there. Explain the new-account transition, show how to find prior Joulz mail and offer a support path with clear recovery limits. A password reset would be irrelevant.

See `config/accountConfig.ts`, `components/account/SignUpFlow.tsx` (no-account and inbox) and `lib/account/signUpDraft.ts` (same tab, 30 minutes).

### 9 · Deletion can continue after the advertised rescue step — Narrow · Critical · Traced

On a disposable account read both Settings confirmations and the scheduled date. They say to sign back in within 30 days to keep it. Return by email, then leave the pending-deletion screen without tapping **Keep my account**. The cancellation call belongs to that extra button. A player following the earlier instructions can still lose the account. Spell out both steps everywhere, show the deadline and confirm cancellation after it succeeds. Also distinguish a failed cancellation request from a success.

See `components/account/AccountSettings.tsx` (AccountDeleted), `components/account/SignUpFlow.tsx` (deleting) and `lib/account/account.server.ts` (cancel deletion).

### 10 · Compete offers two closed doors — Wide · High · Seen and traced

Open Compete as a brand-new guest or ordinary non-tester with nobody online. **There is no Ranked queue for this player.** The first panel reads “RANKED PLAY · Opens soon” with a useful Daily button. Tournaments also says it opens soon, mentioning coins and trophies. No public games are scheduled in this tree. The Rating board below can ask people to play matches they cannot enter. Lead with today’s playable competition, show the Daily board first and fold the previews together. A genuine empty board should explain when a score will count.

See `routes/tournaments.tsx`, `components/leaderboards/LeaderboardScreens.tsx` and `config/{ratedConfig,tournamentConfig,publicGames}.ts`.

### 11 · A shared preview doesn’t explain the challenge — Wide · Medium · Seen

Compare initial HTML before JavaScript for these links. The supplied PNG exists and is 1200 × 630. All four give crawlers the same image and `og:url` of `https://joulz.uk/`. A service that groups on that field may collapse different invitations. The actual tapped URL still matters.

| Path | Open Graph title | Twitter card |
|---|---|---|
| / | Joulz — Live skill games with friends | summary |
| /duel/ABCD | Join a Joulz room | summary |
| /c/ABCD | Joulz | summary_large_image |
| /daily | Joulz | summary_large_image |

Give challenges and the Daily distinct, safe, server-rendered descriptions, including whether a friend must be online. Keep private names, scores and codes out of public artwork. Check a fresh share in two real messaging apps for cropping, caching and the destination. See `lib/brand.ts`, `routes/__root.tsx` and the route heads.

### 12 · “Every phone” becomes “No games yet” — Group · High · Traced

Finish a room on phone A. On B sign into the same account and open You → Recent matches. The account pitch promises games on every phone. This list reads device history, so it can say “No games yet” to a returning player. Completing only Practice or the Daily can also leave it empty. Label it “Rooms finished on this phone”, explain what does sync and send the empty action to Rooms.

See `components/account/SignUpFlow.tsx`, `routes/profile.tsx` and `lib/duel/deviceHistory.ts`.

### 13 · Terms work differently depending on how I arrive — Group · High · Traced

Compare first Create on Home or Join in Rooms with Join from a link and first Daily Play. The former render TermsScreen with only I agree. The latter have a decline path. A single-game challenge records agreement at Play, before the start request succeeds. On a shared phone the next person can inherit the versioned device agreement. Provide a consistent way back without agreeing, show eligibility in the short line and distinguish viewing a policy from actively accepting it.

See `routes/{index,rooms,daily,c.$code}.tsx`, `components/beta/{TermsScreen,TermsGate,useTermsFirst}.tsx` and `lib/beta/terms.ts`.

### 14 · Reports can silence the wrong person — Narrow · High · Traced

Review a synthetic moderation case with several independent-looking complaints about an innocent name. The automatic day-long chat restriction counts distinct reporters of name or chat misconduct. Repeats from one person are discounted, but agreement among friends is not independent corroboration. A name dispute can remove speech without a chat offence. The muted notice gives a duration but lacks the ban notice’s support path. Separate name review from chat restrictions, review coordinated complaints and put an appeal action on the notice. Never test this on public players.

See `supabase/migrations/20261110150000_moderation.sql` (file_room_report), `lib/duel/chat.functions.ts` and `lib/safety/reports.ts`.

### 15 · A kept name can be refused later or mistaken for someone else — Group · High · Traced

After the first result enter the reserved name “Joulz”. The welcome cleans and saves locally. Room creation applies the server’s stronger checks and can refuse it with alternatives. Now compare a harmless guest name with the same text as a test account in another room. Guest checks establish acceptable text, not ownership. Chat uses the sender name and a small card. Don’t rely on a nickname as proof of identity. Preview the public label, check it before “Keep”, and distinguish guests consistently on chat, results and invitations.

See `components/welcome/WelcomeName.tsx`, `lib/names/{names.server,reserved}.ts`, `lib/duel/duel.functions.ts` and `components/duel/RoomChat.tsx`.

### 16 · A local mute can feel like permanent protection — Narrow · High · Traced

Tap a message, mute the sender, then compare another device with the same account. The local list filters messages and reactions on this phone. The Friends card has separate block and report actions. Reporting a lobby name is behind the name itself. The reasons cover abusive chat, an offensive name and cheating, leaving impersonation or unwanted contact ambiguous. Say what each action stops and where. Offer report plus immediate protection in one visible menu, with a way to report repeated contact after a room ends.

See `lib/duel/useRoomChat.ts`, `components/duel/{RoomChat,RoomLobby,ReportSheet}.tsx`, `components/friends/FriendsScreens.tsx` and `lib/safety/reports.ts`.

### 17 · The eight-second offer can become an indefinite search — Gated, wide · High · Traced

Use an eligible new tester, best of three, Mixed. With no live placement partner, the radar promises a labelled recording after eight seconds. With an eligible beginner recording it can deliver one. With an empty or exhausted pool the server returns searching with no recording. The radar correctly changes to “Longer than usual … Still looking.” Cancel remains. There is no upper bound or playable alternative on that screen. Try Puzzles and Arcade separately because eligible pools differ. Make the initial promise conditional, then offer an unranked warm-up, Daily or explicit continued search. Explain that cancelling an unmatched search costs nothing.

See `config/matchmakingConfig.ts`, `lib/rated/{matchmaking,rated.server,w3Binding}.ts` (pollQueue, makeRecordedMatch, search) and `components/rated/SearchRadar.tsx`.

### 18 · A lost Ranked connection looks like a quiet queue — Gated, group · High · Traced

In a test session interrupt polling after a successful join while the browser stays online. Failures become null and the loop continues. The radar extrapolates elapsed time. The person waiting cannot tell whether anyone is still looking. Separately interrupt a saved match report fetch. “No report” also covers a failed read. Show last confirmed status, reconnect and retry. Reconcile active matches before asking someone to queue again.

See `lib/rated/w3Binding.ts`, `components/rated/SearchRadar.tsx` and `routes/match-report.tsx`.

### 19 · An opt-out can appear saved when it failed — Gated, group · Critical · Traced

Only the two configured testers get the push controls here. With a subscribed test device, turn All notifications off while the settings write fails, then reopen. The optimistic switch stays changed on failure. Failed reads leave defaults visible. The server may still use the previous preference. Show pending and failed states, restore the last confirmed value and offer retry. Verify on two devices, including sign-out and a denied browser permission.

See `config/pushConfig.ts` and `components/push/NotificationSettings.tsx` (initial read and change).

### 20 · Enabling one alert can revive other alerts — Gated, group · High · Traced

With several categories saved on, disable All notifications. The categories look off. Turn one back on. The change also sets the master on, so other saved categories can reappear enabled. Disable those controls until the player deliberately reactivates the master, or show exactly what will resume. Keep the existing distinction between “On this phone” and account settings, and the iPhone Home Screen guidance.

See `components/push/NotificationSettings.tsx` (PUSH_EVENTS loop). Also try a tournament reminder with a failed save. `routes/tournaments.tsx` catches the failure and refreshes without explaining it.

### 21 · Zero coins lead to prices without a purchase — Gated, wide · High · Traced

Start an adult non-tester with zero coins in a staging configuration where the shop is open to everyone. Open an unaffordable item or set and tap Get coins. The packs show pound prices as text. Only testers get buttons, explicitly for test purchases. Under-18s get an age message. A tester walkthrough alone misses the adult dead end. Show the shortfall and a reachable free reward with its requirements. Hide purchase prompts until a real checkout exists.

See `components/shop/{ItemCard,BundleSheet,ShopFront,CoinPacks}.tsx` and `config/shopConfig.ts`.

### 22 · Shop and Pass don’t explain why access differs — Gated, wide · Medium · Seen and traced

Today a non-tester’s direct `/shop` link silently returns Home, as seen locally. With the shop switch on, a guest refusal shares “Opening soon” with non-testers. With a live pass, check a zero-balance ordinary account. Free rewards depend on progress and claims, not buying coins. Premium says “Premium unlock coming soon” and references Plus. A tester can unlock it without payment. Distinguish sign-in, closed season and unavailable purchase. Lead with the next free reward, how many Joules remain and where to earn them. Give the Shop and Pass load errors a Try again button beside their instructions.

See `routes/shop.tsx`, `lib/shop/shop.server.ts`, `components/shop/ShopFront.tsx`, `components/pass/PassScreen.tsx` and `config/passConfig.ts`.

### 23 · Empty and stale social screens can look authoritative — Group · Medium · Seen and traced

Open Happening now with no session. I saw “Nothing happening yet” and a useful Play a game button. Now fail the first feed read for a signed-in test account. The same empty rendering can follow a failed request. With cached data, an old feed can remain instead. Load Friends successfully and fail its next one-minute refresh. Its error card only renders without an overview. Label stale data with the last successful refresh and offer retry before implying nobody is active.

See `lib/feed/useFeed.ts`, `routes/happening.tsx` and `components/friends/FriendsScreens.tsx`.

### 24 · The board tells me to retry without giving me the button — Group · Medium · Seen and traced

Fail Leaderboards on Compete and on `/leaderboards`. Both said to try again in a moment. The full board still said “Updated every few minutes”. Compare Daily with the same outage, which offers Try again and Back home. Put retry on the failed board, preserve the selected scope and show freshness only after a successful load.

See `components/leaderboards/LeaderboardScreens.tsx` (failed branches) and `routes/daily.tsx`.

### 25 · Deleting an account and clearing a phone have different results — Narrow · High · Traced

Compare Delete account, Sign out and Clear this phone. Sign-out can put room history and bests away locally under the returning player’s ID. The server cleanup replaces identifying fields in historical results and keeps detached reports. “Your account and its data are removed” does not explain those distinctions. The phone-wide clear also affects other people and unsent games, which its confirmation does warn about. Describe retained history, local records and how to remove only one person’s copy. Verify actual purge scheduling and a return after the deadline in staging.

See `lib/account/{devicePerson,accountApi}.ts`, `components/account/AccountSettings.tsx` and `supabase/migrations/20261110120000_accounts_profiles.sql` (forget_user).

## Other states checked

| Where and how | What to preserve or verify on a connected build |
|---|---|
| Rooms and invitations | **Seen** a four-slot code entry, guest display name and invitation instructions. A failed room lookup offered retry and Home. **Traced** locked, missing and already-started paths in JoinFromLink. Retest a host locking while the guest reads terms. |
| Challenge and Friends | **Seen** malformed `/c/ABCD` returned Challenge not found with Home. Friends as a guest explained the sign-in requirement. **Traced** distinct lookup failures in `routes/challenge.tsx`. Retest a valid expired challenge and a pending invitation across sign-in. |
| Practice and interrupted rooms | **Traced** online deal retry and saved offline deals in `routes/practice.tsx`, reconnect UI in `components/duel/ConnectionLost.tsx`. Compare first visit with no saved game against a returning offline phone. Verify the score after reconnection before promising sync. |
| Daily across days 2, 7 and 10 | **Traced** one go, UK midnight text, countdown, wake refresh and “Closed at midnight” in `routes/daily.tsx`. Try sleeping through rollover with unfinished rounds, a missed day and a second phone. Compare the account streak with the guest’s local record. |
| Safety under pressure | **Traced** name filtering, lobby reporting, host lock, local mute and report persistence. In disposable rooms check unwanted repeat invites after a block, repeated reactions, a host leaving, a player leaving during setup and a report sent just as the room closes. Verify the recipient’s experience and that innocent players retain their results. These are follow-up cases, not demonstrated bypasses. |

## The ten changes I would require before inviting outsiders

1. **Choose one age rule** and enforce it consistently at every entrance, including first practice and shared links (#1).
2. **Publish a privacy notice** that explains collection, visibility, retention and deletion before asking for personal details (#2, #25).
3. **Let a newcomer join or skip immediately**, even after a failed deal or dead invitation (#3, #7).
4. **Protect guest progress before switching identities**, including when the lookup fails. Name exactly what moves to another phone (#4, #12).
5. **Make forwarded rooms safe for unfamiliar players**, with visible admission controls and clear mute, block and report choices (#5, #16).
6. **Show a completed game only after a real finish** and a retry after a failed first deal (#6).
7. **Give returning players a recovery route** before a wrong email becomes another account (#8).
8. **Make deletion and cancellation unambiguous**, including the separate Keep my account action and confirmation (#9).
9. **Give a lone player something to play now.** Lead Compete with the Daily and require a bounded empty queue before opening Ranked (#10, #17, #18).
10. **Make the first share explain the invitation** and provide a consistent, reversible choice at the terms screen (#11, #13).
