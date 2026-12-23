/**
 * Draws the Retro mockups, part A (pictures only). Usage, from the repo root:
 *   node docs/design/mockups-dec-2026/claude/retro/source/shots.mjs <headers dir> [game…] [--only=scene,…] [--w=390] [--out=dir] [--round=2|3 | --set=review-fix]
 * <headers dir> holds the app's own header, photographed from the running app at 2x (<game>-<width>-<start|mid|win|loss>.png, and touchdown's <crash>).
 */
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import http from "node:http";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = resolve(HERE, "../../../../../..");
const args = process.argv.slice(2), opt = (n) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3), names = args.filter((a) => !a.startsWith("--"));
const HDR = names.shift(), R2 = opt("set") ? `${opt("set")}/` : opt("round") ? `round-${opt("round")}/` : "", OUT = opt("out") ?? resolve(HERE, "..", R2), only = opt("only")?.split(","), GAMES = names.length ? names : ["hover", "goldrush", "touchdown", "blockfall", "breaker", "snake"];
const marquee = execFileSync("bun", ["build", join(HERE, "marquee.entry.ts"), "--target=browser"], { cwd: ROOT, maxBuffer: 1 << 26 });
const type = { html: "text/html", js: "text/javascript", mjs: "text/javascript", woff2: "font/woff2", png: "image/png" };
const srv = http.createServer((q, r) => {
  const p = q.url.split("?")[0]; r.setHeader("content-type", type[p.split(".").pop()] ?? "application/octet-stream"); r.setHeader("cache-control", "no-store");
  if (p === "/marquee.js") return r.end(marquee);
  const f = p.startsWith("/fonts/") ? join(ROOT, "public", p) : p.startsWith("/hdr/") ? join(HDR, p.slice(5)) : join(HERE, p);
  if (existsSync(f)) r.end(readFileSync(f)); else { r.statusCode = 404; r.end(); }
}).listen(0);
await new Promise((d) => srv.once("listening", d));
const origin = `http://127.0.0.1:${srv.address().port}`, browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
await Promise.all(GAMES.flatMap((game) => (opt("w") ? [opt("w")] : ["390", "375"]).map(async (ws) => {
  const w = Number(ws), h = w === 390 ? 844 : 667, page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  page.on("pageerror", (e) => console.log("ERROR", game, w, e.message)); page.on("console", (m) => m.type() !== "error" && console.log(m.text()));
  await page.goto(`${origin}/page.html`);
  const scenes = await page.evaluate(async ([g, r]) => {
    await Promise.all([document.fonts.load("900 40px Archivo"), document.fonts.load("12px 'Press Start 2P'")]);
    const m = await import(`/${r}${g}.js`); window.G = m; return Object.keys(m.scenes);
  }, [game, R2]);
  mkdirSync(join(OUT, game), { recursive: true });
  for (const s of scenes) {
    if (only && !only.includes(s)) continue;
    await page.evaluate(async ([g, s, w, h]) => {
      document.body.innerHTML = "";
      const st = s.startsWith("win") ? "win" : s.startsWith("crash") ? "crash" : s.startsWith("loss") || s.startsWith("fuel") ? "loss" : s === "start" ? "start" : "mid";
      const im = new Image(); im.src = `/hdr/${g}-${w}-${st}.png`; await im.decode(); im.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:52px`; document.body.append(im);
      const c = document.createElement("canvas"); c.width = w * 2; c.height = (h - 52) * 2; c.style.cssText = `width:${w}px;height:${h - 52}px`; document.body.append(c);
      const x = c.getContext("2d"); x.scale(2, 2); window.G.scenes[s](x, w, h - 52);
    }, [game, s, w, h]);
    await page.screenshot({ path: join(OUT, game, `${s}-${w}x${h}.png`) });
  }
  // Gold Rush, round 3: the whole depth of the level in one tall picture
  if (w === 390 && (!only || only.includes("strip")) && (await page.evaluate(() => !!window.G.strip))) {
    const url = await page.evaluate(() => { const h = window.G.stripH(390), c = document.createElement("canvas"); c.width = 780; c.height = h * 2; const x = c.getContext("2d"); x.scale(2, 2); window.G.strip(x, 390, h); return c.toDataURL("image/png"); });
    writeFileSync(join(OUT, game, "deep-strip.png"), Buffer.from(url.split(",")[1], "base64"));
  }
  await page.close();
})));
await browser.close(); srv.close();
