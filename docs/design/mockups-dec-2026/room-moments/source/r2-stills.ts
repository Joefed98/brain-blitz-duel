/** Round 2's stills: bun r2-stills.ts <out dir> <w>x<h>. For each moment the approved picture and the combined one at the same time, at 2x, then the combined set's key frames as a strip. */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { startMomentServer } from "./server";
const [out, size] = process.argv.slice(2),
  [w, h] = size!.split("x").map(Number) as [number, number];
mkdirSync(out!, { recursive: true });
/** moment: [approved scene, combined scenes, the time shown on the sheet] */
const M: Record<string, [string, string[], number]> = {
  start: ["start-A", ["c-start"], 560],
  prepare: ["prepare-A", ["c-prepare"], 3400],
  title: ["title-A", ["c-title1", "c-title2"], 1500],
  final: ["final-C", ["c-final"], 3000],
  hand: ["hand-A", ["c-hand"], 520],
  lead: ["lead-A", ["c-lead"], 1500],
  seal: ["seal-A", ["c-seal"], 1900],
  found: ["found-A", ["c-found"], 1150],
  rank: ["rank-A", ["c-rank"], 2100],
};
const srv = await startMomentServer(`node_modules/.vite-moments-strip${size}`);
const b = await chromium.launch({
  executablePath: ["/opt/pw-browsers/chromium"].find(existsSync)!,
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
  ],
});
const open = async (id: string, scale: number, rig: number) => {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  p.on("pageerror", (e) => console.log("ERR", id, e.message));
  await p.goto(
    `${srv.origin}/scene.html?scene=${id}&rig=${rig}${id.includes("final") ? "&r=6" : ""}`,
    { timeout: 120_000 },
  );
  await p.waitForFunction("window.done", null, { timeout: 60_000 });
  return p;
};
await Promise.all(
  Object.entries(M).map(async ([m, [was, now, at]]) => {
    for (const id of [was, ...now]) {
      const p = await open(id, 2, id === was ? 1 : 2);
      await p.evaluate(`window.seek(${at})`);
      await p.screenshot({ path: `${out}/${id}-${size}.png` });
      await p.close();
      if (id === was) continue;
      const q = await open(id, (0.8 * 390) / w, 1),
        keys = (await q.evaluate("window.info.keys")) as number[],
        fs: string[] = [];
      for (const t of keys) {
        await q.evaluate(`window.seek(${t})`);
        const f = `${out}/${id}-${size}-k${t}.png`;
        await q.screenshot({ path: f });
        fs.push(f);
      }
      spawnSync("ffmpeg", [
        "-v",
        "error",
        "-y",
        ...fs.flatMap((f) => ["-i", f]),
        "-filter_complex",
        `${fs.map((_, i) => `[${i}]pad=iw+6:ih:0:0:color=0x121825[p${i}]`).join(";")};${fs.map((_, i) => `[p${i}]`).join("")}hstack=${fs.length}`,
        `${out}/strip-${id}-${size}.png`,
      ]);
      writeFileSync(`${out}/${id}.json`, JSON.stringify({ keys }));
      await q.close();
    }
    console.log(m);
  }),
);
await b.close();
await srv.close();
process.exit(0);
