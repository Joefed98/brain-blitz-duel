/**
 * What scripts/speed/flow-timing.ts measures with (a tool, not a check): a built app served beside the server-function
 * harness's database, and phones in headless Chromium on a slowed connection and processor.
 *
 * Supabase is the harness's REST stand-in behind the built-in project address, with Realtime played by this file: it
 * accepts the app's channel joins and sends row changes of the room's tables `REALTIME_MS` after they are written. So a
 * room here is told of a change as a live one is; the figure itself is a stand-in, not a measurement of the live service.
 */
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { Browser, BrowserContext, Page, WebSocketRoute } from "playwright";
import postgres from "postgres";

import { ANON_KEY, SERVICE_KEY, startLocalDb, startRestServer, userToken, type LocalDb, type RestServer } from "../server-fn-harness";

/** A change's way from the database to a phone, and a phone's request's to the server, one way each (ms). */
export const REALTIME_MS = 80;
export const LATENCY_MS = 100;
/** The connection (bytes a second) and processor slowdown: as docs/audit-dec24/flow-and-loading.md's "slow" runs. */
export const DOWN_BPS = 750_000;
export const UP_BPS = 200_000;
export const CPU = 4;

export interface Rig {
  origin: string;
  db: LocalDb;
  rest: RestServer;
  sql: postgres.Sql;
  browser: Browser;
  stop(): Promise<void>;
}

export async function startRig(out: string, port: number): Promise<Rig> {
  if (!existsSync(`${out}/server/index.mjs`)) throw new Error(`no build at ${out}`);
  const db = startLocalDb("flow-timing-");
  if (db.failed) throw new Error(`${db.failed.file}: ${db.failed.error}`);
  const rest = await startRestServer(db.socketDir);
  const sql = postgres({ path: join(db.socketDir, ".s.PGSQL.5432"), user: "postgres", database: "postgres", max: 6, onnotice: () => {} });
  const env = { ...process.env, PORT: String(port), HOST: "127.0.0.1", NITRO_PORT: String(port), NITRO_HOST: "127.0.0.1", SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY, SUPABASE_URL: rest.url, SUPABASE_PUBLISHABLE_KEY: ANON_KEY, PRACTICE_SEAL_KEY: "" };
  const server: ChildProcess = spawn("node", [`${out}/server/index.mjs`], { stdio: "ignore", env });
  const origin = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 120; i++) {
    if (await fetch(`${origin}/terms`).then((r) => r.ok, () => false)) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  // The phone's side of it: HTTP/2 and compressed, as the live site is (edge.mjs).
  const pems = mkdtempSync(join(tmpdir(), "flow-edge-"));
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", `${pems}/key.pem`, "-out", `${pems}/cert.pem`, "-days", "2", "-subj", "/CN=localhost"], { stdio: "ignore" });
  const edge = spawn("node", [join(import.meta.dir, "edge.mjs"), String(port + 1), String(port), `${pems}/key.pem`, `${pems}/cert.pem`], { stdio: ["ignore", "pipe", "inherit"] });
  await new Promise((r) => edge.stdout!.once("data", r));
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium", args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
  return {
    origin: `https://localhost:${port + 1}`, db, rest, sql, browser,
    async stop() {
      await browser.close().catch(() => undefined);
      edge.kill("SIGKILL");
      rmSync(pems, { recursive: true, force: true });
      server.kill("SIGKILL");
      await sql.end({ timeout: 1 }).catch(() => undefined);
      await rest.stop();
      db.stop();
    },
  };
}

type Row = Record<string, unknown>;
const TABLES = { duels: "id", duel_players: "duel_id", round_results: "duel_id", duel_round_puzzles: "duel_id" } as const;

