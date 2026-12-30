# Action feel, 30 Dec 2026: check lines that need Joe's yes

These lines pin the stamps rooms dealt before this branch. None is applied here, so the checks named below fail on the branch until
Joe agrees. No limit is loosened and no assertion removed: a line that reads the live stamp reads the new one, and a line that proves an
older stamp's own deal asks for it with the `actionPreFeel` pin. `check-lines.patch` beside this file holds the same changes, with their
imports, ready for `git apply docs/action-feel-dec30/check-lines.patch`.

## `scripts/action-hero-check.ts`

```diff
- const now = [generateSwing(lv as never), generateRicochet(lv as never)] as const;
- ok(of(SWING_REV_HERO, SWING_V22_DEAL[level], now[0], now[0].swingRev), `deal: Grappler ${level} is dealt swingRev 22 from its deal`);
- ok(of(MOON_REV_HERO, MOON_V10_DEAL[level], now[1], now[1].ricoRev), `deal: Moon Climb ${level} is dealt ricoRev 10 from its deal`);
+ const now = withDealOptions({ pins: ["actionPreFeel"] }, () => [generateSwing(lv as never), generateRicochet(lv as never)] as const);
+ ok(of(SWING_REV_HERO, SWING_V22_DEAL[level], now[0], now[0].swingRev), `deal: with actionPreFeel pinned, Grappler ${level} is dealt swingRev 22 from its deal`);
+ ok(of(MOON_REV_HERO, MOON_V10_DEAL[level], now[1], now[1].ricoRev), `deal: with actionPreFeel pinned, Moon Climb ${level} is dealt ricoRev 10 from its deal`);
```

## `scripts/arcade-b-check.ts`

```diff
- setDealPin("arcadePreB", true);
+ // inkRev 21 (30 Dec 2026) deals on from inkRev 20, so its stamp before is actionPreFeel's.
+ const era = type === "inkbridge" ? "actionPreFeel" : "arcadePreB";
+ setDealPin(era, true);
```

```diff
- setDealPin("arcadePreB", false);
+ setDealPin(era, false);
```

## `scripts/arcade-b/inkbridge.ts`

```diff
- ({ type: "inkbridge", seed, inkRev: INK_REV_ANCHORS, timeLimitMs: INKBRIDGE_ANCHORS_TIME_MS, ...(level === "normal" ? {} : { level }) }) satisfies InkBridgePuzzleData & { level?: Level } as PuzzleData;
+ ({ type: "inkbridge", seed, inkRev: INK_REV_AIM, timeLimitMs: INKBRIDGE_ANCHORS_TIME_MS, ...(level === "normal" ? {} : { level }) }) satisfies InkBridgePuzzleData & { level?: Level } as PuzzleData;
```

```diff
- rev: INK_REV_ANCHORS,
- spec: INK_V20_STD,
- game: (level) => inkAnchorGame(level),
+ rev: INK_REV_AIM,
+ spec: INK_V21_STD,
+ game: (level) => inkAnchorGame(level, INK_REV_AIM),
```

## `scripts/arcade-phone-notes-check.ts`

```diff
- ok(LIVE_BANDS.flip.rev === FLIP_REV_FLOW + 6 && LIVE_BANDS.flip.std?.rev === FLIP_REV_FLOW + 6, "LIVE_BANDS: Roofbound on flipRev 17's own spec (the paired gates)");
+ ok(LIVE_BANDS.flip.rev === FLIP_REV_FLOW + 7 && LIVE_BANDS.flip.std?.rev === FLIP_REV_FLOW + 7, "LIVE_BANDS: Roofbound on flipRev 18's own spec (the cave that stands still)");
```

```diff
- ok(/flipRev !== FLIP_REV_PAIRS\) return null/.test(demos) && /tiltRev !== TILT_REV_PLATES\) return null/.test(demos), "intro demos play only when recorded on the dealt stamps (Roofbound flipRev 17, Tilt tiltRev 15)"); // Changed with Joe's approval, 23 Nov 2026
+ ok(/flipRev !== FLIP_REV_STEADY\) return null/.test(demos) && /tiltRev !== TILT_REV_PLATES\) return null/.test(demos), "intro demos play only when recorded on the dealt stamps (Roofbound flipRev 18, Tilt tiltRev 15)"); // Changed with Joe's approval, 23 Nov 2026
```

## `scripts/arcade-standard-check.ts`

```diff
- { type: "flip", field: "flipRev", rev: 17, batch: "C" }, // The paired gates, 26 Dec 2026 (was rev: 16)
+ { type: "flip", field: "flipRev", rev: 18, batch: "C" }, // The paired gates, 26 Dec 2026 (was rev: 16)
```

```diff
- { type: "inkbridge", field: "inkRev", rev: 20, batch: "C" }, // Changed 26 Dec 2026 (routine consequence of inkRev 20): 19 → 20. Changed 22 Dec 2026 (routine consequence of inkRev 19): 18 → 19. Changed with Joe's approval, 27 Nov 2026 (D6): inkRev 16, inkRev 15's world on each level's own figures; inkRev 15 before it, since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence)
+ { type: "inkbridge", field: "inkRev", rev: 21, batch: "C" }, // Changed 26 Dec 2026 (routine consequence of inkRev 20): 19 → 20. Changed 22 Dec 2026 (routine consequence of inkRev 19): 18 → 19. Changed with Joe's approval, 27 Nov 2026 (D6): inkRev 16, inkRev 15's world on each level's own figures; inkRev 15 before it, since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence)
```

```diff
- { type: "swing", field: "swingRev", rev: 22, batch: "D" }, // swingRev 21 (22 Dec 2026): the race through the jungle; swingRev 19 (23 Nov 2026): the ladder; swingRev 18 (15 Nov 2026): rev 17 on a 14 px body; swingRev 17 (3 Nov 2026): sliding hooks and the clean-swing streak; course 110 + pars 40 + gates 10 + streak 40
+ { type: "swing", field: "swingRev", rev: 23, batch: "D" }, // swingRev 21 (22 Dec 2026): the race through the jungle; swingRev 19 (23 Nov 2026): the ladder; swingRev 18 (15 Nov 2026): rev 17 on a 14 px body; swingRev 17 (3 Nov 2026): sliding hooks and the clean-swing streak; course 110 + pars 40 + gates 10 + streak 40
```

```diff
- { type: "bastion", field: "bastionRev", rev: 8, batch: "Action" }, // Changed with Joe's approval, 26 Nov 2026 (D5's bastionRev 5); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): bastionRev 6 // Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
+ { type: "bastion", field: "bastionRev", rev: 9, batch: "Action" }, // Changed with Joe's approval, 26 Nov 2026 (D5's bastionRev 5); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): bastionRev 6 // Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
```

```diff
- { type: "swallow", field: "swallowRev", rev: 1, batch: "Retro" },
+ { type: "swallow", field: "swallowRev", rev: 2, batch: "Retro" },
```

