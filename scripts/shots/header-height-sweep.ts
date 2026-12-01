/**
 * How short can the version-B header go (stage 2a, 30 Nov 2026; a design tool)? Draws the busiest header (Overcharge, the final round,
 * a strip) at each candidate height and reports what overlaps: the score block (with its sub-line) and the strip row against the charge
 * bar, the label against the strip, the menu button (36×44) inside the header. The smallest height with no problem at both sizes wins.
 *   bun scripts/shots/header-height-sweep.ts --url=<origin>
 */
import { chromium } from "playwright";

import { applyMock, openGame } from "./header-mock-lib";

const origin = (process.argv.find((a) => a.startsWith("--url="))?.split("=")[1] ?? "").replace(/\/$/, "");
const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
for (const [w, h] of [[375, 667], [390, 844]] as const) {
  for (const H of [46, 48, 50, 52]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await ctx.addInitScript(() => { try { localStorage.setItem("duelz-terms:v1", "{}"); } catch { /* none */ } });
    const page = await ctx.newPage();
    await openGame(page, origin, "racing");
    const m = await applyMock(page, { game: "racing", kind: "room-arcade", layout: "B", height: H, players: 6, me: 2, overcharge: true, final: true, theme: "dark" });
    const problems = ["stripHitsScore", "labelHitsScore", "labelHitsStrip", "scoreHitsBar", "stripHitsBar", "scoreAboveTop"].filter((k) => (m as Record<string, unknown>)[k]);
    if (!m.menuInHeader) problems.push("menuOutside");
    if (m.cut.length) problems.push("cut");
    console.log(`${w} H=${H}`, problems.length ? problems.join(",") : "clean", "label", JSON.stringify(m.label), "row", JSON.stringify(m.stripRow), "score", JSON.stringify(m.score), "bar", JSON.stringify(m.bar), "menu", JSON.stringify(m.menu));
    await ctx.close();
  }
}
await browser.close();
