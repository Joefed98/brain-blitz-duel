/**
 * How long a player waits, measured on a built app (a tool, not a check; docs/history/speed-and-offline.md, 24 Dec 2026).
 *
 *   NITRO_PRESET=node-server bunx vite build
 *   bun scripts/speed/flow-timing.ts <part…> [--out=.output] [--port=4510] [--json=<file>] [--games=a,b] [--tabs=3]
 *
 * Parts: tabs (every tab, first and second visit), quick
 * (Play to the first arena frame, frame by frame), finish (Practice's buzzer to its result), room (two phones: GO to the
 * first arena frame, buzzer to results), ready (per game: what has downloaded when Ready can be pressed), launch (when the
 * cover lifts on a cold open, and when Play has a game), daily (the Daily Arcade's Play to its first intro).
 * The connection and processor are slowed as flow-lib.ts says; run a "before" and an "after" build the same way.
 */
import { writeFileSync } from "node:fs";

import type { Page } from "playwright";

import { ACTIVE_PUZZLE_TYPES } from "../../src/lib/duel/catalogue";
import { gameDisplayName } from "../../src/lib/duel/gameNames";
import type { PuzzleType } from "../../src/lib/duel/types";
import { playFromCatalogue, showPracticeSide } from "../practice-side-lib";
import { flowOf, go, idle, phone, sizesOf, sleep, startRig, type Phone, type Rig } from "./flow-lib";

