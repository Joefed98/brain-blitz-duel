# History: Economy and accounts

> Moved word for word out of `CLAUDE.md` on 17 Dec 2026 (main a099c357). Accounts, sign-up, safety and moderation, coins and items, the shop, Joules and the pass, Plus, cosmetics and skins, friends, badges, stars and bests on accounts, practice challenges, push notifications.
> Dates and wording are the originals; nothing here has been updated since. Current rules live in `CLAUDE.md`.

- **Practice goals** (6 Nov 2026; device storage and presentation only, no stamps): mastery stars from the practice best
  (bronze 120, silver 160, gold 190; a star once earned is kept; "21 / 276 stars" under Practice's title, `Stars` on each
  row and the intro) and challenges (`src/lib/duel/practiceChallenges.ts`: two for each of 20 games, read only from a run's
  stored score and extra: an arcade standard part's reveal line, a standard puzzle's bonus or speed; `PracticeChallenges`
  with In progress / New / Done; rewards "Unlocks with your account"), one record under `duelz-practice-goals:v1`
  (`practiceGoals.ts`), updated by practice and the offline queue; a newly earned star rides the new-best moment as a
  short line. practice-goals-check (~1 s); shots `bun scripts/shots/practice-goals-shots.ts`.
- **Accounts backend** (10 Nov 2026, wave 1 train 1, `docs/accounts/README.md`; no gameplay, scoring, stamp or room
  flow change beyond the name check): an account is a `public.profiles` row on the device's own auth user
  (`supabase/migrations/20261110120000_accounts_profiles.sql`, **applied**). Sign-up links an email
  (`updateUser` + the 6-digit code, `verifyOtp` type `email_change`; Google through `linkIdentity`) to the guest's
  anonymous user, so the id and every row stay; signing in to an existing account on a phone with guest progress leaves
  the guest's rows on the guest id (`guestProgressFn` reports them). Server: `src/lib/account/account.server.ts` /
  `account.functions.ts`; phone plumbing `src/lib/account/auth.ts` (no screens); data `src/lib/data/profiles.server.ts`,
  `profileReads.ts`. RLS: own row only, updates to `colour` and `country` only; others see `public_profiles(uuid[])`
  (username, colour, player number, founding); a trigger holds date of birth, player number, founding and creation time
  (admin functions `accounts.admin_set_date_of_birth`, `accounts.admin_assign_player_one`, dashboard only, logged in
  `accounts.admin_log`). Player numbers from 2 (`profile_player_number_seq`), founding before 2027-01-26 00:00 UK
  (`accounts.is_founding`). Under 13: refused, nothing stored (`ageGate.ts` remembers on the phone 7 days); 13–17
  `accountAgeFlags`. **Names**: one module, `src/lib/names/` (`names.server.ts` checks, `reserved.ts` the one reserved
  list, `lookalike.ts`, `energyWords.ts`); usernames 3–16 `[A-Za-z0-9_]`, unique ignoring capitals, free change within 7
  days then every 90, released names held 30 days (`accounts.username_holds`); guest room names (16 code points, the
  shared `DISPLAY_NAME_MAX`, 14 before) refused on room create and join with three suggestions (`NameRefusedError`).
  Deletion: hidden at once, signed out everywhere, `accounts.run_daily_cleanup()` (pg_cron `account-cleanup` 03:41 UTC)
  removes it after 30 days, and guests (and half-finished sign-ups: email, no profile) 13 months after their last
  activity, through `accounts.forget_user` (rows re-keyed to a random id, names "Deleted player", the account's exact
  username scrubbed from `duels.tournament_history`, chat deleted, analytics `player_id` cleared); a brake (more than
  25 accounts or 500 guests due: nothing removed, a `cleanup_braked` line; `run_daily_cleanup(true)` by hand lifts it)
  and one `accounts.admin_log` line a run (approved by Joe, 10 Nov 2026). Switches
  `GOOGLE_SIGN_IN_ENABLED` / `APPLE_SIGN_IN_ENABLED` (`src/config/accountConfig.ts`) off. Events `sign_up_started`,
  `sign_up_completed`, `sign_in`, `sign_out`, `username_changed`, `account_deletion_requested`,
  `under_thirteen_refused` (`20261110120100_analytics_account_events.sql`). The harness's GoTrue stand-in serves
  `PUT /user`, `/otp`, `/verify`, `/logout` and `/admin/users/:id` (codes in `rest.mail`). accounts-check (~6 s, shard `e`, no
  browser).
