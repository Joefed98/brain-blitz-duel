/**
 * Photographs the app's real game header (never redrawn) for each frame: the running game's own header, with the
 * frame's score and time set in it. bun header.ts <origin of a vite dev server> <out dir> [game…]
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { practiceGameUrl } from "../../../../../../scripts/practice-side-lib";
const [origin, out, ...only] = process.argv.slice(2) as [string, string, ...string[]];
const F = (await Bun.file(`${import.meta.dir}/frames.json`).json()) as Record<
  string,
  { secs: number; shots: Record<string, [number, number]> }
>;
mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium",
});
const jobs = Object.keys(F)
  .filter((g) => !only.length || only.includes(g))
  .flatMap(
    (g) =>
      [
        [g, 390, 844],
        [g, 375, 667],
      ] as [string, number, number][],
  );
const one = async ([g, w, h]: [string, number, number]) => {
  const p = await (
    await b.newContext({
      viewport: { width: w, height: h },
      deviceScaleFactor: 2,
      reducedMotion: "reduce",
    })
  ).newPage();
  await p.goto(practiceGameUrl(origin, g as never), {
    waitUntil: "domcontentloaded",
    timeout: 170000,
  });
  await p
    .getByRole("button", { name: /^Ready/ })
    .first()
    .click({ timeout: 170000 });
  await p.locator("[data-game-stage]").first().waitFor({ timeout: 60000 });
  await p.waitForTimeout(1500);
  for (const [s, [score, left]] of Object.entries(F[g]!.shots)) {
    await p.evaluate(
      ({ score, left, secs }) => {
        const hd = document.querySelector("[data-round-heading]")!.cloneNode(true) as HTMLElement;
        const box = document.querySelector("[data-round-heading]")!.getBoundingClientRect();
        document.querySelectorAll("[data-copy]").forEach((x) => x.remove());
        hd.setAttribute("data-copy", "");
        hd.style.cssText += `;position:fixed;left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;z-index:99999;margin:0`;
        const c = hd.querySelector(".timer-ring-fill")!;
        c.classList.remove("is-smooth");
        c.setAttribute("stroke-dashoffset", String(100 - (100 * left) / secs));
        const q = (secs - 10) / 4;
        hd.querySelector(".game-timer")!.setAttribute(
          "data-timer-step",
          String(left <= 10 ? 5 : Math.min(4, 1 + Math.floor((secs - left) / q))),
        );
        const t = document.createTreeWalker(
          hd.querySelector("[data-frame-score]")!,
          NodeFilter.SHOW_TEXT,
        );
        while (t.nextNode())
          if (/^\d+$/.test(t.currentNode.nodeValue!.trim()))
            t.currentNode.nodeValue = String(score);
        document.querySelector("[data-round-heading]")!.parentElement!.append(hd);
      },
      { score, left, secs: F[g]!.secs },
    );
    await p.waitForTimeout(250);
    await p.screenshot({
      path: `${out}/${g}-${s}-${w}.png`,
      clip: { x: 0, y: 0, width: w, height: 52 },
    });
  }
  await p.context().close();
  console.log(g, w, "ok");
};
await Promise.all(
  [0, 1].map(async () => {
    while (jobs.length) {
      const j = jobs.shift()!;
      await one(j).catch((e) => console.log(j.join(" "), String(e).split("\n")[0]));
    }
  }),
);
await b.close();
process.exit(0);
