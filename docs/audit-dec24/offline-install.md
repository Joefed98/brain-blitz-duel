# Loading, installing and playing offline: what a player gets (24 Dec 2026)

## Offline practice: the plan

Written before any of it was built. Nothing here changes a rule, a score, a stamp or how a screen looks.

### In one paragraph

When a round ends with no signal, the phone marks it with the server's own marking code, shows the result as normal and keeps the round. When the signal returns, the round goes to the server, which marks it again from the inputs and stores its own score. If the two differ, the server's score replaces the phone's without a fuss. The phone never sends a score.

### What each game can do with no signal

| Group | Games | With this plan |
|---|---|---|
| Arcade, cards, board and sports | 53 | Everything: score, finish, performance box, answer screen, best and star |
| Puzzles with nothing hidden: Ascend, Don't Break the Chain, Matchmaker, Common Ground, Three Cups, Snap, Trio, Sprint | 8 | The same |
| Puzzles with a hidden solution the marking never asks for: Counterweight, Exact, Pipeline, Lightbender, Hanoi, Polypotions, Colour Flood, Turntable, Ball Tracker, Round Trip, Blueprint, Untangle | 12 | Score, box, best and star. No answer screen until the server has marked it, because the solution is not on the phone |
| Puzzles whose marking does ask for the hidden solution (Box Six, Mosaic, Labyrinth and others: "Score pending" in the table below) | 23 | "Score pending", as today. See decision 8 |
| Games that ask the server during play (the word games, Safe Cracker, Bomb Defusal, Codebreaker) | 12 | Online only, as today |

### How deals reach the phone, and what stays off it

This does not change. The server deals up to 10 rounds a game in advance. Each has the part the phone draws, and a sealed part only the server can open. The marking code comes from the server's own source at build time, with every answer bank, word list and board bank left out. If the marking reaches for something left out, or for a hidden field, it stops and the round shows "Score pending". It never guesses. So a hidden answer cannot leak through a score: a score only ever comes from what the player could already see.

### How the rules hold

| Risk | What stops it |
|---|---|
| The phone sends a score | It can't: the message has the deal, the seal, the inputs and the time left, as today. The phone's own result is kept beside the round and never sent. The check reads every message for it |
| An edited deal | The seal carries a fingerprint of the deal. A changed deal is refused (exists today) |
| The same deal played twice | The server takes one answer a deal. A different second answer is refused (exists today) |
| An edited input log | The server replays the log, so it earns only what those inputs really do. A made-up log that plays well can't be told from a good player. That is also true online |
| A claimed time left that is too kind | Online, the server knows when the deal went out. Offline it can only cap the time at the round's length (exists today). See decision 4 |
| Offline rounds reaching other modes | They go only to practice marking, as today. The Daily, rooms, rated, tournaments and leaderboards never read them. Practice challenge coins and rated's recorded runs already use confirmed rounds, offline ones included, and only after the server has marked them |

### What happens when…

| Case | Today | With the plan |
|---|---|---|
| Many rounds offline | Kept in order, up to 960 (10 a game). One round the server keeps failing on blocks every later one | Same order; a round that fails is left for next time and the rest go on |
| Two tabs open | Both can send the same round, which is then stored twice | Only one tab sends at a time |
| A second device | Bests and stars belong to the account; unsent rounds are only on the phone that played them | The same. The higher best wins, whichever phone it came from |
| Storage cleared before syncing | Those rounds are lost | Still lost; nothing can bring them back. The app asks the browser to protect its storage once there is a round to keep |
| Storage full | The round fails to save, and the screen sticks at the end of the game | Old, already marked rounds are cleared to make room. Failing that, the round is held until the app closes, the result still shows, and it is sent if the signal returns first |
| App updates to a new stamp before syncing | Each round keeps its own stamps and is marked on them | The same. The phone's result was worked out when the round ended, so it stays on screen until the server's arrives |
| A guest makes an account | The same player carries on, and their rounds sync to it | The same |
| A guest signs in to an account they already had | Unsent rounds go to that account | The same unless you say otherwise (decision 1). Provisional bests show only for the player who played them |
| A game is retired before syncing | Refused, and shown as "Couldn't be confirmed" | The same |

### Bests, stars and challenges

- A round's provisional best and star are laid over the server's figures on screen only, and worked out by the same rules (175 for a star). They are never saved as the server's, so the kept copy stays true.
- When the server answers, its figures replace the provisional ones.
- A challenge's bar moves; "Done" and coins still wait for the server, as they do online.
- Gem colours unlock only from the server.
- Practice has no streak. The streak is the Daily's, and stays so.

### Safe to build now

1. The phone marks rounds of the 53 arcade games and the 8 open puzzles, then the 12 hidden-solution puzzles whose marking never needs the solution. Off by default, one switch, with a list of games.
2. Provisional bests, stars and challenge bars on this phone's screens.
3. Fixes to the queue that need no switch: a failing round no longer blocks the rest, one sender at a time, a full phone never sticks, and storage protection is asked for.
4. A check that plays every switched-on game offline, reconnects, and compares the phone's result with the server's stored one.

### Needs your decision

1. **Whose rounds are they?** If a guest signs in to an existing account, or someone else signs in on the phone, unsent rounds go to whoever is signed in. *I'd send each round only while its own player is signed in.* The phone already knows who played, so this needs no new server field, but it means a guest's unsent rounds would not follow them into an old account.
2. **Sending twice: settled, nothing to decide.** If the signal dropped after the server stored a round but before the phone heard back, the round went again and was stored twice. The batch now brings the migration that ends it (`20261225100000_practice_play_once.sql`, one play a player and deal). `offline-practice-check` forces it: sent twice, stored once.
3. **Date of the round.** It is stored as the day it synced. *Proposal:* a new column, `practice_plays.played_offline_at timestamptz null`, the phone's own time, for display only and never for a deadline. This is a migration.
4. **Challenge coins for offline puzzles.** The time left on an offline puzzle is the phone's word, and time-based challenges pay coins on it today. *I'd leave it*: each challenge pays once.
5. **More rounds, and other levels.** Only Normal is saved, 3 to 10 deals a game. Saving Easy, Hard and Expert too would be about four times the deals (0.9 MB to 3.6 MB), and storage is 0.4 MB under its limit.
6. **The answer screen for the 12 hidden puzzles that do score** could open from the "Played offline" list once the server has marked them. That is a new screen action.
7. **Turning it on.** One line, `OFFLINE_SCORES` in `src/config/offlineScoresConfig.ts`. Room must be made first: with it on, storage measured 64.0 MB and failed the 64 MB check ("For Joe to decide", 2).
8. **The 23 puzzles that still say "Score pending".** Their marking compares the board with the solution, which the phone does not have. Most have exactly one solution, so the phone could work it out from the board after the round has ended, then mark with the same code. That puts a solution on the phone, though only one the player could have worked out. *I'd allow it for the one-solution puzzles*, after the round only, but it goes against the rule as written, so it is not built.