- **First impressions** (wave 1, 10 Nov 2026; presentation and device storage only, no stamps, no server change;
  `docs/mockups/wave-1/README.md`): `EmptyState` (`@/design/components`, page and card layouts) with `Captain`
  (`@/design/art`: the approved `captain-joulz-ready` / `-win` SVGs, byte-for-byte copies in `public/art/`) on every
  empty list (Profile's Recent rooms and Your challenges, Tournaments' Your results and no public games), the
  not-found screens (`ErrorState`: the 404, room not found, challenge not found and an ended challenge link,
  `error_shown` code `challenge_ended`), the offline screen (`OfflineState`, "No signal"; OnlineOnly and the banner's
  behaviour unchanged) and the error boundary (`RouteErrorScreen` in `src/components/app/AppErrorScreen.tsx`:
  "That one’s on us", Refresh, Back home, `error_shown` code `page_error` or `chunk_load`, never the error's text).
  The first-open onboarding (`src/components/app/FirstOpen.tsx`, rules `src/lib/firstOpen.ts`) is behind
  `FIRST_OPEN_ONBOARDING` in `betaConfig.ts`, **false until wave 3** (off: nothing loads or is stored); on, a phone's
  first open on a tab page shows three swipeable screens once, Skip on each (`duelz-first-open:v1`). Wave 2's Friends
  and wave 4's Tournaments reuse `EmptyState`. first-impressions-check (~2 s, happy-dom) and
  first-impressions-screens-check (headless Chromium, ~4 min: 390×844, 375×667, desktop, iPhone 11 app); the screens
  are also in theme-check and no-wrap-check (`WAVE1_SCREENS` in `scripts/theme-screens.ts`, appended last).
- **Sign-up screens** (wave 1 train 2, 10 Nov 2026; `docs/accounts/README.md` "Sign-up screens", mockups S1–S6; no
  gameplay, scoring, stamp, timing or room-flow change): `/account` (`src/routes/account.tsx`) is a guest's sign-in and
  sign-up (`SignUpFlow`: sign in, email, inbox with the 6-digit code, username and all 32 colours with a live check and
  three suggestions, birthday with no age-limit text, welcome with "Founding Player #0042" and the approved badge
  `public/art/badges/founding-player.svg`, the sign-in warning from `guestProgressFn`, the under-13 message, the
  deletion cancel offer) or an account's Settings → Account (`AccountSettings`: username and when it may change,
  email, country, sign out, delete in two steps); Settings' first row opens it. "Save your progress"
  (rules `src/lib/account/saveProgress.ts`): the sheet after the first finished room, Daily or challenge, the pop-up once
  after the third if dismissed, never again; never over a round, its intro or reveal, or any result, podium, standings or
  share screen (Joe's decision): result screens only count the game (`FinishedGameCounter`, the prompt `pending` on the
  device) and the prompt shows on the next tab page, this visit or the next open (`SaveProgressSlot` in PhoneShell's
  `tabs`, `takePendingPrompt`); its three events go through
  `recordSaveProgressFn` (these three only, fixed words, `SAVE_PROGRESS_LIMIT`) after
  `20261110130000_analytics_save_progress_events.sql` (**applied**). `AccountGate` is the reusable
  "needs an account" gate for waves 2 and 4. Names: a signed-in player is seated under their username wherever a name
  is stored (`accountNameOf`, `src/lib/names/playerName.server.ts`: `insertPlayer`, `dailyStartFn`, the challenge
  calls), so lobby, standings, results, chat and share cards show it; guest name boxes take `GUEST_NAME_MAX` (16) and a
  refused name shows its three suggestions as chips. Account emails go only through `requestSignInEmailFn` /
  `requestSignUpEmailFn` (`requestEmailCode`, `src/lib/data/authEmail.server.ts`): 10 a network every 10 minutes
  (`IP_ACCOUNT_EMAIL_LIMIT`) and 5 an address every hour (`EMAIL_CODE_LIMIT`) through take_rate_limit, hashed keys
  only. The server-fn harness's `callServerFn` takes extra request headers (`cf-connecting-ip`). The server-fn harness's GoTrue stand-in also serves anonymous
  sign-in, token refresh and CORS for a browser. Checks: account-screens-check (~10 s, no browser),
  account-flow-check (Chromium, the whole email-code flow against the harness, ~3 min; since 30 Dec 2026 it and chat-report-check play a production build, `scripts/production-server.ts`: a dev server reached its 4 GB limit and stopped, about 2.4 GB of it the parse trees TanStack Start's import protection keeps), and
  `ACCOUNT_SCREENS` in `scripts/theme-screens.ts` (theme-check, no-wrap-check).
- **Safety** (wave 1 train 2, 10 Nov 2026, `docs/moderation.md`; no gameplay, scoring, stamp or room-flow change beyond
  refusing banned players and muted chat). *Bots*: Turnstile behind `TURNSTILE_SITE_KEY` (`src/config/safetyConfig.ts`,
  empty = off): guest creation and sign-in emails through Supabase Auth's own captcha (the phone sends `captchaToken`
  only while on), account sign-up's `completeSignUpFn` verified by our server (`src/lib/safety/turnstile.server.ts`,
  Worker secret `TURNSTILE_SECRET_KEY`); new guests 200 an hour per network through `take_rate_limit` in Auth's Before
  User Created hook (`public.before_user_created_guest_limit`, key = `addressKey`'s hash, purged after the hour;
  `NEW_GUEST_LIMIT`; fails open: no address or a failing count allows the guest and writes a `guest_limit_warning` line
  with the reason only). Other players' lobby names are buttons (celebrations-off.json re-recorded for that alone). *Chat*: rooms always type through the server's filter; `chatPolicy` (`src/lib/safety/chatPolicy.ts`)
  answers quick phrases for guests and under-18s where strangers meet (waves 3–4, `quickPhrases.ts`). *Reports*: two
  taps from a lobby name or a chat message (`ReportSheet`), `reportMessageFn` (reason optional) / `reportPlayerFn`,
  stored in `room_reports` with context through `insertRoomReport` → `file_room_report`; one per reporter per reported
  player per UK day counts. *Mute*: three different players' abusive-chat / offensive-name reports within 24 h mute
  chat and reactions 24 h (server-enforced, `CHAT_MUTED_MESSAGE`). *Joe*: schema `moderation` (unreachable from the
  API, the service role included): `report_queue`, `warn`, `force_rename`, `ban`, `unban`, `unmute`, `resolve`, every
  action in `moderation.actions` and a `moderation_action` event; banned players can't make or join rooms or chat
  (Practice keeps working); notices on open (`SafetyNotices`, skipped under automation unless
  `window.__DUELZ_ALLOW_SAFETY__`). *Retention*: `moderation.run_retention` (pg_cron `chat-retention`): chat after 90
  days unless reported, reports and actions after 2 years. Migrations `20261110150000_moderation.sql`,
  `20261110150100_chat_retention.sql`, `20261110150200_new_guest_limit.sql` (**applied**). The
  harness's GoTrue stand-in serves anonymous `POST /signup` with captcha (test secrets) and the hook (`rest.auth`).
  moderation-check (~5 s, shard `e`, PostgreSQL), moderation-ui-check (~3 s, happy-dom). The chat's message menu is drawn
  beside the chat sheet, a modal that turns pointer events off outside itself: the menu sets `pointer-events: auto`
  and the sheet's `ownLayers` keeps a tap there from closing it (fix-up after Joe's iPhone test: the reasons did nothing);
  chat-report-check (headless Chromium, ~2 min, `play21`) reports a message with a touch tap and a mouse click at
  390×844 and 375×667 through to a stored `room_reports` row.
