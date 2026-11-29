/**
 * Review shots of the game timer's five colours (stage 2a PR 1, 29 Nov 2026). A design tool, not a check.
 *
 *   bun scripts/shots/frame-timer-shots.ts --url=<origin> --tag=before|after [--out=<dir>] [--games=a,b]
 *       [--sizes=375x667,390x844] [--look=bar|ring|chip] [--theme=dark|light] [--reduced-motion]
 *
 * Opens each game in practice on its fixed intro example (as scripts/shots/capture.ts does), presses Ready, then steps the
 * page's clock and photographs the first frame of each of the timer's five steps (tag `s1` … `s5`, the colour boundaries
 * from lib/gameFrame/timerColour.ts) and, in the last 10 s, a second red frame half a second on (`s5b`, the pulse).
 * Run it against main in a git worktree (`--tag=before`) and against the branch (`--tag=after`): the same example, the
 * same clock, so the pairs line up. Frames are <out>/<game>-<w>x<h>-<look>-<theme>[-reduced]-<step>-<tag>.png.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { chromium, type Page } from "playwright";

import { practiceGameUrl } from "../practice-side-lib";
import { timerStep } from "../../src/lib/gameFrame/timerColour";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const origin = (opt("url") ?? "").replace(/\/$/, "");
if (!origin) throw new Error("--url=<origin> is required");
const TAG = opt("tag") ?? "after";
const OUT = opt("out") ?? ".shots/frame-timer";
const GAMES = (opt("games") ?? "equation,flood,snake,hover").split(",");
const SIZES = (opt("sizes") ?? "375x667,390x844").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const LOOK = opt("look") ?? "bar";
const THEME = opt("theme") ?? "dark";
const REDUCED = args.includes("--reduced-motion");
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

/** The timer's spoken seconds (the aria-label is the same before and after the change), or null. */
async function secondsLeft(page: Page): Promise<number | null> {
  const label = await page.locator("[role='timer']").first().getAttribute("aria-label").catch(() => null);
  const m = /^(\d+) seconds remaining/.exec(label ?? "");
  return m ? Number(m[1]) : null;
}

const report: Record<string, unknown>[] = [];
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROMIUM, args: ["--no-sandbox"] });
for (const game of GAMES) {
  for (const [w, h] of SIZES) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, reducedMotion: REDUCED ? "reduce" : "no-preference" });
    await context.addInitScript(SEED_RANDOM);
    await context.addInitScript(
      `try { localStorage.setItem("duelz-game-timer:v1", ${JSON.stringify(LOOK)}); localStorage.setItem("duelz-appearance:v1", ${JSON.stringify(THEME)}); } catch {}`,
    );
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
    await page.locator("[role='timer']").first().waitFor({ timeout: 30_000 });
    await page.clock.runFor(1500);
    const total = await secondsLeft(page);
    const base = `${game}-${w}x${h}-${LOOK}-${THEME}${REDUCED ? "-reduced" : ""}`;
    const shot = (step: string) => page.screenshot({ path: join(OUT, `${base}-${step}-${TAG}.png`) });
    const seen = new Set<number>();
    const frames: Record<string, number | null> = {};
    for (let i = 0; i < 400 && total; i++) {
      const left = await secondsLeft(page);
      if (left === null) break;
      const step = timerStep(left * 1000, total * 1000);
      if (!seen.has(step)) {
        seen.add(step);
        await shot(`s${step}`);
        frames[`s${step}`] = left;
        if (step === 5) {
          await page.clock.runFor(500);
          await shot("s5b");
          break;
        }
      }
      // Whole seconds on a long clock, finer near the end so the first red frame is the first red second.
      await page.clock.runFor(left > 14 ? 1000 : 250);
    }
    report.push({ game, size: `${w}x${h}`, look: LOOK, theme: THEME, totalSeconds: total, frames, errors });
    await context.close();
  }
}
await browser.close();
writeFileSync(join(OUT, `report-${TAG}.json`), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
