/**
 * The Captain's stills on the TV show (public/rooms/tv-captain-*.webp), from the app's own model in the signed stances
 * (docs/live/tv-show.md). He is a picture on a TV, never a live model. `presents` came with the live match and isn't made here.
 *
 *   bun scripts/tv-show/captain.ts [name …]
 */
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "playwright";
import { chromiumPath } from "../arcade-viewport-lib";

const root = resolve(import.meta.dir, "../..");
const built = await Bun.build({ entrypoints: [join(import.meta.dir, "captain-scene.ts")], target: "browser" });
if (!built.success) throw new Error(built.logs.join("\n"));
const js = await built.outputs[0]!.text();
const server = Bun.serve({
  port: 0,
  fetch: (req) => {
    const path = new URL(req.url).pathname;
    if (path === "/") return new Response('<body style="margin:0;background:transparent"><script src="/scene.js" type="module"></script>', { headers: { "content-type": "text/html" } });
    if (path === "/scene.js") return new Response(js, { headers: { "content-type": "text/javascript" } });
    return new Response(Bun.file(join(root, "public", path)));
  },
});
const browser = await chromium.launch({ executablePath: chromiumPath(), args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const tmp = mkdtempSync(join(tmpdir(), "tv-captain-"));
try {
  const page = await browser.newPage({ viewport: { width: 1500, height: 1500 } });
  page.on("pageerror", (e) => console.error(e.message));
  await page.goto(`http://127.0.0.1:${server.port}/`);
  await page.waitForFunction("window.done");
  await page.evaluate("ready()");
  // Cut to what is drawn and half as tall again as he stands on the stage (690 to 760 px), his size kept in every one.
  const cut = join(tmp, "cut.py");
  writeFileSync(cut, `import sys\nfrom PIL import Image\nim = Image.open(sys.argv[1]).convert("RGBA")\nim = im.crop(im.getbbox())\nk = 0.72\nim = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)\nim.save(sys.argv[2], "WEBP", quality=86, method=6)\nprint(sys.argv[2].rsplit("/", 1)[1], im.size)\n`);
  const asked = process.argv.slice(2);
  for (const name of asked.length ? asked : ["back", "count", "doubt", "cheer", "applaud"]) {
    await page.evaluate(`shot("${name}")`);
    const png = join(tmp, `${name}.png`);
    await page.screenshot({ path: png, omitBackground: true });
    const done = Bun.spawnSync(["python3", cut, png, join(root, `public/rooms/tv-captain-${name}.webp`)]);
    if (done.exitCode) throw new Error(done.stderr.toString());
    console.log(done.stdout.toString().trim());
  }
} finally {
  await browser.close();
  server.stop(true);
  rmSync(tmp, { recursive: true, force: true });
}
process.exit(0);
