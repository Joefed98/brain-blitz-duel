/**
 * Plays one whole room against the running stage (stage.ts) and writes down everything it saw.
 *
 *   bun scripts/room-playthrough/run.ts <2|4|8|16> --stage=<file stage.ts wrote> --out=<folder>
 *
 * A tool, not a check. The followed phone, a second phone and the TV are real Chromium pages on the production build; the
 * other players are scripted, each calling the room's own server functions as their own account. Everything runs in real
 * time, so a room takes ten to fifteen minutes. `<out>/log.json` holds the room's phases, every screen change of each
 * page, what each screen printed, each player's own copy of each round, and the stored results; the pictures sit beside it.
 */
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type BrowserContext, type Page } from "playwright";

import { mergePuzzle } from "../../src/lib/duel/secrets";
import { puzzleTimeLimitMs } from "../../src/lib/duel/registry";
import type { PuzzleData } from "../../src/lib/duel/types";
import { ANON_KEY, callServerFn, installServerFnPlugin, SERVICE_KEY, userToken } from "../server-fn-harness";
import { DRIVERS } from "../shots/drivers";
import { planFor, throwDarts } from "./answers";
import { ROOMS, type Bot, type Play } from "./rooms";
import { pageSampler } from "./sampler";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const plan = ROOMS[process.argv[2] ?? ""];
if (!plan) throw new Error(`which room? ${Object.keys(ROOMS).join(", ")}`);
// Optional two-seat pace tour. Keep the normal disruption plans intact for other runs.
const pace = process.argv.includes("--pace");
// Measure the whole automatic window independently of the usual Continue tour.
const readThrough = pace && process.argv.includes("--read-through");
if (pace) {
  if (plan.id !== "2" || !plan.second) throw Error("Use room 2 for the pace tour");
  plan.again = plan.lateRound = plan.second.close = plan.second.reload = undefined;
  plan.picks = ["number"];
  plan.hero.plays = ["fast"];
  plan.second.plays = ["fast"];
  if (process.argv.includes("--lanes")) {
    // Race lanes need three seats. The local bot hosts while the two browsers
    // join by link and observe the same room on the two requested viewports.
    plan.size = 3;
    plan.heroHosts = false;
    plan.bots = [{ name: "Sam", plays: "fast" }];
  }
}
const stage = JSON.parse(readFileSync(arg("stage")!, "utf8")) as { origin: string; restUrl: string; socketDir: string };
const OUT = arg("out")!;
const ROUNDS = Number(arg("rounds") ?? 6);
mkdirSync(OUT, { recursive: true });
process.env["SUPABASE_URL"] = stage.restUrl;
process.env["SUPABASE_PUBLISHABLE_KEY"] = ANON_KEY;
process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
const say = console.log;
for (const k of ["log", "warn", "error", "dir", "info"] as const) console[k] = () => {};
await installServerFnPlugin();
const duel = (await import("../../src/lib/duel/duel.functions")) as Record<string, unknown>;
const tv = (await import("../../src/lib/tv/tv.functions")) as Record<string, unknown>;
const call = <T = any>(fn: string, data: unknown, user: string) => callServerFn<T>((duel[fn] ?? tv[fn]) as never, data as never, userToken(user));

const postgres = (await import("postgres")).default;
const sql = postgres({ path: join(stage.socketDir, ".s.PGSQL.5432"), user: "postgres", database: "postgres", max: 4, onnotice: () => {} });

const T0 = Date.now();
const at = (ms = Date.now()) => +((ms - T0) / 1000).toFixed(2);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Any = Record<string, any>;
const log = {
  plan,
  phases: [] as Any[],
  screens: {} as Record<string, Any[]>,
  texts: [] as Any[],
  content: [] as Any[],
  notes: [] as Any[],
  errors: [] as Any[],
  games: [] as Any[],
};
const note = (what: string, extra: Any = {}) => {
  log.notes.push({ at: at(), what, ...extra });
  say(`${plan.id}p ${at()}s ${what} ${Object.keys(extra).length ? JSON.stringify(extra).slice(0, 200) : ""}`);
};
const save = () => writeFileSync(join(OUT, "log.json"), JSON.stringify(log, null, 1));

