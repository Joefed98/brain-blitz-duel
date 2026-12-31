/** node shots.mjs <dir of .html> <out dir> : photographs the sheets, and the label strips for the side by side clips. */
import { createRequire } from "node:module"; import { readFileSync, readdirSync } from "node:fs"; import { join, resolve } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright"); const root = resolve(import.meta.dirname, "../../../../../.."), [dir, out] = process.argv.slice(2);
const br = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }), page = await br.newPage({ viewport: { width: 1500, height: 900 } });
await page.route("**/*", (r) => { const u = new URL(r.request().url()).pathname; return u.startsWith("/fonts/") ? r.fulfill({ body: readFileSync(join(root, "public", u)), contentType: "font/woff2" }) : r.fulfill({ body: readFileSync(join(dir, u)), contentType: "text/html" }); });
for (const f of readdirSync(dir).filter((x) => x.endsWith(".html"))) { await page.goto(`http://s.local/${f}`); await page.evaluate(() => document.fonts.ready); const strip = f.startsWith("label-"); await page.locator("body").screenshot({ path: join(out, f.replace(".html", strip ? ".png" : ".jpg")), ...(strip ? {} : { quality: 86, type: "jpeg" }) }); }
await br.close();
