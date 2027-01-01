// Opens ../play/ in Chromium at phone size and looks at it. Software 3D, so its pace says nothing about a phone.
import { createRequire } from "node:module"; import { readFileSync, existsSync } from "node:fs"; import { join, resolve } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const play = resolve(import.meta.dirname, "../play"), types = { js: "text/javascript", html: "text/html", woff2: "font/woff2" };
export async function open(hash = "", size = { width: 390, height: 844 }, dpr = 1) {
  const br = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), ctx = await br.newContext({ viewport: size, hasTouch: true, isMobile: true, deviceScaleFactor: dpr }), page = await ctx.newPage(), errors = [];
  page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.route("**/*", (r) => { const u = new URL(r.request().url()); if (u.protocol !== "http:") return r.continue(); const p = join(play, u.pathname === "/" ? "index.html" : u.pathname); return existsSync(p) ? r.fulfill({ contentType: types[p.split(".").pop()], body: readFileSync(p) }) : r.fulfill({ status: 404, body: "" }); });
  await page.goto("http://topbins.local/" + hash); await page.waitForFunction(() => window.topbins, null, { timeout: 40000 }); return { br, page, errors };
}
