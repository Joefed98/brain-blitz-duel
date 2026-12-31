// Plays the page by touch in a phone-sized browser and takes pictures: node tools/shots.mjs <outdir> [WxH] [level] [#hash]
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = join(dirname(fileURLToPath(import.meta.url)), ".."), [out, dims = "390x844", level = "easy", hash = ""] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const [w, h] = dims.split("x").map(Number), type = { ".js": "text/javascript", ".html": "text/html", ".webp": "image/webp", ".mp3": "audio/mpeg", ".woff2": "font/woff2" };
const server = createServer((q, r) => { const f = join(root, q.url.split("?")[0] === "/" ? "index.html" : decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": type[extname(f)] ?? "text/plain" }); r.end(readFileSync(f)); });
await new Promise((ok) => server.listen(0, ok));
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.goto(`http://localhost:${server.address().port}/${hash}`);
const cdp = await page.context().newCDPSession(page);
const touch = (t, x, y) => cdp.send("Input.dispatchTouchEvent", { type: t, touchPoints: t === "touchEnd" ? [] : [{ x, y, id: 1 }] });
const shot = (n) => page.screenshot({ path: join(out, `${dims}-${level}-${n}.png`) });
const at = (x, y) => page.evaluate(([x, y]) => { const b = document.querySelector("#stage").getBoundingClientRect(); return [b.left + RBpage.ox + x * RBpage.k, b.top + y * RBpage.k]; }, [x, y]);
await page.waitForTimeout(1750);
await shot("start");
await page.click(`#start [data-level=${level}]`);
await page.click("#play");
await page.waitForFunction(() => RBpage.S.screen === "play", null, { timeout: 20000 });
async function line(a, b) {
  const p = await at(a.x, a.y), q = await at(b.x, b.y);
  await touch("touchStart", ...p);
  for (let i = 1; i <= 8; i++) await touch("touchMove", p[0] + ((q[0] - p[0]) * i) / 8, p[1] + ((q[1] - p[1]) * i) / 8);
  await touch("touchEnd");
}
/** Draws a proved answer (longer than it need be) and works out the pull that pots it. */
async function lines(kind) {
  const ls = await page.evaluate(() => {
    const d = RBpage.S.drops[RBpage.S.at], q = d.proof;
    if (d.kind === "ramp") return [[q.firm.a, q.firm.b]];
    if (d.kind === "two") return [[q.pluck.one.a, q.pluck.one.b], [q.pluck.two.a, q.pluck.two.b]];
    const b = RB.flat(d.spout.x, q.pluck.y, q.pluck.len + 16, q.pluck.deg);
    return [[b.a, b.b]];
  });
  for (const [a, b] of ls) await line(a, b);
}
const drop = async () => { const b = await page.locator("#go").boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
/** Pulls the bridge asked for and lets go `late` ticks after the landing. The timing runs inside the page. */
async function pluck({ late = 0, share = 1, mid } = {}) {
  await page.waitForFunction(() => { const S = RBpage.S, s = S.run; return s && s.next && (s.d.kind !== "two" || s.next.i === 1); }, null, { polling: 5, timeout: 8000 });
  const aim = await page.evaluate((share) => {
    const s = RBpage.S.run, n = s.next, br = s.bridges[n.i], good = [];
    for (let p = 0.04; p <= br.most; p += 0.008) if (RB.throwWay(s.d, s.bridges, n.i, n.x, n.y, p, 0, 1, n.t, 300).end === "pot") good.push(p);
    const p = good.length ? good[good.length >> 1] : br.most;
    return { pull: p * share, x: n.x, y: n.y };
  }, share);
  const grip = await page.evaluate(() => RBpage.GRIP);
  const from = grip === "ring" ? [aim.x, aim.y + 24 + 92] : grip === "bridge" ? [aim.x, aim.y + 24] : [195, 500];
  const p = await at(...from);
  await touch("touchStart", ...p);
  const k = await page.evaluate(() => RBpage.k), reach = await page.evaluate(() => RBpage.thumb?.reach ?? 130);
  for (let i = 1; i <= 5; i++) await touch("touchMove", p[0], p[1] + (aim.pull * reach * k * i) / 5);
  if (mid) await shot(mid);
  await page.waitForFunction((late) => { const h = RBpage.S.run?.hold; return !h || RBpage.S.run.tick >= h.at + late; }, late - 1, { polling: 4, timeout: 8000 });
  await touch("touchEnd");
}
const settle = () => page.waitForFunction(() => !RBpage.S.run || RBpage.S.run.end, null, { timeout: 9000 });
for (let i = 0; i < 6; i++) {
  const kind = await page.evaluate(() => RBpage.S.drops[RBpage.S.at].kind);
  await lines();
  await page.waitForTimeout(80);
  await shot(`${i + 1}-${kind}-drawn`);
  // One of each kind of miss on the way, for the pictures of why.
  const spoil = { gap: { late: 17 }, above: { share: 0.8 }, moving: { late: -20 } }[kind];
  if (spoil) { await drop(); await pluck(spoil); await settle(); await page.waitForTimeout(700); await shot(`${i + 1}-${kind}-why`); }
  for (let go = 0; go < 4; go++) {
    if ((await page.evaluate(() => RBpage.S.done.length)) > i) break;
    await drop();
    if (kind !== "ramp") await pluck({ mid: go ? undefined : `${i + 1}-${kind}-pull` });
    if (kind === "ramp") { await page.waitForTimeout(1250); await shot("1-ramp-roll"); }
    await settle();
    await page.waitForTimeout(60);
    if (!go) await shot(`${i + 1}-${kind}-after`);
  }
  const ok = (await page.evaluate(() => RBpage.S.done.length)) > i;
  console.log(kind, ok ? "potted" : "not potted", await page.evaluate(() => JSON.stringify({ goes: RBpage.S.goes, left: Math.round(RBpage.S.clock / 60), miss: RBpage.S.miss?.head })));
  if (!ok) break;
  if (i < 5) await page.waitForFunction((i) => RBpage.S.at === i + 1 && !RBpage.S.cheer, i);
}
await page.waitForFunction(() => RBpage.S.screen === "end", null, { timeout: 80000 });
await page.waitForTimeout(200);
await shot("end");
console.log(await page.textContent("#end"), errors.length ? errors : "no page errors");
await browser.close();
server.close();