/* ------------------------------------------------------------------ the room, read straight from the test database */
interface Room { id: string; status: string; phase: string; round: number; stamp: number; game: number; order: string[] }
let roomId = "";
let code = "";
let room: Room = { id: "", status: "", phase: "", round: 0, stamp: 0, game: 0, order: [] };
let done = false;
const full = new Map<string, PuzzleData>();
async function pollRoom(): Promise<void> {
  while (!done) {
    if (roomId) {
      const [r] = await sql`SELECT status::text, phase::text, current_round, coalesce(phase_started_at, round_started_at) AS stamp, coalesce(jsonb_array_length(tournament_history), 0) AS game, round_order FROM public.duels WHERE id = ${roomId}`;
      if (r) {
        const next: Room = { id: roomId, status: r["status"], phase: r["phase"] ?? "", round: r["current_round"], stamp: r["stamp"] ? +new Date(r["stamp"]) : 0, game: r["game"], order: r["round_order"] ?? [] };
        if (`${next.game}:${next.status}:${next.round}:${next.phase}` !== `${room.game}:${room.status}:${room.round}:${room.phase}`) {
          log.phases.push({ at: at(), game: next.game, status: next.status, round: next.round, phase: next.phase, type: next.order[next.round - 1] });
          say(`${plan.id}p ${at()}s -- game ${next.game + 1} ${next.status} round ${next.round} ${next.phase} ${next.order[next.round - 1] ?? ""}`);
          save();
        }
        room = next;
      }
    }
    await sleep(120);
  }
}
async function puzzleOf(round: number): Promise<PuzzleData> {
  const key = `${room.game}:${round}`;
  const hit = full.get(key);
  if (hit) return hit;
  const [d] = await sql`SELECT s.puzzles_public, s.puzzles_private FROM public.duels d JOIN public.duel_secrets s ON s.duel_id = d.id WHERE d.id = ${roomId}`;
  const p = mergePuzzle(d!["puzzles_public"][round - 1], d!["puzzles_private"][round - 1]) as PuzzleData;
  full.set(key, p);
  return p;
}
const playing = (round: number, game = room.game) => room.status === "in_progress" && room.phase === "puzzle" && room.round === round && room.game === game;
const sinceStart = () => (Date.now() - room.stamp) / 1000;

