/**
 * Journeys audit (Dec 2026), report only (sections 6 and 7): losing the connection at each step, and a server that
 * answers after 10 s (the env's /__j/slow), on the LOCAL harness. Offline is the browser context's own switch.
 *   bun scripts/audit-dec-2026/journeys-offline.ts [cut|slow|fail|answer|daily|signup|pages]…
 * Not a check.
 */
import { open, closeBrowser, PHONE, ORIGIN, type J } from "./journeys-lib";

const want = new Set(process.argv.slice(2));
const all = want.size === 0;
const TERMS = "localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: new Date().toISOString(), version: 1}));";
const slow = (ms: number) => fetch(`${ORIGIN}/__j/slow?ms=${ms}`);
const stage = (j: J) => j.page.locator("[data-game-stage]").first().isVisible().catch(() => false);
const reveal = (j: J) => j.page.locator("[data-reveal-screen]").first().isVisible().catch(() => false);
const say = async (j: J, label: string, shot?: string) => {
  const text = (await j.visible()).replace(/\n/g, " / ").slice(0, 330);
  console.log(`[${label}] ${j.page.url().replace(ORIGIN, "")} stage=${await stage(j)} reveal=${await reveal(j)}\n    ${text}`);
  const a = await j.audit(label);
  for (const n of a.notes.filter((x) => !/AudioContext|vibrate|ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(x.text))) console.log("    !", n.kind, n.text);
  if (shot) await j.shot(shot);
};
const playGame = async (j: J, page: string) => {
  await j.go(`/practice?page=${page}`);
  await j.page.getByRole("button", { name: /^Play Normal/ }).first().click().catch(() => {});
};

if (all || want.has("cut")) {
  // A deal while offline, from Home's Play and a game page (F9's message), then online again without a reload.
  const j = await open(PHONE, { init: TERMS });
  await j.go("/");
  await j.ctx.setOffline(true);
  await j.wait(1500);
  await say(j, "home offline", "s6-home-offline");
  await j.tap("Play", { exact: true });
  await j.wait(6000);
  await say(j, "home Play offline", "s6-home-play-offline");
  for (const p of ["/practice", "/tournaments", "/profile", "/daily", "/rooms", "/settings", "/friends", "/leaderboards"]) {
    await j.page.goto(`${ORIGIN}${p}`).catch(() => {});
    await j.wait(2500);
    await say(j, `offline ${p}`, `s6-offline${p.replace(/\//g, "-")}`);
  }
  await j.ctx.setOffline(false);
  await j.wait(5000);
  await say(j, "back online (no reload) on the last page", "s6-back-online");
  await j.ctx.close();
}

if (all || want.has("fail")) {
  // F9 online: the server refuses the deal (aborted server functions), the player is online throughout.
  const j = await open(PHONE, { init: TERMS });
  await j.go("/practice?page=reaction");
  await j.page.route(/_serverFn/, (r) => r.abort("failed"));
  await j.page.getByRole("button", { name: /^Play Normal/ }).first().click().catch(() => {});
  await j.wait(8000);
  await say(j, "deal fails while online", "s6-deal-fails-online");
  await j.page.unroute(/_serverFn/);
  await j.page.route(/_serverFn/, (r) => r.fulfill({ status: 500, body: "boom" }));
  await j.go("/daily?kind=arcade");
  await j.page.locator("#daily-name").fill("Sam").catch(() => {});
  await j.page.getByRole("button", { name: "Play", exact: true }).nth(1).click().catch(() => {});
  await j.wait(6000);
  await say(j, "daily start, server 500", "s6-daily-500");
  await j.go("/rooms");
  await j.tap("Create a room");
  await j.wait(6000);
  await say(j, "create room, server 500", "s6-room-500");
  await j.go("/duel/ABCD");
  await j.wait(6000);
  await say(j, "room link, server 500", "s6-roomlink-500");
  await j.go("/c/ABCDEF");
  await j.wait(6000);
  await say(j, "challenge link, server 500", "s6-challenge-500");
  await j.ctx.close();
}

