# Server cost and download size (24 December 2026)

Measured on `claude/gameplay-batch-dec22` at `9524cbd6` (109 active games: 61 puzzles, 48 arcade) and on a scratch merge of
all 22 `claude/looks-*-dec24` branches. The merge was made locally for measuring and never pushed; no looks branch was edited.

## In short

- **Nothing here stops the deploy.** The Worker is 31.6 MiB (34.3 MiB with every looks branch) against 64 MiB.
- **No grade is near the CPU limit.** The slowest, Cue Ball with constant tapping, takes about 0.7 s of 30 s.
- **Memory was the real risk, and is fixed here.** With every looks branch in, the Worker's code alone would have filled
  119 MB of an isolate's 128 MB before grading anything. It is now 98 MB (93 MB on the batch alone).
- **Every game is over 1.5 MB on first play, because of music**, not models or code. Without music no game on the batch is
  over; with the looks, three are (Apex, Top Bins and Orbit).

## The limits

From Cloudflare's own page, <https://developers.cloudflare.com/workers/platform/limits/>:

| Limit | Paid plan | Free plan | Us |
| --- | --- | --- | --- |
| Worker size, uncompressed | 64 MiB | 64 MiB | 31.6 MiB; 34.3 with the looks |
| CPU a request | 30 s unless set (we set nothing), 5 min at most | 10 ms | 0.7 s at worst |
| Memory an isolate | 128 MB | 128 MB | see "Memory at rest" |
| Startup | 1 s | 1 s | about 40 ms of work, the same as `main` |
| Static files | 100,000, 25 MiB each | 20,000, 25 MiB each | 4,503 (4,971 with the looks); largest 2.7 MiB |

The app needs the paid plan: many grades take over 10 ms. `scripts/deploy-local.sh` line 229 and two pages in
`docs/supabase-move/` still give the old limit, "10 MB gzip (free: 3 MB)". The looks would come to 9.7 MB gzipped, so that line
would look alarming when it is not. Not changed here.

## 1. Server replay cost

### How it was measured

`scripts/server-cost/` (a tool, not a check). 14,740 graded answers through the built server's own `gradeRoomAnswer`:
every active game at all four levels (436 pairs), on today's stamps. Arcade runs are full length, each with no input, ordinary play
and constant input, plus perfect runs where a check's player makes them. Puzzles have a played answer, a slow one, one cut short and
a spammed one, on 12 deals a level. No case threw an error.

- **first** is the first grade after the server's code has loaded; **again** is a repeat. Times are from Node 22, the same V8 family
  as Workers, the lower of two runs where there are two. The machine is not Cloudflare's, so read them as sizes, not promises.
- **MB** is everything allocated during the grade, most of it thrown away at once. It is not what stays in memory.
- **workerd** is Cloudflare's own runtime, run locally, on one bad case a game.

### The worst twenty (after the fixes)

| | Game | Case | First, ms | Again, ms | MB | workerd first / again, ms |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Cue Ball (`pool`) | easy, flood | 683 | 477 | 110 | 661 / 458 |
| 2 | Outpost (`outpost`) | normal, perfect | 263 | 239 | 125 | 327 / 187 |
| 3 | Hanoi (`tower`) | expert, spam | 176 | 240 | 29 | 347 / 206 |
| 4 | Tilt (`tilt`) | expert, idle | 224 | 28 | 95 | 124 / 2 |
| 5 | Gridlock (`unblock`) | expert, slow | 172 | 4.0 | 20 | 176 / 0 |
| 6 | Pinball (`pinball`) | normal, flood | 164 | 112 | 61 | 272 / 63 |
| 7 | Skid (`iceslide`) | expert, spam | 129 | 161 | 81 | 100 / 49 |
| 8 | Wavefront (`wavefront`) | hard, both | 40 | 126 | 86 | 109 / 43 |
| 9 | Puck Rush (`puckrush`) | expert, idle | 123 | 19 | 117 | 214 / 9 |
| 10 | Word Thief (`wordthief`) | easy, play | 102 | 78 | 46 | 135 / 44 |
| 11 | Night Shift (`nightshift`) | normal, flood | 75 | 88 | 118 | 163 / 65 |
| 12 | Codebreaker (`codebreaker`) | expert, spam | 60 | 66 | 75 | 88 / 46 |
| 13 | Exact (`target`) | hard, slow | 60 | 0.1 | 39 | 68 / 1 |
| 14 | Curl Champ (`curling`) | easy, perfect | 58 | 23 | 36 | 49 / 12 |
| 15 | Crazy Golf (`minigolf`) | expert, flood | 54 | 28 | 56 | 52 / 29 |
| 16 | The Reactor (`reactor`) | expert, flood | 51 | 14 | 66 | 37 / 21 |
| 17 | Gold Rush (`goldrush`) | normal, flood | 46 | 29 | 29 | 40 / 13 |
| 18 | Grappler (`swing`) | easy, flood | 44 | 22 | 33 | 45 / 27 |
| 19 | Downhill (`downhill`) | easy, flood | 44 | 26 | 45 | 46 / 19 |
| 20 | Rainbow Bridge (`inkbridge`) | normal, flood | 40 | 27 | 30 | 26 / 15 |

A rated round can replay a run up to three times (the grade, the ghost track, the score timeline), so multiply by three there: about
2 s at worst. Every game at every level is in the table at the end.

### Fixed here, with no change to any result

| Fix | Before | After |
| --- | --- | --- |
| **Hanoi** (`towerScatterSolve.ts`): the search's table of best move counts is a flat byte array, not a `Map` | up to 1,240 ms and 149 MB on 160 random Expert boards | 385 ms and 53 MB |
| **Outpost** (`outpost.ts`): the lane rule looks only at orbs on the road, and keeps each orb's nine road points instead of working them out for every orb behind | 524 ms, 238 MB; 1,755 ms in workerd | 263 ms, 125 MB; 187 to 327 ms in workerd |
| **Codebreaker** (`codebreaker.ts`): counting the codes left visits them one at a time instead of listing all 262,144 | 31 MB held during an Expert grade | under 1 MB |
| **All server code** (`asciiServerOutput.ts`, run by `vite.config.ts`): see "Memory at rest" | 112 MB at rest | 93 MB |

