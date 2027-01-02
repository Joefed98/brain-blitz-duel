/**
 * live-blockzone-tv-check (docs/live/server-plan.md section 21; docs/live/games/blockzone.md): a live Blockzone on the room's TV. That a
 * TV draws only what happened, whatever its clock and its line, is live-tv-match-check's for every live game.
 *
 *  1. A live Blockzone names itself to the TV; an ordinary one doesn't.
 *  2. The real TV screen in Chromium: both wells, rows on their way said and landed, a player gone quiet, a full well and the
 *     result. It sends nothing but hello, and nothing runs out of its place, with long names too.
 *
 * Matches run at three times their speed.   bun scripts/live-blockzone-tv-check.ts [--shots=<folder>]
 */
import { mkdirSync } from "node:fs";
import { chromium, type Page } from "playwright";
import type { PuzzleData } from "../src/lib/duel/types";
import type { TvView } from "../src/lib/tv/tv";
import { buildTvView } from "../src/lib/tv/tv.server";
import { chromiumPath, puzzleFor } from "./arcade-viewport-lib";
import { liveBlockzone } from "./live-blockzone-page";
import type { TvBench, TvScene } from "./live-blockzone-tv-harness";
import { checker, same } from "./live-field-prove";
import { pageClock } from "./live-page-clock";
import { startBench } from "./live-rally-bench";

const check = checker("live-blockzone-tv-check");
const shots = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
if (shots) mkdirSync(shots, { recursive: true });

const iso = (ms: number) => new Date(ms).toISOString();
const seats = ["Priya", "Sam"].map((name, i) => ({ id: `p${i + 1}`, duel_id: "d", player_slot: i + 1, display_name: name, user_id: `u${i + 1}`, public_id: `x${i + 1}`, status: "active", joined_at: iso(0), last_seen_at: iso(Date.now()), colour: i ? 10 : 27, icon: null, submitted_round: 0, ready_round: 0, intro_ready_round: 0 }));
const viewOf = (puzzle: PuzzleData): TvView =>
  buildTvView({ id: "d0000000-0000-4000-8000-000000000001", room_code: "ZK4P", status: "in_progress", current_round: 5, round_count: 6, phase: "puzzle", phase_started_at: iso(Date.now()), disbanded_at: null, round_order: Array(6).fill("blockfall"), puzzles_public: Array(6).fill(puzzle), selected_categories: [] } as never, seats as never, [] as never, Date.now(), false);
check(same(viewOf(liveBlockzone(7)).versus, { game: "blockzonelive", rev: 2 }) && !("versus" in viewOf(puzzleFor("blockfall"))), "a live Blockzone names itself to the TV, and an ordinary one tells it nothing new");

