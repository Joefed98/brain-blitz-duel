// Makes art/ from the game's own drawings (it reads the app, never the other way round). Run from the repo root:
//   bun docs/design/mockups-dec-2026/prototypes-dec31/rainbow/tools/bake.mjs
import { createRequire } from "node:module";
import { copyFileSync, mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const root = process.cwd(), out = join(import.meta.dir, "..", "art"), tmp = mkdtempSync(join(tmpdir(), "bow-"));
for (const n of ["bird-down", "bird-up", "coin", "island", "pot", "spout"]) copyFileSync(join(root, `public/strategy/bow-${n}.webp`), join(out, `${n}.webp`));
copyFileSync(join(root, "public/fonts/archivo-var-latin.woff2"), join(out, "archivo.woff2"));
const entry = join(tmp, "entry.ts");
writeFileSync(entry, `
import { bowSky } from "${root}/src/lib/arcade/inkRainbow.renderer";
import { CAPTAIN_2D_TALL, drawCaptain2D } from "${root}/src/lib/arcade/captain2d.renderer";
import { celebrate } from "${root}/src/lib/arcade/captain2d/celebrate.data";
import { crouch } from "${root}/src/lib/arcade/captain2d/crouch.data";
import { threeQuarter } from "${root}/src/lib/arcade/captain2d/threeQuarter.data";
const make = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
(window as any).bake = () => {
  const res: Record<string, string> = {};
  const sky = make(860, 1800), g = sky.getContext("2d")!;
  g.scale(2, 2);
  bowSky(g, { left: 0, right: 430, bottom: 900 });
  res.sky = sky.toDataURL("image/webp", 0.86);
  for (const [name, d, tall] of [["wait", threeQuarter, 86], ["cheer", celebrate, 92], ["crouch", crouch, 70]] as const) {
    const [x0, y0, x1, y1] = d.box as any, k = (tall * 3) / (y1 - y0), pad = 6;
    const c = make(Math.ceil((x1 - x0) * k) + pad * 2, Math.ceil((y1 - y0) * k) + pad * 2), q = c.getContext("2d")!;
    // The held place is the hip's x and the drawing's own zero height.
    drawCaptain2D(q, d, pad + ((d.at.hip?.[0] ?? 0) - x0) * k, pad - y0 * k, { height: CAPTAIN_2D_TALL * k });
    res["captain-" + name] = c.toDataURL("image/webp", 0.92);
  }
  return res;
};
`);
const built = await Bun.build({ entrypoints: [entry], target: "browser", format: "iife", root, tsconfig: join(root, "tsconfig.json"), define: { "import.meta.env": "({})", "process.env.NODE_ENV": '"production"' } });
if (!built.success) throw new AggregateError(built.logs);
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }), page = await browser.newPage();
await page.setContent("<body></body>");
await page.addScriptTag({ content: await built.outputs[0].text() });
await page.waitForTimeout(300);
for (const [name, url] of Object.entries(await page.evaluate(() => window.bake()))) writeFileSync(join(out, `${name}.webp`), Buffer.from(url.split(",")[1], "base64"));
await browser.close();
