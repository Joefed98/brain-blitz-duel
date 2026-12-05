/**
 * A name colour painted through its background, measured on every card art (stage 12 A3, Joe's Amethyst note of
 * 5 Dec 2026). A design tool, not a check: for each card art, in the dark and light themes, PlayerCard (358 px) and
 * the mini card (112 px) are drawn under Reduce Motion (every light on and still) three times: as they are; with the
 * name's letters hidden (the art behind them); and with the letters solid white on that art (their shape). The
 * letters' own paint is then read where the white shape is (one pixel in from its edge), and the ratio is the
 * darkest 5 % of that paint against the brightest 2 % of the art under the letters (with the letters hidden).
 *
 *   bun scripts/shots/name-colour-measure.tsx <name-colour id> [--style=<json file with {className, style}>]
 *       [--arts=a,b] [--json=<out file>] [--shots=<dir>]
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactElement } from "react";

import { chromium } from "playwright";

import { MiniPlayerCard, type CardPlayer } from "../../src/design/identity/card";
import { PlayerCard } from "../../src/design/identity/PlayerCard";
import { CARD_ARTS, NAME_COLOURS } from "../../src/design/identity/liveArt";
import { CHROMIUM, harnessPage, startHarnessServer, TEST_PLAYERS } from "../player-card-lib";

const id = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "name-colour.amethyst";
const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const styleFile = arg("style");
if (styleFile) (NAME_COLOURS as Record<string, unknown>)[id] = JSON.parse(readFileSync(styleFile, "utf8"));
const arts = arg("arts")?.split(",") ?? Object.keys(CARD_ARTS).sort();
const shots = arg("shots");
if (shots) mkdirSync(shots, { recursive: true });

const base = TEST_PLAYERS.long;
const look = (cardArt: string) => ({ ...(base.kind === "card" ? base.look : {}), cardArt, frame: "frame.plain", nameColour: id, avatar: base.kind === "card" ? base.look?.avatar ?? null : null });
const player = (cardArt: string): CardPlayer => (base.kind === "card" ? { ...base, name: "Valkyrie", look: look(cardArt) as CardPlayer["look"] } : base);
const page = (art: string): ReactElement => (
  <main style={{ padding: 16 }}>
    <div style={{ width: 358 }}>
      <PlayerCard look={look(art) as never} name="Valkyrie" playerNumber={420} title="Night Owl" />
    </div>
    <div style={{ marginTop: 10 }}>
      <MiniPlayerCard player={player(art)} height={112} />
    </div>
  </main>
);

const HIDE = `[data-card-name]{-webkit-text-fill-color:transparent!important;color:transparent!important;background:none!important;filter:none!important;text-shadow:none!important;-webkit-text-stroke:0 transparent!important}`;
const WHITE = `[data-card-name]{-webkit-text-fill-color:#FFFFFF!important;color:#FFFFFF!important;background:none!important;filter:none!important;text-shadow:none!important;-webkit-text-stroke:0 transparent!important}`;
const STILL = `*{animation-play-state:paused!important}`;

type Box = { x: number; y: number; w: number; h: number };
const lum = (r: number, g: number, b: number) => {
  const c = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
};
const pct = (xs: number[], p: number) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.floor((s.length - 1) * p)))] ?? 0;
};

async function decode(png: Buffer) {
  const { createCanvas, loadImage } = await import("@napi-rs/canvas");
  const img = await loadImage(png);
  const c = createCanvas(img.width, img.height);
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);
  return { w: img.width, data: ctx.getImageData(0, 0, img.width, img.height).data };
}

const server = startHarnessServer();
const browser = await chromium.launch({ executablePath: CHROMIUM });
const rows: { art: string; theme: string; card: string; ratio: number; point: number; fill: number; ring: number; bg: number }[] = [];
for (const theme of ["dark", "light"] as const) {
  for (const art of arts) {
    const shotsOf: Buffer[] = [];
    let boxes: Box[] = [];
    for (const extra of ["", HIDE, WHITE]) {
      server.setPage(harnessPage(page(art), { theme, extraCss: `${STILL}${extra}` }));
      const p = await browser.newPage({ viewport: { width: 390, height: 300 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
      await p.goto(`${server.url}/`, { waitUntil: "networkidle" });
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(150);
      boxes = await p.$$eval("[data-card-name]", (els) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }));
      shotsOf.push(await p.screenshot());
      await p.close();
    }
    if (shots && theme === "dark") shotsOf.forEach((s, k) => writeFileSync(join(shots, `${art.replace(/^card-art\./, "")}${["", ".hidden", ".shape"][k]}.png`), s));
    const [A, B, M] = await Promise.all(shotsOf.map(decode));
    boxes.forEach((b, i) => {
      // Point by point, theme-check's way: the letters' paint against the art under that same pixel (the letters
      // hidden), one pixel in from the glyph's edge so anti-aliasing is never read as paint; the 5th percentile.
      const ratios: number[] = [];
      const fill: number[] = [];
      const bg: number[] = [];
      const x0 = Math.floor(b.x * 2), x1 = Math.ceil((b.x + b.w) * 2), y0 = Math.floor(b.y * 2), y1 = Math.ceil((b.y + b.h) * 2);
      const inGlyph = (x: number, y: number) => {
        const k = (y * M!.w + x) * 4;
        return M!.data[k]! - B!.data[k]! > 90 && M!.data[k + 1]! - B!.data[k + 1]! > 90;
      };
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) {
          if (!(inGlyph(x, y) && inGlyph(x - 1, y) && inGlyph(x + 1, y) && inGlyph(x, y - 1) && inGlyph(x, y + 1))) continue;
          const k = (y * B!.w + x) * 4;
          const f = lum(A!.data[k]!, A!.data[k + 1]!, A!.data[k + 2]!);
          const g = lum(B!.data[k]!, B!.data[k + 1]!, B!.data[k + 2]!);
          fill.push(f);
          bg.push(g);
          ratios.push((Math.max(f, g) + 0.05) / (Math.min(f, g) + 0.05));
        }
      // What the eye reads: the letters' darkest paint (5th percentile) against the brightest of what is drawn right round
      // them (95th percentile of the pixels 1–3 device px outside the letters and clear of their anti-aliasing, as drawn: the name's own edge and glow
      // included). Also kept: the art under the letters (its median) and the point-by-point ratio.
      const ring: number[] = [];
      for (let y = y0 - 3; y < y1 + 3; y++)
        for (let x = x0 - 3; x < x1 + 3; x++) {
          // Not a glyph pixel, nor any anti-aliased part of one (the white shape left no trace there).
          const kk = (y * M!.w + x) * 4;
          if (Math.abs(M!.data[kk]! - B!.data[kk]!) + Math.abs(M!.data[kk + 1]! - B!.data[kk + 1]!) + Math.abs(M!.data[kk + 2]! - B!.data[kk + 2]!) > 24) continue;
          let near = false;
          for (let dy = -3; dy <= 3 && !near; dy++) for (let dx = -3; dx <= 3 && !near; dx++) if (dx * dx + dy * dy <= 9 && inGlyph(x + dx, y + dy)) near = true;
          if (!near) continue;
          const k = (y * A!.w + x) * 4;
          ring.push(lum(A!.data[k]!, A!.data[k + 1]!, A!.data[k + 2]!));
        }
      const f = pct(fill, 0.05);
      const r95 = pct(ring, 0.95);
      const ratio = (Math.max(f, r95) + 0.05) / (Math.min(f, r95) + 0.05);
      const g = pct(bg, 0.5);
      const point = pct(ratios, 0.05);
      rows.push({ art, theme, card: i === 0 ? "full" : "mini", ratio: Math.round(ratio * 100) / 100, point: Math.round(point * 100) / 100, fill: Math.round(f * 1000) / 1000, ring: Math.round(r95 * 1000) / 1000, bg: Math.round(g * 1000) / 1000 });
    });
  }
}
await browser.close();
server.stop();
const out = arg("json");
if (out) writeFileSync(out, JSON.stringify(rows, null, 1));
const worst = [...rows].sort((a, b) => a.ratio - b.ratio);
for (const r of worst.slice(0, 12)) console.log(`${r.ratio.toFixed(2)}:1  ${r.theme} ${r.card} ${r.art} (paint ${r.fill}, round it ${r.ring}, art under ${r.bg}; point by point ${r.point}:1)`);
console.log(`${id}: ${rows.length} names measured; lowest ${worst[0]?.ratio.toFixed(2)}:1, under 4.5: ${rows.filter((r) => r.ratio < 4.5).length}`);
