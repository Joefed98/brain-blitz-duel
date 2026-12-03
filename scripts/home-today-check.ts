/**
 * home-today-check (stage 10 PR 10.1, 3 Dec 2026; docs/stage10-tab-pages/README.md): Home's today's three.
 *
 *   1. The rules (src/lib/home/todayThree.ts): the three cards in their fixed order, each Daily's line and tick in
 *      every state, the Featured card's line, the flame (lit once a Daily counts today, outlined while the streak is
 *      alive, none without one; the Featured game never lights it), and a stored answer ticking only today's game.
 *   2. The wiring: Home draws the three in the Daily slot with the streak and the Featured game; the top line no
 *      longer carries the streak (shown once, on the Today line); each card keeps the dailies' gradient and glow, and
 *      the Daily Puzzle card's art is the jigsaw.
 *   3. The server read, live (scripts/server-fn-harness.ts on a local PostgreSQL with every migration applied):
 *      featuredTodayFn answers today's game of the day and the UK day, and ticks only on a counted play of that game
 *      today by the caller (never another game, yesterday, an intro example, a flagged run or another player's play);
 *      a caller with no session is refused. Needs the PostgreSQL 16 binaries: fails on CI without them, a NOTE locally.
 *
 *   bun scripts/home-today-check.ts
 */
import { readFileSync } from "node:fs";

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
import { featuredCard, featuredPlayedNow, streakFlame, streakLabel, TODAY_ORDER, todayCards } from "../src/lib/home/todayThree";
import { gameOfTheDay } from "../src/lib/duel/gameOfTheDay";
import { ukDayKey, ukDayWindow, type DailyStatus } from "../src/lib/duel/daily";

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}

const status = (puzzle: DailyStatus["puzzle"], arcade: DailyStatus["arcade"]): DailyStatus => ({ available: true, day: "2026-12-03", closesAt: 0, puzzle, arcade });

// ------------------------------------------------------------------ 1. the rules
{
  check(TODAY_ORDER.join(",") === "puzzle,arcade,featured", "the order is Daily Puzzle, Daily Arcade, Featured");
  const cards = todayCards(status({ state: "done", total: 742, rank: 3, count: 40 }, { state: "continue", roundsDone: 1 }), { name: "Cue Ball", best: 168, playedToday: false });
  check(cards.map((c) => c.kind).join(",") === "puzzle,arcade,featured", "todayCards keeps the order");
  check(cards[0]!.title === "Daily Puzzle" && cards[0]!.line === "742" && cards[0]!.done && cards[0]!.action === "Results", "a played Daily: its score, ticked, opens its results");
  check(cards[1]!.title === "Daily Arcade" && cards[1]!.line === "1 of 3 played" && !cards[1]!.done && cards[1]!.action === "Continue", "a Daily mid-way: how far through, no tick, Continue");
  const fresh = todayCards(status({ state: "play" }, { state: "play" }), { name: "Cue Ball", best: null, playedToday: false });
  check(fresh[0]!.line === "6 rounds" && fresh[1]!.line === "3 rounds" && fresh.every((c) => !c.done), "unplayed Dailies: their rounds, no ticks");
  check(cards[2]!.title === "Cue Ball" && cards[2]!.line === "Best 168" && !cards[2]!.done, "Featured shows the game and its best");
  check(fresh[2]!.line === "Game of the day", "Featured with no best: Game of the day");
  const played = featuredCard("Cue Ball", 168, true);
  check(played.line === "Played today" && played.done, "Featured played today: ticked");
  check(todayCards(status({ state: "done", total: 1234, rank: null, count: null }, { state: "play" }), { name: "x", best: 1500, playedToday: false })[0]!.line === "1,234", "scores use UK digit grouping");

  check(streakFlame(0, status({ state: "done", total: 1, rank: null, count: null }, { state: "play" })) === "none", "no streak: no flame");
  check(streakFlame(4, status({ state: "play" }, { state: "play" })) === "alive", "a streak with today unplayed: outlined");
  check(streakFlame(4, status({ state: "continue", roundsDone: 2 }, { state: "play" })) === "alive", "a Daily mid-way doesn't light it");
  check(streakFlame(4, status({ state: "play" }, { state: "done", total: 512, rank: null, count: null })) === "lit", "either Daily done lights it");
  check(streakLabel(1, "lit") === "Daily streak: 1 day, today played" && /4 days, play today/.test(streakLabel(4, "alive")), "the flame's accessible names");

  const answer = { day: "2026-12-03", type: "pool" as const, played: true };
  check(featuredPlayedNow(answer, "2026-12-03", "pool"), "a stored answer ticks today's game");
  check(!featuredPlayedNow(answer, "2026-12-04", "pool"), "yesterday's answer never ticks today");
  check(!featuredPlayedNow(answer, "2026-12-03", "sudoku"), "an answer about another game never ticks");
  check(!featuredPlayedNow({ ...answer, played: false }, "2026-12-03", "pool") && !featuredPlayedNow(null, "2026-12-03", "pool"), "no play, or no answer: no tick");
}

