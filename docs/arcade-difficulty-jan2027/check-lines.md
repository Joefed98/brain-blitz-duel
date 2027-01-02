# Every check line this pass changed, old and new

Taken straight from the difference with `claude/batch-dec30`, file by file: `-` is the old line, `+` the new one. They only follow
the new stamps, except the ones listed in the pull request as waiting for Joe. Stored runs and films are not repeated here:
`replay-runs.json` only gains one run per new stamp, and the films recorded again are the new stamps' own (the ones before are
kept in `scripts/fixtures/archive/jan-2027/` and still proved).

Files that only gained lines: `.github/ci/shards.ts`, `scripts/action-feel-check.ts`, `scripts/arcade-b/mahjong.ts`, `scripts/cards/solutions.ts`, `scripts/cross-cargo-bands.ts`, `scripts/fivehands-draft-check.ts`, `scripts/freecell-costs-check.ts`, `scripts/goldrush3-check.ts`, `scripts/mahjong-two-check.ts`, `scripts/puckrush-v3-check.ts`, `scripts/rally17-check.ts`, `scripts/score-row-build.ts`, `scripts/slipstream-v3-proof.ts`, `scripts/summit-park-check.ts`.

New files: `scripts/arcade-difficulty-check.ts`, `scripts/arcade-difficulty-table.ts`, `scripts/arcade-difficulty.ts`, `scripts/arcade-difficulty/bands.ts`, `scripts/arcade-difficulty/gameplay.ts`, `scripts/arcade-difficulty/legacy.ts`, `scripts/arcade-difficulty/lib.ts`, `scripts/arcade-difficulty/noSkill.ts`, `scripts/arcade-difficulty/players.ts`, `scripts/arcade-difficulty/players/bastion.ts`, `scripts/arcade-difficulty/players/beat.ts`, `scripts/arcade-difficulty/players/breaker.ts`, `scripts/arcade-difficulty/players/bullseye.ts`, `scripts/arcade-difficulty/players/cross.ts`, `scripts/arcade-difficulty/players/curling.ts`, `scripts/arcade-difficulty/players/downhill.ts`, `scripts/arcade-difficulty/players/fivehands.ts`, `scripts/arcade-difficulty/players/goldrush.ts`, `scripts/arcade-difficulty/players/hitme.ts`, `scripts/arcade-difficulty/players/hover.ts`, `scripts/arcade-difficulty/players/mahjong.ts`, `scripts/arcade-difficulty/players/minigolf.ts`, `scripts/arcade-difficulty/players/nightshift.ts`, `scripts/arcade-difficulty/players/onebolt.ts`, `scripts/arcade-difficulty/players/orbit.ts`, `scripts/arcade-difficulty/players/pastlives.ts`, `scripts/arcade-difficulty/players/pinball.ts`, `scripts/arcade-difficulty/players/puckrush.ts`, `scripts/arcade-difficulty/players/racing.ts`, `scripts/arcade-difficulty/players/rally.ts`, `scripts/arcade-difficulty/players/ricochet.ts`, `scripts/arcade-difficulty/players/slipstream.ts`, `scripts/arcade-difficulty/players/storm.ts`, `scripts/arcade-difficulty/players/swerve.ts`, `scripts/arcade-difficulty/players/tripeaks.ts`, `scripts/arcade-difficulty/players/vertigo.ts`, `scripts/arcade-difficulty/players/wavefront.ts`, `scripts/arcade-difficulty/proof.ts`, `scripts/arcade-difficulty/proofs/bastion.ts`, `scripts/arcade-difficulty/proofs/beat.ts`, `scripts/arcade-difficulty/proofs/blockfall.ts`, `scripts/arcade-difficulty/proofs/breaker.ts`, `scripts/arcade-difficulty/proofs/bullseye.ts`, `scripts/arcade-difficulty/proofs/burst.ts`, `scripts/arcade-difficulty/proofs/curling.ts`, `scripts/arcade-difficulty/proofs/downhill.ts`, `scripts/arcade-difficulty/proofs/fivehands.ts`, `scripts/arcade-difficulty/proofs/freecell.ts`, `scripts/arcade-difficulty/proofs/goldrush.ts`, `scripts/arcade-difficulty/proofs/hitme.ts`, `scripts/arcade-difficulty/proofs/hover.ts`, `scripts/arcade-difficulty/proofs/mahjong.ts`, `scripts/arcade-difficulty/proofs/matchup.ts`, `scripts/arcade-difficulty/proofs/minigolf.ts`, `scripts/arcade-difficulty/proofs/nightshift.ts`, `scripts/arcade-difficulty/proofs/onebolt.ts`, `scripts/arcade-difficulty/proofs/orbit.ts`, `scripts/arcade-difficulty/proofs/pastlives.ts`, `scripts/arcade-difficulty/proofs/pinball.ts`, `scripts/arcade-difficulty/proofs/pool.ts`, `scripts/arcade-difficulty/proofs/puckrush.ts`, `scripts/arcade-difficulty/proofs/racing.ts`, `scripts/arcade-difficulty/proofs/rally.ts`, `scripts/arcade-difficulty/proofs/ricochet.ts`, `scripts/arcade-difficulty/proofs/slipstream.ts`, `scripts/arcade-difficulty/proofs/storm.ts`, `scripts/arcade-difficulty/proofs/swerve.ts`, `scripts/arcade-difficulty/proofs/tilt.ts`, `scripts/arcade-difficulty/proofs/tripeaks.ts`, `scripts/arcade-difficulty/proofs/vertigo.ts`, `scripts/arcade-difficulty/proofs/wavefront.ts`, `scripts/arcade-difficulty/replay-entry.ts`, `scripts/arcade-difficulty/second/bastion.ts`, `scripts/arcade-difficulty/second/blockfall.ts`, `scripts/arcade-difficulty/second/breaker.ts`, `scripts/arcade-difficulty/second/freecell.ts`, `scripts/arcade-difficulty/second/orbit.ts`, `scripts/arcade-difficulty/second/pinball.ts`, `scripts/arcade-difficulty/second/puckrush.ts`, `scripts/arcade-difficulty/second/puckrushBot.ts`, `scripts/arcade-difficulty/second/racing.ts`, `scripts/arcade-difficulty/second/rally.ts`, `scripts/arcade-difficulty/second/ricochet.ts`, `scripts/arcade-difficulty/second/slipstream.ts`, `scripts/arcade-difficulty/second/tilt.ts`, `scripts/arcade-difficulty/second/tripeaks.ts`, `scripts/arcade-difficulty/second/wavefront.ts`, `scripts/arcade-difficulty/summitFeel.ts`, `scripts/arcade-difficulty/summitPlanner.ts`, `scripts/arcade-difficulty/summitTap.ts`, `scripts/bastion-armour-check.ts`, `scripts/bastion-armour-deal.ts`, `scripts/beat17-check.ts`, `scripts/breaker18-check.ts`, `scripts/breaker18-deal.ts`, `scripts/breaker18-oracle.ts`, `scripts/burst19-check.ts`, `scripts/burst19-deal.ts`, `scripts/downhill-steps-legacy-check.ts`, `scripts/downhill-steps-legacy-record.ts`, `scripts/fixtures/arcade-difficulty-legacy.json.gz`, `scripts/fixtures/archive/jan-2027/action-demos-before-difficulty.json`, `scripts/fixtures/archive/jan-2027/sports-demos-before-difficulty.json`, `scripts/fixtures/archive/jan-2027/strategy-demos-before-difficulty.json`, `scripts/fixtures/bastion10-deal-witness.json.gz`, `scripts/fixtures/burst19-wins.json.gz`, `scripts/fixtures/downhill-steps-legacy.json.gz`, `scripts/fixtures/downhill-v6-best.json.gz`, `scripts/fixtures/freecell-solutions-v9.json`, `scripts/fixtures/gemstone17-witness.json.gz`, `scripts/fixtures/hitme-rev3-witness.json.gz`, `scripts/fixtures/hover-levels-proof.json.gz`, `scripts/fixtures/moon12-deal-witness.json.gz`, `scripts/fixtures/onebolt3-deal-witness.json.gz`, `scripts/fixtures/orbit-paced-witness.json.gz`, `scripts/fixtures/pinball14-wins.json.gz`, `scripts/fixtures/race-levels-legacy-downhill.json.gz`, `scripts/fixtures/race-levels-legacy-hover.json.gz`, `scripts/fixtures/race-levels-legacy-swerve.json.gz`, `scripts/fixtures/race-levels-legacy-vertigo.json.gz`, `scripts/fixtures/rally18-wins.json.gz`, `scripts/fixtures/summit-plan-lines.json`, `scripts/fixtures/swerve-levels-best.json.gz`, `scripts/fixtures/vertigo-levels-proof.json.gz`, `scripts/fixtures/wavefront20-wins.json.gz`, `scripts/freecell-reach-bank.ts`, `scripts/gemstone17-check.ts`, `scripts/gemstone17-deal.ts`, `scripts/goldrush4-deal.ts`, `scripts/hitme-rev3-deal.ts`, `scripts/hover-levels-check.ts`, `scripts/hover-levels-deal.ts`, `scripts/moon-tall-check.ts`, `scripts/moon-tall-deal.ts`, `scripts/onebolt3-deal.ts`, `scripts/orbit-paced-check.ts`, `scripts/orbit-paced-deal.ts`, `scripts/pinball14-deal.ts`, `scripts/race-levels-legacy-check.ts`, `scripts/race-levels-legacy-record.ts`, `scripts/racing-v7-check.ts`, `scripts/rally18-deal.ts`, `scripts/ranked-review/BRIEF.md`, `scripts/ranked-review/arcade-kit.ts`, `scripts/ranked-review/arcade-look.ts`, `scripts/ranked-review/build.ts`, `scripts/ranked-review/hands.ts`, `scripts/ranked-review/hands/blockfall.ts`, `scripts/ranked-review/hands/breaker.ts`, `scripts/ranked-review/hands/bubble.ts`, `scripts/ranked-review/hands/circuit.ts`, `scripts/ranked-review/hands/curling.ts`, `scripts/ranked-review/hands/divide.ts`, `scripts/ranked-review/hands/downhill.ts`, `scripts/ranked-review/hands/freecell.ts`, `scripts/ranked-review/hands/hover.ts`, `scripts/ranked-review/hands/matchup.ts`, `scripts/ranked-review/hands/orbit.ts`, `scripts/ranked-review/hands/pinball.ts`, `scripts/ranked-review/hands/pool.ts`, `scripts/ranked-review/hands/puckrush.ts`, `scripts/ranked-review/hands/racing.ts`, `scripts/ranked-review/hands/rally.ts`, `scripts/ranked-review/hands/ricochet.ts`, `scripts/ranked-review/hands/slipstream.ts`, `scripts/ranked-review/hands/snake.ts`, `scripts/ranked-review/hands/storm.ts`, `scripts/ranked-review/hands/swerve.ts`, `scripts/ranked-review/hands/swing.ts`, `scripts/ranked-review/hands/tripeaks.ts`, `scripts/ranked-review/hands/vertigo.ts`, `scripts/ranked-review/hands/wavefront.ts`, `scripts/ranked-review/kit-players.ts`, `scripts/ranked-review/lib.ts`, `scripts/ranked-review/look.ts`, `scripts/ranked-review/page.ts`, `scripts/ranked-review/players/blockfall.ts`, `scripts/ranked-review/players/breaker.ts`, `scripts/ranked-review/players/bubble.ts`, `scripts/ranked-review/players/circuit.ts`, `scripts/ranked-review/players/commonground.ts`, `scripts/ranked-review/players/curling.ts`, `scripts/ranked-review/players/divide.ts`, `scripts/ranked-review/players/downhill.ts`, `scripts/ranked-review/players/freecell.ts`, `scripts/ranked-review/players/hover.ts`, `scripts/ranked-review/players/matchup.ts`, `scripts/ranked-review/players/minesweeper.ts`, `scripts/ranked-review/players/onematch.ts`, `scripts/ranked-review/players/orbit.ts`, `scripts/ranked-review/players/pinball.ts`, `scripts/ranked-review/players/pipes.ts`, `scripts/ranked-review/players/pool.ts`, `scripts/ranked-review/players/puckrush.ts`, `scripts/ranked-review/players/queens.ts`, `scripts/ranked-review/players/racing.ts`, `scripts/ranked-review/players/rally.ts`, `scripts/ranked-review/players/ricochet.ts`, `scripts/ranked-review/players/safe.ts`, `scripts/ranked-review/players/slipstream.ts`, `scripts/ranked-review/players/snake.ts`, `scripts/ranked-review/players/storm.ts`, `scripts/ranked-review/players/swerve.ts`, `scripts/ranked-review/players/swing.ts`, `scripts/ranked-review/players/trio.ts`, `scripts/ranked-review/players/tripeaks.ts`, `scripts/ranked-review/players/vertigo.ts`, `scripts/ranked-review/players/wavefront.ts`, `scripts/ranked-review/rules.ts`, `scripts/ranked-review/serve.sh`, `scripts/ranked-review/sheet.py`, `scripts/ranked-review/skill.ts`, `scripts/ranked-review/slot.sh`, `scripts/ranked-review/slow-hands.ts`, `scripts/ranked-review/slow-look.ts`, `scripts/ranked-review/slow.ts`, `scripts/ranked-review/sports-kit.ts`, `scripts/slipstream4-oracle.ts`, `scripts/summit-plan-deals.ts`, `scripts/swerve-levels-check.ts`, `scripts/tilt-timed-check.ts`, `scripts/vertigo-levels-check.ts`, `scripts/vertigo-levels-deal.ts`, `scripts/wavefront20-check.ts`, `scripts/wavefront20-deal.ts`.

## scripts/apex-overhaul-check.ts

```diff
-  ok(R.RACING_REV_DEALT === R.RACING_REV_6 && R.RACING_REV_5 === 5 && R.RACING_REV_4 === 4, "racingRev 6 is dealt (racingRev 4's circuits; 22 Dec 2026, the agreed gameplay decisions)"); // Changed with Joe's approval, 27 Nov 2026 (D6)
+  ok(R.RACING_REV_DEALT === R.RACING_REV_7 && R.RACING_REV_6 === 6 && R.RACING_REV_5 === 5 && R.RACING_REV_4 === 4, "racingRev 7 is dealt (racingRev 4's circuits; 2 Jan 2027, the difficulty pass)"); // Changed with Joe's approval, 27 Nov 2026 (D6)
```
```diff
-    if (p.racingRev !== R.RACING_REV_6 || !RACING_DEAL_V4.includes(p.seed)) dealt = false; // Changed with Joe's approval, 27 Nov 2026 (D6)
+    if (p.racingRev !== R.RACING_REV_DEALT || !RACING_DEAL_V4.includes(p.seed)) dealt = false; // Changed with Joe's approval, 27 Nov 2026 (D6)
```
```diff
-  ok(dealt, "rooms and practice deal racingRev 6 from the rev-4 deal");
+  ok(dealt, "rooms and practice deal racingRev 7 from the rev-4 deal");
```

## scripts/arcade-b/curling.ts

```diff
-    ok(puzzleRunMs(p) === 70_000 && puzzleTimeLimitMs(p) === 73_000 && shownTimeLimitMs("curling") === 73_000, "the shown clock is 70 s");
+    ok(puzzleRunMs(p) === 70_000 && puzzleTimeLimitMs(p) === 73_000 && shownTimeLimitMs("curling") === 103_000, "its clock is 70 s (curlRev 10, dealt since 2 Jan 2027, shows 100 s)");
```

## scripts/arcade-batch3-check.ts

```diff
-  ok(/mothership 20, speed 10/.test(INTRO_SCORE.wavefront), "intro: destroying the mothership, and fast, scores more");
+  ok(/mothership 40, speed 10/.test(INTRO_SCORE.wavefront), "intro: destroying the mothership, and fast, scores more"); // 2 Jan 2027: wavRev 20 pays the mothership 40; before: /mothership 20, speed 10/.
```
```diff
-  ok(/five waves/.test(INTRO_SCORE.burst) && /clear speed adds 30/.test(INTRO_SCORE.burst) && /accuracy 20/.test(INTRO_SCORE.burst) && /A touch costs a life, never points/.test(PUZZLE_INSTRUCTIONS.burst.how.map((h) => h.action).join(" ")), "intro: the five waves, clear speed and accuracy, and the help says a touch costs no points");
+  ok(/five waves/.test(INTRO_SCORE.burst) && /clear speed adds 30/.test(INTRO_SCORE.burst) && /accuracy 10/.test(INTRO_SCORE.burst) && /lives kept 30/.test(INTRO_SCORE.burst) && /A touch costs a life, never points/.test(PUZZLE_INSTRUCTIONS.burst.how.map((h) => h.action).join(" ")), "intro: the five waves, clear speed and accuracy, and the help says a touch costs no points");
```

## scripts/arcade-phone-notes-check.ts

```diff
-ok(LIVE_BANDS.tilt.rev === TILT_REV_THREE + 2 && LIVE_BANDS.tilt.std?.rev === TILT_REV_THREE + 2, "LIVE_BANDS: Tilt tiltRev 15 on its own spec (the plates)");
+ok(LIVE_BANDS.tilt.rev === TILT_REV_THREE + 3 && LIVE_BANDS.tilt.std?.rev === TILT_REV_THREE + 3, "LIVE_BANDS: Tilt tiltRev 16 on its own spec (the plates, with maze times that pay by the second)");
```
```diff
-  ok(/flipRev !== FLIP_REV_RACE\) return null/.test(demos) && /tiltRev !== TILT_REV_PLATES\) return null/.test(demos), "intro demos play only when recorded on the dealt stamps (Roofbound flipRev 19, Tilt tiltRev 15)"); // Changed with Joe's approval, 23 Nov 2026
+  ok(/flipRev !== FLIP_REV_RACE\) return null/.test(demos) && /tiltRev !== TILT_REV_TIMED\) return null/.test(demos), "intro demos play only when recorded on the dealt stamps (Roofbound flipRev 19, Tilt tiltRev 15)"); // Changed with Joe's approval, 23 Nov 2026
```

## scripts/arcade-review-fixes-check.ts

```diff
-    const want = game === "blockfall" || game === "skyline" /* Changed under Joe's rule of 24 Dec 2026 (blockfallRev 6 and skylineRev 15 have their own rules; were [2, rev] and [rev - 1, rev]) */ || game === "cross" || game === "wavefront" || game === "burst" || game === "rally" || game === "beat" ? [rev] : /* The gameplay build, 22 Dec 2026: crossRev 18, wavRev 19 and burstRev 18 have their own rules (were [13, rev] for cross, [rev - 1, rev] for the other two) */ /* beatRev 16 too (was [rev - 2, rev - 1, rev] for beat) */ [(rev ?? 0) - 1, rev]; // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15): Rally's rallyRev 16 (a bigger ball, every return placed) accepts only its own demos
+    const want = game === "blockfall" || game === "skyline" /* Changed under Joe's rule of 24 Dec 2026 (blockfallRev 6 and skylineRev 15 have their own rules; were [2, rev] and [rev - 1, rev]) */ || game === "cross" || game === "wavefront" || game === "burst" || game === "beat" ? [rev] : /* rallyRev 18 (2 Jan 2027) is rallyRev 17's play on its own levels and points, so Rally accepts both (was [rev] for rally) */ /* The gameplay build, 22 Dec 2026: crossRev 18, wavRev 19 and burstRev 18 have their own rules (were [13, rev] for cross, [rev - 1, rev] for the other two) */ /* beatRev 16 too (was [rev - 2, rev - 1, rev] for beat) */ [(rev ?? 0) - 1, rev]; // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15): Rally's rallyRev 16 (a bigger ball, every return placed) accepts only its own demos
```
```diff
-    check(!demoRevAccepted(game, game === "blockfall" ? 3 : game === "cross" ? 14 : game === "rally" ? (rev ?? 0) - 1 : game === "beat" ? (rev ?? 0) - 3 : (rev ?? 0) - 2) && !demoRevAccepted(game, game === "blockfall" ? 1 : game === "cross" ? 12 : undefined) && !demoRevAccepted(game, undefined) && !demoRevAccepted(game, (rev ?? 0) + 1), `${game}: an older (or unstamped) demo stays stopped`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+    check(!demoRevAccepted(game, game === "blockfall" ? 3 : game === "cross" ? 14 : game === "rally" ? (rev ?? 0) - 2 /* was - 1 */ : game === "beat" ? (rev ?? 0) - 3 : (rev ?? 0) - 2) && !demoRevAccepted(game, game === "blockfall" ? 1 : game === "cross" ? 12 : undefined) && !demoRevAccepted(game, undefined) && !demoRevAccepted(game, (rev ?? 0) + 1), `${game}: an older (or unstamped) demo stays stopped`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```

## scripts/arcade-self-replay-check.ts

```diff
-/** The same for orbitRev 21's course. */
-function orbitCraftPuzzleFor(level: "easy" | "normal" | "hard" | "expert", seed: number) {
+/** The same for orbitRev 21's course (and orbitRev 22's, which are the same). */
+function orbitCraftPuzzleFor(level: "easy" | "normal" | "hard" | "expert", seed: number, orbitRev: 21 | 22 = 21) {
```
```diff
-  return { orbitRev: 21 as const, planets: row.p, holes: row.h, extras: row.x, seed, ...(level === "normal" ? {} : { level }) };
+  return { orbitRev, planets: row.p, holes: row.h, extras: row.x, seed, ...(level === "normal" ? {} : { level }) };
```

## scripts/arcade-skill-bands/bots/burst.ts

```diff
-const WALK = 4;
+let WALK = 4;
+/** burstRev 18 on: the cannon as the game collides it (burstRev 19: the signed steps), and the beam's own half width. */
+let body: FusionBody | null = null;
```
```diff
-function path(b: BurstBall, ceil: number, n: number, big?: number, small?: number): { x: number; y: number; c?: number }[] { // Changed with Joe's approval, 23 Nov 2026 (D5's burstRev 14: the middle atoms' radius)
+function path(b: BurstBall, ceil: number, n: number, big?: number, small?: number, fused?: BurstState): { x: number; y: number; c?: number }[] { // Changed with Joe's approval, 23 Nov 2026 (D5's burstRev 14: the middle atoms' radius)
```
```diff
-  const r = burstRadius({ big, small }, b.size) * FP; // Changed with Joe's approval, 23 Nov 2026 (D5's burstRev 14: the middle atoms' radius)
+  const r = (fused ? fusionRadius(fused, b) : burstRadius({ big, small }, b.size)) * FP; // Changed with Joe's approval, 23 Nov 2026 (D5's burstRev 14: the middle atoms' radius)
```
```diff
-      vy = -BOUNCE_V[b.size]!;
+      vy = fused ? -fusionBounceV(b.bounce ?? 0, b.size) : -BOUNCE_V[b.size]!; // light and heavy atoms bounce as their arrow says
```
```diff
-  HALF_W = (game.init(seed) as BurstState).retro ? 17 : 12;
+  const first = game.init(seed) as BurstState;
+  body = first.fu ? fusionBody(first) : null;
+  WALK = body?.walk ?? 4;
+  HALF_W = body?.half ?? (first.retro ? 17 : 12);
```
```diff
-      const raw: { x: number; y: number; c?: number }[] = frozen ? Array.from({ length: horizon + lag }, () => ({ x: b.x / FP, y: b.y / FP })) : path(b, ceil, horizon + lag, s.big, s.small); // Changed with Joe's approval, 23 Nov 2026 (D5's burstRev 14: the middle atoms' radius)
+      const raw: { x: number; y: number; c?: number }[] = frozen ? Array.from({ length: horizon + lag }, () => ({ x: b.x / FP, y: b.y / FP })) : path(b, ceil, horizon + lag, s.big, s.small, s.fu ? s : undefined); // Changed with Joe's approval, 23 Nov 2026 (D5's burstRev 14: the middle atoms' radius)
```
```diff
-      reads.push({ tr, pts, r: burstRadius(s, b.size) });
+      reads.push({ tr, pts, r: s.fu ? fusionRadius(s, b) : burstRadius(s, b.size) });
```

## scripts/arcade-skill-bands/bots/tripeaks.ts

```diff
-  if (init.rev === TP_REV_PARK) {
-    const line = level === "perfect" ? summitParkLine("normal", init.deal) : null;
+  if (isSummitPark(init.rev)) {
+    const line = level === "perfect" ? summitParkLine("normal", init.deal, init.rev) : null;
```

## scripts/arcade-skill-bands/games.ts

```diff
-  { ...simple("freecell", FC_REV_COSTS, FC_REV_COSTS, (rev) => freecellGameAt(rev, null), fcCheckpoint, encodeFreecellRun, replayFreecellRun), seedFor: (n) => roomSeed(n) % FC_DEALS_V4.length, gameForPuzzle: (p) => freecellGameAt(p.freecellRev, levelOfPuzzle(p)) },
-  { ...simple("tripeaks", TP_REV_PARK, TP_REV_PARK, tripeaksGameFor, tpCheckpoint, encodeTripeaksRun, replayTripeaksRun), seedFor: (n) => roomSeed(n) % SUMMIT_PARK_DEALS.normal.length, gameForPuzzle: (p) => tripeaksGameAt(p.tripeaksRev, levelOfPuzzle(p)) },
+  { ...simple("freecell", FC_REV_DEALT, FC_REV_COSTS, (rev) => freecellGameAt(rev, null), fcCheckpoint, encodeFreecellRun, replayFreecellRun), seedFor: (n) => roomSeed(n) % fcV8Bank("normal", FC_REV_DEALT).length, gameForPuzzle: (p) => freecellGameAt(p.freecellRev, levelOfPuzzle(p)) },
+  { ...simple("tripeaks", TP_REV_DEALT, TP_REV_DEALT, tripeaksGameFor, tpCheckpoint, encodeTripeaksRun, replayTripeaksRun), seedFor: (n) => roomSeed(n) % SUMMIT_PARK_DEALS.normal.length, gameForPuzzle: (p) => tripeaksGameAt(p.tripeaksRev, levelOfPuzzle(p)) },
```

## scripts/arcade-standard-check.ts

```diff
-  { type: "breaker", field: "brkRev", rev: 17, batch: "A" }, // The last launch, 26 Dec 2026 (was rev: 16); Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
+  { type: "breaker", field: "brkRev", rev: 18, batch: "A" }, // The difficulty pass, 2 Jan 2027 (was rev: 17); The last launch, 26 Dec 2026 (was rev: 16); Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
```
```diff
-  { type: "tilt", field: "tiltRev", rev: 15, batch: "A" },
+  { type: "tilt", field: "tiltRev", rev: 16, batch: "A" },
```
```diff
-  { type: "burst", field: "burstRev", rev: 18, batch: "A" }, // The gameplay build, 22 Dec 2026 (splits and fusions; was rev: 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  { type: "burst", field: "burstRev", rev: 19, batch: "A" }, // 18 before the difficulty pass (2 Jan 2027). The gameplay build, 22 Dec 2026 (splits and fusions; was rev: 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```
```diff
-  { type: "matchup", field: "matchupRev", rev: 16, batch: "A" }, // Changed 22 Dec 2026 (routine consequence of matchupRev 16) // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
+  { type: "matchup", field: "matchupRev", rev: 17, batch: "A" }, // The difficulty pass, 2 Jan 2027 (was rev: 16); Changed 22 Dec 2026 (routine consequence of matchupRev 16) // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
```
```diff
-  { type: "hover", field: "hoverRev", rev: 17, batch: "A" }, // Changed 31 Dec 2026 (routine consequence of hoverRev 17, the agreed race) // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  { type: "hover", field: "hoverRev", rev: 18, batch: "A" }, // Changed 2 Jan 2027 (routine consequence of hoverRev 18, the levels made real); was 17 // Changed 31 Dec 2026 (routine consequence of hoverRev 17, the agreed race) // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```
```diff
-  { type: "bullseye", field: "bullRev", rev: 12, batch: "B" }, // The agreed gameplay (bullRev 11, 22 Dec 2026; was the comeback, bullRev 10)
+  { type: "bullseye", field: "bullRev", rev: 13, batch: "B" }, // 12 before the difficulty pass (2 Jan 2027). The agreed gameplay (bullRev 11, 22 Dec 2026; was the comeback, bullRev 10)
```
```diff
-  { type: "pinball", field: "pinRev", rev: 13, batch: "B" }, // pinRev 13 since 23 Dec 2026 (the plunger; was rev: 12); Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  { type: "pinball", field: "pinRev", rev: 14, batch: "B" }, // pinRev 14 since 2 Jan 2027 (the build; was rev: 13); pinRev 13 since 23 Dec 2026 (the plunger; was rev: 12); Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```
```diff
-  { type: "rally", field: "rallyRev", rev: 17, batch: "B" }, // The gameplay build, 22 Dec 2026 (setups and finishes; was rev: 16); Changed with Joe's approval, 18 Dec 2026 (the Rally redesign's rallyRev 16) (was rev: 15); Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  { type: "rally", field: "rallyRev", rev: 18, batch: "B" }, // 17 before the difficulty pass (2 Jan 2027). The gameplay build, 22 Dec 2026 (setups and finishes; was rev: 16); Changed with Joe's approval, 18 Dec 2026 (the Rally redesign's rallyRev 16) (was rev: 15); Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```
```diff
-  { type: "beat", field: "beatRev", rev: 16, batch: "B" }, // The gameplay build, 22 Dec 2026 (was rev: 15); // Changed with Joe's approval, 18 Dec 2026 (the Tempo redesign's beatRev 15) (was rev: 14); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  { type: "beat", field: "beatRev", rev: 17, batch: "B" }, // 16 before the difficulty pass (2 Jan 2027). The gameplay build, 22 Dec 2026 (was rev: 15); // Changed with Joe's approval, 18 Dec 2026 (the Tempo redesign's beatRev 15) (was rev: 14); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```
```diff
-  { type: "wavefront", field: "wavRev", rev: 19, batch: "C" }, // The gameplay build, 22 Dec 2026 (linked leaders; was rev: 18); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  { type: "wavefront", field: "wavRev", rev: 20, batch: "C" }, // 19 before the difficulty pass (2 Jan 2027). The gameplay build, 22 Dec 2026 (linked leaders; was rev: 18); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```
```diff
-  { type: "orbit", field: "orbitRev", rev: 21, batch: "C" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19)
+  { type: "orbit", field: "orbitRev", rev: 22, batch: "C" }, // 21 before the difficulty pass (2 Jan 2027). // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19)
```
```diff
-  { type: "mahjong", field: "mahjongRev", rev: 7, batch: "Cards & Board" }, // Changed 26 Dec 2026 (routine consequence of mahjongRev 7): 6 → 7. Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): mahjongRev 4
+  { type: "mahjong", field: "mahjongRev", rev: 8, batch: "Cards & Board" }, // Changed 26 Dec 2026 (routine consequence of mahjongRev 7): 6 → 7. Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): mahjongRev 4
```
```diff
-  { type: "racing", field: "racingRev", rev: 6, batch: "Sports" },
+  { type: "racing", field: "racingRev", rev: 7, batch: "Sports" }, // 6 before the difficulty pass (2 Jan 2027)
```
```diff
-  { type: "freecell", field: "freecellRev", rev: 8, batch: "Cards" },
-  { type: "tripeaks", field: "tripeaksRev", rev: 8, batch: "Cards" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): tripeaksRev 5
+  { type: "freecell", field: "freecellRev", rev: 9, batch: "Cards" },
+  // tripeaksRev 9 (2 Jan 2027, the difficulty pass): rev 8's play and deals, cards 112, longest run 40, the stock target 48.
+  { type: "tripeaks", field: "tripeaksRev", rev: 9, batch: "Cards" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): tripeaksRev 5
```
```diff
-  { type: "fivehands", field: "fiveHandsRev", rev: 5, batch: "Cards" },
+  { type: "fivehands", field: "fiveHandsRev", rev: 6, batch: "Cards" },
```
```diff
-  { type: "bastion", field: "bastionRev", rev: 9, batch: "Action" }, // Changed with Joe's approval, 26 Nov 2026 (D5's bastionRev 5); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): bastionRev 6 // Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
+  { type: "bastion", field: "bastionRev", rev: 10, batch: "Action" }, // Changed with Joe's approval, 26 Nov 2026 (D5's bastionRev 5); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): bastionRev 6 // Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
```
```diff
-  { type: "nightshift", field: "shiftRev", rev: 2, batch: "Action" },
+  { type: "nightshift", field: "shiftRev", rev: 3, batch: "Action" },
```
```diff
-  { type: "minigolf", field: "golfRev", rev: 7, batch: "Sports" },
+  { type: "minigolf", field: "golfRev", rev: 8, batch: "Sports" },
```
```diff
-  { type: "pool", field: "poolRev", rev: 9, batch: "Sports" }, // poolRev 9 since 23 Dec 2026 (the one cue action); poolRev 8 since 22 Dec 2026 (the agreed gameplay decisions); poolRev 7 since 19 Dec 2026 (poolRev 6, the signed Sports redesign, with the gallery's bigger ball)
+  { type: "pool", field: "poolRev", rev: 10, batch: "Sports" }, // poolRev 10 since 2 Jan 2027 (balls 22 each, lighter fouls); poolRev 9 since 23 Dec 2026 (the one cue action); poolRev 8 since 22 Dec 2026 (the agreed gameplay decisions); poolRev 7 since 19 Dec 2026 (poolRev 6, the signed Sports redesign, with the gallery's bigger ball)
```
```diff
-  { type: "curling", field: "curlRev", rev: 9, batch: "Sports" },
+  { type: "curling", field: "curlRev", rev: 10, batch: "Sports" }, // 9 before the difficulty pass (2 Jan 2027)
```
```diff
-  { type: "blockfall", field: "blockfallRev", rev: 6, batch: "Retro" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  { type: "blockfall", field: "blockfallRev", rev: 7, batch: "Retro" }, // 6 before the difficulty pass (2 Jan 2027). Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```
```diff
-  { type: "downhill", field: "downhillRev", rev: 5, batch: "Sports" },
+  { type: "downhill", field: "downhillRev", rev: 6, batch: "Sports" }, // 5 before its levels were made real (2 Jan 2027)
```
```diff
-  { type: "slipstream", field: "slipstreamRev", rev: 3, batch: "Sports" },
+  { type: "slipstream", field: "slipstreamRev", rev: 4, batch: "Sports" }, // 3 before the difficulty pass (2 Jan 2027)
```
```diff
-  { type: "puckrush", field: "puckRev", rev: 3, batch: "Sports" },
+  { type: "puckrush", field: "puckRev", rev: 4, batch: "Sports" },
```
```diff
-  { type: "vertigo", field: "vertigoRev", rev: 4, batch: "Action" },
+  { type: "vertigo", field: "vertigoRev", rev: 5, batch: "Action" }, // Changed 2 Jan 2027 (routine consequence of vertigoRev 5, the levels made real); was 4
```
```diff
-  { type: "goldrush", field: "goldrushRev", rev: 3, batch: "Retro" },
+  // goldrushRev 4 (2 Jan 2027, the signed size and the difficulty pass): the same one part on its own gem values.
+  { type: "goldrush", field: "goldrushRev", rev: 4, batch: "Retro" },
```
```diff
-  { type: "pastlives", field: "pastRev", rev: 2, batch: "Action" },
+  { type: "pastlives", field: "pastRev", rev: 3, batch: "Action" },
```
```diff
-  { type: "ricochet", field: "ricoRev", rev: 11, batch: "Action" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  { type: "ricochet", field: "ricoRev", rev: 12, batch: "Action" }, // 11 before the difficulty pass (2 Jan 2027). // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```
```diff
-  { type: "storm", field: "stormRev", rev: 3, batch: "Joulz" },
+  { type: "storm", field: "stormRev", rev: 4, batch: "Joulz" },
```
```diff
-  { type: "swerve", field: "swerveRev", rev: 7, batch: "Action" },
+  // swerveRev 8 (2 Jan 2027, levels that really differ): the same parts. Was rev: 7.
+  { type: "swerve", field: "swerveRev", rev: 8, batch: "Action" },
```
```diff
-  { type: "onebolt", field: "boltRev", rev: 2, batch: "Action" },
-  { type: "hitme", field: "hitRev", rev: 2, batch: "Cards & Board" },
+  { type: "onebolt", field: "boltRev", rev: 3, batch: "Action" },
+  { type: "hitme", field: "hitRev", rev: 3, batch: "Cards & Board" },
```
```diff
-  // (Hover keeps two: hoverRev 13 and hoverRev 16.)
-  if (earlierToo) historicalEntries.push(currentEntry(earlierToo));
+  // (Hover keeps three: hoverRev 13, 16 and, since 2 Jan 2027, 17.) Was: if (earlierToo) historicalEntries.push(currentEntry(earlierToo));
+  for (const e2 of earlierToo ? [earlierToo].flat() : []) historicalEntries.push(currentEntry(e2));
```

## scripts/arcade-standard/bastion.ts

```diff
-  rev: BASTION_REV_PARTS,
-  before: BASTION_REV_VALLEY,
-  parts: BASTION_STD_SPEC_V9.normal.parts,
+  rev: BASTION_REV_ARMOUR,
+  before: BASTION_REV_PARTS,
+  parts: BASTION_STD_SPEC_V10.normal.parts,
```
```diff
-  perfect: () => feelPerfect("bastion", BASTION_REV_PARTS, "bastion9"),
+  perfect: () => feelPerfect("bastion", BASTION_REV_ARMOUR, "bastion10"),
```
```diff
-  core: { fullAt: valleyArmour("normal"), at: (v) => river({ destroyedHp: v }), parts: valleyParts },
+  core: { fullAt: valleyArmour("normal", BASTION_REV_ARMOUR), at: (v) => river({ rev: BASTION_REV_ARMOUR, destroyedHp: v }), parts: valleyParts },
```

## scripts/arcade-standard/beat.ts

```diff
- * Tempo on the arcade scoring standard (docs/arcade-standard/beat.md): beatRev 16 since 22 Dec 2026, two original tracks
+ * Tempo on the arcade scoring standard (docs/arcade-standard/beat.md): beatRev 17 since 2 Jan 2027, two original tracks
```
```diff
-  const r = replayBeatRun(seed, runOf(seed, level, events).raw, BEAT_REV_SONG, level);
+  const r = replayBeatRun(seed, runOf(seed, level, events, BEAT_REV_DEALT).raw, BEAT_REV_DEALT, level);
```
```diff
-  rev: BEAT_REV_SONG,
-  before: BEAT_REV_SONG - 1,
-  parts: BEAT_SONG_STD.parts,
-  spec: BEAT_SONG_STD,
+  rev: BEAT_REV_DEALT,
+  before: BEAT_REV_DEALT - 1,
+  parts: BEAT_BUILD_STD.parts,
+  spec: BEAT_BUILD_STD,
```
```diff
-        const r = served(seed, level, playEvents(seed, level));
+        const r = served(seed, level, playEvents(seed, level, { rev: BEAT_REV_DEALT }));
```

## scripts/arcade-standard/blockfall.ts

```diff
- * `earlier`. Since 22 Dec 2026 rooms deal blockfallRev 6 (cascades): `entry`, one part, the rows cleared.
+ * `earlier`. Since 22 Dec 2026 rooms deal cascades (blockfallRev 6, and 7 with its own levels since 2 Jan 2027): `entry`, one part, the rows cleared.
```
```diff
-  BF6_EXTRA_CAP, BF_CASCADE_SPEC, bf6ChainPoints, bf6Init, blockfallGameFor, BF_ROWS, BF_W, BF_ZONE_CORE_FULL, BF_ZONE_LOW_MAX, BF_ZONE_MULTI_MAX, BF_ZONE_PIECES_MAX, bfInit, blockfallStdParts, blockzoneGame, bzInit, type BfState,
+  BF6_EXTRA_CAP, BF_LADDER_SPEC, BLOCKFALL_REV_LADDER, bf6ChainPoints, bf6Init, blockfallGameFor, BF_ROWS, BF_W, BF_ZONE_CORE_FULL, BF_ZONE_LOW_MAX, BF_ZONE_MULTI_MAX, BF_ZONE_PIECES_MAX, bfInit, blockfallStdParts, blockzoneGame, bzInit, type BfState,
```
```diff
-const six = blockfallGameFor(6);
-/** A blockfallRev 6 state with these points and nothing else. */
-const scored = (pts: number): BfState => ({ ...bf6Init(3), acted: 1, ended: 1, pts });
+const seven = blockfallGameFor(7);
+/** A blockfallRev 7 state with these points and nothing else. */
+const scored = (pts: number): BfState => ({ ...bf6Init(3, "normal", BLOCKFALL_REV_LADDER), acted: 1, ended: 1, pts });
```
```diff
-  rev: 6,
-  before: 5,
-  parts: BF_CASCADE_SPEC.parts,
-  spec: BF_CASCADE_SPEC,
+  rev: 7, // 6 before the difficulty pass (2 Jan 2027)
+  before: 6,
+  parts: BF_LADDER_SPEC.parts,
+  spec: BF_LADDER_SPEC,
```
```diff
-      const r = blockzone6OracleRun(seed, "normal").result;
+      const r = blockzone6OracleRun(seed, "normal", 4, 2, 7).result;
```
```diff
-  played: () => [{ label: "a turn and nothing cleared, the way in blocked", score: six.score({ ...bf6Init(4), acted: 1, ended: 2 }), want: 1 }],
-  idle: () => [{ label: "an untouched init(12)", score: six.score(bf6Init(12)) }],
+  played: () => [{ label: "a turn and nothing cleared, the way in blocked", score: seven.score({ ...bf6Init(4, "normal", 7), acted: 1, ended: 2 }), want: 1 }],
+  idle: () => [{ label: "an untouched init(12)", score: seven.score(bf6Init(12, "normal", 7)) }],
```
```diff
-  core: { fullAt: 200, at: scored, parts: blockfallStdParts },
+  core: { fullAt: 112, at: scored, parts: blockfallStdParts },
```
```diff
-    ok(six.score({ ...scored(0), pts: 260 }) === 200, "blockfall: held to 200");
+    ok(seven.score({ ...scored(0), pts: 260 }) === 200, "blockfall: held to 200");
```

## scripts/arcade-standard/breaker.ts

```diff
- * clear 20, speed 20.
+ * clear 20, speed 20; `earlierToo` since brkRev 18 (2 Jan 2027, the difficulty pass), which is `entry`: 90, 60, 25 and 25.
```
```diff
-export const entry: StdEntry = {
+/** brkRev 17's entry: its proofs still run as an archived one. */
+export const earlierToo: StdEntry = {
```
```diff
-  help: { terms: ["the wall’s hits", "charged ball", "every brick gone", "75 s"] },
```

## scripts/arcade-standard/bullseye.ts

```diff
-export const entry: StdEntry = gameplayEntry(feel, gameplayEntry(proof, before));
+/** bullRev 13 (2 Jan 2027, the difficulty pass): gold points 140 and 5 an X; bullRev 12's and older assertions all still run. */
+export const entry: StdEntry = gameplayEntry(build, gameplayEntry(feel, gameplayEntry(proof, before)));
```

## scripts/arcade-standard/burst.ts

```diff
- * Fission on the arcade scoring standard (docs/arcade-standard/burst.md): burstRev 18 since 22 Dec 2026, splits and fusions
- * (waves, clear speed, accuracy). Perfect runs are the deal's own witnesses (scripts/burst18-deal.ts), replayed by the
+ * Fission on the arcade scoring standard (docs/arcade-standard/burst.md): burstRev 19 since 2 Jan 2027, splits and fusions
+ * (waves, clear speed, accuracy, lives kept). Perfect runs are the deal's own witnesses (scripts/burst19-deal.ts), replayed by the
```
```diff
-  const game = burstGameFor(BURST_REV_FUSION, "normal");
+  const game = burstGameFor(BURST_REV_STEPS, "normal");
```
```diff
-  const r = serverFusion(seed, "normal", finishRun(seed, "normal", events).raw);
+  const r = serverFusion(seed, "normal", finishRun(seed, "normal", events, BURST_REV_STEPS).raw, BURST_REV_STEPS);
```
```diff
-  rev: BURST_REV_FUSION,
-  before: BURST_REV_FUSION - 1,
-  parts: BURST_FUSION_STD.parts,
-  spec: BURST_FUSION_STD,
+  rev: BURST_REV_STEPS,
+  before: BURST_REV_STEPS - 1,
+  parts: BURST_STEPS_STD.parts,
+  spec: BURST_STEPS_STD,
```
```diff
-      const r = serverFusion(seed, level, raw);
+      const r = serverFusion(seed, level, raw, BURST_REV_STEPS);
```
```diff
-  help: { terms: ["Waves", "Clear speed", "Accuracy"] },
+  help: { terms: ["Waves", "Clear speed", "Accuracy", "Lives kept"] },
```

## scripts/arcade-standard/curling.ts

```diff
-export const entry: StdEntry = gameplayEntry(proof, gameplayEntry(four, gameplayEntry(delivery, gameplayEntry(bar, before))));
+/** curlRev 10 (2 Jan 2027, the difficulty pass): four stones at 35 and the final house 60; curlRev 9's and older assertions all still run. */
+export const entry: StdEntry = gameplayEntry(aim, gameplayEntry(proof, gameplayEntry(four, gameplayEntry(delivery, gameplayEntry(bar, before)))));
```

## scripts/arcade-standard/downhill.ts

```diff
- * the race (scripts/downhill-race/proof.ts), on top of downhillRev 4's.
+ * the race (scripts/downhill-race/proof.ts), on top of downhillRev 4's; since 2 Jan 2027 downhillRev 6, its levels made real, on top of downhillRev 5's.
```
```diff
-export const entry: StdEntry = gameplayEntry(proof, gameplayEntry(clean, gameplayEntry(mountain, gameplayEntry(race, before))));
+export const entry: StdEntry = gameplayEntry(proof, gameplayEntry(proofV5, gameplayEntry(clean, gameplayEntry(mountain, gameplayEntry(race, before)))));
```

## scripts/arcade-standard/fivehands.ts

```diff
-  // Changed with Joe's approval, 23 Nov 2026 (D6): fiveHandsRev 4 (rev 3 before it).
-  // fiveHandsRev 5 since 22 Dec 2026 (rev 4 before it).
-  rev: FH_REV_DRAFT,
-  before: 4,
+  // fiveHandsRev 6 since 2 Jan 2027 (rev 5 before it, `earlier` below).
+  rev: FH_REV_TIMED,
+  before: FH_REV_DRAFT,
```
```diff
-  perfect: () => [
-    ...FH_DRAFT_LEVELS.flatMap((level) => [0, 57].map((k) => {
-      const run = fhDraftProofRun(level, k);
-      return { label: `fiveHandsRev 5, ${level} deck ${k}'s proof line through the server replay`, score: run.score, want: 200, parts: rec5(run.state), partMaxes: Object.fromEntries((fhStdPartsOf(run.state) ?? []).map((p) => [p.key, p.max])) };
-    })),
-    ...[0, 1, 2, 77].map((seed) => {
-      const best = fhBest(seed, 3);
-      // Changed with Joe's approval, 23 Nov 2026 (D6): rev 3's exact best played on rev 4, scored on the 128 line.
-      const r = replayFiveHandsRun(seed, fiveHandsFlawless(seed, 20, 3).raw, 4);
-      const want = Math.max(1, at128(best.total));
-      return { label: `seed ${seed}'s exact best (${best.total} hand points) through the server replay`, score: r.score, want, parts: rec(r.state), partMaxes: maxes(r.state) };
-    }),
-  ],
+  perfect: () => lines(FH_REV_TIMED),
```
```diff
-  idle: () => [{ label: "an untouched init(12)", score: game4.score(game4.init(12)) }, { label: "fiveHandsRev 5: an untouched init(12)", score: game5.score(game5.init(12)) }],
+  idle: () => [{ label: "an untouched init(12)", score: game4.score(game4.init(12)) }, { label: "fiveHandsRev 5: an untouched init(12)", score: game5.score(game5.init(12)) }, { label: "fiveHandsRev 6: an untouched init(12)", score: game6.score(game6.init(12)) }],
```

## scripts/arcade-standard/freecell.ts

```diff
-  FC_SPEED_MAX_V4, FC_CORE_MAX_V5, FC_CORE_UNITS_V5, FC_PAR_MAX_V5, FC_SPEED_MAX_V5, freecellGameFor, freecellStdParts, fcInitFrom, FC_REV_COSTS, fcV8InitFrom, freecellV8Game, type FcState,
+  FC_SPEED_MAX_V4, FC_CORE_MAX_V5, FC_CORE_UNITS_V5, FC_PAR_MAX_V5, FC_SPEED_MAX_V5, freecellGameFor, freecellStdParts, fcInitFrom, FC_REV_COSTS, FC_REV_REACH, fcV8InitFrom, freecellV8Game, type FcState,
```
```diff
-const liveGame = freecellV8Game("normal");
+const liveGame = freecellV8Game("normal", FC_REV_REACH);
```
```diff
-  rev: FC_REV_COSTS,
-  before: 7,
+  // Changed 2 Jan 2027 (the arcade difficulty pass: freecellRev 9); before: FC_REV_COSTS and 7.
+  rev: FC_REV_REACH,
+  before: 8,
```
```diff
-    [0, 1, 2, 150, 299].map((seed) => {
-      const { raw } = freecellFlawless(seed, 20, FC_REV_COSTS);
-      const r = replayFreecellRun(seed, raw, FC_REV_COSTS);
-      return { label: `rev-8 bank deal ${seed}'s par line through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
+    [0, 1, 2, 60, 119].map((seed) => {
+      const { raw } = freecellFlawless(seed, 20, FC_REV_REACH);
+      const r = replayFreecellRun(seed, raw, FC_REV_REACH);
+      return { label: `rev-9 bank deal ${seed}'s par line through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
```
```diff
-  help: { terms: ["par", "all 40", "within 32 s", "for a finish"] },
-  // Rev 8: a card home is a card home; the core is full at all 40 (as rev 5's FC_CORE_UNITS_V5 ÷ 2 was).
-  core: { fullAt: FC_CORE_UNITS_V5 / 2, at: (v) => withHome8(v), parts: (s) => freecellStdParts(s), finishParts: [] },
+  help: { terms: ["par", "all 36", "within 28 s", "for a finish"] },
+  // Rev 9: a card home is a card home; the core is full at all 36.
+  core: { fullAt: 36, at: (v) => withHome9(v), parts: (s) => freecellStdParts(s), finishParts: [] },
```

## scripts/arcade-standard/goldrush.ts

```diff
- * arcade-standard-check's entry for `goldrush` (Gold Rush, goldrushRev 3, 23 Dec 2026; docs/arcade-standard/goldrush.md
- * "goldrushRev 3"): banked value, a point a point, is the whole 200. goldrushRev 2's entry stays below as `earlier`.
+ * arcade-standard-check's entry for `goldrush` (Gold Rush, goldrushRev 4, 2 Jan 2027; docs/arcade-standard/goldrush.md
+ * "goldrushRev 4"): banked value, a point a point, is the whole 200. goldrushRev 2's entry stays below as `earlier`.
```
```diff
- * Perfect runs are the oracle's logs on dealt seeds at every level through the server replay. goldrushRev 1's own proofs
+ * Perfect runs are the oracle's logs on dealt seeds at every level through the server replay. goldrushRev 3's own proofs stay in goldrush3-check, goldrushRev 1's
```
```diff
-const deep = goldrush2GameFor("normal", GOLDRUSH_REV_DEEP);
-const deepFinal = (over: Partial<Goldrush2State>): Goldrush2State => ({ ...goldrush2Init(3, "normal", GOLDRUSH_REV_DEEP), acted: 1, ended: 2, tick: 5400, endTick: 5400, ...over });
+const deep = goldrush2GameFor("normal", GOLDRUSH_REV_SIZE);
+const deepFinal = (over: Partial<Goldrush2State>): Goldrush2State => ({ ...goldrush2Init(3, "normal", GOLDRUSH_REV_SIZE), acted: 1, ended: 2, tick: 5400, endTick: 5400, ...over });
+
+/** goldrushRev 4's size: what is drawn is what touches, and both are the signed picture's. */
+function size(ok: (cond: unknown, label: string) => void): void {
+  const cellAt = (s: Goldrush2State, x: number, y: number, v: number) => (s.grid[y * GR2_COLS + x] = v);
+  /** The digger at rest in a bare mine, facing `face`. */
+  const bare = (face: number): Goldrush2State => {
+    const s = goldrush2Init(3, "normal", GOLDRUSH_REV_SIZE);
+    return { ...s, dirty: 0, grid: s.grid.map((c, i) => (i < GR2_COLS || c === GR2_BED ? c : GR2_SOIL)), at: 40 * GR2_COLS + 6, from: 40 * GR2_COLS + 6, face };
+  };
+  const step = (s: Goldrush2State) => deep.step(s, null) as Goldrush2State;
+  const open = gr4Body(bare(GR2_RIGHT));
+  ok(open.back + open.tip === 55 && GR4_HALF === 13, "goldrush: the digger is the signed 55 dots long, drill and all, 26 wide");
+  const shut = bare(GR2_RIGHT);
+  cellAt(shut, 7, 40, GR2_ROCK);
+  const pressed = gr4Body(shut);
+  ok(pressed.tip === 11 && pressed.front === 11, "goldrush: against a rock nothing of it stands past the rock's face");
+  GR4_FIND_HALF.forEach(([hx, hy], k) => {
+    const art = objectArt(GR2_GEM + k, 0, true);
+    ok(!art || (Math.abs(art.width - hx * 2) <= 2 && Math.abs(art.height - hy * 2) <= 2), `goldrush: find ${k + 1} is drawn within a dot a side of what touches`);
+    const near = bare(GR2_RIGHT);
+    cellAt(near, 8, 40, GR2_GEM + k);
+    const far = bare(GR2_RIGHT);
+    cellAt(far, 10, 40, GR2_GEM + k);
+    ok(step(near).grid[40 * GR2_COLS + 8] === GR2_SOIL && step(far).grid[40 * GR2_COLS + 10] === GR2_GEM + k, `goldrush: the drill picks up find ${k + 1} two cells ahead, not four`);
+  });
+  const under = (x: number): Goldrush2State => {
+    const s = bare(GR2_RIGHT);
+    for (const q of [7, 8, 9]) for (const y of [39, 40]) cellAt(s, q, y, GR2_EMPTY);
+    cellAt(s, x, 39, GR2_ROCK);
+    let r: Goldrush2State = { ...s, loose: [{ c: 39 * GR2_COLS + x, st: 2, t: 1 }] };
+    r = step(r);
+    return r;
+  };
+  ok(under(7).out > 0 && under(8).out > 0 && under(9).out === 0, "goldrush: a rock landing on the drill destroys the digger; one landing clear of it does not");
+}
```
```diff
-  rev: 3,
-  before: 2,
-  parts: GOLDRUSH3_STD_SPEC.parts,
-  spec: GOLDRUSH3_STD_SPEC,
+  rev: 4,
+  before: 3,
+  parts: GOLDRUSH4_STD_SPEC.parts,
+  spec: GOLDRUSH4_STD_SPEC,
```
```diff
-    LEVELS.flatMap((level) => GOLDRUSH3_DEALS[level].slice(0, 2).map((seed) => {
-      const r = goldrush2OracleRun(seed, level, GOLDRUSH_REV_DEEP).result;
+    LEVELS.flatMap((level) => GOLDRUSH4_DEALS[level].slice(0, 2).map((seed) => {
+      const r = goldrush2OracleRun(seed, level, GOLDRUSH_REV_SIZE).result;
```
```diff
-  idle: () => [{ label: "an untouched run to the buzzer", score: deep.score({ ...goldrush2Init(12, "normal", GOLDRUSH_REV_DEEP), ended: 2, tick: 5400, endTick: 5400 }) }],
+  idle: () => [{ label: "an untouched run to the buzzer", score: deep.score({ ...goldrush2Init(12, "normal", GOLDRUSH_REV_SIZE), ended: 2, tick: 5400, endTick: 5400 }) }],
```
```diff
-    ok(deep.score(deepFinal({ banked: 90, load: 60, carried: 3 })) === 90, "goldrush: the load still aboard at the buzzer earns nothing (goldrushRev 3)");
-    ok(deep.score(deepFinal({ banked: 230 })) === 200, "goldrush: banked value stops at 200 (goldrushRev 3)");
-    ok(deep.score(deepFinal({ banked: 40, blasts: 5, crates: 3, tnt: 9, deepest: 78 })) === 40, "goldrush: no points for digging, TNT or depth (goldrushRev 3)");
+    ok(deep.score(deepFinal({ banked: 90, load: 60, carried: 3 })) === 90, "goldrush: the load still aboard at the buzzer earns nothing (goldrushRev 4)");
+    ok(deep.score(deepFinal({ banked: 230 })) === 200, "goldrush: banked value stops at 200 (goldrushRev 4)");
+    ok(deep.score(deepFinal({ banked: 40, blasts: 5, crates: 3, tnt: 9, deepest: 78 })) === 40, "goldrush: no points for digging, TNT or depth (goldrushRev 4)");
```

## scripts/arcade-standard/hitme.ts

```diff
- * arcade-standard-check's entry for `hitme` (Hit Me, hitRev 1, Cards & Board, Dec 2026; docs/arcade-standard/hitme.md):
- * born on the standard. Perfect runs are the prover's logs on Normal's own deal seeds through the server replay. The core
- * is the ships shot down on a straight line; Twenty-ones 90 is a share for each ship a 21 shoots down, up to the
- * level's goal; Unhurt 20 is the lives left once every ship is dealt with.
+ * arcade-standard-check's entry for `hitme` (Hit Me, hitRev 3, Cards & Board, Dec 2026; docs/arcade-standard/hitme.md):
+ * born on the standard. Perfect runs are the kept proving logs (scripts/hitme-rev3-deal.ts) on Normal's own deal seeds through the server replay. The core
+ * is the ships shot down on a straight line; Twenty-ones 110 is a share for each ship a 21 shoots down past the
+ * level's first few, up to its goal; Unhurt 20 is the lives left once every ship is dealt with.
```
```diff
-const game = hitmeGameFor("normal", 2);
-const over = (seed: number): HmState => ({ ...hitmeInit(seed, "normal", 2), tick: HM_RUN_TICKS, ended: 3, endTick: HM_RUN_TICKS, acted: 1 });
-const SHIPS = hitmeInit(3, "normal", 2).ships.length;
+const game = hitmeGameFor("normal", 3);
+const over = (seed: number): HmState => ({ ...hitmeInit(seed, "normal", 3), tick: HM_RUN_TICKS, ended: 3, endTick: HM_RUN_TICKS, acted: 1 });
+const SHIPS = hitmeInit(3, "normal", 3).ships.length;
```
```diff
-  rev: 2,
-  parts: HITME_STD_SPEC_V2.parts,
-  spec: HITME_STD_SPEC_V2,
+  rev: 3,
+  parts: HITME_STD_SPEC_V3.parts,
+  spec: HITME_STD_SPEC_V3,
```
```diff
-      const seed = HITME_DEALS.normal[i]!;
-      const r = proveRun(seed, "normal", undefined, 2).result;
+      const seed = HITME_DEALS_V3.normal[i]!;
+      const r = replayHitmeRun(seed, proof.win("normal", i).raw, "normal", undefined, 3);
```
```diff
-    { label: "a card dealt, then out of lives with nothing hit", score: game.score({ ...hitmeInit(4, "normal", 2), tick: 900, ended: 2, endTick: 900, lives: 0, landed: 3, acted: 1 }), want: 1 },
+    { label: "a card dealt, then out of lives with nothing hit", score: game.score({ ...hitmeInit(4, "normal", 3), tick: 900, ended: 2, endTick: 900, lives: 0, landed: 3, acted: 1 }), want: 1 },
```
```diff
-    { label: "an untouched init(12)", score: game.score(hitmeInit(12, "normal", 2)) },
-    { label: "no input, every life lost", score: game.score({ ...hitmeInit(12, "normal", 2), tick: 900, ended: 2, endTick: 900, lives: 0, landed: 3 }) },
+    { label: "an untouched init(12)", score: game.score(hitmeInit(12, "normal", 3)) },
+    { label: "no input, every life lost", score: game.score({ ...hitmeInit(12, "normal", 3), tick: 900, ended: 2, endTick: 900, lives: 0, landed: 3 }) },
```
```diff
-  older: () => hitmeStdParts({ ...hitmeInit(5, "normal", 2), rev: 0, acted: 1 }) === null,
+  older: () => hitmeStdParts({ ...hitmeInit(5, "normal", 3), rev: 0, acted: 1 }) === null,
```
```diff
-    ok(part({ ...s, by21: 1 }, "goals") === Math.trunc(90 / goal) && part({ ...s, by21: goal }, "goals") === 90 && part({ ...s, by21: goal + 9 }, "goals") === 90, "hitme: Twenty-ones a share of 90, full at the level's goal and never over");
+    const first = s.lv.from!;
+    ok(part({ ...s, by21: first }, "goals") === 0 && part({ ...s, by21: first + 1 }, "goals") === Math.trunc(110 / (goal - first)), "hitme: Twenty-ones starts after the level's first few");
+    ok(part({ ...s, by21: goal }, "goals") === 110 && part({ ...s, by21: goal + 4 }, "goals") === 110, "hitme: Twenty-ones a share of 110, full at the level's goal and never over");
```

## scripts/arcade-standard/hover.ts

```diff
- * hoverRev 17 (31 Dec 2026, the agreed race) is `entry`: distance 150, speed 50 against the course's own best run.
+ * hoverRev 17 (31 Dec 2026, the agreed race) is `earlierThree`: distance 150, speed 50 against the course's own best run.
+ * hoverRev 18 (2 Jan 2027, its levels made real) is `entry`: the same parts, the speed all paid a few seconds behind the best run.
```
```diff
-  HK_COURSE_START_X, HK_RACE_TICKS, HK_RUN_TICKS, HK_START_TICKS, HOVER_REV_SKIM, HOVER_SKIM_STD_SPEC, hoverSkimGameFor, hoverSkimLength, hoverSkimStdParts, type HoverSkimState,
+  HK_COURSE_START_X, HK_RACE_TICKS, HK_RUN_TICKS, HK_START_TICKS, HOVER_LEVELS_STD_SPEC, HOVER_REV_LEVELS, HOVER_REV_SKIM, HOVER_SKIM_STD_SPEC, hoverSkimGameFor, hoverSkimLength, hoverSkimStdParts, type HoverSkimState,
```
```diff
-export const earlierToo: StdEntry = {
+const earlierTwo: StdEntry = {
```
```diff
-const skim = hoverSkimGameFor("normal", 60);
```
```diff
-export const entry: StdEntry = {
+/** The agreed race on hoverRev 17; kept for the rounds stored on it. */
+const earlierThree: StdEntry = {
```

## scripts/arcade-standard/mahjong.ts

```diff
-const twoGame = mahjongBridgeGame("normal", MAHJONG_REV_TWO);
+/** mahjongRev 8 (2 Jan 2027): rev 7's proof on the level's own clock. */
+const live: typeof proof = {
+  ...proof, rev: MAHJONG_REV_CLOCKS, spec: MAHJONG_CLOCKS_SPEC, game: (level) => mahjongBridgeGame(level, MAHJONG_REV_CLOCKS),
+  puzzle: (level, seed) => ({ ...proof.puzzle(level, seed), mahjongRev: MAHJONG_REV_CLOCKS, timeLimitMs: MAHJONG_CLOCKS[level].seconds * 1000 + 3000 }) as ReturnType<typeof proof.puzzle>,
+};
+const twoGame = mahjongBridgeGame("normal", MAHJONG_REV_CLOCKS);
```
```diff
-  const puzzle = proof.puzzle("normal", TWO_SEED);
-  return gradeAnswer(puzzle, phoneAnswer(proof, "normal", puzzle, proof.oracle("normal", TWO_SEED)!.slice(0, taps)).raw, 0).score;
+  const puzzle = live.puzzle("normal", TWO_SEED);
+  return gradeAnswer(puzzle, phoneAnswer(live, "normal", puzzle, live.oracle("normal", TWO_SEED)!.slice(0, taps)).raw, 0).score;
```
```diff
-  rev: MAHJONG_REV_TWO,
-  before: 6,
-  parts: MAHJONG_TWO_SPEC.parts,
-  spec: MAHJONG_TWO_SPEC,
+  rev: MAHJONG_REV_CLOCKS,
+  before: 7,
+  parts: MAHJONG_CLOCKS_SPEC.parts,
+  spec: MAHJONG_CLOCKS_SPEC,
```
```diff
-      const r = proofRun(proof, "normal", seed);
+      const r = proofRun(live, "normal", seed);
```
```diff
-  idle: (): StdRun[] => [{ label: `no input for the whole 75 s (dealt seed ${TWO_SEED})`, score: twoScore(0) }],
+  idle: (): StdRun[] => [{ label: `no input for the whole 90 s (dealt seed ${TWO_SEED})`, score: twoScore(0) }],
```
```diff
-    ok(speed(MAHJONG_TWO_RULES.normal.speedFullS * 60) === 56 && speed(MAHJONG_TWO_SECONDS * 60) === 0, "mahjong rev 7: speed full by 48 s, 0 at the 75 s buzzer");
-    ok(mahjongParts({ ...twoBase, acted: 1, pairs: MAHJONG_TWO_PAIRS - 1 }).speed === 0, "mahjong rev 7: no speed without a clear");
+    ok(speed(MAHJONG_CLOCKS.normal.speedFullS * 60) === 56 && speed(MAHJONG_CLOCKS.normal.seconds * 60) === 0, "mahjong rev 8: speed full by 48 s, 0 at the 90 s buzzer");
+    ok(mahjongParts({ ...twoBase, acted: 1, pairs: MAHJONG_TWO_PAIRS - 1 }).speed === 0, "mahjong rev 8: no speed without a clear");
```
```diff
-    ok(help.includes("Total 200.") && MAHJONG_TWO_SPEC.parts.every((p) => help.includes(p.label) && help.includes(String(p.max))) && help.includes("48 s") && !help.includes("shuffles"), `mahjong rev 7: the help states every part and "Total 200.": ${help}`);
+    ok(help.includes("Total 200.") && MAHJONG_CLOCKS_SPEC.parts.every((p) => help.includes(p.label) && help.includes(String(p.max))) && help.includes("48 s") && !help.includes("shuffles"), `mahjong rev 8: the help states every part and "Total 200.": ${help}`);
```
```diff
-    ok((LIVE_BANDS.mahjong as { std?: unknown }).std === MAHJONG_TWO_SPEC && JSON.stringify(MAHJONG_TURTLE_SPEC.parts) === JSON.stringify(MAHJONG_OC_STD_SPEC.parts) && JSON.stringify(MAHJONG_OC_STD_SPEC.parts) === JSON.stringify(MAHJONG_STD_SPEC.parts), "mahjong: LIVE_BANDS carries rev 7's spec (Turtle keeps rev 4 and rev 2 parts)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
+    ok((LIVE_BANDS.mahjong as { std?: unknown }).std === MAHJONG_CLOCKS_SPEC && JSON.stringify(MAHJONG_TURTLE_SPEC.parts) === JSON.stringify(MAHJONG_OC_STD_SPEC.parts) && JSON.stringify(MAHJONG_OC_STD_SPEC.parts) === JSON.stringify(MAHJONG_STD_SPEC.parts), "mahjong: LIVE_BANDS carries rev 8's spec (Turtle keeps rev 4 and rev 2 parts)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
```

## scripts/arcade-standard/matchup.ts

```diff
- * Gemstone under the arcade scoring standard (matchupRev 16, planned refills, at Normal; docs/arcade-standard/matchup.md;
- * matchupRev 15 and earlier are still proved by gemstone-overcharge-check, d6-strategy-levels-check, gemstone-levels-check,
+ * Gemstone under the arcade scoring standard (matchupRev 17, planned refills with levels that step up, at Normal; docs/arcade-standard/matchup.md;
+ * matchupRev 16 is `earlier`; 15 and before are still proved by gemstone-overcharge-check, d6-strategy-levels-check, gemstone-levels-check,
```
```diff
- * proved by gemstone-queue-check.
+ * proved by gemstone17-check and gemstone-queue-check.
```
```diff
-/** Changed 22 Dec 2026 (routine consequence of matchupRev 16): the first Normal witness of the proved deal
- * (scripts/gemstone-queue-deal.ts), replayed by the server. */
+/** The first Normal witness of matchupRev 17's proved deal (scripts/gemstone17-deal.ts), replayed by the server. */
```

## scripts/arcade-standard/minigolf.ts

```diff
-/** golfRev 7's perfect runs: dealt courses (pickMinigolfHolesV6) on their routes at a person's pace, at every level. */
-function perfectV7() {
+/** golfRev 7's and 8's perfect runs (the same routes, each on its own points): dealt courses (pickMinigolfHolesV6) on their routes at a person's pace, at every level. */
+function perfectV7(rev = MINIGOLF_REV_CLUB) {
```
```diff
-      const g = minigolfGameFor(pars, MINIGOLF_REV_CLUB, { holes, level });
+      const g = minigolfGameFor(pars, rev, { holes, level });
```
```diff
-      const run = replayMinigolfRun(11, raw, pars, MINIGOLF_REV_CLUB, { holes, level });
-      out.push({ label: `golfRev 7 ${level} course ${holes.join("-")}'s route (server replay)`, score: run.flagged ? -1 : run.score, parts: record(run.state) });
+      const run = replayMinigolfRun(11, raw, pars, rev, { holes, level });
+      out.push({ label: `golfRev ${rev} ${level} course ${holes.join("-")}'s route (server replay)`, score: run.flagged ? -1 : run.score, parts: record(run.state) });
```
```diff
-  rev: MINIGOLF_REV_CLUB,
-  parts: MINIGOLF_STD_SPEC_V7.parts,
-  spec: MINIGOLF_STD_SPEC_V7,
+  rev: MINIGOLF_REV_BUILD,
+  parts: MINIGOLF_STD_SPEC_V8.parts,
+  spec: MINIGOLF_STD_SPEC_V8,
```
```diff
-  perfect: () => [...perfectV7(), ...perfectV6()],
+  perfect: () => perfectV7(MINIGOLF_REV_BUILD),
```
```diff
-  idle: () => [{ label: "golfRev 7: an untouched run to the buzzer", score: (() => {
+  idle: () => [{ label: "golfRev 8: an untouched run to the buzzer", score: (() => {
+    const g = minigolfGameFor(v3Pars, MINIGOLF_REV_BUILD, { holes: v3Holes });
+    let s = g.init(1);
+    while (!g.isOver(s)) s = g.step(s, null);
+    return g.score(s);
+  })() }, { label: "golfRev 7: an untouched run to the buzzer", score: (() => {
```
```diff
-    at: (v: number) => final(v, 0, { pars: v3Pars, taken: v3Pars.map((p) => p + 4) }, minigolfGameFor(v3Pars, MINIGOLF_REV_CLUB, { holes: v3Holes, level: "easy" }), 1),
+    at: (v: number) => final(v, 0, { pars: v3Pars, taken: v3Pars.map((p) => p + 4) }, minigolfGameFor(v3Pars, MINIGOLF_REV_BUILD, { holes: v3Holes, level: "easy" }), 1),
```

## scripts/arcade-standard/nightshift.ts

```diff
- * arcade-standard-check's entry for `nightshift` (Night Shift, shiftRev 2, the bank heist, 22 Dec 2026; docs/arcade-standard/nightshift.md).
+ * arcade-standard-check's entry for `nightshift` (Night Shift, shiftRev 3, the bank heist with its speed paid tighter, 2 Jan 2027; docs/arcade-standard/nightshift.md).
```
```diff
-  NIGHTSHIFT_STD_SPEC, NIGHTSHIFT_STD_SPEC_HEIST, NS_CORE_UNITS, NS_TIME_MAX, NS_UNSEEN_ALL, NS_UNSEEN_FLOOR, NS_UNSEEN_MAX, nightshiftGame, nightshiftGameFor, nightshiftStdParts, nsInit,
+  NIGHTSHIFT_STD_SPEC, NIGHTSHIFT_STD_SPEC_PACE, NS_CORE_UNITS, NS_TIME_MAX, NS_UNSEEN_ALL, NS_UNSEEN_FLOOR, NS_UNSEEN_MAX, nightshiftGame, nightshiftGameFor, nightshiftStdParts, nsInit,
```
```diff
-const spec = NIGHTSHIFT_STD_SPEC_HEIST;
-const game2 = nightshiftGameFor("normal", 2);
-const init2 = (seed: number) => nsInit(seed, "normal", 2);
+const spec = NIGHTSHIFT_STD_SPEC_PACE;
+const game3 = nightshiftGameFor("normal", 3);
+const init3 = (seed: number) => nsInit(seed, "normal", 3);
```
```diff
-  return { ...init2(3), units, fi: Math.min(2, Math.floor(units / 3)), unseenFloors: 0, seen: 3, acted: 1, ended: 1 };
+  return { ...init3(3), units, fi: Math.min(2, Math.floor(units / 3)), unseenFloors: 0, seen: 3, acted: 1, ended: 1 };
```
```diff
-  rev: 2,
+  rev: 3,
```
```diff
-      const list = NIGHTSHIFT_V2_DEAL[level];
+      const list = NIGHTSHIFT_V3_DEAL[level];
```
```diff
-        const r = nightshiftOracleRun(list[i]!, level, 2).result;
+        const r = nightshiftOracleRun(list[i]!, level, 3).result;
```
```diff
-    { label: "one tap and nothing else", score: game2.score({ ...init2(4), acted: 1, ended: 1 }), want: 1 },
-    { label: "seen every time, nothing carried out", score: game2.score({ ...init2(4), seen: 9, acted: 1, ended: 1 }), want: 1 },
+    { label: "one tap and nothing else", score: game3.score({ ...init3(4), acted: 1, ended: 1 }), want: 1 },
+    { label: "seen every time, nothing carried out", score: game3.score({ ...init3(4), seen: 9, acted: 1, ended: 1 }), want: 1 },
```
```diff
-  idle: () => [{ label: "an untouched init(12)", score: game2.score(init2(12)) }],
+  idle: () => [{ label: "an untouched init(12)", score: game3.score(init3(12)) }],
```
```diff
-    const got = { ...init2(5), units: NS_CORE_UNITS, fi: 3, acted: 1, ended: 1, unseenFloors: 3 };
-    ok(game2.score({ ...got, finishTick: got.parTicks }) === 200 && game2.score({ ...got, finishTick: got.lv.runTicks }) === 140, "nightshift: rev 2 is 200 at the target and 140 at the buzzer, unseen");
-    ok(part({ ...got, fi: 2, units: 7, battery: 1 }, "core") === 70 && part({ ...got, fi: 2, units: 7, battery: 1 }, "time") === 0, "nightshift: rev 2 pays 10 a bar and 20 an escape, and no Speed without all three");
+    const got = { ...init3(5), units: NS_CORE_UNITS, fi: 3, acted: 1, ended: 1, unseenFloors: 3 };
+    ok(game3.score({ ...got, finishTick: got.parTicks }) === 200 && game3.score({ ...got, finishTick: got.lv.runTicks }) === 140, "nightshift: rev 3 is 200 at the target and 140 at the buzzer, unseen");
+    const none = Math.trunc((got.parTicks * got.lv.nonePct!) / got.lv.parPct);
+    ok(part({ ...got, finishTick: none }, "time") === 0 && part({ ...got, finishTick: Math.trunc((none + got.parTicks) / 2) }, "time") >= NS_TIME_MAX / 2, "nightshift: rev 3's Speed falls on a straight line to nothing at twice the quickest way through");
+    ok(part({ ...got, fi: 2, units: 7, battery: 1 }, "core") === 70 && part({ ...got, fi: 2, units: 7, battery: 1 }, "time") === 0, "nightshift: rev 3 pays 10 a bar and 20 an escape, and no Speed without all three");
```

## scripts/arcade-standard/onebolt.ts

```diff
- * arcade-standard-check's entry for `onebolt` (One Bolt, boltRev 1, Action, Dec 2026; docs/arcade-standard/onebolt.md):
+ * arcade-standard-check's entry for `onebolt` (One Bolt, boltRev 3, Action, Dec 2026; docs/arcade-standard/onebolt.md):
```
```diff
-const game = oneboltGameFor("normal", 2);
-const over = (seed: number): ObState => ({ ...oneboltInit(seed, "normal", 2), tick: OB_RUN_TICKS, ended: 3, endTick: OB_RUN_TICKS, acted: 1 });
-const TOTAL = ONEBOLT_LEVELS.normal.halls.reduce((a, b) => a + b, 0);
+const game = oneboltGameFor("normal", 3);
+const over = (seed: number): ObState => ({ ...oneboltInit(seed, "normal", 3), tick: OB_RUN_TICKS, ended: 3, endTick: OB_RUN_TICKS, acted: 1 });
+const TOTAL = ONEBOLT3_LEVELS.normal.halls.reduce((a, b) => a + b, 0);
```
```diff
-  rev: 2,
-  parts: ONEBOLT2_STD_SPEC.parts,
-  spec: ONEBOLT2_STD_SPEC,
-  perfect: () => feelPerfect("onebolt", 2, "onebolt2"),
+  rev: 3, // 2 before the difficulty pass (2 Jan 2027)
+  parts: ONEBOLT3_STD_SPEC.parts,
+  spec: ONEBOLT3_STD_SPEC,
+  perfect: () => feelPerfect("onebolt", 3, "onebolt3"),
```
```diff
-    { label: "every bolt lost with nothing wired", score: game.score({ ...oneboltInit(4, "normal", 2), tick: 900, ended: 2, endTick: 900, spare: 0, acted: 1 }), want: 1 },
+    { label: "every bolt lost with nothing wired", score: game.score({ ...oneboltInit(4, "normal", 3), tick: 900, ended: 2, endTick: 900, spare: 0, acted: 1 }), want: 1 },
```
```diff
-    { label: "an untouched init(12)", score: game.score(oneboltInit(12, "normal", 2)) },
+    { label: "an untouched init(12)", score: game.score(oneboltInit(12, "normal", 3)) },
```

## scripts/arcade-standard/orbit.ts

```diff
- * arcade-standard-check's entry for `orbit` (orbitRev 21, the race to the sun with the bigger craft, Action; docs/arcade-standard/orbit.md
- * "orbitRev 20"). Perfect runs are the bank's proved ones (orbit-craft-deal.ts) through the server's grade on dealt courses at every
+ * arcade-standard-check's entry for `orbit` (orbitRev 22, the longer race to the sun, Action; docs/arcade-standard/orbit.md
+ * "orbitRev 20"). Perfect runs are the proved ones (orbit-paced-deal.ts) through the server's grade on dealt courses at every
```
```diff
-const deal = (level: ActionLevel, n = 0) => orbitCraftPuzzle(craftRow(n, level, ORBIT_CRAFT_EXTRAS[level][n]!), level);
+const deal = (level: ActionLevel, n = 0) => orbitPacedPuzzle(level, n);
```
```diff
-const target = ORBIT_RACE_LEVELS.normal.target;
+const target = ORBIT_PACED_LEVELS.normal.target;
```
```diff
-  rev: ORBIT_REV_CRAFT,
-  before: 20,
-  parts: ORBIT_CRAFT_STD_SPEC.parts,
-  spec: ORBIT_CRAFT_STD_SPEC,
+  rev: ORBIT_REV_PACED,
+  before: 21,
+  parts: ORBIT_PACED_STD_SPEC.parts,
+  spec: ORBIT_PACED_STD_SPEC,
```
```diff
-        const r = orbitCraftProof(deal(level, n), orbitCraftWitness()[level][n]!.map(tapAt));
+        const r = orbitCraftProof(deal(level, n), orbitPacedWitness()[level][n]!.map(tapAt));
```

## scripts/arcade-standard/pastlives.ts

```diff
- * arcade-standard-check's entry for `pastlives` (Past Lives, Action, 27 Dec 2026; docs/arcade-standard/pastlives.md): pastRev 1, born
- * on the standard: cells 150 on a straight line, 5 a shield kept to 20 and a quick finish to 30, both only for living every life.
+ * arcade-standard-check's entry for `pastlives` (Past Lives, Action, 27 Dec 2026; docs/arcade-standard/pastlives.md): pastRev 3 (born
+ * on the standard at 1): cells 110 on a straight line, shields 50 for three kept and a quick finish to 40, both only for living every life.
```
```diff
-const game = pastGameFor("normal");
-const fresh = pastInit(3, "normal");
+const game = pastGameFor("normal", PAST_REV);
+const fresh = pastInit(3, "normal", PAST_REV);
```
```diff
-  parts: PAST_STD_SPEC.parts,
-  spec: PAST_STD_SPEC,
+  parts: PAST_STD_SPEC_V3.parts,
+  spec: PAST_STD_SPEC_V3,
```
```diff
-      const seed = PAST_DEALS[level][0]!;
-      const r = pastOracleRun(seed, level).result;
+      const seed = pastDealtV3(level)[0]!;
+      const r = pastOracleRun(seed, level, 6, PAST_REV).result;
```
```diff
-  idle: () => [{ label: "an untouched init(12)", score: game.score(pastInit(12, "normal")) }],
+  idle: () => [{ label: "an untouched init(12)", score: game.score(pastInit(12, "normal", PAST_REV)) }],
```
```diff
-    ok(rec(done({ endTick: PAST_LEVELS.normal.fullAt })).core === 150 && game.score(done({ endTick: PAST_LEVELS.normal.fullAt })) === 200, "pastlives: every cell, every shield and the target time are 200");
-    ok(rec(done({ shields: 3, endTick: PAST_LEVELS.normal.fullAt })).shields === 15 && rec(took(total - 1, { shields: 4, ended: 3 })).shields === 0, "pastlives: 5 a shield kept, only for living every life");
-    ok(rec(done({ endTick: PAST_RUN_TICKS })).speed === 0 && rec(took(total - 1, { ended: 3 })).speed === 0, "pastlives: no speed at the buzzer, or without the finish");
+    const o = PAST_LEVELS_V3.normal;
+    ok(rec(done({ endTick: o.fullAt })).core === 110 && game.score(done({ shields: o.keep!, endTick: o.fullAt })) === 200, "pastlives: every cell, three shields and the target time are 200");
+    ok(rec(done({ shields: 2, endTick: o.fullAt })).shields === 33 && rec(took(total - 1, { shields: 4, ended: 3 })).shields === 0, "pastlives: a third of 50 for each shield kept up to three, only for living every life");
+    ok(rec(done({ endTick: o.noneAt! })).speed === 0 && rec(done({ endTick: (o.fullAt + o.noneAt!) / 2 })).speed === 20 && rec(took(total - 1, { ended: 3 })).speed === 0, "pastlives: speed falls on a straight line to nothing, and needs the finish");
```

## scripts/arcade-standard/pinball.ts

```diff
- * Pinball on the arcade scoring standard (docs/arcade-standard/pinball.md): pinRev 13 since 23 Dec 2026, pinRev 12's
- * table and rules with a plunger (general table, letters, drop targets, skill shots, called ramps, combinations, multiball, jackpots). Perfect runs are the deal's
- * own witnesses (scripts/pinball13-deal.ts), replayed by the server. Played: the planner's plain run with no second
+ * Pinball on the arcade scoring standard (docs/arcade-standard/pinball.md): pinRev 14 since 2 Jan 2027, pinRev 13's table on its own
+ * levels and points; pinRev 13 since 23 Dec 2026, pinRev 12's table and rules with a plunger (general table, letters, drop targets, skill shots, called ramps, combinations, multiball, jackpots). Perfect runs are the deal's
+ * own witnesses (scripts/pinball13-deal.ts, scripts/pinball14-deal.ts), replayed by the server. Played: the planner's plain run with no second
```
```diff
-const played = (seed: number, events: ArcadeInputEvent[]): number => {
-  const r = served(seed, "normal", pinRunOf(seed, "normal", events, PIN_REV_PLUNGER).raw, PIN_REV_PLUNGER);
+const playedOn = (rev: number) => (seed: number, events: ArcadeInputEvent[]): number => {
+  const r = served(seed, "normal", pinRunOf(seed, "normal", events, rev).raw, rev);
```
```diff
-export const entry: StdEntry = {
+/** One stamp's case on its own witnesses. */
+const caseOf = (rev: number, spec: StdSpec, winsOf: () => Wins, older: () => boolean): StdEntry => {
+  const played = playedOn(rev);
+  return {
```
```diff
-  rev: PIN_REV_PLUNGER,
-  before: PIN_REV_TALL,
-  parts: PIN_CALL_STD_V13.parts,
-  spec: PIN_CALL_STD_V13,
+  rev,
+  before: rev - 1,
+  parts: spec.parts,
+  spec,
```
```diff
-    const wins = readWins();
+    const wins = winsOf();
```
```diff
-      const r = replayPinballRun(seed, raw, PIN_REV_PLUNGER, level);
+      const r = replayPinballRun(seed, raw, rev, level);
```
```diff
-    { label: `seed ${seed}: the plain player`, score: played(seed, play(seed, "normal", 1, PIN_REV_PLUNGER)) },
+    { label: `seed ${seed}: the plain player`, score: played(seed, play(seed, "normal", 1, rev)) },
```
```diff
-  help: { terms: ["General table", "Letters", "Drop targets", "Skill shots", "Called ramps", "Combinations", "Multiball", "Jackpots"] },
-  older: () => (pinballGameForAny(PIN_REV_TALL).init(4242) as Pin4State).plunge === undefined,
+  help: { terms: ["General table", "Letters", "Drop targets", "Skill shots", "Called ramps", "Combinations", "Multiball", "Jackpots", ...(rev === PIN_REV_BUILD ? ["Ball bonus"] : [])] },
+  older,
+  };
+};
+const v13 = caseOf(PIN_REV_PLUNGER, PIN_CALL_STD_V13, readWins, () => (pinballGameForAny(PIN_REV_TALL).init(4242) as Pin4State).plunge === undefined);
+export const entry: StdEntry = {
+  ...caseOf(PIN_REV_BUILD, PIN_BUILD_STD, readWins14, () => pinballStdParts(pinballGameForAny(PIN_REV_PLUNGER).init(4242) as Pin4State)!.map((p) => p.max).join() === "40,25,20,15,30,30,15,25"),
+  // Stored rounds: everything pinRev 13's case says still holds on its own witnesses.
+  extra: (ok) => {
+    const total = (r: StdRun) => Object.values(r.parts ?? {}).reduce((a, b) => a + b, 0);
+    for (const r of v13.perfect()) ok(r.score === 200 && total(r) === 200, `pinball: pinRev 13, ${r.label}`);
+    ok(v13.played!().every((r) => r.score >= 1) && v13.idle().every((r) => r.score === 0) && v13.older!(), "pinball: pinRev 13's plain, beaten-on and idle runs score as they did");
+  },
```

## scripts/arcade-standard/pool.ts

```diff
-const runV8 = (level: PoolLevelName, seed: number) => {
+const runV8 = (level: PoolLevelName, seed: number, rev = 8) => {
```
```diff
-  return replayPoolRun(seed, playV8(seed, shots, level).raw, 8, level === "normal" ? undefined : level);
+  return replayPoolRun(seed, playV8(seed, shots, level).raw, rev, level === "normal" ? undefined : level);
```
```diff
-    ok(POOL_REV === 9 && POOL_STD_SPEC.parts.map((p) => `${p.key} ${p.max}`).join(",") === "core 140,black 30,position 30", "pool: poolRev 8's parts are Your balls 140, Black 30 and Position 30");
-    for (let n = 0; n <= 7; n++) ok(part(final({ spotsDown: 7, positions: n }), "position") === Math.min(30, 6 * n), `pool: poolRev 8, ${n} positions → ${Math.min(30, 6 * n)}`);
-    for (let n = 0; n <= 7; n++) ok(part(final({ spotsDown: n }), "core") === 20 * n, `pool: poolRev 8, ${n} of your seven → ${20 * n}`);
+    ok(POOL_REV === 10 && poolStdSpecFor(9).parts.map((p) => `${p.key} ${p.max}`).join(",") === "core 140,black 30,position 30", "pool: poolRev 8's parts are Your balls 140, Black 30 and Position 30");
+    for (let n = 0; n <= 7; n++) ok(part(final({ spotsDown: 7, positions: n }, game9), "position") === Math.min(30, 6 * n), `pool: poolRev 8, ${n} positions → ${Math.min(30, 6 * n)}`);
+    for (let n = 0; n <= 7; n++) ok(part(final({ spotsDown: n }, game9), "core") === 20 * n, `pool: poolRev 8, ${n} of your seven → ${20 * n}`);
```
```diff
-    ok(part(final({ spotsDown: 7, black: 1 }), "black") === 30 && part(final({ spotsDown: 3, black: 2 }), "black") === 0, "pool: poolRev 8, the legal black pays 30, too soon none");
-    ok(game.score(final({ spotsDown: 2, fouls: 1 })) === 30 && easy8.score(final({ spotsDown: 2, fouls: 1, level: "easy" }, easy8)) === 51, "pool: poolRev 8, a foul costs 10 at Normal and 5 at Easy");
-    ok(game.score(final({ spotsDown: 2, follows: 6, streakBest: 7, finishAt: 600 })) === 40, "pool: poolRev 8, nothing for pots in a row or speed");
+    ok(part(final({ spotsDown: 7, black: 1 }, game9), "black") === 30 && part(final({ spotsDown: 3, black: 2 }, game9), "black") === 0, "pool: poolRev 8, the legal black pays 30, too soon none");
+    ok(game9.score(final({ spotsDown: 2, fouls: 1 }, game9)) === 30 && easy8.score(final({ spotsDown: 2, fouls: 1, level: "easy" }, easy8)) === 51, "pool: poolRev 8, a foul costs 10 at Normal and 5 at Easy");
+    ok(game9.score(final({ spotsDown: 2, follows: 6, streakBest: 7, finishAt: 600 }, game9)) === 40, "pool: poolRev 8, nothing for pots in a row or speed");
```
```diff
-      // poolRev 8: the perfect runs are poolRev 8's bank witnesses, four a level.
-      const run = runV8(level, seed);
-      return { label: `poolRev 8 ${level} bank layout ${seed}'s witness (server replay)`, score: run.flagged ? -1 : run.score, parts: Object.fromEntries((poolStdParts(run.state) ?? []).map((p) => [p.key, p.points])) };
+      // poolRev 10 (2 Jan 2027): the perfect runs are poolRev 8's bank witnesses, four a level, on its points (extra holds poolRev 8 to them all).
+      const run = runV8(level, seed, POOL_REV);
+      return { label: `poolRev 10 on poolRev 8's ${level} bank layout ${seed}'s witness (server replay)`, score: run.flagged ? -1 : run.score, parts: Object.fromEntries((poolStdParts(run.state) ?? []).map((p) => [p.key, p.points])) };
```

## scripts/arcade-standard/puckrush.ts

```diff
- * arcade-standard-check's entry for `puckrush` (Puck Rush, puckRev 3, Sports; docs/arcade-standard/puckrush.md): perfect
+ * arcade-standard-check's entry for `puckrush` (Puck Rush, puckRev 4, Sports; docs/arcade-standard/puckrush.md): perfect
```
```diff
- * 150 at the level's target (10 at Normal); accuracy 30 on the share of shots that scored times the share of the target
- * reached; speed 20 for a win by 3 s a goal. puckRev 1's parts are held here too (puckrush-check proves its runs).
+ * 140 at ten, 3 of each goal's 14 earned by a saved shot too (the first ten on target); 2 more for each goal made with its serve's first shot;
+ * speed 40 for a win inside 24 s, none from 50 s. puckRev 1's and 3's parts are held here too.
```
```diff
-const run = (goals: number, shots: number, beats = 0, rev = 3): PrState => ({ ...prInit(1, "normal", rev), acted: 1, ended: 2, endTick: 3600, goals, shots, beats });
+const run = (goals: number, shots: number, beats = 0, rev = 4): PrState => ({ ...prInit(1, "normal", rev), acted: 1, ended: 2, endTick: 3600, goals, shots, beats });
```
```diff
-  rev: 3,
+  rev: 4,
```
```diff
-  before: 2,
+  before: 3,
```
```diff
-        const r = puckRushOracleRun(seed, level, 3).result;
+        const r = puckRushOracleRun(seed, level, 4).result;
```
```diff
-  played: () => [{ label: "five shots, no goal, at the buzzer", score: puckRushGameFor("normal", 3).score(run(0, 5)), want: 1 }],
-  idle: () => [{ label: "an untouched init(12)", score: puckRushGameFor("normal", 3).score(prInit(12, "normal", 3)) }],
-  help: { terms: ["goals", "shots", "reach the target"] },
+  played: () => [{ label: "five shots, no goal, at the buzzer", score: puckRushGameFor("normal", 4).score(run(0, 5)), want: 1 }],
+  idle: () => [{ label: "an untouched init(12)", score: puckRushGameFor("normal", 4).score(prInit(12, "normal", 4)) }],
+  help: { terms: ["goal", "first shot", "reach the target"] },
```
```diff
-    ok(p(run(3, 3, 3)).core === 45 && p(run(10, 10, 10)).core === 150, "puckrush: 15 a goal at Normal, 150 at the target");
-    ok(!("beat" in p(run(10, 10, 10))) && puckRushGameFor("normal", 3).score(run(5, 5, 5)) === puckRushGameFor("normal", 3).score(run(5, 5, 0)), "puckrush: nothing for beating the read");
-    ok(p(run(5, 10)).accuracy === 7 && p(run(5, 5)).accuracy === 15 && p(run(10, 10)).accuracy === 30, "puckrush: accuracy on the share of shots that scored times the share of the target");
-    ok(p(run(10, 10)).speed === 0, "puckrush: no speed at the buzzer");
-    ok(p({ ...run(10, 10), ended: 1, endTick: 1800 }).speed === 20, "puckrush: full speed for a win by 3 s a goal");
+    const saved = (goals: number, saves: number): PrState => ({ ...run(goals, goals + saves), saves });
+    ok(p(run(3, 3)).core === 42 && p(run(10, 10)).core === 140, "puckrush: 14 a goal, 140 at the tenth");
+    ok(p(saved(0, 2)).core === 6 && p(saved(4, 6)).core === 74 && p(saved(4, 9)).core === 74 && p(saved(10, 6)).core === 140 && p(run(5, 20)).core === 70, "puckrush: a saved shot is 3, while the run has had under ten on target; a wide one is nothing");
+    ok(p({ ...run(5, 10), clean: 3 }).first === 6 && p({ ...run(10, 10), clean: 10 }).first === 20 && p(run(5, 5)).first === 0, "puckrush: 2 more for each goal made with the first shot of its serve");
+    // The score on screen only ever rises: a played run, tick by tick, and it ends on the server's figure.
+    for (const level of PR_LEVEL_ORDER) {
+      const game = puckRushGameFor(level, 4);
+      const r = puckRushOracleRun(77, level, 4);
+      const at = new Map(r.events.map((e) => [e.t, e]));
+      // Every third strike is thrown away, so the run has misses and saves in it.
+      let s = game.init(77);
+      let last = 0;
+      let fell = 0;
+      while (!game.isOver(s)) {
+        const e = at.get(s.tick + 1) ?? null;
+        s = game.step(s, e && s.serve % 3 === 1 ? { ...e, a: -e.a } : e);
+        const now = game.score(s);
+        if (now < last) fell++;
+        last = now;
+      }
+      ok(fell === 0 && s.shots > s.goals, `puckrush ${level}: the shown score never falls in a run with misses (${s.goals} goals, ${s.shots} shots, ${last})`);
+    }
+    ok(p(run(10, 10)).speed === 0 && p({ ...run(10, 10), ended: 1, endTick: 1440 }).speed === 40 && p({ ...run(10, 10), ended: 1, endTick: 1480 }).speed === 38 && p({ ...run(10, 10), ended: 1, endTick: 3000 }).speed === 0, "puckrush: full speed for a win inside 24 s, none from 50 s");
+    // puckRev 3 scores as it did.
+    ok(p(run(3, 3, 3, 3)).core === 45 && p(run(10, 10, 10, 3)).core === 150, "puckrush: puckRev 3: 15 a goal at Normal, 150 at the target");
+    ok(!("beat" in p(run(10, 10, 10, 3))) && puckRushGameFor("normal", 3).score(run(5, 5, 5, 3)) === puckRushGameFor("normal", 3).score(run(5, 5, 0, 3)), "puckrush: puckRev 3: nothing for beating the read");
+    ok(p(run(5, 10, 0, 3)).accuracy === 7 && p(run(5, 5, 0, 3)).accuracy === 15 && p(run(10, 10, 0, 3)).accuracy === 30, "puckrush: puckRev 3: accuracy on the share of shots that scored times the share of the target");
+    ok(p(run(10, 10, 0, 3)).speed === 0, "puckrush: puckRev 3: no speed at the buzzer");
+    ok(p({ ...run(10, 10, 0, 3), ended: 1, endTick: 1800 }).speed === 20, "puckrush: puckRev 3: full speed for a win by 3 s a goal");
```

## scripts/arcade-standard/racing.ts

```diff
- * arcade-standard-check's entry for `racing` (Apex, racingRev 6 since 22 Dec 2026, the agreed gameplay decisions: the race
+ * arcade-standard-check's entry for `racing` (Apex, racingRev 7 since 2 Jan 2027, the difficulty pass: the same parts, each circuit's
+ * own target time; racingRev 6 since 22 Dec 2026, the agreed gameplay decisions: the race
```
```diff
-// 22 Dec 2026 (the agreed gameplay decisions): racingRev 6.
-const REV = RACING_REV_6;
+// 22 Dec 2026 (the agreed gameplay decisions): racingRev 6. 2 Jan 2027 (the difficulty pass): racingRev 7.
+const REV = RACING_REV_7;
```
```diff
-  parts: RACING_V6_STD_SPEC.parts,
+  parts: RACING_V7_STD_SPEC.parts,
```
```diff
-      replayed(seed, oracleRun(seed, REV), `the oracle on rev-4 deal seed ${seed} replayed on racingRev 6 (circuit ${racingCircuitOf(seed) + 1})`),
+      replayed(seed, oracleRun(seed, REV), `the oracle on rev-4 deal seed ${seed} replayed on racingRev 7 (circuit ${racingCircuitOf(seed) + 1})`),
```
```diff
-    at: (v) => (v >= 150 ? { ...base({ tick: END, s: RACING_TOTAL, finishTick: END }), rev: RACING_REV_6 } : { ...base({ tick: END, s: Math.ceil((v * RACING_TOTAL) / 149) }), rev: RACING_REV_6 }),
+    at: (v) => (v >= 150 ? { ...base({ tick: END, s: RACING_TOTAL, finishTick: END }), rev: REV } : { ...base({ tick: END, s: Math.ceil((v * RACING_TOTAL) / 149) }), rev: REV }),
```

## scripts/arcade-standard/rally.ts

```diff
- * Rally on the arcade scoring standard (docs/arcade-standard/rally.md): rallyRev 17 since 22 Dec 2026, setups and
+ * Rally on the arcade scoring standard (docs/arcade-standard/rally.md): rallyRev 18 since 2 Jan 2027, rallyRev 17 since 22 Dec 2026, setups and
```
```diff
-const played = (seed: number, events: ArcadeInputEvent[]): number => {
-  const r = serverAttack(seed, "normal", finishRun(seed, "normal", events).raw);
+const playedOn = (rev: number) => (seed: number, events: ArcadeInputEvent[]): number => {
+  const r = serverAttack(seed, "normal", finishRun(seed, "normal", events, rev).raw, rev);
```
```diff
-  type: "rally",
-  field: "rallyRev",
-  rev: RALLY_REV_ATTACK,
-  before: RALLY_REV_ATTACK - 1,
-  parts: RALLY_ATTACK_STD.parts,
-  spec: RALLY_ATTACK_STD,
-  liveSpec: true,
-  perfect: (): StdRun[] => {
-    const wins = readWins();
-    return LEVELS.flatMap((level) => wins[level].slice(0, 3).map(({ seed, raw }) => {
-      const r = serverAttack(seed, level, raw);
-      const parts = rallyAttackParts(r.state)!;
-      return {
-        label: `${level} seed ${seed} (200 at ${r.endedSeconds} s)`,
-        score: r.flagged ? -1 : r.score,
-        parts: Object.fromEntries(parts.map((p) => [p.key, p.points])),
-        partMaxes: Object.fromEntries(parts.map((p) => [p.key, p.max])),
-      };
-    }));
+  ...caseOf(RALLY_REV_BUILD, RALLY_BUILD_STD, readWins18, () => rallyAttackParts(rallyGameFor(RALLY_REV_ATTACK).init(4242))!.map((p) => p.max).join() === "80,50,40,30"),
+  // Stored rounds: everything rallyRev 17's case says still holds on its own witnesses.
+  extra: (ok) => {
+    const total = (r: StdRun) => Object.values(r.parts ?? {}).reduce((a, b) => a + b, 0);
+    for (const r of v17.perfect()) ok(r.score === 200 && total(r) === 200, `rally: rallyRev 17, ${r.label}: ${r.score}`);
+    for (const r of v17.played()) ok(r.score >= 1, `rally: rallyRev 17, ${r.label} scores at least 1 (${r.score})`);
+    for (const r of v17.idle()) ok(r.score === 0, `rally: rallyRev 17, ${r.label}: ${r.score}`);
+    ok(v17.older!() === true, "rally: rallyRev 12 keeps its own scoring");
```
```diff
-  played: (): StdRun[] => seeds().flatMap((seed) => [
-    { label: `seed ${seed}: one drag`, score: played(seed, [drag(5, 150)]) },
-    { label: `seed ${seed}: a slow sweep`, score: played(seed, Array.from({ length: 30 }, (_, i) => drag(5 + i * 100, 40 + ((i * 60) % 340)))) },
-  ]),
-  idle: (): StdRun[] => seeds().map((seed) => ({ label: `seed ${seed}: no input`, score: played(seed, []) })),
-  help: { terms: ["Finishes", "Gold returns", "Setups", "Blue returns"] },
-  older: () => rallyStdParts(rallyGameFor(RALLY_REV_CURVE).init(4242)) === null,
```

## scripts/arcade-standard/ricochet.ts

```diff
- * "ricoRev 9"). Perfect runs are the planner's (moon-race-oracle.ts) through the server's grade on dealt seeds at every
+ * "ricoRev 9"; ricoRev 12 since 2 Jan 2027, the taller tower on a 90 second clock). Perfect runs are the planner's (moon-race-oracle.ts) through the server's grade on dealt seeds at every
```
```diff
-const cfg = MOON_RACE_LEVELS.normal;
+const cfg = MOON_TALL_LEVELS.normal;
```
```diff
-const climbed = (px: number, tick = NINJA_RUN_TICKS): MoonRaceState => {
-  const s = moonRaceInit(1, "normal", MOON_REV_FLIP);
+const climbed = (px: number, tick = MOON_TALL_TICKS): MoonRaceState => {
+  const s = moonRaceInit(1, "normal", MOON_REV_TALL);
```
```diff
-  rev: MOON_REV_FLIP,
-  before: 10,
+  rev: MOON_REV_TALL,
+  before: 11,
```
```diff
-  perfect: () => feelPerfect("ricochet", MOON_REV_FLIP, "moon11"),
-  played: () => [{ label: "a tap that won nothing", score: moonRaceGameFor("normal", MOON_REV_FLIP).score(climbed(0)), want: 1 }],
-  idle: () => [{ label: "an untouched init(12)", score: moonRaceGameFor("normal", MOON_REV_FLIP).score(moonRaceInit(12, "normal", MOON_REV_FLIP)) }],
+  perfect: () => feelPerfect("ricochet", MOON_REV_TALL, "moon12"),
+  played: () => [{ label: "a tap that won nothing", score: moonRaceGameFor("normal", MOON_REV_TALL).score(climbed(0)), want: 1 }],
+  idle: () => [{ label: "an untouched init(12)", score: moonRaceGameFor("normal", MOON_REV_TALL).score(moonRaceInit(12, "normal", MOON_REV_TALL)) }],
```

## scripts/arcade-standard/slipstream.ts

```diff
- * docs/arcade-standard/slipstream.md): born on the standard. Registered in the second half (Dec 2026): moved up from
+ * slipstreamRev 4 since 2 Jan 2027: `entry`; docs/arcade-standard/slipstream.md): born on the standard. Registered in the second half (Dec 2026): moved up from
```
```diff
-  SLIPSTREAM_STD_SPEC, SLIPSTREAM_V3_STD_SPEC, SLIPSTREAM_V2_TRIAL, slipstreamGameFor, slipstreamTargetTick, SS_DIST, SS_DRAFT_FULL, SS_RIVALS, SS_RUN_TICKS, SS_SLING_EACH, SS_SPEED_MAX, SS_SPEED_ZERO_AFTER, slipstreamGame, slipstreamInit, slipstreamStdParts,
+  SLIPSTREAM_STD_SPEC, SLIPSTREAM_V3_STD_SPEC, SLIPSTREAM_V4_STD_SPEC, SLIPSTREAM_V2_TRIAL, SS_V4_SHORT_MAX, slipstreamGameFor, slipstreamTargetTick, SS_DIST, SS_DRAFT_FULL, SS_RIVALS, SS_RUN_TICKS, SS_SLING_EACH, SS_SPEED_MAX, SS_SPEED_ZERO_AFTER, slipstreamGame, slipstreamInit, slipstreamStdParts,
```
```diff
-export const entry: StdEntry = {
+/** slipstreamRev 3, dealt before the difficulty pass (2 Jan 2027). */
+export const earlier: StdEntry = {
```

## scripts/arcade-standard/storm.ts

```diff
- * arcade-standard-check's entries for `storm` (The Storm, Joulz, Dec 2026; docs/arcade-standard/storm.md): stormRev 3, the three
- * storms (`entry`): survived 90 on a straight line, gold cells 3 each of 30, untouched 20; and stormRev 2 before it (`earlier`),
+ * arcade-standard-check's entries for `storm` (The Storm, Joulz, Dec 2026; docs/arcade-standard/storm.md): stormRev 4, the three
+ * storms (`entry`): survived 80 on a straight line, gold cells 3 each of 30, untouched 30 less 6 a hit; and stormRev 2 before it (`earlier`),
```
```diff
-const game3 = stormGameFor("normal", STORM_REV_THREE);
-/** A stormRev 3 state that lasted so many ticks in each of the three storms, one hit taken so nothing is untouched. */
+const game3 = stormGameFor("normal", STORM_REV_KINDER);
+/** A stormRev 4 state that lasted so many ticks in each of the three storms, hit often enough that nothing is untouched. */
```
```diff
-  const s = (base3 ??= stormInit(3, "normal", STORM_REV_THREE));
+  const s = (base3 ??= stormInit(3, "normal", STORM_REV_KINDER));
```
```diff
-  return { ...s, tick, ended: last ? 1 : 2, endTick: tick, hits: 1, acted: 1, lived, ...over };
+  return { ...s, tick, ended: last ? 1 : 2, endTick: tick, hits: 5, acted: 1, lived, ...over };
```
```diff
-  rev: STORM_REV_THREE,
-  before: STORM_REV_SURVIVAL,
-  parts: STORM_STD_SPEC_V3.parts,
-  spec: STORM_STD_SPEC_V3,
+  rev: STORM_REV_KINDER,
+  before: STORM_REV_THREE,
+  parts: STORM_STD_SPEC_V4.parts,
+  spec: STORM_STD_SPEC_V4,
```
```diff
-      const seed = STORM_THREE_DEAL[i]!;
-      const r = stormThreeRun(seed, "normal").result;
+      const seed = STORM_V4_DEAL[i]!;
+      const r = stormThreeRun(seed, "normal", STORM_REV_KINDER).result;
```
```diff
-    { label: "a drag and 10 s lasted in each storm", score: game3.score(three([600, 600, 600])), want: 30 },
+    { label: "a drag and 10 s lasted in each storm", score: game3.score(three([600, 600, 600])), want: 26 },
```
```diff
-    { label: "an untouched init(12)", score: game3.score(stormInit(12, "normal", STORM_REV_THREE)) },
+    { label: "an untouched init(12)", score: game3.score(stormInit(12, "normal", STORM_REV_KINDER)) },
```
```diff
-    ok(part(three([STORM_THREE_TICKS, 0, 0]), "core") === 30 && part(three([0, STORM_THREE_TICKS, 0]), "core") === 30 && part(three([900, 900, 900]), "core") === 45, "storm: 30 for each storm lasted, whichever it is");
+    ok(part(three([STORM_THREE_TICKS, 0, 0]), "core") === 26 && part(three([0, STORM_THREE_TICKS, 0]), "core") === 26 && part(three([900, 900, 900]), "core") === 40, "storm: a third of 80 for each storm lasted, whichever it is");
```
```diff
-    ok(part(three(all, { hits: 0 }), "untouched") === STORM_UNTOUCHED_MAX && part(three(all), "untouched") === 0, "storm: untouched 20 only for all three storms with no hit");
+    ok(part(three(all, { hits: 0 }), "untouched") === STORM_UNTOUCHED_MAX_V4 && part(three(all, { hits: 1 }), "untouched") === 24 && part(three(all), "untouched") === 0 && part(three([900, 900, 900], { hits: 0 }), "untouched") === 0, "storm: untouched 30 at the end of the last storm, 6 less for each hit");
```

## scripts/arcade-standard/swerve.ts

```diff
-/* ---- The space race: swerveRev 6 (31 Dec 2026), and 7 (2 Jan 2027, made readable and tuned again), on the same parts: Course 150, Time 50. ---- */
+/* ---- The space race: swerveRev 6 (31 Dec 2026), and 7 (2 Jan 2027, made readable and tuned again) and 8 (the same day, levels that really differ), on the same parts: Course 150, Time 50. ---- */
```
```diff
-  const DEAL = rev === 6 ? SWERVE_V6_DEAL : SWERVE_V7_DEAL;
+  const DEAL = rev === 6 ? SWERVE_V6_DEAL : rev === 7 ? SWERVE_V7_DEAL : SWERVE_V8_DEAL;
```
```diff
-    before: rev === 6 ? SWERVE_REV_AUTO : SWERVE_REV_RACE,
+    before: rev === 6 ? SWERVE_REV_AUTO : rev === 7 ? SWERVE_REV_RACE : 7,
```
```diff
-export const entry: StdEntry = raceEntry(7);
+export const entry: StdEntry = raceEntry(8);
```
```diff
-export const earlier: StdEntry[] = [raceEntry(6), auto, four];
+export const earlier: StdEntry[] = [raceEntry(7), raceEntry(6), auto, four];
```

## scripts/arcade-standard/tripeaks.ts

```diff
-  TP_RUN_TICKS, TP_SPEED_FULL_S, TP_SPEED_MAX, TP_V2_CLEAR_MAX, TP_V2_PAR_MAX, TP_V2_SPEED_FULL_S, TP_V2_SPEED_MAX, TP_V3_CORE_MAX, TP_V3_SPEED_MAX, tripeaksGame, tripeaksGameFor, tripeaksStdParts, summitParkGame, TP_REV_PARK, type TpState,
+  SUMMIT9_CARDS_FULL, SUMMIT9_SLACK, summitRunPay, summitSeen, TP_REV_PLAN, TP_RUN_TICKS, TP_SPEED_FULL_S, TP_SPEED_MAX, TP_V2_CLEAR_MAX, TP_V2_PAR_MAX, TP_V2_SPEED_FULL_S, TP_V2_SPEED_MAX, TP_V3_CORE_MAX, TP_V3_SPEED_MAX, tripeaksGame, tripeaksGameFor, tripeaksStdParts, summitInit, SUMMIT_LEVELS, summitParkGame, TP_REV_PARK, type TpState,
```
```diff
-const liveGame = summitParkGame("normal");
+const liveGame8 = summitParkGame("normal");
+// tripeaksRev 9 (2 Jan 2027, the difficulty pass): cards 60 (the first fifteen), long runs 80, the stock target 60.
+const liveGame = summitParkGame("normal", TP_REV_PLAN);
```
```diff
-  rev: TP_REV_PARK,
-  before: 7,
+  rev: TP_REV_PLAN,
+  before: TP_REV_PARK,
```
```diff
-      const { raw } = tripeaksFlawless(seed, 15, TP_REV_PARK);
-      const r = replayTripeaksRun(seed, raw, TP_REV_PARK);
+      const { raw } = tripeaksFlawless(seed, 15, TP_REV_PLAN);
+      const r = replayTripeaksRun(seed, raw, TP_REV_PLAN);
```
```diff
-  help: { terms: ["28", "run", "par"] },
-  core: { fullAt: 28, at: (v) => ({ ...liveGame.init(5), acted: 1, clearedCount: v, cleared: Array.from({ length: 28 }, (_, i) => (i >= 28 - v ? 1 : 0)) }), parts: (s) => tripeaksStdParts(s), finishParts: [] },
+  help: { terms: ["28", "run", "target"] },
+  core: { fullAt: SUMMIT9_CARDS_FULL, at: (v) => ({ ...liveGame.init(5), acted: 1, clearedCount: v, cleared: Array.from({ length: 28 }, (_, i) => (i >= 28 - v ? 1 : 0)) }), parts: (s) => tripeaksStdParts(s), finishParts: [] },
```
```diff
-    const at8 = (over: Partial<TpState>) => tripeaksStdParts({ ...liveGame.init(5), acted: 1, stockPar: 6, ...over })!.map((p) => p.points).join("/");
+    const at8 = (over: Partial<TpState>) => tripeaksStdParts({ ...liveGame8.init(5), acted: 1, stockPar: 6, ...over })!.map((p) => p.points).join("/");
```

## scripts/arcade-standard/vertigo.ts

```diff
- * arcade-standard-check's entry for `vertigo` (Vertigo, vertigoRev 4, the rolling race, Action; docs/arcade-standard/vertigo.md). Perfect
+ * arcade-standard-check's entry for `vertigo` (Vertigo, vertigoRev 5, the rolling race with its levels made real, Action; docs/arcade-standard/vertigo.md). Perfect
```
```diff
- * none at the 90 second buzzer. vertigoRev 1's own parts (120 / 40 / 40) and the first race's (revs 2 and 3) are still held here
+ * none at the 90 second buzzer. vertigoRev 4, the same race before, is `earlierToo`. vertigoRev 1's own parts (120 / 40 / 40) and the first race's (revs 2 and 3) are still held here
```
```diff
-export const entry: StdEntry = {
+/** The rolling race on vertigoRev 4; kept for the rounds stored on it. */
+export const earlierToo: StdEntry = {
```
```diff
-  parts: spec.parts,
-  spec,
+  parts: VG_STD_SPEC_ROLL.parts,
+  spec: VG_STD_SPEC_ROLL,
```

## scripts/arcade-standard/wavefront.ts

```diff
- * Wavefront on the arcade scoring standard (docs/arcade-standard/wavefront.md): wavRev 19 since 22 Dec 2026, linked
+ * Wavefront on the arcade scoring standard (docs/arcade-standard/wavefront.md): wavRev 20 since 2 Jan 2027, linked
```
```diff
- * (scripts/wavefront19-deal.ts), replayed by the server. Played: one drag, and a slow sweep. Idle: no input, 0.
+ * (scripts/wavefront20-deal.ts), replayed by the server. Played: one drag, and a slow sweep. Idle: no input, 0.
```
```diff
-  const game = wavefrontGameFor(WAV_REV_FLEET);
+  const game = wavefrontGameFor(WAV_REV_BUILD);
```
```diff
-  const r = replayWavefrontRun(seed, encodeWavefrontRun({ seed, claimedScore: game.score(state), events, endTick: state.tick, checkpoints } as never), WAV_REV_FLEET);
+  const r = replayWavefrontRun(seed, encodeWavefrontRun({ seed, claimedScore: game.score(state), events, endTick: state.tick, checkpoints } as never), WAV_REV_BUILD);
```
```diff
-  rev: WAV_REV_FLEET,
-  before: WAV_REV_FLEET - 1,
-  parts: FLEET_STD.parts,
-  spec: FLEET_STD,
+  rev: WAV_REV_BUILD,
+  before: WAV_REV_BUILD - 1,
+  parts: FLEET20_STD.parts,
+  spec: FLEET20_STD,
```
```diff
-      const r = replayWavefrontRun(seed, raw, WAV_REV_FLEET, level);
+      const r = replayWavefrontRun(seed, raw, WAV_REV_BUILD, level);
```

## scripts/arcade-tuning-c-check.ts

```diff
-  TILT_REV_PLATES,
```
```diff
-    ["matchup", playRevOf("matchup", generateMatchup().matchupRev), MATCHUP_REV_PAR + 10],
+    // Changed 2 Jan 2027 (matchupRev 17, the difficulty pass): PAR + 10 → PAR + 11; gemstone17-check covers it.
+    ["matchup", playRevOf("matchup", generateMatchup().matchupRev), MATCHUP_REV_PAR + 11],
```
```diff
-    ["tilt", playRevOf("tilt", generateTilt().tiltRev), TILT_REV_PLATES],
+    ["tilt", playRevOf("tilt", generateTilt().tiltRev), TILT_REV_TIMED],
```
```diff
-  ok(hasScorePart(SWING_V20_HELP.score, "Course", 110) && hasScorePart(PUZZLE_INSTRUCTIONS.swing.score, "Course", 150) && hasScorePart(PUZZLE_INSTRUCTIONS.swing.score, "Time", 50) && hasScorePart(PUZZLE_INSTRUCTIONS.inkbridge.score, "Coins potted", 60) && PUZZLE_INSTRUCTIONS.beat.score.includes(stdHelpLines(BEAT_SONG_STD)), "the \"?\" help states the parts rooms deal");
+  ok(hasScorePart(SWING_V20_HELP.score, "Course", 110) && hasScorePart(PUZZLE_INSTRUCTIONS.swing.score, "Course", 150) && hasScorePart(PUZZLE_INSTRUCTIONS.swing.score, "Time", 50) && hasScorePart(PUZZLE_INSTRUCTIONS.inkbridge.score, "Coins potted", 60) && PUZZLE_INSTRUCTIONS.beat.score.includes(stdHelpLines(BEAT_BUILD_STD)), "the \"?\" help states the parts rooms deal");
```
```diff
-  // Changed 22 Dec 2026 (routine consequence of matchupRev 16): Gems 108 → 40.
-  ok(hasScorePart(PUZZLE_INSTRUCTIONS.matchup.score, "Gems", 40) && PUZZLE_INSTRUCTIONS.matchup.how.some((h) => h.detail.includes("wait")), "the \"?\" help and intro say so");
+  // Changed 22 Dec 2026 (routine consequence of matchupRev 16): Gems 108 → 40. 2 Jan 2027 (matchupRev 17): 40 → 50.
+  ok(hasScorePart(PUZZLE_INSTRUCTIONS.matchup.score, "Gems", 50) && PUZZLE_INSTRUCTIONS.matchup.how.some((h) => h.detail.includes("wait")), "the \"?\" help and intro say so");
```

## scripts/arcade-tuning-f2-check.ts

```diff
-  const movedOn: Record<string, number> = { slice: SLICE_REV_BIG + 2 /* sliceRev 12 (3 Nov 2026, bigger food; slice-food-check) */, bubble: BUB_REV_TORPEDO + 13 /* bubbleRev 17, the earned shots; changed 2 Jan 2027 (routine consequence of bubbleRev 17); before: + 12, bubbleRev 16, coral roots; changed 22 Dec 2026 (routine consequence of bubbleRev 16); before: + 8, bubbleRev 12, the Strategy overhaul (15 Nov 2026); changed with Joe's approval (routine consequence) */, swing: SWING_REV_SPREAD + 16 /* swingRev 24, the race through the forest; changed 2 Jan 2027 (routine consequence of swingRev 24); before: + 15, swingRev 23, the swing that flows (30 Dec 2026); before: + 14, swingRev 22, the race with the bigger Captain (Changed 24 Dec 2026 (Joe's standing rule); action-hero-check); before: + 11, swingRev 19, D5's ladder (23 Nov 2026; Changed with Joe's approval, 26 Nov 2026, routine consequence of D5's swingRev 19) */, matchup: 16 /* matchupRev 16, planned refills; changed 22 Dec 2026 (routine consequence of matchupRev 16); before: 14, matchupRev 14, D6 (Normal's parts, the colours lever); Changed with Joe's approval, 27 Nov 2026 */, snip: SNIP_REV_EXPAND, cross: CROSS_REV_STD };
+  const movedOn: Record<string, number> = { slice: SLICE_REV_BIG + 2 /* sliceRev 12 (3 Nov 2026, bigger food; slice-food-check) */, bubble: BUB_REV_TORPEDO + 13 /* bubbleRev 17, the earned shots; changed 2 Jan 2027 (routine consequence of bubbleRev 17); before: + 12, bubbleRev 16, coral roots; changed 22 Dec 2026 (routine consequence of bubbleRev 16); before: + 8, bubbleRev 12, the Strategy overhaul (15 Nov 2026); changed with Joe's approval (routine consequence) */, swing: SWING_REV_SPREAD + 16 /* swingRev 24, the race through the forest; changed 2 Jan 2027 (routine consequence of swingRev 24); before: + 15, swingRev 23, the swing that flows (30 Dec 2026); before: + 14, swingRev 22, the race with the bigger Captain (Changed 24 Dec 2026 (Joe's standing rule); action-hero-check); before: + 11, swingRev 19, D5's ladder (23 Nov 2026; Changed with Joe's approval, 26 Nov 2026, routine consequence of D5's swingRev 19) */, matchup: 17 /* matchupRev 17, the difficulty pass, 2 Jan 2027 (was 16); matchupRev 16, planned refills; changed 22 Dec 2026 (routine consequence of matchupRev 16); before: 14, matchupRev 14, D6 (Normal's parts, the colours lever); Changed with Joe's approval, 27 Nov 2026 */, snip: SNIP_REV_EXPAND, cross: CROSS_REV_STD };
```

## scripts/arcade-tuning-g1-check.ts

```diff
-  ok(/data\.type === "breaker" && demo\?\.puzzle\.type === "breaker" && demo\.puzzle\.brkRev !== BRK_REV_LAUNCH\) return null/.test(src), "Breaker's demo plays only on brkRev 17 (brkRev 6, 9 to 13 and 16 before it)");
+  // Changed 2 Jan 2027 (the same): rooms deal brkRev 18 (the difficulty pass); before: BRK_REV_LAUNCH.
+  ok(/data\.type === "breaker" && demo\?\.puzzle\.type === "breaker" && demo\.puzzle\.brkRev !== BRK_REV_DRILL\) return null/.test(src), "Breaker's demo plays only on brkRev 18 (brkRev 6, 9 to 13 and 16 before it)");
```

## scripts/arcade-tuning-g2-check.ts

```diff
-  ok(playRevOf("beat", generateBeat().beatRev) === BEAT_REV_SONG, "rooms deal beatRev 16 (the song and its choices, after beatRev 13, 12, 11, 10, 9 and 6)");
+  ok(playRevOf("beat", generateBeat().beatRev) === BEAT_REV_DEALT, "rooms deal beatRev 17 (the song and its choices, after beatRev 16, 13, 12, 11, 10, 9 and 6)");
```
```diff
-      [...SAME_PLAY_DEMO_REVS.beat].sort((a, b) => a - b).join() === [BEAT_REV_SONG].join(),
-    "Tempo's demo plays only on beatRev 16 (the song and its choices; beatRev 14 and below before it)",
+      [...SAME_PLAY_DEMO_REVS.beat].sort((a, b) => a - b).join() === [BEAT_REV_DEALT].join(),
+    "Tempo's demo plays only on beatRev 17 (the song and its choices; beatRev 14 and below before it)",
```

## scripts/arcade-tuning-g3-check.ts

```diff
-  ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_CRAFT\) return null/.test(src), "Orbit's demo plays only on orbitRev 21, the stamp rooms deal"); // orbitRev 20 (the race to the sun, 22 Dec 2026) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19) // Changed under Joe's rule of 24 Dec 2026 (routine consequence of orbitRev 21, the bigger craft: the demo rule names the live stamp)
+  ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_PACED\) return null/.test(src), "Orbit's demo plays only on orbitRev 22, the stamp rooms deal"); // orbitRev 20 (the race to the sun, 22 Dec 2026) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19) // Changed under Joe's rule of 24 Dec 2026 (routine consequence of orbitRev 21, the bigger craft: the demo rule names the live stamp) // Changed 2 Jan 2027 (the difficulty pass: orbitRev 22 is the live stamp)
```

## scripts/audit/playthrough/runs.ts

```diff
-  hover: async (p, l, s) => ({ events: full((await import("../../hoverSkim-proof")).hoverSkimBestRun(s, l, p.raceBest).events) }),
+  hover: async (p, l, s) => ({ events: full((await import("../../hoverSkim-proof")).hoverSkimBestRun(s, l, p.raceBest, p.hoverRev).events) }),
```

## scripts/bastion-check.ts

```diff
-  ok((def.generate() as { bastionRev?: number }).bastionRev === 9, "the registry's practice puzzle is bastionRev 9"); // Changed with Joe's approval, 26 Nov 2026 (D5's bastionRev 5)
+  ok((def.generate() as { bastionRev?: number }).bastionRev === 10, "the registry's practice puzzle is bastionRev 10"); // Changed with Joe's approval, 26 Nov 2026 (D5's bastionRev 5)
```

## scripts/bastion-ladder-check.ts

```diff
-    // The registry's row is the dealt stamp's (bastionRev 8, 22 Dec 2026).
-    const now = VALLEY_LEVELS[level];
+    // The registry's row is the dealt stamp's (bastionRev 8, 22 Dec 2026; bastionRev 10, 2 Jan 2027).
+    const now = VALLEY_LEVELS_V10[level];
```
```diff
-    const mirror = row["roads"] === new Set(sent.flatMap((f) => f.roads)).size && row["lastWave"] === now.waves[4]!.flatMap((f) => f.kinds).length && row["tanks"] === valleyTankCount(level) && row["heavies"] === sent.flatMap((f) => f.kinds).filter((k) => k === VALLEY_HEAVY).length && row["armour"] === valleyArmour(level) && row["pace"] === now.pace && row["zoneW"] === now.zoneW && row["charge"] === now.charge;
-    ok(mirror, `${level}: the registry's row mirrors the sim's VALLEY_LEVELS (${JSON.stringify(row)})`);
+    const mirror = row["roads"] === new Set(sent.flatMap((f) => f.roads)).size && row["lastWave"] === now.waves[4]!.flatMap((f) => f.kinds).length && row["tanks"] === valleyTankCount(level, 10) && row["heavies"] === sent.flatMap((f) => f.kinds).filter((k) => k === VALLEY_HEAVY).length && row["armour"] === valleyArmour(level, 10) && row["pace"] === now.pace && row["zoneW"] === now.zoneW && row["charge"] === now.charge;
+    ok(mirror, `${level}: the registry's row mirrors the sim's VALLEY_LEVELS_V10 (${JSON.stringify(row)})`);
```
```diff
-  ok(LIVE_BANDS.bastion.rev === 9 && LIVE_BANDS.bastion.std === BASTION_STD_SPEC_V9.normal && ARCADE_STANDARD.bastion?.spec === BASTION_STD_SPEC_V9.normal && JSON.stringify(BASTION_STD_SPEC_V7.normal.parts) === JSON.stringify(BASTION_STD_SPEC_V6.normal.parts) && JSON.stringify(BASTION_STD_SPEC_V6.normal.parts) === JSON.stringify(BASTION_STD_SPEC_V5.normal.parts), "LIVE_BANDS and the standard follow bastionRev 9's Normal; bastionRev 7 keeps bastionRev 6's and 5's parts"); // Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger: the live stamp follows rev 7, rev 6's parts)
+  ok(LIVE_BANDS.bastion.rev === 10 && LIVE_BANDS.bastion.std === BASTION_STD_SPEC_V10.normal && ARCADE_STANDARD.bastion?.spec === BASTION_STD_SPEC_V10.normal && JSON.stringify(BASTION_STD_SPEC_V7.normal.parts) === JSON.stringify(BASTION_STD_SPEC_V6.normal.parts) && JSON.stringify(BASTION_STD_SPEC_V6.normal.parts) === JSON.stringify(BASTION_STD_SPEC_V5.normal.parts), "LIVE_BANDS and the standard follow bastionRev 10's Normal; bastionRev 7 keeps bastionRev 6's and 5's parts"); // Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger: the live stamp follows rev 7, rev 6's parts)
```
```diff
-ok(/bastionRev=9\b/.test(PRACTICE_STAMPS["bastion"] ?? ""), `PRACTICE_STAMPS reads bastionRev=9 (${PRACTICE_STAMPS["bastion"]})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7)
+ok(/bastionRev=10\b/.test(PRACTICE_STAMPS["bastion"] ?? ""), `PRACTICE_STAMPS reads bastionRev=10 (${PRACTICE_STAMPS["bastion"]})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps); Changed with Joe's approval, 19 Dec 2026 (bastionRev 7)
```

## scripts/bastion-valley-check.ts

```diff
-  BASTION_REV_VALLEY, ROAD_BRIDGE, ROAD_CROSS, ROAD_HILL, ROAD_WEST, VALLEY, VALLEY_BRIDGE_AT, VALLEY_JUNCTION_AT, VALLEY_KINDS, VALLEY_LENGTH, VALLEY_LEVELS, VALLEY_ROUTES,
+  BASTION_REV_VALLEY, ROAD_BRIDGE, ROAD_CROSS, ROAD_HILL, ROAD_WEST, VALLEY, VALLEY_BRIDGE_AT, VALLEY_JUNCTION_AT, VALLEY_KINDS, VALLEY_LENGTH, VALLEY_LEVELS, VALLEY_LEVELS_V10, VALLEY_ROUTES,
```
```diff
-  const set = VALLEY_LEVELS[level];
```
```diff
-  const roads = new Set(set.waves.flat().flatMap((f) => f.roads)).size;
-  const heavies = set.waves.flat().flatMap((f) => f.kinds).filter((k) => k === VALLEY_HEAVY).length;
-  const sim = { roads, tanks: valleyTankCount(level), lastWave: set.waves[4]!.flatMap((f) => f.kinds).length, armour: valleyArmour(level), heavies, pace: set.pace, zoneW: set.zoneW, charge: set.charge };
+  // The display copy is the live stamp's (bastionRev 10 since 2 Jan 2027).
+  const live = VALLEY_LEVELS_V10[level];
+  const roads = new Set(live.waves.flat().flatMap((f) => f.roads)).size;
+  const heavies = live.waves.flat().flatMap((f) => f.kinds).filter((k) => k === VALLEY_HEAVY).length;
+  const sim = { roads, tanks: valleyTankCount(level, 10), lastWave: live.waves[4]!.flatMap((f) => f.kinds).length, armour: valleyArmour(level, 10), heavies, pace: live.pace, zoneW: live.zoneW, charge: live.charge };
```

## scripts/bastion-valley-oracle.ts

```diff
-/** Shells a tank still takes (bastionRev 9: half as many through an open part). */
-const shells = (s: ValleyState, t: ValleyTank): number => (s.rev >= 9 && (isOpen(t, "tracks") || isOpen(t, "turret")) ? Math.ceil(t.hp / 2) : t.hp);
+/** Shells a tank still takes (bastionRev 9: two points a shell through an open part; 10: three). */
+const shells = (s: ValleyState, t: ValleyTank): number => (s.rev >= 9 && (isOpen(t, "tracks") || isOpen(t, "turret")) ? Math.ceil(t.hp / valleyOpenTakes(s.rev)) : t.hp);
```
```diff
-        const zone = VALLEY_LEVELS[level].zoneW;
+        const zone = valleySet(level, rev).zoneW;
```

## scripts/beat-ladder-check.ts

```diff
-const { BEAT_SONG_STD } = await import("../src/lib/arcade/beatSong");
-const { SONG_LEVELS } = await import("../src/lib/arcade/beatSongTuning");
+const { BEAT_BUILD_STD } = await import("../src/lib/arcade/beatSong");
+const { SONG17_LEVELS } = await import("../src/lib/arcade/beatSongTuning");
```
```diff
-  ok(LIVE_BANDS.beat.rev === 16 && LIVE_BANDS.beat.std === BEAT_SONG_STD && ARCADE_STANDARD.beat.spec === BEAT_SONG_STD && JSON.stringify(beat.BEAT_STD_SPEC_V14.parts) === JSON.stringify(beat.BEAT_STD_SPEC_V13.parts), "LIVE_BANDS and the standard name beatRev 16's spec; beatRev 14's are beatRev 13's parts"); // The gameplay build, 22 Dec 2026 (was beatRev 15 and its spec); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15)
+  ok(LIVE_BANDS.beat.rev === 17 && LIVE_BANDS.beat.std === BEAT_BUILD_STD && ARCADE_STANDARD.beat.spec === BEAT_BUILD_STD && JSON.stringify(beat.BEAT_STD_SPEC_V14.parts) === JSON.stringify(beat.BEAT_STD_SPEC_V13.parts), "LIVE_BANDS and the standard name beatRev 17's spec; beatRev 14's are beatRev 13's parts"); // The gameplay build, 22 Dec 2026 (was beatRev 15 and its spec); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15)
```
```diff
-  ok(liveStdHelp("beat") === stdHelp(BEAT_SONG_STD), "the live help reads beatRev 16's spec");
+  ok(liveStdHelp("beat") === stdHelp(BEAT_BUILD_STD), "the live help reads beatRev 17's spec");
```
```diff
-  ok(PRACTICE_STAMPS.beat.includes("beatRev=16"), `practice stamps read beatRev=16 (${PRACTICE_STAMPS.beat})`); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  ok(PRACTICE_STAMPS.beat.includes("beatRev=17"), `practice stamps read beatRev=17 (${PRACTICE_STAMPS.beat})`); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```
```diff
-  for (const level of OFF) ok(json(GAME_LEVELS.beat!.levels[level]!.settings) === json(SONG_LEVELS[level]), `the registry's ${level} is the sim's row`); // beatRev 16's table since 22 Dec 2026 (was BEAT_LEVELS_V13)
+  for (const level of OFF) ok(json(GAME_LEVELS.beat!.levels[level]!.settings) === json(SONG17_LEVELS[level]), `the registry's ${level} is the sim's row`); // beatRev 16's table since 22 Dec 2026 (was BEAT_LEVELS_V13)
```

## scripts/beat-song-player.ts

```diff
-export function songNotes(seed: number, level: SongLevelName, picks: readonly Pick[]): SongNotes {
-  const c = songChart(songTrackIndex(seed), level);
+export function songNotes(seed: number, level: SongLevelName, picks: readonly Pick[], rev: number = BEAT_REV_SONG): SongNotes {
+  const c = songChart(songTrackIndex(seed), level, rev);
```
```diff
-  const notes = songNotes(seed, level, picks);
+  const notes = songNotes(seed, level, picks, o.rev);
```
```diff
-    const lanes = songLanes({ track: songTrackIndex(seed), level }, t);
+    const lanes = songLanes({ track: songTrackIndex(seed), level, rev: o.rev }, t);
```
```diff
-export function runOf(seed: number, level: SongLevelName, events: ArcadeInputEvent[]): { raw: string; state: BeatState; score: number } {
-  const game = beatGameFor(BEAT_REV_SONG, level);
+export function runOf(seed: number, level: SongLevelName, events: ArcadeInputEvent[], rev: number = BEAT_REV_SONG): { raw: string; state: BeatState; score: number } {
+  const game = beatGameFor(rev, level);
```

## scripts/beat-standard-check.ts

```diff
-ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 3 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1 && BEAT_REV_STD === BEAT_REV_EASE + 1, "rooms deal beatRev 16 (the tracks and choices, 22 Dec 2026; was BEAT_REV_LANES + 2: the redesign, one above beatRev 14, beatRev 13's play with Overcharge; 13 is beatRev 12's play at Normal, D5's ladder)"); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 4 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1 && BEAT_REV_STD === BEAT_REV_EASE + 1, "rooms deal beatRev 17 (the difficulty pass, 2 Jan 2027, one above the tracks and choices; was BEAT_REV_LANES + 2: the redesign, one above beatRev 14, beatRev 13's play with Overcharge; 13 is beatRev 12's play at Normal, D5's ladder)"); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```

## scripts/beat16-check.ts

```diff
-  const { beatNotesShare } = await import("../src/lib/levels/pictures/retro-action/beat");
-  for (const level of LEVELS) assert(Math.abs(beatNotesShare(level) - (100 * totals[level]) / totals.expert) <= 1, `the ${level} picture is as busy as its charts`);
+  // The lever picture shows beatRev 17's charts since 2 Jan 2027: beat17-check.
```

## scripts/blockfall-ladder-check.ts

```diff
-  ok(LIVE_BANDS.blockfall.rev === 6 && PRACTICE_STAMPS.blockfall.includes("blockfallRev=6"), "Normal's stamp is blockfallRev 6, the cascade (LIVE_BANDS, practice stamps)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(LIVE_BANDS.blockfall.rev === 7 && PRACTICE_STAMPS.blockfall.includes("blockfallRev=7"), "Normal's stamp is blockfallRev 7, the cascade (LIVE_BANDS, practice stamps)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```
```diff
-  for (const level of OFF) ok(json(GAME_LEVELS.blockfall!.levels[level]!.settings) === json(BLOCKFALL6_LEVELS[level]), `the registry's ${level} is the sim's row`); // blockfallRev 6 (22 Dec 2026): the levels page shows the dealt revision's table
+  for (const level of OFF) ok(json(GAME_LEVELS.blockfall!.levels[level]!.settings) === json(BLOCKFALL7_LEVELS[level]), `the registry's ${level} is the sim's row`); // blockfallRev 6 (22 Dec 2026): the levels page shows the dealt revision's table
```
```diff
-    const ticks = level === "normal" ? 48 : Math.round((48 * BLOCKFALL6_LEVELS[level].gravityPct) / 100); // blockfallRev 6's table (22 Dec 2026)
-    const previews = level === "normal" ? 3 : BLOCKFALL6_LEVELS[level].previews;
+    const ticks = BLOCKFALL7_LEVELS[level].fall![0]!; // blockfallRev 7's table (2 Jan 2027)
+    const previews = level === "normal" ? 3 : BLOCKFALL7_LEVELS[level].previews;
```

## scripts/blockzone6-check.ts

```diff
-  ok(JSON.stringify(GAME_LEVELS.blockfall!.levels[level]!.settings) === JSON.stringify(BLOCKFALL6_LEVELS[level]), `${level}: the registry's row is the sim's`);
+  ok(JSON.stringify(GAME_LEVELS.blockfall!.levels[level]!.settings) === JSON.stringify(BLOCKFALL7_LEVELS[level]), `${level}: the registry's row is the sim's`);
```

## scripts/blockzone6-oracle.ts

```diff
-export function blockzone6OracleRun(seed: number, level: Level, width = 4, depth = 2): Blockzone6Oracle {
-  const game = blockfallGameFor(BLOCKFALL_REV_CASCADE, level);
+export function blockzone6OracleRun(seed: number, level: Level, width = 4, depth = 2, rev: number = BLOCKFALL_REV_CASCADE): Blockzone6Oracle {
+  const game = blockfallGameFor(rev, level);
```
```diff
-  return { events, raw, result: replayBlockfallRun(seed, raw, BLOCKFALL_REV_CASCADE, level) };
+  return { events, raw, result: replayBlockfallRun(seed, raw, rev, level) };
```

## scripts/breaker-ladder-check.ts

```diff
-  // brkRev 17 (26 Dec 2026, the last launch) is dealt now.
-  ok(LIVE_BANDS.breaker.rev === BRK_REV_LADDER + 4 && LIVE_BANDS.breaker.std?.rev === BRK_REV_LADDER + 4, "LIVE_BANDS reads brkRev 17 and its own spec");
-  ok((breakerPuzzle.generate() as any).brkRev === BRK_REV_LADDER + 4, "the practice definition deals brkRev 17");
-  ok(/breakerArtGameFor\(BRK_REV_LAUNCH\)/.test(readFileSync("src/puzzles/breaker.tsx", "utf8")), "the intro still is drawn on brkRev 17");
-  ok(/brkRev=17\b/.test(PRACTICE_STAMPS.breaker ?? ""), `the practice stamps name brkRev 17 (${PRACTICE_STAMPS.breaker})`);
+  // brkRev 18 (2 Jan 2027, the difficulty pass) is dealt now; 17 from 26 Dec 2026.
+  ok(LIVE_BANDS.breaker.rev === BRK_REV_LADDER + 5 && LIVE_BANDS.breaker.std?.rev === BRK_REV_LADDER + 5, "LIVE_BANDS reads brkRev 18 and its own spec");
+  ok((breakerPuzzle.generate() as any).brkRev === BRK_REV_LADDER + 5, "the practice definition deals brkRev 18");
+  ok(/breakerArtGameFor\(BRK_REV_DRILL\)/.test(readFileSync("src/puzzles/breaker.tsx", "utf8")), "the intro still is drawn on brkRev 18");
+  ok(/brkRev=18\b/.test(PRACTICE_STAMPS.breaker ?? ""), `the practice stamps name brkRev 18 (${PRACTICE_STAMPS.breaker})`);
```
```diff
-  // brkRev 17 (26 Dec 2026, the last launch): the help states the live lines.
-  ok(/hits you take out, up to 100/.test(help) && /charged ball, [^"]*up to 60/.test(help) && /every brick gone, up to 20/.test(help) && /by 75 s pays it all/.test(help), "the help states the live lines (100 on the hits, 60 on the charged ones, 20 for the clear, speed by 75 s)");
+  // brkRev 18 (2 Jan 2027, the difficulty pass): the help states the live lines.
+  ok(/hits you take out, up to 90/.test(help) && /charged ball, [^"]*up to 60/.test(help) && /every brick gone, up to 25/.test(help) && /by 75 s pays it all/.test(help), "the help states the live lines (90 on the hits, 60 on the charged ones, 25 for the clear, speed by 75 s)");
```
```diff
-    ok(sorted(GAME_LEVELS.breaker?.levels?.[level]?.settings) === sorted(BREAKER17_LEVELS[level]), `${level}: the registry mirrors the sim's table`);
+    ok(sorted(GAME_LEVELS.breaker?.levels?.[level]?.settings) === sorted(BREAKER18_LEVELS[level]), `${level}: the registry mirrors the sim's table`);
```

## scripts/breaker-launch-check.ts

```diff
-    const d = generateBreaker(level);
+    const d = withDealOptions({ pins: ["arcadePreDifficulty"] }, () => generateBreaker(level)); // brkRev 18 is dealt since 2 Jan 2027 (breaker18-check)
```
```diff
-for (const level of ["easy", "hard", "expert"] as const) ok(JSON.stringify(GAME_LEVELS["breaker"]!.levels[level]!.settings) === JSON.stringify(BREAKER17_LEVELS[level]), `${level}: the registry's settings are the sim's`);
+for (const level of ["easy", "hard", "expert"] as const) ok(JSON.stringify(GAME_LEVELS["breaker"]!.levels[level]!.settings) === JSON.stringify(BREAKER18_LEVELS[level]), `${level}: the registry's settings are brkRev 18's`); // brkRev 17's until 2 Jan 2027
```

## scripts/breaker-overcharge-check.ts

```diff
-// brkRev 17 (26 Dec 2026, the last launch) is the live stamp; Overcharge went with brkRev 16.
-ok(LIVE_BANDS.breaker!.rev === 17, "LIVE_BANDS lists brkRev 17");
-ok(/brkRev=17\b/.test(PRACTICE_STAMPS.breaker ?? ""), `the practice stamps follow (${PRACTICE_STAMPS.breaker})`);
+// brkRev 18 (2 Jan 2027, the difficulty pass) is the live stamp; Overcharge went with brkRev 16.
+ok(LIVE_BANDS.breaker!.rev === 18, "LIVE_BANDS lists brkRev 18");
+ok(/brkRev=18\b/.test(PRACTICE_STAMPS.breaker ?? ""), `the practice stamps follow (${PRACTICE_STAMPS.breaker})`);
```
```diff
-for (const rev of [12, 13, 14, 15, 16, 17]) {
+for (const rev of [12, 13, 14, 15, 16, 17, 18]) {
```
```diff
-  ok((acceptIntroDemo("breaker", row) !== null) === (rev === 17), `Breaker intro accepts only brkRev 17 (tested ${rev})`);
+  ok((acceptIntroDemo("breaker", row) !== null) === (rev === 18), `Breaker intro accepts only brkRev 18 (tested ${rev})`);
```
```diff
-  ok(/Bricks: [^.]*, up to 100\./.test(help.score), "the score list pays the bricks up to 100 (brkRev 17)");
+  ok(/Bricks: [^.]*, up to 90\./.test(help.score), "the score list pays the bricks up to 90 (brkRev 18)");
```

## scripts/breaker-standard-check.ts

```diff
-  BRK_V13_BAND_CURVE, BRK_V17_BAND_CURVE, // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13)
+  BRK_V13_BAND_CURVE, BRK_V18_BAND_CURVE, // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13)
```
```diff
-  // brkRev 17 (26 Dec 2026, the last launch) is the live stamp.
-  ok((breakerPuzzle.generate() as { brkRev?: number }).brkRev === 17, "practice's own generate deals brkRev 17 (brkRev 11 before the Retro overhaul)");
-  ok(LIVE_BANDS.breaker.rev === 17 && LIVE_BANDS.breaker.curve === BRK_V17_BAND_CURVE && BRK_V13_BAND_CURVE.points.at(-1) === BRK_V11_BAND_CURVE.points.at(-1), "LIVE_BANDS names brkRev 17 and its straight line");
+  // brkRev 18 (2 Jan 2027, the difficulty pass) is the live stamp.
+  ok((breakerPuzzle.generate() as { brkRev?: number }).brkRev === 18, "practice's own generate deals brkRev 18 (brkRev 11 before the Retro overhaul)");
+  ok(LIVE_BANDS.breaker.rev === 18 && LIVE_BANDS.breaker.curve === BRK_V18_BAND_CURVE && BRK_V13_BAND_CURVE.points.at(-1) === BRK_V11_BAND_CURVE.points.at(-1), "LIVE_BANDS names brkRev 18 and its straight line");
```
```diff
-  // brkRev 17 (26 Dec 2026, the last launch): the live parts, 100 / 60 / 20 / 20.
-  ok(hasScorePart(help, "Bricks", 100) && hasScorePart(help, "Charged hits", 60) && hasScorePart(help, "Wall cleared", 20) && hasScorePart(help, "Speed", 20) && help.endsWith("Total 200."), `the help states every part and the 200: ${help}`);
+  // brkRev 18 (2 Jan 2027, the difficulty pass): the live parts, 90 / 60 / 25 / 25.
+  ok(hasScorePart(help, "Bricks", 90) && hasScorePart(help, "Charged hits", 60) && hasScorePart(help, "Wall cleared", 25) && hasScorePart(help, "Speed", 25) && help.endsWith("Total 200."), `the help states every part and the 200: ${help}`);
```

## scripts/breaker16-check.ts

```diff
-    // brkRev 17's table (the registry's now) is this one with its own charge.
-    const { settle, ridePct, ...walls } = GAME_LEVELS["breaker"]!.levels[level]!.settings as unknown as (typeof BREAKER17_LEVELS)[Level];
-    ok(JSON.stringify(walls) === JSON.stringify(BREAKER16_LEVELS[level]) && !!settle && !!ridePct, `${level}: the registry's settings are the sim's, the charge aside`);
+    // brkRev 17's table is this one with its own charge (the registry shows brkRev 18's since 2 Jan 2027, breaker18-check).
+    const { settle, ridePct, ...walls } = BREAKER17_LEVELS[level];
+    ok(JSON.stringify(walls) === JSON.stringify(BREAKER16_LEVELS[level]) && !!settle && !!ridePct, `${level}: brkRev 17's settings are brkRev 16's, the charge aside`);
```

## scripts/bullseye-standard-check.ts

```diff
-ok(LIVE_BANDS.bullseye.rev === BULLSEYE_REV_TRUE && (LIVE_BANDS.bullseye as any).std === FP12_STD_SPEC && BULLSEYE_STD_SPEC.rev === BULLSEYE_REV_STD, "LIVE_BANDS lists the agreed gameplay's bullRev 12 and its spec; bullRev 9 keeps its own spec");
-ok(PUZZLE_INSTRUCTIONS.bullseye.score.includes(stdHelpLines(FP11_STD_SPEC)), "the help states the dealt stamp's standard parts");
+ok(LIVE_BANDS.bullseye.rev === BULLSEYE_REV_BUILD && (LIVE_BANDS.bullseye as any).std === FP13_STD_SPEC && BULLSEYE_STD_SPEC.rev === BULLSEYE_REV_STD, "LIVE_BANDS lists the difficulty pass's bullRev 13 and its spec; bullRev 9 keeps its own spec");
+ok(PUZZLE_INSTRUCTIONS.bullseye.score.includes(stdHelpLines(FP13_STD_SPEC)), "the help states the dealt stamp's standard parts");
```

## scripts/burst-fusion-player.ts

```diff
- * A player for Fission burstRev 18 that keeps human limits, for the proved deals (scripts/burst18-deal.ts): it starts no press
+ * A player for Fission burstRev 18 and 19 that keeps human limits, for the proved deals (scripts/burst18-deal.ts, burst19-deal.ts): it starts no press
```
```diff
- *   bun scripts/burst-fusion-player.ts <level> <count> [beam]
+ *   bun scripts/burst-fusion-player.ts <level> <count> [beam] [rev]
```
```diff
-const WALK = 4;
-const HALF = 17;
```
```diff
-const gameAt = (level: Level) => burstGameFor(BURST_REV_FUSION, level);
+const gameAt = (level: Level, rev: number) => burstGameFor(rev, level);
```
```diff
-        let n = Math.round((want - x0) / WALK);
+        let n = Math.round((want - x0) / walk);
```
```diff
-        const x = x0 + n * WALK;
-        if (Math.abs(x - want) > span || x < HALF || x > BURST_WORLD_W - HALF) continue;
+        const x = x0 + n * walk;
+        if (Math.abs(x - want) > span || x < half || x > BURST_WORLD_W - half) continue;
```
```diff
-          const first = paths[at]!.find((o) => Math.abs(o.x - x * FP) <= o.r * FP && o.y + o.r * FP >= top);
+          const first = paths[at]!.find((o) => Math.abs(o.x - x * FP) <= (o.r + beam) * FP && o.y + o.r * FP >= top);
```
```diff
-export function finishRun(seed: number, level: Level, events: readonly ArcadeInputEvent[]): FusionRun {
-  const game = gameAt(level);
+export function finishRun(seed: number, level: Level, events: readonly ArcadeInputEvent[], rev: number = BURST_REV_FUSION): FusionRun {
+  const game = gameAt(level, rev);
```
```diff
-export const serverFusion = (seed: number, level: Level, raw: string) => replayBurstRun(seed, raw, BURST_REV_FUSION, level);
+export const serverFusion = (seed: number, level: Level, raw: string, rev: number = BURST_REV_FUSION) => replayBurstRun(seed, raw, rev, level);
```
```diff
-export function playFusion(seed: number, level: Level, beam: number): FusionRun | null {
-  const game = gameAt(level);
+export function playFusion(seed: number, level: Level, beam: number, rev: number = BURST_REV_FUSION): FusionRun | null {
+  const game = gameAt(level, rev);
```
```diff
-          return finishRun(seed, level, events.reverse());
+          return finishRun(seed, level, events.reverse(), rev);
```
```diff
-    const run = playFusion(seed, level, beam);
+    const run = playFusion(seed, level, beam, rev);
```
```diff
-    const r = serverFusion(seed, level, run.raw);
+    const r = serverFusion(seed, level, run.raw, rev);
```

## scripts/burst-ladder-check.ts

```diff
-    if (level !== "normal") ok(JSON.stringify(GAME_LEVELS.burst?.levels[level]?.settings) === JSON.stringify(FUSION_LEVELS[level]), `${level}: the registry mirrors the dealt stamp's table (burstRev 18 since 22 Dec 2026)`);
+    if (level !== "normal") ok(JSON.stringify(GAME_LEVELS.burst?.levels[level]?.settings) === JSON.stringify(FUSION19_LEVELS[level]), `${level}: the registry mirrors the dealt stamp's table (burstRev 19 since 2 Jan 2027)`);
```
```diff
-    const opening = FUSION_LEVELS[level].waves[0]!.length; // burstRev 18 (22 Dec 2026)
+    const opening = FUSION19_LEVELS[level].waves[0]!.length; // burstRev 19 (2 Jan 2027; 18 since 22 Dec 2026)
```
```diff
-      const lives = FUSION_LEVELS[level].lives;
+      const lives = FUSION19_LEVELS[level].lives;
```
```diff
-    ok(burstWords(level).includes(String(burstGameFor(18, level).init(3).fu!.worth.reduce((a, b) => a + b, 0))), `${level}: the words "${burstWords(level)}" state the run's atoms`);
+    ok(burstWords(level).includes(String(burstGameFor(19, level).init(3).fu!.worth.reduce((a, b) => a + b, 0))), `${level}: the words "${burstWords(level)}" state the run's atoms`);
```

## scripts/burst-small-check.ts

```diff
-  ok(generateBurst().burstRev === BURST_REV_FUSION && (generatePuzzle("burst") as any).burstRev === BURST_REV_FUSION, "rooms deal burstRev 18 (splits, fusions and a boss)");
+  ok(generateBurst().burstRev === BURST_REV_STEPS && (generatePuzzle("burst") as any).burstRev === BURST_REV_STEPS, "rooms deal burstRev 19 (splits, fusions and a boss)");
```
```diff
-    ok(live.burstRev === BURST_REV_FUSION && live.level === level, `${level}: rooms deal the level on burstRev 18 (${live.burstRev}, ${live.level})`);
+    ok(live.burstRev === BURST_REV_STEPS && live.level === level, `${level}: rooms deal the level on burstRev 19 (${live.burstRev}, ${live.level})`);
```
```diff
-  ok(LIVE_BANDS.burst.rev === BURST_REV_FUSION && LIVE_BANDS.burst.curve === BURST_V18_BAND_CURVE && LIVE_BANDS.burst.std === BURST_FUSION_STD && LIVE_BANDS.burst.strictRev === BURST_REV_STRICT && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 18 (its own core line and parts, the same strict revision); ROUND_MAX 200");
-  ok((burstPuzzle.generate() as any).burstRev === BURST_REV_FUSION, "the practice definition deals burstRev 18");
+  ok(LIVE_BANDS.burst.rev === BURST_REV_STEPS && LIVE_BANDS.burst.curve === BURST_V19_BAND_CURVE && LIVE_BANDS.burst.std === BURST_STEPS_STD && LIVE_BANDS.burst.strictRev === BURST_REV_STRICT && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 19 (its own core line and parts, the same strict revision); ROUND_MAX 200");
+  ok((burstPuzzle.generate() as any).burstRev === BURST_REV_STEPS, "the practice definition deals burstRev 19");
```
```diff
-  ok(/game=\{burstArtGameFor\(BURST_REV_FUSION\)\}/.test(page) && /worldH=\{burstWorldHFor\(BURST_REV_FUSION\)\}/.test(page), "the intro still is drawn on burstRev 18");
-  ok(JSON.stringify(SAME_PLAY_DEMO_REVS.burst) === JSON.stringify([BURST_REV_FUSION]) && demoRevAccepted("burst", BURST_REV_FUSION) && ![BURST_REV_OVERCHARGE, BURST_REV_SMALL, BURST_REV_BIG].some((rev) => demoRevAccepted("burst", rev)), "only an intro demo recorded on burstRev 18 plays (burstRev 15, 14 and 13's stopped)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-  ok(/burstRev=18\b/.test(PRACTICE_STAMPS.burst ?? ""), `the practice stamps name burstRev 18 (${PRACTICE_STAMPS.burst})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(/game=\{burstArtGameFor\(BURST_REV_DEALT\)\}/.test(page) && /worldH=\{burstWorldHFor\(BURST_REV_DEALT\)\}/.test(page), "the intro still is drawn on burstRev 19");
+  ok(JSON.stringify(SAME_PLAY_DEMO_REVS.burst) === JSON.stringify([BURST_REV_STEPS]) && demoRevAccepted("burst", BURST_REV_STEPS) && ![BURST_REV_STEPS - 1, BURST_REV_OVERCHARGE, BURST_REV_SMALL, BURST_REV_BIG].some((rev) => demoRevAccepted("burst", rev)), "only an intro demo recorded on burstRev 19 plays (burstRev 18, 15, 14 and 13's stopped)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(/burstRev=19\b/.test(PRACTICE_STAMPS.burst ?? ""), `the practice stamps name burstRev 19 (${PRACTICE_STAMPS.burst})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

## scripts/burst-standard-check.ts

```diff
-ok(generateBurst().burstRev === 18 && (generatePuzzle("burst") as { burstRev?: number }).burstRev === 18, "rooms deal burstRev 18"); // The gameplay build, 22 Dec 2026 (was 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-ok((burstPuzzle.generate() as { burstRev?: number }).burstRev === 18, "the practice definition deals burstRev 18"); // The gameplay build, 22 Dec 2026 (was 17)
-ok(LIVE_BANDS.burst.rev === 18 && LIVE_BANDS.burst.curve === BURST_V18_BAND_CURVE && LIVE_BANDS.burst.std === BURST_FUSION_STD && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 18's core line and spec; ROUND_MAX 200"); // The gameplay build, 22 Dec 2026 (was burstRev 17 on burstRev 10's core line); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+ok(generateBurst().burstRev === 19 && (generatePuzzle("burst") as { burstRev?: number }).burstRev === 19, "rooms deal burstRev 19"); // The gameplay build, 22 Dec 2026 (was 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) // 19 since the difficulty pass, 2 Jan 2027 (was 18)
+ok((burstPuzzle.generate() as { burstRev?: number }).burstRev === 19, "the practice definition deals burstRev 19"); // The gameplay build, 22 Dec 2026 (was 17) // 19 since the difficulty pass, 2 Jan 2027 (was 18)
+ok(LIVE_BANDS.burst.rev === 19 && LIVE_BANDS.burst.curve === BURST_V19_BAND_CURVE && LIVE_BANDS.burst.std === BURST_STEPS_STD && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 19's core line and spec; ROUND_MAX 200"); // The gameplay build, 22 Dec 2026 (was burstRev 17 on burstRev 10's core line); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```
```diff
-ok(BURST_FUSION_STD.parts.every((p) => hasScorePart(help, p.label, p.max)) && help.endsWith("Total 200."), `the "?" help states the parts and that they total 200: ${help}`);
+ok(BURST_STEPS_STD.parts.every((p) => hasScorePart(help, p.label, p.max)) && help.endsWith("Total 200."), `the "?" help states the parts and that they total 200: ${help}`);
```

## scripts/burst18-check.ts

```diff
- *  1. The deal: rooms deal burstRev 18 on its proved list; the pins deal the older stamps.
+ *  1. The deal: rooms dealt burstRev 18 on its proved list; the pins deal the older stamps.
```

## scripts/card-table-foot-check.ts

```diff
-    const fc = freecellGameAt(FC_REV_COSTS, level).init(7) as FcState;
+    const fc = freecellGameAt(FC_REV_DEALT, level).init(7) as FcState;
```

## scripts/cards-board-check.ts

```diff
-  ok(puzzleTimeLimitMs(generatePuzzle("mahjong")) === 78_000, "Mahjong's mahjongRev 7 runs 75 s on a 78 s clock");
+  ok(puzzleTimeLimitMs(generatePuzzle("mahjong")) === 93_000, "Mahjong's mahjongRev 8 runs 90 s on a 93 s clock");
```

## scripts/cards-demos-check.ts

```diff
-/** The stamp each stored demo is on: rooms' own, and Thirteen's archived one. */
-const recorded = (t: string): number => CARDS_DEMO_TABLE[t] ?? CARDS_DEMO_STAMPS[t]!.rev;
+/** The stamp each stored demo is on: the one before the difficulty pass, and Thirteen's archived one. */
+const recorded = (t: string): number => CARDS_DEMO_PRE_DIFFICULTY[t] ?? CARDS_DEMO_STAMPS[t]!.rev;
```

## scripts/cards-level-text.ts

```diff
-  const fc = FC_V8_TABLE[l];
+  const fc = FC_V9_TABLE[l];
```
```diff
-    score: stdHelp(fcV8Spec(l)),
+    score: stdHelp(fcV9Spec(l)),
```
```diff
-  // mahjongRev 7 (26 Dec 2026): two bridges and 48 tiles at every level; how deep the gold-capped tiles lie, and hints on Easy alone.
+  // mahjongRev 8 (2 Jan 2027; the stacks since 26 Dec 2026): each level's clock, two bridges and 48 tiles at every level; how deep the gold-capped tiles lie, and hints on Easy alone.
```
```diff
-    goal: `Lift both bridges and clear all ${MAHJONG_TWO_TILES} tiles in ${MAHJONG_TWO_SECONDS} seconds.`,
+    goal: `Lift both bridges and clear all ${MAHJONG_TWO_TILES} tiles in ${MAHJONG_CLOCKS[l].seconds} seconds.`,
```
```diff
-    score: stdHelp(mahjongBridgeSpec(l, MAHJONG_REV_TWO)),
+    score: stdHelp(mahjongBridgeSpec(l, MAHJONG_REV_CLOCKS)),
```
```diff
-  // tripeaksRev 8 (22 Dec 2026): the park; no undo, hints or speed at any level.
+  // tripeaksRev 9 (2 Jan 2027; the park since 22 Dec 2026): no undo, hints or speed at any level.
```
```diff
-    goal: `Clear the three peaks, one up or down from the discard, in ${SUMMIT_SECONDS[l]} seconds.`,
+    goal: `Clear the three peaks, one up or down from the discard, in ${SUMMIT9_SECONDS[l]} seconds.`,
```
```diff
-      `${SUMMIT_SECONDS[l]} seconds and ${SUMMIT_DRAWS[l]} stock cards; ${l === "easy" ? "the easiest deals" : l === "hard" ? "deals with fewer ways through" : "the deals with the fewest ways through"}.`,
+      `${SUMMIT9_SECONDS[l]} seconds and ${SUMMIT_DRAWS[l]} stock cards; runs pay from ${l === "easy" ? "the third" : "the fifth"} card.`,
```
```diff
-    score: stdHelp(SUMMIT_STD_SPEC),
+    score: stdHelp(SUMMIT9_STD_SPEC),
```
```diff
-  // fiveHandsRev 5 (22 Dec 2026): the draft; the clock, the decks and Easy's marked squares.
+  // fiveHandsRev 6 (2 Jan 2027; the draft since 22 Dec 2026): the clock, the decks and Easy's marked squares.
```
```diff
-    intro: "Make poker hands in five rows, then pick a column. Up to 200.",
-    score: stdHelp(FH_STD_SPEC_V5),
+    intro: "Make poker hands in five rows, then pick a column. Finishing quickly adds more. Up to 200.",
+    score: stdHelp(FH_STD_SPEC_V6),
```

## scripts/cards-levels-check.ts

```diff
-    const fc = FC.FC_LEVEL_RULES_V6[l];
+    const fc = FC.FC_V9_TABLE[l]; // Changed 2 Jan 2027 (freecellRev 9): FC_LEVEL_RULES_V6 before
```
```diff
-    check(ms.tiles === MJ.MAHJONG_TWO_TILES && JSON.stringify(ms.dig) === JSON.stringify(mj.dig.map((d) => d[0])) && ms.quads === mj.quads && ms.bridges === MJ.MAHJONG_TWO_STACKS[0]!.rows.length && ms.seconds === MJ.MAHJONG_TWO_SECONDS && ms.speedFullS === mj.speedFullS && ms.shuffleCost === undefined, `mahjong ${l}: registry tiles, keystone depths, faces dealt four times, bridges, clock and speed match the sim; no shuffle`);
+    check(ms.tiles === MJ.MAHJONG_TWO_TILES && JSON.stringify(ms.dig) === JSON.stringify(mj.dig.map((d) => d[0])) && ms.quads === mj.quads && ms.bridges === MJ.MAHJONG_TWO_STACKS[0]!.rows.length && ms.seconds === MJ.MAHJONG_CLOCKS[l].seconds && ms.speedFullS === MJ.MAHJONG_CLOCKS[l].speedFullS && ms.shuffleCost === undefined, `mahjong ${l}: registry tiles, keystone depths, faces dealt four times, bridges, clock and speed match the sim; no shuffle`);
```
```diff
-    check(ts.glow === tp.glow && ts.wrap === tp.wrap && ts.undos === 0 && ts.hints === "none" && ts.parks === 1 && ts.seconds === TP.SUMMIT_SECONDS[l] && ts.stockTurns === TP.SUMMIT_DRAWS[l] && ts.speedFullS === undefined, `tripeaks ${l}: registry glow, wrap, park, clock and stock match the sim; no undo, hints or speed`);
+    check(ts.glow === tp.glow && ts.wrap === tp.wrap && ts.undos === 0 && ts.hints === "none" && ts.parks === 1 && ts.seconds === TP.SUMMIT9_SECONDS[l] && ts.stockTurns === TP.SUMMIT_DRAWS[l] && ts.speedFullS === undefined, `tripeaks ${l}: registry glow, wrap, park, clock and stock match the sim; no undo, hints or speed`);
```

## scripts/cards-nov7-check.ts

```diff
-  ok((generatePuzzle("freecell") as { freecellRev: number }).freecellRev === FC_REV_COSTS && (generatePuzzle("tripeaks") as { tripeaksRev: number }).tripeaksRev === TP_REV_PARK, "rooms deal freecellRev 8 and tripeaksRev 8");
+  ok((generatePuzzle("freecell") as { freecellRev: number }).freecellRev === FC_REV_REACH && (generatePuzzle("tripeaks") as { tripeaksRev: number }).tripeaksRev === TP_REV_PLAN, "rooms deal freecellRev 9 and tripeaksRev 9");
```
```diff
-  ok(LIVE_BANDS.freecell?.std === FC_STD_SPEC_V8 && LIVE_BANDS.tripeaks?.std === SUMMIT_STD_SPEC && stdSpecMax(FC_STD_SPEC_V8) === 200 && stdSpecMax(SUMMIT_STD_SPEC) === 200 && LIVE_BANDS.pyramid?.std === PY_OC_STD_SPEC && JSON.stringify(TP_OC_STD_SPEC.parts) === JSON.stringify(TP_STD_SPEC.parts) && JSON.stringify(PY_OC_STD_SPEC.parts) === JSON.stringify(PY_STD_SPEC.parts) && LIVE_BANDS.freecell?.rev === FC_REV_COSTS && LIVE_BANDS.tripeaks?.rev === TP_REV_PARK && LIVE_BANDS.pyramid?.rev === 5, "LIVE_BANDS carries the new stamps and specs"); // Changed with Joe's approval, 23 Nov 2026 (D6: Thirteen pyramidRev 4). // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamps: Free Cell freecellRev 6, Summit tripeaksRev 4; d6-normal-stamps-check proves them).
+  ok(LIVE_BANDS.freecell?.std === FC_STD_SPEC_V9 && LIVE_BANDS.tripeaks?.std === SUMMIT9_STD_SPEC && stdSpecMax(FC_STD_SPEC_V9) === 200 && stdSpecMax(SUMMIT9_STD_SPEC) === 200 && LIVE_BANDS.pyramid?.std === PY_OC_STD_SPEC && JSON.stringify(TP_OC_STD_SPEC.parts) === JSON.stringify(TP_STD_SPEC.parts) && JSON.stringify(PY_OC_STD_SPEC.parts) === JSON.stringify(PY_STD_SPEC.parts) && LIVE_BANDS.freecell?.rev === FC_REV_REACH && LIVE_BANDS.tripeaks?.rev === TP_REV_PLAN && LIVE_BANDS.pyramid?.rev === 5, "LIVE_BANDS carries the new stamps and specs"); // Changed with Joe's approval, 23 Nov 2026 (D6: Thirteen pyramidRev 4). // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamps: Free Cell freecellRev 6, Summit tripeaksRev 4; d6-normal-stamps-check proves them).
```

## scripts/cards-offline-stamps-check.ts

```diff
-  ["freecell", "freecellPreTable", "freecellRev", 8, 6],
-  ["tripeaks", "tripeaksPreTable", "tripeaksRev", 8, 5],
-  ["tripeaks", "tripeaksPreStock", "tripeaksRev", 8, 6],
-  ["mahjong", "mahjongPreTurtle", "mahjongRev", 7, 4],
-  ["freecell", "freecellPreCosts", "freecellRev", 8, 7],
-  ["tripeaks", "tripeaksPrePark", "tripeaksRev", 8, 7],
-  ["mahjong", "mahjongPreBridges", "mahjongRev", 7, 5],
-  ["mahjong", "arcadePreB", "mahjongRev", 7, 6],
+  ["freecell", "freecellPreTable", "freecellRev", 9, 6],
+  ["tripeaks", "tripeaksPreTable", "tripeaksRev", 9, 5],
+  ["tripeaks", "tripeaksPreStock", "tripeaksRev", 9, 6],
+  ["mahjong", "mahjongPreTurtle", "mahjongRev", 8, 4],
+  ["freecell", "freecellPreCosts", "freecellRev", 9, 7],
+  ["freecell", "arcadePreDifficulty", "freecellRev", 9, 8],
+  ["tripeaks", "tripeaksPrePark", "tripeaksRev", 9, 7],
+  ["tripeaks", "arcadePreDifficulty", "tripeaksRev", 9, 8],
+  ["mahjong", "mahjongPreBridges", "mahjongRev", 8, 5],
+  ["mahjong", "arcadePreB", "mahjongRev", 8, 6],
+  ["mahjong", "arcadePreDifficulty", "mahjongRev", 8, 7],
```

## scripts/cards/fiveHandsDraftBots.ts

```diff
-export function fhDraftEncode(seed: number, level: FhDraftLevel, line: FhDraftLine, gap = 24, claim?: number): string {
-  const game = fiveHandsDraftGame(level);
+export function fhDraftEncode(seed: number, level: FhDraftLevel, line: FhDraftLine, gap = 24, claim?: number, rev: number = FH_REV_DRAFT): string {
+  const game = fiveHandsDraftGame(level, rev);
```
```diff
-export function fhDraftProofRun(level: FhDraftLevel, k: number) {
+export function fhDraftProofRun(level: FhDraftLevel, k: number, rev: number = FH_REV_DRAFT) {
```
```diff
-  return replayFiveHandsRun(seed, fhDraftEncode(seed, level, line), FH_REV_DRAFT, level);
+  return replayFiveHandsRun(seed, fhDraftEncode(seed, level, line, 24, undefined, rev), rev, level);
```
```diff
-function chooseMove(s: FhState, p: FhDraftPlayer): [number, number] {
+export function fhDraftMove(s: FhState, p: FhDraftPlayer): [number, number] {
```
```diff
-    } else move = chooseMove(s, p);
+    } else move = fhDraftMove(s, p);
```

## scripts/cards/flawless.ts

```diff
-  if (rev === TP_REV_PARK) return play(game, seed, summitParkLine("normal", deal).map((a) => ({ ...summitLineAct(a), b: 0, c: 0, d: 0 })), gap, tpCheckpoint, TP_CHECKPOINT_INTERVAL, encodeTripeaksRun);
+  if (isSummitPark(rev)) return play(game, seed, summitParkLine("normal", deal, rev).map((a) => ({ ...summitLineAct(a), b: 0, c: 0, d: 0 })), gap, tpCheckpoint, TP_CHECKPOINT_INTERVAL, encodeTripeaksRun);
```

## scripts/cards/summitParkBots.ts

```diff
-export function summitPlay(level: SummitLevel, seed: number, next: (s: TpState, k: number) => { k: number; a: number } | null, gap: number): { raw: string; state: TpState } {
-  const game = summitParkGame(level);
+export function summitPlay(level: SummitLevel, seed: number, next: (s: TpState, k: number) => { k: number; a: number } | null, gap: number, rev?: number): { raw: string; state: TpState } {
+  const game = summitParkGame(level, rev);
```
```diff
-/** The stored line of a level's bank deal (scripts/fixtures/summit-park-deals.json): its par in draws, a run of ten in it. */
-export function summitParkLine(level: SummitLevel, index: number): number[] {
+/**
+ * The stored line of a level's bank deal that scores 200: tripeaksRev 8's (scripts/fixtures/summit-park-deals.json) is its par in
+ * draws with a run of ten in it, tripeaksRev 9's (summit-plan-lines.json, scripts/summit-plan-deals.ts) fills the long runs too.
+ */
+export function summitParkLine(level: SummitLevel, index: number, rev?: number): number[] {
+  if (rev === TP_REV_PLAN) {
+    const lines = JSON.parse(readFileSync(new URL("../fixtures/summit-plan-lines.json", import.meta.url), "utf8")) as Record<SummitLevel, string[]>;
+    return lines[level][index]!.split(",").map(Number);
+  }
```

## scripts/circuit3-check.ts

```diff
- *  9. the picture, the rail's two sides and the reveal.
+ *  9. the picture, the rail's two sides and the reveal;
+ * 10. the score shown while playing never falls, whatever is lost, and its last figure is the server's.
```
```diff
-  CT_BURN_DEAD_END, CT_BURN_EDGE, CT_DX, CT_DY, ctAccepts, ctExitFor, ctIndex, ctInit, ctOnBoard, ctRotate, circuitGameFor, circuitStdParts, isC3,
+  CT_BURN_DEAD_END, CT_BURN_EDGE, CT_DX, CT_DY, ctAccepts, ctExitFor, ctIndex, ctInit, ctOnBoard, ctRotate, circuitGameFor, circuitShownScore, circuitStdParts, isC3,
```

## scripts/curling-check.ts

```diff
-  ok(curlingStdParts({ ...s0, rev: 10 }) === null, "a revision past 9 has no parts"); // curlRev 8 is dealt (26 Dec 2026, Arcade B; was 8, past 7)
+  ok(curlingStdParts({ ...s0, rev: 11 }) === null, "a revision past 10 has no parts"); // curlRev 10 is dealt (2 Jan 2027, the difficulty pass; was 10, past 9)
```

## scripts/d6-cards-levels-check.ts

```diff
-    check(fcS.cells === FC.FC_LEVEL_RULES_V6[l].cells && fcS.cards === 4 * FC.FC_LEVEL_RULES_V6[l].topRank && fcS.speedFullS === FC.FC_LEVEL_RULES_V6[l].speedFullS, `freecell ${l}: the registry's cells, cards and speed match the sim`);
+    check(fcS.cells === FC.FC_V9_TABLE[l].cells && fcS.cards === 4 * FC.FC_V9_TABLE[l].topRank && fcS.speedFullS === FC.FC_V9_SPEED_S[l][0], `freecell ${l}: the registry's cells, cards and speed match the sim`);
```
```diff
-    check(tpS.seconds === TP.TP_LEVEL_RULES_V4[l].seconds && tpS.stockTurns === TP.TP_LEVEL_RULES_V4[l].stockTurns && tpS.speedFullS === undefined && tpS.glow === TP.TP_LEVEL_RULES_V4[l].glow, `tripeaks ${l}: the registry's clock, stock and glow match the sim`);
+    check(tpS.seconds === TP.SUMMIT9_SECONDS[l] && tpS.stockTurns === TP.TP_LEVEL_RULES_V4[l].stockTurns && tpS.speedFullS === undefined && tpS.glow === TP.TP_LEVEL_RULES_V4[l].glow, `tripeaks ${l}: the registry's clock, stock and glow match the sim`);
```
```diff
-    check(reg2.tiles === MJ.MAHJONG_TWO_TILES && reg2.quads === now.quads && reg2.bridges === MJ.MAHJONG_TWO_STACKS[0]!.rows.length && reg2.speedFullS === now.speedFullS && reg2.seconds === MJ.MAHJONG_TWO_SECONDS, `mahjong ${l}: the registry mirrors the sim`);
+    check(reg2.tiles === MJ.MAHJONG_TWO_TILES && reg2.quads === now.quads && reg2.bridges === MJ.MAHJONG_TWO_STACKS[0]!.rows.length && reg2.speedFullS === MJ.MAHJONG_CLOCKS[l].speedFullS && reg2.seconds === MJ.MAHJONG_CLOCKS[l].seconds, `mahjong ${l}: the registry mirrors the sim`);
```

## scripts/d6-normal-stamps-check.ts

```diff
-  ok(LIVE_BANDS.fivehands.rev === 5 && LIVE_BANDS.fivehands.std?.rev === 5, "fivehands: LIVE_BANDS lists fiveHandsRev 5 with its spec");
+  ok(LIVE_BANDS.fivehands.rev === 6 && LIVE_BANDS.fivehands.std?.rev === 6, "fivehands: LIVE_BANDS lists fiveHandsRev 6 with its spec");
```
```diff
-  ok(POOL_REV === 9 && poolFullByS(5) === 60 && POOL_FULL_BY_S_V5 === 60 && POOL_V5_SPEED_AT === 5 && poolFullByS(4) === 69, "pool: poolRev 5 (rooms deal poolRev 9 since 23 Dec 2026), Speed full by 60 s at the fifth pot (poolRev 4 keeps 69 s on the black)");
+  ok(POOL_REV === 10 && poolFullByS(5) === 60 && POOL_FULL_BY_S_V5 === 60 && POOL_V5_SPEED_AT === 5 && poolFullByS(4) === 69, "pool: poolRev 5 (rooms deal poolRev 10 since 2 Jan 2027), Speed full by 60 s at the fifth pot (poolRev 4 keeps 69 s on the black)");
```
```diff
-  ok(TILT_REV_THREE === 13 && TILT_T_MAZES === 3 && TILT_T_SPEED_FULL_S === 55 && LIVE_BANDS.tilt.rev === 15, "tilt: tiltRev 13 has three mazes, speed full by 55 s; LIVE_BANDS lists the dealt tiltRev 15");
+  ok(TILT_REV_THREE === 13 && TILT_T_MAZES === 3 && TILT_T_SPEED_FULL_S === 55 && LIVE_BANDS.tilt.rev === 16, "tilt: tiltRev 13 has three mazes, speed full by 55 s; LIVE_BANDS lists the dealt tiltRev 16");
```
```diff
-  ok(FC_REV_COSTS === 8 && FC_REV === 7 && FC_REV_PAR98 === 6, "freecell: rooms deal freecellRev 8; this section's stamp is freecellRev 6"); // Changed under Joe's rule of 24 Dec 2026 (was FC_REV === 6)
+  ok(FC_REV_REACH === 9 && FC_REV === 7 && FC_REV_PAR98 === 6, "freecell: rooms deal freecellRev 9; this section's stamp is freecellRev 6"); // Changed under Joe's rule of 24 Dec 2026 (was FC_REV === 6)
```
```diff
-  ok(LIVE_BANDS.freecell.rev === FC_REV_COSTS && LIVE_BANDS.freecell.std?.rev === FC_REV_COSTS, "freecell: LIVE_BANDS lists freecellRev 8 with its spec"); // Changed under Joe's rule of 24 Dec 2026 (freecellRev 8 is dealt; was 6)
+  ok(LIVE_BANDS.freecell.rev === FC_REV_REACH && LIVE_BANDS.freecell.std?.rev === FC_REV_REACH, "freecell: LIVE_BANDS lists freecellRev 9 with its spec"); // Changed under Joe's rule of 24 Dec 2026 (freecellRev 8 is dealt; was 6)
```
```diff
-  ok(LIVE_BANDS.tripeaks.rev === TP_REV_PARK && TP_REV_PARK === 8 && LIVE_BANDS.tripeaks.std === SUMMIT_STD_SPEC && SUMMIT_STD_SPEC.rev === TP_REV_PARK && TP_OC_STD_SPEC.rev === 5 && TP_STD_SPEC.rev === 4 && JSON.stringify(TP_OC_STD_SPEC.parts) === JSON.stringify(TP_STD_SPEC.parts), "tripeaks: LIVE_BANDS lists tripeaksRev 8 with its spec; tripeaksRev 5 keeps tripeaksRev 4's parts"); // Changed under Joe's rule of 24 Dec 2026 (tripeaksRev 8 is dealt; was 5) // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
+  ok(LIVE_BANDS.tripeaks.rev === TP_REV_PLAN && TP_REV_PLAN === 9 && LIVE_BANDS.tripeaks.std === SUMMIT9_STD_SPEC && SUMMIT9_STD_SPEC.rev === TP_REV_PLAN && TP_OC_STD_SPEC.rev === 5 && TP_STD_SPEC.rev === 4 && JSON.stringify(TP_OC_STD_SPEC.parts) === JSON.stringify(TP_STD_SPEC.parts), "tripeaks: LIVE_BANDS lists tripeaksRev 9 with its spec; tripeaksRev 5 keeps tripeaksRev 4's parts"); // Changed under Joe's rule of 24 Dec 2026 (tripeaksRev 8 is dealt; was 5) // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
```

## scripts/d6-sports-levels-check.ts

```diff
-  check(RACING_REV_DEALT === 6 && dealAt("racing", "normal", 0).racingRev === RACING_REV_5 && RACING_V5_CLEAN_FULL === 4 && RACING_V5_PACE.map((p) => p.full).join(",") === "2115,2275,1890" && RACING_V5_PACE.every((p, c) => p.full - p.zero === RACING_V4_PACE[c]!.full - RACING_V4_PACE[c]!.zero), "apex: racingPreAgreed deals racingRev 5 (rooms deal racingRev 6 since 22 Dec 2026), pace full at 2,115 / 2,275 / 1,890 (rev 4's spread), clean sectors full at 4");
+  check(RACING_REV_DEALT === 7 && dealAt("racing", "normal", 0).racingRev === RACING_REV_5 && RACING_V5_CLEAN_FULL === 4 && RACING_V5_PACE.map((p) => p.full).join(",") === "2115,2275,1890" && RACING_V5_PACE.every((p, c) => p.full - p.zero === RACING_V4_PACE[c]!.full - RACING_V4_PACE[c]!.zero), "apex: racingPreAgreed deals racingRev 5 (rooms deal racingRev 7 since 2 Jan 2027), pace full at 2,115 / 2,275 / 1,890 (rev 4's spread), clean sectors full at 4");
```

## scripts/d6-strategy-levels-check.ts

```diff
-  MATCHUP_V16_LEVELS,
-  MATCHUP_REV_REFILL,
+  MATCHUP_V17_LEVELS,
+  MATCHUP_REV_LEVELS,
```
```diff
-    const own = MATCHUP_V16_LEVELS[l];
-    check(mirror.colours === own.colours && JSON.stringify(mirror.goals) === JSON.stringify(own.ladder) && mirror.ice === own.ice && mirror.hintS === own.hintS && mirror.preview === own.preview && mirror.stones === own.stones && Object.keys(mirror).length === 6, `gemstone ${l}: the registry mirrors MATCHUP_V16_LEVELS`);
+    const own = MATCHUP_V17_LEVELS[l];
+    check(mirror.colours === own.colours && JSON.stringify(mirror.goals) === JSON.stringify(own.ladder) && mirror.ice === own.ice && mirror.hintS === own.hintS && mirror.preview === own.preview && mirror.stones === own.stones && Object.keys(mirror).length === 6, `gemstone ${l}: the registry mirrors MATCHUP_V17_LEVELS`);
```
```diff
-  pinned(pinPreD6Levels, () => check(LEVELS.every((l) => dealAt("matchup", l, 0).matchupRev === MATCHUP_REV_ICE2) && dealAt("matchup", "normal", 0).matchupRev === MATCHUP_REV_REFILL, "d6PreLevels: Gemstone's levels deal matchupRev 13, Normal matchupRev 16")); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
+  pinned(pinPreD6Levels, () => check(LEVELS.every((l) => dealAt("matchup", l, 0).matchupRev === MATCHUP_REV_ICE2) && dealAt("matchup", "normal", 0).matchupRev === MATCHUP_REV_LEVELS, "d6PreLevels: Gemstone's levels deal matchupRev 13, Normal matchupRev 17")); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
```
```diff
-    const own = tiltV15LevelSettings(l) as unknown as Record<string, unknown>; // Changed 22 Dec 2026 (routine consequence of tiltRev 15): the registry mirrors tiltRev 15's levels
+    const own = tiltV16LevelSettings(l) as unknown as Record<string, unknown>; // Changed 22 Dec 2026 (routine consequence of tiltRev 15): the registry mirrors tiltRev 15's levels
```
```diff
-    check(mirror["mazes"] === tiltV15LevelSettings(l).sizes.length && Object.keys(mirror).every((k) => k === "mazes" || JSON.stringify(mirror[k]) === JSON.stringify(own[k])) && Object.keys(own).every((k) => k in mirror), `tilt ${l}: the registry mirrors tiltV15LevelSettings`);
+    check(mirror["mazes"] === tiltV16LevelSettings(l).sizes.length && Object.keys(mirror).every((k) => k === "mazes" || JSON.stringify(mirror[k]) === JSON.stringify(own[k])) && Object.keys(own).every((k) => k in mirror), `tilt ${l}: the registry mirrors tiltV16LevelSettings`);
```

## scripts/deal-identity-check.ts

```diff
-    ok(names.size === 254, `254 era switches (${names.size})`); // 253 before preLevelPace2 (2 Jan 2027, routine consequence of paceRev 2). 252 before preLevelPace (2 Jan 2027, routine consequence of paceRev 1). 251 before roomPreDraft (2 Jan 2027, routine consequence of bans and picks in rooms). 250 before roomPreJan2Games (2 Jan 2027, rooms deal four more games). 249 before swervePreSight (2 Jan 2027, routine consequence of swerveRev 7). 248 before bubblePreShots (2 Jan 2027, routine consequence of bubbleRev 17). 247 before outpostPreValleys (2 Jan 2027, routine consequence of outpostRev 3). 246 before swingPreForest (2 Jan 2027, routine consequence of swingRev 24). 245 before skylinePreThrow (1 Jan 2027, routine consequence of skylineRev 16). 244 before slipstreamPreDive (2 Jan 2027, routine consequence of slipstreamRev 3). 237 before circuitPreSplit (1 Jan 2027). 237 before chargebankPreCatch (1 Jan 2027, routine consequence of bankRev 4). Changed 1 Jan 2027 (routine consequence of inkRev 22): 237 before inkPrePluck. 237 before senderPreVolley (1 Jan 2027, senderRev 3, approved with the build). 237 before flailPreThrow (1 Jan 2027, routine consequence of flailRev 3). 238 since 1 Jan 2027: flipPreRace (Roofbound, flipRev 19; was 237). 232 before downhillPreRace (31 Dec 2026). Changed 31 Dec 2026 (routine consequence of hoverRev 17: hoverPreSkim; was 232). Changed under Joe's rule of 24 Dec 2026 (was 106; 215 before swingPreHero, ricoPreHero and clayPreBody; 218 before orbitPreCraft; 219 before #970's roomPreJoulzFinal; 220 before #989; 221 before #990; 222 before #991; 228 before #992; 232 before swervePreRace; 232 before vertigoPreRoll; 236 before snakePreRush; 237 before dividePreCage, 1 Jan 2027)
+    ok(names.size === 259, `259 era switches (${names.size})`); // 258 before preLevelPace2 (2 Jan 2027, routine consequence of paceRev 2). 257 before vertigoPreLevels (2 Jan 2027, routine consequence of vertigoRev 5). 255 before hoverPreLevels and swervePreLevels (2 Jan 2027, routine consequence of hoverRev 18 and swerveRev 8). 253 before arcadePreDifficulty and downhillPreLevels (2 Jan 2027, routine consequence of the arcade difficulty pass and downhillRev 6). 252 before preLevelPace (2 Jan 2027, routine consequence of paceRev 1). 251 before roomPreDraft (2 Jan 2027, routine consequence of bans and picks in rooms). 250 before roomPreJan2Games (2 Jan 2027, rooms deal four more games). 249 before swervePreSight (2 Jan 2027, routine consequence of swerveRev 7). 248 before bubblePreShots (2 Jan 2027, routine consequence of bubbleRev 17). 247 before outpostPreValleys (2 Jan 2027, routine consequence of outpostRev 3). 246 before swingPreForest (2 Jan 2027, routine consequence of swingRev 24). 245 before skylinePreThrow (1 Jan 2027, routine consequence of skylineRev 16). 244 before slipstreamPreDive (2 Jan 2027, routine consequence of slipstreamRev 3). 237 before circuitPreSplit (1 Jan 2027). 237 before chargebankPreCatch (1 Jan 2027, routine consequence of bankRev 4). Changed 1 Jan 2027 (routine consequence of inkRev 22): 237 before inkPrePluck. 237 before senderPreVolley (1 Jan 2027, senderRev 3, approved with the build). 237 before flailPreThrow (1 Jan 2027, routine consequence of flailRev 3). 238 since 1 Jan 2027: flipPreRace (Roofbound, flipRev 19; was 237). 232 before downhillPreRace (31 Dec 2026). Changed 31 Dec 2026 (routine consequence of hoverRev 17: hoverPreSkim; was 232). Changed under Joe's rule of 24 Dec 2026 (was 106; 215 before swingPreHero, ricoPreHero and clayPreBody; 218 before orbitPreCraft; 219 before #970's roomPreJoulzFinal; 220 before #989; 221 before #990; 222 before #991; 228 before #992; 232 before swervePreRace; 232 before vertigoPreRoll; 236 before snakePreRush; 237 before dividePreCage, 1 Jan 2027)
```

## scripts/deal-identity-lib.ts

```diff
-export const POST_RECORDING_PINS: readonly DealPin[] = ["preLevelPace", "preLevelPace2", "flipPreRace", "minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge", "ricoPreOvercharge", "bastionPreOvercharge", "orbitPreOvercharge", "bubblePreOvercharge", "balltrackPreOvercharge", "mahjongPreOvercharge", "tripeaksPreOvercharge", "pyramidPreOvercharge", "clayPreOvercharge", "whackPreOvercharge", "rallyPreRedesign", "beatPreRedesign", "orbitPreChase", "tiltPreLean", "bastionPreBig", "alleyRollPreComeback", "binTossPreComeback", "bullseyePreComeback", "swervePreComeback", "balltrackPreLogic", "ringsPreGears", "freekickPreV8", "homerunPreV7", "minigolfPreSig", "poolPreZones", "poolPreBigBall", "curlingPreRedesign", "preAttentionPlay", "preNumberDec22", "preWordPlay", "speedPreAgreed", "prePatternDec22", "queensPreAgreed", "roundtripPreAgreed", "codebreakerPreAgreed", "towerPreAgreed", "fillominoPreAgreed", "fencesPreAgreed", "tubesPreAgreed", "floodPreAgreed", "balltrackPreAgreed", "rummyPrePar", "fivehandsPreDraft", "freecellPreCosts", "tripeaksPrePark", "mahjongPreBridges", "matchupPreRefill", "bubblePreRoots", "inkPreFlex", "tiltPrePlates", "outpostPreCrossing", "goldrushPreDepot", "touchdownPreOneTank", "blockfallPreCascade", "breakerPreCharge", "hoverPreRace", "sportsPreGameplay", "puckrushPreAgreed", "racingPreAgreed", "slipstreamPreAgreed", "swervePreLance", "vertigoPreRace", "shiftPreHeist", "skylinePrePairs", "bastionPreValley", "ricoPreRace", "flipPreCave", "orbitPreRace", "swingPreRace", "preLogicDec22", "burstPreFusion", "pinballPreCalls", "beatPreSong", "crossPreCargo", "homerunPreV8", "minigolfPreAgreed", "poolPreAgreed", "joulzPreDec22", "snakePreLoops", "rallyPreAttack", "wavPreFleet", "pinballPreTall", "goldrushPreDeep", "vertigoPreDrag", "pinballPrePlunger", "puckrushPreStick", "homerunPreSwipe", "minigolfPreClub", "poolPreCue", "sportsPreControls", "swingPreHero", "ricoPreHero", "clayPreBody", "strategyPreVisual", "strategyPreRedesign", "burstPreRedesign", "burstPreDirectional", "wavPreRedesign", "crossPreFast", "crossPreRedesign", "freecellPreTable", "tripeaksPreTable", "tripeaksPreStock", "mahjongPreTurtle", "preAttentionRedesign", "swingPreLight", "ricoPreVines", "ricoPreGestures", "skylinePreGold", "flipPreCorridor", "hoverPreZoom", "breakerPreSmooth", "blockfallPreChain", "prePatternDec14", "preNumberRedesign", "speedPreRedesign", "preWordRedesign", "preRegionsGiven", "preTowerScatter", "floodPreWide", "preLogicDeadline", "preKiller", "orbitPreCraft", "roomPreJoulzFinal", "prePuzzlesA", "prePuzzlesB", "flipPrePairs", "swervePreAuto", "stormPreThree", "reactorPreBet", "crossPreTimetable", "breakerPreLaunch", "arcadePreB", "actionPreFeel", "sportsPreFeel", "newGamesPrePolish", "swervePreRace", "vertigoPreRoll", "hoverPreSkim", "downhillPreRace", "snakePreRush", "dividePreCage", "circuitPreSplit", "chargebankPreCatch", "inkPrePluck", "senderPreVolley", "flailPreThrow", "slipstreamPreDive", "skylinePreThrow", "swingPreForest", "outpostPreValleys", "bubblePreShots", "swervePreSight", "roomPreJan2Games", "roomPreDraft"]; // "senderPreVolley" appended, 1 Jan 2027 (Return to Sender senderRev 3 is newer than the recording); Changed 22 Dec 2026 (routine consequence of matchupRev 16) (matchupPreRefill, appended); // "preAttentionPlay" appended, 22 Dec 2026 (the Attention gameplay build is newer than the recording); Changed 22 Dec 2026 (listed for Joe in the PR; the agreed gameplay decisions, puckRev 2) (puckrushPreAgreed, appended); Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (the two, appended); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
+export const POST_RECORDING_PINS: readonly DealPin[] = ["swervePreLevels", "arcadePreDifficulty", "downhillPreLevels", "hoverPreLevels", "vertigoPreLevels", "preLevelPace", "preLevelPace2", "flipPreRace", "minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge", "ricoPreOvercharge", "bastionPreOvercharge", "orbitPreOvercharge", "bubblePreOvercharge", "balltrackPreOvercharge", "mahjongPreOvercharge", "tripeaksPreOvercharge", "pyramidPreOvercharge", "clayPreOvercharge", "whackPreOvercharge", "rallyPreRedesign", "beatPreRedesign", "orbitPreChase", "tiltPreLean", "bastionPreBig", "alleyRollPreComeback", "binTossPreComeback", "bullseyePreComeback", "swervePreComeback", "balltrackPreLogic", "ringsPreGears", "freekickPreV8", "homerunPreV7", "minigolfPreSig", "poolPreZones", "poolPreBigBall", "curlingPreRedesign", "preAttentionPlay", "preNumberDec22", "preWordPlay", "speedPreAgreed", "prePatternDec22", "queensPreAgreed", "roundtripPreAgreed", "codebreakerPreAgreed", "towerPreAgreed", "fillominoPreAgreed", "fencesPreAgreed", "tubesPreAgreed", "floodPreAgreed", "balltrackPreAgreed", "rummyPrePar", "fivehandsPreDraft", "freecellPreCosts", "tripeaksPrePark", "mahjongPreBridges", "matchupPreRefill", "bubblePreRoots", "inkPreFlex", "tiltPrePlates", "outpostPreCrossing", "goldrushPreDepot", "touchdownPreOneTank", "blockfallPreCascade", "breakerPreCharge", "hoverPreRace", "sportsPreGameplay", "puckrushPreAgreed", "racingPreAgreed", "slipstreamPreAgreed", "swervePreLance", "vertigoPreRace", "shiftPreHeist", "skylinePrePairs", "bastionPreValley", "ricoPreRace", "flipPreCave", "orbitPreRace", "swingPreRace", "preLogicDec22", "burstPreFusion", "pinballPreCalls", "beatPreSong", "crossPreCargo", "homerunPreV8", "minigolfPreAgreed", "poolPreAgreed", "joulzPreDec22", "snakePreLoops", "rallyPreAttack", "wavPreFleet", "pinballPreTall", "goldrushPreDeep", "vertigoPreDrag", "pinballPrePlunger", "puckrushPreStick", "homerunPreSwipe", "minigolfPreClub", "poolPreCue", "sportsPreControls", "swingPreHero", "ricoPreHero", "clayPreBody", "strategyPreVisual", "strategyPreRedesign", "burstPreRedesign", "burstPreDirectional", "wavPreRedesign", "crossPreFast", "crossPreRedesign", "freecellPreTable", "tripeaksPreTable", "tripeaksPreStock", "mahjongPreTurtle", "preAttentionRedesign", "swingPreLight", "ricoPreVines", "ricoPreGestures", "skylinePreGold", "flipPreCorridor", "hoverPreZoom", "breakerPreSmooth", "blockfallPreChain", "prePatternDec14", "preNumberRedesign", "speedPreRedesign", "preWordRedesign", "preRegionsGiven", "preTowerScatter", "floodPreWide", "preLogicDeadline", "preKiller", "orbitPreCraft", "roomPreJoulzFinal", "prePuzzlesA", "prePuzzlesB", "flipPrePairs", "swervePreAuto", "stormPreThree", "reactorPreBet", "crossPreTimetable", "breakerPreLaunch", "arcadePreB", "actionPreFeel", "sportsPreFeel", "newGamesPrePolish", "swervePreRace", "vertigoPreRoll", "hoverPreSkim", "downhillPreRace", "snakePreRush", "dividePreCage", "circuitPreSplit", "chargebankPreCatch", "inkPrePluck", "senderPreVolley", "flailPreThrow", "slipstreamPreDive", "skylinePreThrow", "swingPreForest", "outpostPreValleys", "bubblePreShots", "swervePreSight", "roomPreJan2Games", "roomPreDraft"]; // "senderPreVolley" appended, 1 Jan 2027 (Return to Sender senderRev 3 is newer than the recording); Changed 22 Dec 2026 (routine consequence of matchupRev 16) (matchupPreRefill, appended); // "preAttentionPlay" appended, 22 Dec 2026 (the Attention gameplay build is newer than the recording); Changed 22 Dec 2026 (listed for Joe in the PR; the agreed gameplay decisions, puckRev 2) (puckrushPreAgreed, appended); Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (the two, appended); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
```
```diff
-  return withPostRecordingPins(() => roomDigestsNow(seeds), ["preLevelPace", "preLevelPace2", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "flipPreGrace", "orbitPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "minigolfPreCourse", "sportsPreOverhaul", "preD3Speed", "preD3Maze", "preWordStar", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "mahjongPreOvercharge", "preAttentionPlay", "actionPreFeel", "sportsPreFeel", "downhillPreRace", "inkPrePluck", "slipstreamPreDive", "skylinePreThrow", "outpostPreValleys", "roomPreJan2Games"]); // "downhillPreRace" appended, 31 Dec 2026 (Downhill's race: room 11 deals Downhill); // "preAttentionPlay" appended, 22 Dec 2026 (the Attention gameplay build); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (mahjongPreOvercharge appended: room 19 deals Mahjong); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's)
+  return withPostRecordingPins(() => roomDigestsNow(seeds), ["arcadePreDifficulty", "preLevelPace", "preLevelPace2", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "flipPreGrace", "orbitPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "minigolfPreCourse", "sportsPreOverhaul", "preD3Speed", "preD3Maze", "preWordStar", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "mahjongPreOvercharge", "preAttentionPlay", "actionPreFeel", "sportsPreFeel", "downhillPreRace", "inkPrePluck", "slipstreamPreDive", "skylinePreThrow", "outpostPreValleys", "roomPreJan2Games"]); // "downhillPreRace" appended, 31 Dec 2026 (Downhill's race: room 11 deals Downhill); // "preAttentionPlay" appended, 22 Dec 2026 (the Attention gameplay build); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (mahjongPreOvercharge appended: room 19 deals Mahjong); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's)
```

## scripts/downhill-check.ts

```diff
-    downhillDealOf(n) === n && downhillDealOf(h) === h && downhillDealOf({ ...n, type: "storm" }) === null && downhillDealOf({ ...n, downhillRev: 6 }) === null && downhillDealOf({ ...n, level: "silly" }) === null && downhillDealOf(null) === null,
+    downhillDealOf(n) === n && downhillDealOf(h) === h && downhillDealOf({ ...n, type: "storm" }) === null && downhillDealOf({ ...n, downhillRev: 7 }) === null && downhillDealOf({ ...n, level: "silly" }) === null && downhillDealOf(null) === null,
```
```diff
-  for (const l of ["easy", "hard", "expert"] as const) ok(JSON.stringify(reg[l]?.settings) === JSON.stringify(DOWNHILL_LEVELS_V5[l]), `levels: gameLevels.ts's ${l} mirrors DOWNHILL_LEVELS_V5`);
+  for (const l of ["easy", "hard", "expert"] as const) ok(JSON.stringify(reg[l]?.settings) === JSON.stringify(DOWNHILL_LEVELS_V6[l]), `levels: gameLevels.ts's ${l} mirrors DOWNHILL_LEVELS_V6`);
```

## scripts/downhill-looks-check.ts

```diff
-const RACE_DEAL = Object.fromEntries(LEVELS.map((l) => [l, DOWNHILL5_DEAL[l].slice(0, 1).map((r) => r[0]!)])) as unknown as typeof DOWNHILL4_DEAL;
+const raceDeal = (deal: typeof DOWNHILL5_DEAL) => Object.fromEntries(LEVELS.map((l) => [l, deal[l].slice(0, 1).map((r) => r[0]!)])) as unknown as typeof DOWNHILL4_DEAL;
```
```diff
-for (const [rev, deal] of [[3, DOWNHILL3_DEAL], [4, DOWNHILL4_DEAL], [5, RACE_DEAL]] as const) for (const level of LEVELS) {
+for (const [rev, deal] of [[3, DOWNHILL3_DEAL], [4, DOWNHILL4_DEAL], [5, raceDeal(DOWNHILL5_DEAL)], [6, raceDeal(DOWNHILL6_DEAL)]] as const) for (const level of LEVELS) {
```

## scripts/downhill-race-check.ts

```diff
- * downhill-race-check: Downhill's race, downhillRev 5 (31 Dec 2026; scripts/downhill-race/proof.ts).
+ * downhill-race-check: Downhill's race as rooms deal it, downhillRev 6 (2 Jan 2027: its levels made real), and with --rev=5 as first built
+ * (31 Dec 2026; scripts/downhill-race/proof.ts).
```
```diff
- *  1. Rooms deal the race at every level from the proved deal, the same for the same room; with the downhillPreRace era pin, downhillRev 4.
+ *  1. Rooms deal the race at every level from the proved deal, the same for the same room; with the era pin of the stamp before, that stamp.
```
```diff
- *   bun scripts/downhill-race-check.ts [--level=<level>]
+ *   bun scripts/downhill-race-check.ts [--level=<level>] [--rev=5]
```
```diff
-  ok(puzzle.downhillRev === 5 && (puzzle.level ?? "normal") === level, `rooms deal downhillRev 5 at ${level} (got ${puzzle.downhillRev}, ${puzzle.level ?? "normal"})`);
-  ok(all.length >= 50 && new Set(all).size === all.length && all.includes(puzzle.seed) && JSON.stringify(puzzle.parAt) === JSON.stringify(parAtOf(level, puzzle.seed)), `${level}'s mountain and its par come from its proved deal of ${all.length}`);
-  setDealPin("downhillPreRace", true);
+  ok(puzzle.downhillRev === rev && (puzzle.level ?? "normal") === level, `rooms deal downhillRev ${rev} at ${level} (got ${puzzle.downhillRev}, ${puzzle.level ?? "normal"})`);
+  ok(all.length >= 50 && new Set(all).size === all.length && all.includes(puzzle.seed) && JSON.stringify(puzzle.parAt) === JSON.stringify(parAtOf(level, puzzle.seed, rev)), `${level}'s mountain and its par come from its proved deal of ${all.length}`);
+  setDealPin(eraPin, true);
```
```diff
-  setDealPin("downhillPreRace", false);
-  ok(before.downhillRev === 4 && before.parAt === undefined, `with the era pin, ${level} deals downhillRev 4 (got ${before.downhillRev})`);
+  setDealPin(eraPin, false);
+  ok(before.downhillRev === was && (was === 5 ? before.parAt?.length > 0 : before.parAt === undefined), `with the era pin, ${level} deals downhillRev ${was} (got ${before.downhillRev})`);
```
```diff
-  const cuts = [all[0]!, all[all.length >> 1]!].map((seed) => worstSaving(level, seed, bestTrail(level, seed)));
+  const cuts = [all[0]!, all[all.length >> 1]!].map((seed) => worstSaving(level, seed, bestTrail(level, seed, rev), 3, rev));
```
```diff
-ok(band?.field === p.field && band.rev === p.rev && band.std === p.spec, "the live band reads the new stamp and spec");
-ok((ARCADE_STANDARD as any).downhill?.spec === p.spec, "the arcade standard's registry holds the new spec");
+ok(band?.field === proof.field && band.rev === proof.rev && band.std === proof.spec, "the live band reads the new stamp and spec");
+ok((ARCADE_STANDARD as any).downhill?.spec === proof.spec, "the arcade standard's registry holds the new spec");
```
```diff
-for (const level of ["easy", "hard", "expert"] as const) ok(JSON.stringify((GAME_LEVELS as any).downhill?.levels?.[level]?.settings) === JSON.stringify(p.levels![level]), `gameLevels mirrors the sim's ${level} settings`);
+for (const level of ["easy", "hard", "expert"] as const) if (rev === 6) ok(JSON.stringify((GAME_LEVELS as any).downhill?.levels?.[level]?.settings) === JSON.stringify(p.levels![level]), `gameLevels mirrors the sim's ${level} settings`);
```

## scripts/downhill-race-deal.ts

```diff
- * Downhill's proved deal on the race (downhillRev 5, 31 Dec 2026; docs/arcade-standard/downhill.md). On each candidate seed the best run search
+ * Downhill's proved deal on the race (downhillRev 6, 2 Jan 2027; docs/arcade-standard/downhill.md). On each candidate seed the best run search
```
```diff
- * downhill-race-check replays every dealt seed's best run (scripts/fixtures/downhill-v5-best.json.gz) through the server's grade.
+ * downhill-race-check replays every dealt seed's best run (scripts/fixtures/downhill-v6-best.json.gz) through the server's grade.
+ * (downhillRev 5's deal and runs, downhillDealV5.server.ts and downhill-v5-best.json.gz, were written by this script on 31 Dec 2026 and are never rebuilt.)
```
```diff
-export const BAND: Readonly<Record<Level, readonly [number, number]>> = { easy: [3960, 4320], normal: [3900, 4170], hard: [3900, 4170], expert: [3960, 4320] };
+export const BAND: Readonly<Record<Level, readonly [number, number]>> = { easy: [3960, 4260], normal: [4180, 4500], hard: [4360, 4680], expert: [4660, 5060] };
```
```diff
-export function answerOf(level: Level, seed: number, parAt: readonly number[], events: readonly ArcadeInputEvent[]): string {
-  const game = downhillGameFor(level, 5, parAt), at = new Map(events.map((e) => [e.t, e])), cps: string[] = [];
+export function answerOf(level: Level, seed: number, parAt: readonly number[], events: readonly ArcadeInputEvent[], rev: 5 | 6 = 6): string {
+  const game = downhillGameFor(level, rev, parAt), at = new Map(events.map((e) => [e.t, e])), cps: string[] = [];
```
```diff
-    const run = bestRun(downhillRaceDeal(seed, level), { beam: 260 });
+    const run = bestRun(downhillRaceDeal(seed, level, 6), { beam: 260 });
```
```diff
-    const parAt = parOf(run.splits, run.time), r = replayDownhillRun(seed, answerOf(level, seed, parAt, run.events), level, 5, parAt);
-    appendFileSync(out, `${JSON.stringify({ level, seed, time: run.time, parAt, events: encodeInputEvents(run.events), score: r.flagged ? -1 : r.score } satisfies Row)}\n`);
+    const parAt = parOf(run.splits, run.time), r = replayDownhillRun(seed, answerOf(level, seed, parAt, run.events), level, 6, parAt);
+    const row: Row = { level, seed, time: run.time, parAt, events: encodeInputEvents(run.events), score: r.flagged ? -1 : r.score };
+    if (inBand(row)) row.saves = Math.round(worstSaving(level, seed, trailOf(level, seed, parAt, run.events), 5).s);
+    appendFileSync(out, `${JSON.stringify(row)}\n`);
```
```diff
-  writeFileSync(new URL("../src/lib/duel/downhillDealV5.server.ts", import.meta.url), `/**
- * Downhill's proved deal on downhillRev 5 (the race, 31 Dec 2026; built by \`bun scripts/downhill-race-deal.ts\`, do not edit): for each level, the
+  writeFileSync(new URL("../src/lib/duel/downhillDealV6.server.ts", import.meta.url), `/**
+ * Downhill's proved deal on downhillRev 6 (the race with its levels made steps, 2 Jan 2027; built by \`bun scripts/downhill-race-deal.ts\`, do not edit): for each level, the
```
```diff
- * is the finish). Kept: ${notes.join(", ")}. The best runs themselves are in scripts/fixtures/downhill-v5-best.json.gz.
+ * is the finish). Kept: ${notes.join(", ")}. The best runs themselves are in scripts/fixtures/downhill-v6-best.json.gz.
```
```diff
-export const DOWNHILL5_DEAL: Readonly<Record<"easy" | "normal" | "hard" | "expert", readonly (readonly number[])[]>> = {
+export const DOWNHILL6_DEAL: Readonly<Record<"easy" | "normal" | "hard" | "expert", readonly (readonly number[])[]>> = {
```
```diff
-export function downhill5DealRow(level: "easy" | "normal" | "hard" | "expert", roomSeed: number): readonly number[] {
-  const deal = DOWNHILL5_DEAL[level];
+export function downhill6DealRow(level: "easy" | "normal" | "hard" | "expert", roomSeed: number): readonly number[] {
+  const deal = DOWNHILL6_DEAL[level];
```
```diff
-  writeFileSync(new URL("./fixtures/downhill-v5-best.json.gz", import.meta.url), gzipSync(JSON.stringify(best), { level: 9 }));
+  writeFileSync(new URL("./fixtures/downhill-v6-best.json.gz", import.meta.url), gzipSync(JSON.stringify(best), { level: 9 }));
```

## scripts/downhill-race-legacy-lib.ts

```diff
- * before the race (downhillRev 5, 31 Dec 2026), its input log, all the server's own grading gave it, and hashes of its dealt course, of
+ * before the race (downhillRev 5, 31 Dec 2026), or on the race as first built (downhill-steps-legacy-check), its input log, all the server's own grading gave it, and hashes of its dealt course, of
```
```diff
-  const game = downhillGameFor(p.level ?? "normal", p.downhillRev);
+  const game = downhillGameFor(p.level ?? "normal", p.downhillRev, p.parAt);
```

## scripts/downhill-race-players.ts

```diff
-  const level = arg("level", "normal") as Level, n = Number(arg("deals", "4")), from = Number(arg("from", "0")), who = arg("who", "best,master,good,beginner").split(","), quiet = process.argv.includes("--quiet");
+  const level = arg("level", "normal") as Level, rev = Number(arg("rev", "6")) as 5 | 6, n = Number(arg("deals", "4")), from = Number(arg("from", "0")), who = arg("who", "best,master,good,beginner").split(","), quiet = process.argv.includes("--quiet");
```
```diff
-  const deal = process.argv.includes("--dealt") ? (await import("../src/lib/duel/downhillDealV5.server")).DOWNHILL5_DEAL[level] : null, seedAt = (k: number) => deal?.[k]?.[0] ?? 1000 + k * 7919;
+  const deal = process.argv.includes("--dealt") ? rev === 5 ? (await import("../src/lib/duel/downhillDealV5.server")).DOWNHILL5_DEAL[level] : (await import("../src/lib/duel/downhillDealV6.server")).DOWNHILL6_DEAL[level] : null, seedAt = (k: number) => deal?.[k]?.[0] ?? 1000 + k * 7919;
```
```diff
-    const p = downhillRaceDeal(seedAt(k), level);
+    const p = downhillRaceDeal(seedAt(k), level, rev);
```
```diff
-    const home = runs.filter((r) => r.home).map((r) => 90 - r.time / 60).sort((a, b) => a - b), far = runs.map((r, i) => (r.home ? 2 : r.end.y / 256 / downhillRaceDeal(seedAt(from + i), level).finish)).filter((v) => v < 2), mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
-    if (process.argv.includes("--rows")) for (const [i, run] of runs.entries()) console.log(`# ${JSON.stringify({ level, who: w, deal: from + i, spare: run.home ? +(90 - run.time / 60).toFixed(2) : null, far: run.home ? 1 : +(run.end.y / 256 / downhillRaceDeal(seedAt(from + i), level).finish).toFixed(3), missed: run.end.missed, falls: run.end.falls, skids: run.end.skids })}`);
+    const home = runs.filter((r) => r.home).map((r) => 90 - r.time / 60).sort((a, b) => a - b), far = runs.map((r, i) => (r.home ? 2 : r.end.y / 256 / downhillRaceDeal(seedAt(from + i), level, rev).finish)).filter((v) => v < 2), mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
+    if (process.argv.includes("--rows")) for (const [i, run] of runs.entries()) console.log(`# ${JSON.stringify({ level, who: w, deal: from + i, spare: run.home ? +(90 - run.time / 60).toFixed(2) : null, far: run.home ? 1 : +(run.end.y / 256 / downhillRaceDeal(seedAt(from + i), level, rev).finish).toFixed(3), missed: run.end.missed, falls: run.end.falls, skids: run.end.skids })}`);
```

## scripts/downhill-race/proof.ts

```diff
- * Downhill, downhillRev 5: the race (31 Dec 2026; docs/build-dec-2026/races-final-dec31.md, docs/arcade-standard/downhill.md). The same shape
- * as the other Sports proofs (scripts/sports-gameplay/proof.ts); its flawless run on a dealt seed is the stored best run
- * (scripts/fixtures/downhill-v5-best.json.gz, found by downhill-race-deal.ts).
+ * Downhill's race (31 Dec 2026; docs/build-dec-2026/races-final-dec31.md, docs/arcade-standard/downhill.md): downhillRev 6, its levels made steps
+ * (2 Jan 2027), and downhillRev 5, as it was first built. The same shape as the other Sports proofs (scripts/sports-gameplay/proof.ts); its
+ * flawless run on a dealt seed is the stored best run (scripts/fixtures/downhill-v6-best.json.gz and downhill-v5-best.json.gz, found by downhill-race-deal.ts).
```
```diff
-  DH_CHECKPOINT_INTERVAL, DH_CHECKPOINT_KEYS, DH_INPUT_ACT, DH_INPUT_LEAN, DH_STAND, DH_TUCK, DOWNHILL_REV, DOWNHILL_STD_SPEC, downhillCheckpoint, downhillGameFor, downhillScore, downhillStdParts, downhillTime, downhillWorld,
+  DH_CHECKPOINT_INTERVAL, DH_CHECKPOINT_KEYS, DH_INPUT_ACT, DH_INPUT_LEAN, DH_STAND, DH_TUCK, DOWNHILL_REV, DOWNHILL_REV_V5, DOWNHILL_STD_SPEC, DOWNHILL_STD_SPEC_V5, downhillCheckpoint, downhillGameFor, downhillScore, downhillStdParts, downhillTime, downhillWorld,
```
```diff
-  DOWNHILL_LEVELS_V5, DR_BLOCK_GAIN, DR_EV, DR_HOLDS, DR_HUT, DR_MISS_TICKS, DR_MS, DR_RUN_TICKS, DR_VILLAGE, downhillIslandAt, downhillRaceDeal, skiCos, skiSin, skiStart, skiTick, type DownhillRacePlan, type SkiBody,
+  DOWNHILL_LEVELS_V5, DOWNHILL_LEVELS_V6, DR_BLOCK_GAIN, DR_EV, DR_HOLDS, DR_HUT, DR_MISS_TICKS, DR_MS, DR_RUN_TICKS, DR_VILLAGE, downhillIslandAt, downhillRaceDeal, skiCos, skiSin, skiStart, skiTick, type DownhillRacePlan, type SkiBody,
```
```diff
-const best = JSON.parse(gunzipSync(readFileSync(new URL("../fixtures/downhill-v5-best.json.gz", import.meta.url))).toString()) as Record<Level, Record<string, string>>;
-export const parAtOf = (level: Level, seed: number): number[] => DOWNHILL5_DEAL[level].find((r) => r[0] === seed)!.slice(1);
+export type RaceRev = 5 | 6;
+export const DEAL_OF = { 5: DOWNHILL5_DEAL, 6: DOWNHILL6_DEAL } as const;
+type Best = Record<Level, Record<string, string>>;
+const kept: Partial<Record<RaceRev, Best>> = {};
+const best = (rev: RaceRev): Best => (kept[rev] ??= JSON.parse(gunzipSync(readFileSync(new URL(`../fixtures/downhill-v${rev}-best.json.gz`, import.meta.url))).toString()) as Best);
+export const parAtOf = (level: Level, seed: number, rev: RaceRev = 6): number[] => DEAL_OF[rev][level].find((r) => r[0] === seed)!.slice(1);
```
```diff
-export const bestEvents = (level: Level, seed: number) => (best[level][seed] ? decodeInputEvents(best[level][seed]) : null);
+export const bestEvents = (level: Level, seed: number, rev: RaceRev = 6) => { const log = best(rev)[level][seed]; return log ? decodeInputEvents(log) : null; };
```
```diff
-export const bestTrail = (level: Level, seed: number): SkiBody[] => trailOf(level, seed, parAtOf(level, seed), bestEvents(level, seed)!);
-export function trailOf(level: Level, seed: number, parAt: readonly number[], events: readonly { t: number; k: number; a: number; d: number }[]): SkiBody[] {
-  const game = downhillGameFor(level, DOWNHILL_REV, parAt), by = new Map(events.map((e) => [e.t, e]));
+export const bestTrail = (level: Level, seed: number, rev: RaceRev = 6): SkiBody[] => trailOf(level, seed, parAtOf(level, seed, rev), bestEvents(level, seed, rev)!, rev);
+export function trailOf(level: Level, seed: number, parAt: readonly number[], events: readonly { t: number; k: number; a: number; d: number }[], rev: RaceRev = 6): SkiBody[] {
+  const game = downhillGameFor(level, rev, parAt), by = new Map(events.map((e) => [e.t, e]));
```
```diff
-export const proof: GameplayProof = {
+const raceProof = (rev: RaceRev): GameplayProof => ({
```
```diff
-  rev: DOWNHILL_REV,
-  spec: DOWNHILL_STD_SPEC,
-  game: (level, puzzle) => downhillGameFor(level, DOWNHILL_REV, (puzzle as unknown as { parAt: number[] }).parAt),
+  rev,
+  spec: rev === 6 ? DOWNHILL_STD_SPEC : DOWNHILL_STD_SPEC_V5,
+  game: (level, puzzle) => downhillGameFor(level, rev, (puzzle as unknown as { parAt: number[] }).parAt),
```
```diff
-  puzzle: (level, seed) => ({ type: "downhill", seed, downhillRev: DOWNHILL_REV, ...(level === "normal" ? {} : { level }), parAt: parAtOf(level, seed), timeLimitMs: DOWNHILL5_TIME_MS }) as PuzzleData,
-  oracle: bestEvents,
-  seeds: (level) => DOWNHILL5_DEAL[level].map((r) => r[0]!),
-  levels: DOWNHILL_LEVELS_V5,
+  puzzle: (level, seed) => ({ type: "downhill", seed, downhillRev: rev, ...(level === "normal" ? {} : { level }), parAt: parAtOf(level, seed, rev), timeLimitMs: DOWNHILL5_TIME_MS }) as PuzzleData,
+  oracle: (level, seed) => bestEvents(level, seed, rev),
+  seeds: (level) => DEAL_OF[rev][level].map((r) => r[0]!),
+  levels: rev === 6 ? DOWNHILL_LEVELS_V6 : DOWNHILL_LEVELS_V5,
```
```diff
-    const w = downhillWorld(DOWNHILL_REV);
-    ok(DOWNHILL_REV === 5 && w.runTicks === 5400 && DR_RUN_TICKS === 5400 && DOWNHILL5_TIME_MS === 93_000, "a 90 s clock");
+    const w = downhillWorld(rev), deal = DEAL_OF[rev], parAtOfRev = (level: Level, seed: number) => parAtOf(level, seed, rev), seedsOf = (level: Level) => deal[level].map((r) => r[0]!);
+    ok(DOWNHILL_REV === 6 && DOWNHILL_REV_V5 === 5 && w.runTicks === 5400 && DR_RUN_TICKS === 5400 && DOWNHILL5_TIME_MS === 93_000, "a 90 s clock");
```
```diff
-      const plans = DOWNHILL5_DEAL[level].map((r) => downhillRaceDeal(r[0]!, level));
+      const plans = deal[level].map((r) => downhillRaceDeal(r[0]!, level, rev));
```
```diff
-    const L = LEVELS.map((l) => DOWNHILL_LEVELS_V5[l]);
-    ok(L.every((l, i) => i === 0 || (l.steep > L[i - 1]!.steep && l.wide[3] < L[i - 1]!.wide[3] && l.slalom[1] < L[i - 1]!.slalom[1] && l.lip[1] > L[i - 1]!.lip[1])), "each level is steeper, its gates narrower and closer, and its rolls sharper than the one before");
+    if (rev === 5) {
+      const L = LEVELS.map((l) => DOWNHILL_LEVELS_V5[l]);
+      ok(L.every((l, i) => i === 0 || (l.steep > L[i - 1]!.steep && l.wide[3] < L[i - 1]!.wide[3] && l.slalom[1] < L[i - 1]!.slalom[1] && l.lip[1] > L[i - 1]!.lip[1])), "each level is steeper, its gates narrower and closer, and its rolls sharper than the one before");
+    } else {
+      const L = LEVELS.map((l) => DOWNHILL_LEVELS_V6[l]), long = LEVELS.map((l) => downhillRaceDeal(1, l, 6).finish / 20);
+      ok(L.every((l, i) => i === 0 || (long[i]! >= long[i - 1]! + 40 && l.steep > L[i - 1]!.steep && l.wide[2] > L[i - 1]!.wide[2] && l.wide[3] < L[i - 1]!.wide[3] && l.slalom[1] < L[i - 1]!.slalom[1] && l.slalom[3] <= L[i - 1]!.slalom[3] && l.lip[1] > L[i - 1]!.lip[1])), `each level is a longer mountain (${long.join(", ")} m), steeper, its turns wider across, its gates narrower, its slalom closer and its rolls sharper than the one before`);
+    }
```
```diff
-    const seed = proof.seeds("normal")[0]!, parAt = parAtOf("normal", seed), game = downhillGameFor("normal", DOWNHILL_REV, parAt), log = new Map(bestEvents("normal", seed)!.map((e) => [e.t, e]));
+    const seed = seedsOf("normal")[0]!, parAt = parAtOfRev("normal", seed), game = downhillGameFor("normal", rev, parAt), log = new Map(bestEvents("normal", seed, rev)!.map((e) => [e.t, e]));
```
```diff
-      const p = downhillGameFor(level, DOWNHILL_REV, parAtOf(level, proof.seeds(level)[1]!)).init(proof.seeds(level)[1]!) as DownhillState, five = downhillRivals(p.plan), ends = five.map((r) => r.splits[5]!);
+      const p = downhillGameFor(level, rev, parAtOfRev(level, seedsOf(level)[1]!)).init(seedsOf(level)[1]!) as DownhillState, five = downhillRivals(p.plan), ends = five.map((r) => r.splits[5]!);
```
```diff
-      for (const level of LEVELS) for (const seed of proof.seeds(level).slice(0, 6)) {
-        const p = downhillGameFor(level, DOWNHILL_REV, parAtOf(level, seed)).init(seed) as DownhillState, m = new RaceMemory(), was: number[] = [];
-        bestTrail(level, seed)!.forEach((q, k) => downhillRivals(p.plan).forEach((r, i) => {
+      for (const level of LEVELS) for (const seed of seedsOf(level).slice(0, 6)) {
+        const p = downhillGameFor(level, rev, parAtOfRev(level, seed)).init(seed) as DownhillState, m = new RaceMemory(), was: number[] = [];
+        bestTrail(level, seed, rev)!.forEach((q, k) => downhillRivals(p.plan).forEach((r, i) => {
```
```diff
-};
+});
+/** The race as rooms deal it. */
+export const proof: GameplayProof = raceProof(6);
+/** The race as first built: rooms dealt it until 2 Jan 2027. */
+export const proofV5: GameplayProof = { ...raceProof(5), laterPin: "downhillPreLevels", laterLevels: true };
```

## scripts/downhill-race/shortcuts.ts

```diff
-export function worstSaving(level: Level, seed: number, trail: readonly SkiBody[], n = 3): { s: number; out: number[]; all: string } {
-  const p = downhillRaceDeal(seed, level), g = taken(p, trail.at(-1)!.way), top = sharpest(g, n), a = top[0]!;
+export function worstSaving(level: Level, seed: number, trail: readonly SkiBody[], n = 3, rev: 5 | 6 = 6): { s: number; out: number[]; all: string } {
+  const p = downhillRaceDeal(seed, level, rev), g = taken(p, trail.at(-1)!.way), top = sharpest(g, n), a = top[0]!;
```
```diff
-    for (const [seed] of DOWNHILL5_DEAL[level].slice(Number(arg("from", "0")), Number(arg("to", "60")))) {
+    for (const [seed] of DOWNHILL6_DEAL[level].slice(Number(arg("from", "0")), Number(arg("to", "60")))) {
```
```diff
-      const g = taken(downhillRaceDeal(seed!, level), trail.at(-1)!.way);
+      const g = taken(downhillRaceDeal(seed!, level, 6), trail.at(-1)!.way);
```

## scripts/e4-expansion-check.ts

```diff
-  ok(LIVE_BANDS.pinball.rev === 13 && (generatePuzzle("pinball") as any).pinRev === 13 && (LIVE_BANDS.pinball as { std?: unknown }).std !== undefined, "the Pinball help reads the dealt pinRev 13's standard"); // pinRev 11, 22 Dec 2026 (was playRevOf("pinball", LIVE_BANDS.pinball.rev) === PIN_REV_STD)
+  ok(LIVE_BANDS.pinball.rev === 14 && (generatePuzzle("pinball") as any).pinRev === 14 && (LIVE_BANDS.pinball as { std?: unknown }).std !== undefined, "the Pinball help reads the dealt pinRev 14's standard"); // pinRev 11, 22 Dec 2026 (was playRevOf("pinball", LIVE_BANDS.pinball.rev) === PIN_REV_STD)
```

## scripts/e6-check.ts

```diff
-ok(dealt("matchup").matchupRev === MATCHUP_REV_D6 + 2 && MATCHUP_REV_ICE2 === MATCHUP_REV_SIX + 1, "Gemstone: rooms deal matchupRev 16 (a successor of matchupRev 9)"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md); // Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
+ok(dealt("matchup").matchupRev === MATCHUP_REV_D6 + 3 && MATCHUP_REV_ICE2 === MATCHUP_REV_SIX + 1, "Gemstone: rooms deal matchupRev 17 (a successor of matchupRev 9)"); // Changed 2 Jan 2027 (matchupRev 17, the difficulty pass) // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md); // Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
```
```diff
-  ok(/matchupRev !== MATCHUP_REV_REFILL\) return null/.test(demo), "Gemstone's demo stays stopped until recorded on matchupRev 16 (a successor of 9)"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16); // Changed with Joe's approval, 27 Nov 2026 (D6)
+  ok(/matchupRev !== MATCHUP_REV_LEVELS && demo\.puzzle\.matchupRev !== MATCHUP_REV_REFILL\) return null/.test(demo), "Gemstone's demo plays only if recorded on matchupRev 16 or 17 (a successor of 9)"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16); // Changed with Joe's approval, 27 Nov 2026 (D6) // Changed 2 Jan 2027 (matchupRev 17, the difficulty pass)
```

## scripts/expansion-e2-check.ts

```diff
-ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_SONG && BEAT_REV_SONG === BEAT_REV_LANES + 3 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1 && BEAT_REV_STD === BEAT_REV_EASE + 1, "rooms deal beatRev 16 (the song and its choices; beatRev 14, beatRev 13's play with Overcharge, before it; beatRev 12 and 11 before the ladder and the Retro overhaul, beatRev 10 before the scoring standard, beatRev 9 before the phone notes)"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_DEALT && BEAT_REV_DEALT === BEAT_REV_SONG + 1 && BEAT_REV_SONG === BEAT_REV_LANES + 3 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1 && BEAT_REV_STD === BEAT_REV_EASE + 1, "rooms deal beatRev 17 (the song and its choices; beatRev 14, beatRev 13's play with Overcharge, before it; beatRev 12 and 11 before the ladder and the Retro overhaul, beatRev 10 before the scoring standard, beatRev 9 before the phone notes)"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```
```diff
-ok(LIVE_BANDS.snake.curve === SNAKE_V19_BAND_CURVE && LIVE_BANDS.beat.std?.rev === BEAT_REV_SONG && JSON.stringify(LIVE_BANDS.beat.std?.parts) === JSON.stringify(BEAT_SONG_STD.parts) && BEAT_SONG_STD.parts.map((p) => p.max).join() === "150,50" && BEAT_STD_SPEC_V13.parts.length === BEAT_STD_SPEC.parts.length && BEAT_V10_BAND_CURVE === BEAT_V9_BAND_CURVE, "the help reads the new curves (Meteor: snakeRev 12's straight core line; Tempo's standard since beatRev 11)"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
+ok(LIVE_BANDS.snake.curve === SNAKE_V19_BAND_CURVE && LIVE_BANDS.beat.std?.rev === BEAT_REV_DEALT && JSON.stringify(LIVE_BANDS.beat.std?.parts) === JSON.stringify(BEAT_BUILD_STD.parts) && BEAT_BUILD_STD.parts.map((p) => p.max).join() === "150,50" && BEAT_STD_SPEC_V13.parts.length === BEAT_STD_SPEC.parts.length && BEAT_V10_BAND_CURVE === BEAT_V9_BAND_CURVE, "the help reads the new curves (Meteor: snakeRev 12's straight core line; Tempo's standard since beatRev 11)"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
```
```diff
-// Changed 25 Dec 2026 (Joe's standing rule): rooms deal burstRev 18 (splits, fusions and a boss, 22 Dec 2026); before: burstRev === BURST_REV_OVERCHARGE.
-ok((generatePuzzle("burst") as any).burstRev === BURST_REV_FUSION && BURST_REV_FUSION === BURST_REV_OVERCHARGE + 3 && ROUND_MAX.burst === 200 && liveStrictRev("burst") === BURST_REV_STRICT && BURST_V6_BAND_CURVE.points.at(-1) === 140, "Fission is not E2's: burstRev 6 stays its strict revision (its strict curve, 140 at the top); rooms deal burstRev 18 (splits, fusions and a boss, after D5's middle atoms on burstRev 14 and the Retro overhaul's 13; burstRev 11 before it, burstRev 10's play, the arcade scoring standard, after E9's burstRev 8 and the phone-test notes' 9) at 200");
+// Changed 25 Dec 2026 (Joe's standing rule): rooms deal burstRev 19 (splits, fusions and a boss, 22 Dec 2026); before: burstRev === BURST_REV_OVERCHARGE.
+ok((generatePuzzle("burst") as any).burstRev === BURST_REV_STEPS && BURST_REV_STEPS === BURST_REV_OVERCHARGE + 4 && ROUND_MAX.burst === 200 && liveStrictRev("burst") === BURST_REV_STRICT && BURST_V6_BAND_CURVE.points.at(-1) === 140, "Fission is not E2's: burstRev 6 stays its strict revision (its strict curve, 140 at the top); rooms deal burstRev 19 (splits, fusions and a boss, after D5's middle atoms on burstRev 14 and the Retro overhaul's 13; burstRev 11 before it, burstRev 10's play, the arcade scoring standard, after E9's burstRev 8 and the phone-test notes' 9) at 200");
```

## scripts/expansion-e3-check.ts

```diff
-  type BrkState, BRK_REV_LAUNCH } from "../src/lib/arcade/breaker";
+  type BrkState, BRK_REV_DRILL } from "../src/lib/arcade/breaker";
```
```diff
-  ok(LIVE_BANDS.breaker.rev === BRK_REV_LAUNCH && LIVE_BANDS.breaker.strictRev === BRK_REV_STRICT, "the help reads the new stamp; the score-bands revision is brkRev 8");
+  ok(LIVE_BANDS.breaker.rev === BRK_REV_DRILL && LIVE_BANDS.breaker.strictRev === BRK_REV_STRICT, "the help reads the new stamp; the score-bands revision is brkRev 8");
```

## scripts/expansion-e5-check.ts

```diff
-  ok(playRevOf("bullseye", dealt as number) === BULLSEYE_REV_EXPAND && LIVE_BANDS.bullseye.rev === BULLSEYE_REV_TRUE && LIVE_BANDS.bullseye.strictRev === BULLSEYE_REV_STRICT, `bullseye: rooms deal E9's bullRev ${BULLSEYE_REV_EXPAND}, after bullRev ${BULLSEYE_REV_STRICT} (got ${String(dealt)}), then the comeback's bullRev 10 and the agreed gameplay's ${BULLSEYE_REV_SETS}, then the steady camera's ${BULLSEYE_REV_TRUE} (LIVE_BANDS)`);
+  ok(playRevOf("bullseye", dealt as number) === BULLSEYE_REV_EXPAND && LIVE_BANDS.bullseye.rev === BULLSEYE_REV_BUILD && LIVE_BANDS.bullseye.strictRev === BULLSEYE_REV_STRICT, `bullseye: rooms deal E9's bullRev ${BULLSEYE_REV_EXPAND}, after bullRev ${BULLSEYE_REV_STRICT} (got ${String(dealt)}), then the comeback's bullRev 10 and the agreed gameplay's ${BULLSEYE_REV_SETS}, then the steady camera's 12 and the difficulty pass's ${BULLSEYE_REV_BUILD} (LIVE_BANDS)`);
```

## scripts/feel-deal-lib.ts

```diff
-  const parts = await Promise.all(Array.from({ length: WORKERS }, async (_, w) => {
-    const p = Bun.spawn(["bun", d.script, `--part=${w}`], { stdout: "pipe", stderr: "inherit" });
-    return JSON.parse((await new Response(p.stdout).text()).trim().split("\n").pop()!) as Record<Level, { n: number; seed: number; log: number[] | null }[]>;
+  // FEEL_JOBS: how many of the workers run at once (the same seeds and the same file whatever it is).
+  const jobs = Math.max(1, Math.min(WORKERS, Number(process.env["FEEL_JOBS"]) || WORKERS));
+  const parts: Record<Level, { n: number; seed: number; log: number[] | null }[]>[] = [];
+  await Promise.all(Array.from({ length: jobs }, async (_, j) => {
+    for (let w = j; w < WORKERS; w += jobs) {
+      const p = Bun.spawn(["bun", d.script, `--part=${w}`], { stdout: "pipe", stderr: "inherit" });
+      parts[w] = JSON.parse((await new Response(p.stdout).text()).trim().split("\n").pop()!) as Record<Level, { n: number; seed: number; log: number[] | null }[]>;
+    }
```

## scripts/fission-carry-check.ts

```diff
-ok(generateBurst().burstRev === 18, "rooms deal burstRev 18"); // The gameplay build, 22 Dec 2026 (was 17)
-ok(LIVE_BANDS.burst.rev === 18 && roundMaxFor("burst") === 200, "LIVE_BANDS deals burstRev 18 (was 9); ROUND_MAX 200"); // The gameplay build, 22 Dec 2026 (was 17)
+ok(generateBurst().burstRev === 19, "rooms deal burstRev 19"); // The difficulty pass, 2 Jan 2027 (was 18); The gameplay build, 22 Dec 2026 (was 17)
+ok(LIVE_BANDS.burst.rev === 19 && roundMaxFor("burst") === 200, "LIVE_BANDS deals burstRev 19 (was 9); ROUND_MAX 200"); // The difficulty pass, 2 Jan 2027 (was 18); The gameplay build, 22 Dec 2026 (was 17)
```

## scripts/flight10-check.ts

```diff
-  BULLSEYE_REV_COMEBACK, BULLSEYE_REV_SETS, BULLSEYE_REV_TRUE, FP11_LEVELS, FP12_LEVELS, FP_ARROWS, FP_CH, FP_D, FP_D_FAR, FP_DRAW_MAX, FP_FACE_R, FP_FLY, FP_HOOP_Z, FP_INPUT_HOLD,
+  BULLSEYE_REV_COMEBACK, BULLSEYE_REV_SETS, BULLSEYE_REV_BUILD, FP11_LEVELS, FP13_LEVELS, FP_ARROWS, FP_CH, FP_D, FP_D_FAR, FP_DRAW_MAX, FP_FACE_R, FP_FLY, FP_HOOP_Z, FP_INPUT_HOLD,
```
```diff
-  ok(LIVE_BANDS.bullseye.rev === BULLSEYE_REV_TRUE && LIVE_BANDS.bullseye.std?.rev === BULLSEYE_REV_TRUE, "LIVE_BANDS carries the stamp and spec rooms deal since 30 Dec 2026 (rev 12; sports-feel-check)");
+  ok(LIVE_BANDS.bullseye.rev === BULLSEYE_REV_BUILD && LIVE_BANDS.bullseye.std?.rev === BULLSEYE_REV_BUILD, "LIVE_BANDS carries the stamp and spec rooms deal since 2 Jan 2027 (rev 13; arcade-difficulty-check)");
```
```diff
-    ok(JSON.stringify(mirror?.[level]?.settings) === JSON.stringify(FP12_LEVELS[level]), `levels: GAME_LEVELS mirrors FP12_LEVELS.${level}, the dealt stamp's`);
+    ok(JSON.stringify(mirror?.[level]?.settings) === JSON.stringify(FP13_LEVELS[level]), `levels: GAME_LEVELS mirrors FP13_LEVELS.${level}, the dealt stamp's`);
```
```diff
-  ok(intro.replace("{max}", "200").length <= 90 && /its ring one and a half times/.test(intro) && /each X adds 2/.test(intro), `intro: the score line names the rings and the X within 90 characters (${intro})`);
+  ok(intro.replace("{max}", "200").length <= 90 && /the 10 pays twice a 9/.test(intro) && /each X adds 5/.test(intro), `intro: the score line names the rings and the X within 90 characters (${intro})`);
```

## scripts/gameplay-demos-lib.ts

```diff
-  hover: { field: "hoverRev", rev: 17, run: async (seed, p) => (await import("./hoverSkim-proof")).hoverSkimBestRun(seed, "normal", (p as { raceBest?: number }).raceBest ?? HK_BEST_DEFAULT).raw },
-  breaker: { field: "brkRev", rev: 17, run: async (seed) => (await import("./breaker17-oracle")).breaker17Oracle(seed, "normal").raw },
+  hover: { field: "hoverRev", rev: 18, run: async (seed, p) => (await import("./hoverSkim-proof")).hoverSkimBestRun(seed, "normal", (p as { raceBest?: number }).raceBest ?? HK_BEST_DEFAULT, 18).raw },
+  breaker: { field: "brkRev", rev: 18, run: async (seed) => (await import("./breaker18-oracle")).breaker18Oracle(seed, "normal").raw },
```
```diff
-  wavefront: { field: "wavRev", rev: 19, run: async (seed) => won((await import("./wavefront19-deal")).readWins().normal, seed) },
+  wavefront: { field: "wavRev", rev: 20, run: async (seed) => won((await import("./wavefront20-deal")).readWins().normal, seed) },
```
```diff
-    rev: 16,
+    rev: 17,
```
```diff
-      return runOf(seed, "normal", playEvents(seed, "normal")).raw;
+      return runOf(seed, "normal", playEvents(seed, "normal", { rev: 17 }), 17).raw;
```
```diff
-    rev: 6,
+    rev: 7,
```
```diff
-      return racingSubmission(seed, (await import("./racing-oracle")).oracleRun(seed, 6), 6);
+      return racingSubmission(seed, (await import("./racing-oracle")).oracleRun(seed, 7), 7);
```

## scripts/gemstone-levels-check.ts

```diff
-const { matchupGameFor, matchupIce2Parts, matchupGoalsMet, matchupShowHint, matchupHintTicksOf, MATCHUP_REV_ICE2, MATCHUP_REV_SIX, MATCHUP_V13_LEVELS, MATCHUP_V16_LEVELS, MATCHUP_KIND7, MATCHUP_INPUT_SWAP } = M;
+const { matchupGameFor, matchupIce2Parts, matchupGoalsMet, matchupShowHint, matchupHintTicksOf, MATCHUP_REV_ICE2, MATCHUP_REV_SIX, MATCHUP_V13_LEVELS, MATCHUP_V17_LEVELS, MATCHUP_KIND7, MATCHUP_INPUT_SWAP } = M;
```
```diff
-    const sim = MATCHUP_V16_LEVELS[level];
+    const sim = MATCHUP_V17_LEVELS[level];
```

## scripts/gemstone-overcharge-check.ts

```diff
-ok(LIVE_BANDS.matchup!.rev === MATCHUP_REV_OVERCHARGE + 1, "LIVE_BANDS lists matchupRev 16, matchupRev 15's successor"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md)
-ok(/matchupRev=16\b/.test(PRACTICE_STAMPS.matchup ?? ""), `the practice stamps follow (${PRACTICE_STAMPS.matchup})`);
+ok(LIVE_BANDS.matchup!.rev === MATCHUP_REV_OVERCHARGE + 2, "LIVE_BANDS lists matchupRev 17, matchupRev 15's successor"); // Changed 2 Jan 2027 (matchupRev 17, the difficulty pass); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md)
+ok(/matchupRev=17\b/.test(PRACTICE_STAMPS.matchup ?? ""), `the practice stamps follow (${PRACTICE_STAMPS.matchup})`);
```

## scripts/gemstone-queue-check.ts

```diff
-    const deal = () => generatePuzzle("matchup", opts as never) as unknown as { seed: number; matchupRev: number; level?: string };
+    // Changed 2 Jan 2027: rooms deal matchupRev 17 (gemstone17-check), so arcadePreDifficulty pins the deal this check proves.
+    const deal = () => withDealOptions({ pins: ["arcadePreDifficulty"] }, () => generatePuzzle("matchup", opts as never)) as unknown as { seed: number; matchupRev: number; level?: string };
```
```diff
-    const old = withSeededRandom(1600 + n, () => withDealOptions({ pins: ["matchupPreRefill"] }, deal));
+    const old = withSeededRandom(1600 + n, () => withDealOptions({ pins: ["matchupPreRefill"] }, () => generatePuzzle("matchup", opts as never) as unknown as { seed: number; matchupRev: number; level?: string }));
```
```diff
-  ok(LIVE_BANDS.matchup!.rev === 16 && /matchupRev=16\b/.test(PRACTICE_STAMPS.matchup ?? ""), "the live band and the practice stamps read matchupRev 16");
+  ok(LIVE_BANDS.matchup!.rev === 17 && /matchupRev=17\b/.test(PRACTICE_STAMPS.matchup ?? ""), "the live band and the practice stamps read matchupRev 17"); // Changed 2 Jan 2027 (matchupRev 17, the difficulty pass)
```

## scripts/gemstone-queue-deal.ts

```diff
-export function gemRunString(seed: number, level: BankLevel, events: readonly ArcadeInputEvent[]): { raw: string; pause: number } {
-  const game = matchupGameFor(MATCHUP_REV_REFILL, level);
+export function gemRunString(seed: number, level: BankLevel, events: readonly ArcadeInputEvent[], rev = MATCHUP_REV_REFILL): { raw: string; pause: number } {
+  const game = matchupGameFor(rev, level);
```

## scripts/gemstone-queue-oracle.ts

```diff
-  let v = (MATCHUP_V16_GOALS_MAX * Math.min(goals, full.goals)) / full.goals;
-  v += (MATCHUP_V16_TREASURE_MAX * Math.min(s.treasures ?? 0, full.treasure)) / full.treasure;
-  v += (MATCHUP_V16_CORE_MAX * Math.min(s.gemsCleared ?? 0, full.gems)) / full.gems;
-  v += (MATCHUP_V16_REFILL_MAX * Math.min(s.refills ?? 0, full.refills)) / full.refills;
+  let v = (GOALS * Math.min(goals, full.goals)) / full.goals;
+  v += (CHESTS * Math.min(s.treasures ?? 0, full.treasure)) / full.treasure;
+  v += (CORE * Math.min(s.gemsCleared ?? 0, full.gems)) / full.gems;
+  v += (REFILLS * Math.min(s.refills ?? 0, full.refills)) / full.refills;
```
```diff
-    for (const g of open) v += (0.7 * MATCHUP_V16_GOALS_MAX * (1 - g.l / g.n)) / full.goals;
+    for (const g of open) v += (0.7 * GOALS * (1 - g.l / g.n)) / full.goals;
```
```diff
-    if (at >= 0) v += (0.95 * MATCHUP_V16_TREASURE_MAX * Math.max(0, Math.trunc(at / MATCHUP_SIZE) - MATCHUP_V16_CHEST_ROW)) / ((MATCHUP_ROWS - 1 - MATCHUP_V16_CHEST_ROW) * full.treasure);
+    if (at >= 0) v += (0.95 * CHESTS * Math.max(0, Math.trunc(at / MATCHUP_SIZE) - MATCHUP_V16_CHEST_ROW)) / ((MATCHUP_ROWS - 1 - MATCHUP_V16_CHEST_ROW) * full.treasure);
```
```diff
-export function gemOracle(seed: number, level: string, opts: { gap?: number; beam?: number } = {}): GemRun {
+export function gemOracle(seed: number, level: string, opts: { gap?: number; beam?: number; rev?: number } = {}): GemRun {
```
```diff
-  const game = matchupRefillGameFor(level);
+  const game = matchupGameFor(opts.rev ?? MATCHUP_REV_REFILL, level);
```

## scripts/gemstone-rev10-check.ts

```diff
-for (let k = 0; k < 5; k++) ok((generatePuzzle("matchup") as any).matchupRev === MATCHUP_REV_REFILL, "rooms deal matchupRev 16 (a successor of matchupRev 10)"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md); // Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
-ok(LIVE_BANDS.matchup.rev === MATCHUP_REV_REFILL && LIVE_BANDS.matchup.curve === MATCHUP_V16_BAND_CURVE && JSON.stringify(MATCHUP_V13_BAND_CURVE) === JSON.stringify(MATCHUP_V12_BAND_CURVE), "the help reads matchupRev 16, on its own curve (a successor of matchupRev 10)"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15); // Changed with Joe's approval, 27 Nov 2026 (D6)
+for (let k = 0; k < 5; k++) ok((generatePuzzle("matchup") as any).matchupRev === MATCHUP_REV_LEVELS, "rooms deal matchupRev 17 (a successor of matchupRev 10)"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md); // Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) // Changed 2 Jan 2027 (matchupRev 17, the difficulty pass)
+ok(LIVE_BANDS.matchup.rev === MATCHUP_REV_LEVELS && LIVE_BANDS.matchup.curve === MATCHUP_V17_BAND_CURVE && JSON.stringify(MATCHUP_V13_BAND_CURVE) === JSON.stringify(MATCHUP_V12_BAND_CURVE), "the help reads matchupRev 17, on its own curve (a successor of matchupRev 10)"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15); // Changed with Joe's approval, 27 Nov 2026 (D6) // Changed 2 Jan 2027 (matchupRev 17, the difficulty pass)
```
```diff
-  ok(/matchupRev !== MATCHUP_REV_REFILL\) return null/.test(demo), "Gemstone's demo stays stopped until recorded on matchupRev 16 (a successor of matchupRev 10)"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16); // Changed with Joe's approval, 27 Nov 2026 (D6)
+  ok(/matchupRev !== MATCHUP_REV_LEVELS && demo\.puzzle\.matchupRev !== MATCHUP_REV_REFILL\) return null/.test(demo), "Gemstone's demo plays only if recorded on matchupRev 16 or 17 (a successor of matchupRev 10)"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16); // Changed with Joe's approval, 27 Nov 2026 (D6) // Changed 2 Jan 2027 (matchupRev 17, the difficulty pass)
```

## scripts/gemstone-rev12-check.ts

```diff
-ok(LIVE_BANDS.matchup.rev === MATCHUP_REV_REFILL && MATCHUP_REV_ICE2 === MATCHUP_REV_SIX + 1 && JSON.stringify(MATCHUP_V13_BAND_CURVE) === JSON.stringify(MATCHUP_V12_BAND_CURVE) && LIVE_BANDS.matchup.curve === MATCHUP_V16_BAND_CURVE, "the help reads matchupRev 16, on its own core line; matchupRev 13 kept matchupRev 12's line at Normal"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
+ok(LIVE_BANDS.matchup.rev === MATCHUP_REV_LEVELS && MATCHUP_REV_ICE2 === MATCHUP_REV_SIX + 1 && JSON.stringify(MATCHUP_V13_BAND_CURVE) === JSON.stringify(MATCHUP_V12_BAND_CURVE) && LIVE_BANDS.matchup.curve === MATCHUP_V17_BAND_CURVE, "the help reads matchupRev 17, on its own core line; matchupRev 13 kept matchupRev 12's line at Normal"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) // Changed 2 Jan 2027 (matchupRev 17, the difficulty pass)
```
```diff
-ok(entry.rev === MATCHUP_REV_REFILL /* Changed 22 Dec 2026 (routine consequence of matchupRev 16): was matchupRev 15 with core 108, treasure 36, goals 36, ice 10, big 10 */ /* Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) */ && entry.field === "matchupRev" && entry.parts.map((p) => `${p.key} ${p.max}`).join(", ") === "core 40, goals 65, treasure 65, refills 30", `the arcade-standard entry: ${entry.parts.map((p) => `${p.key} ${p.max}`).join(", ")}`);
+ok(entry.rev === MATCHUP_REV_LEVELS /* Changed 22 Dec 2026 (routine consequence of matchupRev 16): was matchupRev 15 with core 108, treasure 36, goals 36, ice 10, big 10 */ /* Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) */ && entry.field === "matchupRev" && entry.parts.map((p) => `${p.key} ${p.max}`).join(", ") === "core 50, goals 60, treasure 50, refills 40", `the arcade-standard entry: ${entry.parts.map((p) => `${p.key} ${p.max}`).join(", ")}`); // Changed 2 Jan 2027 (matchupRev 17, the difficulty pass)
```
```diff
-  ok(/matchupRev !== MATCHUP_REV_REFILL\) return null/.test(demo), "the intro demo stays stopped until recorded on matchupRev 16"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16); // Changed with Joe's approval, 27 Nov 2026 (D6)
+  ok(/matchupRev !== MATCHUP_REV_LEVELS && demo\.puzzle\.matchupRev !== MATCHUP_REV_REFILL\) return null/.test(demo), "the intro demo plays only if recorded on matchupRev 16 or 17"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16); // Changed with Joe's approval, 27 Nov 2026 (D6) // Changed 2 Jan 2027 (matchupRev 17, the difficulty pass)
```
```diff
-  for (const text of [`Treasure: an equal share for each chest brought down, all of it at ${MATCHUP_V16_LEVELS.normal.full.treasure} chests, up to ${MATCHUP_V16_TREASURE_MAX}.`, `Goals: an equal share for each colour goal met, all of it at ${MATCHUP_V16_LEVELS.normal.full.goals} goals, or ${MATCHUP_V16_LEVELS.hard.full.goals} on Hard and Expert, up to ${MATCHUP_V16_GOALS_MAX}.`, `Refills: every preview gem that falls in and makes a line, all of it at ${MATCHUP_V16_LEVELS.easy.full.refills} gems on Easy, ${MATCHUP_V16_LEVELS.normal.full.refills} Normal, ${MATCHUP_V16_LEVELS.hard.full.refills} Hard, ${MATCHUP_V16_LEVELS.expert.full.refills} Expert, up to ${MATCHUP_V16_REFILL_MAX}.`, "Total 200."]) // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md)
+  for (const text of [`Treasure: an equal share for each chest brought down, all of it at ${MATCHUP_V17_LEVELS.normal.full.treasure} chests, up to ${MATCHUP_V17_TREASURE_MAX}.`, `Goals: an equal share for each colour goal met, all of it at ${MATCHUP_V17_LEVELS.normal.full.goals} goals, or ${MATCHUP_V17_LEVELS.hard.full.goals} on Hard and Expert, up to ${MATCHUP_V17_GOALS_MAX}.`, `Refills: every preview gem that falls in and makes a line, all of it at ${MATCHUP_V17_LEVELS.easy.full.refills} gems on Easy, ${MATCHUP_V17_LEVELS.normal.full.refills} Normal, ${MATCHUP_V17_LEVELS.hard.full.refills} Hard, ${MATCHUP_V17_LEVELS.expert.full.refills} Expert, up to ${MATCHUP_V17_REFILL_MAX}.`, "Total 200."]) // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md) // Changed 2 Jan 2027 (matchupRev 17, the difficulty pass)
```
```diff
-  ok(hasScorePart(help, "Gems", MATCHUP_V16_CORE_MAX), `the help's gems line: ${help}`); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md)
+  ok(hasScorePart(help, "Gems", MATCHUP_V17_CORE_MAX), `the help's gems line: ${help}`); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md) // Changed 2 Jan 2027 (matchupRev 17, the difficulty pass)
```

## scripts/gemstone-standard-check.ts

```diff
-for (let k = 0; k < 5; k++) ok((generatePuzzle("matchup") as any).matchupRev === MATCHUP_REV_REFILL && MATCHUP_REV_STD === 11 && MATCHUP_REV_SIX === MATCHUP_REV_STD + 1 && MATCHUP_REV_ICE2 === MATCHUP_REV_SIX + 1 && MATCHUP_REV_D6 === MATCHUP_REV_ICE2 + 1, "rooms deal matchupRev 16 (matchupRev 11's successor)"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md); // Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
-ok(LIVE_BANDS.matchup.rev === MATCHUP_REV_REFILL && LIVE_BANDS.matchup.curve === MATCHUP_V16_BAND_CURVE && JSON.stringify(MATCHUP_V13_BAND_CURVE) === JSON.stringify(MATCHUP_V12_BAND_CURVE), "the help reads matchupRev 16, on its own core line (matchupRev 11's successor)"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md); // Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
+for (let k = 0; k < 5; k++) ok((generatePuzzle("matchup") as any).matchupRev === MATCHUP_REV_LEVELS && MATCHUP_REV_STD === 11 && MATCHUP_REV_SIX === MATCHUP_REV_STD + 1 && MATCHUP_REV_ICE2 === MATCHUP_REV_SIX + 1 && MATCHUP_REV_D6 === MATCHUP_REV_ICE2 + 1, "rooms deal matchupRev 17 (matchupRev 11's successor)"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md); // Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) // Changed 2 Jan 2027 (matchupRev 17, the difficulty pass)
+ok(LIVE_BANDS.matchup.rev === MATCHUP_REV_LEVELS && LIVE_BANDS.matchup.curve === MATCHUP_V17_BAND_CURVE && JSON.stringify(MATCHUP_V13_BAND_CURVE) === JSON.stringify(MATCHUP_V12_BAND_CURVE), "the help reads matchupRev 17, on its own core line (matchupRev 11's successor)"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md); // Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) // Changed 2 Jan 2027 (matchupRev 17, the difficulty pass)
```
```diff
-  ok(/matchupRev !== MATCHUP_REV_REFILL\) return null/.test(demo), "the intro demo stays stopped until recorded on matchupRev 16 (matchupRev 11's successor)"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16); // Changed with Joe's approval, 27 Nov 2026 (D6)
+  ok(/matchupRev !== MATCHUP_REV_LEVELS && demo\.puzzle\.matchupRev !== MATCHUP_REV_REFILL\) return null/.test(demo), "the intro demo plays only if recorded on matchupRev 16 or 17 (matchupRev 11's successor)"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16); // Changed with Joe's approval, 27 Nov 2026 (D6) // Changed 2 Jan 2027 (matchupRev 17, the difficulty pass)
```
```diff
-  for (const text of [`Treasure: an equal share for each chest brought down, all of it at ${MATCHUP_V16_LEVELS.normal.full.treasure} chests, up to ${MATCHUP_V16_TREASURE_MAX}.`, `Goals: an equal share for each colour goal met, all of it at ${MATCHUP_V16_LEVELS.normal.full.goals} goals, or ${MATCHUP_V16_LEVELS.hard.full.goals} on Hard and Expert, up to ${MATCHUP_V16_GOALS_MAX}.`, `Refills: every preview gem that falls in and makes a line, all of it at ${MATCHUP_V16_LEVELS.easy.full.refills} gems on Easy, ${MATCHUP_V16_LEVELS.normal.full.refills} Normal, ${MATCHUP_V16_LEVELS.hard.full.refills} Hard, ${MATCHUP_V16_LEVELS.expert.full.refills} Expert, up to ${MATCHUP_V16_REFILL_MAX}.`, "Total 200."]) // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md)
+  for (const text of [`Treasure: an equal share for each chest brought down, all of it at ${MATCHUP_V17_LEVELS.normal.full.treasure} chests, up to ${MATCHUP_V17_TREASURE_MAX}.`, `Goals: an equal share for each colour goal met, all of it at ${MATCHUP_V17_LEVELS.normal.full.goals} goals, or ${MATCHUP_V17_LEVELS.hard.full.goals} on Hard and Expert, up to ${MATCHUP_V17_GOALS_MAX}.`, `Refills: every preview gem that falls in and makes a line, all of it at ${MATCHUP_V17_LEVELS.easy.full.refills} gems on Easy, ${MATCHUP_V17_LEVELS.normal.full.refills} Normal, ${MATCHUP_V17_LEVELS.hard.full.refills} Hard, ${MATCHUP_V17_LEVELS.expert.full.refills} Expert, up to ${MATCHUP_V17_REFILL_MAX}.`, "Total 200."]) // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md) // Changed 2 Jan 2027 (matchupRev 17, the difficulty pass)
```
```diff
-  ok(hasScorePart(help, "Gems", MATCHUP_V16_CORE_MAX), `the help's gems line: ${help}`); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md)
+  ok(hasScorePart(help, "Gems", MATCHUP_V17_CORE_MAX), `the help's gems line: ${help}`); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md) // Changed 2 Jan 2027 (matchupRev 17, the difficulty pass)
```
```diff
-  ok(STANDARD.id === "matchup" && STANDARD.stampKey === "matchupRev" && STANDARD.stamp === MATCHUP_REV_REFILL, "the standard module names matchupRev 16 (matchupRev 11's successor)"); // Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
+  ok(STANDARD.id === "matchup" && STANDARD.stampKey === "matchupRev" && STANDARD.stamp === MATCHUP_REV_LEVELS, "the standard module names matchupRev 17 (matchupRev 11's successor)"); // Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) // Changed 2 Jan 2027 (matchupRev 17, the difficulty pass)
```

## scripts/goldrush-swipe-check.ts

```diff
- *  3. every dealt cave of goldrushRev 3 reaches exactly 200 through the server's replay and grader, six seconds to spare,
+ *  3. every dealt cave of goldrushRev 4 (and 3, dealt before it) reaches exactly 200 through the server's replay and grader, six seconds to spare,
```
```diff
- *     the round's stamp is goldrushRev 3; the four-way pad is off unless chosen, and the choice is kept on the device.
+ *     the round's stamp is goldrushRev 4; the four-way pad is off unless chosen, and the choice is kept on the device.
```
```diff
-  goldrush2Init, goldrush2LayerTop, goldrush2Step, GOLDRUSH3_RULES, GOLDRUSH_REV_DEEP, GR2_BED, GR2_COLS as W, GR2_DOWN, GR2_EMPTY, GR2_INPUT, GR2_LEFT, GR2_RELEASE, GR2_RIGHT, GR2_ROCK,
+  goldrush2Init, goldrush2LayerTop, goldrush2Step, GOLDRUSH3_RULES, GOLDRUSH_REV_DEEP, GOLDRUSH_REV_SIZE, GR2_BED, GR2_COLS as W, GR2_DOWN, GR2_EMPTY, GR2_INPUT, GR2_LEFT, GR2_RELEASE, GR2_RIGHT, GR2_ROCK,
```
```diff
-for (const level of LEVELS) {
-  const list = GOLDRUSH3_DEALS[level];
+for (const [rev, deals] of [[GOLDRUSH_REV_SIZE, GOLDRUSH4_DEALS], [GOLDRUSH_REV_DEEP, GOLDRUSH3_DEALS]] as const) for (const level of LEVELS) {
+  const list = deals[level];
```
```diff
-    const o = goldrush2OracleRun(seed, level, GOLDRUSH_REV_DEEP, "swipe");
+    const o = goldrush2OracleRun(seed, level, rev, "swipe");
```
```diff
-    const tag = `${level} deal seed ${seed}`;
-    const g = gradeSubmission(generateGoldrush(i, level), o.raw, 3_000);
+    const tag = `goldrushRev ${rev} ${level} deal seed ${seed}`;
+    const g = gradeSubmission(withDealOptions({ pins: rev === GOLDRUSH_REV_DEEP ? ["arcadePreDifficulty"] : [] }, () => generateGoldrush(i, level)), o.raw, 3_000);
```
```diff
-  ok(proved === list.length && list.length === 120, `${level}: ${proved} of ${list.length} proved`);
-  console.log(`  ${level}: ${proved} of ${list.length} dealt caves reach 200 at a swipe's pace through the server replay, the slowest at ${(last / 60).toFixed(1)} s, directions at least ${Math.round((closest * 1000) / 60)} ms apart`);
+  ok(proved === list.length && list.length === 120, `goldrushRev ${rev} ${level}: ${proved} of ${list.length} proved`);
+  console.log(`  goldrushRev ${rev} ${level}: ${proved} of ${list.length} dealt caves reach 200 at a swipe's pace through the server replay, the slowest at ${(last / 60).toFixed(1)} s, directions at least ${Math.round((closest * 1000) / 60)} ms apart`);
```
```diff
-  ok(generateGoldrush(3, "normal").goldrushRev === 3 && /"goldrush": "goldrushRev=3 /.test(src("lib/duel/practiceStamps.data.ts")), "the round's stamp is still goldrushRev 3");
+  ok(generateGoldrush(3, "normal").goldrushRev === 4 && /"goldrush": "goldrushRev=4 /.test(src("lib/duel/practiceStamps.data.ts")), "the round's stamp is goldrushRev 4, the controls no part of it");
```

## scripts/goldrush2-oracle.ts

```diff
- * deep dig) is the same player on its own rules (`rev` 3).
+ * deep dig) is the same player on its own rules (`rev` 3), and goldrushRev 4 (the signed size) lets it stop once a find is aboard.
```
```diff
-  goldrush2Checkpoint, goldrush2GameFor, goldrush2LayerOf, goldrush2RulesFor, GOLDRUSH_REV_DEPOT, gr2GemValue, gr2IsGem, GR2_BED, GR2_BLAST_RADIUS, GR2_CHECKPOINT_INTERVAL, GR2_COLS, GR2_CRATE, GR2_DEPOT,
-  GR2_EMPTY, GR2_INPUT, GR2_RELEASE, GR2_ROCK, GR2_RUN_TICKS, GR2_SOIL, GR2_TNT, GR2_WALK_TICKS, type Goldrush2State, type GoldrushDepotRev,
+  goldrush2Checkpoint, goldrush2GameFor, goldrush2LayerOf, goldrush2RulesFor, GOLDRUSH_REV_DEPOT, GOLDRUSH_REV_SIZE, gr2GemValue, gr2IsGem, GR2_BED, GR2_BLAST_RADIUS, GR2_CHECKPOINT_INTERVAL, GR2_COLS, GR2_CRATE, GR2_DEPOT,
+  GR2_EMPTY, GR2_GEM, GR2_INPUT, GR2_RELEASE, GR2_ROCK, GR2_RUN_TICKS, GR2_SOIL, GR2_TNT, GR2_WALK_TICKS, type Goldrush2State, type GoldrushDepotRev,
```
```diff
-  /** Drives the cells in order, then lets go; false if the vehicle was hurt, stopped or the run ended short. */
-  drive(path: readonly number[]): boolean {
+  /** Drives the cells in order, then lets go; false if the vehicle was hurt, stopped or the run ended short. `want` (goldrushRev 4):
+   * the find it drives for; once that has come aboard from alongside, the rest of the road is not needed. */
+  drive(path: readonly number[], want = -1): boolean {
```
```diff
-    while (i < path.length) {
+    while (i < path.length && !(want >= 0 && this.s.grid[want]! < GR2_GEM)) {
```
```diff
-    if (!f.drive(path)) return null;
+    if (!f.drive(path, goal(path, tnt))) return null;
```
```diff
-    d.drive(path);
+    d.drive(path, goal(path, tnt));
```

## scripts/goldrush3-standin.ts

```diff
-export function standIn(seed: number, level: Level, cap: number, think: number): { score: number; state: Goldrush2State } {
-  const game = goldrush2GameFor(level, GOLDRUSH_REV_DEEP);
+export function standIn(seed: number, level: Level, cap: number, think: number, rev: GoldrushDepotRev = GOLDRUSH_REV_DEEP): { score: number; state: Goldrush2State; raw: string } {
+  const game = goldrush2GameFor(level, rev);
```
```diff
-    if (!d.drive(pathTo(f, to))) bad.set(to, (bad.get(to) ?? 0) + 1);
+    if (!d.drive(pathTo(f, to), rev === GOLDRUSH_REV_SIZE && gr2IsGem(s.grid[to]!) ? to : -1)) bad.set(to, (bad.get(to) ?? 0) + 1);
```
```diff
-  const r = replayGoldrush3Run(seed, encodeGoldrush2Run({ seed, claimedScore: game.score(s), events: d.events, endTick: s.tick, checkpoints }), level);
+  const raw = encodeGoldrush2Run({ seed, claimedScore: game.score(s), events: d.events, endTick: s.tick, checkpoints });
+  const r = replayGoldrush2Run(seed, raw, level, undefined, rev);
```
```diff
-  return { score: r.score, state: r.state };
+  return { score: r.score, state: r.state, raw };
```

## scripts/hitme-polish-check.ts

```diff
-ok(HIT_REV_DEALT === 2 && LIVE_BANDS.hitme.rev === 2 && LIVE_BANDS.hitme.std!.rev === 2, "hitRev 2 is the stamp dealt and the live score's");
+ok(HIT_REV_DEALT === 3 && LIVE_BANDS.hitme.rev === 3 && LIVE_BANDS.hitme.std!.rev === 3, "hitRev 3 is the stamp dealt and the live score's (hitRev 2 before it, dealt below)");
+setDealPin("arcadePreDifficulty", true);
```
```diff
-ok(hitmeDealOf({ type: "hitme", seed: 1, hitRev: 1 }) !== null && hitmeDealOf({ type: "hitme", seed: 1, hitRev: 3 }) === null && hitmeDealOf({ type: "hitme", seed: 1 }) === null, "a hitRev 1 round is still read, an unknown stamp is not");
+ok(hitmeDealOf({ type: "hitme", seed: 1, hitRev: 1 }) !== null && hitmeDealOf({ type: "hitme", seed: 1, hitRev: 4 }) === null && hitmeDealOf({ type: "hitme", seed: 1 }) === null, "a hitRev 1 round is still read, an unknown stamp is not");
```

## scripts/hover-ladder-check.ts

```diff
-  ok(LIVE_BANDS.hover.rev === HOVER_REV_SKIM && LIVE_BANDS.hover.curve === HK_V17_BAND_CURVE, "LIVE_BANDS names hoverRev 17 (the agreed race) and its core line"); // Changed 31 Dec 2026 (routine consequence of hoverRev 17); before: hoverRev 16 on HR_V16_BAND_CURVE. Changed 24 Dec 2026 (Joe's standing rule): hoverRev 16 (22 Dec 2026; hoverRace-check); before: hoverRev 13 on HOVER_V12_BAND_CURVE
-  ok(/hoverRev=17\b/.test(PRACTICE_STAMPS.hover ?? ""), `practice stamps name hoverRev 17 (${PRACTICE_STAMPS.hover})`); // Changed 31 Dec 2026 (routine consequence of hoverRev 17); before: 16. Changed 24 Dec 2026 (Joe's standing rule); before: 13
-  ok((hoverPuzzle.generate() as unknown as { hoverRev: number }).hoverRev === HOVER_REV_SKIM, "practice's definition deals hoverRev 17"); // Changed 31 Dec 2026 (routine consequence of hoverRev 17); before: hoverRev 16. Changed 24 Dec 2026 (Joe's standing rule); before: hoverRev 12
+  ok(LIVE_BANDS.hover.rev === HOVER_REV_LEVELS && LIVE_BANDS.hover.curve === HK_V17_BAND_CURVE, "LIVE_BANDS names hoverRev 18 (the agreed race, its levels made real) and its core line"); // Changed 2 Jan 2027 (routine consequence of hoverRev 18); before: hoverRev 17. Changed 31 Dec 2026 (routine consequence of hoverRev 17); before: hoverRev 16 on HR_V16_BAND_CURVE. Changed 24 Dec 2026 (Joe's standing rule): hoverRev 16 (22 Dec 2026; hoverRace-check); before: hoverRev 13 on HOVER_V12_BAND_CURVE
+  ok(/hoverRev=18\b/.test(PRACTICE_STAMPS.hover ?? ""), `practice stamps name hoverRev 18 (${PRACTICE_STAMPS.hover})`); // Changed 2 Jan 2027 (routine consequence of hoverRev 18); before: 17. Changed 31 Dec 2026 (routine consequence of hoverRev 17); before: 16. Changed 24 Dec 2026 (Joe's standing rule); before: 13
+  ok((hoverPuzzle.generate() as unknown as { hoverRev: number }).hoverRev === HOVER_REV_LEVELS, "practice's definition deals hoverRev 18"); // Changed 2 Jan 2027 (routine consequence of hoverRev 18); before: hoverRev 17. Changed 31 Dec 2026 (routine consequence of hoverRev 17); before: hoverRev 16. Changed 24 Dec 2026 (Joe's standing rule); before: hoverRev 12
```
```diff
-    ok(JSON.stringify(reg) === JSON.stringify(HOVER_SKIM_LEVELS[level]), `${level}: the registry is HOVER_SKIM_LEVELS' row (${JSON.stringify(reg)})`); // Changed 31 Dec 2026 (routine consequence of hoverRev 17)
+    ok(JSON.stringify(reg) === JSON.stringify(HOVER_SKIM_LEVELS_V18[level]), `${level}: the registry is HOVER_SKIM_LEVELS_V18' row (${JSON.stringify(reg)})`); // Changed 2 Jan 2027 (routine consequence of hoverRev 18); before: HOVER_SKIM_LEVELS, hoverRev 17's. Changed 31 Dec 2026 (routine consequence of hoverRev 17)
```

## scripts/hover-standard-check.ts

```diff
-  ok(HOVER_REV_STANDARD === 10 && generateHover().hoverRev === 17, "rooms deal hoverRev 17 (the agreed race)");
+  ok(HOVER_REV_STANDARD === 10 && generateHover().hoverRev === 18, "rooms deal hoverRev 18 (the agreed race, its levels made real)"); // Changed 2 Jan 2027 (routine consequence of hoverRev 18); before: 17
```
```diff
-  ok(HOVER_REV_SKIM === 17 && /hoverRev: HOVER_REV_SKIM, timeLimitMs: HOVER_RACE_TIME_MS \}\) satisfies HoverPuzzleData/.test(stage), "practice deals hoverRev 17");
-  ok(LIVE_BANDS.hover.rev === 17 && LIVE_BANDS.hover.curve === HK_V17_BAND_CURVE, "LIVE_BANDS lists hoverRev 17 on its core line");
+  ok(HOVER_REV_LEVELS === 18 && /hoverRev: HOVER_REV_LEVELS, timeLimitMs: HOVER_RACE_TIME_MS \}\) satisfies HoverPuzzleData/.test(stage), "practice deals hoverRev 18"); // Changed 2 Jan 2027 (routine consequence of hoverRev 18); before: 17
+  ok(LIVE_BANDS.hover.rev === 18 && LIVE_BANDS.hover.curve === HK_V17_BAND_CURVE, "LIVE_BANDS lists hoverRev 18 on its core line"); // Changed 2 Jan 2027 (routine consequence of hoverRev 18); before: 17
```
```diff
-  for (const rev of [undefined, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]) {
+  for (const rev of [undefined, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]) { // Changed 2 Jan 2027 (routine consequence of hoverRev 18, the same race on other courses); before: to 17
```
```diff
-    ok((acceptIntroDemo("hover", row) !== null) === (rev === 17), `Hover intro accepts only revision 17 (tested ${rev})`);
+    ok((acceptIntroDemo("hover", row) !== null) === (rev === 17 || rev === 18), `Hover intro accepts only revisions 17 and 18 (tested ${rev})`); // Changed 2 Jan 2027 (routine consequence of hoverRev 18, the same race on other courses); before: 17 alone
```

## scripts/hover-x200-check.ts

```diff
-  ok(generateHover().hoverRev === 17 && HOVER_REV_EXPAND === 9, "rooms deal hoverRev 17 (the agreed race)"); // Changed 31 Dec 2026 (routine consequence of hoverRev 17)
+  ok(generateHover().hoverRev === 18 && HOVER_REV_EXPAND === 9, "rooms deal hoverRev 18 (the agreed race, its levels made real)"); // Changed 2 Jan 2027 (routine consequence of hoverRev 18); before: 17. Changed 31 Dec 2026 (routine consequence of hoverRev 17)
```
```diff
-  ok(/hoverRev: HOVER_REV_SKIM, timeLimitMs: HOVER_RACE_TIME_MS \}\) satisfies HoverPuzzleData/.test(stage) && playRevOf("hover", HOVER_REV_STANDARD) === HOVER_REV_EXPAND, "practice deals hoverRev 17 (hoverRev 10 is hoverRev 9's play)"); // Changed 31 Dec 2026 (routine consequence of hoverRev 17)
+  ok(/hoverRev: HOVER_REV_LEVELS, timeLimitMs: HOVER_RACE_TIME_MS \}\) satisfies HoverPuzzleData/.test(stage) && playRevOf("hover", HOVER_REV_STANDARD) === HOVER_REV_EXPAND, "practice deals hoverRev 18 (hoverRev 10 is hoverRev 9's play)"); // Changed 2 Jan 2027 (routine consequence of hoverRev 18); before: 17. Changed 31 Dec 2026 (routine consequence of hoverRev 17)
```
```diff
-  ok(LIVE_BANDS.hover.rev === 17 && LIVE_BANDS.hover.curve === HK_V17_BAND_CURVE, "the help reads the dealt curve for hoverRev 17"); // Changed 31 Dec 2026 (routine consequence of hoverRev 17)
+  ok(LIVE_BANDS.hover.rev === 18 && LIVE_BANDS.hover.curve === HK_V17_BAND_CURVE, "the help reads the dealt curve for hoverRev 18"); // Changed 2 Jan 2027 (routine consequence of hoverRev 18); before: 17. Changed 31 Dec 2026 (routine consequence of hoverRev 17)
```
```diff
-  for (const rev of [undefined, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]) { // Changed 31 Dec 2026 (routine consequence of hoverRev 17)
+  for (const rev of [undefined, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]) { // Changed 2 Jan 2027 (routine consequence of hoverRev 18); before: to 17. Changed 31 Dec 2026 (routine consequence of hoverRev 17)
```
```diff
-    ok((acceptIntroDemo("hover", row) !== null) === (rev === 17), `Hover intro accepts only revision 17 (tested ${rev})`);
+    ok((acceptIntroDemo("hover", row) !== null) === (rev === 17 || rev === 18), `Hover intro accepts only revisions 17 and 18 (tested ${rev})`); // Changed 2 Jan 2027 (routine consequence of hoverRev 18, the same race on other courses); before: 17 alone
```

## scripts/hoverRace-check.ts

```diff
-  for (const level of ["easy", "hard", "expert"] as const) ok(JSON.stringify(GAME_LEVELS["hover"]!.levels[level]!.settings) === JSON.stringify(HOVER_SKIM_LEVELS[level]), `${level}: the registry's settings are hoverRev 17's, the race dealt now`); // Changed 31 Dec 2026 (routine consequence of hoverRev 17)
+  for (const level of ["easy", "hard", "expert"] as const) ok(JSON.stringify(GAME_LEVELS["hover"]!.levels[level]!.settings) === JSON.stringify(HOVER_SKIM_LEVELS_V18[level]), `${level}: the registry's settings are hoverRev 18's, the race dealt now`); // Changed 2 Jan 2027 (routine consequence of hoverRev 18); before: hoverRev 17's. Changed 31 Dec 2026 (routine consequence of hoverRev 17)
```

## scripts/hoverSkim-check.ts

```diff
-  if (level !== "normal") ok(JSON.stringify(GAME_LEVELS["hover"]!.levels[level]!.settings) === JSON.stringify(lv), `${level}: the registry's settings are the sim's`);
+  if (level !== "normal") ok(JSON.stringify(GAME_LEVELS["hover"]!.levels[level]!.settings) === JSON.stringify(HOVER_SKIM_LEVELS_V18[level]), `${level}: the registry's settings are hoverRev 18's, the race dealt now`); // Changed 2 Jan 2027 (routine consequence of hoverRev 18)
```

## scripts/hoverSkim-players.ts

```diff
-  const game = hoverSkimGameFor(level, best);
+  const game = hoverSkimGameFor(level, best, o.rev);
```
```diff
-    path: number[];
+    back: Node | null;
+    /** The engines it got here by (-1 at the start of a look). */
+    act: number;
```
```diff
-    let row: Node[] = [{ s, path: [], w: 0 }];
+    used = 0;
+    let row: Node[] = [{ s, back: null, act: -1, w: 0 }];
```
```diff
-          const q = { ...n.s };
+          const q = take(n.s);
```
```diff
-          const w = worth(q, s) - (n.path.length && n.path[n.path.length - 1] !== a ? 1.5 : 0);
+          const w = worth(q, s) - (n.act >= 0 && n.act !== a ? 1.5 : 0);
```
```diff
-          if (!h || w > h.w) by.set(k, { s: q, path: [...n.path, a], w });
+          if (!h) by.set(k, { s: q, back: n, act: a, w });
+          else if (w > h.w) {
+            h.s = q;
+            h.back = n;
+            h.act = a;
+            h.w = w;
+          } else used--;
```
```diff
-        const q = { ...n.s };
+        const q = copyInto(n.s, spare);
```
```diff
-    const path = pick.path;
+    const path = pathOf(pick);
```
```diff
-export function hkServer(seed: number, level: Level, best: number, f: HkFlight) {
-  const game = hoverSkimGameFor(level, best);
+export function hkServer(seed: number, level: Level, best: number, f: HkFlight, rev?: number) {
+  const game = hoverSkimGameFor(level, best, rev);
```
```diff
-  return { raw, result: replayHoverSkimRun(seed, raw, level, best) };
+  return { raw, result: replayHoverSkimRun(seed, raw, level, best, undefined, rev) };
```
```diff
-export function hkPlay(seed: number, level: Level, best: number, changes: readonly (readonly [number, number])[]): HkFlight {
-  const game = hoverSkimGameFor(level, best);
+export function hkPlay(seed: number, level: Level, best: number, changes: readonly (readonly [number, number])[], rev?: number): HkFlight {
+  const game = hoverSkimGameFor(level, best, rev);
```

## scripts/hoverSkim-proof.ts

```diff
- * Hover hoverRev 17's proof runs (scripts/fixtures/hoverSkim-proof.json.gz, written by hoverSkim-deal.ts): for every dealt course the
- * engines held in the best run its time is scored against, as [tick, engines] changes. A tool for the checks and recorders.
+ * Hover's proof runs on hoverRev 17 (scripts/fixtures/hoverSkim-proof.json.gz, written by hoverSkim-deal.ts) and hoverRev 18
+ * (hover-levels-proof.json.gz, hover-levels-deal.ts): for every dealt course the engines held in the best run its time is scored
+ * against, as [tick, engines] changes. A tool for the checks and recorders.
```
```diff
-let kept: Record<Level, HkProof[]> | null = null;
-export const hoverSkimProofs = (): Record<Level, HkProof[]> =>
-  (kept ??= JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/hoverSkim-proof.json.gz", import.meta.url))).toString()) as Record<Level, HkProof[]>);
+const kept = new Map<number, Record<Level, HkProof[]>>();
+export function hoverSkimProofs(rev: number = HOVER_REV_SKIM): Record<Level, HkProof[]> {
+  let all = kept.get(rev);
+  if (!all) {
+    const file = rev >= HOVER_REV_LEVELS ? "hover-levels-proof" : "hoverSkim-proof";
+    kept.set(rev, (all = JSON.parse(gunzipSync(readFileSync(new URL(`./fixtures/${file}.json.gz`, import.meta.url))).toString()) as Record<Level, HkProof[]>));
+  }
+  return all;
+}
```
```diff
-export function hoverSkimProofRun(level: Level, p: HkProof) {
-  const f = hkPlay(p.seed, level, p.best, p.acts);
-  return { ...hkServer(p.seed, level, p.best, f), events: f.events };
+export function hoverSkimProofRun(level: Level, p: HkProof, rev: number = HOVER_REV_SKIM) {
+  const f = hkPlay(p.seed, level, p.best, p.acts, rev);
+  return { ...hkServer(p.seed, level, p.best, f, rev), events: f.events };
```
```diff
-export function hoverSkimBestRun(seed: number, level: Level, best: number) {
-  const p = hoverSkimProofs()[level].find((q) => q.seed === seed && q.best === best);
-  if (p) return hoverSkimProofRun(level, p);
-  const f = hkFly(seed, level, HK_PLAYERS["proof"]!, 1, best);
-  return { ...hkServer(seed, level, best, f), events: f.events };
+export function hoverSkimBestRun(seed: number, level: Level, best: number, rev: number = HOVER_REV_SKIM) {
+  const p = hoverSkimProofs(rev)[level].find((q) => q.seed === seed && q.best === best);
+  if (p) return hoverSkimProofRun(level, p, rev);
+  const f = hkFly(seed, level, HK_PLAYERS["proof"]!, 1, best, { rev });
+  return { ...hkServer(seed, level, best, f, rev), events: f.events };
```

## scripts/hud-bands-lib.ts

```diff
-      const draw = puzzle.tiltRev === 15 ? (await m("tiltTable.renderer")).tableStageGame(art, { width: 0, height: 0 }).draw : art.draw;
+      const draw = (puzzle.tiltRev ?? 0) >= 15 ? (await m("tiltTable.renderer")).tableStageGame(art, { width: 0, height: 0 }).draw : art.draw;
```

## scripts/intro-demo-check.ts

```diff
-      if (p.type !== "orbit" || (p.orbitRev !== ORBIT_REV3 && p.orbitRev !== ORBIT_REV_RACE && p.orbitRev !== ORBIT_REV_CRAFT && !start)) return orbitGame as unknown as AnyGame;
+      if (p.type !== "orbit" || (p.orbitRev !== ORBIT_REV3 && p.orbitRev !== ORBIT_REV_RACE && p.orbitRev !== ORBIT_REV_CRAFT && p.orbitRev !== ORBIT_REV_PACED && !start)) return orbitGame as unknown as AnyGame;
```
```diff
-      if ((p.orbitRev === ORBIT_REV_OC || p.orbitRev === ORBIT_REV_CHASE || p.orbitRev === ORBIT_REV_RACE || p.orbitRev === ORBIT_REV_CRAFT) && p.planets && p.planets.length > 0) return { ...orbitRev3Game, init: orbitStartForPuzzle(p)! } as unknown as AnyGame; // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
+      if ((p.orbitRev === ORBIT_REV_OC || p.orbitRev === ORBIT_REV_CHASE || p.orbitRev === ORBIT_REV_RACE || p.orbitRev === ORBIT_REV_CRAFT || p.orbitRev === ORBIT_REV_PACED) && p.planets && p.planets.length > 0) return { ...orbitRev3Game, init: orbitStartForPuzzle(p)! } as unknown as AnyGame; // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
```

## scripts/joulz-replay-entry.ts

```diff
-    const [seed, best] = SWERVE_V7_DEAL.normal[7]!;
+    const [seed, best] = SWERVE_V8_DEAL.normal[7]!;
```
```diff
-    const seed = DOWNHILL5_DEAL.normal[7]![0]!;
+    const seed = DOWNHILL6_DEAL.normal[7]![0]!;
```

## scripts/level-clocks-check.ts

```diff
- *     game at every level (the audit's 24 places in 15 games included; Exact Expert 120, Summit Expert 32).
+ *     game at every level (the audit's 24 places in 15 games included; Exact Expert 120, Summit Expert 40 since tripeaksRev 9).
```
```diff
-check(gameSeconds("tripeaks", "expert") === 32 && gameSeconds("fivehands", "expert") === 60, "Summit Expert says 32 s and Five Hands Expert 60 s");
+check(gameSeconds("tripeaks", "expert") === 40 && gameSeconds("fivehands", "expert") === 60, "Summit Expert says 40 s and Five Hands Expert 60 s");
```

## scripts/live-cueball-check.ts

```diff
-  POOL_BALL_R_V7_UNITS as R, POOL_BAULK_Y, POOL_BLACK, POOL_CL, POOL_CUE, POOL_INPUT_SHOT, POOL_POCKETS, POOL_REV, POOL_SPIN2_CENTRE, POOL_V8_TRIAL, poolGameFor, poolScore, poolShot2, type PoolBall,
+  POOL_BALL_R_V7_UNITS as R, POOL_BAULK_Y, POOL_BLACK, POOL_CL, POOL_CUE, POOL_INPUT_SHOT, POOL_POCKETS, POOL_REV_CUE, POOL_SPIN2_CENTRE, POOL_V8_TRIAL, poolGameFor, poolScore, poolShot2, type PoolBall,
```
```diff
-  const solo = poolGameFor(POOL_REV);
+  const solo = poolGameFor(POOL_REV_CUE);
```

## scripts/minigolf-v7-check.ts

```diff
-// 3. The deal.
+// 3. The deal (rooms deal golfRev 8 since 2 Jan 2027: the same holes and pars on its own points).
+setDealPin("arcadePreDifficulty", true);
```

## scripts/moon-gestures-check.ts

```diff
-    [[], 11],
+    [["arcadePreDifficulty"], 11],
+    [[], 12],
```

## scripts/moon-race-check.ts

```diff
-  MOON_RACE_LEVELS, MOON_RACE_STD_SPEC, MOON_REV_RACE, moonRaceBody, moonRaceGames, moonRaceInit, moonRaceMetres, moonRaceRise, moonRaceScore, moonRaceShare, moonRaceStdParts, moonRaceStep, moonRaceSummitM,
+  MOON_RACE_LEVELS, MOON_RACE_STD_SPEC, MOON_REV_RACE, MOON_TALL_LEVELS, moonRaceBody, moonRaceGames, moonRaceInit, moonRaceMetres, moonRaceRise, moonRaceScore, moonRaceShare, moonRaceStdParts, moonRaceStep, moonRaceSummitM,
```
```diff
-  const cfg = MOON_RACE_LEVELS[level];
-  const shown = gameLevelSettings<Record<string, number>>("ricochet", level) ?? { ...RICOCHET_NORMAL, targetS: 34, knockM: 4.5 };
+  // The display copy is the live stamp's (ricoRev 12 since 2 Jan 2027; its blades' gap is the one at the top of the tower).
+  const cfg = MOON_TALL_LEVELS[level];
+  const shown = gameLevelSettings<Record<string, number>>("ricochet", level) ?? { ...RICOCHET_NORMAL, targetS: 4400 / 60, knockM: 7 };
```
```diff
-    shown["summitM"] === cfg.summit / 40 && shown["targetS"] === cfg.target / 60 && shown["bladeGapPx"] === cfg.blade[0] && shown["knockM"] === cfg.knock / 40 && shown["lanterns"] === cfg.chain && Math.abs(shown["ice"]! - cfg.mix[1] / patches) < 0.01,
-    `levels: ${level}: gameLevels.ts mirrors MOON_RACE_LEVELS`,
+    shown["summitM"] === cfg.summit / 40 && shown["targetS"] === cfg.target / 60 && shown["bladeGapPx"] === cfg.bladeTop![0] && shown["knockM"] === cfg.knock / 40 && shown["lanterns"] === cfg.chain && Math.abs(shown["ice"]! - cfg.mix[1] / patches) < 0.01,
+    `levels: ${level}: gameLevels.ts mirrors MOON_TALL_LEVELS`,
```
```diff
-  for (const word of ["crouch", "Ice", "Moss", "Vines", "Ledges", "lantern", "summit", "150 m", "190 m", "200 m", "210 m"]) ok(help.includes(word), `help: says "${word}"`);
+  for (const word of ["crouch", "Ice", "Moss", "Vines", "Ledges", "lantern", "summit", "550 m", "525 m", "490 m", "480 m"]) ok(help.includes(word), `help: says "${word}"`);
```

## scripts/moon-race-oracle.ts

```diff
-  for (const w of [0, 4, 9, 15, 24]) for (const d of [0, 8, 12, 16]) out.push(d ? [...tap(t0 + w), ...tap(t0 + w + d)] : tap(t0 + w));
+  for (const w of (n.s.rev ?? 0) >= MOON_REV_TALL ? WAITS_TALL : WAITS) for (const d of [0, 8, 12, 16]) out.push(d ? [...tap(t0 + w), ...tap(t0 + w + d)] : tap(t0 + w));
```
```diff
-  for (let g = 0; g < 160 && beam.length; g++) {
+  // ricoRev 12's tower is nearly three times as tall, and its leaps a fifth longer.
+  const tall = rev >= MOON_REV_TALL;
+  const pace = tall ? 1260 : 1050;
+  for (let g = 0; g < (tall ? 320 : 160) && beam.length; g++) {
```
```diff
-        if (!c || c.s.tick >= (best?.s.tick ?? NINJA_RUN_TICKS)) continue;
+        if (!c || c.s.tick >= (best?.s.tick ?? moonRaceTicks(rev))) continue;
```
```diff
-    beam = [...next.values()].sort((a, b) => b.s.y - b.s.tick * 1050 - (a.s.y - a.s.tick * 1050) || a.s.tick - b.s.tick).slice(0, keep);
+    const order = [...next.values()].sort((a, b) => b.s.y - b.s.tick * pace - (a.s.y - a.s.tick * pace) || a.s.tick - b.s.tick);
+    beam = tall ? spread(order, keep) : order.slice(0, keep);
```

## scripts/nightshift-check.ts

```diff
-ok(nightshiftDealOf({ type: "nightshift", seed: 1, shiftRev: 3 }) === null && nightshiftDealOf({ type: "nightshift", seed: 1.5, shiftRev: 1 }) === null && nightshiftDealOf({ type: "nightshift", seed: 1, shiftRev: 1, level: "normal" }) === null, "the guard refuses other stamps, odd seeds and a stamped Normal");
+ok(nightshiftDealOf({ type: "nightshift", seed: 1, shiftRev: 4 }) === null && nightshiftDealOf({ type: "nightshift", seed: 1.5, shiftRev: 1 }) === null && nightshiftDealOf({ type: "nightshift", seed: 1, shiftRev: 1, level: "normal" }) === null, "the guard refuses other stamps, odd seeds and a stamped Normal");
```

## scripts/nightshift-heist-check.ts

```diff
-  NS2, NS_BEAT, NS_COLS, NS_CYCLE_STEPS, NS_FREEZE_BEATS, NS_HEIST_LEVELS, NS_LIVE, NS_QUIET, NS_ROWS, NS_TILES, NS_WARMING, SHIFT_REV_DEALT, T_FLOOR, T_WALL,
+  NS2, NS_BEAT, NS_COLS, NS_CYCLE_STEPS, NS_FREEZE_BEATS, NS_HEIST_LEVELS, NS_LIVE, NS_PACE_LEVELS, NS_QUIET, NS_ROWS, NS_TILES, NS_WARMING, SHIFT_REV_DEALT, T_FLOOR, T_WALL,
```
```diff
-ok(SHIFT_REV_DEALT === 2, "stamp: rooms deal shiftRev 2");
+ok(SHIFT_REV_DEALT === 3, "stamp: rooms deal shiftRev 3");
+// shiftRev 2 as rooms dealt it until the difficulty pass (2 Jan 2027, shiftRev 3).
+setDealPin("arcadePreDifficulty", true);
```
```diff
-  const lv = NS_HEIST_LEVELS[level];
+  const lv = NS_PACE_LEVELS[level];
```
```diff
-  const want = { guards: lv.guards.join("-"), sentries: h.sentries.join("-"), cameras: h.cameras.join("-"), lights: h.lights.join("-"), doors: h.doors.join("-"), guardBeats: lv.guardBeats, reach: lv.reach, spread: lv.spread, crates: lv.crates, parPct: lv.parPct };
+  const want = { guards: lv.guards.join("-"), sentries: h.sentries.join("-"), cameras: h.cameras.join("-"), lights: h.lights.join("-"), doors: h.doors.join("-"), guardBeats: lv.guardBeats, reach: lv.reach, spread: lv.spread, crates: lv.crates, parPct: lv.parPct, nonePct: lv.nonePct };
```

## scripts/nightshift-heist-deal.ts

```diff
- *   bun scripts/nightshift-heist-deal.ts [--check]
+ * With --rev=3 it is shiftRev 3's deal (2 Jan 2027), the same rule on that stamp's floors: src/lib/duel/nightshiftDealV3.server.ts.
+ *
+ *   bun scripts/nightshift-heist-deal.ts [--rev=3] [--check]
```
```diff
-export const heistPuzzle = (seed: number, level: ActionLevel): PuzzleData =>
-  ({ type: "nightshift", seed, shiftRev: 2, ...(level === "normal" ? {} : { level }), timeLimitMs: nightshiftTimeMs(level) }) as PuzzleData;
+export const heistPuzzle = (seed: number, level: ActionLevel, rev = 2): PuzzleData =>
+  ({ type: "nightshift", seed, shiftRev: rev, ...(level === "normal" ? {} : { level }), timeLimitMs: nightshiftTimeMs(level) }) as PuzzleData;
```
```diff
-export function heistProof(seed: number, level: ActionLevel, events: ArcadeInputEvent[] = nightshiftOracleEvents(seed, level, 2)) {
-  const run = phoneRun(seed, level, events, 2);
-  return { ...run, ...graded(heistPuzzle(seed, level), run.raw) };
+export function heistProof(seed: number, level: ActionLevel, events?: ArcadeInputEvent[], rev = 2) {
+  const run = phoneRun(seed, level, events ?? nightshiftOracleEvents(seed, level, rev), rev);
+  return { ...run, ...graded(heistPuzzle(seed, level, rev), run.raw) };
```
```diff
-export const heistTries = (seed: number, level: ActionLevel): number => nsInit(seed, level, 2).floors.reduce((n, f) => n + f.tries!, 0);
+export const heistTries = (seed: number, level: ActionLevel, rev = 2): number => nsInit(seed, level, rev).floors.reduce((n, f) => n + f.tries!, 0);
```
```diff
-export function heistKeep(level: ActionLevel, seed: number): boolean {
-  if (heistTries(seed, level) > NS_DEAL_TRIES) return false;
-  const o = heistProof(seed, level);
+export function heistKeep(level: ActionLevel, seed: number, rev = 2): boolean {
+  if (heistTries(seed, level, rev) > NS_DEAL_TRIES) return false;
+  const o = heistProof(seed, level, undefined, rev);
```
```diff
-  const hands = nightshiftHandsEvents(seed, level);
-  const h = heistProof(seed, level, hands);
+  const hands = nightshiftHandsEvents(seed, level, rev);
+  const h = heistProof(seed, level, hands, rev);
```
```diff
-    file: "src/lib/duel/nightshiftDealV2.server.ts",
-    doc: `Night Shift's proved deal on shiftRev 2 (the bank heist, 22 Dec 2026; built by \`bun scripts/nightshift-heist-deal.ts\`,\n * do not edit): for each level, the seeds on which the oracle, and the same walk with a person's hands, clear all three\n * floors unseen for exactly 200 through the server's grade of the dealt puzzle.`,
-    name: "NIGHTSHIFT_V2_DEAL",
-    pick: "nightshiftDealSeedV2",
+    file: `src/lib/duel/nightshiftDealV${REV}.server.ts`,
+    doc: `Night Shift's proved deal on shiftRev ${REV} (${REV === 3 ? "2 Jan 2027" : "the bank heist, 22 Dec 2026"}; built by \`bun scripts/nightshift-heist-deal.ts${REV === 3 ? " --rev=3" : ""}\`,\n * do not edit): for each level, the seeds on which the oracle, and the same walk with a person's hands, clear all three\n * floors unseen for exactly 200 through the server's grade of the dealt puzzle.`,
+    name: `NIGHTSHIFT_V${REV}_DEAL`,
+    pick: `nightshiftDealSeedV${REV}`,
```
```diff
-    keep: heistKeep,
+    keep: (level, seed) => heistKeep(level, seed, REV),
```

## scripts/no-run-check.ts

```diff
-// Slipstream since 31 Dec 2026: Downhill's race (downhillRev 5) no longer reaches the finish with nobody playing.
-ok(idleWon.has("tilt") && idleFinished.has("slipstream"), "some games' replays win or finish with nobody playing");
+// Curl Champ since 2 Jan 2027: Slipstream's longer race (slipstreamRev 4) no longer reaches the finish with nobody playing.
+ok(idleWon.has("tilt") && idleFinished.has("curling"), "some games' replays win or finish with nobody playing");
```

## scripts/onebolt2-lib.ts

```diff
-export function onebolt2RunOf(seed: number, level: Level, events: readonly ArcadeInputEvent[]): Onebolt2Run {
-  let s = oneboltInit(seed, level, BOLT_REV_DRAW);
+export function onebolt2RunOf(seed: number, level: Level, events: readonly ArcadeInputEvent[], rev: number = BOLT_REV_DRAW): Onebolt2Run {
+  let s = oneboltInit(seed, level, rev);
```
```diff
-  return { raw, events: [...events], state: s, result: replayOneboltRun(seed, raw, level, undefined, BOLT_REV_DRAW) };
+  return { raw, events: [...events], state: s, result: replayOneboltRun(seed, raw, level, undefined, rev) };
```
```diff
-export function proveEvents2(seed: number, level: Level, width = 10): ArcadeInputEvent[] | null {
-  let at: Line2 = { s: oneboltInit(seed, level, BOLT_REV_DRAW), ev: [], f: newFinger(), cost: 0 };
+export function proveEvents2(seed: number, level: Level, width = 10, rev: number = BOLT_REV_DRAW): ArcadeInputEvent[] | null {
+  let at: Line2 = { s: oneboltInit(seed, level, rev), ev: [], f: newFinger(), cost: 0 };
```
```diff
-export function proveRun2(seed: number, level: Level): Onebolt2Run | null {
+export function proveRun2(seed: number, level: Level, rev: number = BOLT_REV_DRAW): Onebolt2Run | null {
```
```diff
-    const ev = proveEvents2(seed, level, width);
+    const ev = proveEvents2(seed, level, width, rev);
```
```diff
-    const r = onebolt2RunOf(seed, level, ev);
+    const r = onebolt2RunOf(seed, level, ev, rev);
```
```diff
-export function playAs2(hands: Hands2, seed: number, level: Level, salt = 1, log?: ArcadeInputEvent[]): ObState {
-  const s = oneboltInit(seed, level, BOLT_REV_DRAW);
+export function playAs2(hands: Hands2, seed: number, level: Level, salt = 1, log?: ArcadeInputEvent[], rev: number = BOLT_REV_DRAW): ObState {
+  const s = oneboltInit(seed, level, rev);
```
```diff
-          for (const { i } of left.slice(0, hands === "beginner" ? 1 : hands === "good" ? 2 : 4)) for (const way of strokesFor(s, i, hands === "beginner")) {
+          for (const { i } of left.slice(0, hands === "beginner" ? 1 : hands === "good" ? 2 : 4)) for (const line of strokesFor(s, i, hands === "beginner")) {
```
```diff
-              st ??= way;
+              st ??= line;
```
```diff
-            const got = reach2({ s, ev: [], f, cost: 0 }, way);
+            const got = reach2({ s, ev: [], f, cost: 0 }, line);
```
```diff
-            const c = got.s.ht + (hands === "great" ? toGo2(got.s) : 0);
+            const c = got.s.ht + (hands === "great" ? toGo2(got.s) + 60 * (wrong.get(way(`${s.hall}:${s.wired.at(-1) ?? -1}`, line)) ?? 0) : 0);
```
```diff
-              st = way;
+              st = line;
```

## scripts/orbit-chase-check.ts

```diff
-  ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_CRAFT, "5b: LIVE_BANDS lists orbitRev 21");
-  ok(String((PRACTICE_STAMPS as Record<string, string>).orbit).split(" ").includes(`orbitRev=${ORBIT_REV_CRAFT}`), "5c: PRACTICE_STAMPS carry orbitRev 21");
-  ok(orbitXpRev(ORBIT_REV_CHASE) && orbitXpRev(ORBIT_REV_RACE) && orbitXpRev(ORBIT_REV_CRAFT) && !orbitXpRev(ORBIT_REV_CRAFT + 1), "5d: orbitRev 19 (and 20 and 21) keeps the expansion's view and features");
+  ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_PACED, "5b: LIVE_BANDS lists orbitRev 22");
+  ok(String((PRACTICE_STAMPS as Record<string, string>).orbit).split(" ").includes(`orbitRev=${ORBIT_REV_PACED}`), "5c: PRACTICE_STAMPS carry orbitRev 22");
+  ok(orbitXpRev(ORBIT_REV_CHASE) && orbitXpRev(ORBIT_REV_RACE) && orbitXpRev(ORBIT_REV_CRAFT) && orbitXpRev(ORBIT_REV_PACED) && !orbitXpRev(ORBIT_REV_PACED + 1), "5d: orbitRev 19 (and 20, 21 and 22) keeps the expansion's view and features");
```

## scripts/orbit-craft-check.ts

```diff
-/* 1. */
+/* 1. orbitRev 21 is dealt with arcadePreDifficulty pinned since orbitRev 22 (2 Jan 2027; orbit-paced-check). */
```

## scripts/orbit-expand-check.ts

```diff
-ok((LIVE_BANDS as any).orbit.rev === ORBIT_REV_CRAFT && (LIVE_BANDS as any).orbit.strictRev === ORBIT_REV_STRICT && JSON.stringify((LIVE_BANDS as any).orbit.curve) === JSON.stringify(ORBIT_V20_BAND_CURVE) && ORBIT_V13_BAND_CURVE.units.length > 0, "LIVE_BANDS lists the live orbitRev (21, the bigger craft, after 20, the race to the sun, after 19, no checkpoint button on 18's Overcharge on 17's lost flight on bigger planets on grace, after the fuel meter and orbitRev 13's play on the arcade standard) with the race's straight line and orbitRev 10 as its score-band revision"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
+ok((LIVE_BANDS as any).orbit.rev === ORBIT_REV_PACED && (LIVE_BANDS as any).orbit.strictRev === ORBIT_REV_STRICT && JSON.stringify((LIVE_BANDS as any).orbit.curve) === JSON.stringify(ORBIT_V20_BAND_CURVE) && ORBIT_V13_BAND_CURVE.units.length > 0, "LIVE_BANDS lists the live orbitRev (22, the longer race, after 21, the bigger craft, and 20, the race to the sun, after 19, no checkpoint button on 18's Overcharge on 17's lost flight on bigger planets on grace, after the fuel meter and orbitRev 13's play on the arcade standard) with the race's straight line and orbitRev 10 as its score-band revision"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on) // Changed 2 Jan 2027 (the difficulty pass: orbitRev 22 is the live stamp)
```
```diff
-  ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_CRAFT\) return null/.test(src), "Orbit's intro demo stays stopped (the still shows) until one is recorded on orbitRev 21"); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17: the demo rule names 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on) // Changed under Joe's rule of 24 Dec 2026 (routine consequence of orbitRev 21, the bigger craft: the demo rule names the live stamp)
+  ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_PACED\) return null/.test(src), "Orbit's intro demo stays stopped (the still shows) until one is recorded on orbitRev 22"); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17: the demo rule names 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on) // Changed under Joe's rule of 24 Dec 2026 (routine consequence of orbitRev 21, the bigger craft: the demo rule names the live stamp) // Changed 2 Jan 2027 (the difficulty pass: orbitRev 22 is the live stamp)
```

## scripts/orbit-fuel-check.ts

```diff
-  ok((LIVE_BANDS as Record<string, { rev: number; curve: unknown }>).orbit!.rev === ORBIT_REV_CRAFT && ORBIT_STD_V18.rev === ORBIT_REV_OC && JSON.stringify(ORBIT_STD_V18.parts) === JSON.stringify(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST, "LIVE_BANDS carries the live orbitRev (21, the bigger craft, after 20, the race to the sun, after 19, no checkpoint button on 18's Overcharge on 17's lost flight on bigger planets on grace, on orbitRev 14's parts) and ORBIT_STD_V18 orbitRev 18"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
+  ok((LIVE_BANDS as Record<string, { rev: number; curve: unknown }>).orbit!.rev === ORBIT_REV_PACED && ORBIT_STD_V18.rev === ORBIT_REV_OC && JSON.stringify(ORBIT_STD_V18.parts) === JSON.stringify(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST, "LIVE_BANDS carries the live orbitRev (22, the longer race, after 21, the bigger craft, and 20, the race to the sun, after 19, no checkpoint button on 18's Overcharge on 17's lost flight on bigger planets on grace, on orbitRev 14's parts) and ORBIT_STD_V18 orbitRev 18"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on) // Changed 2 Jan 2027 (the difficulty pass: orbitRev 22 is the live stamp)
```
```diff
-  ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_CRAFT\) return null/.test(demo), "Orbit's intro demo stays stopped until one is recorded on orbitRev 21 (the stamp rooms deal)"); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17: the demo rule names 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on) // Changed under Joe's rule of 24 Dec 2026 (routine consequence of orbitRev 21, the bigger craft: the demo rule names the live stamp)
+  ok(/data\.type === "orbit" && demo\?\.puzzle\.type === "orbit" && demo\.puzzle\.orbitRev !== ORBIT_REV_PACED\) return null/.test(demo), "Orbit's intro demo stays stopped until one is recorded on orbitRev 22 (the stamp rooms deal)"); // Changed with Joe's approval, 23 Nov 2026 (D5's orbitRev 17: the demo rule names 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on) // Changed under Joe's rule of 24 Dec 2026 (routine consequence of orbitRev 21, the bigger craft: the demo rule names the live stamp) // Changed 2 Jan 2027 (the difficulty pass: orbitRev 22 is the live stamp)
```

## scripts/orbit-lost-check.ts

```diff
-  ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_CRAFT && ORBIT_STD_V18.rev === ORBIT_REV_OC && json(ORBIT_STD_V18.parts) === json(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST && ORBIT_STD_V17.parts.reduce((a, x) => a + x.max, 0) === 200 && json(ORBIT_STD_V17.parts.map((x) => [x.key, x.max])) === json(ORBIT_STD.parts.map((x) => [x.key, x.max])), "LIVE_BANDS carries orbitRev 21, ORBIT_STD_V18 orbitRev 18, ORBIT_STD_V17's (orbitRev 16's parts and maxima on its own lines, 200)"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
+  ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_PACED && ORBIT_STD_V18.rev === ORBIT_REV_OC && json(ORBIT_STD_V18.parts) === json(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST && ORBIT_STD_V17.parts.reduce((a, x) => a + x.max, 0) === 200 && json(ORBIT_STD_V17.parts.map((x) => [x.key, x.max])) === json(ORBIT_STD.parts.map((x) => [x.key, x.max])), "LIVE_BANDS carries orbitRev 22, ORBIT_STD_V18 orbitRev 18, ORBIT_STD_V17's (orbitRev 16's parts and maxima on its own lines, 200)"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on) // Changed 2 Jan 2027 (the difficulty pass: orbitRev 22 is the live stamp)
```
```diff
-  ok(/orbitRev=21\b/.test(PRACTICE_STAMPS["orbit"] ?? ""), `PRACTICE_STAMPS reads orbitRev=21 (${PRACTICE_STAMPS["orbit"]})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
+  ok(/orbitRev=22\b/.test(PRACTICE_STAMPS["orbit"] ?? ""), `PRACTICE_STAMPS reads orbitRev=22 (${PRACTICE_STAMPS["orbit"]})`); // The difficulty pass, 2 Jan 2027 (was 21); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
```

## scripts/orbit-overhaul-check.ts

```diff
-  ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_CRAFT && ORBIT_STD_V18.rev === ORBIT_REV_OC && JSON.stringify(ORBIT_STD_V18.parts) === JSON.stringify(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST, "LIVE_BANDS carries orbitRev 21 and ORBIT_STD_V18 orbitRev 18 (orbitRev 17's lines, orbitRev 15's parts)"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
-  ok(String((PRACTICE_STAMPS as Record<string, string>).orbit).split(" ").includes(`orbitRev=${ORBIT_REV_CRAFT}`), "PRACTICE_STAMPS carry orbitRev 21"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
+  ok((LIVE_BANDS as Record<string, { rev: number }>).orbit!.rev === ORBIT_REV_PACED && ORBIT_STD_V18.rev === ORBIT_REV_OC && JSON.stringify(ORBIT_STD_V18.parts) === JSON.stringify(ORBIT_STD_V17.parts) && ORBIT_STD_V17.rev === ORBIT_REV_LOST, "LIVE_BANDS carries orbitRev 22 and ORBIT_STD_V18 orbitRev 18 (orbitRev 17's lines, orbitRev 15's parts)"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on) // Changed 2 Jan 2027 (the difficulty pass: orbitRev 22 is the live stamp)
+  ok(String((PRACTICE_STAMPS as Record<string, string>).orbit).split(" ").includes(`orbitRev=${ORBIT_REV_PACED}`), "PRACTICE_STAMPS carry orbitRev 22"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on) // Changed 2 Jan 2027 (the difficulty pass: orbitRev 22 is the live stamp)
```
```diff
-    ok(big.orbitXpRev(ORBIT_REV_BIG) && big.orbitXpRev(ORBIT_REV_LOST) && big.orbitXpRev(ORBIT_REV_OC) && big.orbitXpRev(ORBIT_REV_CHASE) && big.orbitXpRev(ORBIT_REV_RACE) && big.orbitXpRev(ORBIT_REV_CRAFT) && !big.orbitXpRev(ORBIT_REV_CRAFT + 1), "orbitRev 16 to 21 keep the expansion's view, features and corner"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on)
+    ok(big.orbitXpRev(ORBIT_REV_BIG) && big.orbitXpRev(ORBIT_REV_LOST) && big.orbitXpRev(ORBIT_REV_OC) && big.orbitXpRev(ORBIT_REV_CHASE) && big.orbitXpRev(ORBIT_REV_RACE) && big.orbitXpRev(ORBIT_REV_CRAFT) && big.orbitXpRev(ORBIT_REV_PACED) && !big.orbitXpRev(ORBIT_REV_PACED + 1), "orbitRev 16 to 22 keep the expansion's view, features and corner"); // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19: the live stamp moves on) // Changed 2 Jan 2027 (the difficulty pass: orbitRev 22 is the live stamp)
```

## scripts/orbit-race-check.ts

```diff
-  isRaceState, OR, orbitShown, ORBIT_RACE_LEVELS, ORBIT_RACE_OF, ORBIT_RACE_STD_SPEC, raceCourseFrom, raceDepth, raceFlight, raceGain, raceInit, racePlanet, raceRate, raceRing, raceSpeed, raceStep, raceUnits,
+  isRaceState, OR, orbitShown, ORBIT_PACED_LEVELS, ORBIT_RACE_LEVELS, ORBIT_RACE_OF, ORBIT_RACE_STD_SPEC, raceCourseFrom, raceDepth, raceFlight, raceGain, raceInit, racePlanet, raceRate, raceRing, raceSpeed, raceStep, raceUnits,
```
```diff
-  ok(p.orbitRev === 21 && JSON.stringify([p.planets, p.holes, p.extras]) === JSON.stringify([row.p, row.h, row.x]), `rooms: ${level} deals orbitRev 21 on the bank's course for its seed`);
+  ok(p.orbitRev === 22 && JSON.stringify([p.planets, p.holes, p.extras]) === JSON.stringify([row.p, row.h, row.x]), `rooms: ${level} deals orbitRev 22 on orbitRev 21's bank course for its seed`);
```
```diff
-      JSON.stringify(shown) === JSON.stringify({ ringPx: cfg.ring, lapTicks: cfg.lap, belts: cfg.belts, fields: cfg.fields, moons: cfg.moons, holes: cfg.holes, gapPx: cfg.gap, targetTicks: cfg.target }),
-      `levels: ${level}: gameLevels.ts mirrors ORBIT_RACE_LEVELS`,
+      JSON.stringify(shown) === JSON.stringify({ ringPx: cfg.ring, lapTicks: cfg.lap, belts: cfg.belts, fields: cfg.fields, moons: cfg.moons, holes: cfg.holes, gapPx: cfg.gap, targetTicks: ORBIT_PACED_LEVELS[level].target }),
+      `levels: ${level}: gameLevels.ts mirrors ORBIT_RACE_LEVELS, and orbitRev 22's target`,
```
```diff
-  for (const word of ["charge", "middle", "Moons", "Black holes", "every five planets", "buzzer", "sun"]) ok(help.includes(word), `help: says "${word}"`);
+  for (const word of ["charge", "middle", "Moons", "Black holes", "furthest planet", "buzzer", "sun"]) ok(help.includes(word), `help: says "${word}"`);
+  withDealOptions({ pins: ["arcadePreDifficulty"] }, () => ok(JSON.stringify(PUZZLE_INSTRUCTIONS.orbit).includes("every five planets"), 'help: orbitRev 21 says "every five planets"'));
```

## scripts/orbit-race-oracle.ts

```diff
-export const raceStateCourse = (s: OrbitRaceState): RaceCourse => ({ planets: s.planets, holes: s.holes!, moons: s.moons as never, fields: s.fields as never, ...(s.race.body === undefined ? {} : { body: s.race.body }) });
+export const raceStateCourse = (s: OrbitRaceState): RaceCourse => ({ planets: s.planets, holes: s.holes!, moons: s.moons as never, fields: s.fields as never, ...(s.race.body === undefined ? {} : { body: s.race.body }), ...(s.race.paced ? { paced: s.race.paced } : {}) });
```
```diff
-    if (!(s.hold ?? 0) && !(s.warp ?? 0) && s.flying === 0) {
+    if (!(s.hold ?? 0) && !(s.warp ?? 0) && s.flying === 0 && raceLit(s.race)) {
```

## scripts/overcharge-o1-check.ts

```diff
-const LIVE_REV: Partial<Record<string, number>> = { blockfall: 6, hover: 17, burst: 18, wavefront: 19 }; // Changed 31 Dec 2026 (routine consequence of hoverRev 17: hover was 16)
+const LIVE_REV: Partial<Record<string, number>> = { blockfall: 7, hover: 18, burst: 19, wavefront: 20 }; // Changed 2 Jan 2027 (routine consequence of hoverRev 18: hover was 17). Changed 31 Dec 2026 (routine consequence of hoverRev 17: hover was 16)
```

## scripts/overcharge-o2-check.ts

```diff
-    later: { pin: "pinballPreCalls", rev: PIN_REV_PLUNGER, demos: false }, // pinRev 13 since 23 Dec 2026 (was PIN_REV_TALL)
+    later: { pin: "pinballPreCalls", rev: PIN_REV_BUILD, demos: false }, // pinRev 14 since 2 Jan 2027 (was PIN_REV_PLUNGER, PIN_REV_TALL)
```
```diff
-    later: { pin: "rallyPreRedesign", rev: 17, demos: false }, // rallyRev 17 since 22 Dec 2026 (was rev: 16); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15)
+    later: { pin: "rallyPreRedesign", rev: 18, demos: false }, // rallyRev 18 since 2 Jan 2027 (was rev: 17); rallyRev 17 since 22 Dec 2026 (was rev: 16); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15)
```
```diff
-    later: { pin: "beatPreRedesign", rev: 16, demos: false }, // beatRev 16 since 22 Dec 2026 (was rev: 15, demos: true); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15)
+    later: { pin: "beatPreRedesign", rev: 17, demos: false }, // beatRev 17 since 2 Jan 2027, the difficulty pass (was rev: 16); beatRev 16 since 22 Dec 2026 (was rev: 15, demos: true); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15)
```

## scripts/overcharge-o3-check.ts

```diff
-    after: { pin: "ricoPreVines", rev: 11, dropped: true }, // Changed 25 Dec 2026 (Joe's standing rule): rooms deal ricoRev 10 (the bigger Captain, 24 Dec 2026); before: rev: 9.
+    after: { pin: "ricoPreVines", rev: 12, dropped: true }, // Changed 25 Dec 2026 (Joe's standing rule): rooms deal ricoRev 10 (the bigger Captain, 24 Dec 2026); before: rev: 9.
```
```diff
-    after: { pin: "bastionPreBig", rev: 9, dropped: true }, // Changed with Joe's approval, 19 Dec 2026 (the Action redesign build: orbitRev 19 and bastionRev 7 now deal after the Overcharge stamps)
+    after: { pin: "bastionPreBig", rev: 10, dropped: true }, // bastionRev 10: the difficulty pass, 2 Jan 2027. Changed with Joe's approval, 19 Dec 2026 (the Action redesign build: orbitRev 19 and bastionRev 7 now deal after the Overcharge stamps)
```
```diff
-    after: { pin: "orbitPreChase", rev: 21, dropped: true }, // Changed with Joe's approval, 19 Dec 2026 (the Action redesign build: orbitRev 19 and bastionRev 7 now deal after the Overcharge stamps)
+    after: { pin: "orbitPreChase", rev: 22, dropped: true }, // orbitRev 22: the difficulty pass, 2 Jan 2027. Changed with Joe's approval, 19 Dec 2026 (the Action redesign build: orbitRev 19 and bastionRev 7 now deal after the Overcharge stamps)
```

## scripts/overcharge-o4-check.ts

```diff
-const LIVE_REV: Partial<Record<string, number>> = { mahjong: 7, tripeaks: 8, clayshoot: 15, whack: 8 };
+const LIVE_REV: Partial<Record<string, number>> = { mahjong: 8, tripeaks: 9, clayshoot: 15, whack: 8 };
```

## scripts/pastlives-bots.ts

```diff
-  const o = PAST_LEVELS[level];
+  const o = pastLevelAt(level, rev);
```
```diff
-      for (let k = 0; k < lag; k++) ({ x: sx, y: sy } = pastMove(s.plan.walls, sx, sy, s.tx, s.ty, o.speed, rev));
+      let on = { x: s.tx, y: s.ty };
+      for (let k = 0; k < lag; k++) {
+        for (const q of pending) if (q[0] === s.tick + 1 + k) on = { x: q[1], y: q[2] };
+        ({ x: sx, y: sy } = pastMove(s.plan.walls, sx, sy, on.x, on.y, o.speed, rev));
+      }
```
```diff
-          if (k === turn + 1) t = pastClampTarget(c.x, c.y);
+          if (k === turn + 1 && !there) t = pastClampTarget(c.x, c.y);
```
```diff
-          if (Math.hypot(c.x * U - x, c.y * U - y) < 25 * U) return cost * 10 + k;
+          if (there && k >= there + 14) return cost * 10 + there;
+          if (!there && Math.hypot(c.x * U - x, c.y * U - y) < 25 * U) {
+            if (!after || c.x !== cell.x || c.y !== cell.y) return cost * 10 + k;
+            there = k;
+            t = pastClampTarget(after.x, after.y);
+          }
```
```diff
-      pending.push([s.tick + 1 + lag, t.x, t.y]);
+      // One finger: a move never lands before the one decided ahead of it.
+      pending.push([Math.max(s.tick + 1 + lag, pending.at(-1)?.[0] ?? 0), t.x, t.y]);
```

## scripts/pastlives-check.ts

```diff
-  PAST_BODY, PAST_BOTTOM, PAST_CELL, PAST_COVER_HIT, PAST_CROSS_NEAR, PAST_INPUT_TARGET, PAST_LEFT, PAST_LEVELS, PAST_RIGHT, PAST_RUN_TICKS, PAST_START_X, PAST_START_Y, PAST_TOP, pastCrossing, pastGameFor, pastGhostAt, pastPlan, pastRingCell, pastStdParts, pastStep, type PastState,
+  PAST_BODY, PAST_BOTTOM, PAST_CELL, PAST_COVER_HIT, PAST_CROSS_NEAR, PAST_INPUT_TARGET, PAST_LEFT, PAST_LEVELS, PAST_LEVELS_V3, PAST_RIGHT, PAST_RUN_TICKS, PAST_START_X, PAST_START_Y, PAST_TOP, pastCrossing, pastGameFor, pastGhostAt, pastPlan, pastRingCell, pastStdParts, pastStep, type PastState,
```
```diff
-  ok(how.includes(`Easy is ${L[0]!.lives.length} lives`) && how.includes(`Normal is ${L[1]!.lives.length}`) && how.includes(`Hard is ${L[2]!.lives.length}`), "levels: the help says the same lives");
+  const now = LEVELS.map((l) => PAST_LEVELS_V3[l].lives.length);
+  ok(how.includes(`Easy is ${now[0]} lives`) && how.includes(`Normal is ${now[1]}`) && how.includes(`Hard is ${now[2]}`), "levels: the help says the same lives");
```
```diff
-  ok(how.includes(`finish the last life in ${PAST_LEVELS.normal.fullAt / 60} s`), "levels: the help's target time is Normal's own");
+  ok(how.includes(`finish the last life in ${PAST_LEVELS_V3.normal.fullAt / 60} s`), "levels: the help's target time is Normal's own");
```
```diff
-  ok(pastDealOf({ type: "pastlives", seed: 5, pastRev: 3 } as never) === null, "deal: a revision this app does not know is refused");
+  ok(pastDealOf({ type: "pastlives", seed: 5, pastRev: 4 } as never) === null, "deal: a revision this app does not know is refused");
```

## scripts/pastlives-lazy.ts

```diff
-  const o = PAST_LEVELS[level];
+  const o = pastLevelAt(level, rev);
```

## scripts/pastlives-oracle.ts

```diff
-  const back = PAST_LEVELS[s.level].back;
+  const back = pastLevelAt(s.level, s.rev).back;
```
```diff
-  const speed = PAST_LEVELS[s.level].speed;
+  const speed = pastLevelAt(s.level, s.rev).speed;
```

## scripts/pastlives-polish-check.ts

```diff
-  PAST_BOTTOM, PAST_CROSS_AHEAD, PAST_INPUT_TARGET, PAST_LEFT, PAST_REV, PAST_RIGHT, PAST_TOP, pastGameFor, pastInit, pastMeeting, pastMove, pastPlan, type PastRev, type PastState,
+  PAST_BOTTOM, PAST_CROSS_AHEAD, PAST_INPUT_TARGET, PAST_LEFT, PAST_REV_CORNERS, PAST_RIGHT, PAST_TOP, pastGameFor, pastInit, pastMeeting, pastMove, pastPlan, type PastRev, type PastState,
```
```diff
-  ok(dealt.every((d, i) => d.every((p) => p.pastRev === 2 && p.pastRev === PAST_REV && pastDealt(LEVELS[i]!).includes(p.seed))), "deal: every level deals pastRev 2 from its own list");
+  ok(dealt.every((d, i) => d.every((p) => p.pastRev === 2 && p.pastRev === PAST_REV_CORNERS && pastDealt(LEVELS[i]!).includes(p.seed))), "deal: every level deals pastRev 2 from its own list");
```
```diff
-  ok([1, 2].every((r) => pastDealOf(puzzle("normal", 5, r)) !== null) && [0, 3, undefined].every((r) => pastDealOf(puzzle("normal", 5, r as never)) === null), "deal: revisions 1 and 2 are read, any other refused");
+  ok([1, 2].every((r) => pastDealOf(puzzle("normal", 5, r)) !== null) && [0, 4, undefined].every((r) => pastDealOf(puzzle("normal", 5, r as never)) === null), "deal: revisions 1 and 2 are read, any other refused");
```

## scripts/pinball-90-check.ts

```diff
-  ok((generatePuzzle("pinball") as any).pinRev === 13 && pinRunTicksFor(13) === pinRunTicksFor(PIN_REV_LONG), "rooms deal pinRev 13, on the same 90 s run");
+  ok((generatePuzzle("pinball") as any).pinRev === 14 && pinRunTicksFor(14) === 115 * 60 && pinRunTicksFor(13) === pinRunTicksFor(PIN_REV_LONG), "rooms deal pinRev 14 on 115 s; pinRev 13 keeps the same 90 s run");
```
```diff
-  ok(LIVE_BANDS.pinball.rev === 13 && playRevOf("pinball", 10) === PIN_REV_STD && pinball5Game.score === pinballGameForAny(PIN_REV_LONG).score, "the help reads pinRev 13 (pinRev 10 keeps pinRev 6's play, pinRev 5's rounds their curve)"); // pinRev 11, 22 Dec 2026 (was playRevOf("pinball", LIVE_BANDS.pinball.rev))
+  ok(LIVE_BANDS.pinball.rev === 14 && playRevOf("pinball", 10) === PIN_REV_STD && pinball5Game.score === pinballGameForAny(PIN_REV_LONG).score, "the help reads pinRev 14 (pinRev 10 keeps pinRev 6's play, pinRev 5's rounds their curve)"); // pinRev 11, 22 Dec 2026 (was playRevOf("pinball", LIVE_BANDS.pinball.rev))
```
```diff
-  ok(/90 seconds/.test(help) && !/one minute/.test(help), "the help says 90 seconds");
+  ok(/115 seconds/.test(help) && !/one minute/.test(help), "the help says 115 seconds");
```

## scripts/pinball-check.ts

```diff
-  ok((generatePuzzle("pinball") as any).pinRev === 13, "rooms deal pinRev 13");
+  ok((generatePuzzle("pinball") as any).pinRev === 14, "rooms deal pinRev 14");
```

## scripts/pinball-ladder-check.ts

```diff
-  ok(LIVE_BANDS.pinball.rev === PIN_REV_LADDER + 4 && LIVE_BANDS.pinball.curve === PIN_V11_BAND_CURVE && LIVE_BANDS.pinball.std === PIN_CALL_STD_V13, "LIVE_BANDS reads pinRev 13, its core line and its spec"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER + 1, PIN_V9_BAND_CURVE, PIN_STD_SPEC_V10)
-  ok(standardPinball.spec === PIN_CALL_STD_V13 && stdSpecMax(PIN_CALL_STD) === 200 && PIN_STD_SPEC_V9.rev === PIN_REV_LADDER && PIN_STD_SPEC_V10.rev === PIN_REV_LADDER + 1 && JSON.stringify(PIN_STD_SPEC_V10.parts) === JSON.stringify(PIN_STD_SPEC_V9.parts) && stdSpecMax(PIN_STD_SPEC_V10) === 200, "the standard's spec is pinRev 13's; pinRev 10's is pinRev 9's parts; each 200 in all"); // pinRev 11, 22 Dec 2026 (was spec === PIN_STD_SPEC_V10)
+  ok(LIVE_BANDS.pinball.rev === PIN_REV_LADDER + 5 && LIVE_BANDS.pinball.curve === PIN_V14_BAND_CURVE && LIVE_BANDS.pinball.std === PIN_BUILD_STD, "LIVE_BANDS reads pinRev 14, its core line and its spec"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER + 1, PIN_V9_BAND_CURVE, PIN_STD_SPEC_V10)
+  ok(standardPinball.spec === PIN_BUILD_STD && stdSpecMax(PIN_CALL_STD) === 200 && PIN_STD_SPEC_V9.rev === PIN_REV_LADDER && PIN_STD_SPEC_V10.rev === PIN_REV_LADDER + 1 && JSON.stringify(PIN_STD_SPEC_V10.parts) === JSON.stringify(PIN_STD_SPEC_V9.parts) && stdSpecMax(PIN_STD_SPEC_V10) === 200, "the standard's spec is pinRev 14's; pinRev 10's is pinRev 9's parts; each 200 in all"); // pinRev 11, 22 Dec 2026 (was spec === PIN_STD_SPEC_V10)
```
```diff
-  ok((pinballPuzzle.generate() as any).pinRev === PIN_REV_LADDER + 4, "the practice definition deals pinRev 13"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER)
-  ok(/pinballArtGameForAny\(PIN_REV_PLUNGER\)/.test(readFileSync("src/puzzles/pinball.tsx", "utf8")), "the intro still is drawn on pinRev 13"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER)
-  ok(/pinRev=13\b/.test(PRACTICE_STAMPS.pinball ?? ""), `the practice stamps name pinRev 13 (${PRACTICE_STAMPS.pinball})`); // pinRev 11, 22 Dec 2026 (was pinRev=10); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  ok((pinballPuzzle.generate() as any).pinRev === PIN_REV_LADDER + 5, "the practice definition deals pinRev 14"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER)
+  ok(/pinballArtGameForAny\(PIN_REV_BUILD\)/.test(readFileSync("src/puzzles/pinball.tsx", "utf8")), "the intro still is drawn on pinRev 14"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER)
+  ok(/pinRev=14\b/.test(PRACTICE_STAMPS.pinball ?? ""), `the practice stamps name pinRev 14 (${PRACTICE_STAMPS.pinball})`); // pinRev 11, 22 Dec 2026 (was pinRev=10); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```
```diff
-    ok(sorted(GAME_LEVELS.pinball?.levels?.[level]?.settings) === sorted(PIN_CALL_LEVELS[level]), `${level}: the registry mirrors the sim's table`); // pinRev 11, 22 Dec 2026 (was sorted(lv), pinRev 9's row)
+    ok(sorted(GAME_LEVELS.pinball?.levels?.[level]?.settings) === sorted(PIN_BUILD_LEVELS[level]), `${level}: the registry mirrors the sim's table`); // pinRev 11, 22 Dec 2026 (was sorted(lv), pinRev 9's row)
```

## scripts/pinball-standard-check.ts

```diff
-  ok((generatePuzzle("pinball") as any).pinRev === 13, "rooms deal pinRev 13");
+  ok((generatePuzzle("pinball") as any).pinRev === 14, "rooms deal pinRev 14");
```
```diff
-  ok(live.rev === 13 && live.std === PIN_CALL_STD_V13 && live.curve === PIN_V11_BAND_CURVE && playRevOf("pinball", 10) === PIN_REV_STD && PIN_STD_SPEC_V10.rev === 10 && JSON.stringify(PIN_STD_SPEC_V10.parts) === JSON.stringify(PIN_STD_SPEC_V9.parts) && PIN_STD_SPEC_V9.parts.length === PIN_STD_SPEC_V7.parts.length && PIN_STD_SPEC_V7.parts.length === PIN_STD_SPEC.parts.length, "LIVE_BANDS lists pinRev 13 and its spec; pinRev 10 keeps pinRev 9's parts"); // pinRev 11, 22 Dec 2026 (was live.std?.rev === 10 on pinRev 9's parts and curve)
+  ok(live.rev === 14 && live.std === PIN_BUILD_STD && live.curve === PIN_V14_BAND_CURVE && playRevOf("pinball", 10) === PIN_REV_STD && PIN_STD_SPEC_V10.rev === 10 && JSON.stringify(PIN_STD_SPEC_V10.parts) === JSON.stringify(PIN_STD_SPEC_V9.parts) && PIN_STD_SPEC_V9.parts.length === PIN_STD_SPEC_V7.parts.length && PIN_STD_SPEC_V7.parts.length === PIN_STD_SPEC.parts.length, "LIVE_BANDS lists pinRev 14 and its spec; pinRev 10 keeps pinRev 9's parts"); // pinRev 11, 22 Dec 2026 (was live.std?.rev === 10 on pinRev 9's parts and curve)
```
```diff
-  ok(help.score.includes(stdHelpLines(PIN_CALL_STD)), `the help states the parts: ${help.score}`); // pinRev 11, 22 Dec 2026 (was PIN_STD_SPEC_V9); // Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9)
+  ok(help.score.includes(stdHelpLines(PIN_BUILD_STD)), `the help states the parts: ${help.score}`); // pinRev 11, 22 Dec 2026 (was PIN_STD_SPEC_V9); // Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9)
```
```diff
-  ok(!/multiplier/i.test(how) && /90 seconds/.test(how), "the help's how lines don't promise a multiplier and say 90 seconds");
+  ok(!/multiplier/i.test(how) && /115 seconds/.test(how), "the help's how lines don't promise a multiplier and say 115 seconds");
```

## scripts/pinball11-player.ts

```diff
-const gameOf = (rev: number, level: Level): Game => (rev === PIN_REV_PLUNGER ? pinball13For(level) : rev === PIN_REV_TALL ? pinball12For(level) : pinball11For(level));
+const gameOf = (rev: number, level: Level): Game => (rev === PIN_REV_BUILD ? pinball14For(level) : rev === PIN_REV_PLUNGER ? pinball13For(level) : rev === PIN_REV_TALL ? pinball12For(level) : pinball11For(level));
```
```diff
-  for (const k of Object.keys(PIN_CALL_MAX) as (keyof typeof PIN_CALL_MAX)[]) v += p[k];
+  for (const k of Object.keys(max) as (keyof typeof max)[]) v += p[k];
```
```diff
-  const rest = 200 - v - (PIN_CALL_MAX.table - p.table);
-  if (p.table < PIN_CALL_MAX.table) v += (rest === 0 ? 3 : 1) * (near(s.bumps, T.bumpsAPoint) + near(s.slings, T.slingsAPoint) + near(s.spins, T.spinsAPoint));
+  // All the goals' points: 200 to pinRev 13; pinRev 14 pays its ball bonus beside them.
+  const all = Object.values(max).reduce((a: number, b) => a + b, 0);
+  const rest = all - v - (max.table - p.table);
+  if (p.table < max.table) v += (rest === 0 ? 3 : 1) * (near(s.bumps, T.bumpsAPoint) + near(s.slings, T.slingsAPoint) + near(s.spins, T.spinsAPoint));
```
```diff
-  if (p.table < PIN_CALL_MAX.table && p.jackpots >= PIN_CALL_MAX.jackpots) v += p4Multiball(s) ? 24 + 5.6 * s.extras.length : 8 * s.locks + 4 * s.lockLit;
+  if (p.table < max.table && p.jackpots >= max.jackpots) v += p4Multiball(s) ? 24 + 5.6 * s.extras.length : 8 * s.locks + 4 * s.lockLit;
```
```diff
-  if (p.jackpots < PIN_CALL_MAX.jackpots && !p4Multiball(s)) v += (s.lockLit ? 6 : 0) + 7 * s.locks;
-  if (s.tick < s.mbUntil && p.jackpots < PIN_CALL_MAX.jackpots) {
+  if (p.jackpots < max.jackpots && !p4Multiball(s)) v += (s.lockLit ? 6 : 0) + 7 * s.locks;
+  if (s.tick < s.mbUntil && p.jackpots < max.jackpots) {
```
```diff
-  if (p.letters < PIN_CALL_MAX.letters) v += 0.2 * pinCallLetters(s);
+  if (p.letters < max.letters) v += 0.2 * pinCallLetters(s);
```
```diff
-  constructor(readonly g: Game, seed: number, readonly roll: () => number) {
+  constructor(readonly g: Game, seed: number, readonly roll: () => number, readonly hands: PinHands | null = null) {
```
```diff
-    const { g, roll } = this;
+    const { g, roll, hands } = this;
+    const react = hands?.react ?? REACT;
+    const blur = () => (hands ? (roll() + roll() - 1) * hands.blur : 0);
```
```diff
-        const t = s.tick + Math.max(1, REACT - s.charge);
+        const t = s.tick + Math.max(1, react - s.charge);
```
```diff
-            const v = worth(end.state) - danger(end.state) + roll() * 3;
+            const v = worth(end.state) - danger(end.state) + roll() * 3 + blur();
```
```diff
-          const v = worth(end.state) - danger(end.state) + roll() * 3;
+          const v = worth(end.state) - danger(end.state) + roll() * 3 + blur();
```
```diff
-    const from = Math.max(s.tick + 1, at.bounced + REACT);
+    const from = Math.max(s.tick + 1, at.bounced + react);
```
```diff
-      const v = worth(next.state) - danger(next.state) + 0.03 * (next.state.tick - until) + roll() * 1.5;
+      const v = worth(next.state) - danger(next.state) + 0.03 * (next.state.tick - until) + roll() * 1.5 + blur();
```
```diff
-    if (!multi) {
+    if (!multi && hands?.deep !== false) {
```
```diff
-            if (press <= f.next.tick || press < f.at.bounced + REACT || press - last < MOVE) continue;
+            if (press <= f.next.tick || press < f.at.bounced + react || press - last < MOVE) continue;
```
```diff
-    commit(best.list, best.until);
+    // A weaker thumb lands a little off the moment it meant.
+    const off = hands && best.list.length ? Math.max(hands.off(), s.tick + 1 - best.list[0]!.t) : 0;
+    commit(off ? best.list.map((e) => ({ ...e, t: e.t + off })) : best.list, best.until + off);
```
```diff
-export function play(seed: number, level: Level, attempt = 0, rev: number = PIN_REV_CALLS): ArcadeInputEvent[] {
-  const p = new Player(gameOf(rev, level), seed, rng(Math.imul(seed ^ 0x5bd1e995, attempt + 1) + attempt));
+export function play(seed: number, level: Level, attempt = 0, rev: number = PIN_REV_CALLS, hands: PinHands | null = null): ArcadeInputEvent[] {
+  const p = new Player(gameOf(rev, level), seed, rng(Math.imul(seed ^ 0x5bd1e995, attempt + 1) + attempt), hands);
```

## scripts/pinball13-check.ts

```diff
-/* 1. The deal. */
+/* 1. The deal (rooms deal pinRev 14 since 2 Jan 2027). */
+setDealPin("arcadePreDifficulty", true);
```

## scripts/pool-check.ts

```diff
-ok(POOL_REV === 9 && POOL_REV_V4 === 4 && POOL_REV_V1 === 1, `rooms deal poolRev 9 (${POOL_REV}); poolRev 8, 7, 6, 5 and 4 kept for stored rounds`);
+ok(POOL_REV === 10 && POOL_REV_V4 === 4 && POOL_REV_V1 === 1, `rooms deal poolRev 10 (${POOL_REV}); poolRev 9, 8, 7, 6, 5 and 4 kept for stored rounds`);
```

## scripts/pool-levels-check.ts

```diff
- *   3. The registry (gameLevels.ts) mirrors the sim's tables: Easy 5, Normal 10, Hard 10, Expert 15 a foul, and each
+ *   3. The registry (gameLevels.ts) mirrors the sim's tables (poolRev 10's fouls since 2 Jan 2027: Easy 5, Normal 5, Hard 8, Expert 10), and each
```
```diff
-  ok(!!s && s.foul === POOL_LEVEL_FOUL[lv] && s.preview === POOL_LEVEL_PREVIEW[lv], `${lv}: a foul costs ${POOL_LEVEL_FOUL[lv]}, the preview "${POOL_LEVEL_PREVIEW[lv]}"`);
+  ok(!!s && s.foul === POOL_V10_FOUL[lv] && s.preview === POOL_LEVEL_PREVIEW[lv], `${lv}: a foul costs ${POOL_V10_FOUL[lv]}, the preview "${POOL_LEVEL_PREVIEW[lv]}"`);
```

## scripts/pool-v6-check.ts

```diff
-  ok(POOL_REV_ZONES === 6 && POOL_REV === 9, "poolRev 6 is dealt with poolPreBigBall pinned (rooms deal poolRev 9 since 23 Dec 2026: pool-v9-check)");
+  ok(POOL_REV_ZONES === 6 && POOL_REV === 10, "poolRev 6 is dealt with poolPreBigBall pinned (rooms deal poolRev 10 since 2 Jan 2027)");
```

## scripts/pool-v7-check.ts

```diff
-  ok(POOL_REV === 9 && poolRevOf(7) === 7 && poolRevOf(8) === 8 && poolRevOf(9) === 9 && poolRevOf(10) === 1, "poolRev 7 is a stored revision of its own");
+  ok(POOL_REV === 10 && poolRevOf(7) === 7 && poolRevOf(8) === 8 && poolRevOf(9) === 9 && poolRevOf(10) === 10 && poolRevOf(11) === 1, "poolRev 7 is a stored revision of its own");
```

## scripts/pool-v8-check.ts

```diff
-  POOL_AIM, POOL_BLACK, POOL_CUE, POOL_REV, POOL_ROLL, POOL_V8_TRIAL, type PoolBall, type PoolState,
+  POOL_AIM, POOL_BLACK, POOL_CUE, POOL_REV, POOL_ROLL, POOL_V8_TRIAL, POOL_V10_FOUL, type PoolBall, type PoolState,
```
```diff
-  ok(p.poolRev === 7 && POOL_BANK_V7.includes(p.seed) && POOL_REV === 9, "pinned, rooms deal poolRev 7 from its own bank");
+  ok(p.poolRev === 7 && POOL_BANK_V7.includes(p.seed) && POOL_REV === 10, "pinned, rooms deal poolRev 7 from its own bank");
```
```diff
-  ok((["easy", "hard", "expert"] as const).every((l) => { const g = gameLevelSettings<{ foul: number; preview: string }>("pool", l); return g?.foul === POOL_V8_TRIAL[l].foul && g.preview === POOL_V8_TRIAL[l].preview; }), "gameLevels.ts mirrors the trial values");
+  ok((["easy", "hard", "expert"] as const).every((l) => { const g = gameLevelSettings<{ foul: number; preview: string }>("pool", l); return g?.foul === POOL_V10_FOUL[l] && g.preview === POOL_V8_TRIAL[l].preview; }), "gameLevels.ts mirrors the trial values");
```

## scripts/pool-v9-check.ts

```diff
- *  8. rooms deal poolRev 9 from poolRev 8's bank with its words; under `poolPreCue`, poolRev 8 with its own.
+ *  8. rooms deal poolRev 10 (since 2 Jan 2027: poolRev 9 on its own points) from poolRev 8's bank with its words; under `poolPreCue`, poolRev 8 with its own.
```
```diff
-  for (const level of POOL_V8_LEVELS) ok(deals(level).every((p) => p.poolRev === 9 && POOL_BANK_V8[level].includes(p.seed) && (p.level ?? "normal") === level), `${level}: rooms deal poolRev 9 from the level's bank`);
+  for (const level of POOL_V8_LEVELS) ok(deals(level).every((p) => p.poolRev === 10 && POOL_BANK_V8[level].includes(p.seed) && (p.level ?? "normal") === level), `${level}: rooms deal poolRev 10 from the level's bank`);
```
```diff
-  ok(POOL_REV === 9 && POOL_REV_CUE === 9 && POOL_REV_AGREED === 8 && poolRevOf(9) === 9 && poolRevOf(8) === 8, "poolRev 9 is a stamp of its own");
+  ok(POOL_REV === 10 && POOL_REV_CUE === 9 && POOL_REV_AGREED === 8 && poolRevOf(9) === 9 && poolRevOf(8) === 8, "poolRev 9 is a stamp of its own");
```

## scripts/practice-challenge-numbers.ts

```diff
-    specs.push({ parts: [{ label: "Treasure", max: MATCHUP_V16_TREASURE_MAX, of: MATCHUP_V16_LEVELS.expert.full.treasure }, { label: "Colour goals", max: MATCHUP_V16_GOALS_MAX, of: MATCHUP_V16_LEVELS.normal.full.goals }, { label: "Refills", max: MATCHUP_V16_REFILL_MAX }] });
+    specs.push({ parts: [{ label: "Treasure", max: MATCHUP_V17_TREASURE_MAX, of: MATCHUP_V17_LEVELS.expert.full.treasure }, { label: "Colour goals", max: MATCHUP_V17_GOALS_MAX, of: MATCHUP_V17_LEVELS.normal.full.goals }, { label: "Refills", max: MATCHUP_V17_REFILL_MAX }] });
```
```diff
-    specs.push({ parts: [{ label: "Par times", max: TILT_V15_PAR, of: TILT_T_MAZES }] });
+    specs.push({ parts: [{ label: "Par times", max: TILT_V16_TIME, of: TILT_T_MAZES }] });
```
```diff
-    "ricochet.scroll-keeper": { say: [[190, MOON_RACE_LEVELS.normal.summit / 40]] },
-    "ricochet.moonwalker": { th: [[200, MOON_RACE_LEVELS.hard.summit / 40]] },
+    "ricochet.scroll-keeper": { say: [[525, MOON_TALL_LEVELS.normal.summit / 40]] },
+    "ricochet.moonwalker": { th: [[490, MOON_TALL_LEVELS.hard.summit / 40]] },
```
```diff
-    "pinball.jackpot": { say: [[3, 1 + (maxOf("pinball", "Jackpots") - PIN_CALL_TUNING.jackpotFirst) / PIN_CALL_TUNING.jackpotNext]] },
+    "pinball.jackpot": { say: [[3, 3]] },
```
```diff
-    "wavefront.not-a-scratch": { th: [[1, 1], [3, WAV_LIVES]] },
+    "wavefront.not-a-scratch": { th: [[1, 1], [0, 0], [3, WAV_LIVES]] },
```
```diff
-    "bullseye.dead": { say: [[10, of("bullseye", "Inner tens")]] },
+    // bullRev 13 (2 Jan 2027): the inner tens part counts twelve arrows; this goal still asks for ten of them.
+    "bullseye.dead": { say: [[10, 10]] },
```
```diff
-    "curling.house-clearance": { say: [[4, of("curling", "Final house")]] },
+    "curling.house-clearance": { say: [[3, of("curling", "Final house")]] },
```
```diff
-    "freecell.all-home": { say: [[40, FC_STD_SPEC_V8.parts[0]?.of ?? NaN]] },
-    "freecell.card-sharp": { say: [[32, withinS("freecell", "Speed")]] },
+    "freecell.all-home": { say: [[36, FC_STD_SPEC_V9.parts[0]?.of ?? NaN]] },
+    "freecell.card-sharp": { say: [[28, withinS("freecell", "Speed")]] },
```
```diff
-    // Since 26 Dec 2026 (mahjongRev 7): the whole clock, MAHJONG_TWO_SECONDS.
-    "mahjong.tile-rush": { say: [[75, MAHJONG_TWO_SECONDS]] },
+    // Since 26 Dec 2026 the whole clock; mahjongRev 8's Hard clock is the same 75 s.
+    "mahjong.tile-rush": { say: [[75, MAHJONG_CLOCKS.hard.seconds]] },
```
```diff
-    "hitme.card-counter": { say: [[26, HITME_LEVELS.normal.goal], [21, 21]], th: [[90, HITME_STD_SPEC.parts.find((p) => p.key === "goals")!.max]] },
+    "hitme.card-counter": { say: [[30, HITME_LEVELS_V3.normal.goal], [21, 21]], th: [[110, HITME_STD_SPEC_V3.parts.find((p) => p.key === "goals")!.max]] },
```
```diff
-    "pastlives.standing-room-only": { say: [[12, PAST_LEVELS.hard.lives.length]] },
+    "pastlives.standing-room-only": { say: [[10, PAST_LEVELS_V3.hard.lives.length]] },
```

## scripts/practice-goals-check.ts

```diff
-// Pinball: J-O-U-L-Z (25) in one run.
+// Pinball: J-O-U-L-Z (20 since pinRev 14, 2 Jan 2027; was 25) in one run.
```
```diff
-check(st.value === 8 && st.status === "progress" && Math.abs(st.progress - 8 / 25) < 1e-9, `J-O-U-L-Z 8 of 25 in progress (got ${st.value}, ${st.status})`);
+check(st.value === 8 && st.status === "progress" && Math.abs(st.progress - 8 / 20) < 1e-9, `J-O-U-L-Z 8 of 20 in progress (got ${st.value}, ${st.status})`);
```

## scripts/puckrush-check.ts

```diff
-  PR_INPUT_SHOT, PR_LEVELS, PR_LEVEL_ORDER, PR_ORACLE_WAIT, PR_OUT_GOAL, PR_PROOF_MAX_TICKS, PR_RUN_TICKS, PR_U, PR_VMAX,
-  PR2_TRIAL, PUCKRUSH_REV, prDeal, prInit, prShotAt, prStep, prTryShot, puckRushGameFor, puckRushScore, type PrLevel, type PrState,
+  PR_INPUT_SHOT, PR_LEVELS, PR_LEVEL_ORDER, PR_ORACLE_WAIT, PR_OUT_GOAL, PR_PROOF_MAX_TICKS, PR_RUN_TICKS, PR_VMAX,
+  PUCKRUSH_REV, prDeal, prInit, prShotAt, prStep, prTryShot, puckRushGameFor, puckRushScore, type PrLevel, type PrState,
```
```diff
-const tu = (v: number) => Math.round((v / PR_U) * 1000) / 1000;
```
```diff
-  const plain = GAME_LEVELS.puckrush?.levels[level]?.settings as Record<string, unknown> | undefined;
-  const r = PR_LEVELS[level];
-  ok(
-    !!plain &&
-      plain["goal"] === tu(2 * r.goalHalf) &&
-      plain["keeper"] === tu(r.keeperR) &&
-      plain["reach"] === tu(r.reach) &&
-      plain["keeperSpeed"] === tu(r.keeperSpeed) &&
-      plain["delay"] === r.delay &&
-      plain["spin"] === r.spinAcc &&
-      plain["target"] === PR2_TRIAL[level].target &&
-      plain["pillars"] === PR2_TRIAL[level].pillars.length &&
-      plain["bar"] === (PR2_TRIAL[level].bar !== null),
-    `levels: GAME_LEVELS.puckrush.${level} mirrors PR_LEVELS.${level} and puckRev 2's PR2_TRIAL.${level}`,
-  );
+  // Since puckRev 4 (2 Jan 2027) the plain data is the sim's PR4_LEVELS, quarter by quarter (arcade-difficulty/proofs/puckrush.ts).
+  const plain = GAME_LEVELS.puckrush?.levels[level]?.settings;
+  ok(!!plain && JSON.stringify(plain) === JSON.stringify(build.levels![level]), `levels: GAME_LEVELS.puckrush.${level} mirrors PR4_LEVELS.${level}`);
```

## scripts/racing-check.ts

```diff
-  ok(RACING_REV_DEALT === 6 && G3.init(seed0).rev === 3 && G3.runTicks === RACING_V2_RUN_TICKS, "racingRev 3 runs as before (racingRev 2's run: the lights, then the 90-second race); racingRev 6 is dealt (22 Dec 2026, the agreed gameplay decisions)"); // Changed with Joe's approval, 27 Nov 2026 (D6)
+  ok(RACING_REV_DEALT === 7 && G3.init(seed0).rev === 3 && G3.runTicks === RACING_V2_RUN_TICKS, "racingRev 3 runs as before (racingRev 2's run: the lights, then the 90-second race); racingRev 7 is dealt (2 Jan 2027, the difficulty pass)"); // Changed with Joe's approval, 27 Nov 2026 (D6)
```
```diff
-    if (p.racingRev !== 6 || !RACING_DEAL_V4.includes(p.seed)) dealt = false; // Changed with Joe's approval, 27 Nov 2026 (D6)
+    if (p.racingRev !== 7 || !RACING_DEAL_V4.includes(p.seed)) dealt = false; // Changed with Joe's approval, 27 Nov 2026 (D6)
```
```diff
-  ok(dealt, "rooms and practice deal racingRev 6 from the rev-4 deal (racingRev 3's deal unchanged above)");
+  ok(dealt, "rooms and practice deal racingRev 7 from the rev-4 deal (racingRev 3's deal unchanged above)");
```

## scripts/racing-oracle.ts

```diff
-export function racingV6Drive(seed: number, plan: RacingV6Plan, lv?: RacingLevelSettings | null, tune: DriveTuning = ORACLE_TUNING): { events: ArcadeInputEvent[]; state: RacingState } {
-  const game = racingGameFor(RACING_REV_6, lv);
+export function racingV6Drive(seed: number, plan: RacingV6Plan, lv?: RacingLevelSettings | null, tune: DriveTuning = ORACLE_TUNING, rev: number = RACING_REV_6): { events: ArcadeInputEvent[]; state: RacingState } {
+  const game = racingGameFor(rev, lv);
```
```diff
-export function racingV6Oracle(seed: number, lv?: RacingLevelSettings | null, lanes: readonly boolean[] = [true, false]): { events: ArcadeInputEvent[]; state: RacingState; plan: RacingV6Plan } {
+export function racingV6Oracle(seed: number, lv?: RacingLevelSettings | null, lanes: readonly boolean[] = [true, false], rev: number = RACING_REV_6): { events: ArcadeInputEvent[]; state: RacingState; plan: RacingV6Plan } {
```
```diff
-      const run = racingV6Drive(seed, plan, lv);
+      const run = racingV6Drive(seed, plan, lv, ORACLE_TUNING, rev);
```
```diff
-  if (rev >= RACING_REV_6) return racingV6Oracle(seed, lv).events;
+  if (rev >= RACING_REV_6) return racingV6Oracle(seed, lv, [true, false], rev).events;
```

## scripts/racing-v6-check.ts

```diff
-  ok(p.racingRev === 6 && RACING_REV_DEALT === 6 && DEALS[l].includes(p.seed), `${l}: rooms deal racingRev 6 from the level's proved deal`);
+  ok(p.racingRev === 6 && RACING_REV_DEALT === 7 && DEALS[l].includes(p.seed), `${l}: rooms dealt racingRev 6 until 2 Jan 2027 from the level's proved deal`);
```

## scripts/rally-attack-player.ts

```diff
-const drag = (t: number, a: number): ArcadeInputEvent => ({ t, k: ARCADE_INPUT_DRAG, a, b: 0, c: 0, d: 0 });
-const sum = (s: RallyState) => rallyAttackParts(s)!.reduce((n, p) => n + p.points, 0);
+export const drag = (t: number, a: number): ArcadeInputEvent => ({ t, k: ARCADE_INPUT_DRAG, a, b: 0, c: 0, d: 0 });
+export const sum = (s: RallyState) => rallyAttackParts(s)!.reduce((n, p) => n + p.points, 0);
```
```diff
-function nextArrival(game: Game, from: RallyState): { tick: number; x: number; id: number } | null {
+export function nextArrival(game: Game, from: RallyState): { tick: number; x: number; id: number } | null {
```
```diff
-function flightScore(game: Game, s: RallyState, id: number): number {
+export function flightScore(game: Game, s: RallyState, id: number): number {
```
```diff
-  return sum(t) + (t.golds[0]?.lit ? 9 : 0);
+  return sum(t) + (t.golds[0]?.lit ? (s.atk!.rev ? 16 : 9) : 0);
```
```diff
-function crowded(game: Game, s: RallyState): number {
+export function crowded(game: Game, s: RallyState): number {
```
```diff
-export function playAttack(seed: number, level: Level, beam = 8): AttackRun {
-  const game = rallyGameFor(RALLY_REV_ATTACK, level);
+/** `rev`: rallyRev 18 (the difficulty pass, 2 Jan 2027) is played the same way on its own levels. */
+export function playAttack(seed: number, level: Level, beam = 8, rev = RALLY_REV_ATTACK): AttackRun {
+  const game = rallyGameFor(rev, level);
```
```diff
-  return finishRun(seed, level, events);
+  return finishRun(seed, level, events, rev);
```
```diff
-export function finishRun(seed: number, level: Level, events: ArcadeInputEvent[]): AttackRun {
-  const game = rallyGameFor(RALLY_REV_ATTACK, level);
+export function finishRun(seed: number, level: Level, events: ArcadeInputEvent[], rev = RALLY_REV_ATTACK): AttackRun {
+  const game = rallyGameFor(rev, level);
```
```diff
-export const serverAttack = (seed: number, level: Level, raw: string) => replayRallyRun(seed, raw, RALLY_REV_ATTACK, level);
+export const serverAttack = (seed: number, level: Level, raw: string, rev = RALLY_REV_ATTACK) => replayRallyRun(seed, raw, rev, level);
```

## scripts/rally-ladder-check.ts

```diff
-ok(LIVE_BANDS.rally.rev === RALLY_REV_LADDER + 3, `LIVE_BANDS lists rallyRev ${RALLY_REV_LADDER + 3}, setups and finishes, two above rallyRev ${RALLY_REV_LADDER + 1}, rallyRev ${RALLY_REV_LADDER}'s play with Overcharge (${LIVE_BANDS.rally.rev})`); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
-registrySection("rally", RALLY_ATTACK_LEVELS); // rallyRev 17 since 22 Dec 2026 (was RALLY_LEVELS_V14)
+ok(LIVE_BANDS.rally.rev === RALLY_REV_LADDER + 4, `LIVE_BANDS lists rallyRev ${RALLY_REV_LADDER + 4}, the attack pays, three above rallyRev ${RALLY_REV_LADDER + 1}, rallyRev ${RALLY_REV_LADDER}'s play with Overcharge (${LIVE_BANDS.rally.rev})`); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+registrySection("rally", RALLY_BUILD_LEVELS); // rallyRev 18 since 2 Jan 2027, 17 (RALLY_ATTACK_LEVELS) since 22 Dec 2026 (was RALLY_LEVELS_V14)
```

## scripts/rally-standard-check.ts

```diff
-ok(score.includes(stdHelpLines(RALLY_ATTACK_STD)), `the help states the standard's parts: ${score}`); // rallyRev 17 since 22 Dec 2026 (was RALLY_STD_SPEC_V16); Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (was RALLY_STD_SPEC_V14); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
+ok(score.includes(stdHelpLines(RALLY_BUILD_STD)), `the help states the standard’s parts: ${score}`); // rallyRev 18 since 2 Jan 2027; rallyRev 17 since 22 Dec 2026 (was RALLY_STD_SPEC_V16); Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (was RALLY_STD_SPEC_V14); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
```

## scripts/rally-tempo-redesign-check.ts

```diff
-  ok(LIVE_BANDS.rally.rev === RALLY_REV_ATTACK && LIVE_BANDS.rally.std === RALLY_ATTACK_STD, `LIVE_BANDS: Rally on rallyRev ${RALLY_REV_ATTACK} with its spec`);
-  ok(LIVE_BANDS.beat.rev === BEAT_REV_SONG && LIVE_BANDS.beat.std === BEAT_SONG_STD, `LIVE_BANDS: Tempo on beatRev ${BEAT_REV_SONG} with its spec`);
-  ok(ARCADE_STANDARD.rally.spec === RALLY_ATTACK_STD && ARCADE_STANDARD.beat.spec === BEAT_SONG_STD, "the standard entries' specs are the dealt stamps'");
+  ok(LIVE_BANDS.rally.rev === RALLY_REV_BUILD && LIVE_BANDS.rally.std === RALLY_BUILD_STD, `LIVE_BANDS: Rally on rallyRev ${RALLY_REV_BUILD} with its spec`);
+  ok(LIVE_BANDS.beat.rev === BEAT_REV_DEALT && LIVE_BANDS.beat.std === BEAT_BUILD_STD, `LIVE_BANDS: Tempo on beatRev ${BEAT_REV_DEALT} with its spec`);
+  ok(ARCADE_STANDARD.rally.spec === RALLY_BUILD_STD && ARCADE_STANDARD.beat.spec === BEAT_BUILD_STD, "the standard entries' specs are the dealt stamps'");
```
```diff
-  ok(PRACTICE_STAMPS.rally?.includes(`rallyRev=${RALLY_REV_ATTACK}`) && PRACTICE_STAMPS.beat?.includes(`beatRev=${BEAT_REV_SONG}`), "practice deals the new stamps");
+  ok(PRACTICE_STAMPS.rally?.includes(`rallyRev=${RALLY_REV_BUILD}`) && PRACTICE_STAMPS.beat?.includes(`beatRev=${BEAT_REV_DEALT}`), "practice deals the new stamps");
```

## scripts/release-standard.ts

```diff
-    const proofRev = id === "bubble" ? 15 : id === "skyline" ? 14 : old.rev;
+    // Changed 2 Jan 2027 (the arcade difficulty pass): Free Cell's and Summit's proof run here is revision 8's, kept on it
+    // (arcade-difficulty-check replays revision 9's).
+    const proofRev = id === "bubble" ? 15 : id === "skyline" ? 14 : 8;
```

## scripts/replay-fixtures.ts

```diff
-    if (type === "hover" && (puzzle as any).hoverRev === HOVER_REV_SKIM) {
-      // hoverRev 17: the course's own proved best run (the skill bot flies the older stamps).
+    if (type === "hover" && isHoverSkimRev((puzzle as any).hoverRev)) {
+      // hoverRev 17 and 18: the course's own proved best run (the skill bot flies the older stamps).
```
```diff
-      answer = hoverSkimBestRun(p.seed, hoverSkimLevelOf(p.level), p.raceBest).raw;
+      answer = hoverSkimBestRun(p.seed, hoverSkimLevelOf(p.level), p.raceBest, p.hoverRev).raw;
```

## scripts/replay-server-table.ts

```diff
-  hover: (p, a) => (p.hoverRev === HOVER_REV_SKIM ? replayHoverSkimRun(p.seed, a, puzzleLevel(p), p.raceBest) : p.hoverRev === HOVER_REV_RACE ? replayHoverRaceRun(p.seed, a, puzzleLevel(p)) : replayHoverRun(p.seed, a, p.hoverRev)),
+  hover: (p, a) => (isHoverSkimRev(p.hoverRev) ? replayHoverSkimRun(p.seed, a, puzzleLevel(p), p.raceBest, undefined, p.hoverRev) : p.hoverRev === HOVER_REV_RACE ? replayHoverRaceRun(p.seed, a, puzzleLevel(p)) : replayHoverRun(p.seed, a, p.hoverRev)),
```
```diff
-  fivehands: (p, a) => replayFiveHandsRun(p.seed, a, p.fiveHandsRev),
+  fivehands: (p, a) => replayFiveHandsRun(p.seed, a, p.fiveHandsRev, p.level),
```
```diff
-  goldrush: (p, a) => (p.goldrushRev === 3 ? replayGoldrush3Run(p.seed, a, p.level) : p.goldrushRev === 2 ? replayGoldrush2Run(p.seed, a, p.level) : replayGoldrushRun(p.seed, a, p.level)),
+  goldrush: (p, a) => (p.goldrushRev >= 2 ? goldrushDepotReplay(p.goldrushRev)(p.seed, a, p.level) : replayGoldrushRun(p.seed, a, p.level)),
```

## scripts/retro-demos-check.ts

```diff
-const OVERCHARGE_DEMO_PIN: Partial<Record<string, DealPin>> = { snake: "snakePreOvercharge", pinball: "pinballPreTall" }; // 22 Dec 2026: the other nine were re-recorded on the stamps rooms deal (Joe, 22 Dec 2026)
+const OVERCHARGE_DEMO_PIN: Partial<Record<string, DealPin>> = { hover: "hoverPreLevels", snake: "snakePreOvercharge", pinball: "pinballPreTall", beat: "arcadePreDifficulty", burst: "arcadePreDifficulty", breaker: "arcadePreDifficulty", wavefront: "arcadePreDifficulty", rally: "arcadePreDifficulty", blockfall: "arcadePreDifficulty" }; // 22 Dec 2026: the other nine were re-recorded on the stamps rooms deal (Joe, 22 Dec 2026)
```
```diff
-  snake: [16, 19, false, true], hover: [17, 17, true, true], breaker: [17, 17, true, true], blockfall: [6, 6, true, true], // Hover hoverRev 17 since 31 Dec 2026 (was [16, 16, true, true]; routine consequence of the new stamp, re-recorded on it)
-  burst: [18, 18, true, true], wavefront: [19, 19, true, true], cross: [19, 19, true, true], // Spacewalk crossRev 19 since 26 Dec 2026 (was [18, 18, true, true]), Breaker brkRev 17 (was [16, 16, true, true])
-  rally: [17, 17, true, true], beat: [16, 16, true, true], pinball: [11, 13, false, true],
+  snake: [16, 19, false, true], hover: [17, 18, true, true], breaker: [17, 18, false, true], blockfall: [6, 7, false, true], // Hover's live stamp is hoverRev 18 since 2 Jan 2027 (was [17, 17, true, true]; the same race, so its film plays on). hoverRev 17 since 31 Dec 2026 (was [16, 16, true, true]; routine consequence of the new stamp, re-recorded on it)
+  burst: [18, 19, false, true], wavefront: [19, 20, false, true], cross: [19, 19, true, true], // Spacewalk crossRev 19 since 26 Dec 2026 (was [18, 18, true, true]), Breaker brkRev 17 (was [16, 16, true, true])
+  rally: [17, 18, true, true], beat: [16, 17, false, true], pinball: [11, 14, false, true],
```

## scripts/retro-overhaul-check.ts

```diff
-  ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 3 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1, "beat: rooms deal beatRev 16, the tracks and choices, one above the redesign's beatRev 15"); // The gameplay build, 22 Dec 2026 (was BEAT_REV_LANES + 2); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 4 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1, "beat: rooms deal beatRev 17, the tracks and choices on levels of their own, two above the redesign's beatRev 15"); // The gameplay build, 22 Dec 2026 (was BEAT_REV_LANES + 2); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```
```diff
-  ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 3, "beat: unpinned again, rooms deal beatRev 16"); // The gameplay build, 22 Dec 2026 (was BEAT_REV_LANES + 2); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
-  ok(LIVE_BANDS.beat.rev === BEAT_REV_LANES + 3 && LIVE_BANDS.beat.std?.rev === BEAT_REV_LANES + 3 && ARCADE_STANDARD.beat.spec === LIVE_BANDS.beat.std && JSON.stringify(LIVE_BANDS.beat.std?.parts.map((p) => p.key)) === JSON.stringify(["core", "choices"]) && JSON.stringify(BEAT_STD_SPEC_V15.parts.map((p) => p.key)) === JSON.stringify(BEAT_STD_SPEC_V13.parts.map((p) => p.key)), "beat: the help and the reveal read beatRev 16's spec; beatRev 15 keeps beatRev 13's part names"); // The gameplay build, 22 Dec 2026 (was BEAT_REV_LANES + 2, on beatRev 15's spec); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (parts → part keys: beatRev 15 moves 10 from Accuracy to Perfect streak); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 4, "beat: unpinned again, rooms deal beatRev 17"); // The gameplay build, 22 Dec 2026 (was BEAT_REV_LANES + 2); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  ok(LIVE_BANDS.beat.rev === BEAT_REV_LANES + 4 && LIVE_BANDS.beat.std?.rev === BEAT_REV_LANES + 4 && ARCADE_STANDARD.beat.spec === LIVE_BANDS.beat.std && JSON.stringify(LIVE_BANDS.beat.std?.parts.map((p) => p.key)) === JSON.stringify(["core", "choices"]) && JSON.stringify(BEAT_STD_SPEC_V15.parts.map((p) => p.key)) === JSON.stringify(BEAT_STD_SPEC_V13.parts.map((p) => p.key)), "beat: the help and the reveal read beatRev 16's spec; beatRev 15 keeps beatRev 13's part names"); // The gameplay build, 22 Dec 2026 (was BEAT_REV_LANES + 2, on beatRev 15's spec); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (parts → part keys: beatRev 15 moves 10 from Accuracy to Perfect streak); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```
```diff
-  ok((generatePuzzle("rally") as any).rallyRev === RALLY_REV_LADDER + 3 && RALLY_REV_LADDER === RALLY_REV_LIVES + 1 && RALLY_REV_LIVES === RALLY_REV_STD + 1, "rally: rooms deal rallyRev 17, setups and finishes, one above the redesign's rallyRev 16"); // The gameplay build, 22 Dec 2026 (was RALLY_REV_LADDER + 2); Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  ok((generatePuzzle("rally") as any).rallyRev === RALLY_REV_LADDER + 4 && RALLY_REV_LADDER === RALLY_REV_LIVES + 1 && RALLY_REV_LIVES === RALLY_REV_STD + 1, "rally: rooms deal rallyRev 18, the difficulty pass, two above the redesign's rallyRev 16"); // rallyRev 18, 2 Jan 2027 (was RALLY_REV_LADDER + 3). The gameplay build, 22 Dec 2026 (was RALLY_REV_LADDER + 2); Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```
```diff
-  ok(LIVE_BANDS.rally.rev === RALLY_REV_LADDER + 3 && LIVE_BANDS.rally.std?.rev === RALLY_REV_LADDER + 3 && ARCADE_STANDARD.rally.spec === LIVE_BANDS.rally.std && ARCADE_STANDARD.rally.specFor?.(RALLY_REV_LADDER + 1)?.rev === RALLY_REV_LADDER + 1, "rally: the help and the reveal read rallyRev 17's spec; a rallyRev 15 round keeps its own"); // The gameplay build, 22 Dec 2026 (was RALLY_REV_LADDER + 2); Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  ok(LIVE_BANDS.rally.rev === RALLY_REV_LADDER + 4 && LIVE_BANDS.rally.std?.rev === RALLY_REV_LADDER + 4 && ARCADE_STANDARD.rally.spec === LIVE_BANDS.rally.std && ARCADE_STANDARD.rally.specFor?.(RALLY_REV_LADDER + 1)?.rev === RALLY_REV_LADDER + 1, "rally: the help and the reveal read rallyRev 18's spec; a rallyRev 15 round keeps its own"); // rallyRev 18, 2 Jan 2027 (was RALLY_REV_LADDER + 3 twice). The gameplay build, 22 Dec 2026 (was RALLY_REV_LADDER + 2); Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15); Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```
```diff
-  ok((generatePuzzle("burst") as any).burstRev === BURST_REV_OVERCHARGE + 3 /* burstRev 18, the gameplay build, 22 Dec 2026 (was BURST_REV_OVERCHARGE); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && BURST_REV_SMALL === BURST_REV_BIG + 1 && BURST_REV_BIG === BURST_REV_WIDE + 1 && BURST_REV_WIDE === BURST_REV_AIM + 1, "burst: rooms deal burstRev 18 (burstRev 14, 13 and 12 follow each other)");
+  ok((generatePuzzle("burst") as any).burstRev === BURST_REV_OVERCHARGE + 4 /* burstRev 19, the difficulty pass, 2 Jan 2027 (was + 3); burstRev 18, the gameplay build, 22 Dec 2026 (was BURST_REV_OVERCHARGE); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && BURST_REV_SMALL === BURST_REV_BIG + 1 && BURST_REV_BIG === BURST_REV_WIDE + 1 && BURST_REV_WIDE === BURST_REV_AIM + 1, "burst: rooms deal burstRev 18 (burstRev 14, 13 and 12 follow each other)");
```
```diff
-  ok(LIVE_BANDS.burst.rev === BURST_REV_OVERCHARGE + 3 /* burstRev 18, the gameplay build, 22 Dec 2026 (was BURST_REV_OVERCHARGE); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && playRevOf("burst", BURST_REV_WIDE) === playRevOf("burst", BURST_REV_AIM), "burst: LIVE_BANDS reads burstRev 18; burstRev 12 keeps burstRev 11's play");
+  ok(LIVE_BANDS.burst.rev === BURST_REV_OVERCHARGE + 4 /* burstRev 19, the difficulty pass, 2 Jan 2027 (was + 3); burstRev 18, the gameplay build, 22 Dec 2026 (was BURST_REV_OVERCHARGE); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && playRevOf("burst", BURST_REV_WIDE) === playRevOf("burst", BURST_REV_AIM), "burst: LIVE_BANDS reads burstRev 18; burstRev 12 keeps burstRev 11's play");
```
```diff
-  ok((generatePuzzle("pinball") as any).pinRev === PIN_REV_JOULZ + 6 && PIN_REV_JOULZ === PIN_REV_STD + 1, "pinball: rooms deal pinRev 13 (pinRev 7 six below it)"); // pinRev 11, the gameplay build, 22 Dec 2026 (was PIN_REV_JOULZ + 3); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  ok((generatePuzzle("pinball") as any).pinRev === PIN_REV_JOULZ + 7 && PIN_REV_JOULZ === PIN_REV_STD + 1, "pinball: rooms deal pinRev 14 (pinRev 7 seven below it)"); // pinRev 14, 2 Jan 2027 (was PIN_REV_JOULZ + 6). pinRev 11, the gameplay build, 22 Dec 2026 (was PIN_REV_JOULZ + 3); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```
```diff
-  ok(LIVE_BANDS.pinball.rev === PIN_REV_JOULZ + 6 && ARCADE_STANDARD.pinball.spec?.rev === PIN_REV_JOULZ + 6 && playRevOf("pinball", PIN_REV_JOULZ + 3) === playRevOf("pinball", PIN_REV_STD), "pinball: the help reads pinRev 13; pinRev 10 keeps pinRev 6's play"); // pinRev 11, the gameplay build, 22 Dec 2026 (was PIN_REV_JOULZ + 3 twice); // Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  ok(LIVE_BANDS.pinball.rev === PIN_REV_JOULZ + 7 && ARCADE_STANDARD.pinball.spec?.rev === PIN_REV_JOULZ + 7 && playRevOf("pinball", PIN_REV_JOULZ + 3) === playRevOf("pinball", PIN_REV_STD), "pinball: the help reads pinRev 14; pinRev 10 keeps pinRev 6's play"); // pinRev 14, 2 Jan 2027 (was PIN_REV_JOULZ + 6 twice). pinRev 11, the gameplay build, 22 Dec 2026 (was PIN_REV_JOULZ + 3 twice); // Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```
```diff
-  ok((generatePuzzle("breaker") as any).brkRev === BRK_REV_CLEAR + 5 && BRK_REV_CLEAR === BRK_REV_STD + 1, "breaker: rooms deal brkRev 17 (brkRev 12 five below it)"); // 26 Dec 2026 (the last launch; was + 4) // Changed under Joe's rule of 24 Dec 2026 (brkRev 16 is dealt; was + 2) // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
+  ok((generatePuzzle("breaker") as any).brkRev === BRK_REV_CLEAR + 6 && BRK_REV_CLEAR === BRK_REV_STD + 1, "breaker: rooms deal brkRev 18 (brkRev 12 six below it)"); // 2 Jan 2027 (the difficulty pass; was + 5) // // 26 Dec 2026 (the last launch; was + 4) // Changed under Joe's rule of 24 Dec 2026 (brkRev 16 is dealt; was + 2) // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
```
```diff
-  ok(LIVE_BANDS.breaker.rev === BRK_REV_CLEAR + 5, "breaker: the help reads brkRev 17"); // 26 Dec 2026 (the last launch; was + 4) // Changed under Joe's rule of 24 Dec 2026 (was + 2) // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
+  ok(LIVE_BANDS.breaker.rev === BRK_REV_CLEAR + 6, "breaker: the help reads brkRev 18"); // 2 Jan 2027 (the difficulty pass; was + 5) // // 26 Dec 2026 (the last launch; was + 4) // Changed under Joe's rule of 24 Dec 2026 (was + 2) // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
```
```diff
-  ok((generatePuzzle("wavefront") as any).wavRev === WAV_REV_FLEET /* Changed under Joe's rule of 24 Dec 2026 (wavRev 19 is dealt; was WAV_REV_OVERCHARGE) */ /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && WAV_REV_CHARGE === WAV_REV_KEEP + 1, "wavefront: rooms deal wavRev 19 (wavRev 14 one above wavRev 13)");
+  ok((generatePuzzle("wavefront") as any).wavRev === WAV_REV_BUILD /* Changed under Joe's rule of 24 Dec 2026 (wavRev 19 is dealt; was WAV_REV_OVERCHARGE) */ /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && WAV_REV_CHARGE === WAV_REV_KEEP + 1, "wavefront: rooms deal wavRev 20 (wavRev 14 one above wavRev 13)");
```
```diff
-  ok(LIVE_BANDS.wavefront.rev === WAV_REV_FLEET, "wavefront: the help reads wavRev 19"); /* Changed under Joe's rule of 24 Dec 2026 (was WAV_REV_OVERCHARGE) */ /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16)
+  ok(LIVE_BANDS.wavefront.rev === WAV_REV_BUILD, "wavefront: the help reads wavRev 20"); /* Changed under Joe's rule of 24 Dec 2026 (was WAV_REV_OVERCHARGE) */ /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16)
```

## scripts/ricochet-ladder-check.ts

```diff
-    // 22 Dec 2026 (ricoRev 9, the race): the registry states the dealt stamp's levels, MOON_RACE_LEVELS.
+    // 22 Dec 2026 (ricoRev 9, the race): the registry states the dealt stamp's levels, MOON_RACE_LEVELS; 2 Jan 2027 (ricoRev 12): MOON_TALL_LEVELS.
```
```diff
-    const d = MOON_RACE_LEVELS[lv];
-    ok(reg.summitM * NINJA_PX_PER_M === d.summit && reg.targetS * 60 === d.target && reg.bladeGapPx === d.blade[0] && Math.abs(reg.ice - d.mix[1] / (d.mix[1] + d.mix[2] + d.mix[3])) < 0.01 && reg.knockM * NINJA_PX_PER_M === d.knock && reg.lanterns === d.chain, `3f ${lv}: GAME_LEVELS.ricochet mirrors the dealt sim's table`);
+    const d = MOON_TALL_LEVELS[lv];
+    ok(reg.summitM * NINJA_PX_PER_M === d.summit && reg.targetS * 60 === d.target && reg.bladeGapPx === d.bladeTop![0] && Math.abs(reg.ice - d.mix[1] / (d.mix[1] + d.mix[2] + d.mix[3])) < 0.01 && reg.knockM * NINJA_PX_PER_M === d.knock && reg.lanterns === d.chain, `3f ${lv}: GAME_LEVELS.ricochet mirrors the dealt sim's table`);
```
```diff
-  ok(Boolean(ch["Moonlit summit"]) && met("Moonlit summit", { rides: 0, metres: 190 }) && !met("Moonlit summit", { rides: 6, metres: 189 }), "6a: Moonlit summit (Scroll keeper's place on ricoRev 9) needs Normal's whole 190 m");
+  ok(Boolean(ch["Moonlit summit"]) && met("Moonlit summit", { rides: 0, metres: 525 }) && !met("Moonlit summit", { rides: 6, metres: 524 }), "6a: Moonlit summit (Scroll keeper's place on ricoRev 9) needs Normal's whole 525 m");
```
```diff
-  ok(Boolean(ch["Moonwalker"]) && met("Moonwalker", { metres: 200, rides: 0 }) && !met("Moonwalker", { metres: 199, rides: 6 }), "6c: Moonwalker needs Hard's whole 200 m");
+  ok(Boolean(ch["Moonwalker"]) && met("Moonwalker", { metres: 490, rides: 0 }) && !met("Moonwalker", { metres: 489, rides: 6 }), "6c: Moonwalker needs Hard's whole 490 m");
```

## scripts/ricochet-levels-check.ts

```diff
-    // 22 Dec 2026 (ricoRev 9, the race): the dealt stamp's levels are MOON_RACE_LEVELS.
-    const m = MOON_RACE_LEVELS[lv];
-    ok(reg.summitM * NINJA_PX_PER_M === m.summit && reg.targetS * 60 === m.target && reg.bladeGapPx === m.blade[0] && reg.knockM * NINJA_PX_PER_M === m.knock && reg.lanterns === m.chain, `2b ${lv}: the registry's settings are the sim's (ricoRev 9's MOON_RACE_LEVELS)`);
+    // 22 Dec 2026 (ricoRev 9, the race): the dealt stamp's levels are MOON_RACE_LEVELS; 2 Jan 2027 (ricoRev 12): MOON_TALL_LEVELS.
+    const m = MOON_TALL_LEVELS[lv];
+    ok(reg.summitM * NINJA_PX_PER_M === m.summit && reg.targetS * 60 === m.target && reg.bladeGapPx === m.bladeTop![0] && reg.knockM * NINJA_PX_PER_M === m.knock && reg.lanterns === m.chain, `2b ${lv}: the registry's settings are the sim's (ricoRev 12's MOON_TALL_LEVELS)`);
```
```diff
-    if (lv === "hard" && !(goalMet(moonwalker.goal, { score: graded.score, extra: graded.extra as never }) && extra.metres >= 245)) walks.push(String(p.seed));
+    if (lv === "hard" && !(extra.metres >= 245)) walks.push(String(p.seed));
```
```diff
-  if (lv === "hard") ok(walks.length === 0, `7b: Moonwalker's goal is met on every sampled Hard tower (${N})${walks.length ? `: not on ${walks.join(", ")}` : ""}`);
+  if (lv === "hard") {
+    pinRicoPreMid(false);
+    walks.push(...liveWalks(moonwalker.goal));
+    pinRicoPreMid(true);
+  }
+  if (lv === "hard") ok(walks.length === 0, `7b: every sampled ricoRev 4 Hard tower is climbed to 245 m, and Moonwalker's goal is met on every sampled live one (${N})${walks.length ? `: not on ${walks.join(", ")}` : ""}`);
```

## scripts/ricochet-mid-check.ts

```diff
-  ok(MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === MOON_REV_FLIP, "2a: rooms deal ricoRev 11 (the double jump that flips; ricoRev 6 was ricoRev 5's play with Overcharge)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  ok(MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === MOON_REV_TALL, "2a: rooms deal ricoRev 12 (the taller tower on a 90 second clock; ricoRev 6 was ricoRev 5's play with Overcharge)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```
```diff
-  ok(activeDealPins().length === 0 && generateRicochet().ricoRev === MOON_REV_FLIP, "2f: the pins restored, ricoRev 11 again"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  ok(activeDealPins().length === 0 && generateRicochet().ricoRev === MOON_REV_TALL, "2f: the pins restored, ricoRev 12 again"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```
```diff
-  ok(LIVE_BANDS.ricochet!.rev === MOON_REV_FLIP && LIVE_BANDS.ricochet!.std === MOON_FLIP_STD_SPEC && json(MOON_OC_STD_SPEC.parts) === json(MOON_MID_STD_SPEC.parts) && LIVE_BANDS.ricochet!.curve === MOON_RACE_CURVE, "2i: the live bands carry ricoRev 11's spec and curve (ricoRev 6 keeps ricoRev 5's parts)");
-  ok(ARCADE_STANDARD.ricochet!.spec === MOON_FLIP_STD_SPEC, "2j: the standard's spec is ricoRev 11's");
-  ok(/"ricochet": "[^"]*ricoRev=11/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "2k: the practice stamps carry ricoRev=11");
-  ok(ACTION_DEMO_REVS.ricochet === MOON_REV_FLIP, "2l: the intro demo's stamp is ricoRev 11 (an older demo stays stopped until one is recorded)");
+  ok(LIVE_BANDS.ricochet!.rev === MOON_REV_TALL && LIVE_BANDS.ricochet!.std === MOON_TALL_STD_SPEC && json(MOON_OC_STD_SPEC.parts) === json(MOON_MID_STD_SPEC.parts) && LIVE_BANDS.ricochet!.curve === MOON_RACE_CURVE, "2i: the live bands carry ricoRev 12's spec and curve (ricoRev 6 keeps ricoRev 5's parts)");
+  ok(ARCADE_STANDARD.ricochet!.spec === MOON_TALL_STD_SPEC, "2j: the standard's spec is ricoRev 12's");
+  ok(/"ricochet": "[^"]*ricoRev=12/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "2k: the practice stamps carry ricoRev=12");
+  ok(ACTION_DEMO_REVS.ricochet === MOON_REV_TALL, "2l: the intro demo's stamp is ricoRev 12 (an older demo stays stopped until one is recorded)");
```
```diff
-      if (lv === "hard" && moonwalker && !goalMet(moonwalker.goal, { score: graded.score, extra: graded.extra as never })) walks.push(String(p.seed));
+      if (lv === "hard" && !(extra?.metres >= fullM)) walks.push(String(p.seed));
```
```diff
-    if (lv === "hard") ok(Boolean(moonwalker) && walks.length === 0, `5c: Moonwalker's goal is met on every sampled rev-5 Hard tower${walks.length ? `: not on ${walks.join(", ")}` : ""}`);
+    if (lv === "hard" && moonwalker) walks.push(...liveWalks(moonwalker.goal));
+    if (lv === "hard") ok(Boolean(moonwalker) && walks.length === 0, `5c: every sampled rev-5 Hard tower is climbed to its full height, and Moonwalker's goal is met on every sampled live one${walks.length ? `: not on ${walks.join(", ")}` : ""}`);
```

## scripts/ricochet-overhaul-check.ts

```diff
-  ok(MOON_BIG_REV === 4 && MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === 11, "ricoRev 4 b: rooms deal ricoRev 11 (the race, the double jump that flips)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  ok(MOON_BIG_REV === 4 && MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === 12, "ricoRev 4 b: rooms deal ricoRev 12 (the race up the taller tower)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```
```diff
-  ok(LIVE_BANDS.ricochet!.rev === 11 && LIVE_BANDS.ricochet!.std === MOON_FLIP_STD_SPEC && MOON_GESTURE_STD_SPEC.parts === MOON_OC_STD_SPEC.parts && JSON.stringify(MOON_OC_STD_SPEC.parts) === JSON.stringify(MOON_MID_STD_SPEC.parts), "ricoRev 4 b: the live bands carry ricoRev 11's spec (ricoRev 8's keeps ricoRev 5's parts)");
-  ok(ARCADE_STANDARD.ricochet!.spec === MOON_FLIP_STD_SPEC && MOON_GESTURE_STD_SPEC.parts === MOON_OC_STD_SPEC.parts, "ricoRev 4 b: the standard's spec is ricoRev 11's");
-  ok(/ricochet": "[^"]*ricoRev=11/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "ricoRev 4 b: the practice stamps carry ricoRev=11");
+  ok(LIVE_BANDS.ricochet!.rev === 12 && LIVE_BANDS.ricochet!.std === MOON_TALL_STD_SPEC && MOON_GESTURE_STD_SPEC.parts === MOON_OC_STD_SPEC.parts && JSON.stringify(MOON_OC_STD_SPEC.parts) === JSON.stringify(MOON_MID_STD_SPEC.parts), "ricoRev 4 b: the live bands carry ricoRev 12's spec (ricoRev 8's keeps ricoRev 5's parts)");
+  ok(ARCADE_STANDARD.ricochet!.spec === MOON_TALL_STD_SPEC && MOON_GESTURE_STD_SPEC.parts === MOON_OC_STD_SPEC.parts, "ricoRev 4 b: the standard's spec is ricoRev 12's");
+  ok(/ricochet": "[^"]*ricoRev=12/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "ricoRev 4 b: the practice stamps carry ricoRev=12");
```

## scripts/round-end-check.tsx

```diff
-  shows("storm", "Survived 90,Gold cells 90,Untouched 20");
+  // Changed 2 Jan 2027 (routine consequence of stormRev 4): the newest recorded Storm run is its; before: Survived 90, Gold cells 90, Untouched 20.
+  shows("storm", "Survived 77,Gold cells 84,Untouched 0");
```

## scripts/scoring-audit-arcade-check.ts

```diff
-const RETRO_LIVE_STAMPS: Record<string, number> = { wavefront: WAV_REV_FLEET, burst: BURST_REV_FUSION, cross: CROSS_REV_TIMETABLE }; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): wavRev 17 and burstRev 15; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): crossRev 15
+const RETRO_LIVE_STAMPS: Record<string, number> = { wavefront: WAV_REV_BUILD, burst: BURST_REV_STEPS, cross: CROSS_REV_TIMETABLE }; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): wavRev 17 and burstRev 15; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): crossRev 15
```

## scripts/security-rooms-check.ts

```diff
-      if (type === "hover") return (await import("./hoverSkim-proof")).hoverSkimBestRun(Number(puzzle["seed"]), "normal", Number(puzzle["raceBest"])).raw; // Changed 31 Dec 2026 (routine consequence of hoverRev 17)
+      if (type === "hover") return (await import("./hoverSkim-proof")).hoverSkimBestRun(Number(puzzle["seed"]), "normal", Number(puzzle["raceBest"]), Number(puzzle["hoverRev"])).raw; // Changed 2 Jan 2027 (routine consequence of hoverRev 18: the round's own stamp). // Changed 31 Dec 2026 (routine consequence of hoverRev 17)
```

## scripts/shots/action-frames/swerve.node.ts

```diff
-/** The race (swerveRev 7). `oracle` the proved best run; `idle` no input; `crash` the proved run with the hands taken off at 20 s; `crash<n>` at n s. */
+/** The race (swerveRev 8). `oracle` the proved best run; `idle` no input; `crash` the proved run with the hands taken off at 20 s; `crash<n>` at n s. */
```
```diff
-  const l = (level in SVR_LEVELS_7 ? level : "normal") as SvrLevel,
-    s = seed ?? SWERVE_V7_DEAL[l][5]![0];
-  const all = input === "idle" ? [] : proofRun(l, s, 7);
+  const l = (level in SVR_LEVELS_8 ? level : "normal") as SvrLevel,
+    s = seed ?? SWERVE_V8_DEAL[l][5]![0];
+  const all = input === "idle" ? [] : proofRun(l, s, 8);
```

## scripts/shots/action-frames/vertigo.node.ts

```diff
-  const proof = input.startsWith("proof") ? vertigoRollProof(s0, level) : null;
-  if (proof) return { seed: s0, level, events: proof.events, data: { solid } };
+  const proof = input.startsWith("proof") ? vertigoRollProof(s0, level, VERTIGO_REV_LEVELS) : null;
+  if (proof) return { seed: s0, level, events: proof.events, data: { solid, rev: VERTIGO_REV_LEVELS } };
```
```diff
-  });
+  }, VERTIGO_REV_LEVELS);
```
```diff
-  return { seed: s0, level, events: r.events, data: { solid } };
+  return { seed: s0, level, events: r.events, data: { solid, rev: VERTIGO_REV_LEVELS } };
```

## scripts/shots/action-frames/vertigo.ts

```diff
-export function adapter(run: { seed: number; level: string; data?: { solid?: boolean } }) {
-  const game = vertigoRollGameFor(run.level as VgLevel), view = vgNewView(), gl = document.createElement("canvas");
+export function adapter(run: { seed: number; level: string; data?: { solid?: boolean; rev?: number } }) {
+  const game = vertigoRollGameFor(run.level as VgLevel, run.data?.rev), view = vgNewView(), gl = document.createElement("canvas");
```

## scripts/shots/downhill-race-frames.ts

```diff
- * Frames of Downhill's race (downhillRev 5) from its own views, for looking at beside the signed drawings (a tool, not a check):
+ * Frames of Downhill's race (downhillRev 6) from its own views, for looking at beside the signed drawings (a tool, not a check):
```
```diff
-const level = arg("level", "normal") as Level, [seed, ...parAt] = DOWNHILL5_DEAL[level as "normal"][Number(arg("deal", "0"))]! as [number, ...number[]], who = arg("who", "best");
+const level = arg("level", "normal") as Level, [seed, ...parAt] = DOWNHILL6_DEAL[level as "normal"][Number(arg("deal", "0"))]! as [number, ...number[]], who = arg("who", "best");
```
```diff
-  ? decodeInputEvents((JSON.parse(gunzipSync(readFileSync(new URL("../fixtures/downhill-v5-best.json.gz", import.meta.url))).toString()) as Record<string, Record<string, string>>)[level]![seed]!)
-  : playRun(downhillRaceDeal(seed, level), PLAYERS[who as "master"], 1).events;
+  ? decodeInputEvents((JSON.parse(gunzipSync(readFileSync(new URL("../fixtures/downhill-v6-best.json.gz", import.meta.url))).toString()) as Record<string, Record<string, string>>)[level]![seed]!)
+  : playRun(downhillRaceDeal(seed, level, 6), PLAYERS[who as "master"], 1).events;
```
```diff
-  const game = downhillGameFor(level, 5, parAt), by = new Map(events.map((e) => [e.t, e]));
+  const game = downhillGameFor(level, 6, parAt), by = new Map(events.map((e) => [e.t, e]));
```

## scripts/shots/drivers/cards.ts

```diff
-  const lines = JSON.parse(readFileSync(new URL("../../fixtures/summit-park-deals.json", import.meta.url), "utf8")) as Record<string, { line: string }[]>;
-  const deal = summitDeal(level, puzzle.seed);
-  const line = lines[level]![deal.index]!.line.split(",").map(Number);
-  let state = summitInit(level, deal.dealSeed, deal.par, deal.index);
+  const deal = summitDeal(level, puzzle.seed, TP_REV_DEALT);
+  const line = summitParkLine(level, deal.index, TP_REV_DEALT);
+  let state = summitInit(level, deal.dealSeed, deal.par, deal.index, TP_REV_DEALT);
```

## scripts/shots/drivers/vertigo.ts

```diff
-  (rolls(puzzle) ? vertigoRollProof(Number(puzzle.seed), puzzle.level).events : races(puzzle)
+  (rolls(puzzle) ? vertigoRollProof(Number(puzzle.seed), puzzle.level, Number(puzzle.vertigoRev)).events : races(puzzle)
```
```diff
-      ? vertigoRollProof(Number(puzzle.seed), puzzle.level).raw
+      ? vertigoRollProof(Number(puzzle.seed), puzzle.level, Number(puzzle.vertigoRev)).raw
```

## scripts/shots/looks-retro-b/burst.live.ts

```diff
-  const puzzle = { type: "burst", seed, burstRev: BURST_REV_FUSION };
+  const puzzle = { type: "burst", seed, burstRev: BURST_REV_STEPS };
```

## scripts/shots/looks-retro-b/burst.ts

```diff
-const art = (level: Level) => burstArtGameFor(BURST_REV_FUSION, level);
+const art = (level: Level) => burstArtGameFor(BURST_REV_STEPS, level);
```

## scripts/shots/looks-retro-b/pinball.live.ts

```diff
-  const puzzle = { type: "pinball", seed, pinRev: PIN_REV_PLUNGER };
+  const puzzle = { type: "pinball", seed, pinRev: PIN_REV_BUILD };
```

## scripts/shots/looks-retro-b/pinball.ts

```diff
-const draw = (s: Pin4State): Scene["draw"] => (ctx, size) => pinballArtGameForAny(PIN_REV_PLUNGER).draw(ctx, s, size);
+const draw = (s: Pin4State): Scene["draw"] => (ctx, size) => pinballArtGameForAny(PIN_REV_BUILD).draw(ctx, s, size);
```
```diff
-  const game = pinballGameForAny(PIN_REV_PLUNGER, level) as unknown as { init: (n: number) => Pin4State; step: (s: Pin4State, e: ArcadeInputEvent | null) => Pin4State; isOver: (s: Pin4State) => boolean };
+  const game = pinballGameForAny(PIN_REV_BUILD, level) as unknown as { init: (n: number) => Pin4State; step: (s: Pin4State, e: ArcadeInputEvent | null) => Pin4State; isOver: (s: Pin4State) => boolean };
```

## scripts/shots/looks-retro-b/rally.live.ts

```diff
-  const puzzle = { type: "rally", seed, rallyRev: RALLY_REV_ATTACK };
+  const puzzle = { type: "rally", seed, rallyRev: RALLY_REV_BUILD };
```

## scripts/shots/looks-retro-b/rally.ts

```diff
-  const game = rallyGameFor(RALLY_REV_ATTACK, level);
+  const game = rallyGameFor(RALLY_REV_BUILD, level);
```

## scripts/shots/looks-retro-b/wavefront.live.ts

```diff
-  const puzzle = { type: "wavefront", seed, wavRev: WAV_REV_FLEET };
+  const puzzle = { type: "wavefront", seed, wavRev: WAV_REV_BUILD };
```

## scripts/shots/looks-retro-b/wavefront.ts

```diff
-const draw = (s: WavState): Scene["draw"] => (ctx, size) => wavefrontArtGameFor(WAV_REV_FLEET, "normal").draw(ctx, s, size);
+const draw = (s: WavState): Scene["draw"] => (ctx, size) => wavefrontArtGameFor(WAV_REV_BUILD, "normal").draw(ctx, s, size);
```
```diff
-  const game = wavefrontGameFor(WAV_REV_FLEET, level);
+  const game = wavefrontGameFor(WAV_REV_BUILD, level);
```
```diff
-  const game = wavefrontGameFor(WAV_REV_FLEET, "normal");
+  const game = wavefrontGameFor(WAV_REV_BUILD, "normal");
```

## scripts/shots/pool-v6-shots.ts

```diff
- * development only) into the dealt layout's proven witness run (scripts/fixtures/pool-witness-v<POOL_REV>.json, played at
+ * development only) into the dealt layout's proven witness run (scripts/fixtures/pool-witness-v8.json, whose runs poolRev 9 and 10 play the same, played at
```
```diff
-const WITNESS = JSON.parse(readFileSync(`scripts/fixtures/pool-witness-v${POOL_REV}.json`, "utf8")) as Record<string, string>;
+const WITNESS = JSON.parse(readFileSync("scripts/fixtures/pool-witness-v8.json", "utf8")) as Record<string, string>;
```

## scripts/shots/round-ends/breaker.ts

```diff
-const game = breakerGameFor(BRK_REV_LAUNCH, "normal");
+const game = breakerGameFor(BRK_REV_DRILL, "normal");
```
```diff
-    () => breakerGameFor(BRK_REV_LAUNCH, level),
-    (seed) => breaker17Oracle(seed, level).events,
+    () => breakerGameFor(BRK_REV_DRILL, level),
+    (seed) => breaker18Oracle(seed, level).events,
```
```diff
-  win: { audit: kept((seed) => breaker17Oracle(seed, "normal").events) },
+  win: { audit: kept((seed) => breaker18Oracle(seed, "normal").events) },
```

## scripts/shots/round-ends/burst.ts

```diff
-const game = burstArtGameFor(BURST_REV_FUSION, "normal");
+const game = burstArtGameFor(BURST_REV_STEPS, "normal");
```
```diff
-  const own = burstArtGameFor(BURST_REV_FUSION, level);
+  const own = burstArtGameFor(BURST_REV_STEPS, level);
```

## scripts/shots/round-ends/downhill.ts

```diff
- * Downhill's round ends by real play on the live stamp (downhillRev 5, the race), as the input log. The win is the deal's stored
+ * Downhill's round ends by real play on the live stamp (downhillRev 6, the race), as the input log. The win is the deal's stored
```

## scripts/shots/round-ends/goldrush.ts

```diff
-const mine = (seed: number) => goldrush2OracleRun(seed, "normal", GOLDRUSH_REV_DEEP).events;
-const game = goldrush2GameFor("normal", GOLDRUSH_REV_DEEP);
+const mine = (seed: number) => goldrush2OracleRun(seed, "normal", GOLDRUSH_REV_SIZE).events;
+const game = goldrush2GameFor("normal", GOLDRUSH_REV_SIZE);
```
```diff
-    () => goldrush2GameFor(level, GOLDRUSH_REV_DEEP),
-    (seed) => goldrush2OracleRun(seed, level, GOLDRUSH_REV_DEEP).events,
+    () => goldrush2GameFor(level, GOLDRUSH_REV_SIZE),
+    (seed) => goldrush2OracleRun(seed, level, GOLDRUSH_REV_SIZE).events,
```
```diff
-      return p.digging && p.dx !== 0 && s.load >= 20 && p.p > 0.3 && p.p < 0.5 && s.pops.some((q) => q.k === 1 && q.c === s.at);
+      if (!p.digging || !p.dx || s.load < 20) return false;
+      // The drill's tip at the find in its way, a dot or two short of it.
+      const body = gr4Body(s);
+      return [1, 2, 3].some((n) => {
+        const c = s.at + n * p.dx;
+        const cell = s.grid[c]!;
+        if (Math.floor(c / GR2_COLS) !== Math.floor(s.at / GR2_COLS) || !gr2IsGem(cell)) return false;
+        const [hx, hy] = GR4_FIND_HALF[cell - GR2_GEM]!;
+        return gr4Touches(body, (c % GR2_COLS) * GR4_CELL + 11, body.y, hx, hy, -3);
+      });
```

## scripts/shots/round-ends/hover.ts

```diff
-const bestOf = (level: Level, seed: number) => hoverSkimProofs()[level].find((p) => p.seed === seed)?.best ?? 60;
-const race = (seed: number, level: Level = "normal") => hoverSkimBestRun(seed, level, bestOf(level, seed)).events;
+const bestOf = (level: Level, seed: number) => hoverSkimProofs(HOVER_REV_LEVELS)[level].find((p) => p.seed === seed)?.best ?? 60;
+const race = (seed: number, level: Level = "normal") => hoverSkimBestRun(seed, level, bestOf(level, seed), HOVER_REV_LEVELS).events;
```
```diff
-    (seed) => hoverSkimGameFor(level, bestOf(level, seed)),
+    (seed) => hoverSkimGameFor(level, bestOf(level, seed), HOVER_REV_LEVELS),
```
```diff
-  "loss-clock": { audit: kept((seed) => stoppedAt(2600, 120, (until) => playedOut(hoverSkimGameFor("normal", bestOf("normal", seed)), seed, race(seed), until), (s) => s.ended !== 1)) },
+  "loss-clock": { audit: kept((seed) => stoppedAt(2600, 120, (until) => playedOut(hoverSkimGameFor("normal", bestOf("normal", seed), HOVER_REV_LEVELS), seed, race(seed), until), (s) => s.ended !== 1)) },
```

## scripts/shots/round-ends/pinball.ts

```diff
-const game = pinballGameForAny(PIN_REV_PLUNGER, "normal") as unknown as ArcadeGame<Pin4State, ArcadeInputEvent | null>;
+const game = pinballGameForAny(PIN_REV_BUILD, "normal") as unknown as ArcadeGame<Pin4State, ArcadeInputEvent | null>;
```

## scripts/shots/round-ends/rally.ts

```diff
-const game = rallyGameFor(RALLY_REV_ATTACK, "normal");
+const game = rallyGameFor(RALLY_REV_BUILD, "normal");
```

## scripts/shots/round-ends/tripeaks.ts

```diff
-  const lines = JSON.parse(readFileSync(new URL("../../fixtures/summit-park-deals.json", import.meta.url), "utf8")) as Record<string, { line: string }[]>;
-  return lines[name]![summitDeal(name, seed).index]!.line.split(",").map(Number).map(summitLineAct);
+  return summitParkLine(name, summitDeal(name, seed, TP_REV_DEALT).index, TP_REV_DEALT).map(summitLineAct);
```
```diff
-  const deal = summitDeal(summitLevelOf(level), seed);
-  return summitInit(summitLevelOf(level), deal.dealSeed, deal.par, deal.index);
+  const deal = summitDeal(summitLevelOf(level), seed, TP_REV_DEALT);
+  return summitInit(summitLevelOf(level), deal.dealSeed, deal.par, deal.index, TP_REV_DEALT);
```
```diff
-  easy: midPlay("easy", CARD_DRIVERS.tripeaks!),
-  expert: midPlay("expert", CARD_DRIVERS.tripeaks!),
+  easy: midPlay("easy", CARD_DRIVERS["tripeaks"]!),
+  expert: midPlay("expert", CARD_DRIVERS["tripeaks"]!),
```

## scripts/shots/round-ends/vertigo.ts

```diff
-const run = (d: Deal) => ((d as { vertigoRev?: number }).vertigoRev ?? 1) >= 4 ? vertigoRollProof(d.seed, d.level).events : vgRaceRun(d.seed, vgLevelOf(d.level)).events;
+const run = (d: Deal) => ((d as { vertigoRev?: number }).vertigoRev ?? 1) >= 4 ? vertigoRollProof(d.seed, d.level, (d as { vertigoRev?: number }).vertigoRev).events : vgRaceRun(d.seed, vgLevelOf(d.level)).events;
```

## scripts/shots/round-ends/wavefront.ts

```diff
-const game = wavefrontGameFor(WAV_REV_FLEET, "normal");
+const game = wavefrontGameFor(WAV_REV_BUILD, "normal");
```
```diff
-  const g = wavefrontGameFor(WAV_REV_FLEET, level);
+  const g = wavefrontGameFor(WAV_REV_BUILD, level);
```

## scripts/six-game-scoring-check.ts

```diff
-for (const [type, text] of [["matchup", "every gem cleared counts the same"], ["bullseye", "Inner tens: 2 more for each X"], ["junction", "one stopped takes 4 off"], ["skyline", "Height: an equal share for every floor that stands, all of it at 39 on Easy, 33 on Normal, 32 on Hard and 32 on Expert, up to 160."], ["rally", "Setups"], ["balltrack", "Boosted marbles: "]] as const) eq(PUZZLE_INSTRUCTIONS[type].score.includes(text), true, `${type} help`);
+for (const [type, text] of [["matchup", "every gem cleared counts the same"], ["bullseye", "Inner tens: 5 more for each X"], ["junction", "one stopped takes 4 off"], ["skyline", "Height: an equal share for every floor that stands, all of it at 39 on Easy, 33 on Normal, 32 on Hard and 32 on Expert, up to 160."], ["rally", "Setups"], ["balltrack", "Boosted marbles: "]] as const) eq(PUZZLE_INSTRUCTIONS[type].score.includes(text), true, `${type} help`);
```
```diff
-for (const [type, goal] of [["balltrack", "gold marbles, combos and boosted marbles. Up to {max}"], ["bintoss", "off the one you call 20, off two 25. Up to {max}"], ["breaker", "charged ones more than double; a fast clear adds more. Up to {max}"], ["inkbridge", /* Changed 1 Jan 2027 (routine consequence of inkRev 22): was "points for using little ink and for finishing fast. Up to {max}" */ "points for little ink, clean plucks and finishing fast. Up to {max}"], ["swing", "flag for 150, and beat the clock for 50 more. Up to {max}"], ["tilt", "bonus points for beating each maze’s time. Up to {max}"]] as const) {
+for (const [type, goal] of [["balltrack", "gold marbles, combos and boosted marbles. Up to {max}"], ["bintoss", "off the one you call 20, off two 25. Up to {max}"], ["breaker", /* Changed 2 Jan 2027 (routine consequence of brkRev 18): was "a fast clear adds more" */ "charged ones about double; a fast clear adds 50. Up to {max}"], ["inkbridge", /* Changed 1 Jan 2027 (routine consequence of inkRev 22): was "points for using little ink and for finishing fast. Up to {max}" */ "points for little ink, clean plucks and finishing fast. Up to {max}"], ["swing", "flag for 150, and beat the clock for 50 more. Up to {max}"], ["tilt", "bonus points for beating each maze’s time. Up to {max}"]] as const) {
```

## scripts/slipstream-bots.ts

```diff
-/** A bot's run: its event log (what a phone sends) and the final state. */
-export function slipstreamBotEvents(seed: number, level: Level | null, skill: SkillLevel, human: Human = new Human("slipstream", seed, skill), rev = 1, noDraft = false): { events: ArcadeInputEvent[]; state: SlipstreamState } {
+/** A bot's run: its event log (what a phone sends) and the final state. `over` changes parts of its plan. */
+export function slipstreamBotEvents(seed: number, level: Level | null, skill: SkillLevel, human: Human = new Human("slipstream", seed, skill), rev = 1, noDraft = false, over: Partial<RidePlan> = {}): { events: ArcadeInputEvent[]; state: SlipstreamState } {
```
```diff
-  const rider = slipstreamRider({ ...shape.plan, finalM });
+  const rider = slipstreamRider({ ...shape.plan, finalM, ...over });
```

## scripts/slipstream-check.ts

```diff
-  SLIPSTREAM_STD_SPEC, SLIPSTREAM_V3_STD_SPEC, slipstreamLevelRules, SS_DIST, SS_E_MAX, SS_INPUT_RIDE, SS_LAT_STEP, SS_M, SS_RIVALS, SS_RUN_TICKS, SS_SLING_TICKS, SS_START_GAP, SS_WHEEL,
+  SLIPSTREAM_STD_SPEC, SLIPSTREAM_V4_STD_SPEC, slipstreamLevelRules, SS_DIST, SS_E_MAX, SS_INPUT_RIDE, SS_LAT_STEP, SS_M, SS_RIVALS, SS_RUN_TICKS, SS_SLING_TICKS, SS_START_GAP, SS_WHEEL,
```
```diff
-  return { pos, lat, v, finish, first, par: first, strength: [0, 0, 0, 0, 0], attacks: [], rng: 1 };
+  return { pos, lat, v, finish, first, par: first, strength: [0, 0, 0, 0, 0], attacks: [], rng: 1, dist: SS_DIST, run: SS_RUN_TICKS };
```
```diff
-  for (const l of ["easy", "hard", "expert"] as const) ok(JSON.stringify(reg[l]?.settings) === JSON.stringify(slipstreamLevelRules(l, 2)), `levels: gameLevels.ts's ${l} mirrors the sim's numbers on the dealt slipstreamRev 2`);
+  for (const l of ["easy", "hard", "expert"] as const) ok(JSON.stringify(reg[l]?.settings) === JSON.stringify(slipstreamLevelRules(l, 4)), `levels: gameLevels.ts's ${l} mirrors the sim's numbers on the dealt slipstreamRev 4`);
```
```diff
-    slipstreamDealOf(n) === n && slipstreamDealOf(h) === h && slipstreamDealOf({ ...n, type: "downhill" }) === null && slipstreamDealOf({ ...n, slipstreamRev: 2 }) !== null && slipstreamDealOf({ ...n, slipstreamRev: 3 }) !== null && slipstreamDealOf({ ...n, slipstreamRev: 4 }) === null && slipstreamDealOf({ ...n, level: "silly" }) === null && slipstreamDealOf(null) === null,
+    slipstreamDealOf(n) === n && slipstreamDealOf(h) === h && slipstreamDealOf({ ...n, type: "downhill" }) === null && slipstreamDealOf({ ...n, slipstreamRev: 2 }) !== null && slipstreamDealOf({ ...n, slipstreamRev: 3 }) !== null && slipstreamDealOf({ ...n, slipstreamRev: 4 }) !== null && slipstreamDealOf({ ...n, slipstreamRev: 5 }) === null && slipstreamDealOf({ ...n, level: "silly" }) === null && slipstreamDealOf(null) === null,
```
```diff
-  ok(entry.spec === SLIPSTREAM_V3_STD_SPEC && entry.spec.field === entry.field && entry.spec.rev === entry.rev, `${t}: the sim's spec is the entry's`);
+  ok(entry.spec === SLIPSTREAM_V4_STD_SPEC && entry.spec.field === entry.field && entry.spec.rev === entry.rev, `${t}: the sim's spec is the entry's`);
```
```diff
-      const features = (parts ?? []).filter((p) => p.key !== "core").reduce((a, p) => a + p.points, 0);
+      const features = (parts ?? []).filter((p) => p.key !== "core" && (v < fullAt || !finish.has(p.key))).reduce((a, p) => a + p.points, 0);
```

## scripts/slipstream-looks-check.ts

```diff
-for (const level of LEVELS) {
-  const lv = slipstreamGameFor(level === "normal" ? null : level, SLIPSTREAM_REV_2).init(1).lv;
+for (const rev of [SLIPSTREAM_REV_2, SLIPSTREAM_REV_4]) for (const level of LEVELS) {
+  const lv = slipstreamGameFor(level === "normal" ? null : level, rev).init(1).lv;
```

## scripts/slipstream-oracle.ts

```diff
-  rivalAt, slipstreamCheckpoint, slipstreamGameFor, slipstreamInBend, slipstreamLapPos, SS_CHECKPOINT_INTERVAL, SS_DIST, SS_EXIT_1, SS_INPUT_RIDE,
+  rivalAt, slipstreamCheckpoint, slipstreamGameFor, slipstreamInBend, slipstreamLapPos, SS_CHECKPOINT_INTERVAL, SS_EXIT_1, SS_INPUT_RIDE,
```
```diff
-    const togo = SS_DIST - s.pos;
+    const togo = s.rivals.dist - s.pos;
```
```diff
-      .filter((x): x is { i: number; o: { pos: number; lat: number; v: number } } => x.o !== null && x.o.pos < SS_DIST)
+      .filter((x): x is { i: number; o: { pos: number; lat: number; v: number } } => x.o !== null && x.o.pos < s.rivals.dist)
```
```diff
-        if (!o || o.pos <= s.pos || o.pos - s.pos > s.lv.coverReach - SS_M || o.pos >= SS_DIST) continue;
+        if (!o || o.pos <= s.pos || o.pos - s.pos > s.lv.coverReach - SS_M || o.pos >= s.rivals.dist) continue;
```
```diff
-      if (o.pos >= SS_DIST || s.pos > o.pos + 1.5 * SS_M || s.energy <= 20) jumpOn = -1;
+      if (o.pos >= s.rivals.dist || s.pos > o.pos + 1.5 * SS_M || s.energy <= 20) jumpOn = -1;
```

## scripts/slipstream-v2-check.ts

```diff
-  ok(SLIPSTREAM_REV_DEALT === 3 && p.slipstreamRev === 2 && SLIPSTREAM_DEALS[l].includes(p.seed) && (l === "normal" ? !("level" in p) : p.level === l) && slipstreamDealOf(p) === p, `${l}: rooms deal slipstreamRev 2 from the level's proved list`);
+  ok(SLIPSTREAM_REV_DEALT === 4 && p.slipstreamRev === 2 && SLIPSTREAM_DEALS[l].includes(p.seed) && (l === "normal" ? !("level" in p) : p.level === l) && slipstreamDealOf(p) === p, `${l}: rooms deal slipstreamRev 2 from the level's proved list`);
```
```diff
-  ok(SLIPSTREAM_V2_STD_SPEC.parts.map((p) => `${p.key}:${p.max}`).join() === "core:150,time:50" && slipstreamStdSpecFor(2) === SLIPSTREAM_V2_STD_SPEC && slipstreamStdSpecFor(3)?.rev === 3 && slipstreamStdSpecFor(4) === null, "the parts are the race 150 and the finish time 50");
+  ok(SLIPSTREAM_V2_STD_SPEC.parts.map((p) => `${p.key}:${p.max}`).join() === "core:150,time:50" && slipstreamStdSpecFor(2) === SLIPSTREAM_V2_STD_SPEC && slipstreamStdSpecFor(3)?.rev === 3 && slipstreamStdSpecFor(4)?.rev === 4 && slipstreamStdSpecFor(5) === null, "the parts are the race 150 and the finish time 50");
```
```diff
-  ok(slipstreamPuzzleParts.instructions.goal === PUZZLE_INSTRUCTIONS.slipstream.goal, "the stage's own words match the help");
+  ok(slipstreamPuzzleParts.instructions.goal === goal, "the stage's own words match the help");
```

## scripts/sports-demos-check.ts

```diff
-  ["pool", "poolRev", "POOL_REV", POOL_REV],
+  ["pool", "poolRev", "POOL_REV_CUE", POOL_REV_CUE],
```
```diff
-  const rule = `if (data.type === "${type}" && demo?.puzzle.type === "${type}" && demo.puzzle.${field} !== ${name}) return null;`;
+  const rule = `if (data.type === "${type}" && demo?.puzzle.type === "${type}" && ${LATER[type] ? `(demo.puzzle.${field} ?? 0) <` : `demo.puzzle.${field} !==`} ${name}) return null;`;
```
```diff
-  ok(live[type]?.rev === rev, `${type}: ${name} is the stamp rooms deal (LIVE_BANDS ${live[type]?.rev})`);
+  ok(live[type]?.rev === (LATER[type] ?? rev), `${type}: ${name} is the stamp rooms deal (LIVE_BANDS ${live[type]?.rev})`);
```
```diff
-ok(RACING_REV_DEALT === RACING_REV_6, "Apex: the demo's stamp is racingRev 6, the three circuits ranked by finish time (22 Dec 2026)"); // Changed with Joe's approval, 23 Nov 2026
+ok(RACING_REV_DEALT === RACING_REV_7, "Apex: the demo's stamp is racingRev 7, clean exits and the race rule (2 Jan 2027)"); // Changed with Joe's approval, 23 Nov 2026
```
```diff
-  ok(canon(d.puzzle) === canon(splitPuzzle(exampleFor(type as never)).pub), `${type}: the puzzle is exactly the intro example deal the server seals (practiceGenerateFn, example)`);
+  // Apex's is recorded on racingRev 7, so its example is dealt without the pin.
+  const example = withDealOptions(type === "racing" ? { pins: ["poolPreCue"] } : undefined, () => splitPuzzle(exampleFor(type as never)).pub);
+  ok(canon(d.puzzle) === canon(example), `${type}: the puzzle is exactly the intro example deal the server seals (practiceGenerateFn, example)`);
```

## scripts/sports-demos-record.ts

```diff
- *   bun scripts/sports-demos-record.ts
+ *   bun scripts/sports-demos-record.ts [racing]   every game, or one alone, its row replaced in place
```
```diff
-writeFileSync("scripts/fixtures/sports-demos.json", JSON.stringify({ recorded: "15 Nov 2026, the Sports overhaul (stage 3's start); all three re-recorded 22 Dec 2026 on the December gameplay stamps (poolRev 8, curlRev 6, racingRev 6); Curl Champ again 26 Dec 2026 on curlRev 8", demos: rows }, null, 1) + "\n");
+const kept = only ? (JSON.parse(readFileSync(FIXTURE, "utf8")) as { recorded: string; demos: typeof rows }) : null;
+if (kept) {
+  const recorded = kept.recorded.split(`; ${only} again`)[0]!;
+  writeFileSync(FIXTURE, JSON.stringify({ recorded: `${recorded}; ${only} again ${process.env["DEMO_DATE"] ?? "2 Jan 2027"}`, demos: kept.demos.map((d) => rows.find((r) => r.game_type === d.game_type) ?? d) }, null, 1) + "\n");
+} else writeFileSync(FIXTURE, JSON.stringify({ recorded: "15 Nov 2026, the Sports overhaul (stage 3's start); all three re-recorded 22 Dec 2026 on the December gameplay stamps (poolRev 8, curlRev 6, racingRev 6); Curl Champ again 26 Dec 2026 on curlRev 8", demos: rows }, null, 1) + "\n");
```

## scripts/sports-feel-check.ts

```diff
-    const puzzle = generatePuzzle(type as PuzzleType, { level }) as any;
+    const puzzle = generatePuzzle(type as PuzzleType, { level }, p.laterPin ? { pins: [p.laterPin] } : undefined) as any;
```
```diff
-  ok(band?.field === p.field && band.rev === p.rev && band.std === p.spec, "the live band reads the new stamp and spec");
-  ok((ARCADE_STANDARD as any)[type]?.spec === p.spec, "the arcade standard's registry holds the new spec");
+  ok(band?.field === p.field && (p.laterPin ? band.rev > p.rev : band.rev === p.rev && band.std === p.spec), "the live band reads the new stamp and spec");
+  ok(p.laterPin ? (ARCADE_STANDARD as any)[type]?.spec.rev > p.rev : (ARCADE_STANDARD as any)[type]?.spec === p.spec, "the arcade standard's registry holds the new spec");
```
```diff
-  ok(/Total 200\.$/.test(help.score) && p.spec.parts.every((x) => help.score.includes(x.label)), `the help names every part and the total: ${help.score}`);
+  ok(/Total 200\.$/.test(help.score) && (p.laterPin ? (ARCADE_STANDARD as any)[type].spec : p.spec).parts.every((x: any) => help.score.includes(x.label)), `the help names every part and the total: ${help.score}`);
```
```diff
-  if (p.levels) {
+  // A game the difficulty pass re-tuned (2 Jan 2027, `laterPin`) mirrors its newer stamp's levels: arcade-difficulty-check proves those.
+  if (p.levels && !p.laterPin) {
```

## scripts/sports-feel/bullseye.ts

```diff
-  BULLSEYE_REV_TRUE, FP12_DRAW_TICKS, FP12_LEVELS, FP12_OVERHOLD_TICKS, FP12_STD_SPEC, FP_AIM_MAX, FP_ARROWS, FP_CHECKPOINT_INTERVAL, FP_DRAW, FP_DRAW_MAX, FP_FLY, FP_INPUT_HOLD,
-  FP_INPUT_RELEASE, FP_READY, FP_RUN_TICKS, FP_SHOW, flightGame, fpBossAt, fpCheckpoint, fpFlight12, fpGust12, fpInit, fpLean, fpReticle, fpSetup, fpStdParts, fpStep, fpSway,
+  BULLSEYE_REV_TRUE, FP12_DRAW_TICKS, FP12_LEVELS, FP12_OVERHOLD_TICKS, FP12_STD_SPEC, FP13_LEVELS, FP_AIM_MAX, FP_ARROWS, FP_CHECKPOINT_INTERVAL, FP_DRAW, FP_DRAW_MAX, FP_FLY, FP_INPUT_HOLD,
+  FP_INPUT_RELEASE, FP_READY, FP_RUN_TICKS, FP_SHOW, flightGame, fpBossAt, fpCheckpoint, fpFlight12, fpGust12, fpInit, fpLean, fpReticle, fpSettings, fpSetup, fpStdParts, fpStep, fpSway,
```
```diff
-  const held = { ...s, tick: tr, drawV: FP_DRAW_MAX, breathUsed: 1, steady: FP12_LEVELS[LEVELS[s.level]!].steady };
+  const held = { ...s, tick: tr, drawV: FP_DRAW_MAX, breathUsed: 1, steady: fpSettings(s).steady! };
```
```diff
-export function flight12Oracle(level: FpLevel, seed: number): ArcadeInputEvent[] | null {
-  const L = FP12_LEVELS[level];
-  let s = fpInit(seed, level, R);
+/** `rev`: bullRev 13 (the difficulty pass, 2 Jan 2027) is shot the same way on its own levels. */
+export function flight12Oracle(level: FpLevel, seed: number, rev: number = R): ArcadeInputEvent[] | null {
+  const L = rev > R ? FP13_LEVELS[level] : FP12_LEVELS[level];
+  let s = fpInit(seed, level, rev);
```
```diff
-  oracle: flight12Oracle,
+  oracle: (level, seed) => flight12Oracle(level, seed),
```

## scripts/sports-feel/curling.ts

```diff
-const planOf = (level: Level, seed: number): FeelThrow[] | null => plans[level][seed] ?? null;
+export const planOf = (level: Level, seed: number): FeelThrow[] | null => plans[level][seed] ?? null;
```
```diff
-export function feelPlay(seed: number, level: Level, throws: readonly FeelThrow[], wait = 200, watch?: (s: CurlingState, next: CurlingState) => void): { events: ArcadeInputEvent[]; state: CurlingState } {
-  const game = curlingGameFor(CURLING_REV_V9, level);
+export function feelPlay(seed: number, level: Level, throws: readonly FeelThrow[], wait = 200, watch?: (s: CurlingState, next: CurlingState) => void, rev: number = CURLING_REV_V9): { events: ArcadeInputEvent[]; state: CurlingState } {
+  const game = curlingGameFor(rev, level);
```

## scripts/sports-looks-3d-check.ts

```diff
-  for (const level of P.PR_LEVEL_ORDER)
+  for (const rev of [P.PUCKRUSH_REV_STICK, P.PUCKRUSH_REV_BUILD]) for (const level of P.PR_LEVEL_ORDER)
```
```diff
-      const at = new Map(P.prOracleEvents(seed, level, 3).map((e) => [e.t, e]));
-      let s = P.puckRushGameFor(level, 3).init(seed);
+      const body = P.prBodyOf({ rev });
+      const at = new Map(P.prOracleEvents(seed, level, rev).map((e) => [e.t, e]));
+      let s = P.puckRushGameFor(level, rev).init(seed);
```
```diff
-          const cam = V.prCamera(size.width, size.height, "stick");
+          const cam = V.prCamera(size.width, size.height, V.prPlayCam({ rev }));
```
```diff
-          round(view.stick, tu(s.mx ?? 0), tu(s.my ?? 0), tu(P.PR3_TRIAL.stickR));
+          round(view.stick, tu(s.mx ?? 0), tu(s.my ?? 0), tu(body.stickR));
```
```diff
-          if (s.phase === P.PR_LIVE) round(view.puck, tu(s.x), tu(s.y), tu(P.PR_PR));
-          rules.pillars.forEach(([x, y], i) => round(view.pillars[i]!, tu(x), tu(y), tu(P.PR_PILLAR_R)));
+          if (s.phase === P.PR_LIVE) round(view.puck, tu(s.x), tu(s.y), tu(body.puckR));
+          rules.pillars.forEach(([x, y], i) => round(view.pillars[i]!, tu(x), tu(y), tu(body.pillarR)));
```
```diff
-  ok(same, `Puck Rush 3D observe: ${drawn.toLocaleString("en-GB")} states of 8 runs drawn, none changed`);
+  ok(same, `Puck Rush 3D observe: ${drawn.toLocaleString("en-GB")} states of 16 runs drawn, none changed`);
```

## scripts/sports-looks-check.ts

```diff
-  // every serve of a perfect run at each level: at rest, just struck, going in; and the end
+  // every serve of a perfect run at each level, on puckRev 3 and at puckRev 4's signed size: at rest, just struck, going in; and the end
```
```diff
-  for (const [i, l] of LEVELS.entries()) {
-    const at = new Map(P.prOracleEvents(i + 1, l, P.PUCKRUSH_REV_STICK).map((e) => [e.t, e]));
-    let s = P.prInit(i + 1, l, P.PUCKRUSH_REV_STICK);
+  for (const rev of [P.PUCKRUSH_REV_STICK, P.PUCKRUSH_REV_BUILD]) for (const [i, l] of LEVELS.entries()) {
+    const at = new Map(P.prOracleEvents(i + 1, l, rev).map((e) => [e.t, e]));
+    let s = P.prInit(i + 1, l, rev);
```
```diff
-  for (const [size, reveal] of [[SCREENS[0], false], [SCREENS[1], false], [{ width: 820, height: 1128 }, false], [{ width: 390, height: 730 }, true]] as const) {
-    const sc = L.plScene(size, reveal);
+  for (const rev of [P.PUCKRUSH_REV_STICK, P.PUCKRUSH_REV_BUILD]) for (const [size, reveal] of [[SCREENS[0], false], [SCREENS[1], false], [{ width: 820, height: 1128 }, false], [{ width: 390, height: 730 }, true]] as const) {
+    const sc = L.plScene(size, reveal, { rev });
+    const body = P.prBodyOf({ rev });
```
```diff
-    for (const s of states.filter((_, i) => i % 5 === 0)) {
+    for (const s of states.filter((q) => q.rev === rev).filter((_, i) => i % 5 === 0)) {
```
```diff
-      judge(s, "puck", ring(tu(s.x), tu(s.y), tu(P.PR_PR), 0.029), true);
-      judge(s, "stick", ring(tu(s.mx!), tu(s.my!), tu(P.PR3_TRIAL.stickR), 0.03));
+      judge(s, "puck", ring(tu(s.x), tu(s.y), tu(body.puckR), (0.029 * body.puckR) / P.PR_PR), true);
+      judge(s, "stick", ring(tu(s.mx!), tu(s.my!), tu(body.stickR), (0.03 * body.stickR) / P.PR3_TRIAL.stickR));
```
```diff
-      if (rules.pillars.length) judge(s, "pillars", rules.pillars.flatMap(([x, y]) => ring(tu(x), tu(y), tu(P.PR_PILLAR_R), 0.02)));
+      if (rules.pillars.length) judge(s, "pillars", rules.pillars.flatMap(([x, y]) => ring(tu(x), tu(y), tu(body.pillarR), 0.02)));
```

## scripts/staged-demos/games/hover.ts

```diff
-  const p = d.puzzle as { seed: number; raceBest: number };
-  const { events } = hoverSkimBestRun(p.seed, "normal", p.raceBest);
+  const p = d.puzzle as { seed: number; raceBest: number; hoverRev: number };
+  const { events } = hoverSkimBestRun(p.seed, "normal", p.raceBest, p.hoverRev);
```

## scripts/staged-demos/games/rally.ts

```diff
-  const plan = playAttack(seed, "normal", 6);
-  const game = rallyGameFor(RALLY_REV_ATTACK, "normal");
+  const plan = playAttack(seed, "normal", 6, RALLY_REV_BUILD);
+  const game = rallyGameFor(RALLY_REV_BUILD, "normal");
```

## scripts/storm-bots.ts

```diff
-  const three = rev === STORM_REV_THREE;
-  if (skill === "perfect") return three ? stormThreeEvents(seed, level) : stormOracleEvents(seed, level, undefined, undefined, rev);
+  const three = stormThree(rev);
+  if (skill === "perfect") return three ? stormThreeEvents(seed, level, rev) : stormOracleEvents(seed, level, undefined, undefined, rev);
```
```diff
-    sees: (_th: StormThreat, i: number, tick: number) => tick >= seenAt[i]!,
+    sees: (_th: StormThreat, i: number, tick: number) => (three ? now : tick) >= seenAt[i]!,
```
```diff
-    opts.seesCell = (i, tick) => tick >= cellAt[i]!;
+    opts.seesCell = (i) => now >= cellAt[i]!;
```
```diff
-      let p = stormPlanTarget(s, opts);
+      now = s.tick;
+      const lag = human.lagTicks();
+      // From good up they steer from where the finger's lag leaves the spark, with the moves already on their way.
+      let from = s;
+      if (ahead)
+        for (let k = 0; k < lag && !game.isOver(from); k++) {
+          const due = pending.filter((q) => q[0] === from.tick + 1).at(-1);
+          const next = game.step(from, due ? { t: from.tick + 1, k: STORM_INPUT_TARGET, a: due[1], b: due[2], c: 0, d: 0 } : null);
+          if (stormIsOut(next) || next.hits > s.hits) break;
+          from = next;
+        }
+      let p = stormPlanTarget(from, opts);
```
```diff
-      pending.push([t + human.lagTicks(), aimed.x, aimed.y]);
+      pending.push([t + lag, aimed.x, aimed.y]);
```

## scripts/storm-check.ts

```diff
-  STORM_LEVELS, STORM_REV, STORM_REV_SURVIVAL, STORM_GHOST_OUT, STORM_STD_SPEC_V2, STORM_STD_SPEC_V3, STORM_ORB, STORM_ORB_R, STORM_RING, STORM_RING_TH, STORM_RUN_TICKS, STORM_SPARK_R, STORM_STD_SPEC, STORM_STRIKE_TICKS, STORM_TOP, STORM_W, STORM_H,
+  STORM_LEVELS, STORM_REV, STORM_REV_SURVIVAL, STORM_GHOST_OUT, STORM_STD_SPEC_V2, STORM_STD_SPEC_V4, STORM_ORB, STORM_ORB_R, STORM_RING, STORM_RING_TH, STORM_RUN_TICKS, STORM_SPARK_R, STORM_STD_SPEC, STORM_STRIKE_TICKS, STORM_TOP, STORM_W, STORM_H,
```
```diff
-  ok(stormDealOf(n) === n && stormDealOf(h) === h && stormDealOf({ ...n, type: "blockfall" }) === null && stormDealOf({ ...n, stormRev: 1 }) !== null && stormDealOf({ ...n, stormRev: 4 }) === null && stormDealOf({ ...n, level: "silly" }) === null && stormDealOf(null) === null, "deal: stormDealOf reads only a Storm puzzle");
+  ok(stormDealOf(n) === n && stormDealOf(h) === h && stormDealOf({ ...n, type: "blockfall" }) === null && stormDealOf({ ...n, stormRev: 1 }) !== null && stormDealOf({ ...n, stormRev: 5 }) === null && stormDealOf({ ...n, level: "silly" }) === null && stormDealOf(null) === null, "deal: stormDealOf reads only a Storm puzzle");
```
```diff
-for (const [entry, spec] of [[entryV1, STORM_STD_SPEC], [rev2Entry, STORM_STD_SPEC_V2], [dealtEntry, STORM_STD_SPEC_V3]] as const) {
+for (const [entry, spec] of [[entryV1, STORM_STD_SPEC], [rev2Entry, STORM_STD_SPEC_V2], [dealtEntry, STORM_STD_SPEC_V4]] as const) {
```

## scripts/storm-oracle.ts

```diff
-  STORM_SPARK_R, STORM_TOP, STORM_W, STORM_H, STORM_BOLT, STORM_CLOSE, STORM_LANES, STORM_LANE_COUNT, STORM_SWEEP, STORM_WALL, stormLaneBand, type StormState, type StormThreat, STORM_REV, STORM_REV_SURVIVAL, STORM_REV_THREE,
+  STORM_SPARK_R, STORM_TOP, STORM_W, STORM_H, STORM_BOLT, STORM_CLOSE, STORM_LANES, STORM_LANE_COUNT, STORM_SWEEP, STORM_WALL, stormLaneBand, stormThree, type StormState, type StormThreat, STORM_REV, STORM_REV_SURVIVAL, STORM_REV_THREE,
```
```diff
-      if (s.rev !== STORM_REV_THREE) continue;
+      if (!stormThree(s.rev)) continue;
```
```diff
-export function stormThreeEvents(seed: number, level?: Level | null): { events: ArcadeInputEvent[]; state: StormState } {
-  const game = stormGameFor(level, STORM_REV_THREE);
+export function stormThreeEvents(seed: number, level?: Level | null, rev: StormRev = STORM_REV_THREE): { events: ArcadeInputEvent[]; state: StormState } {
+  const game = stormGameFor(level, rev);
```
```diff
-export function stormThreeRun(seed: number, level?: Level | null) {
-  const { events } = stormThreeEvents(seed, level);
-  return { events, ...stormEncodeAndReplay(seed, events, level, STORM_REV_THREE) };
+export function stormThreeRun(seed: number, level?: Level | null, rev: StormRev = STORM_REV_THREE) {
+  const { events } = stormThreeEvents(seed, level, rev);
+  return { events, ...stormEncodeAndReplay(seed, events, level, rev) };
```

## scripts/storm-three-check.ts

```diff
-  ok(stormDealOf(n) === n && stormDealOf(h) === h && stormDealOf({ ...n, stormRev: 4 } as never) === null, "deal: a stormRev 3 round reads as The Storm's, an unknown one does not");
+  ok(stormDealOf(n) === n && stormDealOf(h) === h && stormDealOf({ ...n, stormRev: 5 } as never) === null, "deal: a stormRev 3 round reads as The Storm's, an unknown one does not");
```

## scripts/storm-three-deal.ts

```diff
- *   bun scripts/storm-three-deal.ts --work=<dir> --level=easy,normal --part=1/2   # prove one part (carries on where it stopped)
+ * With --rev=4 it is stormRev 4's deal (2 Jan 2027), the same rule on that stamp's storms: src/lib/duel/stormDealV4.server.ts.
+ *
+ *   bun scripts/storm-three-deal.ts [--rev=4] --work=<dir> --level=easy,normal --part=1/2   # prove one part (carries on where it stopped)
```
```diff
-const FILE = new URL("../src/lib/duel/stormThreeDeal.server.ts", import.meta.url);
+const REV: 3 | 4 = import.meta.main && process.argv.includes("--rev=4") ? 4 : 3;
+const FILE = new URL(REV === 4 ? "../src/lib/duel/stormDealV4.server.ts" : "../src/lib/duel/stormThreeDeal.server.ts", import.meta.url);
```
```diff
-export function stormThreeProvedScore(seed: number, level: Level): number {
-  const r = stormThreeRun(seed, level).result;
+export function stormThreeProvedScore(seed: number, level: Level, rev: 3 | 4 = 3): number {
+  const r = stormThreeRun(seed, level, rev).result;
```
```diff
-const NAME: Record<Level, string> = { easy: "STORM_THREE_DEAL_EASY", normal: "STORM_THREE_DEAL", hard: "STORM_THREE_DEAL_HARD", expert: "STORM_THREE_DEAL_EXPERT" };
+const LIST = REV === 4 ? "STORM_V4_DEAL" : "STORM_THREE_DEAL";
+const NAME: Record<Level, string> = { easy: `${LIST}_EASY`, normal: LIST, hard: `${LIST}_HARD`, expert: `${LIST}_EXPERT` };
```
```diff
- * The Storm's deal on stormRev 3 (26 Dec 2026): ${STORM_THREE_DEAL_SIZE} seeds a level, each proved by the oracle
+ * The Storm's deal on stormRev ${REV} (${REV === 4 ? "2 Jan 2027" : "26 Dec 2026"}): ${STORM_THREE_DEAL_SIZE} seeds a level, each proved by the oracle
```
```diff
- * \`bun scripts/storm-three-deal.ts\`; storm-three-check re-proves them (a sample, all with CHECKS_FULL=1).
+ * \`bun scripts/storm-three-deal.ts${REV === 4 ? " --rev=4" : ""}\`; ${REV === 4 ? "arcade-difficulty-check re-proves them (a sample, all with --full)" : "storm-three-check re-proves them (a sample, all with CHECKS_FULL=1)"}.
```
```diff
-export const STORM_THREE_DEALS: Readonly<Record<Level, readonly number[]>> = {
-  easy: STORM_THREE_DEAL_EASY,
-  normal: STORM_THREE_DEAL,
-  hard: STORM_THREE_DEAL_HARD,
-  expert: STORM_THREE_DEAL_EXPERT,
+export const ${LIST}S: Readonly<Record<Level, readonly number[]>> = {
+  easy: ${NAME.easy},
+  normal: ${NAME.normal},
+  hard: ${NAME.hard},
+  expert: ${NAME.expert},
```
```diff
-export function stormThreeDealSeed(roomSeed: number, level: Level = "normal"): number {
-  const list = STORM_THREE_DEALS[level];
+export function ${REV === 4 ? "stormV4DealSeed" : "stormThreeDealSeed"}(roomSeed: number, level: Level = "normal"): number {
+  const list = ${LIST}S[level];
```
```diff
-        const ok = stormThreeProvedScore(stormThreeHashSeed(n, level), level) === 200;
+        const ok = stormThreeProvedScore(stormThreeHashSeed(n, level), level, REV) === 200;
```

## scripts/strategy-demos-check.ts

```diff
-const OVERCHARGE_DEMO_PIN: Partial<Record<string, DealPin>> = { balltrack: "balltrackPreOvercharge" }; // 22 Dec 2026: Gemstone and Coral Pop were re-recorded on the stamps rooms deal (Joe, 22 Dec 2026), so no pin. // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): Coral Pop's and Ball Tracker's, as Gemstone's
+const OVERCHARGE_DEMO_PIN: Partial<Record<string, DealPin>> = { balltrack: "balltrackPreOvercharge", matchup: "arcadePreDifficulty" }; // 2 Jan 2027: Gemstone's demo is matchupRev 16's, and rooms deal 17. 22 Dec 2026: Gemstone and Coral Pop were re-recorded on the stamps rooms deal (Joe, 22 Dec 2026), so no pin. // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): Coral Pop's and Ball Tracker's, as Gemstone's
```
```diff
-  const sig = demo.type === "balltrack" ? "btRev=10 puzzleScoreRev=3 speedPar=1" : dealtSignature(demo.type);
+  const sig = demo.type === "balltrack" ? "btRev=10 puzzleScoreRev=3 speedPar=1" : demo.type === "matchup" ? "matchupRev=16 puzzleScoreRev=3 speedPar=1" /* 2 Jan 2027: rooms deal 17, the same rules, and the intro accepts both */ : dealtSignature(demo.type);
```
```diff
-ok(/data\.type === "tilt" && demo\?\.puzzle\.type === "tilt" && demo\.puzzle\.tiltRev !== TILT_REV_PLATES/.test(rules), "Tilt: only a tiltRev 15 demo plays"); // Changed 22 Dec 2026 (routine consequence of tiltRev 15)
-ok(/data\.type === "matchup" && demo\?\.puzzle\.type === "matchup" && demo\.puzzle\.matchupRev !== MATCHUP_REV_REFILL/.test(rules), "Gemstone: only a matchupRev 16 demo plays"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16); // Changed with Joe's approval, 27 Nov 2026
+ok(/data\.type === "tilt" && demo\?\.puzzle\.type === "tilt" && demo\.puzzle\.tiltRev !== TILT_REV_TIMED/.test(rules), "Tilt: only a tiltRev 16 demo plays"); // Changed 22 Dec 2026 (routine consequence of tiltRev 15)
+ok(/data\.type === "matchup" && demo\?\.puzzle\.type === "matchup" && demo\.puzzle\.matchupRev !== MATCHUP_REV_LEVELS && demo\.puzzle\.matchupRev !== MATCHUP_REV_REFILL\) return null/.test(rules), "Gemstone: only a matchupRev 16 or 17 demo plays (the same rules)"); // Changed 2 Jan 2027 (matchupRev 17, the difficulty pass); // Changed 22 Dec 2026 (routine consequence of matchupRev 16); // Changed with Joe's approval, 27 Nov 2026
```

## scripts/swerve-race-check.ts

```diff
- * The same is asked of swerveRev 7 (2 Jan 2027) by swerve-sight-check, which runs this file with `--rev=7`.
+ * The same is asked of swerveRev 7 (2 Jan 2027) by swerve-sight-check, which runs this file with `--rev=7`,
+ * and of swerveRev 8 (the same day, levels that really differ) by swerve-levels-check with `--rev=8`.
```
```diff
- *   bun scripts/swerve-race-check.ts [--part=1/4] [--rev=7]
+ *   bun scripts/swerve-race-check.ts [--part=1/4] [--rev=7|8]
```
```diff
-  REV: SvrRev = process.argv.includes("--rev=7") ? 7 : 6,
-  NAME = REV === 6 ? "swerve-race-check" : "swerve-race-check --rev=7",
-  DEAL = REV === 6 ? SWERVE_V6_DEAL : SWERVE_V7_DEAL,
-  dealt = REV === 6 ? swerveDealV6 : swerveDealV7,
+  REV: SvrRev = process.argv.includes("--rev=8") ? 8 : process.argv.includes("--rev=7") ? 7 : 6,
+  NAME = REV === 6 ? "swerve-race-check" : `swerve-race-check --rev=${REV}`,
+  DEAL = REV === 6 ? SWERVE_V6_DEAL : REV === 7 ? SWERVE_V7_DEAL : SWERVE_V8_DEAL,
+  dealt = REV === 6 ? swerveDealV6 : REV === 7 ? swerveDealV7 : swerveDealV8,
```
```diff
-  BASE = svrLevels(REV).normal.base;
+  BASE = svrLevels(REV).normal.base,
+  // What every dealt best run leaves of the 90 seconds: 12 s on swerveRev 6 and 7; on swerveRev 8 a harder level leaves less, on purpose.
+  LEFT = REV === 8 ? SPARE : { easy: 720, normal: 720, hard: 720, expert: 720 };
```
```diff
-      list.every(([, b]) => SVR_RUN_TICKS - b >= 720),
-      `deal: ${level}'s best runs all finish with 12 s or more to spare (slowest ${(Math.max(...list.map(([, b]) => b)) / 60).toFixed(1)} s)`,
+      list.every(([, b]) => SVR_RUN_TICKS - b >= LEFT[level]),
+      `deal: ${level}'s best runs all finish with ${LEFT[level] / 60} s or more to spare (slowest ${(Math.max(...list.map(([, b]) => b)) / 60).toFixed(1)} s)`,
```
```diff
-      a === (REV === 6 ? RECORDED : RECORDED_7)[level],
+      a === (REV === 6 ? RECORDED : REV === 7 ? RECORDED_7 : RECORDED_8)[level],
```
```diff
-  const [SEED] = DEAL.normal[0]!,
+  // On swerveRev 8 the first course has a rock inside the burn's own turn, so its skills are measured at the start of the second.
+  const [SEED] = DEAL.normal[REV === 8 ? 1 : 0]!,
```

## scripts/swerve-race-deal.ts

```diff
- * Builds src/lib/duel/swerveDealV7.server.ts (Swerve, swerveRev 7, 2 Jan 2027) and scripts/fixtures/swerve-sight-best.json.gz:
+ * Builds src/lib/duel/swerveDealV8.server.ts (Swerve, swerveRev 8, 2 Jan 2027) and scripts/fixtures/swerve-levels-best.json.gz:
```
```diff
- * scores exactly 200, unflagged, through the server's own replay. The run is kept too, so swerve-sight-check can prove the 200 again
+ * scores exactly 200, unflagged, through the server's own replay. The run is kept too, so swerve-levels-check can prove the 200 again
```
```diff
- * same kind of files: the same candidates, tried in the same order. (The camera limit came after the search; the two courses whose run it changed were
- * proved again with --again, the other 478 runs are as they were and score 200 on it.)
- * (swerveRev 6's deal and runs, swerveDealV6.server.ts and swerve-race-best.json.gz, were written by this script on 31 Dec 2026 and are never rebuilt.)
+ * same kind of files: the same candidates, tried in the same order.
+ * (swerveRev 7's deal and runs, swerveDealV7.server.ts and swerve-sight-best.json.gz, and swerveRev 6's were written by this script on 2 Jan 2027
+ * and 31 Dec 2026 and are never rebuilt.)
```
```diff
-const SPARE = 12 * 60,
-  // How hard the proof looks. At 24 it flies a clean race with a hit here and there, as the best people will; at 56 (swerveRev 6) it flies
-  // one with no mistake in it, about 11 s quicker on Normal, and the 50 for time was out of a person's reach.
-  WIDTH = 24,
-  JOBS = 4,
+/** What the best run must leave of the 90 seconds (ticks): less on a harder level, which is what makes it one. */
+export const SPARE: Readonly<Record<SvrLevel, number>> = { easy: 12 * 60, normal: 12 * 60, hard: 7 * 60, expert: 4 * 60 };
+// How hard the proof looks. At 24 it flies a clean race with a hit here and there, as the best people will; at 56 (swerveRev 6) it flies
+// one with no mistake in it, about 11 s quicker on Normal, and the 50 for time was out of a person's reach.
+const WIDTH = 24,
+  JOBS = Number(process.env["JOBS"] ?? 4),
```
```diff
-const OUT = "src/lib/duel/swerveDealV7.server.ts",
-  RUNS = "scripts/fixtures/swerve-sight-best.json.gz";
+const OUT = "src/lib/duel/swerveDealV8.server.ts",
+  RUNS = "scripts/fixtures/swerve-levels-best.json.gz";
```
```diff
-  if (!best || best > SVR_RUN_TICKS - SPARE) return { seed, best: 0, run: "" };
-  const r = replaySwerveRaceRun(seed, raceAnswer(seed, level, best, p.events), level, best, 7);
+  if (!best || best > SVR_RUN_TICKS - SPARE[level]) return { seed, best: 0, run: "" };
+  const r = replaySwerveRaceRun(seed, raceAnswer(seed, level, best, p.events), level, best, 8);
```
```diff
- * Swerve's deal (swerveRev 7, 2 Jan 2027): ${SWERVE_RACE_DEAL_SIZE} courses a level, each [seed, best run in ticks]. The best run is the fastest the
+ * Swerve's deal (swerveRev 8, 2 Jan 2027): ${SWERVE_RACE_DEAL_SIZE} courses a level, each [seed, best run in ticks]. The best run is the fastest the
```
```diff
- * exactly 200 through the server replay. Built by \`bun scripts/swerve-race-deal.ts\`; swerve-sight-check proves every one again from its
+ * exactly 200 through the server replay. Built by \`bun scripts/swerve-race-deal.ts\`; swerve-levels-check proves every one again from its
```
```diff
-export const SWERVE_V7_DEAL: Readonly<Record<SvrLevel, readonly Course[]>> = {
+export const SWERVE_V8_DEAL: Readonly<Record<SvrLevel, readonly Course[]>> = {
```
```diff
-export function swerveDealV7(level: SvrLevel, roomSeed: number): { seed: number; best: number } {
-  const list = SWERVE_V7_DEAL[level], [seed, best] = list[Math.abs(Math.trunc(roomSeed)) % list.length]!;
+export function swerveDealV8(level: SvrLevel, roomSeed: number): { seed: number; best: number } {
+  const list = SWERVE_V8_DEAL[level], [seed, best] = list[Math.abs(Math.trunc(roomSeed)) % list.length]!;
```

## scripts/swerve-race/log.ts

```diff
-  rev: SvrRev = 7,
+  rev: SvrRev = 8,
```

## scripts/swerve-race/pilot.ts

```diff
-  rev: SvrRev = 7,
+  rev: SvrRev = 8,
```
```diff
-  rev: SvrRev = part.from?.svr ?? 7,
+  rev: SvrRev = part.from?.svr ?? 8,
```

## scripts/swerve-race/players.ts

```diff
- * The three strengths Swerve's race is tuned with (swerveRev 7; `--rev=6` the race as first built), and the table they make. On swerveRev 7
+ * The three strengths Swerve's race is tuned with (swerveRev 8; `--rev=7` and `--rev=6` the stamps before), and the table they make. From swerveRev 7 on
```
```diff
-  /** What the room would store (swerveRev 7). */
+  /** What the room would store (from swerveRev 7 on). */
```
```diff
-/** `--rev=6` flies the race as it was first built. */
-const REV: SvrRev = process.argv.includes("--rev=6") ? 6 : 7;
+/** `--rev=6` flies the race as it was first built, `--rev=7` as it was before its levels really differed. */
+const REV: SvrRev = process.argv.includes("--rev=6") ? 6 : process.argv.includes("--rev=7") ? 7 : 8;
```
```diff
-  const { SWERVE_V7_DEAL } = await import("../../src/lib/duel/swerveDealV7.server");
-  return SWERVE_V7_DEAL[level][(i * 6 + Math.floor(i / 20)) % 120]!;
+  const DEAL = REV === 7 ? (await import("../../src/lib/duel/swerveDealV7.server")).SWERVE_V7_DEAL : (await import("../../src/lib/duel/swerveDealV8.server")).SWERVE_V8_DEAL;
+  return DEAL[level][(i * 6 + Math.floor(i / 20)) % 120]!;
```

## scripts/swerve-race/proofs.ts

```diff
-/** The dealt courses' proved best runs (scripts/fixtures/swerve-sight-best.json.gz for swerveRev 7, swerve-race-best.json.gz for 6; written by scripts/swerve-race-deal.ts). */
+/** The dealt courses' proved best runs (scripts/fixtures/swerve-levels-best.json.gz for swerveRev 8, swerve-sight-best.json.gz for 7, swerve-race-best.json.gz for 6; written by scripts/swerve-race-deal.ts). */
```
```diff
-        new URL(`../fixtures/swerve-${rev === 6 ? "race" : "sight"}-best.json.gz`, import.meta.url),
+        new URL(`../fixtures/swerve-${rev === 6 ? "race" : rev === 7 ? "sight" : "levels"}-best.json.gz`, import.meta.url),
```

## scripts/swerve-race/rig.ts

```diff
-  rev: SvrRev = arg("rev") === "6" ? 6 : 7,
+  rev: SvrRev = arg("rev") === "6" ? 6 : arg("rev") === "7" ? 7 : 8,
```

## scripts/swerve2-check.ts

```diff
- *  2. Levels: GAME_LEVELS mirrors the race's SVR_LEVELS_7 (swerveRev 7; SVR_LEVELS, swerveRev 6, before 2 Jan 2027); Easy no iron near misses, splits, clusters, canyons or drift; Normal splits
+ *  2. Levels: GAME_LEVELS mirrors the race's SVR_LEVELS_8 (swerveRev 8; SVR_LEVELS_7 and SVR_LEVELS on swerveRev 7 and 6); Easy no iron near misses, splits, clusters, canyons or drift; Normal splits
```
```diff
-  ok(LIVE_BANDS.swerve?.rev === SWERVE_REV_SIGHT && LIVE_BANDS.swerve?.std?.rev === SWERVE_REV_SIGHT, "LIVE_BANDS carries the dealt stamp (swerveRev 7, the race made readable; 6, the race, before 2 Jan 2027) and its spec");
+  ok(LIVE_BANDS.swerve?.rev === SWERVE_REV_LEVELS && LIVE_BANDS.swerve?.std?.rev === SWERVE_REV_LEVELS, "LIVE_BANDS carries the dealt stamp (swerveRev 8, levels that really differ; 7, the race made readable, and 6 before it) and its spec");
```
```diff
-    ok(JSON.stringify(mirror?.[level]?.settings) === JSON.stringify(SVR_LEVELS_7[level]), `levels: GAME_LEVELS mirrors the race's SVR_LEVELS_7.${level}`);
+    ok(JSON.stringify(mirror?.[level]?.settings) === JSON.stringify(SVR_LEVELS_8[level]), `levels: GAME_LEVELS mirrors the race's SVR_LEVELS_8.${level}`);
```

## scripts/tempo-ease-check.ts

```diff
-ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 3 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1 && BEAT_REV_STD === BEAT_REV_EASE + 1 && BEAT_REV_EASE === BEAT_REV_200 + 1, "rooms deal beatRev 11 (beatRev 10, one above beatRev 9, before the scoring standard)"); // The gameplay build, 22 Dec 2026: beatRev 16 (was BEAT_REV_LANES + 2); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (LANES + 1 → LANES + 2); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
-ok(LIVE_BANDS.beat.rev === BEAT_REV_LANES + 3 && LIVE_BANDS.beat.std?.rev === BEAT_REV_LANES + 3 && JSON.stringify(BEAT_STD_SPEC_V15.parts.map((p) => p.key)) === JSON.stringify(BEAT_STD_SPEC_V13.parts.map((p) => p.key)) && BEAT_STD_SPEC_V13.parts.length === BEAT_STD_SPEC.parts.length && BEAT_V10_BAND_CURVE === BEAT_V9_BAND_CURVE, "beatRev 10 scored on beatRev 9's curve; the help reads beatRev 11's standard"); // The gameplay build, 22 Dec 2026: beatRev 16 has its own two parts, so the part keys are compared on beatRev 15's spec (was BEAT_REV_LANES + 2 and LIVE_BANDS' parts); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (LANES + 1 → LANES + 2; parts → part keys: beatRev 15 moves 10 from Accuracy to Perfect streak); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
+ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 4 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1 && BEAT_REV_STD === BEAT_REV_EASE + 1 && BEAT_REV_EASE === BEAT_REV_200 + 1, "rooms deal beatRev 11 (beatRev 10, one above beatRev 9, before the scoring standard)"); // The difficulty pass, 2 Jan 2027: beatRev 17 (was BEAT_REV_LANES + 3); The gameplay build, 22 Dec 2026: beatRev 16 (was BEAT_REV_LANES + 2); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (LANES + 1 → LANES + 2); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
+ok(LIVE_BANDS.beat.rev === BEAT_REV_LANES + 4 && LIVE_BANDS.beat.std?.rev === BEAT_REV_LANES + 4 && JSON.stringify(BEAT_STD_SPEC_V15.parts.map((p) => p.key)) === JSON.stringify(BEAT_STD_SPEC_V13.parts.map((p) => p.key)) && BEAT_STD_SPEC_V13.parts.length === BEAT_STD_SPEC.parts.length && BEAT_V10_BAND_CURVE === BEAT_V9_BAND_CURVE, "beatRev 10 scored on beatRev 9's curve; the help reads beatRev 11's standard"); // The gameplay build, 22 Dec 2026: beatRev 16 has its own two parts, so the part keys are compared on beatRev 15's spec (was BEAT_REV_LANES + 2 and LIVE_BANDS' parts); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (LANES + 1 → LANES + 2; parts → part keys: beatRev 15 moves 10 from Accuracy to Perfect streak); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
```

## scripts/tempo-tracks/charts.ts

```diff
-export function buildChart(track: TrackSource, level: Level): BuiltChart {
+export function buildChart(track: TrackSource, level: Level, rev = 16): BuiltChart {
+  const styleAt = rev === 17 ? styleOf17 : styleOf;
```
```diff
-  const placed = runs.map((r) => place([], clear(notesOf(track, r.bars, styleOf(level, "shared", r.section), swipes)), [], lanesAt));
+  const placed = runs.map((r) => place([], clear(notesOf(track, r.bars, styleAt(level, "shared", r.section), swipes)), [], lanesAt));
```
```diff
-      const side = (part: "standard" | "advanced") => text(place(before, clear(notesOf(track, bars, styleOf(level, part, k), swipes)), after, lanesAt));
+      const side = (part: "standard" | "advanced") => text(place(before, clear(notesOf(track, bars, styleAt(level, part, k), swipes)), after, lanesAt));
```
```diff
-    const same = readFileSync(path, "utf8") === made;
+    const same = readFileSync(path, "utf8") === made && readFileSync(path17, "utf8") === made17;
```
```diff
-      const c = buildChart(t, l);
+      const c = buildChart(t, l, 17);
```

## scripts/three-downhill-check.ts

```diff
-const RACE_SEEDS = Object.fromEntries(Object.entries(DOWNHILL5_DEAL).map(([l, rows]) => [l, rows.map((r) => r[0]!)])) as unknown as Record<Level, number[]>;
+const seedsOf = (deal: typeof DOWNHILL5_DEAL) => Object.fromEntries(Object.entries(deal).map(([l, rows]) => [l, rows.map((r) => r[0]!)])) as unknown as Record<Level, number[]>;
+const RACE_SEEDS = seedsOf(DOWNHILL5_DEAL), LEVELS_SEEDS = seedsOf(DOWNHILL6_DEAL);
```
```diff
-// ------------------------------------------------------------------------------------------------- 5. downhillRev 3, 4 and 5's camera
+// ------------------------------------------------------------------------------------------------- 5. downhillRev 3 to 6's camera
```

## scripts/three-orbit-check.ts

```diff
-  ok(/view3d=\{data\?\.orbitRev === ORBIT_REV_CHASE \|\| race \? "orbit" : undefined\}/.test(readFileSync("src/puzzles/orbit.tsx", "utf8")) && ORBIT_REV_CHASE === 19 && ORBIT_REV_RACE === 20 && ORBIT_REV_CRAFT === 21, "4c: the stage asks for Orbit's view only on orbitRev 19, 20 and 21");
+  ok(/view3d=\{data\?\.orbitRev === ORBIT_REV_CHASE \|\| race \? "orbit" : undefined\}/.test(readFileSync("src/puzzles/orbit.tsx", "utf8")) && ORBIT_REV_CHASE === 19 && ORBIT_REV_RACE === 20 && ORBIT_REV_CRAFT === 21 && ORBIT_REV_PACED === 22, "4c: the stage asks for Orbit's view only on orbitRev 19, 20, 21 and 22");
```

## scripts/three-racing-check.ts

```diff
-  if (/view3d=\{data\?\.racingRev === RACING_REV_5 \|\| data\?\.racingRev === RACING_REV_6 \? "racing" : undefined\}/.test(stage)) pass("switch: the Apex stage asks for its 3D view on racingRev 5 and today's stamp (racingRev 6) only");
-  else fail("switch: the Apex stage's view3d is not gated on racingRev 5 and 6");
+  if (/view3d=\{\(data\?\.racingRev \?\? 1\) >= RACING_REV_5 \? "racing" : undefined\}/.test(stage)) pass("switch: the Apex stage asks for its 3D view from racingRev 5 to today's stamp (racingRev 7)");
+  else fail("switch: the Apex stage's view3d does not start at racingRev 5");
```
```diff
-  if (revs.join() === "5,6") pass("switch: the view supports racingRev 5 and 6 only");
+  if (revs.join() === "5,6,7") pass("switch: the view supports racingRev 5, 6 and 7 only");
```

## scripts/three-tilt-browser-check.ts

```diff
-if (example.tiltRev !== TILT_REV_PLATES) fail(`the intro example deals tiltRev ${example.tiltRev}, not today's ${TILT_REV_PLATES}`);
+if (example.tiltRev !== TILT_REV_TIMED) fail(`the intro example deals tiltRev ${example.tiltRev}, not today's ${TILT_REV_TIMED}`);
```
```diff
-  const server = replayTiltRun(example.seed, oracle.raw, TILT_REV_PLATES);
+  const server = replayTiltRun(example.seed, oracle.raw, TILT_REV_TIMED);
```

## scripts/three-tilt-check.ts

```diff
-  if (/view3d=\{data\?\.tiltRev === TILT_REV_THREE \|\| lean \? "tilt" : undefined\}/.test(stage) && /const lean = data\?\.tiltRev === TILT_REV_LEAN \|\| data\?\.tiltRev === TILT_REV_PLATES;/.test(stage)) pass("switch: the Tilt stage asks for its 3D view on tiltRev 13, 14 and 15 only");
-  else fail("switch: the Tilt stage's view3d is not gated on tiltRev 13, 14 and 15");
+  if (/view3d=\{data\?\.tiltRev === TILT_REV_THREE \|\| lean \? "tilt" : undefined\}/.test(stage) && /const lean = data\?\.tiltRev === TILT_REV_LEAN \|\| data\?\.tiltRev === TILT_REV_PLATES \|\| data\?\.tiltRev === TILT_REV_TIMED;/.test(stage)) pass("switch: the Tilt stage asks for its 3D view on tiltRev 13, 14, 15 and 16 only");
+  else fail("switch: the Tilt stage's view3d is not gated on tiltRev 13, 14, 15 and 16");
```

## scripts/tilt-expand-check.ts

```diff
-  type TiltState, TILT_REV_LEAN, TILT_REV_PLATES } from "../src/lib/arcade/tilt";
-import { TILT_V15_BAND_CURVE } from "../src/lib/arcade/tiltPlates";
+  type TiltState, TILT_REV_LEAN } from "../src/lib/arcade/tilt";
+import { TILT_REV_TIMED, TILT_V16_BAND_CURVE } from "../src/lib/arcade/tiltPlates";
```
```diff
-  ok(live.rev === TILT_REV_PLATES && live.curve === TILT_V15_BAND_CURVE && TILT_V9_BAND_CURVE.units.join() === TILT_V8_BAND_CURVE.units.join() && live.strictRev === TILT_REV_STRICT, "LIVE_BANDS lists the dealt tiltRev 15 on its curve (tiltRev 11's line; tiltRev 9 on tiltRev 8's units), tiltRev 6 as its strict revision");
+  ok(live.rev === TILT_REV_TIMED && live.curve === TILT_V16_BAND_CURVE && TILT_V9_BAND_CURVE.units.join() === TILT_V8_BAND_CURVE.units.join() && live.strictRev === TILT_REV_STRICT, "LIVE_BANDS lists the dealt tiltRev 16 on its curve (tiltRev 11's line; tiltRev 9 on tiltRev 8's units), tiltRev 6 as its strict revision");
```

## scripts/tilt-lean-check.ts

```diff
-  TILT_REV_LEAN, TILT_REV_PLATES, TILT_REV_THREE, TILT_T_PAR_SCALE, type TiltLevel, type TiltState,
+  TILT_REV_LEAN, TILT_REV_THREE, TILT_T_PAR_SCALE, type TiltLevel, type TiltState,
```
```diff
-  ok(LIVE_BANDS.tilt?.rev === TILT_REV_PLATES, "plumbing: LIVE_BANDS carries tiltRev 15");
+  ok(LIVE_BANDS.tilt?.rev === TILT_REV_TIMED, "plumbing: LIVE_BANDS carries tiltRev 16");
```
```diff
-  ok(/tiltRev=15\b/.test(json(PRACTICE_STAMPS)), "plumbing: the practice stamps carry tiltRev 15");
+  ok(/tiltRev=16\b/.test(json(PRACTICE_STAMPS)), "plumbing: the practice stamps carry tiltRev 16");
```

## scripts/tilt-levels-check.ts

```diff
-  // Changed 22 Dec 2026 (routine consequence of tiltRev 15): it mirrors tiltRev 15's (tiltV15LevelSettings).
-  const sim = tiltV15LevelSettings(l) as unknown as Record<string, unknown>;
-  ok(!!reg && reg["mazes"] === tiltV15LevelSettings(l).sizes.length, `${l}: the registry's maze count is the sim's`);
+  // Changed 22 Dec 2026 (routine consequence of tiltRev 15): it mirrors tiltRev 15's, with tiltRev 16's maze times since 2 Jan 2027 (tiltV16LevelSettings).
+  const sim = tiltV16LevelSettings(l) as unknown as Record<string, unknown>;
+  ok(!!reg && reg["mazes"] === tiltV16LevelSettings(l).sizes.length, `${l}: the registry's maze count is the sim's`);
```

## scripts/tilt-plates-check.ts

```diff
-    const now = withSeededRandom(2200 + n, deal);
-    const again = withSeededRandom(2200 + n, deal);
+    // tiltRev 16 since 2 Jan 2027 (tilt-timed-check); the pin deals tiltRev 15.
+    const before = () => withDealOptions({ pins: ["arcadePreDifficulty"] }, deal);
+    const now = withSeededRandom(2200 + n, before);
+    const again = withSeededRandom(2200 + n, before);
```
```diff
-  ok(json(GAME_LEVELS.tilt!.levels[level]!.settings) === json(P.tiltV15LevelSettings(level)), `${level}: the level registry is the sim's own settings`);
+  ok(json(GAME_LEVELS.tilt!.levels[level]!.settings) === json(P.tiltV16LevelSettings(level)), `${level}: the level registry is the sim's own settings`);
```

## scripts/tilt-plates-deal.ts

```diff
-export function tiltPlatesRunString(seed: number, level: BankLevel, events: readonly ArcadeInputEvent[]): string {
-  const game = tiltPlatesGame(levelOf(level));
+export function tiltPlatesRunString(seed: number, level: BankLevel, events: readonly ArcadeInputEvent[], rev: 15 | 16 = 15): string {
+  const game = tiltPlatesGame(levelOf(level), rev);
```

## scripts/tilt-plates-entry.ts

```diff
- * Tilt's live entry in arcade-standard-check: tiltRev 15 (pressure plates, 22 Dec 2026; docs/arcade-standard/tilt.md
- * "tiltRev 15"). Perfect runs are the proved deal's stored witnesses, replayed through the server. tiltRev 14's entry
+ * Tilt's live entry in arcade-standard-check: tiltRev 16 (timed mazes, 2 Jan 2027, on tiltRev 15's pressure plates; docs/arcade-standard/tilt.md
+ * "tiltRev 16"). Perfect runs are the proved deal's stored witnesses, replayed through the server. tiltRev 14's entry
```
```diff
-const replayed = (seed: number, events: Parameters<typeof tiltPlatesRunString>[2]) => replayTiltRun(seed, tiltPlatesRunString(seed, "normal", events), TILT_REV_PLATES).score;
+const replayed = (seed: number, events: Parameters<typeof tiltPlatesRunString>[2]) => replayTiltRun(seed, tiltPlatesRunString(seed, "normal", events, 16), TILT_REV_TIMED).score;
```
```diff
-  rev: TILT_REV_PLATES,
-  before: TILT_REV_LEAN,
-  parts: TILT_V15_STD.parts,
-  spec: TILT_V15_STD,
+  rev: TILT_REV_TIMED,
+  before: TILT_REV_PLATES,
+  parts: TILT_V16_STD.parts,
+  spec: TILT_V16_STD,
```
```diff
-        const r = replayTiltRun(seed, tiltPlatesRunString(seed, "normal", decodeInputEvents(w.log)), TILT_REV_PLATES);
-        return { label: `the tiltRev 15 deal's witness on seed ${seed}, server replay`, score: r.flagged ? -1 : r.score, parts: record(r.state) };
+        const r = replayTiltRun(seed, tiltPlatesRunString(seed, "normal", decodeInputEvents(w.log), 16), TILT_REV_TIMED);
+        return { label: `the tiltRev 16 deal's witness on seed ${seed}, server replay`, score: r.flagged ? -1 : r.score, parts: record(r.state) };
```
```diff
-  played: () => TILT_DEAL_PLATES.normal.slice(0, 2).map((seed) => ({ label: `seed ${seed}: one lean, let go at once`, score: replayed(seed, [tiltLeanEvent(1, 0, 30), tiltLeanEvent(0, 0, 31)]), want: 1 })),
-  idle: () => TILT_DEAL_PLATES.normal.slice(0, 2).map((seed) => ({ label: `seed ${seed}: no input`, score: replayed(seed, []) })),
-  help: { terms: ["equal share for each maze", "how near home", "before its own time runs out"] },
+  played: () => tiltTimedDeals("normal").slice(0, 2).map((seed) => ({ label: `seed ${seed}: one lean, let go at once`, score: replayed(seed, [tiltLeanEvent(1, 0, 30), tiltLeanEvent(0, 0, 31)]), want: 1 })),
+  idle: () => tiltTimedDeals("normal").slice(0, 2).map((seed) => ({ label: `seed ${seed}: no input`, score: replayed(seed, []) })),
+  help: { terms: ["equal share for each maze", "how near home", "inside its own time"] },
```
```diff
-    const s = tiltPlatesGame().init(TILT_DEAL_PLATES.normal[0]!);
+    const s = tiltPlatesGame(undefined, 16).init(tiltTimedDeals("normal")[0]!);
```
```diff
-    ok(at({ mazes: 1 }).core === 56 && at({ mazes: 2 }).core === 113 && at({ mazes: 3 }).core === 170, "three mazes pay 56, 113 and 170 (even shares of 170, rounded once)");
-    ok(at({ mazes: 3, parsMet: 1 }).par === 10 && at({ mazes: 3, parsMet: 3 }).total === 200, "each maze within par pays 10 of the 30");
-    ok(at({ mazes: 0, progMaze: 0, prog: TILT_S_PROGRESS_SCALE }).core === 34, "the maze being played pays at most 60 % of its share");
-    ok(at({ mazes: 3, parsMet: 3, falls: 9, cleanTo: 0 }).total === 200, "falls take no points off");
+    ok(at({ mazes: 1, mazeTicks: [9999] }).core === 43 && at({ mazes: 2, mazeTicks: [9999, 9999] }).core === 86 && at({ mazes: 3, mazeTicks: [9999, 9999, 9999] }).core === 130, "three mazes pay 43, 86 and 130 (even shares of 130, rounded once)");
+    ok(at({ mazes: 3, mazeTicks: [1, 9999, 9999] }).par === 23 && at({ mazes: 3, mazeTicks: [1, 1, 1] }).total === 200, "each maze inside its time pays a third of the 70");
+    ok(at({ mazes: 0, progMaze: 0, prog: TILT_S_PROGRESS_SCALE }).core === 26, "the maze being played pays at most 60 % of its share");
+    ok(at({ mazes: 3, mazeTicks: [1, 1, 1], falls: 9, cleanTo: 0 }).total === 200, "falls take no points off");
```

## scripts/tilt-rev11-check.ts

```diff
-  type TiltState, TILT_REV_LEAN, TILT_REV_PLATES } from "../src/lib/arcade/tilt";
-import { TILT_V15_BAND_CURVE } from "../src/lib/arcade/tiltPlates";
+  type TiltState, TILT_REV_LEAN } from "../src/lib/arcade/tilt";
+import { TILT_REV_TIMED, TILT_V16_BAND_CURVE } from "../src/lib/arcade/tiltPlates";
```
```diff
-  ok(live.field === "tiltRev" && live.rev === TILT_REV_PLATES && live.curve === TILT_V15_BAND_CURVE, "LIVE_BANDS: the dealt tiltRev 15 on its own core line");
+  ok(live.field === "tiltRev" && live.rev === TILT_REV_TIMED && live.curve === TILT_V16_BAND_CURVE, "LIVE_BANDS: the dealt tiltRev 16 on its own core line");
```
```diff
-  ok(/tiltRev !== TILT_REV_PLATES\) return null/.test(demos), "the intro demo plays only when recorded on the dealt tiltRev 15 (22 Dec 2026; 14 since 18 Dec 2026; 13 since D6)"); // Changed with Joe's approval, 23 Nov 2026
+  ok(/tiltRev !== TILT_REV_TIMED\) return null/.test(demos), "the intro demo plays only when recorded on the dealt tiltRev 16 (22 Dec 2026; 14 since 18 Dec 2026; 13 since D6)"); // Changed with Joe's approval, 23 Nov 2026
```

## scripts/tilt-rev12-check.ts

```diff
-  type TiltState, TILT_REV_LEAN, TILT_REV_PLATES } from "../src/lib/arcade/tilt";
-import { TILT_V15_BAND_CURVE } from "../src/lib/arcade/tiltPlates";
+  type TiltState, TILT_REV_LEAN } from "../src/lib/arcade/tilt";
+import { TILT_REV_TIMED, TILT_V16_BAND_CURVE } from "../src/lib/arcade/tiltPlates";
```
```diff
-  ok(live.field === "tiltRev" && live.rev === TILT_REV_PLATES && live.curve === TILT_V15_BAND_CURVE && TILT_V13_BAND_CURVE === TILT_V12_BAND_CURVE && TILT_V12_BAND_CURVE === TILT_V11_BAND_CURVE, "LIVE_BANDS: tiltRev 15 on its own line (since 22 Dec 2026; 14 since 18 Dec 2026; 13 since D6) on tiltRev 12's and 11's core line");
+  ok(live.field === "tiltRev" && live.rev === TILT_REV_TIMED && live.curve === TILT_V16_BAND_CURVE && TILT_V13_BAND_CURVE === TILT_V12_BAND_CURVE && TILT_V12_BAND_CURVE === TILT_V11_BAND_CURVE, "LIVE_BANDS: tiltRev 15 on its own line (since 22 Dec 2026; 14 since 18 Dec 2026; 13 since D6) on tiltRev 12's and 11's core line");
```
```diff
-  ok(/tiltRev !== TILT_REV_PLATES\) return null/.test(demos), "the intro demo plays only when recorded on the dealt tiltRev 15 (22 Dec 2026; 14 since 18 Dec 2026; 13 since D6)"); // Changed with Joe's approval, 23 Nov 2026
+  ok(/tiltRev !== TILT_REV_TIMED\) return null/.test(demos), "the intro demo plays only when recorded on the dealt tiltRev 16 (22 Dec 2026; 14 since 18 Dec 2026; 13 since D6)"); // Changed with Joe's approval, 23 Nov 2026
```

## scripts/tilt-standard-check.ts

```diff
-  type TiltState, TILT_REV_LEAN, TILT_REV_PLATES } from "../src/lib/arcade/tilt";
-import { TILT_V15_BAND_CURVE } from "../src/lib/arcade/tiltPlates";
+  type TiltState, TILT_REV_LEAN } from "../src/lib/arcade/tilt";
+import { TILT_REV_TIMED, TILT_V16_BAND_CURVE } from "../src/lib/arcade/tiltPlates";
```
```diff
-  ok(entry.rev === TILT_REV_PLATES && entry.field === "tiltRev", "the arcade-standard entry names the dealt tiltRev 15 since 22 Dec 2026 (14 since 18 Dec 2026; tiltRev 13 since D6, 12 from 3 Nov 2026, 11 before it)");
+  ok(entry.rev === TILT_REV_TIMED && entry.field === "tiltRev", "the arcade-standard entry names the dealt tiltRev 16 since 22 Dec 2026 (14 since 18 Dec 2026; tiltRev 13 since D6, 12 from 3 Nov 2026, 11 before it)");
```
```diff
-  ok(live.field === "tiltRev" && live.rev === TILT_REV_PLATES && live.curve === TILT_V15_BAND_CURVE, "LIVE_BANDS: the dealt tiltRev 15 on its own core line (tiltRev 10, 11, then 12, before)");
+  ok(live.field === "tiltRev" && live.rev === TILT_REV_TIMED && live.curve === TILT_V16_BAND_CURVE, "LIVE_BANDS: the dealt tiltRev 16 on its own core line (tiltRev 10, 11, then 12, before)");
```
```diff
-  ok(/tiltRev !== TILT_REV_PLATES\) return null/.test(demos), "the intro demo stays stopped until one is recorded on the dealt stamp (tiltRev 15; 14 since 18 Dec 2026; 13 since D6)"); // Changed with Joe's approval, 23 Nov 2026
+  ok(/tiltRev !== TILT_REV_TIMED\) return null/.test(demos), "the intro demo stays stopped until one is recorded on the dealt stamp (tiltRev 15; 14 since 18 Dec 2026; 13 since D6)"); // Changed with Joe's approval, 23 Nov 2026
```

## scripts/vertigo-roll-check.ts

```diff
- *  2. Rooms deal vertigoRev 4 on its 90 second clock from its proved deal; pinned, revs 3, 2 and 1 as before; and 144 rounds recorded
+ *  2. Rooms dealt vertigoRev 4 (since 2 Jan 2027 under the pin vertigoPreLevels; vertigo-levels-check has what is dealt now) on its 90 second clock from its proved deal; pinned, revs 3, 2 and 1 as before; and 144 rounds recorded
```
```diff
-ok(VERTIGO_REV_DEALT === 4 && VERTIGO_REV_ROLL === 4, "stamp: rooms deal vertigoRev 4");
+setDealPin("vertigoPreLevels", true); // This check keeps vertigoRev 4, dealt under its pin (2 Jan 2027, routine consequence of vertigoRev 5).
+ok(VERTIGO_REV_DEALT === 5 && VERTIGO_REV_ROLL === 4, "stamp: rooms deal vertigoRev 5, the same race; pinned, vertigoRev 4"); // Changed 2 Jan 2027 (routine consequence of vertigoRev 5); before: VERTIGO_REV_DEALT === 4
```

## scripts/vertigo-roll-line.ts

```diff
- * A proved run of a dealt rolling race (vertigoRev 4), for the checks, the demos and the shots: the log stored with the deal
- * (scripts/fixtures/vertigo-roll-proof.json.gz, built by scripts/vertigo-roll-deal.ts), which scores exactly 200 on the server's replay.
+ * A proved run of a dealt rolling race (vertigoRev 4, or 5 with its levels made real), for the checks, the demos and the shots: the log stored with the deal
+ * (vertigo-roll-proof.json.gz, built by scripts/vertigo-roll-deal.ts, and vertigo-levels-proof.json.gz, by scripts/vertigo-levels-deal.ts), which scores exactly 200 on the server's replay.
```
```diff
-let logs: Record<VgLevel, string[]> | null = null;
-export const vertigoRollProofs = (): Record<VgLevel, string[]> => (logs ??= JSON.parse(gunzipSync(readFileSync(fileURLToPath(new URL("./fixtures/vertigo-roll-proof.json.gz", import.meta.url)))).toString("utf8")) as Record<VgLevel, string[]>);
+const logs = new Map<number, Record<VgLevel, string[]>>();
+export function vertigoRollProofs(rev = 4): Record<VgLevel, string[]> {
+  let all = logs.get(rev);
+  if (!all) logs.set(rev, (all = JSON.parse(gunzipSync(readFileSync(fileURLToPath(new URL(`./fixtures/vertigo-${rev >= 5 ? "levels" : "roll"}-proof.json.gz`, import.meta.url)))).toString("utf8")) as Record<VgLevel, string[]>));
+  return all;
+}
```
```diff
-export function vertigoRollProof(seed: number, level?: unknown): { raw: string; events: ArcadeInputEvent[] } {
-  const lv = vgLevelOf(level), raw = vertigoRollProofs()[lv][VERTIGO_V4_DEAL[lv].indexOf(seed)];
+export function vertigoRollProof(seed: number, level?: unknown, rev = 4): { raw: string; events: ArcadeInputEvent[] } {
+  const lv = vgLevelOf(level), raw = vertigoRollProofs(rev)[lv][(rev >= 5 ? VERTIGO_V5_DEAL : VERTIGO_V4_DEAL)[lv].indexOf(seed)];
```

## scripts/vertigo-roll-players.ts

```diff
-export function race(seed: number, level: VgLevel, who: Who, dice = 1, watch?: (s: VrState) => void): Race {
-  const c = vrCourse(seed, level), s = vrInit(seed, level), plan = new Planner(c, who), events: ArcadeInputEvent[] = [];
+export function race(seed: number, level: VgLevel, who: Who, dice = 1, watch?: (s: VrState) => void, rev: VrRev = 4): Race {
+  const c = vrCourse(seed, level, rev), s = vrInit(seed, level, rev), plan = new Planner(c, who), events: ArcadeInputEvent[] = [];
```

## scripts/vertigo-roll-sharp.ts

```diff
-export function sharpCorners(seed: number, level: VgLevel, most = 99): { corners: number; back: number; other: number } {
-  const c = vrCourse(seed, level), next = (i: number) => c.pieces[i]!.nx[0]?.to ?? 0, sum = { corners: 0, back: 0, other: 0 };
+export function sharpCorners(seed: number, level: VgLevel, most = 99, rev: VrRev = 4): { corners: number; back: number; other: number } {
+  const c = vrCourse(seed, level, rev), next = (i: number) => c.pieces[i]!.nx[0]?.to ?? 0, sum = { corners: 0, back: 0, other: 0 };
```
```diff
-                  const s = vrInit(seed, level);
+                  const s = vrInit(seed, level, rev);
```

## scripts/wavefront-expand-check.ts

```diff
-ok((wavefrontPuzzle.generate() as { wavRev?: number }).wavRev === WAV_REV_CHARGE + 5, "practice's definition deals wavRev 19 (the fleet; wavefront19-check)"); // Changed 24 Dec 2026 (Joe's standing rule): wavRev 19 (22 Dec 2026); before: + 2, wavRev 16
+ok((wavefrontPuzzle.generate() as { wavRev?: number }).wavRev === WAV_REV_CHARGE + 6, "practice's definition deals wavRev 20 (the signed sizes; wavefront20-check)"); // Changed 24 Dec 2026 (Joe's standing rule): wavRev 19 (22 Dec 2026); before: + 2, wavRev 16
```

## scripts/wavefront-fleet-player.ts

```diff
-export function playFleet(seed: number, level: Level, style: FleetStyle): FleetRun {
-  const game = wavefrontGameFor(WAV_REV_FLEET, level);
+/** Weaker hands than the proof's (scripts/arcade-difficulty/players/wavefront.ts): how late they see and decide, how fast they slide, how far off they stop. */
+export interface FleetHands {
+  look: number;
+  think: () => number;
+  slide: number;
+  off: () => number;
+  heavy: boolean;
+  /** 2 Jan 2027: a person watches a few bolts at a time, judges each one's line roughly, and sees a dive only by the way it moves. */
+  watch?: number;
+  read?: () => number;
+}
+
+export function playFleet(seed: number, level: Level, style: FleetStyle, hands?: FleetHands, rev: number = WAV_REV_FLEET): FleetRun {
+  const look = hands?.look ?? LOOK, slide = hands?.slide ?? SLIDE;
+  let think = hands?.think() ?? THINK;
+  const game = wavefrontGameFor(rev, level);
```
```diff
-  const shipHalf = 28 + style.berth;
+  const body = fleetBody(rev);
+  /** Half the ship, and a diver's reach past it. */
+  const half = body.shipW / 2, tall = body.shipH / 2, wing = body.diver[0], long = body.diver[1];
+  const shipHalf = half + 2 + style.berth;
```
```diff
-      if (now - at >= LOOK) known.push({ x: r.x / FP, y: r.y / FP, v: (r.v ?? 0) / FP, vy: vy / FP });
+      if (now - at >= look) known.push({ x: r.x / FP + misread(key), y: r.y / FP, v: (r.v ?? 0) / FP, vy: vy / FP });
```
```diff
-    const dives = s.divers!.filter((d) => d.t >= LOOK && d.t < T.diveTicks).map((d) => ({ d, x1: d.tx / FP }));
+    if (hands?.watch !== undefined) known.sort((a, b) => b.y - a.y).splice(hands.watch);
+    const dives = s.divers!.filter((d) => d.t >= look && d.t < T.diveTicks).map((d) => ({ d, x1: d.tx / FP }));
+    /** Where a diver seems to be heading, from its last few ticks (the hands see no more than that). */
+    const drift = new Map(dives.map(({ d }) => [d.cell, d.t > 6 && before.has(d.cell) ? (d.x / FP - before.get(d.cell)!.x) / (now % 6 || 6) : 0]));
+    if (now % 6 === 0) before = new Map(s.divers!.map((d) => [d.cell, { x: d.x / FP, y: d.y / FP }]));
```
```diff
-        if (y + 12 < FLEET_SHIP_Y - 26 || y > FLEET_SHIP_Y + 26) continue;
+        if (y + 12 < FLEET_SHIP_Y - tall - 6 || y > FLEET_SHIP_Y + tall + 6) continue;
```
```diff
-        if (off < shipHalf) bad += off < 30 ? 40 : 6;
+        if (off < shipHalf) bad += off < half + 4 ? 40 : 6;
```
```diff
-        if (Math.abs(y - FLEET_SHIP_Y) > 46) continue;
-        const dx = (d.x0 + ((d.tx - d.x0) * t) / T.diveTicks) / FP + d.sway * Math.sin((Math.PI * t) / T.diveTicks);
+        if (Math.abs(y - FLEET_SHIP_Y) > tall + long + 4) continue;
+        const dx = hands?.watch !== undefined ? d.x / FP + drift.get(d.cell)! * k + misread(`d${d.cell}:${now - d.t}`) : (d.x0 + ((d.tx - d.x0) * t) / T.diveTicks) / FP + d.sway * Math.sin((Math.PI * t) / T.diveTicks);
```
```diff
-        if (off < 48 + style.berth) bad += off < 50 ? 40 : 6;
+        if (off < half + wing + style.berth) bad += off < half + wing + 2 ? 40 : 6;
```
```diff
-        x += Math.max(-2 * SLIDE, Math.min(2 * SLIDE, to - x));
+        x += Math.max(-2 * slide, Math.min(2 * slide, to - x));
```
```diff
-      const far = 378 - (f.stage === 3 ? 96 : 334);
+      const near = f.stage === 3 ? 12 : body.motherEdge;
+      const far = 390 - near - (f.stage === 3 ? 96 : body.motherW);
```
```diff
-        if (x <= 12 || x >= far) dir = -dir;
+        if (x <= near || x >= far) dir = -dir;
```
```diff
-    if (now - thought >= THINK) {
+    if (now - thought >= think) {
```
```diff
-      const flight = (y: number) => Math.max(0, (FLEET_SHIP_Y - 26 - y) / (T.boltSpeedFp / FP));
+      const flight = (y: number) => Math.max(0, (FLEET_SHIP_Y - tall - 6 - y) / (T.boltSpeedFp / FP));
```
```diff
-        wants.push({ x: (s.boss ? bossAt(Math.round(flight(y))) + 53 : s.fx + s.dir * 8 * steps) + f.slots[i]![0] + 14, w: lead ? style.leader : shut ? 1 : 20 + (style.low * f.slots[i]![1]) / 54 });
+        wants.push({ x: (s.boss ? bossAt(Math.round(flight(y))) + body.escortX : s.fx + s.dir * 8 * steps) + f.slots[i]![0] + 14, w: lead ? style.leader : shut ? 1 : 20 + (style.low * f.slots[i]![1]) / body.pitch });
```
```diff
-      const w = f.warn && now - f.warn.from >= LOOK ? f.warn : null;
-      for (let x = 27; x <= 363; x += 7) {
+      const w = f.warn && now - f.warn.from >= look ? f.warn : null;
+      for (let x = half + 1; x <= 389 - half; x += 7) {
```
```diff
-      target = best;
+      target = hands ? Math.max(half + 1, Math.min(389 - half, Math.round(best + hands.off()))) : best;
```
```diff
-    const x = Math.round(s.shipX + Math.max(-SLIDE, Math.min(SLIDE, target - s.shipX)));
+    const x = Math.round(s.shipX + Math.max(-slide, Math.min(slide, target - s.shipX)));
```
```diff
-    if (!hold && now - lifted >= THINK) {
+    if (!hold && now - lifted >= THINK && hands?.heavy !== false) {
```
```diff
-      const near = known.some((r) => Math.abs(r.x - x) < 38 && r.y > 640 && r.y < 712);
-      const meets = s.enter === 0 && (s.boss ? true : s.shapes.some((q, i) => q && Math.abs(s.fx + f.slots[i]![0] + 14 - x) < 22));
+      const near = known.some((r) => Math.abs(r.x - x) < half + 12 && r.y > 640 && r.y < 712);
+      const meets = s.enter === 0 && (s.boss ? true : s.shapes.some((q, i) => q && Math.abs(s.fx + f.slots[i]![0] + 14 - x) < fleetHalf(s, i, false)[0]));
```
```diff
-export function serverFleet(seed: number, level: Level, raw: string) {
-  return replayWavefrontRun(seed, raw, WAV_REV_FLEET, level);
+export function serverFleet(seed: number, level: Level, raw: string, rev: number = WAV_REV_FLEET) {
+  return replayWavefrontRun(seed, raw, rev, level);
```

## scripts/wavefront-ladder-check.ts

```diff
-    ok(JSON.stringify(GAME_LEVELS.wavefront?.levels[level]?.settings) === JSON.stringify(FLEET_LEVELS[level]), `${level}: the registry mirrors the dealt stamp's table (wavRev 19 since 22 Dec 2026)`);
+    ok(JSON.stringify(GAME_LEVELS.wavefront?.levels[level]?.settings) === JSON.stringify(FLEET20_LEVELS[level]), `${level}: the registry mirrors the dealt stamp's table (wavRev 20 since 2 Jan 2027)`);
```
```diff
-      const want = Math.trunc(240 / FLEET_LEVELS[level].shotEvery); // wavRev 19 (22 Dec 2026): the plain shots of four seconds
+      const want = Math.trunc(960 / (FLEET20_LEVELS[level].shotEvery + FLEET20_LEVELS[level].late!.shotEvery!)); // wavRev 20 (2 Jan 2027): the plain shots of eight seconds, half way through a run that builds
```

## scripts/wavefront-phone-check.ts

```diff
-ok((wavefrontPuzzle.generate() as { wavRev?: number }).wavRev === WAV_REV_FLEET, "practice's definition deals wavRev 19 (the fleet)"); // Changed 24 Dec 2026 (Joe's standing rule): wavRev 19 (22 Dec 2026; wavefront19-check); before: WAV_REV_STD + 4, wavRev 16
-ok(LIVE_BANDS.wavefront.rev === WAV_REV_FLEET && LIVE_BANDS.wavefront.curve === WAV_V19_BAND_CURVE && LIVE_BANDS.wavefront.strictRev === WAV_REV_STRICT, "LIVE_BANDS: wavRev 19 on WAV_V19_BAND_CURVE, wavRev 8 its strictRev"); // Changed 24 Dec 2026 (Joe's standing rule): wavRev 19; before: wavRev 17 on WAV_V12_BAND_CURVE
+ok((wavefrontPuzzle.generate() as { wavRev?: number }).wavRev === WAV_REV_BUILD, "practice's definition deals wavRev 20 (the signed sizes; was 19, the fleet)"); // Changed 24 Dec 2026 (Joe's standing rule): wavRev 19 (22 Dec 2026; wavefront19-check); before: WAV_REV_STD + 4, wavRev 16
+ok(LIVE_BANDS.wavefront.rev === WAV_REV_BUILD && LIVE_BANDS.wavefront.curve === WAV_V20_BAND_CURVE && LIVE_BANDS.wavefront.strictRev === WAV_REV_STRICT, "LIVE_BANDS: wavRev 20 on WAV_V20_BAND_CURVE, wavRev 8 its strictRev"); // Changed 24 Dec 2026 (Joe's standing rule): wavRev 19; before: wavRev 17 on WAV_V12_BAND_CURVE
```

## scripts/wavefront-wide-check.ts

```diff
-  ok(LIVE_BANDS.wavefront.rev === WAV_REV_FLEET, `LIVE_BANDS names wavRev 19 (${LIVE_BANDS.wavefront.rev})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-  ok(/wavRev=19\b/.test(PRACTICE_STAMPS["wavefront"] ?? ""), `the practice stamps name wavRev 19 (${PRACTICE_STAMPS["wavefront"]})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-  ok(demoRevAccepted("wavefront", WAV_REV_FLEET) && !demoRevAccepted("wavefront", WAV_REV_OVERCHARGE) && !demoRevAccepted("wavefront", WAV_REV_WIDE) && !demoRevAccepted("wavefront", WAV_REV_BIG), "only an intro demo recorded on wavRev 19 plays (wavRev 17, 16 and 15 demos show another game)");
+  ok(LIVE_BANDS.wavefront.rev === WAV_REV_BUILD, `LIVE_BANDS names wavRev 20 (${LIVE_BANDS.wavefront.rev})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(/wavRev=20\b/.test(PRACTICE_STAMPS["wavefront"] ?? ""), `the practice stamps name wavRev 20 (${PRACTICE_STAMPS["wavefront"]})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(demoRevAccepted("wavefront", WAV_REV_BUILD) && !demoRevAccepted("wavefront", WAV_REV_BUILD - 1) && !demoRevAccepted("wavefront", WAV_REV_OVERCHARGE) && !demoRevAccepted("wavefront", WAV_REV_WIDE) && !demoRevAccepted("wavefront", WAV_REV_BIG), "only an intro demo recorded on wavRev 20 plays (wavRev 17, 16 and 15 demos show another game)");
```

## scripts/wavefront19-check.ts

```diff
- *  1. The deal: rooms deal wavRev 19 on its proved list; the pins deal the older stamps.
+ *  1. The deal: rooms dealt wavRev 19 on its proved list; the pins deal the older stamps.
```