How each was proved:

- **Whole graded results.** All 14,796 cases, of all 109 games, graded by the original build and by this one: every field identical (one digest a group).
- **Outpost.** 48 runs on each of revs 1 and 2, 336,760 ticks: the full state at every tick has the same digest.
- **Hanoi.** The same 160 boards give the same distances and the same number of positions searched.
- **Codebreaker.** 400 deals and counts over all four levels: the same digest.
- **The server code.** All 306 rewritten modules parse to the same program as before.
- **Self-replay** (all 8 parts) and the **legacy-replay** checks pass; they are listed below.

### Memory at rest

V8 stores a file at one byte a character, or two bytes for the whole file if any character in it is past U+00FF. A few curly
quotes, dashes and emoji were doubling 306 server files, 20 MB of code. The build now writes those characters as `\uXXXX`, which
means the same to the program. `scripts/server-ascii-check.ts` (new) keeps it so.

Heap in use in local workerd, MB, out of 128:

| Build | Started | + grading | + the puzzle generator |
| --- | --- | --- | --- |
| `main` | 76 | 86 | 95 |
| The batch, before | 91 | 102 | 112 |
| **The batch, now** | **71** | **82** | **93** |
| The batch and all looks, before | 97 | 109 | 119 |
| **The batch and all looks, now** | **75** | **88** | **98** |

Going over 128 MB is Cloudflare's Error 1102. Production may measure differently from local workerd, so watch for 1102 after the
deploy. The next step, if it is needed, is to load the generator's word and puzzle banks by game rather than all at once (10 MB).

### Not done: would need a rule or a stamp, or Joe's choice

- **Cue Ball** is the slowest grade because constant tapping keeps every ball moving to the end. Making it cheaper means changing the
  physics or limiting shots, which needs a new `poolRev`. At 0.7 s of 30 s I would leave it.
- **Outpost** still works out every orb's place each tick. A coarser gap rule would be faster but changes results: a new `outpostRev`.
- **Ball Tracker cannot be stepped for a replay.** `makeStepper` and `followSourceFor` (`src/lib/replay/steppers.ts`) read
  `puzzle.course`, which `btRev` 11 and later do not have, and throw. The rated ghost and timeline catch it. The callers in
  `src/lib/replay/analyse.ts` and `src/lib/live/follow/watch.ts` were not checked. It was already like this; not changed.

## 2. Download size

Sizes are KB as downloaded: code gzipped, sounds, pictures and models as they are.

### First load and the Worker

| | The batch | With all looks |
| --- | --- | --- |
| Home, code and styles | 818 KB (3,467 unzipped), 182 files | 828 KB (3,515) |
| Practice list, before a game | 952 KB (3,860) | 974 KB (3,937) |
| **A room, before a game** | **2,806 KB (9,213)**, 517 files | **3,414 KB (10,751)** |
| First tap's sounds | 667 KB, 72 files | the same |
| Worker, `wrangler deploy --dry-run` | 32,386 KiB (8,910 gzipped) | 35,187 KiB (9,931 gzipped) |

Two things to know:

- **A room downloads every arcade game's drawing code before any game starts.** The answer reveal, the replays, the course ghosts and
  the room page all import the arcade renderers directly, so they cannot be split off by changing one import. This is why a game's own
  file is small (56 KB at most) and the room is big. The looks add 600 KB, 199 of it in one shared file, `arcadeFxGames.renderer`.
- **By the end of a first practice round's opening seconds a new phone has fetched about 8 MB of app** (2.5 MB code, 4.8 MB
  sound, the rest pictures, fonts and the word list). Of that, 2.7 MB is two music tracks, `intro_loop` and `music_menu`.

### Every game

Opened in headless Chromium on the built app, from a clean start to five seconds into the round. Files that every game needs are left
out; parts shared by some games (the 3D engine, the card faces) count in each. Each round's reveal also plays `music_reveal`, 1,361 KB
once, not counted here. Finish pictures fetched only at the end would not be seen. "Own file" is the game's own code file,
unzipped / gzipped. "After the cuts" is the estimate for cuts 1 and 2 below.