/* ------------------------------------------------------------------ the scripted players */
const quit = new Set<string>();
async function runBot(bot: Bot, user: string, seed: number, host: boolean): Promise<void> {
  let s = seed * 7919 + 13;
  const rand = () => ((s = (s * 1103515245 + 12345) % 2147483648), s / 2147483648);
  let done_ = "";
  let act: { key: string; at: number } = { key: "", at: 0 };
  let beat = 0;
  let advance = 0;
  while (!done) {
    await sleep(200 + rand() * 60);
    if (!roomId || quit.has(user)) continue;
    const now = Date.now();
    const here = !(bot.drops && room.game === 0 && ((room.round === bot.drops.round && (room.phase === "puzzle" ? sinceStart() > bot.drops.at : ["reveal", "result", "standings"].includes(room.phase))) || (room.round > bot.drops.round && room.round < bot.drops.backRound)));
    if (!here) continue;
    try {
      if (now - beat > 4000) {
        beat = now;
        await call("heartbeatFn", { roomId }, user);
      }
      if (room.status !== "in_progress") continue;
      if (now - advance > (host ? 1500 : 3500)) {
        advance = now;
        if (!["starting", "round_title", "winner_reveal"].includes(room.phase) || host) void call("advancePhaseFn", { roomId }, user).catch((e) => log.errors.push({ at: at(), who: bot.name, error: `advance: ${e}` }));
      }
      const key = `${room.game}:${room.round}:${room.phase}`;
      if (act.key !== key) {
        const limit = room.phase === "puzzle" ? puzzleTimeLimitMs(await puzzleOf(room.round)) : 0;
        const speed = bot.plays === "mixed" ? (rand() < 0.5 ? "fast" : "slow") : bot.plays;
        const wait = room.phase === "puzzle" ? (speed === "fast" ? limit * (0.12 + rand() * 0.2) : limit * (0.65 + rand() * 0.3)) : room.phase === "intro" ? 1500 + rand() * 4500 : 1500 + rand() * 3500;
        act = { key, at: now + wait };
      }
      if (bot.leaves && room.game === 0 && playing(bot.leaves.round) && sinceStart() > bot.leaves.at) {
        quit.add(user);
        await call("leaveRoomFn", { roomId }, user);
        note(`${bot.name} taps Leave`, { round: room.round });
        continue;
      }
      if (now < act.at || done_ === key) continue;
      done_ = key;
      const round = room.round;
      if (room.phase === "intro") await call("readyUpFn", { roomId, roundNumber: round }, user);
      else if ((room.phase === "result" || room.phase === "standings") && !readThrough && bot.plays !== "never") await call("continueFn", { roomId, roundNumber: round, phase: room.phase }, user);
      else if (room.phase === "puzzle" && bot.plays !== "never") {
        const puzzle = await puzzleOf(round);
        const { answer, source } = planFor(puzzle, seed);
        const left = Math.max(0, puzzleTimeLimitMs(puzzle) - (Date.now() - room.stamp));
        const out = await call("submitAnswerFn", { roomId, roundNumber: round, answer, msRemaining: left }, user);
        if (!out?.ok) log.errors.push({ at: at(), who: bot.name, round, error: `submit (${source}): ${JSON.stringify(out).slice(0, 160)}` });
      }
    } catch (e) {
      log.errors.push({ at: at(), who: bot.name, phase: room.phase, error: String(e).slice(0, 200) });
    }
  }
}

