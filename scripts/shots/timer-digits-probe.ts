/**
 * Finds anything drawing a number during a game's last ten seconds (a leftover-digits hunt, 29 Nov 2026). A review tool,
 * not a check.
 *
 *   bun scripts/shots/timer-digits-probe.ts --url=<origin> --tag=<name> [--games=breaker,skyline] [--sizes=375x667,1366x768]
 *       [--out=<dir>] [--at=10,7]
 *
 * Plays a game in practice (a skill-band bot's log through the dev-only audit hook, as score-bug-shots.ts does) until the
 * timer's spoken label says `--at` seconds remain, photographs the frame and lists every visible element whose own text is
 * a one or two digit number, with its colour, size, box and class chain, so the source of a stray digit can be named.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { chromium, type Page } from "playwright";

import { auditBotLog } from "../audit/botLog";
import { practiceGameUrl } from "../practice-side-lib";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const origin = (opt("url") ?? "").replace(/\/$/, "");
if (!origin) throw new Error("--url=<origin> is required");
const TAG = opt("tag") ?? "probe";
const OUT = opt("out") ?? ".shots/timer-digits";
const GAMES = (opt("games") ?? "breaker,skyline").split(",");
const SIZES = (opt("sizes") ?? "375x667").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const AT = (opt("at") ?? "10,7").split(",").map(Number);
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

async function secondsLeft(page: Page): Promise<number | null> {
  const label = await page.locator("[role='timer']").first().getAttribute("aria-label").catch(() => null);
  const m = /^(\d+) seconds remaining/.exec(label ?? "");
  return m ? Number(m[1]) : null;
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
    await page.clock.install();
    await page.route("**/_serverFn/**", (route) => {
      const request = route.request();
      if (/practiceGenerate/.test(serverFnName(request.url()))) {
        return route.continue({
          postData: (request.postData() ?? "").replace(/("k":\["type","example"\],"v":\[\{"t":1,"s":"\w+"\},)\{"t":2,"s":3\}/, '$1{"t":2,"s":2}'),
        });
      }
      return route.continue();
    });
    await page.goto(practiceGameUrl(origin, game), { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: /^Ready/ }).first().waitFor({ timeout: 120_000 });
    await page.getByRole("button", { name: /^Ready/ }).first().click();
    await page.locator("[role='timer']").first().waitFor({ timeout: 60_000 });
    for (const at of AT) {
      let guard = 0;
      for (let left = await secondsLeft(page); left !== null && left > at && guard < 400; guard++) {
        await page.clock.runFor(left > at + 12 ? 1000 : 250);
        left = await secondsLeft(page);
      }
      await page.waitForTimeout(250);
      const found = await page.evaluate(() => {
        const out: Record<string, unknown>[] = [];
        for (const el of Array.from(document.querySelectorAll("body *"))) {
          const own = Array.from(el.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent ?? "").join("").trim();
          if (!/^\d{1,2}$/.test(own)) continue;
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          if (r.width < 1 || r.height < 1 || cs.visibility === "hidden" || Number(cs.opacity) === 0 || cs.display === "none") continue;
          const chain: string[] = [];
          for (let n: Element | null = el; n && chain.length < 5; n = n.parentElement) chain.push(`${n.tagName.toLowerCase()}${n.className && typeof n.className === "string" ? "." + n.className.trim().split(/\s+/).slice(0, 3).join(".") : ""}`);
          out.push({ text: own, colour: cs.color, px: cs.fontSize, box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], chain });
        }
        return out;
      });
      const label = await secondsLeft(page);
      await page.screenshot({ path: join(OUT, `${game}-${w}x${h}-at${at}-${TAG}.png`) });
      report.push({ game, size: `${w}x${h}`, at, label, digits: found });
    }
    await context.close();
  }
}
await browser.close();
writeFileSync(join(OUT, `report-${TAG}.json`), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 1));
