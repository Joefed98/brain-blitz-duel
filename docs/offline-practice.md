# Offline practice (31 Oct 2026)

Practice works with no signal (planes, the underground). Rooms, tournaments, the daily and challenges stay
online only. No game's rules, scoring, grading or stamps changed.

## How it fits together

| Part | Where | What it does |
| --- | --- | --- |
| Service worker | `src/lib/offline/sw.template.js`, written per build to `/sw.js` by `swPlugin.ts` (vite.config.ts) | Keeps the app files, the kept pages (`/`, `/practice`, `/profile`, `/tournaments`), fonts, tile images, sounds and music. App files live in one cache per build (`joulz-app-<build id>`, the newest two kept); media, which since 24 Dec 2026 is every folder of art too (`MEDIA_DIRS`), in one shared cache (`joulz-media-v1`), so a new build only downloads what changed. Navigations go to the network first (4 s), then the kept page; with no kept page a slow answer is waited for, and only a failed one gives the small offline page (a button to Practice; it looks for the signal every 5 s). Server calls are never touched. |
| Registration and updates | `src/lib/offline/serviceWorker.ts` | Registers `/sw.js` (production only); since 8 Nov 2026 a device that may not download yet (no finished practice round, Save-Data, a metered or 2G connection, Battery saver, a room on screen) registers `/sw.js?fill=later`, whose install downloads nothing, and the download comes later through a FILL message, only the files that changed (`docs/speed-fixes-nov-2026.md`). A new build's worker installs and waits; it is told to take over only while the app updater's gate is "now" (no round on screen), so a run is never interrupted. It is asked once; if it is still waiting 4 s later at a safe moment, the page reloads once for that build (10 Nov 2026: a page request that reaches the outgoing worker while it is stopping restarts it, and Chromium asks for its fast stop only once, so the handover could wait until the page had been quiet for 30 s; a navigation makes Chromium ask again; see `installOfflineWorker`). The updater's reload onto a new build now hands over to the new worker instead of unregistering it and deleting every cache. |
| Practice packs | `src/lib/offline/packs.ts`, `practicePackFn` | Up to 10 deals a game (`PACK_MAX_DEALS`), topped up in the background while online (6 games a call, recently played first), skipped with the Offline practice switch off, on a connection the browser reports as metered or data-saving, or while a round is on screen. Since 4 Nov 2026 (`packGrowth.ts`): nothing until the device's first finished practice round (the top-up starts back on the list), then 3 deals a game, the target growing 5, 7, 9, 10 over later visits (a device that already held packs keeps 10); also skipped with Battery saver on or a 2G-class connection. A new device's server deals went from 950 on app open to 0, then 285 after its first round. A deal is the public half the phone plays plus the server's sealed token (the private half encrypted with the server-only key, exactly what every online practice round already carries; never readable on the phone). The sealed half of a pack deal also holds its pack seed and a digest of the public half. Each pack is tied to its game's stamps; a stamp change replaces it at the next top-up. A deal is used once. |
| Run queue | `src/lib/offline/queue.ts`, `practiceGradeQueuedFn` | Every run played from a pack (or with no connection, or whose answer couldn't be sent) is stored in IndexedDB (`joulz-offline`): game, stamps, pack seed, the full answer (move list or input log) and when it was played. With a connection (on opening, on reconnecting, on returning to the app, every 5 minutes) the sign-in is refreshed first, then the queue is sent oldest first (see "Sending the queue" below) to the same grading practice uses. The server's score is the one kept; a run whose deal was changed on the phone, or whose seal doesn't open, is rejected and shows "Couldn't be confirmed". A run stays queued until the server has confirmed or rejected it. Confirmed runs update the device's practice best (practice bests only: no room, tournament, daily or challenge reads the queue). |
| Screens | `src/components/offline/` | The slim banner "You're offline. Practice still works." on page screens (CSS from `<html data-offline>`, set before the first paint by `OFFLINE_BOOT`); the offline state with Go to Practice on Play, Tournaments, rooms, the daily and challenges (`OnlineOnly`: Play and Tournaments follow the connection, the others decide on entry so a room in progress is never swapped out); the Practice tab's "Played offline" list and pending clocks; the result screen of a run played offline (provisional or pending, then confirmed or Couldn't be confirmed); "Online only" / "None saved" marks on the list with no connection; the install card (iPhone Safari outside a home-screen app, `<html data-offline-install>`); Settings' Offline practice row (storage used, downloads switch). |

## Each game's offline status (`src/lib/offline/offlineStatus.ts`)

- **Plays offline, provisional score shown at once** (the simulation runs on the phone; its own score, carried in the
  run's counters, shows as provisional until the server's replay confirms it): every arcade, card, board and sports
  game, and the engine games Bonk, Pull! and Tenfall; retired Bastion, Dual, Hot Floor, Junction, Letterfall,
  Ricochet, Rooftop Run, Scrumper, Steady and Swerve.
- **Plays offline, score pending until the server grades it**: every other puzzle (Number, Speed, Attention,
  Pattern and Logic), retired Dig, and Mixed Signals (its run carries no counters, so no provisional score).
  Unblock's deals come from the database's bank, as online.
