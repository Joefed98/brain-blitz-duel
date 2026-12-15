/**
 * Speed audit (Dec 2026), report only: word and move checks in practice. On a computer-sized window (so the keyboard
 * types), a Nucleus round and a Strikeout round; each word typed and Enter (or each key) is timed from the key press
 * to the check's response arriving and to the page's next change, on each connection.
 *   bun scripts/audit-dec-2026/speed-words.ts
 */
import { closeBrowser, DESKTOP, median, newSession, ORIGIN, sleep, speedState, worst, type Net } from "./speed-lib";

for (const net of ["fast", "3g", "poor"] as Net[]) {
  for (const [game, inputs] of [["wordsmith", ["tea", "eat", "ten", "net", "ate", "tan"]], ["strikeout", ["a", "e", "i", "r", "s", "t"]]] as const) {
    const s = await newSession({ device: DESKTOP, net, init: "localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: Date.now(), version: 1}))" });
    const resp: number[] = [];
    const shown: number[] = [];
    try {
      await s.page.goto(`${ORIGIN}/practice?page=${game}`, { timeout: 120_000 });
      await s.page.locator("button[data-game-page-play]").click({ timeout: 90_000 });
      await s.page.locator("[data-game-stage]").waitFor({ timeout: 60_000 });
      await sleep(1500);
      for (const w of inputs) {
        if (game === "wordsmith") await s.page.keyboard.type(w, { delay: 40 });
        await sleep(400);
        const before = (await speedState(s.page)).muts.length;
        void before;
        const done = s.page.waitForResponse((r) => r.url().includes("/_serverFn") && r.request().method() === "POST", { timeout: 15_000 }).catch(() => null);
        const t0 = await s.page.evaluate(() => performance.now());
        if (game === "wordsmith") await s.page.keyboard.press("Enter");
        else await s.page.keyboard.press(w);
        const r = await done;
        const t1 = await s.page.evaluate(() => performance.now());
        if (r) resp.push(Math.round(t1 - t0));
        await sleep(300);
        const st = await speedState(s.page);
        const after = st.muts.filter((m) => m > t0 + (r ? t1 - t0 - 5 : 0));
        if (r && after.length) shown.push(Math.round(after[0]! - t0));
        await sleep(600);
      }
    } catch (e) {
      console.log(`${net} ${game}: ${(e as Error).message.split("\n")[0]!.slice(0, 120)}`);
    } finally {
      await s.ctx.close();
    }
    console.log(`${net.padEnd(5)} ${game.padEnd(10)} key → check answered ${median(resp)}/${resp.length ? worst(resp) : "-"} ms | key → board shows it ${median(shown)}/${shown.length ? worst(shown) : "-"} ms (${resp.length} checks)`);
  }
}
await closeBrowser();
