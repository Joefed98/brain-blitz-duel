/**
 * brain-profile-check (stage 10 PR 10.6, 5 Dec 2026; docs/stage10-tab-pages/README.md): You's brain profile.
 *
 *   1. Rules (src/lib/you/brainProfile.ts): every live game in exactly one family, the families the Games page's home
 *      shelves; a family's score the rounded mean of its Normal bests, from two games; medians shown only from 20
 *      players; the bars' order; what a screen reader hears.
 *   2. Markup (BrainProfileView, static): the Brain profile's six puzzle categories and the Game profile's six arcade
 *      groups, never one radar; a phone or tablet one at a time under the Puzzles | Arcade switch (the remembered
 *      side, else the scored one), a computer both; nothing with no family scored; the shape through the scored
 *      families only, the others' spokes and labels faint (Joe, 5 Dec 2026); the dashed median (a closed line with
 *      every median, marks on the spokes otherwise, none without); the bars sorted, "Play 2 to show", the median a
 *      tick; the choice kept on the device.
 *   3. Wiring: You draws it between the badges and stars by game; the Worker's Cron Trigger and pg_cron's job on one
 *      schedule, within Cloudflare's five; the harness's stand-in.
 *   4. The migration on a local PostgreSQL with every migration applied: who counts towards a median (a counted
 *      Normal run in the family in the last 30 days, two games or more, retired games left out), the mirror kept in
 *      step with the map, a run with no map, one run at a time, families with nobody, and no API role but the service
 *      role reaching anything. Then the real server function (only medians with 20 players or more) and the real task.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { BrainProfileView } from "../src/components/you/BrainProfile";
import { homeShelves, shelfSide } from "../src/components/games/gameMeta";
import { PROFILE_SIDE_KEY, rememberedProfileSide, rememberProfileSide } from "../src/lib/you/profileSide";
import { isPlayable, RETIRED_TYPES } from "../src/lib/duel/catalogue";
import type { PracticeProgressView } from "../src/lib/practice/progress";
import {
  BRAIN_ACTIVE_DAYS,
  BRAIN_MEDIAN_MIN_PLAYERS,
  BRAIN_MIN_GAMES,
  brainFamilyMap,
  brainRows,
  brainRowText,
  familyScore,
  firstProfileSide,
  PROFILE_SIDES,
  hasBrainProfile,
  shownMedians,
  sortForBars,
} from "../src/lib/you/brainProfile";
import { BRAIN_MEDIANS, BRAIN_MEDIANS_SOME, BRAIN_PROGRESS } from "./screens/brain-fixture";
import {
  ANON_KEY,
  callServerFn,
  installServerFnPlugin,
  postgresBin,
  SERVICE_KEY,
  startLocalDb,
  startRestServer,
  userToken,
  type LocalDb,
  type RestServer,
} from "./server-fn-harness";

let passes = 0;
const failures: string[] = [];
const check = (ok: boolean, what: string) => {
  if (ok) passes++;
  else failures.push(what);
};
const section = async (name: string, run: () => unknown) => {
  try {
    await run();
  } catch (err) {
    check(false, `${name}: ${err instanceof Error ? err.message : String(err)}`);
  }
};
const read = (path: string) => readFileSync(join(import.meta.dir, "..", path), "utf8");
const progress = BRAIN_PROGRESS as unknown as PracticeProgressView;
const best = (n: number) => ({ best: n, star: n >= 175, starScore: n >= 175 ? n : null });
const view = (games: PracticeProgressView["games"]): PracticeProgressView => ({ games, stars: 0, gems: [], noteSeen: true, freshStartAt: null });

/* ------------------------------------------------------------------ 1. rules */
await section("rules", () => {
  const map = brainFamilyMap();
  const shelves = homeShelves();
  const onShelves = new Map<string, string>();
  for (const shelf of shelves) for (const type of shelf.games) onShelves.set(type, shelf.id);
  check(Object.keys(map).length === onShelves.size, `the map holds every game on a home shelf (${Object.keys(map).length} vs ${onShelves.size})`);
  check(Object.entries(map).every(([type, family]) => onShelves.get(type) === family), "each game's family is its home shelf");
  check(new Set(Object.values(map)).size === shelves.length, `${shelves.length} families, one a home shelf`);
  check(Object.keys(map).every((type) => isPlayable(type as never)), "only live games");
  check([...RETIRED_TYPES].every((type) => !(type in map)), "no retired game");
  check(Object.keys(map).every((type) => /^[a-z0-9]{1,40}$/.test(type)) && Object.values(map).every((f) => /^[a-z]{1,24}$/.test(f)), "every id fits the migration's checks");

  check(BRAIN_MIN_GAMES === 2 && BRAIN_MEDIAN_MIN_PLAYERS === 20 && BRAIN_ACTIVE_DAYS === 30, "two games, 20 players, 30 days (the plan's numbers)");
  const one = familyScore(view({ sudoku: { classic: best(180) } }), ["sudoku", "tower"]);
  check(one.score === null && one.played === 1, "one game played: no score yet");
  const two = familyScore(view({ sudoku: { classic: best(180) }, tower: { classic: best(151) } }), ["sudoku", "tower", "tubes"]);
  check(two.score === 166 && two.played === 2, "two games: the rounded mean of the bests (165.5 → 166)");
  const levels = familyScore(view({ sudoku: { hard: best(200), easy: best(200) }, tower: { expert: best(200) } }), ["sudoku", "tower"]);
  check(levels.score === null && levels.played === 0, "Normal bests only: Easy, Hard and Expert don't count");
  const other = familyScore(view({ sudoku: { classic: best(180) }, wordsmith: { classic: best(120) } }), ["sudoku", "tower"]);
  check(other.score === null, "a game in another family doesn't count");

  check(
    JSON.stringify(shownMedians([{ family: "logic", median: 131.4, players: 20 }, { family: "word", median: 128.5, players: 19 }, { family: "sports", median: null, players: 0 }])) ===
      JSON.stringify({ logic: 131 }),
    "medians shown from 20 players, rounded; 19 and none left out",
  );

  const rows = brainRows(shelves, progress, BRAIN_MEDIANS.medians);
  check(rows.length === shelves.length && rows.every((r, i) => r.id === shelves[i]!.id), "one row a family, in the shelves' order");
  const logic = rows.find((r) => r.id === "logic")!;
  check(logic.score === 168 && logic.median === 131, "the gallery's Logic: 168 against 131");
  const sorted = sortForBars(rows);
  const scored = sorted.filter((r) => r.score !== null);
  check(scored.every((r, i) => i === 0 || scored[i - 1]!.score! >= r.score!), "bars best first");
  check(sorted.slice(scored.length).every((r) => r.score === null), "families still to show last");
  check(sorted.slice(scored.length).map((r) => r.id).join() === rows.filter((r) => r.score === null).map((r) => r.id).join(), "…in the shelves' order");
  check(brainRowText(logic) === "Logic 168, UK median 131", "Logic 168, UK median 131");
  check(brainRowText({ ...logic, median: null }) === "Logic 168", "no median: the score alone");
  check(brainRowText(rows.find((r) => r.id === "sports")!) === "Sports, play 2 games to show", "Sports, play 2 games to show");
  check(hasBrainProfile(rows) && !hasBrainProfile(brainRows(shelves, view({ sudoku: { classic: best(180) } }), {})), "something to draw only with a family scored");
});

