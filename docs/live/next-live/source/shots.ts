/** Draws the pictures: bun shots.ts <origin> <out dir> [--part=1/4] [id prefix…]. Phones at 390 by 844 (twice the pixels), the TV at 1920 by 1080. Reports small, cut, off-screen text and "…". */
import { mkdirSync } from "node:fs"; import { chromium } from "playwright";
import { fixThemeClock, openThemeScreen } from "../../../../../scripts/theme-screens";
const args = process.argv.slice(2), part = args.find((a) => a.startsWith("--part="))?.slice(7).split("/").map(Number), size = (args.find((a) => a.startsWith("--size="))?.slice(7) ?? "390x844").split("x").map(Number) as [number, number], [origin, out, ...pre] = args.filter((a) => !a.startsWith("--")) as [string, string, ...string[]];
mkdirSync(out, { recursive: true }); fixThemeClock();
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"] });
const open = async (w: number, h: number, scale: number) => { const { page } = await openThemeScreen(b, origin, { name: "bare", mode: "rated", globals: { __harnessRated: { screen: "vs-art" } }, waitMs: 200 } as never, { name: "x", w, h, scale, reducedMotion: true } as never); page.on("pageerror", (e) => console.log("ERR", e.message)); await page.evaluate(async () => { await import("/docs/design/mockups-dec-2026/live-match/source/mount.tsx" as string); }); return page; };
const phone = await open(size[0], size[1], 2), ids = ((await phone.evaluate(() => (window as any).mockIds)) as string[]).filter((i) => !pre.length || pre.some((p) => i.startsWith(p) || pre.includes(i))).filter((_, i) => !part || i % part[1]! === part[0]! - 1);
await Bun.write(`${out}/labels.json`, JSON.stringify(await phone.evaluate(() => (window as any).mockLabels)));
phone.on("console", (m) => { if (m.type() === "error") console.log("console", m.text().slice(0, 300)); });
let tv: typeof phone | null = null;
for (const id of ids) {
  const big = id.includes("-tv-"), page = big ? (tv ??= await open(1920, 1080, 1)) : phone;
  try {
    for (let k = 0; k < 2; k++) { await page.evaluate((p) => (window as any).mock(p, {}), id); await page.evaluate(() => document.fonts.ready); }
    await page.waitForTimeout(450); await page.waitForFunction(() => !document.querySelector("[data-wait]") && [...document.images].every((i) => i.complete), null, { timeout: 40000 }).catch(() => console.log("slow", id));
    const bad = await page.evaluate((min) => { const L: string[] = []; for (const e of document.querySelectorAll<HTMLElement>(".mk *")) { if (![...e.childNodes].some((c) => c.nodeType === 3 && c.textContent!.trim()) || e.closest(".sr-only,[aria-hidden=true],.jzcard,.pcard,svg")) continue; const r = e.getBoundingClientRect(), c = getComputedStyle(e), t = e.textContent!.trim().slice(0, 40); if (!r.width) continue; if (parseFloat(c.fontSize) < min) L.push(`small ${c.fontSize} "${t}"`); if (/…/.test(t)) L.push(`dots "${t}"`); if (c.display !== "inline" && c.overflowX !== "visible" && e.scrollWidth > e.clientWidth + 1) L.push(`cut "${t}"`); if (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1) L.push(`off "${t}" ${r.left | 0}-${r.right | 0} ${r.bottom | 0}`); const p = e.parentElement!.getBoundingClientRect(); if (e.closest(".bug-s") && (r.right > p.right + 1.5 || r.left < p.left - 1.5)) L.push(`spills "${t}"`); } for (const e of document.querySelectorAll<HTMLElement>("[data-fit-name]")) { const t = e.querySelector<HTMLElement>("[data-fit-text]"); if (t && e.clientWidth && t.getBoundingClientRect().width > e.getBoundingClientRect().width + 1.5) L.push(`name cut "${t.textContent}" ${e.clientWidth}`); if (t && t.getBoundingClientRect().height > parseFloat(getComputedStyle(t).fontSize) * 1.9) L.push(`name in two "${t.textContent}"`); } return [...new Set(L)]; }, big ? 27.9 : 9.95);
    if (bad.length) console.log(id, bad.join(" | "));
    await page.screenshot({ path: `${out}/${id}.png` });
  } catch (e) { console.log("FAIL", id, String((e as Error).message).slice(0, 300)); }
}
await b.close(); process.exit(0);
