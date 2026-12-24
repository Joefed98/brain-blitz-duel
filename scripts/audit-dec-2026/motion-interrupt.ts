/**
 * Motion audit (Dec 2026), section 7 (interruptions), report only. Needs motion-env.ts running.
 *   bun scripts/audit-dec-2026/motion-interrupt.ts [--strips]
 */
import { animSummary, filmstrip, open, ORIGIN, pixelTimeline, Recorder, settle, writeJson, type Opened } from "./motion-lib";

const strips = process.argv.includes("--strips");
const o = await open();
for (const p of ["/", "/practice", "/tournaments", "/profile", "/practice?page=reaction"]) {
  await o.page.goto(ORIGIN + p);
  await settle(o.page, 600);
}
const out: unknown[] = [];
const state = (o: Opened) =>
  o.page.evaluate(() => ({
    url: location.pathname + location.search,
    vt: document.documentElement.getAttribute("data-vt"),
    named: Array.from(document.querySelectorAll<HTMLElement>("*")).filter((e) => e.style.viewTransitionName).length,
    pages: document.querySelectorAll("[data-shell-column=page]").length,
    opacity: Array.from(document.querySelectorAll<HTMLElement>("[data-shell-column]")).map((e) => getComputedStyle(e).opacity),
    gamePage: !!document.querySelector("[data-game-page]"),
    scrollY,
  }));

async function run(name: string, from: string, act: (o: Opened) => Promise<void>, ms = 2000) {
  try {
    await o.page.setViewportSize({ width: 390, height: 844 });
    await o.page.goto(ORIGIN + from);
    await settle(o.page, 1200);
    const rec = new Recorder(o);
    await rec.start();
    await rec.mark();
    await act(o);
    await o.page.waitForTimeout(ms);
    const cap = await rec.stop();
    const px = await pixelTimeline(cap.frames);
    const r = { name, end: await state(o), firstChange: px.firstChange, lastChange: px.lastChange, worstGap: px.worstGap, flashes: px.flashes.slice(0, 6), dips: cap.dips.slice(0, 6), jump: cap.jump, anims: animSummary(cap.anims).filter((a) => !a.includes("pc-sp") && !a.includes("skel")).slice(0, 12) };
    console.log(JSON.stringify(r).slice(0, 900));
    out.push(r);
    if (strips) await filmstrip(`.shots/motion/interrupt/${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase().slice(0, 50)}.webp`, name, cap.frames, [-30, 60, 140, 220, 320, 450, 650, 900, 1400], { width: 130 });
  } catch (e) {
    console.log(JSON.stringify({ name, error: String(e).slice(0, 200) }));
    out.push({ name, error: String(e).slice(0, 300) });
  }
}

const tab = (label: string) => o.page.locator(`nav a:has-text("${label}")`).first();
await run("tabs tapped 80 ms apart: Games, Compete, You", "/", async () => {
  await tab("Games").click();
  await o.page.waitForTimeout(80);
  await tab("Compete").click({ force: true });
  await o.page.waitForTimeout(80);
  await tab("You").click({ force: true });
}, 2500);
await run("same tab tapped twice (Compete → Compete)", "/tournaments", async () => {
  await tab("Compete").click();
});
await run("game page Back 100 ms into the tile's flight", "/practice", async () => {
  await o.page.locator('[data-practice-game="reaction"]').first().click();
  await o.page.waitForTimeout(100);
  await o.page.locator("[data-game-page-back]").first().click({ force: true, timeout: 1500 }).catch(() => o.page.goBack());
}, 2500);
await run("tile tapped, another tile 60 ms later", "/practice", async () => {
  await o.page.locator('[data-practice-game="reaction"]').first().click();
  await o.page.waitForTimeout(60);
  await o.page.locator('[data-practice-game="numhunt"]').first().click({ force: true, timeout: 1500 }).catch(() => {});
}, 2500);
await run("window turned (390×844 → 844×390) 100 ms into the flight", "/practice", async () => {
  await o.page.locator('[data-practice-game="reaction"]').first().click();
  await o.page.waitForTimeout(100);
  await o.page.setViewportSize({ width: 844, height: 390 });
}, 2000);
await run("app hidden 100 ms into the flight, shown 1 s later", "/practice", async () => {
  await o.page.locator('[data-practice-game="reaction"]').first().click();
  await o.page.waitForTimeout(100);
  await o.cdp.send("Page.setWebLifecycleState", { state: "frozen" });
  await new Promise((r) => setTimeout(r, 1000));
  await o.cdp.send("Page.setWebLifecycleState", { state: "active" });
}, 2000);
// A slow server: every server function call held 2.5 s.
await o.page.route("**/_serverFn/**", async (route) => {
  await new Promise((r) => setTimeout(r, 2500));
  await route.continue();
});
await run("slow server (2.5 s a call): tab Home → Compete", "/", async () => {
  await tab("Compete").click();
}, 4000);
await run("slow server: Play on a game page, Back after 1 s", "/practice?page=reaction", async () => {
  await o.page.locator('[data-game-page] button[data-variant="gold"]').first().click();
  await o.page.waitForTimeout(1000);
  await o.page.goBack();
}, 4000);
await o.page.unroute("**/_serverFn/**");
await run("reload 150 ms into a tab's fade", "/", async () => {
  await tab("Games").click();
  await o.page.waitForTimeout(150);
  await o.page.reload({ waitUntil: "commit" });
}, 3000);
writeJson(".shots/motion/interrupt.json", out);
await o.close();
