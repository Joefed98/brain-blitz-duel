# Downhill: the clean run (`downhillRev` 4, 26 December 2026)

## 1. What was wrong

A run took 85 to 110 seconds of much the same thing, and by the second half you had stopped caring which gates you hit. A
gate missed at speed changed nothing you could see, and nothing at all in the score if you were quick enough to stay under
the target time.

## 2. What changed, and why this

- **A shorter hill**: 1,050 m and a 75 second clock (1,700 m and 120 seconds). The slopes, skis, lean, push, tuck, tilt and
  cameras are the same, and the gates keep the same spacing, so it feels the same and ends sooner.
- **Every clean gate pays**. A gate taken without touching a pole pays its share of 60 as you cross it. Miss it or clip a pole and
  that share is gone, however fast you are.
- **One small flag a gate along the top of the play**, the same flags the finish board already has. A clean gate lights its flag in
  the gate's own colour; a lost gate blows the flag off the moment it happens and leaves the stump. The lamps on a gate's
  poles light behind you only when it was clean. The finish board has a third pennant, and its flags now count clean gates.
- **A missed gate still adds two seconds as well.** Rooms place finishers by their time, not by their points, so with points alone
  the first to cut a sharp corner would still take the place. Cutting the sharpest gates of three courses a level saved 0.8
  seconds at the most (48 gates tried), so at two seconds it never pays. The rule costs one short sentence.
- **The course asks a different question each time.** The seed now deals the course in stretches: two open ones, three gates almost in
  line, to tuck or push down; linked runs of four to stand up and turn through; the rest one by one. The hill opens on a steep
  pitch or on a glide. Speed made just before a linked run is speed you may have to give back.

- **The tilt button is back.** It has stood behind the header on a real phone screen since it moved to the corner of the play area
  (`src/lib/deskFrame/playCorner.ts` measured from the top of the screen, not from under the header), so nobody could see or tap
  it. The flags stand beside it, so both now measure from under the header. This shows on `downhillRev` 3 rounds too; it is drawing only.

Not taken: 50 for the clean gates and 50 for the time (the starting point). At 60 and 40, a clean gate on Normal is 2 points and
so is a second, which is easy to say and makes one lost gate worth exactly a second of speed.

## 3. The stamp and its 200

`downhillRev` 4. Course 100 + Clean gates 60 + Time 40 = 200.

| | Easy | Normal | Hard | Expert |
|---|--:|--:|--:|--:|
| Gates (before) | 25 (40) | 30 (48) | 33 (54) | 36 (60) |
| Linked runs of four | 0 | 2 | 3 | 4 |
| Target time, about | 56 s | 50 s | 47 s | 44 s |
| No push and no tuck, clean | 59 s | 53 s | | |

Bots held to a person's reactions on Normal (middle of six courses): weak 122, average 148, good 166, very good 183. On the old
stamp the same bots all scored 150 to 166. (These ran with the target about 1.5 seconds tighter than it now is.)

## 4. Round length

| | Before | After |
|---|--:|--:|
| The run's clock | 120 s | 75 s |
| Average bot on Normal, on the hill | 103 s | 63 s |
| Weak bot on Normal | 112 s | 70 s |
| The proved run's slowest finish, on Easy | 81.6 s | @NEWSLOW |

## 5. Trial numbers

All at the top of `src/lib/arcade/downhill.ts`: `DH4_LENGTH`, `DH4_RUN_TICKS`, `DH4_COURSE_MAX`, `DH4_CLEAN_MAX`, `DH4_TIME_MAX`,
`DH4_TIME_GAP` (20 s from full to nothing), `DH4_MISS_TICKS` (2 s), `DH4_PITCHES`, `DH4_GLIDES`; and by level in
`DOWNHILL_LEVELS_V4`: `gates`, `links`, `opens`, `openSpacing`, `openSwing`, `parPace` (the target time: higher is kinder).
Changing any of them means building the deal again (`bun scripts/sports-gameplay-deal.ts downhill --set=arcade-b`).

## 6. Check lines changed

No limit was loosened, no assertion removed and no check skipped.

**`scripts/arcade-standard-check.ts`** (the roster holds the live stamp)
- old `{ type: "downhill", field: "downhillRev", rev: 3, batch: "Sports" },`
- new `{ type: "downhill", field: "downhillRev", rev: 4, batch: "Sports" },`