Measured on `claude/gameplay-batch-dec22` at 70772f0c6, as a production build, in Chromium on a server at 390×844. "Slow" is 1.6 Mbit/s with a 150 ms delay. The older version in the update tests is `main` at 73e2e2bc2. This part was written before anything was fixed; the fixes and the after figures are in "What was fixed" at the end.

## Offline practice: what was built

Everything under "Safe to build now" is built. Items 1 and 2 are **switched off** (`OFFLINE_SCORES` in `src/config/offlineScoresConfig.ts`); with the switch off, the marking code is not in the app at all.

| | With the switch off (now) | With it on |
|---|---|---|
| 53 arcade, card, board and sports games and 8 open puzzles | Provisional score or "Score pending", no answer screen | The normal ending: finish, full performance box, answer screen, breakdown, best, star |
| 12 puzzles with a hidden solution the marking never needs | "Score pending" | Finish, full performance box, score, best, star. The answer screen waits for the server |
| 23 puzzles whose marking needs the solution | "Score pending" | The same: decision 8 |
| A failing round, two tabs, a full phone | Fixed | Fixed |
| Extra on the phone | 0.01 MB | 0.43 MB (64.0 MB measured, which fails the 64 MB limit: see "For Joe to decide", 2) |

Working out the score takes under 0.1 s on this server for every game but Outpost (0.28 s). A phone will be a few times slower.

Five bugs found on the way, all fixed with no switch:

- **The app could freeze on its launch screen with no signal.** Now and then the browser stops the offline worker while the app is still loading; every file on its way fails at once and is never asked for again. It was caught three times in well over a thousand opens here, on a busy machine; how often a phone does it is unknown. The app now opens itself again, once, when its start-up file fails, or after 12 s with no signal.
- **Apex and Top Bins logged an error on every offline round.** Their 3D files are asked for as the intro begins, and with no signal nothing caught the failure. The player saw nothing wrong. Now it fails quietly, for every 3D game.
- **A game could fail to open when its files were cut off once.** With no signal, two opens in ten full passes ended in "Couldn't get a … game" and Try again, though the phone held everything: the browser had stopped the offline worker while it was handing a file over. A room already keeps trying; Practice now asks once more by itself.
- **Hover: Continue could not be tapped** on its performance box, online or offline, because an invisible layer covered it.
- **Saved bests were missing when the app was opened after about an hour with no signal.** The sign-in had run out, and the app tried to renew it for about 25 s (measured) and then treated the player as nobody. It now reads the player from the saved sign-in.

## The short answer

- A new player downloads **8.95 MB** (805 files) before their first game starts. On a slow connection the app can be tapped after 5.7 s.
- All 96 games that are saved for offline play do start with no signal. **At least 18 of them start with pictures or models missing**, and 65 have no music.
- The cause is one line in the offline worker: it stores a picture under its plain name, but the game asks for it as `picture.webp?v=…`, and the two never match. So the phone downloads the art for offline play, keeps it, and never uses it.
- After an update, a player with the app open who taps a game can be **stuck on "Making a puzzle" for good**.
- After the first finished practice round the app downloads about **69 MB** and keeps **84 MB**. The check's limit is 64 MB.

## Findings, most serious first

| # | What happens | Who it hits |
|---|---|---|
| 1 | **Art is saved for offline play but never used.** Every picture and 3D model asked for with `?v=` fails with no signal, though the phone holds it. Swerve's rocks and ship are plain shapes, Rainbow Bridge has no islands or pot, and the four pictures in the bottom bar are blank on every screen. Online, the saved copy is also ignored, so it comes down again. | Everyone who plays offline |
| 2 | **Stuck on "Making a puzzle" after an update.** With the app open when a new version goes out, tapping a game not yet loaded asks for a file that no longer exists. The page waits for ever: no message, no reload. The updater can't help, because it holds back while a game is loading. | Any player who has not finished a practice round, at every release |
| 3 | **The offline download holds far more than is needed.** All the 3D models (8.7 MB), room music and room voices, the shop, cosmetics and tournament pictures, and sounds for retired and online-only games come down after one practice round, whether or not they are ever opened. | Everyone who finishes a practice round |
| 4 | **The saved copy is slow to read.** The worker finds a tile picture or a sound with a search that ignores the query, over about 3,800 files. In this browser that took about **560 ms a file**; an exact look-up took 0.8 ms. A phone that has practised shows its Games list pictures later than one that has not. | Everyone who has finished a practice round |
| 5 | **"You're offline" when you are not.** If a page takes over 4 s to answer, the worker shows the offline page, even for a room link, and stays there: it only comes back when the phone reports the signal returning, which it never lost. | Weak signal |
| 6 | **One failed 3D download turns 3D off for every game** until the app is reopened. The app treats a failed download as "this phone can't draw 3D". | Weak signal |
| 7 | **Art is kept twice.** Pictures sit in a store that is rebuilt for each version, and the last two versions are kept, so up to 42 MB is held twice. During an update the phone held 96.7 MB. Pictures of avatars and finishes a player has seen are lost at each release and fetched again. | Everyone after a release |
| 8 | **A nearly full phone gets no offline play and loses the space anyway.** With 30 MB free the download fails, the worker is never installed, and 29 MB of half a download is left behind for good. | Phones short of space |
| 9 | **62 small effect sounds are not in the offline download** (tick, place, correct, combo and the arcade effects; 0.7 MB together). Each is kept the first time a game of its kind loads it, so in practice only a kind of game never played online is without them. | Few |
| 10 | **Letterfall's word list (143 KB) is fetched on the Games list.** Letterfall is retired and can't be opened. | Every new player |
| 11 | **Music is over a third of the first download.** The menu loop and the intro loop are 1.36 MB each. | Every new player |

No fault was found in: the installed icon, names and launch screens; the return visit; what happens when storage is cleared; or old looks being kept for ever (a changed file is spotted by its contents and replaced).

## Offline Practice today, game by game

Measured on 24 December, before any change to it. The production build ran on a server browser at 390×844. The app opened from its own copy with the network cut, then one Normal round of every game was played with random taps and the network put back.

**Every one of the 96 offline games was dealt, played, saved and then marked by the server.** There were no page errors. All 48 arcade games showed exactly the score the server later stored. The other 12 games are online only (Lexicon and the other word games, Safe Cracker, Bomb Defusal and Codebreaker): they say so and will not open.

**What the player sees at the end**

| | Arcade games | Puzzles |
|---|---|---|
| The game's own finish | yes | yes |
| Score | yes, marked "Provisional score" | no: "Score pending" |
| Performance box | shown, with no parts filled in | shown for some, with no parts |
| Answer screen and breakdown | no | no |
| Personal best, star, "New best" | no | no |
| Practice challenges | bar does not move | bar does not move |
| Streak | Practice has none; the streak is the Daily's | the same |

