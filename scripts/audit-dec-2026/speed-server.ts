/**
 * Speed audit (Dec 2026), report only: the server calls a player meets outside a room, on the local harness.
 * 1. A fresh guest does what a newcomer does (Home, Games, a game's page, a Nucleus round with a word typed, a
 *    Strikeout round with a key, a Flash round played to its end, the Daily's start, You, Compete, Leaderboards),
 *    and every server function call is captured with its exact request.
 * 2. Each distinct call is replayed from Node, one at a time, 7 times: the time of each, and the database calls it
 *    made (the PostgREST stand-in's request log: one row per table read, write or RPC).
 * Names come from the build's client chunks (`name:()=>x … x=…handler(t("<id>"))`).
 *   bun scripts/audit-dec-2026/speed-server.ts
 */
import { readdirSync, readFileSync } from "node:fs";
import { closeBrowser, DESKTOP, median, newSession, ORIGIN, sleep, worst } from "./speed-lib";

const names = new Map<string, string>();
for (const f of readdirSync(".output/public/assets").filter((x) => x.endsWith(".js"))) {
  const src = readFileSync(`.output/public/assets/${f}`, "utf8");
  if (!src.includes("handler(")) continue;
  const local = new Map<string, string>();
  for (const m of src.matchAll(/([A-Za-z_$][\w$]*):\(\)=>([A-Za-z_$][\w$]*)/g)) local.set(m[2]!, m[1]!);
  for (const m of src.matchAll(/([A-Za-z_$][\w$]*)=[A-Za-z_$][\w$]*\(\{method:`(?:GET|POST)`\}\)(?:\.[a-zA-Z]+\([^`]*?\))*\.handler\([A-Za-z_$][\w$]*\(`([0-9a-f]{64})`\)\)/g)) {
    const n = local.get(m[1]!);
    if (n) names.set(m[2]!, n);
  }
}
const idOf = (url: string) => /[0-9a-f]{64}/.exec(url)?.[0] ?? "";
type Captured = { url: string; method: string; headers: Record<string, string>; body: string | null; name: string; browserMs: number[] };
const captured = new Map<string, Captured>();
const s = await newSession({ device: DESKTOP, init: "localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: Date.now(), version: 1}))" });
const started = new Map<string, number>();
s.page.on("request", (r) => {
  if (!r.url().includes("/_serverFn")) return;
  started.set(r.url() + r.postData(), Date.now());
});
s.page.on("requestfinished", async (r) => {
  if (!r.url().includes("/_serverFn")) return;
  const id = idOf(r.url());
  const name = names.get(id) ?? id.slice(0, 10);
  const ms = Date.now() - (started.get(r.url() + r.postData()) ?? Date.now());
  const c = captured.get(name);
  if (c) c.browserMs.push(ms);
  else captured.set(name, { url: r.url(), method: r.method(), headers: await r.allHeaders(), body: r.postData(), name, browserMs: [ms] });
});
const p = s.page;
const step = async (label: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { console.log(`step ${label}: ${(e as Error).message.split("\n")[0]!.slice(0, 100)}`); } };
await step("home", async () => { await p.goto(`${ORIGIN}/`); await sleep(4000); });
await step("games", async () => { await p.goto(`${ORIGIN}/practice`); await sleep(3000); });
await step("nucleus", async () => {
  await p.goto(`${ORIGIN}/practice?page=wordsmith`);
  await p.locator("button[data-game-page-play]").click();
  await p.locator("[data-game-stage]").waitFor({ timeout: 20_000 });
  await sleep(500);
  for (const w of ["tea", "eat", "ten", "net", "art"]) { await p.keyboard.type(w, { delay: 60 }); await p.keyboard.press("Enter"); await sleep(700); }
});
await step("strikeout", async () => {
  await p.goto(`${ORIGIN}/practice?page=strikeout`);
  await p.locator("button[data-game-page-play]").click();
  await p.locator("[data-game-stage]").waitFor({ timeout: 20_000 });
  await sleep(500);
  for (const k of "aeirst") { await p.keyboard.press(k); await sleep(600); }
});
await step("flash to the end", async () => {
  await p.goto(`${ORIGIN}/practice?page=reaction`);
  await p.locator("button[data-game-page-play]").click();
  await p.locator("[data-game-stage]").waitFor({ timeout: 20_000 });
  await p.locator("[data-reveal-screen], [data-practice-reveal-actions]").first().waitFor({ timeout: 120_000 });
  await sleep(3000);
});
await step("daily", async () => {
  await p.goto(`${ORIGIN}/daily?kind=puzzle`);
  await sleep(3000);
  const go = p.getByRole("button", { name: /^(Play|Start|Begin)/ }).first();
  if (await go.isVisible()) await go.click();
  await sleep(3000);
  const ready = p.getByRole("button", { name: /^Ready$/ }).first();
  if (await ready.isVisible().catch(() => false)) { await sleep(4500); await ready.click().catch(() => {}); }
  await sleep(4000);
});
for (const path of ["/profile", "/tournaments", "/leaderboards", "/challenges", "/shop"]) await step(path, async () => { await p.goto(`${ORIGIN}${path}`); await sleep(3000); });
await s.ctx.close();
await closeBrowser();

console.log(`captured ${captured.size} distinct calls`);
const save = process.argv.find((a) => a.startsWith("--save="))?.slice(7);
if (save) (await import("node:fs")).writeFileSync(save, JSON.stringify([...captured.values()]));
const rows: [string, string, string, string, string][] = [];
for (const c of captured.values()) {
  const times: number[] = [];
  const dbs: number[] = [];
  for (let i = 0; i < 7; i++) {
    const before = (await (await fetch(`${ORIGIN}/__speed/rest-log`)).json()).n as number;
    const t0 = performance.now();
    const h = { ...c.headers };
    delete h["content-length"];
    const r = await fetch(c.url, { method: c.method, headers: h, body: c.body ?? undefined });
    await r.arrayBuffer();
    times.push(Math.round(performance.now() - t0));
    await sleep(60);
    const after = (await (await fetch(`${ORIGIN}/__speed/rest-log`)).json()).n as number;
    dbs.push(after - before);
    await sleep(150);
  }
  rows.push([c.name, `${median(times)}/${worst(times)}`, `${median(dbs)}/${worst(dbs)}`, `${c.browserMs.length}`, `${median(c.browserMs)}/${worst(c.browserMs)}`]);
}
rows.sort((a, b) => Number(b[1].split("/")[0]) - Number(a[1].split("/")[0]));
console.log("name | replay ms median/worst | db calls median/max | times seen in the session | in-browser ms median/worst");
for (const r of rows) console.log(r.join(" | "));