- **Coins and items** (wave 2 train A, session A1, 10 Nov 2026, `docs/economy/README.md`; no gameplay, scoring, stamp
  or room-flow change; nothing paid, nothing shown): `public.catalogue_items` seeded from `docs/art/wave-2/catalogue.json`
  verbatim (110 items; `bun scripts/economy-catalogue-sql.ts` wrote `20261110160100_economy_catalogue.sql`; the table
  enforces shop-only prices by rarity, Legendary animated, exclusive = not from the shop; `public.catalogue_shop` is the one
  shop query), `public.coin_ledger` + `coin_wallets` (append-only lines, idempotency keys, the wallet locked per change so
  spends can't race below zero), consumables (`streak_freeze`, `ticket_score_attack`, `ticket_category_cup`), inventory,
  loadouts (`src/lib/economy/slots.ts` is the one slot config: 4 reaction slots) and the avatar builder's options
  (`public.avatar_options`: only each avatar's accent and scene background exist in docs/art/avatars/; features and
  accessories await Joe's lists). Accounts only; every new profile gets the 8 free card arts and the Plain frame (a trigger;
  existing accounts backfilled). No API role writes any of it: the server goes through the service-role `economy_*`
  functions (helpers `creditCoins`, `spendCoins`, `purchaseItem`, `grantItem`… in `src/lib/economy/economy.server.ts`,
  for later sessions), the phone through `economy.functions.ts` (`getCatalogue`, `getAvatarOptions`, `getMyWallet`,
  `getMyInventory`, `getMyLoadout`, `equip`, `setAvatar`, `getPublicCard`; types `src/lib/data/economy.ts`). Joe's tools
  in the unreachable `economy` schema (`grant_coins`, `adjust_coins`, `grant_item`, `remove_item`, `grant_consumable`,
  `account_summary`, logged in `economy.admin_log`). **A new reason is an INSERT into `public.economy_reasons` in a new
  migration.** Events `coins_credited`, `coins_spent`, `item_granted`, `item_equipped`. Migrations
  `20261110160000_economy.sql`, `20261110160100_economy_catalogue.sql` (**applied**). economy-check
  (~8 s, shard `e`, PostgreSQL), economy-neutral-check (~1 s: no scoring, grading, replay, matchmaking or timing code
  reaches an economy module).
- **Navigation and identity screens** (wave 2 train A, session A2, 10 Nov 2026; presentation, device storage and
  analytics only, no gameplay, scoring, stamp or room-flow change): *Five tabs*: `TABS` (`src/design/components/TabBar.tsx`)
  is Play · Practice · Tournaments · Shop · Profile; `tabsFor(shop)` draws the Shop only where the **Shop switch** is on
  (`src/config/shopConfig.ts`: `SHOP_TAB_ENABLED` false until Season 1; meanwhile only the testers on `shop.testers`
  see it, wave 2 D1, the one list; `useShopOn` in `src/lib/identity/shopSwitch.ts`, from the cached account at first paint); everyone else keeps
  today's four tabs (app-shell-check's four-tab assertions hold). `/shop` (`src/routes/shop.tsx`): Shop · Pass · Plus, the
  Shop part's Featured · Daily · Coins, each a calm "opening soon" card (no prices, items or countdown); a device the
  switch is off for is sent to Play. The header's coin counter (`CoinCounter`, also the desktop rail) shows an account's
  getMyWallet() balance where the switch is on, a tap opening Shop > Coins; never for guests. *The player card*
  (`src/design/identity/`, `PlayerCard`): the card art, frame and name colour drawn from the approved item sources
  (`docs/art/wave-2/items`) cut by `bun scripts/player-card-art.ts [--check]` into `playerCardArt.data.ts` (with the 32
  avatars from `docs/art/avatars/svg`, their main colour a template; Silkscreen self-hosted for Electric Orange); the pill
  shows the player number (#0001) or "Guest" until wave 3's rating; guests keep colour plus initial; new accounts start as
  Captain Joulz in their colour; ids unique per card; every motion stops under prefers-reduced-motion (the sources' own
  rules, scoped `.pcard`). **Re-run player-card-art.ts after an item's source changes.** *Profile*: the card, Customise
  card and "Your Joulz Rating arrives with rated play." (`src/components/identity/ProfileCard.tsx`) above the existing
  sections; no rating, mastery stars, practice challenges, badges, titles or trophy cabinet until their waves. A guest's
  Customise opens the save-your-progress sheet (`SaveProgressOffer`, no prompt record or prompt event). *Customise*
  (`src/routes/customise.tsx`, accounts only): Avatar (32 avatars, 32 colours, builder rows with a real choice, 10 gems
  locked, owned finishes / accessory item / special edition), Card (owned card arts, frames, name colours; locked ones say where they come from, shop items hidden
  while the switch is off; rules in `src/lib/identity/customise.ts`), Badges and title (empty until C2); Save goes through
  A1's equip() / setAvatar(), a refusal shows A1's message and leaves the card as it was. **All server access goes through
  `src/lib/identity/backend.ts`** (A1's calls, `{ data }` arguments, fitted by `normalise*`; bound in `a1Binding.ts` to
  `src/lib/economy/economy.functions.ts`). The avatar builder's accent, feature, accessory and background rows draw only
  where getAvatarOptions gives an avatar more than one choice (`optionRows`; none today: one accent and background each,
  no features or accessories in docs/art/avatars). Events `profile_viewed`, `customise_opened`,
  `equip_refused` (slot, reason) through `recordIdentityEventFn` (`IDENTITY_EVENT_LIMIT`), migration
  `20261110200000_analytics_identity_events.sql` (**applied**; it adds to the list it reads from the
  table). Checks: identity-screens-check (~5 s, happy-dom, A1 stood in by `setIdentityBackend`) and identity-motion-check
  (headless Chromium: every item against its approved PNG, no animation under reduced motion).
- **Game skins and world themes** (wave 2 E1, 11 Nov 2026, `docs/skins.md`; display only, no stamps, no gameplay,
  deal or scoring change): the 20 game skins, 3 card backs and 4 world themes of `docs/art/wave-2/items/game-skin/`,
  `card-back/` and `world-theme/` in Cue Ball, Crazy Golf, Curl Champ, Apex, Top Bins and Full House (Free Cell has no
  skins: its deal is face up). `src/lib/arcade/skins/` (`look.ts`:
  `GameLook`, `NO_LOOK`, the ids, the 3:1 contrast helpers; `motion.renderer.ts`: `skinTime()`, still under Reduce
  Motion, the only Reduce Motion read; one `<game>.skins.ts`
  each, `ballArt.ts` for the round balls). Each renderer takes an optional look on its public draw calls for the length
  of the call only, so replays, reveals, demos, tiles and ghosts draw the default; scenes come from `…SceneFor(look)`.
  The live stages alone pass the player's own equipped look (`src/lib/skins/equipped.ts` `useGameLookRef`, fed by
  `src/lib/identity/gameLooks.ts` from A1's loadout through the identity backend's `gameLooks`). *Card backs* (Joe, 11
  Nov 2026): one account slot `card-back` (ids `card-back.royal-damask`, `.holo-foil`, `.neon`; `CARD_BACK_IDS`,
  `CARD_BACK_GAMES`), drawn on Full House's deck behind Next card; migration `20261112090000_card_back_slot.sql` moved
  the three Free Cell skins with their owners and loadouts (old ids in `public.catalogue_renamed`, never re-inserted).
  *Replays and ghosts*: each result stores its player's equipped look (`round_results.look`, `async_results.look`,
  filled by database triggers from the loadout, never by the phone; `20261112090100_result_looks.sql`; Play again's
  archive keeps it, `20261112090200_archive_result_look.sql`); replays draw
  the player's skin and back in the viewer's own world (`lookFromStored`, `playerLookIn`), Apex's ghosts their owners'
  paints (`roomGameLooksFn` → `room_game_looks`, `setRaceGhostSkins`). Nothing grades, scores, ranks or deals from a
  look. Checks: skins-default-check (56 frames identical to digests recorded on main before the hook,
  `scripts/fixtures/skins-default-frames.json`, never re-record), skins-check (catalogue, renders, contrast, sizes,
  Reduce Motion, ownership, Full House's deck against `scripts/fixtures/skins-deck-frames.json`, recorded on main),
  skins-replay-check (28 recorded runs in every look, identical scores; `scripts/fixtures/skins-replay-runs.json`),
  skins-db-check (the two migrations and the ghost function on a local PostgreSQL, shard `e`). **A change to one of these renderers must keep
  skins-default-check green; a new skin goes in look.ts's ids and its game's `.skins.ts`.** *Equipping* (12 Nov 2026): Customise's
  **Games** tab (card back, then each game's skin and world theme; owned items only, the default first, pictures from
  `public/looks/`, `bun scripts/look-previews.ts [--check]`; saved through A1's `equip()`, `saveSlot`'s `EquipSlot`);
  the stages' look source now reads `normaliseLoadout(…).gameLooks` (it read a field A1 never sends, so live games drew
  the default until then). customise-looks-check (happy-dom) and customise-looks-db-check (PostgreSQL, shard `e`).