```diff
- { type: "ricochet", field: "ricoRev", rev: 10, batch: "Action" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+ { type: "ricochet", field: "ricoRev", rev: 11, batch: "Action" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

```diff
- { type: "chargebank", field: "bankRev", rev: 2, batch: "Joulz" },
+ { type: "chargebank", field: "bankRev", rev: 3, batch: "Joulz" },
```

```diff
- { type: "onebolt", field: "boltRev", rev: 1, batch: "Action" },
+ { type: "onebolt", field: "boltRev", rev: 2, batch: "Action" },
```

## `scripts/arcade-standard/bastion.ts`

```diff
- rev: BASTION_REV_VALLEY,
- before: BASTION_REV_BIG,
- parts: BASTION_STD_SPEC_V8.normal.parts,
+ rev: BASTION_REV_PARTS,
+ before: BASTION_REV_VALLEY,
+ parts: BASTION_STD_SPEC_V9.normal.parts,
```

```diff
- perfect: () => BASTION_V8_DEAL.normal.slice(0, 7).map((seed) => riverRun(seed, valleyRun(seed, "normal", PROOF_HANDS).events, `the proof run on seed ${seed}`)),
+ perfect: () => feelPerfect("bastion", BASTION_REV_PARTS, "bastion9"),
```

## `scripts/arcade-standard/chargebank.ts`

```diff
- perfect: () =>
- LEVELS.flatMap((level) => {
- const list = CHARGEBANK_DEALS[level];
- const picks = level === "normal" ? [0, 1, 150, list.length - 1] : [0, list.length - 1];
- return picks.map((i) => {
- const r = chargebankOracleRun(list[i]!, level).result;
- return { label: `${level} deal seed ${list[i]}'s oracle run through the server replay`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
- });
- }),
+ perfect: () => feelPerfect("chargebank", BANK_REV_BEAT, "chargebank3"),
```

```diff
- rev: BANK_REV_PULSE,
- parts: spec2.parts,
- spec: spec2,
+ rev: BANK_REV_BEAT,
+ parts: CHARGEBANK_STD_SPEC_V3.parts,
+ spec: CHARGEBANK_STD_SPEC_V3,
```

## `scripts/arcade-standard/flip.ts`

```diff
- rev: FLIP_REV_PAIRS,
- before: FLIP_REV_CAVE,
- parts: PAIRS_STD_SPEC.parts,
- spec: PAIRS_STD_SPEC,
+ rev: FLIP_REV_STEADY,
+ before: 17,
+ parts: STEADY_STD_SPEC.parts,
+ spec: STEADY_STD_SPEC,
```

```diff
- perfect: () =>
- CAVE_LEVELS_LIST.flatMap((level) =>
- FLIP_V17_DEAL[level].slice(0, 3).map((seed) => {
- const r = pairsProof(seed, level, caveSolve(seed, level, () => true, FLIP_REV_PAIRS)!.events);
- return { label: `${level} seed ${seed}'s planned run through the server's grade`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
- }),
- ),
- played: () => [{ label: "a tap that won nothing", score: caveGameFor("normal", FLIP_REV_PAIRS).score(run(0, 0, FLIP_REV_PAIRS)), want: 1 }],
- idle: () => [{ label: "an untouched init(12)", score: caveGameFor("normal", FLIP_REV_PAIRS).score(caveInit(12, "normal", FLIP_REV_PAIRS)) }],
+ perfect: () => feelPerfect("flip", FLIP_REV_STEADY, "flip18"),
+ played: () => [{ label: "a tap that won nothing", score: caveGameFor("normal", FLIP_REV_STEADY).score(run(0, 0, FLIP_REV_STEADY)), want: 1 }],
+ idle: () => [{ label: "an untouched init(12)", score: caveGameFor("normal", FLIP_REV_STEADY).score(caveInit(12, "normal", FLIP_REV_STEADY)) }],
```

```diff
- core: { fullAt: CV.gates, at: (v: number) => run(v, 0, FLIP_REV_PAIRS), parts: (s: CaveState) => caveStdParts(s) },
+ core: { fullAt: CV.gates, at: (v: number) => run(v, 0, FLIP_REV_STEADY), parts: (s: CaveState) => caveStdParts(s) },
```

```diff
- const gold = (n: number) => rec(run(40, n, FLIP_REV_PAIRS)).gold;
+ const gold = (n: number) => rec(run(40, n, FLIP_REV_STEADY)).gold;
```

```diff
- ok(revealStdParts("flip", run(40, 20, FLIP_REV_PAIRS))?.map((p) => `${p.key} ${p.max}`).join() === "core 120,gold 80", "flip: the reveal reads flipRev 17's parts off its state");
+ ok(revealStdParts("flip", run(40, 20, FLIP_REV_STEADY))?.map((p) => `${p.key} ${p.max}`).join() === "core 120,gold 80", "flip: the reveal reads flipRev 18's parts off its state");
```

## `scripts/arcade-standard/onebolt.ts`

```diff
- const game = oneboltGameFor("normal");
- const over = (seed: number): ObState => ({ ...oneboltInit(seed, "normal"), tick: OB_RUN_TICKS, ended: 3, endTick: OB_RUN_TICKS, acted: 1 });
+ const game = oneboltGameFor("normal", 2);
+ const over = (seed: number): ObState => ({ ...oneboltInit(seed, "normal", 2), tick: OB_RUN_TICKS, ended: 3, endTick: OB_RUN_TICKS, acted: 1 });
```

```diff
- rev: 1,
- parts: ONEBOLT_STD_SPEC.parts,
- spec: ONEBOLT_STD_SPEC,
- perfect: () =>
- [0, 1].map((i) => {
- const seed = ONEBOLT_DEALS.normal[i]!;
- const r = proveRun(seed, "normal")!.result;
- return { label: `Normal deal seed ${seed}'s proved run through the server replay`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
- }),
+ rev: 2,
+ parts: ONEBOLT2_STD_SPEC.parts,
+ spec: ONEBOLT2_STD_SPEC,
+ perfect: () => feelPerfect("onebolt", 2, "onebolt2"),
```

```diff
- { label: "every bolt lost with nothing wired", score: game.score({ ...oneboltInit(4, "normal"), tick: 900, ended: 2, endTick: 900, spare: 0, acted: 1 }), want: 1 },
+ { label: "every bolt lost with nothing wired", score: game.score({ ...oneboltInit(4, "normal", 2), tick: 900, ended: 2, endTick: 900, spare: 0, acted: 1 }), want: 1 },
```

```diff
- { label: "an untouched init(12)", score: game.score(oneboltInit(12, "normal")) },
+ { label: "an untouched init(12)", score: game.score(oneboltInit(12, "normal", 2)) },
```

## `scripts/arcade-standard/ricochet.ts`

```diff
- const s = moonRaceInit(1, "normal", MOON_REV_HERO);
+ const s = moonRaceInit(1, "normal", MOON_REV_FLIP);
```

```diff
- rev: MOON_REV_HERO,
- before: 9,
+ rev: MOON_REV_FLIP,
+ before: 10,
```

```diff
- perfect: () =>
- MOON_RACE_LEVELS_LIST.flatMap((level) =>
- MOON_V10_DEAL[level].slice(0, 3).map((seed) => {
- const r = moonRaceProof(seed, level, moonRacePlan(seed, level, 40, 12, MOON_REV_HERO).events, MOON_REV_HERO);
- return { label: `${level} seed ${seed}'s planned climb through the server's grade`, score: r.flagged ? -1 : r.score, parts: rec(r.state as MoonRaceState), partMaxes: maxes(r.state as MoonRaceState) };
- }),
- ),
- played: () => [{ label: "a tap that won nothing", score: moonHeroGames.normal.score(climbed(0)), want: 1 }],
- idle: () => [{ label: "an untouched init(12)", score: moonHeroGames.normal.score(moonRaceInit(12, "normal", MOON_REV_HERO)) }],
+ perfect: () => feelPerfect("ricochet", MOON_REV_FLIP, "moon11"),
+ played: () => [{ label: "a tap that won nothing", score: moonRaceGameFor("normal", MOON_REV_FLIP).score(climbed(0)), want: 1 }],
+ idle: () => [{ label: "an untouched init(12)", score: moonRaceGameFor("normal", MOON_REV_FLIP).score(moonRaceInit(12, "normal", MOON_REV_FLIP)) }],
```

## `scripts/arcade-standard/swallow.ts`

```diff
- const base = swallowInit(3, "normal");
+ const base = swallowInit(3, "normal", 2);
```

```diff
- rev: 1,
- parts: SWALLOW_STD_SPEC.parts,
- spec: SWALLOW_STD_SPEC,
+ rev: 2,
+ parts: SWALLOW2_STD_SPEC.parts,
+ spec: SWALLOW2_STD_SPEC,
```

```diff
- perfect: () =>
- [0, 1].map((i) => {
- const seed = SWALLOW_DEALS.normal[i]!;
- const r = swallowThroughServer(seed, "normal", swallowProof(seed)).result;
- return { label: `Normal deal seed ${seed}'s proof through the server replay`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
- }),
+ perfect: () => feelPerfect("swallow", 2, "swallow2", (log) => unpackLog(log, ARCADE_INPUT_DRAG)),
```

```diff
- { label: "an untouched init(12)", score: swallowGame.score(swallowInit(12, "normal")) },
- { label: "no input, out of time", score: swallowGame.score({ ...swallowInit(12, "normal"), ended: 3, tick: 4500 }) },
+ { label: "an untouched init(12)", score: swallowGame.score(swallowInit(12, "normal", 2)) },
+ { label: "no input, out of time", score: swallowGame.score({ ...swallowInit(12, "normal", 2), ended: 3, tick: 4500 }) },
```

## `scripts/arcade-standard/swing.ts`

```diff
- const game = swingGameFor(SWING_REV_HERO);
+ const game = swingGameFor(SWING_REV_FLOW);
```

```diff
- const s = swingRaceInit(SWING_V22_DEAL.normal[0]!, "normal", SWING_REV_HERO);
+ const s = swingRaceInit(SWING23_DEALS.normal[0]!, "normal", SWING_REV_FLOW);
```

```diff
- const target = SWING_RACE_LEVELS.normal.target;
+ const target = SWING_FLOW_LEVELS.normal.target;
```

```diff
- rev: SWING_REV_HERO,
- before: 21,
- parts: SWING_HERO_STD_SPEC.parts,
- spec: SWING_HERO_STD_SPEC,
+ rev: SWING_REV_FLOW,
+ before: 22,
+ parts: SWING_FLOW_STD_SPEC.parts,
+ spec: SWING_FLOW_STD_SPEC,
```

```diff
- perfect: () =>
- ACTION_LEVELS.flatMap((level) =>
- SWING_V22_DEAL[level].slice(0, 2).map((seed) => {
- const r = swingRaceProof(seed, level, swingRacePlan(swingRaceInit(seed, level, SWING_REV_HERO)).events, SWING_REV_HERO);
- return { label: `${level} course ${seed}'s planned run through the server's grade`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
- }),
- ),
+ perfect: () => feelPerfect("swing", SWING_REV_FLOW, "swing23"),
```

```diff
- idle: () => [{ label: "a hero nobody moved", score: swingRaceProof(SWING_V22_DEAL.normal[0]!, "normal", [], SWING_REV_HERO).score }],
+ idle: () => [{ label: "a hero nobody moved", score: swingRaceProof(SWING23_DEALS.normal[0]!, "normal", [], SWING_REV_FLOW).score }],
```

## `scripts/arcade-tuning-a-check.ts`

```diff
- ok(playRevOf("swing", generateSwing().swingRev) === SWING_REV_HERO, "new Grappler rounds are stamped swingRev 22 (the race, after swingRev 6, 7, 8, 9, 13 to 19 and 21)");
+ ok(playRevOf("swing", generateSwing().swingRev) === SWING_REV_FLOW, "new Grappler rounds are stamped swingRev 23 (the race, after swingRev 6, 7, 8, 9, 13 to 19, 21 and 22)");
```

## `scripts/arcade-tuning-c-check.ts`

```diff
- ["swing", playRevOf("swing", generateSwing().swingRev), SWING_REV_HERO],
+ ["swing", playRevOf("swing", generateSwing().swingRev), SWING_REV_FLOW],
```

## `scripts/bastion-check.ts`

```diff
- ok((def.generate() as { bastionRev?: number }).bastionRev === 8, "the registry's practice puzzle is bastionRev 8"); // Changed with Joe's approval, 26 Nov 2026 (D5's bastionRev 5)
+ ok((def.generate() as { bastionRev?: number }).bastionRev === 9, "the registry's practice puzzle is bastionRev 9"); // Changed with Joe's approval, 26 Nov 2026 (D5's bastionRev 5)
```

## `scripts/bastion-ladder-check.ts`

```diff
- ok(LIVE_BANDS.bastion.rev === 8 && LIVE_BANDS.bastion.std === BASTION_STD_SPEC_V8.normal && ARCADE_STANDARD.bastion?.spec === BASTION_STD_SPEC_V8.normal && JSON.stringify(BASTION_STD_SPEC_V7.normal.parts) === JSON.stringify(BASTION_STD_SPEC_V6.normal.parts) && JSON.stringify(BASTION_STD_SPEC_V6.normal.parts) === JSON.stringify(BASTION_STD_SPEC_V5.normal.parts), "LIVE_BANDS and the standard follow bastionRev 8's Normal; bastionRev 7 keeps bastionRev 6's and 5's parts"); // Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger: the live stamp follows rev 7, rev 6's parts)
+ ok(LIVE_BANDS.bastion.rev === 9 && LIVE_BANDS.bastion.std === BASTION_STD_SPEC_V9.normal && ARCADE_STANDARD.bastion?.spec === BASTION_STD_SPEC_V9.normal && JSON.stringify(BASTION_STD_SPEC_V7.normal.parts) === JSON.stringify(BASTION_STD_SPEC_V6.normal.parts) && JSON.stringify(BASTION_STD_SPEC_V6.normal.parts) === JSON.stringify(BASTION_STD_SPEC_V5.normal.parts), "LIVE_BANDS and the standard follow bastionRev 9's Normal; bastionRev 7 keeps bastionRev 6's and 5's parts"); // Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger: the live stamp follows rev 7, rev 6's parts)
```

```diff
- ok(/bastionRev=8\b/.test(PRACTICE_STAMPS["bastion"] ?? ""), `PRACTICE_STAMPS reads bastionRev=8 (${PRACTICE_STAMPS["bastion"]})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7)
+ ok(/bastionRev=9\b/.test(PRACTICE_STAMPS["bastion"] ?? ""), `PRACTICE_STAMPS reads bastionRev=9 (${PRACTICE_STAMPS["bastion"]})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7)
```

## `scripts/bastion-valley-check.ts`

```diff
- const p = generateBastion(level);
+ const p = withDealOptions({ pins: ["actionPreFeel"] }, () => generateBastion(level));
```

```diff
- ok(p.bastionRev === BASTION_REV_VALLEY && deal.includes(p.seed), `rooms: ${level} deals bastionRev 8 from its proved deal`);
+ ok(p.bastionRev === BASTION_REV_VALLEY && deal.includes(p.seed), `rooms: ${level} with actionPreFeel pinned, deals bastionRev 8 from its proved deal`);
```

## `scripts/chargebank2-check.ts`

```diff
- BANK_REV_DEALT, BANK_REV_PULSE, CB2_LEVELS, CB2_TARGET_TYPICAL, CB2_TUNE, cb2Checkpoint, cb2Deal, cb2Init, cb2LongestHold, cb2Press, cb2Step, chargebankGameOf, type Cb2State,
+ BANK_REV_BEAT, BANK_REV_DEALT, BANK_REV_PULSE, CB2_LEVELS, CB2_TARGET_TYPICAL, CB2_TUNE, cb2Checkpoint, cb2Deal, cb2Init, cb2LongestHold, cb2Press, cb2Step, chargebankGameOf, type Cb2State,
```

```diff
- ok(BANK_REV_DEALT === BANK_REV_PULSE, "deal: new rounds are dealt on bankRev 2");
+ ok(BANK_REV_DEALT === BANK_REV_BEAT, "deal: new rounds are dealt on bankRev 3");
```

```diff
- ok(chargebankDealOf({ type: "chargebank", seed: 5, bankRev: 1 })?.bankRev === 1 && chargebankDealOf({ type: "chargebank", seed: 5, bankRev: 3 }) === null, "deal: bankRev 1 rounds still open, an unknown stamp does not");
+ ok(chargebankDealOf({ type: "chargebank", seed: 5, bankRev: 1 })?.bankRev === 1 && chargebankDealOf({ type: "chargebank", seed: 5, bankRev: 4 }) === null, "deal: bankRev 1 rounds still open, an unknown stamp does not");
```

## `scripts/d6-strategy-levels-check.ts`

```diff
- check(p.inkRev === INK_REV_D6 && p.level === l && live.inkRev === INK_REV_ANCHORS && live.level === l, `inkbridge ${l} ${n}: inkRev 16 in its era, inkRev 20 in rooms, level ${l}`);
+ check(p.inkRev === INK_REV_D6 && p.level === l && live.inkRev === INK_REV_AIM && live.level === l, `inkbridge ${l} ${n}: inkRev 16 in its era, inkRev 21 in rooms, level ${l}`);
```

```diff
- check(p.inkRev === INK_REV_D6 && !("level" in p) && live.inkRev === INK_REV_ANCHORS && !("level" in live), `inkbridge normal ${n}: inkRev 16 in its era, inkRev 20 in rooms, no level`);
+ check(p.inkRev === INK_REV_D6 && !("level" in p) && live.inkRev === INK_REV_AIM && !("level" in live), `inkbridge normal ${n}: inkRev 16 in its era, inkRev 21 in rooms, no level`);
```

## `scripts/deal-identity-check.ts`

```diff
- ok(names.size === 229, `229 era switches (${names.size})`); // Changed under Joe's rule of 24 Dec 2026 (was 106; 215 before swingPreHero, ricoPreHero and clayPreBody; 218 before orbitPreCraft; 219 before #970's roomPreJoulzFinal; 220 before #989; 221 before #990; 222 before #991; 228 before #992)
+ ok(names.size === 230, `230 era switches (${names.size})`); // Changed under Joe's rule of 24 Dec 2026 (was 106; 215 before swingPreHero, ricoPreHero and clayPreBody; 218 before orbitPreCraft; 219 before #970's roomPreJoulzFinal; 220 before #989; 221 before #990; 222 before #991; 228 before #992)
```

## `scripts/deal-identity-lib.ts`

```diff
- export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge", "ricoPreOvercharge", "bastionPreOvercharge", "orbitPreOvercharge", "bubblePreOvercharge", "balltrackPreOvercharge", "mahjongPreOvercharge", "tripeaksPreOvercharge", "pyramidPreOvercharge", "clayPreOvercharge", "whackPreOvercharge", "rallyPreRedesign", "beatPreRedesign", "orbitPreChase", "tiltPreLean", "bastionPreBig", "alleyRollPreComeback", "binTossPreComeback", "bullseyePreComeback", "swervePreComeback", "balltrackPreLogic", "ringsPreGears", "freekickPreV8", "homerunPreV7", "minigolfPreSig", "poolPreZones", "poolPreBigBall", "curlingPreRedesign", "preAttentionPlay", "preNumberDec22", "preWordPlay", "speedPreAgreed", "prePatternDec22", "queensPreAgreed", "roundtripPreAgreed", "codebreakerPreAgreed", "towerPreAgreed", "fillominoPreAgreed", "fencesPreAgreed", "tubesPreAgreed", "floodPreAgreed", "balltrackPreAgreed", "rummyPrePar", "fivehandsPreDraft", "freecellPreCosts", "tripeaksPrePark", "mahjongPreBridges", "matchupPreRefill", "bubblePreRoots", "inkPreFlex", "tiltPrePlates", "outpostPreCrossing", "goldrushPreDepot", "touchdownPreOneTank", "blockfallPreCascade", "breakerPreCharge", "hoverPreRace", "sportsPreGameplay", "puckrushPreAgreed", "racingPreAgreed", "slipstreamPreAgreed", "swervePreLance", "vertigoPreRace", "shiftPreHeist", "skylinePrePairs", "bastionPreValley", "ricoPreRace", "flipPreCave", "orbitPreRace", "swingPreRace", "preLogicDec22", "burstPreFusion", "pinballPreCalls", "beatPreSong", "crossPreCargo", "homerunPreV8", "minigolfPreAgreed", "poolPreAgreed", "joulzPreDec22", "snakePreLoops", "rallyPreAttack", "wavPreFleet", "pinballPreTall", "goldrushPreDeep", "vertigoPreDrag", "pinballPrePlunger", "puckrushPreStick", "homerunPreSwipe", "minigolfPreClub", "poolPreCue", "sportsPreControls", "swingPreHero", "ricoPreHero", "clayPreBody", "strategyPreVisual", "strategyPreRedesign", "burstPreRedesign", "burstPreDirectional", "wavPreRedesign", "crossPreFast", "crossPreRedesign", "freecellPreTable", "tripeaksPreTable", "tripeaksPreStock", "mahjongPreTurtle", "preAttentionRedesign", "swingPreLight", "ricoPreVines", "ricoPreGestures", "skylinePreGold", "flipPreCorridor", "hoverPreZoom", "breakerPreSmooth", "blockfallPreChain", "prePatternDec14", "preNumberRedesign", "speedPreRedesign", "preWordRedesign", "preRegionsGiven", "preTowerScatter", "floodPreWide", "preLogicDeadline", "preKiller", "orbitPreCraft", "roomPreJoulzFinal", "prePuzzlesA", "prePuzzlesB", "flipPrePairs", "swervePreAuto", "stormPreThree", "reactorPreBet", "crossPreTimetable", "breakerPreLaunch", "arcadePreB"]; // Changed 22 Dec 2026 (routine consequence of matchupRev 16) (matchupPreRefill, appended); // "preAttentionPlay" appended, 22 Dec 2026 (the Attention gameplay build is newer than the recording); Changed 22 Dec 2026 (listed for Joe in the PR; the agreed gameplay decisions, puckRev 2) (puckrushPreAgreed, appended); Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (the two, appended); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
+ export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge", "ricoPreOvercharge", "bastionPreOvercharge", "orbitPreOvercharge", "bubblePreOvercharge", "balltrackPreOvercharge", "mahjongPreOvercharge", "tripeaksPreOvercharge", "pyramidPreOvercharge", "clayPreOvercharge", "whackPreOvercharge", "rallyPreRedesign", "beatPreRedesign", "orbitPreChase", "tiltPreLean", "bastionPreBig", "alleyRollPreComeback", "binTossPreComeback", "bullseyePreComeback", "swervePreComeback", "balltrackPreLogic", "ringsPreGears", "freekickPreV8", "homerunPreV7", "minigolfPreSig", "poolPreZones", "poolPreBigBall", "curlingPreRedesign", "preAttentionPlay", "preNumberDec22", "preWordPlay", "speedPreAgreed", "prePatternDec22", "queensPreAgreed", "roundtripPreAgreed", "codebreakerPreAgreed", "towerPreAgreed", "fillominoPreAgreed", "fencesPreAgreed", "tubesPreAgreed", "floodPreAgreed", "balltrackPreAgreed", "rummyPrePar", "fivehandsPreDraft", "freecellPreCosts", "tripeaksPrePark", "mahjongPreBridges", "matchupPreRefill", "bubblePreRoots", "inkPreFlex", "tiltPrePlates", "outpostPreCrossing", "goldrushPreDepot", "touchdownPreOneTank", "blockfallPreCascade", "breakerPreCharge", "hoverPreRace", "sportsPreGameplay", "puckrushPreAgreed", "racingPreAgreed", "slipstreamPreAgreed", "swervePreLance", "vertigoPreRace", "shiftPreHeist", "skylinePrePairs", "bastionPreValley", "ricoPreRace", "flipPreCave", "orbitPreRace", "swingPreRace", "preLogicDec22", "burstPreFusion", "pinballPreCalls", "beatPreSong", "crossPreCargo", "homerunPreV8", "minigolfPreAgreed", "poolPreAgreed", "joulzPreDec22", "snakePreLoops", "rallyPreAttack", "wavPreFleet", "pinballPreTall", "goldrushPreDeep", "vertigoPreDrag", "pinballPrePlunger", "puckrushPreStick", "homerunPreSwipe", "minigolfPreClub", "poolPreCue", "sportsPreControls", "swingPreHero", "ricoPreHero", "clayPreBody", "strategyPreVisual", "strategyPreRedesign", "burstPreRedesign", "burstPreDirectional", "wavPreRedesign", "crossPreFast", "crossPreRedesign", "freecellPreTable", "tripeaksPreTable", "tripeaksPreStock", "mahjongPreTurtle", "preAttentionRedesign", "swingPreLight", "ricoPreVines", "ricoPreGestures", "skylinePreGold", "flipPreCorridor", "hoverPreZoom", "breakerPreSmooth", "blockfallPreChain", "prePatternDec14", "preNumberRedesign", "speedPreRedesign", "preWordRedesign", "preRegionsGiven", "preTowerScatter", "floodPreWide", "preLogicDeadline", "preKiller", "orbitPreCraft", "roomPreJoulzFinal", "prePuzzlesA", "prePuzzlesB", "flipPrePairs", "swervePreAuto", "stormPreThree", "reactorPreBet", "crossPreTimetable", "breakerPreLaunch", "arcadePreB", "actionPreFeel"]; // Changed 22 Dec 2026 (routine consequence of matchupRev 16) (matchupPreRefill, appended); // "preAttentionPlay" appended, 22 Dec 2026 (the Attention gameplay build is newer than the recording); Changed 22 Dec 2026 (listed for Joe in the PR; the agreed gameplay decisions, puckRev 2) (puckrushPreAgreed, appended); Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (the two, appended); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
```

## `scripts/flip-deal-check.ts`

```diff
- ok(LIVE_BANDS.flip.rev === 17 && LIVE_BANDS.flip.std?.rev === 17, "LIVE_BANDS reads flipRev 17 (the paired gates) on its own spec");
+ ok(LIVE_BANDS.flip.rev === 18 && LIVE_BANDS.flip.std?.rev === 18, "LIVE_BANDS reads flipRev 18 (the cave that stands still) on its own spec");
```

```diff
- ok(/demo\?\.puzzle\.type === "flip" && demo\.puzzle\.flipRev !== FLIP_REV_PAIRS\) return null/.test(demo), "the intro demo plays one recorded on flipRev 17 (the stamp rooms deal)");
+ ok(/demo\?\.puzzle\.type === "flip" && demo\.puzzle\.flipRev !== FLIP_REV_STEADY\) return null/.test(demo), "the intro demo plays one recorded on flipRev 18 (the stamp rooms deal)");
```

## `scripts/flip-overhaul-check.ts`

```diff
- ok(LIVE_BANDS.flip.rev === 17 && LIVE_BANDS.flip.std?.rev === 17, "LIVE_BANDS reads flipRev 17 (the paired gates) on its own spec");
+ ok(LIVE_BANDS.flip.rev === 18 && LIVE_BANDS.flip.std?.rev === 18, "LIVE_BANDS reads flipRev 18 (the cave that stands still) on its own spec");
```

## `scripts/flip-pairs-check.ts`

```diff
- const p = generateFlip(asked);
+ const p = withDealOptions({ pins: ["actionPreFeel"] }, () => generateFlip(asked));
```

```diff
- ok(p.flipRev === 17 && deal.includes(p.seed), `rooms: ${level} deals flipRev 17 from its proved deal`);
+ ok(p.flipRev === 17 && deal.includes(p.seed), `rooms: ${level} with actionPreFeel pinned, deals flipRev 17 from its proved deal`);
```

## `scripts/flip-rev11-check.ts`

```diff
- ok(LIVE_BANDS.flip.rev === 17 && LIVE_BANDS.flip.std?.rev === 17, "the help reads flipRev 17's own spec (the paired gates)");
+ ok(LIVE_BANDS.flip.rev === 18 && LIVE_BANDS.flip.std?.rev === 18, "the help reads flipRev 18's own spec (the cave that stands still)");
```

```diff
- ok(demo.includes('demo?.puzzle.type === "flip" && demo.puzzle.flipRev !== FLIP_REV_PAIRS) return null;'), "the intro demo plays only when recorded on flipRev 17 (the stamp rooms deal)");
+ ok(demo.includes('demo?.puzzle.type === "flip" && demo.puzzle.flipRev !== FLIP_REV_STEADY) return null;'), "the intro demo plays only when recorded on flipRev 18 (the stamp rooms deal)");
```

## `scripts/flip-x200-check.ts`

```diff
- ok(playRevOf("flip", FLIP_REV_GRACE - 1) === FLIP_REV_EXPAND && LIVE_BANDS.flip.rev === 17 && liveStrictRev("flip") === FLIP_REV_STRICT, "LIVE_BANDS deals flipRev 17 (flipRev 16 before 26 Dec 2026, flipRev 12, flipRev 8's play, before 15 Nov 2026) and keeps flipRev 6 as its strict revision");
+ ok(playRevOf("flip", FLIP_REV_GRACE - 1) === FLIP_REV_EXPAND && LIVE_BANDS.flip.rev === 18 && liveStrictRev("flip") === FLIP_REV_STRICT, "LIVE_BANDS deals flipRev 18 (flipRev 17 before 30 Dec 2026, flipRev 16 before 26 Dec 2026, flipRev 12, flipRev 8's play, before 15 Nov 2026) and keeps flipRev 6 as its strict revision");
```

```diff
- ok(LIVE_BANDS.flip.rev === FLIP_REV_PAIRS && LIVE_BANDS.flip.std === PAIRS_STD_SPEC && FLIP_V9_BAND_CURVE.units.join() === FLIP_V8_BAND_CURVE.units.join(), "LIVE_BANDS' curve is the dealt one (flipRev 17's; flipRev 16's until 26 Dec 2026, flipRev 13's until 22 Dec 2026, flipRev 11's until 15 Nov 2026, flipRev 10's before 3 Nov 2026); flipRev 9's is on flipRev 8's units");
+ ok(LIVE_BANDS.flip.rev === FLIP_REV_STEADY && LIVE_BANDS.flip.std === STEADY_STD_SPEC && FLIP_V9_BAND_CURVE.units.join() === FLIP_V8_BAND_CURVE.units.join(), "LIVE_BANDS' curve is the dealt one (flipRev 18's; flipRev 17's until 30 Dec 2026, flipRev 16's until 26 Dec 2026, flipRev 13's until 22 Dec 2026, flipRev 11's until 15 Nov 2026, flipRev 10's before 3 Nov 2026); flipRev 9's is on flipRev 8's units");
```

## `scripts/ink-anchor-check.ts`

```diff
- const now = withSeededRandom(2600 + n, deal);
+ const now = withSeededRandom(2600 + n, () => withDealOptions({ pins: ["actionPreFeel"] }, deal));
```

```diff
- ok(now.inkRev === 20 && now.timeLimitMs === 78_000, `${level} ${n}: rooms deal inkRev 20 on its own clock`);
+ ok(now.inkRev === 20 && now.timeLimitMs === 78_000, `${level} ${n}: with actionPreFeel pinned, rooms deal inkRev 20 on its own clock`);
```

```diff
- ok(LIVE_BANDS.inkbridge?.rev === 20 && LIVE_BANDS.inkbridge.std === A.INK_V20_STD, "LIVE_BANDS lists inkRev 20 and its parts");
- ok(JSON.stringify(PRACTICE_STAMPS.inkbridge ?? null).includes("inkRev=20"), "practice deals inkRev 20");
+ ok(LIVE_BANDS.inkbridge?.rev === 21 && LIVE_BANDS.inkbridge.std === A.INK_V21_STD, "LIVE_BANDS lists inkRev 21 and its parts");
+ ok(JSON.stringify(PRACTICE_STAMPS.inkbridge ?? null).includes("inkRev=21"), "practice deals inkRev 21");
```

## `scripts/ink-anchor-entry.ts`

```diff
- const replayed = (seed: number, events: ArcadeInputEvent[]) => replayInkBridgeRun(seed, anchorRunString("normal", seed, events), INK_REV_ANCHORS).score;
+ const replayed = (seed: number, events: ArcadeInputEvent[]) => replayInkBridgeRun(seed, aimRunString("normal", seed, events), INK_REV_AIM).score;
```

```diff
- rev: INK_REV_ANCHORS,
- before: INK_REV_FLEX,
- parts: INK_V20_STD.parts,
- spec: INK_V20_STD,
+ rev: INK_REV_AIM,
+ before: INK_REV_ANCHORS,
+ parts: INK_V21_STD.parts,
+ spec: INK_V21_STD,
```

```diff
- const r = replayInkBridgeRun(seed, anchorRunString("normal", seed, anchorWitnessEvents("normal", deal)), INK_REV_ANCHORS);
+ const r = replayInkBridgeRun(seed, aimRunString("normal", seed, anchorWitnessEvents("normal", deal)), INK_REV_AIM);
```

```diff
- const game = inkAnchorGame();
+ const game = inkAnchorGame("normal", INK_REV_AIM);
```

## `scripts/ink-flex-check.ts`

```diff
- ok(LIVE_BANDS.inkbridge?.rev === 20, "LIVE_BANDS lists inkRev 20"); // Changed 26 Dec 2026 (routine consequence of inkRev 20)
- ok(JSON.stringify(PRACTICE_STAMPS.inkbridge ?? null).includes("20"), "practice deals inkRev 20"); // Changed 26 Dec 2026 (routine consequence of inkRev 20)
+ ok(LIVE_BANDS.inkbridge?.rev === 21, "LIVE_BANDS lists inkRev 21"); // Changed 26 Dec 2026 (routine consequence of inkRev 20)
+ ok(JSON.stringify(PRACTICE_STAMPS.inkbridge ?? null).includes("21"), "practice deals inkRev 21"); // Changed 26 Dec 2026 (routine consequence of inkRev 20)
```

## `scripts/ink-v11-check.ts`

```diff
- ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_SPREAD === INK_REV_EXPAND + 1 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ /* Changed 24 Dec 2026 (Joe's standing rule): LIVE_BANDS lists inkRev 19 (the flexible ink); before: INK_REV_D6, inkRev 16. */ /* Changed 26 Dec 2026 (routine consequence of inkRev 20): INK_REV_FLEX, inkRev 19 before. */ live.rev === INK_REV_ANCHORS && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 20, measured against inkRev 8");
+ ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_SPREAD === INK_REV_EXPAND + 1 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ /* Changed 24 Dec 2026 (Joe's standing rule): LIVE_BANDS lists inkRev 19 (the flexible ink); before: INK_REV_D6, inkRev 16. */ /* Changed 26 Dec 2026 (routine consequence of inkRev 20): INK_REV_FLEX, inkRev 19 before. */ live.rev === INK_REV_AIM && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 21, measured against inkRev 8");
```

## `scripts/ink-v13-check.ts`

```diff
- /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ ok(/* Changed 26 Dec 2026 (routine consequence of inkRev 20): inkRev 20, six coins of 20 */ live.rev === INK_REV_ANCHORS && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(bandCurve([0, 6], [0, INK_V20_STD.parts[0]!.max])), "LIVE_BANDS lists inkRev 20 on its core's straight line (20 a level), still against inkRev 8");
+ /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ ok(/* Changed 26 Dec 2026 (routine consequence of inkRev 20): inkRev 20, six coins of 20 */ live.rev === INK_REV_AIM && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(bandCurve([0, 6], [0, INK_V20_STD.parts[0]!.max])), "LIVE_BANDS lists inkRev 21 on its core's straight line (20 a level), still against inkRev 8");
```

## `scripts/ink-v14-check.ts`

```diff
- ok(generateInkBridge().inkRev === INK_REV_ANCHORS, "with inkRev 15's pin off, rooms deal inkRev 20"); // Changed 26 Dec 2026 (routine consequence of inkRev 20). Changed with Joe's approval, 27 Nov 2026 (D6)
- ok(/* Changed 26 Dec 2026 (routine consequence of inkRev 20): inkRev 20, six coins of 20 */ live.rev === INK_REV_ANCHORS && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(bandCurve([0, 6], [0, INK_V20_STD.parts[0]!.max])), "LIVE_BANDS lists inkRev 20 on its core's straight line (20 a level), still against inkRev 8"); // Changed with Joe's approval, 27 Nov 2026 (D6)
+ ok(generateInkBridge().inkRev === INK_REV_AIM, "with inkRev 15's pin off, rooms deal inkRev 21"); // Changed 26 Dec 2026 (routine consequence of inkRev 20). Changed with Joe's approval, 27 Nov 2026 (D6)
+ ok(/* Changed 26 Dec 2026 (routine consequence of inkRev 20): inkRev 20, six coins of 20 */ live.rev === INK_REV_AIM && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(bandCurve([0, 6], [0, INK_V20_STD.parts[0]!.max])), "LIVE_BANDS lists inkRev 21 on its core's straight line (20 a level), still against inkRev 8"); // Changed with Joe's approval, 27 Nov 2026 (D6)
```

## `scripts/ink-x200-check.ts`

```diff
- ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_EXPAND === 10 && INK_REV_SPREAD === 11 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul) */ /* Changed with Joe's approval, 27 Nov 2026 (D6) */ /* Changed 22 Dec 2026 (routine consequence of inkRev 19): 18 → 19 */ /* Changed 26 Dec 2026 (routine consequence of inkRev 20): 19 → 20 */ live.rev === 20 && INK_REV_D6 === 16 && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 10's world, ink-v11-check; inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 20, measured against inkRev 8");
+ ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_EXPAND === 10 && INK_REV_SPREAD === 11 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul) */ /* Changed with Joe's approval, 27 Nov 2026 (D6) */ /* Changed 22 Dec 2026 (routine consequence of inkRev 19): 18 → 19 */ /* Changed 26 Dec 2026 (routine consequence of inkRev 20): 19 → 20 */ live.rev === 21 && INK_REV_D6 === 16 && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 10's world, ink-v11-check; inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 21, measured against inkRev 8");
```

## `scripts/moon-gestures-check.ts`

```diff
- [[], 10],
+ [["actionPreFeel"], 10],
+ [[], 11],
```

## `scripts/moon-race-check.ts`

```diff
- const p = generateRicochet(level === "normal" ? undefined : level);
- ok(p.ricoRev === 10 && MOON_V10_DEAL[level].includes(p.seed), `rooms: ${level} deals ricoRev 10 from its proved deal`);
+ const p = withDealOptions({ pins: ["actionPreFeel"] }, () => generateRicochet(level === "normal" ? undefined : level));
+ ok(p.ricoRev === 10 && MOON_V10_DEAL[level].includes(p.seed), `rooms: ${level} with actionPreFeel pinned, deals ricoRev 10 from its proved deal`);
```

## `scripts/overcharge-o3-check.ts`

```diff
- after: { pin: "ricoPreVines", rev: 10, dropped: true }, // Changed 25 Dec 2026 (Joe's standing rule): rooms deal ricoRev 10 (the bigger Captain, 24 Dec 2026); before: rev: 9.
+ after: { pin: "ricoPreVines", rev: 11, dropped: true }, // Changed 25 Dec 2026 (Joe's standing rule): rooms deal ricoRev 10 (the bigger Captain, 24 Dec 2026); before: rev: 9.
```

```diff
- after: { pin: "bastionPreBig", rev: 8, dropped: true }, // Changed with Joe's approval, 19 Dec 2026 (the Action redesign build: orbitRev 19 and bastionRev 7 now deal after the Overcharge stamps)
+ after: { pin: "bastionPreBig", rev: 9, dropped: true }, // Changed with Joe's approval, 19 Dec 2026 (the Action redesign build: orbitRev 19 and bastionRev 7 now deal after the Overcharge stamps)
```

## `scripts/ricochet-mid-check.ts`

```diff
- ok(MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === MOON_REV_HERO, "2a: rooms deal ricoRev 10 (the race with the bigger Captain; ricoRev 6 was ricoRev 5's play with Overcharge)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+ ok(MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === MOON_REV_FLIP, "2a: rooms deal ricoRev 11 (the double jump that flips; ricoRev 6 was ricoRev 5's play with Overcharge)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

```diff
- ok(activeDealPins().length === 0 && generateRicochet().ricoRev === MOON_REV_HERO, "2f: the pins restored, ricoRev 10 again"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+ ok(activeDealPins().length === 0 && generateRicochet().ricoRev === MOON_REV_FLIP, "2f: the pins restored, ricoRev 11 again"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

```diff
- ok(LIVE_BANDS.ricochet!.rev === MOON_REV_HERO && LIVE_BANDS.ricochet!.std === MOON_HERO_STD_SPEC && json(MOON_OC_STD_SPEC.parts) === json(MOON_MID_STD_SPEC.parts) && LIVE_BANDS.ricochet!.curve === MOON_RACE_CURVE, "2i: the live bands carry ricoRev 10's spec and curve (ricoRev 6 keeps ricoRev 5's parts)");
- ok(ARCADE_STANDARD.ricochet!.spec === MOON_HERO_STD_SPEC, "2j: the standard's spec is ricoRev 10's");
- ok(/"ricochet": "[^"]*ricoRev=10/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "2k: the practice stamps carry ricoRev=10");
- ok(ACTION_DEMO_REVS.ricochet === MOON_REV_HERO, "2l: the intro demo's stamp is ricoRev 10 (an older demo stays stopped until one is recorded)");
+ ok(LIVE_BANDS.ricochet!.rev === MOON_REV_FLIP && LIVE_BANDS.ricochet!.std === MOON_FLIP_STD_SPEC && json(MOON_OC_STD_SPEC.parts) === json(MOON_MID_STD_SPEC.parts) && LIVE_BANDS.ricochet!.curve === MOON_RACE_CURVE, "2i: the live bands carry ricoRev 11's spec and curve (ricoRev 6 keeps ricoRev 5's parts)");
+ ok(ARCADE_STANDARD.ricochet!.spec === MOON_FLIP_STD_SPEC, "2j: the standard's spec is ricoRev 11's");
+ ok(/"ricochet": "[^"]*ricoRev=11/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "2k: the practice stamps carry ricoRev=11");
+ ok(ACTION_DEMO_REVS.ricochet === MOON_REV_FLIP, "2l: the intro demo's stamp is ricoRev 11 (an older demo stays stopped until one is recorded)");
```

## `scripts/ricochet-overhaul-check.ts`

```diff
- ok(MOON_BIG_REV === 4 && MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === 10, "ricoRev 4 b: rooms deal ricoRev 10 (the race, the bigger Captain)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+ ok(MOON_BIG_REV === 4 && MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === 11, "ricoRev 4 b: rooms deal ricoRev 11 (the race, the double jump that flips)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

```diff
- ok(LIVE_BANDS.ricochet!.rev === 10 && LIVE_BANDS.ricochet!.std === MOON_HERO_STD_SPEC && MOON_GESTURE_STD_SPEC.parts === MOON_OC_STD_SPEC.parts && JSON.stringify(MOON_OC_STD_SPEC.parts) === JSON.stringify(MOON_MID_STD_SPEC.parts), "ricoRev 4 b: the live bands carry ricoRev 10's spec (ricoRev 8's keeps ricoRev 5's parts)");
- ok(ARCADE_STANDARD.ricochet!.spec === MOON_HERO_STD_SPEC && MOON_GESTURE_STD_SPEC.parts === MOON_OC_STD_SPEC.parts, "ricoRev 4 b: the standard's spec is ricoRev 10's");
- ok(/ricochet": "[^"]*ricoRev=10/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "ricoRev 4 b: the practice stamps carry ricoRev=10");
+ ok(LIVE_BANDS.ricochet!.rev === 11 && LIVE_BANDS.ricochet!.std === MOON_FLIP_STD_SPEC && MOON_GESTURE_STD_SPEC.parts === MOON_OC_STD_SPEC.parts && JSON.stringify(MOON_OC_STD_SPEC.parts) === JSON.stringify(MOON_MID_STD_SPEC.parts), "ricoRev 4 b: the live bands carry ricoRev 11's spec (ricoRev 8's keeps ricoRev 5's parts)");
+ ok(ARCADE_STANDARD.ricochet!.spec === MOON_FLIP_STD_SPEC && MOON_GESTURE_STD_SPEC.parts === MOON_OC_STD_SPEC.parts, "ricoRev 4 b: the standard's spec is ricoRev 11's");
+ ok(/ricochet": "[^"]*ricoRev=11/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "ricoRev 4 b: the practice stamps carry ricoRev=11");
```

## `scripts/strategy-demos-check.ts`

```diff
- ok(/data\.type === "inkbridge" && demo\?\.puzzle\.type === "inkbridge" && demo\.puzzle\.inkRev !== INK_REV_ANCHORS/.test(rules), "Rainbow Bridge: only an inkRev 20 demo plays"); // Changed 26 Dec 2026 (routine consequence of inkRev 20). Changed 22 Dec 2026 (routine consequence of inkRev 19)
+ ok(/data\.type === "inkbridge" && demo\?\.puzzle\.type === "inkbridge" && demo\.puzzle\.inkRev !== INK_REV_AIM/.test(rules), "Rainbow Bridge: only an inkRev 21 demo plays"); // Changed 26 Dec 2026 (routine consequence of inkRev 20). Changed 22 Dec 2026 (routine consequence of inkRev 19)
```

## `scripts/swing-dark-check.ts`

```diff
- ok(LIVE_BANDS.swing.rev === SWING_REV_LADDER + 3 && LIVE_BANDS.swing.std?.rev === SWING_REV_LADDER + 3 && SWING_V16_BAND_CURVE.points[1] === 140, "the help's numbers come from the revision rooms deal (swingRev 22 on its own spec, after 16)");
+ ok(LIVE_BANDS.swing.rev === SWING_REV_LADDER + 4 && LIVE_BANDS.swing.std?.rev === SWING_REV_LADDER + 4 && SWING_V16_BAND_CURVE.points[1] === 140, "the help's numbers come from the revision rooms deal (swingRev 23 on its own spec, after 16)");
```

```diff
- ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_HERO\) return null/.test(demo), "Grappler's intro demo stays stopped until one is recorded on swingRev 22 (after 16)");
+ ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_FLOW\) return null/.test(demo), "Grappler's intro demo stays stopped until one is recorded on swingRev 23 (after 16)");
```

## `scripts/swing-ladder-check.ts`

```diff
- ok(LIVE_BANDS.swing.rev === SWING_REV_LADDER + 3 && SWING_REV_LADDER === 19, "2b: LIVE_BANDS deals swingRev 22 (the race with the bigger Captain), three after the ladder's 19");
+ ok(LIVE_BANDS.swing.rev === SWING_REV_LADDER + 4 && SWING_REV_LADDER === 19, "2b: LIVE_BANDS deals swingRev 23 (the swing that flows), four after the ladder's 19");
```

## `scripts/swing-overhaul-check.ts`

```diff
- ok(/<ArtStill\s+game=\{swingArtGameFor\(SWING_REV_HERO\)\}/.test(src), "the intro still is drawn by the game's own renderer on swingRev 22");
+ ok(/<ArtStill\s+game=\{swingArtGameFor\(SWING_REV_FLOW\)\}/.test(src), "the intro still is drawn by the game's own renderer on swingRev 23");
```

## `scripts/swing-race-check.ts`

```diff
- const p = generateSwing(level === "normal" ? undefined : level);
- ok(p.swingRev === 22 && SWING_V22_DEAL[level].includes(p.seed), `rooms: ${level} deals swingRev 22 from its proved deal`);
+ const p = withDealOptions({ pins: ["actionPreFeel"] }, () => generateSwing(level === "normal" ? undefined : level));
+ ok(p.swingRev === 22 && SWING_V22_DEAL[level].includes(p.seed), `rooms: ${level} with actionPreFeel pinned, deals swingRev 22 from its proved deal`);
```

## `scripts/swing-rework-check.ts`

```diff
- ok(LIVE_BANDS.swing.rev === SWING_REV_REWORK + 7 && LIVE_BANDS.swing.rev === SWING_REV_LADDER + 3 && LIVE_BANDS.swing.std?.rev === SWING_REV_LADDER + 3 && bandPoints(SWING_V15_BAND_CURVE, 1000) === 140, "the help's numbers come from the revision rooms deal (rev 22, on its own spec)");
+ ok(LIVE_BANDS.swing.rev === SWING_REV_REWORK + 8 && LIVE_BANDS.swing.rev === SWING_REV_LADDER + 4 && LIVE_BANDS.swing.std?.rev === SWING_REV_LADDER + 4 && bandPoints(SWING_V15_BAND_CURVE, 1000) === 140, "the help's numbers come from the revision rooms deal (rev 23, on its own spec)");
```

```diff
- ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_HERO\) return null/.test(demo), "Grappler's intro demo stays stopped (a swingRev 15 one too) until one is recorded on swingRev 22");
+ ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_FLOW\) return null/.test(demo), "Grappler's intro demo stays stopped (a swingRev 15 one too) until one is recorded on swingRev 23");
```

## `scripts/swing-slide-check.ts`

```diff
- ok(LIVE_BANDS.swing.rev === SWING_REV_LADDER + 3 && LIVE_BANDS.swing.std?.rev === SWING_REV_LADDER + 3, "the help's numbers come from the revision rooms deal (swingRev 22, its own spec)");
+ ok(LIVE_BANDS.swing.rev === SWING_REV_LADDER + 4 && LIVE_BANDS.swing.std?.rev === SWING_REV_LADDER + 4, "the help's numbers come from the revision rooms deal (swingRev 23, its own spec)");
```

```diff
- ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_HERO\) return null/.test(demo), "Grappler's intro demo stays stopped until one is recorded on swingRev 22");
+ ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_FLOW\) return null/.test(demo), "Grappler's intro demo stays stopped until one is recorded on swingRev 23");
```

## `scripts/swing-x200-check.ts`

```diff
- ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_HERO\) return null/.test(demo), "Grappler's intro demo plays only if it was recorded on swingRev 22, the stamp rooms deal (a swingRev 13 to 21 one stays stopped)");
+ ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_FLOW\) return null/.test(demo), "Grappler's intro demo plays only if it was recorded on swingRev 23, the stamp rooms deal (a swingRev 13 to 21 one stays stopped)");
```

## `scripts/x200/flip.ts`

```diff
- const puzzle = withSeededRandom(roomSeed(n), () => generateFlip());
+ const puzzle = withSeededRandom(roomSeed(n), () => withDealOptions({ pins: ["actionPreFeel"] }, () => generateFlip()));
```

## `scripts/x200/swing.ts`

```diff
- const puzzle = withSeededRandom(0x5917 + n * 7919, () => generateSwing());
+ const puzzle = withSeededRandom(0x5917 + n * 7919, () => withDealOptions({ pins: ["actionPreFeel"] }, () => generateSwing()));
```
