# Check review

Existing assertions have not been edited. The only change to an existing check file appends the three replay entries. The minus lines below are the existing expectations. The plus lines are the measured results on this branch. They describe the differences for approval, without changing a test.

## Spacewalk

```diff
- cross-ladder-check.ts:94  LIVE_BANDS.cross.rev === CROSS_REV_LIGHT + 2  (15)
+ cross-ladder-check.ts:94  LIVE_BANDS.cross.rev === CROSS_REV_LIGHT + 3  (16)
- cross-rev11-check.ts, cross-x200-check.ts  rooms = CROSS_REV_FLOW + 4  (15)
+ cross-rev11-check.ts, cross-x200-check.ts  rooms = CROSS_REV_FLOW + 5  (16)
- cross-rev11-check.ts:182  LIVE_BANDS = crossRev 15, CROSS_V11_BAND_CURVE (150 at 76)
+ cross-rev11-check.ts:182  LIVE_BANDS = crossRev 16, CROSS_V16_BAND_CURVE (150 at 70)
- cross-rev11-check.ts:192  0.5 s, adds 10, up to 40
+ cross-rev11-check.ts:192  1.5 seconds, adds 10, up to 30
- cross-rev11-check.ts:194  Cross again and again; bonuses for no-stop streaks and close calls; hits cost. Up to 200.
+ cross-rev11-check.ts:194  Dock five times. Fast docks and no-stop streaks earn bonuses. Hits cost points. Up to 200.
```

## Wavefront

```diff
- wavefront-expand-check.ts:153  practice = WAV_REV_CHARGE + 2  (16)
+ wavefront-expand-check.ts:153  practice = WAV_REV_CHARGE + 4  (18)
- wavefront-phone-check.ts:111-112  practice = 16, live = 17, WAV_V12_BAND_CURVE
+ wavefront-phone-check.ts:111-112  practice = 18, live = 18, WAV_V18_BAND_CURVE
- wavefront-wide-check.ts:116,141-144,383  dealt/restored/live/practice = 17, demo = 16 or 17
+ wavefront-wide-check.ts:116,141-144,383  dealt/restored/live/practice = 18, demo = 18
- wavefront-wide-check.ts  0 of 2,000 draws differ from wavRev 17
+ wavefront-wide-check.ts  2,000 of 2,000 draws differ from wavRev 17
```

The new list is a subset of the earlier level seeds. The old 2,000-draw seed-membership assertion passes. The replays under the enlarged hulls are checked separately.

## Fission

```diff
- burst-standard-check.ts:117-119  rooms/live = 15, practice definition = 14
+ burst-standard-check.ts:117-119  rooms/live = 16, practice definition = 16
- fission-carry-check.ts:80-81  rooms/live = 15
+ fission-carry-check.ts:80-81  rooms/live = 16
- burst-small-check.ts:131-158  rooms/live/stamp = 15, practice/intro = 14, demos = [14, 15]
+ burst-small-check.ts:131-158  rooms/live/stamp = 16, practice/intro = 16, demos = [16]
- burst-small-check.ts:286-296  dealAt("burst", "normal", 5) = burstRev 15, seed 1719686143
+ burst-small-check.ts:286-296  dealAt("burst", "normal", 5) = burstRev 16, seed 974707114
- old oracle on expected deal   gradeAnswer = 200, replay = 200, lives penalty = 0
+ old oracle on new deal        gradeAnswer = 75, replay = 195, lives penalty = 5
```

The old oracle plays revision 14. The revision 16 puzzle has a different seed and collision width. Its old log does not match the new checkpoints. The old comparison should keep all its assertions and use the original deal, as separately verified below. The new deal has its own 200-point input log.

```diff
- const puzzle = dealAt("burst", "normal", PERFECT_DEAL);
+ const puzzle = withDealOptions({ pins: ["burstPreRedesign"] }, () => dealAt("burst", "normal", PERFECT_DEAL));
```

This returned revision 15, seed 1719686143, grade 200 and replay 200. The twelve paired draws at line 147 also compare the old list to a different bank. Their exact seed pairs are in the diagnostics below.

