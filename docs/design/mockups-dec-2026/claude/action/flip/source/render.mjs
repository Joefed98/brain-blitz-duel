// node render.mjs <glb dir> <out-%.png> <shots.json> [names…] : bundles lava3d.ts on the repo's engine and draws one frame.
// SCENE=finishes3d.ts node render.mjs … draws the crash, the movement strips, the win and the loss, in their earlier cave colours.
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const here = dirname(fileURLToPath(import.meta.url));
const [glb, out, shotFile, ...only] = process.argv.slice(2);
const shots = JSON.parse(readFileSync(shotFile, "utf8"));
execFileSync("bun", ["build", join(here, process.env.SCENE ?? "lava3d.ts"), "--outfile", join(glb, "lava3d.js"), "--define", "import.meta.env.DEV=true", "--target", "browser"], { stdio: ["ignore", "ignore", "inherit"] });
const server = createServer((q, r) => {
  const f = join(glb, q.url.slice(1).split("?")[0]);
  if (q.url === "/") return r.setHeader("content-type", "text/html").end("<body style='margin:0'><canvas id=c></canvas><script type=module src=/lava3d.js></script>");
  if (!existsSync(f)) return r.writeHead(404).end();
  r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : 'application/octet-stream').end(readFileSync(f));
}).listen(0);
const port = server.address().port;
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const [name, s] of Object.entries(shots)) {
  if (only.length && !only.includes(name)) continue;
  const page = await browser.newPage({ viewport: { width: s.w, height: s.h } });
  page.on("pageerror", (e) => console.log("pageerror", e.message));
  page.on("console", (m) => m.type() === "error" && console.log(m.text().slice(0, 300)));
  await page.goto(`http://127.0.0.1:${port}/`);
  const t = Date.now();
  const url = await page.evaluate(async (s) => { const c = document.getElementById("c"); await window.shoot(c, s, ""); return c.toDataURL("image/png"); }, s);
  writeFileSync(out.replace("%", name), Buffer.from(url.split(",")[1], "base64"));
  console.log(name, Date.now() - t, "ms");
  await page.close();
}
await browser.close();
server.close();
