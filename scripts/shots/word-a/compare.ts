/**
 * Word part A's review tool (Dec 2026 looks build; Slider, Strikeout, Swapword, Interlock, Forage): the real play screen
 * on a chosen board, played with real gestures against the server's own word checks (run here, bridged into the page),
 * captured at 390×844 and 375×667 and laid beside the signed picture. A tool, not a check. It stands in until the
 * foundations' signed-compare.ts lands, and its scenes (scenes.ts) carry on as this category's deals.
 *
 *   bun scripts/shots/word-a/compare.ts --origin=<server.ts's origin> --out=<dir> [--scale=1|2] [scene names or games…]
 */
import { existsSync, mkdirSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import type { Browser, Page } from "playwright";

import { splitPuzzle } from "../../../src/lib/duel/secrets";
import { checkRoundWord } from "../../../src/lib/duel/wordCheck.server";
import { checkPuzzleMoves } from "../../../src/lib/duel/moves.server";
import type { PuzzleData } from "../../../src/lib/duel/types";
import { CHROMIUM_PATHS, openThemeScreen } from "../../theme-screens";
import { SCENES, type Scene } from "./scenes";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const origin = opt("origin");
if (!origin) throw new Error("pass --origin");
const OUT = opt("out") ?? ".shots/word-a";
const SCALE = Number(opt("scale") ?? 1);
const named = args.filter((a) => !a.startsWith("--"));
const wanted = SCENES.filter((s) => !named.length || named.some((n) => s.name === n || s.puzzle.type === n || s.name.startsWith(`${n}-`)));
const SIGNED = "docs/design/signed-dec-2026";
const SIZES: readonly (readonly [number, number])[] = opt("size") ? [opt("size")!.split("x").map(Number) as [number, number]] : [[390, 844], [375, 667]];
mkdirSync(OUT, { recursive: true });

const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});

export async function openBoard(puzzle: PuzzleData, w: number, h: number, scale: number, reduced = false): Promise<{ page: Page; close: () => Promise<void> }> {
  const { pub } = splitPuzzle(puzzle);
  const { context, page } = await openThemeScreen(
    browser,
    origin!,
    {
      name: puzzle.type,
      mode: "practice",
      search: { page: puzzle.type },
      plain: true,
      go: async (p) => {
        await p.locator("[data-game-page-play]").first().click({ timeout: 40_000 });
        await p.locator("[data-game-stage] > *").first().waitFor({ timeout: 40_000 });
      },
    },
    { name: `${w}x${h}`, w, h, scale, ...(reduced ? { reducedMotion: true } : {}) },
    async (ctx) => {
      await ctx.exposeFunction("__wordCheck", (word: string, found: string[], path: number[]) => checkRoundWord(pub, async () => puzzle as unknown as Record<string, unknown>, { word, found, path }));
      await ctx.exposeFunction("__movesCheck", (moves: string) => checkPuzzleMoves(puzzle, moves, null, { practice: true }));
      await ctx.addInitScript(
        ([type, p]) => {
          const w = window as unknown as Record<string, (...a: unknown[]) => unknown>;
          type Call = (m: string, n: string, a: unknown[]) => (...a: unknown[]) => unknown;
          let held: Record<string, unknown> | undefined;
          Object.defineProperty(window, "__harness", {
            configurable: true,
            get: () => held,
            set: (v: Record<string, unknown>) => {
              held = v;
              (held["puzzles"] as Record<string, unknown>)[type as string] = p;
              held["latencyMs"] = 600_000;
              let call: Call | undefined;
              Object.defineProperty(held, "call", {
                configurable: true,
                get: (): Call => (m, n, a) => {
                  if (n === "practiceCheckWordFn") return (i) => { const d = (i as { data: { word: string; found: string[]; path: number[] } }).data; return w["__wordCheck"]!(d.word, d.found, d.path); };
                  if (n === "practiceCheckMovesFn") return (i) => w["__movesCheck"]!((i as { data: { moves: string } }).data.moves);
                  return call!(m, n, a);
                },
                set: (c: Call) => { call = c; },
              });
            },
          });
        },
        [puzzle.type, pub] as const,
      );
    },
  );
  page.on("pageerror", (e) => console.log(`page error ${puzzle.type}:`, String(e).slice(0, 300)));
  return { page, close: () => context.close() };
}

