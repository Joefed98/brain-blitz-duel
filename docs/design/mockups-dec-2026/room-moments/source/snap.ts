/** One still of a source page: bun snap.ts <path+query> <out.png> <w> <h> [scale]. */
import { existsSync } from "node:fs";
import { chromium } from "playwright";
import { startMomentServer } from "./server";
const [path, out, w, h, s] = process.argv.slice(2);
const srv = await startMomentServer("node_modules/.vite-moments-snap");
const b = await chromium.launch({
  executablePath: ["/opt/pw-browsers/chromium"].find(existsSync),
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
  ],
});
const p = await b.newPage({
  viewport: { width: Number(w), height: Number(h) },
  deviceScaleFactor: Number(s ?? 1),
});
p.on("pageerror", (e) => console.log("ERR", e.message));
p.on("console", (m) => m.type() === "error" && console.log("console", m.text()));
await p.goto(`${srv.origin}/${path}`, { timeout: 120_000 });
await p.waitForFunction("window.done", null, { timeout: 90_000 });
await p.waitForTimeout(1500);
await p.screenshot({ path: out!, omitBackground: true });
await b.close();
await srv.close();
process.exit(0);