/* ------------------------------------------------------------------ the real pages */
const browser = await chromium.launch({ args: pace ? ["--disable-gpu"] : [], executablePath: process.env["CHROMIUM"] ?? "/opt/pw-browsers/chromium" });
let shotNo = 0;
interface Followed { who: string; page: Page; shots: boolean; last: Any; queue: Promise<void> }
function shoot(f: Followed, label: string): void {
  if (!f.shots) return;
  const name = `${String(++shotNo).padStart(4, "0")}-${f.who}-${at().toFixed(1)}s-${label.replace(/[^a-z0-9]+/gi, "-").slice(0, 40)}.jpg`;
  f.queue = f.queue.then(async () => {
    const t = at();
    const ok = await f.page.screenshot({ path: join(OUT, name), type: "jpeg", quality: 72, timeout: 8000 }).then(() => true, () => false);
    if (ok) (log.screens[f.who] ??= []).push({ at: t, shot: name });
  });
}
async function follow(context: BrowserContext, who: string, path: string, shots: boolean): Promise<Followed> {
  const page = await context.newPage();
  if (pace) {
    shots = false;
    if (who === "hero" || who === "second") {
      await page.addInitScript(() => Object.assign(window, { __rpPace: true }));
      const cdp = await context.newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 2 });
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 80, downloadThroughput: 1250000, uploadThroughput: 250000 });
    }
  }
  const f: Followed = { who, page, shots, last: {}, queue: Promise.resolve() };
  page.on("pageerror", (e) => log.errors.push({ at: at(), who, error: `page: ${String(e).slice(0, 300)}` }));
  page.on("console", (m) => m.type() === "error" && log.errors.push({ at: at(), who, error: `console: ${m.text().slice(0, 300)}` }));
  await page.exposeFunction("__rpReport", (line: string, ms: number) => {
    const now = JSON.parse(line) as Any;
    (log.screens[who] ??= []).push({ at: at(ms), ...now, db: `${room.round}:${room.phase}` });
    const changed = now["screen"] !== f.last["screen"] || now["stage"] !== f.last["stage"] || now["held"] !== f.last["held"];
    f.last = now;
    if (!changed) return;
    shoot(f, `${now["screen"]}${now["stage"] ? `-${now["stage"]}` : ""}`);
    if (["round results", "standings", "live standings", "scores are in", "winner reveal", "podium", "box", "reveal"].includes(now["screen"]) || String(now["screen"]).startsWith("tv:"))
      for (const wait of [150, 3000])
        setTimeout(() => {
          if (f.last["screen"] !== now["screen"]) return;
          void page.evaluate(() => (document.body?.innerText ?? "").replace(/[ \t]+/g, " ").trim()).then(
            (text) => log.texts.push({ at: at(), who, screen: now["screen"], round: room.round, phase: room.phase, game: room.game, text: text.slice(0, 2500) }),
            () => undefined,
          );
          if (wait > 1000) shoot(f, `${now["screen"]}-settled`);
        }, wait);
  });
  await page.addInitScript(pageSampler);
  await page.goto(`${stage.origin}${path}`, { waitUntil: "load", timeout: 60_000 });
  return f;
}
async function phoneContext(scale: number): Promise<BrowserContext> {
  const context = await browser.newContext({ viewport: pace && scale === 1 ? { width: 375, height: 667 } : { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: pace ? 1 : scale, serviceWorkers: pace ? "block" : "allow" });
  await context.addInitScript(() => {
    try {
      localStorage.setItem("duelz-terms:v1", JSON.stringify({ version: 1, agreedAt: "2026-10-20T12:00:00.000Z" }));
      localStorage.setItem("duelz-onboarding:v1", "1");
      localStorage.setItem("duelz_onboarding_seen", "1");
    } catch {
      /* ignore */
    }
  });
  return context;
}
const hydrated = (page: Page, sel: string) =>
  page.waitForFunction((s) => { const el = document.querySelector(s); return !!el && Object.keys(el).some((k) => k.startsWith("__react")); }, sel, { timeout: 60_000 });
const press = async (page: Page, name: RegExp) => {
  const b = page.getByRole("button", { name }).filter({ visible: true }).first();
  if (!(await b.isVisible().catch(() => false)) || !(await b.isEnabled().catch(() => false))) return false;
  return b.click({ timeout: 1500 }).then(() => true, () => false);
};

/** Taps READY and Continue and plays each round, as the script says, on a real page. */
async function runPhone(f: Followed, plays: Play[], active: () => boolean, seed: number): Promise<void> {
  let doneKey = "";
  let tapAt = 0;
  while (!done) {
    await sleep(250);
    if (!active() || room.status !== "in_progress") continue;
    const { round, phase, game } = room;
    const key = `${game}:${round}:${phase}`;
    try {
      if (phase === "intro") {
        if (doneKey !== key) { doneKey = key; tapAt = Date.now() + 2500; }
        if (Date.now() > tapAt && (await press(f.page, /ready|i.m in|let.s go/i))) tapAt = Date.now() + 60_000;
      } else if (phase === "result" || phase === "standings") {
        if (doneKey !== key) { doneKey = key; tapAt = Date.now() + 5500; }
        if (!readThrough && Date.now() > tapAt && (await press(f.page, /^continue/i))) tapAt = Date.now() + 60_000;
      } else if (phase === "puzzle" && doneKey !== key && f.last["screen"] === "game") {
        doneKey = key;
        void playRound(f, plays[(round - 1) % plays.length]!, round, game, seed).catch((e) => log.errors.push({ at: at(), who: f.who, round, error: `play: ${String(e).slice(0, 200)}` }));
      }
    } catch (e) {
      log.errors.push({ at: at(), who: f.who, error: String(e).slice(0, 200) });
    }
  }
}
async function playRound(f: Followed, how: Play, round: number, game: number, seed: number): Promise<void> {
  const puzzle = await puzzleOf(round);
  const limit = puzzleTimeLimitMs(puzzle);
  const still = () => playing(round, game) && f.last["screen"] === "game" && !f.last["locked"] && !f.page.isClosed();
  note(`${f.who} plays ${puzzle.type}`, { round, how });
  if (how === "idle") return;
  const arcade = await f.page.locator("[data-arcade-play] canvas, [data-arcade-play] svg").first().isVisible().catch(() => false);
  if (arcade) {
    // A real run: taps and short drags all over the play area until the run ends.
    let s = seed + round * 31;
    const rand = () => ((s = (s * 1103515245 + 12345) % 2147483648), s / 2147483648);
    const area = f.page.locator("[data-arcade-play] canvas, [data-arcade-play] svg").first();
    while (still()) {
      const b = await area.boundingBox().catch(() => null);
      if (!b) break;
      const x = b.x + b.width * (0.15 + rand() * 0.7), y = b.y + b.height * (0.3 + rand() * 0.6);
      await f.page.mouse.move(x, y);
      await f.page.mouse.down();
      if (rand() < 0.5) await f.page.mouse.move(b.x + b.width * (0.15 + rand() * 0.7), b.y + b.height * (0.3 + rand() * 0.6), { steps: 4 });
      await sleep(40 + rand() * 120);
      await f.page.mouse.up();
      await sleep(how === "fast" ? 120 : 450);
    }
    return;
  }
  const driver = DRIVERS[puzzle.type];
  if (how === "solve" && driver?.solve) {
    const ctx = { page: f.page, puzzle, wait: (ms: number) => sleep(ms) };
    const ok = await Promise.race([
      (async () => { if (!driver.solveFromStart && driver.partial) await driver.partial(ctx); await driver.solve!(ctx); return true; })().catch((e) => (note(`${f.who}: ${puzzle.type} driver stopped`, { e: String(e).slice(0, 120) }), false)),
      sleep(limit * 0.6).then(() => false),
    ]);
    await sleep(1500);
    if (ok && !still()) return;
    note(`${f.who}: ${puzzle.type} by the answer`, { round });
  }
  const { steps, answer } = planFor(puzzle, seed);
  const end = how === "fast" || how === "solve" ? limit * 0.15 : limit * 0.8;
  const drafts = how === "half" ? steps.slice(0, Math.ceil(steps.length / 2)) : steps;
  if (puzzle.type === "checkout") return throwDarts(f.page, how === "half" ? answer.split(",").slice(0, 2).join(",") : answer, (end * 0.8) / answer.split(",").length);
  const gap = Math.max(150, Math.min(4000, (end * 0.8) / Math.max(1, drafts.length)));
  for (const d of drafts) {
    if (!still()) return;
    await f.page.evaluate((a) => (window as any).__rp?.draft(a), d);
    await sleep(gap);
  }
  if (how === "half") return;
  while (still() && Date.now() - room.stamp < end) await sleep(100);
  if (still()) await f.page.evaluate((a) => (window as any).__rp?.submit(a), answer);
}

/* ------------------------------------------------------------------ what each player was given, and the stored results */
const stable = (v: any): any => (Array.isArray(v) ? v.map(stable) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, stable(v[k])])) : v);
const hash = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(16); };
async function readContent(round: number, game: number): Promise<void> {
  const seats = await sql`SELECT user_id::text, display_name, status::text FROM public.duel_players WHERE duel_id = ${roomId}`;
  const rows = await Promise.all(
    seats.map(async (p) => {
      const r = await fetch(`${stage.restUrl}/rest/v1/duel_round_puzzles?duel_id=eq.${roomId}&game_index=eq.${game}&select=round_number,puzzle&order=round_number`, { headers: { apikey: ANON_KEY, authorization: `Bearer ${userToken(p["user_id"])}` } });
      const list = (await r.json()) as Any[];
      return { name: p["display_name"], status: p["status"], rounds: Array.isArray(list) ? list.map((x) => `${x["round_number"]}:${x["puzzle"]?.type}:${hash(JSON.stringify(stable(x["puzzle"])))}`) : [String(JSON.stringify(list)).slice(0, 120)] };
    }),
  );
  log.content.push({ at: at(), game, round, rows });
}
async function storeGame(): Promise<void> {
  const [d] = await sql`SELECT to_jsonb(d) - 'puzzles_public' AS d FROM public.duels d WHERE id = ${roomId}`;
  const players = await sql`SELECT to_jsonb(p) AS p FROM public.duel_players p WHERE duel_id = ${roomId} ORDER BY player_slot`;
  const results = await sql`SELECT to_jsonb(r) - 'answer' AS r, length(r.answer) AS n FROM public.round_results r WHERE duel_id = ${roomId} ORDER BY round_number, player_slot`;
  log.games.push({ at: at(), room: d!["d"], players: players.map((p) => p["p"]), results: results.map((r) => ({ ...r["r"], extra: { placeFact: r["r"].extra?.placeFact, survived: r["r"].extra?.survived, stormRev: r["r"].extra?.stormRev }, answerLength: r["n"] })), limits: await Promise.all(room.order.map(async (_, i) => puzzleTimeLimitMs(await puzzleOf(i + 1)))) });
}

