/**
 * The cosmetics audit's item sheets (24 Dec 2026, docs/audit-dec24/cosmetics.md): every card art, frame, name colour,
 * avatar finish and accessory beside its shop picture and on each player component the rebuilt screens draw (the card,
 * the row band, the podium's step card, the opened full card, the row's chip), and every name colour's contrast on every
 * card art in the row band and on the results rows. A tool, not a check.
 *
 *   bun scripts/shots/cosmetics-items.tsx [--out=<dir>] [--tag=before] [--only=arts,frames,names,avatars,contrast]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactElement } from "react";

import { chromium } from "playwright";

import { FullCard, MiniPlayerCard, PlayerBand, PlayerChip, StepCard, type CardPlayer } from "../../src/design/identity/card";
import { PlayerCard } from "../../src/design/identity/PlayerCard";
import { CARD_ARTS, FRAMES, NAME_COLOURS } from "../../src/design/identity/liveArt";
import { CHROMIUM, harnessPage, startHarnessServer } from "../player-card-lib";

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const OUT = arg("out") ?? "screenshots/cosmetics-items";
const TAG = arg("tag") ?? "before";
const ONLY = arg("only")?.split(",") ?? ["arts", "frames", "names", "avatars", "steps", "contrast"];
mkdirSync(OUT, { recursive: true });

type Look = { cardArt: string; frame: string; nameColour: string | null; avatar: Record<string, unknown> };
const LOOK: Look = { cardArt: "card-art.joulz-navy", frame: "frame.plain", nameColour: null, avatar: { id: "captain-joulz", colour: 7, gem: null } };
const player = (look: Look): CardPlayer => ({ kind: "card", name: "Valkyrie", look: look as never, playerNumber: 42, title: "Night Owl", signature: null, rank: { tier: "volt" }, pins: ["friendly"] }) as CardPlayer;
const preview = (id: string) => {
  const f = `public/shop/${id}.webp`;
  return existsSync(f) ? <img alt="" src={`data:image/webp;base64,${readFileSync(f).toString("base64")}`} style={{ width: 170, display: "block" }} /> : <span className="none">not a shop item</span>;
};
const row = (id: string, look: Look): ReactElement => (
  <section key={id}>
    <h2>{id}</h2>
    <div>{preview(id)}</div>
    <div style={{ width: 300 }}><PlayerCard look={look as never} name="Valkyrie" playerNumber={42} title="Night Owl" /></div>
    <div style={{ width: 260 }}><PlayerBand player={player(look)} /></div>
    <div style={{ width: 124 }}><StepCard player={player(look)} height={134} edge="#5AD7FF" /></div>
    <div><MiniPlayerCard player={player(look)} height={72} /></div>
    <div style={{ width: 200 }}><PlayerChip signature player={player(look)} /></div>
    <div><FullCard player={player(look)} width={240} /></div>
  </section>
);
const CSS = `body{padding:12px;background:#0B1020}section{display:grid;grid-template-columns:180px 180px 310px 270px 134px 200px 210px 250px;gap:8px;align-items:center;border-bottom:1px solid #334;padding:8px 0}h2{font:700 13px var(--jz-font);color:#fff;margin:0;overflow-wrap:anywhere}.none{font:12px var(--jz-font);color:#889}`;
const SHEETS: Record<string, [string, Look][]> = {
  arts: Object.keys(CARD_ARTS).map((id) => [id, { ...LOOK, cardArt: id }]),
  frames: Object.keys(FRAMES).map((id) => [id, { ...LOOK, frame: id }]),
  names: Object.keys(NAME_COLOURS).map((id) => [id, { ...LOOK, nameColour: id }]),
  avatars: [
    ...["chrome", "carbon", "comic-ink", "holographic", "wireframe", "lightning-core", "neon-glow"].map((f): [string, Look] => [`avatar-finish.${f}`, { ...LOOK, avatar: { ...LOOK.avatar, finish: `avatar-finish.${f}` } }]),
    ["avatar-accessory.neon-bolt", { ...LOOK, avatar: { ...LOOK.avatar, accessory: "avatar-accessory.neon-bolt" } }],
    ["avatar-special-edition.neon-captain-joulz", { ...LOOK, avatar: { ...LOOK.avatar, special: "avatar-special-edition.neon-captain-joulz" } }],
  ],
};

const server = startHarnessServer();
const browser = await chromium.launch({ executablePath: CHROMIUM });
const lum = (r: number, g: number, b: number) => {
  const c = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
};
const pct = (xs: number[], p: number) => [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) * p)] ?? 0;
async function decode(png: Buffer) {
  const { createCanvas, loadImage } = await import("@napi-rs/canvas");
  const img = await loadImage(png);
  const ctx = createCanvas(img.width, img.height).getContext("2d");
  ctx.drawImage(img, 0, 0);
  return { w: img.width, data: ctx.getImageData(0, 0, img.width, img.height).data };
}
async function draw(body: ReactElement, css: string, width: number) {
  server.setPage(harnessPage(body, { extraCss: `*{animation-play-state:paused!important}${css}` }));
  const page = await browser.newPage({ viewport: { width, height: 600 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  await page.goto(`${server.url}/`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  return page;
}

for (const [name, list] of Object.entries(SHEETS)) {
  if (!ONLY.includes(name)) continue;
  for (let i = 0; i < list.length; i += 6) {
    const page = await draw(<main>{list.slice(i, i + 6).map(([id, look]) => row(id, look))}</main>, CSS, 1800);
    await page.screenshot({ path: join(OUT, `${name}-${i / 6 + 1}-${TAG}.png`), fullPage: true });
    await page.close();
  }
}

// The podium step cards: every frame at the sizes the podium and the winner reveal draw (height, avatar, column width).
if (ONLY.includes("steps")) {
  const sizes = [[118, 52, 122], [98, 52, 122], [96, 56, 117], [78, 48, 117], [72, 38, 111]] as const;
  const page = await draw(
    <main>
      {Object.keys(FRAMES).map((id) => (
        <div key={id} data-step-row="">
          <span>{id}</span>
          {sizes.map(([h, av, w]) => <div key={h} data-av={av} style={{ width: w }}><StepCard player={player({ ...LOOK, cardArt: "card-art.neon-skyline", frame: id, nameColour: "name-colour.gold-leaf" })} height={h} edge="#5AD7FF" /></div>)}
          <MiniPlayerCard player={player({ ...LOOK, cardArt: "card-art.neon-skyline", frame: id })} height={72} />
        </div>
      ))}
    </main>,
    `[data-step-row]{display:grid;grid-template-columns:130px repeat(5,130px) 200px;gap:8px;align-items:end;padding:6px;font:12px var(--jz-font);color:#fff}${[38, 48, 52, 56].map((a) => `[data-av="${a}"] .jzcard-step{--step-av:${a}px!important}`).join("")}`,
    1100,
  );
  await page.screenshot({ path: join(OUT, `steps-${TAG}.png`), fullPage: true });
  await page.close();
}

if (ONLY.includes("contrast")) {
  // The way name-colour-measure reads it: the letters' darkest paint (5th percentile) against the brightest of what is
  // drawn right round them (95th percentile, 1 to 3 device px out, the name's own edge and glow included).
  const paint = (v: string) => `[data-card-name]{-webkit-text-fill-color:${v}!important;color:${v}!important;background:none!important;filter:none!important;text-shadow:none!important;-webkit-text-stroke:0 transparent!important}`;
  const rows: { name: string; on: string; ratio: number }[] = [];
  for (const id of Object.keys(NAME_COLOURS)) {
    const arts = Object.keys(CARD_ARTS);
    const body = (
      <main style={{ padding: 8 }}>
        {arts.map((art) => <div key={art} data-on={art} style={{ width: 280, marginBottom: 6 }}><PlayerBand player={player({ ...LOOK, cardArt: art, nameColour: id })} /></div>)}
        {[["results row", "#111a33"], ["your results row", "#1d2a55"]].map(([on, bg]) => <div key={on} data-on={on} style={{ width: 280, background: bg, padding: 6 }}><PlayerChip signature player={player({ ...LOOK, nameColour: id })} /></div>)}
        <div data-on="podium card" style={{ width: 120 }}><StepCard player={player({ ...LOOK, cardArt: "card-art.frost", frame: "frame.gold", nameColour: id })} height={96} edge="#5AD7FF" /></div>
      </main>
    );
    const shots: Buffer[] = [];
    let boxes: { on: string; x: number; y: number; w: number; h: number }[] = [];
    for (const extra of ["", paint("transparent"), paint("#FFFFFF")]) {
      const page = await draw(body, extra, 300);
      boxes = await page.$$eval("[data-on]", (els) => els.map((e) => { const r = e.querySelector("[data-card-name]")!.getBoundingClientRect(); return { on: e.getAttribute("data-on")!, x: r.x, y: r.y + scrollY, w: r.width, h: r.height }; }));
      shots.push(await page.screenshot({ fullPage: true }));
      await page.close();
    }
    const [A, B, M] = await Promise.all(shots.map(decode));
    const inGlyph = (x: number, y: number) => { const k = (y * M!.w + x) * 4; return M!.data[k]! - B!.data[k]! > 90 && M!.data[k + 1]! - B!.data[k + 1]! > 90; };
    const at = (x: number, y: number) => { const k = (y * A!.w + x) * 4; return lum(A!.data[k]!, A!.data[k + 1]!, A!.data[k + 2]!); };
    for (const b of boxes) {
      const fill: number[] = [];
      const ring: number[] = [];
      for (let y = Math.floor(b.y * 2) - 3; y < (b.y + b.h) * 2 + 3; y++)
        for (let x = Math.floor(b.x * 2) - 3; x < (b.x + b.w) * 2 + 3; x++) {
          if (inGlyph(x, y)) { if (inGlyph(x - 1, y) && inGlyph(x + 1, y) && inGlyph(x, y - 1) && inGlyph(x, y + 1)) fill.push(at(x, y)); continue; }
          const k = (y * M!.w + x) * 4;
          if (Math.abs(M!.data[k]! - B!.data[k]!) > 8) continue;
          let near = false;
          for (let dy = -3; dy <= 3 && !near; dy++) for (let dx = -3; dx <= 3 && !near; dx++) if (inGlyph(x + dx, y + dy)) near = true;
          if (near) ring.push(at(x, y));
        }
      const f = pct(fill, 0.05), r = pct(ring, 0.95);
      rows.push({ name: id, on: b.on, ratio: Math.round(((Math.max(f, r) + 0.05) / (Math.min(f, r) + 0.05)) * 100) / 100 });
    }
  }
  writeFileSync(join(OUT, `contrast-${TAG}.json`), JSON.stringify(rows));
  for (const id of Object.keys(NAME_COLOURS)) {
    const mine = rows.filter((r) => r.name === id).sort((a, b) => a.ratio - b.ratio);
    console.log(`${id}: rows ${mine.filter((r) => /row/.test(r.on)).map((r) => r.ratio).join(", ")}; bands lowest ${mine.filter((r) => !/row/.test(r.on)).slice(0, 4).map((r) => `${r.on.slice(9)} ${r.ratio}`).join(", ")}; bands under 4.5: ${mine.filter((r) => !/row/.test(r.on) && r.ratio < 4.5).length}, under 3: ${mine.filter((r) => !/row/.test(r.on) && r.ratio < 3).length}`);
  }
}
await browser.close();
server.stop();
process.exit(0);
