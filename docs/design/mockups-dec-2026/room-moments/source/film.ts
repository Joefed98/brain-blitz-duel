/**
 * Films scenes: bun film.ts <jobs file> <out dir> <k>/<n>. A job is a line "<name> <query> [fps] [scale]", the query
 * being scene.html's (scene=…&n=…&r=…&mode=full|short|battery|reduced). Frame by frame, so a clip is exactly as long
 * as its moment. Reduce Motion is made the way the app does it: the held states, 120 ms cross-fades between them.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright";
import { startMomentServer } from "./server";
const [file, out, part] = process.argv.slice(2),
  [k, n] = part!.split("/").map(Number) as [number, number];
const [W, H] = (process.env.SIZE ?? "390x844").split("x").map(Number) as [number, number];
mkdirSync(out!, { recursive: true });
const jobs = readFileSync(file!, "utf8")
  .trim()
  .split("\n")
  .filter((_, i) => i % n === k - 1);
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
for (const job of jobs) {
  const [name, q, f = "60", s = "2"] = job.split(" "),
    fps = Number(f),
    reduced = /mode=reduced/.test(q!),
    dest = `${out}/${name}.mp4`;
  if (existsSync(dest) && !process.env.AGAIN) continue;
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: Number(s) });
  p.on("pageerror", (e) => console.log("ERR", name, e.message));
  await p.goto(`${srv.origin}/scene.html?${q!.replace("mode=reduced", "mode=full")}`, {
    timeout: 120_000,
  });
  await p.waitForFunction("window.done", null, { timeout: 90_000 });
  const info = (await p.evaluate("window.info")) as { ms: number; holds: [number, number][] },
    cdp = await p.context().newCDPSession(p);
  const shot = async (format = "jpeg") =>
    (
      await cdp.send("Page.captureScreenshot", {
        format: format as "jpeg",
        ...(format === "jpeg" ? { quality: 94 } : {}),
        optimizeForSpeed: true,
      })
    ).data;
  if (reduced) {
    const imgs: string[] = [];
    for (const [, at] of info.holds) {
      await p.evaluate(`window.seek(${at})`);
      imgs.push(await shot("png"));
    }
    await p.evaluate(async (a) => {
      document.body.innerHTML = a
        .map(
          (d) =>
            `<img src="data:image/png;base64,${d}" style="position:fixed;inset:0;width:100vw;height:100vh;opacity:0">`,
        )
        .join("");
      await Promise.all([...document.images].map((i) => i.decode()));
    }, imgs);
  }
  const ff = spawn(
    "ffmpeg",
    [
      "-y",
      "-loglevel",
      "error",
      "-f",
      "image2pipe",
      "-c:v",
      "mjpeg",
      "-r",
      String(fps),
      "-i",
      "-",
      "-c:v",
      "libx264",
      "-preset",
      "slow",
      "-crf",
      s === "2" ? "22" : "23",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      "-g",
      "60",
      dest,
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const total = Math.round((info.ms / 1000) * fps);
  for (let i = 0; i < total; i++) {
    const t = (i * 1000) / fps;
    if (reduced)
      await p.evaluate(
        ({ t, h }) => {
          [...document.images].forEach((im, j) => {
            const a = h[j]![0];
            im.style.opacity = String(j === 0 ? 1 : Math.max(0, Math.min(1, (t - a) / 120)));
          });
        },
        { t, h: info.holds },
      );
    else await p.evaluate(`window.seek(${t})`);
    if (!ff.stdin.write(Buffer.from(await shot(), "base64")))
      await new Promise((r) => ff.stdin.once("drain", r));
  }
  const done = new Promise((r) => ff.on("close", r));
  ff.stdin.end();
  await done;
  await p.close();
  console.log(name, total);
}
await b.close();
await srv.close();
process.exit(0);
