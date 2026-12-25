// Proves the longest tier word fits the reveal strip beside a full-size Breakdown, at 375 and 390.
//   node docs/mockups/retired-return-dec-2026/source/strip-proof.mjs
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../../../..");
const PORT = +(process.env.CAPTURE_PORT || 8766);
const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], {
  cwd: ROOT,
  stdio: "ignore",
});
await new Promise((r) => setTimeout(r, 800));
const browser = await chromium.launch({
  executablePath: "/opt/pw-browsers/chromium",
  headless: true,
});
let ok = false;
try {
  const page = await browser.newPage({
    viewport: { width: 900, height: 900 },
    deviceScaleFactor: 1,
  });
  await page.goto(
    `http://127.0.0.1:${PORT}/docs/mockups/retired-return-dec-2026/source/strip-proof.html`,
  );
  await page.waitForFunction(() => window.__ready, null, { timeout: 30000 });
  const results = await page.evaluate(() => window.__results);
  const box = await page.evaluate(() => {
    const r = document.getElementById("sheet").getBoundingClientRect();
    return { x: 0, y: 0, width: Math.ceil(r.width), height: Math.ceil(r.height) };
  });
  await page.screenshot({ path: path.resolve(HERE, "../reveal-strip-proof.png"), clip: box });
  const fails = results.filter(
    (r) =>
      r.gap < 4 ||
      r.bdFont !== "15px" ||
      r.bdPad !== "12px" ||
      r.bdH < 44 ||
      !r.insideStrip ||
      r.wordPx < 17,
  );
  ok = fails.length === 0;
  for (const r of results) console.log(JSON.stringify(r));
  console.log(
    `${ok ? "PASS" : "FAIL"} tier-word-fits-beside-full-breakdown${ok ? "" : " " + JSON.stringify(fails)}`,
  );
  fs.writeFileSync(
    path.resolve(HERE, "../reveal-strip-proof.json"),
    JSON.stringify({ ok, results }, null, 1) + "\n",
  );
} finally {
  await browser.close();
  server.kill();
}
process.exit(ok ? 0 : 1);
