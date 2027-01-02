/**
 * The Storm live's sheets (docs/live/next-live/built/storm-390.webp and -375.webp): every state of the real screens, in a browser, with
 * two scripted players. A tool, not a check.   bun scripts/live-storm-sheets.ts [--out=<folder>] [--only=<size>]
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { chromium, type Page } from "playwright";
import { openStorm, startStormBench } from "./live-storm-bench";
import type { StormScene, StormTag } from "./live-storm-harness";
import { CHROMIUM_PATHS } from "./theme-screens";

const arg = (name: string, or: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or;
const OUT = arg("out", "/tmp/storm-sheets");
mkdirSync(OUT, { recursive: true });
const SIZES = [{ w: 390, h: 844 }, { w: 375, h: 667 }].filter((s) => arg("only", String(s.w)) === String(s.w));
type Shot = [name: string, when: string];
const seen = (tag: StormTag, within = 8) => `(r.see?.${tag} ?? -99) > r.tick - ${within}`;
const mode = (m: string, more = "true") => `document.querySelector("[data-storm-live]")?.dataset.stormLive === "${m}" && (${more})`;
const says = (text: string) => `(document.querySelector("[data-storm-live]")?.innerText ?? "").includes(${JSON.stringify(text)})`;
const SCENES: { scene: StormScene; shots: Shot[]; intro?: boolean }[] = [
  { scene: { seed: 1000, me: { skill: "near" }, them: { skill: "near" }, from: "intro" }, shots: [["Before the round", `!!document.querySelector(".round-intro-time, [data-round-intro] canvas, canvas")`]], intro: true },
  {
    scene: { seed: 1000, me: { skill: "near" }, them: { skill: "near" }, rivalAfter: 2500 },
    shots: [["Waiting for the rival", mode("wait", says("You’re in"))], ["The count", mode("count")], ["Sent", seen("sent", 20)], ["Coming", says("Gold takes it off")], ["Taken off", seen("off", 20)], ["Marked", seen("marked")], ["It strikes", seen("strikes", 4)]],
  },
  {
    scene: { seed: 1037, me: { skill: "near", walksIn: true, leaves: true, rests: [[3700, 5400]] }, them: { skill: "near" } },
    shots: [["Hit by theirs", seen("struck", 16)], ["The last hit is safe", seen("spared", 16)], ["Out of the last storm, watching", says("Watching Marlowe")]],
  },
  { scene: { seed: 1037, me: { skill: "near" }, them: { skill: "near", walksIn: true, leaves: true } }, shots: [["You hit them", says("You hit Marlowe")]] },
  {
    scene: { seed: 1074, me: { skill: "near", rests: [[200, 1800]] }, them: { skill: "great", rests: [[2000, 3600]] } },
    shots: [["Out of this storm", says("You’re out of this storm")], ["Waiting it out", `${seen("out")} && r.tick > 1200`], ["Back in", says("You’re back in")], ["The rival is out", `${seen("theyOut")} && ${says("out of this storm")}`], ["The rival still out", `${seen("theyOut")} && r.tick > 2800`], ["Time nearly up", "r.tick > 4900"], ["The result", `!!document.querySelector("[data-storm-result]")`], ["The replay", "REPLAY"], ["From their side", "TURN"]],
  },
  {
    scene: { seed: 1111, me: { skill: "near" }, them: { skill: "near" }, drops: [{ who: "them", tick: 300, forMs: 5_000 }, { who: "me", tick: 900, forMs: 5_500 }] },
    shots: [["The rival gone quiet", says("gone quiet")], ["The rival back", says("’s back")], ["Your own line lost", mode("lost")], ["You are back", says("You’re back")]],
  },
  { scene: { seed: 1111, me: { skill: "near" }, them: { skill: "near" }, rivalAfter: null }, shots: [["Nobody came", mode("wait", says("has "))], ["No result", `!!document.querySelector("[data-storm-result]")`]] },
];

const bench = await startStormBench();
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p)) });
const until = (page: Page, cond: string) => page.waitForFunction(`(() => { const r = window.__storm; return !!r && (${cond}); })()`, null, { timeout: 100_000, polling: 30 }).then(() => true, () => false);
const pictures = new Map<string, string[]>();
const order = SCENES.flatMap((s) => s.shots.map(([name]) => name));
try {
  await (await openStorm(browser, bench.origin, { seed: 1, me: { skill: "near" }, them: { skill: "near" }, rivalAfter: null }, { w: 390, h: 844 })).context.close();
  const jobs = SIZES.flatMap((size) => SCENES.map((s) => async () => {
    const { page, context, errors } = await openStorm(browser, bench.origin, s.scene, { ...size, scale: 2 });
    for (const [name, when] of s.shots) {
      let ok = true;
      if (when === "REPLAY") {
        await page.getByRole("button", { name: "Watch the replay" }).click();
        await page.getByRole("button", { name: "The next moment" }).click();
        await page.waitForTimeout(2_300);
      } else if (when === "TURN") {
        await page.getByRole("button", { name: "Turn round" }).click();
        await page.waitForTimeout(600);
      } else ok = await until(page, when);
      if (s.intro || name === "The result") await page.waitForTimeout(1_200);
      if (!ok) console.log(`NOT SEEN at ${size.w}: ${name}`);
      const file = `${OUT}/${size.w}-${order.indexOf(name)}.png`;
      await page.screenshot({ path: file });
      pictures.set(`${size.w}:${name}`, [file]);
    }
    if (errors.length) console.log(`ERRORS at ${size.w}: ${errors.slice(0, 3).join(" | ")}`);
    await context.close();
  }));
  const next = async (): Promise<void> => { for (let job = jobs.shift(); job; job = jobs.shift()) await job(); };
  await Promise.all([next(), next(), next()]);
} finally {
  await browser.close();
  await bench.close();
}
writeFileSync(`${OUT}/names.json`, JSON.stringify(order));
// Laid out by Pillow: names over the pictures, eight a row.
execFileSync("python3", ["-c", `
import json, sys
from PIL import Image, ImageDraw, ImageFont
out = sys.argv[1]
names = json.load(open(out + "/names.json"))
font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 20)
for w, h in ((390, 844), (375, 667)):
    try: pics = [Image.open(f"{out}/{w}-{i}.png").convert("RGB").resize((w, h), Image.LANCZOS) for i in range(len(names))]
    except FileNotFoundError: continue
    rows = (len(pics) + 7) // 8
    sheet = Image.new("RGB", (8 * (w + 16) + 16, rows * (h + 52) + 16), (30, 33, 44))
    d = ImageDraw.Draw(sheet)
    for i, p in enumerate(pics):
        x, y = 16 + (i % 8) * (w + 16), 16 + (i // 8) * (h + 52)
        d.text((x, y), names[i], font=font, fill=(255, 255, 255))
        sheet.paste(p, (x, y + 32))
    sheet.save(f"{out}/storm-{w}.webp", quality=80, method=6)
`, OUT]);
console.log(`${OUT}: done`);
process.exit(0);