// ------------------------------------------------------------------ 2. the wiring
{
  const home = readFileSync("src/routes/index.tsx", "utf8");
  const sections = readFileSync("src/components/home/HomeSections.tsx", "utf8");
  const css = readFileSync("src/polish-layout/home-play.css", "utf8");
  const art = readFileSync("scripts/home-art.ts", "utf8");
  check(/<PlaySlot id="daily"[^>]*>\s*<DailyHero[\s\S]*?streak=\{streakNow\}[\s\S]*?featured=\{\{\s*type: featured\?\.type/.test(home), "Home draws the three in the Daily slot with the streak and the Featured game");
  check(!/data-hp-streak/.test(home) && !/name="streak"/.test(home), "the top line no longer carries the streak");
  check(/setFeatured\(\{ day: ukDayKey\(Date\.now\(\)\), type: gameOfTheDayAt\(Date\.now\(\)\) \}\)/.test(home), "Featured is the game of the day, read on the phone after the first render");
  check(/data-hp-streak=\{streak\}/.test(sections) && /data-hp-flame=\{flame\}/.test(sections), "the flame sits on the Today line");
  const order = ["card={puzzle!}", "card={arcade!}", "card={feature!}"].map((k) => sections.indexOf(k));
  check(order.every((i) => i > 0) && order[0]! < order[1]! && order[1]! < order[2]!, "the cards are drawn in order");
  check(/openGame\(router, featured\.type\)/.test(sections), "Featured opens its game's page");
  check(/\.hp-daily \{[\s\S]*?radial-gradient\(90% 70% at 100% 100%, color-mix\(in srgb, var\(--hp-light\) 22%/.test(css), "each card keeps the dailies' gradient");
  check(/\.hp-daily \{[\s\S]*?box-shadow: inset 0 0 0 1px color-mix\(in srgb, var\(--hp-light\) 35%/.test(css), "each card keeps the dailies' glowing edge");
  check(/\.hp-daily\[data-hp-daily="arcade"\] \{\s*--hp-light: var\(--jz-cyan\);/.test(css), "Daily Arcade glows cyan");
  check(/var\(--group-\$\{group\}\)/.test(sections) && /var\(--category-\$\{puzzleInfo\(type\)\.category\}\)/.test(sections), "Featured glows in its game's category or group colour");
  check(/grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/.test(css), "three equal columns");
  check(/dailyPuzzle: \{ src: "key-jigsaw"/.test(art), "the Daily Puzzle card's art is the jigsaw");
}

// ------------------------------------------------------------------ 3. the server read, live
const env = { url: process.env["SUPABASE_URL"], anon: process.env["SUPABASE_PUBLISHABLE_KEY"], service: process.env["SUPABASE_SERVICE_ROLE_KEY"] };
function restore(): void {
  for (const [k, v] of [["SUPABASE_URL", env.url], ["SUPABASE_PUBLISHABLE_KEY", env.anon], ["SUPABASE_SERVICE_ROLE_KEY", env.service]] as const) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
}

function finish(): never {
  restore();
  console.log(`home-today-check: ${passes} passed, ${failures.length} failed`);
  if (failures.length) console.log("FAIL");
  process.exit(failures.length ? 1 : 0);
}

if (!postgresBin()) {
  if (process.env["CI"]) {
    failures.push("no PostgreSQL binaries on the CI runner");
    console.log("  FAIL no PostgreSQL binaries on the CI runner");
  } else console.log("  NOTE no PostgreSQL binaries found: the database part not run (CI runs it)");
  finish();
}

const ME = "00000000-0000-4000-8000-0000000a0001";
const OTHER = "00000000-0000-4000-8000-0000000a0002";
let db: LocalDb | null = null;
let rest: RestServer | null = null;
try {
  db = startLocalDb("home-today-check-");
  check(db.failed === null, `all migrations apply in order${db.failed ? ` (${db.failed.file}: ${db.failed.error})` : ""}`);
  rest = await startRestServer(db.socketDir);
  process.env["SUPABASE_URL"] = rest.url;
  process.env["SUPABASE_PUBLISHABLE_KEY"] = ANON_KEY;
  process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
  db.psql(`INSERT INTO auth.users (id, is_anonymous, email) VALUES ('${ME}', true, NULL), ('${OTHER}', true, NULL)`);
  await installServerFnPlugin();
  const { featuredTodayFn } = await import("../src/lib/home/featuredToday.functions");

  const day = ukDayKey(Date.now());
  const type = gameOfTheDay(day)!;
  const other = type === "sudoku" ? "unblock" : "sudoku";
  const opens = ukDayWindow(day).opensAt;
  const at = (ms: number) => `'${new Date(ms).toISOString()}'`;
  const play = (user: string, game: string, when: number, extra = "") =>
    db!.psql(`INSERT INTO public.practice_plays (user_id, game_id, score, created_at${extra ? ", " + extra.split("=")[0] : ""}) VALUES ('${user}', '${game}', 150, ${at(when)}${extra ? ", " + extra.split("=")[1] : ""})`);
  const ask = () => callServerFn<{ day: string; type: string; played: boolean } | null>(featuredTodayFn, undefined, userToken(ME));

  const first = await ask();
  check(!!first && first.day === day && first.type === type && first.played === false, `no play yet: today's game (${type}) on ${day}, not played (${JSON.stringify(first)})`);

  play(ME, type, opens - 60_000);
  play(ME, other, opens + 60_000);
  play(ME, type, opens + 60_000, "example=true");
  play(ME, type, opens + 60_000, "flagged=true");
  play(OTHER, type, opens + 60_000);
  check((await ask())?.played === false, "never yesterday's play, another game, an intro example, a flagged run or another player's play");

  play(ME, type, opens + 120_000);
  check((await ask())?.played === true, "a counted play of today's game today ticks it");

  let refused = false;
  try {
    await callServerFn(featuredTodayFn, undefined, null);
  } catch {
    refused = true;
  }
  check(refused, "a caller with no session is refused");
  const count = db.psql(`SELECT count(*) FROM public.practice_plays`).out.match(/\d+/)?.[0];
  check(count === "6", `the read writes no play (${count} rows, the six inserted)`);
} catch (err) {
  check(false, `harness: ${err instanceof Error ? err.message : String(err)}`);
} finally {
  await rest?.stop();
  db?.stop();
}
finish();
