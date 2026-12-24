/**
 * Audit tool (rooms and TV, Dec 2026; not a check, never named *-check.ts). Plays one whole room on a production build
 * of the app (or a dev server, `--dev`) against the server-fn harness's local PostgreSQL, with the audit's Realtime
 * stand-in (realtime-proxy.ts), N phones and optionally a TV, each a browser context in one headless Chromium, and
 * writes what every screen showed when (page-probe.js) beside the server's own phase log, as JSON, plus screenshots.
 *
 *   bun scripts/audit-dec-2026/room-run.ts --players=6 --tv=1920x1080 --picks=speed,attention,retro --rounds=3 \
 *     --scoring=total --tag=p6-tv [--slow=1] [--latency=0] [--shots] [--dev] [--format=knockout] [--extras=veto,underdog,mystery]
 *     [--trouble] [--word]
 *
 * Writes .audit/<tag>/run.json (gitignored scratch: the report quotes figures from it) and, with --shots, PNG frames
 * there too. Never touches the live site.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import type { Browser, BrowserContext, Page } from "playwright";

import { ANON_KEY, SERVICE_KEY, postgresBin, startLocalDb, startRestServer, type LocalDb, type RestServer } from "../server-fn-harness";
import { startRealtimeProxy, type RealtimeProxy } from "./realtime-proxy";

const metrics: Record<string, unknown> = {};
// Each screenshot's readability numbers (declared up here: run() starts before the module's later lines run).
const METRICS = `(() => {
  const vh = window.innerHeight, vw = window.innerWidth;
  let minPx = Infinity, minText = "", names = [], cut = [], area = { x0: vw, y0: vh, x1: 0, y1: 0 };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    const text = n.textContent.trim();
    if (!text) continue;
    const el = n.parentElement;
    if (!el || el.closest('[aria-hidden="true"], [data-tv-leaving]')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1 || r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || Number(cs.opacity) < 0.1) continue;
    let o = 1, p = el;
    while (p && p !== document.body) { o *= Number(getComputedStyle(p).opacity); p = p.parentElement; }
    if (o < 0.1) continue;
    const scale = el.offsetHeight ? r.height / el.offsetHeight : 1;
    const px = parseFloat(cs.fontSize) * scale;
    if (px < minPx) { minPx = px; minText = text.slice(0, 30); }
    if (el.closest('[data-tv-player], [data-tv-round-score], [data-tv-standing], [data-tv-podium], [data-lobby-player], [data-race-lanes], [data-round-title], [data-standings-motif]')) names.push([text.slice(0, 20), Math.round(px * 10) / 10]);
    if (text.includes("…") || (cs.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1)) cut.push(text.slice(0, 40));
    area.x0 = Math.min(area.x0, r.left); area.y0 = Math.min(area.y0, r.top); area.x1 = Math.max(area.x1, r.right); area.y1 = Math.max(area.y1, r.bottom);
  }
  const body = document.querySelector('[data-tv-body], main.tv-body, [data-answer-reveal]');
  let used = null;
  if (body) {
    const b = { x0: vw, y0: vh, x1: 0, y1: 0 };
    for (const el of body.querySelectorAll('*')) {
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || !el.childElementCount && !el.textContent.trim() && el.tagName !== 'CANVAS' && el.tagName !== 'IMG' && el.tagName !== 'svg') continue;
      b.x0 = Math.min(b.x0, r.left); b.y0 = Math.min(b.y0, r.top); b.x1 = Math.max(b.x1, r.right); b.y1 = Math.max(b.y1, r.bottom);
    }
    used = { top: Math.round(b.y0), bottom: Math.round(b.y1), left: Math.round(b.x0), right: Math.round(b.x1), share: Math.round(((b.x1 - b.x0) * (b.y1 - b.y0)) / (vw * vh) * 100) };
  }
  return { vw, vh, minPx: Math.round(minPx * 10) / 10, minShare: Math.round(minPx / vh * 10000) / 100, minText, names: names.slice(0, 40), cut: [...new Set(cut)].slice(0, 20), used };
})()`;
const args = new Map(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k!, v ?? "1"] as const;
  }),
);
const PLAYERS = Number(args.get("players") ?? 2);
const TV = args.get("tv") ?? "none";
const PICKS = (args.get("picks") ?? "speed,attention,retro").split(",");
const ROUNDS = Number(args.get("rounds") ?? 3);
const SCORING = args.get("scoring") ?? "total";
const TAG = args.get("tag") ?? `p${PLAYERS}`;
const SLOW = Number(args.get("slow") ?? (PLAYERS >= 2 ? 1 : -1));
const LATENCY = Number(args.get("latency") ?? 0);
const SHOTS = args.has("shots");
const DEV = args.has("dev");
const FORMAT = args.get("format") ?? null;
const EXTRAS = args.get("extras") ?? null;
const TROUBLE = args.has("trouble");
const WORD = args.has("word");
const WANT_TYPES = (args.get("want") ?? "").split(",").filter(Boolean);
const CARDS = args.has("cards");
const HOSTFREEZE = args.has("hostfreeze");
const PROXY_PORT = 54399;
const SERVER_PORT = 54400 + Math.floor(Math.random() * 50);
const OUT = join(process.env["AUDIT_OUT"] ?? ".shots/audit-dec-2026", TAG);
mkdirSync(OUT, { recursive: true });

const CHROMIUM = [process.env["PLAYWRIGHT_CHROMIUM"], "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
const PROBE = readFileSync(new URL("./page-probe.js", import.meta.url), "utf8");
const NAMES = ["Ali", "Bo", "Cat", "Dev", "Eve", "Finn", "Gus", "Hana", "Ivy", "Jo", "Kit", "Lou", "Max", "Nia", "Oz", "Pip", "Quin"];
/** Long names for a few seats (16-character names are the room's widest; Joe's rule: never cut with "…"). */
const LONG = new Map([
  [3, "Alexandria Moss"],
  [7, "Bartholomew Kay"],
  [12, "Christabel Ruiz"],
]);

