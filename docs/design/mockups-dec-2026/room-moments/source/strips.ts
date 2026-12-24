/** Key-frame strips and their times: bun strips.ts <out dir> <w>x<h> <k>/<n>. One JPEG a direction (packed to WebP by assets.sh) and a .json with its keys, length and names. */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { startMomentServer } from "./server";
const [out, size, part] = process.argv.slice(2),
  [w, h] = size!.split("x").map(Number) as [number, number],
  [k, n] = part!.split("/").map(Number) as [number, number];
const D = {
  start: "AB",
  prepare: "ABC",
  title: "ABC",
  final: "ABC",
  hand: "ABC",
  lead: "AB",
  seal: "AB",
  found: "AB",
  rank: "AB",
};
const jobs = Object.entries(D)
  .flatMap(([m, ds]) => [...ds].map((d) => `${m}-${d}`))
  .filter((_, i) => i % n === k - 1);
mkdirSync(out!, { recursive: true });
const srv = await startMomentServer(`node_modules/.vite-moments-film${k}`);
const b = await chromium.launch({
  executablePath: ["/opt/pw-browsers/chromium"].find(existsSync)!,
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
  ],
});
for (const id of jobs) {
  const p = await b.newPage({
    viewport: { width: w, height: h },
    deviceScaleFactor: 0.8 * (390 / w),
  });
  p.on("pageerror", (e) => console.log("ERR", id, e.message));
  await p.goto(`${srv.origin}/scene.html?scene=${id}${id.startsWith("final") ? "&r=6" : ""}`, {
    timeout: 120_000,
  });
  await p.waitForFunction("window.done", null, { timeout: 60_000 });
  const info = (await p.evaluate("window.info")) as {
      ms: number;
      keys: number[];
      holds: number[][];
    },
    tmp = `${out}/${id}-${size}.d`,
    files: string[] = [];
  mkdirSync(tmp, { recursive: true });
  for (const t of info.keys) {
    await p.evaluate(`window.seek(${t})`);
    const f = `${tmp}/${t}.png`;
    await p.screenshot({ path: f });
    files.push(f);
  }
  spawnSync("ffmpeg", [
    "-v",
    "error",
    "-y",
    ...files.flatMap((f) => ["-i", f]),
    "-filter_complex",
    `${files.map((_, i) => `[${i}]pad=iw+6:ih:0:0:color=0x121825[p${i}]`).join(";")};${files.map((_, i) => `[p${i}]`).join("")}hstack=${files.length}`,
    `${out}/${id}-${size}.png`,
  ]);
  writeFileSync(`${out}/${id}.json`, JSON.stringify(info));
  rmSync(tmp, { recursive: true });
  await p.close();
  console.log(id);
}
await b.close();
await srv.close();
process.exit(0);
