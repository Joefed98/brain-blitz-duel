/**
 * live-tv-match-check (docs/live/server-plan.md section 21): a live Rally on the room's TV.
 *
 *  1. What a room's TV is told: which live game, only while it is played and at its results, and never in an ordinary round, a
 *     rated or tournament room, or a last round nobody may look on at.
 *  2. What the TV draws is what happened: every moment it shows is the stored match's own, in order, on a line that is late and
 *     uneven, whatever the TV's own clock says.
 *  3. The line under the court says what the points say.
 *  4. The real TV screen in Chromium: the match, a point, a player gone quiet, extra time, the result; its own line dropping; no
 *     ticket: the TV's usual screen. It sends nothing but hello.
 *
 *   bun scripts/live-tv-match-check.ts [--shots=<folder>]
 */
import { mkdirSync } from "node:fs";
import { chromium, type Page } from "playwright";
import type { PuzzleData } from "../src/lib/duel/types";
import { ARCADE_INPUT_DRAG } from "../src/lib/arcade/engine";
import { FieldHost, FIELD_WATCHERS, fieldMatchName, type FieldOut } from "../src/lib/live/field/host";
import type { AnyFieldGame } from "../src/lib/live/field/game";
import { FieldPhone } from "../src/lib/live/field/phone";
import { replayFieldRecord } from "../src/lib/live/field/record";
import { FieldRows, MemoryRows } from "../src/lib/live/field/rows";
import { FieldWatch } from "../src/lib/live/field/watch";
import { RALLY_LIVE_W, rallyLiveGame, type RallyLiveState } from "../src/lib/live/games/rally/game";
import { rallyTvLine } from "../src/lib/live/games/rally/tv";
import { LIVE_STILLS } from "../src/lib/live/match/screens";
import { signLiveTicket } from "../src/lib/live/match/ticket";
import { TV_GAMES, TV_ROOMS } from "../src/lib/live/match/tvGames";
import type { TvView } from "../src/lib/tv/tv";
import { buildTvView } from "../src/lib/tv/tv.server";
import { chromiumPath, puzzleFor } from "./arcade-viewport-lib";
import { checker, same } from "./live-field-prove";
import { liveRally, startBench } from "./live-rally-bench";
import type { TvBench, TvScene } from "./live-tv-harness";

const check = checker("live-tv-match-check");
const shots = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
if (shots) mkdirSync(shots, { recursive: true });

/* ---- 1. What the TV is told. */
const NAMES = ["Priya", "Sam"];
const iso = (ms: number) => new Date(ms).toISOString();
const seats = NAMES.map((name, i) => ({ id: `p${i + 1}`, duel_id: "d", player_slot: i + 1, display_name: name, user_id: `u${i + 1}`, public_id: `x${i + 1}`, status: "active", joined_at: iso(0), last_seen_at: iso(Date.now()), colour: i ? 10 : 27, icon: null, submitted_round: 0, ready_round: 0, intro_ready_round: 0 }));
const live = liveRally(7);
const viewOf = (over: object, { puzzle = live, match = false }: { puzzle?: PuzzleData; match?: boolean } = {}): TvView =>
  buildTvView({ id: "d0000000-0000-4000-8000-000000000001", room_code: "ZK4P", status: "in_progress", current_round: 5, round_count: 6, phase: "puzzle", phase_started_at: iso(Date.now()), disbanded_at: null, round_order: Array(6).fill("rally"), puzzles_public: Array(6).fill(puzzle), selected_categories: [], ...over } as never, seats as never, [] as never, Date.now(), match);
check(same(viewOf({}).versus, { game: "rallylive", rev: 1 }) && same(viewOf({ phase: "result" }).versus, { game: "rallylive", rev: 1 }), "a live round names its game to the TV while it is played and at its results");
check(["starting", "round_title", "intro", "reveal", "standings", "winner_reveal"].every((phase) => !("versus" in viewOf({ phase }))) && !("versus" in viewOf({ status: "finished" })), "and at no other time");
check(!("versus" in viewOf({}, { puzzle: puzzleFor("rally") })), "an ordinary Rally is as it was: the TV is told nothing new");
check(!("versus" in viewOf({}, { match: true })) && !("versus" in viewOf({ current_round: 6 })) && !("versus" in viewOf({ current_round: 6, phase: "result" })), "never in a rated or tournament room, nor in the room's dark last round");
check(Object.keys(LIVE_STILLS).every((key) => key in TV_GAMES || key in TV_ROOMS), "every live game with a screen has its picture on the TV");

