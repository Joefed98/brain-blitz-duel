# Held check-line changes (Sports redesigns, Dec 2026)

Each line below is a change to an existing check, threshold, pin or fixture that the build needs but that was **not
applied**: Joe approves each one before it goes in (CLAUDE.md, "Show Joe the exact before and after"). Until then the
named check fails only on the held line. Line numbers are in the file as it stands on the branch (unchanged from main).
Each set was applied on a scratch copy, its check run green, and reverted.

## Curl Champ (curlRev 5)

### scripts/arcade-standard-check.ts (arcade-standard-check: 1 of 7064 fails, "curling: the roster's curlRev 4 is the entry's curlRev 5")

- scripts/arcade-standard-check.ts:161
  - OLD: `  { type: "curling", field: "curlRev", rev: 4, batch: "Sports" },`
  - NEW: `  { type: "curling", field: "curlRev", rev: 5, batch: "Sports" },`
  - (and a comment line above it: `  // curlRev 5 since Dec 2026 (the signed Sports redesign: the red team's throws, taps to sweep; Stones 150 + Takeouts 50).`)

The entry itself (`scripts/arcade-standard/curling.ts`) is rewritten for curlRev 5 on the branch, as the brief asks
(the standard requires each new stamp's entry). Its old curlRev 4 assertions (red ring 2.5 a stone in the 4-foot, the
untouched reds hold shot) test parts curlRev 5 cuts; curlRev 4 stays proved by curling-check and curling-v5-check's
legacy replay. If Joe wants the curlRev 4 entry kept instead, the alternative is to leave the entry on curlRev 4 (no
roster change) and add the curlRev 5 entry once the roster moves.

### scripts/curling-check.ts (curling-check: 148 of 1610 fail, all on curlRev 4 assertions that read the dealt stamp)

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

### scripts/curling-levels-check.ts (curling-levels-check: 93 of 763 fail)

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

### scripts/curling-overhaul-check.ts (curling-overhaul-check: 56 fail; it proves curlRev 4's overhaul look and reads the dealt stamp)

- scripts/curling-overhaul-check.ts:30
  - OLD: `import { CURL_AIM, CURL_INPUT_SWEEP, CURL_TRAVEL, CURLING_H_V4, CURLING_REV, CURLING_RUN_TICKS, CURLING_STONES, CURLING_W, CU, HOG_NEAR, STONE_R, curlingGameFor, type CurlingState } from "../src/lib/arcade/curling";`
  - NEW: `import { CURL_AIM, CURL_INPUT_SWEEP, CURL_TRAVEL, CURLING_H_V4, CURLING_REV_V4 as CURLING_REV, CURLING_RUN_TICKS, CURLING_STONES, CURLING_W, CU, HOG_NEAR, STONE_R, curlingGameFor, type CurlingState } from "../src/lib/arcade/curling";`

### scripts/three-tilt-check.ts (three-tilt-check: 1 fails, "switch: 3D views for tilt, bomb, gravity, clayshoot, curling")

- scripts/three-tilt-check.ts:384 (if Apex's `racing` view lands first, the list takes both, in THREE_VIEWS order)
  - OLD: `  if (views.join(" ") === "tilt bomb gravity clayshoot") pass("switch: four registered views, in order");`
  - NEW: `  if (views.join(" ") === "tilt bomb gravity clayshoot curling") pass("switch: five registered views, in order");`

### scripts/skins/frames.ts (skins-default-check: 5 frames differ, the curlRev 4 frames are now drawn on curlRev 5)

- scripts/skins/frames.ts:109
  - OLD: `    for (const rev of [1, C.CURLING_REV]) {`
  - NEW: `    for (const rev of [1, C.CURLING_REV_V4]) {`

### scripts/skins/runs.ts (skins-replay-check: 1 of 14 fails, "curling: the replays did not finish": the recorded skin runs are curlRev 4's)

- scripts/skins/runs.ts:84
  - OLD: `  for (const rev of [1, Cu.CURLING_REV]) {`
  - NEW: `  for (const rev of [1, Cu.CURLING_REV_V4]) {`

(Both skins lines applied together on a scratch copy: skins-replay-check 14 of 14 and skins-default-check pass.)

### scripts/fixtures/sports-demos.json (sports-demos-check: 3 of 29 fail; the curling intro demo is a curlRev 4 run)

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
