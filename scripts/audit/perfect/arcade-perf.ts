/** Call the repository's measurement for a named puzzle, including games
 * that are missing from the generic low-end command's short list. */
import { chromium } from "playwright";
import { measure } from "../../arcade-perf";

const [game, port, rates = "1,4", width = "390", height = "844"] = process.argv.slice(2);
if (!game || !port || !/^\d{4,5}$/.test(port)) throw Error("Pass the game ID and local port");
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/usr/bin/chromium",
});
try {
  for (const rate of rates.split(",").map(Number)) {
    const r = await measure(browser, "http://127.0.0.1:" + port, game, rate, {
      width: Number(width),
      height: Number(height),
      dpr: 1,
      seconds: 8,
      warmupMs: 4000,
    });
    console.log(JSON.stringify(r));
  }
} finally {
  await browser.close();
}
