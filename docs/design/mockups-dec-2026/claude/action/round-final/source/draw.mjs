// node draw.mjs <moon-climb|grappler|night-shift> <sprites dir> <out dir> : paints the flat 2D picture of a game (<name>.js) at 390 × 792, the screen below the header.
import { createServer } from "node:http";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const here = dirname(fileURLToPath(import.meta.url)), [game, sprites, out, ...only] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const type = { js: "text/javascript", json: "application/json", png: "image/png" };
const server = createServer((q, r) => {
  const u = q.url.split("?")[0], f = u.startsWith("/sprites/") ? join(sprites, u.slice(9)) : join(here, "../..", u);
  if (u === "/") return r.setHeader("content-type", "text/html").end("<body></body>");
  if (!existsSync(f)) return r.writeHead(404).end();
  r.setHeader("content-type", type[f.split(".").pop()] ?? "application/octet-stream").end(readFileSync(f));
}).listen(0);
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const p = await b.newPage();
p.on("pageerror", (e) => console.log("pageerror", e.stack)); p.on("console", (m) => m.type() === "error" && console.log(m.text()));
await p.goto(`http://127.0.0.1:${server.address().port}/`);
const names = await p.evaluate(async (game) => {
  const m = await import(`/round-final/source/${game}.js`), anchors = await (await fetch("/sprites/anchors.json")).json(), img = {};
  await Promise.all(m.SPRITES.map(async (n) => { img[n] = await createImageBitmap(await (await fetch(`/sprites/${n}.png`)).blob()); }));
  Object.assign(window, { m, S: { img, anchors } });
  return Object.keys(m.SHOTS);
}, game);
for (const n of names) for (const [w, h] of [[390, 792]]) {
  const id = `${n}-${w}`;
  if (only.length && !only.includes(id)) continue;
  const t = Date.now(), url = await p.evaluate(async ([n, w, h]) => {
    const c = document.createElement("canvas"); c.width = w * 2; c.height = h * 2;
    const g = c.getContext("2d"); g.scale(2, 2); g.w = w; g.h = h;
    await m.draw(g, S, m.SHOTS[n], w, h);
    return c.toDataURL();
  }, [n, w, h]);
  writeFileSync(join(out, id + ".png"), Buffer.from(url.split(",")[1], "base64"));
  console.log(id, Date.now() - t, "ms");
}
await b.close(); server.close();
