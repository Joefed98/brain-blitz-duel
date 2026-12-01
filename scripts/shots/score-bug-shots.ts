/**
 * Review shots of the score bug (stage 2a PR 2, 29 Nov 2026). A design tool, not a check.
 *
 *   bun scripts/shots/score-bug-shots.ts --url=<origin> --tag=before|after [--out=<dir>] [--games=a,b]
 *       [--sizes=375x667,390x844] [--at=4,14]
 *
 * Opens each game in practice on its fixed intro example, presses Ready and plays a skill-band bot's input log through the
 * dev-only audit hook (src/lib/arcade/auditInput.ts; scripts/audit/botLog.ts, as the audit does) so an arcade run's score
 * is not zero, steps the page's clock to each `--at` second and photographs the frame. Puzzles are photographed as they
 * stand. Run against main in a worktree (`--tag=before`) and the branch (`--tag=after`) with the same example and clock.
 * Frames are <out>/<game>-<w>x<h>-t<seconds>-<tag>.png; the report lists the header's and panel's score text per frame.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "playwright";

import { practiceGameUrl } from "../practice-side-lib";
import { auditBotLog } from "../audit/botLog";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const origin = (opt("url") ?? "").replace(/\/$/, "");
if (!origin) throw new Error("--url=<origin> is required");
const TAG = opt("tag") ?? "after";
const OUT = opt("out") ?? ".shots/score-bug";
const GAMES = (opt("games") ?? "tilt,blockfall,flip,pinball,equation,flood").split(",");
const SIZES = (opt("sizes") ?? "375x667,390x844").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const AT = (opt("at") ?? "4,14").split(",").map(Number);
const CHROMIUM = process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium";

const SEED_RANDOM = `(() => {
  let s = 20261013 >>> 0;
  Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { localStorage.setItem("duelz-arrow-control", "arrows"); } catch {}
})();`;

function serverFnName(url: string): string {
  const id = url.split("/_serverFn/")[1]?.split("?")[0] ?? "";
  try {
    return Buffer.from(decodeURIComponent(id), "base64").toString("utf8");
  } catch {
    return id;
  }
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROMIUM, args: ["--no-sandbox"] });
const report: Record<string, unknown>[] = [];
for (const game of GAMES) {
  const log = await auditBotLog(game).catch(() => null);
  for (const [w, h] of SIZES) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await context.addInitScript(SEED_RANDOM);
    if (log) await context.addInitScript(`window.__DUELZ_AUDIT_INPUT__ = ${JSON.stringify({ events: log.events, taps: log.taps })};`);
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e.message ?? e).split("\n")[0]!));
    await page.clock.install();
    await page.route("**/_serverFn/**", (route) => {
      const request = route.request();
      if (/practiceGenerate/.test(serverFnName(request.url()))) {
        return route.continue({
          postData: (request.postData() ?? "").replace(
            /("k":\["type","example"\],"v":\[\{"t":1,"s":"\w+"\},)\{"t":2,"s":3\}/,
            '$1{"t":2,"s":2}',
          ),
        });
      }
      return route.continue();
    });
    await page.goto(practiceGameUrl(origin, game), { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: /^Ready/ }).first().waitFor({ timeout: 120_000 });
    await page.getByRole("button", { name: /^Ready/ }).first().click();
    await page.locator("[data-game-stage]").first().waitFor({ timeout: 60_000 });
    let elapsed = 0;
    for (const at of AT) {
      while (elapsed < at) {
        await page.clock.runFor(1000);
        elapsed += 1;
      }
      await page.waitForTimeout(300);
      const text = await page.evaluate(() => {
        const bug = document.querySelector("[data-frame-score]");
        return {
          bug: (bug?.textContent ?? "").trim().replace(/\s+/g, " "),
          source: bug?.getAttribute("data-score-source") ?? null,
          place: bug?.getAttribute("data-score-place") ?? null,
          hud: Array.from(document.querySelectorAll("[data-arena-hud-item]")).map((li) => (li.textContent ?? "").trim().replace(/\s+/g, " ")).slice(0, 4),
        };
      });
      await page.screenshot({ path: join(OUT, `${game}-${w}x${h}-t${at}-${TAG}.png`) });
      report.push({ game, size: `${w}x${h}`, at, ...text, botScore: log?.simScore ?? null, errors: [...errors] });
    }
    await context.close();
  }
}
await browser.close();
writeFileSync(join(OUT, `report-${TAG}.json`), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.map((r) => ({ g: r["game"], s: r["size"], t: r["at"], bug: r["bug"], src: r["source"] })), null, 1));