**When the signal returns** the rounds go to the server oldest first. It opens each deal, marks the inputs and stores its own score, and bests, stars, challenges and challenge coins then update. The Practice tab lists the round as confirmed for a day.

**What is lost, most serious first**

| | Problem | Now |
|---|---|---|
| 1 | With the phone's storage full, the round could not be saved: it was lost and the screen stuck at the end of the game | Fixed |
| 2 | One round the server kept failing on blocked every later round for good | Fixed |
| 3 | Two tabs could send the same round, which was stored twice | Fixed |
| 4 | Puzzle players see no score at all until they reconnect, and nobody sees a best or a star | Built, switched off |
| 5 | The browser may clear unsent rounds. The app never asked it not to | It now asks |
| 6 | If the signal dropped just after the server stored a round, it was sent and stored again | Fixed by the batch's `practice_play_once` migration |
| 7 | A round is dated the day it synced, not the day it was played | Needs a new column: decision 3 |
| 8 | Only the Normal level is saved, 3 to 10 rounds a game, and none before the player's first finished round | Decision 5 |

The score and box columns are what this run showed; a score of 0 is only random tapping. "With the switch on" is what the new build does.

| Game | Dealt, played and finished offline | Score shown | Performance box | Server's score | With the switch on |
|---|---|---|---|---|---|
| Apex | yes | provisional 2 | no | 2 | full result |
| Blockzone | yes | provisional 1 | yes, no parts | 1 | full result |
| Breaker | yes | provisional 6 | yes, no parts | 6 | full result |
| Charge & Bank | yes | provisional 1 | yes, no parts | 1 | full result |
| Circuit Duel | yes | provisional 1 | yes, no parts | 1 | full result |
| Coral Pop | yes | provisional 5 | yes, no parts | 5 | full result |
| Crazy Golf | yes | provisional 5 | yes, no parts | 5 | full result |
| Cue Ball | yes | provisional 0 | yes, no parts | 0 | full result |
| Curl Champ | yes | provisional 1 | yes, no parts | 1 | full result |
| Downhill | yes | provisional 146 | no | 146 | full result |
| Fission | yes | provisional 25 | yes, no parts | 25 | full result |
| Five Hands | yes | provisional 1 | yes, no parts | 1 | full result |
| Flightpath | yes | provisional 15 | yes, no parts | 15 | full result |
| Free Cell | yes | provisional 3 | yes, no parts | 3 | full result |
| Gemstone | yes | provisional 1 | yes, no parts | 1 | full result |
| Gold Rush | yes | provisional 1 | yes, no parts | 1 | full result |
| Grappler | yes | provisional 23 | yes, no parts | 23 | full result |
| High Rise | yes | provisional 20 | yes, no parts | 20 | full result |
| Home Run | yes | provisional 5 | yes, no parts | 5 | full result |
| Hover | yes | provisional 113 | yes, no parts | 113 | full result |
| Iron Wall | yes | provisional 1 | yes, no parts | 1 | full result |
| Mahjong Solitaire | yes | provisional 1 | yes, no parts | 1 | full result |
| Meteor | yes | provisional 1 | yes, no parts | 1 | full result |
| Moon Climb | yes | provisional 12 | yes, no parts | 12 | full result |
| Night Shift | yes | provisional 1 | yes, no parts | 1 | full result |
| Orbit | yes | provisional 12 | yes, no parts | 12 | full result |
| Outpost | yes | provisional 0 | yes, no parts | 0 | full result |
| Pinball | yes | provisional 19 | yes, no parts | 19 | full result |
| Puck Rush | yes | provisional 1 | yes, no parts | 1 | full result |
| Rainbow Bridge | yes | provisional 1 | yes, no parts | 1 | full result |
| Rally | yes | provisional 10 | yes, no parts | 10 | full result |
| Ringer | yes | provisional 22 | yes, no parts | 22 | full result |
| Roofbound | yes | provisional 36 | yes, no parts | 36 | full result |
| Rummy Rush | yes | provisional 1 | yes, no parts | 1 | full result |
| Slipstream | yes | provisional 167 | no | 167 | full result |
| Spacewalk | yes | provisional 1 | yes, no parts | 1 | full result |
| Summit | yes | provisional 1 | yes, no parts | 1 | full result |
| Swerve | yes | provisional 1 | yes, no parts | 1 | full result |
| Swish | yes | provisional 1 | yes, no parts | 1 | full result |
| Tempo | yes | provisional 13 | yes, no parts | 13 | full result |
| The Divide | yes | provisional 4 | yes, no parts | 4 | full result |
| The Reactor | yes | provisional 36 | yes, no parts | 36 | full result |
| The Storm | yes | provisional 26 | yes, no parts | 26 | full result |
| Tilt | yes | provisional 8 | yes, no parts | 8 | full result |
| Top Bins | yes | provisional 1 | no | 1 | full result |
| Touchdown | yes | provisional 1 | yes, no parts | 1 | full result |
| Vertigo | yes | provisional 15 | yes, no parts | 15 | full result |
| Wavefront | yes | provisional 12 | yes, no parts | 12 | full result |
| Ascend | yes | Score pending | yes, no parts | 22 | full result |
| Ball Tracker | yes | Score pending | no | 0 | score and box |
| Ballpark | yes | Score pending | no | 0 | Score pending |
| Blueprint | yes | Score pending | no | 0 | score and box |
| Bonk | yes | Score pending | yes, no parts | 0 | full result |
| Box Six | yes | Score pending | no | 0 | Score pending |
| Checkout | yes | Score pending | no | 0 | Score pending |
| Chroma Lines | yes | Score pending | no | 0 | Score pending |
| Colour Flood | yes | Score pending | no | 0 | score and box |
| Common Ground | yes | Score pending | no | 0 | full result |
| Counterweight | yes | Score pending | no | 0 | score and box |
| Crowns | yes | Score pending | no | 0 | Score pending |
| Don’t Break the Chain | yes | Score pending | yes, no parts | 0 | full result |
| Double Take | yes | Score pending | no | 0 | Score pending |
| Exact | yes | Score pending | no | 0 | score and box |
| Gridlock | yes | Score pending | no | 0 | Score pending |
| Hanoi | yes | Score pending | no | 8 | score and box |
| Heave | yes | Score pending | no | 0 | Score pending |
| Hundred Metres | yes | Score pending | yes, no parts | 19 | full result |
| Integer Pyramid | yes | Score pending | no | 0 | Score pending |
| Island Link | yes | Score pending | no | 0 | Score pending |
| Kakuro | yes | Score pending | no | 0 | Score pending |
| Labyrinth | yes | Score pending | no | 0 | Score pending |
| Lamplighter | yes | Score pending | no | 0 | Score pending |
| Landing Lights | yes | Score pending | yes, no parts | 0 | full result |
| Lightbender | yes | Score pending | no | 0 | score and box |
| Loopline | yes | Score pending | no | 0 | Score pending |
| Matchmaker | yes | Score pending | no | 9 | full result |
| Minefield | yes | Score pending | yes, no parts | 70 | full result |
| Mosaic | yes | Score pending | no | 13 | Score pending |
| Pipeline | yes | Score pending | no | 0 | score and box |
| Polypotions | yes | Score pending | no | 7 | score and box |
| Pull! | yes | Score pending | yes, no parts | 0 | full result |
| Regions | yes | Score pending | no | 0 | Score pending |
| Round Trip | yes | Score pending | no | 76 | score and box |
| Shikaku | yes | Score pending | no | 0 | Score pending |
| Skid | yes | Score pending | no | 0 | Score pending |
| Snap | yes | Score pending | yes, no parts | 0 | full result |
| Tenfall | yes | Score pending | yes, no parts | 0 | full result |
| Tents and Trees | yes | Score pending | no | 0 | Score pending |
| Tessellate | yes | Score pending | no | 12 | Score pending |
| Three Cups | yes | Score pending | no | 0 | full result |
| Topsy-Turvy | yes | Score pending | no | 0 | Score pending |
| Trail | yes | Score pending | no | 0 | Score pending |
| Trio | yes | Score pending | no | 0 | full result |
| True Colours | yes | Score pending | yes, no parts | 0 | Score pending |
| Turntable | yes | Score pending | no | 33 | score and box |
| Untangle | yes | Score pending | no | 0 | score and box |