- **Phone notifications** (wave 2 train B, session B2, 11 Nov 2026, `docs/push-notifications.md`; no gameplay, scoring,
  stamp, timing or room-flow change): standard web push with Joulz's own VAPID keys, no package (RFC 8291 / 8292 in
  WebCrypto, `src/lib/push/webPush.server.ts`). **Off until Joe sets `PUSH_PUBLIC_KEY`** (`src/config/pushConfig.ts`) and the
  Worker secret `VAPID_PRIVATE_KEY`: nothing asks, subscribes or sends, and no settings panel shows. Six events
  (`PUSH_EVENTS` in `src/lib/push/rules.ts`), decided and sent only in `notify.server.ts`: friend request, friend accepted,
  friend challenge and room invite from B1's `friend_events` (`dispatchFriendEvents`, each claimed once through
  `push_claim_friend_events`; run right after B1's change, `notifySoon` in friends.server.ts, and every 5 minutes),
  tournament starting (exists; nothing sends it until wave 4) and the Daily streak reminder (19:00–20:59 UK, C2's
  `dailyStreakFor` streak ≥ 1 with today's Daily not played). Schedules are the Worker's own **Cron Triggers**: nitro
  scheduled tasks in `vite.config.ts` (`src/lib/push/tasks/`, `*/5 * * * *` friend sweep, `41 * * * *` reminder), written
  into wrangler.json's `triggers.crons` by the build. A switch per event under a master switch (Settings → Notifications),
  at most 3 a day (room invites apart), none 22:00–08:00 on the device's clock (its IANA zone, sent on subscribe and each
  open) except a fresh room invite; held-back ones are dropped. The ask: never on first open, at a useful moment
  (`notePushMoment`: a friend request sent or waiting, a finished Daily), on the next tab page (`NotificationAskSlot`), 30
  days after a decline; an iPhone in Safari gets the Home Screen how-to. Accounts only (rows hang off `profiles`); sign-out
  removes the device (`forgetPushOnSignOut`), a 404/410 from the push service removes it, a deletion request removes all.
  The `push` / `notificationclick` listeners (`src/lib/push/sw.push.js`) are appended to the offline worker by swPlugin; the
  offline worker itself is unchanged. Migration `20261112060000_push_notifications.sql` (after C2's and B1's; **not applied
  until merged**). Events `notification_opt_in`, `notification_sent`, `notification_opened`. push-notifications-check (~5 s,
  shard `e`). **On for testers only since 11 Nov 2026**: `PUSH_PUBLIC_KEY` set, the secret `VAPID_PRIVATE_KEY` added;
  while `PUSH_FOR_EVERYONE` is false only player numbers in `PUSH_TESTERS` (`[1, 2]`) get the ask and the panel, the
  server refuses anyone else's subscription and sends to nobody else (`pushForPlayer`, `audience.server.ts`, from the
  player's own profile row); set `PUSH_FOR_EVERYONE` to true to open it to every account (guests never).
  push-testers-check (~5 s, shard `e`).
