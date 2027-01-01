/**
 * node render.mjs stills <film.json> <out dir> i,j,k [ratio]   or   node render.mjs film <film.json> <out dir> [ratio] [step]
 * The frames of a film as JPEGs, from Chromium's software 3D. Run `bun bundle.ts out.js` first (BUNDLE names it).
 */
import { createRequire } from "node:module"; import { readFileSync, mkdirSync, writeFileSync, existsSync } from "node:fs"; import { join, resolve } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = resolve(import.meta.dirname, "../../../../../.."), pub = join(root, "public"), [mode, file, dir, a, b] = process.argv.slice(2), bundle = process.env.BUNDLE;
const svg = readFileSync(join(root, "docs/design/game-motifs/svg/freekick.svg"), "utf8").replace("currentColor", "#5fc463").replace("<svg ", '<svg width="96" height="96" ');
mkdirSync(dir, { recursive: true });
const br = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await br.newPage({ viewport: { width: 400, height: 860 } });
page.on("pageerror", (e) => console.error("page:", e.message)); page.on("console", (m) => m.type() === "error" && console.error("console:", m.text()));
const types = { js: "text/javascript", svg: "image/svg+xml", woff2: "font/woff2", webp: "image/webp", png: "image/png", jpg: "image/jpeg", glb: "model/gltf-binary", json: "application/json" };
await page.route("**/*", (r) => {
  const u = new URL(r.request().url()).pathname;
  if (u === "/") return r.fulfill({ contentType: "text/html", body: '<!doctype html><body style="margin:0;background:#05060c"><script src="/b.js"></script>' });
  if (u === "/b.js") return r.fulfill({ contentType: "text/javascript", body: readFileSync(bundle) });
  if (u === "/motif.svg") return r.fulfill({ contentType: types.svg, body: svg });
  if (u === "/film.json") return r.fulfill({ contentType: types.json, body: readFileSync(file) });
  const p = join(pub, u); return existsSync(p) ? r.fulfill({ contentType: types[u.split(".").pop()] ?? "application/octet-stream", body: readFileSync(p) }) : r.fulfill({ status: 404, body: "" });
});
await page.goto("http://topbins.local/"); await page.evaluate(() => window.ready);
const n = await page.evaluate(async () => window.film(await (await fetch("/film.json")).json()));
const ratio = Number((mode === "stills" ? b : a) ?? 1), step = mode === "stills" ? 1 : Number(b ?? 1);
const [me, of] = (process.env.PART ?? "0/1").split("/").map(Number);
const list = mode === "stills" ? a.split(",").map((v) => (v.includes(".") ? Math.round(Number(v) * 60) : Number(v))).map((v) => Math.min(n - 1, v)) : Array.from({ length: Math.ceil(n / step) }, (_, i) => i * step).filter((_, i, l) => i >= Math.floor((l.length * me) / of) && i < Math.floor((l.length * (me + 1)) / of));
const began = Date.now();
// The first frame twice: the crowd and the shadows settle on it.
await page.evaluate(([i, r]) => window.shot(i, r), [list[0], ratio]);
for (const i of list) writeFileSync(join(dir, `${String(Math.round(i / step)).padStart(5, "0")}.jpg`), Buffer.from(await page.evaluate(([i, r]) => window.shot(i, r), [i, ratio]), "base64"));
console.log(file.split("/").pop(), list.length, "frames", ((Date.now() - began) / list.length).toFixed(0), "ms each"); await br.close();