- **Online only** (the stage asks the server during play: a word checked against the server's dictionary or a move
  replayed against the sealed answer): Nucleus, Forage, Interlock, Slider, Roundabout, Lookout, Strikeout,
  Cryptogrid, Swapword, and Bomb Defusal (each step checked live on Expert, since 15 Nov 2026). They get no pack. offline-check proves this list is exactly the stages that ask.

## Storage

About 16 MB on a phone with every pack full (offline-check reports the browser's own figure): app files ~4.5 MB,
sounds and music ~8 MB, tile images, fonts and icons ~1.5 MB, ~760 deals ~1 MB. The budget is 68 MB (64 MB until 27 Dec 2026, when the December batch reached 65.4 MB; 60 MB until 21 Dec 2026, when the new-games batch took the offline pack to 61 MB).
The 416 px tiles (`public/tiles-416`, 25 Dec 2026) are never downloaded ahead or kept: with no signal the worker gives the kept 208 px tile instead.

The 135 sounds and music copied from Lovable's asset store into `public/sounds/` (7 Nov 2026, Route B prep; listed
in `assets-archive/lovable-sounds/sources.json`, about 64 MB) are not part of the install download, as when they
were served from `/__l5e/`: the worker keeps each one in the media cache once it has played, across builds, and
drops a kept copy whose bytes a build changes, so the next play fetches the new one (`CONFIG.lazyMedia`,
`lazyMediaPaths()` in `swPlugin.ts`; offline-media-refresh-check proves it).

### What waits until it is used (24 Dec 2026)

The new art took the first download past the budget (84 MB kept, 69 MB fetched). These are now kept once a game or screen
has used them, never fetched ahead (`LAZY_MEDIA_DIRS` in `assets.ts`, `onlineOnlySounds()` in `swPlugin.ts`):

- the 3D models (`public/3d/`, 8.7 MB). A 3D game not opened yet plays offline on its own 2D drawing, as on any phone
  without 3D; once opened with a signal it is in 3D offline too;
- the shop's and tournaments' pictures, what players wear or show (card arts, frames, reactions and the like; the rest of
  `public/cosmetics/` is games' own 2D art and stays), and Letterfall's words;
- the Captain of a room's last moment (`public/captain/`);
- the sounds and music only rooms, online-only games, retired games or a screen that needs a signal (rated, the shop, the
  pass, tournaments, results) play;
- the ten game tracks of 27 Dec 2026 (`PLAYED_MUSIC` in `assets.ts`, 8.4 MB);
- the twelve games that arrived practice only on 27 Dec 2026 (One Match is dealt since 1 Jan 2027; `KEPT_ONCE_OPENED` in `assets.ts`): their pictures, music and sounds. All of a
  game's are kept the first time it is opened with a signal (`keepOpenedGame` tells the worker, `KEEP_GAME`). One not opened
  yet still plays offline, on its drawn shapes. Its small tile, code and saved deals are in the download like any game's.

It is now about 49 MB fetched and 63 MB kept. The rest of the room is each game's own music (about 9 MB of it is
still fetched ahead, for games whose music did not come from Lovable).

### How art is found

The app asks for art as `picture.webp?v=<the start of its SHA-256>`. The worker keeps it under its plain path and looks
that up exactly. The kept copy answers when the `?v=` is this build's (or there is none); for another build's `?v=` the
network answers, and the kept copy only with no signal. Never use `ignoreSearch` in the worker: it reads every key of
every cache, about half a second a file.

### No room on the phone

A download that runs out of room is undone, not left half stored, and the last whole download stays. If the app's files
fit but not all the art does, the pictures come first, then sounds, then music. It is not tried again for a day, or
until the next build.

## Sending when the signal returns (27 Dec 2026)

Waiting rounds go when the browser says the signal is back. A sign-in that ran out with no signal has a failed renewal behind
it, which auth-js answers from memory for 60 s, so `install.ts` first has it forgotten (`forgetFailedRenewal`, `session.ts`).
A round still waiting after a send is tried again after 5, 15, 30 and 60 s, then every five minutes and on coming back to
the app as before. Rounds the server itself failed on wait for those ordinary tries.

## What the server holds to (26 Dec 2026)

- **Kept or an error.** A run the server can't store, or whose player it can't read, is answered with an error, so the
  phone keeps it and sends it again. A grade means it is stored.
- **Whose it is.** A live deal carries its player inside the seal, and a queued run may name its own (`player`). Another
  player's sign-in is refused; the answer says whom it was kept for.
- **Only the phone timed it.** A run from the queue is stored with `timing = 'phone'`. Stars, best scores and challenges
  count, but a coin challenge that depends on the time taken needs a run played online (Joe, 26 Dec 2026;
  `withoutPhoneTime` in practiceChallenges.ts), and it is never a recorded ranked opponent.
- **Once.** A deal's answer and play are remembered for 400 days.

## Sending the queue (24 Dec 2026)