const args = process.argv.slice(2);
const opt = (name: string, or: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or;
const parts = args.filter((a) => !a.startsWith("--"));
const result: Record<string, unknown> = {};
const say = (line: string) => console.log(line);

const hydrated = (page: Page, sel: string) =>
  page.waitForFunction((s) => { const el = document.querySelector(s); return !!el && Object.keys(el).some((k) => k.startsWith("__react")); }, sel, { timeout: 90_000 });
const line = (from: number, flow: [number, string][]) => flow.map(([at, s]) => `${at - from} ${s}`).join(" → ");

async function tabs(rig: Rig): Promise<void> {
  const p = await phone(rig, 1);
  await p.page.goto(`${rig.origin}/`, { waitUntil: "load", timeout: 90_000 });
  await hydrated(p.page, '[data-tab="practice"]');
  await idle(p, 2500);
  const order = ["practice", "tournaments", "you", "shop", "play", "practice", "tournaments", "you", "shop", "practice", "play"].filter((t, i, a) => i === 0 || a[i - 1] !== t);
  const rows: Record<string, unknown>[] = [];
  const visits = new Map<string, number>([["play", 1]]);
  for (const tab of order) {
    if ((await p.page.locator(`[data-tab="${tab}"]`).count()) === 0) continue;
    const before = p.got.size;
    // The tap's own moment, in the page.
    const at = await p.page.evaluate((t) => { const el = document.querySelector<HTMLElement>(`[data-tab="${t}"]`)!; const now = Date.now(); el.click(); return now; }, tab);
    await p.page.waitForFunction((t) => document.querySelector('[data-tab][aria-current="page"]')?.getAttribute("data-tab") === t, tab, { timeout: 60_000, polling: "raf" });
    await idle(p, 1500, 20_000);
    const shown = (await flowOf(p.page)).find(([t, s]) => t >= at && s.includes(`tab:${tab}`))![0] - at;
    const sizes = (await sizesOf(p.page)).filter(([t]) => t >= at);
    const settled = (sizes.at(-1)?.[0] ?? at) - at;
    const js = [...p.got.keys()].slice(before).filter((u) => u.endsWith(".js")).length;
    const visit = (visits.get(tab) ?? 0) + 1;
    visits.set(tab, visit);
    rows.push({ tab, visit, shown, settled, requests: p.got.size - before, js });
    say(`tabs  ${tab.padEnd(12)} visit ${visit}: shown ${shown} ms, last change ${settled} ms, ${p.got.size - before} requests (${js} code)`);
  }
  result["tabs"] = rows;
  await p.ctx.close();
}

/** Play on a game's own page to the first arena frame, with everything the connection carried meanwhile. */
async function quick(rig: Rig): Promise<void> {
  const rows: unknown[] = [];
  let n = Number(opt("phone", "30"));
  const games = opt("games", "hover,flip,unblock,wordhunt,snake").split(",");
  // The first game is played twice and its first go dropped: the server's own first deal after starting is not the phone's.
  for (const [at0, game] of [games[0]!, ...games].entries()) {
    const p = await phone(rig, n++);
    try {
      await p.page.goto(`${rig.origin}/practice`, { waitUntil: "load", timeout: 90_000 });
      await showPracticeSide(p.page, game);
      await idle(p, 1500);
      await p.page.getByRole("button", { name: gameDisplayName(game as PuzzleType), exact: true }).first().click();
      const play = p.page.locator(`[data-game-page-play="${game}"]`).first();
      await play.waitFor({ timeout: 60_000 });
      // A quick reader: the page's own warm-up has had this long.
      await sleep(Number(opt("read", "800")));
      const at = await p.page.evaluate((sel) => { document.querySelector<HTMLElement>(sel)!.click(); return Date.now(); }, `[data-game-page-play="${game}"]`);
      await p.page.waitForFunction((t) => (window as unknown as { __flow: [number, string][] }).__flow.some(([when, s]) => when > t && s.split("+").includes("game")), at, { timeout: 100_000 });
      await sleep(500);
      const flow = (await flowOf(p.page)).filter(([t]) => t >= at);
      const first = (test: (s: string) => boolean) => { const f = flow.find(([, s]) => test(s)); return f ? f[0] - at : null; };
      const arena = first((s) => s.split("+").includes("game"))!;
      const counting = first((s) => /count\d/.test(s));
      const digits = [...new Set(flow.map(([, s]) => /count(\d)/.exec(s)?.[1]).filter(Boolean))].join("");
      const net = [...p.got].filter(([, g]) => (g.done ?? Infinity) > at && g.at < at + arena).map(([u, g]) => ({ url: u.split("?")[0]!, kind: kind(u), bytes: g.bytes, from: g.at - at, to: g.done === null ? null : g.done - at }));
      const sums: Record<string, number> = { code: 0, art: 0, sounds: 0, music: 0, data: 0 };
      for (const r of net) sums[r.kind]! += r.bytes;
      const until = (k: string) => Math.max(0, ...net.filter((r) => r.kind === k && r.to !== null && r.from < (counting ?? arena)).map((r) => r.to!));
      rows.push({ game, countdown: counting, arena, digits, sums, last: { data: until("data"), code: until("code"), art: until("art"), sounds: until("sounds"), music: until("music") }, flow: flow.map(([t, s]) => [t - at, s]), net });
      if (at0 === 0) rows.pop();
      else say(`quick ${game.padEnd(10)} Play → 3-2-1 ${counting} ms → arena ${arena} ms (digits ${digits}); on the line meanwhile ${kb(sums)} KB; last needed before the count: data ${until("data")} code ${until("code")} art ${until("art")} sounds ${until("sounds")} music ${until("music")}\n        ${line(at, flow)}`);
    } catch (e) {
      say(`quick ${game}: ${String(e).split("\n")[0]}`);
    }
    await p.ctx.close();
  }
  result["quick"] = rows;
}

/** Practice to its buzzer with an answer that takes `delay` ms to be graded. */
async function finish(rig: Rig): Promise<void> {
  const rows: unknown[] = [];
  const delay = Number(opt("grade-delay", "2000"));
  for (const game of opt("games", "unblock,wordhunt").split(",")) {
    const p = await phone(rig, 4);
    let sent = 0;
    let answered = 0;
    await p.page.route(/_serverFn/, async (route) => {
      if (!/msRemaining/.test(route.request().postData() ?? "")) return route.continue();
      sent ||= Date.now();
      await sleep(delay);
      await route.continue();
      answered ||= Date.now();
    });
    await p.page.goto(`${rig.origin}/practice`, { waitUntil: "load", timeout: 90_000 });
    await playFromCatalogue(p.page, game);
    await p.page.waitForFunction(() => (window as unknown as { __flow: [number, string][] }).__flow.some(([, s]) => s.includes("reveal")), null, { timeout: 240_000 });
    const flow = await flowOf(p.page);
    const saving = await p.page.evaluate(() => (window as unknown as { __saving?: number }).__saving ?? null);
    const reveal = flow.find(([, s]) => s.includes("reveal"))![0];
    rows.push({ game, delay, sentToAnswered: answered - sent, sentToReveal: reveal - sent, savingShown: saving === null ? null : saving - sent });
    say(`finish ${game}: answer sent → reveal ${reveal - sent} ms (server held ${delay} ms)`);
    await p.ctx.close();
  }
  result["finish"] = rows;
}

async function room(rig: Rig): Promise<void> {
  const { origin, sql } = rig;
  const [a, b] = [await phone(rig, 5, { width: 375, height: 667 }), await phone(rig, 6)] as [Phone, Phone];
  await a.page.goto(`${origin}/rooms`, { waitUntil: "load", timeout: 90_000 });
  await hydrated(a.page, "#name");
  await a.page.fill("#name", "Ali");
  await a.page.getByRole("button", { name: "Create a room" }).click();
  await a.page.waitForURL(/\/duel\//, { timeout: 90_000 });
  const code = a.page.url().split("/duel/")[1]!.slice(0, 4);
  const id = (await sql`SELECT id FROM duels WHERE room_code = ${code}`)[0]!["id"] as string;
  await sql`UPDATE duels SET selected_categories = ${sql.json([opt("category", "retro"), "rounds:3"])} WHERE id = ${id}`;
  await b.page.goto(`${origin}/duel/${code}`, { waitUntil: "load", timeout: 90_000 });
  await hydrated(b.page, "#link-name");
  await b.page.fill("#link-name", "Bo");
  await b.page.getByRole("button", { name: "Join room" }).click();
  await a.page.getByRole("button", { name: "Start game" }).waitFor({ timeout: 60_000 });
  for (let i = 0; i < 100 && (await sql`SELECT 1 FROM duel_players WHERE duel_id = ${id}`).length < 2; i++) await sleep(300);
  await sleep(1500);
  await a.page.getByRole("button", { name: "Start game" }).click();
  const phases: { phase: string; round: number; start: number; seen: number }[] = [];
  const until = Date.now() + 260_000;
  let readied = false;
  const wantedReady = !args.includes("--no-ready");
  while (Date.now() < until) {
    const r = (await sql`SELECT phase, current_round, phase_started_at FROM duels WHERE id = ${id}`)[0]!;
    const start = Date.parse(String((r["phase_started_at"] as Date | null)?.toISOString?.() ?? r["phase_started_at"]));
    const last = phases.at(-1);
    if (!last || last.phase !== r["phase"] || last.round !== r["current_round"]) phases.push({ phase: r["phase"] as string, round: r["current_round"] as number, start, seen: Date.now() });
    if (wantedReady && !readied && r["phase"] === "intro") {
      readied = true;
      void Promise.all([a, b].map((p) => p.page.getByRole("button", { name: /^Ready/ }).first().click({ timeout: 30_000 }).catch(() => undefined)));
    }
    if (r["phase"] === "standings" || (r["current_round"] as number) > 1) break;
    await sleep(20);
  }
  await sleep(2000);
  const out: Record<string, unknown> = { phases };
  for (const [name, p] of [["host", a], ["guest", b]] as const) {
    const flow = await flowOf(p.page);
    const introAt = flow.find(([, s]) => s.includes("instructions"))?.[0] ?? 0;
    const goAt = flow.find(([t, s]) => t > introAt && s.includes("GO"))?.[0] ?? null;
    const gameAt = flow.find(([t, s]) => t > introAt && s.split("+").includes("game"))?.[0] ?? null;
    const revealAt = flow.find(([t, s]) => t > (gameAt ?? 0) && s.includes("reveal"))?.[0] ?? null;
    const reveal = phases.find((x) => x.phase === "reveal")?.start ?? 0;
    out[name] = { goToArena: goAt && gameAt ? gameAt - goAt : null, buzzerPhaseToReveal: revealAt ? revealAt - reveal : null, flow: flow.filter(([t]) => t > introAt - 50).map(([t, s]) => [t - introAt, s]) };
    say(`room  ${name}: GO → arena ${goAt && gameAt ? gameAt - goAt : "?"} ms; reveal shown ${revealAt ? revealAt - reveal : "?"} ms after the room moved\n        ${line(introAt, flow.filter(([t]) => t > introAt - 50))}`);
  }
  const intro = phases.find((x) => x.phase === "intro");
  const puzzle = phases.find((x) => x.phase === "puzzle");
  // A phase the server doesn't stamp (the room starting) has no time of its own.
  const from = phases.find((x) => Number.isFinite(x.start))?.start ?? 0;
  say(`room  server: ${phases.map((x) => (Number.isFinite(x.start) ? `${x.phase} +${x.start - from}` : `${x.phase} (no stamp)`)).join(", ")}${intro && puzzle ? `; play clock starts ${puzzle.start - intro.start} ms after the intro's first stamp` : ""}`);
  result["room"] = out;
  await a.ctx.close();
  await b.ctx.close();
}

const isMusic = (u: string) => /\/sounds\/(music_|[^/]*_loop|[^/]*_bed)/i.test(u);
const kind = (u: string) => (/\/music\//.test(u) || isMusic(u) ? "music" : /\/sounds\/|\.(mp3|ogg|wav|m4a)$/.test(u) ? "sounds" : /\.(js|css)$/.test(u) ? "code" : /\.(png|webp|avif|jpe?g|svg|glb|ktx2|bin)$/.test(u) ? "art" : "data");

async function ready(rig: Rig): Promise<void> {
  const games = opt("games", "") ? opt("games", "").split(",") : [...ACTIVE_PUZZLE_TYPES];
  const rows: Record<string, unknown>[] = [];
  const queue = [...games];
  let n = 20;
  await Promise.all(Array.from({ length: Number(opt("tabs", "3")) }, async () => {
    for (let game = queue.shift(); game; game = queue.shift()) {
      const p = await phone(rig, (n = (n % 230) + 1), { cpu: 1 });
      try {
        await p.page.goto(`${rig.origin}/practice`, { waitUntil: "load", timeout: 90_000 });
        await showPracticeSide(p.page, game);
        await p.page.mouse.click(5, 5);
        await idle(p, 700, 15_000);
        const before = new Map([...p.got].map(([u, g]) => [u, g.bytes]));
        const at = Date.now();
        await go(p.page, `/practice?game=${game}`);
        await p.page.waitForFunction(() => { const b = [...document.querySelectorAll("button")].find((x) => /^Ready/.test(x.textContent ?? "")); return !!b && !(b as HTMLButtonElement).disabled; }, null, { timeout: 60_000, polling: 30 });
        const wait = Date.now() - at;
        // Finished by now: what Ready could have waited for. Music is counted whole or not at all by its own rule: whatever
        // of it had come down the line by then.
        const atReady: Record<string, number> = { code: 0, art: 0, sounds: 0, data: 0, music: 0 };
        for (const [u, g] of p.got) if (g.done !== null || kind(u) === "music") atReady[kind(u)]! += Math.max(0, g.bytes - (before.get(u) ?? 0));
        rows.push({ game, wait, atReady, files: [...p.got].filter(([u, g]) => !before.has(u) && g.done !== null).map(([u, g]) => [u.split("?")[0], g.bytes]) });
        say(`ready ${game.padEnd(14)} ${String(wait).padStart(5)} ms  waited for ${kb(Object.fromEntries(Object.entries(atReady).filter(([k]) => k !== "music")))}  music on the line meanwhile ${Math.round(atReady["music"]! / 1024)}`);
      } catch (e) {
        rows.push({ game, error: String(e).split("\n")[0] });
        say(`ready ${game}: ${String(e).split("\n")[0]}`);
      }
      await p.ctx.close();
    }
  }));
  result["ready"] = rows;
}
const kb = (o: Record<string, number>) => Object.entries(o).map(([k, v]) => `${k} ${Math.round(v / 1024)}`).join(" ");

/** A cold open: when the launch cover lifts, and when Home's first card has something to play. */
async function launch(r: Rig): Promise<void> {
  for (let run = 1; run <= 3; run++) {
    const p = await phone(r, 60 + run);
    await p.ctx.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false });
      const seen = { lifted: 0, ready: 0 };
      (window as unknown as { __launch: typeof seen }).__launch = seen;
      const look = () => {
        const cover = document.querySelector("[data-launch]");
        if (!seen.lifted && cover && (cover.hasAttribute("data-leaving") || cover.hasAttribute("data-done"))) seen.lifted = Math.round(performance.now());
        const card = document.querySelector("[data-hp-banner]");
        if (!seen.ready && card && card.getAttribute("data-hp-banner") !== "pending") seen.ready = Math.round(performance.now());
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    await p.page.goto(`${r.origin}/`, { waitUntil: "commit" });
    const read = () => p.page.evaluate(() => (window as unknown as { __launch: { lifted: number; ready: number } }).__launch);
    for (let i = 0; i < 300 && !(await read().catch(() => null))?.lifted; i++) await sleep(100);
    await sleep(4000);
    const { lifted, ready } = await read();
    say(`launch run ${run}: cover lifts ${lifted} ms, Play has a game ${ready || "never"} ms, uncovered and not ready ${ready ? Math.max(0, ready - lifted) : "to the end"} ms`);
    await p.ctx.close();
  }
}

/** The Daily Arcade's Play to its first intro, from its page. The first go is dropped, as in quick. */
async function daily(r: Rig): Promise<void> {
  for (let run = 0; run <= 3; run++) {
    const p = await phone(r, 80 + run);
    await p.ctx.addInitScript(() => { try { localStorage.setItem("duelz-name", "Ali"); } catch { /* ignore */ } });
    await p.page.goto(`${r.origin}/daily?kind=arcade`, { waitUntil: "load", timeout: 90_000 });
    const play = p.page.locator("[data-daily-play]").first();
    await play.waitFor({ timeout: 60_000 });
    const field = p.page.locator("[data-daily-screen] input").first();
    if (await field.count()) await field.fill("Ali");
    await sleep(Number(opt("read", "800")));
    const at = Date.now();
    await p.page.evaluate(() => document.querySelector<HTMLElement>("[data-daily-play]")!.click());
    await p.page.waitForFunction(() => /\bReady\b/.test([...document.querySelectorAll("button")].map((b) => b.textContent).join(" ")), null, { timeout: 90_000, polling: 30 });
    if (run > 0) say(`daily run ${run}: Play → its first intro ${Date.now() - at} ms`);
    await p.ctx.close();
  }
}

const rig = await startRig(opt("out", ".output"), Number(opt("port", "4510")));
try {
  const all: Record<string, (r: Rig) => Promise<void>> = { tabs, quick, finish, room, ready, launch, daily };
  for (const part of parts) await all[part]!(rig).catch((e: unknown) => say(`${part}: ${String(e).split("\n").slice(0, 3).join(" ")}`));
} finally {
  await rig.stop();
}
if (opt("json", "")) writeFileSync(opt("json", ""), JSON.stringify(result, null, 1));
process.exit(0);
