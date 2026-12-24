/**
 * Games audit, Dec 2026 (report only; not a check): does the Overcharge window show? For each game whose identity entry
 * says it has one (src/lib/gameIdentity/games.data.ts, overcharge "yes" or "done"), a practice round at Normal on the
 * local production build (games-env.ts), with the page clock stepped 250 ms at a time from Ready to the reveal and no
 * input (a held-down thumb would change the run; most of these games run on without input). It records when the
 * header's "Double points" line ([data-line-overcharge]) first and last shows, and its text, or that the run ended
 * first. Frames <out>/<game>-oc.png at the window's first sighting.
 *   bun scripts/audit-dec-2026/games-overcharge.ts [games…] [--tap=<ms>] [--out=<dir>]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const args = process.argv.slice(2);
const OUT = args.find((a) => a.startsWith("--out="))?.slice(6) ?? "/tmp/games-oc";
const ORIGIN = "http://127.0.0.1:4494";
const ALL = "whack clayshoot hover breaker pinball blockfall rally beat snake cross wavefront burst skyline ricochet bastion orbit matchup bubble balltrack mahjong tripeaks pyramid".split(" ");
const games = args.filter((a) => !a.startsWith("--"));
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium" });
const rows: Record<string, unknown>[] = [];
for (const game of games.length ? games : ALL) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.route(/fonts\.googleapis\.com|fonts\.gstatic\.com|sentry|tally\.so|challenges\.cloudflare/, (r) => r.abort());
  await ctx.addInitScript(`try { localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: Date.now(), version: 1})); localStorage.setItem('duelz-level-intro:v1', '1'); } catch {}`);
  const page = await ctx.newPage();
  const row: Record<string, unknown> = { game };
  try {
    await page.clock.install();
    await page.goto(`${ORIGIN}/practice?game=${game}`, { timeout: 90_000 });
    const ready = page.getByRole("button", { name: /^Ready/ }).first();
    await ready.waitFor({ timeout: 90_000 });
    await ready.click();
    await page.locator("[data-game-stage]").first().waitFor({ timeout: 60_000 });
    let first: number | null = null;
    let last: number | null = null;
    let text = "";
    let ended: number | null = null;
    // --tap=<ms>: a tap on the stage every <ms> of the round (Hover crashes without input before its window).
    const tapEvery = Number(args.find((a) => a.startsWith("--tap="))?.slice(6) ?? 0);
    const box = await page.locator("[data-game-stage]").first().boundingBox();
    for (let t = 0; t < 130_000; t += 250) {
      if (tapEvery && box && t % tapEvery === 0) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      await page.clock.runFor(250);
      const s = await page.evaluate(() => ({
        oc: (document.querySelector("[data-line-overcharge]") as HTMLElement | null)?.innerText ?? null,
        reveal: !!document.querySelector("[data-reveal-score], [data-arcade-reveal]"),
        timer: document.querySelector("[role=timer]")?.getAttribute("aria-label") ?? null,
      }));
      if (s.oc) {
        if (first == null) {
          first = t;
          text = s.oc;
          await page.screenshot({ path: `${OUT}/${game}-oc.png` });
        }
        last = t;
      }
      if (s.reveal) { ended = t; break; }
    }
    Object.assign(row, { firstMs: first, lastMs: last, text, endedMs: ended });
  } catch (e) {
    row.error = String((e as Error).message).split("\n")[0];
  }
  rows.push(row);
  console.log(JSON.stringify(row));
  await ctx.close();
}
writeFileSync(`${OUT}/overcharge${games.length ? "-" + games.join("-") : ""}.json`, JSON.stringify(rows, null, 1));
await browser.close();
