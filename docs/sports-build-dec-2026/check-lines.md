# Check-line changes (Sports redesigns, Dec 2026): all APPLIED, approved by Joe 19 Dec 2026

**APPLIED (approved by Joe 19 Dec 2026).** Every set below is now applied on the branch exactly as written OLD → NEW
(the three-tilt-check line was applied earlier, 18 Dec 2026). The OLD / NEW pairs are kept for the record.

Each line below was a change to an existing check, threshold, pin or fixture that the build needs and that was held
until Joe approved it (CLAUDE.md, "Show Joe the exact before and after"). Line numbers are as they stood on the branch
when written (unchanged from main); later commits may have shifted them. Each set was first applied on a scratch copy,
its check run green, and reverted, then applied for good on 19 Dec 2026.

## Curl Champ (curlRev 5): APPLIED (approved by Joe 19 Dec 2026)

### scripts/arcade-standard-check.ts (arcade-standard-check: 1 of 7064 fails, "curling: the roster's curlRev 4 is the entry's curlRev 5"): APPLIED (approved by Joe 19 Dec 2026)

- scripts/arcade-standard-check.ts:161
  - OLD: `  { type: "curling", field: "curlRev", rev: 4, batch: "Sports" },`
  - NEW: `  { type: "curling", field: "curlRev", rev: 5, batch: "Sports" },`
  - (and a comment line above it: `  // curlRev 5 since Dec 2026 (the signed Sports redesign: the red team's throws, taps to sweep; Stones 150 + Takeouts 50).`)

The entry itself (`scripts/arcade-standard/curling.ts`) is rewritten for curlRev 5 on the branch, as the brief asks
(the standard requires each new stamp's entry). Its old curlRev 4 assertions (red ring 2.5 a stone in the 4-foot, the
untouched reds hold shot) test parts curlRev 5 cuts; curlRev 4 stays proved by curling-check and curling-v5-check's
legacy replay. If Joe wants the curlRev 4 entry kept instead, the alternative is to leave the entry on curlRev 4 (no
roster change) and add the curlRev 5 entry once the roster moves.

### scripts/curling-check.ts (curling-check: 148 of 1610 fail, all on curlRev 4 assertions that read the dealt stamp): APPLIED (approved by Joe 19 Dec 2026)

- scripts/curling-check.ts:60
  - OLD: `  CURLING_REV,`
  - NEW: `  CURLING_REV_V4 as CURLING_REV,`
- scripts/curling-check.ts:64
  - OLD: `  CURLING_STD_SPEC,`
  - NEW: `  CURLING_STD_SPEC_V4 as CURLING_STD_SPEC,`
- scripts/curling-check.ts:97 (a new line after it)
  - OLD: `import { CURLING_BANK_V4 } from "../src/lib/duel/curlingBankV4.server";`
  - NEW: `import { CURLING_BANK_V4 } from "../src/lib/duel/curlingBankV4.server";` + `import { CURLING_BANK_V5 } from "../src/lib/duel/curlingBankV5.server";`
- scripts/curling-check.ts:117
  - OLD: `ok(CURLING_REV === 4 && CURLING_REV_V3 === 3 && CURLING_REV_V2 === 2 && CURLING_REV_V1 === 1, "rooms deal curlRev 4; curlRev 3, 2 and 1 replay");`
  - NEW: `ok(CURLING_REV === 4 && CURLING_REV_V3 === 3 && CURLING_REV_V2 === 2 && CURLING_REV_V1 === 1, "curlRev 4, 3, 2 and 1 replay (rooms deal curlRev 5: curling-v5-check)");`
- scripts/curling-check.ts:390
  - OLD: `  ok(curlingStdParts({ ...s0, rev: 5 }) === null, "a revision past 4 has no parts");`
  - NEW: `  ok(curlingStdParts({ ...s0, rev: 6 }) === null, "a revision past 5 has no parts");`
- scripts/curling-check.ts:498
  - OLD: ``   ok(CURLING_BANK_V4.includes(p.seed) && p.curlRev === CURLING_REV, `rooms deal a curlRev 4 bank sheet on curlRev 4 (${p.seed})`); ``
  - NEW: ``   ok(CURLING_BANK_V5.includes(p.seed) && p.curlRev === 5, `rooms deal a curlRev 5 bank sheet on curlRev 5 (${p.seed})`); ``

