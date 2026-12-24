// node studio3d.mjs <glb dir> <out dir> <pictures.json> [names…] : the lit 3D Captain's pictures (studio3d.ts), transparent PNGs.
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const here = dirname(fileURLToPath(import.meta.url)), [glb, out, file, ...only] = process.argv.slice(2), pics = JSON.parse(readFileSync(file, "utf8"));
mkdirSync(out, { recursive: true });
execFileSync("bun", ["build", join(here, "studio3d.ts"), "--outfile", join(glb, "studio3d.js"), "--define", "import.meta.env.DEV=true", "--target", "browser"], { stdio: ["ignore", "ignore", "inherit"] });
const server = createServer((q, r) => {
  const f = join(glb, q.url.slice(1));
  if (q.url === "/") return r.setHeader("content-type", "text/html").end("<body style='margin:0'><canvas id=c></canvas><script type=module src=/studio3d.js></script>");
  if (!existsSync(f)) return r.writeHead(404).end();
  r.setHeader("content-type", f.endsWith(".js") ? "text/javascript" : "application/octet-stream").end(readFileSync(f));
}).listen(0);
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const [name, s] of Object.entries(pics)) {
  if (only.length && !only.includes(name)) continue;
  const p = await b.newPage({ viewport: { width: 800, height: 900 } }), t = Date.now();
  p.on("pageerror", (e) => console.log("pageerror", e.message)); p.on("console", (m) => m.type() === "error" && console.log(m.text().slice(0, 600)));
  await p.goto(`http://127.0.0.1:${server.address().port}/`);
  const url = await p.evaluate(async (s) => { const c = document.getElementById("c"); await window.shoot(c, s); return c.toDataURL("image/png"); }, s);
  // cut to what is drawn, brought to size with a clean filter
  const cut = await p.evaluate(async ([url, ratio, keep]) => {
    const i = new Image(); i.src = url; await i.decode();
    const q = document.createElement("canvas"); q.width = i.width; q.height = i.height; const g = q.getContext("2d"); g.drawImage(i, 0, 0);
    const D = g.getImageData(0, 0, q.width, q.height).data; let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
    for (let y = 0; y < q.height; y++) for (let x = 0; x < q.width; x++) if (D[(y * q.width + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (keep) { x0 = y0 = 0; x1 = q.width - 1; y1 = q.height - 1; }
    let c = document.createElement("canvas"); c.width = Math.ceil((x1 - x0 + 1) / ratio) + 4; c.height = Math.ceil((y1 - y0 + 1) / ratio) + 4;
    const h = c.getContext("2d"); h.imageSmoothingQuality = "high"; h.drawImage(q, x0, y0, x1 - x0 + 1, y1 - y0 + 1, 2, 2, (x1 - x0 + 1) / ratio, (y1 - y0 + 1) / ratio); return c.toDataURL();
  }, [url, s.ratio, !!s.head || name.startsWith("run-cycle")]);
  writeFileSync(join(out, name + ".png"), Buffer.from(cut.split(",")[1], "base64"));
  console.log(name, Date.now() - t, "ms");
  await p.close();
}
await b.close(); server.close();
