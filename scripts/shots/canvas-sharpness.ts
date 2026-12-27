/**
 * How sharp every canvas is on a computer's live round (27 Dec 2026, desktop fixes): each canvas's own pixels against the
 * pixels it covers on screen (its real box, through any CSS scale or turn), with the shot beside the reading. The 3D views
 * draw their full tier, as with a graphics card (`--software` leaves them on the 0.7 tier this container falls to).
 *   bun scripts/shots/canvas-sharpness.ts --out=<dir> [--sizes=1280x800,1920x1080] [--dpr=1] [--part=k/n] [--all] [ids…]
 */
import { appendFileSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";

import { ACTIVE_PUZZLE_TYPES } from "../../src/lib/duel/catalogue";
import { DESKTOP_MODES } from "../../src/lib/duel/desktopModes";
import { gameDisplayName } from "../../src/lib/duel/gameNames";
import type { PuzzleType } from "../../src/lib/duel/types";
import { chromiumPath } from "../arcade-viewport-lib";
import { startSafeAreaServer } from "../safe-area-server";
import { fixThemeClock, openThemeScreen } from "../theme-screens";
import { roomRound } from "../desktop-layout-screens";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const out = opt("out", "screenshots/canvas-sharpness");
const [partK, partN] = opt("part", "1/1").split("/").map(Number) as [number, number];
const sizes = opt("sizes", "1280x800,1920x1080").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const dpr = Number(opt("dpr", "1"));
const wait = Number(opt("wait", "3500"));
const full = !args.includes("--software");
const flat = args.includes("--flat");
const ids = args.filter((a) => !a.startsWith("--"));
const types = (ids.length ? (ids as PuzzleType[]) : (ACTIVE_PUZZLE_TYPES as PuzzleType[]).filter((t) => args.includes("--all") || DESKTOP_MODES[t].why.includes("puzzle board") === false)).filter((_, i) => i % partN === partK - 1);
mkdirSync(out, { recursive: true });

const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-sharp-${partK}`, buildId: "canvas-sharpness" });
fixThemeClock();
const browser = await chromium.launch({ executablePath: chromiumPath() });
for (const type of types)
  for (const [w, h] of sizes) {
    const file = `${type}-${w}x${h}${dpr === 1 ? "" : `@${dpr}`}${flat ? "-flat" : ""}`;
    const errors: string[] = [];
    let context;
    try {
      const opened = await openThemeScreen(browser, server.origin, { ...roomRound(type, true), waitMs: 1000 }, { name: file, w, h, desktop: true, scale: dpr }, async (c) => {
        await c.addInitScript(({ full, flat }) => {
          const g = window as unknown as Record<string, unknown>;
          g["__duelzEffects"] = "full"; // The step-down for slow frames off: this container is slow, a computer is not.
          if (full) g["__DUELZ_3D_FULL__"] = true;
          if (flat) g["__DUELZ_3D__"] = [];
        }, { full, flat });
      });
      context = opened.context;
      const page = opened.page;
      page.on("pageerror", (e) => errors.push(String(e.message ?? e).slice(0, 160)));
      await page.locator("[data-game-stage]").first().waitFor({ timeout: 40_000 });
      await page.waitForTimeout(wait);
      const read = await page.evaluate(() => {
        const mode = document.querySelector("[data-desktop-mode]")?.getAttribute("data-desktop-mode") ?? null;
        const canvases = [...document.querySelectorAll("canvas")].flatMap((c) => {
          const b = c.getBoundingClientRect();
          if (b.width < 2 || b.height < 2 || !c.width || !c.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return [];
          const turned = Boolean(c.closest("[data-arena-rotor]"));
          const [bw, bh] = turned ? [b.height, b.width] : [b.width, b.height];
          const d = window.devicePixelRatio;
          return [{ of: `${c.getAttribute("aria-label") ?? ""}|${c.className}|${[...c.attributes].map((a) => a.name).filter((n) => n.startsWith("data-")).join(",")}`.slice(0, 90), px: [c.width, c.height], css: [c.offsetWidth, c.offsetHeight], box: [Math.round(bw), Math.round(bh)], sharp: [+(c.width / (bw * d)).toFixed(3), +(c.height / (bh * d)).toFixed(3)], turned }];
        });
        return { mode, framed: document.querySelector("[data-desk-frame]") !== null, canvases };
      });
      await page.screenshot({ path: `${out}/${file}.png` });
      const low = read.canvases.filter((c) => Math.min(...c.sharp) < 0.97);
      appendFileSync(`${out}/sharp-${partK}.jsonl`, `${JSON.stringify({ type, name: gameDisplayName(type), size: `${w}x${h}`, dpr, ...read, errors })}\n`);
      console.log(`${low.length ? "LOW " : "ok  "} ${gameDisplayName(type)} (${type}, ${read.mode}) ${w}x${h}: ${low.map((c) => `${c.of} ${c.px.join("x")} shown ${c.box.join("x")} = ${c.sharp.join("/")}`).join("; ") || `${read.canvases.length} canvas(es)`}${errors.length ? ` ERRORS ${errors[0]}` : ""}`);
    } catch (e) {
      console.log(`FAIL ${type} ${w}x${h}: ${String((e as Error).message ?? e).split("\n")[0]}`);
    }
    await context?.close();
  }
await browser.close();
await server.close();
process.exit(0);