### scripts/curling-levels-check.ts (curling-levels-check: 93 of 763 fail): APPLIED (approved by Joe 19 Dec 2026)

- scripts/curling-levels-check.ts:23 (a new line after it)
  - OLD: `  CURL_LEVEL_REDS,`
  - NEW: `  CURL_LEVEL_REDS,` + `  CURL_REDS_V5,`
- scripts/curling-levels-check.ts:34 (a new line after it)
  - OLD: `import { CURLING_LEVEL_BANKS } from "../src/lib/duel/curlingLevelBanks.server";`
  - NEW: `import { CURLING_LEVEL_BANKS } from "../src/lib/duel/curlingLevelBanks.server";` + `import { CURLING_LEVEL_BANKS_V5 } from "../src/lib/duel/curlingLevelBanksV5.server";`
- scripts/curling-levels-check.ts:48 (Normal's deal is curlRev 5 now, so its digest moves; recomputed by `bun scripts/curling-levels-digest.ts`)
  - OLD: `const NORMAL_DIGEST = "bf2e181c915f650edcbccf438becd7cdd092c2eb7afdd7d4e98d0c37ec7913ec";`
  - NEW: `const NORMAL_DIGEST = "fbb3876fa45f6382cb6aba8e82b9b06e33d00cfcd8ed81a85f3e4c72c7767383";`
- scripts/curling-levels-check.ts:68 (the level lines now name curlRev 5's red count: Easy three, Hard five, Expert six)
  - OLD: ``   ok(note.startsWith(lv[0]!.toUpperCase() + lv.slice(1) + ":") && note.includes(["", "", "two", "", "four", "five"][reds.reds]!), `${lv}: its level line names the level and its reds`); ``
  - NEW: ``   ok(note.startsWith(lv[0]!.toUpperCase() + lv.slice(1) + ":") && note.includes(["", "", "", "three", "", "five", "six"][CURL_REDS_V5[lv].placed + CURL_REDS_V5[lv].after.length]!), `${lv}: its level line names the level and its curlRev 5 reds`); ``
- scripts/curling-levels-check.ts:96
  - OLD: `  const bank = new Set(CURLING_LEVEL_BANKS[lv]);`
  - NEW: `  const bank = new Set(CURLING_LEVEL_BANKS_V5[lv]);`
- scripts/curling-levels-check.ts:101
  - OLD: ``     ok(p.level === lv && p.curlRev === CURLING_REV && bank.has(p.seed as number), `${lv} deal ${n}: stamped, curlRev 4, from its bank`); ``
  - NEW: ``     ok(p.level === lv && p.curlRev === CURLING_REV && bank.has(p.seed as number), `${lv} deal ${n}: stamped, curlRev 5, from its curlRev 5 bank`); ``

### scripts/curling-overhaul-check.ts (curling-overhaul-check: 56 fail; it proves curlRev 4's overhaul look and reads the dealt stamp): APPLIED (approved by Joe 19 Dec 2026)

- scripts/curling-overhaul-check.ts:30
  - OLD: `import { CURL_AIM, CURL_INPUT_SWEEP, CURL_TRAVEL, CURLING_H_V4, CURLING_REV, CURLING_RUN_TICKS, CURLING_STONES, CURLING_W, CU, HOG_NEAR, STONE_R, curlingGameFor, type CurlingState } from "../src/lib/arcade/curling";`
  - NEW: `import { CURL_AIM, CURL_INPUT_SWEEP, CURL_TRAVEL, CURLING_H_V4, CURLING_REV_V4 as CURLING_REV, CURLING_RUN_TICKS, CURLING_STONES, CURLING_W, CU, HOG_NEAR, STONE_R, curlingGameFor, type CurlingState } from "../src/lib/arcade/curling";`

### scripts/three-tilt-check.ts: APPLIED (Joe pre-approved, 18 Dec 2026, check lines that only follow from adding a game)

Applied on the branch with all three views; three-tilt-check all PASS. Kept below for the record.


Shared with Crazy Golf and Cue Ball (one entry for the three views; if Apex's `racing` view lands first, the list takes
it too, in THREE_VIEWS order). Applied on a scratch copy with all three views registered: three-tilt-check all PASS.

- scripts/three-tilt-check.ts:384
  - OLD: `  if (views.join(" ") === "tilt bomb gravity clayshoot") pass("switch: four registered views, in order");`
  - NEW: `  if (views.join(" ") === "tilt bomb gravity clayshoot curling minigolf pool") pass("switch: seven registered views, in order");`

### scripts/skins/frames.ts (skins-default-check: 5 frames differ, the curlRev 4 frames are now drawn on curlRev 5): APPLIED (approved by Joe 19 Dec 2026)

- scripts/skins/frames.ts:109
  - OLD: `    for (const rev of [1, C.CURLING_REV]) {`
  - NEW: `    for (const rev of [1, C.CURLING_REV_V4]) {`

### scripts/skins/runs.ts (skins-replay-check: 1 of 14 fails, "curling: the replays did not finish": the recorded skin runs are curlRev 4's): APPLIED (approved by Joe 19 Dec 2026)

- scripts/skins/runs.ts:84
  - OLD: `  for (const rev of [1, Cu.CURLING_REV]) {`
  - NEW: `  for (const rev of [1, Cu.CURLING_REV_V4]) {`

(Both skins lines applied together on a scratch copy: skins-replay-check 14 of 14 and skins-default-check pass.)

### scripts/fixtures/sports-demos.json (sports-demos-check: 3 of 29 fail; the curling intro demo is a curlRev 4 run): APPLIED (approved by Joe 19 Dec 2026)

Re-record the curling row with `bun scripts/sports-demos-record.ts` (tried on a scratch copy: the pool and racing rows
and the "recorded" line come out byte-identical; only the curling row changes; sports-demos-check then passes 29 of 29).

- scripts/fixtures/sports-demos.json:23 and :26
  - OLD: `   "seed": 1355872214,` / `    "seed": 1355872214,`
  - NEW: `   "seed": 1808019480,` / `    "seed": 1808019480,`
- scripts/fixtures/sports-demos.json:27
  - OLD: `    "curlRev": 4,`
  - NEW: `    "curlRev": 5,`
- scripts/fixtures/sports-demos.json:32
  - OLD: `    "run": "1355872214|182|51:1:24:0:1241:-1,433:1:8:0:1223:1,780:1:83:0:1691:1,842:2:5:-1:0:0,1115:1:-16:0:1688:-4,1177:2:22:-1:0:0,1207:2:18:-1:0:0,1236:2:15:-1:0:0,1266:2:14:-1:0:0,1296:2:14:-1:0:0,1324:2:13:-1:0:0,1354:2:13:-1:0:0,1427:1:90:0:1403:3,1803:1:-126:0:638:1,1865:2:11:1:0:0,1894:2:11:1:0:0,1924:2:11:1:0:0,1954:2:11:1:0:0,1983:2:10:1:0:0,2013:2:10:1:0:0,2041:2:10:1:0:0,2069:2:10:1:0:0,2099:2:10:1:0:0,2130:2:10:1:0:0,2158:2:10:1:0:0,2266:1:-71:0:1066:4,2617:1:54:0:1181:-1,2679:2:5:1:0:0,2709:2:5:1:0:0|2888|300:2541347548,600:2659304029,900:3676480099,1200:3556907211,1500:1086871748,1800:1071617244,2100:1498812778,2400:1413673449,2700:1422796407"`
  - NEW: `    "run": "1808019480|130|62:1:-94:0:1376:-4,552:1:29:0:1823:0,922:1:93:0:919:-3,1493:1:59:0:909:-2,1897:1:-93:0:968:3,2514:1:101:0:877:-5,2943:1:-37:0:968:4,3329:1:-121:0:1208:-1|3663|300:3519877788,600:3911279091,900:3044767883,1200:1564868320,1500:2666908731,1800:2259019028,2100:137693705,2400:2688517501,2700:2584860410,3000:4039203529,3300:70505058,3600:579959518"`
- scripts/fixtures/sports-demos.json:36
  - OLD: `   "score": 182`
  - NEW: `   "score": 130`

### Applied on the branch (not held; the brief and CLAUDE.md ask for them as appends)

- scripts/arcade-self-replay-check.ts: a new last entry `curling/v5` (appended at the end, every earlier entry keeps its stream).
- scripts/fixtures/replay-runs.json: one curlRev 5 run appended once by `bun scripts/replay-fixtures.ts --add=curling` (every stored run kept, byte-identical).

## Crazy Golf (golfRev 5): APPLIED (approved by Joe 19 Dec 2026)

All four sets below were applied together on the branch (with Curl Champ's arcade-standard line), each check run
green (three-tilt-check all PASS; crazy-golf-demos-check 15; arcade-standard-check 7354; d6-sports-levels-check 154),
and reverted.

### scripts/arcade-standard-check.ts (arcade-standard-check: "minigolf: the roster's golfRev 4 is the entry's golfRev 5"): APPLIED (approved by Joe 19 Dec 2026)

- scripts/arcade-standard-check.ts:155
  - OLD: `  { type: "minigolf", field: "golfRev", rev: 4, batch: "Sports" }, // Changed with Joe's approval, 27 Nov 2026 (D6): golfRev 4, golfRev 3's holes and play on each level's own figures`
  - NEW: `  { type: "minigolf", field: "golfRev", rev: 5, batch: "Sports" }, // golfRev 5 since Dec 2026 (the signed Sports redesign: par from strong play, landing pads and shortcuts)`

The entry (`scripts/arcade-standard/minigolf.ts`) is moved to golfRev 5 on the branch (rev, parts, spec, perfect runs on
golfRev 5's deals; golfRev 4's played and idle variants kept beside golfRev 5's).

### scripts/three-tilt-check.ts: APPLIED (18 Dec 2026)

Shared with Curl Champ and Cue Ball: the entry above (seven views).

### scripts/d6-sports-levels-check.ts (d6-sports-levels-check: 52 of 154 fail, "crazy golf <level> <k>: golfRev 4 …" and the four "every dealt course … through golfRev 4" lines; it proves golfRev 4's dealt courses): APPLIED (approved by Joe 19 Dec 2026)

- scripts/d6-sports-levels-check.ts:41 (a new line after it)
  - OLD: `import { readFileSync } from "node:fs";`
  - NEW: `import { readFileSync } from "node:fs";` + `import { withDealOptions } from "../src/lib/duel/dealEra";`
- scripts/d6-sports-levels-check.ts:220
  - OLD: `      const p = dealAt("minigolf", lv, k);`
  - NEW: `      const p = withDealOptions({ pins: ["minigolfPreSig"] }, () => dealAt("minigolf", lv, k));`

### scripts/crazy-golf-demos-check.ts (crazy-golf-demos-check: 1 of 15 fails, "the puzzle is the intro example deal exactly"): APPLIED (approved by Joe 19 Dec 2026)

The intro demo row is a golfRev 4 run (the demo rule still plays golfRev 3 / 4 demos on Normal); the example deal is now
golfRev 5's. The line asks for golfRev 4's example deal. (The alternative is a golfRev 5 demo: re-record with
`bun scripts/crazy-golf-demos-record.ts`, change line 33's `MINIGOLF_REV_D6` to `MINIGOLF_REV_SIG` and let
`minigolfDemoRule.ts` play golfRev 5; not done.)

- scripts/crazy-golf-demos-check.ts:18 (new lines after it)
  - OLD: `import type { PuzzleData } from "../src/lib/duel/types";`
  - NEW: `import type { PuzzleData } from "../src/lib/duel/types";` +
    `import { setDealPin } from "../src/lib/duel/dealEra";` +
    `/** The intro example as golfRev 4 dealt it (the demo row is a golfRev 4 run; golfRev 5 rooms deal from their own bank). */` +
    `const withPreSig = async <T>(fn: () => Promise<T>): Promise<T> => {` + `  const was = setDealPin("minigolfPreSig", true);` +
    `  try {` + `    return await fn();` + `  } finally {` + `    setDealPin("minigolfPreSig", was);` + `  }` + `};`
- scripts/crazy-golf-demos-check.ts:36
  - OLD: `  ok(JSON.stringify(row.puzzle) === JSON.stringify(await exampleDeal("minigolf")), "the puzzle is the intro example deal exactly (re-run crazy-golf-demos-record.ts after the bank changes)");`
  - NEW: `  ok(JSON.stringify(row.puzzle) === JSON.stringify(await withPreSig(() => exampleDeal("minigolf"))), "the puzzle is the intro example deal on golfRev 4 exactly (minigolfPreSig; re-run crazy-golf-demos-record.ts after the bank changes)");`

### scripts/deal-identity-check.ts (fails on main too: 81 of 202 on main bf811eed, 86 of 204 on the branch)

Not held: the check fails on main already (its era count reads 135 where it expects 106, and every pin newer than its
recording fails "options …"). Crazy Golf adds one era switch (`minigolfPreSig`: the count reads 136) and one more such
"options minigolfPreSig" line; whoever re-records the fixture takes both in.

### Applied on the branch (not held; the brief and CLAUDE.md ask for them as appends)

- scripts/arcade-self-replay-check.ts: a new last entry `minigolf/v5` (appended at the end, after `curling/v5`).
- scripts/fixtures/replay-runs.json: one golfRev 5 run appended once by `bun scripts/replay-fixtures.ts --add=minigolf`
  (every stored run kept, byte-identical).

## Cue Ball (poolRev 6): APPLIED (approved by Joe 19 Dec 2026)

Each set below was applied on the branch's files, its check run green, and reverted (`git diff` empty after).

### scripts/pool-check.ts (pool-check: 1 of 430 fails, "rooms deal poolRev 5 (6); poolRev 4 kept for stored rounds"): APPLIED (approved by Joe 19 Dec 2026)

- scripts/pool-check.ts:82
  - OLD: ``ok(POOL_REV === 5 && POOL_REV_V4 === 4 && POOL_REV_V1 === 1, `rooms deal poolRev 5 (${POOL_REV}); poolRev 4 kept for stored rounds`);``
  - NEW: ``ok(POOL_REV === 6 && POOL_REV_V4 === 4 && POOL_REV_V1 === 1, `rooms deal poolRev 6 (${POOL_REV}); poolRev 5 and 4 kept for stored rounds`);``

Applied: pool-check passes (430 of 430).

### scripts/arcade-standard-check.ts (arcade-standard-check: "pool: the roster's poolRev 5 is the entry's poolRev 6"): APPLIED (approved by Joe 19 Dec 2026)

- scripts/arcade-standard-check.ts:157
  - OLD: `  { type: "pool", field: "poolRev", rev: 5, batch: "Sports" },`
  - NEW: `  { type: "pool", field: "poolRev", rev: 6, batch: "Sports" }, // poolRev 6 since Dec 2026 (the signed Sports redesign: Position in Speed's place, fouls by level)`

The entry (`scripts/arcade-standard/pool.ts`) is moved to poolRev 6 on the branch, as Curl Champ's and Crazy Golf's
were (parts, perfect runs on the poolRev 6 witnesses; poolRev 5's Speed lines kept on poolRev 5's own game). Applied:
pool passes; the check's only failures left are Curl Champ's and Crazy Golf's roster lines above (2 of 7367); with all
three roster lines applied it passes.

### scripts/d6-normal-stamps-check.ts (d6-normal-stamps-check: 22 of 141 fail on the branch, 13 of 141 on main; the 9 more are pool's): APPLIED (approved by Joe 19 Dec 2026)

- scripts/d6-normal-stamps-check.ts:89
  - OLD: `  ok(POOL_REV === 5 && poolFullByS(5) === 60 && POOL_FULL_BY_S_V5 === 60 && POOL_V5_SPEED_AT === 5 && poolFullByS(4) === 69, "pool: rooms deal poolRev 5, Speed full by 60 s at the fifth pot (poolRev 4 keeps 69 s on the black)");`
  - NEW: `  ok(POOL_REV === 6 && poolFullByS(5) === 60 && POOL_FULL_BY_S_V5 === 60 && POOL_V5_SPEED_AT === 5 && poolFullByS(4) === 69, "pool: poolRev 5 (rooms deal poolRev 6 since Dec 2026), Speed full by 60 s at the fifth pot (poolRev 4 keeps 69 s on the black)");`
- scripts/d6-normal-stamps-check.ts:91
  - OLD: `    const p = deal("pool", n);`
  - NEW: `    const p = pinned("poolPreZones", () => deal("pool", n));`

Applied: 13 of 141 fail, exactly main's 13 (freecell and tripeaks; fail on main too).

### scripts/three-tilt-check.ts (pre-approved: it follows only from adding a game): APPLIED (18 Dec 2026)

Shared with Curl Champ and Crazy Golf: the entry in Curl Champ's section (seven views). Pre-approved (a line that only
follows from adding a game); not edited on this commit: the main session applies it with every view, pool included.
Cue Ball's exact NEW:

- scripts/three-tilt-check.ts:384
  - OLD: `  if (views.join(" ") === "tilt bomb gravity clayshoot") pass("switch: four registered views, in order");`
  - NEW: `  if (views.join(" ") === "tilt bomb gravity clayshoot curling minigolf pool") pass("switch: seven registered views, in order");`

### scripts/fixtures/sports-demos.json (sports-demos-check: 3 of 29 fail on pool; the intro demo is a poolRev 5 run): APPLIED (approved by Joe 19 Dec 2026)

Re-record with `bun scripts/sports-demos-record.ts` (tried on a scratch copy: the pool row keeps its seed and its
inputs, its stamp, stored score and checkpoints move; the curling row comes out as Curl Champ's held row above; the
racing row is byte-identical; sports-demos-check then passes 29 of 29, the curling row included). The pool lines:

- scripts/fixtures/sports-demos.json:10
  - OLD: `    "poolRev": 5,`
  - NEW: `    "poolRev": 6,`
- scripts/fixtures/sports-demos.json:15
  - OLD: `    "run": "1183340151|145|71:1:-659:-3945:382:20041,386:1:-2881:-2774:367:20905,557:1:3861:1045:177:20850,726:1:935:3889:356:20741,971:1:-564:3960:258:19897,1152:1:660:-3945:815:17742,1415:1:3832:-1146:342:20200,1713:1:1533:3694:618:22108,1942:1:-3544:-1855:590:18757,2147:1:-2009:-3459:300:20200,2380:1:-30:-4000:257:20200,2561:1:3994:-220:300:20200,2790:1:-303:3989:1000:5680|2921|300:2489217808,600:3622819906,900:2673997636,1200:1332939878,1500:1962287761,1800:3280791278,2100:3755337124,2400:3821241960,2700:1976810167"`
  - NEW: `    "run": "1183340151|150|71:1:-659:-3945:382:20041,386:1:-2881:-2774:367:20905,557:1:3861:1045:177:20850,726:1:935:3889:356:20741,971:1:-564:3960:258:19897,1152:1:660:-3945:815:17742,1415:1:3832:-1146:342:20200,1713:1:1533:3694:618:22108,1942:1:-3544:-1855:590:18757,2147:1:-2009:-3459:300:20200,2380:1:-30:-4000:257:20200,2561:1:3994:-220:300:20200,2790:1:-303:3989:1000:5680|2921|300:1550118000,600:1130830706,900:3203951828,1200:2550925798,1500:1260543041,1800:3095525406,2100:4130369892,2400:2389022776,2700:766578711"`
- scripts/fixtures/sports-demos.json:19
  - OLD: `   "score": 145`
  - NEW: `   "score": 150`

### scripts/deal-identity-check.ts (fails on main too)

Not held: the check fails on main already (81 of 202 on main bf811eed). Cue Ball adds one era switch (`poolPreZones`)
and its "options poolPreZones" line (the same "104 differ" as every pin newer than the recording): 87 of 206 on the
branch with the three games. Whoever re-records the fixture takes it in.

### Applied on the branch (not held; the brief and CLAUDE.md ask for them as appends)

- scripts/arcade-self-replay-check.ts: a new last entry `pool/v6` (appended at the end, after `minigolf/v5`).
- scripts/fixtures/replay-runs.json: one poolRev 6 run appended once (every stored run kept, byte-identical).

## Cue Ball poolRev 7 (approved 19 Dec 2026)

Joe's round-2 review approved every check edit this PR needs unless it loosens a game rule or hides a bug. Each edit
below follows only from rooms dealing poolRev 7 (poolRev 6 with the gallery's bigger ball). **None loosens a rule or
hides a bug**: every pinned stamp moves 6 → 7, poolRev 6's own lines move to its own constant (`POOL_REV_ZONES`) and
its own deal pin (`poolPreBigBall`) so they keep proving poolRev 6 exactly as it was dealt, and the one threshold
touched (three-pool-check) is **raised**, not lowered. Line numbers are as on the branch before the edit.

- `scripts/pool-check.ts:82`
  - OLD: ``ok(POOL_REV === 6 && POOL_REV_V4 === 4 && POOL_REV_V1 === 1, `rooms deal poolRev 6 (${POOL_REV}); poolRev 5 and 4 kept for stored rounds`);``
  - NEW: ``ok(POOL_REV === 7 && POOL_REV_V4 === 4 && POOL_REV_V1 === 1, `rooms deal poolRev 7 (${POOL_REV}); poolRev 6, 5 and 4 kept for stored rounds`);``
- `scripts/arcade-standard-check.ts:157` (STANDARD_ROSTER)
  - OLD: `{ type: "pool", field: "poolRev", rev: 6, batch: "Sports" }, // poolRev 6 since Dec 2026 (the signed Sports redesign: Position in Speed's place, fouls by level)`
  - NEW: `{ type: "pool", field: "poolRev", rev: 7, batch: "Sports" }, // poolRev 7 since 19 Dec 2026 (poolRev 6, the signed Sports redesign, with the gallery's bigger ball)`
- `scripts/d6-normal-stamps-check.ts:89`
  - OLD: `ok(POOL_REV === 6 && poolFullByS(5) === 60 && … "pool: poolRev 5 (rooms deal poolRev 6 since Dec 2026), Speed full by 60 s at the fifth pot (poolRev 4 keeps 69 s on the black)");`
  - NEW: `ok(POOL_REV === 7 && poolFullByS(5) === 60 && … "pool: poolRev 5 (rooms deal poolRev 7 since 19 Dec 2026), Speed full by 60 s at the fifth pot (poolRev 4 keeps 69 s on the black)");`
- `scripts/pool-v6-check.ts` (now proves poolRev 6 as dealt before 19 Dec 2026; pool-v7-check proves poolRev 7)
  - `:100` OLD: `ok(POOL_REV === POOL_REV_ZONES && POOL_REV === 6, "the dealt revision is poolRev 6");`
  - `:100` NEW: `ok(POOL_REV_ZONES === 6 && POOL_REV === 7, "poolRev 6 is dealt with poolPreBigBall pinned (rooms deal poolRev 7 since 19 Dec 2026: pool-v7-check)");`
  - `:102–108` the level-deal loop (80 of 80 deals are poolRev 6 bank layouts at each level, assertion unchanged) now runs inside `setDealPin("poolPreBigBall", true); try { … } finally { setDealPin("poolPreBigBall", false); }`.
  - `:137, :144, :233, :234` OLD: `replayPoolRun(seed, …, POOL_REV, …)` → NEW: `replayPoolRun(seed, …, POOL_REV_ZONES, …)`; `:242` OLD: `poolGameFor(POOL_REV, undefined, level)` → NEW: `poolGameFor(POOL_REV_ZONES, undefined, level)` (every witness still to 200 at every level on both sets, on poolRev 6).
  - Header: two lines naming poolRev 7 and pool-v7-check.
- `scripts/arcade-standard/pool.ts`
  - `:67` OLD: `ok(POOL_REV === 6 && POOL_STD_SPEC.parts… === "core,black,streak,position", "pool: poolRev 6's parts are Your balls, Black, Pots in a row and Position (Speed cut)");`
  - `:67` NEW: `ok(POOL_REV === 7 && POOL_STD_SPEC.parts… === "core,black,streak,position", "pool: poolRev 7's parts are Your balls, Black, Pots in a row and Position (poolRev 6's; Speed cut)");`
  - Added (after the poolRev 6 witness loop, which is kept): every poolRev 7 bank layout's witness clears it to 200 with four positions and no foul through the server replay (`v7 === POOL_BANK_V7.length`).
  - `:144–147` the perfect runs OLD: `POOL_BANK_V6.slice(0, 10)` / `witnessV6` / `poolRev 6 bank layout … witness` → NEW: `POOL_BANK_V7.slice(0, 10)` / `witnessV7` / `poolRev 7 bank layout … witness` (each must still score 200 with parts 140/10/30/20).
  - Header names poolRev 7.
- `scripts/three-pool-check.ts` (the 2 px bounds rule now proved on both revisions)
  - `:69` OLD: `ok(/let h = POOL3D_BALL_Y;/.test(view) && …, "every ball is drawn about the sim ball's centre (its radius over the cloth)");`
  - `:69` NEW: `ok(/let h = this\.ballY;/.test(view) && /this\.ballY = pool3dBallR\(s\.rev\);/.test(view) && …, "every ball is drawn about its revision's sim ball's centre (its radius over the cloth)");`
  - Added: `pool3dBallR(6)` is poolRev 6's ball, `pool3dBallR(7)` is `poolBallRFor(7) × POOL3D_M`, `pool3dDrawR(7)` is it × 1.15; and the view scales every ball by `this.big = this.rd / RD`.
  - The bounds loop OLD: every `POOL_BANK_V6` witness on `POOL_REV_ZONES` with `POOL3D_BALL_Y` / `POOL3D_DRAW_R` / `POOL3D_BALL_R` → NEW: every `POOL_BANK_V6` witness on poolRev 6 **and** every `POOL_BANK_V7` witness on poolRev 7, each with its own revision's `pool3dBallR(rev)` / `pool3dDrawR(rev)` (assertion `off > 2 || grow < 0.3` unchanged).
  - `:115` OLD: ``ok(measured > 50000 && runs >= 60, `enough measured (${measured} ball placements over ${runs} runs)`);``
  - `:115` NEW: ``ok(measured > 100000 && runs >= 118 && runs7 >= 59, `enough measured (${measured} ball placements over ${runs} runs, ${runs7} on poolRev 7)`);`` (**raised**)
  - The finger round trip (`worstTap`) now runs at both ball heights (`pool3dToWorld(cam, x, y, by)`).
  - The near-ball replay test uses poolRev 7's ball; its regex OLD `/const scale = replay \? 1 \/ POOL3D_DRAW : 1;/` → NEW `/const scale = \(replay \? 1 \/ POOL3D_DRAW : 1\) \* this\.big;/`.
  - Labels: "poolRev 6 only" → "poolRev 6 and later only"; "supports poolRev 6 and not poolRev 5" → "supports poolRev 6 and 7 and not poolRev 5" (now also asserts it supports poolRev 7).
- `scripts/fixtures/sports-demos.json`: the pool row re-recorded with `bun scripts/sports-demos-record.ts` (the demo must be today's dealt revision): OLD seed 1183340151, poolRev 6, score 150 → NEW seed 184392086, poolRev 7, score 160. The curling and racing rows are byte-identical.
- `scripts/arcade-skill-bands/games.ts`: pool's `seedFor` OLD `poolBankV6SeedFor` → NEW `poolBankV7SeedFor`; `seedForRev` gains `rev === 6 ? poolBankV6SeedFor(n)` so poolRev 6's band runs keep their layouts.

### Applied on the branch (not held; the brief and CLAUDE.md ask for them as appends or new files)

- `scripts/arcade-self-replay-check.ts`: a new last entry `pool/v7` (appended at the end, after `pool/v6`; no entry moved).
- `scripts/fixtures/replay-runs.json`: one poolRev 7 run (seed 1313370934, great bot, score 140) appended once; every stored run byte-identical.
- New: `scripts/pool-v7-check.ts`, `scripts/fixtures/pool-v6-legacy.json` (40 poolRev 6 runs recorded at 056e7ab49 in a separate worktree by `scripts/pool-v6-legacy-record.ts`), `scripts/fixtures/pool-witness-v7.json`, `src/lib/duel/poolBankV7.server.ts`, and the deal pin `poolPreBigBall` in `DEAL_PINS`.

### Not made

- None. No edit was needed that would loosen a rule or hide a bug.
