// Draws round 2's frames on today's live boards (see lib.ts), checks each, and builds a sheet per size.
//   bun docs/mockups/puzzle-twists-dec-2026/source/live/run.ts <game…> [--sizes=375x667,390x844] [--only=<frame id>]
// Needs the dev server: `bun x vite dev --port 5190 --host 127.0.0.1` (or TWIST_ORIGIN).
// TODAY_DIR: folder of scripts/shots/capture.ts frames (<id>-<W>x<H>-play-after.png) for the "today" cell.
import { chromium } from "playwright";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// @ts-expect-error plain JS kit
import { css, header, reveal, esc, T } from "../kit.mjs";
import { CHECK, TOOLKIT, openGame, type Ctx, type Game } from "./lib";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const repo = resolve(root, "../../..");
const font = `data:font/woff2;base64,${readFileSync(join(repo, "public/fonts/archivo-var-latin.woff2")).toString("base64")}`;
const args = process.argv.slice(2);
const opt = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const games = args.filter((a) => !a.startsWith("--"));
const only = opt("only");
const SIZES = (opt("sizes") ?? "375x667,390x844").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const TODAY = process.env.TODAY_DIR ?? "/tmp/claude-0/s/215433024315/scratchpad/r2today";
const page$ = (body: string) => `<!doctype html><html><head><meta charset="utf-8"><style>${css(font)}
  .rv .stage{min-height:0;overflow:hidden}.bd.live{border:0;line-height:0;height:100%;width:100%;display:flex;align-items:center;justify-content:center}.bd.live img{display:block;max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;border-radius:12px}</style></head><body>${body}</body></html>`;