if (!postgresBin()) throw new Error("no PostgreSQL binaries");

const log = (...a: unknown[]) => console.log(`[${new Date().toISOString().slice(11, 23)}]`, ...a);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

let db: LocalDb | null = null;
let rest: RestServer | null = null;
let proxy: RealtimeProxy | null = null;
let server: ChildProcess | null = null;
let browser: Browser | null = null;
const serverLog: { t: number; table: string; type: string; status?: string; phase?: string; round?: number; startedAt?: string | null; slot?: number; submitted?: number | null; score?: number }[] = [];
const notes: Record<string, unknown> = {};

try {
  db = startLocalDb("audit-room-");
  if (db.failed) throw new Error(`migration failed: ${db.failed.file}: ${db.failed.error}`);
  rest = await startRestServer(db.socketDir);
  proxy = await startRealtimeProxy({
    port: PROXY_PORT,
    restUrl: rest.url,
    socketDir: db.socketDir,
    latencyMs: LATENCY,
    onChange(table, type, r) {
      const t = Date.now();
      if (table === "duels" && r)
        serverLog.push({ t, table, type, status: r["status"] as string, phase: r["phase"] as string, round: r["current_round"] as number, startedAt: r["phase_started_at"] as string });
      else if (table === "duel_players" && r && type === "UPDATE")
        serverLog.push({ t, table, type, slot: r["player_slot"] as number, submitted: r["submitted_round"] as number | null });
      else if (table === "round_results" && r) serverLog.push({ t, table, type, slot: r["player_slot"] as number, round: r["round_number"] as number, score: r["score"] as number });
    },
  });
  const origin = DEV ? await startDev() : await startProd();
  const { chromium } = await import("playwright");
  browser = await chromium.launch({ executablePath: CHROMIUM, args: ["--disable-renderer-backgrounding", "--disable-background-timer-throttling"] });
  await run(browser, origin);
} catch (err) {
  console.error("RUN FAILED", err);
  notes["failed"] = err instanceof Error ? err.stack : String(err);
} finally {
  writeFileSync(join(OUT, "server-log.json"), JSON.stringify(serverLog));
  await browser?.close().catch(() => undefined);
  if (server?.pid) {
    try {
      process.kill(-server.pid, "SIGTERM");
    } catch {
      server.kill();
    }
  }
  await proxy?.stop();
  await rest?.stop();
  db?.stop();
}
process.exit(0);