## The six journeys

### 1. First visit, slow network

| Step | Time | Downloaded | What the player sees |
|---|---|---|---|
| Open the app | First paint 3.9 s, first tap 5.7 s | 200 files, 1.14 MB (the worker file is 237 KB of it) | The launch dial, then Home with some tile pictures still dark |
| Tap Games | 1.5 s | 3.55 MB: sounds 2.8 MB, tile pictures 0.54 MB, Letterfall's words 0.14 MB | The Games list; pictures arrive as they load |
| Open a game's page | 0.3 s | 1.46 MB of code | The game's page |
| Tap Play | 21.5 s to the board, countdown included | 2.78 MB | The intro, then the game |

**Total before the first game: 8.95 MB, 805 files.** Kept on the phone afterwards: 10.4 MB.

The ten heaviest items in it:

| | File | Size |
|---|---|---|
| 1 | `sounds/music_menu.mp3` | 1,361 KB |
| 2 | `sounds/intro_loop.mp3` | 1,361 KB |
| 3 | `sounds/music_eatgrow.mp3` (Meteor's own music) | 939 KB |
| 4 | Arcade art code (`arcadeFxGames.renderer`) | 343 KB |
| 5 | The offline worker, `sw.js` | 237 KB |
| 6 | Touchdown's code | 164 KB |
| 7 | The app's styles | 155 KB |
| 8 | Rainbow Bridge's code | 151 KB |
| 9 | Letterfall's word list | 143 KB |
| 10 | The app's main code | 106 KB |

Two other games' code (6 and 8) is in there because the arcade art code pulls it in. The code splitting is a job of its own and is not changed here.

No game asks for a 3D model before Play is tapped. Opening a game's page fetches up to 377 KB of its own pictures (Orbit's planets), which is right.

### 2. Return visit

Slow network: first paint 0.49 s, first tap 0.72 s, 20 KB down. A phone that has practised: 0.47 s and 0.68 s, 20 KB. Nothing is fetched twice.

### 3. Installing, and opening from the icon

The browser finds nothing wrong with the install. Name and short name are both **Joulz**. It opens full screen, upright, on Home, with the #04060C background. The home-screen icons (180, 192, 512 and the masked 512) and the browser tab's were the signed **C3** bolt when this was measured; since 25 Dec they are **E**, the one Joe picked that day, and `brand-icons-check` passes on them. All 11 iPhone launch screens load at the size they claim. `icon-512.png` is an older bolt; only the burst after a solved puzzle uses it, never the install. Opening: first paint 0.2 s, first tap 0.7 s.

### 4. Offline

**Before a finished practice round** nothing is saved. Every page is the plain "You're offline" page, which goes away by itself when the signal returns.

**After one,** a download starts in the background: 3,914 files, 68.8 MB. It keeps 84.1 MB (code and pictures 42.2, sounds and tiles 38.0, saved deals 0.9). Home, Games, Profile and Tournaments then open offline in 0.35 to 0.6 s with the offline banner. Shop, Daily and rooms show the offline page, as intended.

Every one of the 96 saved games was opened with the network cut. All 96 started. These drew with art missing: Swerve (26 files), High Rise (20), Orbit (16), Outpost (14), Coral Pop (13), Tilt (10), Rainbow Bridge (10), Tenfall (7), Pull! (7), Tessellate (5), Bonk (5), Ringer (4), Swish (4), Ball Tracker (3), Gemstone (2), Iron Wall, Roofbound and Curl Champ (1 each). The 3D games fell back to their flat view, which is a complete game.

Music has always been kept only once heard, so 65 games were silent of music. That is by design, not a fault.

### 5. Coming back online

The offline page and the banner go by themselves, and finished offline rounds are sent. If a page takes 5 s to answer, though, finding 5 applies: the player is told they are offline when they are not.

### 6. Updating with a page open

**Not yet practised:** tapping Crazy Golf after the release stuck on "Making a puzzle"; it was still there 29 s later. Closing and reopening the app fixed it: the new version was in place after 7.9 s and 1.07 MB.

**Practised, slow network:** the game opened from the saved copy, and the page came up on the new version at once. The new worker was still downloading (about 35 MB) after 60 s. Nobody was left on the old version.

## Storage

| | What happened |
|---|---|
| 30 MB free | 31.5 MB downloaded, the install failed, 28.8 MB left behind. No signal: the browser's own error page. Online play is fine. |
| 60 MB free | All the code and pictures kept, 15 MB of 38 MB of sounds. Offline play works, quieter. |
| Storage cleared | The app opens as new, with no errors. Rounds not yet sent and, for a player with no account, their stars are gone. |

Growth is limited by a fixed list: files no longer on the list are dropped, and a changed file replaces the old one. A player who opened every game would still reach about 150 MB, since each game's music (up to 68 MB in all) stays once played.

## Heavy files, for Joe

Nothing was shrunk, re-encoded or deleted. These are the ones worth a look.

