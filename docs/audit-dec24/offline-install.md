# Loading, installing and playing offline: what a player gets (24 Dec 2026)

Measured on `claude/gameplay-batch-dec22` at 70772f0c6, as a production build, in Chromium on a server at 390×844. "Slow" is 1.6 Mbit/s with a 150 ms delay. The older version in the update tests is `main` at 73e2e2bc2. This part was written before anything was fixed; the fixes and the after figures are in "What was fixed" at the end.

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
| 9 | **62 small sounds are missing offline** (tick, place, correct, combo and the arcade effects; 0.7 MB together). They play only if heard before. | Everyone who plays offline |
| 10 | **Letterfall's word list (143 KB) is fetched on the Games list.** Letterfall is retired and can't be opened. | Every new player |
| 11 | **Music is over a third of the first download.** The menu loop and the intro loop are 1.36 MB each. | Every new player |

No fault was found in: the installed icon, names and launch screens; the return visit; what happens when storage is cleared; or old looks being kept for ever (a changed file is spotted by its contents and replaced).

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

The browser finds nothing wrong with the install. Name and short name are both **Joulz**. It opens full screen, upright, on Home, with the #04060C background. The home-screen icons (180, 192, 512 and the masked 512) and the browser tab's are the signed **C3** bolt. All 11 iPhone launch screens load at the size they claim. `icon-512.png` is an older bolt; only the burst after a solved puzzle uses it, never the install. Opening: first paint 0.2 s, first tap 0.7 s.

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