/* ---- 2. What is drawn is what happened. A made-up clock, and lines that are late and uneven. */
for (const clockOff of [0, 47_000, -47_000]) {
  const SECRET = "live-tv-match-check-secret-0123456789abc";
  const ROOM = "3f0f4c1e-5a52-4f0e-9f55-0d7f6a1b2c3d";
  const ticket = (seat: number, role: "player" | "watch") => signLiveTicket({ room: ROOM, gi: 0, round: 1, seat, role, type: "rallylive", seed: 99, rev: 1, level: "normal", t0: 0, dark: false, quiet: 1000, exp: 8e15, field: { decider: false, ranked: false, slots: [1, 2] } }, SECRET);
  let now = 1_800_000_000_000;
  const NAME = fieldMatchName(ROOM, 0, 1);
  const host = new FieldHost({ secret: SECRET, store: new FieldRows(new MemoryRows()), games: () => rallyLiveGame as unknown as AnyFieldGame, now });
  let rng = 17;
  const roll = (n: number): number => ((rng = (Math.imul(rng, 1103515245) + 12345) >>> 0) >>> 8) % n;
  const post: { at: number; go: () => void }[] = [];
  const lastAt = new Map<string, number>();
  /** In order on each line, 25 to 60 ms, and now and then 250. */
  const mail = (wire: string, go: () => void): void => {
    const at = Math.max((lastAt.get(wire) ?? 0) + 0.001, now + 25 + roll(35) + (roll(60) === 0 ? 200 : 0));
    lastAt.set(wire, at);
    post.push({ at, go });
  };
  const phones = [new FieldPhone(rallyLiveGame), new FieldPhone(rallyLiveGame)];
  const tv = new FieldPhone(rallyLiveGame);
  const eyes = new FieldWatch(tv);
  const deliver = (out: readonly FieldOut[]): void => {
    for (const { seat, msg } of out) {
      const to = seat === FIELD_WATCHERS ? tv : phones[seat]!;
      const body = JSON.stringify(msg);
      mail(`down${seat}`, () => {
        const back = to.receive(body, now + (to === tv ? clockOff : 0));
        if (back) mail(`up${seat}`, () => deliver(host.receive(seat, JSON.stringify(back), now) as FieldOut[]));
      });
    }
  };
  for (const [seat, phone] of phones.entries()) {
    const hello = phone.hello(await ticket(seat + 1, "player"), now);
    await host.admit((hello as { ticket: string }).ticket, NAME, now);
    deliver(host.join(seat, (hello as { c: number }).c, now));
  }
  const admitted = await host.admit(await ticket(1, "watch"), NAME, now);
  deliver([{ seat: FIELD_WATCHERS, msg: host.watch(Math.floor(now + clockOff), now) }]);
  const seen: { tick: number; x: number; y: number; points: string; whole: boolean; at: number }[] = [];
  let worst = 0;
  const truth: number[] = [];
  for (let ms = 0; ms < 75_000 && tv.phase !== "done"; ms += 4, now += 4) {
    for (const p of post.splice(0).sort((a, b) => a.at - b.at)) if (p.at <= now) p.go(); else post.push(p);
    if (host.nextWake() !== null && host.nextWake()! <= now) deliver(host.wake(now));
    if (ms % 16 === 0)
      for (const [seat, phone] of phones.entries()) {
        const s = phone.frames(now).at(-1) as RallyLiveState | undefined;
        if (!s) continue;
        // One follows the ball; the other is a little slow, so points are won.
        const ball = s.x >> 8;
        const at = seat ? s.paddle[1] + Math.max(-4, Math.min(4, ball - s.paddle[1])) : ball;
        phone.input(ARCADE_INPUT_DRAG, [Math.max(0, Math.min(RALLY_LIVE_W, at))], now);
        const out = phone.outgoing(now);
        if (out) mail(`up${seat}`, () => deliver(host.receive(seat, JSON.stringify(out), now) as FieldOut[]));
        if (tv.phase === "playing" && seat === 0) {
          const w = eyes.look(now + clockOff);
          if (w && w.count === 0) {
            truth.push(phone.time(now) - w.tick);
            worst = Math.max(worst, w.lagMs);
            seen.push({ tick: w.tick, x: w.a.x, y: w.a.y, points: w.a.points.join(), whole: true, at: w.a.tick });
          }
        }
      }
  }
  const { logs } = replayFieldRecord(rallyLiveGame, 99, { level: "normal", decider: false }, host.done!.record!);
  const byTick = logs.map((log) => new Map(log.map((e) => [e.t, e])));
  const real = [rallyLiveGame.init(99, { level: "normal", decider: false })];
  while (!rallyLiveGame.isOver(real.at(-1)!)) real.push(rallyLiveGame.step(real.at(-1)!, byTick.map((m) => m.get(real.length) ?? null)));
  const wrong = seen.filter((s) => s.x !== real[s.at]?.x || s.y !== real[s.at]?.y || s.points !== real[s.at]?.points.join());
  const back = seen.filter((s, i) => i > 0 && s.tick < seen[i - 1]!.tick - 1e-6);
  const jumps = seen.filter((s, i) => i > 0 && s.tick - seen[i - 1]!.tick > 4);
  const mean = truth.reduce((a, b) => a + b, 0) / Math.max(1, truth.length);
  const name = clockOff ? `with the TV's clock ${clockOff > 0 ? "47 s fast" : "47 s slow"}` : "with the right clock";
  check(admitted.ok && seen.length > 1_000 && tv.desyncs === 0, `${name}: the TV watches the match through (${seen.length} moments)`);
  check(wrong.length === 0, `${name}: every moment it draws is the match as it was stored (${wrong.length} were not)`);
  check(back.length === 0 && jumps.length === 0, `${name}: time never goes back and never skips four ticks (${back.length} and ${jumps.length})`);
  check(mean > 0 && mean < 30, `${name}: it runs ${Math.round((mean * 1000) / 60)} ms behind the players, and never asks for more than ${Math.round(worst)} ms`);
}