/** Supabase Realtime for one phone: channel joins answered, and the joined room's row changes sent. */
function realtime(ws: WebSocketRoute, sql: postgres.Sql): void {
  const timers: ReturnType<typeof setInterval>[] = [];
  const send = (v2: boolean, topic: string, event: string, payload: unknown, ref: string | null, joinRef: string | null) =>
    setTimeout(() => {
      try {
        ws.send(v2 ? JSON.stringify([joinRef, ref, topic, event, payload]) : JSON.stringify({ topic, event, payload, ref, join_ref: joinRef }));
      } catch { /* closed */ }
    }, REALTIME_MS);
  ws.onMessage((raw) => {
    if (typeof raw !== "string") return;
    const m = JSON.parse(raw) as unknown;
    const v2 = Array.isArray(m);
    const [joinRef, ref, topic, event, payload] = v2 ? (m as [string, string, string, string, Row]) : ((o) => [o.join_ref, o.ref, o.topic, o.event, o.payload] as [string, string, string, string, Row])(m as { join_ref: string; ref: string; topic: string; event: string; payload: Row });
    if (event !== "phx_join") {
      if (event === "heartbeat" || event === "phx_leave" || event === "access_token") send(v2, topic, "phx_reply", { status: "ok", response: {} }, ref, joinRef);
      return;
    }
    const wanted = ((payload["config"] as Row | undefined)?.["postgres_changes"] ?? []) as { event: string; schema: string; table: string; filter?: string }[];
    const bound = wanted.map((w, i) => ({ ...w, id: i + 1 }));
    send(v2, topic, "phx_reply", { status: "ok", response: { postgres_changes: bound } }, ref, joinRef);
    const room = /id=eq\.([0-9a-f-]{36})/.exec(wanted.find((w) => w.table === "duels")?.filter ?? "")?.[1];
    if (!room) return;
    const last = new Map<string, Map<string, string>>();
    let busy = false;
    timers.push(setInterval(async () => {
      if (busy) return;
      busy = true;
      try {
        for (const [table, key] of Object.entries(TABLES)) {
          const mine = bound.filter((b) => b.table === table);
          if (!mine.length) continue;
          const rows = await sql`SELECT to_json(t) AS row FROM ${sql(table)} t WHERE ${sql(key)} = ${room}`;
          const before = last.get(table);
          const now = new Map(rows.map((r) => { const row = r["row"] as Row; return [String(row["id"] ?? row["round_number"]), JSON.stringify(row)] as const; }));
          last.set(table, now);
          if (!before) continue;
          for (const [id, text] of now) {
            if (before.get(id) === text) continue;
            const type = before.has(id) ? "UPDATE" : "INSERT";
            const ids = mine.filter((b) => b.event === "*" || b.event === type).map((b) => b.id);
            if (ids.length) send(v2, topic, "postgres_changes", { ids, data: { schema: "public", table, commit_timestamp: new Date().toISOString(), type, record: JSON.parse(text), old_record: {}, columns: [], errors: null } }, null, null);
          }
        }
      } catch { /* the database is stopping */ } finally { busy = false; }
    }, 25));
  });
  ws.onClose(() => timers.forEach(clearInterval));
}

export interface Phone {
  ctx: BrowserContext;
  page: Page;
  /** Bytes received of every finished or running request, by address. */
  got: Map<string, { bytes: number; at: number; done: number | null }>;
}

/** One phone: its own guest and network address, first-run screens done, the connection and processor slowed. */
export async function phone(rig: Rig, n: number, opts: { cpu?: number; slow?: boolean; width?: number; height?: number } = {}): Promise<Phone> {
  const user = crypto.randomUUID();
  await rig.sql`INSERT INTO auth.users (id, is_anonymous) VALUES (${user}, true) ON CONFLICT DO NOTHING`;
  const ctx = await rig.browser.newContext({ viewport: { width: opts.width ?? 390, height: opts.height ?? 844 }, hasTouch: true, isMobile: true, ignoreHTTPSErrors: true, serviceWorkers: "block", extraHTTPHeaders: { "cf-connecting-ip": `203.0.113.${n}` } });
  const wait = () => new Promise((r) => setTimeout(r, opts.slow === false ? 0 : LATENCY_MS));
  await ctx.route(/supabase\.co\//, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "access-control-expose-headers": "*" };
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    await wait();
    if (url.pathname.startsWith("/auth/v1/")) {
      const now = Math.floor(Date.now() / 1000);
      const me = { id: user, aud: "authenticated", role: "authenticated", is_anonymous: true, app_metadata: {}, user_metadata: {} };
      return route.fulfill({ status: 200, contentType: "application/json", headers: cors, body: JSON.stringify(url.pathname.endsWith("/user") ? me : { access_token: userToken(user), token_type: "bearer", expires_in: 3600, expires_at: now + 3600, refresh_token: "r", user: me }) });
    }
    try {
      const headers = { ...req.headers() };
      delete headers["host"];
      delete headers["content-length"];
      // The build carries the live project's public key; the stand-in knows its own.
      if (headers["authorization"] === `Bearer ${headers["apikey"]}`) headers["authorization"] = `Bearer ${ANON_KEY}`;
      headers["apikey"] = ANON_KEY;
      const answer = await fetch(`${rig.rest.url}${url.pathname}${url.search}`, { method: req.method(), headers, body: req.postDataBuffer() ?? undefined });
      const kept: Record<string, string> = { ...cors };
      for (const name of ["content-type", "content-range"]) if (answer.headers.get(name)) kept[name] = answer.headers.get(name)!;
      return await route.fulfill({ status: answer.status, headers: kept, body: Buffer.from(await answer.arrayBuffer()) });
    } catch {
      return route.abort().catch(() => undefined);
    }
  });
  await ctx.routeWebSocket(/supabase\.co\/realtime/, (ws) => realtime(ws, rig.sql));
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem("duelz-terms:v1", JSON.stringify({ version: 1, agreedAt: "2026-10-20T12:00:00.000Z" }));
      localStorage.setItem("duelz-onboarding:v1", "1");
      localStorage.setItem("duelz_onboarding_seen", "1");
    } catch { /* ignore */ }
  });
  await ctx.addInitScript(sampler);
  const page = await ctx.newPage();
  const got: Phone["got"] = new Map();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  if (opts.slow !== false) await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: LATENCY_MS, downloadThroughput: DOWN_BPS, uploadThroughput: UP_BPS });
  if ((opts.cpu ?? CPU) > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: opts.cpu ?? CPU });
  const urls = new Map<string, string>();
  cdp.on("Network.requestWillBeSent", (e) => {
    let url = e.request.url.replace(rig.origin, "");
    // Every server call is its own row (they share one address).
    if (/_serverFn|supabase\.co/.test(url)) url += `#${got.size}`;
    urls.set(e.requestId, url);
    if (!got.has(url)) got.set(url, { bytes: 0, at: Date.now(), done: null });
  });
  cdp.on("Network.dataReceived", (e) => {
    const g = got.get(urls.get(e.requestId) ?? "");
    if (g) g.bytes += e.encodedDataLength || e.dataLength;
  });
  cdp.on("Network.loadingFinished", (e) => {
    const g = got.get(urls.get(e.requestId) ?? "");
    if (!g) return;
    g.done = Date.now();
    // What crossed the line, headers and all: the running count above can be of the unpacked text.
    if (e.encodedDataLength > 0) g.bytes = e.encodedDataLength;
  });
  return { ctx, page, got };
}

