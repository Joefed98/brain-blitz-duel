/**
 * Draws the pictures: bun shots.ts <origin> <out dir> [filter…] [--at=390x844,375x667] [--scale=2]
 * Each job opens the app's own page (Home, Compete or You from the tabs build, or a bare one), then mounts a mockup page.
 * Reports text under 10 px, cut text, "…" and anything wider than the screen.
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { fixThemeClock, openThemeScreen, type ThemeScreen } from "../../../../../scripts/theme-screens";
import { BASES, JOBS } from "./jobs";
const args = process.argv.slice(2), opt = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const [origin, out, ...filters] = args.filter((a) => !a.startsWith("--")) as [string, string, ...string[]];
const sizes = (opt("at") ?? "390x844,375x667").split(","), scale = Number(opt("scale") ?? 2);
mkdirSync(out, { recursive: true }); fixThemeClock();
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const jobs = sizes.flatMap((s) => JOBS.filter((j) => !filters.length || filters.some((f) => j.id.startsWith(f))).map((j) => ({ ...j, s })));
let bad = 0;
/** One open page for each base and size: a job only remounts the mockup on it. */
const groups = [...Map.groupBy(jobs, (j) => `${j.base ?? "bare"}@${j.s}`).values()].flatMap((g) => { const k = Math.ceil(g.length / 14), n = Math.ceil(g.length / k); return Array.from({ length: k }, (_, i) => g.slice(i * n, (i + 1) * n)); }).sort((x, y) => y.length - x.length);
const run = async () => { for (let g = groups.shift(); g; g = groups.shift()) {
  const [w, h] = g[0]!.s.split("x").map(Number) as [number, number];
  const { context, page } = await openThemeScreen(b, origin, BASES[g[0]!.base ?? "bare"]!() as ThemeScreen, { name: g[0]!.s, w, h, scale, reducedMotion: true } as never);
  page.on("pageerror", (e) => { bad++; console.log("ERR", g![0]!.id, e.message); });
  await page.evaluate(async () => { await import(/* @vite-ignore */ "/docs/design/mockups-dec-2026/competitive/source/mount.tsx" as string); });
  for (const j of g) try {
    await page.evaluate(([p, o]) => (window as never as { mock: (a: unknown, b: unknown) => void }).mock(p, o), [j.page, j.o ?? {}] as const);
    await page.evaluate(() => document.fonts.ready); // names fit to the loaded font: mount again once it is in
    await page.evaluate(([p, o]) => (window as never as { mock: (a: unknown, b: unknown) => void }).mock(p, { ...o, again: 1 }), [j.page, j.o ?? {}] as const);
    await page.waitForTimeout(450); // names and cards fit themselves
    await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 4000); }))); });
    if (j.scroll) { await page.evaluate((y) => { const e = document.querySelector(".mk .pg"); if (e) e.scrollTop = y; else scrollTo(0, y); }, j.scroll); await page.waitForTimeout(150); }
    if (j.see) { await page.evaluate(() => scrollTo(0, Math.max(0, document.querySelector(".mk-in")!.getBoundingClientRect().bottom + scrollY + 76 - innerHeight))); await page.waitForTimeout(200); }
    if (j.full) { const tall = await page.evaluate(() => { const e = document.querySelector<HTMLElement>(".mk .pg"); return e ? e.scrollHeight + (innerHeight - e.clientHeight) : document.documentElement.scrollHeight; }); await page.setViewportSize({ width: w, height: Math.max(h, tall) }); await page.waitForTimeout(400); }
    const probs = await page.evaluate(() => {
      const L: string[] = [];
      for (const e of document.querySelectorAll<HTMLElement>(".mk *, .mk-in *")) {
        const own = [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent!.trim()); if (!own || e.closest(".sr-only,[aria-hidden=true],.jzcard,.pcard")) continue;
        const r = e.getBoundingClientRect(), c = getComputedStyle(e); if (!r.width || c.visibility === "hidden") continue; let o = 1; for (let q: HTMLElement | null = e; q; q = q.parentElement) o *= Number(getComputedStyle(q).opacity); if (o < 0.02) continue;
        const t = e.textContent!.trim().slice(0, 40);
        if (parseFloat(c.fontSize) < 9.95) L.push(`small ${c.fontSize} "${t}"`);
        if (/…|\.\.\./.test(t)) L.push(`dots "${t}"`);
        if (c.display !== "inline" && c.overflowX !== "visible" && e.scrollWidth > e.clientWidth + 1) L.push(`cut "${t}"`);
        if (!e.closest("[data-off]") && (r.right > innerWidth + 1 || r.left < -1)) L.push(`off screen "${t}" ${r.left | 0}-${r.right | 0}`);
      }
      for (const e of document.querySelectorAll<HTMLElement>("[data-fit-name]")) { const t = e.querySelector<HTMLElement>("[data-fit-text]"); if (e.clientWidth && t && (e.closest(".mk,.mk-in")) && t.getBoundingClientRect().width > e.getBoundingClientRect().width + 1.5) L.push(`name cut "${t.textContent}"`); }
      for (const e of document.querySelectorAll<HTMLElement>(".mk .nm [data-fit-text], .mk-in .nm [data-fit-text]")) if (e.getClientRects().length > 1 || e.getBoundingClientRect().height > parseFloat(getComputedStyle(e).fontSize) * 1.9) L.push(`name on two lines "${e.textContent}"`);
      return [...new Set(L)];
    });
    if (probs.length) { bad++; console.log(`${j.id} ${j.s}: ${probs.join(" | ")}`); }
    await page.screenshot({ path: `${out}/${j.id}-${j.s}.png`, ...(j.clip ? { clip: await page.evaluate((q) => { const r = document.querySelector(q)!.getBoundingClientRect(); return q === ".sc" ? { x: r.x, y: r.y, width: r.width, height: r.height } : { x: 0, y: r.y - 12, width: innerWidth, height: r.height + 24 }; }, j.clip) } : {}) });
    if (j.full) await page.setViewportSize({ width: w, height: h });
  } catch (e) { bad++; console.log("FAIL", j.id, j.s, String((e as Error).message).slice(0, 300)); }
  await context.close();
} };
await Promise.all([run(), run(), run()]);
await b.close(); console.log(bad ? `${bad} to look at` : "no problems"); process.exit(0);
