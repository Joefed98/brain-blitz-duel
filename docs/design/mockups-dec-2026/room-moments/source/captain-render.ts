/** Writes the Captain's stills: bun captain-render.ts <dir>. PNG, cropped later by sheet step. */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { startMomentServer } from "./server";
const dir = process.argv[2]!;
mkdirSync(dir, { recursive: true });
const srv = await startMomentServer("node_modules/.vite-moments-cap");
const b = await chromium.launch({
  executablePath: ["/opt/pw-browsers/chromium"].find(existsSync),
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
  ],
});
const p = await b.newPage({ viewport: { width: 1200, height: 1200 } });
p.on("pageerror", (e) => console.log("ERR", e.message));
await p.goto(`${srv.origin}/captain.html`, { timeout: 120_000 });
await p.waitForFunction("window.done", null, { timeout: 120_000 });
const jobs: [string, string, number, boolean][] = [
  ["stand", "stand", 0.35, false],
  ["welcome", "welcome", 0.1, false],
  ["present", "present", 0.15, false],
  ["count", "count", 0.35, false],
  ["back", "stand", Math.PI - 0.15, false],
  ["stand-dark", "stand", 0.35, true],
  ["back-dark", "stand", Math.PI - 0.15, true],
];
for (let i = 0; i < 40; i++)
  jobs.push([`land-${String(i).padStart(2, "0")}`, `land@${(i / 30).toFixed(4)}`, 0.35, false]);
for (const [name, what, yaw, dark] of jobs) {
  const d = (await p.evaluate(`window.shot(${JSON.stringify(what)}, ${yaw}, ${dark})`)) as string;
  writeFileSync(`${dir}/${name}.png`, Buffer.from(d.split(",")[1]!, "base64"));
}
await b.close();
await srv.close();
process.exit(0);
