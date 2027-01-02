# Pace, third lap

[Standard](pace-standard.md) · [Original measurements](pace-measurements.md) · [Second lap](pace-lap-two.md)

The largest improvement was on a new visit. Under the 4× CPU and 200 KB/s profile the first card accepted input at 5.50 and 5.39 seconds, down from 22.01 and 22.49. The first frame still missed one second. The shortest readable automatic answer at 390 was only 6.85 seconds. The fixed arrival allowance in this table was superseded by the new shared start in the next lap.

## How to read the table

Local production builds on Linux with headless Chromium, GPU disabled, mobile touch emulation, 390×844 and 375×667 at DPR 1. Service workers were blocked for the timing probes. CPU slowdown was 2× with 80 ms latency and 1,250,000/250,000 bytes per second down/up, except the 4× rows with 200,000 down. No phone, hosted account or production database. These are individual observations with host scheduling noise. Baseline f902b1db01 includes the fault hunt. The candidate includes batch 1046035cd3. Tests used successive builds of the changed features. In particular the room repeat used a365a2ced2's 2.6 s allowance and the early choice repeat includes the account fix. The direct Practice rows precede removal of the unsafe early fetch.

- All times in ms. Cold verdicts compare first contentful paint (FCP) to 1000. The second number is the later page marker or launch dismissal. Warm verdicts time a router navigation to the page marker. Neither guarantees all data is present.
- The choice probe tests a visible centre point on a real button. Separate early touch runs opened the correct Ascend and Blockzone lessons and sent one deal each. Hitting the 12 s fault threshold does not satisfy the 1 s first paint standard.
- Room rows use two Chromium seats and a scripted third seat. No Continue in the main tour. Slashes separate rounds. The earlier Continue tour can deliberately shorten boards, so its comparison to eight seconds is diagnostic. The answer ends when lanes appear. The automatic run excludes handoff, held and invisible answer content. A title begins at the title marker. Final means the last title. Digits use the literal 1000 ms target. Even sampling at nominal 100 ms can miss a beat. Unverified counts as FAIL.
- The last five rows measure the additional wait after the Practice result appeared, including board loading and opacity. Zero means both present at the same sample. Tests use a local page clock jump to reach a timeout, never to shorten a shared match. Tilt's repeat used the six-second play probe. No physical-device claims.

