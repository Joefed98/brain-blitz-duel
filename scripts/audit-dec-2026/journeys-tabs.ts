/**
 * Journeys audit (Dec 2026), report only (section 5): the same player in two tabs, on the LOCAL harness. Not a check.
 *   bun scripts/audit-dec-2026/journeys-tabs.ts [daily|practice|signout]…   (signout needs J_STATE=<storageState>)
 */
import { open, closeBrowser, PHONE, type J } from "./journeys-lib";
import type { Page } from "playwright";

const want = new Set(process.argv.slice(2));
const all = want.size === 0;
const TERMS = "localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: new Date().toISOString(), version: 1}));";
const show = async (p: Page, label: string, j: J, shot?: string) => {
  const stage = await p.locator("[data-game-stage]").first().isVisible().catch(() => false);
  const text = (await p.evaluate(() => document.body.innerText)).replace(/\n+/g, " / ").slice(0, 320);
  console.log(`[${label}] ${p.url().replace(/^https?:\/\/[^/]+/, "")} stage=${stage}\n    ${text}`);
  if (shot) {
    const was = j.page;
    j.page = p;
    await j.shot(shot);
    j.page = was;
  }
};
const clickReady = async (p: Page) => {
  for (let i = 0; i < 20; i++) {
    const r = p.getByRole("button", { name: "Ready", exact: true }).first();
    if (await r.isVisible().catch(() => false)) { await r.click().catch(() => {}); return; }
    await p.waitForTimeout(800);
  }
};

if (all || want.has("daily")) {
  const j = await open(PHONE, { init: TERMS });
  const a = j.page;
  await j.go("/daily?kind=arcade");
  await a.locator("#daily-name").fill("Tabs").catch(() => {});
  await a.getByRole("button", { name: "Play", exact: true }).nth(1).click().catch(() => {});
  await clickReady(a);
  await a.waitForTimeout(4000);
  await show(a, "tab A in daily round 1", j);
  const b = await j.ctx.newPage();
  await b.goto(`${a.url()}`, { waitUntil: "domcontentloaded" });
  await b.waitForTimeout(5000);
  await show(b, "tab B opens the Daily", j, "s5-daily-tabB-open");
  const cont = b.getByRole("button", { name: /^(Continue|Play)$/ }).nth(1);
  if (await cont.isVisible().catch(() => false)) await cont.click().catch(() => {});
  await clickReady(b);
  await b.waitForTimeout(4000);
  await show(b, "tab B after Continue", j, "s5-daily-tabB-continue");
  await a.bringToFront();
  await a.waitForTimeout(3000);
  await show(a, "tab A meanwhile", j, "s5-daily-tabA-after");
  await j.ctx.close();
}

if (all || want.has("practice")) {
  const j = await open(PHONE, { init: TERMS });
  const a = j.page;
  await j.go("/practice?page=reaction");
  await a.getByRole("button", { name: /^Play Normal/ }).first().click().catch(() => {});
  const b = await j.ctx.newPage();
  await b.goto(`${a.url().split("?")[0]}?page=unblock`, { waitUntil: "domcontentloaded" });
  await b.waitForTimeout(2500);
  await b.getByRole("button", { name: /^Play Normal/ }).first().click().catch(() => {});
  await b.waitForTimeout(5000);
  await show(a, "practice tab A", j);
  await show(b, "practice tab B", j);
  await a.waitForTimeout(70_000);
  await show(a, "practice tab A after its round", j, "s5-practice-tabA");
  await show(b, "practice tab B after its round", j, "s5-practice-tabB");
  await j.ctx.close();
}

if (all || want.has("signout")) {
  const j = await open(PHONE, { storageState: process.env.J_STATE, init: TERMS });
  const a = j.page;
  await j.go("/settings");
  const b = await j.ctx.newPage();
  await b.goto(`${a.url().split("/settings")[0]}/profile`, { waitUntil: "domcontentloaded" });
  await b.waitForTimeout(3000);
  await show(b, "tab B profile signed in", j);
  await a.getByRole("button", { name: "Sign out", exact: true }).first().click().catch(() => console.log("no sign out"));
  await a.waitForTimeout(3000);
  await show(a, "tab A after sign out", j);
  await b.bringToFront();
  await b.waitForTimeout(3000);
  await show(b, "tab B, untouched", j, "s5-signout-tabB");
  await b.goto(`${a.url().split("/settings")[0]}/friends`, { waitUntil: "domcontentloaded" });
  await b.waitForTimeout(3000);
  await show(b, "tab B opens Friends", j, "s5-signout-tabB-friends");
  await j.ctx.close();
}
await closeBrowser();