/* ---- 3. The line under the court. */
{
  const S = 60;
  const at = (order: string, tick: number, extra = false): string => rallyTvLine({ points: [...order].map((c, i) => ({ seat: c === "a" ? 0 : 1, tick: (i + 1) * 5 * S })), tick, extra }, ["Priya", "Sam"]);
  const cases: [string, string][] = [
    [at("", 10), "First to five points"],
    [at("a", 6 * S), "Priya leads 1–0"],
    [at("ab", 11 * S), "Level at 1–1"],
    [at("bbb", 16 * S), "Three points in a row for Sam"],
    [at("bbaa", 21 * S), "Level at 2–2"],
    [at("bbaaa", 26 * S), "Priya was two points down 11 seconds ago"],
    [at("bbbb", 21 * S), "One more point wins it for Sam"],
    [at("abababab", 41 * S), "Next point wins"],
    [at("ab", 61 * S, true), "Next point wins"],
  ];
  for (const [said, want] of cases) check(said === want, `"${want}"${said === want ? "" : ` (said "${said}")`}`);
}

/* ---- 4. The TV's own screen. */
const view: TvView = { ...viewOf({}), standings: [{ slot: 1, name: "Priya", total: 503, position: 1 }, { slot: 2, name: "Sam", total: 481, position: 2 }], standingsThrough: 4 };
const look = (avatarId: string, colour: number) => ({ avatarId, colour, gem: null, cardArt: "card-art.joulz-navy", frame: "frame.plain", nameColour: null, badges: [], title: "rookie" });
const cards = { 1: { card: look("flightpath", 27), playerNumber: 42, tier: null }, 2: { card: look("captain-joulz", 10), playerNumber: 44, tier: null } } as never;
const bench = await startBench("live-tv-harness.tsx");
const browser = await chromium.launch({ executablePath: chromiumPath() });
type Scene = Omit<TvScene, "view" | "cards"> & { view?: TvView };
async function open(scene: Scene, size = { width: 1920, height: 1080 }) {
  const context = await browser.newContext({ viewport: size, deviceScaleFactor: 1 });
  const errors: string[] = [];
  await context.addInitScript((s) => void ((window as unknown as { __tv: object }).__tv = { scene: s }), { view, cards, ...scene } as never);
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${bench.origin}/safe-area.html`);
  const state = () => page.evaluate(() => {
    const b = (window as unknown as { __tv: TvBench }).__tv;
    const q = (s: string) => document.querySelector(`[data-tv-layer]:not([data-tv-leaving]) ${s}`);
    const totals = [...document.querySelectorAll("[data-tv-layer]:not([data-tv-leaving]) .tvv-total")].map((n) => Number(n.textContent));
    return { tick: b.tick, points: b.points, done: b.done, sent: b.sent, tickets: b.tickets, match: !!q("[data-tv-versus]"), result: !!q("[data-tv-versus-result]"), usual: !!q("[data-tv-moment=round-live]"), line: q("[data-tv-line]")?.textContent ?? "", clock: q("[data-tv-clock]")?.textContent ?? "", lost: !!q("[data-tv-lost]"), quiet: !!q("[data-quiet]"), won: !!q("[data-won]"), totals, label: q("[data-tv-versus]")?.getAttribute("aria-label") ?? "", text: q("[data-tv-versus-result]")?.textContent ?? "" };
  });
  type Now = Awaited<ReturnType<typeof state>>;
  const until = async (test: (s: Now) => boolean, ms: number): Promise<Now> => {
    const end = Date.now() + ms;
    let s = await state();
    while (!test(s) && Date.now() < end) {
      await page.waitForTimeout(40);
      s = await state();
    }
    return s;
  };
  return { page, state, until, errors, close: () => context.close() };
}
const shot = async (page: Page, name: string): Promise<void> => void (shots && (await page.screenshot({ path: `${shots}/${name}.png` })));
/** Nothing on the screen runs out of it, and no words are under 28 px on a 1920 × 1080 TV. */
const fits = (page: Page) => page.evaluate(() => {
  const all = [...document.querySelectorAll<HTMLElement>("[data-tv-layer]:not([data-tv-leaving]) .tvv :is(.tvv-head > *, .tvv-total, .tvv-up, .tvv-name, .tvv-line, .tvv-disc, .tvv-title, .tvv-points, .tvv-key)")];
  return all.filter((n) => {
    const r = n.getBoundingClientRect();
    return r.width > 0 && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || n.scrollWidth > n.clientWidth + 2 || (n.textContent !== "" && parseFloat(getComputedStyle(n).fontSize) < 28 && !n.matches(".tv-wordmark, .tvv-disc")));
  }).map((n) => `${n.className || n.tagName}: ${n.textContent}`);
});

const started = Date.now();
await Promise.all([
  // A whole match, seen from before it began: a point, the match point and the result.
  (async () => {
    const t = await open({ seed: 7, wins: [0, 1, 1, 0, 0, 0, 0], returns: 1 });
    const first = await t.until((s) => s.match || s.usual, 8_000);
    const on = await t.until((s) => s.match && s.tick > 60, 12_000);
    check(first.usual || first.match, "the TV has its usual screen for the round until the match is there");
    check(on.match && on.clock.length > 2 && same(on.totals, [503, 481]), `then the match takes its place: ${on.label}, ${on.clock}, totals ${on.totals.join(" and ")}`);
    await shot(t.page, "play");
    const point = await t.until((s) => s.won, 20_000);
    await shot(t.page, "point");
    check(point.won && point.totals[0] === 543, `a point lights the court and is added to its player's stack (${point.totals.join(" and ")})`);
    const last = await t.until((s) => s.line.startsWith("One more point"), 40_000);
    check(last.line === "One more point wins it for Priya", `match point is said (${last.line})`);
    check((await fits(t.page)).length === 0, `nothing runs out of its place (${(await fits(t.page)).join(", ") || "all fits"})`);
    const end = await t.until((s) => s.result, 30_000);
    await t.page.waitForTimeout(900);
    await shot(t.page, "result");
    check(end.result && /Priya wins/.test(end.text) && /5–2/.test(end.text) && same(end.totals, [703, 561]), `its result: ${end.text.replace(/\s+/g, " ").slice(0, 160)}`);
    check((await fits(t.page)).length === 0, `and nothing of that runs out either (${(await fits(t.page)).join(", ") || "all fits"})`);
    check(end.sent.every((m) => m === "hello") && end.tickets <= 2, `the TV only ever said hello (${end.sent.length} times, on ${end.tickets} tickets)`);
    check(t.errors.length === 0, `no errors on the page (${t.errors[0] ?? "none"})`);
    await t.close();
  })(),
  // A player goes quiet and comes back; then the TV's own line drops, with its clock 47 seconds fast all the while.
  (async () => {
    const t = await open({ seed: 11, wins: [1, 1, 0], returns: 1, clockOff: 47_000, drops: [{ who: 1, tick: 420, forMs: 4_500 }, { who: "tv", tick: 1_300, forMs: 2_500 }] }, { width: 1280, height: 720 });
    const on = await t.until((s) => s.match && s.tick > 120, 12_000);
    check(on.match, "a TV whose own clock is wrong shows the match all the same");
    const quiet = await t.until((s) => s.quiet, 15_000);
    await shot(t.page, "quiet");
    check(quiet.quiet && /^Sam has \d+ seconds to get back$/.test(quiet.line), `a player who goes quiet is greyed and counted (${quiet.line})`);
    const back = await t.until((s) => !s.quiet && s.match, 10_000);
    check(!back.quiet, "and is themselves again when they are back");
    const lost = await t.until((s) => s.lost, 20_000);
    check(lost.lost && lost.match, "the TV's own line dropping is said, over the court as it last was");
    const again = await t.until((s) => !s.lost, 10_000);
    const later = await t.until((s) => s.tick > again.tick + 120, 6_000);
    const [a, b] = later.label.match(/\d+/g)!.map(Number);
    check(!again.lost && Math.abs(a! + b! - later.points[0] - later.points[1]) <= 1, `and it carries on with the score as it is (${later.label})`);
    check(t.errors.length === 0, `no errors on the page (${t.errors[0] ?? "none"})`);
    await t.close();
  })(),
  // No ticket: the TV as it is today. And a long name.
  (async () => {
    const t = await open({ seed: 3, wins: [], refuse: true });
    const s = await t.until((x) => x.tick > 120, 12_000);
    check(s.usual && !s.match && s.sent.length === 0, "with no ticket the TV keeps its usual screen and opens no line");
    await t.close();
    const long: TvView = { ...view, game: { type: "rally", name: "Rally" }, players: view.players.map((p, i) => ({ ...p, name: i ? "Wwwwwwwwwwwwwwww" : "Maximilianaxxxxx" })), standings: view.standings.map((x) => ({ ...x, total: x.total * 9 })) };
    const u = await open({ seed: 3, wins: [1, 1, 1, 1, 1], returns: 0, view: long });
    await u.until((x) => x.line.startsWith("One more point"), 45_000);
    await shot(u.page, "long-names");
    check((await fits(u.page)).length === 0, `sixteen wide letters a name and totals over 4,000 still fit (${(await fits(u.page)).join(", ") || "all fits"})`);
    await u.until((x) => x.result, 30_000);
    await u.page.waitForTimeout(700);
    await shot(u.page, "long-names-result");
    check((await fits(u.page)).length === 0, `and on the result (${(await fits(u.page)).join(", ") || "all fits"})`);
    await u.close();
  })(),
  // Level when the time runs out, with a winner needed.
  (async () => {
  const t = await open({ seed: 5, wins: [0, 1], returns: 1, decider: true });
  const s = await t.until((x) => x.clock.startsWith("+"), 80_000);
  await shot(t.page, "extra");
  check(s.clock.startsWith("+") && s.line === "Next point wins", `extra time counts up, and says what it is (${s.clock}, ${s.line})`);
  await t.close();
  })(),
]);
check.note(`the screens took ${Math.round((Date.now() - started) / 1000)} s`);
await browser.close();
await bench.close();
check.report();
process.exit(0);