| Screen or transition | Test in ms | 390 before | 390 lap 3 | 375 before | 375 lap 3 |
|---|---|---|---|---|---|
| Guest Home | FCP ≤1000 / marker | 1220 / 4764 FAIL | 1092 / 3856 FAIL | 1936 / 4905 FAIL | 816 / 4432 PASS |
| Guest Daily | FCP ≤1000 / marker | 984 / 3910 PASS | 1080 / 3933 FAIL | 1992 / 4901 FAIL | 780 / 3527 PASS |
| Guest Practice Ascend | FCP ≤1000 / marker | 1124 / 7709 FAIL | 1068 / 6261 FAIL | 900 / 7038 PASS | 964 / 6251 PASS |
| Tester Home | FCP ≤1000 / uncovered | 904 / 4958 PASS | 1388 / 6686 FAIL | 1488 / 4278 FAIL | 960 / 6020 PASS |
| Tester Daily | FCP ≤1000 / uncovered | 4904 / 8043 FAIL | 1148 / 4120 FAIL | 788 / 2846 PASS | 612 / 3778 PASS |
| Tester Shop | FCP ≤1000 / uncovered | 808 / 3203 PASS | 592 / 2951 PASS | 560 / 3365 PASS | 656 / 5076 PASS |
| Tester Home 4× | FCP ≤1000 / uncovered | 1724 / 8773 FAIL | 2212 / 11488 FAIL | 1628 / 10466 FAIL | 1840 / 13404 FAIL |
| First visit 4× | FCP ≤1000 | 3544 FAIL | 1860 FAIL | 1764 FAIL | 1932 FAIL |
| First visit 4× | Choice below fault threshold 12000 | 22014 FAIL | 5496 PASS | 22485 FAIL | 5388 PASS |
| Music off | 0 requests | 1 FAIL | 0 PASS | 1 FAIL | 0 PASS |
| Warm /account | ≤1000 | 1005 FAIL | 780 PASS | 794 PASS | 846 PASS |
| Warm /practice | ≤1000 | 426 PASS | 352 PASS | 356 PASS | 415 PASS |
| Warm /daily | ≤1000 | 837 PASS | 983 PASS | 719 PASS | 900 PASS |
| Warm /rated | ≤1000 | 1331 FAIL | 884 PASS | 1147 FAIL | 827 PASS |
| Warm /rooms | ≤1000 | 525 PASS | 662 PASS | 335 PASS | 254 PASS |
| Warm /profile | ≤1000 | 441 PASS | 321 PASS | 336 PASS | 291 PASS |
| Warm /leaderboards | ≤1000 | 422 PASS | 396 PASS | 378 PASS | 280 PASS |
| Warm /tournaments | ≤1000 | 389 PASS | 232 PASS | 363 PASS | 300 PASS |
| Warm /settings | ≤1000 | 625 PASS | 377 PASS | 462 PASS | 329 PASS |
| Warm /practice?game=numhunt | ≤1000 | 1754 FAIL | 1185 FAIL | 931 PASS | 1111 FAIL |
| Warm /shop | ≤1000 | 2382 FAIL | 1866 FAIL | 1511 FAIL | 2345 FAIL |
| Warm /shop?part=pass | ≤1000 | 305 PASS | 491 PASS | 804 PASS | 776 PASS |
| Room title | ≥5000 | 5340/6020 PASS | 2410/6930 FAIL | 4070/5380 FAIL | 3470/5430 FAIL |
| Room final | ≥5000 | 5070 PASS | 4840 FAIL | 5220 PASS | 6210 PASS |
| Room 3 | exact 1000 | 710/1520/850 FAIL | 1280/800/1270 FAIL | 740/1040/900 FAIL | 750/840/1040 FAIL |
| Room 2 | exact 1000 | 1300/500/1310 FAIL | 3000/810/1080 FAIL | 740/1000/1210 FAIL | 770/900/1020 FAIL |
| Room 1 | exact 1000 | 2950/1850/1560 FAIL | 2750/3520 FAIL | 4240/2620/1770 FAIL | 1980/2780/2290 FAIL |
| Room box | ≥1400 | 2810/3310/5470 PASS | 2690/6310/2160 PASS | 2140/2140/4640 PASS | 6320/6210/3280 PASS |
| Room reveal | ≥8000 | 5400/6270/8400 FAIL | 8950/6850/11320 FAIL | 5790/5870/8770 FAIL | 8810/7150/11280 FAIL |
| Room lanes | ≥6000 | 8600/8630 PASS | 7690/7570 PASS | 8400/8400 PASS | 7330/7690 PASS |
| Room round results | ≥5000 | 7200/5880 PASS | 5760/5010 PASS | 7430/6090 PASS | 6240/4740 FAIL |
| Room standings | ≥8000 | 10290/12160 PASS | 11370/11540 PASS | 10440/11900 PASS | 11420/10790 PASS |
| Room winner reveal | ≥3000 | unverified FAIL | unverified FAIL | unverified FAIL | unverified FAIL |
| Continue tour reveal | ≥8000 observed | 6450/6780/9440 FAIL | 10080/7970/9810 FAIL | 7680/6530/9720 FAIL | 10090/8630/10250 PASS |
| Continue tour standings | ≥8000 observed | 7510/6460 FAIL | 8240/8040 PASS | 7890/7570 FAIL | 7730/8270 FAIL |
| Answer numhunt | Body visible ≤320 | 1459 FAIL | 0 PASS | 798 FAIL | 0 PASS |
| Answer wordsmith | Body visible ≤320 | 1276 FAIL | 0 PASS | 855 FAIL | 0 PASS |
| Answer sudoku | Body visible ≤320 | 1479 FAIL | 0 PASS | 952 FAIL | 0 PASS |
| Answer tilt | Body visible ≤320 | 6166 FAIL | 0 PASS | 6196 FAIL | 0 PASS |
| Answer freecell | Body visible ≤320 | 0 PASS | 0 PASS | 0 PASS | 0 PASS |
