/**
 * A compact look at each caption on the local, disposable staged-demo
 * server. Use for 2D games alongside the detailed staged-demos-watch tool.
 * bun scripts/audit/perfect/demo.ts <id> <output directory> [port]
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { chromium } from "playwright";
import { ONBOARDING_KEY } from "../../../src/lib/onboarding";
import { devServerCall } from "../../staged-demos/call";
import { fixturePath, onlyLocal, type StagedFixture } from "../../staged-demos/lib";
import { saveStagedDemos } from "../../staged-demos-save";

const [game, out, port = "5398"] = process.argv.slice(2);
if (!game || !out || !/^\d{4,5}$/.test(port))
  throw Error("Give a game, output directory and optional local port");
const origin = "http://127.0.0.1:" + port;
mkdirSync(out, { recursive: true });
const f = JSON.parse(readFileSync(fixturePath(game), "utf8")) as StagedFixture;
const call = await devServerCall(origin);
const [saved] = await saveStagedDemos(call, { key: "localdemokey", games: [game] });
if (!saved?.ok) throw Error("The local server did not accept the recording");
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/usr/bin/chromium",
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    hasTouch: true,
    isMobile: true,
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && /intro demo/i.test(m.text())) errors.push(m.text());
  });
  await page.addInitScript((key) => localStorage.setItem(key, "1"), ONBOARDING_KEY);
  await page.routeWebSocket(
    () => true,
    () => undefined,
  );
  await onlyLocal(page);
  await page.clock.install();
  await page.goto(origin + "/practice?game=" + game, {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  await page.waitForSelector('[data-intro-stage][data-intro-demo="playing"]', { timeout: 60000 });
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 2000);
  const seen = new Set<number>();
  const count = f.log.clips.length;
  const strip = createCanvas(300 * Math.min(4, count), Math.ceil(count / 4) * 650);
  const limit = 8000 + f.log.clips.reduce((sum, c) => sum + c.ms, 0) * 2;
  let sprintFinish = "";
  const read = () =>
    page.evaluate(() =>
      (document.querySelector("[data-staged-at]")?.getAttribute("data-staged-at") ?? "0:-1:0")
        .split(":")
        .map(Number),
    );
  for (let ms = 0; ms <= limit && seen.size < count; ms += 240) {
    const [, index, time] = await read();
    if (game === "sprint") {
      const frame = await page.evaluate(() => {
        const track = document.querySelector("[data-intro-stage] canvas[data-sprint-track]");
        if (!track?.getAttribute("aria-label")?.startsWith("100 ")) return "";
        return [
          track.getAttribute("aria-label"),
          document.querySelector("[data-intro-stage] .spl-dip")?.textContent,
        ].join(" ");
      });
      if (frame.length > sprintFinish.length) sprintFinish = frame;
    }
    const clip = f.log.clips[index!];
    if (clip && time! > Math.min(clip.ms * 0.55, 1600) && !seen.has(index!)) {
      const png = await page.screenshot({ scale: "css" });
      strip
        .getContext("2d")
        .drawImage(
          await loadImage(png),
          300 * (index! % 4),
          650 * Math.floor(index! / 4),
          300,
          650,
        );
      seen.add(index!);
      console.log(game, index, time, clip.caption);
    }
    await page.clock.runFor(240);
  }
  writeFileSync(out + "/" + game + "-captions.jpg", await strip.encode("jpeg", 86));
  const missed = await page.evaluate(() =>
    document.querySelector("[data-staged-missed]")?.getAttribute("data-staged-missed"),
  );
  if (missed) console.log("Missed contacts", missed);
  if (game === "sprint") {
    console.log("Played finish", sprintFinish);
    if (!sprintFinish.includes("10 of 10 hurdles cleared") || !sprintFinish.includes("0.50"))
      throw Error("The demo must show all ten clearances and a full dip");
  }
  if (seen.size !== count || errors.length)
    throw Error(JSON.stringify({ count, seen: [...seen], errors }));
} finally {
  await browser.close();
}
