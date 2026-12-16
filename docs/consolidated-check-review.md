> Historical review. Use the [consolidated approval register](consolidated-approval-register.md) for current decisions.

# Joulz consolidated check review

All changes here are proposals for Joe. No test, expected value, oracle or fixture in this document has been changed in the checkout. Each decision is separate. The excerpts use the integration checkpoint `9b6cfe21f4a22e7f76092ed8de63882e1e848219` unless a source PR is specified. Recheck shared lines against the final category handovers before applying any approval.

| Decision | What it preserves |
| --- | --- |
| [Puzzle frame live sample](#puzzle-frame-live-sample) | Keep 13 live examples after retirement |
| [Summit 1](#summit-1) | Revision 5 and 6 historical deals, the entire revision 6 bank, and a live 7 stamp alongside the separate revision 7 stock proof |
| [Summit 2](#summit-2) | Offline upgrade to 7 from both 5 and 6, including queued deals, reload and best scores |
| [Score Attack](#score-attack) | Exact count, maximum and distinct games for all 11 picks |
| [Retirements](#retirements) | Both groups of nine, earlier retirements, exact counts and database progress |
| [Offline](#offline) | An active Attention pack with a sealed solution, pending score and clock |
| [Shared replay](#shared-replay) | Append only, with the legacy streams in place |
| [Retro bank ownership](#retro-bank-ownership) | Two independent generator paths and unchanged witnesses |
| [Retro five](#retro-five) | All 31 source proposals, grouped 29 + 1 + 1 |

The Summit entries here replace the alternatives for those two files in `docs/summit-rev7.md`. The other proposals in that document remain pending. The Score Attack and retirement excerpts both refer to the original retirement check. Review them separately and reconcile overlapping context when approved. No monthly standings, rewards or achievement formulas change.

## Puzzle frame live sample

Conditional on the final practice menu excluding Operator. The foundation browser check opens its games from live practice. Use Exact for that Number slot once Operator retires. Keep historical Operator grading and the original frame geometry and finish requirements. No change to the frame check is needed for the CSS correction itself.

```diff
--- a/scripts/puzzle-frame-check.ts
+++ b/scripts/puzzle-frame-check.ts
@@ -66 +66 @@
-const GAMES = ["sudoku", "tents", "kakuro", "numpyramid", "equation", "wordsearch", "strikeout", "wordslide", "maze", "flow", "nonogram", "unblock", "numhunt"];
+const GAMES = ["sudoku", "tents", "kakuro", "numpyramid", "target", "wordsearch", "strikeout", "wordslide", "maze", "flow", "nonogram", "unblock", "numhunt"];
```

## Summit 1

Keep the current historical test pinned to revision 6. Its nested pre-table pin still selects 5. Check revision 7 independently on every level, restoring the original pin even on exceptions. The stock proof already tests all live deals.

```diff
--- a/scripts/cards-board-stamps-check.ts
+++ b/scripts/cards-board-stamps-check.ts
@@ -91,8 +91,16 @@

 const pins = { freecell: "freecellPreTable", tripeaks: "tripeaksPreTable", mahjong: "mahjongPreTurtle" } as const;
 for (const key of keys) for (const level of [undefined, ...LEVELS]) {
-  const deal = () => withSeededRandom(13, () => generatePuzzle(key, { bankSeed: 0, level: level ?? "normal" }));
+  const live = () => withSeededRandom(13, () => generatePuzzle(key, { bankSeed: 0, level: level ?? "normal" }));
+  const deal = () => {
+    if (key !== "tripeaks") return live();
+    const prior = setDealPin("tripeaksPreStock", true);
+    try { return live(); } finally { setDealPin("tripeaksPreStock", prior); }
+  };
   const puzzle = deal();
+  if (key === "tripeaks") {
+    assert.equal(Reflect.get(live(), "tripeaksRev"), 7);
+  }
   const stamp = key + "Rev";
   assert.equal(Reflect.get(puzzle, stamp), latest[key]);
   const previous = setDealPin(pins[key], true);
```

## Summit 2

Use a separate browser context for each source stamp so previous bests and queued records cannot affect the second case. The current signature is 7. The pre-table pin gives 5 and the pre-stock pin gives 6.

```diff
--- a/scripts/cards-offline-stamps-check.ts
+++ b/scripts/cards-offline-stamps-check.ts
@@ -9,7 +9,8 @@

 const cases = [
   ["freecell", "freecellPreTable", "freecellRev", 7],
-  ["tripeaks", "tripeaksPreTable", "tripeaksRev", 6],
+  ["tripeaks", "tripeaksPreTable", "tripeaksRev", 7],
+  ["tripeaks", "tripeaksPreStock", "tripeaksRev", 7],
   ["mahjong", "mahjongPreTurtle", "mahjongRev", 5],
 ] as const;
 const build = await Bun.build({
@@ -21,11 +22,11 @@
 assert(build.success, String(build.logs));
 const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM, args: ["--no-sandbox"] });
 try {
-  const page = await browser.newPage();
-  await page.route("**/*", (route) => route.fulfill({ contentType: "text/html", body: "<!doctype html>" }));
-  await page.goto("https://practice.invalid/");
-  const script = await build.outputs[0]!.text();
   for (const [type, pin, field, revision] of cases) {
+    const page = await browser.newPage();
+    await page.route("**/*", (route) => route.fulfill({ contentType: "text/html", body: "<!doctype html>" }));
+    await page.goto("https://practice.invalid/");
+    const script = await build.outputs[0]!.text();
     const deal = () => withSeededRandom(157, () => generatePuzzle(type, { bankSeed: 3 }));
     const current = deal();
     const before = setDealPin(pin, true);
@@ -36,7 +37,7 @@
       setDealPin(pin, before);
     }
     assert.equal(Reflect.get(current, field), revision);
-    assert.equal(Reflect.get(old, field), revision - 1);
+    assert.equal(Reflect.get(old, field), pin === "tripeaksPreTable" ? 5 : revision - 1);
     for (const reload of [false, true]) {
       if (reload) await page.reload();
       await page.addScriptTag({ type: "module", content: script });
```

## Score Attack

Attention, Cards & Board and Strategy each supply four games. The other eight picks supply five, including Sports through Pull!. The independent rotation probe verifies actual distinct deals and stored rooms.

```diff
--- a/scripts/retirement-check.ts
+++ b/scripts/retirement-check.ts
@@ -7,5 +7,5 @@
  *     live ones; the counts (live games, categories, groups) come from it.
  *  2. Where games are offered: room picks, the Dailies' categories, Score Attack's and the Category Cup's picks (every
- *     one holds at least 5 live games), offline packs, Warm up, Practice challenges, recorded rated runs, the Daily
+ *     one can supply the scheduled number of distinct games), offline packs, Warm up, Practice challenges, recorded rated runs, the Daily
  *     archive's days, friend challenges, the shop's pool and Customise's skins: no retired game anywhere.
  *  3. Counting: the star total is every live game × 3 (249), a retired game's star never counts, and every gem
@@ -29,4 +29,5 @@
 import { ACTIVE_ARCADE_GAMES, RETIRED_ARCADE_GAMES } from "../src/lib/arcade/arcadeFxGames.renderer";
 import { ROOM_PICKS, pickTypes } from "../src/lib/duel/roomSettings";
+import { scoreAttackRounds } from "../src/lib/tournaments/rules";
 import { CUP_ROTATION } from "../src/lib/tournaments/eventRules";
 import { SCORE_ATTACK_ROUNDS } from "../src/config/tournamentConfig";
@@ -75,5 +76,7 @@
 for (const pick of new Set([...ROOM_PICKS, ...CUP_ROTATION])) {
   const n = pickTypes(pick).length;
-  check(n >= SCORE_ATTACK_ROUNDS && n >= 5, `Score Attack and the Category Cup: ${pick} holds at least 5 live games (${n})`);
+  const short = ["attention", "cards", "strategy"].includes(pick);
+  check(short ? n === 4 : n >= 5, `Distinct games in ${pick}: ${n}`);
+  check(SCORE_ATTACK_ROUNDS === 5 && scoreAttackRounds(pick) === (short ? 4 : 5), `Score Attack rounds for ${pick}`);
 }
 check(live(packTypes()) && retired.every((t) => !(packTypes() as string[]).includes(t)), "offline packs: no retired game");
--- a/scripts/tournaments-screens-check.tsx
+++ b/scripts/tournaments-screens-check.tsx
@@ -53,5 +53,5 @@
     cancelledNext: null,
     cancelReason: null,
-    rounds: ev.kind === "score_attack" ? 5 : null,
+    rounds: ev.kind === "score_attack" && ev.pick !== "mixed" ? rules.scoreAttackRounds(ev.pick) : null,
     ...patch,
   };
--- a/scripts/tournaments-check.ts
+++ b/scripts/tournaments-check.ts
@@ -88,4 +88,10 @@
   const { shiftDayKey } = await import("../src/lib/duel/daily");
   const picks = Array.from({ length: ROOM_PICKS.length }, (_, i) => rules.featuredPick(shiftDayKey("2026-12-01", i)));
+  for (const pick of picks) {
+    const short = ["attention", "cards", "strategy"].includes(pick);
+    const rounds = rules.scoreAttackRounds(pick);
+    check(rounds === (short ? 4 : 5), `${pick}: Score Attack length`);
+    check(rules.scoreAttackMaximum(rounds) === (short ? "800" : "1,000"), `${pick}: Score Attack maximum`);
+  }
   check(new Set(picks).size === ROOM_PICKS.length, "the featured category rotates through every room pick, one a day");
   check(rules.parseEventId("category_cup:2026-12-01:1900")?.kind === "category_cup" && rules.scheduledEvent("category_cup:2026-12-01:1900") === null, "W4c's kinds are off (no events)");
```

## Retirements

The single central migration supersedes all three unpublished branch migrations. This proposal assumes no extra games enter or leave. The old stored-round fixture remains intact. This does not resolve mismatched live card challenge goals.

```diff
--- a/scripts/retirement-check.ts
+++ b/scripts/retirement-check.ts
@@ -1,13 +1,13 @@
 /**
- * retirement-check (13 Nov 2026, Joe's rule): retired games are out of the app. Every one of the 21 in RETIRED_TYPES
+ * retirement-check (13 Nov 2026, Joe's rule): retired games are out of the app. Every one of the 30 in RETIRED_TYPES
  * (src/lib/duel/catalogue.ts, the one switch) is hidden from every place a player can choose, play or earn from it, and
  * counts towards nothing from now on; nothing is deleted, and taking a game out of the set restores it.
  *
- *  1. The switch: 21 retired games (the nine of 13 Nov 2026 among them); isPlayable says no to each and yes to the 83
+ *  1. The switch: 30 retired games (including both groups of nine); isPlayable says no to each and yes to the 74
  *     live ones; the counts (live games, categories, groups) come from it.
  *  2. Where games are offered: room picks, the Dailies' categories, Score Attack's and the Category Cup's picks (every
  *     one holds at least 5 live games), offline packs, Warm up, Practice challenges, recorded rated runs, the Daily
  *     archive's days, friend challenges, the shop's pool and Customise's skins: no retired game anywhere.
- *  3. Counting: the star total is every live game × 3 (249), a retired game's star never counts, and every gem
+ *  3. Counting: the star total is every live game × 3 (222), a retired game's star never counts, and every gem
  *     threshold is at most the live star total and rising (Diamond is every live star), so a retirement can't make a gem
  *     unreachable.
@@ -16,5 +16,5 @@
  *     retirement (scripts/fixtures/retired-history.json.gz, `bun scripts/retired-history-record.ts <main checkout>`),
  *     replay and grade to the same score, verdict and stored extra today, two or more rounds of each game.
- *  5. The database (local PostgreSQL 16, every migration): the mirror holds the 21 and 249; the star total and the badge
+ *  5. The database (local PostgreSQL 16, every migration): the mirror holds the 30 and 222; the star total and the badge
  *     facts leave a retired game's stars and completions out but keep them stored; Diamond unlocks at every live star; a
  *     gem already unlocked stays; the server's sync restores a game; no client role can reach the mirror.
@@ -56,14 +56,15 @@
 const NINE = ["stroop", "tiles", "rings", "lightsout", "stopwatch", "slice", "alleyroll", "bintoss", "bullseye"];
 const EARLIER = ["rooftop", "swerve", "dual", "steady", "hotfloor", "dig", "junction", "wordfall", "snip", "pokersquares", "muggins", "golfsol"];
+const REDESIGN = ["symscan", "countup", "equation", "measure", "codeword", "homerun", "freekick", "balltrack", "pyramid"];
 const retired = [...RETIRED_TYPES] as string[];

 /* 1. The switch */
-check(retired.length === 21 && [...NINE, ...EARLIER].every((t) => RETIRED_TYPES.has(t as never)), `21 retired games, the nine of 13 Nov 2026 among them (${retired.length})`);
+check(retired.length === 30 && [...NINE, ...EARLIER, ...REDESIGN].every((t) => RETIRED_TYPES.has(t as never)), `30 retired games, including both groups of nine (${retired.length})`);
 check(retired.every((t) => !isPlayable(t)) && ACTIVE_PUZZLE_TYPES.every((t) => isPlayable(t)), "isPlayable: no for every retired game, yes for every live one");
-check(ACTIVE_PUZZLE_TYPES.length === 83 && PUZZLE_TYPES.length === ACTIVE_PUZZLE_TYPES.length + retired.length, `83 live games (${ACTIVE_PUZZLE_TYPES.length})`);
+check(ACTIVE_PUZZLE_TYPES.length === 74 && PUZZLE_TYPES.length === ACTIVE_PUZZLE_TYPES.length + retired.length, `74 live games (${ACTIVE_PUZZLE_TYPES.length})`);
 check(!isPlayable("not-a-game") && !isPlayable(undefined), "an unknown id is never playable");
 const arcadeRetired = retired.filter((t) => (ACTIVE_ARCADE_GAMES as readonly string[]).includes(t));
 check(arcadeRetired.length === 0, `no retired game among the active arcade games (${arcadeRetired.join(", ")})`);
-check(["slice", "alleyroll", "bintoss", "bullseye"].every((t) => (RETIRED_ARCADE_GAMES as readonly string[]).includes(t as never)), "the four retired arcade games are in RETIRED_ARCADE_GAMES");
+check(["slice", "alleyroll", "bintoss", "bullseye", "balltrack", "homerun", "freekick", "pyramid"].every((t) => (RETIRED_ARCADE_GAMES as readonly string[]).includes(t as never)), "both groups of four retired arcade games are in RETIRED_ARCADE_GAMES");
 check([...ACTIVE_ARCADE_GAMES].sort().join() === [...typesInCategory("arcade")].sort().join(), "the active arcade worlds are exactly the live Arcade games");

@@ -110,5 +111,5 @@

 /* 3. Counting */
-check(STAR_TOTAL_MAX === ACTIVE_PUZZLE_TYPES.length * STARS_PER_GAME && STAR_TOTAL_MAX === 249, `the star total is every live game × 3 (${STAR_TOTAL_MAX})`);
+check(STAR_TOTAL_MAX === ACTIVE_PUZZLE_TYPES.length * STARS_PER_GAME && STAR_TOTAL_MAX === 222, `the star total is every live game × 3 (${STAR_TOTAL_MAX})`);
 check(!starCounts("slice", "classic") && starCounts("sudoku", "classic") && !starCounts("sudoku", "expert"), "a retired game's star never counts");
 check(GEM_THRESHOLDS.every((g) => g.stars <= STAR_TOTAL_MAX), `every gem threshold is at most the live star total (${STAR_TOTAL_MAX})`);
@@ -117,6 +118,6 @@
 const mirror = retirementMirror();
 check(mirror.starTotal === STAR_TOTAL_MAX && mirror.retired.join() === [...retired].sort().join(), "the server's mirror is RETIRED_TYPES and the star total");
-const migration = readFileSync("supabase/migrations/20261117300000_retired_games.sql", "utf8");
-const seed = /VALUES \(true, ARRAY\[([^\]]*)\]::text\[\], (\d+)\)/.exec(migration);
+const migration = readFileSync("supabase/migrations/20261216090000_consolidated_retirements.sql", "utf8");
+const seed = /target_ids constant text\[\] := ARRAY\[([^\]]*)\];[\s\S]+VALUES \(true, target_ids, (\d+)\)/.exec(migration);
 const seeded = seed ? [...seed[1]!.matchAll(/'([a-z]+)'/g)].map((m) => m[1]!).sort() : [];
 check(seed !== null && seeded.join() === [...retired].sort().join() && Number(seed[2]) === STAR_TOTAL_MAX, "the migration seeds the mirror with today's list and total");
@@ -179,9 +180,9 @@
       return r.out.trim();
     };
-    check(q("SELECT array_length(retired, 1) || ':' || star_total FROM public.game_retirement;") === "21:249", "the mirror holds 21 games and 249 stars");
+    check(q("SELECT array_length(retired, 1) || ':' || star_total FROM public.game_retirement;") === "30:222", "the mirror holds 30 games and 222 stars");
     const U = "00000000-0000-4000-8000-0000000000a1";
     q(`INSERT INTO auth.users (id, is_anonymous, email) VALUES ('${U}', false, 'r@example.com');
        INSERT INTO public.profiles (user_id, username, username_key, colour, date_of_birth) VALUES ('${U}', 'Retiree', 'retiree', 3, DATE '1990-01-01');`);
-    // 248 live stars and one on a retired game (Gradient), and a completed challenge on each.
+    // 221 live stars and one on a retired game (Gradient), and a completed challenge on each.
     const liveGames = ACTIVE_PUZZLE_TYPES.slice();
     const rows: string[] = [];
@@ -190,16 +191,16 @@
     rows.push(`('${U}', 'tiles', 'classic', 190, now(), 190)`);
     q(`INSERT INTO public.practice_progress (user_id, game_id, level, best_score, star_at, star_score) VALUES ${rows.join(", ")};`);
-    check(q(`SELECT public.practice_star_total('${U}');`) === "248", "the star total leaves the retired game's star out (248 of 249)");
+    check(q(`SELECT public.practice_star_total('${U}');`) === "221", "the star total leaves the retired game's star out (221 of 222)");
     check(q(`SELECT count(*) FROM public.practice_progress WHERE user_id = '${U}' AND game_id = 'tiles';`) === "1", "the retired game's star stays stored");
-    check(!/diamond/.test(q(`SELECT public.practice_sync_gems('${U}');`)) && /obsidian/.test(q(`SELECT array_to_string(array_agg(gem), ',') FROM public.gem_unlocks WHERE user_id = '${U}';`)), "248 live stars unlock Obsidian, not Diamond");
+    check(!/diamond/.test(q(`SELECT public.practice_sync_gems('${U}');`)) && /obsidian/.test(q(`SELECT array_to_string(array_agg(gem), ',') FROM public.gem_unlocks WHERE user_id = '${U}';`)), "221 live stars unlock Obsidian, not Diamond");
     const lastGame = liveGames.at(-1)!;
     q(`INSERT INTO public.practice_progress (user_id, game_id, level, best_score, star_at, star_score) VALUES ('${U}', '${lastGame}', 'hard', 190, now(), 190);`);
-    check(q(`SELECT public.practice_star_total('${U}');`) === "249" && /diamond/.test(q(`SELECT public.practice_sync_gems('${U}');`)), "every live star unlocks Diamond");
+    check(q(`SELECT public.practice_star_total('${U}');`) === "222" && /diamond/.test(q(`SELECT public.practice_sync_gems('${U}');`)), "every live star unlocks Diamond");
     const facts = q(`SELECT public.badge_facts('${U}', '{}'::jsonb)::text;`);
-    check(/"stars": 249/.test(facts) && !/"tiles"/.test(facts), `the badge facts count live stars only and leave Gradient out of the starred games`);
+    check(/"stars": 222/.test(facts) && !/"tiles"/.test(facts), `the badge facts count live stars only and leave Gradient out of the starred games`);
     // Bring-back through the server's sync: Gradient counts again; a gem once unlocked stays.
-    check(q(`SET ROLE service_role; SELECT public.game_retirement_sync(ARRAY['rooftop'], 252);`) === "t", "the server's sync changes the mirror");
-    check(q(`SELECT public.practice_star_total('${U}');`) === "250", "bring-back: the restored game's star counts again");
-    check(q(`SET ROLE service_role; SELECT public.game_retirement_sync(ARRAY['rooftop'], 252);`) === "f", "the sync writes only when the list changed");
+    check(q(`SET ROLE service_role; SELECT public.game_retirement_sync(ARRAY['rooftop'], 225);`) === "t", "the server's sync changes the mirror");
+    check(q(`SELECT public.practice_star_total('${U}');`) === "223", "bring-back: the restored game's star counts again");
+    check(q(`SET ROLE service_role; SELECT public.game_retirement_sync(ARRAY['rooftop'], 225);`) === "f", "the sync writes only when the list changed");
     check(/diamond/.test(q(`SELECT array_to_string(array_agg(gem), ',') FROM public.gem_unlocks WHERE user_id = '${U}';`)), "a gem already unlocked stays unlocked");
     for (const role of ["anon", "authenticated"]) {
--- a/scripts/category-pool-check.ts
+++ b/scripts/category-pool-check.ts
@@ -39,6 +39,7 @@
   const active = typesInCategory(category);
   counts.push(`${category} ${active.length}`);
-  if (active.length < MIN_ACTIVE)
-    fail(`${category}: ${active.length} active games, the lobby needs at least ${MIN_ACTIVE}`);
+  const minimum = category === "attention" ? 4 : MIN_ACTIVE;
+  if (active.length < minimum)
+    fail(`${category}: ${active.length} active games, the lobby needs at least ${minimum}`);
   for (const type of active)
     if (isRetired(type)) fail(`${category}: retired ${type} still counted as active`);
@@ -75,9 +76,14 @@
 expect("bomb", "attention", false);
 // Changed with Joe's approval, 13 Nov 2026: nine games retired (Number, Attention and Pattern lose one, one and two) and Minefield moved to Logic.
-const POOL: Record<string, number> = { word: 9, number: 8, speed: 6, attention: 6, pattern: 8, logic: 14, arcade: ACTIVE_ARCADE_GAMES.length };
+const POOL: Record<string, number> = { word: 8, number: 6, speed: 6, attention: 4, pattern: 8, logic: 14, arcade: ACTIVE_ARCADE_GAMES.length };
 // Changed with Joe's approval, 13 Nov 2026: Minefield is a Logic game and Ringer is retired, so both leave the "arcade, active" list.
-for (const type of ["mahjong", "homerun", "freekick", "racing", "freecell", "tripeaks", "fivehands", "pyramid", "minigolf", "pool", "curling", "blockfall"] as const) expect(type, "arcade", false);
+for (const type of ["mahjong", "racing", "freecell", "tripeaks", "fivehands", "minigolf", "pool", "curling", "blockfall"] as const) expect(type, "arcade", false);
 expect("minesweeper", "logic", false);
 expect("alleyroll", "arcade", true);
+for (const type of ["homerun", "freekick", "balltrack", "pyramid"] as const) expect(type, "arcade", true);
+for (const type of ["rally", "orbit", "bastion"] as const) expect(type, "arcade", false);
+for (const type of ["symscan", "countup"] as const) expect(type, "attention", true);
+for (const type of ["equation", "measure"] as const) expect(type, "number", true);
+expect("codeword", "word", true);
 for (const [category, want] of Object.entries(POOL)) {
   const got = typesInCategory(category as never).length;
@@ -93,6 +99,6 @@
 // retired (3 Nov 2026) 92, 37 arcade.
 // Changed with Joe's approval, 13 Nov 2026: Slice, Ringer, Swish and Flightpath retired and Minefield moved to Logic (37 → 32 arcade); nine retired (92 → 83).
-if (ACTIVE_ARCADE_GAMES.length !== 32) fail(`${ACTIVE_ARCADE_GAMES.length} active arcade games, want 32 (Full House and Muggins practice only since 1 Nov 2026, Golf Solitaire since 3 Nov 2026; Slice, Ringer, Swish and Flightpath retired and Minefield to Logic on 13 Nov 2026)`);
-if (ACTIVE_PUZZLE_TYPES.length !== 83) fail(`${ACTIVE_PUZZLE_TYPES.length} active games, want 83`);
+if (ACTIVE_ARCADE_GAMES.length !== 28) fail(`${ACTIVE_ARCADE_GAMES.length} active arcade games, want 28`);
+if (ACTIVE_PUZZLE_TYPES.length !== 74) fail(`${ACTIVE_PUZZLE_TYPES.length} active games, want 74`);

 // The deleted games and Memory are gone: no registry entry, no category, no draw.
@@ -165,4 +171,4 @@
 }
 console.log(
-  `PASS: every lobby category has at least ${MIN_ACTIVE} active games (${counts.join(", ")}; ${ACTIVE_PUZZLE_TYPES.length} active, ${RETIRED_PUZZLE_TYPES.length} retired); Chroma Lines, Pipeline and Heave in Pattern; the 19 deleted games and Memory gone; grading, scoring and generators never read a category, and rooms store only types and the host's selection`,
+  `PASS: Attention has four live games and every other lobby category has at least ${MIN_ACTIVE} (${counts.join(", ")}; ${ACTIVE_PUZZLE_TYPES.length} active, ${RETIRED_PUZZLE_TYPES.length} retired); Chroma Lines, Pipeline and Heave in Pattern; the 19 deleted games and Memory gone; grading, scoring and generators never read a category, and rooms store only types and the host's selection`,
 );
--- a/scripts/practice-progress-check.ts
+++ b/scripts/practice-progress-check.ts
@@ -160,5 +160,5 @@
     check(rules.DEALT_LEVEL === "classic" && rules.levelOf(null) === "classic" && rules.levelOf(undefined) === "classic" && rules.levelOf("nonsense") === "classic" && rules.levelOf("hard") === "hard", "a run with no level is Classic");
     // Changed with Joe's approval, 13 Nov 2026: nine games retired, 83 live games × 3 levels = 249.
-    check(rules.STAR_TOTAL_MAX === 249 && ACTIVE_PUZZLE_TYPES.length * rules.STARS_PER_GAME === rules.STAR_TOTAL_MAX, `249 stars: ${ACTIVE_PUZZLE_TYPES.length} games × 3 levels`);
+    check(rules.STAR_TOTAL_MAX === 222 && ACTIVE_PUZZLE_TYPES.length * rules.STARS_PER_GAME === rules.STAR_TOTAL_MAX, `222 stars: ${ACTIVE_PUZZLE_TYPES.length} games × 3 levels`);
     check(rules.GEM_THRESHOLDS.map((g) => `${g.gem}:${g.stars}`).join() === NEEDS.map(([g, n]) => `${g}:${n}`).join(), "the gem thresholds are the master plan's");
     check(rules.GEM_THRESHOLDS.map((g) => g.gem).join() === GEM_IDS.join(), "in GEM_IDS' order");
--- a/scripts/practice-goals-check.ts
+++ b/scripts/practice-goals-check.ts
@@ -122,5 +122,5 @@
 check(PRACTICE_CHALLENGES.filter((c) => c.level === "classic").length === 217, "217 Classic challenges");
 // Changed with Joe's approval, 13 Nov 2026: the 22 Classic challenges on the nine retired games are hidden (217 → 195 live).
-check(PRACTICE_CHALLENGES.filter(challengeLive).length === 195 && PRACTICE_CHALLENGES.filter(challengeLive).every((c) => c.level === "classic"), "the 195 Classic ones on live games are live; Hard and Expert wait");
+check(PRACTICE_CHALLENGES.filter(challengeLive).length === 174 && PRACTICE_CHALLENGES.filter(challengeLive).every((c) => c.level === "classic"), "the 174 Classic ones on live games are live; Hard and Expert wait");
 check(PRACTICE_CHALLENGES.filter((c) => c.level === "hard").length === 30 && PRACTICE_CHALLENGES.filter((c) => c.level === "expert").length === 14, "30 Hard and 14 Expert");
 const games = [...new Set(PRACTICE_CHALLENGES.map((c) => c.type))];
```

## Offline

Eagle Eye is no longer packable. Labyrinth is a live Attention puzzle with a shorter clock. Validate the candidate device flow after approval.

```diff
--- a/scripts/offline-check.ts
+++ b/scripts/offline-check.ts
@@ -10,5 +10,5 @@
  *      "Online only" marks show; Play, Tournaments (the tab bar), a room link, the daily and a challenge show the
  *      offline state with a way to Practice;
- *   3. plays Meteor (arcade), Poker Squares (cards) and Eagle Eye (puzzle) to the end offline from their packs: the
+ *   3. plays Meteor (arcade), Summit (cards) and Labyrinth (puzzle) to the end offline from their packs: the
  *      arcade and card runs show a provisional score, the puzzle "Score pending", all with the clock;
  *   4. queues a tampered run (its deal changed on the phone) and an old-stamp run (an older Meteor stamp's pack the
@@ -588,5 +588,5 @@
   );
   check(leaks.length === 0, "packs hold no solution in the clear", [...new Set(leaks)].join(","));
-  const opened = await unseal(packs.find((p) => p.type === "symscan")!.deals[0]!.sealed);
+  const opened = await unseal(packs.find((p) => p.type === "maze")!.deals[0]!.sealed);
   check(typeof opened["__pub"] === "string" && typeof opened["__pack"] === "number", "a pack deal's sealed half carries its deal digest and pack seed");
   const estimate = await page.evaluate(() => navigator.storage.estimate());
@@ -619,7 +619,7 @@
   check(summit === "queued" && /^\d+$/.test((await page.locator("[data-offline-score]").innerText()).trim()), "Summit offline: provisional score");
   await backToList(page);
-  const eagle = await playOffline(page, "symscan", 90_000);
-  check(eagle === "queued" && (await page.locator("[data-offline-score]").innerText()).includes("Score pending"), "Eagle Eye offline: score pending");
-  check((await page.locator("[data-offline-result] [data-pending-clock]").count()) === 1, "Eagle Eye offline: pending clock");
+  const maze = await playOffline(page, "maze", 90_000);
+  check(maze === "queued" && (await page.locator("[data-offline-score]").innerText()).includes("Score pending"), "Labyrinth offline: score pending");
+  check((await page.locator("[data-offline-result] [data-pending-clock]").count()) === 1, "Labyrinth offline: pending clock");
   await shot(page, `pending-puzzle-${tag}`);
   await backToList(page);
```

## Shared replay

Keep the Cards entries already present, then append Strategy, Action and both Retro groups in the original order within each group. Preserve directional input handling for Fission. Recheck the final registrations after all handovers.

```diff
--- a/scripts/arcade-self-replay-check.ts
+++ b/scripts/arcade-self-replay-check.ts
@@ -1,3 +1,4 @@
+import { retroDeal } from "../src/lib/duel/retroDeals.server";
 /**
  * Self-replay proof for every arcade-engine game: all 22 active arcade games and practice-only Pinball
  * (each on the revision live rooms stamp today, plus the legacy rules stored
@@ -109,6 +110,7 @@
 import { encodeJunctionRun, replayJunctionRun } from "@/lib/duel/junction";
 import { inkBridgeGame, inkCheckpoint } from "@/lib/arcade/inkBridge";
 import { encodeInkBridgeRun, replayInkBridgeRun } from "@/lib/duel/inkBridge";
+import { burstEdge } from "@/lib/arcade/burst";
 import { burstCheckpoint, burstGame, burstGameFor, BURST_REV } from "@/lib/arcade/burst";
 import { encodeBurstRun, replayBurstRun } from "@/lib/duel/burst";
 import { orbitCheckpoint, orbitGame } from "@/lib/arcade/orbit";
@@ -245,6 +247,7 @@
 import { BT_REV_D6 } from "@/lib/arcade/ballTrack";
 import { BT_V8_DEAL } from "@/lib/duel/ballTrackDealV8.server";
 import { btD6LevelDeal } from "@/lib/duel/ballTrackLevelsD6.server";
+import { strategySeed, visualDeals } from "../src/lib/duel/strategyDeals.server";
 import { INK_REV_D6 } from "@/lib/arcade/inkBridge";
 import { INK_HILLS_DEAL } from "@/lib/duel/inkHillsDeal.server";
 import { INK_HILLS_DEAL_EXPERT } from "@/lib/duel/inkHillsDealExpert.server";
@@ -267,6 +270,8 @@
 const between = (lo: number, hi: number) => lo + rand(hi - lo + 1);

 interface Game {
+  /** A stateful input grammar needs legal edges instead of independent field samples. */
+  edge?: (state: any) => ArcadeInputEvent | null;
   key: string;
   game: any;
   checkpoint: (s: any) => any;
@@ -1445,6 +1450,28 @@
   { key: "tripeaks/v6", game: tripeaksGameFor(6), checkpoint: tpCheckpoint, mode: "events", rate: 120, encode: encodeTripeaksRun, replay: (seed: number, raw: string) => replayTripeaksRun(seed, raw, 6), seedFor: (n: number) => n % 300 },
   { key: "mahjong/v5", game: mahjongGameFor(5), checkpoint: mahjongCheckpoint, mode: "events", rate: 80, encode: encodeMahjongRun, replay: (seed: number, raw: string) => replayMahjongRun(seed, raw, 5) },
   { key: "tripeaks/v7", game: tripeaksGameFor(7), checkpoint: tpCheckpoint, mode: "events", rate: 120, encode: encodeTripeaksRun, replay: (seed: number, raw: string) => replayTripeaksRun(seed, raw, 7), seedFor: (n: number) => n % 300 },
+  { key: "bubble/arc", game: bubbleGameFor(14), seedFor: n => strategySeed("bubble", null, n), checkpoint: bubCheckpoint, mode: "events", rate: 15, encode: encodeBubbleRun, replay: (seed: number, raw: string) => replayBubbleRun(seed, raw, 14) },
+  { key: "ink/sky", game: inkBridgeGameFor(17), seedFor: n => strategySeed("inkbridge", null, n), checkpoint: inkCheckpoint, mode: "events", rate: 400, encode: encodeInkBridgeRun, replay: (seed: number, raw: string) => replayInkBridgeRun(seed, raw, 17) },
+  { key: "bubble/lagoon", game: bubbleGameFor(15), seedFor: n => strategySeed("bubble", null, n, visualDeals), checkpoint: bubCheckpoint, mode: "events", rate: 15, encode: encodeBubbleRun, replay: (seed: number, raw: string) => replayBubbleRun(seed, raw, 15) },
+  { key: "ink/ribbon", game: inkBridgeGameFor(18), seedFor: n => strategySeed("inkbridge", null, n, visualDeals), checkpoint: inkCheckpoint, mode: "events", rate: 400, encode: encodeInkBridgeRun, replay: (seed: number, raw: string) => replayInkBridgeRun(seed, raw, 18) },
+  ...(["normal", "easy", "hard", "expert"] as const).map((lv) => ({ key: `swing/action-${lv}`, game: swingGameFor(20, lv), checkpoint: swingCheckpoint, mode: "events" as const, rate: 30, encode: encodeSwingRun, replay: (seed: number, raw: string) => replaySwingRun(seed, raw, 20, undefined, lv), seedFor: (n: number) => SWING_LADDER_DEAL[lv][n % SWING_LADDER_DEAL[lv].length]! })),
+  ...(["normal", "easy", "hard", "expert"] as const).map((lv) => ({ key: `ricochet/action-${lv}`, interval: NINJA_CHECKPOINT_INTERVAL, game: moonGameFor(7, lv), checkpoint: moonCheckpoint, mode: "events" as const, rate: 30, encode: encodeMoonRun, replay: (seed: number, raw: string) => replayMoonRun(seed, raw, 7, lv) })),
+  ...(["normal", "easy", "hard", "expert"] as const).map((lv) => ({ key: `skyline/action-${lv}`, game: skylineGameFor(14, lv), checkpoint: skylineCheckpoint, mode: "taps" as const, rate: 15, encode: encodeSkylineRun, replay: (seed: number, raw: string) => replaySkylineRun(seed, raw, 14, lv) })),
+  ...(["normal", "easy", "hard", "expert"] as const).map((level) => ({ key: `flip/action-${level}`, game: flipGameFor(15, level), checkpoint: flipCheckpoint, mode: "events" as const, rate: 50, encode: encodeFlipRun, replay: (seed: number, raw: string) => replayFlipRun(seed, raw, 15, level) })),
+  ...(["normal", "easy", "hard", "expert"] as const).map((lv) => ({ key: `ricochet/gestures-${lv}`, interval: NINJA_CHECKPOINT_INTERVAL, game: moonGameFor(8, lv), checkpoint: moonCheckpoint, mode: "events" as const, rate: 30, encode: encodeMoonRun, replay: (seed: number, raw: string) => replayMoonRun(seed, raw, 8, lv) })),
+  { key: "hover/zoom", game: hoverGameFor(14), checkpoint: hoverCheckpoint, mode: "taps", rate: 60, encode: encodeHoverRun, replay: (seed: number, raw: string) => replayHoverRun(seed, raw, 14), seedFor: (n: number) => retroDeal("hover", "normal", n) },
+  { key: "breaker/smooth", game: breakerGameFor(15), checkpoint: brkCheckpoint, mode: "events", rate: 950, encode: encodeBreakerRun, replay: (seed: number, raw: string) => replayBreakerRun(seed, raw, 15), seedFor: (n: number) => retroDeal("breaker", "normal", n) },
+  { key: "blockfall/chain", game: blockfallGameFor(5), checkpoint: bfCheckpoint, mode: "events", rate: 120, encode: encodeBlockfallRun, replay: (seed: number, raw: string) => replayBlockfallRun(seed, raw, 5), seedFor: (n: number) => BLOCKFALL_DEAL_V2[n % BLOCKFALL_DEAL_V2.length]! },
+  { key: "burst/retro", game: burstGameFor(16), checkpoint: burstCheckpoint, mode: "events", rate: 120, encode: encodeBurstRun, replay: (seed: number, raw: string) => replayBurstRun(seed, raw, 16) },
+  { key: "wavefront/retro", game: wavefrontGameFor(18), checkpoint: wavCheckpoint, mode: "events", rate: 300, encode: encodeWavefrontRun, replay: (seed: number, raw: string) => replayWavefrontRun(seed, raw, 18) },
+  { key: "cross/retro", game: crossGameFor(16), checkpoint: crossCheckpoint, mode: "events", rate: 60, encode: encodeCrossRun, replay: (seed: number, raw: string) => replayCrossRun(seed, raw, 16) },
+  { key: "cross/fast", game: crossGameFor(17), checkpoint: crossCheckpoint, mode: "events", rate: 60, encode: encodeCrossRun, replay: (seed: number, raw: string) => replayCrossRun(seed, raw, 17) },
+  {
+    key: "burst/directional", game: burstGameFor(17), checkpoint: burstCheckpoint,
+    mode: "events", rate: 120, encode: encodeBurstRun,
+    edge: (state) => rand(3) === 0 ? burstEdge(state, state.heldDir, true) : burstEdge(state, ([-1, 0, 1] as const)[rand(3)]!, false),
+    replay: (seed, raw) => replayBurstRun(seed, raw, 17),
+  },
 ];

 /** golfRev 3's course for a self-replay seed: each slot's hole by a spread of the seed, the level seed mod 4. */
@@ -1567,6 +1594,9 @@
         if (wants) swerve.push({ tick: t, dir: rand(2) ? 1 : -1 });
         const last = swerve[swerve.length - 1];
         input = (last && last.tick === t ? last.dir : 0) as SwerveInput;
+      } else if (spec.edge) {
+        if (wants) recordInput(events, spec.edge(state), ranges);
+        input = inputAt(events, t);
       } else {
         if (wants) recordInput(events, candidate(ranges, t), ranges);
         input = inputAt(events, t);
```

## Retro bank ownership

Each path is relative to its own branch. The central dispatcher selects each unchanged bank and preserves its original negative seed semantics. These two path edits are separate from the 31 Retro five proposals.

```diff
--- a/scripts/retro-redesign-proof.ts
+++ b/scripts/retro-redesign-proof.ts
@@ -139,7 +139,7 @@
   return list[((seed % list.length) + list.length) % list.length]!;
 }
 `;
-  const path = "src/lib/duel/retroDeals.server.ts";
+  const path = "src/lib/duel/retroFiveDeals.server.ts";
   if (build) writeFileSync(path, source);
   else assert.equal(readFileSync(path, "utf8"), source);
   for (const level of levels) {
--- a/scripts/retro-b-deals.ts
+++ b/scripts/retro-b-deals.ts
@@ -31,7 +31,7 @@
 }
 writeFileSync(file, gzipSync(JSON.stringify(proofs)));
 writeFileSync(
-  "src/lib/duel/retroDeals.server.ts",
+  "src/lib/duel/retroThreeDeals.server.ts",
   `import type { Level } from "../levels/levels";
 // Generated by scripts/retro-b-deals.ts. Every seed has a 200-point server replay.
 export const retroSeeds = ${JSON.stringify(seeds)};
```

## Retro five

Verified against `3b587b893852a765cc8b0d66394221b2bc3c25e8`. The source heading links refer to an earlier snapshot. All 31 removed lines match the accepted head, #743 and the integration checkpoint exactly. The last section lists alternatives outside this decision. Hover 14 stays in production.

## Draft #742 • Outstanding checks and approval decisions

**Review only. No existing check, assertion, fixture or oracle was edited.** These proposals concern the current production stamps Hover 14, Breaker 15 and Blockzone 5. The opt-in Hover 15 prototype is excluded. An eventual rollout will need its own stamp review. Line numbers and deletions below were matched verbatim against [5cad51c0b](https://github.com/Joefed98/brain-blitz-duel/tree/5cad51c0ba11c94d9038cc146c914c0896a275d4). The same check sources are present in this revision.

### Failure inventory

| Check | Failed | Cause and proposed review |
| --- | ---: | --- |
| hover-ladder-check | 3 | Help and practice metadata still expect 13, generation expects 12. Group A. |
| hover-standard-check | 3 | Room and help revisions still expect 13, practice uses the old source spelling for 12. Group A. L152 is a dependent change when the shared entry moves. |
| hover-x200-check | 3 | Same three sources. Keep the expansion and older play assertions. Group A. |
| breaker-ladder-check | 4 | Band, generated practice revision, intro renderer and serialized stamp expect 14. Group A. |
| breaker-overcharge-check | 6 | Two current metadata expectations and four historical seed comparisons, one per difficulty. Groups A and B. |
| breaker-standard-check | 2 | Practice and band revision expect 14. Group A. |
| blockfall-check | 1 | Current room revision expects 4. Keep the revision 1 identity assertion. Group A. |
| blockfall-ladder-check | 1 | Combined Normal band and practice revision. Group A. |
| arcade-standard-check | 7 | Three deals, three live bands and the Blockzone spec disagree with the old entries. Its roster also has to move with those entries. Group A and the proof safeguards below. |
| retro-overhaul-check | 2 | Breaker generator and help expect 14. Group A. |
| arcade-play-check | 4 games | Hover, Breaker, Meteor and Pinball use the available portrait slot. Blockzone passes. Group C. |

The 32 failures count assertion executions. One line can run once per level. Some roster entries agree with one another today and need to move together. The same portrait assertion failed for each of four games at 375×667, 390×700, 390×844 and 430×932. The respective arenas measured 375×599, 390×632, 390×776 and 430×864. No other browser condition failed.

### Passing checks

| Scope | Checks |
| --- | --- |
| Hover | `hover-check`, `verify-hover` (400 historical revision 14 scores of 200), `hover15/verify.ts` (267 distinct surviving revision 15 proofs) |
| Pinball | `pinball-check`, `pinball-ladder-check`, `pinball-standard-check`, `pinball-90-check`, `pinball-joulz-check` |
| Meteor | `snake-ladder-check`, `snake-standard-check`, `snake-rev10-check`, `snake-rev12-check`, `snake-renderer-check` |
| Shared | `arcade-self-replay-check` (369 entries), `retro-redesign-proof` (495 perfect runs and 58 unchanged legacy results), `retro-bounds`, `portrait-bounds` (552,288 samples, maximum 1.95 px), `design-lint-check`, `tsc --noEmit` and a separate TypeScript pass covering the new offline trial files |

### Group A • Current production revisions

29 lines. Treat the central roster, per-game entries and dependent Hover L152 as one decision. The standard entries must continue running their original perfect methods. Run the independent current-stamp proofs alongside them as described in Group D. Existing inline historical comments are shown in the original text. No prior approval extends to these proposed lines.

#### [scripts/hover-standard-check.ts · L138](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-standard-check.ts#L138)

Expect Hover 14 in rooms while still requiring the original standard to be revision 10.

```diff
-  ok(HOVER_REV_STANDARD === 10 && generateHover().hoverRev === HOVER_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */, "rooms deal hoverRev 13 (hoverRev 12's play with Overcharge); hoverRev 12 (D5: hoverRev 11's play on fitted lines)"); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  ok(HOVER_REV_STANDARD === 10 && generateHover().hoverRev === 14, "rooms deal hoverRev 14 (zoomed course)");
```

#### [scripts/hover-standard-check.ts · L140](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-standard-check.ts#L140)

Read the actual Hover practice generator’s zoom constant instead of the fitted revision 12.

```diff
-  ok(/hoverRev: HOVER_REV_FIT \}\) satisfies HoverPuzzleData/.test(stage), "practice deals hoverRev 12"); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  ok(/hoverRev: HOVER_REV_ZOOM \}\) satisfies HoverPuzzleData/.test(stage), "practice deals hoverRev 14");
```

#### [scripts/hover-standard-check.ts · L141](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-standard-check.ts#L141)

Match the live Hover help stamp to 14 and keep the fitted curve identity check.

```diff
-  ok(LIVE_BANDS.hover.rev === HOVER_REV_OVERCHARGE && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "LIVE_BANDS lists hoverRev 13 on hoverRev 12's core line"); /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  ok(LIVE_BANDS.hover.rev === 14 && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "LIVE_BANDS lists hoverRev 14 on hoverRev 12's core line");
```

#### [scripts/hover-standard-check.ts · L152](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-standard-check.ts#L152)

Match the standard entry to 14, retaining the 200-point sum. This depends on the entry change at hover.ts line 47.

```diff
-  ok(STANDARD.stamp === HOVER_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && STANDARD.parts.reduce((a, p) => a + p.max, 0) === 200, "the standard module lists parts summing to 200"); // Changed with Joe's approval, 27 Nov 2026 (D5's hoverRev 12)
+  ok(STANDARD.stamp === 14 && STANDARD.parts.reduce((a, p) => a + p.max, 0) === 200, "the standard module lists parts summing to 200");
```

#### [scripts/hover-x200-check.ts · L160](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-x200-check.ts#L160)

Expect room revision 14 while retaining the explicit revision 9 expansion anchor.

```diff
-  ok(generateHover().hoverRev === HOVER_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): hoverRev 13, hoverRev 12's play with Overcharge */ && HOVER_REV_EXPAND === 9, "rooms deal hoverRev 13 (hoverRev 12 with Overcharge: hoverRev 9's play on the standard, starting shielded, fitted lines)"); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  ok(generateHover().hoverRev === 14 && HOVER_REV_EXPAND === 9, "rooms deal hoverRev 14 (zoomed course)");
```

#### [scripts/hover-x200-check.ts · L162](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-x200-check.ts#L162)

Verify that practice uses the zoom stamp. Keep the historical revision 10 to 9 play mapping.

```diff
-  ok(/hoverRev: HOVER_REV_FIT \}\) satisfies HoverPuzzleData/.test(stage) && playRevOf("hover", HOVER_REV_STANDARD) === HOVER_REV_EXPAND, "practice deals hoverRev 12 (hoverRev 10 is hoverRev 9's play)"); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  ok(/hoverRev: HOVER_REV_ZOOM \}\) satisfies HoverPuzzleData/.test(stage) && playRevOf("hover", HOVER_REV_STANDARD) === HOVER_REV_EXPAND, "practice deals hoverRev 14 (hoverRev 10 is hoverRev 9's play)");
```

#### [scripts/hover-x200-check.ts · L167](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-x200-check.ts#L167)

Require revision 14 in the help registry without changing its score curve.

```diff
-  ok(LIVE_BANDS.hover.rev === HOVER_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "the help reads the dealt revision's curve (hoverRev 10's core, on hoverRev 11)"); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  ok(LIVE_BANDS.hover.rev === 14 && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "the help reads the dealt curve for hoverRev 14");
```

#### [scripts/hover-ladder-check.ts · L118](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-ladder-check.ts#L118)

Require the new live Hover revision while still checking the revision 12 band curve.

```diff
-  ok(LIVE_BANDS.hover.rev === HOVER_REV_FIT + 1 && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "LIVE_BANDS names hoverRev 13 (hoverRev 12's play with Overcharge) and its core line"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(LIVE_BANDS.hover.rev === 14 && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "LIVE_BANDS names hoverRev 14 (zoomed course) and its core line");
```

#### [scripts/hover-ladder-check.ts · L119](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-ladder-check.ts#L119)

Read revision 14 in the serialized practice stamp, which previously named 13.

```diff
-  ok(/hoverRev=13\b/.test(PRACTICE_STAMPS.hover ?? ""), `practice stamps name hoverRev 13 (${PRACTICE_STAMPS.hover})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(/hoverRev=14\b/.test(PRACTICE_STAMPS.hover ?? ""), `practice stamps name hoverRev 14 (${PRACTICE_STAMPS.hover})`);
```

#### [scripts/hover-ladder-check.ts · L120](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-ladder-check.ts#L120)

Require the practice definition to generate 14 instead of the older default 12.

```diff
-  ok((hoverPuzzle.generate() as unknown as { hoverRev: number }).hoverRev === HOVER_REV_FIT, "practice's definition deals hoverRev 12");
+  ok((hoverPuzzle.generate() as unknown as { hoverRev: number }).hoverRev === 14, "practice's definition deals hoverRev 14");
```

#### [scripts/breaker-ladder-check.ts · L129](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-ladder-check.ts#L129)

Check the current Breaker help stamp without changing the revision 13 curve.

```diff
-  ok(LIVE_BANDS.breaker.rev === BRK_REV_LADDER + 1 && LIVE_BANDS.breaker.curve === BRK_V13_BAND_CURVE, "LIVE_BANDS reads brkRev 14 and brkRev 13's core line");
+  ok(LIVE_BANDS.breaker.rev === 15 && LIVE_BANDS.breaker.curve === BRK_V13_BAND_CURVE, "LIVE_BANDS reads brkRev 15 and brkRev 13's core line");
```

#### [scripts/breaker-ladder-check.ts · L130](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-ladder-check.ts#L130)

Require practice to deal the smooth-paddle stamp 15.

```diff
-  ok((breakerPuzzle.generate() as any).brkRev === BRK_REV_LADDER + 1, "the practice definition deals brkRev 14");
+  ok((breakerPuzzle.generate() as any).brkRev === 15, "the practice definition deals brkRev 15");
```

#### [scripts/breaker-ladder-check.ts · L131](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-ladder-check.ts#L131)

Check that the intro still uses the same renderer factory with the live smooth-paddle stamp.

```diff
-  ok(/breakerArtGameFor\(BRK_REV_OVERCHARGE\)/.test(readFileSync("src/puzzles/breaker.tsx", "utf8")), "the intro still is drawn on brkRev 14");
+  ok(/breakerArtGameFor\(BRK_REV_SMOOTH\)/.test(readFileSync("src/puzzles/breaker.tsx", "utf8")), "the intro still is drawn on brkRev 15");
```

#### [scripts/breaker-ladder-check.ts · L132](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-ladder-check.ts#L132)

Require the serialized practice stamp to name Breaker 15.

```diff
-  ok(/brkRev=14\b/.test(PRACTICE_STAMPS.breaker ?? ""), `the practice stamps name brkRev 14 (${PRACTICE_STAMPS.breaker})`);
+  ok(/brkRev=15\b/.test(PRACTICE_STAMPS.breaker ?? ""), `the practice stamps name brkRev 15 (${PRACTICE_STAMPS.breaker})`);
```

#### [scripts/breaker-standard-check.ts · L123](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-standard-check.ts#L123)

Match the Breaker practice generator, keeping the old standard-room pin separate.

```diff
-  ok((breakerPuzzle.generate() as { brkRev?: number }).brkRev === BRK_REV_CLEAR + 2, "practice's own generate deals brkRev 14 (brkRev 11 before the Retro overhaul)");
+  ok((breakerPuzzle.generate() as { brkRev?: number }).brkRev === 15, "practice's own generate deals brkRev 15 (brkRev 11 before the Retro overhaul)");
```

#### [scripts/breaker-standard-check.ts · L124](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-standard-check.ts#L124)

Require Breaker 15 while retaining the straight-line curve and point assertions.

```diff
-  ok(LIVE_BANDS.breaker.rev === BRK_REV_CLEAR + 2 && LIVE_BANDS.breaker.curve === BRK_V13_BAND_CURVE && BRK_V13_BAND_CURVE.points.at(-1) === BRK_V11_BAND_CURVE.points.at(-1), "LIVE_BANDS names brkRev 14 and brkRev 13's straight line");
+  ok(LIVE_BANDS.breaker.rev === 15 && LIVE_BANDS.breaker.curve === BRK_V13_BAND_CURVE && BRK_V13_BAND_CURVE.points.at(-1) === BRK_V11_BAND_CURVE.points.at(-1), "LIVE_BANDS names brkRev 15 and brkRev 13's straight line");
```

#### [scripts/retro-overhaul-check.ts · L582](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/retro-overhaul-check.ts#L582)

Require room stamp 15 while retaining the revision 12 versus 11 relationship.

```diff
-  ok((generatePuzzle("breaker") as any).brkRev === BRK_REV_CLEAR + 2 && BRK_REV_CLEAR === BRK_REV_STD + 1, "breaker: rooms deal brkRev 14 (brkRev 12 two below it)"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
+  ok((generatePuzzle("breaker") as any).brkRev === 15 && BRK_REV_CLEAR === BRK_REV_STD + 1, "breaker: rooms deal brkRev 15 (brkRev 12 three below it)");
```

#### [scripts/retro-overhaul-check.ts · L586](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/retro-overhaul-check.ts#L586)

Require the help stamp to match the new Breaker room deal.

```diff
-  ok(LIVE_BANDS.breaker.rev === BRK_REV_CLEAR + 2, "breaker: the help reads brkRev 14"); // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
+  ok(LIVE_BANDS.breaker.rev === 15, "breaker: the help reads brkRev 15");
```

#### [scripts/breaker-overcharge-check.ts · L74](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-overcharge-check.ts#L74)

Only the live help assertion advances to 15. The historical comparison stays on 14.

```diff
-ok(LIVE_BANDS.breaker!.rev === BRK_REV_OVERCHARGE, "LIVE_BANDS lists brkRev 14");
+ok(LIVE_BANDS.breaker!.rev === 15, "LIVE_BANDS lists brkRev 15");
```

#### [scripts/breaker-overcharge-check.ts · L75](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-overcharge-check.ts#L75)

Only the serialized live practice stamp advances to 15.

```diff
-ok(/brkRev=14\b/.test(PRACTICE_STAMPS.breaker ?? ""), `the practice stamps follow (${PRACTICE_STAMPS.breaker})`);
+ok(/brkRev=15\b/.test(PRACTICE_STAMPS.breaker ?? ""), `the practice stamps follow (${PRACTICE_STAMPS.breaker})`);
```

#### [scripts/blockfall-check.ts · L158](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/blockfall-check.ts#L158)

Match the current Blockzone room stamp while retaining the revision 1 identity check.

```diff
-  ok(BLOCKFALL_REV === 1 && dealt.blockfallRev === BLOCKFALL_REV_OVERCHARGE, "deal: blockfallRev 1 keeps this deal; rooms now deal blockfallRev 4 (blockfallRev 2's play with Overcharge)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(BLOCKFALL_REV === 1 && dealt.blockfallRev === 5, "deal: blockfallRev 1 keeps this deal; rooms now deal blockfallRev 5 (back-to-back)");
```

#### [scripts/blockfall-ladder-check.ts · L114](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/blockfall-ladder-check.ts#L114)

Require the current Blockzone stamp in both the band registry and practice metadata.

```diff
-  ok(LIVE_BANDS.blockfall.rev === 4 && PRACTICE_STAMPS.blockfall.includes("blockfallRev=4"), "Normal's stamp is blockfallRev 4, blockfallRev 2's play with Overcharge (LIVE_BANDS, practice stamps)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(LIVE_BANDS.blockfall.rev === 5 && PRACTICE_STAMPS.blockfall.includes("blockfallRev=5"), "Normal's stamp is blockfallRev 5, back-to-back (LIVE_BANDS, practice stamps)");
```

#### [scripts/arcade-standard-check.ts · L46](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/arcade-standard-check.ts#L46)

Make the central roster agree with the new Breaker entry and room deal.

```diff
-  { type: "breaker", field: "brkRev", rev: 14, batch: "A" }, // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
+  { type: "breaker", field: "brkRev", rev: 15, batch: "A" },
```

#### [scripts/arcade-standard-check.ts · L66](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/arcade-standard-check.ts#L66)

Make the central roster agree with the new Hover entry and room deal.

```diff
-  { type: "hover", field: "hoverRev", rev: 13, batch: "A" }, // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  { type: "hover", field: "hoverRev", rev: 14, batch: "A" },
```

#### [scripts/arcade-standard-check.ts · L164](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/arcade-standard-check.ts#L164)

Make the central roster agree with the new Blockzone entry and room deal.

```diff
-  { type: "blockfall", field: "blockfallRev", rev: 4, batch: "Retro" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  { type: "blockfall", field: "blockfallRev", rev: 5, batch: "Retro" },
```

#### [scripts/arcade-standard/blockfall.ts · L31](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/arcade-standard/blockfall.ts#L31)

Match Blockzone’s live standard spec, which is now 5. This declaration alone does not prove current gameplay.

```diff
-  rev: 4, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): Normal's play is blockfallRev 2's, the levels' 3's
+  rev: 5,
```

#### [scripts/arcade-standard/blockfall.ts · L32](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/arcade-standard/blockfall.ts#L32)

Record 4 as the predecessor of 5. The checker still requires exactly one revision step.

```diff
-  before: 3, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  before: 4,
```

#### [scripts/arcade-standard/breaker.ts · L31](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/arcade-standard/breaker.ts#L31)

Declare Breaker 15 in the live standard entry. The current perfect method still proves 14, so this alone is insufficient to verify 15.

```diff
-  rev: BRK_REV_OVERCHARGE, // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
+  rev: 15,
```

#### [scripts/arcade-standard/hover.ts · L47](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/arcade-standard/hover.ts#L47)

Declare Hover 14 in the live standard entry. The current perfect method still proves 13, so this alone is insufficient to verify 14.

```diff
-  rev: HOVER_REV_OVERCHARGE, // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  rev: 14,
```

### Group B • Historical deal pin

One line. The assertion itself and both historical stamps remain intact. The live revision 15 bank has its own proof. Pinning this historical generator keeps the original 12 samples per difficulty on the original seed stream.

#### [scripts/breaker-overcharge-check.ts · L68](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-overcharge-check.ts#L68)

Keep all four 12-of-12 assertions on revision 14 versus 13. The unpinned selector now deals revision 15 from a different bank. Leave the comparison side on breakerPreOvercharge and retain the identical-seed requirement.

```diff
-    const now = withSeededRandom(9100 + n, () => generatePuzzle("breaker", opts as never)) as unknown as { seed: number; brkRev: number };
+    const now = withSeededRandom(9100 + n, () => withDealOptions({ pins: ["breakerPreSmooth"] }, () => generatePuzzle("breaker", opts as never))) as unknown as { seed: number; brkRev: number };
```

### Group C • Shared portrait assertion, separate approval

#### [scripts/arcade-play-check.ts · L700](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/arcade-play-check.ts#L700)

The current assertion requires a uniform world ratio in every case. The existing CSS container query fills the entire slot at height/width from 1.5 through 2.2 inclusive. Assert both dimensions against the measured slot for the four current practice games inside those bounds. Retain the fixed-world test verbatim on the other branch, including turned layouts. Keep overflow, centring, timer, header, touch, fill and maximum-fit checks. This proposal depends on the shared aspect investigation and makes no CSS change. The check is for current practice, so this would deliberately fail if the expected responsive marker disappeared.

```diff
-    if (Math.abs(arena.h - (arena.w * ah) / aw) > (m.turned ? 2.5 : 1)) problems.push(`${at}: arena ${arena.w.toFixed(1)}x${arena.h.toFixed(1)} is not the ${aw}:${ah} world aspect${m.turned ? " (turned)" : ""}`);
+    const portrait = !m.turned && !inArena &&
+      (game === "hover" || game === "breaker" || game === "pinball" || game === "snake") &&
+      2 * slot.h >= 3 * slot.w && 5 * slot.h <= 11 * slot.w;
+    if (portrait) {
+      if (Math.abs(arena.w - slot.w) > 1 || Math.abs(arena.h - slot.h) > 1)
+        problems.push(`${at}: portrait arena ${arena.w}x${arena.h} must fill ${slot.w}x${slot.h}`);
+    } else {
+      if (Math.abs(arena.h - (arena.w * ah) / aw) > (m.turned ? 2.5 : 1)) problems.push(`${at}: arena ${arena.w.toFixed(1)}x${arena.h.toFixed(1)} is not the ${aw}:${ah} world aspect${m.turned ? " (turned)" : ""}`);
+    }
```

### Group D • Proof coverage and unapproved alternatives

No proof-input replacement or oracle edit is requested. In particular, the nine earlier fixture substitutions and the two Blockzone changes remain withdrawn. Keep the historical checks unchanged and run the additional existing command `bun scripts/retro-redesign-proof.ts` in verification mode. It independently verifies the current simulations and preserves 58 legacy digests. It does not establish the prototype's survival condition. Use [the prototype investigation](retro-hover15.md) for that.

| Original proof kept | Additional independent coverage |
| --- | --- |
| `scripts/arcade-standard/hover.ts` L26, L29–39 and L55–61 retain witness zero, original taps and its revision 13 server replay. The standard check still reads its first perfect run. | 83 Hover 14 perfect server results. A separate Hover 15 trial replays candidate inputs and rejects every crash for qualification. |
| `scripts/arcade-standard/breaker.ts` L26 and L42–46 keep the original compressed run, embedded revision, seed, raw decoder and flagged check. The revision 14 versus 13 deal comparison keeps all 48 samples through Group B. | 400 Breaker 15 perfect server results, including all four levels. |
| `scripts/arcade-standard/blockfall.ts` L38 still calls `blockfallOracleRun(seed, 4)` on all four seeds. `scripts/blockfall-oracle.ts` L26 keeps its original horizon. Its score, parts and low-stack assertions remain intact. | 12 Blockzone 5 perfect server results across all four levels. The separate `retro-blockzone-proof.ts` sweep remains available. |
| Original self-replay order and all old fixture data remain intact. | The current list still ends with the existing #742 additions. No new line is applied for the opt-in prototype. |

For a future production decision, the additional work includes a separate deal era, an explicit revision 15 eligibility manifest and an appended self-replay case. None belongs in the current production-number proposal. The command above must continue to run without generation flags. No proposed line has been installed or used to claim a green check.