- One tab sends at a time (a Web Lock, `joulz-offline-queue`); the others wait, then read what is left.
- A round the server fails on is left for next time and sent after the others. A lost connection, a busy server or three
  failures in a row stops the send.
- A round is sent only while the player who played it is signed in, and only they see it waiting (Joe, 25 Dec 2026). It
  stays on the phone until they are back. A guest who signs in to an account they already had leaves the guest's unsent
  rounds behind; one who turns the guest into an account keeps them. A round with no known player goes with anyone.
- With no room, answered rounds are cleared first; failing that, the round is held until the app closes, and still sent.
- After the first kept round the app asks the browser not to clear its storage (not in Firefox, which would ask the player).

## The phone's own score (24 Dec 2026, OFF)

`src/config/offlineScoresConfig.ts`: `OFFLINE_SCORES` turns it on for everyone; `OFFLINE_SCORED_TYPES` is the games covered.
While off, nothing below runs and the marking code is not in the build.

- **Marking.** `phoneGradePlugin.ts` fills `phoneGradeCode.ts` (empty in the repo) with the server's own `gradeAnswer`, bundled at build time.
  Server-only files in its `RULES` list are included; every other one (word lists, answer banks, board banks, database) is
  replaced by functions that throw. Add a file to `RULES` only if it holds no answer, word list or bank. If one of the
  app's own modules newly imports a server-only file, it joins the bundle by itself.
- **No solvers.** The phone never works a puzzle out (Joe, 25 Dec 2026). The marking's own searches for how far a board is
  from solved, for puzzles not marked on the phone (Gridlock, Heave, Skid, Topsy-Turvy, Labyrinth), are listed in `SOLVERS` and
  replaced by functions that throw. Add a new one there; `offline-phone-grade-check` proves none is in the bundle.
- **Hidden parts.** `phoneGrade.ts` puts a stand-in in each sealed field. If the marking looks inside one, or reaches a
  left-out file, there is no phone result and the round says "Score pending", as before.
- **Games.** 61 with nothing sealed get the whole normal ending, answer screen included. 12 sealed puzzles whose marking
  never needs the sealed part get their finish, performance box, best and star; their answer screen waits for the server.
  The other 23 sealed puzzles compare with their solution, so they stay "Score pending". 12 are online only.
- **The rules.** The phone's result is kept in the run (`phone`, with `provisional: true`) and is never sent
  (`queuedPayload` is the whole message). Bests, stars and challenge bars lay it over the server's figures on screen
  (`practice/provisionalRuns.ts`), for the player who played it, and never save it. The server's answer replaces it. A
  challenge is done, a gem unlocks and coins are paid only by the server. `room-practice-grade-check` holds the condition the
  phone's marking is allowed on: the server marks every such round again from its moves, and its score is the one kept.
- **Adding a game.** Add its type to `OPEN_DEAL_TYPES` or `SEALED_DEAL_TYPES`, then run `offline-phone-grade-check` and
  `offline-practice-check --games=<type>`.

## An app that could not start (25 Dec 2026)

The browser may stop the offline worker while the app is still loading. Every file on its way then fails at once, the browser
never asks again, and the launch screen would stay up for good. The start guard in `OFFLINE_BOOT` (`online.ts`) opens the page
again once: when the start-up module fails, or with no signal after 12 s. Never twice in a minute, and never once the app has
started. `offline-start-check` proves it.

Since 2 Jan 2027, when that second open can't start either, the launch screen says "Joulz couldn’t open. Check your signal, then
try again." with a Try again button, where "Opening Joulz" used to stay up for good. It happened when the signal dropped while
Practice's own file was still on its way: the router opens the page again when a page's file fails, and then nothing arrives.
The early fetch of a game's files (1 Jan 2027) made that moment likelier, since a cut that meets the game now meets the page too.

## An update with the app open

A page still on the old version may ask for a game's code after the files are gone. Practice then goes back to the list
with "Couldn't get a … game" and Try again, and asks for the new version, which the app moves to there and then.

Before that, Practice asks for the files once more by itself (`loadTwice` in `src/routes/practice.tsx`): a browser may stop
the offline worker while it is handing one over, and the worker it then starts has it at once.

A 3D model that didn't download puts that round in 2D and no more (`noteViewFailed` in `src/lib/three/gate.ts`); only a
real WebGL failure turns 3D off for the visit.

## Proof

`offline-phone-grade-check` marks the same rounds as the phone and as the server, for every covered game. `offline-practice-check`
(shards `play30` and `play31`, in eighths) plays every covered game with the network cut on a build with the switch on
(`JOULZ_OFFLINE_SCORES=1`), reconnects and compares the server's stored score with the one shown, then does the same with each game's best recorded or kit-played round (`offline-good-rounds.ts`), marked by the built app's own code; its last two parts cover a full
phone, two tabs, a round the server fails on, a wrong phone result (score, best and star) and two players on one phone.

`offline-art-check` runs the real worker against an in-memory cache for everything in the three sections above, and fails if
a new folder in `public/` isn't placed in `MEDIA_DIRS`.


`offline-check` (headless Chromium on a production build, 414×896 and 375×667, shard `play20`, ~5 min).