| Game | Own file | Batch | **With looks** | Music | Sounds | Pictures | Models | Code | After the cuts |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Rainbow Bridge (`inkbridge`) | 7 / 3 | 3,688 | 3,765 | 2,808 | 783 | 121 | 0 | 53 | 2,508 |
| Orbit (`orbit`) | 15 / 6 | 3,358 | 3,722 | 2,099 | 853 | 717 | 0 | 54 | 2,867 |
| Outpost (`outpost`) | 8 / 3 | 3,531 | 3,707 | 2,808 | 675 | 170 | 0 | 54 | 2,450 |
| Tilt (`tilt`) | 3 / 2 | 2,991 | 3,379 | 2,113 | 766 | 95 | 177 | 228 | 2,427 |
| Vertigo (`vertigo`) | 9 / 4 | 2,822 | 3,358 | 2,099 | 675 | 534 | 0 | 50 | 2,338 |
| Coral Pop (`bubble`) | 8 / 3 | 3,045 | 3,260 | 2,111 | 827 | 277 | 0 | 44 | 2,318 |
| Swerve (`swerve`) | 8 / 3 | 2,821 | 3,119 | 2,099 | 675 | 294 | 0 | 51 | 2,098 |
| Breaker (`breaker`) | 8 / 3 | 2,958 | 2,960 | 2,110 | 807 | 0 | 0 | 43 | 1,936 |
| Roofbound (`flip`) | 10 / 4 | 2,369 | 2,913 | 1,409 | 872 | 579 | 0 | 53 | 2,123 |
| Touchdown (`touchdown`) | 9 / 4 | 2,876 | 2,879 | 2,099 | 729 | 0 | 0 | 51 | 1,859 |
| Common Ground (`commonground`) | 31 / 12 | 1,551 | 2,821 | 1,403 | 132 | 1,270 | 0 | 16 | 2,353 |
| Slipstream (`slipstream`) | 7 / 3 | 2,258 | 2,784 | 1,409 | 801 | 58 | 262 | 253 | 1,994 |
| Grappler (`swing`) | 13 / 5 | 2,757 | 2,760 | 1,424 | 1,282 | 0 | 0 | 54 | 1,965 |
| Apex (`racing`) | 9 / 4 | 2,139 | 2,641 | 876 | 942 | 290 | 272 | 260 | 2,320 |
| Flightpath (`bullseye`) | 11 / 4 | 2,307 | 2,566 | 1,409 | 849 | 257 | 0 | 51 | 1,776 |
| Swish (`bintoss`) | 13 / 5 | 2,254 | 2,549 | 1,344 | 860 | 293 | 0 | 52 | 1,781 |
| Pull! (`clayshoot`) | 25 / 9 | 2,389 | 2,525 | 1,409 | 919 | 165 | 0 | 31 | 1,734 |
| Downhill (`downhill`) | 11 / 5 | 2,264 | 2,515 | 1,409 | 806 | 28 | 20 | 251 | 1,724 |
| Top Bins (`freekick`) | 17 / 6 | 1,934 | 2,485 | 840 | 1,044 | 54 | 299 | 248 | 2,164 |
| High Rise (`skyline`) | 9 / 4 | 2,231 | 2,478 | 1,409 | 780 | 245 | 0 | 44 | 1,688 |
| Iron Wall (`bastion`) | 10 / 4 | 2,008 | 2,444 | 939 | 1,021 | 434 | 0 | 50 | 2,124 |
| Tenfall (`tendrop`) | 17 / 6 | 2,380 | 2,409 | 1,409 | 867 | 106 | 0 | 27 | 1,619 |
| Wavefront (`wavefront`) | 3 / 2 | 2,370 | 2,374 | 1,408 | 916 | 0 | 0 | 50 | 1,584 |
| Bonk (`whack`) | 16 / 6 | 2,364 | 2,364 | 1,409 | 887 | 46 | 0 | 23 | 1,574 |
| Double Take (`spotdiff`) | 56 / 20 | 1,596 | 2,328 | 1,403 | 171 | 725 | 0 | 29 | 1,860 |
| Home Run (`homerun`) | 17 / 6 | 1,905 | 2,315 | 813 | 1,041 | 409 | 0 | 51 | 1,994 |
| Crazy Golf (`minigolf`) | 11 / 5 | 1,788 | 2,310 | 816 | 797 | 118 | 316 | 262 | 2,062 |
| Fission (`burst`) | 8 / 3 | 2,256 | 2,260 | 1,409 | 798 | 0 | 0 | 52 | 1,470 |
| Landing Lights (`landing`) | 36 / 13 | 2,238 | 2,240 | 1,403 | 801 | 0 | 0 | 36 | 1,452 |
| Rally (`rally`) | 7 / 3 | 2,212 | 2,216 | 1,409 | 761 | 0 | 0 | 45 | 1,426 |
| Tempo (`beat`) | 9 / 4 | 1,977 | 1,981 | 1,173 | 761 | 0 | 0 | 47 | 1,661 |
| Matchmaker (`pairmatch`) | 18 / 7 | 1,624 | 1,966 | 1,409 | 162 | 379 | 0 | 16 | 1,496 |
| Ringer (`alleyroll`) | 7 / 3 | 1,643 | 1,946 | 839 | 757 | 301 | 0 | 49 | 1,626 |
| Summit (`tripeaks`) | 4 / 2 | 1,878 | 1,882 | 872 | 769 | 190 | 0 | 51 | 1,561 |
| Five Hands (`fivehands`) | 6 / 2 | 1,856 | 1,861 | 864 | 755 | 190 | 0 | 53 | 1,540 |
| Hundred Metres (`sprint`) | 35 / 13 | 1,601 | 1,848 | 1,409 | 177 | 243 | 0 | 20 | 1,379 |
| Puck Rush (`puckrush`) | 8 / 3 | 1,632 | 1,840 | 910 | 675 | 206 | 0 | 49 | 1,519 |
| Cue Ball (`pool`) | 26 / 9 | 1,652 | 1,825 | 727 | 768 | 97 | 0 | 233 | 1,504 |
| Minefield (`minesweeper`) | 17 / 7 | 1,779 | 1,786 | 875 | 853 | 0 | 0 | 58 | 1,465 |
| Hover (`hover`) | 9 / 4 | 1,775 | 1,777 | 940 | 786 | 0 | 0 | 52 | 1,457 |
| Curl Champ (`curling`) | 18 / 6 | 1,604 | 1,776 | 616 | 813 | 295 | 0 | 53 | 1,455 |
| Meteor (`snake`) | 7 / 3 | 1,771 | 1,774 | 939 | 791 | 0 | 0 | 44 | 1,453 |
| Rummy Rush (`rummy`) | 8 / 4 | 1,764 | 1,769 | 799 | 726 | 190 | 0 | 55 | 1,448 |
| Free Cell (`freecell`) | 4 / 2 | 1,749 | 1,753 | 742 | 771 | 190 | 0 | 50 | 1,432 |
| Moon Climb (`ricochet`) | 13 / 5 | 1,741 | 1,743 | 902 | 787 | 0 | 0 | 54 | 1,423 |
| Spacewalk (`cross`) | 6 / 3 | 1,713 | 1,718 | 910 | 762 | 0 | 0 | 46 | 1,397 |
| Ball Tracker (`balltrack`) | 30 / 11 | 1,853 | 1,704 | 1,408 | 236 | 3 | 0 | 56 | 1,235 |
| Mahjong Solitaire (`mahjong`) | 7 / 3 | 1,689 | 1,694 | 751 | 771 | 121 | 0 | 50 | 1,373 |
| Night Shift (`nightshift`) | 4 / 2 | 1,681 | 1,684 | 902 | 732 | 0 | 0 | 50 | 1,364 |
| Checkout (`checkout`) | 40 / 13 | 1,656 | 1,684 | 1,409 | 215 | 21 | 0 | 38 | 1,214 |
| Counterweight (`balance`) | 47 / 15 | 1,666 | 1,677 | 1,409 | 206 | 25 | 0 | 37 | 1,207 |
| Skid (`iceslide`) | 33 / 12 | 1,659 | 1,671 | 1,409 | 196 | 34 | 0 | 33 | 1,202 |
| Gemstone (`matchup`) | 11 / 4 | 1,666 | 1,670 | 799 | 777 | 49 | 0 | 45 | 1,349 |
| The Storm (`storm`) | 10 / 4 | 1,658 | 1,664 | 939 | 670 | 0 | 0 | 56 | 1,343 |
| Blockzone (`blockfall`) | 5 / 2 | 1,659 | 1,661 | 852 | 761 | 0 | 0 | 49 | 1,341 |
| The Divide (`divide`) | 11 / 4 | 1,657 | 1,661 | 939 | 670 | 0 | 0 | 53 | 1,340 |
| Safe Cracker (`safe`) | 24 / 8 | 1,812 | 1,661 | 1,392 | 245 | 0 | 0 | 23 | 1,197 |
| Gridlock (`unblock`) | 34 / 11 | 1,676 | 1,656 | 1,409 | 217 | 0 | 0 | 30 | 1,187 |
| Lightbender (`laser`) | 45 / 15 | 1,656 | 1,656 | 1,409 | 180 | 31 | 0 | 36 | 1,187 |
| The Reactor (`reactor`) | 7 / 3 | 1,649 | 1,655 | 939 | 670 | 0 | 0 | 47 | 1,335 |
| Topsy-Turvy (`gravity`) | 34 / 11 | 1,638 | 1,651 | 1,409 | 201 | 0 | 0 | 41 | 1,181 |
| Polypotions (`tubes`) | 15 / 6 | 1,791 | 1,650 | 1,386 | 239 | 0 | 0 | 25 | 1,188 |
| Integer Pyramid (`numpyramid`) | 41 / 14 | 1,622 | 1,650 | 1,409 | 187 | 20 | 0 | 34 | 1,180 |
| Island Link (`bridges`) | 21 / 8 | 1,643 | 1,649 | 1,386 | 243 | 0 | 0 | 21 | 1,187 |
| Interlock (`tilegrid`) | 16 / 6 | 1,654 | 1,645 | 1,407 | 202 | 8 | 0 | 29 | 1,176 |
| Swapword (`swapword`) | 15 / 6 | 1,636 | 1,639 | 1,407 | 189 | 7 | 0 | 36 | 1,170 |
| Forage (`wordhunt`) | 21 / 8 | 1,634 | 1,636 | 1,405 | 193 | 7 | 0 | 31 | 1,168 |
| Lookout (`wordsearch`) | 19 / 7 | 1,625 | 1,633 | 1,405 | 202 | 0 | 0 | 27 | 1,165 |
| Box Six (`sudoku`) | 22 / 7 | 1,625 | 1,632 | 1,408 | 201 | 0 | 0 | 22 | 1,162 |
| Mosaic (`nonogram`) | 21 / 8 | 1,630 | 1,630 | 1,408 | 199 | 0 | 0 | 23 | 1,161 |
| Regions (`fillomino`) | 14 / 6 | 1,626 | 1,630 | 1,408 | 207 | 0 | 0 | 15 | 1,161 |
| Don’t Break the Chain (`chain`) | 31 / 11 | 1,621 | 1,630 | 1,409 | 198 | 0 | 0 | 22 | 1,160 |
| Nucleus (`wordsmith`) | 21 / 7 | 1,661 | 1,629 | 1,409 | 189 | 0 | 0 | 30 | 1,159 |
| Ballpark (`numline`) | 37 / 12 | 1,611 | 1,629 | 1,409 | 180 | 6 | 0 | 33 | 1,159 |
| Exact (`target`) | 43 / 11 | 1,613 | 1,629 | 1,409 | 183 | 3 | 0 | 33 | 1,159 |
| Gold Rush (`goldrush`) | 18 / 6 | 1,624 | 1,627 | 852 | 720 | 0 | 0 | 54 | 1,306 |
| Colour Flood (`flood`) | 24 / 9 | 1,619 | 1,626 | 1,392 | 208 | 0 | 0 | 26 | 1,162 |
| Roundabout (`letterwheel`) | 21 / 8 | 1,664 | 1,626 | 1,409 | 186 | 0 | 0 | 31 | 1,156 |
| Slider (`wordslide`) | 17 / 7 | 1,621 | 1,622 | 1,407 | 173 | 0 | 0 | 42 | 1,153 |
| Hanoi (`tower`) | 13 / 5 | 1,673 | 1,619 | 1,386 | 212 | 0 | 0 | 22 | 1,158 |
| Tents and Trees (`tents`) | 16 / 6 | 1,604 | 1,618 | 1,408 | 180 | 32 | 0 | 24 | 1,149 |
| Kakuro (`kakuro`) | 15 / 6 | 1,606 | 1,617 | 1,409 | 178 | 0 | 0 | 29 | 1,147 |
| Pipeline (`pipes`) | 39 / 14 | 1,598 | 1,611 | 1,392 | 184 | 0 | 0 | 35 | 1,147 |
| Tessellate (`blockparty`) | 36 / 12 | 1,600 | 1,610 | 1,398 | 168 | 14 | 0 | 31 | 1,145 |
| Shikaku (`shikaku`) | 10 / 4 | 1,602 | 1,610 | 1,408 | 182 | 0 | 0 | 19 | 1,140 |
| Strikeout (`strikeout`) | 34 / 11 | 1,628 | 1,608 | 1,409 | 164 | 0 | 0 | 35 | 1,139 |
| Ascend (`numhunt`) | 19 / 8 | 1,602 | 1,607 | 1,409 | 183 | 0 | 0 | 16 | 1,138 |
| Chroma Lines (`flow`) | 31 / 11 | 1,593 | 1,604 | 1,392 | 182 | 0 | 0 | 30 | 1,140 |
| Lamplighter (`lightup`) | 12 / 5 | 1,600 | 1,603 | 1,408 | 177 | 0 | 0 | 18 | 1,134 |
| Pinball (`pinball`) | 9 / 4 | 1,599 | 1,602 | 721 | 837 | 0 | 0 | 44 | 1,282 |
| Heave (`push`) | 43 / 16 | 1,589 | 1,602 | 1,386 | 181 | 0 | 0 | 36 | 1,140 |
| Flash (`reaction`) | 24 / 8 | 1,602 | 1,602 | 1,409 | 181 | 0 | 0 | 11 | 1,132 |
| Turntable (`rings`) | 35 / 12 | 1,730 | 1,586 | 1,398 | 155 | 0 | 0 | 33 | 1,120 |
| Loopline (`fences`) | 18 / 8 | 1,579 | 1,585 | 1,392 | 172 | 0 | 0 | 21 | 1,121 |
| Trail (`trail`) | 18 / 7 | 1,572 | 1,583 | 1,386 | 169 | 14 | 0 | 22 | 1,121 |
| Labyrinth (`maze`) | 29 / 10 | 1,576 | 1,577 | 1,402 | 155 | 0 | 0 | 20 | 1,110 |
| Circuit Duel (`circuit`) | 10 / 4 | 1,570 | 1,576 | 852 | 670 | 0 | 0 | 54 | 1,255 |
| Charge & Bank (`chargebank`) | 11 / 4 | 1,570 | 1,576 | 852 | 670 | 0 | 0 | 54 | 1,255 |
| True Colours (`truecolours`) | 33 / 11 | 1,557 | 1,570 | 1,409 | 132 | 0 | 0 | 29 | 1,100 |
| Word Thief (`wordthief`) | 16 / 6 | 1,571 | 1,562 | 1,405 | 132 | 0 | 0 | 26 | 1,094 |
| Codebreaker (`codebreaker`) | 17 / 7 | 1,709 | 1,558 | 1,408 | 132 | 0 | 0 | 18 | 1,089 |
| Round Trip (`roundtrip`) | 25 / 9 | 1,554 | 1,558 | 1,408 | 132 | 0 | 0 | 18 | 1,088 |
| Snap (`snap`) | 17 / 7 | 1,552 | 1,557 | 1,409 | 132 | 0 | 0 | 16 | 1,087 |
| Crowns (`queens`) | 12 / 5 | 1,552 | 1,555 | 1,408 | 132 | 0 | 0 | 15 | 1,085 |
| Blueprint (`blueprint`) | 26 / 10 | 1,697 | 1,555 | 1,398 | 132 | 0 | 0 | 25 | 1,089 |
| Bomb Defusal (`bomb`) | 27 / 9 | 1,582 | 1,553 | 1,386 | 168 | 0 | 0 | 0 | 1,091 |
| Three Cups (`cups`) | 19 / 7 | 1,545 | 1,551 | 1,403 | 132 | 0 | 0 | 16 | 1,083 |
| Untangle (`untangle`) | 23 / 9 | 1,541 | 1,549 | 1,398 | 132 | 0 | 0 | 19 | 1,083 |
| Trio (`trio`) | 15 / 6 | 1,539 | 1,545 | 1,398 | 132 | 0 | 0 | 16 | 1,079 |