## Shared checks

```diff
- arcade-standard-check.ts:257,259  rooms and LIVE_BANDS = cross 15, wavefront 17, burst 15
+ arcade-standard-check.ts:257,259  rooms and LIVE_BANDS = cross 16, wavefront 18, burst 16
- arcade-standard-check.ts:302-304  Spacewalk 150 core, 40 No-stop streak, 10 Close calls
+ arcade-standard-check.ts:302-304  Spacewalk 150 core, 30 No-stop streak, 20 Fast docks
- arcade-standard-check.ts:302  Wavefront 150 core, 10 boss, 10 speed, 20 saucers, 10 weak points
+ arcade-standard-check.ts:302  Wavefront 130 core, 20 boss, 10 speed, 30 saucers, 10 weak points
- retro-overhaul-check.ts:289,294,638,642  generator and LIVE_BANDS = burst 15, wavefront 17
+ retro-overhaul-check.ts:289,294,638,642  generator and LIVE_BANDS = burst 16, wavefront 18
```

Several messages in retro-overhaul-check and burst-small-check still say 14 or 16. The comparisons in the source use the Overcharge constants 15 and 17.

## Play layout

The portrait gallery uses full-width stages. The old check at scripts/arcade-play-check.ts:700 requires a fixed ratio within one pixel. On a shorter display, holding that ratio shrinks the pieces and leaves side margins. Desktop retains the existing world fit.

```diff
- Spacewalk  height = width × 727 / 390
- Wavefront  height = width × 800 / 390
- Fission    height = width × 650 / 390
+ Spacewalk and Wavefront  375 × 599, 390 × 632, 390 × 776, 430 × 864
+ Fission                  375 × 555, 390 × 588, 390 × 732, 430 × 820
```

## Command results

- Pass · `arcade-help-bands-check`
- Fail · `arcade-play-check cross wavefront burst`
- Pass · `arcade-score-bands-check`
- Pass · `arcade-self-replay-check`
- Pass · `arcade-skill-bands --rev=now --seeds=30 --levels=average,near,perfect (measurement)`
- Fail · `arcade-standard-check`
- Pass · `burst-ladder-check`
- Pass · `burst-renderer-performance-check`
- Fail · `burst-small-check`
- Fail · `burst-standard-check`
- Pass · `burst-swing-score-check`
- Fail · `cross-ladder-check`
- Fail · `cross-rev11-check`
- Fail · `cross-x200-check`
- Pass · `design-lint-check`
- Fail · `fission-carry-check`
- Pass · `fission-repeat-check`
- Pass · `reduced-motion-end-check`
- Pass · `retro-b-check`
- Pass · `retro-b-legacy`
- Pass · `retro-levels-check`
- Fail · `retro-overhaul-check`
- Pass · `tsc --noEmit -p tsconfig.json`
- Pass · `wavefront-deal-check`
- Fail · `wavefront-expand-check`
- Pass · `wavefront-ladder-check`
- Fail · `wavefront-phone-check`
- Pass · `wavefront-ships-check`
- Fail · `wavefront-wide-check`

The three appended self-replays also passed a focused 40-run repeat for each current stamp. The complete suite started before the final formation and checkpoint changes. The focused repeat ran on the final simulations.

## Failure output

### arcade-play-check