/* ------------------------------------------------------------------ the evening */
const uid = () => crypto.randomUUID();
const botUsers = plan.bots.map(uid);
if (botUsers.length) await sql`INSERT INTO auth.users ${sql(botUsers.map((id) => ({ id })))}`;
const waitFor = async (what: string, test: () => boolean | Promise<boolean>, ms: number) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await test()) return true;
    await sleep(150);
  }
  note(`TIMED OUT waiting: ${what}`);
  return false;
};
void pollRoom();
const heroContext = await phoneContext(2);
const secondContext = plan.second ? await phoneContext(1) : null;
const seatOf = async (name: string) => (await sql`SELECT user_id::text AS u FROM public.duel_players WHERE duel_id = ${roomId} AND display_name = ${name}`)[0]?.["u"] as string | undefined;
const joinByLink = async (f: Followed, name: string) => {
  await hydrated(f.page, "#link-name");
  await f.page.fill("#link-name", name);
  await f.page.getByRole("button", { name: "Join room" }).click();
  return waitFor(`${name} joins`, async () => !!(await seatOf(name)), 30_000);
};
let hero: Followed;
let hostUser: string;
if (plan.heroHosts) {
  hero = await follow(heroContext, "hero", "/rooms", true);
  await hydrated(hero.page, "#name");
  await hero.page.fill("#name", plan.hero.name);
  await hero.page.getByRole("button", { name: "Create a room" }).click();
  await hero.page.waitForURL(/\/duel\//, { timeout: 60_000 });
  code = hero.page.url().split("/duel/")[1]!.slice(0, 4);
  roomId = (await sql`SELECT id::text FROM public.duels WHERE room_code = ${code} ORDER BY created_at DESC LIMIT 1`)[0]!["id"];
  hostUser = (await seatOf(plan.hero.name))!;
} else {
  hostUser = botUsers[0]!;
  const made = await call("createRoomFn", { displayName: plan.bots[0]!.name }, hostUser);
  code = made.roomCode;
  roomId = made.roomId;
  hero = await follow(heroContext, "hero", `/duel/${code}`, true);
  await joinByLink(hero, plan.hero.name);
}
const [first] = await sql`SELECT selected_categories, scoring_mode FROM public.duels WHERE id = ${roomId}`;
note("room made", { code, roomId, newRoomScoring: first?.["scoring_mode"] });
let second: Followed | null = null;
if (plan.second && secondContext) {
  second = await follow(secondContext, "second", `/duel/${code}`, false);
  await joinByLink(second, plan.second.name);
}
for (const [i, b] of plan.bots.entries()) {
  if (botUsers[i] === hostUser) continue;
  const out = await call("joinRoomFn", { roomCode: code, displayName: b.name, via: "code" }, botUsers[i]!);
  if (!out.ok) note(`${b.name} could not join`, out);
}
const set = await call("setRoomSettingsFn", { roomId, picks: plan.picks, rounds: ROUNDS, scoring: plan.scoring }, hostUser);
note("settings", { ok: set.ok, message: set.message });
const tvCode = await call("tvCodeFn", { roomId }, hostUser);
const tvContext = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const screen = await follow(tvContext, "tv", `/tv?code=${tvCode.code}`, true);
await sleep(3500);
shoot(hero, "lobby-full");
shoot(screen, "tv-lobby-full");

plan.bots.forEach((b, i) => void runBot(b, botUsers[i]!, i + 1, botUsers[i] === hostUser));
void runPhone(hero, plan.hero.plays, () => true, 3);
let secondHere = true;
if (second) void runPhone({ ...second, get last() { return second!.last; }, get page() { return second!.page; } } as Followed, plan.second!.plays, () => secondHere, 5);

const start = async () => {
  const before = room.game;
  if (plan.heroHosts) {
    await waitFor("Start game shows", () => hero.page.getByRole("button", { name: /^start game/i }).isEnabled().catch(() => false), 20_000);
    await press(hero.page, /^start game/i);
  } else await call("startRoomFn", { roomId }, hostUser);
  await waitFor("the game starts", () => room.status === "in_progress" && room.game === before, 30_000);
};
await start();

/** One picture every three seconds of the followed phone and the TV, whatever changes. */
const ticker = setInterval(() => {
  shoot(hero, `tick-${hero.last["screen"]}`);
  shoot(screen, `tick-${screen.last["screen"]}`);
}, 3000);

/** The second phone's closed tab and return, and its reload; the late player's try. */
let late: Followed | null = null;
async function comeLate(): Promise<void> {
  const round = room.round;
  const f = (late = await follow(await phoneContext(2), "late", `/duel/${code}`, true));
  await sleep(4000);
  shoot(f, "opens the link");
  if (await f.page.locator("#link-name").isVisible().catch(() => false)) {
    await f.page.fill("#link-name", "Late Lottie").catch(() => undefined);
    await press(f.page, /join room/i);
    await sleep(3000);
    shoot(f, "after join");
  }
  note("the late player's screen", { round, text: await f.page.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 200)).catch(() => "") });
}
async function events(): Promise<void> {
  const s = plan!.second;
  let closed = false, back = false, reloaded = false, tried = false;
  while (!done && room.game === 0 && room.status !== "finished") {
    await sleep(150);
    if (s?.close && !closed && playing(s.close.round) && sinceStart() > s.close.at) {
      closed = true;
      secondHere = false;
      await second!.page.close();
      note(`${s.name} closes the tab`, { round: room.round });
    }
    if (s?.close && closed && !back && room.round === s.close.backRound && room.phase === s.close.backPhase && sinceStart() > s.close.backAt) {
      back = true;
      note(`${s.name} opens the link again`, { round: room.round, phase: room.phase });
      const f = await follow(secondContext!, "second", `/duel/${code}`, true);
      second!.page = f.page;
      Object.defineProperty(second, "last", { get: () => f.last });
      secondHere = true;
      setTimeout(() => (f.shots = false), 25_000);
    }
    if (s?.reload && !reloaded && playing(s.reload.round) && sinceStart() > s.reload.at) {
      reloaded = true;
      note(`${s.name} reloads`, { round: room.round });
      const p = second!.page;
      const f = second!;
      f.shots = true;
      const tick = setInterval(() => shoot(f, "after-reload"), 4000);
      setTimeout(() => (clearInterval(tick), (f.shots = false)), 150_000);
      void p.reload({ waitUntil: "load" }).catch((e) => log.errors.push({ at: at(), who: "second", error: `reload: ${e}` }));
    }
    if (plan!.lateRound && !tried && playing(plan!.lateRound) && sinceStart() > 6) {
      tried = true;
      void comeLate();
    }
  }
}
void events();
async function contents(): Promise<void> {
  let seenKey = "";
  while (!done) {
    await sleep(300);
    const key = `${room.game}:${room.round}`;
    if (room.phase === "puzzle" && room.status === "in_progress" && key !== seenKey) {
      seenKey = key;
      await readContent(room.round, room.game).catch((e) => log.errors.push({ at: at(), error: `content: ${e}` }));
    }
  }
}
void contents();

