import { existsSync } from "node:fs";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, room, type ThemeScreen } from "../theme-screens";
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)))!;
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-board-size", buildId: "fixes-look-m17" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  for (const reduced of [false, true]) {
    const screen: ThemeScreen = { name: "reveal", mode: "room", room: room("in_progress", "reveal", { puzzleType: process.argv[2] ?? "pipes", answer: "", scores: (s: number) => (s === 1 ? 200 : 119) }), waitMs: 0, plain: true };
    const { context, page } = await openThemeScreen(browser, server.origin, screen, { name: process.argv[3] ?? "390x844", w: Number(process.argv[4] ?? 390), h: Number(process.argv[5] ?? 844), reducedMotion: reduced }, async (ctx) => { ctx.on("console", (m) => { if (m.text().startsWith("FITDBG")) console.log(reduced ? "R" : "F", m.text()); }); });
        await page.waitForTimeout(2500);
    const info = await page.evaluate(() => {
      const root = document.querySelector<HTMLElement>("[data-answer-reveal]")!;
      const card = root.querySelector<HTMLElement>(".answer-reveal-content")!;
      const out: string[] = [];
      const rr = root.getBoundingClientRect();
      out.push(`root ${Math.round(rr.top)}-${Math.round(rr.bottom)} client ${root.clientHeight} scroll ${root.scrollHeight} overflowY=${getComputedStyle(root).overflowY}`);
      out.push(`card ${Math.round(card.getBoundingClientRect().top)}-${Math.round(card.getBoundingClientRect().bottom)} scrollH ${card.scrollHeight}`);
      const walk = (el: Element, d: number) => {
        for (const c of Array.from(el.children)) {
          const r = c.getBoundingClientRect();
          const cs = getComputedStyle(c);
          if (r.width < 1 || r.height < 1 || cs.display === "none") continue;
          out.push(`${"  ".repeat(d)}${c.tagName}.${String((c as HTMLElement).className).slice(0, 36)} ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)} tf=${(c as HTMLElement).style?.transform ?? ""} ov=${cs.overflowY}`);
          if (d < 6 && c.tagName !== "svg") walk(c, d + 1);
        }
      };
      walk(card, 1);
      return out.join("\n");
    });
    console.log(`==== ${reduced ? "REDUCED" : "FULL"}\n${info}`);
    await context.close();
  }
} finally { await browser.close(); await server.close(); }