```text
[1/3] FAIL burst (dev server 5670 MB): layout 375x667: arena 375.0x555.0 is not the 390:650 world aspect
[2/3] FAIL wavefront (dev server 5583 MB): layout 375x667: arena 375.0x599.0 is not the 390:800 world aspect
[3/3] FAIL cross (dev server 5567 MB): layout 375x667: arena 375.0x599.0 is not the 390:727 world aspect
dev server memory: peak 5670 MB after a game; 0 restart(s) over the 7000 MB line (restarts only in the desktop pass)
FAIL burst      runs  1 · ticks  933 · timer 90→75 s · frame 17.9 ms (baseline 16.7) · max step 10.6 px/tick (ball0 at tick 127)
       layout 375x667: arena 375.0x555.0 is not the 390:650 world aspect
       layout 390x700: arena 390.0x588.0 is not the 390:650 world aspect
       layout 390x844: arena 390.0x732.0 is not the 390:650 world aspect
       layout 430x932: arena 430.0x820.0 is not the 390:650 world aspect
FAIL wavefront  runs  1 · ticks  935 · timer 90→75 s · frame 20.1 ms (baseline 16.7) · max step 0.0 px/tick
       layout 375x667: arena 375.0x599.0 is not the 390:800 world aspect
       layout 390x700: arena 390.0x632.0 is not the 390:800 world aspect
       layout 390x844: arena 390.0x776.0 is not the 390:800 world aspect
       layout 430x932: arena 430.0x864.0 is not the 390:800 world aspect
FAIL cross      runs  2 · ticks  931 · timer 60→56 s · frame 17.6 ms (baseline 16.7) · max step 26.0 px/tick (walker at tick 40)
       layout 375x667: arena 375.0x599.0 is not the 390:727 world aspect
       layout 390x700: arena 390.0x632.0 is not the 390:727 world aspect
       layout 390x844: arena 390.0x776.0 is not the 390:727 world aspect
       layout 430x932: arena 430.0x864.0 is not the 390:727 world aspect
FAIL: 3 of 3 arcade games: burst, wavefront, cross
```

### arcade-standard-check

```text
  - burst: rooms deal burstRev 15 (got 16)
  - burst: LIVE_BANDS lists burstRev 15 (has burstRev 16)
  - cross: rooms deal crossRev 15 (got 16)
  - cross: LIVE_BANDS lists crossRev 15 (has crossRev 16)
  - cross: the help states No-stop streak's maximum 40
  - cross: the help names Close calls
  - cross: the help says "Close calls"
  - wavefront: rooms deal wavRev 17 (got 18)
  - wavefront: LIVE_BANDS lists wavRev 17 (has wavRev 18)
  - wavefront: the help states Ships, hits and waves's maximum 150
FAIL arcade-standard-check: 10 of 6352 checks failed
```

### burst-small-check

```text
FAIL burst-small-check: 25 of 418 checks failed
  ✗ rooms deal burstRev 15 (burstRev 14's play with Overcharge)
  ✗ easy: the level deal is burstRev 15 (16, easy)
  ✗ hard: the level deal is burstRev 15 (16, hard)
  ✗ expert: the level deal is burstRev 15 (16, expert)
  ✗ normal deal 0: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 346292914 / 32949639)
  ✗ normal deal 5: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 1552559434 / 1664169656)
  ✗ normal deal 31: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 974707114 / 813748957)
  ✗ easy deal 0: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 1512584765 / 32949639)
  ✗ easy deal 5: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 1724429715 / 1664169656)
  ✗ easy deal 31: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 2048639558 / 813748957)
  ✗ hard deal 0: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 1248437562 / 32949639)
  ✗ hard deal 5: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 2136024942 / 1664169656)
  ✗ hard deal 31: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 635750602 / 813748957)
  ✗ expert deal 0: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 736020618 / 32949639)
  ✗ expert deal 5: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 1153375457 / 1664169656)
  ✗ expert deal 31: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 1733390373 / 813748957)
  ✗ LIVE_BANDS reads burstRev 14 (burstRev 10's core line, the same strict revision); ROUND_MAX 200
  ✗ the practice definition deals burstRev 14
  ✗ the intro still is drawn on burstRev 14
  ✗ only an intro demo recorded on burstRev 14 or 15 plays (burstRev 13's stopped)
  ✗ the practice stamps name burstRev 15 (burstRev=16 puzzleScoreRev=3 speedPar=1)
  ✗ deal 5 is burstRev 15 on seed 1719686143 (16, 974707114)
  ✗ the oracle's run scores 200 through gradeAnswer and the server replay (75, 195)
  ✗ every part at its maximum, no penalty ({"core":140,"clear":35,"gold":25,"lives":5,"misses":0,"atoms":87,"total":195})
  ✗ a complete run: 87 atoms, the wave clears and golden atoms full, no life lost
```