const exe = process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium";
const browser = await chromium.launch(existsSync(exe) ? { executablePath: exe } : {});
let fails = 0;
for (const id of games) {
  const game: Game = (await import(`./games/${id}.ts`)).default;
  for (const [W, H] of SIZES) {
    const dir = join(root, id, `${W}x${H}`);
    mkdirSync(dir, { recursive: true });
    const shots: { file: string; title: string }[] = [];
    for (const [i, f] of game.frames.entries()) {
      const file = `${i + 1}-${f.id}.png`;
      shots.push({ file, title: f.title });
      if (only && only !== f.id) continue;
      const { page, context, puzzle } = await openGame(browser, game.id, W, H);
      const ctx: Ctx = {
        page, puzzle, W, H,
        wait: (ms) => page.clock.runFor(ms),
        draw: async (fn, arg) => { await page.evaluate(TOOLKIT); await page.evaluate(`(${fn.toString()})(window.__tw, ${JSON.stringify(arg ?? null)})`); },
      };
      try {
        if (f.play) await f.play(ctx);
        await page.clock.runFor(900);
        await page.evaluate(TOOLKIT);
        if (f.overlay) await f.overlay(ctx);
        const edge = f.edge ?? "[data-game-arena]";
        if (f.finish) await ctx.draw((tw, a: any) => tw.edge(a.sel, a.kind), { sel: edge, kind: f.finish });
        if (f.toast) await ctx.draw((tw, a: any) => tw.toast(a.text, a.tone, a.sel), { ...f.toast, sel: edge });
        if (f.reveal) {
          const b = await page.locator(f.reveal.board ?? "[data-game-arena]").first().boundingBox();
          if (!b) throw new Error("no reveal board");
          const png = await page.screenshot({ clip: { x: b.x, y: b.y, width: b.width, height: b.height } });
          const rv = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
          const motif = await liveMotif(page, game);
          const g = { ...game, motif };
          await rv.setContent(page$(reveal(g, { ...f.reveal, board: `<img src="data:image/png;base64,${png.toString("base64")}">` }, W, H).replace('class="bd plain"', 'class="bd live"')));
          await rv.evaluate(() => Promise.all([...document.images].map((im) => im.decode())));
          await rv.screenshot({ path: join(dir, file) });
          await rv.close();
        } else {
          const motif = await liveMotif(page, game);
          const hd = header({ ...game, motif }, { ...(f.hud ?? {}), secondsLeft: f.hud?.secondsLeft ?? Math.round(game.clock * 0.7) });
          await page.evaluate(
            ([styles, html]) => {
              const tw = (window as any).__tw;
              const s = document.createElement("style");
              s.textContent = styles;
              tw.root.appendChild(s);
              tw.add(`<div class="tw-hd" style="--cat:${getComputedStyle(document.querySelector("[data-puzzle-screen]") ?? document.body).getPropertyValue("--cat") || ""}">${html}</div>`);
            },
            [css(font).replace(/body\{[^}]*\}/, ""), hd],
          );
          const probs = await page.evaluate(CHECK);
          if (probs.length) { fails++; console.log(`FAIL ${id} ${W}x${H} ${f.id}:\n  ${probs.join("\n  ")}`); }
          await page.screenshot({ path: join(dir, file) });
        }
      } catch (e) {
        fails++;
        console.log(`FAIL ${id} ${W}x${H} ${f.id}: ${(e as Error).message.split("\n")[0]}`);
      }
      await context.close();
    }
    if (only) continue;
    // contact sheet: today beside the frames
    // today: the capture tool's play frame, or its intro frame when the play screen would not open in the tool
    const cells: { src: string | null; title: string }[] = [];
    for (const [phase, out, title] of [["play", "0-today.png", "Today (live app capture)"], ["intro", "0-today-intro.png", "Today (live app capture: the round’s intro; the play screen would not open in the capture tool)"]] as const) {
      const today = join(TODAY, `${id}-${W}x${H}-${phase}-after.png`);
      if (!existsSync(today)) continue;
      writeFileSync(join(dir, out), readFileSync(today));
      cells.push({ src: join(dir, out), title });
      break;
    }
    cells.push(...shots.filter((s) => existsSync(join(dir, s.file))).map((s) => ({ src: join(dir, s.file), title: s.title })));
    const sheetW = cells.length * (W + 24) + 24;
    const sheet = `<div style="background:#0B0F1C;padding:20px 12px 16px;width:${sheetW}px;font-family:Archivo">
      <div style="color:${T.text};font-size:26px;font-weight:900;padding:0 12px 4px">${esc(game.name)} · ${esc(game.twist)}</div>
      <div style="color:${T.text2};font-size:15px;font-weight:600;padding:0 12px 14px">${W} × ${H} · Today, then the upgrade drawn on today’s live board · Pictures only: nothing here is built</div>
      <div style="display:flex">${cells.map((c, k) => `<div style="width:${W}px;margin:0 12px">
        <img src="data:image/png;base64,${readFileSync(c.src!).toString("base64")}" style="width:${W}px;height:${H}px;display:block;border-radius:6px;${k === 0 && c.title.startsWith("Today") ? "outline:2px dashed #8F9BBF;outline-offset:3px" : ""}">
        <div style="color:${T.text};font-size:15px;font-weight:700;padding-top:10px;line-height:19px">${c.title.startsWith("Today") ? "" : `${k + (cells[0]!.title.startsWith("Today") ? 0 : 1)}. `}${esc(c.title)}</div></div>`).join("")}</div></div>`;
    const sp = await browser.newPage({ viewport: { width: sheetW, height: H + 140 }, deviceScaleFactor: 1 });
    await sp.setContent(page$(sheet));
    await sp.evaluate(() => Promise.all([...document.images].map((im) => im.decode())));
    await sp.screenshot({ path: join(root, id, `sheet-${W}x${H}.png`), fullPage: true });
    await sp.close();
  }
  console.log(`${id}: ${game.frames.length} frames × ${SIZES.length} sizes`);
}
await browser.close();
if (fails) { console.log(`${fails} frame(s) failed`); process.exit(1); }
console.log("all frames pass: text ≥ 10 px, no ellipsis, targets ≥ 44 px, nothing off screen");

/** The game's own motif from today's header, coloured with its category, for the #739 B ring. */
async function liveMotif(page: import("playwright").Page, game: Game) {
  const svg = await page.evaluate(() => {
    const el = document.querySelector("svg[data-frame-motif]") as SVGSVGElement | null;
    if (!el) return null;
    const c = el.cloneNode(true) as SVGSVGElement;
    c.removeAttribute("class");
    c.style.color = getComputedStyle(el).color;
    return c.outerHTML;
  });
  return (s: number) => (svg ?? `<svg width="${s}" height="${s}"></svg>`).replace(/<svg/, `<svg width="${s}" height="${s}"`).replace(/ width="[\d.]+" height="[\d.]+"(.*?) width=/, ' $1 width=');
}
