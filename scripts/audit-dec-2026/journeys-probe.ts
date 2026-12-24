/** Journeys audit (Dec 2026), report only: open one path as a fresh visitor and print what shows. Not a check.
 *   bun scripts/audit-dec-2026/journeys-probe.ts <path> [shotName] [desktop|small] */
import { open, closeBrowser, PHONE, DESKTOP, SMALL } from "./journeys-lib";
const [path = "/", name, size] = process.argv.slice(2);
const j = await open(size === "desktop" ? DESKTOP : size === "small" ? SMALL : PHONE);
await j.go(path);
await j.wait(1500);
if (name) console.log("shot", await j.shot(name));
console.log(JSON.stringify(await j.audit(path), null, 1));
console.log("---TEXT---\n" + (await j.visible()));
await closeBrowser();