/* ------------------------------------------------------------------ 2. markup */
await section("markup", () => {
  type Opts = { layout?: "phone" | "tablet" | "desktop"; chosen?: "puzzles" | "arcade" | null };
  const html = (p: PracticeProgressView, medians: Record<string, number>, o: Opts = {}) =>
    renderToStaticMarkup(<BrainProfileView progress={p} medians={medians} layout={o.layout ?? "phone"} chosen={o.chosen ?? null} onChoose={() => {}} />);
  const count = (h: string, re: RegExp) => (h.match(re) ?? []).length;
  const puzzleIds = homeShelves().filter((s) => shelfSide(s.id) === "puzzles").map((s) => s.id);
  const arcadeIds = homeShelves().filter((s) => shelfSide(s.id) === "arcade").map((s) => s.id);
  check(puzzleIds.join() === "word,number,speed,attention,pattern,logic", `the Brain profile: the six puzzle categories (${puzzleIds.join()})`);
  check([...arcadeIds].sort().join() === "action,cards,joulz,retro,sports,strategy", `the Game profile: the six arcade groups (${arcadeIds.join()})`);
  check(PROFILE_SIDES.puzzles.title === "Brain profile" && PROFILE_SIDES.arcade.title === "Game profile", "Brain profile and Game profile");

  check(html(view({ sudoku: { classic: best(180) }, breaker: { classic: best(150) } }), BRAIN_MEDIANS.medians) === "", "nothing with no family scored on either side");

  // A phone: one profile under the switch, Puzzles first unless remembered.
  const phone = html(progress, BRAIN_MEDIANS.medians);
  check(phone.includes('data-profiles="switch"') && count(phone, /data-brain-profile="/g) === 1 && phone.includes('data-brain-profile="puzzles"'), "a phone: one profile, Puzzles first");
  check(count(phone, /data-profile-option="/g) === 2 && /role="radiogroup" aria-label="Profile"/.test(phone), "a phone: the Puzzles | Arcade switch");
  check(/aria-checked="true"[^>]*data-profile-option="puzzles"/.test(phone), "…on Puzzles");
  const remembered = html(progress, BRAIN_MEDIANS.medians, { chosen: "arcade" });
  check(remembered.includes('data-brain-profile="arcade"') && !remembered.includes('data-brain-profile="puzzles"'), "the remembered side shows");
  check(html(progress, BRAIN_MEDIANS.medians, { layout: "tablet" }).includes('data-profiles="switch"'), "a tablet: the switch too");
  const arcadeOnly = html(view({ hover: { classic: best(140) }, breaker: { classic: best(120) } }), {});
  check(arcadeOnly.includes('data-brain-profile="arcade"'), "nothing scored on Puzzles, something on Arcade: Arcade first");
  check(firstProfileSide(null, { puzzles: [], arcade: [] }) === "puzzles", "nothing anywhere: Puzzles");

  // A computer: both side by side, no switch, never one combined radar.
  const desk = html(progress, BRAIN_MEDIANS.medians, { layout: "desktop" });
  check(desk.includes('data-profiles="both"') && desk.includes('data-brain-profile="puzzles"') && desk.includes('data-brain-profile="arcade"'), "a computer: both profiles");
  check(!desk.includes("data-profile-option"), "a computer: no switch");
  check(count(desk, /data-brain-radar/g) === 2, "two radars, never one combined");
  const radarLabels = (h: string, side: string) => {
    const part = h.slice(h.indexOf(`data-brain-profile="${side}"`));
    const svg = part.slice(part.indexOf("<svg"), part.indexOf("</svg>"));
    return [...svg.matchAll(/data-brain-label="([a-z]+)"/g)].map((m) => m[1]);
  };
  check(radarLabels(desk, "puzzles").join() === puzzleIds.join(), "the Brain profile's radar: the six puzzle categories");
  check(radarLabels(desk, "arcade").join() === arcadeIds.join(), "the Game profile's radar: the six arcade groups");

  // The puzzle side (every category scored, every median).
  check(count(phone, /data-brain-row="/g) === 6 && count(phone, /data-brain-dot="/g) === 6, "Brain profile: six bars, six points");
  check(/data-brain-shape="6"/.test(phone), "…the shape through all six");
  check(phone.includes("data-brain-median-line") && !phone.includes("data-brain-median-mark"), "every median: one dashed closed line");
  check(count(phone, /class="yu-brain-tick"/g) === 6, "a tick on every bar");
  check(phone.includes("You and the UK median") && phone.includes("Shape: you. Dashed: the UK median."), "the caption and the key");
  const order = [...phone.matchAll(/data-brain-row="([a-z]+)"/g)].map((m) => m[1]);
  check(order.join() === "logic,pattern,word,attention,number,speed", `bars best first (${order.join()})`);
  check(/data-brain-row="logic"[^>]*data-brain-score="168"[^>]*data-brain-median="131"/.test(phone), "Logic's bar holds 168 and 131");
  check(/aria-label="Logic 168, UK median 131"/.test(phone), "Logic's bar reads as one line");
  check(/role="img" aria-label="Brain profile: your score in each family against the UK median"/.test(phone), "the radar is one labelled picture");

  // The arcade side: Retro, Cards & Board and Action scored, Strategy (one game), Sports and Joulz (none) still to show.
  const game = html(progress, BRAIN_MEDIANS.medians, { chosen: "arcade" });
  check(count(game, /data-brain-row="/g) === 6 && count(game, /data-brain-dot="/g) === 3, "Game profile: six bars, three points");
  check(/data-brain-shape="3"/.test(game), "…the shape through the three scored families only");
  const shape = /class="yu-radar-you" points="([^"]+)"/.exec(game)?.[1] ?? "";
  check(shape.split(" ").length === 3 && !shape.split(" ").includes("150.0,150.0"), "no point pulled to the centre (Joe, 5 Dec 2026)");
  check(count(game, /<text[^>]*data-off=""[^>]*data-brain-label=/g) === 3, "the three unscored labels faint");
  check(count(game, /<line class="yu-radar-grid" data-off=""/g) === 3, "…and their spokes");
  check(count(game, /Play 2 to show/g) === 3, "Play 2 to show, three times");
  check([...game.matchAll(/data-brain-row="([a-z]+)"/g)].map((m) => m[1]).slice(-3).join() === "sports,strategy,joulz", "families still to show last, in the shelves' order");
  check(/role="img" aria-label="Game profile: your score/.test(game), "the Game profile's own label");
  const two = html(view({ hover: { classic: best(140) }, breaker: { classic: best(120) }, skyline: { classic: best(100) }, ricochet: { classic: best(90) } }), {}, { chosen: "arcade" });
  check(/data-brain-shape="2"/.test(two) && count(two, /data-brain-dot="/g) === 2, "two families scored: a line between them");
  const one = html(view({ hover: { classic: best(140) }, breaker: { classic: best(120) } }), {}, { chosen: "arcade" });
  check(!one.includes("yu-radar-you") && count(one, /data-brain-dot="/g) === 1, "one family scored: its point alone");
  const none0 = html(view({ hover: { classic: best(140) }, breaker: { classic: best(120) } }), {}, { chosen: "puzzles" });
  check(!none0.includes("data-brain-dot") && none0.includes("Play 2 games in a family to start your brain profile."), "a side with nothing scored: faint axes and a line saying how to start");

  const some = html(progress, BRAIN_MEDIANS_SOME.medians, { chosen: "arcade" });
  check(!some.includes("data-brain-median-line") && count(some, /data-brain-median-mark="/g) === 3, "some medians: a dashed mark on each spoke that has one");
  const none = html(progress, {});
  check(!none.includes("data-brain-median") && !none.includes("yu-brain-tick") && !none.includes("You and the UK median"), "no medians: no line, marks, ticks or caption");
  check(none.includes(`once ${BRAIN_MEDIAN_MIN_PLAYERS} players have played a family`), "no medians: the key says when they come");
  check(!/[#]([0-9a-f]{3}){1,2}\b/i.test(desk.replace(/&#x27;|&#39;/g, "")), "no colour in the markup (the family colours are tokens in you.css)");

  // The device remembers the choice.
  const store = new Map<string, string>();
  (globalThis as { window?: unknown }).window = { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) } };
  check(rememberedProfileSide() === null, "nothing remembered at first");
  rememberProfileSide("arcade");
  check(store.get(PROFILE_SIDE_KEY) === "arcade" && rememberedProfileSide() === "arcade", `the choice kept as ${PROFILE_SIDE_KEY}`);
  store.set(PROFILE_SIDE_KEY, "nonsense");
  check(rememberedProfileSide() === null, "anything else read as nothing");
  delete (globalThis as { window?: unknown }).window;
});

/* ------------------------------------------------------------------ 3. wiring */
await section("wiring", () => {
  const profile = read("src/routes/profile.tsx");
  const at = (s: string) => profile.indexOf(s);
  check(at("<YouBadges />") > 0 && at("<YouBadges />") < at("<YouStars />") && /view === "profiles" \? \(\s*<>\s*<BrainProfile \/>/.test(profile), "You: badges, stars by game; the brain profile behind Your record");
  const vite = read("vite.config.ts");
  const task = read("src/lib/you/tasks/brainProfileTask.server.ts");
  const migration = read("supabase/migrations/20261205120000_brain_profile.sql");
  check(/BRAIN_PROFILE_TASKS = \{[\s\S]*?"you:brain-profile"[\s\S]*?"23 \* \* \* \*": \["you:brain-profile"\]/.test(vite), "vite.config: the task on 23 * * * *");
  check(/withTasks\([^;]*BRAIN_PROFILE_TASKS\)/.test(vite), "vite.config: the set is merged in");
  check(task.includes(`"you:brain-profile": "23 * * * *"`), "BRAIN_PROFILE_CRONS: the same schedule");
  check(migration.includes(`cron.schedule('brain-profile-refresh', '23 * * * *', 'SELECT public.brain_profile_refresh()')`), "pg_cron: the same minute");
  const crons = new Set([...vite.matchAll(/^\s*"([0-9*/, -]+ [0-9*/, -]+ [0-9*/, -]+ [0-9*/, -]+ [0-9*/, -]+)": \[/gm)].map((m) => m[1]));
  check(crons.size <= 5, `Cloudflare's free plan: at most 5 Cron Triggers (${crons.size})`);
  check(migration.includes("HAVING count(*) >= 2") && migration.includes("interval '30 days'"), "the migration's two games and 30 days match the rules");
  check(read("scripts/safe-area-harness.tsx").includes("brainMediansFn: async () =>"), "the screen harness stands in the medians");
  const fns = read("src/lib/you/brainProfile.functions.ts");
  check(fns.includes("requireSupabaseAuth") && fns.includes("BRAIN_PROFILE_LIMIT") && !/\.validator\(|inputValidator/.test(fns), "the read: signed in, rate limited, takes no input");
});

/* ------------------------------------------------------------------ 4. the database */
if (!postgresBin()) {
  if (process.env["CI"]) {
    console.log(`brain-profile-check: ${passes} passed, 1 failed\n  FAIL no PostgreSQL binaries on the CI runner\nFAIL`);
    process.exit(1);
  }
  console.log("  NOTE no PostgreSQL binaries found: the database part not run (CI runs it)");
} else {
  let db: LocalDb | null = null;
  let rest: RestServer | null = null;
  try {
    db = startLocalDb("brain-profile-check-");
    check(db.failed === null, `all migrations apply in order${db.failed ? ` (${db.failed.file}: ${db.failed.error})` : ""}`);
    rest = await startRestServer(db.socketDir);
    process.env["SUPABASE_URL"] = rest.url;
    process.env["SUPABASE_PUBLISHABLE_KEY"] = ANON_KEY;
    process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
    await installServerFnPlugin();
    await databaseChecks(db);
  } catch (err) {
    check(false, `harness: ${err instanceof Error ? err.message : String(err)}`);
  } finally {
    await rest?.stop();
    db?.stop();
  }
}

console.log(`brain-profile-check: ${passes} passed, ${failures.length} failed`);
for (const f of failures) console.log(`  FAIL ${f}`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS brain-profile-check: families, scores and the 20-player line; the radar and bars; the wiring; the hourly snapshot on PostgreSQL, its read and its task");
process.exit(0);

async function databaseChecks(db: LocalDb) {
  const q = (sql: string) => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out.trim();
  };
  const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const users: number[] = [];
  const user = (n: number) => {
    users.push(n);
    q(`INSERT INTO auth.users (id, is_anonymous, email) VALUES ('${uid(n)}', true, NULL)`);
    return uid(n);
  };
  const bests = (id: string, level: string, list: [string, number][]) =>
    q(`INSERT INTO public.practice_progress (user_id, game_id, level, best_score) VALUES ${list.map(([g, s]) => `('${id}', '${g}', '${level}', ${s})`).join(", ")}`);
  const playOn = (id: string, game: string, daysAgo: number, counted = true) =>
    q(`INSERT INTO public.practice_plays (user_id, game_id, score, level, created_at, progress_counted_at)
       VALUES ('${id}', '${game}', 100, 'classic', now() - interval '${daysAgo} days', ${counted ? "now()" : "NULL"})`);

  // Logic: 21 players at 101…121 (sudoku and tower), each with a counted Normal run this week: median 111.
  for (let i = 1; i <= 21; i++) {
    const id = user(i);
    bests(id, "classic", [["sudoku", 100 + i], ["tower", 100 + i]]);
    playOn(id, "sudoku", 2);
  }
  // Five more Logic players at 200 who must not count: last run 40 days ago, a run never counted, one game only, Hard
  // and Expert only, and a retired game making up the second (slice, sent in the map to prove the SQL drops it too).
  const stale = user(40);
  bests(stale, "classic", [["sudoku", 200], ["tower", 200]]);
  playOn(stale, "sudoku", 40);
  const uncounted = user(41);
  bests(uncounted, "classic", [["sudoku", 200], ["tower", 200]]);
  playOn(uncounted, "sudoku", 1, false);
  const single = user(42);
  bests(single, "classic", [["sudoku", 200]]);
  playOn(single, "sudoku", 1);
  const hard = user(43);
  bests(hard, "hard", [["sudoku", 200], ["tower", 200]]);
  bests(hard, "expert", [["tubes", 200]]);
  playOn(hard, "sudoku", 1);
  const retired = user(44);
  bests(retired, "classic", [["sudoku", 200], ["slice", 200]]);
  playOn(retired, "sudoku", 1);
  // Cards & Board: five players (a median, never shown).
  for (let i = 50; i < 55; i++) {
    const id = user(i);
    bests(id, "classic", [["mahjong", 140], ["freecell", 120]]);
    playOn(id, "freecell", 3);
  }
  // A Logic player active only in Word: their Logic bests don't count towards Logic's median.
  const elsewhere = user(60);
  bests(elsewhere, "classic", [["sudoku", 200], ["tower", 200], ["wordsmith", 150]]);
  playOn(elsewhere, "wordsmith", 1);

  const map = brainFamilyMap();
  const refresh = (families: Record<string, string> | null) =>
    JSON.parse(q(`SET ROLE service_role; SELECT public.brain_profile_refresh(${families ? `'${JSON.stringify(families)}'::jsonb` : "NULL"})::text`).split("\n").at(-1)!) as Record<string, unknown>;
  const medians = () =>
    Object.fromEntries(
      q(`SELECT family || '=' || coalesce(median::text, '-') || '/' || players FROM public.brain_profile_medians ORDER BY family`)
        .split("\n")
        .filter(Boolean)
        .map((l) => l.split("=") as [string, string]),
    );

  const first = refresh({ ...map, slice: "logic" });
  check(first["ran"] === true && first["families"] === new Set(Object.values(map)).size, `the refresh runs and writes a row a family (${JSON.stringify(first)})`);
  let m = medians();
  check(m["logic"] === "111.0/21", `Logic's median: the 21 who count (111.0/21, got ${m["logic"]})`);
  check(m["cards"] === "130.0/5", `Cards & Board: 5 players stored (130.0/5, got ${m["cards"]})`);
  check(m["word"] === "-/0" && m["sports"] === "-/0", "a family nobody qualifies in: no median, 0 players");
  check(q(`SELECT count(*) FROM public.brain_family_games WHERE game_id = 'slice'`) === "1", "the mirror holds what the map sent");

  const again = refresh(map);
  check(again["ran"] === true && medians()["logic"] === "111.0/21", "the same data, the same medians (a second run)");
  check(q(`SELECT count(*) FROM public.brain_family_games WHERE game_id = 'slice'`) === "0", "a game left out of the map leaves the mirror");
  check(q(`SELECT count(*) FROM public.brain_family_games`) === String(Object.keys(map).length), "the mirror: exactly the map");

  const noWord = Object.fromEntries(Object.entries(map).filter(([, f]) => f !== "word"));
  refresh(noWord);
  check(!("word" in medians()), "a family gone from the map: its row goes");
  const bare = refresh(null);
  check(bare["ran"] === true && !("word" in medians()) && medians()["logic"] === "111.0/21", "no map (pg_cron): the mirror as it stands");
  refresh(map);
  check("word" in medians(), "the family back with the map");

  // One run at a time: another session holding the lock makes a run do nothing.
  const holder = Bun.spawn(
    [join(postgresBin()!, "psql"), "-h", db.socketDir, "-U", "postgres", "-d", "postgres", "-X", "-q", "-c",
      "SELECT pg_advisory_lock(hashtext('joulz-brain-profile-refresh')); SELECT pg_sleep(4);"],
    { stdout: "ignore", stderr: "ignore" },
  );
  await Bun.sleep(1200);
  const locked = refresh(map);
  check(locked["ran"] === false, "a run finding the lock taken does nothing");
  await holder.exited;
  check(refresh(map)["ran"] === true, "…and the next run goes ahead");

  // Who can reach what.
  for (const role of ["anon", "authenticated"]) {
    for (const table of ["brain_family_games", "brain_profile_medians"]) {
      check(!db.psql(`SET ROLE ${role}; SELECT count(*) FROM public.${table};`).ok, `${role} can't read ${table}`);
      check(!db.psql(`SET ROLE ${role}; INSERT INTO public.${table} (family) VALUES ('x');`).ok, `${role} can't write ${table}`);
    }
    check(!db.psql(`SET ROLE ${role}; SELECT public.brain_profile_refresh(NULL);`).ok, `${role} can't run the refresh`);
  }
  check(db.psql(`SET ROLE service_role; SELECT count(*) FROM public.brain_profile_medians;`).ok, "the service role reads the snapshot");
  check(!db.psql(`SET ROLE service_role; UPDATE public.brain_profile_medians SET median = 1;`).ok, "the service role writes only through the refresh");

  // The real read, through the server function: only medians with 20 or more players.
  const fns = await import("../src/lib/you/brainProfile.functions");
  const answer = (await callServerFn(fns.brainMediansFn, {}, userToken(uid(1)))) as { medians: Record<string, number>; refreshedAt: string | null };
  check(JSON.stringify(answer.medians) === JSON.stringify({ logic: 111 }), `the read: Logic alone (got ${JSON.stringify(answer.medians)})`);
  check(typeof answer.refreshedAt === "string" && !Number.isNaN(Date.parse(answer.refreshedAt)), "the read: the snapshot's time");
  check(Object.keys(answer).sort().join() === "medians,refreshedAt", "the read carries nothing else (no player, no counts)");

  // The real task: sends today's map and refreshes.
  q(`DELETE FROM public.brain_family_games WHERE game_id = 'sudoku'`);
  const { runBrainProfileTask } = await import("../src/lib/you/tasks/brainProfileTask.server");
  const ran = (await runBrainProfileTask()).result as { ok: boolean };
  check(ran.ok === true, "the Cron Trigger's task runs");
  check(q(`SELECT family FROM public.brain_family_games WHERE game_id = 'sudoku'`) === "logic", "…and brings the mirror back into step");
  check(medians()["logic"] === "111.0/21", "…with the same medians");
}