async function startProd(): Promise<string> {
  if (!existsSync(".output/server/index.mjs")) throw new Error("no production build (.output): run the build first");
  server = spawn("node", [".output/server/index.mjs"], {
    stdio: ["ignore", "ignore", "pipe"],
    detached: true,
    env: {
      ...process.env,
      PORT: String(SERVER_PORT),
      HOST: "127.0.0.1",
      NITRO_PORT: String(SERVER_PORT),
      NITRO_HOST: "127.0.0.1",
      SUPABASE_URL: proxy!.url,
      SUPABASE_PUBLISHABLE_KEY: ANON_KEY,
      SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY,
    },
  });
  server.stderr?.on("data", (d: Buffer) => {
    const s = d.toString();
    if (/error/i.test(s)) writeFileSync(join(OUT, "server-stderr.txt"), s, { flag: "a" });
  });
  const origin = `http://127.0.0.1:${SERVER_PORT}`;
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(`${origin}/terms`)).ok) return origin;
    } catch {
      /* not up */
    }
    await sleep(500);
  }
  throw new Error("production server did not start");
}

async function startDev(): Promise<string> {
  // The server-side stand-in for room formats (checkOverride.ts reads globalThis.__duelzCheckStandIns off production).
  const preload = resolve(OUT, "standins.mjs");
  writeFileSync(preload, `globalThis.__duelzCheckStandIns = { __DUELZ_ROOM_FORMATS__: true };\n`);
  server = spawn("npx", ["vite", "dev", "--port", String(SERVER_PORT), "--host", "127.0.0.1", "--strictPort"], {
    stdio: "ignore",
    detached: true,
    env: {
      ...process.env,
      NODE_OPTIONS: `--import ${preload} --max-old-space-size=4096`,
      VITE_SUPABASE_URL: proxy!.url,
      VITE_SUPABASE_PUBLISHABLE_KEY: ANON_KEY,
      SUPABASE_URL: proxy!.url,
      SUPABASE_PUBLISHABLE_KEY: ANON_KEY,
      SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY,
    },
  });
  const origin = `http://127.0.0.1:${SERVER_PORT}`;
  for (let i = 0; i < 240; i++) {
    try {
      if ((await fetch(`${origin}/terms`)).ok) return origin;
    } catch {
      /* not up */
    }
    await sleep(1000);
  }
  throw new Error("dev server did not start");
}

interface Device {
  name: string;
  slot: number;
  page: Page;
  context: BrowserContext;
  size: string;
  slow: boolean;
  logs: unknown[];
}

function q(sql: string): string {
  const out = db!.psql(sql);
  if (!out.ok) throw new Error(`psql: ${out.err}`);
  return out.out.trim();
}

async function openPage(name: string, path: string, w: number, h: number, origin: string, opts: { slow?: boolean; tv?: boolean } = {}): Promise<{ page: Page; context: BrowserContext }> {
  const context = await browser!.newContext({
    viewport: { width: w, height: h },
    hasTouch: !opts.tv,
    isMobile: !opts.tv,
    deviceScaleFactor: 1,
  });
  await context.addInitScript({ content: PROBE });
  if (!DEV) await context.addInitScript({ content: "" });
  else await context.addInitScript({ content: "window.__DUELZ_ROOM_FORMATS__ = true;" });
  const page = await context.newPage();
  page.on("pageerror", (e) => ((notes[`pageerror:${name}`] as string[] | undefined) ?? (notes[`pageerror:${name}`] = [] as string[]) as string[]).push(String(e).slice(0, 300)));
  if (opts.slow) {
    const cdp = await context.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  }
  const t0 = Date.now();
  await page.goto(`${origin}${path}`, { timeout: 180_000, waitUntil: "load" });
  notes[`load:${name}`] = Date.now() - t0;
  return { page, context };
}

async function hydrated(page: Page, sel: string, timeout = 120_000) {
  await page.waitForFunction(
    (s) => {
      const el = document.querySelector(s);
      return !!el && Object.keys(el).some((k) => k.startsWith("__react"));
    },
    sel,
    { timeout },
  );
}

async function waitFor(what: () => boolean, ms: number, step = 250): Promise<boolean> {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (what()) return true;
    await sleep(step);
  }
  return what();
}