### The 3D models

Seven arcade games are switched on for 3D on the looks branches (Tilt, Crazy Golf, Cue Ball, Downhill, Top Bins, Apex, Slipstream),
and the puzzles Ball Tracker, Turntable, Codebreaker and Blueprint. The 3D engine is 153 KB gzipped, once.

| Model | Branch | KB | Triangles | What is in it |
| --- | --- | --- | --- | --- |
| `bastion/bastion.glb` | action-3d | **914** | 23,985 | 463 KB of points, 140 of faces, 185 of pictures; Iron Wall is not switched on, so nobody downloads it yet |
| `captain/captain.glb` | foundations | 316 | 15,864 | Captain Joulz, all shape; Crazy Golf uses it |
| `freekick/freekick.glb` | sports-c | 299 | 13,330 | the players and goal |
| `racing/racing.glb` | sports-c | 272 | 16,099 | the cars |
| `slipstream/riders.glb` | sports-c | 230 | 12,239 | the riders |
| `tilttable/tilttable.glb` | strategy | 177 | 8,924 | the table |

The other models were already on the batch and are under 100 KB each. If Iron Wall's 3D is switched on it becomes the
heaviest game without music, 2,604 KB.

### Every game over 1.5 MB, and how to cut it

**All 109 are over 1.5 MB with their music**, from 1,545 KB to 3,765 KB. The table above says what is in each. In order of what it saves:

