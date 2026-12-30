/** Mockup tool only: opens a game's real screen on its deal, on Playwright's own clock, with the recorded run playing. */
import { readFileSync } from "node:fs";
import { chromium, type Browser, type Page } from "playwright";
export const ORIGIN = `http://127.0.0.1:${process.env.MECH_PORT ?? 6420}`;
export const DEALS = process.env.MECH_DEALS!;
export const launch = () => chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const RANDOM = `(() => { let s = 20261230 >>> 0; Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();`;
const HOOK = `(() => {
  window.__mechTick = 0;
  window.__mechDraw = (draw, ctx, state, size) => {
    window.__mechTick = state.tick ?? state.t ?? window.__mechTick;
    window.__live = state;
    const s = window.__scene, i = window.__idea;
    if (!s || !i) return draw(state);
    window.__runScene(draw, ctx, state, size);
  };
})();`;
export interface Opened { page: Page; errors: string[]; run: (ms: number) => Promise<void>; close: () => Promise<void> }
export async function open(browser: Browser, id: string, o: { scene?: string; dpr?: number; audit?: boolean; msLeft?: number; threeD?: boolean; reduced?: boolean } = {}): Promise<Opened> {
  const deal = JSON.parse(readFileSync(`${DEALS}/${id}.json`, "utf8"));
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: o.dpr ?? 1, reducedMotion: "no-preference", hasTouch: true });
  await context.addInitScript(RANDOM);
  await context.addInitScript(HOOK);
  if (o.threeD) await context.addInitScript(`window.__DUELZ_3D__ = ${JSON.stringify([id])}; window.__DUELZ_3D_FULL__ = true; window.__duelzEffects = "full";`);
  await context.addInitScript(`window.__mech = ${JSON.stringify({ puzzle: deal.puzzle, scene: o.scene, msLeft: o.msLeft })};`);
  if (o.audit !== false && deal.audit) await context.addInitScript(`window.__DUELZ_AUDIT_INPUT__ = ${JSON.stringify(deal.audit)};`);
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e.message ?? e).split("\n")[0]!));
  page.on("console", (m) => { if (m.type() === "error" || m.text().startsWith("[mech]")) errors.push(m.text().slice(0, 300)); });
  await page.clock.install({ time: new Date("2026-12-30T12:00:00Z") });
  await page.goto(`${ORIGIN}/mech.html`, { waitUntil: "load" });
  await page.locator("[data-game-stage] canvas, [data-game-stage] svg").first().waitFor({ timeout: 120_000 });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.waitForLoadState("networkidle").catch(() => {});
  return { page, errors, run: async (ms) => { await page.clock.runFor(ms); }, close: () => context.close() };
}