**`scripts/downhill-check.ts`** (4 is now a real stamp, so the refused one is 5; the level mirror is the live stamp's)
- old `downhillDealOf({ ...n, downhillRev: 4 }) === null`
- new `downhillDealOf({ ...n, downhillRev: 5 }) === null`
- old ``ok(JSON.stringify(reg[l]?.settings) === JSON.stringify(DOWNHILL_LEVELS_V3[l]), `levels: gameLevels.ts's ${l} mirrors DOWNHILL_LEVELS_V3`);``
- new ``ok(JSON.stringify(reg[l]?.settings) === JSON.stringify(DOWNHILL_LEVELS_V4[l]), `levels: gameLevels.ts's ${l} mirrors DOWNHILL_LEVELS_V4`);``
- the import on line 43 follows: `DOWNHILL_LEVELS_V3` became `DOWNHILL_LEVELS_V4`

**`scripts/downhill-looks-check.ts`** (part 1 now measures downhillRev 3 and 4, and the source it greps names the first mountain stamp)
- old `for (const level of LEVELS) {` / `const seed = DOWNHILL3_DEAL[level]?.[0];`
- new `for (const [rev, deal] of [[3, DOWNHILL3_DEAL], [4, DOWNHILL4_DEAL]] as const) for (const level of LEVELS) {` / `const seed = deal[level]?.[0];`
- old `downhillGameFor(level, 3).init(seed)` and `dh3dWidths(3)`; new `downhillGameFor(level, rev).init(seed)` and `dh3dWidths(rev)`
- old `ok(/s\.rev >= DOWNHILL_REV\) return drawDownhillDay/.test(…) && /state\.rev >= DOWNHILL_REV \? new DownhillMtnView/.test(…), "only downhillRev 3 takes the new look; the first two stamps keep theirs");`
- new `ok(/s\.rev >= DOWNHILL_REV_V3\) return drawDownhillDay/.test(…) && /state\.rev >= DOWNHILL_REV_V3 \? new DownhillMtnView/.test(…), "only downhillRev 3 on takes the new look; the first two stamps keep theirs");`
- its later parts read `scripts/shots/stills/downhill.ts`, which now plays a downhillRev 4 course
- one import added (`DOWNHILL4_DEAL`)

**`scripts/three-downhill-check.ts`** (part 5 runs once for downhillRev 3, as it did, and once for 4; the limits are the same)
- old `{` (the block's start)
- new `for (const { rev, deal, plan: planOf, levels, metres } of [{ rev: DOWNHILL_REV_V3, deal: DOWNHILL3_DEAL, plan: downhillPlanV3, levels: DOWNHILL_LEVELS_V3, metres: 1700 }, { rev: DOWNHILL_REV, deal: DOWNHILL4_DEAL, plan: downhillPlanV4, levels: DOWNHILL_LEVELS_V4, metres: 1050 }]) {`
- old `DOWNHILL3_DEAL[level].slice(0, 12)`; new `deal[level].slice(0, 12)`
- old `dvHill(downhillPlanV3(seed, level))`; new `dvHill(planOf(seed, level))`
- old `z <= 1700`; new `z <= metres`
- old `downhillPlanV3(DOWNHILL3_DEAL[level][0]!, level)`; new `planOf(deal[level][0]!, level)`
- old `DOWNHILL_LEVELS_V3[level]`; new `levels[level]`
- old `rev: DOWNHILL_REV }, null)`; new `rev }, null)`
- the four messages: `rev 3 camera` and `rev 3 bounds` became `rev ${rev} camera` and `rev ${rev} bounds`
- imports added for these names

**`scripts/sports-controls/downhill.ts`** (downhillRev 3's proof, now an older stamp's; every assertion is as it was)
- old `rev: DOWNHILL_REV,`; new `rev: DOWNHILL_REV_V3,` and `laterPin: "arcadePreB",`
- old `spec: DOWNHILL_STD_SPEC,`; new `spec: DOWNHILL_STD_SPEC_V3,`
- each other `DOWNHILL_REV` in the file (the game, the puzzle, the oracle, the world, the start, the real run) became `DOWNHILL_REV_V3`

**`scripts/arcade-standard/downhill.ts`** (downhillRev 4 on top; everything asserted before still is)
- old `export const entry: StdEntry = gameplayEntry(proof, gameplayEntry(race, before));`
- new `export const entry: StdEntry = gameplayEntry(proof, gameplayEntry(mountain, gameplayEntry(race, before)));`
- old `import { proof } from "../sports-controls/downhill";`; new `import { proof as mountain } from "../sports-controls/downhill";` and `import { proof } from "../arcade-b/downhill";`

**`scripts/arcade-self-replay-check.ts`**: one line added at the end of the list (`downhill/clean-normal`, `downhill/clean-expert`).

**Libraries the checks use**: `scripts/downhill-oracle.ts` and `scripts/downhill-bots.ts` compare with `DOWNHILL_REV_V3` where they
compared with `DOWNHILL_REV` (both mean "down the mountain"); the oracle also hands back the run at each gate and names the sharpest gates.
`scripts/joulz-replay-entry.ts` and `scripts/shots/{players,stills,round-ends}/downhill.ts` play the new stamp.

**Fixtures**: `scripts/fixtures/replay-runs.json` has one run added after the last (420 kept as they were);
`scripts/fixtures/staged-demos/downhill.json` is recorded again, on the new stamp.

## 7. Checks

@CHECKS

## 8. Pictures

`downhill-before.png` and `downhill-after.png`: Normal, 390 × 844, real play at the same tick (21.7 s), each with gates missed on
the way. Before, nothing on the screen says so.

## 9. Not done, or not certain

@OPEN