1. **Music: re-save the 192 kbps tracks at 128 kbps.** Saves about 470 KB in most games, more in the long ones, and 19 MB of
   the 77 MB of music overall. The other game tracks are already 128, so it is a quality the app already ships, but it is Joe's call. 42 of the 64 tracks are
   at 192 kbps.
2. **Three background sounds are fetched by all 53 games that use the arcade sound set, and each is used by one to four.** `arc_space_ambience` (Orbit),
   `arc_sea_waves` (Coral Pop) and `arc_marble_roll` (Tilt, Crazy Golf, Ball Tracker, Topsy-Turvy). Loading them only there saves 320 KB in the others.
   Cuts 1 and 2 bring 78 of the 109 under 1.5 MB.
3. **Shorten the long tracks to about a minute.** Rainbow Bridge and Outpost share a two-minute track of 2,808 KB. Orbit, Swerve,
   Vertigo and Touchdown share a 90-second one of 2,099 KB. Tilt, Coral Pop and Breaker have 90-second tracks of their own.

**Over 1.5 MB without music** (only once the looks are in):

| Game | KB | What is in it | How to cut it |
| --- | --- | --- | --- |
| Apex (`racing`) | 1,765 | 942 sounds, 290 pictures, 272 model, 260 code | cut 2; about 21 car pictures (250 KB) look to be for the 2D view: check, then skip them in 3D; squash the model (135 KB with Brotli) |
| Top Bins (`freekick`) | 1,645 | 1,044 sounds (147 a crowd loop), 299 model, 248 code | cut 2; squash the model (137 KB with Brotli) |
| Orbit (`orbit`) | 1,623 | 853 sounds, 717 pictures | drop the old planet pictures if the new `worlds.webp` replaces them (check first); cut 2 for the sea and marble sounds |

