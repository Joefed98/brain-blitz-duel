// node bake.mjs <glb dir> <raw dir> <jobs.json> [names…] : Roofbound's pieces, each a colour and (for the cut-outs) an alpha picture.
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium } = createRequire("/opt/node22/lib/node_modules/")("playwright");
const here = dirname(fileURLToPath(import.meta.url)), [glb, raw, jobFile, ...only] = process.argv.slice(2);
mkdirSync(raw, { recursive: true });
execFileSync("bun", ["build", join(here, "bake3d.ts"), "--outfile", join(glb, "bake3d.js"), "--define", "import.meta.env.DEV=true", "--target", "browser"], { stdio: ["ignore", "ignore", "inherit"] });
const server = createServer((q, r) => {
  const f = join(glb, q.url.slice(1).split("?")[0]);
  if (q.url === "/") return r.setHeader("content-type", "text/html").end("<body style='margin:0'><canvas id=c></canvas><script type=module src=/bake3d.js></script>");
  if (!existsSync(f)) return r.writeHead(404).end();
  r.setHeader("content-type", f.endsWith(".js") ? "text/javascript" : f.endsWith(".json") ? "application/json" : "application/octet-stream").end(readFileSync(f));
}).listen(0);
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const [name, o] of Object.entries(JSON.parse(readFileSync(jobFile, "utf8")))) {
  if (only.length && !only.some((n) => name.startsWith(n))) continue;
  for (const pass of ["face", "patch", "lava", "shoot"].includes(o.p) ? ["colour"] : ["colour", "alpha"]) {
    const page = await b.newPage({ viewport: { width: 1400, height: 900 } });
    page.on("pageerror", (e) => console.log("pageerror", e.message.slice(0, 400))); page.on("console", (m) => m.type() === "error" && !/404/.test(m.text()) && console.log(m.text().slice(0, 600)));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    const t = Date.now(), url = await page.evaluate(async (o) => { const c = document.getElementById("c"); await (o.p === "shoot" ? window.shoot(c, o, "") : window.bake(c, o, "")); return c.toDataURL("image/png"); }, { ...o, pass });
    writeFileSync(join(raw, `${name}${pass === "alpha" ? "-a" : ""}.png`), Buffer.from(url.split(",")[1], "base64"));
    console.log(name, pass, Date.now() - t, "ms"); await page.close();
  }
}
await b.close(); server.close();
