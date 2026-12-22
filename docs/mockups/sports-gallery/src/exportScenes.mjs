// Exports the live three.js scene of a render-vs-live moment as glTF plus its camera, for render_blender.py.
//   node exportScenes.mjs <outDir>
import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const MOMENTS = [
  { name: "cue", url: "cue.html?s=aim&t=1" },
  { name: "curl", url: "curl.html?s=throw&t=2.4" },
];
const SRC = dirname(fileURLToPath(import.meta.url));
const ROOT = join(SRC, "..");
const OUT = process.argv[2];
mkdirSync(OUT, { recursive: true });
const server = createServer((req, res) => {
  const p = join(ROOT, decodeURIComponent(req.url.split("?")[0]));
  if (!existsSync(p)) return res.writeHead(404), res.end();
  res.writeHead(200);
  res.end(readFileSync(p));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const m of MOMENTS)
  for (const [w, h] of [
    [375, 667],
    [390, 844],
  ]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    await page.goto(`http://127.0.0.1:${server.address().port}/${m.url}`);
    await page.waitForFunction(() => window.__mock && window.__mock.ready && window.__exportScene);
    await page.waitForFunction(() => (window.__texLoaded || 0) >= (window.__texWanted || 0));
    await page.evaluate(() => window.__mock.setT(window.__mock.t));
    const canvas = await page.evaluate(() => {
      const c = document.getElementById("scene");
      return { w: c.clientWidth, h: c.clientHeight };
    });
    const r = await page.evaluate(() => window.__exportScene());
    writeFileSync(join(OUT, `${m.name}-${w}x${h}.glb`), Buffer.from(r.glb, "base64"));
    writeFileSync(join(OUT, `${m.name}-${w}x${h}.json`), JSON.stringify({ ...r.camera, canvas, info: r.info }, null, 1));
    console.log(m.name, w, h, canvas, r.info);
    await page.close();
  }
await browser.close();
server.close();