Close behind: Iron Wall 1,506, Roofbound 1,504, Home Run 1,501, Crazy Golf 1,493 and **Common Ground 1,418**. Common Ground fetches all 91
of its pictures (1,270 KB) for every round; a deal uses 31 on Easy, 57 on Normal, 73 on Hard and all 91 on Expert. Double Take fetches
all three scenes (725 KB) and a round uses two. Fetching only what the deal uses would save about 470 KB and 240 KB on Normal. Counting code unzipped, 11 games pass 1.5 MB without music: those three plus Crazy Golf, Slipstream,
Tilt, Downhill, Cue Ball, Roofbound, Iron Wall and Home Run.

"Squash the model" means serving it Brotli-compressed or with meshopt; the models compress to about half. Cloudflare was not checked
for whether it compresses `.glb` files by itself.

## 3. Checks

All run locally on this branch; none on a phone. Where one failed, it was run again on the untouched batch.

**Pass, after the changes**

| Area | Checks |
| --- | --- |
| Self-replay and legacy replay | arcade-self-replay-check (all 8 parts), replay-check (720 stored runs), orbit-legacy-replay-check, standard-legacy-check, d6-legacy-check, comebacks2-legacy-check, action-gameplay-legacy-check, logic-agreed-b-legacy-check, ghosts-check |
| Outpost | outpost-check, outpost-crossing-check, three-outpost-check, arcade-standard-check (outpost), arcade-play-check (outpost) |
| Hanoi and Codebreaker | tower-scatter-check, tower-agreed-check, codebreaker-check, codebreaker-agreed-check, logic-current-check |
| Scoring and reveal | partial-credit-check, round-max-check, tie-break-check, reveal-score-check, standard-live-check (built app), arcade-fx-check (all 8 parts) |
| The build | server-ascii-check (new; 10 of 10 runs), server-task-check, vite-guard-check, build-marker-check, ci-shards-check, no-side-effect-imports-check, design-lint-check |
| Checks that read `vite.config.ts` or the server | leaderboards-check, ops-watch-check, push-notifications-check, rated-matchmaking-check, ratings-check, room-presence-check, security-trials-check, tournaments-check, practice-seal-check, security-fixes-check |

TypeScript passes. The production build passes, and so do the builds of `main` and of the scratch merge. ESLint reports only
formatting (prettier) lines in the changed files, as it does across these files already.

**Fail, and fail the same way on the untouched batch** (not caused here, not changed; the full suite will show them):

| Check | What it says |
| --- | --- |
| standard-logic-check | 7 failures, Box Six and Colour Flood scores (such as "sudoku finished slow: got 188, want 178") |
| depth-d6-check | 32 failures of 6,726, Box Six legacy deals |
| sound-review-fixes-check | `blockparty.finish` and others have no sound file of their own |
| round-engine-parity-check | 4 deals differ from the recorded ones |
| results-addup-check | a stored Tenfall run's rows add up to 344, not its stored 194 |
| room-practice-grade-check | 7 problems, such as Three Cups graded differently in a room and in practice |

**Timed out:** arcade-fx-check run whole passed my 580 s cap and arcade-self-replay-check run whole passed the runner's 300 s; both then passed
in parts. trio-check passed my first 110 s cap; it then passed whole in 162 s (80,750 assertions).

**Pass, before the changes** (run to collect real perfect answers; they do not read the changed files): snap-check, cups-check, cups-server-check, queens-check,
queens-agreed-check, trio-short-check, sprint-check, sprint-agreed-check, wordthief-check, common-ground-check, roundtrip-check,
roundtrip-200-check, truecolours-check, truecolours-200-check, snap-agreed-check, truecolours-agreed-check, thief-play-check, storm-check,
landing-200-check, blockzone6-check, homerun-v9-check, and arcade-standard-check for burst, landing, bastion, slipstream, circuit, homerun,
curling, blockfall, storm, pool, downhill, wavefront, nightshift, pinball and tilt.

## Every game at every level

The slowest grade in ms, first or repeat, after the fixes; and the most allocated, MB.