| Models and pictures | MB | Music | MB |
|---|---|---|---|
| `3d/homerun/homerun.glb` | 1.35 | `podium_loop.mp3` | 2.75 |
| `3d/curling/curling.glb` | 1.14 | `music_inkbridge.mp3` (also Outpost) | 2.74 |
| `3d/flip/cave.glb` | 0.98 | `music_tilt.mp3` | 2.06 |
| `3d/bastion/bastion.glb` | 0.89 | `music_bubble.mp3` | 2.06 |
| `3d/vertigo/stone.glb` | 0.86 | `music_breaker.mp3` | 2.06 |
| `3d/bintoss/swishhall.glb` | 0.79 | `music_orbit.mp3` (also Vertigo, Swerve, Touchdown) | 2.05 |
| `3d/alleyroll/ringhall.glb` | 0.49 | `music_swing.mp3` | 1.39 |
| `3d/bullseye/field.glb` | 0.39 | `music_beat.mp3` and 16 others | 1.38 each |
| `3d/captain/captain.glb` | 0.31 | `music_menu.mp3`, `intro_loop.mp3` | 1.33 each |
| `sports/swish/kit.webp` | 0.24 | | |

The heaviest games to open, first time: Vertigo 3.4 MB, Roofbound 3.2, Iron Wall 3.1, Coral Pop 3.0, Outpost 2.9, Rainbow Bridge 2.9.

## What this could not prove

This was a browser on a server. Only a real phone can show:

- iPhone: adding to the home screen, the launch screens, and opening from the icon. Safari can also clear an app's storage after some weeks unused, and that can't be made to happen here.
- How an update behaves when the phone freezes the app in the background.
- Real weak signal: lifts, trains, moving from Wi-Fi to mobile.
- How fast the 3D games start, and whether they run on a weaker phone. This server draws 3D without a graphics chip.
- How a phone's own "storage full" behaves. Here the browser was told a limit.
- How long a phone takes to mark its own round, and whether the browser keeps unsent rounds when it was asked to.

## What was fixed

| # | Fix |
|---|---|
| 1 | The offline worker now finds saved art asked for with `?v=`. All 96 games were opened again with the network cut, and all started. Crazy Golf and Roofbound still lacked pictures in that run; that was fixed and those two were opened again with four others. The bottom bar has its pictures. |
| 2 | If a game's code has gone, Practice goes back to the list with "Couldn't get a Crazy Golf game. Check your signal, then try again." and asks for the new version, which the app then moves to by itself. In the test this took under 30 s with no tap. |
| 3 | The 3D models, the shop's and tournaments' pictures, what players wear, and sounds only rooms or online-only games play are kept once used, not fetched ahead. |
| 4 | Saved files are found by one exact look-up. |
| 5 | A slow page is waited for. The offline page shows only when the request really fails, and it looks for the signal every 5 s. |
| 6 | A model that didn't download puts that round in 2D and no more; the next round tries 3D again. |
| 7 | All art lives in one store shared between versions. Art saved by the old version is moved across, not downloaded again. |
| 8 | With no room, the last whole download stays and nothing is left half stored. If only part fits, code comes first, then pictures, sounds and music. It waits a day, or for the next version, before trying again. |
| 10 | Letterfall's words are not fetched while it is retired. |

Also fixed: after an update, the oldest saved version's page could open with no signal instead of the newest. Roofbound's running Captain was missing from its flat view offline.

