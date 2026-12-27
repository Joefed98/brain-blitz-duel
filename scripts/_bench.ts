import { chromium } from "playwright"; import { readFileSync } from "node:fs";
import { SWALLOW_DEALS } from "../src/lib/duel/swallowDeal.server"; import { FLAIL_DEALS } from "../src/lib/duel/flailDeal.server";
import { flailProof, swallowProof } from "./space-runs";
const out = await Bun.build({ entrypoints: ["scripts/_bench-entry.ts"], target: "browser", define: { "import.meta.env.DEV": "false", "import.meta.env.SSR": "false", "import.meta.env": "{}", "process.env.NODE_ENV": '"production"' } });
if (!out.success) { console.log(out.logs); process.exit(1); }
const js = await out.outputs[0]!.text();
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.on("pageerror", (e) => console.log("ERR", String(e).slice(0, 300)));
await p.route("**/*", (r) => { const u = new URL(r.request().url()); if (u.pathname === "/") return r.fulfill({ contentType: "text/html", body: "<body></body>" }); try { return r.fulfill({ contentType: "image/webp", body: readFileSync("public" + u.pathname) }); } catch { return r.fulfill({ status: 404, body: "" }); } });
await p.goto("http://bench.local/"); await p.addScriptTag({ content: js, type: "module" }); await p.waitForFunction(() => (window as any).bench);
for (const id of ["swallow", "flail"] as const) { const seed = (id === "swallow" ? SWALLOW_DEALS : FLAIL_DEALS).normal[0]!; const ev = id === "swallow" ? swallowProof(seed) : flailProof(seed);
  for (const [w, h, r] of [[390, 740, 2], [1440, 900, 1], [1920, 1080, 1]] as const) for (const at of [300, 1200]) console.log(id, w, h, r, at, JSON.stringify(await p.evaluate(([i, w, h, r, s, e, a]: any) => (window as any).bench(i, w, h, r, s, e, a, 40), [id, w, h, r, seed, ev, at] as any))); }
await b.close();