- **Friends** (wave 2 train B, session B1, 11 Nov 2026, `docs/friends.md`; no gameplay, scoring, stamp or room-flow
  change beyond Invite to room): accounts only (`/friends`, `src/routes/friends.tsx`, screens
  `src/components/friends/FriendsScreens.tsx`; Profile's Friends button carries the waiting-requests badge, a guest gets
  the save-your-progress sheet). Migration `20261111230000_friends.sql` (**not applied until merged**): friendships,
  requests (phones never read a status, so a decline is never told), blocks, invite links, "Show when I'm online"
  (null = on for adults, off for under-18s), presence (the app's heartbeat, `FriendsPresence` in the root, accounts
  only) and `friend_events`, the outbox B2 turns into phone notifications (`friend_request_received`,
  `friend_request_accepted`, `friend_challenge_received`, `room_invite_received`); every rule also in SQL on
  service-role functions (`friends_*`), through `src/lib/data/friends.server.ts` and `src/lib/friends/friends.server.ts`.
  Search is for adults and never returns an under-18 account; invite links work for everyone (a guest goes through
  sign-up first, the token kept as `duelz-friend-invite:v1`). Block removes the friendship and stops requests, invites,
  challenges, search, profiles and status both ways. Reports from a profile go through wave 1's `file_room_report` with
  no room (`room_reports.duel_id` now nullable). Limits: 20 requests an hour, 200 friends. Chat: `chatPolicy(context,
  player, { friends: true })` types for friends, under-18s included; strangers unchanged. Analytics `friend_request_sent`,
  `friend_added`, `friend_removed`, `friend_blocked` (`20261111230100_analytics_friend_events.sql`). The Friendly badge
  (5 friends) through C2's `awardBadge` when a friendship is made (`awardFriendly`). friends-check (~5 s,
  PostgreSQL, shard `e`), friends-ui-check (~3 s, happy-dom). Cards (11 Nov 2026, Joe's rule: a player's card, avatar and frame show wherever
  they appear): rows draw `MiniCard` (`@/design/identity`), a friend's profile their full `PlayerCard`, from the `look`
  the server adds for the whole list at once (`cardLooksFor`, 100 ids a read); blocked players and guests show no card.
  The Friends screens are in theme-check and no-wrap-check (`FRIENDS_SCREENS`), and no-wrap-check fails on a switch
  row whose text runs under its switch.
- **Badges, titles and the account rewards** (wave 2 train C, session C2, 11 Nov 2026, `docs/badges/README.md`; no
  gameplay, scoring, stamp or timing change): the 54 badges and their rules are Joe's approved catalogue,
  **`docs/badges/catalogue.md`**, in one list, `src/lib/badges/catalogue.ts` (with the 32 titles; seeded by
  `20261111220000_badges_titles.sql`, after C1a's `20261111101500` and C1b's `20261111130000`, **not applied until
  merged**). Each is `earnable` (16: a rule in
  `rules.server.ts` read from stored facts, `public.badge_facts` plus the Daily record, or Friendly, which B1 awards
  through `badge_award`; First Star, All-Rounder and Gem Hunter read C1a's stars and gems, also checked from C1a's
  `onCounted` hook; the challenge badges count C1b's completed challenges) or `waits` (38: rated play, all stars,
  Hard challenges, Daily boards, tournaments); only earnable ones can be awarded (`badge_award`, idempotent, a
  Legendary's 250 coins once, key `badge_reward:<slug>`). Practice counts only from C1a's fresh start
  (`practice_progress_start`). `settleAccountRewards` pays the 1,000-coin sign-up reward (key
  `signup_reward:<user id>`) and a Founding Player's badge, 250 and Founding frame, from `syncMyBadges` (after sign-up
  and on tab pages, retried on the next tab page after a failure, awaited by the coin counter; never inside
  `completeSignUpFn`); the migration backfills existing accounts under the same keys. One title (Rookie by default)
  and up to three earned badges on the card (`PlayerCard` `title` / `badges`); Profile's collection shows every badge
  with its rule and, locked, its progress ("4 of 7 days"); the badge-earned moment is drawn only on tab pages. The
  Daily streak is the server's (`dailyStreak.ts`, `dailyStreak.server.ts`, the device rule exactly; streak freezes used
  automatically for a covered gap, `daily_streak_freezes`), read by Profile, the Play tab, the aside and the Daily
  screens (`useDailyRecord`, the device's record until the server answers). Events `badge_earned`, `title_equipped`.
  badges-check (~15 s, shard `e`, PostgreSQL), badges-screens-check (~5 s, happy-dom). **A new badge rule**: a
  migration flipping its row, the catalogue and catalogue.md lines, a `BADGE_RULES` entry and an earn / miss test.
- **Stars and bests on accounts** (wave 2 train C, session C1a, 11 Nov 2026, `docs/practice-progress.md`; no gameplay,
  scoring, grading, stamp or timing change): every graded practice run's row in `practice_plays` also stores the
  server's own graded extra as `breakdown` (the same shape round_results.extra holds) and its `level` (NULL = Classic;
  every run is Classic until wave 3.5), written in `gradePracticeRun` through `recordPracticePlay`'s progress input
  (`insertPracticePlayWithBreakdown`), then counted once by `public.practice_record_play(play id)` into
  `public.practice_progress` (per player, game and level: the best, and the star for 175+ on Easy, Classic or Hard;
  Expert's crown is wave 3.5; a star once earned is kept). Never counted: the intro example, a run the server replay
  flagged, a play with no player and any run graded before the fresh start (`public.practice_progress_start`, the
  migration's own moment; nothing is deleted). Rules in `src/lib/practice/progressRules.ts` (`STAR_SCORE` 175,
  `STAR_TOTAL_MAX` 276, `GEM_THRESHOLDS`: Amber 10 … Diamond 250, the same in the migration). Gems: the star total
  unlocks A1's `gem_unlocks` (accounts only; a guest's stars unlock them on sign-up through the profile trigger), so
  setAvatar accepts unlocked gems and refuses locked ones; Customise's picker shows "Unlocks at N stars" on locked
  ones. The grade answers `progress` (`PracticeRunProgress`); the phone reads the player's view through
  `getMyPracticeProgressFn` (`src/lib/practice/progress.functions.ts`) into memory only (`useProgress.ts`, refetched
  when the player changes), so Practice's rows and total, the intro, the reveal's best and "Star earned", Profile's
  Mastery stars and Practice bests and the Play tab's Warm up are the same on every device; offline runs count once
  `practiceGradeQueuedFn` grades them. The device's old bests and goals record are cleared once (`deviceFreshStart.ts`,
  `duelz-practice-fresh:v1`); the old 120 / 160 / 190 module (`practiceGoals.ts`) stays, unused for stars; the
  challenge ticks stay on the device until C1b. A one-time note ("Stars and challenges have had a refresh…", once
  per player and only to players who existed before the fresh start, `practice_refresh_note_due`). Practice's footer:
  accounts "Stars and bests are saved to your account.", guests "Save your progress to keep your stars on any phone"
  (the save-your-progress sheet). A display-only copy of the server's last answer (`progressCache.ts`,
  `duelz-practice-view:v1`, under the session's auth id) shows stars and bests when Practice opens offline after a
  restart, until the server answers; never sent or trusted (progress-cache-check). Practice packs: 100 an hour per
  network (`IP_PRACTICE_PACK_LIMIT`, 20 before 11 Nov 2026). Events `star_earned`, `best_set` (game, props.level) and
  `gem_unlocked` (props.gem), no mode. No API role writes any of it, the service role included (only the functions).
  Migration `20261111101500_practice_progress.sql` (**not applied until merged**). practice-progress-check (~15 s,
  PostgreSQL, no browser); offline-check's production server runs on the server-fn harness's PostgreSQL and REST
  stand-in (each browser context its own guest and network address), proving only confirmed runs count.
