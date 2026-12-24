/** Journeys audit (Dec 2026), report only (section 10): pages an account reaches that point at switched-off features
 *  (rated play, tournaments, the pass, Plus, the shop). LOCAL harness. Not a check.
 *   J_A=<storageState> bun scripts/audit-dec-2026/journeys-switched-off.ts */
import { open, closeBrowser, PHONE, DESKTOP, ORIGIN } from "./journeys-lib";
const TERMS = "localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: new Date().toISOString(), version: 1}));";
for (const dev of [PHONE, DESKTOP]) {
  const j = await open(dev, { storageState: process.env.J_A, init: TERMS });
  for (const p of ["/profile", "/badges", "/leaderboards", "/tournaments", "/daily-archive", "/customise", "/card", "/challenges"]) {
    await j.go(p);
    await j.wait(2000);
    const a = await j.audit(p);
    console.log(`[${dev.name} ${p}] → ${a.url}\n    ${(await j.visible()).replace(/\n/g, " / ").slice(0, 900)}\n    buttons: ${a.buttons.slice(0, 30).join(" | ")}`);
    await j.shot(`s10-${dev.name}${p.replace(/\//g, "-")}`, { full: dev.name === "390" && p === "/badges" });
  }
  await j.ctx.close();
}
await closeBrowser();
