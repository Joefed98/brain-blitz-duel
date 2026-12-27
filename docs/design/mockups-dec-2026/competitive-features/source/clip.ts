/** Makes the clip: bun clip.ts <origin> <folder of game frames named by tick> <out dir> <part> <parts> [mount file]. Real time to the strike, slow while the ball flies, real time again, then the end card. 30 pictures a second. */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { fixThemeClock, openThemeScreen } from "../../../../../scripts/theme-screens";
import { BASES } from "./jobs";
const [origin, frames, out, part, parts, mount = "source/mount.tsx"] = process.argv.slice(2) as [string, string, string, string, string, string?];
mkdirSync(out, { recursive: true }); fixThemeClock();
const L: { t: number; cap: string; end?: number }[] = [];
for (let t = 1916; t < 1952; t += 2) L.push({ t, cap: "Nine from nine, one kick left" });
for (let t = 1952; t < 2016; t += 0.8) L.push({ t: Math.floor(t), cap: "Nine from nine, one kick left" });
for (let t = 2016; t < 2086; t += 2) L.push({ t, cap: "Last kick, top corner" });
for (let i = 0; i < 48; i++) L.push({ t: 2086, cap: "", end: Math.min(1, (i + 1) / 8) });
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const { page } = await openThemeScreen(b, origin, BASES.bare!(), { name: "390x844", w: 390, h: 844, scale: 2, reducedMotion: true } as never);
await page.route("**/__frame/*", async (r) => r.fulfill({ body: Buffer.from(await Bun.file(`${frames}/${r.request().url().split("/").pop()}`).arrayBuffer()), contentType: "image/jpeg" }));
await page.evaluate(async (m) => { await import(/* @vite-ignore */ m as string); }, `/docs/design/mockups-dec-2026/competitive-features/${mount}`);
for (const [i, f] of L.entries()) { if (i % Number(parts) !== Number(part)) continue;
  for (let k = i < Number(parts) ? 0 : 1; k < 2; k++) { await page.evaluate(async (o) => { (window as never as { mock: (a: string, b: unknown) => void }).mock("film", o); const im = document.querySelector<HTMLImageElement>(".cf-film > img")!; await im.decode(); await document.fonts.ready; }, { src: `/__frame/${f.t}.jpg`, cap: f.cap, ...(f.end ? { end: f.end } : {}) }); if (i < Number(parts)) await page.waitForTimeout(500); }
  await page.screenshot({ path: `${out}/${String(i).padStart(4, "0")}.jpg`, type: "jpeg", quality: 94, clip: { x: 0, y: 0, width: 360, height: 640 } }); }
console.log(part, L.length); await b.close(); process.exit(0);
