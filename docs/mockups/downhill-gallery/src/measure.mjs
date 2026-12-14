// Measures Captain Joulz's width on screen (window.__capShare) as a share of the screen's, at 375x667 and 390x844.
//   node docs/mockups/downhill-gallery/src/measure.mjs docs/mockups/downhill-gallery "downhill.html?s=play&t=1.4" […]
import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
const ROOT = process.argv[2];
const server = createServer((req, res) => { const p = join(ROOT, decodeURIComponent(req.url.split("?")[0])); if (!existsSync(p)) { res.writeHead(404); return res.end(); } res.writeHead(200, {"content-type": p.endsWith(".html") ? "text/html" : "application/octet-stream"}); res.end(readFileSync(p)); });
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader","--enable-unsafe-swiftshader"] });
for (const url of process.argv.slice(3)) for (const [w,h] of [[375,667],[390,844]]) {
  const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
  await p.goto(`http://127.0.0.1:${server.address().port}/${url}`);
  await p.waitForFunction(() => window.__mock && window.__mock.ready);
  console.log(url, w, h, (await p.evaluate(() => window.__capShare())).toFixed(3));
}
await b.close(); server.close();