- **Practice challenges** (wave 2 train C, session C1b, 11 Nov 2026; `docs/challenges/catalogue.md`, the live catalogue,
  written by `bun scripts/challenge-catalogue-doc.ts [--check]`; no gameplay, scoring, stamp, timing or deal change): 261
  challenges over the 92 active games in one data file, `src/lib/duel/practiceChallenges.data.ts` (217 Classic live;
  30 Hard and 14 Expert switched off until wave 3.5 deals levels, `LIVE_CHALLENGE_LEVELS`). The one checker,
  `evaluateChallenge` (`practiceChallenges.ts`), reads only the server's graded result (score, isCorrect, reactionAvgMs,
  the stored extra, its reveal lines and tiles); `src/lib/challenges/challenges.server.ts` runs it in practice's
  grading on each play C1a counts (`gradePracticeRun`'s `onCounted`, online and synced offline runs, read back from
  the play's stored `breakdown` and `level` by `readPracticePlayBreakdown`; never the intro example, a flagged run, a
  play before the fresh start, rooms, the Daily or friend challenges) and stores each player's best value and completion in `public.practice_challenge_progress` (guests too),
  written only by the service-role `challenge_record` / `challenge_pay_due` / `challenge_first_run`
  (`supabase/migrations/20261111130000_practice_challenges.sql`, **not applied until merged**; data layer
  `src/lib/data/practiceChallenges.server.ts`). 17 Classic pay 100 coins (13 Hard 100 and 9 Expert 250 once live)
  through A1's ledger, reason `challenge_reward`, key `challenge_reward:<id>`, once per account, and only on the player's
  first graded run of that deal (`public.practice_challenge_deals`, the sealed token's SHA-256, `challenge_first_run`;
  a retry can still complete challenges that pay nothing; no key fails closed); a guest's are paid at sign-up
  (`completeSignUpFn`), or the next graded run or list read. The other 222 show no reward; the list says "Every
  challenge counts towards your Challenger badges." (Joe, 11 Nov 2026). The list (`PracticeChallenges`, done from the server
  alone, `getMyChallengesFn`, `useServerChallenges`), Profile's section (`ProfileChallenges`) and the small completion
  moment (`ChallengeMoments`, queued on the device, drawn only on the Practice list, never over a round, reveal or
  result). Six stored facts (display data only, grade.ts): Heave `goldHome` and Spacewalk `closeCalls`, `noStop` /
  `streakPts` were already stored; added Slice `goldenSliced` / `goldenDealt` (sliceRev 11+), Meteor `goldStars` /
  `goldStarsDealt` (snakeRev 12) and Five Hands `bestColumnPoints` (fiveHandsRev 3, `fiveHandsBestColumnPoints` in
  cards.ts). Event `challenge_completed`. Checks: practice-goals-check (the catalogue, and section 7: every number in
  every goal against the live game, `scripts/practice-challenge-numbers.ts`), practice-challenges-check (~40 s, shard
  `e`: real graded runs `scripts/fixtures/practice-challenges-runs.json.gz` by `practice-challenges-record.ts`, meets
  and falls short for all 261, speed goals against the grader, the facts, coins and roles on PostgreSQL) and
  practice-challenge-fit-check (headless Chromium: every goal whole at 320 and 375 px). **A retune that moves a goal's
  number fails practice-goals-check: change the goal's text and number in the data file and re-run the doc script.**
- **Friends** (wave 2 train B, session B1, 11 Nov 2026, `docs/friends.md`; no gameplay, scoring, stamp or room-flow
  change beyond Invite to room): accounts only (`/friends`, `src/routes/friends.tsx`, screens
  `src/components/friends/FriendsScreens.tsx`; Profile's Friends button carries the waiting-requests badge, a guest gets
  the save-your-progress sheet). Migration `20261111230000_friends.sql` (**not applied until merged**): friendships,
  requests (phones never read a status, so a decline is never told), blocks, invite links, "Show when I'm online"
  (null = on for adults, off for under-18s), presence (the app's heartbeat, `FriendsPresence` in the root, accounts
  only) and `friend_events`, the outbox B2 turns into phone notifications (`friend_request_received`,
  `friend_request_accepted`, `friend_challenge_received`, `room_invite_received`); every rule also in SQL on
  service-role functions (`friends_*`), through `src/lib/data/friends.server.ts` and `src/lib/friends/friends.server.ts`.
  Search is for adults and never returns an under-18 account; invite links work for everyone (a guest goes through
  sign-up first, the token kept as `duelz-friend-invite:v1`). Block removes the friendship and stops requests, invites,
  challenges, search, profiles and status both ways. Reports from a profile go through wave 1's `file_room_report` with
  no room (`room_reports.duel_id` now nullable). Limits: 20 requests an hour, 200 friends. Chat: `chatPolicy(context,
  player, { friends: true })` types for friends, under-18s included; strangers unchanged. Analytics `friend_request_sent`,
  `friend_added`, `friend_removed`, `friend_blocked` (`20261111230100_analytics_friend_events.sql`). friends-check (~5 s,
  PostgreSQL, shard `e`), friends-ui-check (~3 s, happy-dom).
