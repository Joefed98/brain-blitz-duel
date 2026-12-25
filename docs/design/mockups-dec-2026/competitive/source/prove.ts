/**
 * Proof that the ticker covers nothing that is played: bun prove.ts <origin> <out dir>
 * It opens the app's own live round in a room of 16 (the real header, game and clock) at 375x667 and 390x844, puts the ticker's 30 px strip
 * between the header and the game, and measures. Then it stops the page's clock and photographs the game with and without the ticker's lines
 * all through the busiest eight seconds: every pixel that differs must be inside the strip.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { freezeClock } from "../../../../../scripts/browser-load";
import { openThemeScreen, room } from "../../../../../scripts/theme-screens";
import RUNS from "./runs.json";
const [origin, out] = process.argv.slice(2) as [string, string]; mkdirSync(out, { recursive: true });
const GAMES = { breaker: { players: 16, arcade: true, arcadeType: "breaker", arcadePuzzle: RUNS.puzzles.breaker }, flow: { players: 16, puzzleType: "flow" } } as const;
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const read = () => { const R = (q: string) => [...document.querySelectorAll(q)].map((e) => { const r = e.getBoundingClientRect(); return { q, x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), b: +r.bottom.toFixed(1), t: e.tagName, c: String((e as HTMLElement).className).slice(0, 40), d: Object.keys((e as HTMLElement).dataset).join(",") }; }); return { head: R("[data-game-frame-header]"), strip: R(".tk"), region: R("[data-game-region]"), arena: R("[data-arena-slot], [data-game-arena]"), canvas: R("[data-game-region] canvas"), count: R("[data-play-count] span"), board: R(".chroma-place > *"), kids: R("[data-game-stage] button, [data-game-stage] [data-hud-pills]") }; };
const diff = async (a: Buffer, c: Buffer) => { const [i, j] = await Promise.all([loadImage(a), loadImage(c)]), px = (m: typeof i) => { const k = createCanvas(m.width, m.height), x = k.getContext("2d"); x.drawImage(m, 0, 0); return x.getImageData(0, 0, m.width, m.height).data; }, [p, q] = [px(i), px(j)]; let n = 0, top = 1e9, bot = -1; for (let k = 0; k < p.length; k += 4) if (p[k] !== q[k] || p[k + 1] !== q[k + 1] || p[k + 2] !== q[k + 2]) { const y = Math.floor(k / 4 / i.width); n++; top = Math.min(top, y); bot = Math.max(bot, y); } return { n, top, bot }; };
/** Breaker's top row of bricks: the first line under y where most of the width is lit. */
const bricks = async (a: Buffer, y0: number) => { const m = await loadImage(a), k = createCanvas(m.width, m.height), x = k.getContext("2d"); x.drawImage(m, 0, 0); const top = y0 + 18; for (let y = top; y < m.height; y++) { const d = x.getImageData(20, y, m.width - 40, 1).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.max(d[i]!, d[i + 1]!, d[i + 2]!) > 150) n++; if (n > (m.width - 40) * 0.6) return y; } return -1; };
const SHOTS = process.argv.includes("--shots"), FILM = process.argv.includes("--film");
let bad = 0; const say: Record<string, unknown> = {};
await Promise.all((Object.keys(GAMES) as (keyof typeof GAMES)[]).flatMap((g) => ([[375, 667], [390, 844]] as const).filter(([w]) => !FILM || w === 375).map(async ([w, h]) => {
  const { page, context } = await openThemeScreen(b, origin, { name: g, mode: "room", plain: true, room: room("in_progress", "puzzle", GAMES[g] as never), waitMs: 1500 } as never, { name: "p", w, h, scale: SHOTS || FILM ? 2 : 1 } as never, async (c) => { await c.clock.install(); });
  page.on("pageerror", (e) => console.log("ERR", g, e.message));
  const id = `${g}-${w}x${h}`, game = g === "flow" ? "puzzle" : "arcade", tick = (t: number) => page.evaluate(([game, t]) => (window as never as { mock: (a: string, b: unknown) => void }).mock("proof", { how: "step", game, n: 16, long: true, t }), [game, t] as const);
  await page.waitForSelector("[data-game-frame-header]", { timeout: 30000 });
  await page.waitForTimeout(400); const before = await page.evaluate(read); await freezeClock(page); const bare = await page.screenshot({ path: `${out}/${id}-without.png` }); await page.clock.resume();
  await page.evaluate(async () => { await import(/* @vite-ignore */ "/docs/design/mockups-dec-2026/competitive/source/mount.tsx" as string); await document.fonts.ready; });
  await page.evaluate(() => { const c = document.createElement("style"); c.textContent = "[data-round-layout] > .mk-in { flex: none; width: 100vw; margin-left: calc(50% - 50vw) }"; document.head.append(c); }); // a puzzle's column has 4 px sides: the strip runs edge to edge
  await tick(5500); await page.waitForTimeout(700); const after = await page.evaluate(read);
  const rows = g === "breaker" ? [await bricks(bare, 52), await bricks(await page.screenshot(), 82)] : [before.board[0]!.y, after.board[0]!.y];
  if (SHOTS) { // the pictures for the gallery: with, and with the gaps marked
    await page.waitForTimeout(g === "breaker" ? 600 : 0); await freezeClock(page); await page.screenshot({ path: `${out}/fP-${g}-1-ticker-${w}x${h}.png` });
    const first = g === "breaker" ? w * (70 - 22) / 420 + 82 : after.board[0]!.y, marks = [[82, first, g === "breaker" ? "first bricks" : "the board"]] as [number, number, string][];
    await page.evaluate(([marks, w]) => { for (const [a, b, t] of marks) { const e = document.createElement("div"); e.style.cssText = `position:fixed;z-index:99999;left:${w * 0.5}px;right:0;top:${a}px;height:${b - a}px;border-top:2px solid #fff;border-bottom:2px solid #fff;background:rgb(255 255 255/.16);color:#fff;font:800 14px/${b - a - 4}px var(--jz-font);text-align:right;padding-right:10px;text-shadow:0 0 5px #000,0 0 3px #000`; e.textContent = `${Math.round(b - a)} px to ${t}`; document.body.append(e); } }, [marks, w] as const);
    await page.screenshot({ path: `${out}/fP-${g}-2-measured-${w}x${h}.png` }); const { copyFileSync } = await import("node:fs"); copyFileSync(`${out}/${id}-without.png`, `${out}/fP-${g}-3-without-${w}x${h}.png`); console.log(id, rows, first); await context.close(); return; }
  if (FILM) { await freezeClock(page); mkdirSync(`${out}/${id}`, { recursive: true }); for (let i = 0; i < 240; i++) { await page.clock.runFor(33); await tick(i * 33.333); await page.screenshot({ path: `${out}/${id}/${String(i).padStart(4, "0")}.jpg`, type: "jpeg", quality: 90 }); } console.log("filmed", id); await context.close(); return; }
  let pictures = 0, seen = 0, out_ = 0; const s = after.strip[0]!, lines: string[] = [];
  for (const wait of [0, 1500, 1500]) { await page.waitForTimeout(wait); await freezeClock(page);
    const calm = await page.addStyleTag({ content: "[data-game-frame-header] * { visibility: hidden !important }" }), hide = await page.addStyleTag({ content: ".tk > * { visibility: hidden !important }" }), plain = await page.screenshot(); await hide.evaluate((e) => (e as Element).remove());
    for (let t = 250; t <= 8000; t += 250) { await tick(t); const d = await diff(plain, await page.screenshot()); pictures++; if (d.n) seen++; if (d.n && (d.top < s.y || d.bot >= s.b)) { out_++; lines.push(`t ${t}: rows ${d.top}-${d.bot}`); } }
    await calm.evaluate((e) => (e as Element).remove()); await tick(5500); await page.screenshot({ path: `${out}/${id}-${pictures}.png` }); await page.clock.resume(); }
  if (out_) bad++; say[id] = { before, after, firstRow: rows, pictures, seen, outside: out_, lines }; console.log(id, { pictures, withLines: seen, outsideStrip: out_, strip: [s.x, s.y, s.w, s.b], firstRow: rows, count: [before.count[0]?.y, after.count[0]?.y, after.count[0]?.b], board: [before.board[0], after.board[0]].map((r) => r && [r.x, r.y, r.w, r.h]), region: [after.region[0]?.y, after.region[0]?.b] }, lines.slice(0, 3)); await context.close();
})));
if (!SHOTS && !FILM) writeFileSync(`${out}/proof.json`, JSON.stringify(say, null, 1)); await b.close(); process.exit(bad ? 1 : 0);
