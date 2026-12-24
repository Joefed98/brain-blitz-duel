/** Quick look or a kept strip: bun strip.ts <out.png> <w>x<h> <scale> <scene[?n=8&mode=short]>:<t,t,t> … One row a scene; times default to the scene's keys. */
import { existsSync, readFileSync, mkdirSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { chromium } from "playwright";
import { startMomentServer } from "./server";
const [out, size, scale, ...jobs] = process.argv.slice(2),
  [w, h] = size!.split("x").map(Number) as [number, number];
const srv = await startMomentServer(`node_modules/.vite-moments-strip${process.env.SLOT ?? ""}`);
const b = await chromium.launch({
  executablePath: ["/opt/pw-browsers/chromium"].find(existsSync)!,
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
  ],
});
const tmp = `${out}.d`;
mkdirSync(tmp, { recursive: true });
const rows: string[] = [];
for (const [j, job] of jobs.entries()) {
  const [spec, times] = job.split(":");
  const [id, q] = spec!.split("?");
  const p = await b.newPage({
    viewport: { width: w, height: h },
    deviceScaleFactor: Number(scale),
  });
  p.on("pageerror", (e) => console.log("ERR", job, e.message));
  await p.goto(`${srv.origin}/scene.html?scene=${id}${q ? `&${q}` : ""}`, { timeout: 120_000 });
  await p
    .waitForFunction("window.done", null, { timeout: 60_000 })
    .catch(() => console.log("no done", job));
  const keys = times
    ? times.split(",").map(Number)
    : ((await p.evaluate("window.info.keys")) as number[]);
  const files: string[] = [];
  for (const t of keys) {
    await p.evaluate(`window.seek(${t})`);
    const f = `${tmp}/${j}-${t}.png`;
    await p.screenshot({ path: f });
    files.push(f);
  }
  const row = `${tmp}/row${j}.png`;
  spawnSync("ffmpeg", [
    "-v",
    "error",
    "-y",
    ...files.flatMap((f) => ["-i", f]),
    "-filter_complex",
    files.length > 1 ? `hstack=${files.length}` : "null",
    row,
  ]);
  rows.push(row);
  await p.close();
}
if (rows.length > 1)
  spawnSync("python3", [
    "-c",
    "import sys;from PIL import Image as I;r=[I.open(f) for f in sys.argv[2:]];o=I.new('RGB',(max(i.width for i in r),sum(i.height+6 for i in r)));y=0\nfor i in r:o.paste(i,(0,y));y+=i.height+6\no.save(sys.argv[1])",
    out!,
    ...rows,
  ]);
else spawnSync("cp", [rows[0]!, out!]);
void readFileSync;
rmSync(tmp, { recursive: true });
await b.close();
await srv.close();
process.exit(0);
