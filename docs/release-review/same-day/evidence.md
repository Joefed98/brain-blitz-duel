# Selected cloud checks

Full-depth runner results on 419266928. Includes unsuccessful first attempts. The Meteor warm traces are summarised separately.

## arcade-score-bands-check.ts

 pass 3.7 s

~~~text
Arcade score bands: 31821 checks passed — 88 stored runs replay unchanged, the same logs replay on the band revisions without desync, curves, one-short gaps, idle runs and the Coral Pop queue
~~~

## cards-offline-stamps-check.ts

 pass 7.7 s

~~~text
mahjong 5 pack replaced, queued old deal preserved and bests separate across reload
~~~

## classic-clock-check.ts

 pass 2.9 s

~~~text
PASS 144 live and queued deadline cases plus 12 pre-upgrade tokens
~~~

## practice-progress-check.ts

 pass 17.3 s

~~~text
PASS: practice stars, bests and gems are the server's, from graded runs only, the same on every device.
~~~

## retirement-check.ts

 pass 11.7 s

~~~text
retirement-check: 71 passed, 0 failed
~~~

## answer-board-size-check.ts

 pass 1196.0 s

~~~text
PASS answer-board-size-check: 184 answer reveals (46 puzzles at 375x667 and 390x844, at a stored 176 and a low 92), all recorded minima met including the listed painted-scene and Flow references
~~~

## arcade-device-bottom-check.ts@6/8

 fail 128.3 s

~~~text
part 6/8: snake bottom edge (full)
  snake iphone11-app bottom edge: waitFor: Timeout 90000ms exceeded.
FAIL: 1 problem(s) (0/0 games measured)
~~~

## arcade-device-bottom-check.ts@7/8

 fail 196.9 s

~~~text
part 7/8: snake bottom edge (reduced-motion)
FAIL snake bottom edge (reduced-motion) (iPhone 11 home-screen app, DPR 2): 313 frames over 300 ticks, 4 rock(s) landed (1 rock, 3-rock shower); 3238 finding(s) across 313 affected sample(s); the border held  with no pulse; 118 frame(s) under the success layer's edge effects (streak, SHOWER DODGED!) not judged
  snake iphone11-app bottom edge (reduced-motion): 3238 bottom-edge finding(s) in 313 of 313 attempted sample(s), 313 readable frame(s); first: frame 1: device row 1546 of the margin under the border is 100 % lit (want the screen's black)
  snake iphone11-app bottom edge (reduced-motion): the border did not hold #4BFF7A (none seen at rest, 0 pulse frame(s))
FAIL: 2 problem(s) (0/0 games measured)
~~~

## arcade-device-bottom-check.ts@8/8

 fail 134.7 s

~~~text
part 8/8: snake bottom edge (reduced-effects)
  snake iphone11-app bottom edge (reduced-effects): waitFor: Timeout 90000ms exceeded.
FAIL: 1 problem(s) (0/0 games measured)
~~~

## logic-room-deadline-check.ts

 pass 72.3 s

~~~text
}
~~~

## nav-check.ts

 timeout 301.5 s

~~~text
[run-checks] killed after 300000ms timeout (the check's process group and 6 other process(es) that carried its token)
~~~

## number-demos-check.ts@1/2

 fail 244.1 s

~~~text
FAIL equation: the intro's demo submits 25770 ms in, after its loop restarts (13578 ms)
FAIL balance: the intro's demo submits 39495 ms in, after its loop restarts (20587 ms)
FAIL numline: the intro's demo submits "8002,7785,2199,5302,1004,605,5394,7504,8101,3305,2157,6769,1128,8918,4154", the fixture "8002,7785,2199,5302,1004,605,5394,7504,8101,3305,2157,6769,1283,8918,4154"
FAIL measure: the intro's demo never submitted
FAIL: number-demos-check, 4 problem(s)
~~~

## number-demos-check.ts@2/2

 fail 128.5 s

~~~text
FAIL numpyramid: the intro's demo never submitted
FAIL: number-demos-check, 1 problem(s)
~~~

## number-input-check.ts

 pass 97.1 s

~~~text
PASS Counterweight hang, move and return
~~~

## practice-switch-check.ts

 pass 139.0 s

~~~text
PASS: practice-switch-check, 126 passed, 0 failed
~~~

## standard-live-check.ts

 pass 477.1 s

~~~text
PASS standard-live-check: 13 practice rounds (through the app) and 19 room rounds (the built room deal and grader) on the production build score the standard's 150 + speed + bonus
~~~

## nav-check.ts (solo retry)

 pass 142.2 s

~~~text
PASS: the navigation frame: destinations, no Play bar, /more and /play redirected, the avatar, Back to Home, tablets, the rail's tabs, More rows and keyboard, the launch screen and Tournaments for both kinds of player
~~~

## number-demos-check.ts@1/2 (solo retry)

 pass 69.8 s

~~~text
PASS: number-demos-check (8 demo(s), replayed in Chromium; 0 pending)
~~~

## number-demos-check.ts@2/2 (solo retry)

 pass 83.4 s

~~~text
PASS: number-demos-check (8 demo(s), replayed in Chromium; 0 pending)
~~~

## Local catalogue and database

~~~text
Live challenges 174 packs 65
Hidden Classic challenges [
  [ "symscan", 1 ], [ "countup", 2 ], [ "equation", 1 ], [ "measure", 3 ], [ "codeword",
    2
  ], [ "homerun", 3 ], [ "freekick", 3 ], [ "balltrack", 3 ], [ "pyramid", 3 ]
]
word 8 eligible, 5 dealt
number 6 eligible, 5 dealt
speed 6 eligible, 5 dealt
attention 4 eligible, 4 dealt
pattern 8 eligible, 5 dealt
logic 14 eligible, 5 dealt
retro 10 eligible, 5 dealt
sports 5 eligible, 5 dealt
cards 4 eligible, 4 dealt
action 6 eligible, 5 dealt
strategy 4 eligible, 4 dealt
Daily puzzle 46 games across 1000 seeds
Daily arcade 28 games across 1000 seeds
All nonempty room pick combinations passed
PASS 147 migrations, upgrade and stored progress
~~~