| | Before | After |
|---|---|---|
| Total before the first game | 8.95 MB | 8.83 MB |
| Background download after the first practice round | 68.8 MB | 49.1 MB |
| Kept on the phone after it (the check's figure) | 83.4 MB | 63.0 MB |
| Code and pictures stored again for each version | 42.2 MB | 17.4 MB |
| Reading one saved tile picture | about 650 ms | 5 to 25 ms |
| Games with pictures or models missing offline | 18 or more | No pictures missing. 14 3D games never opened with a signal play in their flat view |
| 30 MB free | No offline play, 29 MB lost | Offline play works, with fewer sounds |
| A room link that takes 5 s to answer | "You're offline" | Opens after 5 s |
| Tapping a game just after an update | Stuck for good | Notice, then the new version |

**After the 25 Dec batch.** The batch's new art and code took the download to 65.6 MB, over the check's 64 MB limit. What can only be used with a signal now waits until it is: the Captain of a room's last moment (1.1 MB), the effects of retired games (0.3 MB), the sounds of rated, shop, pass, tournament and results screens (0.5 MB), and two icons only the phone's own system draws (0.1 MB). It is **63.6 MB** now, with no file changed.

A player on today's live version gets the update fixes from the release after this one: the page they have open is still the old code.

## Joe's answers, 25 Dec 2026

1. **Music.** What is fetched ahead today stays fetched ahead. The room comes from re-saving the tracks that are at 192 kbps at 128, at the same loudness. There are four: Home and Practice, the round intro, the results music and Tempo. It frees 1.8 MB. **Joe listened on 25 Dec: 128 kbps is fine.** The files go in with the follow-up PR.
   How they were made, so they can be made again: `fix.load`, then `fix.write(..., 128, loop=...)` from `scripts/sound-audit-nov-2026/fix.py`, with the level nudged until it is within 0.05 LUFS of the old file. `loop=True` for `music_menu`, `intro_loop` and `music_reveal`; `loop=False` for `music_beat`, whose start must stay on the beat. Sizes: 929,958 bytes for the first three and 962,559 for `music_beat`.
   **The other 18 tracks fetched ahead go to 112 kbps** (Joe heard no difference in the Apex sample, 25 Dec), so the four flat pictures fit. Table under "The 18 tracks at 112 kbps".
2. **The phone's scores go on** once storage is under 64 MB with them on. Measured on this build with the new music: **62.3 MB**; with the 62 small effects as well, **63.0 MB**; with the four games' flat pictures as well, **64.5 MB**, which is over.
3. **Check lines:** all four yes, and made. The marking line came with a condition, now asserted in `room-practice-grade-check` and played out in `offline-practice-check`: the server marks every offline round again from its moves, its score is the one stored and shown, and a best or star that was wrong is put right.
4. **Flat pictures of Apex, Top Bins, Slipstream and Downhill:** fetched ahead once there is room. 0.5 MB short today.
5. **Unsent rounds go only while the player who played them is signed in.** Built, and in `offline-practice-check` (two players on one phone).
6. **The phone never works a puzzle out.** The 23 keep "Score pending". The marking code did hold searches for how far a board is from solved for five of them (Gridlock, Heave, Skid, Topsy-Turvy, Labyrinth), used only for part credit; they are now taken out of the phone's copy, and `offline-phone-grade-check` proves it. The app itself already works out Skid's and Labyrinth's best route for their answer screens (`iceSlide.tsx`, `mazeDash.tsx`), as it did before this work.

"Needs your decision": 3, 5 and 6 wait until after the deploy; 4 stays as it is.

**Order of work (Joe, later the same day).** This branch (#966) goes in with the phone's scores still off. The new music, the 62 small effects, the four flat pictures and turning the scores on follow as one small draft PR after the deploy, once Joe has tried the scores on his phone.

## For Joe to decide

(As asked on 25 Dec; the answers are above.)


1. **3D games offline.** A 3D game that has never been opened with a signal now plays offline in its flat view. (It did before too, because of finding 1.) Once opened with a signal it is in 3D offline as well. Fetching all the models ahead would add 8.7 MB and break the 64 MB limit.
2. **Room to grow is 0.4 MB, and turning the phone's scores on goes over it.** The 25 Dec batch already went over once, and the next one will too. About 9 MB of what is fetched ahead is music for single games. Keeping it only once played, as most games' music already is, would free that, at the cost of silence offline in those games until they have been played once with a signal.
3. **Four games' new flat view, offline.** The 25 Dec batch gave Apex, Top Bins, Slipstream and Downhill flat views cut from their signed 3D figures. Those pictures (1.5 MB) sit with the 3D models, so they too are kept only once the game has been opened with a signal. Until then the game plays offline in its earlier, simpler flat drawing: complete and playable, but not the new look. Fetching them ahead is a small change and would take the download to about 65.1 MB, so it needs the music in 2 to wait first.
4. **The menu and intro music** are 2.7 MB of the 8.8 MB a new player downloads.

## Checks, by name (the second round, #966, 26 Dec)

All run on the server, with the phone's scores off in the app and on in the build `offline-practice-check` plays.

**Pass, ten times each:** `offline-practice-check` (all 73 games: 80 of 80 parts), `offline-check` (75 of 75 each time; storage 63.7 MB of 64), `offline-phone-grade-check`, `offline-art-check`, `offline-start-check`, `offline-media-refresh-check`, `room-practice-grade-check`, `journeys-fixes-check`, `synced-star-check`. The batch then took in six small commits (looks, and when a demo's timing is sent); on the merged version each ran once more and passed (`offline-practice-check` 8 of 8 parts, `offline-check` 75 of 75, storage 63.7 MB).

**Pass, once each, on the merged version:** `app-update-check`, `offline-delta-check`, `practice-bests-check`, `practice-progress-check`, `practice-goals-check`, `practice-challenge-fit-check`, `practice-seal-check`, `practice-receipt-check`, `practice-resend-check`, `practice-switch-check`, `practice-flow-check`, `progress-cache-check`, `net-request-check`, `no-side-effect-imports-check`, `design-lint-check`, `game-catalogue-check`, `server-task-check`, `sound-manifest-check`, `brand-icons-check`, `beat-hold-check`, `round-end-check`, `haptics-check`, `security-trials-check`, `ci-shards-check`; the typecheck and both builds.

**Fail, on the lines that already failed on the batch before any of this work:** `practice-challenges-check` (`sudoku.speed`, `target.countdown`), `room-practice-parity-check` (looks for `<GameLayout`), `cards-offline-stamps-check` (expects stamp 7, finds 8), `security-hardening-check` (six files read a window stand-in directly).

**Not run this round:** the checks in the first-round list below that are not named here, `app-shell-check` (needs the live database) and the full suite.

## Checks, by name (the first round, #932)

All run on the server, on this branch with the batch branch merged in: at b04046f21 for the full list, then again after the 25 Dec batch for the checks marked †. One file-name pattern was reworded after that (`design-lint-check` had taken it for a style); the rebuilt app's 5,226 files differ only in the build's own version stamp.

**Pass, new here, ten times each:** `offline-practice-check`† (a build with the switch on; all 73 games ten times, 80 of 80 parts), `offline-phone-grade-check`†, `offline-art-check`†, `offline-start-check`†.

**Pass:** `app-update-check`†, `offline-delta-check`†, `practice-bests-check`†, `practice-progress-check`†, `practice-goals-check`†, `practice-challenge-fit-check`†, `practice-seal-check`†, `practice-receipt-check`†, `practice-switch-check`†, `progress-cache-check`†, `beat-hold-check`†, `round-end-check`†, `transitions-check`, `battery-check`, `room-go-check`, `moments-countdown-check`, `haptics-check`†, `signature-beat-check`, `play-tab-shift-check`, `profile-pages-check`, `rated-screens-check`, `solver-progress-check`, `classic-clock-check`, `instant-replay-check`, `score-bug-check`, `shared-box-check`, `reveal-palette-check`, `cosmetics-screens-check`, `cosmetic-redraws-check`†, `moments-group3-check`, `home-music-check`, `sound-controls-check`, `sound-manifest-check`†, `sound-moments-check`†, `voice-lines-check`, `finished-pings-check`, `wordthief-check`, `brain-profile-check`, `brand-assets-check`†, `brand-icons-check`†, `brand-copy-check`, `push-notifications-check`, `push-testers-check`, `three-sports-check`†, `three-tilt-check`, `three-switch-check`† (on the production build), `sports-looks-3d-check`, `pattern-redesign-gravity-check`, `no-side-effect-imports-check`†, `ci-shards-check`†, `design-lint-check`†, `build-marker-check`, `vite-guard-check`, `server-task-check`†, `server-ascii-check`, `security-fixes-check`, `net-request-check`†, `game-catalogue-check`†, `game-guide-check`, `tsc`†, and the batch's new `countdown-frames-check`† (its ways in, and Iron Wall, Orbit, Vertigo and Roofbound), `three-racing-check`†, `three-downhill-check`†, `three-slipstream-check`†, `practice-resend-check`†.

**Fail because of this branch, one line each, both listed below:** `offline-media-refresh-check`†, `room-practice-grade-check`†.

**Fail, and fail the same way on the batch branch without this work:**

| Check | What fails |
|---|---|
| `offline-check`† | It never presses Continue. With the lines below in a scratch copy, all 75 pass |
| `journeys-fixes-check`† | One line about the offline page |
| `practice-flow-check`† | All 11 lines are one cause: it waits for Labyrinth's tile on the Games front, which since the batch's redesign shows categories and moods instead. It passed before the 25 Dec batch |
| `security-trials-check`† | One: "the stage sends the timing once a run, from its first tick". Also new with the batch |
| `security-hardening-check`† | One: six files read a window stand-in directly |
| `skyline-overhaul-check`† | One: the order of a room's reveal |
| `practice-challenges-check`† | Two: `sudoku.speed` and `target.countdown` |
| `hills-ui-check` | One: "nothing hill-related on the reveal but Play again" |
| `moments-decisions-check`† | One: N176, in `AsyncRun.tsx` |
| `room-practice-parity-check`† | One: it looks for `<GameLayout` |
| `cards-offline-stamps-check`† | One: expects stamp 7, finds 8 |
| `identity-screens-check` | Two: the star total and the 10 gems |
| `stage-state-reload-check` | 40 |
| `first-paint-check` | Two: Flash "did not run" |

**Rare failures seen on the way in `offline-practice-check`**, in over 300 part runs before the final ten passes:

- *A round stored twice*, once: settled, see decision 2. The check now forces it.
- *The page opened itself again under the check*, once. The browser stopped the offline worker while the app was opening. Stopping it on purpose did the same in 14 of 50 opens (8 by the start guard, 6 by the router's own single retry), and all 14 came up normally. The check now lets the app open fully before it cuts the signal.
- *"Couldn't get a … game"*, twice (Iron Wall, Downhill). Fixed: Practice asks for the files again by itself. The check now cuts a game's files off on purpose.
- *"Making a puzzle… This is taking longer than usual"* for three games in a row on one phone with no signal, once. Back and Try again are offered. The cause is not known: stopping the offline worker 48 times in 54 game opens did not bring it back, nor did any run since.
- *Apex and Top Bins, an uncaught error*, every run on the new batch until fixed (above).

**Pass some runs and not others:**

- `countdown-preview-check`. Swerve or Vertigo sometimes has no board behind the 3-2-1: 3 of 8 full runs here and one cut short, none of 11 on the batch branch. The picture gives up after 6 s, and this server, which draws 3D without a graphics chip, needs 4 to 6 s for those two. Run alone, ten times each, the two branches take the same time (Swerve 4.6 and 4.7 s, Vertigo 4.4 and 4.4 s), so this work does not look like the cause, but the difference in full runs is not explained. One other line, the same screen after GO, failed once on each branch. Worth a look in the full suite on a machine with a graphics chip.
- `server-functions-check`. The one-game challenge lines failed in 3 of 8 runs on each branch, and nothing it reads was changed.

**Not run:** `app-shell-check` (it needs the live database) and the full suite.

## New check lines for the follow-up PR (not made, waiting for Joe's yes)

These follow from answer 2. Tried in a scratch copy on a build with the scores on: 74 of 75 pass, and the 75th is the storage limit, which the new music brings under.

1. `scripts/offline-check.ts`. With the scores on, a round played with no signal ends on its normal answer screen, not on "Provisional score", and its best shows at once.
   - Lines 435 to 438 (the end of a round played offline), before:
     ```
     await page.getByRole("button", { name: "Continue", exact: true }).or(page.locator("[data-offline-result]")).first().waitFor({ timeout: timeoutMs });
     if (!(await page.locator("[data-offline-result]").count())) await page.getByRole("button", { name: "Continue", exact: true }).click();
     await page.locator("[data-offline-result]").waitFor({ timeout: 10_000 });
     return (await page.locator("[data-offline-result]").getAttribute("data-offline-result")) ?? "";
     ```
     After:
     ```
     await page.getByRole("button", { name: "Continue", exact: true }).or(page.locator("[data-offline-result], [data-practice-reveal-actions]")).first().waitFor({ timeout: timeoutMs });
     if (!(await page.locator("[data-offline-result], [data-practice-reveal-actions]").count())) await page.getByRole("button", { name: "Continue", exact: true }).click();
     await page.locator("[data-offline-result], [data-practice-reveal-actions]").first().waitFor({ timeout: 10_000 });
     return (await idbAll<IdbRun>(page, "runs")).sort((x, y) => y.playedAt - x.playedAt)[0]?.status ?? "";
     ```
   - Lines 620 and 627, the same change to both, before:
     ```
     await page.locator("[data-offline-score]:not([data-pending])").waitFor({ timeout: 10_000 }).catch(() => undefined);
     ```
     After:
     ```
     await page.locator("[data-offline-score]:not([data-pending]), [data-reveal-score]").waitFor({ timeout: 10_000 }).catch(() => undefined);
     ```
   - Line 621, before:
     ```
     check(/^\d+$/.test((await page.locator("[data-offline-score]").innerText()).trim()), "Meteor offline: provisional score shown");
     ```
     After:
     ```
     check(/^\d+$/.test((await page.locator("[data-offline-score], [data-reveal-score]").first().innerText()).trim()), "Meteor offline: provisional score shown");
     ```
   - Line 622 (the answer screen has no clock on it; the kept round is what says it is provisional), before:
     ```
     check((await page.locator("[data-offline-result] [data-pending-clock]").count()) === 1, "Meteor offline: pending clock");
     ```
     After:
     ```
     check((await idbAll<IdbRun>(page, "runs")).every((r) => r.phone?.provisional === true), "Meteor offline: the kept result is marked provisional");
     ```
     (with `phone?: { provisional: true };` added to `IdbRun` after line 294)
   - Line 628, before:
     ```
     check(summit === "queued" && /^\d+$/.test((await page.locator("[data-offline-score]").innerText()).trim()), "Summit offline: provisional score");
     ```
     After:
     ```
     check(summit === "queued" && /^\d+$/.test((await page.locator("[data-offline-score], [data-reveal-score]").first().innerText()).trim()), "Summit offline: provisional score");
     ```
   - Line 662 and the comment above it (this one is the rule itself changing), before:
     ```
     // Practice progress (wave 2 C1a): a queued, unsynced run never shows as the best, and nothing is counted yet.
     check((await page.locator('[data-practice-game="snake"] [data-card-best]').count()) === 0, "a queued, unsynced run never shows as the best");
     ```
     After:
     ```
     // Changed with Joe's approval: a queued run's own score shows as the best straight away, marked pending, and nothing is counted yet.
     check((await page.locator('[data-practice-game="snake"] [data-card-best][data-pending]').count()) === 1, "a queued run's own score shows as the best, marked pending");
     ```
2. `scripts/offline-media-refresh-check.ts`, line 165, for the 62 small effects. They are among the 101 sounds the check says must wait until played. Before:
   ```
   check(lazyReal.length === 101, `101 copied Lovable sounds are lazy (got ${lazyReal.length})`);
   ```
   After:
   ```
   check(lazyReal.length === 39, `39 copied Lovable sounds are lazy (got ${lazyReal.length})`);
   ```
3. `scripts/offline-phone-grade-check.ts`, the line on the switch (a check added by this work). Before:
   ```
   ok(!OFFLINE_SCORES_ON && !phoneScores("hover"), "the switch is off by default");
   ```
   After:
   ```
   ok(OFFLINE_SCORES_ON && phoneScores("hover"), "the switch is on");
   ```

## More room, if the four tracks are not enough

Measured with the scores on. The limit is 64 MB.

| What is on the phone | Storage |
|---|---|
| Today's files | 64.1 MB |
| The four re-saved tracks | 62.3 MB |
| and the 62 small effects | 63.0 MB |
| and the four games' flat pictures | 64.5 MB |

| Option | Frees | Cost |
|---|---|---|
| The other 18 music tracks, from 128 to 112 kbps | about 1.9 MB | A second re-save; Apex is on the listening page as a sample |
| Voice lines (13, at 192, one channel) to 96 | about 0.2 MB | None expected; would need listening to |
| Effects saved at 192 (48) to 128 | about 0.3 MB | Same |
| The code of screens that need a signal (rooms, rated, TV, shop, the Daily, friends, tournaments) kept only once opened | about 0.6 MB | Those screens' code is fetched the first time after each update |

## The 18 tracks at 112 kbps (for the follow-up PR, not in this one)

Made the same way as the four at 128, from the files in `public/sounds/`: `fix.write(..., 112, loop=True)`, except `music_beat_neonhighway` and `music_beat_pixelrush`, which are locked to Tempo's chart and take `loop=False`. Each was measured with `scripts/sound-audit-nov-2026/measure.py` before and after. Every one has exactly the same length, starts on the same sample, and is within 0.1 LUFS of the old file. Together they free **1.9 MB**, which should bring the phone to about 62.6 MB of 64 with the scores, the small effects and the flat pictures all on (64.5 before; to be measured on the follow-up's own build).

| Track | LUFS before, after | True peak before, after (dB) | Bytes before, after |
|---|---|---|---|
| `music_alleyroll` | -18.5, -18.4 | -6.6, -5.5 | 858,905, 752,273 |
| `music_bastion` | -18.4, -18.4 | -4.7, -4.0 | 961,305, 841,873 |
| `music_beat_neonhighway` | -17.9, -17.9 | -3.9, -3.0 | 1,201,258, 1,051,062 |
| `music_beat_pixelrush` | -17.9, -17.9 | -3.7, -3.4 | 1,201,258, 1,051,062 |
| `music_blockfall` | -18.5, -18.4 | -6.2, -5.8 | 872,697, 763,610 |
| `music_cross` | -18.5, -18.5 | -5.9, -5.5 | 931,630, 815,176 |
| `music_curling` | -18.5, -18.5 | -5.4, -5.1 | 630,281, 552,228 |
| `music_freecell` | -18.4, -18.4 | -4.6, -4.6 | 759,430, 665,233 |
| `music_mahjong` | -18.4, -18.4 | -3.6, -3.5 | 769,461, 674,010 |
| `music_matchup` | -18.5, -18.6 | -7.1, -7.3 | 817,945, 715,702 |
| `music_minesweeper` | -18.4, -18.4 | -3.1, -2.9 | 895,685, 784,456 |
| `music_minigolf` | -18.5, -18.5 | -4.7, -4.6 | 835,917, 732,159 |
| `music_pinball` | -20.4, -20.4 | -7.5, -7.4 | 738,114, 646,582 |
| `music_pokersquares` | -18.5, -18.5 | -5.9, -5.9 | 884,400, 774,582 |
| `music_pool` | -18.4, -18.4 | -6.3, -6.3 | 743,966, 650,970 |
| `music_racing` | -18.4, -18.4 | -6.4, -6.5 | 896,939, 785,553 |
| `music_ricochet` | -18.5, -18.5 | -4.2, -4.2 | 924,106, 808,593 |
| `music_tripeaks` | -18.5, -18.5 | -6.1, -5.6 | 892,759, 781,896 |

`music_mahjong` is the one to listen to at the point where it loops: its join measures a little rougher (1.8 against 0.6 times a normal step). The track has steps up to 9 times all through, and the difference sits about 21 dB under the music, so it should not be heard.

## Check lines that needed changing (made, with Joe's yes of 25 Dec)

1. `scripts/offline-check.ts`, five places. A finished round now shows a Continue button that the check never presses. It failed the same way before this work.
   - Line 434, before:
     ```
     await page.locator("[data-offline-result]").waitFor({ timeout: timeoutMs });
     ```
     After:
     ```
     await page.getByRole("button", { name: "Continue", exact: true }).or(page.locator("[data-offline-result]")).first().waitFor({ timeout: timeoutMs });
     if (!(await page.locator("[data-offline-result]").count())) await page.getByRole("button", { name: "Continue", exact: true }).click();
     await page.locator("[data-offline-result]").waitFor({ timeout: 10_000 });
     ```
   - Line 483, before:
     ```
     await page.locator("[data-practice-reveal-actions]").waitFor({ timeout: 120_000 });
     ```
     After:
     ```
     await page.getByRole("button", { name: "Continue", exact: true }).click({ timeout: 120_000 });
     await page.locator("[data-practice-reveal-actions]").waitFor({ timeout: 30_000 });
     ```
   - Line 768, before:
     ```
     await page.getByRole("button", { name: "Back", exact: true }).first().waitFor({ timeout: 90_000 });
     ```
     After:
     ```
     await page.getByRole("button", { name: "Continue", exact: true }).click({ timeout: 90_000 });
     await page.getByRole("button", { name: "Back", exact: true }).first().waitFor({ timeout: 10_000 });
     ```
   - Lines 616 and 622 read the score as soon as the result opens. The saved round takes a moment to be read, so "Score pending" shows for under a quarter of a second and the check sometimes catches it. This happens on the batch branch too. Both lines stay as they are, with this new line before each:
     ```
     await page.locator("[data-offline-score]:not([data-pending])").waitFor({ timeout: 10_000 }).catch(() => undefined);
     ```
2. `scripts/offline-media-refresh-check.ts`, the list of what waits until it is used. This one fails because of fix 3. Before:
   ```
   check(realConfig.lazyMedia.length === lazyReal.length + lazyIdentity.length + retiredSports.length,
     "only archived sounds, identity art and the two named retired sports tracks are lazy");
   ```
   After:
   ```
   // 24 Dec 2026: and the folders and worn cosmetics assets.ts names (isLazyMedia): 3D models, shop and tournament pictures, Letterfall's words.
   const lazyArt = realConfig.lazyMedia.filter((p) => !p.startsWith("/identity/") && isLazyMedia(p));
   check(realConfig.lazyMedia.length === lazyReal.length + lazyIdentity.length + retiredSports.length + lazyArt.length,
     "only archived sounds, identity art, the two named retired sports tracks and the art assets.ts names are lazy");
   ```
   (with `isLazyMedia` added to its import from `../src/lib/offline/assets`)
3. `scripts/journeys-fixes-check.tsx`, line 336. It failed before this work: the offline page has asked the server first, then reloaded, for some time. Before:
   ```
   check(/addEventListener\("online",function\(\)\{location\.reload\(\)\}\)/.test(sw), "the offline page reloads when the signal returns");
   ```
   After:
   ```
   check(/if\(r\.ok\)location\.reload\(\)/.test(sw) && /addEventListener\("online",back\)/.test(sw), "the offline page reloads when the signal returns");
   ```

4. `scripts/room-practice-grade-check.ts`, line 264, the list of files that may mark an answer. This one fails because of the phone's marking (`src/lib/offline/phoneGrade.ts`), which marks only the round just played and stores nothing on the server. Before, the list ends:
   ```
   src/lib/duel/levels/swapword.server.ts,src/lib/duel/practice.functions.ts" &&
   ```
   After:
   ```
   src/lib/duel/levels/swapword.server.ts,src/lib/duel/practice.functions.ts,src/lib/offline/phoneGrade.ts" &&
   ```

One more thing about `offline-check`: the browser's "offline" switch stops working for the worker once it restarts, so some of its offline steps can reach the network. That is how finding 1 went unseen. The figures here were taken with the network cut at the server instead, and the new `offline-art-check` covers the same ground without a browser.
