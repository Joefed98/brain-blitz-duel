/**
 * The signed-off Pattern mockups as phone frames (the Pattern redesign, Joe's rule of 14 Dec 2026: every game must look
 * like its mockup). Serves an extracted copy of gallery PR #720's `docs/mockups/pattern-galleries/` and draws round 4
 * (round 3's look at round 4's size and position) at Easy, Normal, Expert, the win and the loss, at 375×667 and 390×844,
 * device scale 2, the loops frozen half way. Frames are <out>/<type>-<state>-<w>x<h>-mockup.png, named by the app's
 * puzzle type so scripts/shots/pattern-mockup-sheet.py puts them beside the build's. A tool, not a check.
 *
 *   git archive origin/claude/pattern-gallery-dec-2026 docs/mockups/pattern-galleries | tar -x -C <dir>
 *   bun scripts/shots/pattern-mockup-shots.ts --gallery=<dir>/docs/mockups/pattern-galleries --out=<dir> [types…]
 */
import { mkdirSync } from "node:fs";
import { join, normalize } from "node:path";
import { chromium } from "playwright";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const GALLERY = opt("gallery") ?? "";
const OUT = opt("out") ?? ".shots/pattern-mockup";
const FREEZE = opt("freeze") ?? "0.5";
/** The app's puzzle type → the gallery's game name. */
export const MOCKUP_NAMES: Record<string, string> = {
  unblock: "gridlock",
  blockparty: "tessellate",
  pipes: "pipeline",
  flow: "chroma",
  iceslide: "skid",
  push: "heave",
  laser: "lightbender",
  gravity: "topsy",
};
const named = args.filter((a) => !a.startsWith("--"));
const TYPES = named.length ? named : Object.keys(MOCKUP_NAMES);
const STATES = ["easy", "normal", "expert", "win", "loss"] as const;
const SIZES: [number, number][] = [
  [375, 667],
  [390, 844],
];
if (!GALLERY) throw new Error("--gallery=<extracted docs/mockups/pattern-galleries> is required");
mkdirSync(OUT, { recursive: true });

const root = normalize(GALLERY);
const server = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  fetch(req) {
    const path = normalize(join(root, decodeURIComponent(new URL(req.url).pathname)));
    if (!path.startsWith(root)) return new Response("no", { status: 403 });
    const file = Bun.file(path);
    return file.exists().then((ok) => (ok ? new Response(file) : new Response("missing", { status: 404 })));
  },
});
const origin = `http://127.0.0.1:${server.port}`;
const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium" });
const problems: string[] = [];
try {
  for (const [w, h] of SIZES) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    page.on("pageerror", (e) => problems.push(`${w}x${h}: ${e.message}`));
    for (const type of TYPES) {
      const game = MOCKUP_NAMES[type];
      if (!game) throw new Error(`no mockup for ${type}`);
      // Heave's mockup has two pushers: today's worker is the one Joe chose.
      const variant = game === "heave" ? "&variant=today" : "";
      for (const state of STATES) {
        await page.goto(`${origin}/round-4/index.html?solo=1&game=${game}&state=${state}&freeze=${FREEZE}${variant}`);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(300);
        const phone = page.locator(".phone").first();
        const file = `${OUT}/${type}-${state}-${w}x${h}-mockup.png`;
        if ((await phone.count()) > 0) await phone.screenshot({ path: file });
        else await page.screenshot({ path: file });
        console.log(file);
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
  server.stop(true);
}
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