| Game | Easy | Normal | Hard | Expert | MB |
| --- | --- | --- | --- | --- | --- |
| Ringer (`alleyroll`) | 6.3 | 8.2 | 6.1 | 8.2 | 5.3 |
| Counterweight (`balance`) | 12 | 0.4 | 0.4 | 0.5 | 0.6 |
| Ball Tracker (`balltrack`) | 2.5 | 0.8 | 9.6 | 7.9 | 7.2 |
| Iron Wall (`bastion`) | 11 | 11 | 8.4 | 9.1 | 13 |
| Tempo (`beat`) | 18 | 24 | 34 | 28 | 23 |
| Swish (`bintoss`) | 10 | 9.2 | 8.4 | 9.7 | 6.1 |
| Blockzone (`blockfall`) | 9.5 | 13 | 2.8 | 2.4 | 12 |
| Tessellate (`blockparty`) | 2.1 | 0.6 | 0.9 | 1.0 | 0.9 |
| Blueprint (`blueprint`) | 1.5 | 1.0 | 0.7 | 1.0 | 0.8 |
| Bomb Defusal (`bomb`) | 1.1 | 0.3 | 0.3 | 0.4 | 0.1 |
| Breaker (`breaker`) | 19 | 14 | 16 | 14 | 15 |
| Island Link (`bridges`) | 1.2 | 0.6 | 0.3 | 0.3 | 0.1 |
| Coral Pop (`bubble`) | 20 | 11 | 29 | 5.0 | 18 |
| Flightpath (`bullseye`) | 5.8 | 4.2 | 6.7 | 5.8 | 4.3 |
| Fission (`burst`) | 30 | 16 | 39 | 25 | 40 |
| Don’t Break the Chain (`chain`) | 1.7 | 0.4 | 0.5 | 0.4 | 0.2 |
| Charge & Bank (`chargebank`) | 12 | 17 | 15 | 6.9 | 16 |
| Checkout (`checkout`) | 1.1 | 0.5 | 0.4 | 0.5 | 0.2 |
| Circuit Duel (`circuit`) | 11 | 3.4 | 3.5 | 3.6 | 6.1 |
| Pull! (`clayshoot`) | 28 | 25 | 28 | 29 | 27 |
| Codebreaker (`codebreaker`) | 1.1 | 0.9 | 7.3 | 66 | 75 |
| Common Ground (`commonground`) | 0.9 | 0.7 | 0.5 | 0.5 | 0.3 |
| Spacewalk (`cross`) | 5.2 | 1.6 | 1.6 | 1.4 | 2.4 |
| Three Cups (`cups`) | 7.6 | 0.2 | 0.1 | 0.2 | 0.7 |
| Curl Champ (`curling`) | 58 | 47 | 33 | 29 | 36 |
| The Divide (`divide`) | 31 | 10 | 8.0 | 4.9 | 17 |
| Downhill (`downhill`) | 44 | 33 | 38 | 36 | 45 |
| Loopline (`fences`) | 0.8 | 0.3 | 0.3 | 0.2 | 0.1 |
| Regions (`fillomino`) | 0.7 | 0.2 | 0.1 | 0.1 | 0.1 |
| Five Hands (`fivehands`) | 2.3 | 1.4 | 2.0 | 1.8 | 1.6 |
| Roofbound (`flip`) | 13 | 16 | 15 | 16 | 14 |
| Colour Flood (`flood`) | 1.4 | 0.6 | 0.7 | 1.1 | 1.1 |
| Chroma Lines (`flow`) | 1.2 | 0.9 | 0.5 | 0.4 | 0.2 |
| Free Cell (`freecell`) | 31 | 23 | 25 | 20 | 29 |
| Top Bins (`freekick`) | 8.9 | 11 | 10 | 7.8 | 8.3 |
| Gold Rush (`goldrush`) | 43 | 46 | 37 | 33 | 29 |
| Topsy-Turvy (`gravity`) | 5.7 | 6.3 | 7.9 | 5.3 | 6.3 |
| Home Run (`homerun`) | 14 | 14 | 11 | 14 | 10.0 |
| Hover (`hover`) | 23 | 23 | 27 | 20 | 24 |
| Skid (`iceslide`) | 9.0 | 35 | 37 | 161 | 81 |
| Rainbow Bridge (`inkbridge`) | 33 | 40 | 37 | 34 | 30 |
| Kakuro (`kakuro`) | 0.7 | 0.2 | 0.2 | 0.3 | 0.0 |
| Landing Lights (`landing`) | 8.1 | 6.3 | 3.6 | 3.0 | 11 |
| Lightbender (`laser`) | 1.6 | 0.5 | 0.4 | 0.3 | 0.1 |
| Roundabout (`letterwheel`) | 1.2 | 0.4 | 0.5 | 0.4 | 0.2 |
| Lamplighter (`lightup`) | 1.0 | 0.6 | 0.6 | 0.4 | 0.3 |
| Mahjong Solitaire (`mahjong`) | 23 | 26 | 23 | 17 | 28 |
| Gemstone (`matchup`) | 17 | 23 | 14 | 18 | 25 |
| Labyrinth (`maze`) | 1.6 | 1.6 | 2.1 | 6.2 | 7.3 |
| Minefield (`minesweeper`) | 5.2 | 13 | 7.5 | 24 | 28 |
| Crazy Golf (`minigolf`) | 52 | 43 | 44 | 54 | 56 |
| Night Shift (`nightshift`) | 70 | 88 | 73 | 87 | 118 |
| Mosaic (`nonogram`) | 0.6 | 0.3 | 0.3 | 0.3 | 0.0 |
| Ascend (`numhunt`) | 9.0 | 1.2 | 0.9 | 1.3 | 0.6 |
| Ballpark (`numline`) | 1.8 | 0.3 | 0.3 | 0.3 | 0.1 |
| Integer Pyramid (`numpyramid`) | 1.3 | 0.8 | 0.5 | 1.1 | 0.6 |
| Orbit (`orbit`) | 25 | 31 | 26 | 24 | 31 |
| Outpost (`outpost`) | 123 | 263 | 239 | 183 | 125 |
| Matchmaker (`pairmatch`) | 0.8 | 0.3 | 0.3 | 0.3 | 0.1 |
| Pinball (`pinball`) | 155 | 164 | 65 | 74 | 61 |
| Pipeline (`pipes`) | 1.0 | 0.2 | 0.2 | 0.2 | 0.0 |
| Cue Ball (`pool`) | 683 | 394 | 525 | 519 | 110 |
| Puck Rush (`puckrush`) | 29 | 29 | 26 | 123 | 117 |
| Heave (`push`) | 2.9 | 2.0 | 2.0 | 2.4 | 3.3 |
| Crowns (`queens`) | 2.3 | 0.8 | 1.0 | 1.3 | 1.4 |
| Apex (`racing`) | 25 | 18 | 29 | 20 | 21 |
| Rally (`rally`) | 34 | 30 | 19 | 28 | 28 |
| Flash (`reaction`) | 7.7 | 0.6 | 0.7 | 0.3 | 0.6 |
| The Reactor (`reactor`) | 31 | 25 | 28 | 51 | 66 |
| Moon Climb (`ricochet`) | 27 | 17 | 22 | 23 | 19 |
| Turntable (`rings`) | 5.4 | 14 | 20 | 33 | 32 |
| Round Trip (`roundtrip`) | 0.9 | 0.2 | 0.2 | 6.1 | 3.8 |
| Rummy Rush (`rummy`) | 11 | 11 | 5.6 | 6.5 | 8.5 |
| Safe Cracker (`safe`) | 1.1 | 0.4 | 9.1 | 9.9 | 2.4 |
| Shikaku (`shikaku`) | 1.0 | 0.4 | 0.4 | 0.4 | 0.1 |
| High Rise (`skyline`) | 4.7 | 2.8 | 3.6 | 2.6 | 1.5 |
| Slipstream (`slipstream`) | 34 | 24 | 25 | 19 | 19 |
| Meteor (`snake`) | 11 | 11 | 5.1 | 2.9 | 19 |
| Snap (`snap`) | 1.3 | 0.5 | 0.3 | 0.2 | 0.1 |
| Double Take (`spotdiff`) | 1.3 | 0.3 | 0.3 | 0.3 | 0.1 |
| Hundred Metres (`sprint`) | 13 | 7.7 | 1.3 | 2.3 | 1.1 |
| The Storm (`storm`) | 16 | 26 | 3.4 | 3.6 | 22 |
| Strikeout (`strikeout`) | 31 | 0.3 | 0.2 | 0.2 | 30 |
| Box Six (`sudoku`) | 0.6 | 0.2 | 0.2 | 0.2 | 0.0 |
| Swapword (`swapword`) | 0.9 | 0.2 | 0.4 | 0.2 | 0.1 |
| Swerve (`swerve`) | 20 | 16 | 17 | 10 | 24 |
| Grappler (`swing`) | 44 | 37 | 39 | 23 | 33 |
| Exact (`target`) | 12 | 35 | 60 | 43 | 39 |
| Tenfall (`tendrop`) | 33 | 33 | 30 | 32 | 31 |
| Tents and Trees (`tents`) | 1.8 | 0.4 | 0.3 | 0.4 | 0.1 |
| Interlock (`tilegrid`) | 33 | 0.2 | 0.3 | 0.3 | 30 |
| Tilt (`tilt`) | 39 | 32 | 114 | 224 | 95 |
| Touchdown (`touchdown`) | 18 | 14 | 11 | 9.9 | 15 |
| Hanoi (`tower`) | 8.6 | 64 | 239 | 240 | 29 |
| Trail (`trail`) | 0.7 | 0.2 | 0.2 | 0.2 | 0.0 |
| Trio (`trio`) | 2.3 | 0.6 | 0.5 | 0.5 | 0.5 |
| Summit (`tripeaks`) | 12 | 8.6 | 4.9 | 3.3 | 7.7 |
| True Colours (`truecolours`) | 1.1 | 0.2 | 0.2 | 0.2 | 0.1 |
| Polypotions (`tubes`) | 1.3 | 0.3 | 0.3 | 0.3 | 0.1 |
| Gridlock (`unblock`) | 61 | 168 | 138 | 172 | 20 |
| Untangle (`untangle`) | 1.9 | 2.0 | 1.2 | 1.4 | 1.9 |
| Vertigo (`vertigo`) | 15 | 11 | 14 | 17 | 12 |
| Wavefront (`wavefront`) | 124 | 106 | 126 | 90 | 86 |
| Bonk (`whack`) | 23 | 19 | 24 | 25 | 23 |
| Forage (`wordhunt`) | 2.1 | 0.4 | 0.4 | 0.4 | 0.2 |
| Lookout (`wordsearch`) | 0.8 | 0.6 | 0.5 | 0.4 | 0.3 |
| Slider (`wordslide`) | 36 | 21 | 38 | 28 | 31 |
| Nucleus (`wordsmith`) | 33 | 0.8 | 0.6 | 0.5 | 31 |
| Word Thief (`wordthief`) | 102 | 79 | 59 | 92 | 46 |

