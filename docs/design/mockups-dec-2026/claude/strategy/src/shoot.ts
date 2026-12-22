/**
 * Takes the mockups' pictures in headless Chromium: bun docs/design/mockups-dec-2026/claude/strategy/src/shoot.ts <game>
 * [--frames=start,mid] [--sizes=390x844,375x667] [--out=<dir>] [--dpr=2]. Writes <out>/<game>/<frame>-<w>x<h>.webp.
 */
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import sharpless from "node:child_process";
import { newGamesPage } from "../../../../../../scripts/shots/new-games-page";
import { GAMES } from "./games";

const HERE = "docs/design/mockups-dec-2026/claude/strategy";
const args = process.argv.slice(2);
const opt = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const games = args.filter((a) => !a.startsWith("--"));
const sizes = (opt("sizes") ?? "390x844,375x667")
  .split(",")
  .map((s) => s.split("x").map(Number) as [number, number]);
const out = resolve(opt("out") ?? HERE);
const dpr = Number(opt("dpr") ?? 2);
const { origin, close } = await newGamesPage("/strategy-mock.html", `${HERE}/src/page.tsx`);
const { chromium } = await import("playwright");
const browser = await chromium.launch({
  executablePath: "/opt/pw-browsers/chromium",
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
  ],
});
const jobs = games.flatMap((game) =>
  (opt("frames")?.split(",") ?? Object.keys(GAMES[game]!.frames)).flatMap((frame) =>
    sizes
      .filter((size) => frame !== "portrait" || size[1] > 700)
      .map((size) => ({ game, frame, size })),
  ),
);
let bad = 0;
const work = async () => {
  for (let j = jobs.shift(); j; j = jobs.shift()) {
    const {
      game,
      frame,
      size: [w, h],
    } = j;
    const ctx = await browser.newContext({
      viewport: { width: w, height: h },
      deviceScaleFactor: dpr,
      hasTouch: true,
      isMobile: true,
    });
    const page = await ctx.newPage();
    page.on("pageerror", (e) =>
      console.log(`  page error ${game} ${frame}: ${String(e).slice(0, 300)}`),
    );
    await page.addInitScript((m) => Object.assign(window, { __mock: m, __DUELZ_3D_FULL__: true }), {
      game,
      frame,
    });
    await page.goto(`${origin}/strategy-mock.html`, { waitUntil: "load", timeout: 120_000 });
    await page.waitForFunction(() => document.body.dataset["ready"], null, { timeout: 240_000 });
    const note = await page.evaluate(() => document.body.dataset["ready"]!);
    if (note.includes('"error"')) {
      bad++;
      console.log(`  ${game} ${frame}: ${JSON.parse(note).error}`);
    }
    await page.waitForTimeout(150);
    mkdirSync(`${out}/${game}`, { recursive: true });
    const png = `/tmp/mock-${game}-${frame}-${w}.png`,
      file = `${out}/${game}/${frame}-${w}x${h}.webp`;
    await page.screenshot({ path: png });
    sharpless.execFileSync(process.env["MOCK_PY"] ?? "python3", [
      "-c",
      "import sys;from PIL import Image;Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2],'WEBP',quality=93,method=6)",
      png,
      file,
    ]);
    console.log(`${game} ${frame} ${w}x${h} ${note.includes("error") ? "FAILED" : note}`);
    await ctx.close();
  }
};
await Promise.all(Array.from({ length: Math.min(3, jobs.length) }, work));
await browser.close();
await close();
process.exit(bad ? 1 : 0);
