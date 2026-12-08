/**
 * Journeys audit (Dec 2026), report only (section 7): offline practice against docs/offline-practice.md, on the LOCAL
 * production build (its service worker registers on 127.0.0.1). A first finished round, the download that follows,
 * then offline: a saved game, an online-only game, the queued run confirmed later, and the tab pages. Not a check.
 */
import { open, closeBrowser, PHONE, ORIGIN, type J } from "./journeys-lib";

const INIT = "localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: new Date().toISOString(), version: 1})); window.__DUELZ_ALLOW_PACKS__ = true;";
const stage = (j: J) => j.page.locator("[data-game-stage]").first().isVisible().catch(() => false);
const reveal = (j: J) => j.page.locator("[data-reveal-screen]").first().isVisible().catch(() => false);
const say = async (j: J, label: string, shot?: string) => {
  const text = (await j.visible()).replace(/\n/g, " / ").slice(0, 330);
  console.log(`[${label}] ${j.page.url().replace(ORIGIN, "")} stage=${await stage(j)} reveal=${await reveal(j)}\n    ${text}`);
  if (shot) await j.shot(shot);
};
const packs = (j: J) => j.page.evaluate(async () => {
  try {
    const dbs = await indexedDB.databases();
    return dbs.map((d) => d.name).join(",");
  } catch { return "?"; }
});
const j = await open(PHONE, { init: INIT });
await j.go("/practice?page=reaction");
await j.page.getByRole("button", { name: /^Play Normal/ }).first().click().catch(() => {});
for (let i = 0; i < 120 && !(await reveal(j)); i++) await j.wait(1000);
await j.tap("Back", { exact: true });
await j.wait(2000);
await j.go("/practice");
// The download: wait until the Games page says games are saved (or 3 min).
for (let i = 0; i < 36; i++) {
  await j.wait(5000);
  const sw = await j.page.evaluate(() => navigator.serviceWorker?.controller ? "controlled" : "none");
  const t = await j.visible();
  if (i % 6 === 0) console.log(`  ${i * 5}s sw=${sw} dbs=${await packs(j)} offline marks=${(t.match(/offline/gi) ?? []).length}`);
}
await say(j, "games page after the download", "s7-games-after-download");
await j.ctx.setOffline(true);
await j.wait(1500);
await say(j, "games page offline", "s7-games-offline");
for (const [type, label] of [["unblock", "saved"], ["strikeout", "online only?"], ["mahjong", "arcade"]] as const) {
  await j.go(`/practice?page=${type}`);
  await j.wait(1000);
  await j.page.getByRole("button", { name: /^Play Normal/ }).first().click().catch(() => {});
  await j.wait(8000);
  await say(j, `offline Play ${type} (${label})`, `s7-offline-play-${type}`);
}
for (let i = 0; i < 130 && !(await reveal(j)) && (await stage(j)); i++) await j.wait(1000);
await j.wait(2000);
await say(j, "offline result", "s7-offline-result");
for (const p of ["/", "/tournaments", "/daily", "/profile"]) {
  await j.page.goto(`${ORIGIN}${p}`).catch(() => {});
  await j.wait(3000);
  await say(j, `offline ${p}`, `s7-offline${p.replace(/\//g, "-") || "-home"}`);
}
await j.page.goto(`${ORIGIN}/practice`).catch(() => {});
await j.wait(2000);
await j.ctx.setOffline(false);
await j.wait(15_000);
await say(j, "online again on Games, 15 s", "s7-online-again");
await closeBrowser();
