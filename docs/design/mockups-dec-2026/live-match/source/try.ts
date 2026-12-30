/** One look: bun try.ts <origin> <out.png> page '{json}' [page json …] */
import { chromium } from "playwright"; import { openThemeScreen, fixThemeClock } from "../../../../../scripts/theme-screens";
const [origin, out, ...rest] = process.argv.slice(2) as string[]; fixThemeClock();
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"] });
const { page } = await openThemeScreen(b, origin!, { name: "bare", mode: "rated", globals: { __harnessRated: { screen: "vs-art" } }, waitMs: 200 } as never, { name: "x", w: 390, h: 844, scale: 1, reducedMotion: true } as never);
page.on("pageerror", (e) => console.log("ERR", e.message)); page.on("console", (m) => { if (m.type() === "error") console.log("console", m.text().slice(0, 300)); });
await page.evaluate(async () => { await import("/docs/design/mockups-dec-2026/live-match/source/mount.tsx" as string); });
for (let i = 0; i < rest.length; i += 2) { await page.evaluate(([p, o]) => (window as any).mock(p, JSON.parse(o!)), [rest[i], rest[i + 1]] as const); await page.evaluate(() => document.fonts.ready); await page.evaluate(([p, o]) => (window as any).mock(p, JSON.parse(o!)), [rest[i], rest[i + 1]] as const); await page.waitForTimeout(500); await page.waitForFunction(() => !document.querySelector("[data-wait]"), null, { timeout: 40000 }).catch(() => console.log("slow", rest[i])); await page.screenshot({ path: `${out}-${i / 2}.png` }); }
await b.close();