async function shot(page: Page | undefined, file: string) {
  if (!SHOTS || !page) return;
  try {
    await page.screenshot({ path: join(OUT, `${file}.png`), timeout: 10_000 });
    metrics[file] = await page.evaluate(METRICS);
  } catch {
    /* a page mid-navigation */
  }
}

async function run(browser: Browser, origin: string) {
  const phoneSize = (i: number) => (i % 2 === 0 ? [390, 844] : [375, 667]) as [number, number];
  const devices: Device[] = [];
  // The host creates the room.
  {
    const [w, h] = phoneSize(0);
    const { page, context } = await openPage("p1", "/rooms", w, h, origin);
    await hydrated(page, "#name");
    await page.fill("#name", NAMES[0]!);
    const t = Date.now();
    await page.getByRole("button", { name: "Create a room" }).click();
    await page.waitForURL(/\/duel\//, { timeout: 120_000 });
    notes["createMs"] = Date.now() - t;
    devices.push({ name: NAMES[0]!, slot: 1, page, context, size: `${w}x${h}`, slow: false, logs: [] });
  }
  const code = devices[0]!.page.url().split("/duel/")[1]!.slice(0, 4);
  const roomId = q(`SELECT id FROM public.duels WHERE room_code = '${code}'`);
  notes["roomCode"] = code;
  // The room's settings (written as the host's sheet would: picks, then rounds:N).
  const tokens = [...PICKS, `rounds:${ROUNDS}`, "groups:2"];
  if (FORMAT || EXTRAS) {
    // Formats are written through the sheet's encoder in the dev run (see formats-run notes); here the raw tokens.
    if (FORMAT) tokens.push(`format:${FORMAT}`);
    for (const x of (EXTRAS ?? "").split(",").filter(Boolean)) tokens.push(`extra:${x}`);
  }
  q(`UPDATE public.duels SET selected_categories = '${JSON.stringify(tokens)}'::jsonb${SCORING === "placings" ? ", scoring_mode = 'placings'" : ""} WHERE id = '${roomId}'`);
  // The others join by the room's link.
  for (let i = 1; i < PLAYERS; i++) {
    const [w, h] = phoneSize(i);
    const name = LONG.get(i) ?? NAMES[i]!;
    const slow = i === SLOW;
    const { page, context } = await openPage(`p${i + 1}`, `/duel/${code}`, w, h, origin, { slow });
    await hydrated(page, "#link-name");
    await page.fill("#link-name", name);
    const t = Date.now();
    await page.getByRole("button", { name: "Join room" }).click();
    const joined = await waitFor(() => Number(q(`SELECT count(*) FROM public.duel_players WHERE duel_id = '${roomId}'`)) === i + 1, 60_000);
    if (!joined) throw new Error(`player ${i + 1} did not join`);
    await page.locator("[data-lobby-player], [data-lobby-grid]").first().waitFor({ timeout: 60_000 }).catch(() => undefined);
    notes[`joinMs:p${i + 1}`] = Date.now() - t;
    devices.push({ name, slot: i + 1, page, context, size: `${w}x${h}`, slow, logs: [] });
  }
  if (CARDS) {
    // Every player an account (a profiles row on their own sign-in), so the room, the TV and the podium draw cards.
    const ids = q(`SELECT string_agg(user_id::text || ':' || player_slot, ',') FROM public.duel_players WHERE duel_id = '${roomId}'`).split(",");
    for (const pair of ids) {
      const [uid, slot] = pair.split(":");
      const user = `${(LONG.get(Number(slot) - 1) ?? NAMES[Number(slot) - 1] ?? "Player").replace(/[^A-Za-z0-9]/g, "")}${slot}`.slice(0, 16);
      const out = db!.psql(`INSERT INTO public.profiles (user_id, username, username_key, colour, date_of_birth, player_number) VALUES ('${uid}', '${user}', lower('${user}'), ${(Number(slot) * 5) % 32}, '1990-01-01', 1)`);
      if (!out.ok) notes[`card:${slot}`] = out.err.slice(0, 200);
    }
    // Phones read the room's cards once (on join), so each phone reloads the lobby to pick its card up, as a player
    // who had signed in before joining would have it.
    for (const d of devices) {
      await d.page.reload({ waitUntil: "load" }).catch(() => undefined);
      await d.page.locator("[data-lobby-player], [data-lobby-grid]").first().waitFor({ timeout: 60_000 }).catch(() => undefined);
    }
  }
  log(`room ${code}: ${devices.length} phones in the lobby`);
  await shot(devices[0]?.page, "phone390-lobby");
  await shot(devices[1]?.page, "phone375-lobby");

  // The 17th player (trouble case): refused.
  if (TROUBLE && PLAYERS >= 16) {
    const { page, context } = await openPage("p17", `/duel/${code}`, 390, 844, origin);
    await hydrated(page, "#link-name").catch(() => undefined);
    const field = await page.locator("#link-name").count();
    if (field) {
      await page.fill("#link-name", "Seventeen");
      await page.getByRole("button", { name: "Join room" }).click().catch(() => undefined);
      await sleep(4000);
    }
    notes["p17"] = { field: field > 0, text: (await page.locator("body").innerText()).slice(0, 400), seats: q(`SELECT count(*) FROM public.duel_players WHERE duel_id = '${roomId}'`) };
    await shot(page, "phone390-17th-player");
    await context.close();
  }

  // The TV.
  let tv: Device | null = null;
  if (TV !== "none") {
    const host = devices[0]!.page;
    const t0 = Date.now();
    await host.getByRole("button", { name: "Room options" }).click();
    await host.getByRole("menuitem", { name: "Show on a TV" }).or(host.getByText("Show on a TV")).first().click();
    await host.locator('[data-tv-sheet="code"]').waitFor({ timeout: 30_000 });
    notes["tvSheetMs"] = Date.now() - t0;
    await shot(host, "phone390-tv-sheet");
    const tvCode = (await host.locator("[data-tv-sheet-code]").innerText()).replace(/\s/g, "");
    await host.keyboard.press("Escape");
    await host.getByRole("button", { name: "Close" }).click({ timeout: 2_000 }).catch(() => undefined);
    const [w, h] = TV.split("x").map(Number) as [number, number];
    const tLoad = Date.now();
    const { page, context } = await openPage("tv", "/tv", w, h, origin, { tv: true });
    await shot(page, `tv${h}-entry-at-load`);
    await page.locator("[data-tv-entry]").waitFor({ timeout: 60_000 });
    notes["tvEntryVisibleMs"] = Date.now() - tLoad;
    await shot(page, `tv${h}-entry`);
    await page.getByLabel("TV code").fill(tvCode);
    const t1 = Date.now();
    await page.getByRole("button", { name: "Show the room" }).click();
    await page.locator("[data-tv-show]").waitFor({ timeout: 60_000 });
    notes["tvFirstViewMs"] = Date.now() - t1;
    const sound = page.getByRole("button", { name: "Sound on" });
    if (await sound.count()) await sound.first().click();
    tv = { name: "TV", slot: 0, page, context, size: `${w}x${h}`, slow: false, logs: [] };
    await sleep(2500);
    await shot(page, `tv${h}-lobby`);
  }

  for (const d of devices) await d.page.evaluate(() => ((window as unknown as { __auditAutoReady: boolean }).__auditAutoReady = true));
  // Random play on every other phone (not the slow one): taps and short swipes in the play area while a round is live,
  // so some players score and finish at different times (the TV's replay, the podium's cards, finished pings).
  let playing = true;
  const mashers = devices.filter((d, i) => i % 2 === 0 && !d.slow && !WORD);
  for (const d of mashers)
    void (async () => {
      const [w, h] = d.size.split("x").map(Number) as [number, number];
      let n = 0;
      while (playing) {
        await sleep(220 + ((n++ * 137) % 300));
        try {
          const onStage = await d.page.locator("[data-arcade-play], [data-puzzle-play], [data-game-stage]").count();
          const hidden = await d.page.locator("[data-answer-reveal], .round-intro").count();
          if (!onStage || hidden) continue;
          const x = Math.round(w * (0.15 + ((n * 0.6180339) % 1) * 0.7));
          const y = Math.round(h * (0.3 + ((n * 0.4142135) % 1) * 0.55));
          if (n % 4 === 0) {
            await d.page.mouse.move(x, y);
            await d.page.mouse.down();
            await d.page.mouse.move(x + ((n % 3) - 1) * 60, y - 50, { steps: 4 });
            await d.page.mouse.up();
          } else await d.page.touchscreen.tap(x, y);
        } catch {
          /* a page between screens */
        }
      }
    })();

  // Start.
  const host = devices[0]!.page;
  await host.getByRole("button", { name: "Start game" }).waitFor({ timeout: 60_000 });
  const tStart = Date.now();
  notes["startClick"] = tStart;
  await host.getByRole("button", { name: "Start game" }).click();
  const started = await waitFor(() => q(`SELECT status FROM public.duels WHERE id = '${roomId}'`) === "in_progress", 60_000);
  if (!started) throw new Error("room did not start");
  notes["roundOrder"] = q(`SELECT round_order::text FROM public.duels WHERE id = '${roomId}'`);
  log(`started: ${notes["roundOrder"]}`);

  // Screens by phase: shots of the first and last rounds, and the trouble cases in round 2.
  const taken = new Set<string>();
  const roundCount = Number(q(`SELECT round_count FROM public.duels WHERE id = '${roomId}'`));
  let lastKey = "";
  const p390 = devices.find((d) => d.size === "390x844")?.page;
  const p375 = devices.find((d) => d.size === "375x667")?.page;
  const tvh = tv ? TV.split("x")[1] : "";
  const plan: Record<string, number[]> = {
    starting: [1500, 3500, 5200],
    round_title: [1500],
    intro: [2500],
    puzzle: [4000],
    reveal: [1200, 5000, 8500],
    result: [2000, 6000],
    standings: [3000, 7000],
    winner_reveal: [2500, 6000, 9000],
    finished: [3000],
    veto: [2000, 8000],
    veto_reveal: [1500, 4000],
    underdog: [2000],
    underdog_reveal: [1500, 4000],
    mystery_reveal: [1500, 4000],
    draft: [2000, 6000],
    draft_reveal: [1500, 4000],
  };
  const troubleDone = new Set<string>();
  const deadline = Date.now() + 30 * 60_000;
  while (Date.now() < deadline) {
    const row = q(`SELECT status || '|' || phase || '|' || current_round || '|' || coalesce(extract(epoch from phase_started_at)*1000, 0)::bigint FROM public.duels WHERE id = '${roomId}'`);
    const [status, phase, roundS, startS] = row.split("|");
    const round = Number(roundS);
    const key = `${status}:${phase}:${round}`;
    const at = Number(startS);
    const ph = status === "finished" ? "finished" : phase!;
    if (key !== lastKey) {
      lastKey = key;
      log(key);
    }
    const shotRound = round <= 1 || round === roundCount || ph === "starting" || ph === "finished" || ph === "winner_reveal" || /veto|underdog|mystery|draft/.test(ph);
    for (const off of plan[ph] ?? []) {
      const id = `${ph}-r${round}-${off}`;
      if (!shotRound || taken.has(id)) continue;
      if (Date.now() - at >= off) {
        taken.add(id);
        const name = `${ph}-r${round}-${(off / 1000).toFixed(1)}s`;
        void shot(p390, `phone390-${name}`);
        void shot(p375, `phone375-${name}`);
        if (tv) void shot(tv.page, `tv${tvh}-${name}`);
      }
    }
    if (TROUBLE || HOSTFREEZE) await trouble(ph, round, at, devices, tv, origin, code, roomId, troubleDone);
    if (status === "finished") {
      await sleep(5000);
      break;
    }
    await sleep(200);
  }
  notes["finishedAt"] = Date.now();
  playing = false;
  // Play again with the TV attached (trouble).
  if (TROUBLE && tv) {
    // The host may have left (trouble: hostleaves): Play again from whichever open phone offers it.
    let againPage = host;
    for (const d of devices) {
      if (d.page.isClosed()) continue;
      if (await d.page.getByRole("button", { name: /Play again|Rematch/i }).count().catch(() => 0)) {
        againPage = d.page;
        break;
      }
    }
    const again = againPage.getByRole("button", { name: /Play again|Rematch/i });
    if (!againPage.isClosed() && (await again.count().catch(() => 0))) {
      const t = Date.now();
      await shot(againPage, "phone-before-play-again");
      await again.first().click({ timeout: 15_000 }).catch((e) => {
        notes["playAgainClickError"] = String(e).slice(0, 600);
      });
      await waitFor(() => q(`SELECT status FROM public.duels WHERE id = '${roomId}'`) === "waiting", 30_000);
      notes["playAgainMs"] = Date.now() - t;
      await sleep(6000);
      notes["playAgainTvShows"] = await tv.page.locator("[data-tv-show]").getAttribute("data-tv-show").catch(() => null);
      await shot(tv.page, `tv${tvh}-after-play-again`);
      await shot(againPage, "phone-after-play-again");
    }
  }
  for (const d of [...devices, ...(tv ? [tv] : [])]) {
    d.logs.push(await d.page.evaluate(() => (window as unknown as { __audit: unknown }).__audit).catch(() => null));
  }
  const out = {
    tag: TAG,
    players: PLAYERS,
    tv: TV,
    picks: PICKS,
    rounds: ROUNDS,
    scoring: SCORING,
    latency: LATENCY,
    dev: DEV,
    format: FORMAT,
    extras: EXTRAS,
    notes,
    proxy: proxy!.stats,
    devices: [...devices, ...(tv ? [tv] : [])].map((d) => ({ name: d.name, slot: d.slot, size: d.size, slow: d.slow, logs: d.logs })),
    results: q(`SELECT coalesce(json_agg(json_build_object('round', round_number, 'slot', player_slot, 'score', score, 'ms', ms_remaining, 'at', submitted_at)), '[]') FROM public.round_results WHERE duel_id = '${roomId}'`),
    puzzles: q(`SELECT coalesce((SELECT json_agg(json_build_object('type', p->>'type', 'limit', puzzle_ms)) FROM (SELECT p, NULL::int AS puzzle_ms FROM jsonb_array_elements(coalesce(nullif(d.puzzles_public, '[]'::jsonb), s.puzzles_public)) p) x), '[]') FROM public.duels d LEFT JOIN public.duel_secrets s ON s.duel_id = d.id WHERE d.id = '${roomId}'`),
    puzzlesFull: q(`SELECT coalesce(nullif(d.puzzles_public, '[]'::jsonb), s.puzzles_public)::text FROM public.duels d LEFT JOIN public.duel_secrets s ON s.duel_id = d.id WHERE d.id = '${roomId}'`),
  };
  writeFileSync(join(OUT, "run.json"), JSON.stringify(out));
  writeFileSync(join(OUT, "metrics.json"), JSON.stringify(metrics, null, 1));
  for (const d of [...devices, ...(tv ? [tv] : [])]) await d.context.close().catch(() => undefined);
  log(`wrote ${join(OUT, "run.json")}`);
}

/** The trouble cases, each once, in round 2 (or round 1 of a short room). */
async function trouble(ph: string, round: number, at: number, devices: Device[], tv: Device | null, origin: string, code: string, roomId: string, done: Set<string>) {
  const r = Math.min(2, ROUNDS);
  if (devices.length < 6 || devices.length >= 16) return;
  // The host's phone frozen (an app switch) across the last round's reveal → results → winner hand-overs: the others
  // step in only 2.5 s after each is due (duel.$code.tsx, `leads`).
  if (HOSTFREEZE && round === ROUNDS && ph === "reveal" && Date.now() - at > 500 && !done.has("hostfrozen")) {
    done.add("hostfrozen");
    void (async () => {
      const hostSlot = Number(q(`SELECT p.player_slot FROM public.duel_players p JOIN public.duels d ON d.id = p.duel_id AND d.host_user_id = p.user_id WHERE d.id = '${roomId}'`) || 1);
      const hostDev = devices.find((x) => x.slot === hostSlot) ?? devices[0]!;
      notes["trouble:hostfrozen:slot"] = hostSlot;
      const cdp = await hostDev.context.newCDPSession(hostDev.page);
      notes["trouble:hostfrozen:at"] = Date.now();
      await cdp.send("Page.setWebLifecycleState", { state: "frozen" });
      await sleep(16_000);
      await cdp.send("Page.setWebLifecycleState", { state: "active" });
      notes["trouble:hostfrozen:until"] = Date.now();
    })();
  }
  if (!TROUBLE || round !== r) return;
  const since = Date.now() - at;
  const once = async (id: string, fn: () => Promise<void>) => {
    if (done.has(id)) return;
    done.add(id);
    log(`trouble: ${id}`);
    try {
      await fn();
    } catch (e) {
      notes[`trouble:${id}:error`] = String(e).slice(0, 300);
    }
  };
  const d = (i: number) => devices[i % devices.length]!;
  if (ph === "puzzle" && since > 3000) {
    // A phone reloads mid-round.
    await once("reload", async () => {
      const p = d(2).page;
      d(2).logs.push(await p.evaluate(() => (window as unknown as { __audit: unknown }).__audit));
      const t = Date.now();
      await p.reload({ waitUntil: "load" });
      await p.locator("[data-game-stage], [data-arcade-play], [data-puzzle-play], [data-answer-reveal]").first().waitFor({ timeout: 60_000 });
      notes["trouble:reloadBackMs"] = Date.now() - t;
      await shot(p, "phone-after-reload");
    });
    // Signal lost for 10 s and 30 s.
    void once("offline10", async () => {
      const x = d(3);
      await x.context.setOffline(true);
      await sleep(10_000);
      await x.context.setOffline(false);
      notes["trouble:offline10:label"] = await x.page.evaluate(() => (window as unknown as { __audit: { ev: [number, string][] } }).__audit.ev.slice(-3));
    });
    void once("offline30", async () => {
      const x = d(4);
      await x.context.setOffline(true);
      await sleep(30_000);
      await x.context.setOffline(false);
      await sleep(3000);
      notes["trouble:offline30:label"] = await x.page.evaluate(() => (window as unknown as { __audit: { ev: [number, string][] } }).__audit.ev.slice(-4));
      await shot(x.page, "phone-after-offline30");
    });
    // App switch: the page frozen for 20 s, then back.
    void once("appswitch", async () => {
      const x = d(5);
      const cdp = await x.context.newCDPSession(x.page);
      await x.page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
      await cdp.send("Page.setWebLifecycleState", { state: "frozen" });
      await sleep(20_000);
      const t = Date.now();
      await cdp.send("Page.setWebLifecycleState", { state: "active" });
      await sleep(4000);
      notes["trouble:appswitch:back"] = { ms: Date.now() - t, ev: await x.page.evaluate(() => (window as unknown as { __audit: { ev: [number, string][] } }).__audit.ev.slice(-4)) };
      await shot(x.page, "phone-after-appswitch");
    });
    // Two tabs on one device: the host's own context opens the room again.
    void once("twotabs", async () => {
      const ctx = d(0).context;
      const p2 = await ctx.newPage();
      await p2.goto(`${origin}/duel/${code}`, { waitUntil: "load" });
      await sleep(6000);
      notes["trouble:twotabs"] = (await p2.locator("body").innerText()).slice(0, 300);
      await shot(p2, "phone-second-tab");
      await p2.close();
    });
    // A player joins late (round 2 under way).
    void once("latejoin", async () => {
      const { page, context } = await openPage("late", `/duel/${code}`, 390, 844, origin);
      await sleep(5000);
      notes["trouble:latejoin"] = (await page.locator("body").innerText()).slice(0, 300);
      await shot(page, "phone-late-join");
      await context.close();
    });
  }
  // The TV drops off mid-room and comes back (round 2's reveal into results).
  if (tv && ph === "reveal" && since > 500)
    void once("tvdrop", async () => {
      await tv.context.setOffline(true);
      notes["trouble:tvdrop:at"] = Date.now();
      await sleep(15_000);
      notes["trouble:tvdrop:phoneSoundsDuring"] = q(`SELECT last_seen_at::text FROM public.room_tv_codes WHERE duel_id = '${roomId}'`);
      await tv.context.setOffline(false);
      notes["trouble:tvback:at"] = Date.now();
    });
  // The host leaves mid-room: their phone closes (a room has no Leave between rounds; only the lobby, the final screens
  // and the drop-out banner offer one). The others carry on; each hand-over then waits for a non-host phone to step in.
  if (ph === "standings" && round === r && since > 1000)
    await once("hostleaves", async () => {
      notes["trouble:hostleaves:at"] = Date.now();
      devices[0]!.logs.push(await devices[0]!.page.evaluate(() => (window as unknown as { __audit: unknown }).__audit).catch(() => null));
      await devices[0]!.context.close();
      (devices[0] as { closed?: boolean }).closed = true;
    });
}