/** In the page, every animation frame: what a player sees, noted each time it changes ([Date.now(), state]). */
function sampler(): void {
  const w = window as unknown as { __flow: [number, string][]; __size: [number, number][] };
  w.__flow = [];
  w.__size = [];
  let last = "";
  let size = -1;
  const has = (s: string) => document.querySelector(s) !== null;
  // Class lookups are kept live by the browser, so on a tab's page a frame costs next to nothing to read.
  const bars = document.getElementsByClassName("app-tabbar");
  const all = document.getElementsByTagName("*");
  const read = () => {
    const parts: string[] = [];
    const tab = bars[0]?.querySelector('[data-tab][aria-current="page"]');
    if (tab) return `tab:${tab.getAttribute("data-tab")}${has("[data-practice-notice]") ? "+notice" : ""}`;
    if (has("[data-game-page]")) parts.push("gamepage");
    const digit = document.querySelector(".intro-countdown-number");
    if (has(".round-intro-content")) parts.push("instructions");
    else if (digit) parts.push(`count${digit.textContent}`);
    else if (has(".round-intro")) parts.push("bare-intro");
    if (has("[data-round-connecting]")) parts.push("connecting");
    if (has(".go-release")) parts.push("GO");
    if (has("[data-game-loading]")) parts.push("stage-loading");
    if (has(".game-frame-stage, [data-arcade-play], [data-game-stage]") && !has("[data-game-loading]")) parts.push(has("[data-reveal-players], [data-reveal-summary]") ? "reveal" : "game");
    else if (has("[data-reveal-players], [data-reveal-summary]")) parts.push("reveal");
    if (has("[data-practice-notice], [data-practice-notice-retry], [data-game-page-notice]")) parts.push("notice");
    if ((document.body?.textContent ?? "").includes("Making a puzzle")) parts.push("loader");
    return parts.join("+") || "blank";
  };
  const frame = () => {
    if (document.body) {
      const state = read();
      if (state !== last) w.__flow.push([Date.now(), (last = state)]);
      const n = all.length;
      if (Math.abs(n - size) > 3) w.__size.push([Date.now(), (size = n)]);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

export const flowOf = (page: Page) => page.evaluate(() => (window as unknown as { __flow: [number, string][] }).__flow);
export const sizesOf = (page: Page) => page.evaluate(() => (window as unknown as { __size: [number, number][] }).__size);
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Waits until no request has been running and nothing started for `quiet` ms (at most `max`). */
export async function idle(p: Phone, quiet = 1200, max = 60_000): Promise<void> {
  const end = Date.now() + max;
  let since = Date.now();
  let count = -1;
  while (Date.now() < end) {
    const busy = [...p.got.values()].some((g) => g.done === null && Date.now() - g.at < 15_000);
    if (busy || p.got.size !== count) since = Date.now();
    count = p.got.size;
    if (Date.now() - since >= quiet) return;
    await sleep(100);
  }
}

/** A client-side move to an address, as the app's own links make. */
export async function go(page: Page, url: string): Promise<void> {
  await page.evaluate((u) => {
    history.pushState(null, "", u);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, url);
}
