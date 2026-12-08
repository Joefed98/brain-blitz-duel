/**
 * Audit tool (rooms and TV, Dec 2026; not a check). Screenshots of the room's "finished" pings over a live puzzle round
 * at 375×667 and 390×844: three phones on a production build against the harness (realtime-proxy.ts), a puzzle room,
 * and, 5 s into round 1, two of the players marked finished (duel_players.submitted_round on the local test database,
 * which is all the pings read), so the third phone draws the strip over its game header and goal line.
 *
 *   bun scripts/audit-dec-2026/ping-shots.ts [--picks=pattern,logic,number]
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { Browser, Page } from "playwright";

import { ANON_KEY, SERVICE_KEY, startLocalDb, startRestServer, type LocalDb, type RestServer } from "../server-fn-harness";
import { startRealtimeProxy, type RealtimeProxy } from "./realtime-proxy";

const args = new Map(process.argv.slice(2).map((a) => a.replace(/^--/, "").split("=") as [string, string]));
const PICKS = (args.get("picks") ?? "pattern,logic,number").split(",");
const OUT = join(process.env["AUDIT_OUT"] ?? ".shots/audit-dec-2026", args.get("tag") ?? "pings");
mkdirSync(OUT, { recursive: true });
const PORT = 54490 + Math.floor(Math.random() * 9);
const CHROMIUM = ["/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p) => existsSync(p));
const PROBE = readFileSync(new URL("./page-probe.js", import.meta.url), "utf8");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let db: LocalDb | null = null;
let rest: RestServer | null = null;
let proxy: RealtimeProxy | null = null;
let server: ChildProcess | null = null;
let browser: Browser | null = null;
const notes: Record<string, unknown> = {};
try {
  db = startLocalDb("audit-ping-");
  rest = await startRestServer(db.socketDir);
  proxy = await startRealtimeProxy({ port: 54399, restUrl: rest.url, socketDir: db.socketDir });
  server = spawn("node", [".output/server/index.mjs"], { stdio: "ignore", detached: true, env: { ...process.env, PORT: String(PORT), HOST: "127.0.0.1", NITRO_PORT: String(PORT), NITRO_HOST: "127.0.0.1", SUPABASE_URL: proxy.url, SUPABASE_PUBLISHABLE_KEY: ANON_KEY, SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY } });
  const origin = `http://127.0.0.1:${PORT}`;
  for (let i = 0; i < 120 && !(await fetch(`${origin}/terms`).then((r) => r.ok).catch(() => false)); i++) await sleep(500);
  const { chromium } = await import("playwright");
  browser = await chromium.launch({ executablePath: CHROMIUM });
  const q = (sql: string) => {
    const r = db!.psql(sql);
    if (!r.ok) throw new Error(r.err);
    return r.out.trim();
  };
  const open = async (path: string, w: number, h: number) => {
    const context = await browser!.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
    await context.addInitScript({ content: PROBE });
    const page = await context.newPage();
    await page.goto(`${origin}${path}`, { waitUntil: "load", timeout: 120_000 });
    return page;
  };
  const hydrated = (page: Page, sel: string) => page.waitForFunction((s) => { const el = document.querySelector(s); return !!el && Object.keys(el).some((k) => k.startsWith("__react")); }, sel, { timeout: 120_000 });
  const a = await open("/rooms", 375, 667);
  await hydrated(a, "#name");
  await a.fill("#name", "Ali");
  await a.getByRole("button", { name: "Create a room" }).click();
  await a.waitForURL(/\/duel\//, { timeout: 120_000 });
  const code = a.url().split("/duel/")[1]!.slice(0, 4);
  const roomId = q(`SELECT id FROM public.duels WHERE room_code = '${code}'`);
  q(`UPDATE public.duels SET selected_categories = '${JSON.stringify([...PICKS, "rounds:3", "groups:2"])}'::jsonb WHERE id = '${roomId}'`);
  const others: Page[] = [];
  for (const [name, w, h] of [["Bartholomew Kay", 390, 844], ["Christabel Ruiz", 390, 844]] as const) {
    const p = await open(`/duel/${code}`, w, h);
    await hydrated(p, "#link-name");
    await p.fill("#link-name", name);
    await p.getByRole("button", { name: "Join room" }).click();
    others.push(p);
    await sleep(1500);
  }
  const b = await open(`/duel/${code}`, 390, 844);
  await hydrated(b, "#link-name");
  await b.fill("#link-name", "Bo");
  await b.getByRole("button", { name: "Join room" }).click();
  await sleep(2500);
  for (const p of [a, b, ...others]) await p.evaluate(() => ((window as unknown as { __auditAutoReady: boolean }).__auditAutoReady = true));
  await a.getByRole("button", { name: "Start game" }).click({ timeout: 60_000 });
  for (let i = 0; i < 400 && q(`SELECT phase FROM public.duels WHERE id = '${roomId}'`) !== "puzzle"; i++) await sleep(250);
  notes["order"] = q(`SELECT round_order::text FROM public.duels WHERE id = '${roomId}'`);
  await sleep(4000);
  await a.screenshot({ path: join(OUT, "phone375-puzzle-before-pings.png") });
  await b.screenshot({ path: join(OUT, "phone390-puzzle-before-pings.png") });
  q(`UPDATE public.duel_players SET submitted_round = 1 WHERE duel_id = '${roomId}' AND player_slot IN (2, 3)`);
  await sleep(2500);
  await a.screenshot({ path: join(OUT, "phone375-puzzle-pings.png") });
  await b.screenshot({ path: join(OUT, "phone390-puzzle-pings.png") });
  // Where the strip sits against the goal line and the header, on each phone.
  for (const [tag, p] of [["375", a], ["390", b]] as const)
    notes[tag] = await p.evaluate(() => {
      const box = (s: string) => {
        const el = document.querySelector(s);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right) };
      };
      const ping = [...document.querySelectorAll("*")].find((el) => /finished ✓/.test(el.textContent ?? "") && el.children.length < 6 && el.getBoundingClientRect().height < 60);
      const pr = ping?.getBoundingClientRect();
      return { ping: pr ? { top: Math.round(pr.top), bottom: Math.round(pr.bottom), text: ping!.textContent } : null, goal: box("[data-goal-line], .goal-line, [data-frame-goal]"), header: box("[data-game-frame-header], .game-frame-header, header") };
    });
  writeFileSync(join(OUT, "pings.json"), JSON.stringify(notes, null, 1));
  console.log(JSON.stringify(notes));
} catch (e) {
  console.error("PING RUN FAILED", e);
} finally {
  await browser?.close().catch(() => undefined);
  if (server?.pid) try { process.kill(-server.pid, "SIGTERM"); } catch { /* gone */ }
  await proxy?.stop();
  await rest?.stop();
  db?.stop();
}
process.exit(0);
