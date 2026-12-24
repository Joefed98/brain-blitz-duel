/** Is every line on the mix's side boards at least as large as the same line in direction A?  bun text-check.ts <A's frames> <the mix's frames> */
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { CHROMIUM_PATHS } from "../../../../../../scripts/theme-screens";
const [a, m] = process.argv.slice(2).map((p) => resolve(p)) as [string, string];
const browser = await chromium.launch({
  executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p))!,
});
let bad = 0,
  n = 0;
for (const [W, H] of [
  [1920, 1080],
  [1440, 900],
] as const) {
  const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
  const read = async (file: string, box: string) => {
    await page.goto(`file://${file}`, { waitUntil: "load" });
    return page.evaluate((sel) => {
      const o: Record<string, number> = {};
      for (const e of document.querySelectorAll(sel)) {
        const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
        while (w.nextNode()) {
          const t = w.currentNode.textContent!.trim();
          if (t)
            o[`${e.className.split(" ").pop()}:${t}`.replace(/^[^:]+:/, "")] = parseFloat(
              getComputedStyle(w.currentNode.parentElement!).fontSize,
            );
        }
      }
      return o;
    }, box);
  };
  for (const t of ["wordsmith", "tubes", "snake", "ricochet", "minigolf", "pool"]) {
    const [A, M] = [
      await read(`${a}/A-${t}-${W}x${H}.html`, ".L,.R"),
      await read(`${m}/M-${t}-${W}x${H}.html`, ".pq"),
    ];
    for (const [k, v] of Object.entries(A)) {
      n++;
      if (M[k] !== undefined && M[k]! >= v - 0.01) continue;
      bad++;
      console.log(
        `${t} ${W}: “${k}” ${M[k] === undefined ? "is not on the mix" : `${M[k]} < ${v}`}`,
      );
    }
  }
}
await browser.close();
console.log(bad ? `FAIL ${bad} of ${n}` : `PASS ${n} lines, none smaller than in A`);
process.exit(bad ? 1 : 0);
