/** Journeys audit (Dec 2026), report only: open a path as a fresh visitor, then tap through the named buttons,
 *  printing each screen. Not a check.
 *   bun scripts/audit-dec-2026/journeys-steps.ts <path> <prefix|-> [tap text | @wait:ms | @shot] ... */
import { open, closeBrowser, PHONE, DESKTOP, SMALL } from "./journeys-lib";
const [path = "/", prefix = "-", ...steps] = process.argv.slice(2);
const dev = process.env.J_SIZE === "desktop" ? DESKTOP : process.env.J_SIZE === "small" ? SMALL : PHONE;
const j = await open(dev);
await j.go(path);
let i = 0;
const dump = async (label: string) => {
  const a = await j.audit(label);
  console.log(`\n### ${i} ${label} → ${a.url}\nheadings: ${a.headings.join(" | ")}\nbuttons: ${a.buttons.join(" | ")}`);
  if (a.ellipsis.length || a.clipped.length) console.log("CUT:", a.ellipsis, a.clipped);
  for (const n of a.notes) console.log("NOTE", n.kind, n.text);
  console.log("text:", (await j.visible()).replace(/\n/g, " / ").slice(0, 600));
  if (prefix !== "-") await j.shot(`${prefix}-${String(i).padStart(2, "0")}`);
  i++;
};
await dump("start");
for (const s of steps) {
  if (s.startsWith("@wait:")) { await j.wait(Number(s.slice(6))); await dump(s); continue; }
  if (s.startsWith("@fill:")) { const [sel, val] = s.slice(6).split("="); await j.page.locator(sel).first().fill(val); continue; }
  if (s.startsWith("@key:")) { await j.page.keyboard.press(s.slice(5)); await j.wait(800); await dump(s); continue; }
  if (s.startsWith("@nth:")) { const [, name, n] = s.split(":"); await j.page.getByRole("button", { name, exact: true }).nth(Number(n)).click({ timeout: 5000 }).catch(() => console.log("nth not found")); await j.wait(1500); await dump(s); continue; }
  if (s.startsWith("@sel:")) { await j.page.locator(s.slice(5)).first().click({ timeout: 5000 }).catch(() => console.log("sel not found")); await j.wait(1500); await dump(s); continue; }
  if (s === "@back") { await j.page.goBack().catch(() => {}); await j.wait(1500); await dump("browser back"); continue; }
  if (s === "@reload") { await j.page.reload().catch(() => {}); await j.wait(2500); await dump("reload"); continue; }
  const ok = await j.tap(s.startsWith("/") ? new RegExp(s.slice(1, -1), "i") : s);
  await j.wait(1200);
  await dump(`tap "${s}"${ok ? "" : " (NOT FOUND)"}`);
}
await closeBrowser();
