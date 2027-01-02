/** Opens the built pages inside a sandboxed frame that may load nothing but its own files, as a published page is shown. `bun .../framed.ts <out> <shots>` */
import { join, resolve } from "node:path";
import { chromium } from "playwright";
const [out, shots] = process.argv.slice(2).map((p) => resolve(p)) as [string, string];
const csp = "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:";
const server = Bun.serve({ port: 0, fetch: async (req) => {
  const url = new URL(req.url);
  if (url.pathname === "/frame") return new Response(`<meta name="viewport" content="width=device-width"><body style="margin:0"><iframe sandbox="allow-scripts" style="border:0;width:100vw;height:100vh" src="/${url.searchParams.get("t")}/index.html#game=${url.searchParams.get("g")}&bare=1"></iframe>`, { headers: { "content-type": "text/html" } });
  if (url.pathname === "/favicon.ico") return new Response("");
  const f = Bun.file(join(out, decodeURIComponent(url.pathname)));
  return (await f.exists()) ? new Response(f, { headers: { "access-control-allow-origin": "*", "content-security-policy": csp } }) : new Response("none", { status: 404 });
} });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
let bad = 0;
const jobs = ["breaker", "hover", "curling", "shikaku", "swapword", "commonground"].map((g, i) => [i % 2 ? "ladder" : "board", g] as const);
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const [t, g] = job;
    const p = await browser.newPage({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true });
    const wrong = new Set<string>();
    p.on("console", (m) => m.type() === "error" && wrong.add(m.text().slice(0, 220)));
    p.on("pageerror", (e) => wrong.add(e.message.slice(0, 220)));
    await p.goto(`http://127.0.0.1:${server.port}/frame?t=${t}&g=${g}`);
    await p.frameLocator("iframe").locator(".g-film[data-at]").waitFor({ timeout: 25_000 }).catch(() => wrong.add("the picture never came up"));
    await p.waitForTimeout(2600);
    await p.screenshot({ path: join(shots, `framed-${g}.png`) });
    if (wrong.size) bad++;
    console.log(`${wrong.size ? "BAD " : "ok  "} ${t} ${g} ${[...wrong].join(" | ")}`);
    await p.close();
  }
}));
console.log(bad ? `FAIL ${bad}` : "all ok");
process.exit(bad ? 1 : 0);
