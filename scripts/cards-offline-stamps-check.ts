/** bun scripts/cards-offline-stamps-check.ts
 * Isolated Chromium origin, real IndexedDB and localStorage, no requests to the app or a user's account.
 */
import { chromium } from "playwright";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { setDealPin } from "../src/lib/duel/dealEra";
import { withSeededRandom } from "../src/lib/duel/random";
import assert from "node:assert/strict";

const cases = [
  ["freecell", "freecellPreTable", "freecellRev", 7],
  ["tripeaks", "tripeaksPreTable", "tripeaksRev", 7],
  ["tripeaks", "tripeaksPreStock", "tripeaksRev", 7],
  ["mahjong", "mahjongPreTurtle", "mahjongRev", 5],
] as const;
const build = await Bun.build({
  entrypoints: ["scripts/cards/offlineStampProbe.ts"],
  target: "browser",
  external: ["*.functions", "@/lib/duel/session"],
  define: { "import.meta.env.DEV": "false", "import.meta.env.PROD": "false" },
});
assert(build.success, String(build.logs));
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM, args: ["--no-sandbox"] });
try {
  for (const [type, pin, field, revision] of cases) {
    const page = await browser.newPage();
    await page.route("**/*", (route) => route.fulfill({ contentType: "text/html", body: "<!doctype html>" }));
    await page.goto("https://practice.invalid/");
    const script = await build.outputs[0]!.text();
    const deal = () => withSeededRandom(157, () => generatePuzzle(type, { bankSeed: 3 }));
    const current = deal();
    const before = setDealPin(pin, true);
    let old;
    try {
      old = deal();
    } finally {
      setDealPin(pin, before);
    }
    assert.equal(Reflect.get(current, field), revision);
    assert.equal(Reflect.get(old, field), pin === "tripeaksPreTable" ? 5 : revision - 1);
    for (const reload of [false, true]) {
      if (reload) await page.reload();
      await page.addScriptTag({ type: "module", content: script });
      const ok = await page.evaluate(async (args) => window.cardPackProbe(args), { type, old, current, reload });
      assert(ok);
    }
    console.log(type, revision, "pack replaced, queued old deal preserved and bests separate across reload");
  }
} finally {
  await browser.close();
}
