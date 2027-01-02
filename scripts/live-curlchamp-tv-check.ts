/**
 * live-curlchamp-tv-check (docs/live/server-plan.md section 21): a live Curl Champ on the room's TV, on the app's own TV screen in Chromium. The live
 * server runs in the page (live-curlchamp-tv-harness.tsx) and the page's clock a few times as fast as life.
 *
 *  - The TV is told of the game, and the match takes the place of its usual screen: whose stone it is, the shot clock, the sheet.
 *  - An end that is counted is said, lights its player and is added to their total; then the result, from the stored match.
 *  - Nothing runs out of its place, the longest names too; no page error; the TV only ever says hello.
 *
 *   bun scripts/live-curlchamp-tv-check.ts [--shots=<folder>]
 */
import { mkdirSync } from "node:fs";
import { chromium, type Page } from "playwright";
import { TV_GAMES, TV_RESULTS } from "../src/lib/live/match/tvGames";
import type { TvView } from "../src/lib/tv/tv";
import { buildTvView } from "../src/lib/tv/tv.server";
import { chromiumPath } from "./arcade-viewport-lib";
import { CLOCK, CURL_KEY, liveCurl } from "./live-curlchamp-bench";
import { curlPlan } from "./live-curlchamp-plans";
import type { TvBench, TvScene } from "./live-curlchamp-tv-harness";
import { checker, same } from "./live-field-prove";
import { startBench } from "./live-rally-bench";

const check = checker("live-curlchamp-tv-check");
const shots = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
if (shots) mkdirSync(shots, { recursive: true });
const SEED = 77;
const iso = (ms: number) => new Date(ms).toISOString();
const viewOf = (names: readonly string[], phase = "puzzle"): TvView => {
  const seats = names.map((name, i) => ({ id: `p${i + 1}`, duel_id: "d", player_slot: i + 1, display_name: name, user_id: `u${i + 1}`, public_id: `x${i + 1}`, status: "active", joined_at: iso(0), last_seen_at: iso(Date.now()), colour: i ? 10 : 27, icon: null, submitted_round: 0, ready_round: 0, intro_ready_round: 0 }));
  const puzzle = liveCurl(SEED);
  return buildTvView({ id: "d0000000-0000-4000-8000-000000000001", room_code: "ZK4P", status: "in_progress", current_round: 5, round_count: 6, phase, phase_started_at: iso(Date.now()), disbanded_at: null, round_order: Array(6).fill("curling"), puzzles_public: Array(6).fill(puzzle), selected_categories: [] } as never, seats as never, [] as never, Date.now(), false);
};
check(same(viewOf(["Priya", "Sam"]).versus, { game: "curlchamp", rev: 2 }) && !("versus" in viewOf(["Priya", "Sam"], "standings")), "a live round names its game to the TV while it is played, and not after");
check(CURL_KEY in TV_GAMES && CURL_KEY in TV_RESULTS, "and the TV has a picture of it and of its result");

const look = (avatarId: string, colour: number) => ({ avatarId, colour, gem: null, cardArt: "card-art.joulz-navy", frame: "frame.plain", nameColour: null, badges: [], title: "rookie" });
const cards = { 1: { card: look("flightpath", 27), playerNumber: 42, tier: null }, 2: { card: look("captain-joulz", 10), playerNumber: 44, tier: null } } as never;
const bench = await startBench("live-curlchamp-tv-harness.tsx");
const browser = await chromium.launch({ executablePath: chromiumPath() });
const fits = (page: Page) => page.evaluate(() => {
  const all = [...document.querySelectorAll<HTMLElement>("[data-tv-layer]:not([data-tv-leaving]) .tvv :is(.tvv-head > *, .tvv-total, .tvv-up, .tvv-name, .tvv-line, .tvv-disc, .tvv-title, .tvv-points, .tvv-key)")];
  return all.filter((n) => {
    const r = n.getBoundingClientRect();
    return r.width > 0 && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || n.scrollWidth > n.clientWidth + 2 || (n.textContent !== "" && parseFloat(getComputedStyle(n).fontSize) < 28 && !n.matches(".tv-wordmark, .tvv-disc")));
  }).map((n) => `${n.className || n.tagName}: ${n.textContent}`);
});

