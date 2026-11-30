/**
 * The desktop buttons probe (stage 2a PR 5, 29 Nov 2026). A review tool, not a check:
 *
 *   bun scripts/shots/desktop-buttons-probe.ts --url=<origin> [--out=<dir>] [--games=a,b] [--sizes=1366x768] [--tag=before|after]
 *
 * Opens each game in practice on its fixed intro example, presses Ready, and writes `<out>/buttons-<tag>.json` (every visible
 * button in the live stage: its text, aria-label, controls row and box; plus the hint it shows) and a frame per game and size.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "playwright";

import { practiceGameUrl } from "../practice-side-lib";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const origin = (opt("url") ?? "").replace(/\/$/, "");
if (!origin) throw new Error("--url=<origin> is required");
const TAG = opt("tag") ?? "after";
const OUT = opt("out") ?? ".shots/desktop-buttons";
const GAMES = (opt("games") ?? "burst,curling,homerun,inkbridge,mahjong,minigolf,orbit,pool,bomb,countup,maze,spotdiff,symscan,bridges,fences,fillomino,flood,minesweeper,safe,sudoku,tower,trail,tubes,checkout,equation,kakuro,measure,numline,blockparty,gravity,iceslide,laser,push,unblock,codeword,letterwheel,strikeout,tilegrid,wordhunt,wordsearch,wordslide,wordsmith").split(",");
const SIZES = (opt("sizes") ?? "1366x768").split(",").map((s) => s.split("x").map(Number) as [number, number]);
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
const result: Record<string, unknown> = {};
for (const game of GAMES) {
  for (const [w, h] of SIZES) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await context.addInitScript(SEED_RANDOM);
    const page = await context.newPage();
    await page.clock.install({ time: new Date("2026-11-29T12:00:00Z") });
    // Paused before the page loads: it only moves when this script steps it, so two runs reach identical states.
    await page.clock.pauseAt(new Date("2026-11-29T12:00:01Z"));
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
    const ready = page.getByRole("button", { name: /^Ready/ }).first();
    for (let i = 0; i < 600 && !(await ready.count()); i++) {
      await page.clock.runFor(250);
      await page.waitForTimeout(100);
    }
    if (!(await ready.count())) {
      console.log(`no Ready button: ${game}`);
      await context.close();
      continue;
    }
    await ready.click();
    for (let i = 0; i < 600 && !(await page.locator("[data-game-stage]").count()); i++) {
      await page.clock.runFor(100);
      await page.waitForTimeout(100);
    }
    await page.clock.runFor(1500);
    await page.waitForTimeout(300);
        const buttons = await page.evaluate(() => {
      const stage = document.querySelector("[data-game-region]");
      if (!stage) return [];
      return [...stage.querySelectorAll("button, [role=button]")]
        .filter((el) => (el as HTMLElement).offsetParent !== null)
        .map((el) => {
          const r = el.getBoundingClientRect();
          return {
            text: (el.textContent ?? "").trim().slice(0, 24),
            label: el.getAttribute("aria-label") ?? "",
            row: el.closest("[data-game-controls]")?.getAttribute("data-game-controls") ?? "",
            hint: el.getAttribute("data-key-hint") ?? "",
            box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
          };
        });
    });
    if (args.includes("--html")) {
      (result as Record<string, unknown>)[`${game}@html`] = await page.evaluate(() => document.querySelector("[data-game-region]")?.outerHTML ?? "");
    }
    (result[game] ??= {} as never);
    (result[game] as Record<string, unknown>)[`${w}x${h}`] = buttons;
    await page.screenshot({ path: join(OUT, `${game}-${w}x${h}-${TAG}.png`) });
    await context.close();
  }
}
await browser.close();
writeFileSync(join(OUT, `buttons-${TAG}.json`), JSON.stringify(result, null, 1));
console.log(`wrote ${OUT}/buttons-${TAG}.json`);