const view: TvView = { ...viewOf(liveBlockzone(7)), standings: [{ slot: 1, name: "Priya", total: 503, position: 1 }, { slot: 2, name: "Sam", total: 481, position: 2 }], standingsThrough: 4 };
const look = (avatarId: string, colour: number) => ({ avatarId, colour, gem: null, cardArt: "card-art.joulz-navy", frame: "frame.plain", nameColour: null, badges: [], title: "rookie" });
const cards = { 1: { card: look("flightpath", 27), playerNumber: 42, tier: null }, 2: { card: look("captain-joulz", 10), playerNumber: 44, tier: null } } as never;
const bench = await startBench("live-blockzone-tv-harness.tsx");
const browser = await chromium.launch({ executablePath: chromiumPath() });
async function open(scene: Omit<TvScene, "view" | "cards"> & { view?: TvView }, size = { width: 1920, height: 1080 }) {
  const context = await browser.newContext({ viewport: size, deviceScaleFactor: 1 });
  const errors: string[] = [];
  await context.addInitScript(pageClock(3));
  await context.addInitScript((s) => void ((window as unknown as { __tv: object }).__tv = { scene: s }), { view, cards, ...scene } as never);
  // Every line said under the wells, in order.
  await context.addInitScript(`setInterval(() => { const n = document.querySelector("[data-tv-layer]:not([data-tv-leaving]) [data-tv-versus] [data-tv-line]"), all = (window.__lines ??= []); if (n && n.textContent !== all.at(-1)) all.push(n.textContent); }, 30)`);
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${bench.origin}/safe-area.html`);
  const state = () => page.evaluate(() => {
    const b = (window as unknown as { __tv: TvBench }).__tv;
    const q = (s: string) => document.querySelector(`[data-tv-layer]:not([data-tv-leaving]) ${s}`);
    return {
      tick: b.tick, points: b.points, sent: b.sent, match: !!q("[data-tv-versus]"), result: !!q("[data-tv-versus-result]"), line: q("[data-tv-line]")?.textContent ?? "", clock: q("[data-tv-clock]")?.textContent ?? "", quiet: !!q("[data-quiet]"), won: !!q("[data-won]"),
      totals: [...document.querySelectorAll("[data-tv-layer]:not([data-tv-leaving]) .tvv-total")].map((n) => Number(n.textContent)), text: q("[data-tv-versus-result]")?.textContent ?? "", lines: (window as unknown as { __lines?: string[] }).__lines ?? [],
    };
  });
  type Now = Awaited<ReturnType<typeof state>>;
  const until = async (test: (s: Now) => boolean, ms: number): Promise<Now> => {
    const end = Date.now() + ms;
    let s = await state();
    while (!test(s) && Date.now() < end) {
      await Bun.sleep(30);
      s = await state();
    }
    return s;
  };
  return { page, state, until, errors, close: () => context.close() };
}
const shot = async (page: Page, name: string): Promise<void> => void (shots && (await page.screenshot({ path: `${shots}/${name}.png` })));
/** Nothing on the screen runs out of it, and no words are under 28 px on a 1920 × 1080 TV. */
const fits = (page: Page) => page.evaluate(() =>
  [...document.querySelectorAll<HTMLElement>("[data-tv-layer]:not([data-tv-leaving]) .tvv :is(.tvv-head > *, .tvv-total, .tvv-up, .tvv-name, .tvv-line, .tvv-disc, .tvv-title, .tvv-points, .tvv-key)")].filter((n) => {
    const r = n.getBoundingClientRect();
    return r.width > 0 && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || n.scrollWidth > n.clientWidth + 2 || (n.textContent !== "" && parseFloat(getComputedStyle(n).fontSize) < 28 && !n.matches(".tv-wordmark, .tvv-disc")));
  }).map((n) => `${n.className || n.tagName}: ${n.textContent}`));

await Promise.all([
  // A match seen from its start, until one well is full, and its result.
  (async () => {
    const t = await open({ seed: 7, fills: { who: 1, tick: 3_000 } });
    const on = await t.until((s) => s.match && s.tick > 60, 15_000);
    check(on.match && on.clock.length > 2, `the match takes the TV's screen (${on.clock}, ${on.line})`);
    const way = await t.until((s) => /on (its|their) way to/.test(s.line), 30_000);
    await shot(t.page, "way");
    check(/^(One|Two|Four|Five) rows? on (its|their) way to (Priya|Sam)$/.test(way.line), `rows on their way are said, and to whom (${way.line})`);
    check((await fits(t.page)).length === 0, `nothing runs out of its place (${(await fits(t.page)).join(", ") || "all fits"})`);
    const full = await t.until((s) => /well is full$/.test(s.line) || s.result, 50_000);
    await shot(t.page, "full");
    const end = await t.until((s) => s.result, 30_000);
    await Bun.sleep(900);
    await shot(t.page, "result");
    check(full.lines.some((l) => l === "Sam’s well is full") && full.lines.some((l) => /cancelled/.test(l)) && full.lines.some((l) => /landed on/.test(l)) && !full.lines.some((l) => /\byou/i.test(l)), `a cancel, a landing and a full well are said too, and never "you" (${[...new Set(full.lines)].filter((l) => !/Starting|leads|Level/.test(l)).slice(-12).join(" | ")})`);
    check(end.result && /Priya wins/.test(end.text) && /Sam’s well filled up with \d+ seconds left/.test(end.text) && /Rows sent, Priya above and Sam below/.test(end.text) && end.totals[0]! > 503 && end.totals[1]! > 481, `its result: ${end.text.replace(/\s+/g, " ").slice(0, 160)}`);
    check((await fits(t.page)).length === 0, `and nothing of that runs out either (${(await fits(t.page)).join(", ") || "all fits"})`);
    check(end.sent.every((m) => m === "hello"), `the TV only ever said hello (${end.sent.length} times)`);
    check(t.errors.length === 0, `no errors on the page (${t.errors[0] ?? "none"})`);
    await t.close();
  })(),
  // Long names, a smaller TV, and a player who goes quiet.
  (async () => {
    const long: TvView = { ...view, players: view.players.map((p, i) => ({ ...p, name: i ? "Wwwwwwwwwwwwwwww" : "Maximilianaxxxxx" })), standings: view.standings.map((x) => ({ ...x, total: x.total * 9 })) };
    const t = await open({ seed: 11, view: long, drops: [{ who: 1, tick: 900, forMs: 6_500 }] }, { width: 1280, height: 720 });
    const quiet = await t.until((s) => s.quiet, 30_000);
    await shot(t.page, "quiet");
    check(quiet.quiet && /^Wwwwwwwwwwwwwwww has \d+ seconds? to get back$/.test(quiet.line), `a player who goes quiet is greyed and counted (${quiet.line})`);
    const back = await t.until((s) => !s.quiet && s.match, 15_000);
    await t.until((s) => /on (its|their) way to/.test(s.line), 20_000);
    check(!back.quiet && (await fits(t.page)).length === 0, `and is back; sixteen wide letters a name and totals over 4,000 fit on a 720p TV (${(await fits(t.page)).join(", ") || "all fits"})`);
    check(t.errors.length === 0, `no errors on the page (${t.errors[0] ?? "none"})`);
    await t.close();
  })(),
]);
await browser.close();
await bench.close();
check.report();
process.exit(0);