## The looks branches measured

Several have moved since (24 December, about 14:00 UTC).

| Branch | Commit |
| --- | --- |
| `claude/looks-action-2d-dec24` | `816c5095` |
| `claude/looks-action-3d-dec24` | `fa5a7268` |
| `claude/looks-attention-dec24` | `4bfe2078` |
| `claude/looks-cards-dec24` | `696c44ae` |
| `claude/looks-foundations-dec24` | `1239a2a1` |
| `claude/looks-joulz-dec24` | `2594e1c3` |
| `claude/looks-logic-a-dec24` | `8da6ade6` |
| `claude/looks-logic-b-dec24` | `c05447d6` |
| `claude/looks-logic-c-dec24` | `715896d4` |
| `claude/looks-number-dec24` | `e126ac4f` |
| `claude/looks-pattern-a-dec24` | `2c31474b` |
| `claude/looks-pattern-b-dec24` | `22581db4` |
| `claude/looks-retro-a-dec24` | `8495f96a` |
| `claude/looks-retro-b-dec24` | `f2529223` |
| `claude/looks-speed-a-dec24` | `2572ef65` |
| `claude/looks-speed-b-dec24` | `9a49edc7` |
| `claude/looks-sports-a-dec24` | `b5727983` |
| `claude/looks-sports-b-dec24` | `7b1eb348` |
| `claude/looks-sports-c-dec24` | `66766707` |
| `claude/looks-strategy-dec24` | `dceebbbf` |
| `claude/looks-word-a-dec24` | `f7ed387d` |
| `claude/looks-word-b-dec24` | `b347d4c1` |
