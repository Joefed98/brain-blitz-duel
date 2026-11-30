/**
 * Proof that the thumb row changes nothing for a game that has not moved its buttons in (stage 2a PR 3, 29 Nov 2026). A review tool, not a
 * check.
 *
 *   bun scripts/shots/thumb-row-geometry.ts --url=<origin> --tag=before|after [--out=<dir>] [--games=a,b] [--sizes=375x667,…]
 *
 * Opens each game in practice on its fixed intro example with the page clock paused at a fixed time, presses Ready and runs the
 * clock a fixed 1.5 s, then records the box of every element inside the live round and takes a frame. Run against main and the
 * branch; `--compare=<before.json>` (with the after run) lists any element whose box differs.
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
const OUT = opt("out") ?? ".shots/thumb-row";
const GAMES = (opt("games") ?? "equation,gravity,codeword,flood,tower,homerun").split(",");
const SIZES = (opt("sizes") ?? "375x667,390x844,1366x768,1920x1080").split(",").map((s) => s.split("x").map(Number) as [number, number]);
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
const result: Record<string, Record<string, number[]>> = {};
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
    await ready.click();
    for (let i = 0; i < 600 && !(await page.locator("[data-game-stage]").count()); i++) {
      await page.clock.runFor(100);
      await page.waitForTimeout(100);
    }
    await page.clock.runFor(1500);
    await page.waitForTimeout(300);
    const boxes = await page.evaluate(() => {
      const root = document.querySelector("[data-round-layout]");
      const out: Record<string, number[]> = {};
      if (!root) return out;
      let n = 0;
      for (const el of Array.from(root.querySelectorAll("*")).slice(0, 600)) {
        const r = el.getBoundingClientRect();
        const path: string[] = [];
        for (let e: Element | null = el; e && e !== root; e = e.parentElement) path.unshift(`${e.tagName.toLowerCase()}${e.parentElement ? ":" + Array.prototype.indexOf.call(e.parentElement.children, e) : ""}`);
        out[`${n++}|${path.join(">")}`] = [Math.round(r.left * 10) / 10, Math.round(r.top * 10) / 10, Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10];
      }
      return out;
    });
    result[`${game}-${w}x${h}`] = boxes;
    await page.screenshot({ path: join(OUT, `${game}-${w}x${h}-${TAG}.png`) });
    await context.close();
  }
}
await browser.close();
writeFileSync(join(OUT, `geometry-${TAG}.json`), JSON.stringify(result));
const against = opt("compare");
if (against) {
  const before = JSON.parse(readFileSync(against, "utf8")) as typeof result;
  let diffs = 0;
  let compared = 0;
  for (const [key, boxes] of Object.entries(result)) {
    const was = before[key] ?? {};
    for (const [el, box] of Object.entries(boxes)) {
      compared++;
      const b = was[el];
      if (!b || b.some((v, i) => Math.abs(v - box[i]!) > 0.05)) {
        diffs++;
        if (diffs <= 20) console.log(`DIFF ${key} ${el}: ${JSON.stringify(b)} -> ${JSON.stringify(box)}`);
      }
    }
    if (Object.keys(was).length !== Object.keys(boxes).length) console.log(`COUNT ${key}: ${Object.keys(was).length} -> ${Object.keys(boxes).length} elements`);
  }
  console.log(`${compared} element boxes compared over ${Object.keys(result).length} game views: ${diffs} differ`);
}