- **The shop** (wave 2 train D, session D1, 11 Nov 2026, `docs/economy/shop.md`; no gameplay, scoring, stamp or timing
  change; nothing in it helps anyone win): testers only while `SHOP_TAB_ENABLED` is off, from ONE list, `shop.testers`
  (Joe's `shop.add_tester` / `remove_tester` / `list_testers`, logged in `shop.admin_log`; #0001 added by the migration
  and `shop.on_player_one`): the tab follows it (`shopStatusFn` → `knownTesters()` → `shopOnFor`) and every shop
  function refuses anyone else (`shopAccess` in `src/lib/shop/shop.server.ts`). The daily shop
  (`src/lib/shop/dailyShop.ts`, pure): four items a day chosen once at midnight UK and recorded in `public.shop_days`
  (slots Epic, Epic, Elite, Epic/Elite/Legendary; a Legendary two days a week; nothing within 7 days; shop items only;
  owners see the day's next unowned item). The Monday bundle: `src/lib/shop/bundles.ts` is the schedule as data
  (`BUNDLES`, `BUNDLE_SCHEDULE_START`: set it to Season 1's first Monday at launch; proposal
  `docs/economy/bundles-season-1.md`), recorded in `public.shop_weeks`, bought all or nothing through
  `public.shop_purchase_bundle` (one spend line per item). Items through A1's `economy_purchase_item`, each confirmation
  with a request id (the same purchase pays once). Coin prices only on cards; the £ value once, on the confirmation
  (`confirmLine` in `packs.ts`, the Starter pack's rate). Coin packs: tester "Test purchase" credits with reason
  `test_purchase` (`shop.remove_test_purchase` adds a reversing line); packs for 18+ on the web (`packAllowed`). The
  wishlist (`public.shop_wishlist`): an item hearted before and back today gets a notice (`ShopBackNotice`) and the Shop
  tab's only dot (`TabBar` `shopDot`). Item pictures `public/shop/<id>.webp` from `bun scripts/shop-previews.ts`
  (**re-run after an item's art changes**). Events `shop_viewed`, `item_bought`, `bundle_bought`, `pack_bought`,
  `wishlist_added`. Migrations `20261112120000_shop.sql`, `20261112120100_analytics_shop_events.sql` (**not applied
  until merged**). shop-check (~15 s, shard `e`, PostgreSQL); shots `bun scripts/shots/shop-shots.ts`
  (`docs/economy/shop-screenshots/`).
- **The Joules rework** (13 Nov 2026, Joe; `docs/economy/economy-design.md` "Joules and pacing", `docs/economy/pass.md`;
  no gameplay, scoring, stamp or timing change): rooms and Practice games pay no Joules (still read by `pass_activity`
  for the weekly challenges; `joulesRowsFor` sends nothing for them; old rows untouched); a Classic mastery star 150
  once (`STAR_JOULES_CLASSIC`; Easy 50 and Hard 250 provisional, not credited until confirmed in phase 3), a Practice
  challenge 100 on every level, the Dailies 200 each, weekly 750 / 1,000 / 1,500; a friend challenge's creator is paid
  for their own attempt only once another player has finished it (`20261116500000_joules_rework.sql`, which also adds
  `star` to `pass_joules.kind`); retired games (`RETIRED_TYPES`) count towards nothing (`countableActivity`). Pacing:
  `bun scripts/joules-pacing.ts`. pass-check proves it; the Pass screen is in theme-check and no-wrap-check at every size
  (`PASS_SCREENS`, `ThemeScreen.sizes`, `ALL_SIZES`).
- **The remaining cosmetics and Joulz Plus** (wave 2 train E, session E2, 13 Nov 2026, `docs/economy/plus.md`; no
  gameplay, scoring, stamp, timing or room-flow change): avatar finishes, the Neon Bolt and Neon Captain Joulz on every
  avatar drawing (`avatarMarkup` through `src/design/identity/cosmetics.ts`: the board's Captain Joulz versions split by
  `bun scripts/cosmetics-art.ts [--check]` into parts any avatar takes; `cosmeticsArt.data.ts`; **re-run it after an
  item's source changes**); reaction packs in room chat (the four reaction slots, emote code `<pack>#<n>`, the server's
  `allowReactionFn` adds only "equipped by the sender" to its rules; receivers show an emote only from a known owner,
  `src/lib/duel/roomReactions.ts`, `src/lib/cosmetics/cosmeticsStore.ts`); the winner's celebration and the top three's
  podium entrance on the final screen (`PodiumCelebrations`, a strip under the heading, 3 s then its still); tile
  styles on the player's own Practice tiles (`GameIcon` `tileStyle`). Others' choices come from
  `public.cosmetics_public` (`getPublicCosmeticsFn`); with nothing equipped every screen's markup is unchanged. Joulz
  Plus: test purchases only (testers, D1's `shop.testers`; `PLUS_FOR_EVERYONE` in `src/config/plusConfig.ts` off until
  Season 1), 200 coins and 2 streak freezes per membership month (reason `plus_monthly`; a test membership's
  `plus_test_monthly`, all taken back by `plus.remove_test_rewards`; `src/lib/plus/months.ts`, ledger keys
  `plus_monthly:` / `plus_freezes:<membership>:<month>`), the premium pass through D2's `grantPremiumTrack`
  (`src/lib/plus/passBinding.server.ts`, source `plus`), the Daily archive (`/daily-archive`, async rooms
  of kind `daily_archive`: never a board, the streak, a badge or Joules; C2's `badge_facts` and D2's `pass_activity`
  leave the kind out and, Joe 11 Nov 2026, any run the server flagged (extra.flagged: no badge, no Joules, nor the finish
  of a room or Daily holding one), copies proved against their sources by `bun scripts/plus-copies.ts`; archive plays' analytics
  carry `archive: true`), early access (`plus.mark_early_access`;
  `src/lib/plus/access.server.ts`, asked by the practice deal and packs), the PLUS chip (off by default). Joe's
  functions in the `plus` schema (`start_test`, `remove_test_purchase`, `remove_test_rewards`, `list_members`, `mark_early_access`,
  `clear_early_access`). Migrations `20261113200000_joulz_plus.sql`, `20261113200100_analytics_plus_events.sql`
  (**not applied until merged**). Events `plus_bought`, `plus_perk_granted`, `daily_archive_played`. Checks plus-check
  (PostgreSQL, shard `e`), cosmetics-art-check, cosmetics-screens-check (happy-dom), cosmetics-motion-check (Chromium).
- **The Season pass, Joules and weekly challenges** (wave 2 train D, session D2, 13 Nov 2026, `docs/economy/pass.md`; no
  gameplay, scoring, stamp, timing or room-flow change): Season 1 "Neon Circuit" for the shop's testers (`shop.testers`)
  until `PASS_FOR_EVERYONE` (`src/config/passConfig.ts`) is on; every pass function refuses guests and other accounts.
  Seasons (`public.pass_seasons`: `s1`, no dates yet, and the testers' `test`) get their dates only from Joe's `pass.*`
  functions (`set_season_dates`, `end_season`, `start_test_season`, `reset_test_season`, `end_test_season`,
  `remove_test_purchase`, all logged in `pass.admin_log`). **Joules are worked out from stored results only**: each read
  of the pass credits the stored play since the account's start in the season (`public.pass_activity`: room rounds live
  and archived, room finishes, the Dailies, friend challenges without copied room attempts, C1a's counted Practice runs,
  C1b's completions) once per source event through `public.pass_credit_joules`, which applies Practice's 200, the first
  five challenges and the 4,000 soft cap per UK day under a lock (`joules.ts` mirrors the arithmetic). 1,000 a level, 60
  levels; both tracks in `rewards.ts` (pass-check proves them against economy-design.md and catalogue.json); claims pay
  through A1's helpers under `pass:<season>:<epoch>:<track>:<level>`; the two pass titles go to
  `public.pass_title_unlocks` and are equippable once unlocked (rows of `public.titles` after the 32; badges-check counts
  34, Joe's approval of 11 Nov 2026). The testers' season pays coins and consumables as `test_pass_reward`;
  `pass.remove_test_season_rewards` takes every test-season reward back in one call. Rewards show their real pictures
  (CardPiece / NamePiece for card arts, frames and name colours; the rest `scripts/shop-previews.ts`, extended to pass
  items). Day limits and the cap count by the UK day of the play, not of the credit. Premium:
  a tester's test purchase (`source 'test'`), and `grantPremiumTrack` in `pass.server.ts` for E2's Plus. Weekly
  challenges (`weekly.ts`): three each Monday from the doc's 45 less the R and tournament ones, three categories a week,
  recorded in `public.pass_weeks`. Screens: the Shop tab's Pass part (`PassScreen`), the Play tab's `PassHomeCard`
  (last on the page), `JoulesLine` on results (renders nothing where the pass is off), `PassLevelNotice` above the tab
  bar. `window.__DUELZ_ALLOW_PASS__` only outside production builds (`overrideAllowed`). Events `pass_bought`,
  `pass_level_reached`, `reward_claimed`, `weekly_challenge_completed` (`20261113100100_analytics_pass_events.sql`).
  Migrations `20261113100000_season_pass.sql`, `20261113100100`, `20261113100200` (**not applied until merged**). pass-check
  (~25 s, shard `e`, PostgreSQL), pass-screens-check (~3 s, happy-dom); economy-neutral-check also covers the pass modules.
- **Withdrawn cosmetics** (13 Nov 2026, `docs/economy/withdrawn.md`; Joe's rule: every cosmetic offered must look
  premium): the review (draft #389, verdicts in `docs/cosmetics-review/verdicts.json`) kept 46 of 118 items; the rest
  are withdrawn (`catalogue_items.withdrawn_at`, `20261116800000_catalogue_withdrawn.sql`): never sold (the shop query;
  a bundle holding one isn't sold that week, no partial bundles), never given (`economy.add_item` answers `withdrawn`
  for pass, earned and starter grants; a withdrawn pass level shows "Being redrawn"), owners keep them. **Joe brings
  one back with one line**, `SELECT economy.restore_item('<id>', '<note>');` (logged; gives it to everyone owed it);
  the three card backs were restored at once (`20261116800200`). The Top 500 frame is redrawn inside the card's box
  (plaque "TOP 500") and given with the Top 500 badge (`grantTop500Frame`, dormant while withdrawn); Frost's
  snowflakes moved off the name; Card Table is Proposal A. **Card backs** also draw on Summit's, Thirteen's and Five
  Hands' face-down cards (`CARD_BACK_GAMES`, `isCardBackGame`; faces untouched; `20261116800100` stores the back with
  results). Redrawn stills: `bun scripts/art-still.ts <item.html>`. The six whole-catalogue checks (economy, shop,
  pass, badges, seasons, tournament events) make every item live in their own test database first (Joe's approval);
  cosmetics-withdrawn-check (~10 s, PostgreSQL) proves the withdrawn rules.
- **Server reliability** (24 Dec 2026; no price, reward or star rule change): the audit's findings 7 to 10. **Rewards still
  owed** (`20261224100400_owed_rewards.sql`, `src/lib/economy/owedRewards.server.ts`): a match's or tournament's Joules or
  season note that can't be credited is kept in `owed_rewards` under its own key and paid, once, before the pass or the seasons are next
  shown (and by the standings job). **Practice**: a run is stored first and counted second; a count that fails is asked again,
  the reveal says "Still saving this run", and every read of the progress counts what was left over (10 s to 30 days old,
  never an example or a flagged run). **Shop**: a purchase that went through is answered as made even when the catalogue read
  after it fails; a lost answer is asked again under the same request id, and a repeated bundle request answers `duplicate`, not
  "already owned". **Pass**: `pass_claim_reward` (`20261224100500_pass_claim_together.sql`) pays a reward and records its claim
  in one transaction; a claim left half made by an earlier build is recorded without paying again. reliability-economy-check
  (~15 s, PostgreSQL); the Joules part is in reliability-rated-check.
