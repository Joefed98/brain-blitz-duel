// node games.mjs <action mockups folder> <toon dir> <out dir> : puts each of them into the signed Grappler and Moon Climb scenes, which draw themselves; only the hero's picture and the colour of the trail change. 390 x 792, the screen below the header, at 2x.
import { createServer } from "node:http"; import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs"; import { join } from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire("/opt/")("playwright");
const [act, toon, out, ...only] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const LIGHT = { volta: "#A9CBFF", amp: "#FF8A2A", ohm: "#5DFFB0", farad: "#FF3A4C", gauss: "#B06BFF" }, type = { js: "text/javascript", json: "application/json", png: "image/png" }; let trail = "#FFA41C";
const server = createServer((q, r) => { const u = q.url.split("?")[0], f = u.startsWith("/toon/") ? join(toon, u.slice(6)) : u.startsWith("/captain-joulz/") ? join(act, "..", u) : join(act, u); if (u === "/") return r.setHeader("content-type", "text/html").end("<body></body>"); if (!existsSync(f)) return r.writeHead(404).end(); let b = readFileSync(f); if (u.endsWith("grappler.js")) b = b.toString().replaceAll("#FFA41C", trail); r.setHeader("content-type", type[f.split(".").pop()] ?? "application/octet-stream").setHeader("cache-control", "no-store").end(b); }).listen(0);
const b = await chromium.launch(), at = `http://127.0.0.1:${server.address().port}/`;
const JOBS = Object.keys(LIGHT).flatMap((w) => [["grappler", w], ["moon-climb", w]]); JOBS.push(["ghost", "volta", "farad"]);
for (const [game, w, g2] of JOBS) {
  if (only.length && !only.includes(`${game}-${w}`)) continue; trail = LIGHT[w]; const p = await b.newPage(); p.on("pageerror", (e) => console.log("pageerror", e.message)); p.on("console", (m) => m.type() === "error" && console.log(m.text())); await p.goto(at);
  const url = await p.evaluate(async ({ game, w, g2, tone }) => {
    const A = await (await fetch("/toon/anchors.json")).json(), load = async (n) => { const i = new Image(); i.src = `/toon/${n}.png`; await i.decode(); return i; }, file = game === "grappler" ? "grappler" : "moon-climb", m = await import(`/round-final/source/${file}.js`), K = await import("/source/kit.js");
    const n = game === "grappler" ? `${w}-swing-side` : `${w}-wall-flat`, im = await load(n), S = { img: {}, anchors: {}, C: {}, D: {} }; for (const k of Object.keys(m.SPRITES)) { S.img[k] = im; S.anchors[k] = A[n]; }
    const c = document.createElement("canvas"); c.width = 780; c.height = 1584; const g = c.getContext("2d"); g.scale(2, 2); g.w = 390; g.h = 792; await m.draw(g, S, m.SHOTS.mid, 390, 792);
    if (g2) { // the ghost: the same picture, in its own light, see-through
      const q = await load(`${g2}-wall-flat`), t = document.createElement("canvas"); t.width = q.width; t.height = q.height; const x = t.getContext("2d"); x.drawImage(q, 0, 0); x.globalCompositeOperation = "source-atop"; x.globalAlpha = .42; x.fillStyle = tone; x.fillRect(0, 0, t.width, t.height); x.globalAlpha = 1;
      const G = { img: { ghost: t }, anchors: { ghost: A[`${g2}-wall-flat`] } }; g.save(); g.shadowColor = tone; g.shadowBlur = 26; K.hero(g, G, "ghost", 331, 560, { tall: 128, on: "bootL", alpha: .62 }); g.restore();
    }
    return c.toDataURL();
  }, { game, w, g2, tone: LIGHT[g2] });
  writeFileSync(join(out, `${game}-${w}.png`), Buffer.from(url.split(",")[1], "base64")); await p.close(); console.log(game, w);
}
await b.close(); server.close();
