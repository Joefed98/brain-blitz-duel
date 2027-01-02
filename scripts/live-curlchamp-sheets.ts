/**
 * Live Curl Champ's built screens beside their drawings (docs/live/next-live/built/curl-champ-390.webp and -375.webp): each state of
 * live-curlchamp-states.ts on the 3D hall, as a phone shows it. Not a check.
 *   bun scripts/live-curlchamp-sheets.ts --drawn=<folder with out390 and out375> --out=<folder> [--size=390] [--only=won]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { openCurl } from "./live-curlchamp-bench";
import { CURL_SHOWS, walk } from "./live-curlchamp-states";
import { startBench } from "./live-rally-bench";
import { CHROMIUM_PATHS } from "./theme-screens";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const drawn = arg("drawn")!, out = arg("out")!;
const sizes = [{ w: 390, h: 844 }, { w: 375, h: 667 }].filter((s) => !arg("size") || String(s.w) === arg("size"));
const shows = (Object.keys(CURL_SHOWS) as (keyof typeof CURL_SHOWS)[]).filter((k) => !arg("only") || arg("only")!.split(",").includes(k));
const exe = CHROMIUM_PATHS.find((p) => p && existsSync(p));
const bench = await startBench("live-curlchamp-harness.tsx");
const browser = await chromium.launch({ executablePath: exe });
try {
  for (const size of sizes) {
    mkdirSync(`${out}/${size.w}`, { recursive: true });
    const left = [...shows];
    const next = async (): Promise<void> => {
      for (let name = left.shift(); name; name = left.shift()) await shoot(name);
    };
    const shoot = async (name: keyof typeof CURL_SHOWS): Promise<void> => {
      const from = Date.now();
      const show = CURL_SHOWS[name]();
      const { page, context, errors } = await openCurl(browser, bench.origin, show.scene, { ...size, scale: 1 });
      const missed = await walk(page, show, async ({ n }, seen) => {
        // The drawing's moment: the last stone, on its way.
        if (n === 23) for (let i = 0; i < 14; i++) await page.getByRole("button", { name: "The next stone" }).click();
        await page.waitForTimeout(n === 23 ? 9_000 : 700);
        await page.screenshot({ path: `${out}/${size.w}/k-${String(n).padStart(2, "0")}.png` });
        console.log(size.w, n, seen.mode, seen.say);
      }, Number(arg("fast") ?? 2));
      console.log(size.w, name, `${Math.round((Date.now() - from) / 1000)} s`, missed.length ? `never seen: ${missed.join(", ")}` : "", errors.slice(0, 2));
      await context.close();
    };
    await Promise.all([next(), next()]);
    if (arg("only")) continue;
    const labels = JSON.parse(readFileSync(`${drawn}/out390/labels.json`, "utf8")) as Record<string, string>;
    const data = (path: string) => (existsSync(path) ? `data:image/png;base64,${readFileSync(path).toString("base64")}` : "");
    const cells = Array.from({ length: 24 }, (_, i) => `k-${String(i + 1).padStart(2, "0")}`).map((k) => `<figure><figcaption>${k.toUpperCase()} · ${labels[k]}</figcaption><div><img src="${data(`${drawn}/out${size.w}/${k}.png`)}"><img src="${data(`${out}/${size.w}/${k}.png`)}"></div></figure>`);
    const page = await browser.newPage({ viewport: { width: 2_560, height: 1_000 } });
    await page.setContent(`<style>body{margin:0;padding:24px;background:#0b1020;color:#fff;font:600 20px Archivo,sans-serif;display:grid;grid-template-columns:repeat(4,1fr);gap:28px 24px}h1{grid-column:1/-1;margin:0;font-size:30px}figure{margin:0}figcaption{margin-bottom:8px}div{display:flex;gap:6px}img{width:calc(50% - 3px);border-radius:6px}</style><h1>Live Curl Champ at ${size.w} × ${size.h}: drawn on the left, built on the right</h1>${cells.join("")}`);
    await page.waitForTimeout(800);
    writeFileSync(`${out}/curl-champ-${size.w}.png`, await page.screenshot({ fullPage: true }));
    await page.close();
  }
} finally {
  await browser.close();
  await bench.close();
}
process.exit(0);