const LIMIT = (240 * ROUNDS + 60) * 1000;
await waitFor("the game finishes", () => room.status === "finished", LIMIT);
note("game over", { status: room.status });
await sleep(1500);
await storeGame();
save();
await sleep(25_000);
shoot(hero, "podium-later");
shoot(screen, "tv-podium-later");
for (const y of [600, 1400, 2400]) {
  await hero.page.evaluate((top) => { for (const el of [document.scrollingElement, ...Array.from(document.querySelectorAll("*"))]) if (el && el.scrollHeight > el.clientHeight + 40) el.scrollTop = top; }, y).catch(() => undefined);
  await sleep(500);
  shoot(hero, `podium-scrolled-${y}`);
}

if (plan.again) {
  // The host's Play again: the lobby opens, the late player joins, and one more short game starts.
  const pressed = await press(hero.page, /play again|rematch/i);
  note("Play again", { pressed });
  if (!pressed) await call("rematchFn", { roomId }, hostUser).catch((e) => note("rematch refused", { e: String(e) }));
  if (plan.size === 2 && second) {
    // Two players: Rematch is an offer the other phone accepts (SeriesPanel), saying first whether game 1 counts.
    const p = second.page;
    const offered = await p.locator('[data-series-panel="offer"]').waitFor({ timeout: 8000 }).then(() => true, () => false);
    shoot(hero, "rematch-offered");
    await p.locator('[data-series-panel="offer"] button').filter({ hasText: /game 1 counts/i }).first().click({ timeout: 1500 }).catch(() => undefined);
    note("the second phone answers the offer", { offered, accepted: await press(p, /^accept$/i) });
  }
  await waitFor("the lobby opens again", () => room.status === "waiting" || room.game === 1, 30_000);
  await sleep(2500);
  if (second && second.last["screen"] === "podium") note("the second phone is still on the podium after Play again");
  if (late) {
    const l = late as Followed;
    await l.page.goto(`${stage.origin}/duel/${code}`, { waitUntil: "load" }).catch(() => undefined);
    if (await l.page.locator("#link-name").waitFor({ timeout: 10_000 }).then(() => true, () => false)) await joinByLink(l, "Late Lottie");
    void runPhone(l, ["fast"], () => true, 9);
  }
  await call("setRoomSettingsFn", { roomId, picks: plan.picks, rounds: plan.again.rounds, scoring: plan.scoring }, hostUser).catch(() => undefined);
  await sleep(2500);
  shoot(hero, "second lobby");
  await start();
  await waitFor("round 1 is played", () => room.phase === "puzzle", 90_000);
  await sleep(9000);
  if (second) {
    // The second phone leaves by the menu's own server call, as its Leave button makes it.
    const user = (await seatOf(plan.second!.name))!;
    secondHere = false;
    await call("leaveRoomFn", { roomId }, user);
    note(`${plan.second!.name} leaves the second game`, { round: room.round });
  }
  await waitFor("the second game finishes", () => room.status === "finished", (240 * plan.again!.rounds + 60) * 1000);
  await sleep(1500);
  await storeGame();
  await sleep(12_000);
  shoot(hero, "second podium");
  shoot(screen, "tv second podium");
}
clearInterval(ticker);
await sleep(1500);
done = true;
await Promise.all([hero.queue, screen.queue]);
save();
note("done");
save();
await browser.close();
await sql.end();
process.exit(0);