async function match(names: readonly [string, string], size: { width: number; height: number }, totals: [number, number]): Promise<void> {
  const at = `${size.width} x ${size.height}`;
  const view: TvView = { ...viewOf(names), standings: names.map((name, i) => ({ slot: i + 1, name, total: totals[i]!, position: i + 1 })), standingsThrough: 4 };
  // Sam is nearer at the start and has the last stone of the first end, which comes to one; Priya's two win the second.
  const scene: TvScene = { seed: SEED, plan: curlPlan(SEED, [-1, 2], { opener: 1 }), view, cards };
  const context = await browser.newContext({ viewport: size, deviceScaleFactor: 1 });
  const errors: string[] = [];
  await context.addInitScript(CLOCK);
  await context.addInitScript((s) => void ((window as unknown as { __tv: object }).__tv = { scene: s }), scene as never);
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${bench.origin}/safe-area.html`);
  const speed = (n: number) => page.evaluate((to) => (window as unknown as { __speed(n: number): void }).__speed(to), n);
  const state = () => page.evaluate(() => {
    const b = (window as unknown as { __tv: TvBench }).__tv;
    const q = (s: string) => document.querySelector(`[data-tv-layer]:not([data-tv-leaving]) ${s}`);
    const sums = [...document.querySelectorAll("[data-tv-layer]:not([data-tv-leaving]) .tvv-total")].map((n) => Number(n.textContent));
    return { tick: b.tick, sent: b.sent, match: !!q("[data-tv-versus]"), result: !!q("[data-tv-versus-result]"), line: q("[data-tv-line]")?.textContent ?? "", clock: q("[data-tv-clock]")?.textContent ?? "", won: !!q("[data-won]"), totals: sums, text: q("[data-tv-versus-result]")?.textContent ?? "" };
  });
  type Now = Awaited<ReturnType<typeof state>>;
  const cut: string[] = [];
  let shown = 0;
  const until = async (test: (s: Now) => boolean, name: string): Promise<Now> => {
    const end = Date.now() + 70_000;
    await speed(4);
    let s = await state();
    while (!test(s) && Date.now() < end) {
      await page.waitForTimeout(30);
      s = await state();
    }
    await speed(0.05);
    cut.push(...(await fits(page)));
    if (shots) await page.screenshot({ path: `${shots}/${size.width}-${++shown}-${name}.png` });
    return s;
  };
  const [a, b] = names;
  const first = await until((s) => s.match && s.clock !== "" && s.tick > 120, "first");
  check(first.match && first.line === "One stone each: the nearest picks the order" && /^0:\d\d$/.test(first.clock) && same(first.totals, totals), `${at}: the match takes the usual screen's place (${first.line}, ${first.clock})`);
  const stone = await until((s) => s.line === `${a}’s first stone`, "stone");
  check(stone.line === `${a}’s first stone`, `${at}: whose stone it is (${stone.line}, ${stone.clock})`);
  const end = await until((s) => s.won, "end");
  check(end.won && end.line === `${b} scores one` && same(end.totals, [totals[0], totals[1] + 40]), `${at}: an end counted is said, lights its player and is added to their total (${end.line}; ${end.totals.join(" and ")})`);
  const done = await until((s) => s.result, "over");
  await speed(1);
  await page.waitForTimeout(1_000);
  cut.push(...(await fits(page)));
  if (shots) await page.screenshot({ path: `${shots}/${size.width}-${++shown}-result.png` });
  const last = await state();
  check(done.result && last.text.includes(`${a} wins`) && /2–1/.test(last.text) && same([...last.totals].sort((x, y) => x - y), [totals[0] + 80, totals[1] + 40].sort((x, y) => x - y)), `${at}: its result: ${last.text.replace(/\s+/g, " ").slice(0, 160)}`);
  check(cut.length === 0, `${at}: nothing runs out of its place (${[...new Set(cut)].slice(0, 3).join(" | ") || "all fits"})`);
  check(errors.length === 0 && last.sent.every((m) => m === "hello"), `${at}: no page error, and the TV only ever said hello (${errors[0] ?? "none"})`);
  await context.close();
}
try {
  await Promise.all([match(["Priya", "Sam"], { width: 1920, height: 1080 }, [503, 481]), match(["Maximilianaxxxxx", "Wwwwwwwwwwwwwwww"], { width: 1280, height: 720 }, [4527, 4329])]);
} finally {
  await browser.close();
  await bench.close();
}
check.report();
process.exit(0);
