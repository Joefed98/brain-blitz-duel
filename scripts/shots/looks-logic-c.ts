/**
 * Review pictures for the December 2026 looks build, Logic part C (a tool, not a check): each game's real Stage in the
 * real play shell at 375×667 and 390×844, at every level mid-play, through its finish and with its performance box.
 *
 *   bun scripts/shots/looks-logic-c.ts serve                       keeps the page server up (its address in .shots/looks-c/origin)
 *   bun scripts/shots/looks-logic-c.ts <game> [scene…] [--dpr=1] [--out=.shots/looks-c] [--sizes=375x667,390x844]
 *
 * Scenes: scripts/shots/looks-logic-c-scenes.ts. Without a server up it starts its own.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { Page } from "playwright";

import { newGamesPage } from "./new-games-page";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const named = args.filter((a) => !a.startsWith("--"));
const OUT = opt("out") ?? ".shots/looks-c";
const ORIGIN_FILE = ".shots/looks-c/origin";
const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
mkdirSync(OUT, { recursive: true });
mkdirSync(".shots/looks-c", { recursive: true });

const start = () => newGamesPage("/looks-c.html", "scripts/shots/looks-logic-c-page.tsx");

if (named[0] === "serve") {
  const { origin } = await start();
  writeFileSync(ORIGIN_FILE, origin);
  console.log(origin);
  await new Promise(() => undefined);
}

let origin = existsSync(ORIGIN_FILE) ? readFileSync(ORIGIN_FILE, "utf8") : "";
let close: (() => Promise<void>) | null = null;
if (!origin || !(await fetch(`${origin}/looks-c.html`).then((r) => r.ok, () => false))) ({ origin, close } = await start());

const { SCENES } = await import("./looks-logic-c-scenes");
const [game, ...only] = named;
const scenes = SCENES[game!];
if (!scenes) throw new Error(`no scenes for ${game}; known: ${Object.keys(SCENES).join(", ")}`);
const sizes = (opt("sizes") ?? "375x667,390x844").split(",").map((s) => s.split("x").map(Number) as [number, number]);

const { chromium } = await import("playwright");
const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});
let failed = 0;
await Promise.all(
  sizes.map(async ([w, h]) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(opt("dpr") ?? 1), hasTouch: true, ...(args.includes("--reduced") ? { reducedMotion: "reduce" as const } : {}) });
    const page: Page = await ctx.newPage();
    page.on("pageerror", (e) => {
      failed++;
      console.log(`page error ${w}x${h}: ${String(e).split("\n")[0]}`);
    });
    // --bar: with a 47 px notch and a 34 px home bar, as bottom-clearance-check draws them.
    if (args.includes("--bar")) await (await ctx.newCDPSession(page)).send("Emulation.setSafeAreaInsetsOverride" as never, { insets: { top: 47, bottom: 34, left: 0, right: 0 } } as never);
    await page.goto(`${origin}/looks-c.html`, { waitUntil: "load", timeout: 120_000 });
    await page.waitForSelector("body[data-ready]", { timeout: 120_000 });
    for (const scene of scenes.filter((s) => !only.length || only.some((o) => s.name.startsWith(o)))) {
      await page.evaluate((m) => (window as never as { __looks: { mount: (o: unknown) => Promise<void> } }).__looks.mount(m), scene.mount as never);
      // The first draw settles (fonts, the board's fit), its entrance animations at their ends.
      await page.waitForTimeout(scene.wait ?? 420);
      if (scene.act) await scene.act(page);
      if (scene.end) {
        await page.evaluate(([end, at]) => {
          const looks = (window as never as { __looks: { end: (m: unknown) => void; freeze: (ms: number, within?: string) => void } }).__looks;
          looks.end(end);
          return new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => { looks.freeze(at as number, "[data-game-region], .screen-background"); done(); })));
        }, [scene.end, scene.at ?? 3600] as const);
      }
      if (scene.box) {
        await page.evaluate(([box, at]) => {
          const looks = (window as never as { __looks: { box: (b: unknown) => void; freeze: (ms: number, within?: string) => void } }).__looks;
          looks.box(box);
          return new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => { looks.freeze(99999, "[data-game-region], .screen-background"); looks.freeze(at as number, "[data-looks-box]"); done(); })));
        }, [scene.box, scene.boxAt ?? 3000] as const);
      }
      await page.waitForTimeout(60);
      await page.screenshot({ path: `${OUT}/${game}-${scene.name}-${w}x${h}.png` });
    }
    await ctx.close();
  }),
);
await browser.close();
await close?.();
process.exit(failed ? 1 : 0);