### burst-standard-check

```text
FAIL burst-standard-check: 3 of 90692 checks failed
  ✗ rooms deal burstRev 15 (burstRev 14's play with Overcharge; burstRev 13's rules with the middle atoms; burstRev 11 before the Retro overhaul)
  ✗ the practice definition deals burstRev 14
  ✗ LIVE_BANDS reads burstRev 10's core line, dealt as burstRev 15; ROUND_MAX 200
```

### cross-ladder-check

```text
  FAIL LIVE_BANDS names crossRev 15, Normal's crossRev 13 play with Overcharge
FAIL: 99 passed, 1 failed
```

### cross-rev11-check

```text
  ✗ rooms deal crossRev 15, crossRev 13's play with Overcharge on crossRev 12's rules (crossRev 10 before 3 Nov 2026)
  ✗ LIVE_BANDS deals crossRev 15 on crossRev 11's core line
  ✗ the help states the no-stop rule: half a second, 10 each, up to 40
  ✗ the intro line (90 characters): Dock five times. Fast docks and no-stop streaks earn bonuses. Hits cost points. Up to 200.
FAIL cross-rev11-check: 4 of 493 checks failed
```

### cross-x200-check

```text
rooms deal crossRev 15 (crossRev 13's play with Overcharge: crossRev 12's rules on lighter traffic), the no-stop streak on crossRev 9's world
FAIL cross-x200-check: 1 of 210629 checks failed
```

### fission-carry-check

```text
FAIL fission-carry-check: 2 of 224946 checks failed
  ✗ rooms deal burstRev 15 (burstRev 14's play with Overcharge; burstRev 13 with the middle atoms; burstRev 11 before the Retro overhaul; was 9)
  ✗ LIVE_BANDS deals burstRev 15 (was 9); ROUND_MAX 200
```

### retro-overhaul-check

```text
  ✗ burst: rooms deal burstRev 14 (burstRev 13 one below it, then 12)
  ✗ burst: LIVE_BANDS reads burstRev 14; burstRev 12 keeps burstRev 11's play
  ✗ wavefront: rooms deal wavRev 16 (wavRev 14 two below it)
  ✗ wavefront: the help reads wavRev 17
FAIL retro-overhaul-check: 4 of 4885 checks failed
```

### wavefront-expand-check

```text
  ✗ practice's definition deals wavRev 16 (wavRev 11's play on the standard, plus the charged shot, larger hit cells and the wider formation)
FAIL wavefront-expand-check: 1 of 2024 checks failed
```

### wavefront-phone-check

```text
  ✗ practice's definition deals wavRev 16 (wavRev 15 with the wider formation)
  ✗ LIVE_BANDS: wavRev 17 on WAV_V12_BAND_CURVE, wavRev 8 its strictRev
FAIL wavefront-phone-check: 2 of 986 checks failed
```

### wavefront-wide-check

```text
  ✗ easy deals wavRev 17 (wavRev 16's play with Overcharge) on a proved seed (wavRev 18)
  ✗ normal deals wavRev 17 (wavRev 16's play with Overcharge) on a proved seed (wavRev 18)
  ✗ hard deals wavRev 17 (wavRev 16's play with Overcharge) on a proved seed (wavRev 18)
  ✗ expert deals wavRev 17 (wavRev 16's play with Overcharge) on a proved seed (wavRev 18)
  ✗ the pins restore: wavRev 17 again
  ✗ LIVE_BANDS names wavRev 17 (18)
  ✗ the practice stamps name wavRev 17 (puzzleScoreRev=3 speedPar=1 wavRev=18)
  ✗ only an intro demo recorded on wavRev 16 plays (a wavRev 15 demo shows the narrower formation)
  ✗ every deal is wavRev 17 (2000 not)
FAIL wavefront-wide-check: 9 of 95 checks failed
```