if (all || want.has("answer")) {
  // Offline mid-round and when the answer is sent; back online: is the run kept, confirmed without a reload?
  const j = await open(PHONE, { init: TERMS });
  await playGame(j, "reaction");
  for (let i = 0; i < 30 && !(await stage(j)); i++) await j.wait(1000);
  await j.ctx.setOffline(true);
  await say(j, "offline mid-round");
  for (let i = 0; i < 100 && !(await reveal(j)); i++) await j.wait(1000);
  await j.wait(3000);
  await say(j, "reveal offline", "s6-reveal-offline");
  await j.ctx.setOffline(false);
  await j.wait(15_000);
  await say(j, "reveal, online again for 15 s", "s6-reveal-online-again");
  await j.tap("Back", { exact: true });
  await j.wait(3000);
  await say(j, "game page after", "s6-after-queued");
  await j.ctx.close();
}

if (all || want.has("daily")) {
  const j = await open(PHONE, { init: TERMS });
  await j.go("/daily?kind=arcade");
  await j.page.locator("#daily-name").fill("Sam").catch(() => {});
  await j.page.getByRole("button", { name: "Play", exact: true }).nth(1).click().catch(() => {});
  for (let i = 0; i < 20; i++) {
    const r = j.page.getByRole("button", { name: "Ready", exact: true }).first();
    if (await r.isVisible().catch(() => false)) { await r.click(); break; }
    await j.wait(1000);
  }
  await j.wait(3000);
  await j.ctx.setOffline(true);
  await say(j, "daily offline mid-round", "s6-daily-offline-midround");
  for (let i = 0; i < 130 && !(await reveal(j)); i++) await j.wait(1000);
  await j.wait(5000);
  await say(j, "daily round end offline", "s6-daily-end-offline");
  await j.ctx.setOffline(false);
  await j.wait(20_000);
  await say(j, "daily online again 20 s", "s6-daily-online-again");
  await j.tap("Try again", { exact: true });
  await j.wait(6000);
  await say(j, "daily Try again", "s6-daily-try-again");
  const next = j.page.getByRole("button", { name: /^(Next|Continue)/ }).first();
  if (await next.isVisible().catch(() => false)) { await next.click(); await j.wait(4000); await say(j, "daily after Next", "s6-daily-after-next"); }
  await j.ctx.close();
}

if (all || want.has("signup")) {
  const j = await open(PHONE, { init: TERMS });
  await j.go("/account?start=email&from=/");
  await j.page.locator("#account-email").fill("off@example.com").catch(() => {});
  await j.ctx.setOffline(true);
  await j.page.click("[data-account-send]").catch(() => {});
  await j.wait(6000);
  await say(j, "sign-up send offline", "s6-signup-offline");
  await j.ctx.setOffline(false);
  await j.ctx.close();
}

if (all || want.has("slow")) {
  // The server answers after 10 s: a deal, the Daily's start, a room's create, sign-in's email.
  await slow(10_000);
  const j = await open(PHONE, { init: TERMS });
  await j.go("/practice?page=reaction");
  const t0 = Date.now();
  await j.page.getByRole("button", { name: /^Play Normal/ }).first().click().catch(() => {});
  await j.wait(5000);
  await say(j, "deal at 5 s (server 10 s)", "s6-slow-deal-5s");
  for (let i = 0; i < 40 && !(await stage(j)); i++) await j.wait(1000);
  console.log(`    deal to stage: ${Date.now() - t0} ms`);
  await j.go("/daily?kind=puzzle");
  await j.page.locator("#daily-name").fill("Sam").catch(() => {});
  await j.page.getByRole("button", { name: "Play", exact: true }).nth(1).click().catch(() => {});
  await j.wait(5000);
  await say(j, "daily start at 5 s", "s6-slow-daily-5s");
  await j.wait(15_000);
  await say(j, "daily start at 20 s", "s6-slow-daily-20s");
  await j.go("/profile");
  await j.wait(3000);
  await say(j, "profile at 3 s", "s6-slow-profile");
  await j.go("/tournaments");
  await j.wait(3000);
  await say(j, "compete at 3 s", "s6-slow-compete");
  await slow(0);
  await j.ctx.close();
}
await slow(0);
await closeBrowser();