async function shoot(scene: Scene, w: number, h: number): Promise<void> {
  const started = Date.now();
  const { page, close } = await openBoard(scene.puzzle, w, h, SCALE, scene.reduced);
  try {
    await page.waitForTimeout(250);
    await scene.play?.(page);
    await page.waitForTimeout(scene.settle ?? 350);
    if (scene.reveal) {
      await page.evaluate(async ([puzzle, shot]) => {
        const { revealShot } = await import(/* @vite-ignore */ "/scripts/shots/word-a/endShot.tsx" as string);
        await revealShot(puzzle, shot);
      }, [scene.puzzle, scene.reveal] as const);
      await page.waitForTimeout(1500);
      if (scene.reveal.yours) await page.getByRole("tab", { name: "Yours" }).first().click({ timeout: 5000 });
      await page.waitForTimeout(600);
    }
    if (scene.end) {
      const { win, cause, at, box } = scene.end;
      await page.evaluate(async ([type, w2, c, a, b]) => {
        const { endShot } = await import(/* @vite-ignore */ "/scripts/shots/word-a/endShot.tsx" as string);
        await endShot(type, w2, c, a, b);
      }, [scene.puzzle.type, win, cause ?? null, at ?? null, box ?? null] as const);
      if (at !== undefined) await page.waitForFunction(() => document.getAnimations().some((an) => ((an.effect as KeyframeEffect | null)?.target as Element | null)?.closest("[data-word-scene]")), undefined, { timeout: 10_000 });
      await page.waitForTimeout(300);
      await page.evaluate(async ([a, b]) => {
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        for (const an of document.getAnimations()) {
          const el = (an.effect as KeyframeEffect | null)?.target as Element | null;
          if (a !== null && el?.closest("[data-word-scene]")) { an.pause(); an.currentTime = a; }
          if (el?.closest("[data-box-host]")) { an.pause(); an.currentTime = b ?? 5000; }
        }
      }, [at ?? null, box?.at ?? null] as const);
      await page.waitForTimeout(80);
    }
    // --css=<selector>: the first few matches' animations and transforms, as the browser has them.
    const css = opt("css");
    if (css) console.log(await page.evaluate((sel) => [...document.querySelectorAll(sel)].slice(0, 6).map((e) => { const c = getComputedStyle(e); return `${e.outerHTML.slice(0, 160)}\n   ${c.animationName} ${c.animationDuration} ${c.animationDelay} ${c.transform} op=${c.opacity} ${e.getAnimations().map((a) => a.currentTime)}`; }).join("\n"), css));
    const probe = opt("probe")?.split(",").map(Number);
    if (probe) console.log(await page.evaluate(([x, y]) => {
      const hit = [...document.querySelectorAll("body *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.width < 60 && r.left <= x! + 2 && r.right >= x! - 2 && r.top <= y! + 2 && r.bottom >= y! - 2; });
      return hit.map((e) => e.outerHTML.slice(0, 200) + " <- " + e.parentElement?.outerHTML.slice(0, 120)).join("\n");
    }, probe));
    if (args.includes("--dom")) console.log(await page.evaluate(() => {
      const out: string[] = [];
      for (let el: Element | null = document.querySelector(".word-scene-inner > :last-child"); el && el !== document.body; el = el.parentElement) {
        const r = el.getBoundingClientRect(), c = getComputedStyle(el);
        out.push(`${el.tagName}.${String(el.className).slice(0, 60)} [${el.getAttributeNames().filter((n) => n.startsWith("data")).join(" ")}] ${r.x},${r.y} ${r.width}x${r.height} pos=${c.position} ov=${c.overflow} pad=${c.padding} cont=${c.contain}/${c.containerType} m=${c.margin} t=${c.translate} ${c.transform} top=${c.top}`);
      }
      return out.join("\n");
    }));
    const mine = `${OUT}/${scene.name}-${w}x${h}.png`;
    await page.screenshot({ path: mine });
    const crop = scene.signed?.[`${w}x${h}`];
    const img = await loadImage(mine);
    const sheet = createCanvas(w * SCALE * 2 + 12, h * SCALE);
    const ctx = sheet.getContext("2d");
    ctx.fillStyle = "#e9edf3";
    ctx.fillRect(0, 0, sheet.width, sheet.height);
    if (crop) {
      const s = await loadImage(`${SIGNED}/${scene.puzzle.type}/${crop.file}`);
      ctx.drawImage(s, crop.x, crop.y, crop.w, crop.h, 0, 0, w * SCALE, h * SCALE);
    }
    ctx.drawImage(img, w * SCALE + 12, 0, w * SCALE, h * SCALE);
    await writeFile(`${OUT}/${scene.name}-${w}x${h}-beside.png`, sheet.toBuffer("image/png"));
    console.log(`${scene.name} ${w}x${h} ${Date.now() - started} ms`);
  } catch (error) {
    console.log(`MISS ${scene.name} ${w}x${h}: ${String((error as Error).message).split("\n")[0]}`);
    await page.screenshot({ path: `${OUT}/${scene.name}-${w}x${h}-miss.png` }).catch(() => undefined);
  } finally {
    await close();
  }
}

const jobs = wanted.flatMap((s) => SIZES.filter(([w, h]) => !s.sizes || s.sizes.includes(`${w}x${h}`)).map(([w, h]) => () => shoot(s, w, h)));
await Promise.all(Array.from({ length: Math.min(6, (await import("node:os")).cpus().length) }, async () => { for (let job = jobs.shift(); job; job = jobs.shift()) await job(); }));
await browser.close();
process.exit(0);
