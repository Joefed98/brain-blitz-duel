/**
 * Audit tool (rooms and TV, Dec 2026; not a check). The word round trip in a room: two phones (one at 4× CPU slowdown)
 * on a production build against the harness (realtime-proxy.ts stands in Realtime), a room of Word rounds dealt until
 * round 1 is Nucleus; each phone then enters real words (from the server's own dictionary over the round's letters)
 * by tapping the tiles and Enter, and the page times Enter → the word showing as found (the accepted chip).
 *
 *   bun scripts/audit-dec-2026/word-run.ts [--latency=0] [--tag=word]
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { Browser, Page } from "playwright";

import { isWord } from "../../src/lib/duel/dictionary.server";
import { ANON_KEY, SERVICE_KEY, startLocalDb, startRestServer, type LocalDb, type RestServer } from "../server-fn-harness";
import { startRealtimeProxy, type RealtimeProxy } from "./realtime-proxy";

const args = new Map(process.argv.slice(2).map((a) => a.replace(/^--/, "").split("=") as [string, string]));
const LATENCY = Number(args.get("latency") ?? 0);
const TAG = args.get("tag") ?? `word-l${LATENCY}`;
const OUT = join(process.env["AUDIT_OUT"] ?? ".shots/audit-dec-2026", TAG);
mkdirSync(OUT, { recursive: true });
const PORT = 54470 + Math.floor(Math.random() * 20);
const CHROMIUM = ["/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p) => existsSync(p));
const PROBE = readFileSync(new URL("./page-probe.js", import.meta.url), "utf8");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

let db: LocalDb | null = null;
let rest: RestServer | null = null;
let proxy: RealtimeProxy | null = null;
let server: ChildProcess | null = null;
let browser: Browser | null = null;
const out: Record<string, unknown> = { latency: LATENCY, tries: 0 };
try {
  db = startLocalDb("audit-word-");
  rest = await startRestServer(db.socketDir);
  proxy = await startRealtimeProxy({ port: 54399, restUrl: rest.url, socketDir: db.socketDir, latencyMs: LATENCY });
  server = spawn("node", [".output/server/index.mjs"], {
    stdio: "ignore",
    detached: true,
    env: { ...process.env, PORT: String(PORT), HOST: "127.0.0.1", NITRO_PORT: String(PORT), NITRO_HOST: "127.0.0.1", SUPABASE_URL: proxy.url, SUPABASE_PUBLISHABLE_KEY: ANON_KEY, SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY },
  });
  const origin = `http://127.0.0.1:${PORT}`;
  for (let i = 0; i < 120 && !(await fetch(`${origin}/terms`).then((r) => r.ok).catch(() => false)); i++) await sleep(500);
  const { chromium } = await import("playwright");
  browser = await chromium.launch({ executablePath: CHROMIUM });
  const q = (sql: string) => {
    const r = db!.psql(sql);
    if (!r.ok) throw new Error(r.err);
    return r.out.trim();
  };
  const open = async (path: string, slow: boolean) => {
    const context = await browser!.newContext({ viewport: { width: slow ? 375 : 390, height: slow ? 667 : 844 }, hasTouch: true, isMobile: true });
    await context.addInitScript({ content: PROBE });
    const page = await context.newPage();
    if (slow) await (await context.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.goto(`${origin}${path}`, { waitUntil: "load", timeout: 120_000 });
    return page;
  };
  const hydrated = (page: Page, sel: string) =>
    page.waitForFunction((s) => {
      const el = document.querySelector(s);
      return !!el && Object.keys(el).some((k) => k.startsWith("__react"));
    }, sel, { timeout: 120_000 });

  let pages: Page[] = [];
  let roomId = "";
  for (let attempt = 1; attempt <= 25; attempt++) {
    out["tries"] = attempt;
    for (const p of pages) await p.context().close();
    const host = await open("/rooms", false);
    await hydrated(host, "#name");
    await host.fill("#name", "Ali");
    await host.getByRole("button", { name: "Create a room" }).click();
    await host.waitForURL(/\/duel\//, { timeout: 120_000 });
    const code = host.url().split("/duel/")[1]!.slice(0, 4);
    roomId = q(`SELECT id FROM public.duels WHERE room_code = '${code}'`);
    q(`UPDATE public.duels SET selected_categories = '["word","rounds:3","groups:2"]'::jsonb WHERE id = '${roomId}'`);
    const guest = await open(`/duel/${code}`, true);
    await hydrated(guest, "#link-name");
    await guest.fill("#link-name", "Bo");
    await guest.getByRole("button", { name: "Join room" }).click();
    for (let i = 0; i < 120 && q(`SELECT count(*) FROM public.duel_players WHERE duel_id = '${roomId}'`) !== "2"; i++) await sleep(250);
    pages = [host, guest];
    await host.getByRole("button", { name: "Start game" }).click({ timeout: 60_000 });
    for (let i = 0; i < 120 && q(`SELECT status FROM public.duels WHERE id = '${roomId}'`) !== "in_progress"; i++) await sleep(250);
    const order = JSON.parse(q(`SELECT round_order::text FROM public.duels WHERE id = '${roomId}'`)) as string[];
    console.log(`try ${attempt}: ${order.join(", ")}`);
    if (order.includes("wordsmith")) {
      out["round"] = order.indexOf("wordsmith") + 1;
      break;
    }
    q(`UPDATE public.duels SET disbanded_at = now() WHERE id = '${roomId}'`);
  }
  for (const p of pages) await p.evaluate(() => ((window as unknown as { __auditAutoReady: boolean }).__auditAutoReady = true));
  const wr = Number(out["round"]);
  for (let i = 0; i < 2400 && q(`SELECT current_round || ':' || phase FROM public.duels WHERE id = '${roomId}'`) !== `${wr}:puzzle`; i++) await sleep(250);
  const letters = JSON.parse(q(`SELECT puzzle->'letters' FROM public.duel_round_puzzles WHERE duel_id = '${roomId}' AND round_number = ${wr}`)) as string[];
  out["letters"] = letters.join("");
  // Real words from the server's own dictionary over the round's letters (each tile once).
  const words = new Set<string>();
  const walk = (prefix: string, used: number[]) => {
    if (prefix.length >= 4 && isWord(prefix.toLowerCase())) words.add(prefix);
    if (prefix.length >= 6 || words.size > 60) return;
    letters.forEach((l, i) => {
      if (!used.includes(i)) walk(prefix + l.toUpperCase(), [...used, i]);
    });
  };
  walk("", []);
  const list = [...words].sort((a, b) => a.length - b.length || a.localeCompare(b));
  out["wordsFound"] = list.length;
  await Promise.all(pages.map((p) => p.locator("[data-wordsmith-tile]").first().waitFor({ timeout: 60_000 })));
  const play = async (page: Page, mine: string[]) => {
    const times: { word: string; ms: number | null }[] = [];
    for (const word of mine) {
      const ms = await page.evaluate(async (w) => {
        const tiles = [...document.querySelectorAll<HTMLElement>("[data-wordsmith-tile]")];
        const used = new Set<number>();
        for (const ch of w) {
          const i = tiles.findIndex((t, k) => !used.has(k) && (t.textContent ?? "").trim().toUpperCase().startsWith(ch));
          if (i < 0) return -1;
          used.add(i);
          (tiles[i]!.querySelector("button") ?? tiles[i]!).click();
          await new Promise((r) => requestAnimationFrame(() => r(null)));
        }
        const enter = [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Enter") as HTMLButtonElement | undefined;
        if (!enter) return -2;
        const t0 = performance.now();
        enter.click();
        return await new Promise<number>((resolve) => {
          const check = () => {
            const chip = document.querySelector(".accepted-word-chip");
            if (chip && (chip.textContent ?? "").toUpperCase().includes(w)) {
              resolve(performance.now() - t0);
              return true;
            }
            return false;
          };
          const mo = new MutationObserver(() => check() && mo.disconnect());
          mo.observe(document.body, { subtree: true, childList: true, characterData: true });
          setTimeout(() => {
            mo.disconnect();
            resolve(-3);
          }, 8000);
        });
      }, word);
      times.push({ word, ms: ms >= 0 ? Math.round(ms) : ms });
      await sleep(300);
    }
    return times;
  };
  const [fast, slow] = await Promise.all([play(pages[0]!, list.filter((_, i) => i % 2 === 0).slice(0, 14)), play(pages[1]!, list.filter((_, i) => i % 2 === 1).slice(0, 14))]);
  out["normal"] = fast;
  out["slow"] = slow;
  writeFileSync(join(OUT, "word.json"), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out));
} catch (e) {
  console.error("WORD RUN FAILED", e);
} finally {
  await browser?.close().catch(() => undefined);
  if (server?.pid) {
    try {
      process.kill(-server.pid, "SIGTERM");
    } catch {
      /* gone */
    }
  }
  await proxy?.stop();
  await rest?.stop();
  db?.stop();
}
process.exit(0);
